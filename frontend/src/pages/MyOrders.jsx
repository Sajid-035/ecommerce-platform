import { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import './Dashboard.css';

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // Return request modal
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnOrderId, setReturnOrderId] = useState(null);
  const [returnReason, setReturnReason] = useState('');
  const [returnLoading, setReturnLoading] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/orders/my-orders`);
      setOrders(response.data.orders);
    } catch (err) {
      setError('Failed to fetch orders.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeClass = (status) => {
    const statusClasses = {
      pending: 'badge badge-warning',
      accepted: 'badge badge-info',
      shipped: 'badge badge-primary',
      delivered: 'badge badge-success',
      cancelled: 'badge badge-danger',
      returned: 'badge badge-secondary'
    };
    return statusClasses[status] || 'badge';
  };

  const getReturnStatusBadge = (returnStatus) => {
    if (!returnStatus) return null;
    const badges = {
      requested: <span className="badge badge-warning">Return Requested</span>,
      approved: <span className="badge badge-success">Return Approved</span>,
      rejected: <span className="badge badge-danger">Return Rejected</span>
    };
    return badges[returnStatus];
  };

  // Check if order can be cancelled (only pending)
  const canCancelOrder = (order) => {
    return order.status === 'pending';
  };

  // Check if order can request return (delivered within 4 days)
  const canRequestReturn = (order) => {
    if (order.status !== 'delivered') return false;
    if (order.returnStatus) return false; // Already requested
    
    const deliveryDate = new Date(order.updatedAt);
    const currentDate = new Date();
    const daysDifference = Math.floor((currentDate - deliveryDate) / (1000 * 60 * 60 * 24));
    
    return daysDifference <= 4;
  };

  // Get days remaining for return
  const getDaysRemainingForReturn = (order) => {
    const deliveryDate = new Date(order.updatedAt);
    const currentDate = new Date();
    const daysDifference = Math.floor((currentDate - deliveryDate) / (1000 * 60 * 60 * 24));
    return Math.max(0, 4 - daysDifference);
  };

  // Cancel order
  const handleCancelOrder = async (orderId) => {
    if (!confirm('Are you sure you want to cancel this order? Stock will be restored to the company.')) {
      return;
    }

    try {
      await axios.put(`${import.meta.env.VITE_API_URL}/orders/${orderId}/cancel`);
      setMessage({ type: 'success', text: 'Order cancelled successfully!' });
      fetchOrders();
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Failed to cancel order' 
      });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    }
  };

  // Open return modal
  const openReturnModal = (orderId) => {
    setReturnOrderId(orderId);
    setReturnReason('');
    setShowReturnModal(true);
  };

  // Submit return request
  const handleReturnRequest = async (e) => {
    e.preventDefault();
    
    if (!returnReason.trim()) {
      setMessage({ type: 'error', text: 'Please provide a return reason' });
      return;
    }

    setReturnLoading(true);
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/orders/${returnOrderId}/return`,
        { returnReason }
      );
      
      setMessage({ 
        type: 'success', 
        text: 'Return request submitted successfully! Waiting for company approval.' 
      });
      setShowReturnModal(false);
      fetchOrders();
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Failed to submit return request' 
      });
    } finally {
      setReturnLoading(false);
    }
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="container">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading orders...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <Navbar />
        <div className="container">
          <div className="error">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="dashboard-header">
          <h1>My Orders</h1>
          <div className="order-stats">
            <div className="stat-badge">
              <span className="stat-number">{orders.length}</span>
              <span className="stat-label">Total Orders</span>
            </div>
            <div className="stat-badge">
              <span className="stat-number">
                {orders.filter(o => o.status === 'pending').length}
              </span>
              <span className="stat-label">Pending</span>
            </div>
            <div className="stat-badge">
              <span className="stat-number">
                {orders.filter(o => o.status === 'delivered').length}
              </span>
              <span className="stat-label">Delivered</span>
            </div>
          </div>
        </div>

        {message.text && (
          <div className={message.type === 'error' ? 'error' : 'success'}>
            {message.text}
          </div>
        )}

        {orders.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-icon">📦</div>
            <h3>No orders yet</h3>
            <p>Start shopping to place your first order!</p>
            <a href="/storekeeper" className="btn btn-primary">
              Browse Products
            </a>
          </div>
        ) : (
          <div className="orders-grid">
            {orders.map((order) => (
              <div key={order.id} className="order-card">
                <div className="order-card-header">
                  <div>
                    <h3>Order #{order.id.slice(0, 8)}</h3>
                    <p className="order-date">
                      {new Date(order.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', alignItems: 'flex-end' }}>
                    <span className={getStatusBadgeClass(order.status)}>
                      {order.status.toUpperCase()}
                    </span>
                    {getReturnStatusBadge(order.returnStatus)}
                  </div>
                </div>

                <div className="order-card-body">
                  <div className="order-info">
                    <span className="info-label">Company:</span>
                    <span className="info-value">{order.Company.companyName}</span>
                  </div>

                  {/* Show return info if exists */}
                  {order.returnStatus === 'requested' && (
                    <div className="order-info" style={{ backgroundColor: '#fef3c7', padding: '10px', borderRadius: '5px', marginTop: '10px' }}>
                      <span className="info-label">Return Reason:</span>
                      <span className="info-value">{order.returnReason}</span>
                    </div>
                  )}

                  {order.returnStatus === 'rejected' && order.returnRejectionReason && (
                    <div className="order-info" style={{ backgroundColor: '#fee2e2', padding: '10px', borderRadius: '5px', marginTop: '10px' }}>
                      <span className="info-label">Return Rejected:</span>
                      <span className="info-value">{order.returnRejectionReason}</span>
                    </div>
                  )}

                  {/* Show cancellation reason if exists */}
                  {order.status === 'cancelled' && order.cancellationReason && (
                    <div className="order-info" style={{ backgroundColor: '#fee2e2', padding: '10px', borderRadius: '5px', marginTop: '10px' }}>
                      <span className="info-label">Cancellation Reason:</span>
                      <span className="info-value">{order.cancellationReason}</span>
                    </div>
                  )}

                  {/* Show return eligibility info */}
                  {order.status === 'delivered' && !order.returnStatus && (
                    <div style={{ marginTop: '10px', fontSize: '13px', color: '#6b7280' }}>
                      {canRequestReturn(order) ? (
                        <span style={{ color: '#10b981' }}>
                          ✓ Eligible for return ({getDaysRemainingForReturn(order)} days remaining)
                        </span>
                      ) : (
                        <span style={{ color: '#ef4444' }}>
                          ✗ Return period expired (4 days limit)
                        </span>
                      )}
                    </div>
                  )}

                  <div className="order-items">
                    <span className="info-label">Items:</span>
                    <div className="items-list">
                      {order.OrderItems.map((item) => (
                        <div key={item.id} className="order-item">
                          <span className="item-name">{item.Product.name}</span>
                          <span className="item-quantity">×{item.quantity}</span>
                          <span className="item-price">৳{parseFloat(item.price).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="order-card-footer">
                  <div className="order-total">
                    <span className="total-label">Total Amount:</span>
                    <span className="total-amount">৳{parseFloat(order.totalAmount).toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '5px' }}>
                    <button 
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedOrder(order)}
                    >
                      View Details
                    </button>
                    
                    {/* Cancel button - only for pending orders */}
                    {canCancelOrder(order) && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleCancelOrder(order.id)}
                      >
                        Cancel Order
                      </button>
                    )}

                    {/* Return button - only for delivered orders within 4 days */}
                    {canRequestReturn(order) && (
                      <button
                        className="btn btn-warning btn-sm"
                        onClick={() => openReturnModal(order.id)}
                      >
                        Request Return
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Order Details Modal */}
        {selectedOrder && (
          <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
            <div className="modal order-details-modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Order Details</h2>
                <button onClick={() => setSelectedOrder(null)} className="close-btn">×</button>
              </div>

              <div className="order-details-content">
                <div className="detail-row">
                  <span className="detail-label">Order ID:</span>
                  <span className="detail-value">{selectedOrder.id}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Date:</span>
                  <span className="detail-value">
                    {new Date(selectedOrder.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Company:</span>
                  <span className="detail-value">{selectedOrder.Company.companyName}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Status:</span>
                  <span className={getStatusBadgeClass(selectedOrder.status)}>
                    {selectedOrder.status.toUpperCase()}
                  </span>
                </div>

                <div className="detail-section">
                  <h3>Order Items</h3>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Price</th>
                        <th>Quantity</th>
                        <th>Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.OrderItems.map((item) => (
                        <tr key={item.id}>
                          <td>{item.Product.name}</td>
                          <td>৳{parseFloat(item.price).toFixed(2)}</td>
                          <td>{item.quantity}</td>
                          <td>৳{(parseFloat(item.price) * item.quantity).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="detail-total">
                  <span className="total-label">Total Amount:</span>
                  <span className="total-amount">৳{parseFloat(selectedOrder.totalAmount).toFixed(2)}</span>
                </div>
              </div>

              <div style={{ marginTop: '20px', textAlign: 'right' }}>
                <button 
                  className="btn btn-primary"
                  onClick={() => setSelectedOrder(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Return Request Modal */}
        {showReturnModal && (
          <div className="modal-overlay" onClick={() => setShowReturnModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Request Return</h2>
                <button onClick={() => setShowReturnModal(false)} className="close-btn">×</button>
              </div>

              <form onSubmit={handleReturnRequest}>
                <div style={{ padding: '20px' }}>
                  <p style={{ marginBottom: '15px', color: '#6b7280' }}>
                    Please provide a reason for your return request. The company will review and approve/reject your request.
                  </p>
                  
                  <div className="form-group">
                    <label>Return Reason *</label>
                    <textarea
                      value={returnReason}
                      onChange={(e) => setReturnReason(e.target.value)}
                      className="textarea"
                      rows="4"
                      placeholder="e.g., Product damaged, Wrong item received, Not as described..."
                      required
                    />
                  </div>

                  <div style={{ 
                    backgroundColor: '#fef3c7', 
                    padding: '15px', 
                    borderRadius: '5px',
                    marginTop: '15px',
                    fontSize: '14px'
                  }}>
                    <strong>⚠️ Return Policy:</strong>
                    <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
                      <li>Returns are accepted within 4 days of delivery</li>
                      <li>Company approval is required for all returns</li>
                      <li>Stock will be restored upon approval</li>
                    </ul>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', padding: '0 20px 20px' }}>
                  <button 
                    type="submit" 
                    disabled={returnLoading}
                    className="btn btn-primary" 
                    style={{ flex: 1 }}
                  >
                    {returnLoading ? 'Submitting...' : 'Submit Return Request'}
                  </button>
                  <button 
                    type="button"
                    onClick={() => setShowReturnModal(false)} 
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}