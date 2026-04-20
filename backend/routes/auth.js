// Create auth routes:
// POST /register
// POST /login

const express = require('express');
const router = express.Router();
const { 
    registerUser, 
    loginUser, 
    getMe, 
    updateProfile,
    getAllUsers,
    getSupplyChainUsers
} = require('../controllers/authcontroller');
const { authMiddleware } = require('../middleware/authmiddleware');
const { roleMiddleware, roles } = require('../middleware/rolemiddleware');

// Public routes
// POST /api/auth/register - Register new user
router.post('/register', registerUser);

// POST /api/auth/login - Login user
router.post('/login', loginUser);

// Protected routes
// GET /api/auth/me - Get current user profile
router.get('/me', authMiddleware, getMe);

// PUT /api/auth/me - Update current user profile
router.put('/me', authMiddleware, updateProfile);

// GET /api/auth/supply-chain-users - Get Farmers, Transporters, Wholesalers for split payment
router.get('/supply-chain-users', authMiddleware, getSupplyChainUsers);

// Admin routes
// GET /api/auth/users - Get all users (Admin only)
router.get('/users', authMiddleware, roleMiddleware(roles.ADMIN), getAllUsers);

// Transporter License Routes
const User = require('../models/user');

// POST /api/auth/upload-license - Upload driving license (Transporter only)
router.post('/upload-license', authMiddleware, async (req, res) => {
    try {
        const { fileName, fileData, fileType } = req.body;
        
        if (req.user.role !== 'Transporter') {
            return res.status(403).json({ message: 'Only transporters can upload driving license' });
        }
        
        if (!fileName || !fileData || !fileType) {
            return res.status(400).json({ message: 'Missing required fields' });
        }
        
        await User.findByIdAndUpdate(req.user.userId, {
            drivingLicense: {
                fileName,
                fileData,
                fileType,
                uploadedAt: new Date(),
                verified: false
            }
        });
        
        res.json({ 
            message: 'License uploaded successfully',
            license: {
                fileName,
                fileType,
                uploadedAt: new Date(),
                verified: false
            }
        });
    } catch (error) {
        console.error('Upload license error:', error);
        res.status(500).json({ message: 'Failed to upload license' });
    }
});

// GET /api/auth/transporter-license/:transporterId - Get transporter license
router.get('/transporter-license/:transporterId', authMiddleware, async (req, res) => {
    try {
        const transporter = await User.findById(req.params.transporterId);
        
        if (!transporter || transporter.role !== 'Transporter') {
            return res.status(404).json({ message: 'Transporter not found' });
        }
        
        if (!transporter.drivingLicense?.fileData) {
            return res.status(404).json({ message: 'No license uploaded' });
        }
        
        res.json({
            transporterName: transporter.name,
            license: {
                fileName: transporter.drivingLicense.fileName,
                fileData: transporter.drivingLicense.fileData,
                fileType: transporter.drivingLicense.fileType,
                uploadedAt: transporter.drivingLicense.uploadedAt,
                verified: transporter.drivingLicense.verified
            }
        });
    } catch (error) {
        console.error('Get license error:', error);
        res.status(500).json({ message: 'Failed to get license' });
    }
});

// GET /api/auth/my-license - Get current user's license (for transporters)
router.get('/my-license', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'Transporter') {
            return res.status(403).json({ message: 'Only transporters have licenses' });
        }
        
        const user = await User.findById(req.user.userId);
        
        if (!user.drivingLicense?.fileData) {
            return res.status(404).json({ message: 'No license uploaded' });
        }
        
        res.json({
            license: {
                fileName: user.drivingLicense.fileName,
                fileData: user.drivingLicense.fileData,
                fileType: user.drivingLicense.fileType,
                uploadedAt: user.drivingLicense.uploadedAt,
                verified: user.drivingLicense.verified
            }
        });
    } catch (error) {
        console.error('Get my license error:', error);
        res.status(500).json({ message: 'Failed to get license' });
    }
});

