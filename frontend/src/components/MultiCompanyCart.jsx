// ==========================================
// FILE: frontend/src/components/MultiCompanyCart.jsx
// NEW FILE - Multi-company cart with selection
// ==========================================
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './MultiCompanyCart.css';

export default function MultiCompanyCart({
  isOpen,
  onClose,
  cart,
  updateQuantity,
  setCart,
  products
}) {
  const navigate = useNavigate();
  const [selectedCompanies, setSelectedCompanies] = useState(new Set());
  const intervalRef = useRef(null);

  // Group cart items by company
  const groupedCart = cart.reduce((groups, item) => {
    const product = products.find(p => p.id === item.id);
    if (!product) return groups;

    const companyId = product.Company.id;
    const companyName = product.Company.companyName;

    if (!groups[companyId]) {
      groups[companyId] = {
        companyId,
        companyName,
        companyLogo: product.Company.logo,
        isVerified: product.Company.User?.isVerified,
        items: []
      };
    }

    groups[companyId].items.push({
      ...item,
      productName: product.name,
      companyName
    });

    return groups;
  }, {});

  const companiesArray = Object.values(groupedCart);

  // Initialize all companies as selected
  useEffect(() => {
    if (companiesArray.length > 0) {
      setSelectedCompanies(new Set(companiesArray.map(c => c.companyId)));
    }
  }, [cart.length]);

  const toggleCompanySelection = (companyId) => {
    setSelectedCompanies(prev => {
      const newSet = new Set(prev);
      if (newSet.has(companyId)) {
        newSet.delete(companyId);
      } else {
        newSet.add(companyId);
      }
      return newSet;
    });
  };

  const getCompanyTotal = (company) => {
    return company.items.reduce((sum, item) => 
      sum + (parseFloat(item.price) * item.quantity), 0
    );
  };

  const getSelectedTotal = () => {
    return companiesArray
      .filter(company => selectedCompanies.has(company.companyId))
      .reduce((sum, company) => sum + getCompanyTotal(company), 0);
  };

  const handleCheckout = () => {
    if (selectedCompanies.size === 0) {
      alert('Please select at least one company to checkout');
      return;
    }

    const selectedCompaniesData = companiesArray.filter(c => 
      selectedCompanies.has(c.companyId)
    );

    navigate('/checkout', { 
      state: { selectedCompanies: selectedCompaniesData }
    });
  };

  const startRepeatingChange = (item, change) => {
    updateQuantity(item.id, item.quantity + change);
    stopRepeatingChange();

    intervalRef.current = setTimeout(() => {
      intervalRef.current = setInterval(() => {
        const currentItem = cart.find(i => i.id === item.id);
        if (currentItem) {
          updateQuantity(currentItem.id, currentItem.quantity + change);
        } else {
          stopRepeatingChange();
        }
      }, 100);
    }, 400);
  };

  const stopRepeatingChange = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      clearTimeout(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    const handleEsc = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : 'auto';
    return () => { document.body.style.overflow = 'auto'; };
  }, [isOpen]);

  return (
    <>
      <div 
        className={`side-cart-overlay ${isOpen ? 'open' : ''}`} 
        onClick={onClose}
      />
      <div className={`multi-company-cart ${isOpen ? 'open' : ''}`}>
        <div className="cart-header">
          <h2>Shopping Cart</h2>
          <button onClick={onClose} className="btn-close-cart">×</button>
        </div>

        {cart.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🛒</div>
            <h3>Your cart is empty</h3>
            <p>Add products to get started!</p>
          </div>
        ) : (
          <>
            <div className="cart-companies-list">
              {companiesArray.map((company) => (
                <div key={company.companyId} className="company-cart-section">
                  <div className="company-header">
                    <label className="company-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedCompanies.has(company.companyId)}
                        onChange={() => toggleCompanySelection(company.companyId)}
                      />
                      <div className="company-info">
                        {company.companyLogo && (
                          <img 
                            src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${company.companyLogo}`}
                            alt={company.companyName}
                            className="company-logo-small"
                          />
                        )}
                        <span className="company-name">
                          {company.companyName}
                          {company.isVerified && (
                            <span className="verified-badge-small" title="Verified">✓</span>
                          )}
                        </span>
                      </div>
                    </label>
                    <span className="company-total">
                      ৳{getCompanyTotal(company).toFixed(2)}
                    </span>
                  </div>

                  <div className="company-items">
                    {company.items.map((item) => (
                      <div key={item.id} className="cart-item-compact">
                        <div className="item-info">
                          <h4>{item.productName}</h4>
                          <p className="item-price">৳{parseFloat(item.price).toFixed(2)} × {item.quantity}</p>
                        </div>
                        <div className="item-controls">
                          <div className="quantity-controls-compact">
                            <button
                              onMouseDown={() => startRepeatingChange(item, -1)}
                              onMouseUp={stopRepeatingChange}
                              onMouseLeave={stopRepeatingChange}
                              onTouchStart={() => startRepeatingChange(item, -1)}
                              onTouchEnd={stopRepeatingChange}
                              disabled={item.quantity <= 1}
                            >−</button>
                            <span>{item.quantity}</span>
                            <button
                              onMouseDown={() => startRepeatingChange(item, 1)}
                              onMouseUp={stopRepeatingChange}
                              onMouseLeave={stopRepeatingChange}
                              onTouchStart={() => startRepeatingChange(item, 1)}
                              onTouchEnd={stopRepeatingChange}
                              disabled={item.quantity >= item.stock}
                            >+</button>
                          </div>
                          <button
                            onClick={() => updateQuantity(item.id, 0)}
                            className="btn-remove-compact"
                            title="Remove"
                          >×</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="cart-footer">
              <div className="cart-summary">
                <div className="summary-info">
                  <span>{selectedCompanies.size} of {companiesArray.length} companies selected</span>
                </div>
                <div className="summary-total">
                  <span>Total:</span>
                  <span className="total-amount">৳{getSelectedTotal().toFixed(2)}</span>
                </div>
              </div>

              <button
                className="btn btn-success checkout-btn"
                onClick={handleCheckout}
                disabled={selectedCompanies.size === 0}
              >
                Proceed to Checkout ({selectedCompanies.size})
              </button>

              <button
                className="btn btn-danger clear-cart-btn"
                onClick={() => {
                  if (confirm('Clear entire cart?')) {
                    setCart([]);
                    localStorage.removeItem('cart');
                  }
                }}
              >
                Clear Cart
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}