// ==========================================
// FILE: frontend/src/pages/Chat.jsx
// CREATE THIS NEW FILE
// ==========================================
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import './Dashboard.css';

export default function Chat() {
  const { companyId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [company, setCompany] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchMessages();
    // Auto-refresh every 5 seconds
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [companyId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchMessages = async () => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/chat/conversation/${companyId}`
      );
      setMessages(response.data.messages);
      if (response.data.messages.length > 0) {
        setCompany(response.data.messages[0].Company);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    setSending(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/chat/send`, {
        companyId,
        message: newMessage,
        storekeeperId: user.id
      });
      
      setNewMessage('');
      fetchMessages();
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="container">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading chat...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="container">
        {/* Chat Header */}
        <div className="card" style={{ marginBottom: '20px', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              {company?.logo ? (
                <img
                  src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${company.logo}`}
                  alt={company.companyName}
                  style={{ width: '50px', height: '50px', borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{
                  width: '50px',
                  height: '50px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '24px',
                  fontWeight: 'bold'
                }}>
                  {company?.companyName?.charAt(0) || 'C'}
                </div>
              )}
              <div>
                <h2 style={{ margin: 0 }}>
                  {company?.companyName || 'Company Chat'}
                  {company?.User?.isVerified && (
                    <span style={{ marginLeft: '10px', color: '#10b981' }}>✓</span>
                  )}
                </h2>
                <p style={{ margin: 0, fontSize: '14px', color: '#6b7280' }}>
                  {messages.length} messages
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => navigate(`/companies/${companyId}/products`)}
                className="btn btn-secondary"
              >
                View Products
              </button>
              <button
                onClick={() => navigate('/companies')}
                className="btn btn-secondary"
              >
                Back
              </button>
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="card" style={{ height: '500px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
            {messages.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">💬</div>
                <h3>No messages yet</h3>
                <p>Start a conversation with {company?.companyName}</p>
              </div>
            ) : (
              messages.map((msg, index) => {
                const isMyMessage = msg.senderRole === user.role;
                return (
                  <div
                    key={index}
                    style={{
                      display: 'flex',
                      justifyContent: isMyMessage ? 'flex-end' : 'flex-start',
                      marginBottom: '15px'
                    }}
                  >
                    <div
                      style={{
                        maxWidth: '70%',
                        padding: '12px 16px',
                        borderRadius: '12px',
                        background: isMyMessage 
                          ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                          : '#f3f4f6',
                        color: isMyMessage ? 'white' : '#1f2937'
                      }}
                    >
                      <p style={{ margin: 0, wordWrap: 'break-word' }}>
                        {msg.message}
                      </p>
                      <p style={{
                        margin: '5px 0 0 0',
                        fontSize: '11px',
                        opacity: 0.7,
                        textAlign: 'right'
                      }}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Message Input */}
          <form
            onSubmit={handleSend}
            style={{
              borderTop: '1px solid #e5e7eb',
              padding: '15px',
              display: 'flex',
              gap: '10px'
            }}
          >
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type your message..."
              className="input"
              style={{ flex: 1 }}
              disabled={sending}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={sending || !newMessage.trim()}
            >
              {sending ? 'Sending...' : 'Send'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}