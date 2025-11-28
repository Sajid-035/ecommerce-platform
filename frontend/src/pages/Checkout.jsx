// ==========================================
// FILE: frontend/src/pages/Checkout.jsx
// FIXED - Proper routing for COD vs SSL Commerce
// ==========================================
import { useState, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import './Checkout.css';

export default function Checkout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { selectedCompanies } = location.state || {};

  const [paymentMethod, setPaymentMethod] = useState('sslcommerz');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Check for cancelled/error parameters
  useEffect(() => {
    const cancelled = searchParams.get('cancelled');
    const error = searchParams.get('error');

    if (cancelled === 'true') {
      setMessage({ 
        type: 'error', 
        text: 'Payment was cancelled. You can try again.' 
      });
    }

    if (error === 'true') {
      setMessage({ 
        type: 'error', 
        text: 'An error occurred during checkout. Please try again.' 
      });
    }
  }, [searchParams]);

  useEffect(() => {
    if (!selectedCompanies || selectedCompanies.length === 0) {
      navigate('/storekeeper');
    }
  }, [selectedCompanies, navigate]);

  if (!selectedCompanies) return null;

  const getTotalAmount = () => {
    return selectedCompanies.reduce((total, company) => {
      const companyTotal = company.items.reduce((sum, item) => 
        sum + (parseFloat(item.price) * item.quantity), 0
      );
      return total + companyTotal;
    }, 0);
  };

  const getCompanyTotal = (company) => {
    return company.items.reduce((sum, item) => 
      sum + (parseFloat(item.price) * item.quantity), 0
    );
  };

  const handlePlaceOrder = async () => {
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      console.log('🛒 Initiating payment...', paymentMethod);

      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/payments/initiate`,
        {
          selectedCompanies: selectedCompanies.map(company => ({
            companyId: company.companyId,
            companyName: company.companyName,
            items: company.items.map(item => ({
              id: item.id,
              quantity: item.quantity
            }))
          })),
          paymentMethod
        }
      );

      console.log('✅ Payment response:', response.data);

      if (response.data.success) {
        // ✅ CASE 1: SSL Commerce (Production) - Redirect to gateway
        if (paymentMethod === 'sslcommerz' && response.data.gatewayPageURL) {
          console.log('🔐 Redirecting to SSL Commerce gateway...');
          window.location.href = response.data.gatewayPageURL;
          return;
        }

        // ✅ CASE 2: SSL Commerce (Test Mode) - Redirect to payment success
        if (paymentMethod === 'sslcommerz' && response.data.testMode) {
          console.log('🧪 Test mode - redirecting to payment success...');
          localStorage.removeItem('cart');
          navigate(`/payment-success?paymentId=${response.data.paymentId}`);
          return;
        }

        // ✅ CASE 3: Cash on Delivery - Redirect to ORDER success (NOT payment success)
        if (paymentMethod === 'cash_on_delivery') {
          console.log('💵 Cash on Delivery - Order placed');
          setMessage({ 
            type: 'success', 
            text: 'Order placed successfully with Cash on Delivery!' 
          });
          
          localStorage.removeItem('cart');
          
          // ✅ IMPORTANT: Different route for COD
          setTimeout(() => {
            navigate(`/order-success?paymentId=${response.data.paymentId}`);
          }, 1500);
        }
      } else {
        throw new Error('Payment initiation failed');
      }
    } catch (error) {
      console.error('❌ Checkout error:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to process checkout. Please try again.'
      });
      setLoading(false);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="checkout-container">
        <div className="checkout-content">
          <div className="checkout-main">
            <h1>Checkout</h1>

            {message.text && (
              <div className={`message ${message.type}`}>
                {message.text}
              </div>
            )}

            {/* Delivery Address Section */}
            <div className="checkout-section">
              <div className="section-header">
                <h2>📍 Delivery Address</h2>
              </div>
              <div className="address-card">
                <div className="address-badge">HOME</div>
                <p className="address-text">
                  White house, Sobhan sorok, Gopalganj Sadar, Gopalganj, Dhaka
                </p>
                <p className="address-note">
                  Collect your parcels from a nearby location at a minimal delivery fee.
                </p>
              </div>
            </div>

            {/* Order Items by Company */}
            <div className="checkout-section">
              <div className="section-header">
                <h2>📦 Order Details</h2>
              </div>
              
              {selectedCompanies.map((company) => (
                <div key={company.companyId} className="company-order-card">
                  <div className="company-order-header">
                    <div className="company-info-header">
                      {company.companyLogo && (
                        <img 
                          src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${company.companyLogo}`}
                          alt={company.companyName}
                          className="company-logo-checkout"
                        />
                      )}
                      <h3>{company.companyName}</h3>
                      {company.isVerified && (
                        <span className="verified-badge-checkout">✓</span>
                      )}
                    </div>
                  </div>

                  <div className="order-items-list">
                    {company.items.map((item) => (
                      <div key={item.id} className="checkout-item">
                        <div className="item-details">
                          <h4>{item.productName}</h4>
                          <p className="item-meta">
                            {item.companyName} • Color: Black • Size: {item.size || 'Int:L'}
                          </p>
                        </div>
                        <div className="item-pricing">
                          <p className="item-price">৳{parseFloat(item.price).toFixed(2)}</p>
                          <p className="item-quantity">Qty: {item.quantity}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="company-delivery-info">
                    <div className="delivery-option">
                      <strong>Standard Delivery</strong>
                      <span className="delivery-price">৳143</span>
                    </div>
                    <p className="delivery-guarantee">
                      🚚 Guaranteed by 22-27 Nov
                    </p>
                  </div>

                  <div className="company-subtotal">
                    <span>Subtotal:</span>
                    <span className="subtotal-amount">৳{getCompanyTotal(company).toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Payment Method Selection */}
            <div className="checkout-section">
              <div className="section-header">
                <h2>💳 Select Payment Method</h2>
              </div>

              <div className="payment-methods">
                <label className="payment-method-card">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="sslcommerz"
                    checked={paymentMethod === 'sslcommerz'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <div className="payment-method-content">
                    <div className="payment-method-header">
                      <span className="payment-icon">💳</span>
                      <div>
                        <h3>Mobile Banking / Card Payment</h3>
                        <p>Pay securely with bKash, Nagad, Rocket, or Card</p>
                      </div>
                    </div>
                    <div className="payment-logos">
                      <span className="payment-logo">bKash</span>
                      <span className="payment-logo">Nagad</span>
                      <span className="payment-logo">VISA</span>
                    </div>
                  </div>
                </label>

                <label className="payment-method-card">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cash_on_delivery"
                    checked={paymentMethod === 'cash_on_delivery'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <div className="payment-method-content">
                    <div className="payment-method-header">
                      <span className="payment-icon">💵</span>
                      <div>
                        <h3>Cash on Delivery</h3>
                        <p>Pay cash when you receive your order</p>
                      </div>
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="checkout-sidebar">
            <div className="order-summary-card">
              <h2>Order Summary</h2>
              
              <div className="summary-row">
                <span>Merchandise Subtotal ({selectedCompanies.reduce((sum, c) => sum + c.items.length, 0)} items)</span>
                <span>৳{getTotalAmount().toFixed(2)}</span>
              </div>
              
              <div className="summary-row">
                <span>Shipping Fee Subtotal</span>
                <span>৳{(selectedCompanies.length * 143).toFixed(2)}</span>
              </div>

              <div className="voucher-section">
                <button className="voucher-btn">
                  🎟️ Voucher & Code
                  <span className="voucher-arrow">›</span>
                </button>
              </div>

              <div className="summary-total">
                <span>Total:</span>
                <span className="total-price">
                  ৳{(getTotalAmount() + (selectedCompanies.length * 143)).toFixed(2)}
                </span>
              </div>

              <p className="vat-note">VAT included, where applicable</p>

              <button
                className="place-order-btn"
                onClick={handlePlaceOrder}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-small"></span>
                    Processing...
                  </>
                ) : (
                  'Place Order'
                )}
              </button>

              {paymentMethod === 'sslcommerz' && (
                <p className="payment-security">
                  🔒 Secure payment powered by SSL Commerce
                </p>
              )}

              {paymentMethod === 'cash_on_delivery' && (
                <p className="payment-security">
                  💵 Pay cash when you receive your order
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}