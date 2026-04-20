// Create wallet routes:
// POST /wallet/add
// POST /wallet/payment
// GET /wallet/:userId

const express = require('express');
const router = express.Router();
const {
    addPaymentMethod,
    logPayment,
    getWalletSummary,
    getMyWallet,
    getProductPayments,
    removePaymentMethod,
    getAllWallets,
    splitPayment
} = require('../controllers/walletController');
const { authMiddleware } = require('../middleware/authmiddleware');
const { roleMiddleware, roles, supplyChainActors } = require('../middleware/rolemiddleware');

// Protected routes
// GET /api/wallet/me - Get my wallet
router.get('/me', authMiddleware, getMyWallet);

// POST /api/wallet/add - Add payment method
router.post('/add', authMiddleware, addPaymentMethod);

// POST /api/wallet/payment - Log a payment
router.post('/payment', authMiddleware, logPayment);

// POST /api/wallet/split-payment - Split payment to multiple users
router.post('/split-payment', authMiddleware, splitPayment);

// GET /api/wallet/product/:productId - Get payment history for product
router.get('/product/:productId', authMiddleware, getProductPayments);

// DELETE /api/wallet/payment-method/:methodId - Remove payment method
router.delete('/payment-method/:methodId', authMiddleware, removePaymentMethod);

// GET /api/wallet/:userId - Get wallet summary (own wallet or admin)
router.get('/:userId', authMiddleware, getWalletSummary);

// Admin routes
// GET /api/wallet/admin/all - Get all wallets (Admin only)
router.get('/admin/all', authMiddleware, roleMiddleware(roles.ADMIN), getAllWallets);

module.exports = router;
