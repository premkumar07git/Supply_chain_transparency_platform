const PurchaseRequest = require('../models/purchaseRequest');
const Product = require('../models/product');
const Notification = require('../models/notification');
const Transaction = require('../models/transaction');
const crypto = require('crypto');

// Create a purchase request
const createRequest = async (req, res) => {
    try {
        const { productId, requestedQuantity, offeredPrice, message } = req.body;
        const requesterId = req.user.userId;
        const requesterRole = req.user.role.toLowerCase(); // Convert to lowercase for enum

        // Find the product
        const product = await Product.findById(productId).populate('farmerId', 'username');
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        // Check if product is available
        if (product.status === 'SOLD') {
            return res.status(400).json({ message: 'Product is already sold' });
        }

        // Check quantity
        if (requestedQuantity > product.quantity) {
            return res.status(400).json({ message: 'Requested quantity exceeds available quantity' });
        }

        // Determine owner based on current product holder
        let ownerId, ownerRole;
        if (product.currentHolder) {
            ownerId = product.currentHolder;
            // Need to determine owner role - for now assume wholesaler if currentHolder exists
            ownerRole = 'wholesaler';
        } else {
            ownerId = product.farmerId._id || product.farmerId;
            ownerRole = 'farmer';
        }

        // Check if user already has a pending request for this product
        const existingRequest = await PurchaseRequest.findOne({
            productId,
            requesterId,
            status: 'PENDING'
        });

        if (existingRequest) {
            return res.status(400).json({ message: 'You already have a pending request for this product' });
        }

        // Create the request
        const purchaseRequest = new PurchaseRequest({
            productId,
            requesterId,
            requesterRole,
            ownerId,
            ownerRole,
            requestedQuantity,
            offeredPrice,
            message
        });

        await purchaseRequest.save();

        // Send notification to owner
        await Notification.createNotification({
            userId: ownerId,
            type: 'PURCHASE_REQUEST',
            title: 'New Purchase Request',
            message: `You have a new purchase request for ${product.productName} (${requestedQuantity} ${product.unit}) at ₹${offeredPrice}`,
            productId: productId,
            productName: product.productName,
            fromUser: {
                userId: requesterId,
                name: req.user.username,
                role: requesterRole
            }
        });

        res.status(201).json({
            message: 'Purchase request sent successfully',
            request: purchaseRequest
        });
    } catch (error) {
        console.error('Create request error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get incoming requests (for farmer/wholesaler)
const getIncomingRequests = async (req, res) => {
    try {
        const ownerId = req.user.userId;
        const requests = await PurchaseRequest.getIncomingRequests(ownerId);
        res.json(requests);
    } catch (error) {
        console.error('Get incoming requests error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get my requests (for wholesaler/retailer)
const getMyRequests = async (req, res) => {
    try {
        const requesterId = req.user.userId;
        const requests = await PurchaseRequest.getMyRequests(requesterId);
        res.json(requests);
    } catch (error) {
        console.error('Get my requests error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Accept a purchase request
const acceptRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const { responseMessage } = req.body;
        const ownerId = req.user.userId;

        const request = await PurchaseRequest.findById(requestId)
            .populate('productId')
            .populate('requesterId', 'username email');

        if (!request) {
            return res.status(404).json({ message: 'Request not found' });
        }

        if (request.ownerId.toString() !== ownerId.toString()) {
            return res.status(403).json({ message: 'Not authorized to accept this request' });
        }

        if (request.status !== 'PENDING') {
            return res.status(400).json({ message: 'Request is no longer pending' });
        }

        const product = request.productId;

        // Check if enough quantity available
        if (request.requestedQuantity > product.quantity) {
            return res.status(400).json({ message: 'Not enough quantity available' });
        }

        // Update product quantity and sold quantity
        const remainingQuantity = product.quantity - request.requestedQuantity;
        
        // Track sold quantity
        product.soldQuantity = (product.soldQuantity || 0) + request.requestedQuantity;
        
        if (remainingQuantity === 0) {
            // Mark product as sold
            product.status = 'SOLD';
            product.quantity = 0;
            product.currentHolder = request.requesterId;
        } else {
            // Reduce quantity
            product.quantity = remainingQuantity;
        }
        
        await product.save();

        // Update request status
        request.status = 'ACCEPTED';
        request.responseMessage = responseMessage;
        await request.save();

        // Reject all other pending requests for this product if sold
        if (remainingQuantity === 0) {
            await PurchaseRequest.updateMany(
                { productId: product._id, status: 'PENDING', _id: { $ne: requestId } },
                { status: 'REJECTED', responseMessage: 'Product has been sold to another buyer' }
            );
        }

        // Create transaction record
        const lastTransaction = await Transaction.findOne({ productId: product.productId })
            .sort({ createdAt: -1 });

        const previousHash = lastTransaction?.currentHash || 'GENESIS';
        
        const transactionData = {
            productId: product.productId,
            actorId: ownerId,
            actorName: req.user.username || 'Owner',
            actorRole: req.user.role,
            actionType: 'OWNERSHIP_TRANSFERRED',
            data: {
                action: 'SOLD',
                fromLocation: product.location || 'Owner Location',
                toLocation: 'Buyer Location',
                quantity: request.requestedQuantity,
                price: request.offeredPrice,
                buyerId: request.requesterId._id,
                buyerName: request.requesterId.username,
                notes: `Sold to ${request.requesterId.username} for ₹${request.offeredPrice}`
            },
            previousHash: previousHash
        };

        // Generate hash
        const hashData = JSON.stringify({
            ...transactionData,
            timestamp: new Date().toISOString()
        });
        transactionData.currentHash = crypto.createHash('sha256').update(hashData).digest('hex');

        await Transaction.create(transactionData);

        // Notify the buyer
        await Notification.createNotification({
            userId: request.requesterId,
            type: 'REQUEST_ACCEPTED',
            title: 'Purchase Request Accepted!',
            message: `Your request for ${product.productName} (${request.requestedQuantity} ${product.unit}) has been accepted!`,
            productId: product._id,
            productName: product.productName,
            fromUser: {
                userId: ownerId,
                role: 'owner'
            }
        });

        // Notify other requesters if product is sold
        if (remainingQuantity === 0) {
            const otherRequests = await PurchaseRequest.find({
                productId: product._id,
                status: 'REJECTED',
                _id: { $ne: requestId }
            });

            for (const otherReq of otherRequests) {
                await Notification.createNotification({
                    userId: otherReq.requesterId,
                    type: 'REQUEST_REJECTED',
                    title: 'Purchase Request Rejected',
                    message: `Your request for ${product.productName} was rejected - product sold to another buyer`,
                    productId: product._id,
                    productName: product.productName,
                    fromUser: {
                        userId: ownerId,
                        role: 'owner'
                    }
                });
            }
        }

        res.json({
            message: 'Request accepted successfully',
            request,
            remainingQuantity
        });
    } catch (error) {
        console.error('Accept request error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Reject a purchase request
const rejectRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const { responseMessage } = req.body;
        const ownerId = req.user.userId;

        const request = await PurchaseRequest.findById(requestId)
            .populate('productId', 'name');

        if (!request) {
            return res.status(404).json({ message: 'Request not found' });
        }

        if (request.ownerId.toString() !== ownerId.toString()) {
            return res.status(403).json({ message: 'Not authorized to reject this request' });
        }

        if (request.status !== 'PENDING') {
            return res.status(400).json({ message: 'Request is no longer pending' });
        }

        request.status = 'REJECTED';
        request.responseMessage = responseMessage || 'Request rejected by owner';
        await request.save();

        // Notify the requester
        await Notification.createNotification({
            userId: request.requesterId,
            type: 'REQUEST_REJECTED',
            title: 'Purchase Request Rejected',
            message: `Your request for ${request.productId.productName} has been rejected. ${responseMessage || ''}`,
            productId: request.productId._id,
            productName: request.productId.productName,
            fromUser: {
                userId: ownerId,
                role: 'owner'
            }
        });

        res.json({
            message: 'Request rejected',
            request
        });
    } catch (error) {
        console.error('Reject request error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Cancel my request
const cancelRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const requesterId = req.user.userId;

        const request = await PurchaseRequest.findById(requestId);

        if (!request) {
            return res.status(404).json({ message: 'Request not found' });
        }

        if (request.requesterId.toString() !== requesterId.toString()) {
            return res.status(403).json({ message: 'Not authorized to cancel this request' });
        }

        if (request.status !== 'PENDING') {
            return res.status(400).json({ message: 'Can only cancel pending requests' });
        }

        request.status = 'CANCELLED';
        await request.save();

        res.json({
            message: 'Request cancelled',
            request
        });
    } catch (error) {
        console.error('Cancel request error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get sold products for a user
const getSoldProducts = async (req, res) => {
    try {
        const userId = req.user.userId;
        
        const soldProducts = await Product.find({
            $or: [
                { farmerId: userId, soldQuantity: { $gt: 0 } },
                { currentHolder: userId, soldQuantity: { $gt: 0 } }
            ]
        }).populate('farmerId', 'username');

        // Get transaction details for sold products
        const soldWithDetails = await Promise.all(soldProducts.map(async (product) => {
            const soldTransaction = await Transaction.findOne({
                productId: product.productId,
                actionType: 'OWNERSHIP_TRANSFERRED'
            }).populate('data.buyerId', 'username email role');

            return {
                ...product.toObject(),
                soldTo: soldTransaction?.data?.buyerId,
                soldPrice: soldTransaction?.data?.price,
                soldQuantity: soldTransaction?.data?.quantity,
                soldDate: soldTransaction?.timestamp
            };
        }));

        res.json(soldWithDetails);
    } catch (error) {
        console.error('Get sold products error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = {
    createRequest,
    getIncomingRequests,
    getMyRequests,
    acceptRequest,
    rejectRequest,
    cancelRequest,
    getSoldProducts
};
