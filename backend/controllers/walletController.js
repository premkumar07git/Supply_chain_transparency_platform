// Create wallet controller with:
// addPaymentMethod
// logPayment
// getWalletSummary

const Wallet = require('../models/wallet');
const Transaction = require('../models/transaction');
const User = require('../models/user');
const { generateHash } = require('../utils/hashgenerator');
const { v4: uuidv4 } = require('uuid');

/**
 * Add payment method to wallet
 * POST /api/wallet/add
 */
const addPaymentMethod = async (req, res) => {
    try {
        const { methodType, paymentIdentifier, bankName, ifscCode, isDefault } = req.body;

        // Validate required fields
        if (!methodType || !paymentIdentifier) {
            return res.status(400).json({
                success: false,
                message: 'Please provide methodType and paymentIdentifier'
            });
        }

        // Validate method type
        const validMethods = ['UPI', 'Bank', 'Card', 'Cash'];
        if (!validMethods.includes(methodType)) {
            return res.status(400).json({
                success: false,
                message: `Invalid method type. Must be one of: ${validMethods.join(', ')}`
            });
        }

        // Find or create wallet
        let wallet = await Wallet.findOne({ userId: req.user.userId });

        if (!wallet) {
            wallet = new Wallet({
                userId: req.user.userId,
                userName: req.user.name,
                userRole: req.user.role
            });
        }

        // Add payment method
        await wallet.addPaymentMethod({
            methodType,
            paymentIdentifier,
            bankName,
            ifscCode,
            isDefault: isDefault || false
        });

        res.status(201).json({
            success: true,
            message: 'Payment method added successfully',
            data: {
                paymentMethods: wallet.paymentMethods
            }
        });

    } catch (error) {
        console.error('Add Payment Method Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add payment method',
            error: error.message
        });
    }
};

/**
 * Log a payment
 * POST /api/wallet/payment
 */
const logPayment = async (req, res) => {
    try {
        const { 
            productId, 
            type, 
            amount, 
            currency,
            fromUserId,
            fromUserName,
            fromUserRole,
            toUserId,
            toUserName,
            toUserRole,
            description 
        } = req.body;

        // Validate required fields
        if (!productId || !type || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Please provide productId, type (CREDIT/DEBIT), and amount'
            });
        }

        // Validate type
        if (!['CREDIT', 'DEBIT'].includes(type)) {
            return res.status(400).json({
                success: false,
                message: 'Type must be CREDIT or DEBIT'
            });
        }

        // Find or create wallet
        let wallet = await Wallet.findOne({ userId: req.user.userId });

        if (!wallet) {
            wallet = new Wallet({
                userId: req.user.userId,
                userName: req.user.name,
                userRole: req.user.role
            });
            await wallet.save();
        }

        // Prepare payment data
        const paymentData = {
            transactionId: uuidv4(),
            productId,
            type,
            amount,
            currency: currency || 'INR',
            from: {
                userId: fromUserId || (type === 'DEBIT' ? req.user.userId : undefined),
                name: fromUserName || (type === 'DEBIT' ? req.user.name : undefined),
                role: fromUserRole || (type === 'DEBIT' ? req.user.role : undefined)
            },
            to: {
                userId: toUserId || (type === 'CREDIT' ? req.user.userId : undefined),
                name: toUserName || (type === 'CREDIT' ? req.user.name : undefined),
                role: toUserRole || (type === 'CREDIT' ? req.user.role : undefined)
            },
            description
        };

        // Log the payment
        const paymentLog = await wallet.logPayment(paymentData);

        // Also create a transaction record for audit trail
        const lastTransaction = await Transaction.getLastTransaction(productId);
        const previousHash = lastTransaction ? lastTransaction.currentHash : '0';

        const timestamp = new Date();
        const transactionData = {
            productId,
            actorId: req.user.userId,
            actorRole: req.user.role,
            actionType: 'PAYMENT_RECEIVED',
            data: {
                paymentId: paymentLog.transactionId,
                type,
                amount,
                currency: currency || 'INR',
                from: paymentData.from,
                to: paymentData.to,
                description
            },
            timestamp
        };

        const currentHash = generateHash(transactionData, previousHash);

        const transaction = new Transaction({
            ...transactionData,
            actorName: req.user.name,
            previousHash,
            currentHash
        });

        await transaction.save();

        res.status(201).json({
            success: true,
            message: 'Payment logged successfully',
            data: {
                paymentLog,
                walletBalance: wallet.balance,
                transactionHash: currentHash
            }
        });

    } catch (error) {
        console.error('Log Payment Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to log payment',
            error: error.message
        });
    }
};

/**
 * Get wallet summary
 * GET /api/wallet/:userId
 */
