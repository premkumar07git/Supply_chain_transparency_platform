import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import frontImage from '../assets/frontimage.jpg';
import { 
  Search, 
  Package, 
  Shield, 
  Truck, 
  Leaf, 
  Store,
  ChevronRight,
  QrCode,
  CheckCircle,
  ArrowRight
} from 'lucide-react';

const LandingPage = () => {
  const [trackingId, setTrackingId] = useState('');
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const handleTrackProduct = (e) => {
    e.preventDefault();
    if (trackingId.trim()) {
      navigate(`/track/${trackingId.trim()}`);
    }
  };

  const features = [
    {
      icon: Leaf,
      title: 'Farm to Table',
      description: 'Track products from the source farm to your table with complete transparency.',
      color: 'green'
    },
    {
      icon: Shield,
      title: 'Secure & Verified',
      description: 'Every transaction is securely recorded and verified with hash-based integrity.',
      color: 'purple'
    },
    {
      icon: Truck,
      title: 'Real-time Tracking',
      description: 'Monitor your product\'s journey in real-time with location updates.',
      color: 'blue'
    },
    {
      icon: QrCode,
      title: 'QR Code Scanning',
      description: 'Simply scan the QR code on any product to view its complete history.',
      color: 'orange'
    }
  ];

  const supplyChainSteps = [
    { icon: Leaf, label: 'Farmer', description: 'Product origin & harvesting' },
    { icon: Truck, label: 'Transporter', description: 'Logistics & delivery' },
    { icon: Store, label: 'Wholesaler', description: 'Bulk distribution' },
    { icon: Store, label: 'Retailer', description: 'Final sale point' },
    { icon: Package, label: 'Consumer', description: 'End customer' }
  ];

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-background">
          <img src={frontImage} alt="Supply Chain" className="hero-image" />
          <div className="hero-overlay"></div>
        </div>
        
        <div className="hero-content">
          <div className="hero-text">
            <h1 className="hero-title">
              <span className="text-primary">Transparent</span> Supply Chain
              <br />Management System
            </h1>
            <p className="hero-subtitle">
              Track your products from farm to table with complete transparency. 
              Ensure authenticity and build trust with full supply chain visibility.
            </p>
            
            {/* Track Product Label */}
            <div className="track-label">
              <QrCode size={20} />
              <span>Track Your Product</span>
            </div>

            {/* Track Product Form */}
            <form onSubmit={handleTrackProduct} className="track-form">
              <div className="track-input-wrapper">
                <Search size={20} className="track-icon" />
                <input
                  type="text"
                  placeholder="Enter Product ID or scan QR code..."
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                  className="track-input"
                />
                <button type="submit" className="btn btn-primary track-btn">
                  <span>Track Product</span>
                  <ArrowRight size={18} />
                </button>
              </div>
            </form>

            {/* Or go to public tracking page */}
            <div className="track-alternative">
              <span>or</span>
              <Link to="/consumer" className="track-link">
                <Search size={16} />
                Go to Public Tracking Page
              </Link>
            </div>

            <div className="hero-actions">
              {isAuthenticated ? (
                <Link 
                  to={
                    user?.role === 'Farmer' ? '/farmer' :
                    user?.role === 'Transporter' ? '/transporter' :
                    user?.role === 'Wholesaler' ? '/wholesaler' :
                    user?.role === 'Retailer' ? '/retailer' :
                    user?.role === 'Admin' ? '/admin' : '/consumer'
                  } 
                  className="btn btn-primary btn-lg"
                >
                  Go to Dashboard
                  <ChevronRight size={20} />
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn btn-primary btn-lg">
                    Login
                    <ChevronRight size={20} />
                  </Link>
                  <Link to="/register" className="btn btn-secondary btn-lg">
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="container">
          <h2 className="section-title">Why Choose Our Platform?</h2>
          <p className="section-subtitle">
            Built with cutting-edge technology to ensure transparency and trust
          </p>
          
          <div className="features-grid">
            {features.map((feature, index) => (
              <div key={index} className="feature-card">
                <div className={`feature-icon ${feature.color}`}>
                  <feature.icon size={28} />
                </div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Supply Chain Flow Section */}
      <section className="supply-chain-section">
        <div className="container">
          <h2 className="section-title">Complete Supply Chain Visibility</h2>
          <p className="section-subtitle">
            Follow your product through every step of its journey
          </p>
          
          <div className="supply-chain-flow">
            {supplyChainSteps.map((step, index) => (
              <div key={index} className="supply-chain-step">
                <div className="step-icon">
                  <step.icon size={24} />
                </div>
                <h4 className="step-label">{step.label}</h4>
                <p className="step-description">{step.description}</p>
                {index < supplyChainSteps.length - 1 && (
                  <div className="step-arrow">
                    <ChevronRight size={24} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="how-it-works-section">
        <div className="container">
          <h2 className="section-title">How It Works</h2>
          
          <div className="steps-grid">
            <div className="step-card">
              <div className="step-number">1</div>
              <h3>Scan QR Code</h3>
              <p>Use your phone to scan the QR code on any product packaging</p>
            </div>
            <div className="step-card">
              <div className="step-number">2</div>
              <h3>View History</h3>
              <p>See the complete journey of your product from origin to you</p>
            </div>
            <div className="step-card">
              <div className="step-number">3</div>
              <h3>Verify Authenticity</h3>
              <p>Confirm the product is genuine with secure hash verification</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-content">
            <h2>Ready to Get Started?</h2>
            <p>Join our platform and be part of the transparent supply chain revolution</p>
            <div className="cta-buttons">
              <Link to="/register" className="btn btn-primary btn-lg">
                Create Account
                <ArrowRight size={18} />
              </Link>
              <Link to="/consumer" className="btn btn-secondary btn-lg">
                Track a Product
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-brand">
              <Package size={24} />
              <span>SupplyChain</span>
            </div>
            <p className="footer-text">
              © 2026 Supply Chain Management. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
