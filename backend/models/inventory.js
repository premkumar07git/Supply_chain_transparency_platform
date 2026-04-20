const mongoose = require('mongoose');

const inventoryItemSchema = new mongoose.Schema({
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  ownerRole: {
    type: String,
    enum: ['Wholesaler', 'Retailer'],
    required: true
  },
  productId: {
    type: String,
    required: true
  },
  productRef: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  },
  productName: {
    type: String,
    required: true
  },
  category: String,
  quantity: {
    type: Number,
    default: 1
  },
  unit: String,
  pricePerUnit: Number,
  totalValue: Number,
  farmerName: String,
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  receivedAt: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['in_stock', 'sold', 'shipped', 'expired'],
    default: 'in_stock'
  },
  qrCode: String,
  productData: {
    type: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Compound index to prevent duplicate entries
inventoryItemSchema.index({ ownerId: 1, productId: 1 }, { unique: true });

module.exports = mongoose.model('Inventory', inventoryItemSchema);
