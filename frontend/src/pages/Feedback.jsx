// ==========================================
// FILE: frontend/src/pages/Feedback.jsx
// CREATE THIS FILE (from your document)
// ==========================================
import { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import './Dashboard.css';

export default function Feedback() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  const [formData, setFormData] = useState({
    type: 'feedback',
    subject: '',
    message: ''
  });

  useEffect(() => {
    fetchFeedback();
  }, []);

  const fetchFeedback = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/feedback/my-feedback`);
      setFeedbacks(response.data.feedback);
    } catch (error) {
      console.error('Error fetching feedback:', error);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/feedback`, formData);
      setMessage({ type: 'success', text: 'Feedback submitted successfully!' });
      setFormData({ type: 'feedback', subject: '', message: '' });
      setShowForm(false);
      fetchFeedback();
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to submit feedback' });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const classes = {
      pending: 'badge badge-warning',
      resolved: 'badge badge-success',
      closed: 'badge badge-info'
    };
    return classes[status] || 'badge badge-warning';
  };

  const getTypeIcon = (type) => {
    const icons = {
      feedback: '💬',
      complaint: '⚠️',
      suggestion: '💡'
    };
    return icons[type] || '💬';
  };

  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="dashboard-header">
          <h1>📝 Feedback & Support</h1>
          <button onClick={() => setShowForm(true)} className="btn btn-primary">
            Submit New Feedback
          </button>
        </div>

        {message.text && (
          <div className={message.type === 'error' ? 'error' : 'success'}>
            {message.text}
          </div>
        )}

        {/* Feedback List */}
        <div>
          {feedbacks.length === 0 ? (
            <div className="card empty-state">
              <div className="empty-icon">📝</div>
              <h3>No feedback submitted yet</h3>
              <p>Click "Submit New Feedback" to get started</p>
            </div>
          ) : (
            feedbacks.map((feedback) => (
              <div key={feedback.id} className="feedback-card">
                <div className="feedback-header">
                  <div>
                    <span style={{ fontSize: '24px', marginRight: '10px' }}>
                      {getTypeIcon(feedback.type)}
                    </span>
                    <strong className="feedback-subject">{feedback.subject}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span className={getStatusBadge(feedback.status)}>
                      {feedback.status.toUpperCase()}
                    </span>
                    <span className="feedback-date">
                      {new Date(feedback.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="feedback-message">{feedback.message}</div>
                {feedback.adminResponse && (
                  <div className="admin-response" style={{
                    marginTop: '15px',
                    padding: '15px',
                    background: '#f0fdf4',
                    borderLeft: '4px solid #10b981',
                    borderRadius: '4px'
                  }}>
                    <strong style={{ color: '#065f46' }}>Admin Response:</strong>
                    <p style={{ margin: '5px 0 0 0', color: '#047857' }}>
                      {feedback.adminResponse}
                    </p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Submit Form Modal */}
        {showForm && (
          <div className="modal-overlay" onClick={() => setShowForm(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Submit Feedback</h2>
                <button onClick={() => setShowForm(false)} className="close-btn">×</button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Type *</label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    className="input"
                    required
                  >
                    <option value="feedback">💬 General Feedback</option>
                    <option value="complaint">⚠️ Complaint</option>
                    <option value="suggestion">💡 Suggestion</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Subject *</label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    className="input"
                    placeholder="Brief description..."
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Message *</label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    className="textarea"
                    placeholder="Provide detailed information..."
                    rows="6"
                    required
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                  >
                    {loading ? 'Submitting...' : 'Submit Feedback'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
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