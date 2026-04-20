import { useState, useEffect } from 'react';
import { walletAPI, authAPI } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { 
  Wallet, 
  Plus, 
  CreditCard, 
  DollarSign, 
  Clock,
  AlertCircle,
  CheckCircle,
  Trash2,
  ArrowDownCircle,
  ArrowUpCircle,
  IndianRupee,
  Split,
  Users,
  Leaf,
  Truck,
  Store
} from 'lucide-react';

const WalletView = () => {
  const { user } = useAuth();
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [showAddMoney, setShowAddMoney] = useState(false);
  const [showLogPayment, setShowLogPayment] = useState(false);
  const [showSplitPayment, setShowSplitPayment] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  
  // Form states
  const [paymentMethod, setPaymentMethod] = useState({ 
    methodType: 'UPI', 
    paymentIdentifier: '',
    bankName: '',
    ifscCode: ''
  });
  const [addMoneyForm, setAddMoneyForm] = useState({
    amount: '',
    description: 'Added funds to wallet'
  });
  const [paymentLog, setPaymentLog] = useState({ 
    amount: '', 
    type: 'CREDIT', 
    description: '', 
    productId: '' 
  });
  const [splitForm, setSplitForm] = useState({
    productId: '',
    totalAmount: '',
    farmerUserId: '',
    farmerEmail: '',
    farmerPercentage: 50,
    transporterUserId: '',
    transporterEmail: '',
    transporterPercentage: 20,
    wholesalerUserId: '',
    wholesalerEmail: '',
    wholesalerPercentage: 30
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetchWallet();
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      // Use the supply chain users endpoint (accessible by all authenticated users)
      const response = await authAPI.getSupplyChainUsers();
      setAllUsers(response.data.users || []);
    } catch (err) {
      console.log('Could not fetch users:', err.message);
    }
  };

  const fetchWallet = async () => {
    try {
      setLoading(true);
      const response = await walletAPI.getMyWallet();
      setWallet(response.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load wallet');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPaymentMethod = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    
    try {
      await walletAPI.addPaymentMethod(paymentMethod);
      setSuccessMsg('Payment method added successfully!');
      setShowAddPayment(false);
      setPaymentMethod({ methodType: 'UPI', paymentIdentifier: '', bankName: '', ifscCode: '' });
      fetchWallet();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add payment method');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddMoney = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    
    try {
      await walletAPI.logPayment({
        productId: 'WALLET_TOPUP_' + Date.now(),
        type: 'CREDIT',
        amount: parseFloat(addMoneyForm.amount),
        currency: 'INR',
        description: addMoneyForm.description || 'Added funds to wallet'
      });
      setSuccessMsg(`₹${addMoneyForm.amount} added to wallet successfully!`);
      setShowAddMoney(false);
      setAddMoneyForm({ amount: '', description: 'Added funds to wallet' });
      fetchWallet();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add money');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogPayment = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    
    try {
      const payload = {
        productId: paymentLog.productId || 'MANUAL_' + Date.now(),
        type: paymentLog.type,
        amount: parseFloat(paymentLog.amount),
        currency: 'INR',
        description: paymentLog.description
      };
      
      await walletAPI.logPayment(payload);
      setSuccessMsg('Payment logged successfully!');
      setShowLogPayment(false);
      setPaymentLog({ amount: '', type: 'CREDIT', description: '', productId: '' });
      fetchWallet();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to log payment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemovePaymentMethod = async (methodId) => {
    if (!confirm('Are you sure you want to remove this payment method?')) return;
    
    try {
      await walletAPI.removePaymentMethod(methodId);
      setSuccessMsg('Payment method removed!');
      fetchWallet();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove payment method');
    }
  };

  const handleSplitPayment = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    // Validate percentages add up to 100
    const totalPercentage = 
      parseFloat(splitForm.farmerPercentage || 0) + 
      parseFloat(splitForm.transporterPercentage || 0) + 
      parseFloat(splitForm.wholesalerPercentage || 0);
    
    if (totalPercentage !== 100) {
      setError(`Percentages must add up to 100%. Current total: ${totalPercentage}%`);
      setSubmitting(false);
      return;
    }

    // Build splits array - use either userId or email
    const buildSplit = (role, userId, email, percentage) => {
      // If email is provided, use email lookup
      if (email && email.trim()) {
        return {
          email: email.trim(),
          userRole: role,
          percentage: parseFloat(percentage)
        };
      }
      // Otherwise use userId from dropdown
      const userFromList = allUsers.find(u => u._id === userId);
      if (userFromList) {
        return {
          userId: userFromList._id,
          userName: userFromList.name,
          userRole: role,
          percentage: parseFloat(percentage)
        };
      }
      return null;
    };

    const farmerSplit = buildSplit('Farmer', splitForm.farmerUserId, splitForm.farmerEmail, splitForm.farmerPercentage);
    const transporterSplit = buildSplit('Transporter', splitForm.transporterUserId, splitForm.transporterEmail, splitForm.transporterPercentage);
    const wholesalerSplit = buildSplit('Wholesaler', splitForm.wholesalerUserId, splitForm.wholesalerEmail, splitForm.wholesalerPercentage);

    if (!farmerSplit || !transporterSplit || !wholesalerSplit) {
      setError('Please provide either a selection or email for all recipients');
      setSubmitting(false);
      return;
    }

    try {
      const splits = [farmerSplit, transporterSplit, wholesalerSplit];

      await walletAPI.splitPayment({
        productId: splitForm.productId || 'SPLIT_' + Date.now(),
        totalAmount: parseFloat(splitForm.totalAmount),
        splits,
        description: `Split payment from ${user?.name}`
      });

      const farmerAmount = (parseFloat(splitForm.totalAmount) * splitForm.farmerPercentage / 100).toFixed(2);
      const transporterAmount = (parseFloat(splitForm.totalAmount) * splitForm.transporterPercentage / 100).toFixed(2);
      const wholesalerAmount = (parseFloat(splitForm.totalAmount) * splitForm.wholesalerPercentage / 100).toFixed(2);

      setSuccessMsg(`✅ Payment split successfully! Farmer: ₹${farmerAmount}, Transporter: ₹${transporterAmount}, Wholesaler: ₹${wholesalerAmount}`);
      setShowSplitPayment(false);
      setSplitForm({
        productId: '',
        totalAmount: '',
        farmerUserId: '',
        farmerEmail: '',
        farmerPercentage: 50,
        transporterUserId: '',
        transporterEmail: '',
        transporterPercentage: 20,
        wholesalerUserId: '',
        wholesalerEmail: '',
        wholesalerPercentage: 30
      });
      fetchWallet();
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to split payment');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter users by role
  const farmers = allUsers.filter(u => u.role === 'Farmer');
  const transporters = allUsers.filter(u => u.role === 'Transporter');
  const wholesalers = allUsers.filter(u => u.role === 'Wholesaler');

  const formatDate = (dateString) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(dateString));
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount || 0);
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-body text-center">
          <div className="loading-spinner"></div>
          <p className="mt-2 text-gray-500">Loading wallet...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="wallet-view">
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

      {/* Wallet Overview */}
      <div className="card mb-6">
        <div className="card-header">
          <h3 className="card-title">
            <Wallet size={20} />
            My Wallet
          </h3>
          <div className="flex gap-2 flex-wrap">
            {user?.role === 'Retailer' && (
              <button 
                onClick={() => { setShowAddMoney(!showAddMoney); setShowAddPayment(false); setShowLogPayment(false); setShowSplitPayment(false); }}
                className="btn btn-success btn-sm"
              >
                <ArrowDownCircle size={16} />
                Add Money
              </button>
            )}
            {(user?.role === 'Retailer' || user?.role === 'Wholesaler') && (
              <button 
                onClick={() => { setShowSplitPayment(!showSplitPayment); setShowAddMoney(false); setShowAddPayment(false); setShowLogPayment(false); }}
                className="btn btn-warning btn-sm"
              >
                <Users size={16} />
                Split Payment
              </button>
            )}
            <button 
              onClick={() => { setShowAddPayment(!showAddPayment); setShowAddMoney(false); setShowLogPayment(false); setShowSplitPayment(false); }}
              className="btn btn-secondary btn-sm"
            >
              <CreditCard size={16} />
              Add Payment Method
            </button>
            <button 
              onClick={() => { setShowLogPayment(!showLogPayment); setShowAddMoney(false); setShowAddPayment(false); setShowSplitPayment(false); }}
              className="btn btn-primary btn-sm"
            >
              <Plus size={16} />
              Log Transaction
            </button>
          </div>
        </div>
        
        <div className="card-body">
          {/* Balance Display */}
          <div className="grid grid-3 gap-4 mb-6">
            <div className="stat-card">
              <div className="stat-card-icon green">
                <IndianRupee size={24} />
              </div>
              <div className="stat-card-value">
                {formatCurrency(wallet?.summary?.balance || 0)}
              </div>
              <div className="stat-card-label">Current Balance</div>
            </div>
            
            <div className="stat-card">
              <div className="stat-card-icon blue">
                <ArrowDownCircle size={24} />
              </div>
              <div className="stat-card-value">
                {formatCurrency(wallet?.summary?.totalCredits || 0)}
              </div>
              <div className="stat-card-label">Total Credits</div>
            </div>
            
            <div className="stat-card">
              <div className="stat-card-icon orange">
                <ArrowUpCircle size={24} />
              </div>
              <div className="stat-card-value">
                {formatCurrency(wallet?.summary?.totalDebits || 0)}
              </div>
              <div className="stat-card-label">Total Debits</div>
            </div>
          </div>

          {/* Add Money Form */}
          {showAddMoney && (
            <div className="card mb-4" style={{ background: 'var(--gray-50)', border: '2px solid var(--primary)' }}>
              <div className="card-body">
                <h4 className="font-semibold mb-4 flex items-center gap-2">
                  <ArrowDownCircle size={20} className="text-green-600" />
                  Add Money to Wallet
                </h4>
                <form onSubmit={handleAddMoney}>
                  <div className="grid grid-2 gap-4">
                    <div className="form-group">
                      <label className="form-label">Amount (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        className="form-input"
                        placeholder="Enter amount"
                        value={addMoneyForm.amount}
                        onChange={(e) => setAddMoneyForm({ ...addMoneyForm, amount: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Description</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="e.g., Cash deposit, Bank transfer"
                        value={addMoneyForm.description}
                        onChange={(e) => setAddMoneyForm({ ...addMoneyForm, description: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button type="submit" className="btn btn-success" disabled={submitting}>
                      {submitting ? 'Adding...' : 'Add Money'}
                    </button>
                    <button 
                      type="button" 
                      className="btn btn-secondary"
                      onClick={() => setShowAddMoney(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Split Payment Form */}
          {showSplitPayment && (
            <div className="card mb-4" style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '12px' }}>
              <div className="card-header" style={{ borderBottom: '1px solid var(--border-color)', padding: '1rem 1.5rem' }}>
                <h4 className="card-title" style={{ margin: 0 }}>
                  <Split size={20} />
                  Split Payment to Supply Chain
                </h4>
              </div>
              <div className="card-body" style={{ padding: '1.5rem' }}>
                <form onSubmit={handleSplitPayment}>
                  <div className="grid grid-2 gap-4 mb-4">
                    <div className="form-group">
                      <label className="form-label">Total Amount (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        className="form-input"
                        placeholder="Enter total amount to split"
                        value={splitForm.totalAmount}
                        onChange={(e) => setSplitForm({ ...splitForm, totalAmount: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Product ID (Optional)</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Link to a product"
                        value={splitForm.productId}
                        onChange={(e) => setSplitForm({ ...splitForm, productId: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Split Distribution Header */}
                  <div className="flex items-center justify-between mb-3">
                    <span style={{ fontWeight: '600', fontSize: '0.95rem' }}>Split Distribution</span>
                    <span className={`badge ${
                      (parseFloat(splitForm.farmerPercentage || 0) + 
                       parseFloat(splitForm.transporterPercentage || 0) + 
                       parseFloat(splitForm.wholesalerPercentage || 0)) === 100 
                        ? 'badge-green' : 'badge-red'
                    }`}>
                      Total: {(parseFloat(splitForm.farmerPercentage || 0) + 
                               parseFloat(splitForm.transporterPercentage || 0) + 
                               parseFloat(splitForm.wholesalerPercentage || 0))}%
                    </span>
                  </div>

                  {/* Farmer */}
                  <div className="mb-3 p-3" style={{ background: 'var(--gray-50)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <div className="flex items-center gap-2 mb-3">
                      <div style={{ background: '#22c55e', padding: '6px', borderRadius: '6px', display: 'flex' }}>
                        <Leaf size={16} style={{ color: 'white' }} />
                      </div>
                      <span style={{ fontWeight: '600' }}>Farmer</span>
                    </div>
                    <div className="grid grid-2 gap-3">
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.85rem' }}>Select or Enter Email</label>
                        <select
                          className="form-select"
                          value={splitForm.farmerUserId}
                          onChange={(e) => setSplitForm({ ...splitForm, farmerUserId: e.target.value, farmerEmail: '' })}
                          disabled={splitForm.farmerEmail}
                          style={{ marginBottom: '0.5rem' }}
                        >
                          <option value="">Select a farmer...</option>
                          {farmers.map(f => (
                            <option key={f._id} value={f._id}>{f.name} ({f.email})</option>
                          ))}
                        </select>
                        <input
                          type="email"
                          className="form-input"
                          placeholder="Or enter email directly"
                          value={splitForm.farmerEmail}
                          onChange={(e) => setSplitForm({ ...splitForm, farmerEmail: e.target.value, farmerUserId: '' })}
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.85rem' }}>Percentage (%)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          className="form-input"
                          value={splitForm.farmerPercentage}
                          onChange={(e) => setSplitForm({ ...splitForm, farmerPercentage: e.target.value })}
                          required
                        />
                        {splitForm.totalAmount && (
                          <div style={{ marginTop: '0.5rem', padding: '6px 10px', background: '#22c55e', color: 'white', borderRadius: '6px', fontSize: '0.85rem', fontWeight: '600', display: 'inline-block' }}>
                            ₹{(parseFloat(splitForm.totalAmount || 0) * parseFloat(splitForm.farmerPercentage || 0) / 100).toFixed(2)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Transporter */}
                  <div className="mb-3 p-3" style={{ background: 'var(--gray-50)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <div className="flex items-center gap-2 mb-3">
                      <div style={{ background: '#3b82f6', padding: '6px', borderRadius: '6px', display: 'flex' }}>
                        <Truck size={16} style={{ color: 'white' }} />
                      </div>
                      <span style={{ fontWeight: '600' }}>Transporter</span>
                    </div>
                    <div className="grid grid-2 gap-3">
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.85rem' }}>Select or Enter Email</label>
                        <select
                          className="form-select"
                          value={splitForm.transporterUserId}
                          onChange={(e) => setSplitForm({ ...splitForm, transporterUserId: e.target.value, transporterEmail: '' })}
                          disabled={splitForm.transporterEmail}
                          style={{ marginBottom: '0.5rem' }}
                        >
                          <option value="">Select a transporter...</option>
                          {transporters.map(t => (
                            <option key={t._id} value={t._id}>{t.name} ({t.email})</option>
                          ))}
                        </select>
                        <input
                          type="email"
                          className="form-input"
                          placeholder="Or enter email directly"
                          value={splitForm.transporterEmail}
                          onChange={(e) => setSplitForm({ ...splitForm, transporterEmail: e.target.value, transporterUserId: '' })}
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.85rem' }}>Percentage (%)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          className="form-input"
                          value={splitForm.transporterPercentage}
                          onChange={(e) => setSplitForm({ ...splitForm, transporterPercentage: e.target.value })}
                          required
                        />
                        {splitForm.totalAmount && (
                          <div style={{ marginTop: '0.5rem', padding: '6px 10px', background: '#3b82f6', color: 'white', borderRadius: '6px', fontSize: '0.85rem', fontWeight: '600', display: 'inline-block' }}>
                            ₹{(parseFloat(splitForm.totalAmount || 0) * parseFloat(splitForm.transporterPercentage || 0) / 100).toFixed(2)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Wholesaler */}
                  <div className="mb-4 p-3" style={{ background: 'var(--gray-50)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <div className="flex items-center gap-2 mb-3">
                      <div style={{ background: '#a855f7', padding: '6px', borderRadius: '6px', display: 'flex' }}>
                        <Store size={16} style={{ color: 'white' }} />
                      </div>
                      <span style={{ fontWeight: '600' }}>Wholesaler</span>
                    </div>
                    <div className="grid grid-2 gap-3">
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.85rem' }}>Select or Enter Email</label>
                        <select
                          className="form-select"
                          value={splitForm.wholesalerUserId}
                          onChange={(e) => setSplitForm({ ...splitForm, wholesalerUserId: e.target.value, wholesalerEmail: '' })}
                          disabled={splitForm.wholesalerEmail}
                          style={{ marginBottom: '0.5rem' }}
                        >
                          <option value="">Select a wholesaler...</option>
                          {wholesalers.map(w => (
                            <option key={w._id} value={w._id}>{w.name} ({w.email})</option>
                          ))}
                        </select>
                        <input
                          type="email"
                          className="form-input"
                          placeholder="Or enter email directly"
                          value={splitForm.wholesalerEmail}
                          onChange={(e) => setSplitForm({ ...splitForm, wholesalerEmail: e.target.value, wholesalerUserId: '' })}
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.85rem' }}>Percentage (%)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          className="form-input"
                          value={splitForm.wholesalerPercentage}
                          onChange={(e) => setSplitForm({ ...splitForm, wholesalerPercentage: e.target.value })}
                          required
                        />
                        {splitForm.totalAmount && (
                          <div style={{ marginTop: '0.5rem', padding: '6px 10px', background: '#a855f7', color: 'white', borderRadius: '6px', fontSize: '0.85rem', fontWeight: '600', display: 'inline-block' }}>
                            ₹{(parseFloat(splitForm.totalAmount || 0) * parseFloat(splitForm.wholesalerPercentage || 0) / 100).toFixed(2)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? 'Processing...' : 'Split & Send Payment'}
                    </button>
                    <button 
                      type="button" 
                      className="btn btn-secondary"
                      onClick={() => setShowSplitPayment(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Add Payment Method Form */}
          {showAddPayment && (
            <div className="card mb-4" style={{ background: 'var(--gray-50)' }}>
              <div className="card-body">
                <h4 className="font-semibold mb-4">Add Payment Method</h4>
                <form onSubmit={handleAddPaymentMethod}>
                  <div className="grid grid-2 gap-4">
                    <div className="form-group">
                      <label className="form-label">Method Type</label>
                      <select
                        className="form-select"
                        value={paymentMethod.methodType}
                        onChange={(e) => setPaymentMethod({ ...paymentMethod, methodType: e.target.value })}
                      >
                        <option value="UPI">UPI</option>
                        <option value="Bank">Bank Account</option>
                        <option value="Card">Credit/Debit Card</option>
                        <option value="Cash">Cash</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">
                        {paymentMethod.methodType === 'UPI' ? 'UPI ID' : 
                         paymentMethod.methodType === 'Bank' ? 'Account Number' :
                         paymentMethod.methodType === 'Card' ? 'Card Last 4 Digits' : 'Identifier'}
                      </label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder={
                          paymentMethod.methodType === 'UPI' ? 'name@upi' : 
                          paymentMethod.methodType === 'Bank' ? 'Account number' :
                          paymentMethod.methodType === 'Card' ? 'XXXX' : 'Details'
                        }
                        value={paymentMethod.paymentIdentifier}
                        onChange={(e) => setPaymentMethod({ ...paymentMethod, paymentIdentifier: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  {paymentMethod.methodType === 'Bank' && (
                    <div className="grid grid-2 gap-4 mt-4">
                      <div className="form-group">
                        <label className="form-label">Bank Name</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g., State Bank of India"
                          value={paymentMethod.bankName}
                          onChange={(e) => setPaymentMethod({ ...paymentMethod, bankName: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">IFSC Code</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g., SBIN0001234"
                          value={paymentMethod.ifscCode}
                          onChange={(e) => setPaymentMethod({ ...paymentMethod, ifscCode: e.target.value })}
                        />
                      </div>
                    </div>
                  )}
                  <div className="flex gap-2 mt-4">
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? 'Adding...' : 'Add Method'}
                    </button>
                    <button 
                      type="button" 
                      className="btn btn-secondary"
                      onClick={() => setShowAddPayment(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Log Payment Form */}
          {showLogPayment && (
            <div className="card mb-4" style={{ background: 'var(--gray-50)' }}>
              <div className="card-body">
                <h4 className="font-semibold mb-4">Log Transaction</h4>
                <form onSubmit={handleLogPayment}>
                  <div className="grid grid-2 gap-4">
                    <div className="form-group">
                      <label className="form-label">Amount (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        className="form-input"
                        placeholder="0.00"
                        value={paymentLog.amount}
                        onChange={(e) => setPaymentLog({ ...paymentLog, amount: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Type</label>
                      <select
                        className="form-select"
                        value={paymentLog.type}
                        onChange={(e) => setPaymentLog({ ...paymentLog, type: e.target.value })}
                      >
                        <option value="CREDIT">Credit (Money In)</option>
                        <option value="DEBIT">Debit (Money Out)</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Payment description"
                      value={paymentLog.description}
                      onChange={(e) => setPaymentLog({ ...paymentLog, description: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Product ID (Optional)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Link to a product if applicable"
                      value={paymentLog.productId}
                      onChange={(e) => setPaymentLog({ ...paymentLog, productId: e.target.value })}
                    />
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? 'Logging...' : 'Log Transaction'}
                    </button>
                    <button 
                      type="button" 
                      className="btn btn-secondary"
                      onClick={() => setShowLogPayment(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Payment Methods List */}
          {wallet?.paymentMethods?.length > 0 && (
            <div className="mb-6">
              <h4 className="font-semibold mb-3">Payment Methods</h4>
              <div className="grid grid-3 gap-4">
                {wallet.paymentMethods.map((method, index) => (
                  <div key={method._id || index} className="card">
                    <div className="card-body">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <CreditCard size={18} className="text-gray-500" />
                          <span className="badge badge-blue">{method.methodType}</span>
                          {method.isDefault && <span className="badge badge-green">Default</span>}
                        </div>
                        <button 
                          className="btn btn-sm btn-icon text-red-500"
                          onClick={() => handleRemovePaymentMethod(method._id)}
                          title="Remove"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <p className="text-sm text-gray-600">{method.paymentIdentifier}</p>
                      {method.bankName && (
                        <p className="text-xs text-gray-400">{method.bankName}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Payment History */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Clock size={20} />
            Transaction History
          </h3>
        </div>
        <div className="card-body">
          {wallet?.allPaymentLogs?.length > 0 ? (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Description</th>
                    <th>Product</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {wallet.allPaymentLogs.slice().reverse().map((log, index) => (
                    <tr key={log._id || index}>
                      <td>{formatDate(log.timestamp)}</td>
                      <td>
                        <span className={`badge ${log.type === 'CREDIT' ? 'badge-green' : 'badge-red'}`}>
                          {log.type}
                        </span>
                      </td>
                      <td>{log.description || '-'}</td>
                      <td>
                        {log.productId && !log.productId.startsWith('WALLET_TOPUP') && !log.productId.startsWith('MANUAL_') ? (
                          <code className="text-xs">{log.productId.substring(0, 12)}...</code>
                        ) : '-'}
                      </td>
                      <td className={log.type === 'CREDIT' ? 'text-green-600' : 'text-red-600'} style={{ fontWeight: 600 }}>
                        {log.type === 'CREDIT' ? '+' : '-'}{formatCurrency(log.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <DollarSign size={48} />
              <h3>No Transaction History</h3>
              <p>Your payment transactions will appear here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WalletView;
