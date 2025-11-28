import { useEffect, useRef } from 'react'; // <--- Ensure useRef is imported
import './SideCart.css';

export default function SideCart({
  isOpen,
  onClose,
  cart,
  updateQuantity, // Keeping the function name
  getTotalPrice,
  handleCheckout,
  checkoutLoading,
  setCart
}) {
  
  const intervalRef = useRef(null); // Ref to hold the interval/timeout ID
  const delay = 400; // Time before continuous repeat starts (ms)
  const repeatRate = 100; // Repeat every (ms)

  // Function to start the repeating action
  const startRepeatingChange = (item, change) => {
    // 1. Execute the change immediately on mouse down (single click behavior)
    updateQuantity(item.id, item.quantity + change); 

    // 2. Clear any previous timers
    stopRepeatingChange();

    // 3. Start the repeating update after the initial delay
    intervalRef.current = setTimeout(() => {
      // Switch from the initial delay to a continuous, faster interval
      intervalRef.current = setInterval(() => {
        // Find the current state of the item from the cart prop to calculate the new quantity
        const currentItem = cart.find(i => i.id === item.id);
        if (currentItem) {
            updateQuantity(currentItem.id, currentItem.quantity + change);
        } else {
            // Stop repeating if item is no longer in cart (e.g., quantity hit 0)
            stopRepeatingChange();
        }

      }, repeatRate);
    }, delay);
  };

  // Function to stop the repeating action
  const stopRepeatingChange = () => {
    if (intervalRef.current) {
      // Clear both Interval and Timeout, since intervalRef.current could hold either
      clearInterval(intervalRef.current);
      clearTimeout(intervalRef.current);
      intervalRef.current = null;
    }
  };

  // Effect to close the cart with the 'Escape' key
  useEffect(() => {
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [onClose]);

  // Effect to prevent body scrolling when cart is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto'; // Cleanup on unmount
    };
  }, [isOpen]);


  return (
    <>
      <div 
        className={`side-cart-overlay ${isOpen ? 'open' : ''}`} 
        onClick={onClose}
      ></div>
      <div className={`side-cart ${isOpen ? 'open' : ''}`}>
        <div className="side-cart-header">
          <h2>Shopping Cart</h2>
          <button onClick={onClose} className="btn-close-cart" title="Close cart">
            &times;
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🛒</div>
            <h3>Your cart is empty</h3>
            <p>Add products to get started!</p>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cart.map((item) => (
                <div key={item.id} className="cart-item">
                  <div className="cart-item-info">
                    <h4>{item.name}</h4>
                    <p className="cart-item-price">৳{parseFloat(item.price).toFixed(2)} each</p>
                  </div>
                  <div className="quantity-controls">
                    {/* MINUS BUTTON: Added continuous press handlers */}
                    <button
                      onMouseDown={() => startRepeatingChange(item, -1)}
                      onMouseUp={stopRepeatingChange}
                      onMouseLeave={stopRepeatingChange}
                      onTouchStart={() => startRepeatingChange(item, -1)}
                      onTouchEnd={stopRepeatingChange}
                      className="btn btn-secondary btn-qty"
                      disabled={item.quantity <= 1}
                    >
                      −
                    </button>
                    <span className="quantity-display">{item.quantity}</span>
                    {/* PLUS BUTTON: Added continuous press handlers */}
                    <button
                      onMouseDown={() => startRepeatingChange(item, 1)}
                      onMouseUp={stopRepeatingChange}
                      onMouseLeave={stopRepeatingChange}
                      onTouchStart={() => startRepeatingChange(item, 1)}
                      onTouchEnd={stopRepeatingChange}
                      className="btn btn-secondary btn-qty"
                      disabled={item.quantity >= item.stock}
                    >
                      +
                    </button>
                  </div>
                  <div className="cart-item-total">
                    <p>৳{(parseFloat(item.price) * item.quantity).toFixed(2)}</p>
                    <button
                      onClick={() => updateQuantity(item.id, 0)} // Calls the removal logic in Dashboard
                      className="btn-remove"
                      title="Remove from cart"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="cart-summary-footer">
              <div className="cart-summary">
                <div className="summary-row total-row">
                  <span>Total:</span>
                  <span className="total-price">৳{getTotalPrice().toFixed(2)}</span>
                </div>
              </div>

              <button
                className="btn btn-success checkout-btn"
                onClick={handleCheckout}
                disabled={checkoutLoading}
              >
                {checkoutLoading ? 'Processing...' : 'Proceed to Checkout'}
              </button>
              
              <button
                className="btn btn-danger"
                style={{ width: '100%', marginTop: '10px' }}
                onClick={() => {
                  if (confirm('Are you sure you want to clear your cart?')) {
                    setCart([]);
                    localStorage.removeItem('cart');
                  }
                }}
                disabled={checkoutLoading}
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