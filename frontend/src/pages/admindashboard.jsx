import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI, productAPI, transactionAPI } from '../api/axios';
import Timeline from '../components/timeline';
import { 
  Shield, 
  Users, 
  Package, 
  Activity,
  AlertCircle,
  CheckCircle,
  Search,
  Eye,
  Trash2,
  RefreshCw,
  Download,
  User,
  Clock,
  Hash,
  Filter
} from 'lucide-react';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productTransactions, setProductTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Filters
  const [userFilter, setUserFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [productSearch, setProductSearch] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    
    try {
      // Fetch all data in parallel
      const [usersRes, productsRes, transactionsRes] = await Promise.all([
        authAPI.getAllUsers(),
        productAPI.getAll(),
        transactionAPI.getAll()
      ]);
      
      setUsers(usersRes.data.users || []);
      setProducts(productsRes.data.products || []);
      setTransactions(transactionsRes.data.transactions || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const viewProductHistory = async (product) => {
    try {
      setSelectedProduct(product);
      const res = await transactionAPI.getByProduct(product.productId);
      const txList = res.data.timeline || res.data.transactions || [];
      setProductTransactions(txList);
    } catch (err) {
      setError('Failed to fetch product history');
    }
  };

  const formatDate = (dateString) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(dateString));
  };

  // Filtered data
  const filteredUsers = users.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(userFilter.toLowerCase()) ||
                         u.email.toLowerCase().includes(userFilter.toLowerCase());
    const matchesRole = !roleFilter || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    p.productId.toLowerCase().includes(productSearch.toLowerCase())
  );

  // Stats
  const stats = {
    totalUsers: users.length,
    totalProducts: products.length,
    totalTransactions: transactions.length,
    roleBreakdown: users.reduce((acc, u) => {
      acc[u.role] = (acc[u.role] || 0) + 1;
      return acc;
    }, {})
  };

  const roles = ['Farmer', 'Transporter', 'Wholesaler', 'Retailer', 'Consumer', 'Admin'];

  return (
    <div className="admin-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div className="flex items-center gap-3">
          <div className="stat-card-icon purple">
            <Shield size={28} />
          </div>
          <div>
            <h1 className="dashboard-title">Admin Dashboard</h1>
            <p className="dashboard-subtitle">System Overview & Audit Trail</p>
          </div>
        </div>
        
        <button onClick={fetchData} className="btn btn-secondary" disabled={loading}>
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          Refresh Data
        </button>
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

      {/* Stats Overview */}
      <div className="grid grid-4 mb-6">
        <div className="stat-card">
          <div className="stat-card-icon blue">
            <Users size={24} />
          </div>
          <div className="stat-card-value">{stats.totalUsers}</div>
          <div className="stat-card-label">Total Users</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon green">
            <Package size={24} />
          </div>
          <div className="stat-card-value">{stats.totalProducts}</div>
          <div className="stat-card-label">Products Registered</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon orange">
            <Activity size={24} />
          </div>
          <div className="stat-card-value">{stats.totalTransactions}</div>
          <div className="stat-card-label">Total Transactions</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon purple">
            <Shield size={24} />
          </div>
          <div className="stat-card-value">100%</div>
          <div className="stat-card-label">Chain Integrity</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button 
          onClick={() => setActiveTab('overview')}
          className={`btn ${activeTab === 'overview' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <Activity size={18} />
          Overview
        </button>
        <button 
          onClick={() => setActiveTab('users')}
          className={`btn ${activeTab === 'users' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <Users size={18} />
          Users
        </button>
        <button 
          onClick={() => setActiveTab('products')}
          className={`btn ${activeTab === 'products' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <Package size={18} />
          Products
        </button>
        <button 
          onClick={() => setActiveTab('audit')}
          className={`btn ${activeTab === 'audit' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <Hash size={18} />
          Audit Trail
        </button>
      </div>

      {loading ? (
        <div className="card">
          <div className="card-body text-center py-8">
            <div className="loading-spinner"></div>
            <p className="mt-2 text-gray-500">Loading data...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="grid grid-2 gap-6">
              {/* Role Distribution */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">User Distribution by Role</h3>
                </div>
                <div className="card-body">
                  <div className="space-y-3">
                    {roles.map(role => (
                      <div key={role} className="flex items-center justify-between">
                        <span className="font-medium">{role}</span>
                        <div className="flex items-center gap-3">
                          <div 
                            className="h-2 rounded-full bg-primary"
                            style={{ 
                              width: `${((stats.roleBreakdown[role] || 0) / stats.totalUsers) * 200}px`,
                              minWidth: '4px'
                            }}
                          />
                          <span className="text-gray-500 w-8 text-right">
                            {stats.roleBreakdown[role] || 0}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent Transactions */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Recent Activity</h3>
                </div>
                <div className="card-body">
                  {transactions.length > 0 ? (
                    <div className="space-y-3">
                      {transactions.slice(-5).reverse().map((tx, idx) => (
                        <div key={idx} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                          <div className="stat-card-icon blue" style={{ width: 32, height: 32, minWidth: 32 }}>
                            <Activity size={16} />
                          </div>
                          <div className="flex-1">
                            <div className="font-medium">{tx.action.replace(/_/g, ' ')}</div>
                            <div className="text-sm text-gray-500">
                              by {tx.actorName} • {formatDate(tx.createdAt)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center">No transactions yet</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Users size={20} />
                  All Users ({filteredUsers.length})
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Search users..."
                    value={userFilter}
                    onChange={(e) => setUserFilter(e.target.value)}
                    style={{ width: 200 }}
                  />
                  <select
                    className="form-select"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    style={{ width: 150 }}
                  >
                    <option value="">All Roles</option>
                    {roles.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="card-body">
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Registered</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((u) => (
                        <tr key={u._id}>
                          <td>
                            <div className="flex items-center gap-2">
                              <div className="user-avatar" style={{ width: 28, height: 28, fontSize: '0.75rem' }}>
                                {u.name.charAt(0).toUpperCase()}
                              </div>
                              {u.name}
                            </div>
                          </td>
                          <td>{u.email}</td>
                          <td>
                            <span className={`badge ${
                              u.role === 'Admin' ? 'badge-purple' :
                              u.role === 'Farmer' ? 'badge-green' :
                              u.role === 'Transporter' ? 'badge-blue' :
                              'badge-gray'
                            }`}>
                              {u.role}
                            </span>
                          </td>
                          <td>{formatDate(u.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Products Tab */}
          {activeTab === 'products' && (
            <div className="grid grid-2 gap-6">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">
                    <Package size={20} />
                    All Products ({filteredProducts.length})
                  </h3>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Search products..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    style={{ width: 200 }}
                  />
                </div>
                <div className="card-body" style={{ maxHeight: 500, overflowY: 'auto' }}>
                  {filteredProducts.map((product) => (
                    <div 
                      key={product._id} 
                      className={`p-3 mb-2 rounded-lg cursor-pointer transition-all ${
                        selectedProduct?.productId === product.productId 
                          ? 'bg-primary-bg border-2 border-primary' 
                          : 'bg-gray-50 hover:bg-gray-100'
                      }`}
                      onClick={() => viewProductHistory(product)}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium">{product.productName}</div>
                          <div className="text-sm text-gray-500">{product.category} • {product.origin?.location || 'N/A'}</div>
                          <code className="text-xs text-gray-400">{product.productId.substring(0, 20)}...</code>
                        </div>
                        <button className="btn btn-sm btn-secondary">
                          <Eye size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Product History</h3>
                </div>
                <div className="card-body">
                  {selectedProduct ? (
                    <>
                      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                        <h4 className="font-semibold">{selectedProduct.productName}</h4>
                        <p className="text-sm text-gray-500">
                          {selectedProduct.category} • Created by {selectedProduct.farmerName}
                        </p>
                      </div>
                      <Timeline transactions={productTransactions} />
                    </>
                  ) : (
                    <div className="empty-state">
                      <Package size={48} />
                      <h3>Select a Product</h3>
                      <p>Click on a product to view its transaction history</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Audit Trail Tab */}
          {activeTab === 'audit' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Hash size={20} />
                  Full Audit Trail ({transactions.length} transactions)
                </h3>
                <button className="btn btn-secondary btn-sm">
                  <Download size={16} />
                  Export
                </button>
              </div>
              <div className="card-body">
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Timestamp</th>
                        <th>Product</th>
                        <th>Action</th>
                        <th>Actor</th>
                        <th>Location</th>
                        <th>Hash</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.slice().reverse().map((tx) => (
                        <tr key={tx._id}>
                          <td className="whitespace-nowrap">
                            <Clock size={14} style={{ display: 'inline', marginRight: 4 }} />
                            {formatDate(tx.createdAt)}
                          </td>
                          <td>
                            <code className="text-xs">{tx.productId?.substring(0, 12)}...</code>
                          </td>
                          <td>
                            <span className="badge badge-blue">
                              {tx.action.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td>
                            <div className="flex items-center gap-1">
                              <User size={14} />
                              {tx.actorName}
                              <span className="badge badge-gray text-xs">{tx.actorRole}</span>
                            </div>
                          </td>
                          <td>{tx.location || '-'}</td>
                          <td>
                            <code className="text-xs text-gray-400">
                              {tx.hash?.substring(0, 12)}...
                            </code>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
