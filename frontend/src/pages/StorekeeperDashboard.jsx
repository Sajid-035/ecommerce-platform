import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import MultiCompanyCart from '../components/MultiCompanyCart'; // Changed from SideCart
import './Dashboard.css';

export default function StorekeeperDashboard() {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [isCartOpen, setIsCartOpen] = useState(false);
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  
  const navigate = useNavigate();

  useEffect(() => {
    fetchProducts();
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    applyFilters();
  }, [products, searchTerm, minPrice, maxPrice, sortBy]);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/products`);
      setProducts(response.data.products);
    } catch (error) {
      console.error('Error fetching products:', error);
      setMessage({ type: 'error', text: 'Failed to load products' });
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...products];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(term) ||
        p.description?.toLowerCase().includes(term) ||
        p.Company?.companyName?.toLowerCase().includes(term)
      );
    }

    if (minPrice) {
      filtered = filtered.filter(p => parseFloat(p.price) >= parseFloat(minPrice));
    }
    if (maxPrice) {
      filtered = filtered.filter(p => parseFloat(p.price) <= parseFloat(maxPrice));
    }

    if (sortBy === 'price-low') {
      filtered.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
    } else if (sortBy === 'price-high') {
      filtered.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
    } else if (sortBy === 'name') {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    setFilteredProducts(filtered);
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

  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0); 

  const clearFilters = () => {
    setSearchTerm('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('newest');
  };

  return (
    <div>
      <Navbar 
        onCartClick={() => setIsCartOpen(!isCartOpen)}
        cartItemCount={cartItemCount}
      />
      <div className="container">
        <h1>Browse Products</h1>

        {message.text && (
          <div className={message.type === 'error' ? 'error' : 'success'}>
            {message.text}
          </div>
        )}

        {/* Search and Filter Section */}
        <div className="filters-container">
          <div className="search-bar">
            <input
              type="text"
              placeholder="Search products, companies..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input search-input"
            />
          </div>

          <div className="filters-row">
            <div className="filter-group">
              <label>Min Price</label>
              <input
                type="number"
                placeholder="৳0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="input filter-input-small"
                min="0"
              />
            </div>

            <div className="filter-group">
              <label>Max Price</label>
              <input
                type="number"
                placeholder="৳10000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="input filter-input-small"
                min="0"
              />
            </div>

            <div className="filter-group">
              <label>Sort By</label>
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value)}
                className="input filter-input-small"
              >
                <option value="newest">Newest First</option>
                <option value="name">Name (A-Z)</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>

            <button onClick={clearFilters} className="btn btn-secondary clear-filters-btn">
              Clear Filters
            </button>
          </div>

          <div className="results-info">
            Showing {filteredProducts.length} of {products.length} products
          </div>
        </div>

        <div style={{ marginTop: '30px' }}>
          <div className="card">
            <h2>Available Products</h2>
            {loading ? (
              <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading products...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📦</div>
                <h3>No products found</h3>
                <p>Try adjusting your filters or search terms</p>
              </div>
            ) : (
              <div className="product-grid">
                {filteredProducts.map((product) => (
                  <div 
                    key={product.id} 
                    className="product-card"
                    style={{ cursor: 'pointer', position: 'relative' }}
                    onClick={() => navigate(`/product/${product.id}`)}
                  >
                    <div className="product-image-wrapper">
                      {product.image ? (
                        <img 
                          src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${product.image}`}
                          alt={product.name}
                          className="product-img"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            const placeholder = document.createElement('div');
                            placeholder.className = 'product-image-placeholder';
                            placeholder.textContent = 'No Image';
                            e.target.parentElement.appendChild(placeholder);
                          }}
                        />
                      )  : (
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
                    <p className="product-company" style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      {product.Company?.companyName}
                      {product.Company?.User?.isVerified && (
                        <span 
                          className="verified-badge" 
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '18px',
                            height: '18px',
                            background: '#10b981',
                            color: 'white',
                            borderRadius: '50%',
                            fontSize: '12px',
                            fontWeight: 'bold'
                          }}
                          title="Verified Company"
                        >
                          ✓
                        </span>
                      )}
                    </p>
                    
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center',
                      marginBottom: '8px'
                    }}>
                      <p className="product-price" style={{ margin: 0 }}>
                        ৳{parseFloat(product.price).toFixed(2)}
                      </p>
                      {product.soldCount > 0 && (
                        <span style={{ 
                          fontSize: '13px', 
                          color: '#6b7280'
                        }}>
                          {product.soldCount} sold
                        </span>
                      )}
                    </div>

                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '10px',
                      marginBottom: '10px',
                      fontSize: '13px',
                      color: '#6b7280'
                    }}>
                      {product.avgRating > 0 && (
                        <span style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '4px',
                          color: '#f59e0b'
                        }}>
                          ⭐ {product.avgRating}
                        </span>
                      )}
                      {product.Company?.address && (
                        <>
                          {product.avgRating > 0 && <span>•</span>}
                          <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                            📍 {product.Company.address.split(',')[0].trim()}
                          </span>
                        </>
                      )}
                    </div>

                    {product.description && (
                      <p className="product-description">{product.description}</p>
                    )}
                    
                    <div className="product-details" style={{ marginTop: '10px' }}>
                      <p className="product-stock" style={{ margin: 0 }}>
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
                        e.stopPropagation();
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
        </div>
      </div>
      
      <MultiCompanyCart
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        updateQuantity={updateQuantity}
        setCart={setCart}
        products={products}
      />
    </div>
  );
}