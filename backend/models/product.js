// Create Product schema with:
// productId (unique)
// productName
// farmerId (ref User)
// qrCodeUrl
// createdAt
// IMPORTANT: No status updates here, No pricing here

const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    productId: {
        type: String,
        required: [true, 'Product ID is required'],
        unique: true,
        trim: true,
        index: true
    },
    productName: {
        type: String,
        required: [true, 'Product name is required'],
        trim: true,
        minlength: [2, 'Product name must be at least 2 characters'],
        maxlength: [100, 'Product name cannot exceed 100 characters']
    },
    description: {
        type: String,
        trim: true,
        maxlength: [500, 'Description cannot exceed 500 characters']
    },
    category: {
        type: String,
        trim: true,
        enum: {
            values: ['Fruits', 'Vegetables', 'Grains', 'Dairy', 'Meat', 'Seafood', 'Spices', 'Other'],
            message: 'Invalid product category'
        },
        default: 'Other'
    },
    quantity: {
        type: Number,
        required: [true, 'Quantity is required'],
        min: [0, 'Quantity cannot be negative']
    },
    // Original quantity when product was created
    originalQuantity: {
        type: Number,
        min: [0, 'Original quantity cannot be negative']
    },
    // Track how much has been sold
    soldQuantity: {
        type: Number,
        default: 0,
        min: [0, 'Sold quantity cannot be negative']
    },
    unit: {
        type: String,
        required: [true, 'Unit is required'],
        enum: {
            values: ['kg', 'g', 'lb', 'oz', 'liter', 'ml', 'pieces', 'dozen', 'ton'],
            message: 'Invalid unit'
        },
        default: 'kg'
    },
    farmerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Farmer ID is required']
    },
    farmerName: {
        type: String,
        required: true
    },
    origin: {
        location: {
            type: String,
            trim: true
        },
        harvestDate: {
            type: Date
        }
    },
    qrCodeUrl: {
        type: String,
        required: [true, 'QR Code URL is required']
    },
    isActive: {
        type: Boolean,
        default: true
    },
    status: {
        type: String,
        enum: ['AVAILABLE', 'SOLD', 'RESERVED'],
        default: 'AVAILABLE'
    },
    currentHolder: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    // Track when product was sold by wholesaler (for resale scenario)
    wholesalerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    wholesalerName: {
        type: String
    },
    // Track if this is a resold product from wholesaler
    isWholesalerProduct: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true, // Adds createdAt and updatedAt automatically
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===================
// VIRTUALS
// ===================

// Virtual to get product tracking URL
productSchema.virtual('trackingUrl').get(function() {
    return `/api/transactions/${this.productId}`;
});

// ===================
// INDEXES
// ===================
// productId index is already created by unique: true in schema
productSchema.index({ farmerId: 1 });
productSchema.index({ productName: 'text', description: 'text' });
productSchema.index({ createdAt: -1 });

// ===================
// STATIC METHODS
// ===================

// Find product by productId
productSchema.statics.findByProductId = async function(productId) {
    return await this.findOne({ productId });
};

// Get all products by farmer
productSchema.statics.getByFarmer = async function(farmerId) {
    return await this.find({ farmerId, isActive: true }).sort({ createdAt: -1 });
};

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
