// ==========================================
// FILE: frontend/src/components/Navbar.jsx
// UPDATE: Add new navigation links
// ==========================================
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import './Navbar.css';

export default function Navbar({ onCartClick, cartItemCount }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [pendingCount, setPendingCount] = useState(0);

  // Fetch pending expiry returns count for company users
  useEffect(() => {
    const fetchPendingCount = async () => {
      if (user?.role !== 'company') return;
      
      try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:5000/api/companies/expiry-returns/pending-count', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          setPendingCount(data.count || 0);
        }
      } catch (error) {
        console.error('Error fetching pending count:', error);
      }
    };

    fetchPendingCount();
    
    // Optionally refresh count every 30 seconds
    const interval = setInterval(fetchPendingCount, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-content">
        <div className="navbar-brand">
          <Link to={user?.role === 'company' ? '/company' : user?.role === 'admin' ? '/admin' : '/storekeeper'}>
            <h2>E-Commerce Platform</h2>
          </Link>
        </div>

        <div className="navbar-links">
          {user?.role === 'storekeeper' && (
            <>
              <Link to="/storekeeper" className="nav-link">
                🏠 Browse Products
              </Link>
              <Link to="/inventory" className="nav-link">
                📦 My Inventory
              </Link>
              <Link to="/companies" className="nav-link">
                🏢 Companies
              </Link>
              <Link to="/my-orders" className="nav-link">
                📋 My Orders
              </Link>
              <Link to="/feedback" className="nav-link">
                💬 Feedback
              </Link>
            </>
          )}
          {user?.role === 'company' && (
            <>
              <Link to="/company" className="nav-link">
                📦 Products
              </Link>
              <Link to="/company/orders" className="nav-link">
                📋 Orders
              </Link>
              <Link to="/company/reviews" className="nav-link">
                ⭐ Reviews
              </Link>
              <Link to="/company/questions" className="nav-link">
                ❓ Questions
              </Link>
              <Link to="/company/analytics" className="nav-link">
                📊 Analytics
              </Link>
              <Link to="/company/chat" className="nav-link">
                💬 Messages
              </Link>
              <Link to="/feedback" className="nav-link">
                📝 Feedback
              </Link>
              <Link to="/company/expiry-returns" className="nav-link">
                ⏰ Expiry Returns
                {pendingCount > 0 && <span className="badge">{pendingCount}</span>}
              </Link>
            </>
          )}
          {user?.role === 'admin' && (
            <>
              <Link to="/admin" className="nav-link">
                📊 Dashboard
              </Link>
              <Link to="/admin/feedback" className="nav-link">
                💬 Feedback
              </Link>
              <Link to="/admin/settings" className="nav-link">
                ⚙️ Settings
              </Link>
            </>
          )}
        </div>

        <div className="navbar-user">
          {/* Cart button for storekeepers */}
          {user?.role === 'storekeeper' && onCartClick && (
            <button onClick={onCartClick} className="nav-cart-btn">
              <span className="nav-cart-text">🛒 Cart</span>
              {cartItemCount > 0 && (
                <span className="cart-badge">{cartItemCount}</span>
              )}
            </button>
          )}
          
          <span className="user-name">
            {user?.name} <span className="user-role">({user?.role})</span>
          </span>
          <button onClick={handleLogout} className="btn btn-secondary btn-logout">
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}