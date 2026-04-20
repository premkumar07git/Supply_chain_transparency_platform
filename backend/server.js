// Create an Express server with:
// - dotenv configuration
// - MongoDB connection
// - JSON body parsing
// - Central error handling
// - Route mounting for auth, product, transaction, and wallet
// - Server should start on configurable PORT

const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const connectDB = require('./config/db');

// Import routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/product');
const transactionRoutes = require('./routes/transaction');
const walletRoutes = require('./routes/wallet');
const inventoryRoutes = require('./routes/inventory');
const notificationRoutes = require('./routes/notification');
const purchaseRequestRoutes = require('./routes/purchaseRequest');

// Initialize Express app
const app = express();

// Connect to MongoDB
connectDB();

// ===================
// MIDDLEWARE
// ===================

// CORS configuration
app.use(cors({
    origin: env.FRONTEND_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging middleware (development only)
if (env.NODE_ENV === 'development') {
    app.use((req, res, next) => {
        console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
        next();
    });
}

// ===================
// ROUTES
// ===================

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Supply Chain API is running',
        timestamp: new Date().toISOString(),
        environment: env.NODE_ENV
    });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/purchase-request', purchaseRequestRoutes);

// ===================
// ERROR HANDLING
// ===================

// 404 handler - Route not found
app.use((req, res, next) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} not found`
    });
});

// Central error handling middleware
app.use((err, req, res, next) => {
    console.error('❌ Error:', err);

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        const messages = Object.values(err.errors).map(e => e.message);
        return res.status(400).json({
            success: false,
            message: 'Validation Error',
            errors: messages
        });
    }

    // Mongoose duplicate key error
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        return res.status(400).json({
            success: false,
            message: `Duplicate value for field: ${field}`
        });
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
            success: false,
            message: 'Invalid token'
        });
    }

    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
            success: false,
            message: 'Token expired'
        });
    }

    // Default error
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error',
        ...(env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// ===================
// START SERVER
// ===================

const PORT = env.PORT;

app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════╗
║       🚀 Supply Chain Backend Server Started           ║
╠════════════════════════════════════════════════════════╣
║  Port:        ${PORT}                                      ║
║  Environment: ${env.NODE_ENV.padEnd(20)}               ║
║  API URL:     http://localhost:${PORT}/api                 ║
╚════════════════════════════════════════════════════════╝
    `);
});

module.exports = app;
