const express = require('express');
const router = express.Router();
const {
    createRequest,
    getIncomingRequests,
    getMyRequests,
    acceptRequest,
    rejectRequest,
    cancelRequest,
    getSoldProducts
} = require('../controllers/purchaseRequestController');
const { authMiddleware } = require('../middleware/authmiddleware');
const { roleMiddleware, roles } = require('../middleware/rolemiddleware');

// Create a purchase request (Wholesaler, Retailer)
router.post(
    '/create',
    authMiddleware,
    roleMiddleware(roles.WHOLESALER, roles.RETAILER),
    createRequest
);

// Get incoming requests (Farmer, Wholesaler)
router.get(
    '/incoming',
    authMiddleware,
    roleMiddleware(roles.FARMER, roles.WHOLESALER),
    getIncomingRequests
);

// Get my requests (Wholesaler, Retailer)
router.get(
    '/my-requests',
    authMiddleware,
    roleMiddleware(roles.WHOLESALER, roles.RETAILER),
    getMyRequests
);

// Accept a request (Farmer, Wholesaler)
router.put(
    '/accept/:requestId',
    authMiddleware,
    roleMiddleware(roles.FARMER, roles.WHOLESALER),
    acceptRequest
);

// Reject a request (Farmer, Wholesaler)
router.put(
    '/reject/:requestId',
    authMiddleware,
    roleMiddleware(roles.FARMER, roles.WHOLESALER),
    rejectRequest
);

// Cancel my request (Wholesaler, Retailer)
router.put(
    '/cancel/:requestId',
    authMiddleware,
    roleMiddleware(roles.WHOLESALER, roles.RETAILER),
    cancelRequest
);

// Get sold products
router.get(
    '/sold-products',
    authMiddleware,
    roleMiddleware(roles.FARMER, roles.WHOLESALER),
    getSoldProducts
);

module.exports = router;
