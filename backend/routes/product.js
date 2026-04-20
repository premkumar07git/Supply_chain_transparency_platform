// Create product routes:
// POST /products -> Farmer
// GET /products/:id -> Public

const express = require('express');
const router = express.Router();
const {
    createProduct,
    getProductById,
    getAllProducts,
    getProductsByFarmer,
    getMyProducts,
    regenerateQR,
    deleteProduct,
    getSoldProductsForTransport,
    assignTransporterToProduct
} = require('../controllers/productcontroller');
const { authMiddleware, optionalAuth } = require('../middleware/authmiddleware');
const { roleMiddleware, roles } = require('../middleware/rolemiddleware');

// Public routes
// GET /api/products - Get all products (Public)
router.get('/', optionalAuth, getAllProducts);

// Protected routes - MUST be before /:id route
// GET /api/products/my/list - Get my products (Farmer)
router.get('/my/list', authMiddleware, roleMiddleware(roles.FARMER), getMyProducts);

// GET /api/products/sold-for-transport - Get all sold products for transporters (MUST be before /:id)
router.get('/sold-for-transport', authMiddleware, roleMiddleware(roles.TRANSPORTER), getSoldProductsForTransport);

// GET /api/products/farmer/:farmerId - Get products by farmer
router.get('/farmer/:farmerId', authMiddleware, getProductsByFarmer);

// POST /api/products - Create product (Farmer only)
router.post('/', authMiddleware, roleMiddleware(roles.FARMER), createProduct);

// POST /api/products/:id/regenerate-qr - Regenerate QR code (Farmer)
router.post('/:id/regenerate-qr', authMiddleware, roleMiddleware(roles.FARMER), regenerateQR);

// DELETE /api/products/:id - Delete product (Farmer only - own products)
router.delete('/:id', authMiddleware, roleMiddleware(roles.FARMER), deleteProduct);

// PATCH /api/products/:id/assign-transporter - Transporter accepts a product for transport
router.patch('/:id/assign-transporter', authMiddleware, roleMiddleware(roles.TRANSPORTER), assignTransporterToProduct);

// GET /api/products/:id - Get product by ID (Public) - MUST be last
router.get('/:id', optionalAuth, getProductById);

module.exports = router;
