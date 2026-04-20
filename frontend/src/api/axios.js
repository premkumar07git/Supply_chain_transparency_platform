// Create axios instance
// Set baseURL to backend server
// Attach JWT token from localStorage to Authorization header

import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors and unwrap data
api.interceptors.response.use(
  (response) => {
    // Safely unwrap nested data structure if present
    try {
      if (response.data && typeof response.data === 'object' && response.data.data && typeof response.data.data === 'object') {
        response.data = { ...response.data, ...response.data.data };
      }
    } catch (e) {
      console.warn('Response interceptor warning:', e);
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/me', data),
  getAllUsers: () => api.get('/auth/users'),
  getSupplyChainUsers: () => api.get('/auth/supply-chain-users'),
  // License APIs
  uploadLicense: (data) => api.post('/auth/upload-license', data),
  getTransporterLicense: (transporterId) => api.get(`/auth/transporter-license/${transporterId}`),
  getMyLicense: () => api.get('/auth/my-license'),
  // Verification APIs
  getPendingTransporters: () => api.get('/auth/pending-transporters'),
  getVerifiedTransporters: () => api.get('/auth/verified-transporters'),
  verifyTransporter: (transporterId) => api.put(`/auth/verify-transporter/${transporterId}`),
};

// Product APIs
export const productAPI = {
  create: (data) => api.post('/products', data),
  getAll: (params) => api.get('/products', { params }),
  getById: (productId) => api.get(`/products/${productId}`),
  getByProductId: (productId) => api.get(`/products/${productId}`),
  getMyProducts: () => api.get('/products/my/list'),
  regenerateQR: (productId) => api.post(`/products/${productId}/regenerate-qr`),
  delete: (productId) => api.delete(`/products/${productId}`),
  getSoldForTransport: () => api.get('/products/sold-for-transport'),
  assignTransporter: (productId) => api.patch(`/products/${productId}/assign-transporter`),
};

// Transaction APIs
export const transactionAPI = {
  getHistory: (productId) => api.get(`/transactions/${productId}`),
  getByProduct: (productId) => api.get(`/transactions/${productId}`),
  create: (data) => api.post(`/transactions/farmer/${data.productId}`, data),
  addFarmerUpdate: (productId, data) => api.post(`/transactions/farmer/${productId}`, data),
  addLogistics: (productId, data) => api.post(`/transactions/logistics/${productId}`, data),
  addPricing: (productId, data) => api.post(`/transactions/pricing/${productId}`, data),
  addQualityCheck: (productId, data) => api.post(`/transactions/quality/${productId}`, data),
  transferOwnership: (productId, data) => api.post(`/transactions/transfer/${productId}`, data),
  verifyChain: (productId) => api.get(`/transactions/verify/${productId}`),
  getAll: (params) => api.get('/transactions', { params }),
  getReadyForTransport: () => api.get('/transactions/ready/transport'),
  getTransporterDeliveries: () => api.get('/transactions/my-deliveries'),
  acceptDelivery: (productId, data) => api.post(`/transactions/accept-delivery/${productId}`, data),
};

// Notification APIs
export const notificationAPI = {
  getNotifications: (params) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  deleteNotification: (id) => api.delete(`/notifications/${id}`),
};

// Wallet APIs
export const walletAPI = {
  getMyWallet: () => api.get('/wallet/me'),
  addPaymentMethod: (data) => api.post('/wallet/add', data),
  logPayment: (data) => api.post('/wallet/payment', data),
  splitPayment: (data) => api.post('/wallet/split-payment', data),
  getWalletSummary: (userId) => api.get(`/wallet/${userId}`),
  getProductPayments: (productId) => api.get(`/wallet/product/${productId}`),
  removePaymentMethod: (methodId) => api.delete(`/wallet/payment-method/${methodId}`),
  getAllWallets: () => api.get('/wallet/admin/all'),
};

// Inventory APIs
export const inventoryAPI = {
  getInventory: () => api.get('/inventory'),
  addToInventory: (data) => api.post('/inventory', data),
  removeFromInventory: (productId) => api.delete(`/inventory/${productId}`),
  updateStatus: (productId, status) => api.put(`/inventory/${productId}/status`, { status }),
};

export default api;
