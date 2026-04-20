// Notification model for storing notifications to users
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'User ID is required'],
        index: true
    },
    type: {
        type: String,
        required: [true, 'Notification type is required'],
        enum: {
            values: [
                'TRANSPORT_ACCEPTED',
                'PRODUCT_DELIVERED',
                'PRODUCT_PICKED_UP',
                'PAYMENT_RECEIVED',
                'QUALITY_CHECK',
                'OWNERSHIP_TRANSFERRED',
                'PURCHASE_REQUEST',
                'PURCHASE_ACCEPTED',
                'PURCHASE_REJECTED',
                'REQUEST_ACCEPTED',
                'REQUEST_REJECTED',
                'GENERAL'
            ],
            message: 'Invalid notification type'
        }
    },
    title: {
        type: String,
        required: [true, 'Title is required'],
        trim: true
    },
    message: {
        type: String,
        required: [true, 'Message is required'],
        trim: true
    },
    productId: {
        type: String,
        trim: true
    },
    productName: {
        type: String,
        trim: true
    },
    fromUser: {
        userId: mongoose.Schema.Types.ObjectId,
        name: String,
        role: String
    },
    isRead: {
        type: Boolean,
        default: false
    },
    readAt: {
        type: Date
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Index for faster queries
notificationSchema.index({ userId: 1, isRead: 1 });
notificationSchema.index({ createdAt: -1 });

// Static method to create notification
notificationSchema.statics.createNotification = async function(data) {
    const notification = new this(data);
    await notification.save();
    return notification;
};

// Static method to get unread count
notificationSchema.statics.getUnreadCount = async function(userId) {
    return await this.countDocuments({ userId, isRead: false });
};

// Static method to mark as read
notificationSchema.statics.markAsRead = async function(notificationId, userId) {
    return await this.findOneAndUpdate(
        { _id: notificationId, userId },
        { isRead: true, readAt: new Date() },
        { new: true }
    );
};

// Static method to mark all as read
notificationSchema.statics.markAllAsRead = async function(userId) {
    return await this.updateMany(
        { userId, isRead: false },
        { isRead: true, readAt: new Date() }
    );
};

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
