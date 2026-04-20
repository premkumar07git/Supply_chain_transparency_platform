const mongoose = require('mongoose');

const purchaseRequestSchema = new mongoose.Schema({
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    requesterId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    requesterRole: {
        type: String,
        enum: ['wholesaler', 'retailer'],
        required: true
    },
    ownerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    ownerRole: {
        type: String,
        enum: ['farmer', 'wholesaler'],
        required: true
    },
    requestedQuantity: {
        type: Number,
        required: true,
        min: 1
    },
    offeredPrice: {
        type: Number,
        required: true,
        min: 0
    },
    status: {
        type: String,
        enum: ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED'],
        default: 'PENDING'
    },
    message: {
        type: String,
        maxlength: 500
    },
    responseMessage: {
        type: String,
        maxlength: 500
    }
}, { timestamps: true });

// Get pending requests for a product owner
purchaseRequestSchema.statics.getIncomingRequests = async function(ownerId) {
    return this.find({ ownerId, status: 'PENDING' })
        .populate('productId', 'productName category quantity unit')
        .populate('requesterId', 'username email role')
        .sort({ createdAt: -1 });
};

// Get requests made by a user
purchaseRequestSchema.statics.getMyRequests = async function(requesterId) {
    return this.find({ requesterId })
        .populate('productId', 'productName category quantity unit')
        .populate('ownerId', 'username email role')
        .sort({ createdAt: -1 });
};

module.exports = mongoose.model('PurchaseRequest', purchaseRequestSchema);
