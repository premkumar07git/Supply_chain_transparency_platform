// Create transaction controller with:
// addLogisticsUpdate (Transporter)
// addPricingUpdate (Wholesaler/Retailer)
// getProductHistory (Public)
// Ensure append-only behavior

const Transaction = require('../models/transaction');
const Product = require('../models/product');
const User = require('../models/user');
const Notification = require('../models/notification');
const { generateHash } = require('../utils/hashgenerator');

/**
 * Add logistics update (Transporter only)
 * POST /api/transactions/logistics/:productId
 */
const addLogisticsUpdate = async (req, res) => {
    try {
        const { productId } = req.params;
        const { actionType, location, temperature, humidity, notes, vehicleInfo } = req.body;

        // Validate product exists
        const product = await Product.findOne({ productId });
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Validate action type for transporter
        const validActions = ['PICKUP_INITIATED', 'IN_TRANSIT', 'DELIVERED', 'STORAGE_UPDATE'];
        if (!validActions.includes(actionType)) {
            return res.status(400).json({
                success: false,
                message: `Invalid action. Transporter can only perform: ${validActions.join(', ')}`
            });
        }

        // Validate driver license and vehicle number are required for PICKUP_INITIATED
        if (actionType === 'PICKUP_INITIATED') {
            if (!vehicleInfo?.driverLicense || !vehicleInfo?.vehicleNumber) {
                return res.status(400).json({
                    success: false,
                    message: 'Driver license and vehicle number are required for pickup'
                });
            }
        }

        // Validate location is required
        if (!location) {
            return res.status(400).json({
                success: false,
                message: 'Location is required'
            });
        }

        // Get the last transaction to get previousHash
        const lastTransaction = await Transaction.getLastTransaction(productId);
        const previousHash = lastTransaction ? lastTransaction.currentHash : '0';

        // Prepare transaction data
        const timestamp = new Date();
        const transactionData = {
            productId,
            actorId: req.user.userId,
            actorRole: 'Transporter',
            actionType,
            data: {
                location,
                temperature,
                humidity,
                notes,
                vehicleInfo: vehicleInfo ? {
                    driverLicense: vehicleInfo.driverLicense,
                    vehicleNumber: vehicleInfo.vehicleNumber,
                    driverName: req.user.name
                } : null,
                recordedBy: req.user.name
            },
            timestamp
        };

        // Generate hash
        const currentHash = generateHash(transactionData, previousHash);

        // Create transaction (append-only)
        const transaction = new Transaction({
            ...transactionData,
            actorName: req.user.name,
            previousHash,
            currentHash
        });

        await transaction.save();

        res.status(201).json({
            success: true,
            message: 'Logistics update added successfully',
            data: {
                transaction: {
                    productId: transaction.productId,
                    actionType: transaction.actionType,
                    actorName: transaction.actorName,
                    data: transaction.data,
                    timestamp: transaction.timestamp,
                    currentHash: transaction.currentHash
                }
            }
        });

    } catch (error) {
        console.error('Add Logistics Update Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add logistics update',
            error: error.message
        });
    }
};

/**
 * Add pricing update (Wholesaler/Retailer)
 * POST /api/transactions/pricing/:productId
 */
