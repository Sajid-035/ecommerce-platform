// ==========================================
// FILE: frontend/src/pages/CompanyReviews.jsx
// CREATE THIS NEW FILE
// ==========================================
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import './Dashboard.css';

export default function CompanyReviews() {
  const [reviews, setReviews] = useState([]);
  const [filter, setFilter] = useState({
    rating: 'all', // all, 5, 4, 3, 2, 1
    withImages: false,
    productId: 'all'
  });
  const [products, setProducts] = useState([]);
  const [selectedReview, setSelectedReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    if (products.length > 0) {
      fetchReviews();
    }
  }, [products, filter]);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/products`);
      setProducts(response.data.products);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const allReviews = [];
      
      for (const product of products) {
        const params = new URLSearchParams();
        if (filter.rating !== 'all') params.append('rating', filter.rating);
        if (filter.withImages) params.append('withImages', 'true');
        
        const response = await axios.get(
          `${import.meta.env.VITE_API_URL}/reviews/product/${product.id}?${params}`
        );
        
        const reviewsWithProduct = response.data.reviews.map(r => ({
          ...r,
          Product: { id: product.id, name: product.name, image: product.image }
        }));
        
        allReviews.push(...reviewsWithProduct);
      }
      
      // Filter by product if needed
      let filtered = allReviews;
      if (filter.productId !== 'all') {
        filtered = allReviews.filter(r => r.Product.id === filter.productId);
      }
      
      // Sort by date, newest first
      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      
      setReviews(filtered);
    } catch (error) {
      console.error('Error fetching reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStarDisplay = (rating) => {
    return '⭐'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  const handleReplyToReview = async () => {
    if (!replyText.trim()) {
      alert('Please enter a reply');
      return;
    }

    setReplyLoading(true);
    try {
      await axios.put(
        `${import.meta.env.VITE_API_URL}/reviews/${selectedReview.id}/reply`,
        { companyReply: replyText }
      );
      
      alert('Reply submitted successfully!');
      setReplyText('');
      setSelectedReview(null);
      fetchReviews(); // Refresh reviews
    } catch (error) {
      console.error('Reply error:', error);
      alert('Failed to submit reply');
    } finally {
      setReplyLoading(false);
    }
  };

  const getRatingStats = () => {
    const total = reviews.length;
    const avgRating = total > 0 
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1)
      : '0.0';
    
    const distribution = {
      5: reviews.filter(r => r.rating === 5).length,
      4: reviews.filter(r => r.rating === 4).length,
      3: reviews.filter(r => r.rating === 3).length,
      2: reviews.filter(r => r.rating === 2).length,
      1: reviews.filter(r => r.rating === 1).length
    };
    
    const withImages = reviews.filter(r => r.images && r.images.length > 0).length;
    const verifiedPurchases = reviews.filter(r => r.isVerifiedPurchase).length;
    
    return { total, avgRating, distribution, withImages, verifiedPurchases };
  };

  const stats = getRatingStats();

  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="dashboard-header">
          <h1>⭐ Product Reviews</h1>
          <button 
            onClick={() => navigate('/company')}
            className="btn btn-secondary"
          >
            Back to Products
          </button>
        </div>

        {/* Statistics Cards */}
        <div className="stats-grid" style={{ marginBottom: '30px' }}>
          <div className="stat-card-modern">
            <div className="stat-icon">⭐</div>
            <div className="stat-content">
              <h3>{stats.avgRating}</h3>
              <p>Average Rating</p>
            </div>
          </div>
          
          <div className="stat-card-modern">
            <div className="stat-icon">📝</div>
            <div className="stat-content">
              <h3>{stats.total}</h3>
              <p>Total Reviews</p>
            </div>
          </div>
          
          <div className="stat-card-modern">
            <div className="stat-icon">📷</div>
            <div className="stat-content">
              <h3>{stats.withImages}</h3>
              <p>With Images</p>
            </div>
          </div>
          
          <div className="stat-card-modern">
            <div className="stat-icon">✓</div>
            <div className="stat-content">
              <h3>{stats.verifiedPurchases}</h3>
              <p>Verified Purchases</p>
            </div>
          </div>
        </div>

        {/* Rating Distribution */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <h3 style={{ marginBottom: '15px' }}>Rating Distribution</h3>
          {[5, 4, 3, 2, 1].map(rating => {
            const count = stats.distribution[rating];
            const percentage = stats.total > 0 ? (count / stats.total * 100).toFixed(1) : 0;
            return (
              <div key={rating} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <span style={{ width: '60px', fontSize: '14px' }}>
                  {rating} ⭐
                </span>
                <div style={{ 
                  flex: 1, 
                  height: '24px', 
                  background: '#e5e7eb', 
                  borderRadius: '12px',
                  overflow: 'hidden',
                  position: 'relative'
                }}>
                  <div style={{
                    width: `${percentage}%`,
                    height: '100%',
                    background: rating >= 4 ? '#10b981' : rating >= 3 ? '#f59e0b' : '#ef4444',
                    transition: 'width 0.3s'
                  }}></div>
                </div>
                <span style={{ width: '80px', fontSize: '14px', color: '#6b7280' }}>
                  {count} ({percentage}%)
                </span>
              </div>
            );
          })}
        </div>

        {/* Filters */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ flex: '1', minWidth: '200px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: '500' }}>
                Filter by Product
              </label>
              <select
                value={filter.productId}
                onChange={(e) => setFilter({ ...filter, productId: e.target.value })}
                className="input"
              >
                <option value="all">All Products</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div style={{ flex: '1', minWidth: '150px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: '500' }}>
                Filter by Rating
              </label>
              <select
                value={filter.rating}
                onChange={(e) => setFilter({ ...filter, rating: e.target.value })}
                className="input"
              >
                <option value="all">All Ratings</option>
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
                <option value="2">2 Stars</option>
                <option value="1">1 Star</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer', paddingTop: '20px' }}>
                <input
                  type="checkbox"
                  checked={filter.withImages}
                  onChange={(e) => setFilter({ ...filter, withImages: e.target.checked })}
                />
                <span style={{ fontSize: '14px' }}>With Images Only</span>
              </label>
            </div>

            <button
              onClick={() => setFilter({ rating: 'all', withImages: false, productId: 'all' })}
              className="btn btn-secondary"
              style={{ marginTop: '20px' }}
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Reviews List */}
        <div className="card">
          <h3 style={{ marginBottom: '20px' }}>
            Reviews ({reviews.length})
          </h3>

          {loading ? (
            <div className="loading-container">
              <div className="loading-spinner"></div>
              <p>Loading reviews...</p>
            </div>
          ) : reviews.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">⭐</div>
              <h3>No reviews found</h3>
              <p>
                {filter.productId !== 'all' || filter.rating !== 'all' || filter.withImages
                  ? 'Try adjusting your filters'
                  : 'Your products haven\'t received any reviews yet'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {reviews.map((review) => (
                <div 
                  key={review.id} 
                  className="review-card"
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    padding: '20px',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    ':hover': {
                      boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                    }
                  }}
                  onClick={() => setSelectedReview(review)}
                >
                  {/* Review Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                    <div style={{ display: 'flex', gap: '15px', alignItems: 'start' }}>
                      {/* Product Image */}
                      <div>
                        {review.Product?.image ? (
                          <img
                            src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${review.Product.image}`}
                            alt={review.Product.name}
                            style={{ 
                              width: '60px', 
                              height: '60px', 
                              objectFit: 'cover', 
                              borderRadius: '8px',
                              border: '1px solid #e5e7eb'
                            }}
                          />
                        ) : (
                          <div style={{ 
                            width: '60px', 
                            height: '60px', 
                            background: '#e5e7eb', 
                            borderRadius: '8px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '12px',
                            color: '#6b7280'
                          }}>
                            No Image
                          </div>
                        )}
                      </div>

                      {/* Review Info */}
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '5px' }}>
                          <strong style={{ fontSize: '16px', color: '#1f2937' }}>
                            {review.User?.name}
                          </strong>
                          {review.isVerifiedPurchase && (
                            <span style={{
                              background: '#d1fae5',
                              color: '#065f46',
                              padding: '2px 8px',
                              borderRadius: '12px',
                              fontSize: '11px',
                              fontWeight: '600'
                            }}>
                              ✓ Verified Purchase
                            </span>
                          )}
                        </div>
                        
                        <div style={{ fontSize: '18px', marginBottom: '5px' }}>
                          {getStarDisplay(review.rating)}
                        </div>
                        
                        <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '5px' }}>
                          Product: <strong>{review.Product?.name}</strong>
                        </div>
                        
                        <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                          {new Date(review.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Review Content */}
                  {review.comment && (
                    <p style={{ 
                      color: '#374151', 
                      lineHeight: '1.6',
                      marginBottom: '15px',
                      fontSize: '14px'
                    }}>
                      {review.comment}
                    </p>
                  )}

                  {/* Review Images */}
                  {review.images && review.images.length > 0 && (
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      {review.images.slice(0, 4).map((img, idx) => (
                        <img
                          key={idx}
                          src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${img}`}
                          alt={`Review ${idx + 1}`}
                          style={{
                            width: '80px',
                            height: '80px',
                            objectFit: 'cover',
                            borderRadius: '8px',
                            border: '1px solid #e5e7eb'
                          }}
                        />
                      ))}
                      {review.images.length > 4 && (
                        <div style={{
                          width: '80px',
                          height: '80px',
                          background: '#f3f4f6',
                          borderRadius: '8px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '14px',
                          fontWeight: '600',
                          color: '#6b7280'
                        }}>
                          +{review.images.length - 4}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Review Detail Modal */}
        {selectedReview && (
          <div className="modal-overlay" onClick={() => setSelectedReview(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '700px' }}>
              <div className="modal-header">
                <h2 className="modal-title">Review Details</h2>
                <button onClick={() => setSelectedReview(null)} className="close-btn">×</button>
              </div>

              <div>
                {/* Product Info */}
                <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', padding: '15px', background: '#f9fafb', borderRadius: '8px' }}>
                  {selectedReview.Product?.image && (
                    <img
                      src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${selectedReview.Product.image}`}
                      alt={selectedReview.Product.name}
                      style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px' }}
                    />
                  )}
                  <div>
                    <strong style={{ fontSize: '16px' }}>{selectedReview.Product?.name}</strong>
                    <p style={{ margin: '5px 0 0 0', fontSize: '14px', color: '#6b7280' }}>
                      Reviewed by {selectedReview.User?.name}
                    </p>
                  </div>
                </div>

                {/* Rating */}
                <div style={{ marginBottom: '15px' }}>
                  <div style={{ fontSize: '32px', marginBottom: '5px' }}>
                    {getStarDisplay(selectedReview.rating)}
                  </div>
                  <div style={{ fontSize: '14px', color: '#6b7280' }}>
                    {new Date(selectedReview.createdAt).toLocaleString()}
                  </div>
                  {selectedReview.isVerifiedPurchase && (
                    <div style={{ marginTop: '10px' }}>
                      <span className="badge badge-success">✓ Verified Purchase</span>
                    </div>
                  )}
                </div>

                {/* Comment */}
                {selectedReview.comment && (
                  <div style={{ marginBottom: '20px' }}>
                    <strong style={{ display: 'block', marginBottom: '10px' }}>Review:</strong>
                    <p style={{ color: '#374151', lineHeight: '1.6' }}>
                      {selectedReview.comment}
                    </p>
                  </div>
                )}

                {/* Images */}
                {selectedReview.images && selectedReview.images.length > 0 && (
                  <div>
                    <strong style={{ display: 'block', marginBottom: '10px' }}>Photos:</strong>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px' }}>
                      {selectedReview.images.map((img, idx) => (
                        <img
                          key={idx}
                          src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${img}`}
                          alt={`Review ${idx + 1}`}
                          style={{
                            width: '100%',
                            height: '150px',
                            objectFit: 'cover',
                            borderRadius: '8px',
                            cursor: 'pointer'
                          }}
                          onClick={() => window.open(`${import.meta.env.VITE_API_URL.replace('/api', '')}${img}`, '_blank')}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Company Reply Section */}
                <div style={{ marginTop: '25px' }}>
                  {selectedReview.companyReply ? (
                    <div>
                      <strong style={{ display: 'block', marginBottom: '10px' }}>Your Response:</strong>
                      <div style={{
                        padding: '15px',
                        background: '#f0fdf4',
                        borderLeft: '3px solid #10b981',
                        borderRadius: '6px',
                        marginBottom: '15px'
                      }}>
                        <p style={{ margin: 0, color: '#047857', lineHeight: '1.6' }}>
                          {selectedReview.companyReply}
                        </p>
                        <div style={{ 
                          fontSize: '12px', 
                          color: '#6b7280',
                          marginTop: '8px'
                        }}>
                          Replied on {new Date(selectedReview.repliedAt).toLocaleDateString()}
                        </div>
                      </div>
                      <button
                        onClick={() => setReplyText(selectedReview.companyReply)}
                        className="btn btn-secondary btn-sm"
                      >
                        Edit Reply
                      </button>
                    </div>
                  ) : (
                    <div>
                      <strong style={{ display: 'block', marginBottom: '10px' }}>Reply to this review:</strong>
                    </div>
                  )}

                  {(!selectedReview.companyReply || replyText) && (
                    <div style={{ marginTop: '15px' }}>
                      <textarea
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write your response to the customer..."
                        className="textarea"
                        rows="4"
                        style={{ width: '100%', marginBottom: '10px' }}
                      />
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                          onClick={handleReplyToReview}
                          className="btn btn-success"
                          disabled={replyLoading || !replyText.trim()}
                        >
                          {replyLoading ? 'Submitting...' : selectedReview.companyReply ? 'Update Reply' : 'Submit Reply'}
                        </button>
                        {replyText && (
                          <button
                            onClick={() => setReplyText('')}
                            className="btn btn-secondary"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #e5e7eb' }}>
                <button
                  onClick={() => navigate(`/product/${selectedReview.Product?.id}`)}
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                >
                  View Product
                </button>
                <button
                  onClick={() => {
                    setSelectedReview(null);
                    setReplyText('');
                  }}
                  className="btn btn-secondary"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}