import React, { useState, useEffect } from 'react';
import { 
    ShoppingCart, 
    Package, 
    Check, 
    X, 
    Clock, 
    DollarSign,
    User,
    MessageSquare,
    AlertCircle,
    CheckCircle,
    XCircle,
    Loader2,
    Send,
    Eye,
    Tag,
    TrendingUp,
    IndianRupee,
    RefreshCw,
    Calendar,
    MapPin,
    ArrowRight,
    Inbox,
    Ban
} from 'lucide-react';
import API from '../api/axios';

const PurchaseRequestManager = ({ userRole, viewMode = 'incoming' }) => {
    const [incomingRequests, setIncomingRequests] = useState([]);
    const [myRequests, setMyRequests] = useState([]);
    const [soldProducts, setSoldProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState(viewMode);
    const [responseMessage, setResponseMessage] = useState('');
    const [processingId, setProcessingId] = useState(null);
    const [successMsg, setSuccessMsg] = useState('');
    const [error, setError] = useState('');
    const [selectedRequest, setSelectedRequest] = useState(null);

    const canReceiveRequests = ['farmer', 'wholesaler', 'Farmer', 'Wholesaler'].includes(userRole);
    const canSendRequests = ['wholesaler', 'retailer', 'Wholesaler', 'Retailer'].includes(userRole);

    useEffect(() => {
        fetchAllData();
    }, []);

    useEffect(() => {
        fetchData();
    }, [activeTab]);

    const fetchAllData = async () => {
        setLoading(true);
        try {
            const promises = [];
            if (canReceiveRequests) {
                promises.push(API.get('/purchase-request/incoming').then(res => setIncomingRequests(res.data)));
                promises.push(API.get('/purchase-request/sold-products').then(res => setSoldProducts(res.data)));
            }
            if (canSendRequests) {
                promises.push(API.get('/purchase-request/my-requests').then(res => setMyRequests(res.data)));
            }
            await Promise.all(promises);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchData = async () => {
        try {
            if (activeTab === 'incoming' && canReceiveRequests) {
                const res = await API.get('/purchase-request/incoming');
                setIncomingRequests(res.data);
            } else if (activeTab === 'my-requests' && canSendRequests) {
                const res = await API.get('/purchase-request/my-requests');
                setMyRequests(res.data);
            } else if (activeTab === 'sold') {
                const res = await API.get('/purchase-request/sold-products');
                setSoldProducts(res.data);
            }
        } catch (error) {
            console.error('Error fetching data:', error);
        }
    };

    const handleAccept = async (requestId) => {
        setProcessingId(requestId);
        setError('');
        try {
            await API.put(`/purchase-request/accept/${requestId}`, { responseMessage });
            setSuccessMsg('Request accepted successfully! Product sold.');
            setResponseMessage('');
            setSelectedRequest(null);
            fetchAllData();
            setTimeout(() => setSuccessMsg(''), 4000);
        } catch (error) {
            console.error('Error accepting request:', error);
            setError(error.response?.data?.message || 'Failed to accept request');
            setTimeout(() => setError(''), 4000);
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (requestId) => {
        setProcessingId(requestId);
        setError('');
        try {
            await API.put(`/purchase-request/reject/${requestId}`, { responseMessage });
            setSuccessMsg('Request rejected.');
            setResponseMessage('');
            setSelectedRequest(null);
            fetchData();
            setTimeout(() => setSuccessMsg(''), 3000);
        } catch (error) {
            console.error('Error rejecting request:', error);
            setError(error.response?.data?.message || 'Failed to reject request');
            setTimeout(() => setError(''), 4000);
        } finally {
            setProcessingId(null);
        }
    };

    const handleCancel = async (requestId) => {
        if (!confirm('Are you sure you want to cancel this request?')) return;
        
        setProcessingId(requestId);
        try {
            await API.put(`/purchase-request/cancel/${requestId}`);
            setSuccessMsg('Request cancelled.');
            fetchData();
            setTimeout(() => setSuccessMsg(''), 3000);
        } catch (error) {
            console.error('Error cancelling request:', error);
            setError(error.response?.data?.message || 'Failed to cancel request');
            setTimeout(() => setError(''), 4000);
        } finally {
            setProcessingId(null);
        }
    };

    const getStatusConfig = (status) => {
        const configs = {
            PENDING: { bg: 'badge-orange', icon: Clock, label: 'Pending' },
            ACCEPTED: { bg: 'badge-green', icon: CheckCircle, label: 'Accepted' },
            REJECTED: { bg: 'badge-red', icon: XCircle, label: 'Rejected' },
            CANCELLED: { bg: 'badge-gray', icon: Ban, label: 'Cancelled' }
        };
        return configs[status] || configs.PENDING;
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount || 0);
    };

    // Stats calculations
    const pendingCount = incomingRequests.length;
    const acceptedCount = myRequests.filter(r => r.status === 'ACCEPTED').length;
    const totalSoldValue = soldProducts.reduce((sum, p) => sum + ((p.soldPrice || 0) * (p.soldQuantity || 0)), 0);

    const renderStats = () => (
        <div className="grid grid-3 gap-4 mb-6">
            {canReceiveRequests && (
                <>
                    <div className="stat-card" onClick={() => setActiveTab('incoming')} style={{ cursor: 'pointer' }}>
                        <div className="stat-card-icon orange">
                            <Inbox size={24} />
                        </div>
                        <div className="stat-card-value">{pendingCount}</div>
                        <div className="stat-card-label">Pending Requests</div>
                    </div>
                    <div className="stat-card" onClick={() => setActiveTab('sold')} style={{ cursor: 'pointer' }}>
                        <div className="stat-card-icon green">
                            <TrendingUp size={24} />
                        </div>
                        <div className="stat-card-value">{soldProducts.length}</div>
                        <div className="stat-card-label">Products Sold</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-card-icon blue">
                            <IndianRupee size={24} />
                        </div>
                        <div className="stat-card-value">{formatCurrency(totalSoldValue)}</div>
                        <div className="stat-card-label">Total Sales</div>
                    </div>
                </>
            )}
            {canSendRequests && !canReceiveRequests && (
                <>
                    <div className="stat-card">
                        <div className="stat-card-icon blue">
                            <Send size={24} />
                        </div>
                        <div className="stat-card-value">{myRequests.length}</div>
                        <div className="stat-card-label">Total Requests</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-card-icon orange">
                            <Clock size={24} />
                        </div>
                        <div className="stat-card-value">{myRequests.filter(r => r.status === 'PENDING').length}</div>
                        <div className="stat-card-label">Pending</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-card-icon green">
                            <CheckCircle size={24} />
                        </div>
                        <div className="stat-card-value">{acceptedCount}</div>
                        <div className="stat-card-label">Accepted</div>
                    </div>
                </>
            )}
        </div>
    );

    const renderTabs = () => {
        const tabs = [];
        
        if (canReceiveRequests) {
            tabs.push({ id: 'incoming', label: 'Incoming Requests', icon: Inbox, count: incomingRequests.length });
            tabs.push({ id: 'sold', label: 'Sold Products', icon: TrendingUp, count: soldProducts.length });
        }
        
        if (canSendRequests) {
            tabs.push({ id: 'my-requests', label: 'My Requests', icon: Send, count: myRequests.length });
        }

        return (
            <div className="flex gap-2 mb-6 flex-wrap">
                {tabs.map(tab => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`btn ${activeTab === tab.id ? 'btn-primary' : 'btn-secondary'}`}
                        >
                            <Icon size={18} />
                            {tab.label}
                            {tab.count > 0 && (
                                <span className={`badge ${activeTab === tab.id ? 'badge-white' : 'badge-blue'} ml-2`}>
                                    {tab.count}
                                </span>
                            )}
                        </button>
                    );
                })}
                <button
                    onClick={() => fetchAllData()}
                    className="btn btn-secondary ml-auto"
                    disabled={loading}
                >
                    <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                </button>
            </div>
        );
    };

    const renderIncomingRequests = () => {
        if (incomingRequests.length === 0) {
            return (
                <div className="card">
                    <div className="empty-state">
                        <Inbox size={64} />
                        <h3>No Pending Requests</h3>
                        <p>When buyers request your products, they'll appear here.</p>
                    </div>
                </div>
            );
        }

        return (
            <div className="grid grid-2 gap-6">
                {/* Requests List */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">
                            <Inbox size={20} />
                            Purchase Requests
                        </h3>
                        <span className="badge badge-orange">{incomingRequests.length} pending</span>
                    </div>
                    <div className="card-body" style={{ maxHeight: '500px', overflowY: 'auto' }}>
                        <div className="space-y-3">
                            {incomingRequests.map(request => {
                                const statusConfig = getStatusConfig(request.status);
                                const StatusIcon = statusConfig.icon;
                                const isSelected = selectedRequest?._id === request._id;
                                
                                return (
                                    <div
                                        key={request._id}
                                        onClick={() => setSelectedRequest(request)}
                                        className={`p-4 border rounded-lg cursor-pointer transition-all ${
                                            isSelected
                                                ? 'border-blue-500 bg-blue-50 shadow-md'
                                                : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                                        }`}
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <h4 className="font-semibold">{request.productId?.productName || 'Unknown Product'}</h4>
                                                <p className="text-sm text-gray-500">{request.productId?.category}</p>
                                            </div>
                                            <span className={`badge ${statusConfig.bg}`}>
                                                <StatusIcon size={12} style={{ marginRight: '4px' }} />
                                                {statusConfig.label}
                                            </span>
                                        </div>
                                        
                                        <div className="flex items-center gap-4 text-sm">
                                            <div className="flex items-center gap-1 text-gray-600">
                                                <User size={14} />
                                                {request.requesterId?.username}
                                            </div>
                                            <div className="flex items-center gap-1 text-green-600 font-semibold">
                                                <IndianRupee size={14} />
                                                {request.offeredPrice}
                                            </div>
                                            <div className="flex items-center gap-1 text-gray-600">
                                                <Package size={14} />
                                                {request.requestedQuantity} {request.productId?.unit}
                                            </div>
                                        </div>
                                        
                                        <div className="flex items-center gap-1 mt-2 text-xs text-gray-400">
                                            <Clock size={12} />
                                            {formatDate(request.createdAt)}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Request Details */}
                <div className="card">
                    {selectedRequest ? (
                        <>
                            <div className="card-header">
                                <h3 className="card-title">
                                    <Eye size={20} />
                                    Request Details
                                </h3>
                            </div>
                            <div className="card-body">
                                {/* Product Info */}
                                <div className="p-4 mb-4 rounded-lg" style={{ background: 'var(--gray-50)', border: '1px solid var(--border-color)' }}>
                                    <div className="flex items-center gap-3 mb-3">
                                        <div style={{ background: '#22c55e', padding: '10px', borderRadius: '10px', display: 'flex' }}>
                                            <Package size={24} style={{ color: 'white' }} />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-lg">{selectedRequest.productId?.productName}</h4>
                                            <span className="badge badge-green">{selectedRequest.productId?.category}</span>
                                        </div>
                                    </div>
                                    <div className="grid grid-2 gap-3 text-sm">
                                        <div>
                                            <span className="text-gray-500">Available Qty:</span>
                                            <span className="ml-2 font-semibold">{selectedRequest.productId?.quantity} {selectedRequest.productId?.unit}</span>
                                        </div>
                                        <div>
                                            <span className="text-gray-500">Listed Price:</span>
                                            <span className="ml-2 font-semibold">{formatCurrency(selectedRequest.productId?.price)}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Buyer Info */}
                                <div className="p-4 mb-4 rounded-lg" style={{ background: 'var(--gray-50)', border: '1px solid var(--border-color)' }}>
                                    <div className="flex items-center gap-3 mb-3">
                                        <div style={{ background: '#3b82f6', padding: '10px', borderRadius: '10px', display: 'flex' }}>
                                            <User size={24} style={{ color: 'white' }} />
                                        </div>
                                        <div>
                                            <h4 className="font-bold">{selectedRequest.requesterId?.username}</h4>
                                            <span className="text-sm text-gray-500 capitalize">{selectedRequest.requesterRole}</span>
                                        </div>
                                    </div>
                                    <p className="text-sm text-gray-600">{selectedRequest.requesterId?.email}</p>
                                </div>

                                {/* Request Details */}
                                <div className="p-4 mb-4 rounded-lg" style={{ background: '#fef3c7', border: '1px solid #f59e0b' }}>
                                    <h5 className="font-semibold mb-3 flex items-center gap-2">
                                        <ShoppingCart size={18} />
                                        Purchase Request
                                    </h5>
                                    <div className="grid grid-2 gap-4">
                                        <div className="text-center p-3 bg-white rounded-lg">
                                            <div className="text-2xl font-bold text-green-600">{formatCurrency(selectedRequest.offeredPrice)}</div>
                                            <div className="text-xs text-gray-500">Offered Price</div>
                                        </div>
                                        <div className="text-center p-3 bg-white rounded-lg">
                                            <div className="text-2xl font-bold text-blue-600">{selectedRequest.requestedQuantity} {selectedRequest.productId?.unit}</div>
                                            <div className="text-xs text-gray-500">Requested Quantity</div>
                                        </div>
                                    </div>
                                    {selectedRequest.message && (
                                        <div className="mt-3 p-3 bg-white rounded-lg">
                                            <div className="flex items-start gap-2">
                                                <MessageSquare size={16} className="text-gray-400 mt-0.5" />
                                                <div>
                                                    <p className="text-xs text-gray-500 mb-1">Buyer's Message</p>
                                                    <p className="text-sm">{selectedRequest.message}</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Response Form */}
                                <div className="form-group mb-4">
                                    <label className="form-label">
                                        <MessageSquare size={16} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                                        Your Response (Optional)
                                    </label>
                                    <textarea
                                        className="form-input"
                                        rows={2}
                                        placeholder="Add a message for the buyer..."
                                        value={responseMessage}
                                        onChange={(e) => setResponseMessage(e.target.value)}
                                    />
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => handleAccept(selectedRequest._id)}
                                        disabled={processingId === selectedRequest._id}
                                        className="btn btn-success flex-1"
                                    >
                                        {processingId === selectedRequest._id ? (
                                            <Loader2 size={18} className="animate-spin" />
                                        ) : (
                                            <Check size={18} />
                                        )}
                                        Accept & Sell
                                    </button>
                                    <button
                                        onClick={() => handleReject(selectedRequest._id)}
                                        disabled={processingId === selectedRequest._id}
                                        className="btn btn-danger flex-1"
                                    >
                                        <X size={18} />
                                        Reject
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="empty-state">
                            <ArrowRight size={48} />
                            <h3>Select a Request</h3>
                            <p>Click on a request from the list to view details and take action.</p>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const renderMyRequests = () => {
        if (myRequests.length === 0) {
            return (
                <div className="card">
                    <div className="empty-state">
                        <Send size={64} />
                        <h3>No Requests Yet</h3>
                        <p>Browse products and send purchase requests to sellers.</p>
                    </div>
                </div>
            );
        }

        return (
            <div className="card">
                <div className="card-header">
                    <h3 className="card-title">
                        <Send size={20} />
                        My Purchase Requests
                    </h3>
                </div>
                <div className="card-body">
                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Seller</th>
                                    <th>Quantity</th>
                                    <th>Offered Price</th>
                                    <th>Status</th>
                                    <th>Date</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {myRequests.map(request => {
                                    const statusConfig = getStatusConfig(request.status);
                                    const StatusIcon = statusConfig.icon;
                                    
                                    return (
                                        <tr key={request._id}>
                                            <td>
                                                <div>
                                                    <div className="font-semibold">{request.productId?.productName || 'Unknown'}</div>
                                                    <div className="text-xs text-gray-500">{request.productId?.category}</div>
                                                </div>
                                            </td>
                                            <td>
                                                <div className="flex items-center gap-2">
                                                    <User size={14} className="text-gray-400" />
                                                    <span>{request.ownerId?.username}</span>
                                                </div>
                                            </td>
                                            <td>{request.requestedQuantity} {request.productId?.unit}</td>
                                            <td className="font-semibold text-green-600">{formatCurrency(request.offeredPrice)}</td>
                                            <td>
                                                <span className={`badge ${statusConfig.bg}`}>
                                                    <StatusIcon size={12} style={{ marginRight: '4px' }} />
                                                    {statusConfig.label}
                                                </span>
                                            </td>
                                            <td className="text-sm text-gray-500">{formatDate(request.createdAt)}</td>
                                            <td>
                                                {request.status === 'PENDING' && (
                                                    <button
                                                        onClick={() => handleCancel(request._id)}
                                                        disabled={processingId === request._id}
                                                        className="btn btn-sm btn-secondary"
                                                    >
                                                        {processingId === request._id ? (
                                                            <Loader2 size={14} className="animate-spin" />
                                                        ) : (
                                                            <X size={14} />
                                                        )}
                                                        Cancel
                                                    </button>
                                                )}
                                                {request.status === 'ACCEPTED' && (
                                                    <span className="text-green-600 text-sm font-medium">✓ Approved</span>
                                                )}
                                                {request.status === 'REJECTED' && (
                                                    <span className="text-red-600 text-sm">Declined</span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    
                    {/* Response Messages */}
                    {myRequests.some(r => r.responseMessage) && (
                        <div className="mt-4">
                            <h4 className="font-semibold mb-3">Seller Responses</h4>
                            <div className="space-y-2">
                                {myRequests.filter(r => r.responseMessage).map(request => (
                                    <div key={request._id} className={`p-3 rounded-lg border ${
                                        request.status === 'ACCEPTED' ? 'bg-green-50 border-green-200' : 
                                        request.status === 'REJECTED' ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'
                                    }`}>
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="font-medium text-sm">{request.productId?.productName}</span>
                                            <span className={`badge ${getStatusConfig(request.status).bg}`}>
                                                {request.status}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-700">{request.responseMessage}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const renderSoldProducts = () => {
        if (soldProducts.length === 0) {
            return (
                <div className="card">
                    <div className="empty-state">
                        <TrendingUp size={64} />
                        <h3>No Sales Yet</h3>
                        <p>Products you sell will appear here with buyer details.</p>
                    </div>
                </div>
            );
        }

        return (
            <div className="card">
                <div className="card-header">
                    <h3 className="card-title">
                        <TrendingUp size={20} />
                        Sold Products
                    </h3>
                    <span className="badge badge-green">{soldProducts.length} sold</span>
                </div>
                <div className="card-body">
                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Sold To</th>
                                    <th>Quantity</th>
                                    <th>Sale Price</th>
                                    <th>Date</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {soldProducts.map(product => (
                                    <tr key={product._id}>
                                        <td>
                                            <div className="flex items-center gap-2">
                                                <div style={{ background: '#22c55e', padding: '6px', borderRadius: '6px', display: 'flex' }}>
                                                    <Package size={16} style={{ color: 'white' }} />
                                                </div>
                                                <div>
                                                    <div className="font-semibold">{product.name || product.productName}</div>
                                                    <div className="text-xs text-gray-500">{product.category}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <div>
                                                <div className="font-medium">{product.soldTo?.username || 'N/A'}</div>
                                                <div className="text-xs text-gray-500 capitalize">{product.soldTo?.role}</div>
                                            </div>
                                        </td>
                                        <td>{product.soldQuantity || product.quantity} {product.unit}</td>
                                        <td className="font-bold text-green-600">{formatCurrency(product.soldPrice)}</td>
                                        <td className="text-sm text-gray-500">
                                            {product.soldDate ? formatDate(product.soldDate) : 'N/A'}
                                        </td>
                                        <td>
                                            <span className="badge badge-green">
                                                <CheckCircle size={12} style={{ marginRight: '4px' }} />
                                                SOLD
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className="card">
                <div className="card-body text-center">
                    <div className="loading-spinner"></div>
                    <p className="mt-2 text-gray-500">Loading requests...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="purchase-request-manager">
            {error && (
                <div className="alert alert-error mb-4">
                    <AlertCircle size={18} />
                    {error}
                </div>
            )}
            
            {successMsg && (
                <div className="alert alert-success mb-4">
                    <CheckCircle size={18} />
                    {successMsg}
                </div>
            )}

            {/* Stats Overview */}
            {renderStats()}

            {/* Tabs */}
            {renderTabs()}

            {/* Tab Content */}
            {activeTab === 'incoming' && renderIncomingRequests()}
            {activeTab === 'my-requests' && renderMyRequests()}
            {activeTab === 'sold' && renderSoldProducts()}
        </div>
    );
};

export default PurchaseRequestManager;
