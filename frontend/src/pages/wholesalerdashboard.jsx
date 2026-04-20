import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { productAPI, transactionAPI, authAPI, inventoryAPI, walletAPI, notificationAPI } from '../api/axios';
import QRScanner from '../components/qrscanner';
import Timeline from '../components/timeline';
import WalletView from '../components/walletview';
import NotificationBell from '../components/NotificationBell';
import PurchaseRequestManager from '../components/PurchaseRequestManager';
import ProductRequestModal from '../components/ProductRequestModal';
import { 
  Store, 
  Package, 
  QrCode, 
  Send,
  AlertCircle,
  CheckCircle,
  MapPin,
  Clock,
  Wallet,
  Search,
  ShoppingCart,
  DollarSign,
  BarChart3,
  Leaf,
  Filter,
  RefreshCw,
  Shield,
  Truck,
  Eye,
  X,
  FileText,
  Download,
  User,
  Trash2,
  IndianRupee,
  MessageSquare
} from 'lucide-react';

const WholesalerDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('browse');
  const [availableProducts, setAvailableProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [scannedProduct, setScannedProduct] = useState(null);
  const [productHistory, setProductHistory] = useState([]);
  const [receivedProducts, setReceivedProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('all');
  
  // Transporter verification states
  const [pendingTransporters, setPendingTransporters] = useState([]);
  const [verifiedTransporters, setVerifiedTransporters] = useState([]);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [verifyingId, setVerifyingId] = useState(null);
  const [showLicenseModal, setShowLicenseModal] = useState(false);
  const [selectedLicense, setSelectedLicense] = useState(null);
  const [selectedTransporterName, setSelectedTransporterName] = useState('');
  const [loadingLicense, setLoadingLicense] = useState(false);
  
  const [transactionForm, setTransactionForm] = useState({
    action: 'RECEIVED_BY_WHOLESALER',
    location: '',
    notes: '',
    data: {}
  });
  
  const [manualProductId, setManualProductId] = useState('');
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [productToRequest, setProductToRequest] = useState(null);

  const wholesalerActions = [
    'RECEIVED_BY_WHOLESALER',
    'QUALITY_CHECK',
    'BULK_PRICING_SET',
    'WAREHOUSED',
    'SHIPPED_TO_RETAILER'
  ];
  const [walletBalance, setWalletBalance] = useState(0);

  useEffect(() => {
    fetchAvailableProducts();
    fetchInventory();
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
  
  const fetchInventory = async () => {
    try {
      const response = await inventoryAPI.getInventory();
      setReceivedProducts(response.data?.inventory || []);
    } catch (err) {
      console.error('Failed to fetch inventory:', err);
    }
  };
  
  const fetchPendingTransportersInitial = async () => {
    try {
      const response = await authAPI.getPendingTransporters();
      console.log('Initial pending transporters (wholesaler):', response.data);
      setPendingTransporters(response.data.transporters || []);
    } catch (err) {
      console.error('Failed to fetch pending transporters:', err);
    }
  };

  const fetchAvailableProducts = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch all farmer products
      const response = await productAPI.getAll();
      const products = response.data?.products || response.data?.data?.products || [];
      setAvailableProducts(Array.isArray(products) ? products : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load products');
      setAvailableProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async (productId) => {
    await fetchProduct(productId);
  };

  const handleManualSearch = async (e) => {
    e.preventDefault();
    if (manualProductId.trim()) {
      await fetchProduct(manualProductId.trim());
    }
  };

  const fetchProduct = async (productId) => {
    setLoading(true);
    setError('');
    
    try {
      const productRes = await productAPI.getByProductId(productId);
      setScannedProduct(productRes.data.product);
      
      const historyRes = await transactionAPI.getByProduct(productId);
      setProductHistory(historyRes.data.transactions || historyRes.data.timeline || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Product not found');
      setScannedProduct(null);
      setProductHistory([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectProduct = async (product) => {
    setSelectedProduct(product);
    setScannedProduct(product);
    await fetchProduct(product.productId);
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    if (!scannedProduct) return;
    
    setSubmitting(true);
    setError('');
    
    try {
      await transactionAPI.addPricing(scannedProduct.productId, {
        actionType: transactionForm.action,
        notes: transactionForm.notes,
        location: transactionForm.location,
        ...transactionForm.data
      });
      setSuccess(`Product ${transactionForm.action.replace(/_/g, ' ').toLowerCase()} recorded!`);
      
      // Refresh history
      const historyRes = await transactionAPI.getByProduct(scannedProduct.productId);
      const txList = historyRes.data.timeline || historyRes.data.transactions || [];
      setProductHistory(txList);
      
      // Track received products - save to inventory
      if (transactionForm.action === 'RECEIVED_BY_WHOLESALER') {
        const alreadyReceived = receivedProducts.some(p => 
          p.productId === scannedProduct.productId || p.productId === scannedProduct._id
        );
        if (!alreadyReceived) {
          try {
            await inventoryAPI.addToInventory({
              productId: scannedProduct.productId || scannedProduct._id,
              productRef: scannedProduct._id,
              productName: scannedProduct.name || scannedProduct.productName,
              category: scannedProduct.category,
              quantity: scannedProduct.quantity || 1,
              unit: scannedProduct.unit,
              pricePerUnit: scannedProduct.pricePerUnit || scannedProduct.price,
              farmerName: scannedProduct.farmerName || scannedProduct.farmer?.name,
              farmerId: scannedProduct.farmerId || scannedProduct.farmer?._id,
              qrCode: scannedProduct.qrCode,
              productData: scannedProduct
            });
            // Refresh inventory
            await fetchInventory();
          } catch (invErr) {
            console.error('Failed to add to inventory:', invErr);
          }
        }
      }
      
      setTransactionForm({ action: 'RECEIVED_BY_WHOLESALER', location: '', notes: '', data: {} });
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record transaction');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date(dateString));
    } catch (e) {
      return 'N/A';
    }
  };

  // Delete product from inventory
  const handleDeleteFromInventory = async (productId) => {
    if (!confirm('Are you sure you want to remove this product from your inventory?')) {
      return;
    }
    
    try {
      await inventoryAPI.removeFromInventory(productId);
      setSuccess('Product removed from inventory');
      await fetchInventory();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove product');
      setTimeout(() => setError(''), 3000);
    }
  };

  // Mark product as ready for transport
  const handleMarkReadyForTransport = async (product) => {
    if (!confirm(`Mark "${product.productName || product.name}" as ready for transport?`)) {
      return;
    }
    
    setSubmitting(true);
    setError('');
    try {
      // Create READY_FOR_TRANSPORT transaction
      await transactionAPI.addPricing(product.productId, {
        actionType: 'READY_FOR_TRANSPORT',
        notes: `Marked ready for transport from wholesaler inventory`,
        location: product.location || 'Warehouse'
      });
      
      setSuccess(`"${product.productName || product.name}" marked as ready for transport! Transporters can now pick it up.`);
      await fetchInventory();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark product ready for transport');
      setTimeout(() => setError(''), 3000);
    } finally {
      setSubmitting(false);
    }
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

  const getFilteredProducts = () => {
    if (categoryFilter === 'all') return availableProducts;
    return availableProducts.filter(p => p.category === categoryFilter);
  };

  const getUniqueCategories = () => {
    const categories = new Set(availableProducts.map(p => p.category).filter(Boolean));
    return Array.from(categories);
  };

  return (
    <div className="wholesaler-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div className="flex items-center gap-3">
          <div className="stat-card-icon blue">
            <Store size={28} />
          </div>
          <div>
            <h1 className="dashboard-title">Wholesaler Dashboard</h1>
            <p className="dashboard-subtitle">Welcome back, {user?.name}</p>
          </div>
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

      {/* Stats */}
      <div className="grid grid-4 mb-6">
        <div className="stat-card">
          <div className="stat-card-icon green">
            <Package size={24} />
          </div>
          <div className="stat-card-value">{availableProducts.length}</div>
          <div className="stat-card-label">Available Products</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon purple">
            <ShoppingCart size={24} />
          </div>
          <div className="stat-card-value">{receivedProducts.length}</div>
          <div className="stat-card-label">Products Received</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon orange">
            <BarChart3 size={24} />
          </div>
          <div className="stat-card-value">{receivedProducts.length}</div>
          <div className="stat-card-label">In Warehouse</div>
        </div>
        <div className="stat-card clickable" onClick={() => setActiveTab('wallet')}>
          <div className="stat-card-icon cyan">
            <IndianRupee size={24} />
          </div>
          <div className="stat-card-value">₹{walletBalance.toLocaleString('en-IN')}</div>
          <div className="stat-card-label">Earnings</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <button 
          onClick={() => setActiveTab('browse')}
          className={`btn ${activeTab === 'browse' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <Leaf size={18} />
          Browse Farmer Products
        </button>
        <button 
          onClick={() => setActiveTab('requests')}
          className={`btn ${activeTab === 'requests' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <MessageSquare size={18} />
          Purchase Requests
        </button>
        <button 
          onClick={() => setActiveTab('receive')}
          className={`btn ${activeTab === 'receive' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <QrCode size={18} />
          Receive Products
        </button>
        <button 
          onClick={() => setActiveTab('inventory')}
          className={`btn ${activeTab === 'inventory' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <Package size={18} />
          Inventory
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

      {/* Browse Farmer Products Tab */}
      {activeTab === 'browse' && (
        <div className="grid grid-2 gap-6">
          {/* Product List */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <Leaf size={20} />
                Farmer Products
              </h3>
              <button 
                onClick={fetchAvailableProducts} 
                className="btn btn-sm btn-secondary"
                disabled={loading}
              >
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
            <div className="card-body">
              {/* Category Filter */}
              <div className="mb-4">
                <label className="form-label flex items-center gap-2">
                  <Filter size={16} />
                  Filter by Category
                </label>
                <select
                  className="form-select"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  {getUniqueCategories().map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {loading ? (
                <div className="text-center py-8">
                  <div className="loading-spinner"></div>
                  <p className="mt-2 text-gray-500">Loading products...</p>
                </div>
              ) : getFilteredProducts().length > 0 ? (
                <div className="space-y-3" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  {getFilteredProducts().map((product) => (
                    <div
                      key={product.productId || product._id}
                      onClick={() => handleSelectProduct(product)}
                      className={`p-3 border rounded-lg cursor-pointer transition ${
                        selectedProduct?.productId === product.productId
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-semibold text-sm">{product.productName}</h4>
                          <p className="text-xs text-gray-500">{product.farmerName || 'Verified Farmer'}</p>
                        </div>
                        <span className="badge badge-green text-xs">{product.category}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-2 text-xs text-gray-600">
                        <MapPin size={14} />
                        {product.origin?.location || 'N/A'}
                      </div>
                      {product.quantity && (
                        <div className="text-xs text-gray-600 mt-1">
                          Qty: {product.quantity} {product.unit || 'units'}
                          {product.soldQuantity && product.soldQuantity > 0 && (
                            <span style={{ color: '#22c55e', fontWeight: '600', marginLeft: '8px' }}>
                              (Sold: {product.soldQuantity} {product.unit})
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <Leaf size={48} />
                  <h3>No Products Available</h3>
                  <p>Check back later for new products from farmers.</p>
                </div>
              )}
            </div>
          </div>

          {/* Product Details */}
          <div>
            {selectedProduct ? (
              <>
                {/* Product Info */}
                <div className="card mb-4">
                  <div className="card-header">
                    <h3 className="card-title">
                      <Package size={20} />
                      {selectedProduct.productName}
                    </h3>
                    <span className="badge badge-green">{selectedProduct.category}</span>
                  </div>
                  <div className="card-body space-y-3">
                    <div>
                      <p className="text-xs text-gray-500">Producer</p>
                      <p className="font-semibold">{selectedProduct.farmerName || 'Verified Farmer'}</p>
                    </div>
                    <div className="flex flex-col gap-2 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <MapPin size={16} />
                        Origin: {selectedProduct.origin?.location || 'N/A'}
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={16} />
                        Listed: {formatDate(selectedProduct.createdAt)}
                      </div>
                    </div>
                    {selectedProduct.quantity && (
                      <div className="p-2 bg-blue-50 rounded text-sm">
                        <span className="font-semibold">{selectedProduct.quantity}</span> {selectedProduct.unit || 'units'} available
                        {selectedProduct.soldQuantity && selectedProduct.soldQuantity > 0 && (
                          <div style={{ marginTop: '8px', fontSize: '0.9rem', color: '#22c55e', fontWeight: '600' }}>
                            Sold: {selectedProduct.soldQuantity} {selectedProduct.unit} of {selectedProduct.originalQuantity || (selectedProduct.quantity + selectedProduct.soldQuantity)} {selectedProduct.unit}
                          </div>
                        )}
                      </div>
                    )}
                    {selectedProduct.description && (
                      <div className="text-sm text-gray-700 p-2 bg-gray-50 rounded">
                        {selectedProduct.description}
                      </div>
                    )}
                    <code className="block p-2 bg-gray-100 rounded text-xs break-all">
                      {selectedProduct.productId}
                    </code>
                    
                    {/* Request to Buy Button */}
                    <button 
                      className="btn btn-success w-full mb-2"
                      onClick={() => {
                        setProductToRequest(selectedProduct);
                        setShowRequestModal(true);
                      }}
                    >
                      <MessageSquare size={18} />
                      Request to Buy
                    </button>
                    
                    {/* Quick Receive Button */}
                    <button 
                      className="btn btn-primary w-full"
                      onClick={() => {
                        setScannedProduct(selectedProduct);
                        setActiveTab('receive');
                      }}
                    >
                      <ShoppingCart size={18} />
                      Receive This Product
                    </button>
                  </div>
                </div>

                {/* Supply Chain Timeline */}
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Supply Chain History</h3>
                    <span className="badge badge-blue">
                      {productHistory.length} {productHistory.length === 1 ? 'Step' : 'Steps'}
                    </span>
                  </div>
                  <div className="card-body">
                    {productHistory.length > 0 ? (
                      <Timeline transactions={productHistory} />
                    ) : (
                      <p className="text-sm text-gray-500 text-center py-4">No transaction history yet.</p>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="card">
                <div className="empty-state">
                  <Package size={64} />
                  <h3>Select a Product</h3>
                  <p>Choose a product from the list to view details and supply chain history.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Receive Products Tab */}
      {activeTab === 'receive' && (
        <div className="grid grid-2 gap-6">
          {/* Left Panel - Scanner */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <QrCode size={20} />
                Scan Product QR
              </h3>
            </div>
            <div className="card-body">
              <QRScanner onScan={handleScan} />
              
              <div className="mt-6">
                <div className="text-center text-gray-500 mb-4">or enter manually</div>
                <form onSubmit={handleManualSearch} className="flex gap-2">
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Enter Product ID"
                    value={manualProductId}
                    onChange={(e) => setManualProductId(e.target.value)}
                  />
                  <button type="submit" className="btn btn-secondary">
                    <Search size={18} />
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Right Panel - Product Info & Actions */}
          <div>
            {loading ? (
              <div className="card">
                <div className="card-body text-center">
                  <div className="loading-spinner"></div>
                  <p className="mt-2 text-gray-500">Loading product...</p>
                </div>
              </div>
            ) : scannedProduct ? (
              <>
                {/* Product Info */}
                <div className="card mb-4">
                  <div className="card-header">
                    <h3 className="card-title">
                      <Package size={20} />
                      {scannedProduct.productName}
                    </h3>
                    <span className="badge badge-green">{scannedProduct.category}</span>
                  </div>
                  <div className="card-body">
                    <div className="flex flex-col gap-2 text-sm text-gray-600 mb-4">
                      <div className="flex items-center gap-2">
                        <MapPin size={16} />
                        Origin: {scannedProduct.origin?.location || 'N/A'}
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={16} />
                        Created: {formatDate(scannedProduct.createdAt)}
                      </div>
                    </div>
                    <code className="block p-2 bg-gray-100 rounded text-xs">
                      {scannedProduct.productId}
                    </code>
                  </div>
                </div>

                {/* Record Action */}
                <div className="card mb-4">
                  <div className="card-header">
                    <h3 className="card-title">
                      <Send size={20} />
                      Record Action
                    </h3>
                  </div>
                  <div className="card-body">
                    <form onSubmit={handleAddTransaction}>
                      <div className="form-group">
                        <label className="form-label">Action</label>
                        <select
                          className="form-select"
                          value={transactionForm.action}
                          onChange={(e) => setTransactionForm({ ...transactionForm, action: e.target.value })}
                          required
                        >
                          {wholesalerActions.map((action) => (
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
                          placeholder="Warehouse location or shelf"
                          value={transactionForm.location}
                          onChange={(e) => setTransactionForm({ ...transactionForm, location: e.target.value })}
                        />
                      </div>
                      
                      <div className="form-group">
                        <label className="form-label">Notes</label>
                        <textarea
                          className="form-textarea"
                          placeholder="Quality notes, condition, bulk pricing, etc."
                          value={transactionForm.notes}
                          onChange={(e) => setTransactionForm({ ...transactionForm, notes: e.target.value })}
                          rows={2}
                        />
                      </div>
                      
                      <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
                        {submitting ? 'Recording...' : `Record ${transactionForm.action.replace(/_/g, ' ')}`}
                      </button>
                    </form>
                  </div>
                </div>

                {/* Supply Chain Timeline */}
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Supply Chain History</h3>
                  </div>
                  <div className="card-body">
                    <Timeline transactions={productHistory} />
                  </div>
                </div>
              </>
            ) : (
              <div className="card">
                <div className="empty-state">
                  <QrCode size={64} />
                  <h3>Scan a Product</h3>
                  <p>Scan a product QR code to receive it and view its supply chain history.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Inventory Tab */}
      {activeTab === 'inventory' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Package size={20} />
              Warehouse Inventory
            </h3>
            <span className="badge badge-purple">{receivedProducts.length} Products</span>
          </div>
          <div className="card-body">
            {receivedProducts.length > 0 ? (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Product ID</th>
                      <th>Name</th>
                      <th>Category</th>
                      <th>Farmer</th>
                      <th>Quantity</th>
                      <th>Received</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receivedProducts.map((product, idx) => (
                      <tr key={product._id || idx}>
                        <td>
                          <code className="text-xs">{(product.productId || '').substring(0, 12)}...</code>
                        </td>
                        <td>{product.productName || product.name}</td>
                        <td>
                          <span className="badge badge-green">{product.category || 'N/A'}</span>
                        </td>
                        <td>{product.farmerName || 'N/A'}</td>
                        <td>{product.quantity || 1} {product.unit || ''}</td>
                        <td>{formatDate(product.receivedAt)}</td>
                        <td className="flex gap-2">
                          <button 
                            className="btn btn-sm btn-secondary"
                            onClick={() => {
                              const prodData = product.productData || product;
                              setScannedProduct(prodData);
                              fetchProduct(product.productId);
                              setActiveTab('receive');
                            }}
                          >
                            <Eye size={14} />
                            View
                          </button>
                          <button 
                            className="btn btn-sm btn-success"
                            onClick={() => handleMarkReadyForTransport(product)}
                          >
                            <Truck size={14} />
                            Ready for Transport
                          </button>
                          <button 
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDeleteFromInventory(product.productId)}
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <Package size={64} />
                <h3>No Products in Warehouse</h3>
                <p>Browse farmer products or scan QR codes to add products to your inventory.</p>
                <button 
                  className="btn btn-primary mt-4"
                  onClick={() => setActiveTab('browse')}
                >
                  <Leaf size={18} />
                  Browse Products
                </button>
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

      {/* Wallet Tab */}
      {activeTab === 'wallet' && <WalletView />}

      {/* Purchase Requests Tab */}
      {activeTab === 'requests' && (
        <PurchaseRequestManager userRole="wholesaler" viewMode="my-requests" />
      )}

      {/* Purchase Request Modal */}
      {showRequestModal && productToRequest && (
        <ProductRequestModal
          product={{
            _id: productToRequest._id,
            name: productToRequest.productName,
            category: productToRequest.category,
            quantity: productToRequest.quantity,
            unit: productToRequest.unit || 'kg',
            price: productToRequest.pricePerUnit || productToRequest.price || 0,
            farmerId: productToRequest.farmerId
          }}
          onClose={() => {
            setShowRequestModal(false);
            setProductToRequest(null);
          }}
          onSuccess={() => {
            setSuccess('Purchase request sent successfully!');
            setTimeout(() => setSuccess(''), 3000);
          }}
        />
      )}
    </div>
  );
};

export default WholesalerDashboard;