// GET /api/auth/pending-transporters - Get transporters with pending license verification
router.get('/pending-transporters', authMiddleware, async (req, res) => {
    try {
        // Only Farmer and Wholesaler can verify transporters
        if (!['Farmer', 'Wholesaler', 'Admin'].includes(req.user.role)) {
            return res.status(403).json({ message: 'Not authorized to view pending verifications' });
        }
        
        // First, let's see all transporters with licenses
        const allTransportersWithLicense = await User.find({
            role: 'Transporter',
            'drivingLicense.fileData': { $exists: true }
        }).select('_id name drivingLicense.verified drivingLicense.fileName');
        
        console.log('All transporters with license:', allTransportersWithLicense.map(t => ({
            id: t._id,
            name: t.name,
            verified: t.drivingLicense?.verified,
            fileName: t.drivingLicense?.fileName
        })));
        
        // Find transporters who have uploaded a license but are not yet verified
        const pendingTransporters = await User.find({
            role: 'Transporter',
            'drivingLicense.fileData': { $exists: true, $ne: null, $ne: '' },
            'drivingLicense.verified': { $ne: true }
        }).select('_id name email phone drivingLicense.fileName drivingLicense.fileType drivingLicense.uploadedAt drivingLicense.verified');
        
        console.log('Pending transporters found:', pendingTransporters.length);
        
        res.json({
            transporters: pendingTransporters.map(t => ({
                _id: t._id,
                name: t.name,
                email: t.email,
                phone: t.phone,
                license: {
                    fileName: t.drivingLicense?.fileName,
                    fileType: t.drivingLicense?.fileType,
                    uploadedAt: t.drivingLicense?.uploadedAt,
                    verified: t.drivingLicense?.verified || false
                }
            }))
        });
    } catch (error) {
        console.error('Get pending transporters error:', error);
        res.status(500).json({ message: 'Failed to get pending transporters' });
    }
});

// GET /api/auth/verified-transporters - Get verified transporters
router.get('/verified-transporters', authMiddleware, async (req, res) => {
    try {
        const verifiedTransporters = await User.find({
            role: 'Transporter',
            'drivingLicense.verified': true
        }).select('_id name email phone drivingLicense.fileName drivingLicense.uploadedAt drivingLicense.verifiedBy drivingLicense.verifiedAt');
        
        res.json({
            transporters: verifiedTransporters.map(t => ({
                _id: t._id,
                name: t.name,
                email: t.email,
                phone: t.phone,
                license: {
                    fileName: t.drivingLicense?.fileName,
                    uploadedAt: t.drivingLicense?.uploadedAt,
                    verifiedBy: t.drivingLicense?.verifiedBy,
                    verifiedAt: t.drivingLicense?.verifiedAt,
                    verified: true
                }
            }))
        });
    } catch (error) {
        console.error('Get verified transporters error:', error);
        res.status(500).json({ message: 'Failed to get verified transporters' });
    }
});

// PUT /api/auth/verify-transporter/:transporterId - Verify a transporter's license
router.put('/verify-transporter/:transporterId', authMiddleware, async (req, res) => {
    try {
        // Only Farmer and Wholesaler can verify transporters
        if (!['Farmer', 'Wholesaler', 'Admin'].includes(req.user.role)) {
            return res.status(403).json({ message: 'Not authorized to verify transporters' });
        }
        
        const transporter = await User.findById(req.params.transporterId);
        
        if (!transporter || transporter.role !== 'Transporter') {
            return res.status(404).json({ message: 'Transporter not found' });
        }
        
        if (!transporter.drivingLicense?.fileData) {
            return res.status(400).json({ message: 'No license uploaded for this transporter' });
        }
        
        if (transporter.drivingLicense.verified) {
            return res.status(400).json({ message: 'License already verified' });
        }
        
        // Update verification status
        await User.findByIdAndUpdate(req.params.transporterId, {
            'drivingLicense.verified': true,
            'drivingLicense.verifiedBy': req.user.userId,
            'drivingLicense.verifiedAt': new Date(),
            'drivingLicense.verifierName': req.user.name,
            'drivingLicense.verifierRole': req.user.role
        });
        
        res.json({ 
            message: 'Transporter license verified successfully',
            transporter: {
                _id: transporter._id,
                name: transporter.name,
                verified: true,
                verifiedBy: req.user.name,
                verifiedAt: new Date()
            }
        });
    } catch (error) {
        console.error('Verify transporter error:', error);
        res.status(500).json({ message: 'Failed to verify transporter' });
    }
});

module.exports = router;