const addPricingUpdate = async (req, res) => {
    try {
        const { productId } = req.params;
        const { actionType, price, currency, quantity, notes, buyerInfo, location } = req.body;

        // Validate product exists
        const product = await Product.findOne({ productId });
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Validate action type for wholesaler/retailer
        const validActions = [
            'RECEIVED_BY_WHOLESALER',
            'PRICING_SET',
            'SOLD_TO_RETAILER',
            'RECEIVED_BY_RETAILER',
            'SOLD_TO_CONSUMER',
            'READY_FOR_TRANSPORT',
            'QUALITY_CHECK',
            'PAYMENT_RECEIVED'
        ];

        if (!validActions.includes(actionType)) {
            return res.status(400).json({
                success: false,
                message: `Invalid action. Must be one of: ${validActions.join(', ')}`
            });
        }

        // Get the last transaction to get previousHash
        const lastTransaction = await Transaction.getLastTransaction(productId);
        const previousHash = lastTransaction ? lastTransaction.currentHash : '0';

        // Prepare transaction data
        const timestamp = new Date();
        const transactionData = {
            productId,
            actorId: req.user.userId,
            actorRole: req.user.role,
            actionType,
            data: {
                price,
                currency: currency || 'INR',
                quantity,
                notes,
                location: location || null,
                buyerInfo,
                recordedBy: req.user.name
            },
            timestamp
        };

        // Generate hash
        const currentHash = generateHash(transactionData, previousHash);

        // Create transaction (append-only)
        const transaction = new Transaction({
            ...transactionData,
            actorName: req.user.name,
            previousHash,
            currentHash
        });

        await transaction.save();

        // If marking as ready for transport, also update product status
        if (actionType === 'READY_FOR_TRANSPORT') {
            // Update product model if it's a wholesaler marking it ready
            if (req.user.role === 'Wholesaler') {
                product.status = 'SOLD';
                product.isWholesalerProduct = true;
                product.wholesalerId = req.user.userId;
                product.wholesalerName = req.user.name;
                await product.save();
            }
        }

        res.status(201).json({
            success: true,
            message: 'Pricing update added successfully',
            data: {
                transaction: {
                    productId: transaction.productId,
                    actionType: transaction.actionType,
                    actorName: transaction.actorName,
                    actorRole: transaction.actorRole,
                    data: transaction.data,
                    timestamp: transaction.timestamp,
                    currentHash: transaction.currentHash
                }
            }
        });

    } catch (error) {
        console.error('Add Pricing Update Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add pricing update',
            error: error.message
        });
    }
};

/**
 * Get complete product history (Public)
 * GET /api/transactions/:productId
 */
const getProductHistory = async (req, res) => {
    try {
        const { productId } = req.params;

        // Get product info
        const product = await Product.findOne({ productId })
            .populate('farmerId', 'name email');

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Get all transactions for this product
        const transactions = await Transaction.getProductHistory(productId);

        // Verify chain integrity
        const chainVerification = await Transaction.verifyChain(productId);

        res.status(200).json({
            success: true,
            data: {
                product: {
                    productId: product.productId,
                    productName: product.productName,
                    category: product.category,
                    quantity: product.quantity,
                    unit: product.unit,
                    farmerName: product.farmerName,
                    qrCodeUrl: product.qrCodeUrl,
                    createdAt: product.createdAt
                },
                timeline: transactions.map(t => ({
                    _id: t._id,
                    actorId: t.actorId,
                    actionType: t.actionType,
                    actionDescription: t.actionDescription,
                    actorName: t.actorName,
                    actorRole: t.actorRole,
                    data: t.data,
                    timestamp: t.timestamp,
                    hash: t.currentHash
                })),
                chainIntegrity: chainVerification,
                totalTransactions: transactions.length
            }
        });

    } catch (error) {
        console.error('Get Product History Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get product history',
            error: error.message
        });
    }
};

/**
 * Add quality check (Any supply chain actor)
 * POST /api/transactions/quality/:productId
 */
const addQualityCheck = async (req, res) => {
    try {
        const { productId } = req.params;
        const { qualityScore, qualityNotes, defectsFound, passedInspection } = req.body;

        // Validate product exists
        const product = await Product.findOne({ productId });
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Get the last transaction
        const lastTransaction = await Transaction.getLastTransaction(productId);
        const previousHash = lastTransaction ? lastTransaction.currentHash : '0';

        // Prepare transaction data
        const timestamp = new Date();
        const transactionData = {
            productId,
            actorId: req.user.userId,
            actorRole: req.user.role,
            actionType: 'QUALITY_CHECK',
            data: {
                qualityScore,
                qualityNotes,
                defectsFound,
                passedInspection,
                inspectorName: req.user.name,
                inspectorRole: req.user.role
            },
            timestamp
        };

        // Generate hash
        const currentHash = generateHash(transactionData, previousHash);

        // Create transaction
        const transaction = new Transaction({
            ...transactionData,
            actorName: req.user.name,
            previousHash,
            currentHash
        });

        await transaction.save();

        res.status(201).json({
            success: true,
            message: 'Quality check recorded successfully',
            data: {
                transaction: {
                    productId: transaction.productId,
                    actionType: transaction.actionType,
                    data: transaction.data,
                    timestamp: transaction.timestamp,
                    currentHash: transaction.currentHash
                }
            }
        });

    } catch (error) {
        console.error('Add Quality Check Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to record quality check',
            error: error.message
        });
    }
};

/**
 * Transfer ownership
 * POST /api/transactions/transfer/:productId
 */
