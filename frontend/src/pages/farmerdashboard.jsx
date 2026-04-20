import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { productAPI, transactionAPI, authAPI, walletAPI, notificationAPI } from '../api/axios';
import QRGenerator from '../components/qrgenerator';
import WalletView from '../components/walletview';
import Timeline from '../components/timeline';
import NotificationBell from '../components/NotificationBell';
import PurchaseRequestManager from '../components/PurchaseRequestManager';
import { 
  Leaf, 
  Plus, 
  Package, 
  QrCode, 
  Send,
  AlertCircle,
  CheckCircle,
  MapPin,
  Calendar,
  Tag,
  FileText,
  History,
  Wallet,
  Trash2,
  IndianRupee,
  Search,
  Eye,
  Shield,
  Truck,
  X,
  Download,
  Clock,
  User,
  ShoppingCart
} from 'lucide-react';

const FarmerDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Form states
  const [showCreateProduct, setShowCreateProduct] = useState(false);
  const [showAddTransaction, setShowAddTransaction] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);
  
  // Track journey states
  const [trackProductId, setTrackProductId] = useState('');
  const [trackedProduct, setTrackedProduct] = useState(null);
  const [productHistory, setProductHistory] = useState([]);
  const [trackingLoading, setTrackingLoading] = useState(false);
  
  // Transporter verification states
  const [pendingTransporters, setPendingTransporters] = useState([]);
  const [verifiedTransporters, setVerifiedTransporters] = useState([]);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [verifyingId, setVerifyingId] = useState(null);
  const [showLicenseModal, setShowLicenseModal] = useState(false);
  const [selectedLicense, setSelectedLicense] = useState(null);
  const [selectedTransporterName, setSelectedTransporterName] = useState('');
  const [loadingLicense, setLoadingLicense] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  
  const [productForm, setProductForm] = useState({
    productName: '',
    category: '',
    quantity: '',
    unit: 'kg',
    origin: '',
    description: ''
  });
  
  const [transactionForm, setTransactionForm] = useState({
    action: 'HARVESTED',
    location: '',
    notes: '',
    data: {}
  });

  useEffect(() => {
    fetchProducts();
    // Also fetch pending transporters to show badge count
    fetchPendingTransportersInitial();
    fetchWalletBalance();
  }, []);

  const fetchWalletBalance = async () => {
    try {
      const response = await walletAPI.getMyWallet();
      setWalletBalance(response.data?.summary?.totalCredits || 0);
    } catch (err) {
      console.log('Could not fetch wallet balance');
    }
  };
  
  const fetchPendingTransportersInitial = async () => {
    try {
      const response = await authAPI.getPendingTransporters();
      console.log('Initial pending transporters:', response.data);
      setPendingTransporters(response.data.transporters || []);
    } catch (err) {
      console.error('Failed to fetch pending transporters:', err);
    }
  };

  const fetchProducts = async (showError = true) => {
    try {
      setLoading(true);
      const response = await productAPI.getMyProducts();
      // Handle various response structures
      const productList = response.data?.products || response.data?.data?.products || [];
      setProducts(Array.isArray(productList) ? productList : []);
      if (showError) setError('');
    } catch (err) {
      console.error('Fetch products error:', err);
      if (showError) {
        setError(err.response?.data?.message || 'Failed to load products');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    
    try {
      // Format the data to match backend expectations
      const payload = {
        productName: productForm.productName,
        category: productForm.category,
        quantity: Number(productForm.quantity),
        unit: productForm.unit,
        description: productForm.description,
        origin: productForm.origin ? { location: productForm.origin } : {}
      };
      
      const response = await productAPI.create(payload);
      
      // Product created successfully - close form first
      setShowCreateProduct(false);
      setProductForm({ productName: '', category: '', quantity: '', unit: 'kg', origin: '', description: '' });
      setSuccess('Product created successfully!');
      
      // Try to get the created product from response (optional - don't fail if not available)
      try {
        const createdProduct = response?.data?.product || response?.data?.data?.product;
        if (createdProduct) {
          setSelectedProduct(createdProduct);
        }
      } catch (e) {
        console.log('Could not set selected product:', e);
      }
      
      // Try to refresh products list (optional - don't fail if it errors)
      try {
        await fetchProducts(false);
      } catch (e) {
        console.log('Could not refresh products:', e);
      }
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Create product error:', err);
      setError(err.response?.data?.message || err.message || 'Failed to create product');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;
    
    setSubmitting(true);
    setError('');
    
    try {
      await transactionAPI.create({
        productId: selectedProduct.productId,
        ...transactionForm
      });
      setSuccess('Transaction recorded successfully!');
      setShowAddTransaction(false);
      setTransactionForm({ action: 'HARVESTED', location: '', notes: '', data: {} });
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record transaction');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    setDeleting(true);
    setError('');
    
    try {
      await productAPI.delete(productId);
      setSuccess('Product deleted successfully!');
      setDeleteConfirm(null);
      
      // Remove from local state
      setProducts(products.filter(p => p.productId !== productId));
      
      // Clear selected product if it was the deleted one
      if (selectedProduct?.productId === productId) {
        setSelectedProduct(null);
      }
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete product');
    } finally {
      setDeleting(false);
    }
  };

  // Track journey functions
  const handleTrackProduct = async (productId) => {
    if (!productId) return;
    
    setTrackingLoading(true);
    setError('');
    
    try {
      const productRes = await productAPI.getByProductId(productId);
      setTrackedProduct(productRes.data.product);
      
      const historyRes = await transactionAPI.getByProduct(productId);
      setProductHistory(historyRes.data.transactions || historyRes.data.timeline || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Product not found');
      setTrackedProduct(null);
      setProductHistory([]);
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    handleTrackProduct(trackProductId.trim());
  };

  // Transporter verification functions
  const fetchPendingTransporters = async () => {
    setVerificationLoading(true);
    try {
      const response = await authAPI.getPendingTransporters();
      setPendingTransporters(response.data.transporters || []);
    } catch (err) {
      console.error('Failed to fetch pending transporters:', err);
    } finally {
      setVerificationLoading(false);
    }
  };

  const fetchVerifiedTransporters = async () => {
    try {
      const response = await authAPI.getVerifiedTransporters();
      setVerifiedTransporters(response.data.transporters || []);
    } catch (err) {
      console.error('Failed to fetch verified transporters:', err);
    }
  };

  const handleViewLicense = async (transporterId, transporterName) => {
    setLoadingLicense(true);
    setSelectedTransporterName(transporterName);
    try {
      const response = await authAPI.getTransporterLicense(transporterId);
      setSelectedLicense(response.data.license);
      setShowLicenseModal(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load license');
      setTimeout(() => setError(''), 3000);
    } finally {
      setLoadingLicense(false);
    }
  };

  const handleVerifyTransporter = async (transporterId) => {
    setVerifyingId(transporterId);
    try {
      await authAPI.verifyTransporter(transporterId);
      setSuccess('Transporter verified successfully!');
      
      // Refresh lists
      await fetchPendingTransporters();
      await fetchVerifiedTransporters();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to verify transporter');
      setTimeout(() => setError(''), 3000);
    } finally {
      setVerifyingId(null);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date(dateString));
    } catch (e) {
      return 'N/A';
    }
  };

  const farmerActions = [
    'CREATED',
    'HARVESTED',
    'PACKAGED',
    'QUALITY_CHECK',
    'READY_FOR_PICKUP'
  ];

  return (
    <div className="farmer-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div className="flex items-center gap-3">
          <div className="stat-card-icon green">
            <Leaf size={28} />
          </div>
          <div>
            <h1 className="dashboard-title">Farmer Dashboard</h1>
            <p className="dashboard-subtitle">Welcome back, {user?.name}</p>
          </div>
        </div>
        
        <div className="dashboard-actions">
          <button 
            onClick={() => setShowCreateProduct(true)}
            className="btn btn-primary"
          >
            <Plus size={18} />
            Register New Product
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}
      
      {success && (
        <div className="alert alert-success">
          <CheckCircle size={18} />
          {success}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{ maxWidth: '400px', margin: '1rem' }}>
            <div className="card-header">
              <h3 className="card-title" style={{ color: '#ef4444' }}>
                <Trash2 size={20} />
                Delete Product
              </h3>
            </div>
            <div className="card-body">
              <p className="mb-4">
                Are you sure you want to delete <strong>{deleteConfirm.productName}</strong>?
              </p>
              <p className="text-sm text-gray-500 mb-4">
                This action cannot be undone. All transaction history for this product will also be deleted.
              </p>
              <div className="flex gap-2">
                <button 
                  onClick={() => handleDeleteProduct(deleteConfirm.productId)}
                  className="btn w-full"
                  style={{ backgroundColor: '#ef4444', color: 'white' }}
                  disabled={deleting}
                >
                  {deleting ? 'Deleting...' : 'Yes, Delete'}
                </button>
                <button 
                  onClick={() => setDeleteConfirm(null)}
                  className="btn btn-secondary w-full"
                  disabled={deleting}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <button 
          onClick={() => setActiveTab('products')}
          className={`btn ${activeTab === 'products' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <Package size={18} />
          My Products
        </button>
        <button 
          onClick={() => setActiveTab('track')}
          className={`btn ${activeTab === 'track' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <Eye size={18} />
          Track Journey
        </button>
        <button 
          onClick={() => setActiveTab('requests')}
          className={`btn ${activeTab === 'requests' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <ShoppingCart size={18} />
          Purchase Requests
        </button>
        <button 
          onClick={() => {
            setActiveTab('verify');
            fetchPendingTransporters();
            fetchVerifiedTransporters();
          }}
          className={`btn ${activeTab === 'verify' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <Shield size={18} />
          Verify Transporters
          {pendingTransporters.length > 0 && (
            <span className="badge badge-orange ml-2">{pendingTransporters.length}</span>
          )}
        </button>
        <button 
          onClick={() => setActiveTab('wallet')}
          className={`btn ${activeTab === 'wallet' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <Wallet size={18} />
          Wallet
        </button>
        
        {/* Notifications Bell */}
        <div className="ml-auto">
          <NotificationBell />
        </div>
      </div>

      {/* Create Product Modal */}
      {showCreateProduct && (
        <div className="card mb-6">
          <div className="card-header">
            <h3 className="card-title">
              <Plus size={20} />
              Register New Product
            </h3>
          </div>
          <div className="card-body">
            <form onSubmit={handleCreateProduct}>
              <div className="grid grid-2 gap-4">
                <div className="form-group">
                  <label className="form-label">
                    <Tag size={16} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                    Product Name
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., Organic Tomatoes"
                    value={productForm.productName}
                    onChange={(e) => setProductForm({ ...productForm, productName: e.target.value })}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    <Package size={16} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                    Category
                  </label>
                  <select
                    className="form-select"
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    required
                  >
                    <option value="">Select category</option>
                    <option value="Vegetables">Vegetables</option>
                    <option value="Fruits">Fruits</option>
                    <option value="Grains">Grains</option>
                    <option value="Dairy">Dairy</option>
                    <option value="Meat">Meat</option>
                    <option value="Seafood">Seafood</option>
                    <option value="Spices">Spices</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    Quantity
                  </label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="e.g., 100"
                    value={productForm.quantity}
                    onChange={(e) => setProductForm({ ...productForm, quantity: e.target.value })}
                    min="0"
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    Unit
                  </label>
                  <select
                    className="form-select"
                    value={productForm.unit}
                    onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                    required
                  >
                    <option value="kg">Kilograms (kg)</option>
                    <option value="g">Grams (g)</option>
                    <option value="lb">Pounds (lb)</option>
                    <option value="oz">Ounces (oz)</option>
                    <option value="liter">Liters</option>
                    <option value="ml">Milliliters (ml)</option>
                    <option value="pieces">Pieces</option>
                    <option value="dozen">Dozen</option>
                    <option value="ton">Tons</option>
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    <MapPin size={16} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                    Origin / Farm Location
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., Green Valley Farm, California"
                    value={productForm.origin}
                    onChange={(e) => setProductForm({ ...productForm, origin: e.target.value })}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    <FileText size={16} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                    Description
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Brief description"
                    value={productForm.description}
                    onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  />
                </div>
              </div>
              
              <div className="flex gap-2 mt-4">
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Product'}
                </button>
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateProduct(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Transaction Modal */}
      {showAddTransaction && selectedProduct && (
        <div className="card mb-6">
          <div className="card-header">
            <h3 className="card-title">
              <Send size={20} />
              Add Transaction for {selectedProduct.productName}
            </h3>
          </div>
          <div className="card-body">
            <form onSubmit={handleAddTransaction}>
              <div className="grid grid-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Action</label>
                  <select
                    className="form-select"
                    value={transactionForm.action}
                    onChange={(e) => setTransactionForm({ ...transactionForm, action: e.target.value })}
                    required
                  >
                    {farmerActions.map((action) => (
                      <option key={action} value={action}>
                        {action.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Current location"
                    value={transactionForm.location}
                    onChange={(e) => setTransactionForm({ ...transactionForm, location: e.target.value })}
                  />
                </div>
              </div>
              
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  placeholder="Additional notes about this transaction"
                  value={transactionForm.notes}
                  onChange={(e) => setTransactionForm({ ...transactionForm, notes: e.target.value })}
                />
              </div>
              
              <div className="flex gap-2 mt-4">
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Recording...' : 'Record Transaction'}
                </button>
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowAddTransaction(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Content */}
      {activeTab === 'products' && (
        <>
          {/* Stats */}
          <div className="grid grid-4 mb-6">
            <div className="stat-card">
              <div className="stat-card-icon green">
                <Package size={24} />
              </div>
              <div className="stat-card-value">{products.length}</div>
              <div className="stat-card-label">Total Products</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-icon blue">
                <Leaf size={24} />
              </div>
              <div className="stat-card-value">
                {products.filter(p => p.category === 'Vegetables').length}
              </div>
              <div className="stat-card-label">Vegetables</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-icon orange">
                <Package size={24} />
              </div>
              <div className="stat-card-value">
                {products.filter(p => p.category === 'Fruits').length}
              </div>
              <div className="stat-card-label">Fruits</div>
            </div>
            <div className="stat-card clickable" onClick={() => setActiveTab('wallet')}>
              <div className="stat-card-icon purple">
                <IndianRupee size={24} />
              </div>
              <div className="stat-card-value">₹{walletBalance.toLocaleString('en-IN')}</div>
              <div className="stat-card-label">Earnings</div>
            </div>
          </div>

          {/* Products Grid */}
          {loading ? (
            <div className="text-center py-8">
              <div className="loading-spinner"></div>
              <p className="mt-2 text-gray-500">Loading products...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <Package size={64} />
                <h3>No Products Yet</h3>
                <p>Register your first product to get started.</p>
                <button 
                  onClick={() => setShowCreateProduct(true)}
                  className="btn btn-primary mt-4"
                >
                  <Plus size={18} />
                  Register Product
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-3">
              {products.map((product) => (
                <div key={product._id} className="product-card">
                  <div className="product-card-header">
                    <div className="product-card-id">{product.productId}</div>
                    <div className="product-card-name">{product.productName}</div>
                  </div>
                  <div className="product-card-body">
                    <div className="product-card-meta">
                      <span className="product-card-meta-item">
                        <Tag size={14} />
                        {product.category}
                      </span>
                      <span className="product-card-meta-item">
                        <Package size={14} />
                        Available: {product.quantity} {product.unit}
                        {product.soldQuantity && product.soldQuantity > 0 && (
                          <span style={{ color: '#22c55e', fontWeight: '600', marginLeft: '8px' }}>
                            (Sold: {product.soldQuantity} {product.unit} of {product.originalQuantity || product.originalQuantity + product.quantity} {product.unit})
                          </span>
                        )}
                      </span>
                      {product.origin && (
                        <span className="product-card-meta-item">
                          <MapPin size={14} />
                          {typeof product.origin === 'object' ? product.origin.location : product.origin}
                        </span>
                      )}
                      <span className="product-card-meta-item">
                        <Calendar size={14} />
                        {new Date(product.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    
                    {product.description && (
                      <p className="text-sm text-gray-500 mb-4">{product.description}</p>
                    )}
                    
                    <div className="flex gap-2 flex-wrap">
                      <button 
                        onClick={() => {
                          setSelectedProduct(product);
                          setShowAddTransaction(true);
                        }}
                        className="btn btn-primary btn-sm"
                      >
                        <Send size={14} />
                        Add Transaction
                      </button>
                      <button 
                        onClick={() => setSelectedProduct(selectedProduct?.productId === product.productId ? null : product)}
                        className="btn btn-secondary btn-sm"
                      >
                        <QrCode size={14} />
                        {selectedProduct?.productId === product.productId ? 'Hide QR' : 'Show QR'}
                      </button>
                      <button 
                        onClick={() => setDeleteConfirm(product)}
                        className="btn btn-sm"
                        style={{ backgroundColor: '#ef4444', color: 'white' }}
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                    
                    {selectedProduct?.productId === product.productId && (
                      <div className="mt-4">
                        <QRGenerator 
                          productId={product.productId} 
                          productName={product.productName}
                          size={150}
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Track Journey Tab */}
      {activeTab === 'track' && (
        <div className="grid grid-2 gap-6">
          {/* Search Panel */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <Search size={20} />
                Track Product Journey
              </h3>
            </div>
            <div className="card-body">
              <p className="text-gray-500 mb-4">
                Enter a product ID or select from your products to view its supply chain journey and verify transporter licenses.
              </p>
              
              <form onSubmit={handleTrackSubmit} className="flex gap-2 mb-6">
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter Product ID"
                  value={trackProductId}
                  onChange={(e) => setTrackProductId(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" disabled={trackingLoading}>
                  {trackingLoading ? 'Searching...' : <Search size={18} />}
                </button>
              </form>
              
              <div className="text-center text-gray-500 mb-4">or select from your products</div>
              
              <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                {products.map(product => (
                  <button
                    key={product._id}
                    onClick={() => {
                      setTrackProductId(product.productId);
                      handleTrackProduct(product.productId);
                    }}
                    className="btn btn-secondary w-full mb-2"
                    style={{ justifyContent: 'space-between' }}
                  >
                    <span>{product.productName}</span>
                    <span className="badge badge-gray">{product.productId}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          
          {/* Timeline Panel */}
          <div>
            {trackingLoading ? (
              <div className="card">
                <div className="card-body text-center">
                  <div className="loading-spinner"></div>
                  <p className="mt-4 text-gray-500">Loading journey...</p>
                </div>
              </div>
            ) : trackedProduct ? (
              <Timeline transactions={productHistory} product={trackedProduct} />
            ) : (
              <div className="card">
                <div className="empty-state">
                  <Eye size={64} />
                  <h3>Select a Product</h3>
                  <p>Choose a product to view its complete supply chain journey and verify transporter licenses.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Verify Transporters Tab */}
      {activeTab === 'verify' && (
        <div className="grid grid-2 gap-6">
          {/* Pending Verifications */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <Clock size={20} />
                Pending Verifications
              </h3>
              <span className="badge badge-orange">{pendingTransporters.length}</span>
            </div>
            <div className="card-body">
              {verificationLoading ? (
                <div className="text-center py-6">
                  <div className="loading-spinner"></div>
                  <p className="mt-2 text-gray-500">Loading...</p>
                </div>
              ) : pendingTransporters.length === 0 ? (
                <div className="empty-state">
                  <CheckCircle size={48} />
                  <h3>No Pending Verifications</h3>
                  <p>All transporter licenses have been verified.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingTransporters.map((transporter) => (
                    <div key={transporter._id} className="license-preview-card">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="stat-card-icon blue" style={{ width: 40, height: 40, minWidth: 40 }}>
                          <Truck size={20} />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{transporter.name}</p>
                          <p className="text-sm text-gray-500">{transporter.email}</p>
                        </div>
                        <span className="badge badge-orange">Pending</span>
                      </div>
                      
                      <div className="text-sm text-gray-500 mb-3">
                        <p className="flex items-center gap-2">
                          <FileText size={14} />
                          {transporter.license?.fileName || 'License uploaded'}
                        </p>
                        <p className="flex items-center gap-2 mt-1">
                          <Clock size={14} />
                          Uploaded: {formatDate(transporter.license?.uploadedAt)}
                        </p>
                      </div>
                      
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleViewLicense(transporter._id, transporter.name)}
                          className="btn btn-secondary flex-1"
                          disabled={loadingLicense}
                        >
                          <Eye size={16} />
                          View License
                        </button>
                        <button 
                          onClick={() => handleVerifyTransporter(transporter._id)}
                          className="btn btn-primary flex-1"
                          disabled={verifyingId === transporter._id}
                        >
                          {verifyingId === transporter._id ? (
                            <>Verifying...</>
                          ) : (
                            <>
                              <CheckCircle size={16} />
                              Verify
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          {/* Verified Transporters */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <CheckCircle size={20} />
                Verified Transporters
              </h3>
              <span className="badge badge-green">{verifiedTransporters.length}</span>
            </div>
            <div className="card-body">
              {verifiedTransporters.length === 0 ? (
                <div className="empty-state">
                  <Shield size={48} />
                  <h3>No Verified Transporters</h3>
                  <p>Verify transporters from the pending list.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {verifiedTransporters.map((transporter) => (
                    <div key={transporter._id} className="license-verified-card">
                      <div className="flex items-center gap-3">
                        <div className="stat-card-icon green" style={{ width: 40, height: 40, minWidth: 40 }}>
                          <CheckCircle size={20} />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{transporter.name}</p>
                          <p className="text-sm text-gray-500">{transporter.email}</p>
                          {transporter.license?.verifiedAt && (
                            <p className="text-xs text-green-600 mt-1">
                              Verified on {formatDate(transporter.license.verifiedAt)}
                            </p>
                          )}
                        </div>
                        <button 
                          onClick={() => handleViewLicense(transporter._id, transporter.name)}
                          className="btn btn-secondary btn-sm"
                        >
                          <Eye size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* License Preview Modal */}
      {showLicenseModal && selectedLicense && (
        <div className="modal-overlay" onClick={() => setShowLicenseModal(false)}>
          <div className="modal-content license-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Shield size={20} />
                {selectedTransporterName}'s License
              </h3>
              <button onClick={() => setShowLicenseModal(false)} className="modal-close">
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              <div className="flex items-center gap-2 mb-4">
                <span className={`badge ${selectedLicense.verified ? 'badge-green' : 'badge-orange'}`}>
                  {selectedLicense.verified ? 'Verified' : 'Pending Verification'}
                </span>
                <span className="text-sm text-gray-500">{selectedLicense.fileName}</span>
              </div>
              
              {selectedLicense.fileType?.startsWith('image/') ? (
                <img 
                  src={selectedLicense.fileData} 
                  alt="Driving License" 
                  className="license-preview-image"
                />
              ) : selectedLicense.fileType === 'application/pdf' ? (
                <div className="pdf-preview">
                  <FileText size={48} className="text-gray-400" style={{ marginBottom: '1rem' }} />
                  <p className="text-gray-500 mb-4">PDF Document</p>
                  <a 
                    href={selectedLicense.fileData} 
                    download={selectedLicense.fileName}
                    className="btn btn-primary"
                  >
                    <Download size={18} />
                    Download PDF
                  </a>
                </div>
              ) : (
                <p className="text-gray-500">Unable to preview this file type</p>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'wallet' && <WalletView />}

      {/* Purchase Requests Tab */}
      {activeTab === 'requests' && (
        <PurchaseRequestManager userRole="farmer" viewMode="incoming" />
      )}
    </div>
  );
};

export default FarmerDashboard;
