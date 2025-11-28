// ==========================================
// FILE: frontend/src/pages/PaymentFailed.jsx
// FIXED - Auto-redirect to products after 5 seconds
// ==========================================
import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import './PaymentResult.css';

export default function PaymentFailed() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const error = searchParams.get('error');
  const [countdown, setCountdown] = useState(8); // ✅ Auto-redirect countdown

  // ✅ AUTO-REDIRECT to Browse Products after 8 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          navigate('/storekeeper');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [navigate]);

  const getErrorMessage = () => {
    switch (error) {
      case 'payment_not_found':
        return 'Payment session not found. Please try again.';
      case 'validation_failed':
        return 'Payment validation failed. Please contact support.';
      case 'processing_error':
        return 'An error occurred while processing your payment.';
      case 'payment_failed':
        return 'Payment was declined by the payment gateway.';
      default:
        return 'Payment could not be completed. Please try again.';
    }
  };

  return (
    <div>
      <Navbar />
      <div className="payment-result-container">
        <div className="payment-result-card failed">
          <div className="result-icon failed-icon">✕</div>
          <h1>Payment Failed</h1>
          <p className="result-message error">
            {getErrorMessage()}
          </p>

          <div className="failure-info">
            <h3>What happened?</h3>
            <ul>
              <li>Your payment was not successful</li>
              <li>No charges have been made to your account</li>
              <li>Your cart items are still saved</li>
              <li>You can try again or continue shopping</li>
            </ul>
          </div>

          {/* ✅ AUTO-REDIRECT NOTICE */}
          <div className="auto-redirect-notice" style={{ 
            background: '#fee2e2', 
            padding: '12px', 
            borderRadius: '8px',
            marginBottom: '20px'
          }}>
            <p style={{ margin: 0, color: '#991b1b', fontWeight: '500' }}>
              🔄 Redirecting to products in <strong>{countdown}</strong> seconds...
            </p>
          </div>

          <div className="result-actions">
            <button 
              className="btn btn-primary btn-large"
              onClick={() => navigate('/checkout')}
            >
              Try Again
            </button>
            <button 
              className="btn btn-secondary btn-large"
              onClick={() => navigate('/storekeeper')}
            >
              Back to Shopping
            </button>
          </div>

          <div className="help-section">
            <p>Need help? Contact our support team</p>
            <p className="support-email">📧 support@ecommerce.com</p>
          </div>
        </div>
      </div>
    </div>
  );
}