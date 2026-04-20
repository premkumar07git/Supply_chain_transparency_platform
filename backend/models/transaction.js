// Create Transaction schema with:
// productId
// actorRole
// actionType
// data (object)
// timestamp
// previousHash
// currentHash
// Schema should NOT allow updates once created
// This is the heart of your project - Append-only transaction logs with hash linking

const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
    productId: {
        type: String,
        required: [true, 'Product ID is required'],
        index: true
    },
    actorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Actor ID is required']
    },
    actorName: {
        type: String,
        required: [true, 'Actor name is required']
    },
    actorRole: {
        type: String,
        required: [true, 'Actor role is required'],
        enum: {
            values: ['Farmer', 'Transporter', 'Wholesaler', 'Retailer', 'Consumer', 'Admin'],
            message: 'Invalid actor role'
        }
    },
    actionType: {
        type: String,
        required: [true, 'Action type is required'],
        enum: {
            values: [
                'PRODUCT_CREATED',      // Farmer creates product
                'HARVESTED',            // Farmer harvested
                'PACKAGED',             // Farmer packaged
                'READY_FOR_PICKUP',     // Farmer ready for pickup
                'PICKUP_INITIATED',     // Transporter picks up
                'IN_TRANSIT',           // Transporter in transit
                'DELIVERED',            // Transporter delivers
                'RECEIVED_BY_WHOLESALER', // Wholesaler receives
                'PRICING_SET',          // Wholesaler/Retailer sets price
                'SOLD_TO_RETAILER',     // Wholesaler sells to retailer
                'RECEIVED_BY_RETAILER', // Retailer receives
                'SOLD_TO_CONSUMER',     // Retailer sells to consumer
                'READY_FOR_TRANSPORT',  // Wholesaler/Retailer marks as ready for transport
                'QUALITY_CHECK',        // Any actor performs quality check
                'STORAGE_UPDATE',       // Storage condition update
                'PAYMENT_RECEIVED',     // Payment logged
                'SPLIT_PAYMENT',        // Split payment across recipients
                'OWNERSHIP_TRANSFERRED' // Generic ownership transfer
            ],
            message: 'Invalid action type'
        }
    },
    data: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
        // Can contain: location, temperature, price, notes, etc.
    },
    timestamp: {
        type: Date,
        default: Date.now,
        required: true,
        immutable: true // Cannot be changed once set
    },
    previousHash: {
        type: String,
        required: [true, 'Previous hash is required'],
        default: '0' // Genesis block has '0' as previous hash
    },
    currentHash: {
        type: String,
        required: [true, 'Current hash is required'],
        unique: true
    }
}, {
    timestamps: false, // We use our own timestamp
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===================
// IMMUTABILITY - Prevent updates
// ===================

// Prevent updates on existing documents
transactionSchema.pre('findOneAndUpdate', async function() {
    throw new Error('Transactions are immutable and cannot be updated');
});

transactionSchema.pre('updateOne', async function() {
    throw new Error('Transactions are immutable and cannot be updated');
});

transactionSchema.pre('updateMany', async function() {
    throw new Error('Transactions are immutable and cannot be updated');
});

// Prevent direct save updates (only allow new documents)
transactionSchema.pre('save', async function() {
    if (!this.isNew) {
        throw new Error('Transactions are immutable and cannot be modified');
    }
});

// ===================
// INDEXES
// ===================
transactionSchema.index({ productId: 1, timestamp: 1 });
transactionSchema.index({ actorId: 1 });
transactionSchema.index({ actionType: 1 });
// currentHash index is already created by unique: true in schema

// ===================
// STATIC METHODS
// ===================

// Get complete transaction history for a product
transactionSchema.statics.getProductHistory = async function(productId) {
    return await this.find({ productId })
        .sort({ timestamp: 1 })
        .populate('actorId', 'name email role');
};

// Get last transaction for a product (to get previousHash)
transactionSchema.statics.getLastTransaction = async function(productId) {
    return await this.findOne({ productId })
        .sort({ timestamp: -1 });
};

// Verify chain integrity for a product
transactionSchema.statics.verifyChain = async function(productId) {
    const transactions = await this.find({ productId }).sort({ timestamp: 1 });
    
    if (transactions.length === 0) {
        return { valid: true, message: 'No transactions found' };
    }

    // First transaction should have '0' as previousHash
    if (transactions[0].previousHash !== '0') {
        return { valid: false, message: 'Genesis block corrupted', index: 0 };
    }

    // Verify chain linking
    for (let i = 1; i < transactions.length; i++) {
        if (transactions[i].previousHash !== transactions[i - 1].currentHash) {
            return { 
                valid: false, 
                message: 'Chain broken at transaction', 
                index: i,
                expected: transactions[i - 1].currentHash,
                found: transactions[i].previousHash
            };
        }
    }

    return { valid: true, message: 'Chain integrity verified', count: transactions.length };
};

// ===================
// VIRTUALS
// ===================

// Human-readable action description
transactionSchema.virtual('actionDescription').get(function() {
    const descriptions = {
        'PRODUCT_CREATED': 'Product was created and registered in the system',
        'PICKUP_INITIATED': 'Product pickup initiated by transporter',
        'IN_TRANSIT': 'Product is in transit',
        'DELIVERED': 'Product has been delivered',
        'RECEIVED_BY_WHOLESALER': 'Product received by wholesaler',
        'PRICING_SET': 'Price has been set for the product',
        'SOLD_TO_RETAILER': 'Product sold to retailer',
        'RECEIVED_BY_RETAILER': 'Product received by retailer',
        'SOLD_TO_CONSUMER': 'Product sold to consumer',
        'READY_FOR_TRANSPORT': 'Product marked as ready for transport',
        'QUALITY_CHECK': 'Quality check performed',
        'STORAGE_UPDATE': 'Storage conditions updated',
        'PAYMENT_RECEIVED': 'Payment received',
        'SPLIT_PAYMENT': 'Payment split and sent to multiple recipients',
        'OWNERSHIP_TRANSFERRED': 'Ownership has been transferred'
    };
    return descriptions[this.actionType] || this.actionType;
});

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = Transaction;
