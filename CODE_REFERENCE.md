# Code Reference: Key Changes

## 1. Product Model - New Fields

```javascript
// backend/models/product.js
wholesalerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
},
wholesalerName: {
    type: String
},
isWholesalerProduct: {
    type: Boolean,
    default: false
}
```

## 2. Transaction Model - New Action Type

```javascript
// backend/models/transaction.js
enum: {
    values: [
        // ... existing values ...
        'READY_FOR_TRANSPORT',  // Wholesaler/Retailer marks as ready for transport
        // ... other values ...
    ]
}
```

## 3. Enhanced API Response Structure

```javascript
// Response from GET /api/products/sold-for-transport
{
    productId: "PROD-xyz",
    productName: "Tomatoes",
    quantity: 100,
    unit: "kg",
    category: "Vegetables",
    farmerName: "John Farmer",  // Original farmer (always present)
    origin: { location: "Chennai" },
    
    // NEW FIELDS:
    sellerRole: "Farmer" | "Wholesaler",  // Who is selling it
    sellerName: "John Farmer" | "Fresh Wholesale Ltd",  // Current seller
    isWholesalerProduct: true | false,  // Is it from wholesaler?
    wholesalerDetails: {  // Populated if from wholesaler
        _id: "...",
        name: "Fresh Wholesale Ltd",
        email: "...",
        role: "Wholesaler"
    }
}
```

## 4. Wholesaler Marks Product Ready (Transaction)

```javascript
// Frontend: wholesalerdashboard.jsx
await transactionAPI.addPricing(product.productId, {
    actionType: 'READY_FOR_TRANSPORT',  // NEW action type
    notes: `Marked ready for transport from wholesaler inventory`,
    location: product.location || 'Warehouse'
});

// Backend automatically:
// 1. Creates transaction with READY_FOR_TRANSPORT action
// 2. Updates product status to 'SOLD'
// 3. Sets isWholesalerProduct = true
// 4. Records wholesalerId and wholesalerName
```

## 5. Transporter Dashboard - Product Display

### Before
```jsx
<option>{product.productName} - {product.quantity} {product.unit} ({product.farmerName})</option>
```

### After
```jsx
<option>{product.productName} - {product.quantity} {product.unit} ({product.sellerRole}: {product.sellerName})</option>
```

## 6. Transporter Dashboard - Product Card

### Before
```jsx
<div>
  <span className="badge badge-green">Ready</span>
</div>
<span className="flex items-center gap-1">
  <User size={14} />
  {product.farmerName}
</span>
```

### After
```jsx
<div className="flex gap-2">
  <span className={`badge ${product.sellerRole === 'Wholesaler' ? 'badge-purple' : 'badge-green'}`}>
    {product.sellerRole}
  </span>
  <span className="badge badge-blue">Ready</span>
</div>
<span className="flex items-center gap-1">
  <User size={14} />
  {product.sellerName}
  {product.sellerRole === 'Wholesaler' && product.farmerName && (
    <span className="text-xs text-gray-400 ml-1">(from {product.farmerName})</span>
  )}
</span>
```

## 7. Selected Product Details

### Before
```jsx
<div>
  <p className="text-sm text-gray-500">Farmer</p>
  <p className="font-medium">{selectedProduct.farmerName}</p>
</div>
```

### After
```jsx
<div>
  <p className="text-sm text-gray-500">Seller Role</p>
  <p className="font-medium">
    <span className={`badge ${selectedProduct.sellerRole === 'Wholesaler' ? 'badge-purple' : 'badge-green'}`}>
      {selectedProduct.sellerRole}
    </span>
  </p>
</div>
<div>
  <p className="text-sm text-gray-500">Seller Name</p>
  <p className="font-medium">{selectedProduct.sellerName}</p>
</div>
{selectedProduct.sellerRole === 'Wholesaler' && (
  <>
    <div>
      <p className="text-sm text-gray-500">Original Farmer</p>
      <p className="font-medium">{selectedProduct.farmerName}</p>
    </div>
  </>
)}
```

## 8. Wholesaler Inventory - New Action

### Wholesaler Dashboard (Inventory Tab)
```jsx
<button 
  className="btn btn-sm btn-success"
  onClick={() => handleMarkReadyForTransport(product)}
>
  <Truck size={14} />
  Ready for Transport
</button>
```

