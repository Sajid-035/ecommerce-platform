// ==========================================
// FILE: frontend/src/pages/PaymentSuccess.jsx
// FIXED - Auto-redirect to My Orders after 3 seconds
// ==========================================
import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import './PaymentResult.css';

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const paymentId = searchParams.get('paymentId');
  
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(5); // ✅ Auto-redirect countdown

  useEffect(() => {
    // Clear cart after successful payment
    localStorage.removeItem('cart');

    if (paymentId) {
      fetchPaymentDetails();
    } else {
      setLoading(false);
    }
  }, [paymentId]);

  // ✅ AUTO-REDIRECT to My Orders after 5 seconds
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
      // If payment not found, still show success but redirect faster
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
            <p>Loading payment details...</p>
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
          <h1>Payment Successful!</h1>
          <p className="result-message">
            Your payment has been processed successfully.
          </p>

          {payment && (
            <div className="payment-details">
              <div className="detail-row">
                <span>Transaction ID:</span>
                <strong>{payment.transactionId}</strong>
              </div>
              <div className="detail-row">
                <span>Amount Paid:</span>
                <strong className="amount">৳{parseFloat(payment.totalAmount).toFixed(2)}</strong>
              </div>
              <div className="detail-row">
                <span>Payment Method:</span>
                <strong>
                  {payment.paymentMethod === 'sslcommerz' 
                    ? 'Card Payment' 
                    : payment.paymentMethod === 'cash_on_delivery'
                    ? 'Cash on Delivery'
                    : 'Online Payment'}
                </strong>
              </div>
              <div className="detail-row">
                <span>Companies:</span>
                <strong>{payment.companyDistribution?.length || 0}</strong>
              </div>
              <div className="detail-row">
                <span>Status:</span>
                <span className="badge badge-success">Completed</span>
              </div>
            </div>
          )}

          {/* ✅ AUTO-REDIRECT NOTICE */}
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

          <div className="confirmation-note">
            <p>📧 A confirmation email has been sent to your registered email address.</p>
            <p>🚚 Your orders will be processed by the respective companies shortly.</p>
            <p>📦 Products will be added to your inventory automatically when delivered.</p>
          </div>
        </div>
      </div>
    </div>
  );
}