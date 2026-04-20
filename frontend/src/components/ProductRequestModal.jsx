import React, { useState } from 'react';
import { 
    X, 
    ShoppingCart, 
    Package, 
    MessageSquare,
    Loader2,
    Send,
    User,
    IndianRupee,
    Scale,
    Tag,
    MapPin,
    CheckCircle,
    AlertCircle,
    TrendingUp,
    Minus,
    Plus
} from 'lucide-react';
import API from '../api/axios';

const ProductRequestModal = ({ product, onClose, onSuccess }) => {
    const [formData, setFormData] = useState({
        requestedQuantity: 1,
        offeredPrice: product.price || 0,
        message: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await API.post('/purchase-request/create', {
                productId: product._id,
                requestedQuantity: Number(formData.requestedQuantity),
                offeredPrice: Number(formData.offeredPrice),
                message: formData.message
            });
            
            onSuccess && onSuccess();
            onClose();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to send request');
        } finally {
            setLoading(false);
        }
    };

    const incrementQty = () => {
        if (formData.requestedQuantity < product.quantity) {
            setFormData({ ...formData, requestedQuantity: Number(formData.requestedQuantity) + 1 });
        }
    };

    const decrementQty = () => {
        if (formData.requestedQuantity > 1) {
            setFormData({ ...formData, requestedQuantity: Number(formData.requestedQuantity) - 1 });
        }
    };

    const totalAmount = (formData.requestedQuantity * formData.offeredPrice).toFixed(2);
    const savings = ((product.price - formData.offeredPrice) * formData.requestedQuantity).toFixed(2);

    return (
        <div className="modal-overlay" style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
            backdropFilter: 'blur(4px)'
        }}>
            <div className="modal-content" style={{
                background: 'var(--card-bg, #fff)',
                borderRadius: '16px',
                width: '100%',
                maxWidth: '520px',
                maxHeight: '90vh',
                overflow: 'hidden',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}>
                {/* Header */}
                <div style={{
                    background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                    padding: '1.25rem 1.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                }}>
                    <h2 style={{ 
                        color: 'white', 
                        fontSize: '1.25rem', 
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        margin: 0
                    }}>
                        <ShoppingCart size={22} />
                        Request to Buy
                    </h2>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'rgba(255,255,255,0.2)',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '6px',
                            cursor: 'pointer',
                            display: 'flex',
                            color: 'white'
                        }}
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Product Card */}
                <div style={{ padding: '1.25rem', background: 'var(--gray-50, #f9fafb)', borderBottom: '1px solid var(--border-color, #e5e7eb)' }}>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                        <div style={{
                            width: '64px',
                            height: '64px',
                            background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)',
                            borderRadius: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                        }}>
                            <Package size={28} style={{ color: '#16a34a' }} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <h3 style={{ margin: '0 0 4px 0', fontSize: '1.1rem', fontWeight: '600' }}>{product.name}</h3>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                <span className="badge badge-green" style={{ fontSize: '0.75rem' }}>
                                    <Tag size={12} style={{ marginRight: '4px' }} />
                                    {product.category || 'Product'}
                                </span>
                                <span className="badge badge-blue" style={{ fontSize: '0.75rem' }}>
                                    <Scale size={12} style={{ marginRight: '4px' }} />
                                    {product.quantity} {product.unit} available
                                </span>
                            </div>
                            {product.farmerId && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: 'var(--gray-600, #4b5563)' }}>
                                    <User size={14} />
                                    <span>Seller: <strong>{product.farmerId.username || product.farmerId.name || 'Verified Farmer'}</strong></span>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    {/* Price Display */}
                    <div style={{
                        marginTop: '1rem',
                        padding: '0.75rem 1rem',
                        background: 'white',
                        borderRadius: '10px',
                        border: '1px solid var(--border-color, #e5e7eb)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                    }}>
                        <span style={{ fontSize: '0.85rem', color: 'var(--gray-600, #4b5563)' }}>Listed Price</span>
                        <span style={{ fontSize: '1.25rem', fontWeight: '700', color: '#16a34a', display: 'flex', alignItems: 'center' }}>
                            <IndianRupee size={18} />
                            {product.price}
                            <span style={{ fontSize: '0.8rem', fontWeight: '400', color: 'var(--gray-500)', marginLeft: '4px' }}>/{product.unit}</span>
                        </span>
                    </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} style={{ padding: '1.25rem', overflowY: 'auto', maxHeight: '50vh' }}>
                    {error && (
                        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                            <AlertCircle size={18} />
                            {error}
                        </div>
                    )}

                    {/* Quantity Selector */}
                    <div className="form-group" style={{ marginBottom: '1rem' }}>
                        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                            <Package size={16} />
                            Quantity ({product.unit})
                        </label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <button
                                type="button"
                                onClick={decrementQty}
                                disabled={formData.requestedQuantity <= 1}
                                style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '10px',
                                    border: '1px solid var(--border-color, #e5e7eb)',
                                    background: 'var(--gray-50, #f9fafb)',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    opacity: formData.requestedQuantity <= 1 ? 0.5 : 1
                                }}
                            >
                                <Minus size={18} />
                            </button>
                            <input
                                type="number"
                                min="1"
                                max={product.quantity}
                                value={formData.requestedQuantity}
                                onChange={(e) => setFormData({ ...formData, requestedQuantity: Math.min(Math.max(1, e.target.value), product.quantity) })}
                                className="form-input"
                                style={{ 
                                    textAlign: 'center', 
                                    fontSize: '1.25rem', 
                                    fontWeight: '600',
                                    width: '100px'
                                }}
                                required
                            />
                            <button
                                type="button"
                                onClick={incrementQty}
                                disabled={formData.requestedQuantity >= product.quantity}
                                style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '10px',
                                    border: '1px solid var(--border-color, #e5e7eb)',
                                    background: 'var(--gray-50, #f9fafb)',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    opacity: formData.requestedQuantity >= product.quantity ? 0.5 : 1
                                }}
                            >
                                <Plus size={18} />
                            </button>
                            <span style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>
                                of {product.quantity} {product.unit}
                            </span>
                        </div>
                    </div>

                    {/* Price Input */}
                    <div className="form-group" style={{ marginBottom: '1rem' }}>
                        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                            <IndianRupee size={16} />
                            Your Offer Price (per {product.unit})
                        </label>
                        <div style={{ position: 'relative' }}>
                            <span style={{
                                position: 'absolute',
                                left: '12px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                color: 'var(--gray-500)',
                                fontWeight: '600'
                            }}>₹</span>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={formData.offeredPrice}
                                onChange={(e) => setFormData({ ...formData, offeredPrice: e.target.value })}
                                className="form-input"
                                style={{ paddingLeft: '2rem', fontSize: '1.1rem', fontWeight: '600' }}
                                required
                            />
                        </div>
                        {formData.offeredPrice < product.price && (
                            <p style={{ fontSize: '0.8rem', color: '#f59e0b', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <TrendingUp size={14} />
                                Offering ₹{(product.price - formData.offeredPrice).toFixed(2)} less than listed price
                            </p>
                        )}
                    </div>

                    {/* Message */}
                    <div className="form-group" style={{ marginBottom: '1rem' }}>
                        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                            <MessageSquare size={16} />
                            Message to Seller (Optional)
                        </label>
                        <textarea
                            value={formData.message}
                            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                            placeholder="Add any notes, delivery preferences, or special requests..."
                            rows={3}
                            maxLength={500}
                            className="form-input"
                            style={{ resize: 'none' }}
                        />
                        <p style={{ fontSize: '0.75rem', color: 'var(--gray-400)', textAlign: 'right', marginTop: '4px' }}>
                            {formData.message.length}/500
                        </p>
                    </div>

                    {/* Order Summary */}
                    <div style={{
                        background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                        borderRadius: '12px',
                        padding: '1rem',
                        border: '1px solid #86efac',
                        marginBottom: '1rem'
                    }}>
                        <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem', fontWeight: '600', color: 'var(--gray-700)' }}>
                            Order Summary
                        </h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                                <span style={{ color: 'var(--gray-600)' }}>Quantity</span>
                                <span style={{ fontWeight: '500' }}>{formData.requestedQuantity} {product.unit}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                                <span style={{ color: 'var(--gray-600)' }}>Price per {product.unit}</span>
                                <span style={{ fontWeight: '500' }}>₹{formData.offeredPrice}</span>
                            </div>
                            <div style={{ 
                                borderTop: '1px dashed #86efac', 
                                paddingTop: '0.5rem', 
                                marginTop: '0.25rem',
                                display: 'flex', 
                                justifyContent: 'space-between',
                                alignItems: 'center'
                            }}>
                                <span style={{ fontWeight: '600', fontSize: '1rem' }}>Total Amount</span>
                                <span style={{ 
                                    fontWeight: '700', 
                                    fontSize: '1.35rem', 
                                    color: '#16a34a',
                                    display: 'flex',
                                    alignItems: 'center'
                                }}>
                                    <IndianRupee size={18} />
                                    {totalAmount}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn btn-secondary"
                            style={{ flex: 1 }}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="btn btn-success"
                            style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                        >
                            {loading ? (
                                <Loader2 size={20} className="animate-spin" />
                            ) : (
                                <>
                                    <Send size={18} />
                                    Send Purchase Request
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ProductRequestModal;
