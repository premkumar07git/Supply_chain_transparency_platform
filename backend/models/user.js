// Create a User schema with:
// name, email, password, role
// Password must be hashed using bcrypt before save
// Roles: Farmer, Transporter, Wholesaler, Retailer, Consumer, Admin

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
        minlength: [2, 'Name must be at least 2 characters'],
        maxlength: [50, 'Name cannot exceed 50 characters']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        trim: true,
        lowercase: true,
        match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: [6, 'Password must be at least 6 characters'],
        select: false // Password is NOT returned in queries by default
    },
    role: {
        type: String,
        required: [true, 'Role is required'],
        enum: {
            values: ['Farmer', 'Transporter', 'Wholesaler', 'Retailer', 'Consumer', 'Admin'],
            message: 'Role must be one of: Farmer, Transporter, Wholesaler, Retailer, Consumer, Admin'
        }
    },
    isActive: {
        type: Boolean,
        default: true
    },
    phone: {
        type: String,
        trim: true
    },
    address: {
        type: String,
        trim: true
    },
    // Transporter-specific fields
    drivingLicense: {
        fileName: String,
        fileData: String,  // Base64 encoded file
        fileType: String,  // 'image/jpeg', 'image/png', 'application/pdf'
        uploadedAt: Date,
        verified: {
            type: Boolean,
            default: false
        },
        verifiedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        verifiedAt: Date,
        verifierName: String,
        verifierRole: String
    }
}, {
    timestamps: true, // Adds createdAt and updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===================
// PRE-SAVE HOOK - Hash password before saving
// ===================
userSchema.pre('save', async function() {
    // Only hash the password if it has been modified (or is new)
    if (!this.isModified('password')) {
        return;
    }

    // Generate salt and hash password
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
});

// ===================
// INSTANCE METHODS
// ===================

// Compare entered password with hashed password
userSchema.methods.comparePassword = async function(enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

// Return user object without password
userSchema.methods.toJSON = function() {
    const userObject = this.toObject();
    delete userObject.password;
    return userObject;
};

// ===================
// STATIC METHODS
// ===================

// Find user by email with password (for login)
userSchema.statics.findByCredentials = async function(email, password) {
    const user = await this.findOne({ email }).select('+password');
    
    if (!user) {
        throw new Error('Invalid email or password');
    }

    const isMatch = await user.comparePassword(password);
    
    if (!isMatch) {
        throw new Error('Invalid email or password');
    }

    return user;
};

// ===================
// INDEXES
// ===================
// email index is already created by unique: true in schema
userSchema.index({ role: 1 });

const User = mongoose.model('User', userSchema);

module.exports = User;
