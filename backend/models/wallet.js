// Create Wallet schema with:
// userId
// paymentMethod (UPI/Bank)
// paymentIdentifier
// paymentLogs array

const mongoose = require('mongoose');

// Payment log sub-schema
const paymentLogSchema = new mongoose.Schema({
    transactionId: {
        type: String,
        required: true
    },
    productId: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: ['CREDIT', 'DEBIT'],
        required: true
    },
    amount: {
        type: Number,
        required: true,
        min: [0, 'Amount cannot be negative']
    },
    currency: {
        type: String,
        default: 'INR'
    },
    from: {
        userId: mongoose.Schema.Types.ObjectId,
        name: String,
        role: String
    },
    to: {
        userId: mongoose.Schema.Types.ObjectId,
        name: String,
        role: String
    },
    description: {
        type: String,
        trim: true
    },
    status: {
        type: String,
        enum: ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'],
        default: 'COMPLETED'
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
}, { _id: true });

// Main wallet schema
const walletSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'User ID is required'],
        unique: true
    },
    userName: {
        type: String,
        required: true
    },
    userRole: {
        type: String,
        required: true
    },
    balance: {
        type: Number,
        default: 0,
        min: [0, 'Balance cannot be negative']
    },
    paymentMethods: [{
        methodType: {
            type: String,
            enum: ['UPI', 'Bank', 'Card', 'Cash'],
            required: true
        },
        paymentIdentifier: {
            type: String,
            required: true,
            trim: true
            // UPI ID, Bank Account Number, Card last 4 digits, etc.
        },
        bankName: {
            type: String,
            trim: true
        },
        ifscCode: {
            type: String,
            trim: true
        },
        isDefault: {
            type: Boolean,
            default: false
        },
        isVerified: {
            type: Boolean,
            default: false
        },
        addedAt: {
            type: Date,
            default: Date.now
        }
    }],
    paymentLogs: [paymentLogSchema],
    totalCredits: {
        type: Number,
        default: 0
    },
    totalDebits: {
        type: Number,
        default: 0
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===================
// INDEXES
// ===================
// userId index is already created by unique: true in schema
walletSchema.index({ 'paymentLogs.timestamp': -1 });
walletSchema.index({ 'paymentLogs.productId': 1 });

// ===================
// INSTANCE METHODS
// ===================

// Add a payment method
walletSchema.methods.addPaymentMethod = async function(methodData) {
    // If this is the first payment method, make it default
    if (this.paymentMethods.length === 0) {
        methodData.isDefault = true;
    }
    
    // If setting as default, remove default from others
    if (methodData.isDefault) {
        this.paymentMethods.forEach(method => {
            method.isDefault = false;
        });
    }
    
    this.paymentMethods.push(methodData);
    await this.save();
    return this;
};

// Log a payment transaction
walletSchema.methods.logPayment = async function(paymentData) {
    const { v4: uuidv4 } = require('uuid');
    
    const paymentLog = {
        transactionId: paymentData.transactionId || uuidv4(),
        productId: paymentData.productId,
        type: paymentData.type, // CREDIT or DEBIT
        amount: paymentData.amount,
        currency: paymentData.currency || 'INR',
        from: paymentData.from,
        to: paymentData.to,
        description: paymentData.description,
        status: paymentData.status || 'COMPLETED',
        timestamp: new Date()
    };

    this.paymentLogs.push(paymentLog);

    // Update totals and balance
    if (paymentData.type === 'CREDIT') {
        this.totalCredits += paymentData.amount;
        this.balance += paymentData.amount;
    } else if (paymentData.type === 'DEBIT') {
        this.totalDebits += paymentData.amount;
        this.balance -= paymentData.amount;
    }

    await this.save();
    return paymentLog;
};

// Get payment summary
walletSchema.methods.getSummary = function() {
    return {
        userId: this.userId,
        userName: this.userName,
        userRole: this.userRole,
        balance: this.balance,
        totalCredits: this.totalCredits,
        totalDebits: this.totalDebits,
        paymentMethodsCount: this.paymentMethods.length,
        transactionsCount: this.paymentLogs.length
    };
};

// ===================
// STATIC METHODS
// ===================

// Find or create wallet for user
walletSchema.statics.findOrCreateWallet = async function(user) {
    let wallet = await this.findOne({ userId: user._id });
    
    if (!wallet) {
        wallet = new this({
            userId: user._id,
            userName: user.name,
            userRole: user.role
        });
        await wallet.save();
    }
    
    return wallet;
};

// Get wallet by userId
walletSchema.statics.getByUserId = async function(userId) {
    return await this.findOne({ userId }).populate('userId', 'name email role');
};

// ===================
// VIRTUALS
// ===================

// Recent transactions (last 10)
walletSchema.virtual('recentTransactions').get(function() {
    return this.paymentLogs
        .slice(-10)
        .reverse();
});

const Wallet = mongoose.model('Wallet', walletSchema);

module.exports = Wallet;
