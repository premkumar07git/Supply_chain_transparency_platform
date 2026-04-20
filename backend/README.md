# 🚛 Supply Chain Management System

A comprehensive blockchain-inspired supply chain management backend with product traceability, role-based access control, and immutable transaction logs.

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Architecture](#-architecture)
- [Core Concepts](#-core-concepts)
- [API Reference](#-api-reference)
- [Setup & Installation](#-setup--installation)
- [Features Checklist](#-features-checklist)
- [Security](#-security-features)
- [Testing](#-testing-the-api)

---

## 🎯 Overview

This backend system provides end-to-end supply chain tracking from **Farmer to Consumer**. Every product movement, quality check, and payment is recorded in an **append-only, hash-linked transaction log** - similar to blockchain technology but without the overhead of distributed consensus.

### Key Roles

| Role | Description | Permissions |
|------|-------------|-------------|
| **Farmer** | Creates products, generates QR codes | Create products, view own products |
| **Transporter** | Handles logistics | Add logistics updates (pickup, transit, delivery) |
| **Wholesaler** | Bulk distribution | Receive products, set pricing, sell to retailers |
| **Retailer** | Sells to consumers | Receive products, set retail prices, sell to consumers |
| **Consumer** | End user | View product history, verify authenticity |
| **Admin** | System administrator | Full access, audit trails |

---

## 🏗️ Architecture

```
backend/
│
├── config/
│   ├── db.js           # MongoDB connection
│   └── env.js          # Environment configuration
│
├── models/
│   ├── user.js         # User schema with bcrypt hashing
│   ├── product.js      # Product identity (no status/pricing)
│   ├── transaction.js  # Append-only transaction logs
│   └── wallet.js       # Payment methods & logs
│
├── controllers/
│   ├── authcontroller.js       # Register, login, profile
│   ├── productcontroller.js    # CRUD for products
│   ├── transactionController.js # Supply chain updates
│   └── walletController.js     # Payment management
│
├── middleware/
│   ├── authmiddleware.js  # JWT verification
│   └── rolemiddleware.js  # Role-based access
│
├── routes/
│   ├── auth.js         # /api/auth/*
│   ├── product.js      # /api/products/*
│   ├── transaction.js  # /api/transactions/*
│   └── wallet.js       # /api/wallet/*
│
├── utils/
│   ├── hashgenerator.js  # SHA-256 hashing
│   └── qrgenerator.js    # QR code generation
│
├── server.js           # Express app entry point
├── package.json        # Dependencies & scripts
└── .env               # Environment variables
```

---

## 🧠 Core Concepts

### 1. **Hash-Linked Transactions (Blockchain-like)**

Every transaction contains:
- `previousHash`: Hash of the previous transaction
- `currentHash`: SHA-256 hash of current transaction data + previousHash

This creates a **tamper-evident chain**. If any past transaction is modified, all subsequent hashes become invalid.

```javascript
// Hash generation formula
currentHash = SHA256(JSON.stringify({
    productId,
    actorId,
    actorRole,
    actionType,
    data,
    timestamp,
    previousHash
}))
```

### 2. **Append-Only Transaction Log**

Transactions **cannot be updated or deleted** once created:

```javascript
// Prevention hooks in Transaction model
transactionSchema.pre('findOneAndUpdate', () => {
    throw new Error('Transactions are immutable');
});

transactionSchema.pre('updateOne', () => {
    throw new Error('Transactions are immutable');
});

transactionSchema.pre('save', function(next) {
    if (!this.isNew) {
        throw new Error('Transactions cannot be modified');
    }
    next();
});
```

This ensures:
- ✅ Complete audit trail
- ✅ No fake edits
- ✅ Regulatory compliance
- ✅ Data integrity

### 3. **Product Identity Separation**

**Product model** contains only identity data:
- productId, productName, farmerId, qrCodeUrl, quantity, unit

**Transaction model** contains all state changes:
- Status updates, pricing, location, quality checks, payments

This separation ensures:
- Clean data architecture
- Single source of truth
- Easy querying of product history
- No conflicting status fields

### 4. **Role-Based Access Control (RBAC)**

```javascript
// Example: Only Farmer can create products
router.post('/products', 
    authMiddleware,           // Must be logged in
    roleMiddleware('Farmer'), // Must be Farmer
    createProduct
);

// Example: Only Transporter can add logistics
router.post('/transactions/logistics/:productId',
    authMiddleware,
    roleMiddleware('Transporter'),
    addLogisticsUpdate
);
```

### 5. **QR Code for Traceability**

Each product gets a unique QR code that encodes:
- Product ID
- Tracking URL

Consumers can scan to view complete product journey from farm to table.

---

## 📚 API Reference

### Authentication (`/api/auth`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/register` | Register new user | No |
| POST | `/login` | Login user | No |
| GET | `/me` | Get profile | Yes |
| PUT | `/me` | Update profile | Yes |
| GET | `/users` | List all users | Admin |

### Products (`/api/products`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/` | Create product | Farmer |
| GET | `/` | List all products | Public |
| GET | `/:id` | Get product by ID | Public |
| GET | `/my/list` | Get my products | Farmer |
| GET | `/farmer/:farmerId` | Get farmer's products | Yes |
| POST | `/:id/regenerate-qr` | Regenerate QR code | Farmer |

### Transactions (`/api/transactions`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/:productId` | Get product history | Public |
| POST | `/logistics/:productId` | Add logistics update | Transporter |
| POST | `/pricing/:productId` | Add pricing update | Wholesaler/Retailer |
| POST | `/quality/:productId` | Add quality check | Supply Chain |
| POST | `/transfer/:productId` | Transfer ownership | Supply Chain |
| GET | `/verify/:productId` | Verify chain integrity | Public |
| GET | `/` | List all transactions | Admin |

### Wallet (`/api/wallet`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/me` | Get my wallet | Yes |
| POST | `/add` | Add payment method | Yes |
| POST | `/payment` | Log payment | Yes |
| GET | `/:userId` | Get wallet summary | Owner/Admin |
| GET | `/product/:productId` | Product payments | Yes |
| DELETE | `/payment-method/:id` | Remove payment method | Yes |
| GET | `/admin/all` | List all wallets | Admin |

---

## 🚀 Setup & Installation

### Prerequisites

- Node.js >= 18.x
- MongoDB (local or Atlas)
- npm or yarn

### Installation Steps

1. **Navigate to backend folder**
   ```bash
   cd backend
   ```

2. **Install dependencies** (if not already done)
   ```bash
   npm install
   ```

3. **Configure environment**
   
   Edit `.env` file:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb://localhost:27017/supplychain
   JWT_SECRET=your-super-secret-key-change-in-production
   JWT_EXPIRES_IN=7d
   FRONTEND_URL=http://localhost:5173
   ```

4. **Start MongoDB**
   ```bash
   # If using local MongoDB
   mongod
   
   # Or use MongoDB Atlas (update MONGODB_URI in .env)
   ```

5. **Run the server**
   ```bash
   # Development (with hot reload)
   npm run dev
   
   # Production
   npm start
   ```

6. **Test the API**
   ```
   http://localhost:5000/api/health
   ```

---

## ✅ Features Checklist

| Feature | Status | Description |
|---------|--------|-------------|
| ✅ JWT Authentication | Complete | Secure token-based auth |
| ✅ Role-Based Authorization | Complete | 6 roles with specific permissions |
| ✅ Product Identity Separation | Complete | Clean product model |
| ✅ Append-Only Transaction Logs | Complete | Immutable records |
| ✅ Hash-Linked Transactions | Complete | Tamper-evident chain |
| ✅ QR Code Generation | Complete | Product tracking |
| ✅ Wallet & Payment Logging | Complete | Financial records |
| ✅ Admin-Readable Audit Trail | Complete | Full transaction history |
| ✅ Chain Integrity Verification | Complete | Validate hash chain |

---

## 🔒 Security Features

### 1. Password Security
- Passwords hashed with **bcrypt (12 salt rounds)**
- Passwords **excluded from queries by default** (`select: false`)
- Pre-save hooks for automatic hashing

### 2. JWT Security
- Token-based authentication
- Configurable expiration (default: 7 days)
- Token verification on protected routes
- Expired token handling

### 3. Data Integrity
- **SHA-256 hash linking** for transactions
- **Immutable transactions** (Mongoose hooks prevent updates)
- **Genesis block** (first transaction has previousHash = '0')

### 4. Input Validation
- Schema-level validation with Mongoose
- Enum constraints for roles/actions
- Required field checks
- Min/Max length validations

### 5. Authorization
- Role-based middleware
- Resource ownership checks
- Admin-only endpoints

---

## 📊 Transaction Action Types

| Action | Description | Allowed Roles |
|--------|-------------|---------------|
| `PRODUCT_CREATED` | New product registered | Farmer |
| `PICKUP_INITIATED` | Transporter picks up | Transporter |
| `IN_TRANSIT` | Product in transit | Transporter |
| `DELIVERED` | Product delivered | Transporter |
| `STORAGE_UPDATE` | Storage conditions | Transporter |
| `RECEIVED_BY_WHOLESALER` | Wholesaler receives | Wholesaler |
| `PRICING_SET` | Price set/updated | Wholesaler, Retailer |
| `SOLD_TO_RETAILER` | Sold to retailer | Wholesaler |
| `RECEIVED_BY_RETAILER` | Retailer receives | Retailer |
| `SOLD_TO_CONSUMER` | Final sale | Retailer |
| `QUALITY_CHECK` | Quality inspection | Any Supply Chain Actor |
| `PAYMENT_RECEIVED` | Payment logged | Any |
| `OWNERSHIP_TRANSFERRED` | Ownership change | Any Supply Chain Actor |

---

## 🧪 Testing the API

### Complete Flow Example

#### 1. Register a Farmer
```http
POST /api/auth/register
Content-Type: application/json

{
    "name": "John Farmer",
    "email": "farmer@example.com",
    "password": "password123",
    "role": "Farmer"
}
```

#### 2. Login
```http
POST /api/auth/login
Content-Type: application/json

{
    "email": "farmer@example.com",
    "password": "password123"
}

// Response contains JWT token
```

#### 3. Create Product (Farmer)
```http
POST /api/products
Authorization: Bearer <token>
Content-Type: application/json

{
    "productName": "Organic Tomatoes",
    "quantity": 100,
    "unit": "kg",
    "category": "Vegetables",
    "description": "Fresh organic tomatoes from local farm"
}

// Returns productId and QR code
```

#### 4. Register Transporter & Add Logistics
```http
POST /api/transactions/logistics/PROD-xxx-xxx
Authorization: Bearer <transporter-token>
Content-Type: application/json

{
    "actionType": "PICKUP_INITIATED",
    "location": "Farm Location A",
    "temperature": "18°C",
    "notes": "Product picked up in good condition"
}
```

#### 5. View Product History (Public)
```http
GET /api/transactions/PROD-xxx-xxx

// Returns complete timeline with hash verification
```

#### 6. Verify Chain Integrity
```http
GET /api/transactions/verify/PROD-xxx-xxx

// Returns { valid: true, message: "Chain integrity verified" }
```

---

## 📦 Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| express | ^5.2.1 | Web framework |
| mongoose | ^9.1.3 | MongoDB ODM |
| bcryptjs | ^3.0.3 | Password hashing |
| jsonwebtoken | ^9.0.3 | JWT authentication |
| cors | ^2.8.5 | Cross-origin requests |
| dotenv | ^17.2.3 | Environment variables |
| qrcode | ^1.5.4 | QR code generation |
| uuid | ^13.0.0 | Unique ID generation |
| nodemon | ^3.1.11 | Development hot reload |

---

## 🚦 NPM Scripts

```bash
npm start    # Start production server
npm run dev  # Start development server with nodemon
```

---

## 📝 Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 5000 | Server port |
| NODE_ENV | development | Environment mode |
| MONGODB_URI | mongodb://localhost:27017/supplychain | Database connection |
| JWT_SECRET | (required) | JWT signing secret |
| JWT_EXPIRES_IN | 7d | Token expiration |
| FRONTEND_URL | http://localhost:5173 | CORS allowed origin |

---

## 🔄 Supply Chain Flow

```
┌─────────┐    ┌─────────────┐    ┌────────────┐    ┌──────────┐    ┌──────────┐
│ FARMER  │───>│ TRANSPORTER │───>│ WHOLESALER │───>│ RETAILER │───>│ CONSUMER │
└─────────┘    └─────────────┘    └────────────┘    └──────────┘    └──────────┘
     │               │                  │                │               │
     v               v                  v                v               v
  Create         Logistics          Receive          Receive          View
  Product        Updates            Pricing          Pricing          History
  + QR           + Track            + Sell           + Sell           + Verify
```

---

## 📄 License

ISC License

---

## 👥 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

---

**Built with ❤️ for supply chain transparency and food safety**




user:premsrm07_db_user
mongo password:hh7HoW81X9MjrXvz