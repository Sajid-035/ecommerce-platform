import { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import './Dashboard.css';

export default function CompanyOrders() {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // Return handling modal
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnAction, setReturnAction] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [returnLoading, setReturnLoading] = useState(false);

  useEffect(() => {
    fetchOrders();
    fetchStats();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/orders/company`);
      setOrders(response.data.orders);
    } catch (error) {
      console.error('Error fetching orders:', error);
      setMessage({ type: 'error', text: 'Failed to load orders' });
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/orders/company/stats`);
      setStats(response.data.stats);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      await axios.put(
        `${import.meta.env.VITE_API_URL}/orders/${orderId}/status`,
        { status: newStatus }
      );
      
      setMessage({ type: 'success', text: 'Order status updated successfully!' });
      fetchOrders();
      fetchStats();
      setSelectedOrder(null);
      
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Failed to update order status' 
      });
    }
  };

  const openReturnModal = (order, action) => {
    setSelectedOrder(order);
    setReturnAction(action);
    setRejectionReason('');
    setShowReturnModal(true);
  };

  const handleReturnDecision = async (e) => {
    e.preventDefault();

    if (returnAction === 'reject' && !rejectionReason.trim()) {
      setMessage({ type: 'error', text: 'Please provide a rejection reason' });
      return;
    }

    setReturnLoading(true);
    try {
      const payload = {
        action: returnAction
      };

      if (returnAction === 'reject') {
        payload.rejectionReason = rejectionReason;
      }

      await axios.put(
        `${import.meta.env.VITE_API_URL}/orders/${selectedOrder.id}/return/handle`,
        payload
      );

      const successMessage = returnAction === 'approve' 
        ? 'Return approved! Stock has been restored to your inventory.'
        : 'Return request rejected.';

      setMessage({ type: 'success', text: successMessage });
      setShowReturnModal(false);
      setSelectedOrder(null);
      fetchOrders();
      fetchStats();
      
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Failed to process return request' 
      });
    } finally {
      setReturnLoading(false);
    }
  };

  const getStatusBadgeClass = (status) => {
    const statusClasses = {
      pending: 'badge badge-warning',
      processing: 'badge badge-info', // ✅ CHANGED from 'accepted' to 'processing'
      shipped: 'badge badge-primary',
      delivered: 'badge badge-success',
      cancelled: 'badge badge-danger',
      returned: 'badge badge-secondary'
    };
    return statusClasses[status] || 'badge';
  };

  // ✅ UPDATED: Removed 'accepted', changed flow to: pending → processing → shipped → delivered
  const getNextStatus = (currentStatus) => {
    const statusFlow = {
      pending: 'processing',
      processing: 'shipped',
      shipped: 'delivered',
      delivered: null
    };
    return statusFlow[currentStatus];
  };

  // ✅ UPDATED: Changed labels
  const getNextStatusLabel = (currentStatus) => {
    const labels = {
      pending: 'Start Processing',
      processing: 'Mark as Shipped',
      shipped: 'Mark as Delivered',
      delivered: 'Completed'
    };
    return labels[currentStatus];
  };

  const filteredOrders = filterStatus === 'all' 
    ? orders 
    : filterStatus === 'return-requests'
    ? orders.filter(order => order.returnStatus === 'requested')
    : orders.filter(order => order.status === filterStatus);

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

  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="dashboard-header">
          <h1>Order Management</h1>
        </div>

        {message.text && (
          <div className={message.type === 'error' ? 'error' : 'success'}>
            {message.text}
          </div>
        )}

        {/* Statistics Cards */}
        {stats && (
          <div className="stats-grid">
            <div className="stat-card-modern">
              <div className="stat-icon">📦</div>
              <div className="stat-content">
                <h3>{stats.totalOrders}</h3>
                <p>Total Orders</p>
              </div>
            </div>

            <div className="stat-card-modern">
              <div className="stat-icon">⏳</div>
              <div className="stat-content">
                <h3>{stats.pendingOrders}</h3>
                <p>Pending Orders</p>
              </div>
            </div>

            <div className="stat-card-modern">
              <div className="stat-icon">⚙️</div>
              <div className="stat-content">
                <h3>{stats.processingOrders}</h3>
                <p>Processing</p>
              </div>
            </div>

            <div className="stat-card-modern">
              <div className="stat-icon">🚚</div>
              <div className="stat-content">
                <h3>{stats.shippedOrders}</h3>
                <p>Shipped</p>
              </div>
            </div>

            <div className="stat-card-modern">
              <div className="stat-icon">✅</div>
              <div className="stat-content">
                <h3>{stats.deliveredOrders}</h3>
                <p>Delivered</p>
              </div>
            </div>

            {stats.pendingReturns > 0 && (
              <div className="stat-card-modern" style={{ backgroundColor: '#fef3c7' }}>
                <div className="stat-icon">🔄</div>
                <div className="stat-content">
                  <h3>{stats.pendingReturns}</h3>
                  <p>Pending Returns</p>
                </div>
              </div>
            )}

            <div className="stat-card-modern revenue">
              <div className="stat-icon">💰</div>
              <div className="stat-content">
                <h3>৳{stats.totalRevenue.toFixed(2)}</h3>
                <p>Total Revenue</p>
              </div>
            </div>
          </div>
        )}

        {/* Filter Tabs - ✅ UPDATED */}
        <div className="filter-tabs">
          <button 
            className={filterStatus === 'all' ? 'tab active' : 'tab'}
            onClick={() => setFilterStatus('all')}
          >
            All Orders
          </button>
          <button 
            className={filterStatus === 'pending' ? 'tab active' : 'tab'}
            onClick={() => setFilterStatus('pending')}
          >
            Pending
          </button>
          <button 
            className={filterStatus === 'processing' ? 'tab active' : 'tab'}
            onClick={() => setFilterStatus('processing')}
          >
            Processing
          </button>
          <button 
            className={filterStatus === 'shipped' ? 'tab active' : 'tab'}
            onClick={() => setFilterStatus('shipped')}
          >
            Shipped
          </button>
          <button 
            className={filterStatus === 'delivered' ? 'tab active' : 'tab'}
            onClick={() => setFilterStatus('delivered')}
          >
            Delivered
          </button>
          <button 
            className={filterStatus === 'return-requests' ? 'tab active' : 'tab'}
            onClick={() => setFilterStatus('return-requests')}
            style={{ backgroundColor: stats?.pendingReturns > 0 ? '#fef3c7' : '' }}
          >
            Return Requests {stats?.pendingReturns > 0 && `(${stats.pendingReturns})`}
          </button>
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-icon">📋</div>
            <h3>No {filterStatus !== 'all' ? filterStatus : ''} orders</h3>
            <p>Orders will appear here when customers place them.</p>
          </div>
        ) : (
          <div className="card">
            <table className="table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <span className="order-id-short">
                        #{order.id.slice(0, 8)}
                      </span>
                    </td>
                    <td>
                      <div className="customer-info">
                        <strong>{order.storekeeper.name}</strong>
                        <small>{order.storekeeper.email}</small>
                      </div>
                    </td>
                    <td>
                      {new Date(order.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </td>
                    <td>
                      {order.OrderItems.length} item{order.OrderItems.length > 1 ? 's' : ''}
                    </td>
                    <td>
                      <strong className="order-amount">
                        ৳{parseFloat(order.totalAmount).toFixed(2)}
                      </strong>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        <span className={getStatusBadgeClass(order.status)}>
                          {order.status.toUpperCase()}
                        </span>
                        {order.returnStatus === 'requested' && (
                          <span className="badge badge-warning">
                            🔄 Return Requested
                          </span>
                        )}
                        {order.returnStatus === 'approved' && (
                          <span className="badge badge-success">
                            ✅ Return Approved
                          </span>
                        )}
                        {order.returnStatus === 'rejected' && (
                          <span className="badge badge-danger">
                            ❌ Return Rejected
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="btn btn-secondary btn-sm"
                        >
                          View
                        </button>

                        {getNextStatus(order.status) && !order.returnStatus && (
                          <button
                            onClick={() => updateOrderStatus(order.id, getNextStatus(order.status))}
                            className="btn btn-primary btn-sm"
                          >
                            {getNextStatusLabel(order.status)}
                          </button>
                        )}

                        {order.status === 'pending' && !order.returnStatus && (
                          <button
                            onClick={() => {
                              if (confirm('Are you sure you want to cancel this order?')) {
                                updateOrderStatus(order.id, 'cancelled');
                              }
                            }}
                            className="btn btn-danger btn-sm"
                          >
                            Cancel
                          </button>
                        )}

                        {order.returnStatus === 'requested' && (
                          <>
                            <button
                              onClick={() => openReturnModal(order, 'approve')}
                              className="btn btn-success btn-sm"
                            >
                              Approve Return
                            </button>
                            <button
                              onClick={() => openReturnModal(order, 'reject')}
                              className="btn btn-danger btn-sm"
                            >
                              Reject Return
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Order Details Modal */}
        {selectedOrder && !showReturnModal && (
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
                  <span className="detail-label">Customer:</span>
                  <span className="detail-value">
                    {selectedOrder.storekeeper.name}
                    <br />
                    <small style={{ color: '#6b7280' }}>{selectedOrder.storekeeper.email}</small>
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Status:</span>
                  <span className={getStatusBadgeClass(selectedOrder.status)}>
                    {selectedOrder.status.toUpperCase()}
                  </span>
                </div>

                {selectedOrder.returnStatus && (
                  <>
                    <div className="detail-row">
                      <span className="detail-label">Return Status:</span>
                      <span className={
                        selectedOrder.returnStatus === 'requested' ? 'badge badge-warning' :
                        selectedOrder.returnStatus === 'approved' ? 'badge badge-success' :
                        'badge badge-danger'
                      }>
                        {selectedOrder.returnStatus.toUpperCase()}
                      </span>
                    </div>
                    {selectedOrder.returnReason && (
                      <div className="detail-row">
                        <span className="detail-label">Return Reason:</span>
                        <span className="detail-value">{selectedOrder.returnReason}</span>
                      </div>
                    )}
                    {selectedOrder.returnRejectionReason && (
                      <div className="detail-row">
                        <span className="detail-label">Rejection Reason:</span>
                        <span className="detail-value">{selectedOrder.returnRejectionReason}</span>
                      </div>
                    )}
                  </>
                )}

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

                {getNextStatus(selectedOrder.status) && !selectedOrder.returnStatus && (
                  <div className="modal-actions">
                    <button
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      onClick={() => updateOrderStatus(selectedOrder.id, getNextStatus(selectedOrder.status))}
                    >
                      {getNextStatusLabel(selectedOrder.status)}
                    </button>
                    {selectedOrder.status === 'pending' && (
                      <button
                        className="btn btn-danger"
                        onClick={() => {
                          if (confirm('Are you sure you want to cancel this order?')) {
                            updateOrderStatus(selectedOrder.id, 'cancelled');
                          }
                        }}
                      >
                        Cancel Order
                      </button>
                    )}
                  </div>
                )}

                {selectedOrder.returnStatus === 'requested' && (
                  <div className="modal-actions" style={{ marginTop: '20px' }}>
                    <button
                      className="btn btn-success"
                      style={{ flex: 1 }}
                      onClick={() => openReturnModal(selectedOrder, 'approve')}
                    >
                      Approve Return
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => openReturnModal(selectedOrder, 'reject')}
                    >
                      Reject Return
                    </button>
                  </div>
                )}
              </div>

              <div style={{ marginTop: '20px', textAlign: 'right' }}>
                <button 
                  className="btn btn-secondary"
                  onClick={() => setSelectedOrder(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Return Decision Modal */}
        {showReturnModal && (
          <div className="modal-overlay" onClick={() => setShowReturnModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">
                  {returnAction === 'approve' ? 'Approve Return Request' : 'Reject Return Request'}
                </h2>
                <button onClick={() => setShowReturnModal(false)} className="close-btn">×</button>
              </div>

              <form onSubmit={handleReturnDecision}>
                <div style={{ padding: '20px' }}>
                  <div style={{ 
                    backgroundColor: '#f3f4f6', 
                    padding: '15px', 
                    borderRadius: '5px',
                    marginBottom: '20px'
                  }}>
                    <p style={{ margin: '0 0 10px 0', fontWeight: 'bold' }}>
                      Customer Return Reason:
                    </p>
                    <p style={{ margin: 0, color: '#374151' }}>
                      {selectedOrder?.returnReason}
                    </p>
                  </div>

                  {returnAction === 'approve' ? (
                    <div style={{ 
                      backgroundColor: '#d1fae5', 
                      padding: '15px', 
                      borderRadius: '5px',
                      marginBottom: '15px'
                    }}>
                      <strong>✅ Approving this return will:</strong>
                      <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
                        <li>Change order status to "returned"</li>
                        <li>Restore stock to your inventory</li>
                        <li>Update your revenue statistics</li>
                      </ul>
                    </div>
                  ) : (
                    <>
                      <div className="form-group">
                        <label>Rejection Reason *</label>
                        <textarea
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          className="textarea"
                          rows="4"
                          placeholder="e.g., Return period expired, Product condition not acceptable..."
                          required
                        />
                      </div>
                      <div style={{ 
                        backgroundColor: '#fee2e2', 
                        padding: '15px', 
                        borderRadius: '5px',
                        fontSize: '14px'
                      }}>
                        <strong>❌ Rejecting this return will:</strong>
                        <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
                          <li>Keep the order status as "delivered"</li>
                          <li>No stock changes will be made</li>
                          <li>Customer will be notified with your reason</li>
                        </ul>
                      </div>
                    </>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '10px', padding: '0 20px 20px' }}>
                  <button 
                    type="submit" 
                    disabled={returnLoading}
                    className={returnAction === 'approve' ? 'btn btn-success' : 'btn btn-danger'}
                    style={{ flex: 1 }}
                  >
                    {returnLoading ? 'Processing...' : returnAction === 'approve' ? 'Approve Return' : 'Reject Return'}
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