const transferOwnership = async (req, res) => {
    try {
        const { productId } = req.params;
        const { toUserId, toUserName, toUserRole, price, notes } = req.body;

        // Validate product exists
        const product = await Product.findOne({ productId });
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Get the last transaction
        const lastTransaction = await Transaction.getLastTransaction(productId);
        const previousHash = lastTransaction ? lastTransaction.currentHash : '0';

        // Prepare transaction data
        const timestamp = new Date();
        const transactionData = {
            productId,
            actorId: req.user.userId,
            actorRole: req.user.role,
            actionType: 'OWNERSHIP_TRANSFERRED',
            data: {
                from: {
                    userId: req.user.userId,
                    name: req.user.name,
                    role: req.user.role
                },
                to: {
                    userId: toUserId,
                    name: toUserName,
                    role: toUserRole
                },
                price,
                notes,
                transferredAt: timestamp
            },
            timestamp
        };

        // Generate hash
        const currentHash = generateHash(transactionData, previousHash);

        // Create transaction
        const transaction = new Transaction({
            ...transactionData,
            actorName: req.user.name,
            previousHash,
            currentHash
        });

        await transaction.save();

        res.status(201).json({
            success: true,
            message: 'Ownership transferred successfully',
            data: {
                transaction: {
                    productId: transaction.productId,
                    actionType: transaction.actionType,
                    data: transaction.data,
                    timestamp: transaction.timestamp,
                    currentHash: transaction.currentHash
                }
            }
        });

    } catch (error) {
        console.error('Transfer Ownership Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to transfer ownership',
            error: error.message
        });
    }
};

/**
 * Verify chain integrity for a product (Admin/Public)
 * GET /api/transactions/verify/:productId
 */
const verifyChain = async (req, res) => {
    try {
        const { productId } = req.params;

        // Verify chain
        const verification = await Transaction.verifyChain(productId);

        res.status(200).json({
            success: true,
            data: verification
        });

    } catch (error) {
        console.error('Verify Chain Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to verify chain',
            error: error.message
        });
    }
};

/**
 * Get all transactions (Admin only)
 * GET /api/transactions
 */
const getAllTransactions = async (req, res) => {
    try {
        const { page = 1, limit = 50, actionType, actorRole } = req.query;

        const query = {};
        if (actionType) query.actionType = actionType;
        if (actorRole) query.actorRole = actorRole;

        const transactions = await Transaction.find(query)
            .skip((page - 1) * limit)
            .limit(parseInt(limit))
            .sort({ timestamp: -1 });

        const total = await Transaction.countDocuments(query);

        res.status(200).json({
            success: true,
            data: {
                transactions,
                pagination: {
                    current: parseInt(page),
                    pages: Math.ceil(total / limit),
                    total
                }
            }
        });

    } catch (error) {
        console.error('Get All Transactions Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get transactions',
            error: error.message
        });
    }
};

/**
 * Add farmer update (Farmer only)
 * POST /api/transactions/farmer/:productId
 */
const addFarmerUpdate = async (req, res) => {
    try {
        const { productId } = req.params;
        const { action, location, notes, data: additionalData } = req.body;

        // Validate product exists
        const product = await Product.findOne({ productId });
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Verify this farmer owns this product
        if (product.farmerId.toString() !== req.user.userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You can only update your own products'
            });
        }

        // Validate action type for farmer
        const validActions = ['CREATED', 'HARVESTED', 'PACKAGED', 'QUALITY_CHECK', 'READY_FOR_PICKUP'];
        if (!validActions.includes(action)) {
            return res.status(400).json({
                success: false,
                message: `Invalid action. Farmer can only perform: ${validActions.join(', ')}`
            });
        }

        // Get the last transaction to get previousHash
        const lastTransaction = await Transaction.getLastTransaction(productId);
        const previousHash = lastTransaction ? lastTransaction.currentHash : '0';

        // Prepare transaction data
        const timestamp = new Date();
        const transactionData = {
            productId,
            actorId: req.user.userId,
            actorRole: 'Farmer',
            actionType: action,
            data: {
                location,
                notes,
                ...additionalData,
                recordedBy: req.user.name
            },
            timestamp
        };

        // Generate hash
        const currentHash = generateHash(transactionData, previousHash);

        // Create transaction (append-only)
        const transaction = new Transaction({
            ...transactionData,
            actorName: req.user.name,
            previousHash,
            currentHash
        });

        await transaction.save();

        res.status(201).json({
            success: true,
            message: 'Farm update added successfully',
            data: {
                transaction: {
                    productId: transaction.productId,
                    actionType: transaction.actionType,
                    actorName: transaction.actorName,
                    data: transaction.data,
                    timestamp: transaction.timestamp,
                    currentHash: transaction.currentHash
                }
            }
        });

    } catch (error) {
        console.error('Add Farmer Update Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add farmer update',
            error: error.message
        });
    }
};

