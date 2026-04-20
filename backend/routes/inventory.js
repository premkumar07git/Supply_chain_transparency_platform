const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/authmiddleware');
const Inventory = require('../models/inventory');

// GET /api/inventory - Get current user's inventory
router.get('/', authMiddleware, async (req, res) => {
    try {
        if (!['Wholesaler', 'Retailer'].includes(req.user.role)) {
            return res.status(403).json({ message: 'Only Wholesalers and Retailers have inventory' });
        }
        
        const inventory = await Inventory.find({ 
            ownerId: req.user.userId,
            status: 'in_stock'
        }).sort({ receivedAt: -1 });
        
        res.json({ 
            success: true,
            inventory 
        });
    } catch (error) {
        console.error('Get inventory error:', error);
        res.status(500).json({ message: 'Failed to get inventory' });
    }
});

// POST /api/inventory - Add product to inventory
router.post('/', authMiddleware, async (req, res) => {
    try {
        if (!['Wholesaler', 'Retailer'].includes(req.user.role)) {
            return res.status(403).json({ message: 'Only Wholesalers and Retailers can add to inventory' });
        }
        
        const { 
            productId, 
            productName, 
            category, 
            quantity, 
            unit, 
            pricePerUnit, 
            farmerName, 
            farmerId, 
            qrCode,
            productData,
            productRef
        } = req.body;
        
        if (!productId || !productName) {
            return res.status(400).json({ message: 'Product ID and name are required' });
        }
        
        // Check if product already exists in inventory
        const existingItem = await Inventory.findOne({
            ownerId: req.user.userId,
            productId: productId
        });
        
        if (existingItem) {
            // Update quantity if exists
            existingItem.quantity += quantity || 1;
            await existingItem.save();
            
            return res.json({
                success: true,
                message: 'Product quantity updated in inventory',
                item: existingItem
            });
        }
        
        // Create new inventory item
        const newItem = new Inventory({
            ownerId: req.user.userId,
            ownerRole: req.user.role,
            productId,
            productRef,
            productName,
            category,
            quantity: quantity || 1,
            unit,
            pricePerUnit,
            totalValue: (quantity || 1) * (pricePerUnit || 0),
            farmerName,
            farmerId,
            qrCode,
            productData
        });
        
        await newItem.save();
        
        res.status(201).json({
            success: true,
            message: 'Product added to inventory',
            item: newItem
        });
    } catch (error) {
        console.error('Add to inventory error:', error);
        if (error.code === 11000) {
            return res.status(400).json({ message: 'Product already in inventory' });
        }
        res.status(500).json({ message: 'Failed to add to inventory' });
    }
});

// DELETE /api/inventory/:productId - Remove product from inventory
router.delete('/:productId', authMiddleware, async (req, res) => {
    try {
        if (!['Wholesaler', 'Retailer'].includes(req.user.role)) {
            return res.status(403).json({ message: 'Not authorized' });
        }
        
        const { productId } = req.params;
        
        const result = await Inventory.findOneAndDelete({
            ownerId: req.user.userId,
            productId: productId
        });
        
        if (!result) {
            return res.status(404).json({ message: 'Product not found in inventory' });
        }
        
        res.json({
            success: true,
            message: 'Product removed from inventory'
        });
    } catch (error) {
        console.error('Delete inventory item error:', error);
        res.status(500).json({ message: 'Failed to remove from inventory' });
    }
});

// PUT /api/inventory/:productId/status - Update product status (sold, shipped, etc.)
router.put('/:productId/status', authMiddleware, async (req, res) => {
    try {
        if (!['Wholesaler', 'Retailer'].includes(req.user.role)) {
            return res.status(403).json({ message: 'Not authorized' });
        }
        
        const { productId } = req.params;
        const { status } = req.body;
        
        if (!['in_stock', 'sold', 'shipped', 'expired'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }
        
        const item = await Inventory.findOneAndUpdate(
            { ownerId: req.user.userId, productId: productId },
            { status },
            { new: true }
        );
        
        if (!item) {
            return res.status(404).json({ message: 'Product not found in inventory' });
        }
        
        res.json({
            success: true,
            message: 'Product status updated',
            item
        });
    } catch (error) {
        console.error('Update inventory status error:', error);
        res.status(500).json({ message: 'Failed to update status' });
    }
});

module.exports = router;
