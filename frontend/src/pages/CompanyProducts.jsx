// ==========================================
// FILE: frontend/src/pages/CompanyProducts.jsx
// CREATE THIS NEW FILE
// ==========================================
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import SideCart from '../components/SideCart';
import './Dashboard.css';

export default function CompanyProducts() {
  const { companyId } = useParams();
  const navigate = useNavigate();
  const [company, setCompany] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  useEffect(() => {
    fetchCompanyProducts();
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
  }, [companyId]);

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const fetchCompanyProducts = async () => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/companies/${companyId}/products`
      );
      setCompany(response.data.company);
      setProducts(response.data.products);
    } catch (error) {
      console.error('Error fetching company products:', error);
      setMessage({ type: 'error', text: 'Failed to load products' });
    } finally {
      setLoading(false);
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
          const product = products.find(p => p.id === productId);
          const stock = product ? product.stock : item.stock;
          if (newQuantity > stock) {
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

  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="container">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading products...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar 
        onCartClick={() => setIsCartOpen(!isCartOpen)}
        cartItemCount={cartItemCount}
      />
      <div className="container">
        {/* Company Header */}
        <div className="company-profile-header" style={{ marginBottom: '30px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            {company?.logo ? (
              <img
                src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${company.logo}`}
                alt={company.companyName}
                className="company-logo-display"
              />
            ) : (
              <div className="company-logo-placeholder">
                {company?.companyName?.charAt(0)}
              </div>
            )}
            <div>
              <h1 style={{ margin: 0, color: 'white', display: 'flex', alignItems: 'center', gap: '10px' }}>
                {company?.companyName}
                {company?.User?.isVerified && (
                  <span className="verified-badge" title="Verified Company">✓</span>
                )}
              </h1>
              {company?.description && (
                <p className="company-desc">{company.description}</p>
              )}
              <div style={{ display: 'flex', gap: '20px', marginTop: '10px' }}>
                <button
                  onClick={() => navigate('/companies')}
                  className="btn btn-secondary"
                >
                  ← Back to Companies
                </button>
                <button
                  onClick={() => navigate(`/chat/${companyId}`)}
                  className="btn btn-primary"
                >
                  💬 Chat with Company
                </button>
              </div>
            </div>
          </div>
        </div>

        {message.text && (
          <div className={message.type === 'error' ? 'error' : 'success'}>
            {message.text}
          </div>
        )}

        <h2>Products from {company?.companyName}</h2>

        {products.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-icon">📦</div>
            <h3>No products available</h3>
            <p>This company hasn't added any products yet</p>
          </div>
        ) : (
          <div className="product-grid">
            {products.map((product) => (
              <div 
                key={product.id} 
                className="product-card"
                style={{ cursor: 'pointer' }}
                onClick={() => navigate(`/product/${product.id}`)}
              >
                <div className="product-image-wrapper">
                  {product.image ? (
                    <img 
                      src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${product.image}`}
                      alt={product.name}
                      className="product-img"
                    />
                  ) : (
                    <div className="product-image-placeholder">
                      No Image Available
                    </div>
                  )}
                  <div className="product-badge-container">
                    {product.stock === 0 && (
                      <span className="badge badge-danger">Out of Stock</span>
                    )}
                    {product.stock > 0 && product.stock <= 10 && (
                      <span className="badge badge-warning">Low Stock</span>
                    )}
                  </div>
                </div>
                
                <h3>{product.name}</h3>
                {product.description && (
                  <p className="product-description">{product.description}</p>
                )}
                <div className="product-details">
                  <p className="product-price">৳{parseFloat(product.price).toFixed(2)}</p>
                  <p className="product-stock">
                    Stock: <span className={
                      product.stock > 10 
                        ? 'badge badge-success' 
                        : product.stock > 0 
                        ? 'badge badge-warning'
                        : 'badge badge-danger'
                    }>{product.stock}</span>
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation(); // Prevent card click
                    addToCart(product);
                  }}
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '10px' }}
                  disabled={product.stock === 0}
                >
                  {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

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