### Handler Function
```javascript
const handleMarkReadyForTransport = async (product) => {
  if (!confirm(`Mark "${product.productName || product.name}" as ready for transport?`)) {
    return;
  }
  
  try {
    await transactionAPI.addPricing(product.productId, {
      actionType: 'READY_FOR_TRANSPORT',
      notes: `Marked ready for transport from wholesaler inventory`,
      location: product.location || 'Warehouse'
    });
    
    setSuccess(`"${product.productName || product.name}" marked as ready for transport! Transporters can now pick it up.`);
    await fetchInventory();
  } catch (err) {
    setError(err.response?.data?.message || 'Failed to mark product ready for transport');
  }
};
```

## 9. Backend Aggregation Pipeline

```javascript
// Simplified view of the aggregation logic
const products = await Product.aggregate([
    // 1. Match sold products
    { $match: { status: 'SOLD', isActive: true } },
    
    // 2. Find if it's a wholesaler sale (SOLD_TO_RETAILER transaction)
    {
        $lookup: {
            from: 'transactions',
            localField: 'productId',
            as: 'wholesalerSale',
            pipeline: [
                { $match: { actionType: 'SOLD_TO_RETAILER' } },
                { $sort: { timestamp: -1 } },
                { $limit: 1 }
            ]
        }
    },
    
    // 3. Project results with seller determination
    {
        $project: {
            isWholesalerProduct: { $gt: [{ $size: '$wholesalerSale' }, 0] },
            wholesalerSaleData: { $arrayElemAt: ['$wholesalerSale', 0] },
            // ... other fields ...
        }
    }
]);

// 4. Populate wholesaler details in JavaScript
const finalProducts = await Promise.all(
    products.map(async (product) => {
        if (product.wholesalerSaleData?.actorId) {
            const wholesaler = await User.findById(product.wholesalerSaleData.actorId);
            product.wholesalerDetails = wholesaler;
            product.sellerName = wholesaler?.name;
            product.sellerRole = 'Wholesaler';
        } else {
            product.sellerName = product.farmerName;
            product.sellerRole = 'Farmer';
        }
        return product;
    })
);
```

## 10. Transaction Controller Enhancement

```javascript
// In addPricingUpdate function
const validActions = [
    'RECEIVED_BY_WHOLESALER',
    'PRICING_SET',
    'SOLD_TO_RETAILER',
    'RECEIVED_BY_RETAILER',
    'SOLD_TO_CONSUMER',
    'READY_FOR_TRANSPORT',  // NEW
    'QUALITY_CHECK',
    'PAYMENT_RECEIVED'
];

// When action is READY_FOR_TRANSPORT
if (actionType === 'READY_FOR_TRANSPORT') {
    if (req.user.role === 'Wholesaler') {
        product.status = 'SOLD';
        product.isWholesalerProduct = true;
        product.wholesalerId = req.user.userId;
        product.wholesalerName = req.user.name;
        await product.save();
    }
}
```

## API Usage Examples

### Transporter Gets Available Deliveries
```bash
GET /api/products/sold-for-transport
Authorization: Bearer <transporter_token>

Response includes:
- sellerRole: "Farmer" | "Wholesaler"
- sellerName: "John Farmer" | "Fresh Wholesale Ltd"
- isWholesalerProduct: boolean
- wholesalerDetails: {...}
```

### Wholesaler Marks Product Ready
```bash
POST /api/transactions/pricing/:productId
Authorization: Bearer <wholesaler_token>
Content-Type: application/json

{
  "actionType": "READY_FOR_TRANSPORT",
  "location": "Warehouse",
  "notes": "Ready for pickup"
}
```

## Testing Commands

### As Farmer
```bash
# Create product
POST /api/products
{ "productName": "Apples", "quantity": 100, "unit": "kg" }

# Mark ready for pickup
POST /api/transactions/farmer/:productId
{ "actionType": "READY_FOR_PICKUP" }
```

### As Wholesaler
```bash
# Mark as ready for transport
POST /api/transactions/pricing/:productId
{ "actionType": "READY_FOR_TRANSPORT" }

# Verify product appears on transporter dashboard
GET /api/products/sold-for-transport
# Should return with sellerRole: "Wholesaler"
```

### As Transporter
```bash
# Get available deliveries
GET /api/products/sold-for-transport

# Should show both:
# 1. Farmer products with sellerRole: "Farmer"
# 2. Wholesaler products with sellerRole: "Wholesaler"
```
