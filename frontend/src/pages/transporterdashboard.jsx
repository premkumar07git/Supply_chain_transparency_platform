import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { productAPI, transactionAPI, authAPI, notificationAPI } from '../api/axios';
import QRScanner from '../components/qrscanner';
import WalletView from '../components/walletview';
import NotificationBell from '../components/NotificationBell';
import { 
  Truck, 
  Package, 
  QrCode, 
  Send,
  AlertCircle,
  CheckCircle,
  MapPin,
  Clock,
  Wallet,
  Search,
  ArrowRight,
  Upload,
  FileText,
  Shield,
  X,
  Eye,
  Download,
  Bell,
  ChevronDown,
  User,
  Navigation
} from 'lucide-react';

const TransporterDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('deliveries');
  const [scannedProduct, setScannedProduct] = useState(null);
  const [productHistory, setProductHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  
  // Available deliveries states
  const [readyProducts, setReadyProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [loadingDeliveries, setLoadingDeliveries] = useState(false);
  const [acceptForm, setAcceptForm] = useState({
    location: '',
    driverLicense: '',
    vehicleNumber: '',
    notes: '',
    destinationType: 'Wholesaler'
  });

  // In-transit products states
  const [inTransitProducts, setInTransitProducts] = useState([]);
  const [loadingInTransit, setLoadingInTransit] = useState(false);
  const [selectedInTransitProduct, setSelectedInTransitProduct] = useState(null);
  
  // License verification states
  const [licenseFile, setLicenseFile] = useState(null);
  const [licensePreview, setLicensePreview] = useState(null);
  const [licenseVerified, setLicenseVerified] = useState(false);
  const [uploadedLicense, setUploadedLicense] = useState(null); // License from server
  const [uploadingLicense, setUploadingLicense] = useState(false);
  const [showLicensePreview, setShowLicensePreview] = useState(false);
  const [loadingLicense, setLoadingLicense] = useState(true);
  
  // Fetch uploaded license on mount
  useEffect(() => {
    const fetchMyLicense = async () => {
      try {
        const response = await authAPI.getMyLicense();
        console.log('Fetched license:', response.data);
        if (response.data?.license) {
          setUploadedLicense(response.data.license);
          setLicenseVerified(true); // License exists (uploaded)
        }
      } catch (err) {
        // No license uploaded yet - that's okay
        console.log('No license found:', err.response?.data?.message || err.message);
        setLicenseVerified(false);
        setUploadedLicense(null);
      } finally {
        setLoadingLicense(false);
      }
    };
    
    fetchMyLicense();
  }, []);
  
  // Fetch sold products for transporters
  useEffect(() => {
    fetchReadyProducts();
    fetchInTransitProducts();
  }, []);

  const fetchReadyProducts = async () => {
    setLoadingDeliveries(true);
    try {
      const response = await productAPI.getSoldForTransport();
      // Handle both array and object responses
      const products = Array.isArray(response.data) 
        ? response.data 
        : (response.data?.data || response.data?.products || []);
      setReadyProducts(Array.isArray(products) ? products : []);
    } catch (err) {
      console.error('Failed to fetch ready products:', err);
      setReadyProducts([]);
    } finally {
      setLoadingDeliveries(false);
    }
  };

  // Fetch in-transit products (products the transporter has accepted)
  const fetchInTransitProducts = async () => {
    setLoadingInTransit(true);
    try {
      const response = await transactionAPI.getTransporterDeliveries();
      const products = Array.isArray(response.data) 
        ? response.data 
        : (response.data?.data || response.data?.products || []);
      setInTransitProducts(Array.isArray(products) ? products : []);
    } catch (err) {
      console.error('Failed to fetch in-transit products:', err);
      setInTransitProducts([]);
    } finally {
      setLoadingInTransit(false);
    }
  };
  
  const handleAcceptDelivery = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setSubmitting(true);
    setError('');
    try {
      await productAPI.assignTransporter(selectedProduct.productId);
      setSuccess(`Successfully accepted delivery for ${selectedProduct.productName}! ${selectedProduct.sellerRole === 'Wholesaler' ? 'Wholesaler' : 'Farmer'} and relevant parties have been notified.`);
      setSelectedProduct(null);
      setAcceptForm({
        location: '',
        driverLicense: '',
        vehicleNumber: '',
        notes: '',
        destinationType: 'Wholesaler'
      });
      fetchReadyProducts();
      fetchInTransitProducts(); // Refresh in-transit products
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to accept delivery');
    } finally {
      setSubmitting(false);
    }
  };
  
  const [transactionForm, setTransactionForm] = useState({
    action: 'PICKUP_INITIATED',
    location: '',
    notes: '',
    driverLicense: '',
    vehicleNumber: '',
    temperature: '',
    data: {}
  });
  
  const [manualProductId, setManualProductId] = useState('');

  const transporterActions = [
    'PICKUP_INITIATED',
    'IN_TRANSIT',
    'STORAGE_UPDATE',
    'DELIVERED'
  ];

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
      // Fetch product details
      const productRes = await productAPI.getByProductId(productId);
      setScannedProduct(productRes.data.product);
      
      // Fetch transaction history
      const historyRes = await transactionAPI.getByProduct(productId);
      const txList = historyRes.data.timeline || historyRes.data.transactions || [];
      setProductHistory(txList);
    } catch (err) {
      setError(err.response?.data?.message || 'Product not found');
      setScannedProduct(null);
      setProductHistory([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    if (!scannedProduct) return;
    
    setSubmitting(true);
    setError('');
    
    try {
      await transactionAPI.addLogistics(scannedProduct.productId, {
        actionType: transactionForm.action,
        location: transactionForm.location,
        notes: transactionForm.notes,
        vehicleInfo: {
          driverLicense: transactionForm.driverLicense,
          vehicleNumber: transactionForm.vehicleNumber
        },
        temperature: transactionForm.temperature ? Number(transactionForm.temperature) : undefined
      });
      setSuccess('Transaction recorded successfully!');
      
      // Refresh history
      const historyRes = await transactionAPI.getByProduct(scannedProduct.productId);
      const txList = historyRes.data.timeline || historyRes.data.transactions || [];
      setProductHistory(txList);
      
      setTransactionForm({ action: 'IN_TRANSIT', location: '', notes: '', driverLicense: '', vehicleNumber: '', temperature: '', data: {} });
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

  // License file handlers
  const handleLicenseFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
      if (!allowedTypes.includes(file.type)) {
        setError('Please upload a PDF or image file (JPG, PNG)');
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        return;
      }
      
      setLicenseFile(file);
      
      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setLicensePreview(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        setLicensePreview(null);
      }
    }
  };

  const handleLicenseUpload = async () => {
    if (!licenseFile) {
      setError('Please select a file to upload');
      return;
    }
    
    setUploadingLicense(true);
    setError('');
    
    try {
      // Convert file to base64
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          await authAPI.uploadLicense({
            fileName: licenseFile.name,
            fileData: reader.result,
            fileType: licenseFile.type
          });
          
          setLicenseVerified(true);
          setUploadedLicense({
            fileName: licenseFile.name,
            fileData: reader.result,
            fileType: licenseFile.type,
            uploadedAt: new Date().toISOString(),
            verified: false
          });
          setLicenseFile(null);
          setLicensePreview(null);
          
          setSuccess('License uploaded successfully! Pending verification.');
          setTimeout(() => setSuccess(''), 3000);
          setUploadingLicense(false);
        } catch (err) {
          setError(err.response?.data?.message || 'Failed to upload license. Please try again.');
          setUploadingLicense(false);
        }
      };
      reader.readAsDataURL(licenseFile);
    } catch (err) {
      setError('Failed to upload license. Please try again.');
      setUploadingLicense(false);
    }
  };

  const handleRemoveLicense = () => {
    setLicenseFile(null);
    setLicensePreview(null);
    setLicenseVerified(false);
    setUploadedLicense(null);
  };

  return (
    <div className="transporter-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div className="flex items-center gap-3">
          <div className="stat-card-icon blue">
            <Truck size={28} />
          </div>
          <div>
            <h1 className="dashboard-title">Transporter Dashboard</h1>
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

      {/* Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <button 
          onClick={() => setActiveTab('deliveries')}
          className={`btn ${activeTab === 'deliveries' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <Truck size={18} />
          Available Deliveries
          {Array.isArray(readyProducts) && readyProducts.length > 0 && (
            <span className="badge badge-green ml-2">{readyProducts.length}</span>
          )}
        </button>
        <button 
          onClick={() => setActiveTab('my-deliveries')}
          className={`btn ${activeTab === 'my-deliveries' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <Navigation size={18} />
          My Deliveries
          {Array.isArray(inTransitProducts) && inTransitProducts.length > 0 && (
            <span className="badge badge-blue ml-2">{inTransitProducts.length}</span>
          )}
        </button>
        <button 
          onClick={() => setActiveTab('scan')}
          className={`btn ${activeTab === 'scan' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <QrCode size={18} />
          Scan Product
        </button>
        <button 
          onClick={() => setActiveTab('verification')}
          className={`btn ${activeTab === 'verification' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <Shield size={18} />
          Verification
          {licenseVerified && <CheckCircle size={14} className="text-green-500" />}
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

      {activeTab === 'deliveries' && (
        <div className="grid grid-2 gap-6">
          {/* Left Panel - Available Products Dropdown */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <Package size={20} />
                Products Ready for Transport
              </h3>
              <span className="badge badge-blue">{Array.isArray(readyProducts) ? readyProducts.length : 0} available</span>
            </div>
            <div className="card-body">
              {loadingDeliveries ? (
                <div className="text-center py-6">
                  <div className="loading-spinner"></div>
                  <p className="mt-2 text-gray-500">Loading available deliveries...</p>
                </div>
              ) : !Array.isArray(readyProducts) || readyProducts.length === 0 ? (
                <div className="empty-state py-8">
                  <Truck size={48} className="text-gray-400" />
                  <h4 className="mt-4 text-gray-600">No Products Available</h4>
                  <p className="text-gray-500 text-sm">No products are currently ready for transport.</p>
                  <button 
                    onClick={fetchReadyProducts}
                    className="btn btn-secondary mt-4"
                  >
                    Refresh
                  </button>
                </div>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label">Select Product to Deliver</label>
                    <div className="relative">
                      <select
                        className="form-select"
                        value={selectedProduct?.productId || ''}
                        onChange={(e) => {
                          const product = readyProducts.find(p => p.productId === e.target.value);
                          setSelectedProduct(product || null);
                        }}
                      >
                        <option value="">-- Select a product --</option>
                        {Array.isArray(readyProducts) && readyProducts.map((product) => (
                          <option key={product.productId} value={product.productId}>
                            {product.productName} - {product.quantity} {product.unit} ({product.sellerRole}: {product.sellerName})
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    </div>
                  </div>
                  
                  {/* Product List View */}
                  <div className="mt-4 space-y-3 max-h-80 overflow-y-auto">
                    {Array.isArray(readyProducts) && readyProducts.map((product) => (
                      <div 
                        key={product.productId}
                        onClick={() => setSelectedProduct(product)}
                        className={`p-4 border rounded-lg cursor-pointer transition-all ${
                          selectedProduct?.productId === product.productId 
                            ? 'border-primary bg-primary/5' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-semibold">{product.productName}</h4>
                            <p className="text-sm text-gray-600">
                              {product.quantity} {product.unit} • {product.category}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <span className={`badge ${product.sellerRole === 'Wholesaler' ? 'badge-purple' : 'badge-green'}`}>
                              {product.sellerRole}
                            </span>
                            <span className="badge badge-blue">Ready</span>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center gap-4 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <User size={14} />
                            {product.sellerName}
                            {product.sellerRole === 'Wholesaler' && product.farmerName && (
                              <span className="text-xs text-gray-400 ml-1">(from {product.farmerName})</span>
                            )}
                          </span>
                          {product.origin?.location && (
                            <span className="flex items-center gap-1">
                              <MapPin size={14} />
                              {product.origin.location}
                            </span>
                          )}
                        </div>
                        <code className="block mt-2 text-xs text-gray-400">{product.productId}</code>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
          
          {/* Right Panel - Accept Delivery Form */}
          <div>
            {selectedProduct ? (
              <>
                {/* Selected Product Info */}
                <div className="card mb-4">
                  <div className="card-header">
                    <h3 className="card-title">
                      <Package size={20} />
                      Selected Product
                    </h3>
                    <button 
                      onClick={() => setSelectedProduct(null)}
                      className="btn btn-secondary btn-sm"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="card-body">
                    <h4 className="font-semibold text-lg">{selectedProduct.productName}</h4>
                    <div className="grid grid-2 gap-4 mt-3">
                      <div>
                        <p className="text-sm text-gray-500">Quantity</p>
                        <p className="font-medium">{selectedProduct.quantity} {selectedProduct.unit}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Category</p>
                        <p className="font-medium">{selectedProduct.category}</p>
                      </div>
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
                          <div>
                            <p className="text-sm text-gray-500">Origin</p>
                            <p className="font-medium">{selectedProduct.origin?.location || 'N/A'}</p>
                          </div>
                        </>
                      )}
                      {selectedProduct.sellerRole === 'Farmer' && (
                        <div>
                          <p className="text-sm text-gray-500">Origin</p>
                          <p className="font-medium">{selectedProduct.origin?.location || 'N/A'}</p>
                        </div>
                      )}
                    </div>
                    <code className="block mt-3 p-2 bg-gray-100 rounded text-xs">
                      {selectedProduct.productId}
                    </code>
                  </div>
                </div>
                
                {/* Accept Delivery Form */}
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">
                      <Navigation size={20} />
                      Accept Delivery
                    </h3>
                  </div>
                  <div className="card-body">
                    <form onSubmit={handleAcceptDelivery}>
                      <div className="form-group">
                        <label className="form-label">Pickup Location *</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g., Farm Gate, Village Name"
                          value={acceptForm.location}
                          onChange={(e) => setAcceptForm({ ...acceptForm, location: e.target.value })}
                          required
                        />
                      </div>
                      
                      <div className="grid grid-2 gap-4">
                        <div className="form-group">
                          <label className="form-label">Driver License No. *</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g., DL1234567890"
                            value={acceptForm.driverLicense}
                            onChange={(e) => setAcceptForm({ ...acceptForm, driverLicense: e.target.value })}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Vehicle Number *</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g., TN01AB1234"
                            value={acceptForm.vehicleNumber}
                            onChange={(e) => setAcceptForm({ ...acceptForm, vehicleNumber: e.target.value })}
                            required
                          />
                        </div>
                      </div>
                      
                      <div className="form-group">
                        <label className="form-label">Destination Type</label>
                        <select
                          className="form-select"
                          value={acceptForm.destinationType}
                          onChange={(e) => setAcceptForm({ ...acceptForm, destinationType: e.target.value })}
                        >
                          <option value="Wholesaler">Wholesaler</option>
                          <option value="Retailer">Retailer</option>
                          <option value="Storage">Storage Facility</option>
                        </select>
                      </div>
                      
                      <div className="form-group">
                        <label className="form-label">Notes (Optional)</label>
                        <textarea
                          className="form-textarea"
                          placeholder="Any additional notes about the pickup..."
                          value={acceptForm.notes}
                          onChange={(e) => setAcceptForm({ ...acceptForm, notes: e.target.value })}
                          rows={2}
                        />
                      </div>
                      
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                        <div className="flex items-start gap-2">
                          <Bell size={18} className="text-blue-500 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-blue-800">Notification Info</p>
                            <p className="text-sm text-blue-600">
                              When you accept this delivery, the {selectedProduct.sellerRole?.toLowerCase()} ({selectedProduct.sellerName}) 
                              {selectedProduct.sellerRole === 'Wholesaler' && (
                                <> and the original farmer ({selectedProduct.farmerName})</>
                              )} and all wholesalers will be notified automatically.
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      <button 
                        type="submit" 
                        className="btn btn-primary w-full"
                        disabled={submitting}
                      >
                        {submitting ? (
                          'Accepting Delivery...'
                        ) : (
                          <>
                            <CheckCircle size={18} />
                            Accept Delivery
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                </div>
              </>
            ) : (
              <div className="card">
                <div className="empty-state py-12">
                  <Package size={64} className="text-gray-400" />
                  <h3 className="mt-4">Select a Product</h3>
                  <p className="text-gray-500">Select a product from the list to accept delivery.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'my-deliveries' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Navigation size={20} />
              My Current Deliveries
            </h3>
            <span className="badge badge-blue">{Array.isArray(inTransitProducts) ? inTransitProducts.length : 0} in transit</span>
          </div>
          <div className="card-body">
            {loadingInTransit ? (
              <div className="text-center py-6">
                <div className="loading-spinner"></div>
                <p className="mt-2 text-gray-500">Loading your deliveries...</p>
              </div>
            ) : !Array.isArray(inTransitProducts) || inTransitProducts.length === 0 ? (
              <div className="empty-state py-8">
                <Navigation size={48} className="text-gray-400" />
                <h4 className="mt-4 text-gray-600">No Active Deliveries</h4>
                <p className="text-gray-500 text-sm">You haven't accepted any deliveries yet. Go to "Available Deliveries" to get started.</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>From Farmer</th>
                      <th>Quantity</th>
                      <th>Pickup Location</th>
                      <th>Destination</th>
                      <th>Vehicle</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inTransitProducts.map(delivery => (
                      <tr key={delivery._id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <div style={{ background: '#3b82f6', padding: '6px', borderRadius: '6px', display: 'flex' }}>
                              <Package size={16} style={{ color: 'white' }} />
                            </div>
                            <div>
                              <div className="font-semibold">{delivery.productName}</div>
                              <div className="text-xs text-gray-500">{delivery.productId}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="font-medium">{delivery.farmerName}</div>
                        </td>
                        <td>
                          <span className="badge badge-blue">{delivery.soldQuantity || delivery.quantity} {delivery.unit}</span>
                        </td>
                        <td className="text-sm">{delivery.pickupLocation || 'N/A'}</td>
                        <td className="text-sm capitalize">{delivery.destinationType}</td>
                        <td>
                          <div className="text-xs">
                            <div className="font-medium">{delivery.vehicleInfo?.vehicleNumber || 'N/A'}</div>
                            <div className="text-gray-500">{delivery.vehicleInfo?.driverName || 'N/A'}</div>
                          </div>
                        </td>
                        <td>
                          {delivery.status === 'DELIVERED' ? (
                            <span className="badge badge-green" style={{ background: '#22c55e', borderColor: '#22c55e' }}>
                              <CheckCircle size={12} style={{ marginRight: '4px' }} />
                              DELIVERED
                            </span>
                          ) : (
                            <span className="badge badge-blue" style={{ background: '#06b6d4', borderColor: '#06b6d4' }}>
                              <Navigation size={12} style={{ marginRight: '4px' }} />
                              IN_TRANSIT
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'scan' && (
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
                      Product Details
                    </h3>
                    <span className="badge badge-green">{scannedProduct.category}</span>
                  </div>
                  <div className="card-body">
                    <h4 className="font-semibold text-lg mb-2">{scannedProduct.productName}</h4>
                    <div className="flex flex-col gap-2 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <MapPin size={16} />
                        Origin: {scannedProduct.origin?.location || 'N/A'}
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={16} />
                        Created: {formatDate(scannedProduct.createdAt)}
                      </div>
                    </div>
                    <code className="block mt-3 p-2 bg-gray-100 rounded text-xs">
                      {scannedProduct.productId}
                    </code>
                  </div>
                </div>

                {/* Add Transaction */}
                <div className="card mb-4">
                  <div className="card-header">
                    <h3 className="card-title">
                      <Send size={20} />
                      Record Transport Update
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
                          {transporterActions.map((action) => (
                            <option key={action} value={action}>
                              {action.replace(/_/g, ' ')}
                            </option>
                          ))}
                        </select>
                      </div>
                      
                      <div className="form-group">
                        <label className="form-label">Current Location</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g., Interstate 95, Mile 234"
                          value={transactionForm.location}
                          onChange={(e) => setTransactionForm({ ...transactionForm, location: e.target.value })}
                          required
                        />
                      </div>

                      <div className="grid grid-2 gap-4">
                        <div className="form-group">
                          <label className="form-label">Driver License No. *</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g., DL1234567890"
                            value={transactionForm.driverLicense}
                            onChange={(e) => setTransactionForm({ ...transactionForm, driverLicense: e.target.value })}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Vehicle Number *</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g., TN01AB1234"
                            value={transactionForm.vehicleNumber}
                            onChange={(e) => setTransactionForm({ ...transactionForm, vehicleNumber: e.target.value })}
                            required
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Temperature (°C) - Optional</label>
                        <input
                          type="number"
                          className="form-input"
                          placeholder="e.g., 4 (for cold storage)"
                          value={transactionForm.temperature}
                          onChange={(e) => setTransactionForm({ ...transactionForm, temperature: e.target.value })}
                        />
                      </div>
                      
                      <div className="form-group">
                        <label className="form-label">Notes</label>
                        <textarea
                          className="form-textarea"
                          placeholder="Any additional notes..."
                          value={transactionForm.notes}
                          onChange={(e) => setTransactionForm({ ...transactionForm, notes: e.target.value })}
                          rows={2}
                        />
                      </div>
                      
                      <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
                        {submitting ? 'Recording...' : 'Record Update'}
                      </button>
                    </form>
                  </div>
                </div>

                {/* Recent History */}
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Recent Updates</h3>
                    <span className="badge badge-blue">{productHistory.length} total</span>
                  </div>
                  <div className="card-body">
                    {productHistory.length > 0 ? (
                      <div className="space-y-3">
                        {productHistory.slice(-5).reverse().map((tx, idx) => (
                          <div key={idx} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                            <div className="stat-card-icon blue" style={{ width: 32, height: 32, minWidth: 32 }}>
                              <ArrowRight size={16} />
                            </div>
                            <div className="flex-1">
                              <div className="flex justify-between items-start">
                                <span className="font-medium">{(tx.actionType || tx.action || 'Unknown').replace(/_/g, ' ')}</span>
                                <span className="text-xs text-gray-500">{formatDate(tx.timestamp || tx.createdAt)}</span>
                              </div>
                              <div className="text-sm text-gray-500">
                                by {tx.actorName || 'Unknown'} ({tx.actorRole || 'Unknown'})
                              </div>
                              {(tx.data?.location || tx.location) && (
                                <div className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                                  <MapPin size={12} />
                                  {tx.data?.location || tx.location}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500 text-center">No transactions yet</p>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="card">
                <div className="empty-state">
                  <QrCode size={64} />
                  <h3>Scan a Product</h3>
                  <p>Scan a product QR code to view details and record transport updates.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'verification' && (
        <div className="grid grid-2 gap-6">
          {/* License Upload Section */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <Shield size={20} />
                Driving License Verification
              </h3>
              {licenseVerified && uploadedLicense?.verified && (
                <span className="badge badge-green">
                  <CheckCircle size={14} />
                  Verified
                </span>
              )}
              {licenseVerified && !uploadedLicense?.verified && (
                <span className="badge badge-orange">
                  Pending
                </span>
              )}
            </div>
            <div className="card-body">
              <p className="text-gray-600 mb-4">
                Upload your driving license (PDF or Image) for verification. This is required for transporting goods.
              </p>
              
              {loadingLicense && (
                <div className="text-center py-6">
                  <div className="loading-spinner"></div>
                  <p className="mt-2 text-gray-500">Loading license...</p>
                </div>
              )}
              
              {!loadingLicense && !licenseFile && !licenseVerified && (
                <div className="license-upload-area">
                  <input
                    type="file"
                    id="license-upload"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleLicenseFileChange}
                    className="hidden"
                  />
                  <label htmlFor="license-upload" className="license-dropzone">
                    <Upload size={48} className="text-gray-400" />
                    <div className="mt-4">
                      <span className="text-primary font-medium">Click to upload</span>
                      <span className="text-gray-500"> or drag and drop</span>
                    </div>
                    <p className="text-sm text-gray-400 mt-2">PDF, JPG, PNG (Max 5MB)</p>
                  </label>
                </div>
              )}
              
              {licenseFile && !licenseVerified && (
                <div className="license-preview-card">
                  <div className="flex items-center gap-3">
                    <div className="stat-card-icon blue">
                      <FileText size={24} />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{licenseFile.name}</p>
                      <p className="text-sm text-gray-500">
                        {(licenseFile.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {licensePreview && (
                        <button 
                          onClick={() => setShowLicensePreview(true)}
                          className="btn btn-secondary btn-sm"
                        >
                          <Eye size={16} />
                        </button>
                      )}
                      <button 
                        onClick={handleRemoveLicense}
                        className="btn btn-danger btn-sm"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                  
                  <button 
                    onClick={handleLicenseUpload}
                    className="btn btn-primary w-full mt-4"
                    disabled={uploadingLicense}
                  >
                    {uploadingLicense ? (
                      <>Uploading...</>
                    ) : (
                      <>
                        <Upload size={18} />
                        Upload License
                      </>
                    )}
                  </button>
                </div>
              )}
              
              {licenseVerified && uploadedLicense && (
                <div className="license-verified-card">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="stat-card-icon green">
                      <CheckCircle size={24} />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-green-600">
                        {uploadedLicense.verified ? 'License Verified' : 'License Uploaded (Pending Verification)'}
                      </p>
                      <p className="text-sm text-gray-500">
                        {uploadedLicense.fileName || 'Document uploaded'}
                      </p>
                    </div>
                    <button 
                      onClick={() => setShowLicensePreview(true)}
                      className="btn btn-secondary btn-sm"
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </div>
                  <button 
                    onClick={handleRemoveLicense}
                    className="btn btn-danger w-full"
                  >
                    <X size={18} />
                    Remove & Re-upload
                  </button>
                </div>
              )}
            </div>
          </div>
          
          {/* Verification Info */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <FileText size={20} />
                Verification Requirements
              </h3>
            </div>
            <div className="card-body">
              <div className="verification-checklist">
                <div className={`checklist-item ${licenseVerified ? 'completed' : ''}`}>
                  <div className={`checklist-icon ${licenseVerified ? 'green' : 'gray'}`}>
                    {licenseVerified ? <CheckCircle size={20} /> : <Shield size={20} />}
                  </div>
                  <div>
                    <p className="font-medium">Valid Driving License</p>
                    <p className="text-sm text-gray-500">Upload a clear copy of your driving license</p>
                  </div>
                </div>
                
                <div className="checklist-item">
                  <div className="checklist-icon gray">
                    <Truck size={20} />
                  </div>
                  <div>
                    <p className="font-medium">Vehicle Registration</p>
                    <p className="text-sm text-gray-500">Enter vehicle details when recording transport</p>
                  </div>
                </div>
                
                <div className="checklist-item">
                  <div className="checklist-icon gray">
                    <Package size={20} />
                  </div>
                  <div>
                    <p className="font-medium">Goods in Transit Insurance</p>
                    <p className="text-sm text-gray-500">Recommended for high-value goods</p>
                  </div>
                </div>
              </div>
              
              <div className="verification-note mt-6">
                <AlertCircle size={18} className="text-amber-500" />
                <p className="text-sm text-gray-600">
                  License verification is required before you can pick up goods. 
                  Please ensure your documents are valid and clearly visible.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* License Preview Modal */}
      {showLicensePreview && (licensePreview || uploadedLicense?.fileData) && (
        <div className="modal-overlay" onClick={() => setShowLicensePreview(false)}>
          <div className="modal-content license-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Shield size={20} />
                License Preview
              </h3>
              <button onClick={() => setShowLicensePreview(false)} className="modal-close">
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              {uploadedLicense && (
                <div className="flex items-center gap-2 mb-4">
                  <span className={`badge ${uploadedLicense.verified ? 'badge-green' : 'badge-orange'}`}>
                    {uploadedLicense.verified ? 'Verified' : 'Pending Verification'}
                  </span>
                  <span className="text-sm text-gray-500">{uploadedLicense.fileName}</span>
                </div>
              )}
              
              {(licensePreview || uploadedLicense?.fileType?.startsWith('image/')) ? (
                <img 
                  src={licensePreview || uploadedLicense?.fileData} 
                  alt="License Preview" 
                  className="license-preview-image" 
                />
              ) : uploadedLicense?.fileType === 'application/pdf' ? (
                <div className="pdf-preview">
                  <FileText size={48} className="text-gray-400" style={{ marginBottom: '1rem' }} />
                  <p className="text-gray-500 mb-4">PDF Document</p>
                  <a 
                    href={uploadedLicense.fileData} 
                    download={uploadedLicense.fileName}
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
    </div>
  );
};

export default TransporterDashboard;
