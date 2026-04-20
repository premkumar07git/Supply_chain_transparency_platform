// Create product controller with:
// createProduct (Farmer only)
// generate productId
// generate QR
// create initial transaction entry

const { v4: uuidv4 } = require('uuid');
const Product = require('../models/product');
const Transaction = require('../models/transaction');
const { generateProductQR } = require('../utils/qrgenerator');
const { generateHash } = require('../utils/hashgenerator');

/**
 * Create a new product (Farmer only)
 * POST /api/products
 */

const assignTransporterToProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const transporterId = req.user.userId;

        // Find the product
        const product = await Product.findOne({ productId: id, isActive: true });
        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        // Check if product is ready for pickup
        const readyForPickup = await Transaction.findOne({
            productId: id,
            actionType: 'READY_FOR_PICKUP'
        });

        if (!readyForPickup) {
            return res.status(400).json({ success: false, message: 'Product is not ready for pickup' });
        }

        // Check if already picked up by another transporter
        const alreadyPickedUp = await Transaction.findOne({
            productId: id,
            actionType: 'PICKUP_INITIATED'
        });

        if (alreadyPickedUp) {
            return res.status(400).json({ success: false, message: 'Product has already been picked up by another transporter' });
        }

        // Create PICKUP_INITIATED transaction
        const lastTransaction = await Transaction.getLastTransaction(id);
        const previousHash = lastTransaction ? lastTransaction.currentHash : '0';

        const timestamp = new Date();
        const transactionData = {
            productId: id,
            actorId: transporterId,
            actorRole: 'Transporter',
            actionType: 'PICKUP_INITIATED',
            data: {
                transporterId,
                notes: 'Transporter accepted delivery',
                acceptedAt: timestamp
            },
            timestamp
        };

        const currentHash = generateHash(transactionData, previousHash);

        await Transaction.create({
            ...transactionData,
            actorName: req.user.name,
            previousHash,
            currentHash
        });

        res.status(200).json({ success: true, message: 'Delivery accepted successfully', data: product });
    } catch (error) {
        console.error('Assign Transporter Error:', error);
        res.status(500).json({ success: false, message: 'Failed to assign transporter' });
    }
};
/**
 * Get all sold products available for transporters
 * GET /api/products/sold-for-transport
 * Returns products sold by farmers OR wholesalers that are ready for transport
 */
