// ==========================================
// FILE: frontend/src/pages/CompanyChat.jsx
// CREATE THIS NEW FILE
// ==========================================
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import './Dashboard.css';

export default function CompanyChat() {
  const [conversations, setConversations] = useState([]);
  const [selectedStorekeeper, setSelectedStorekeeper] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (selectedStorekeeper) {
      fetchMessages(selectedStorekeeper.id);
      const interval = setInterval(() => fetchMessages(selectedStorekeeper.id), 5000);
      return () => clearInterval(interval);
    }
  }, [selectedStorekeeper]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/chat/conversations`
      );
      setConversations(response.data.conversations);
      if (response.data.conversations.length > 0) {
        setSelectedStorekeeper(response.data.conversations[0].storekeeper);
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (storekeeperId) => {
    try {
      // For company, we need to pass storekeeperId as query param
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/chat/conversation/company?storekeeperId=${storekeeperId}`
      );
      setMessages(response.data.messages);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedStorekeeper) return;

    setSending(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/chat/send`, {
        storekeeperId: selectedStorekeeper.id,
        message: newMessage
      });
      
      setNewMessage('');
      fetchMessages(selectedStorekeeper.id);
      fetchConversations(); // Refresh conversation list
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
            <p>Loading chats...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="container">
        <h1>💬 Customer Messages</h1>

        <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '20px', height: '600px' }}>
          {/* Conversations List */}
          <div className="card" style={{ overflowY: 'auto' }}>
            <h3 style={{ padding: '15px', margin: 0, borderBottom: '1px solid #e5e7eb' }}>
              Conversations
            </h3>
            {conversations.length === 0 ? (
              <div className="empty-state" style={{ padding: '40px 20px' }}>
                <div className="empty-icon">💬</div>
                <p>No messages yet</p>
              </div>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.storekeeper.id}
                  onClick={() => setSelectedStorekeeper(conv.storekeeper)}
                  style={{
                    padding: '15px',
                    borderBottom: '1px solid #e5e7eb',
                    cursor: 'pointer',
                    background: selectedStorekeeper?.id === conv.storekeeper.id 
                      ? '#eff6ff' 
                      : 'white',
                    transition: 'background 0.2s'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <div>
                      <strong style={{ color: '#1f2937' }}>
                        {conv.storekeeper.name}
                      </strong>
                      <p style={{ 
                        margin: '5px 0 0 0', 
                        fontSize: '12px', 
                        color: '#6b7280',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {conv.lastMessage || 'No messages'}
                      </p>
                    </div>
                    {conv.unreadCount > 0 && (
                      <span style={{
                        background: '#3b82f6',
                        color: 'white',
                        borderRadius: '50%',
                        width: '24px',
                        height: '24px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}>
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Chat Window */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
            {selectedStorekeeper ? (
              <>
                {/* Chat Header */}
                <div style={{ 
                  padding: '20px', 
                  borderBottom: '1px solid #e5e7eb',
                  background: '#f9fafb'
                }}>
                  <h3 style={{ margin: 0 }}>{selectedStorekeeper.name}</h3>
                  <p style={{ margin: '5px 0 0 0', fontSize: '14px', color: '#6b7280' }}>
                    {selectedStorekeeper.email}
                  </p>
                </div>

                {/* Messages */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
                  {messages.length === 0 ? (
                    <div className="empty-state">
                      <p>No messages yet. Start a conversation!</p>
                    </div>
                  ) : (
                    messages.map((msg, index) => {
                      const isMyMessage = msg.senderRole === 'company';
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
                              {new Date(msg.createdAt).toLocaleString()}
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
              </>
            ) : (
              <div className="empty-state" style={{ flex: 1 }}>
                <div className="empty-icon">💬</div>
                <h3>Select a conversation</h3>
                <p>Choose a customer from the list to start chatting</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}