const getWalletSummary = async (req, res) => {
    try {
        const { userId } = req.params;

        // Check if user is accessing their own wallet or is admin
        if (req.user.userId.toString() !== userId && req.user.role !== 'Admin') {
            return res.status(403).json({
                success: false,
                message: 'You can only view your own wallet'
            });
        }

        const wallet = await Wallet.findOne({ userId })
            .populate('userId', 'name email role');

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                summary: wallet.getSummary(),
                paymentMethods: wallet.paymentMethods,
                recentTransactions: wallet.recentTransactions
            }
        });

    } catch (error) {
        console.error('Get Wallet Summary Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get wallet summary',
            error: error.message
        });
    }
};

/**
 * Get my wallet
 * GET /api/wallet/me
 */
const getMyWallet = async (req, res) => {
    try {
        let wallet = await Wallet.findOne({ userId: req.user.userId });

        if (!wallet) {
            // Create wallet if it doesn't exist
            wallet = new Wallet({
                userId: req.user.userId,
                userName: req.user.name,
                userRole: req.user.role
            });
            await wallet.save();
        }

        res.status(200).json({
            success: true,
            data: {
                summary: wallet.getSummary(),
                paymentMethods: wallet.paymentMethods,
                recentTransactions: wallet.recentTransactions,
                allPaymentLogs: wallet.paymentLogs
            }
        });

    } catch (error) {
        console.error('Get My Wallet Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get wallet',
            error: error.message
        });
    }
};

/**
 * Get payment history for a product
 * GET /api/wallet/product/:productId
 */
const getProductPayments = async (req, res) => {
    try {
        const { productId } = req.params;

        // Find all wallets with payments for this product
        const wallets = await Wallet.find({
            'paymentLogs.productId': productId
        });

        // Extract payment logs for this product
        const payments = [];
        wallets.forEach(wallet => {
            wallet.paymentLogs.forEach(log => {
                if (log.productId === productId) {
                    payments.push({
                        ...log.toObject(),
                        walletOwner: {
                            userId: wallet.userId,
                            name: wallet.userName,
                            role: wallet.userRole
                        }
                    });
                }
            });
        });

        // Sort by timestamp
        payments.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        res.status(200).json({
            success: true,
            data: {
                productId,
                payments,
                totalPayments: payments.length,
                totalAmount: payments.reduce((sum, p) => {
                    return p.type === 'CREDIT' ? sum + p.amount : sum - p.amount;
                }, 0)
            }
        });

    } catch (error) {
        console.error('Get Product Payments Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get product payments',
            error: error.message
        });
    }
};

/**
 * Remove payment method
 * DELETE /api/wallet/payment-method/:methodId
 */
const removePaymentMethod = async (req, res) => {
    try {
        const { methodId } = req.params;

        const wallet = await Wallet.findOne({ userId: req.user.userId });

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        // Find and remove the payment method
        const methodIndex = wallet.paymentMethods.findIndex(
            m => m._id.toString() === methodId
        );

        if (methodIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Payment method not found'
            });
        }

        wallet.paymentMethods.splice(methodIndex, 1);
        await wallet.save();

        res.status(200).json({
            success: true,
            message: 'Payment method removed successfully',
            data: {
                paymentMethods: wallet.paymentMethods
            }
        });

    } catch (error) {
        console.error('Remove Payment Method Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to remove payment method',
            error: error.message
        });
    }
};

/**
 * Get all wallets (Admin only)
 * GET /api/wallet/admin/all
 */
const getAllWallets = async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;

        const wallets = await Wallet.find()
            .populate('userId', 'name email role')
            .skip((page - 1) * limit)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 });

        const total = await Wallet.countDocuments();

        res.status(200).json({
            success: true,
            data: {
                wallets: wallets.map(w => w.getSummary()),
                pagination: {
                    current: parseInt(page),
                    pages: Math.ceil(total / limit),
                    total
                }
            }
        });

    } catch (error) {
        console.error('Get All Wallets Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get wallets',
            error: error.message
        });
    }
};

/**
 * Split payment to multiple users (Farmer, Transporter, Wholesaler)
 * POST /api/wallet/split-payment
 * Supports both userId and email-based lookup
 */