const getSoldProductsForTransport = async (req, res) => {
    try {
        // Get products that are READY_FOR_PICKUP (from farmers) or have READY_FOR_TRANSPORT (from wholesalers)
        const products = await Product.aggregate([
            {
                $match: {
                    isActive: true
                }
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
                                        {
                                            $in: ['$actionType', ['READY_FOR_PICKUP', 'READY_FOR_TRANSPORT']]
                                        }
                                    ]
                                }
                            }
                        },
                        { $sort: { timestamp: -1 } },
                        { $limit: 1 }
                    ],
                    as: 'readyTransaction'
                }
            },
            {
                $match: {
                    readyTransaction: { $ne: [] }
                }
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
                    as: 'pickupInitiated'
                }
            },
            {
                $match: {
                    pickupInitiated: { $size: 0 }
                }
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
                                        { $eq: ['$actionType', 'SOLD_TO_RETAILER'] }
                                    ]
                                }
                            }
                        },
                        { $sort: { timestamp: -1 } },
                        { $limit: 1 }
                    ],
                    as: 'wholesalerSale'
                }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: 'farmerId',
                    foreignField: '_id',
                    as: 'farmerDetails'
                }
            },
            {
                $unwind: {
                    path: '$farmerDetails',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $unwind: {
                    path: '$readyTransaction',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $project: {
                    productId: 1,
                    productName: 1,
                    description: 1,
                    category: 1,
                    quantity: 1,
                    unit: 1,
                    farmerName: 1,
                    farmerId: 1,
                    origin: 1,
                    qrCodeUrl: 1,
                    status: 1,
                    createdAt: 1,
                    updatedAt: 1,
                    readyTransaction: 1,
                    farmerDetails: 1,
                    // Check if this is wholesaler product
                    isWholesalerProduct: {
                        $cond: [
                            { $gt: [{ $size: '$wholesalerSale' }, 0] },
                            true,
                            false
                        ]
                    },
                    wholesalerSaleData: {
                        $cond: [
                            { $gt: [{ $size: '$wholesalerSale' }, 0] },
                            { $arrayElemAt: ['$wholesalerSale', 0] },
                            null
                        ]
                    }
                }
            },
            {
                $sort: { updatedAt: -1 }
            }
        ]);

        // Populate user details for wholesaler sales and set seller info
        const finalProducts = await Promise.all(
            products.map(async (product) => {
                if (product.wholesalerSaleData && product.wholesalerSaleData.actorId) {
                    const User = require('../models/user');
                    const wholesaler = await User.findById(product.wholesalerSaleData.actorId).select('name email role');
                    product.wholesalerDetails = wholesaler;
                    product.sellerName = wholesaler?.name || product.wholesalerSaleData.actorName;
                    product.sellerRole = 'Wholesaler';
                } else {
                    product.sellerName = product.farmerName;
                    product.sellerRole = 'Farmer';
                }
                return product;
            })
        );

        res.status(200).json({
            success: true,
            data: finalProducts
        });
    } catch (error) {
        console.error('Get Sold Products For Transport Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get sold products for transport',
            error: error.message
        });
    }
};
const createProduct = async (req, res) => {
    try {
        const { productName, description, category, quantity, unit, origin } = req.body;

        // Validate required fields
        if (!productName || !quantity) {
            return res.status(400).json({
                success: false,
                message: 'Please provide product name and quantity'
            });
        }

        // Generate unique product ID
        const productId = `PROD-${Date.now()}-${uuidv4().split('-')[0].toUpperCase()}`;

        // Generate QR code
        const qrCodeUrl = await generateProductQR(productId);

        // Create product
        const product = new Product({
            productId,
            productName,
            description,
            category: category || 'Other',
            quantity,
            originalQuantity: quantity,
            soldQuantity: 0,
            unit: unit || 'kg',
            farmerId: req.user.userId,
            farmerName: req.user.name,
            origin: origin || {},
            qrCodeUrl
        });

        await product.save();

        // Create initial transaction entry (genesis block)
        const timestamp = new Date();
        const transactionData = {
            productId,
            actorId: req.user.userId,
            actorRole: 'Farmer',
            actionType: 'PRODUCT_CREATED',
            data: {
                productName,
                quantity,
                unit: unit || 'kg',
                category: category || 'Other',
                farmerName: req.user.name,
                origin: origin || {}
            },
            timestamp
        };

        // Generate hash for genesis block (previousHash = '0')
        const currentHash = generateHash(transactionData, '0');

        const transaction = new Transaction({
            ...transactionData,
            actorName: req.user.name,
            previousHash: '0',
            currentHash
        });

        await transaction.save();

        // Automatically create READY_FOR_PICKUP transaction so product appears on transporter list
        const readyTimestamp = new Date(timestamp.getTime() + 1000); // Slight delay to maintain chain
        const readyTransactionData = {
            productId,
            actorId: req.user.userId,
            actorRole: 'Farmer',
            actionType: 'READY_FOR_PICKUP',
            data: {
                productName,
                quantity,
                unit: unit || 'kg',
                farmerName: req.user.name,
                origin: origin || {},
                recordedBy: req.user.name,
                autoMarked: true
            },
            timestamp: readyTimestamp
        };

        const readyCurrentHash = generateHash(readyTransactionData, currentHash);

        const readyTransaction = new Transaction({
            ...readyTransactionData,
            actorName: req.user.name,
            previousHash: currentHash,
            currentHash: readyCurrentHash
        });

        await readyTransaction.save();

        res.status(201).json({
            success: true,
            message: 'Product created successfully and marked as ready for pickup',
            data: {
                product: {
                    productId: product.productId,
                    productName: product.productName,
                    description: product.description,
                    category: product.category,
                    quantity: product.quantity,
                    unit: product.unit,
                    farmerName: product.farmerName,
                    qrCodeUrl: product.qrCodeUrl,
                    createdAt: product.createdAt
                },
                transactions: [
                    {
                        actionType: transaction.actionType,
                        currentHash: transaction.currentHash,
                        timestamp: transaction.timestamp
                    },
                    {
                        actionType: readyTransaction.actionType,
                        currentHash: readyTransaction.currentHash,
                        timestamp: readyTransaction.timestamp
                    }
                ]
            }
        });

    } catch (error) {
        console.error('Create Product Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create product',
            error: error.message
        });
    }
};

