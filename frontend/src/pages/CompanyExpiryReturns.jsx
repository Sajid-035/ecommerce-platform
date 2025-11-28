// ==========================================
// FILE: frontend/src/pages/CompanyExpiryReturns.jsx
// NEW FILE - For managing expired product returns
// ==========================================
import { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import './Dashboard.css';

export default function CompanyExpiryReturns() {
  const [returnRequests, setReturnRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [selectedRequest, setSelectedRequest] = useState(null);
  
  // Return handling modal
  const [showHandleModal, setShowHandleModal] = useState(false);
  const [handleAction, setHandleAction] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [handleLoading, setHandleLoading] = useState(false);

  useEffect(() => {
    fetchReturnRequests();
  }, []);

  const fetchReturnRequests = async () => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/companies/expiry-returns`
      );
      setReturnRequests(response.data.returnRequests || []);
    } catch (error) {
      console.error('Error fetching return requests:', error);
      setMessage({ type: 'error', text: 'Failed to load return requests' });
    } finally {
      setLoading(false);
    }
  };

  const openHandleModal = (request, action) => {
    setSelectedRequest(request);
    setHandleAction(action);
    setRejectionReason('');
    setShowHandleModal(true);
  };

  const handleReturnDecision = async (e) => {
    e.preventDefault();

    if (handleAction === 'reject' && !rejectionReason.trim()) {
      setMessage({ type: 'error', text: 'Please provide a rejection reason' });
      return;
    }

    setHandleLoading(true);
    try {
      const payload = {
        action: handleAction
      };

      if (handleAction === 'reject') {
        payload.rejectionReason = rejectionReason;
      }

      await axios.put(
        `${import.meta.env.VITE_API_URL}/companies/expiry-returns/${selectedRequest.id}/handle`,
        payload
      );

      const successMessage = handleAction === 'approve' 
        ? 'Return approved! Stock has been restored to your inventory.'
        : 'Return request rejected.';

      setMessage({ type: 'success', text: successMessage });
      setShowHandleModal(false);
      setSelectedRequest(null);
      fetchReturnRequests();
      
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Failed to process return request' 
      });
    } finally {
      setHandleLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      requested: <span className="badge badge-warning">🔄 Pending Review</span>,
      approved: <span className="badge badge-success">✅ Approved</span>,
      rejected: <span className="badge badge-danger">❌ Rejected</span>
    };
    return badges[status] || badges.requested;
  };

  const getExpiryInfo = (expiryDate) => {
    if (!expiryDate) return { text: 'No expiry date', color: '#6b7280' };
    
    const expiry = new Date(expiryDate);
    const today = new Date();
    const daysUntilExpiry = Math.floor((expiry - today) / (1000 * 60 * 60 * 24));

    if (daysUntilExpiry < 0) {
      return { 
        text: `Expired ${Math.abs(daysUntilExpiry)} days ago`, 
        color: '#991b1b',
        icon: '❌'
      };
    } else if (daysUntilExpiry <= 7) {
      return { 
        text: `Expires in ${daysUntilExpiry} days`, 
        color: '#991b1b',
        icon: '⚠️'
      };
    } else {
      return { 
        text: `Expires in ${daysUntilExpiry} days`, 
        color: '#92400e',
        icon: '⏰'
      };
    }
  };

  const filteredRequests = filterStatus === 'all' 
    ? returnRequests 
    : returnRequests.filter(req => req.expiryReturnStatus === filterStatus);

  const stats = {
    total: returnRequests.length,
    pending: returnRequests.filter(r => r.expiryReturnStatus === 'requested').length,
    approved: returnRequests.filter(r => r.expiryReturnStatus === 'approved').length,
    rejected: returnRequests.filter(r => r.expiryReturnStatus === 'rejected').length
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="container">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading return requests...</p>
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
          <h1>⏰ Expiry Return Requests</h1>
        </div>

        {message.text && (
          <div className={message.type === 'error' ? 'error' : 'success'}>
            {message.text}
          </div>
        )}

        {/* Statistics Cards */}
        <div className="stats-grid">
          <div className="stat-card-modern">
            <div className="stat-icon">📦</div>
            <div className="stat-content">
              <h3>{stats.total}</h3>
              <p>Total Requests</p>
            </div>
          </div>

          <div className="stat-card-modern" style={{ backgroundColor: '#fef3c7' }}>
            <div className="stat-icon">⏳</div>
            <div className="stat-content">
              <h3>{stats.pending}</h3>
              <p>Pending Review</p>
            </div>
          </div>

          <div className="stat-card-modern" style={{ backgroundColor: '#d1fae5' }}>
            <div className="stat-icon">✅</div>
            <div className="stat-content">
              <h3>{stats.approved}</h3>
              <p>Approved</p>
            </div>
          </div>

          <div className="stat-card-modern" style={{ backgroundColor: '#fee2e2' }}>
            <div className="stat-icon">❌</div>
            <div className="stat-content">
              <h3>{stats.rejected}</h3>
              <p>Rejected</p>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="filter-tabs">
          <button 
            className={filterStatus === 'all' ? 'tab active' : 'tab'}
            onClick={() => setFilterStatus('all')}
          >
            All Requests
          </button>
          <button 
            className={filterStatus === 'requested' ? 'tab active' : 'tab'}
            onClick={() => setFilterStatus('requested')}
            style={{ backgroundColor: stats.pending > 0 ? '#fef3c7' : '' }}
          >
            Pending {stats.pending > 0 && `(${stats.pending})`}
          </button>
          <button 
            className={filterStatus === 'approved' ? 'tab active' : 'tab'}
            onClick={() => setFilterStatus('approved')}
          >
            Approved
          </button>
          <button 
            className={filterStatus === 'rejected' ? 'tab active' : 'tab'}
            onClick={() => setFilterStatus('rejected')}
          >
            Rejected
          </button>
        </div>

        {/* Return Requests Table */}
        {filteredRequests.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-icon">✅</div>
            <h3>No {filterStatus !== 'all' ? filterStatus : ''} return requests</h3>
            <p>
              {filterStatus === 'requested' 
                ? 'All return requests have been processed' 
                : 'Expired product return requests will appear here'}
            </p>
          </div>
        ) : (
          <div className="card">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Storekeeper</th>
                  <th>Stock Quantity</th>
                  <th>Expiry Date</th>
                  <th>Return Reason</th>
                  <th>Requested Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((request) => {
                  const expiryInfo = getExpiryInfo(request.Product?.expiryDate);
                  return (
                    <tr key={request.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          {request.Product?.image ? (
                            <img
                              src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${request.Product.image}`}
                              alt={request.Product.name}
                              style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }}
                            />
                          ) : (
                            <div style={{ width: '40px', height: '40px', background: '#e5e7eb', borderRadius: '4px' }} />
                          )}
                          <div>
                            <strong>{request.Product?.name}</strong>
                            <div style={{ fontSize: '12px', color: '#6b7280' }}>
                              ৳{parseFloat(request.Product?.price || 0).toFixed(2)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="customer-info">
                          <strong>{request.storekeeper?.name}</strong>
                          <small>{request.storekeeper?.email}</small>
                        </div>
                      </td>
                      <td>
                        <strong style={{ fontSize: '16px' }}>{request.currentStock}</strong> units
                      </td>
                      <td>
                        <div style={{ color: expiryInfo.color }}>
                          {expiryInfo.icon} {expiryInfo.text}
                        </div>
                        <div style={{ fontSize: '12px', color: '#6b7280' }}>
                          {request.Product?.expiryDate 
                            ? new Date(request.Product.expiryDate).toLocaleDateString()
                            : 'N/A'
                          }
                        </div>
                      </td>
                      <td style={{ maxWidth: '200px' }}>
                        <div style={{ 
                          fontSize: '13px', 
                          lineHeight: '1.4',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical'
                        }}>
                          {request.expiryReturnReason}
                        </div>
                      </td>
                      <td>
                        {new Date(request.expiryReturnRequestedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </td>
                      <td>
                        {getStatusBadge(request.expiryReturnStatus)}
                        {request.expiryReturnStatus === 'rejected' && request.expiryReturnRejectionReason && (
                          <div style={{ fontSize: '12px', color: '#991b1b', marginTop: '5px' }}>
                            {request.expiryReturnRejectionReason}
                          </div>
                        )}
                      </td>
                      <td>
                        {request.expiryReturnStatus === 'requested' ? (
                          <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                            <button
                              onClick={() => openHandleModal(request, 'approve')}
                              className="btn btn-success btn-sm"
                            >
                              ✅ Approve
                            </button>
                            <button
                              onClick={() => openHandleModal(request, 'reject')}
                              className="btn btn-danger btn-sm"
                            >
                              ❌ Reject
                            </button>
                          </div>
                        ) : (
                          <span style={{ color: '#6b7280', fontSize: '13px' }}>
                            {request.expiryReturnStatus === 'approved' ? 'Completed' : 'Rejected'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Handle Return Modal */}
        {showHandleModal && selectedRequest && (
          <div className="modal-overlay" onClick={() => setShowHandleModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">
                  {handleAction === 'approve' ? '✅ Approve Return Request' : '❌ Reject Return Request'}
                </h2>
                <button onClick={() => setShowHandleModal(false)} className="close-btn">×</button>
              </div>

              <form onSubmit={handleReturnDecision}>
                <div style={{ padding: '20px' }}>
                  <div style={{ 
                    backgroundColor: '#f3f4f6', 
                    padding: '15px', 
                    borderRadius: '5px',
                    marginBottom: '20px'
                  }}>
                    <p style={{ margin: '0 0 5px 0', fontWeight: 'bold' }}>
                      Product: {selectedRequest.Product?.name}
                    </p>
                    <p style={{ margin: '0 0 5px 0', color: '#374151' }}>
                      Storekeeper: {selectedRequest.storekeeper?.name}
                    </p>
                    <p style={{ margin: '0 0 5px 0', color: '#374151' }}>
                      Stock Quantity: <strong>{selectedRequest.currentStock}</strong> units
                    </p>
                    <p style={{ margin: '0 0 10px 0', fontWeight: 'bold' }}>
                      Return Reason:
                    </p>
                    <p style={{ margin: 0, color: '#374151' }}>
                      {selectedRequest.expiryReturnReason}
                    </p>
                  </div>

                  {handleAction === 'approve' ? (
                    <div style={{ 
                      backgroundColor: '#d1fae5', 
                      padding: '15px', 
                      borderRadius: '5px',
                      marginBottom: '15px'
                    }}>
                      <strong>✅ Approving this return will:</strong>
                      <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
                        <li>Restore <strong>{selectedRequest.currentStock}</strong> units to your company inventory</li>
                        <li>Remove the product from storekeeper's inventory</li>
                        <li>Mark the return as completed</li>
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
                          placeholder="e.g., Product still usable, Improper storage by storekeeper..."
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
                          <li>Keep the product in storekeeper's inventory</li>
                          <li>No stock changes will be made</li>
                          <li>Storekeeper will be notified with your reason</li>
                        </ul>
                      </div>
                    </>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '10px', padding: '0 20px 20px' }}>
                  <button 
                    type="submit" 
                    disabled={handleLoading}
                    className={handleAction === 'approve' ? 'btn btn-success' : 'btn btn-danger'}
                    style={{ flex: 1 }}
                  >
                    {handleLoading ? 'Processing...' : handleAction === 'approve' ? 'Approve Return' : 'Reject Return'}
                  </button>
                  <button 
                    type="button"
                    onClick={() => setShowHandleModal(false)} 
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