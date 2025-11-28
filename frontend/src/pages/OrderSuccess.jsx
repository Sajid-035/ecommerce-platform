// ==========================================
// FILE: frontend/src/pages/OrderSuccess.jsx
// NEW FILE - For Cash on Delivery orders
// ==========================================
import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import './PaymentResult.css';

export default function OrderSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const paymentId = searchParams.get('paymentId');
  
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    // Clear cart after successful order
    localStorage.removeItem('cart');

    if (paymentId) {
      fetchPaymentDetails();
    }
  }, [paymentId]);

  // Auto-redirect to My Orders after 5 seconds
  useEffect(() => {
    if (!loading && payment) {
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            navigate('/my-orders');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [loading, payment, navigate]);

  const fetchPaymentDetails = async () => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/payments/${paymentId}`
      );
      setPayment(response.data.payment);
    } catch (error) {
      console.error('Error fetching payment:', error);
      setCountdown(3);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="payment-result-container">
          <div className="payment-result-card">
            <div className="loading-spinner"></div>
            <p>Loading order details...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="payment-result-container">
        <div className="payment-result-card success">
          <div className="result-icon success-icon">✓</div>
          <h1>Order Placed Successfully!</h1>
          <p className="result-message">
            Your order has been placed with Cash on Delivery.
          </p>

          {payment && (
            <div className="payment-details">
              <div className="detail-row">
                <span>Order ID:</span>
                <strong>#{payment.id.slice(0, 8).toUpperCase()}</strong>
              </div>
              <div className="detail-row">
                <span>Total Amount:</span>
                <strong className="amount">৳{parseFloat(payment.totalAmount).toFixed(2)}</strong>
              </div>
              <div className="detail-row">
                <span>Payment Method:</span>
                <strong>💵 Cash on Delivery</strong>
              </div>
              <div className="detail-row">
                <span>Companies:</span>
                <strong>{payment.companyDistribution?.length || 0}</strong>
              </div>
              <div className="detail-row">
                <span>Status:</span>
                <span className="badge" style={{ 
                  background: '#fef3c7', 
                  color: '#92400e',
                  padding: '4px 12px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: '600'
                }}>
                  Pending Payment
                </span>
              </div>
            </div>
          )}

          <div className="auto-redirect-notice">
            <p>🔄 Redirecting to My Orders in <strong>{countdown}</strong> seconds...</p>
          </div>

          <div className="result-actions">
            <button 
              className="btn btn-primary btn-large"
              onClick={() => navigate('/my-orders')}
            >
              View My Orders Now
            </button>
            <button 
              className="btn btn-secondary btn-large"
              onClick={() => navigate('/storekeeper')}
            >
              Continue Shopping
            </button>
          </div>

          <div className="confirmation-note" style={{
            background: '#fef3c7',
            borderLeft: '4px solid #f59e0b'
          }}>
            <p style={{ color: '#92400e' }}>
              💵 <strong>Cash on Delivery:</strong> Pay when you receive your order
            </p>
            <p style={{ color: '#92400e' }}>
              📧 A confirmation email has been sent to your registered email address
            </p>
            <p style={{ color: '#92400e' }}>
              🚚 Your orders will be processed by the respective companies shortly
            </p>
            <p style={{ color: '#92400e' }}>
              📦 Products will be added to your inventory automatically when delivered
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}