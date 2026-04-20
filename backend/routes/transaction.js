// Create transaction routes:
// POST /transactions/logistics/:productId
// POST /transactions/pricing/:productId
// GET /transactions/:productId

const express = require('express');
const router = express.Router();
const {
    addLogisticsUpdate,
    addPricingUpdate,
    getProductHistory,
    addQualityCheck,
    transferOwnership,
    verifyChain,
    getAllTransactions,
    addFarmerUpdate,
    getReadyForTransport,
    acceptDelivery,
    getTransporterDeliveries
} = require('../controllers/transactionController');
const { authMiddleware, optionalAuth } = require('../middleware/authmiddleware');
const { roleMiddleware, roles, supplyChainActors, sellers } = require('../middleware/rolemiddleware');

// Protected routes - MUST come before /:productId route
// GET /api/transactions/verify/:productId - Verify chain integrity (Public)
router.get('/verify/:productId', optionalAuth, verifyChain);

// Protected routes - Get products ready for transport (Transporter only)
// GET /api/transactions/ready-for-transport
router.get(
    '/ready/transport',
    authMiddleware,
    roleMiddleware(roles.TRANSPORTER),
    getReadyForTransport
);

// Protected routes - Get transporter's current deliveries (Transporter only)
// GET /api/transactions/my-deliveries
router.get(
    '/my-deliveries',
    authMiddleware,
    roleMiddleware(roles.TRANSPORTER),
    getTransporterDeliveries
);

// Admin routes - Get all transactions (Admin only) - MUST be before /:productId
// GET /api/transactions - Get all transactions (Admin only)
router.get(
    '/', 
    authMiddleware, 
    roleMiddleware(roles.ADMIN), 
    getAllTransactions
);

// Protected routes - Accept delivery (Transporter only)
// POST /api/transactions/accept-delivery/:productId
router.post(
    '/accept-delivery/:productId',
    authMiddleware,
    roleMiddleware(roles.TRANSPORTER),
    acceptDelivery
);

// Protected routes - Logistics
// POST /api/transactions/logistics/:productId - Add logistics update (Transporter only)
router.post(
    '/logistics/:productId', 
    authMiddleware, 
    roleMiddleware(roles.TRANSPORTER), 
    addLogisticsUpdate
);

// Protected routes - Farmer Update
// POST /api/transactions/farmer/:productId - Add farmer update (Farmer only)
router.post(
    '/farmer/:productId',
    authMiddleware,
    roleMiddleware(roles.FARMER),
    addFarmerUpdate
);

// Protected routes - Pricing
// POST /api/transactions/pricing/:productId - Add pricing update (Wholesaler/Retailer)
router.post(
    '/pricing/:productId', 
    authMiddleware, 
    roleMiddleware(roles.WHOLESALER, roles.RETAILER), 
    addPricingUpdate
);

// Protected routes - Quality Check (Any supply chain actor)
router.post(
    '/quality/:productId',
    authMiddleware,
    roleMiddleware(...supplyChainActors, roles.ADMIN),
    addQualityCheck
);

// Protected routes - Transfer Ownership
router.post(
    '/transfer/:productId',
    authMiddleware,
    roleMiddleware(...supplyChainActors),
    transferOwnership
);

// Public routes - MUST come last
// GET /api/transactions/:productId - Get product history (Public)
router.get('/:productId', optionalAuth, getProductHistory);

module.exports = router;
