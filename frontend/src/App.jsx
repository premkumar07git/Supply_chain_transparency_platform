import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { useTheme } from './context/ThemeContext';
import { 
  Leaf, 
  Truck, 
  Store, 
  Search, 
  Shield, 
  LogOut, 
  User,
  Package,
  Sun,
  Moon
} from 'lucide-react';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import FarmerDashboard from './pages/farmerdashboard';
import TransporterDashboard from './pages/transporterdashboard';
import WholesalerDashboard from './pages/wholesalerdashboard';
import RetailerDashboard from './pages/retailerdashboard';
import ConsumerView from './pages/consumerview';
import AdminDashboard from './pages/admindashboard';
import LandingPage from './pages/LandingPage';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="loading-spinner"></div>
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    // Redirect to appropriate dashboard based on role
    const roleRoutes = {
      Farmer: '/farmer',
      Transporter: '/transporter',
      Wholesaler: '/wholesaler',
      Retailer: '/retailer',
      Admin: '/admin'
    };
    return <Navigate to={roleRoutes[user?.role] || '/consumer'} replace />;
  }
  
  return children;
};

// Navbar Component
const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme, isDark } = useTheme();
  const location = useLocation();
  
  const getNavLinks = () => {
    if (!isAuthenticated) return [];
    
    const roleLinks = {
      Farmer: [{ to: '/farmer', label: 'Dashboard', icon: Leaf }],
      Transporter: [{ to: '/transporter', label: 'Dashboard', icon: Truck }],
      Wholesaler: [{ to: '/wholesaler', label: 'Dashboard', icon: Store }],
      Retailer: [{ to: '/retailer', label: 'Dashboard', icon: Store }],
      Admin: [{ to: '/admin', label: 'Admin Panel', icon: Shield }],
    };
    
    return roleLinks[user?.role] || [];
  };
  
  const navLinks = getNavLinks();
  
  return (
    <nav className="navbar">
      <div className="navbar-content">
        <Link to="/" className="navbar-brand">
          <Package size={28} />
          <h1>SupplyChain Tracker</h1>
        </Link>
        
        <div className="navbar-nav">
          <Link 
            to="/consumer" 
            className={`nav-link ${location.pathname === '/consumer' ? 'active' : ''}`}
          >
            <Search size={18} />
            Track Product
          </Link>
          
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`nav-link ${location.pathname === link.to ? 'active' : ''}`}
            >
              <link.icon size={18} />
              {link.label}
            </Link>
          ))}
          
          {/* Theme Toggle Button */}
          <button 
            onClick={toggleTheme} 
            className="btn btn-secondary btn-sm theme-toggle"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          
          {isAuthenticated ? (
            <>
              <div className="user-badge">
                <div className="user-avatar">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <div className="user-info">
                  <span className="user-name">{user?.name}</span>
                  <span className="user-role">{user?.role}</span>
                </div>
              </div>
              <button onClick={logout} className="btn btn-secondary btn-sm">
                <LogOut size={16} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary btn-sm">
                <User size={16} />
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

// Layout Component
const Layout = ({ children, showNav = true }) => {
  return (
    <div className="app-container">
      {showNav && <Navbar />}
      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      
      {/* Consumer View - Public */}
      <Route 
        path="/consumer" 
        element={
          <Layout>
            <ConsumerView />
          </Layout>
        } 
      />
      <Route 
        path="/track/:productId" 
        element={
          <Layout>
            <ConsumerView />
          </Layout>
        } 
      />
      
      {/* Farmer Dashboard - Protected */}
      <Route 
        path="/farmer" 
        element={
          <ProtectedRoute allowedRoles={['Farmer']}>
            <Layout>
              <FarmerDashboard />
            </Layout>
          </ProtectedRoute>
        } 
      />
      
      {/* Transporter Dashboard - Protected */}
      <Route 
        path="/transporter" 
        element={
          <ProtectedRoute allowedRoles={['Transporter']}>
            <Layout>
              <TransporterDashboard />
            </Layout>
          </ProtectedRoute>
        } 
      />
      
      {/* Wholesaler Dashboard - Protected */}
      <Route 
        path="/wholesaler" 
        element={
          <ProtectedRoute allowedRoles={['Wholesaler']}>
            <Layout>
              <WholesalerDashboard />
            </Layout>
          </ProtectedRoute>
        } 
      />

      {/* Retailer Dashboard - Protected */}
      <Route 
        path="/retailer" 
        element={
          <ProtectedRoute allowedRoles={['Retailer']}>
            <Layout>
              <RetailerDashboard />
            </Layout>
          </ProtectedRoute>
        } 
      />
      
      {/* Admin Dashboard - Protected */}
      <Route 
        path="/admin" 
        element={
          <ProtectedRoute allowedRoles={['Admin']}>
            <Layout>
              <AdminDashboard />
            </Layout>
          </ProtectedRoute>
        } 
      />
      
      {/* Landing Page - Default */}
      <Route path="/" element={<LandingPage />} />
      
      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