/**
 * Get products ready for transport
 * GET /api/transactions/ready-for-transport
 */
const getReadyForTransport = async (req, res) => {
    try {
        // Find all products that have READY_FOR_PICKUP but no PICKUP_INITIATED
        const readyProducts = await Transaction.aggregate([
            {
                $match: { actionType: 'READY_FOR_PICKUP' }
            },
            {
                $lookup: {
                    from: 'transactions',
                    let: { prodId: '$productId' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ['$productId', '$$prodId'] },
                                        { $eq: ['$actionType', 'PICKUP_INITIATED'] }
                                    ]
                                }
                            }
                        }
                    ],
                    as: 'pickupTransactions'
                }
            },
            {
                $match: { pickupTransactions: { $size: 0 } }
            },
            {
                $lookup: {
                    from: 'products',
                    localField: 'productId',
                    foreignField: 'productId',
                    as: 'productDetails'
                }
            },
            {
                $unwind: '$productDetails'
            },
            {
                $project: {
                    productId: 1,
                    timestamp: 1,
                    location: '$data.location',
                    notes: '$data.notes',
                    productName: '$productDetails.productName',
                    category: '$productDetails.category',
                    quantity: '$productDetails.quantity',
                    unit: '$productDetails.unit',
                    farmerName: '$productDetails.farmerName',
                    farmerId: '$productDetails.farmerId',
                    origin: '$productDetails.origin'
                }
            },
            {
                $sort: { timestamp: -1 }
            }
        ]);

        res.status(200).json({
            success: true,
            data: {
                products: readyProducts,
                count: readyProducts.length
            }
        });

    } catch (error) {
        console.error('Get Ready For Transport Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get products ready for transport',
            error: error.message
        });
    }
};

/**
 * Accept delivery - Transporter accepts to transport a product
 * POST /api/transactions/accept-delivery/:productId
 */
const acceptDelivery = async (req, res) => {
    try {
        const { productId } = req.params;
        const { location, vehicleInfo, notes, destinationType } = req.body;

        // Validate product exists
        const product = await Product.findOne({ productId }).populate('farmerId', 'name email');
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Check if product is ready for pickup
        const readyForPickup = await Transaction.findOne({
            productId,
            actionType: 'READY_FOR_PICKUP'
        });

        if (!readyForPickup) {
            return res.status(400).json({
                success: false,
                message: 'Product is not ready for pickup'
            });
        }

        // Check if already picked up
        const alreadyPickedUp = await Transaction.findOne({
            productId,
            actionType: 'PICKUP_INITIATED'
        });

        if (alreadyPickedUp) {
            return res.status(400).json({
                success: false,
                message: 'Product has already been picked up by another transporter'
            });
        }

        // Validate vehicle info
        if (!vehicleInfo?.driverLicense || !vehicleInfo?.vehicleNumber) {
            return res.status(400).json({
                success: false,
                message: 'Driver license and vehicle number are required'
            });
        }

        if (!location) {
            return res.status(400).json({
                success: false,
                message: 'Pickup location is required'
            });
        }

        // Get the last transaction
        const lastTransaction = await Transaction.getLastTransaction(productId);
        const previousHash = lastTransaction ? lastTransaction.currentHash : '0';

        // Prepare transaction data
        const timestamp = new Date();
        const transactionData = {
            productId,
            actorId: req.user.userId,
            actorRole: 'Transporter',
            actionType: 'PICKUP_INITIATED',
            data: {
                location,
                notes,
                destinationType: destinationType || 'Wholesaler',
                vehicleInfo: {
                    driverLicense: vehicleInfo.driverLicense,
                    vehicleNumber: vehicleInfo.vehicleNumber,
                    driverName: req.user.name
                },
                acceptedAt: timestamp,
                recordedBy: req.user.name
            },
            timestamp
        };

        // Generate hash
        const currentHash = generateHash(transactionData, previousHash);

        // Create transaction
        const transaction = new Transaction({
            ...transactionData,
            actorName: req.user.name,
            previousHash,
            currentHash
        });

        await transaction.save();

        // Send notification to Farmer
        await Notification.createNotification({
            userId: product.farmerId._id,
            type: 'TRANSPORT_ACCEPTED',
            title: 'Transport Accepted',
            message: `Transporter ${req.user.name} has accepted to deliver your product "${product.productName}" (${productId}). Vehicle: ${vehicleInfo.vehicleNumber}`,
            productId,
            productName: product.productName,
            fromUser: {
                userId: req.user.userId,
                name: req.user.name,
                role: 'Transporter'
            }
        });

        // Find all wholesalers and notify them about incoming product
        const wholesalers = await User.find({ role: 'Wholesaler', isActive: true });
        for (const wholesaler of wholesalers) {
            await Notification.createNotification({
                userId: wholesaler._id,
                type: 'TRANSPORT_ACCEPTED',
                title: 'Product In Transit',
                message: `Product "${product.productName}" (${productId}) from ${product.farmerName} is now being transported by ${req.user.name}. Expected delivery soon.`,
                productId,
                productName: product.productName,
                fromUser: {
                    userId: req.user.userId,
                    name: req.user.name,
                    role: 'Transporter'
                }
            });
        }

        res.status(201).json({
            success: true,
            message: 'Delivery accepted successfully. Notifications sent to farmer and wholesalers.',
            data: {
                transaction: {
                    productId: transaction.productId,
                    actionType: transaction.actionType,
                    actorName: transaction.actorName,
                    data: transaction.data,
                    timestamp: transaction.timestamp,
                    currentHash: transaction.currentHash
                },
                notificationsSent: {
                    farmer: product.farmerName,
                    wholesalers: wholesalers.length
                }
            }
        });

    } catch (error) {
        console.error('Accept Delivery Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to accept delivery',
            error: error.message
        });
    }
};

