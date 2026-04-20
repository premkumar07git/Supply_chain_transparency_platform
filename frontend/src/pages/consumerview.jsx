import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { productAPI, transactionAPI } from '../api/axios';
import QRScanner from '../components/qrscanner';
import Timeline from '../components/timeline';
import QRGenerator from '../components/qrgenerator';
import { 
  Search, 
  Package, 
  AlertCircle,
  QrCode,
  MapPin,
  Calendar,
  User,
  Tag,
  Clock,
  Shield
} from 'lucide-react';
import { useEffect } from 'react';

const ConsumerView = () => {
  const { productId: urlProductId } = useParams();
  const navigate = useNavigate();
  
  const [searchMode, setSearchMode] = useState('scan'); // 'scan' or 'manual'
  const [manualProductId, setManualProductId] = useState('');
  const [product, setProduct] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Load product from URL if present
  useEffect(() => {
    if (urlProductId) {
      fetchProduct(urlProductId);
    }
  }, [urlProductId]);

  const handleScan = async (productId) => {
    navigate(`/track/${productId}`);
    await fetchProduct(productId);
  };

  const handleManualSearch = async (e) => {
    e.preventDefault();
    if (manualProductId.trim()) {
      navigate(`/track/${manualProductId.trim()}`);
      await fetchProduct(manualProductId.trim());
    }
  };

  const fetchProduct = async (productId) => {
    setLoading(true);
    setError('');
    setProduct(null);
    setTransactions([]);
    
    try {
      // Fetch product details
      const productRes = await productAPI.getByProductId(productId);
      setProduct(productRes.data.product);
      
      // Fetch transaction history
      const historyRes = await transactionAPI.getByProduct(productId);
      // Handle both response structures (timeline or transactions)
      const txList = historyRes.data.timeline || historyRes.data.transactions || [];
      setTransactions(txList);
    } catch (err) {
      setError(err.response?.data?.message || 'Product not found. Please check the ID and try again.');
    } finally {
      setLoading(false);
    }
  };

  const resetSearch = () => {
    setProduct(null);
    setTransactions([]);
    setError('');
    setManualProductId('');
    navigate('/consumer');
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date(dateString));
    } catch (e) {
      return 'N/A';
    }
  };

  return (
    <div className="consumer-view">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex justify-center mb-4">
          <div className="stat-card-icon green" style={{ width: 64, height: 64 }}>
            <Package size={32} />
          </div>
        </div>
        <h1 className="dashboard-title">Track Your Product</h1>
        <p className="dashboard-subtitle">
          Scan a QR code or enter a product ID to view its complete supply chain journey
        </p>
      </div>

      {/* No Login Required Notice */}
      <div className="alert alert-info mb-6" style={{ maxWidth: 600, margin: '0 auto 2rem' }}>
        <Shield size={18} />
        <div>
          <strong>Public Access</strong>
          <p className="text-sm mt-1">
            No login required. Anyone can verify product authenticity and trace its journey.
          </p>
        </div>
      </div>

      {!product && !loading && (
        <div className="card" style={{ maxWidth: 600, margin: '0 auto' }}>
          <div className="card-body">
            {/* Search Mode Toggle */}
            <div className="flex gap-2 mb-6">
              <button 
                onClick={() => setSearchMode('scan')}
                className={`btn flex-1 ${searchMode === 'scan' ? 'btn-primary' : 'btn-secondary'}`}
              >
                <QrCode size={18} />
                Scan QR Code
              </button>
              <button 
                onClick={() => setSearchMode('manual')}
                className={`btn flex-1 ${searchMode === 'manual' ? 'btn-primary' : 'btn-secondary'}`}
              >
                <Search size={18} />
                Enter ID
              </button>
            </div>

            {error && (
              <div className="alert alert-error mb-4">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            {searchMode === 'scan' ? (
              <QRScanner onScan={handleScan} />
            ) : (
              <form onSubmit={handleManualSearch}>
                <div className="form-group">
                  <label className="form-label">Product ID</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Enter the product ID (e.g., PROD-XXXX-XXXX-XXXX)"
                    value={manualProductId}
                    onChange={(e) => setManualProductId(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary w-full btn-lg">
                  <Search size={20} />
                  Track Product
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="card" style={{ maxWidth: 600, margin: '0 auto' }}>
          <div className="card-body text-center py-8">
            <div className="loading-spinner" style={{ width: 40, height: 40 }}></div>
            <p className="mt-4 text-gray-500">Fetching product information...</p>
          </div>
        </div>
      )}

      {/* Product Result */}
      {product && !loading && (
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          {/* Back Button */}
          <button onClick={resetSearch} className="btn btn-secondary mb-4">
            ← Search Another Product
          </button>

          <div className="grid grid-2 gap-6">
            {/* Product Details */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Package size={20} />
                  Product Information
                </h3>
              </div>
              <div className="card-body">
                <div className="text-center mb-4">
                  <QRGenerator 
                    productId={product.productId} 
                    productName={product.productName}
                    size={150}
                  />
                </div>

                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">{product.productName}</h2>
                    <span className="badge badge-green mt-1">{product.category}</span>
                  </div>

                  <div className="grid gap-3">
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <MapPin size={18} className="text-gray-500" />
                      <div>
                        <div className="text-xs text-gray-500">Origin</div>
                        <div className="font-medium">{product.origin?.location || 'N/A'}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <User size={18} className="text-gray-500" />
                      <div>
                        <div className="text-xs text-gray-500">Producer</div>
                        <div className="font-medium">{product.farmerName || 'Verified Farmer'}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <Calendar size={18} className="text-gray-500" />
                      <div>
                        <div className="text-xs text-gray-500">Registered</div>
                        <div className="font-medium">{formatDate(product.createdAt)}</div>
                      </div>
                    </div>

                    {product.description && (
                      <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                        <Tag size={18} className="text-gray-500 mt-0.5" />
                        <div>
                          <div className="text-xs text-gray-500">Description</div>
                          <div className="font-medium">{product.description}</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Supply Chain Timeline */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Clock size={20} />
                  Supply Chain Journey
                </h3>
                <span className="badge badge-blue">
                  {transactions.length} {transactions.length === 1 ? 'Step' : 'Steps'}
                </span>
              </div>
              <div className="card-body">
                <Timeline transactions={transactions} />
              </div>
            </div>
          </div>

          {/* Verification Notice */}
          <div className="alert alert-success mt-6">
            <Shield size={20} />
            <div>
              <strong>Verified Product</strong>
              <p className="text-sm mt-1">
                This product has {transactions.length} verified transactions recorded on our blockchain-inspired 
                ledger. Each transaction is cryptographically linked to ensure tamper-proof traceability.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConsumerView;
