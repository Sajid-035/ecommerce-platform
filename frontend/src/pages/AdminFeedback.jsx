import { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import './Dashboard.css';

export default function AdminFeedback() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [filter, setFilter] = useState({ status: 'all', type: 'all' });
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    const delay = setTimeout(fetchFeedback, 300);
    return () => clearTimeout(delay);
  }, [filter]);


  const fetchFeedback = async () => {
    try {
      const params = new URLSearchParams();
      if (filter.status !== 'all') params.append('status', filter.status);
      if (filter.type !== 'all') params.append('type', filter.type);

      const response = await axios.get(`${import.meta.env.VITE_API_URL}/feedback/all?${params}`);
      setFeedbacks(response.data.feedback);
    } catch (error) {
      console.error('Error fetching feedback:', error);
    }
  };

  const handleUpdateStatus = async (id, status, adminResponse) => {
    setLoading(true);
    try {
      await axios.put(`${import.meta.env.VITE_API_URL}/feedback/${id}`, {
        status,
        adminResponse
      });
      setMessage({ type: 'success', text: 'Feedback updated successfully!' });
      fetchFeedback();
      setSelectedFeedback(null);
      setResponse('');
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to update feedback' });
    } finally {
      setLoading(false);
    }
  };

  const getTypeIcon = (type) => {
    const icons = { feedback: '💬', complaint: '⚠️', suggestion: '💡' };
    return icons[type] || '💬';
  };

  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="dashboard-header">
          <h1>📝 Manage Feedback</h1>
          <div style={{ display: 'flex', gap: '10px' }}>
            <select 
              value={filter.status} 
              onChange={(e) => setFilter({...filter, status: e.target.value})}
              className="input"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            <select 
              value={filter.type} 
              onChange={(e) => setFilter({...filter, type: e.target.value})}
              className="input"
            >
              <option value="all">All Types</option>
              <option value="feedback">Feedback</option>
              <option value="complaint">Complaints</option>
              <option value="suggestion">Suggestions</option>
            </select>
          </div>
        </div>

        {message.text && (
          <div className={message.type === 'error' ? 'error' : 'success'}>
            {message.text}
          </div>
        )}

        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Subject</th>
                <th>User</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {feedbacks.map((feedback) => (
                <tr key={feedback.id}>
                  <td>{getTypeIcon(feedback.type)}</td>
                  <td><strong>{feedback.subject}</strong></td>
                  <td>
                    {feedback.User.name}
                    <br />
                    <small style={{ color: '#6b7280' }}>
                      {feedback.User.role}
                    </small>
                  </td>
                  <td>{new Date(feedback.createdAt).toLocaleDateString()}</td>
                  <td>
                    <span className={`badge badge-${
                      feedback.status === 'pending' ? 'warning' : 
                      feedback.status === 'resolved' ? 'success' : 'info'
                    }`}>
                      {feedback.status.toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <button
                      onClick={() => setSelectedFeedback(feedback)}
                      className="btn btn-secondary btn-sm"
                    >
                      View & Respond
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Response Modal */}
        {selectedFeedback && (
          <div className="modal-overlay" onClick={() => setSelectedFeedback(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Feedback Details</h2>
                <button onClick={() => setSelectedFeedback(null)} className="close-btn">×</button>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <p><strong>From:</strong> {selectedFeedback.User.name} ({selectedFeedback.User.email})</p>
                <p><strong>Type:</strong> {getTypeIcon(selectedFeedback.type)} {selectedFeedback.type}</p>
                <p><strong>Subject:</strong> {selectedFeedback.subject}</p>
                <p><strong>Date:</strong> {new Date(selectedFeedback.createdAt).toLocaleString()}</p>
                <div style={{ marginTop: '15px', padding: '15px', background: '#f9fafb', borderRadius: '8px' }}>
                  <strong>Message:</strong>
                  <p style={{ marginTop: '10px' }}>{selectedFeedback.message}</p>
                </div>
              </div>

              <div className="form-group">
                <label>Admin Response</label>
                <textarea
                  value={response || selectedFeedback.adminResponse || ''}
                  onChange={(e) => setResponse(e.target.value)}
                  className="textarea"
                  placeholder="Write your response..."
                  rows="4"
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  onClick={() => handleUpdateStatus(selectedFeedback.id, 'resolved', response)}
                  className="btn btn-success"
                  disabled={loading}
                >
                  Mark as Resolved
                </button>
                <button
                  onClick={() => handleUpdateStatus(selectedFeedback.id, 'closed', response)}
                  className="btn btn-secondary"
                  disabled={loading}
                >
                  Close
                </button>
                <button
                  onClick={() => setSelectedFeedback(null)}
                  className="btn btn-danger"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}