/**
 * Get transporter's current deliveries (in transit)
 * GET /api/transactions/my-deliveries
 * Returns products the transporter has picked up but NOT yet delivered
 */
const getTransporterDeliveries = async (req, res) => {
    try {
        const transporterId = req.user.userId;

        // Get all PICKUP_INITIATED transactions by this transporter
        const pickupTransactions = await Transaction.find({
            actorId: transporterId,
            actionType: 'PICKUP_INITIATED'
        }).sort({ timestamp: -1 });

        if (pickupTransactions.length === 0) {
            return res.json({
                success: true,
                data: []
            });
        }

        // Get product IDs from these transactions
        const productIds = pickupTransactions.map(t => t.productId);

        // Fetch product details for these product IDs
        const products = await Product.find({
            productId: { $in: productIds }
        }).populate('farmerId', 'username email');

        // Combine product info with transaction data
        const deliveries = await Promise.all(products.map(async (product) => {
            const transaction = pickupTransactions.find(t => t.productId === product.productId);
            
            // Get the last transaction to determine current status
            const lastTransaction = await Transaction.findOne({
                productId: product.productId,
                actorId: transporterId
            }).sort({ timestamp: -1 });

            // Determine status based on last action
            let status = 'IN_TRANSIT';
            if (lastTransaction?.actionType === 'DELIVERED') {
                status = 'DELIVERED';
            } else if (lastTransaction?.actionType === 'IN_TRANSIT') {
                status = 'IN_TRANSIT';
            }

            return {
                _id: product._id,
                productId: product.productId,
                productName: product.productName,
                category: product.category,
                quantity: product.quantity,
                soldQuantity: product.soldQuantity,
                unit: product.unit,
                farmerName: product.farmerName,
                farmerId: product.farmerId,
                pickupLocation: transaction?.data?.location,
                destinationType: transaction?.data?.destinationType,
                vehicleInfo: transaction?.data?.vehicleInfo,
                acceptedAt: transaction?.data?.acceptedAt || transaction?.timestamp,
                deliveredAt: lastTransaction?.actionType === 'DELIVERED' ? lastTransaction?.timestamp : null,
                status: status
            };
        }));

        // Filter out DELIVERED products - only show IN_TRANSIT
        const inTransitDeliveries = deliveries.filter(d => d.status === 'IN_TRANSIT');

        res.json({
            success: true,
            data: inTransitDeliveries
        });
    } catch (error) {
        console.error('Get Transporter Deliveries Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch deliveries',
            error: error.message
        });
    }
};

module.exports = {
    addLogisticsUpdate,
    addPricingUpdate,
    getProductHistory,
    addQualityCheck,
    transferOwnership,
    verifyChain,
    getAllTransactions,
    addFarmerUpdate,
    getReadyForTransport,
    acceptDelivery,
    getTransporterDeliveries
};
