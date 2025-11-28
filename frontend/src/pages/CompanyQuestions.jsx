// ==========================================
// FILE: frontend/src/pages/CompanyQuestions.jsx
// CREATE THIS NEW FILE
// ==========================================
import { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import './Dashboard.css';

export default function CompanyQuestions() {
  const [questions, setQuestions] = useState([]);
  const [filter, setFilter] = useState('all'); // all, answered, unanswered
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    try {
      // Get all products from company first
      const productsResponse = await axios.get(`${import.meta.env.VITE_API_URL}/products`);
      const companyProducts = productsResponse.data.products;
      
      // Get questions for all company products
      const allQuestions = [];
      for (const product of companyProducts) {
        const questionsResponse = await axios.get(
          `${import.meta.env.VITE_API_URL}/reviews/questions/product/${product.id}`
        );
        const questionsWithProduct = questionsResponse.data.questions.map(q => ({
          ...q,
          Product: { id: product.id, name: product.name, image: product.image }
        }));
        allQuestions.push(...questionsWithProduct);
      }
      
      setQuestions(allQuestions);
    } catch (error) {
      console.error('Error fetching questions:', error);
    }
  };

  const handleAnswerQuestion = async () => {
    if (!answer.trim()) {
      setMessage({ type: 'error', text: 'Please provide an answer' });
      return;
    }

    setLoading(true);
    try {
      await axios.put(
        `${import.meta.env.VITE_API_URL}/reviews/questions/${selectedQuestion.id}/answer`,
        { answer }
      );
      
      setMessage({ type: 'success', text: 'Answer submitted successfully!' });
      setSelectedQuestion(null);
      setAnswer('');
      fetchQuestions();
    } catch (error) {
      console.error('Error answering question:', error);
      setMessage({ type: 'error', text: 'Failed to submit answer' });
    } finally {
      setLoading(false);
    }
  };

  const filteredQuestions = questions.filter(q => {
    if (filter === 'answered') return q.answer;
    if (filter === 'unanswered') return !q.answer;
    return true;
  });

  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="dashboard-header">
          <h1>❓ Customer Questions</h1>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              className={`btn ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('all')}
            >
              All ({questions.length})
            </button>
            <button
              className={`btn ${filter === 'unanswered' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('unanswered')}
            >
              Unanswered ({questions.filter(q => !q.answer).length})
            </button>
            <button
              className={`btn ${filter === 'answered' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('answered')}
            >
              Answered ({questions.filter(q => q.answer).length})
            </button>
          </div>
        </div>

        {message.text && (
          <div className={message.type === 'error' ? 'error' : 'success'}>
            {message.text}
          </div>
        )}

        {filteredQuestions.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-icon">❓</div>
            <h3>No questions found</h3>
            <p>
              {filter === 'unanswered' 
                ? 'All questions have been answered!'
                : 'No questions yet from customers'}
            </p>
          </div>
        ) : (
          <div className="card">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Question</th>
                  <th>Asked By</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredQuestions.map((question) => (
                  <tr key={question.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {question.Product?.image ? (
                          <img
                            src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${question.Product.image}`}
                            alt={question.Product.name}
                            style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }}
                          />
                        ) : (
                          <div style={{ width: '40px', height: '40px', background: '#e5e7eb', borderRadius: '4px' }} />
                        )}
                        <span style={{ fontSize: '14px' }}>{question.Product?.name}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ maxWidth: '300px' }}>
                        {question.question}
                      </div>
                    </td>
                    <td>{question.askedBy?.name}</td>
                    <td>{new Date(question.createdAt).toLocaleDateString()}</td>
                    <td>
                      {question.answer ? (
                        <span className="badge badge-success">Answered</span>
                      ) : (
                        <span className="badge badge-warning">Pending</span>
                      )}
                    </td>
                    <td>
                      <button
                        onClick={() => {
                          setSelectedQuestion(question);
                          setAnswer(question.answer || '');
                        }}
                        className="btn btn-secondary btn-sm"
                      >
                        {question.answer ? 'View/Edit' : 'Answer'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Answer Modal */}
        {selectedQuestion && (
          <div className="modal-overlay" onClick={() => setSelectedQuestion(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
              <div className="modal-header">
                <h2 className="modal-title">Answer Question</h2>
                <button onClick={() => setSelectedQuestion(null)} className="close-btn">×</button>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                  {selectedQuestion.Product?.image && (
                    <img
                      src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${selectedQuestion.Product.image}`}
                      alt={selectedQuestion.Product.name}
                      style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px' }}
                    />
                  )}
                  <div>
                    <strong>{selectedQuestion.Product?.name}</strong>
                    <p style={{ margin: '5px 0 0 0', fontSize: '13px', color: '#6b7280' }}>
                      Asked by {selectedQuestion.askedBy?.name}
                    </p>
                  </div>
                </div>

                <div style={{ padding: '15px', background: '#f9fafb', borderRadius: '8px', marginBottom: '15px' }}>
                  <strong style={{ color: '#1f2937' }}>Question:</strong>
                  <p style={{ margin: '5px 0 0 0', color: '#374151' }}>{selectedQuestion.question}</p>
                </div>

                {selectedQuestion.answer && (
                  <div style={{ padding: '15px', background: '#f0fdf4', borderRadius: '8px', marginBottom: '15px' }}>
                    <strong style={{ color: '#059669' }}>Current Answer:</strong>
                    <p style={{ margin: '5px 0 0 0', color: '#047857' }}>{selectedQuestion.answer}</p>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Your Answer *</label>
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  className="textarea"
                  placeholder="Type your answer here..."
                  rows="5"
                  disabled={loading}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  onClick={handleAnswerQuestion}
                  className="btn btn-success"
                  style={{ flex: 1 }}
                  disabled={loading || !answer.trim()}
                >
                  {loading ? 'Submitting...' : selectedQuestion.answer ? 'Update Answer' : 'Submit Answer'}
                </button>
                <button
                  onClick={() => setSelectedQuestion(null)}
                  className="btn btn-secondary"
                  disabled={loading}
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