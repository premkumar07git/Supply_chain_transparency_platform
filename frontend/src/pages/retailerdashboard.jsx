import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { productAPI, transactionAPI, walletAPI, notificationAPI } from '../api/axios';
import QRScanner from '../components/qrscanner';
import Timeline from '../components/timeline';
import WalletView from '../components/walletview';
import NotificationBell from '../components/NotificationBell';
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
  IndianRupee
} from 'lucide-react';

const RetailerDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('receive');
  const [scannedProduct, setScannedProduct] = useState(null);
  const [productHistory, setProductHistory] = useState([]);
  const [receivedProducts, setReceivedProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  
  const [transactionForm, setTransactionForm] = useState({
    action: 'RECEIVED_BY_RETAILER',
    location: '',
    notes: '',
    data: {}
  });
  
  const [manualProductId, setManualProductId] = useState('');

  const retailerActions = [
    'RECEIVED_BY_RETAILER',
    'QUALITY_CHECK',
    'PRICING_SET',
    'SOLD_TO_CONSUMER',
    'PAYMENT_RECEIVED'
  ];

  // Fetch wallet balance on mount
  useEffect(() => {
    fetchWalletBalance();
  }, []);

  const fetchWalletBalance = async () => {
    try {
      const response = await walletAPI.getMyWallet();
      setWalletBalance(response.data?.summary?.balance || 0);
    } catch (err) {
      console.log('Could not fetch wallet balance');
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
      setProductHistory(historyRes.data.transactions || []);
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
      await transactionAPI.addPricing(scannedProduct.productId, {
        actionType: transactionForm.action,
        notes: transactionForm.notes,
        ...transactionForm.data
      });
      setSuccess(`Product ${transactionForm.action.toLowerCase()} recorded!`);
      
      // Refresh history
      const historyRes = await transactionAPI.getByProduct(scannedProduct.productId);
      const txList = historyRes.data.timeline || historyRes.data.transactions || [];
      setProductHistory(txList);
      
      // Track received products
      if (transactionForm.action === 'RECEIVED_BY_RETAILER') {
        setReceivedProducts([...receivedProducts, scannedProduct]);
      }
      
      setTransactionForm({ action: 'RECEIVED_BY_RETAILER', location: '', notes: '', data: {} });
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

  return (
    <div className="retailer-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div className="flex items-center gap-3">
          <div className="stat-card-icon purple">
            <Store size={28} />
          </div>
          <div>
            <h1 className="dashboard-title">
              {user?.role === 'Wholesaler' ? 'Wholesaler' : 'Retailer'} Dashboard
            </h1>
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
          <div className="stat-card-value">{receivedProducts.length}</div>
          <div className="stat-card-label">Products Received</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon blue">
            <ShoppingCart size={24} />
          </div>
          <div className="stat-card-value">0</div>
          <div className="stat-card-label">Products Sold</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon orange">
            <BarChart3 size={24} />
          </div>
          <div className="stat-card-value">{receivedProducts.length}</div>
          <div className="stat-card-label">In Stock</div>
        </div>
        <div className="stat-card clickable" onClick={() => setActiveTab('wallet')}>
          <div className="stat-card-icon purple">
            <IndianRupee size={24} />
          </div>
          <div className="stat-card-value">₹{walletBalance.toLocaleString('en-IN')}</div>
          <div className="stat-card-label">Current Balance</div>
        </div>
      </div>

      {/* Split Payment Preview */}
      <div className="card mb-6">
        <div className="card-header">
          <h3 className="card-title">
            <DollarSign size={20} />
            Payment Split Distribution
          </h3>
        </div>
        <div className="card-body">
          <div className="grid grid-3 gap-4">
            {/* Farmer Split */}
            <div style={{ 
              background: '#22c55e', 
              borderRadius: '12px', 
              padding: '1.2rem',
              boxShadow: '0 4px 10px rgba(34, 197, 94, 0.25)',
              color: 'white'
            }}>
              <div className="flex items-center gap-2 mb-2">
                <span style={{ fontSize: '1.5rem' }}>🌾</span>
                <span style={{ fontWeight: '600', fontSize: '1.1rem' }}>Farmer</span>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: '700' }}>50%</div>
              <div style={{ fontSize: '0.85rem', opacity: '0.9' }}>Producer Share</div>
            </div>

            {/* Transporter Split */}
            <div style={{ 
              background: '#3b82f6', 
              borderRadius: '12px', 
              padding: '1.2rem',
              boxShadow: '0 4px 10px rgba(59, 130, 246, 0.25)',
              color: 'white'
            }}>
              <div className="flex items-center gap-2 mb-2">
                <span style={{ fontSize: '1.5rem' }}>🚛</span>
                <span style={{ fontWeight: '600', fontSize: '1.1rem' }}>Transporter</span>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: '700' }}>20%</div>
              <div style={{ fontSize: '0.85rem', opacity: '0.9' }}>Logistics Share</div>
            </div>

            {/* Wholesaler Split */}
            <div style={{ 
              background: '#a855f7', 
              borderRadius: '12px', 
              padding: '1.2rem',
              boxShadow: '0 4px 10px rgba(168, 85, 247, 0.25)',
              color: 'white'
            }}>
              <div className="flex items-center gap-2 mb-2">
                <span style={{ fontSize: '1.5rem' }}>🏪</span>
                <span style={{ fontWeight: '600', fontSize: '1.1rem' }}>Wholesaler</span>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: '700' }}>30%</div>
              <div style={{ fontSize: '0.85rem', opacity: '0.9' }}>Distribution Share</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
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
                          {retailerActions.map((action) => (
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
                          placeholder="Store location or shelf"
                          value={transactionForm.location}
                          onChange={(e) => setTransactionForm({ ...transactionForm, location: e.target.value })}
                        />
                      </div>
                      
                      <div className="form-group">
                        <label className="form-label">Notes</label>
                        <textarea
                          className="form-textarea"
                          placeholder="Quality notes, condition, etc."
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

      {activeTab === 'inventory' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Package size={20} />
              Received Products
            </h3>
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
                      <th>Origin</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receivedProducts.map((product, idx) => (
                      <tr key={idx}>
                        <td>
                          <code className="text-xs">{product.productId.substring(0, 12)}...</code>
                        </td>
                        <td>{product.productName}</td>
                        <td>
                          <span className="badge badge-green">{product.category}</span>
                        </td>
                        <td>{product.origin?.location || 'N/A'}</td>
                        <td>
                          <button 
                            className="btn btn-sm btn-secondary"
                            onClick={() => {
                              setScannedProduct(product);
                              setActiveTab('receive');
                              fetchProduct(product.productId);
                            }}
                          >
                            View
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
                <h3>No Products Received</h3>
                <p>Scan products to add them to your inventory.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'wallet' && <WalletView />}
    </div>
  );
};

export default RetailerDashboard;