/**
 * Get product by ID (Public)
 * GET /api/products/:id
 */
const getProductById = async (req, res) => {
    try {
        const { id } = req.params;

        const product = await Product.findOne({ productId: id })
            .populate('farmerId', 'name email phone');

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        res.status(200).json({
            success: true,
            data: { product }
        });

    } catch (error) {
        console.error('Get Product Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get product'
        });
    }
};

/**
 * Get all products
 * GET /api/products
 */
const getAllProducts = async (req, res) => {
    try {
        const { page = 1, limit = 20, category, farmerId, search, includeSold } = req.query;

        const query = { isActive: true };
        
        // By default, exclude sold products unless explicitly requested
        if (includeSold !== 'true') {
            query.status = { $ne: 'SOLD' };
        }

        if (category) query.category = category;
        if (farmerId) query.farmerId = farmerId;
        if (search) {
            query.$or = [
                { productName: { $regex: search, $options: 'i' } },
                { productId: { $regex: search, $options: 'i' } }
            ];
        }

        const products = await Product.find(query)
            .populate('farmerId', 'name')
            .skip((page - 1) * limit)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 });

        const total = await Product.countDocuments(query);

        res.status(200).json({
            success: true,
            data: {
                products,
                pagination: {
                    current: parseInt(page),
                    pages: Math.ceil(total / limit),
                    total
                }
            }
        });

    } catch (error) {
        console.error('Get Products Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get products'
        });
    }
};

/**
 * Get products by farmer
 * GET /api/products/farmer/:farmerId
 */
const getProductsByFarmer = async (req, res) => {
    try {
        const { farmerId } = req.params;
        const { page = 1, limit = 20 } = req.query;

        const products = await Product.find({ farmerId, isActive: true })
            .skip((page - 1) * limit)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 });

        const total = await Product.countDocuments({ farmerId, isActive: true });

        res.status(200).json({
            success: true,
            data: {
                products,
                pagination: {
                    current: parseInt(page),
                    pages: Math.ceil(total / limit),
                    total
                }
            }
        });

    } catch (error) {
        console.error('Get Farmer Products Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get farmer products'
        });
    }
};

/**
 * Get my products (for logged in farmer)
 * GET /api/products/my
 */
const getMyProducts = async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;

        const products = await Product.find({ farmerId: req.user.userId, isActive: true })
            .skip((page - 1) * limit)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 });

        const total = await Product.countDocuments({ farmerId: req.user.userId, isActive: true });

        res.status(200).json({
            success: true,
            data: {
                products,
                pagination: {
                    current: parseInt(page),
                    pages: Math.ceil(total / limit),
                    total
                }
            }
        });

    } catch (error) {
        console.error('Get My Products Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get your products'
        });
    }
};

/**
 * Regenerate QR code for a product
 * POST /api/products/:id/regenerate-qr
 */
const regenerateQR = async (req, res) => {
    try {
        const { id } = req.params;

        const product = await Product.findOne({ productId: id });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Check if user is the farmer who created the product
        if (product.farmerId.toString() !== req.user.userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You can only regenerate QR for your own products'
            });
        }

        // Generate new QR code
        const newQrCodeUrl = await generateProductQR(product.productId);
        product.qrCodeUrl = newQrCodeUrl;
        await product.save();

        res.status(200).json({
            success: true,
            message: 'QR code regenerated successfully',
            data: {
                productId: product.productId,
                qrCodeUrl: product.qrCodeUrl
            }
        });

    } catch (error) {
        console.error('Regenerate QR Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to regenerate QR code'
        });
    }
};

/**
 * Delete product (Farmer only - own products)
 * DELETE /api/products/:id
 */
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const product = await Product.findOne({ productId: id });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Check if user is the farmer who created the product
        if (product.farmerId.toString() !== req.user.userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You can only delete your own products'
            });
        }

        // Delete associated transactions
        await Transaction.deleteMany({ productId: id });

        // Delete the product
        await Product.deleteOne({ productId: id });

        res.status(200).json({
            success: true,
            message: 'Product deleted successfully'
        });

    } catch (error) {
        console.error('Delete Product Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete product'
        });
    }
};

module.exports = {
    createProduct,
    getProductById,
    getAllProducts,
    getProductsByFarmer,
    getMyProducts,
    regenerateQR,
    deleteProduct,
    assignTransporterToProduct,
    getSoldProductsForTransport
};
