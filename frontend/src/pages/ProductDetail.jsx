// ==========================================
// FILE: frontend/src/pages/ProductDetail.jsx
// CREATE THIS NEW FILE
// ==========================================
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import SideCart from '../components/SideCart';
import './ProductDetail.css';
import './Dashboard.css';

export default function ProductDetail() {
  const { productId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({});
  const [questions, setQuestions] = useState([]);
  const [buyerGallery, setBuyerGallery] = useState([]);
  const [similarProducts, setSimilarProducts] = useState([]);
  
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedImage, setSelectedImage] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // Cart state
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Review modal
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewData, setReviewData] = useState({ rating: 5, comment: '' });
  const [reviewImages, setReviewImages] = useState([]);
  const [reviewLoading, setReviewLoading] = useState(false);

  // Question modal
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [questionText, setQuestionText] = useState('');

  useEffect(() => {
    fetchProductDetails();
    fetchReviews();
    fetchQuestions();
    fetchBuyerGallery();
    
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
  }, [productId]);

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const fetchProductDetails = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/products/${productId}`);
      setProduct(response.data.product);
      setReviewStats(response.data.reviewStats);
      setSimilarProducts(response.data.similarProducts || []);
    } catch (error) {
      console.error('Error fetching product:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/reviews/product/${productId}`);
      setReviews(response.data.reviews);
    } catch (error) {
      console.error('Error fetching reviews:', error);
    }
  };

  const fetchQuestions = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/reviews/questions/product/${productId}`);
      setQuestions(response.data.questions);
    } catch (error) {
      console.error('Error fetching questions:', error);
    }
  };

  const fetchBuyerGallery = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/reviews/buyer-gallery/${productId}`);
      setBuyerGallery(response.data.gallery);
    } catch (error) {
      console.error('Error fetching buyer gallery:', error);
    }
  };

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.id === product.id);
    
    if (existingItem) {
      if (existingItem.quantity >= product.stock) {
        setMessage({ type: 'error', text: 'Cannot add more than available stock' });
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
        return;
      }
      setCart(cart.map(item =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, { 
        id: product.id,
        name: product.name,
        price: product.price,
        stock: product.stock,
        companyId: product.companyId,
        quantity: 1 
      }]);
    }
    setMessage({ type: 'success', text: `${product.name} added to cart!` });
    setTimeout(() => setMessage({ type: '', text: '' }), 2000);
    setIsCartOpen(true);
  };

  const updateQuantity = (productId, newQuantity) => {
    setCart(prevCart => {
      if (newQuantity <= 0) {
        return prevCart.filter(item => item.id !== productId);
      }
      return prevCart.map(item => {
        if (item.id === productId) {
          if (newQuantity > product.stock) {
            setMessage({ type: 'error', text: 'Cannot exceed available stock' });
            setTimeout(() => setMessage({ type: '', text: '' }), 3000);
            return item;
          }
          return { ...item, quantity: newQuantity };
        }
        return item;
      });
    });
  };

  const getTotalPrice = () => {
    return cart.reduce((total, item) => total + (parseFloat(item.price) * item.quantity), 0);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      setMessage({ type: 'error', text: 'Your cart is empty' });
      return;
    }

    setCheckoutLoading(true);
    try {
      const orderData = {
        cart: cart.map(item => ({
          id: item.id,
          quantity: item.quantity,
          price: item.price,
          companyId: item.companyId
        }))
      };

      await axios.post(`${import.meta.env.VITE_API_URL}/orders`, orderData);
      
      setMessage({ type: 'success', text: 'Order placed successfully!' });
      setCart([]);
      localStorage.removeItem('cart');
      setIsCartOpen(false);
      
      setTimeout(() => {
        navigate('/my-orders');
      }, 2000);
    } catch (error) {
      console.error('Checkout error:', error);
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Failed to place order' 
      });
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleAskQuestion = async () => {
    if (!questionText.trim()) return;

    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/reviews/questions/ask`, {
        productId,
        question: questionText
      });
      setMessage({ type: 'success', text: 'Question submitted!' });
      setQuestionText('');
      setShowQuestionModal(false);
      fetchQuestions();
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to submit question' });
    }
  };

  const handleSubmitReview = async () => {
    if (reviewData.rating < 1 || reviewData.rating > 5) {
      setMessage({ type: 'error', text: 'Please select a rating' });
      return;
    }

    setReviewLoading(true);
    try {
      const formData = new FormData();
      formData.append('productId', productId);
      formData.append('rating', reviewData.rating);
      formData.append('comment', reviewData.comment);
      
      // Add images
      reviewImages.forEach((file) => {
        formData.append('images', file);
      });

      await axios.post(
        `${import.meta.env.VITE_API_URL}/reviews/submit`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      setMessage({ type: 'success', text: 'Review submitted successfully!' });
      setShowReviewModal(false);
      setReviewData({ rating: 5, comment: '' });
      setReviewImages([]);
      fetchReviews();
    } catch (error) {
      console.error('Submit review error:', error);
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Failed to submit review' 
      });
    } finally {
      setReviewLoading(false);
    }
  };

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + reviewImages.length > 5) {
      setMessage({ type: 'error', text: 'Maximum 5 images allowed' });
      return;
    }
    setReviewImages([...reviewImages, ...files]);
  };

  const removeImage = (index) => {
    setReviewImages(reviewImages.filter((_, i) => i !== index));
  };

  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);

  if (loading || !product) {
    return (
      <div>
        <Navbar />
        <div className="container">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading product...</p>
          </div>
        </div>
      </div>
    );
  }

  const productImages = product.image ? [product.image] : [];

  return (
    <div>
      <Navbar 
        onCartClick={() => setIsCartOpen(!isCartOpen)}
        cartItemCount={cartItemCount}
      />
      
      <div className="product-detail-container">
        {/* Back Button */}
        <button onClick={() => navigate(-1)} className="back-btn">
          ← Back
        </button>

        {message.text && (
          <div className={message.type === 'error' ? 'error' : 'success'}>
            {message.text}
          </div>
        )}

        {/* Image Gallery */}
        <div className="pd-image-section">
          <div className="pd-main-image">
            {productImages.length > 0 ? (
              <img
                src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${productImages[selectedImage]}`}
                alt={product.name}
              />
            ) : (
              <div className="pd-no-image">No Image Available</div>
            )}
            <div className="pd-image-count">1/1</div>
          </div>
          
          {productImages.length > 1 && (
            <div className="pd-thumbnails">
              {productImages.map((img, index) => (
                <img
                  key={index}
                  src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${img}`}
                  alt={`${product.name} ${index + 1}`}
                  className={selectedImage === index ? 'active' : ''}
                  onClick={() => setSelectedImage(index)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="pd-info-section">
          <h1 className="pd-title">{product.name}</h1>
          
          <div className="pd-meta">
            <div className="pd-rating">
              ⭐ {reviewStats.avgRating || '0.0'} ({reviewStats.totalReviews || 0})
            </div>
            <div className="pd-sold">
              {reviewStats.totalReviews || 0} sold
            </div>
          </div>

          <div className="pd-price-section">
            <div className="pd-price">৳{parseFloat(product.price).toFixed(2)}</div>
          </div>

          <div className="pd-stock-info">
            <span>Stock: </span>
            <span className={
              product.stock > 10 ? 'stock-high' : 
              product.stock > 0 ? 'stock-low' : 'stock-out'
            }>
              {product.stock} available
            </span>
          </div>

          <div className="pd-actions">
            <button
              onClick={() => addToCart(product)}
              className="btn btn-primary pd-add-cart"
              disabled={product.stock === 0}
            >
              {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
            </button>
            <button
              onClick={() => {
                addToCart(product);
                setTimeout(() => handleCheckout(), 500);
              }}
              className="btn btn-success pd-buy-now"
              disabled={product.stock === 0}
            >
              Buy Now
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="pd-tabs">
          <button
            className={activeTab === 'overview' ? 'active' : ''}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            className={activeTab === 'ratings' ? 'active' : ''}
            onClick={() => setActiveTab('ratings')}
          >
            Ratings ({reviewStats.totalReviews || 0})
          </button>
          <button
            className={activeTab === 'details' ? 'active' : ''}
            onClick={() => setActiveTab('details')}
          >
            Product Details
          </button>
          <button
            className={activeTab === 'recommendations' ? 'active' : ''}
            onClick={() => setActiveTab('recommendations')}
          >
            Recommendations
          </button>
        </div>

        {/* Tab Content */}
        <div className="pd-tab-content">
          {activeTab === 'overview' && (
            <div>
              {/* Buyer Gallery */}
              {buyerGallery.length > 0 && (
                <div className="pd-section">
                  <h3>Buyer Gallery ({buyerGallery.length})</h3>
                  <div className="buyer-gallery">
                    {buyerGallery.slice(0, 4).map((img, index) => (
                      <img
                        key={index}
                        src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${img}`}
                        alt={`Buyer photo ${index + 1}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Description */}
              <div className="pd-section">
                <h3>Product Description</h3>
                <p>{product.description || 'No description available'}</p>
              </div>

              {/* Company Info */}
              <div className="pd-section pd-company-info">
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  {product.Company?.logo ? (
                    <img
                      src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${product.Company.logo}`}
                      alt={product.Company.companyName}
                      style={{ width: '50px', height: '50px', borderRadius: '50%' }}
                    />
                  ) : (
                    <div style={{
                      width: '50px',
                      height: '50px',
                      borderRadius: '50%',
                      background: '#e5e7eb',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '24px'
                    }}>
                      {product.Company?.companyName?.charAt(0)}
                    </div>
                  )}
                  <div>
                    <h4 style={{ margin: 0 }}>
                      {product.Company?.companyName}
                      {product.Company?.User?.isVerified && (
                        <span style={{ color: '#10b981', marginLeft: '5px' }}>✓</span>
                      )}
                    </h4>
                    <button
                      onClick={() => navigate(`/companies/${product.companyId}/products`)}
                      className="btn btn-secondary btn-sm"
                      style={{ marginTop: '5px' }}
                    >
                      Visit Store
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ratings' && (
            <div className="pd-reviews-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3>Ratings & Reviews ({reviews.length})</h3>
                {user?.role === 'storekeeper' && (
                  <button 
                    onClick={() => setShowReviewModal(true)}
                    className="btn btn-primary btn-sm"
                  >
                    Write a Review
                  </button>
                )}
              </div>

              {reviews.length === 0 ? (
                <div className="empty-state">
                  <p>No reviews yet. Be the first to review!</p>
                </div>
              ) : (
                reviews.map((review) => (
                  <div key={review.id} className="review-card">
                    <div className="review-header">
                      <div>
                        <strong>{review.User?.name}</strong>
                        <div className="review-rating">
                          {'⭐'.repeat(review.rating)}
                        </div>
                      </div>
                      <span className="review-date">
                        {new Date(review.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {review.comment && <p className="review-comment">{review.comment}</p>}
                    {review.images && review.images.length > 0 && (
                      <div className="review-images">
                        {review.images.map((img, idx) => (
                          <img
                            key={idx}
                            src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${img}`}
                            alt="Review"
                          />
                        ))}
                      </div>
                    )}
                    
                    {/* Company Reply */}
                    {review.companyReply && (
                      <div style={{
                        marginTop: '15px',
                        padding: '12px',
                        background: '#f0fdf4',
                        borderLeft: '3px solid #10b981',
                        borderRadius: '6px'
                      }}>
                        <div style={{ 
                          fontSize: '12px', 
                          color: '#059669', 
                          fontWeight: '600',
                          marginBottom: '5px'
                        }}>
                          Seller Response
                        </div>
                        <p style={{ 
                          color: '#047857', 
                          fontSize: '14px',
                          margin: 0,
                          lineHeight: '1.5'
                        }}>
                          {review.companyReply}
                        </p>
                        <div style={{ 
                          fontSize: '11px', 
                          color: '#6b7280',
                          marginTop: '5px'
                        }}>
                          {new Date(review.repliedAt).toLocaleDateString()}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'details' && (
            <div className="pd-details-section">
              <h3>Product Details</h3>
              <div className="detail-item">
                <span className="detail-label">Product Name:</span>
                <span>{product.name}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Price:</span>
                <span>৳{parseFloat(product.price).toFixed(2)}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Stock:</span>
                <span>{product.stock} units</span>
              </div>
              {product.sku && (
                <div className="detail-item">
                  <span className="detail-label">SKU:</span>
                  <span>{product.sku}</span>
                </div>
              )}
              {product.description && (
                <div className="detail-item">
                  <span className="detail-label">Description:</span>
                  <p>{product.description}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'recommendations' && (
            <div className="pd-recommendations">
              <h3>Similar Products</h3>
              {similarProducts.length === 0 ? (
                <p>No similar products available</p>
              ) : (
                <div className="product-grid">
                  {similarProducts.map((p) => (
                    <div key={p.id} className="product-card" onClick={() => navigate(`/product/${p.id}`)}>
                      <div className="product-image-wrapper">
                        {p.image ? (
                          <img
                            src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${p.image}`}
                            alt={p.name}
                            className="product-img"
                          />
                        ) : (
                          <div className="product-image-placeholder">No Image</div>
                        )}
                      </div>
                      <h4>{p.name}</h4>
                      <p className="product-price">৳{parseFloat(p.price).toFixed(2)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Questions Section */}
        <div className="pd-questions-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3>Questions about this product ({questions.length})</h3>
            {user && (
              <button 
                onClick={() => setShowQuestionModal(true)}
                className="btn btn-secondary btn-sm"
              >
                Ask Question
              </button>
            )}
          </div>

          {questions.length === 0 ? (
            <p>No questions yet</p>
          ) : (
            questions.slice(0, 3).map((q) => (
              <div key={q.id} className="question-card">
                <div className="question-text">
                  <strong>Q:</strong> {q.question}
                </div>
                {q.answer && (
                  <div className="answer-text">
                    <strong>A:</strong> {q.answer}
                  </div>
                )}
                <div className="question-meta">
                  Asked by {q.askedBy?.name} • {new Date(q.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

              {/* Question Modal */}
      {showQuestionModal && (
        <div className="modal-overlay" onClick={() => setShowQuestionModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Ask a Question</h2>
              <button onClick={() => setShowQuestionModal(false)} className="close-btn">×</button>
            </div>
            <textarea
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Type your question..."
              className="textarea"
              rows="4"
            />
            <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
              <button onClick={handleAskQuestion} className="btn btn-primary" style={{ flex: 1 }}>
                Submit Question
              </button>
              <button onClick={() => setShowQuestionModal(false)} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {showReviewModal && (
        <div className="modal-overlay" onClick={() => setShowReviewModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2>Write a Review</h2>
              <button onClick={() => setShowReviewModal(false)} className="close-btn">×</button>
            </div>

            <div className="form-group">
              <label>Rating *</label>
              <div style={{ display: 'flex', gap: '10px', fontSize: '32px' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <span
                    key={star}
                    onClick={() => setReviewData({ ...reviewData, rating: star })}
                    style={{
                      cursor: 'pointer',
                      color: star <= reviewData.rating ? '#f59e0b' : '#e5e7eb'
                    }}
                  >
                    ⭐
                  </span>
                ))}
              </div>
              <p style={{ margin: '5px 0 0 0', fontSize: '14px', color: '#6b7280' }}>
                {reviewData.rating} star{reviewData.rating !== 1 ? 's' : ''}
              </p>
            </div>

            <div className="form-group">
              <label>Your Review</label>
              <textarea
                value={reviewData.comment}
                onChange={(e) => setReviewData({ ...reviewData, comment: e.target.value })}
                placeholder="Share your experience with this product..."
                className="textarea"
                rows="5"
              />
            </div>

            <div className="form-group">
              <label>Add Photos (Optional)</label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageSelect}
                style={{ display: 'none' }}
                id="review-images"
              />
              <label htmlFor="review-images" className="btn btn-secondary" style={{ cursor: 'pointer', display: 'inline-block' }}>
                📷 Choose Images (Max 5)
              </label>
              
              {reviewImages.length > 0 && (
                <div style={{ display: 'flex', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
                  {reviewImages.map((file, index) => (
                    <div key={index} style={{ position: 'relative' }}>
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`Preview ${index + 1}`}
                        style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px' }}
                      />
                      <button
                        onClick={() => removeImage(index)}
                        style={{
                          position: 'absolute',
                          top: '-5px',
                          right: '-5px',
                          background: '#ef4444',
                          color: 'white',
                          border: 'none',
                          borderRadius: '50%',
                          width: '24px',
                          height: '24px',
                          cursor: 'pointer',
                          fontSize: '14px',
                          fontWeight: 'bold'
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button
                onClick={handleSubmitReview}
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={reviewLoading}
              >
                {reviewLoading ? 'Submitting...' : 'Submit Review'}
              </button>
              <button
                onClick={() => setShowReviewModal(false)}
                className="btn btn-secondary"
                disabled={reviewLoading}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <SideCart
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        updateQuantity={updateQuantity}
        getTotalPrice={getTotalPrice}
        handleCheckout={handleCheckout}
        checkoutLoading={checkoutLoading}
        setCart={setCart}
      />
    </div>
  );
}