const splitPayment = async (req, res) => {
    try {
        const { 
            productId,
            totalAmount,
            splits, // Array of { userId OR email, userName, userRole, percentage }
            description
        } = req.body;

        // Validate required fields
        if (!productId || !totalAmount || !splits || !Array.isArray(splits)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide productId, totalAmount, and splits array'
            });
        }

        // Validate splits add up to 100%
        const totalPercentage = splits.reduce((sum, s) => sum + (s.percentage || 0), 0);
        if (totalPercentage !== 100) {
            return res.status(400).json({
                success: false,
                message: `Split percentages must add up to 100%. Current total: ${totalPercentage}%`
            });
        }

        // Resolve users by email if needed and validate
        const resolvedSplits = [];
        for (const split of splits) {
            let resolvedUser = null;
            
            // If email is provided, look up user by email
            if (split.email && !split.userId) {
                resolvedUser = await User.findOne({ email: split.email.toLowerCase() });
                if (!resolvedUser) {
                    return res.status(404).json({
                        success: false,
                        message: `User not found with email: ${split.email}`
                    });
                }
                resolvedSplits.push({
                    userId: resolvedUser._id,
                    userName: resolvedUser.name,
                    userRole: split.userRole || resolvedUser.role,
                    percentage: split.percentage,
                    email: split.email
                });
            } else if (split.userId) {
                // Use provided userId
                resolvedSplits.push({
                    userId: split.userId,
                    userName: split.userName,
                    userRole: split.userRole,
                    percentage: split.percentage
                });
            } else {
                return res.status(400).json({
                    success: false,
                    message: 'Each split must have either userId or email, and percentage'
                });
            }
        }

        const paymentResults = [];
        const timestamp = new Date();

        // Process each split
        for (const split of resolvedSplits) {
            const splitAmount = (totalAmount * split.percentage) / 100;
            
            // Find or create wallet for this user
            let wallet = await Wallet.findOne({ userId: split.userId });
            
            if (!wallet) {
                wallet = new Wallet({
                    userId: split.userId,
                    userName: split.userName || 'Unknown',
                    userRole: split.userRole || 'Unknown'
                });
            }

            // Prepare payment data
            const paymentData = {
                transactionId: uuidv4(),
                productId,
                type: 'CREDIT',
                amount: splitAmount,
                currency: 'INR',
                from: {
                    userId: req.user.userId,
                    name: req.user.name,
                    role: req.user.role
                },
                to: {
                    userId: split.userId,
                    name: split.userName,
                    role: split.userRole
                },
                description: description || `Split payment from ${req.user.name} (${split.percentage}% of ₹${totalAmount})`,
                timestamp
            };

            // Log the payment to recipient's wallet
            await wallet.logPayment(paymentData);

            paymentResults.push({
                userId: split.userId,
                userName: split.userName,
                userRole: split.userRole,
                percentage: split.percentage,
                amount: splitAmount,
                transactionId: paymentData.transactionId
            });

            // Create transaction record for audit trail
            const lastTransaction = await Transaction.getLastTransaction(productId);
            const previousHash = lastTransaction ? lastTransaction.currentHash : '0';

            const transactionData = {
                productId,
                actorId: req.user.userId,
                actorRole: req.user.role,
                actionType: 'SPLIT_PAYMENT',
                data: {
                    paymentId: paymentData.transactionId,
                    recipientId: split.userId,
                    recipientName: split.userName,
                    recipientRole: split.userRole,
                    percentage: split.percentage,
                    amount: splitAmount,
                    totalAmount
                },
                timestamp
            };

            const currentHash = generateHash(transactionData, previousHash);

            const transaction = new Transaction({
                ...transactionData,
                actorName: req.user.name,
                previousHash,
                currentHash
            });

            await transaction.save();
        }

        // Debit from retailer's wallet
        let retailerWallet = await Wallet.findOne({ userId: req.user.userId });
        if (!retailerWallet) {
            retailerWallet = new Wallet({
                userId: req.user.userId,
                userName: req.user.name,
                userRole: req.user.role
            });
        }

        await retailerWallet.logPayment({
            transactionId: uuidv4(),
            productId,
            type: 'DEBIT',
            amount: totalAmount,
            currency: 'INR',
            from: {
                userId: req.user.userId,
                name: req.user.name,
                role: req.user.role
            },
            to: {
                name: 'Split Payment',
                role: 'Multiple Recipients'
            },
            description: `Split payment for product: ${ (paymentResults && paymentResults.length
                ? paymentResults.map(s => `${s.userName} (${s.percentage}%)`).join(', ')
                : 'Multiple recipients') }`,
            timestamp
        });

        res.status(201).json({
            success: true,
            message: 'Payment split successfully',
            data: {
                productId,
                totalAmount,
                splits: paymentResults,
                retailerNewBalance: retailerWallet.balance
            }
        });

    } catch (error) {
        console.error('Split Payment Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to split payment',
            error: error.message
        });
    }
};

module.exports = {
    addPaymentMethod,
    logPayment,
    getWalletSummary,
    getMyWallet,
    getProductPayments,
    removePaymentMethod,
    getAllWallets,
    splitPayment
};
