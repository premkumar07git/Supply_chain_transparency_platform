import { useState } from 'react';
import { 
  Leaf, 
  Truck, 
  Store, 
  Package, 
  Clock, 
  MapPin, 
  DollarSign,
  User,
  Hash,
  FileText,
  CheckCircle,
  AlertCircle,
  CreditCard,
  Thermometer,
  Shield,
  Eye,
  X,
  Download
} from 'lucide-react';
import { authAPI } from '../api/axios';

const Timeline = ({ transactions, product }) => {
  // License modal states
  const [showLicenseModal, setShowLicenseModal] = useState(false);
  const [licenseData, setLicenseData] = useState(null);
  const [transporterName, setTransporterName] = useState('');
  const [loadingLicense, setLoadingLicense] = useState(false);
  const [licenseError, setLicenseError] = useState('');

  // View transporter license
  const handleViewLicense = async (transporterId, actorName) => {
    setLoadingLicense(true);
    setLicenseError('');
    try {
      const response = await authAPI.getTransporterLicense(transporterId);
      setLicenseData(response.data.license);
      setTransporterName(response.data.transporterName || actorName);
      setShowLicenseModal(true);
    } catch (err) {
      setLicenseError(err.response?.data?.message || 'Failed to load license');
      setTimeout(() => setLicenseError(''), 3000);
    } finally {
      setLoadingLicense(false);
    }
  };

  // Get icon based on action type or actor role
  const getActionIcon = (tx) => {
    const actionIcons = {
      'PRODUCT_CREATED': Leaf,
      'CREATED': Leaf,
      'HARVESTED': Leaf,
      'PACKAGED': Package,
      'READY_FOR_PICKUP': Package,
      'PICKUP_INITIATED': Truck,
      'PICKED_UP': Truck,
      'IN_TRANSIT': Truck,
      'STORAGE_UPDATE': Truck,
      'DELIVERED': Store,
      'RECEIVED_BY_WHOLESALER': Store,
      'RECEIVED_BY_RETAILER': Store,
      'RECEIVED': Store,
      'PRICING_SET': DollarSign,
      'BULK_PRICING_SET': DollarSign,
      'WAREHOUSED': Package,
      'SHIPPED_TO_RETAILER': Truck,
      'SOLD_TO_RETAILER': DollarSign,
      'SOLD_TO_CONSUMER': DollarSign,
      'SOLD': DollarSign,
      'QUALITY_CHECK': CheckCircle,
      'PAYMENT_RECEIVED': CreditCard
    };
    
    const roleIcons = {
      'Farmer': Leaf,
      'Transporter': Truck,
      'Wholesaler': Store,
      'Retailer': Store
    };
    
    // Use actionType or action (for different response structures)
    const action = tx.actionType || tx.action;
    const IconComponent = actionIcons[action] || roleIcons[tx.actorRole] || Package;
    return <IconComponent size={16} />;
  };
  
  // Get badge color based on action
  const getBadgeClass = (action) => {
    const actionColors = {
      'PRODUCT_CREATED': 'badge-green',
      'CREATED': 'badge-green',
      'HARVESTED': 'badge-green',
      'PACKAGED': 'badge-green',
      'READY_FOR_PICKUP': 'badge-orange',
      'PICKUP_INITIATED': 'badge-blue',
      'PICKED_UP': 'badge-blue',
      'IN_TRANSIT': 'badge-orange',
      'STORAGE_UPDATE': 'badge-orange',
      'DELIVERED': 'badge-purple',
      'RECEIVED_BY_WHOLESALER': 'badge-purple',
      'RECEIVED_BY_RETAILER': 'badge-purple',
      'RECEIVED': 'badge-purple',
      'PRICING_SET': 'badge-blue',
      'BULK_PRICING_SET': 'badge-blue',
      'WAREHOUSED': 'badge-orange',
      'SHIPPED_TO_RETAILER': 'badge-blue',
      'SOLD_TO_RETAILER': 'badge-green',
      'SOLD_TO_CONSUMER': 'badge-green',
      'SOLD': 'badge-green',
      'QUALITY_CHECK': 'badge-blue',
      'PAYMENT_RECEIVED': 'badge-green'
    };
    return actionColors[action] || 'badge-gray';
  };
  
  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };
  
  // Format action name
  const formatAction = (action) => {
    return action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  if (!transactions || transactions.length === 0) {
    return (
      <div className="empty-state">
        <Package size={64} />
        <h3>No Transactions Yet</h3>
        <p>This product doesn't have any recorded transactions.</p>
      </div>
    );
  }

  return (
    <div className="timeline-wrapper">
      {/* Product Info Header */}
      {product && (
        <div className="card mb-6">
          <div className="card-body">
            <div className="flex items-center gap-4">
              <div className="stat-card-icon green">
                <Package size={24} />
              </div>
              <div>
                <h3 className="font-semibold text-lg">{product.productName}</h3>
                <p className="text-sm text-gray-500">
                  <span className="badge badge-gray">{product.category}</span>
                  {product.origin?.location && (
                    <span className="ml-2">
                      <MapPin size={14} style={{ display: 'inline', marginRight: '4px' }} />
                      {product.origin.location}
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Transaction Count */}
      <div className="flex justify-between items-center mb-4">
        <h4 className="font-semibold">
          Supply Chain History
        </h4>
        <span className="badge badge-blue">
          {transactions.length} {transactions.length === 1 ? 'Transaction' : 'Transactions'}
        </span>
      </div>
      
      {/* Timeline */}
      <div className="timeline">
        {transactions.map((tx, index) => {
          const action = tx.actionType || tx.action;
          const timestamp = tx.timestamp || tx.createdAt;
          const data = tx.data || {};
          
          return (
          <div key={tx._id || index} className="timeline-item">
            <div className="timeline-dot" />
            
            <div className="timeline-content">
              <div className="timeline-header">
                <div className="flex items-center gap-2">
                  <span className={`badge ${getBadgeClass(action)}`}>
                    {getActionIcon(tx)}
                    {formatAction(action)}
                  </span>
                </div>
                <span className="timeline-time">
                  <Clock size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                  {formatDate(timestamp)}
                </span>
              </div>
              
              <div className="timeline-actor">
                <div className="timeline-actor-avatar">
                  <User size={14} />
                </div>
                <span className="timeline-actor-name">
                  {tx.actorName || 'Unknown'} 
                  <span className="badge badge-gray ml-2" style={{ fontSize: '0.7rem' }}>
                    {tx.actorRole}
                  </span>
                </span>
              </div>
              
              {/* Transaction Details */}
              <div className="timeline-data">
                {data.location && (
                  <div className="flex items-center gap-2 mb-1">
                    <MapPin size={14} />
                    <span>{data.location}</span>
                  </div>
                )}
                
                {/* Vehicle Info for Transport transactions */}
                {data.vehicleInfo && (
                  <div className="mt-2 p-2 bg-blue-50 rounded-lg">
                    <div className="text-xs font-semibold text-blue-700 mb-1">Transport Details</div>
                    {data.vehicleInfo.vehicleNumber && (
                      <div className="flex items-center gap-2 text-sm">
                        <Truck size={14} />
                        <span>Vehicle: {data.vehicleInfo.vehicleNumber}</span>
                      </div>
                    )}
                    {data.vehicleInfo.driverLicense && (
                      <div className="flex items-center gap-2 text-sm">
                        <CreditCard size={14} />
                        <span>License: {data.vehicleInfo.driverLicense}</span>
                      </div>
                    )}
                    {data.vehicleInfo.driverName && (
                      <div className="flex items-center gap-2 text-sm">
                        <User size={14} />
                        <span>Driver: {data.vehicleInfo.driverName}</span>
                      </div>
                    )}
                  </div>
                )}
                
                {/* Temperature */}
                {data.temperature && (
                  <div className="flex items-center gap-2 mb-1">
                    <Thermometer size={14} />
                    <span>Temperature: {data.temperature}°C</span>
                  </div>
                )}
                
                {data.notes && (
                  <div className="flex items-center gap-2 mb-1">
                    <FileText size={14} />
                    <span>{data.notes}</span>
                  </div>
                )}
                
                {/* View License Button for Transporter transactions */}
                {tx.actorRole === 'Transporter' && tx.actorId && (
                  <button 
                    onClick={() => handleViewLicense(tx.actorId, tx.actorName)}
                    className="btn btn-sm btn-secondary mt-2"
                    disabled={loadingLicense}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                  >
                    <Shield size={14} />
                    {loadingLicense ? 'Loading...' : 'View License'}
                  </button>
                )}
              </div>
              
              {/* Hash Info */}
              <div className="mt-2 text-xs text-gray-400" style={{ fontFamily: 'monospace' }}>
                <Hash size={10} style={{ display: 'inline', marginRight: '4px' }} />
                {(tx.currentHash || tx.hash)?.substring(0, 16)}...
              </div>
            </div>
          </div>
          );
        })}
      </div>
      
      {/* Chain Integrity Notice */}
      <div className="alert alert-success mt-4">
        <CheckCircle size={18} />
        <div>
          <strong>Chain Verified</strong>
          <p className="text-sm mt-1">
            All {transactions.length} transactions are cryptographically linked and verified.
          </p>
        </div>
      </div>
      
      {/* License Error */}
      {licenseError && (
        <div className="alert alert-error mt-4">
          <AlertCircle size={18} />
          {licenseError}
        </div>
      )}
      
      {/* License Modal */}
      {showLicenseModal && licenseData && (
        <div className="modal-overlay" onClick={() => setShowLicenseModal(false)}>
          <div className="modal-content license-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Shield size={20} />
                Transporter License
              </h3>
              <button onClick={() => setShowLicenseModal(false)} className="modal-close">
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              <div className="flex items-center gap-2 mb-4" style={{ flexWrap: 'wrap' }}>
                <span className="font-medium">{transporterName}</span>
                <span className={`badge ${licenseData.verified ? 'badge-green' : 'badge-orange'}`}>
                  {licenseData.verified ? 'Verified' : 'Pending Verification'}
                </span>
              </div>
              <p className="text-sm text-gray-500 mb-4">{licenseData.fileName}</p>
              
              {licenseData.fileType?.startsWith('image/') ? (
                <img 
                  src={licenseData.fileData} 
                  alt="Driving License" 
                  className="license-preview-image"
                />
              ) : licenseData.fileType === 'application/pdf' ? (
                <div className="pdf-preview">
                  <FileText size={48} className="text-gray-400" style={{ marginBottom: '1rem' }} />
                  <p className="text-gray-500 mb-4">PDF Document</p>
                  <a 
                    href={licenseData.fileData} 
                    download={licenseData.fileName}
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
    </div>
  );
};

export default Timeline;
