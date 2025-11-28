// ==========================================
// FILE: frontend/src/pages/StorekeeperInventory.jsx
// Patched: Added Expired / Near-Expiry Tab & Expiry Return flow
// ==========================================

import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import './Dashboard.css';

export default function StorekeeperInventory() {
  const [inventory, setInventory] = useState([]);
  const [statistics, setStatistics] = useState({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, in_stock, low_stock, out_of_stock
  const [searchTerm, setSearchTerm] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRestockModal, setShowRestockModal] = useState(false);
  const [showCustomProductModal, setShowCustomProductModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  // Form data
  const [addData, setAddData] = useState({
    productId: '',
    customProductId: '',
    productType: 'platform', // 'platform' or 'custom'
    quantity: '',
    minimumStock: 10,
    location: '',
    notes: ''
  });

  const [editData, setEditData] = useState({
    currentStock: '',
    minimumStock: '',
    maximumStock: '',
    location: '',
    notes: '',
    manualSoldCount: ''  // NEW
  });

  const [restockQuantity, setRestockQuantity] = useState('');
  const [availableProducts, setAvailableProducts] = useState([]);
  const [customProducts, setCustomProducts] = useState([]);
  const [customProductData, setCustomProductData] = useState({
    name: '', description: '', sku: '', price: '', category: '', supplier: ''
  });
  const [customProductImage, setCustomProductImage] = useState(null);

  const navigate = useNavigate();

  // ========== NEW STATE VARIABLES (expiry tab) ==========
  const [showExpiryTab, setShowExpiryTab] = useState(false);
  const [expiredProducts, setExpiredProducts] = useState([]);
  const [expiryLoading, setExpiryLoading] = useState(false);
  const [showExpiryReturnModal, setShowExpiryReturnModal] = useState(false);
  const [expiryReturnReason, setExpiryReturnReason] = useState('');
  const [selectedExpiryItem, setSelectedExpiryItem] = useState(null);

  useEffect(() => {
    fetchInventory();
    fetchAvailableProducts();
    fetchCustomProducts();
    fetchExpiredProducts(); // ADDED: load expired/near-expiry items on mount
  }, []);

  const fetchInventory = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/inventory/dashboard`);
      setInventory(response.data.inventory || []);
      setStatistics(response.data.statistics || {});
    } catch (error) {
      console.error('Error fetching inventory:', error);
      setMessage({ type: 'error', text: 'Failed to load inventory' });
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableProducts = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/products`);
      setAvailableProducts(response.data.products || []);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  // 4. ADD FUNCTION to fetch custom products
  const fetchCustomProducts = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/custom-products`);
      setCustomProducts(response.data.products || []);
    } catch (error) {
      console.error('Error fetching custom products:', error);
    }
  };

  // ========== NEW: fetchExpiredProducts ==========
  const fetchExpiredProducts = async () => {
    setExpiryLoading(true);
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/inventory/expired?daysThreshold=30`
      );
      // Expecting response.data.expiredItems as per your backend contract
      setExpiredProducts(response.data.expiredItems || []);
    } catch (error) {
      console.error('Error fetching expired products:', error);
      setMessage({ type: 'error', text: 'Failed to load expired products' });
    } finally {
      setExpiryLoading(false);
    }
  };

  // 5. ADD FUNCTION to create custom product
  const handleCreateCustomProduct = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      Object.keys(customProductData).forEach(key => {
        formData.append(key, customProductData[key]);
      });
      if (customProductImage) formData.append('image', customProductImage);

      await axios.post(
        `${import.meta.env.VITE_API_URL}/custom-products`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      setMessage({ type: 'success', text: 'Custom product created!' });
      fetchCustomProducts();
      setShowCustomProductModal(false);
      setCustomProductData({ name: '', description: '', sku: '', price: '', category: '', supplier: '' });
      setCustomProductImage(null);
    } catch (error) {
      console.error('Failed to create custom product:', error);
      setMessage({ type: 'error', text: 'Failed to create custom product' });
    }
  };

  // 7. UPDATE handleAddToInventory
  const handleAddToInventory = async (e) => {
    e.preventDefault();
    try {
      const payload = addData.productType === 'platform'
        ? { ...addData, customProductId: undefined }
        : { ...addData, productId: undefined };

      await axios.post(`${import.meta.env.VITE_API_URL}/inventory/add`, payload);
      setMessage({ type: 'success', text: 'Product added to inventory!' });
      setShowAddModal(false);
      setAddData({ productId: '', customProductId: '', productType: 'platform', quantity: '', minimumStock: 10, location: '', notes: '' });
      fetchInventory();
    } catch (error) {
      console.error('Failed to add to inventory:', error);
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to add product' });
    }
  };

  // BEFORE sending to backend: ensure manualSoldCount is within allowed bounds
  const handleUpdateInventory = async (e) => {
    e.preventDefault();

    // Use original values from selectedItem to compute caps
    const origSold = Number(selectedItem.manualSoldCount || 0);
    const origStock = Number(selectedItem.currentStock || 0);

    // Parse numbers from editData safely
    let newSold = Number(editData.manualSoldCount || 0);
    let newStock = Number(editData.currentStock || 0);

    if (isNaN(newSold)) newSold = origSold;
    if (isNaN(newStock)) newStock = origStock;

    // Enforce: newSold cannot exceed origSold + origStock (can't sell more than available)
    const maxAllowedSold = origSold + origStock;
    let capped = false;
    if (newSold > maxAllowedSold) {
        newSold = maxAllowedSold;
        capped = true;
        // reflect in stock as well
        newStock = Math.max(0, origStock - (newSold - origSold));
    }

    // Ensure stock is consistent with sold
    const computedStock = Math.max(0, origStock - (newSold - origSold));
    newStock = computedStock;

    // Never negative
    if (newStock < 0) {
        setMessage({ type: 'error', text: 'Invalid operation: resulting stock would be negative.' });
        return;
    }

    // Update editData with sanitized numbers we'll send
    const payload = {
        ...editData,
        manualSoldCount: newSold,
        currentStock: newStock
    };

    try {
        await axios.put(
        `${import.meta.env.VITE_API_URL}/inventory/${selectedItem.id}`,
        payload
        );

        if (capped) {
        setMessage({ type: 'warning', text: `Sold count was capped to ${newSold} because only ${origStock} units were available.` });
        } else {
        setMessage({ type: 'success', text: 'Inventory updated!' });
        }

        setShowEditModal(false);
        setSelectedItem(null);
        fetchInventory();
    } catch (error) {
        console.error('Failed to update inventory:', error);
        setMessage({ type: 'error', text: 'Failed to update inventory' });
    }
  };


  const handleRestock = async (e) => {
    e.preventDefault();
    try {
      await axios.put(
        `${import.meta.env.VITE_API_URL}/inventory/${selectedItem.id}/restock`,
        { quantity: parseInt(restockQuantity, 10) }
      );
      setMessage({ type: 'success', text: `Successfully restocked ${restockQuantity} units!` });
      setShowRestockModal(false);
      setRestockQuantity('');
      setSelectedItem(null);
      fetchInventory();
    } catch (error) {
      console.error('Failed to restock:', error);
      setMessage({ type: 'error', text: 'Failed to restock' });
    }
  };

  const handleDelete = async (inventoryId) => {
    if (!confirm('Are you sure you want to remove this product from inventory?')) return;
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/inventory/${inventoryId}`);
      setMessage({ type: 'success', text: 'Product removed from inventory' });
      fetchInventory();
    } catch (error) {
      console.error('Failed to delete inventory item:', error);
      setMessage({ type: 'error', text: 'Failed to remove product' });
    }
  };

  // 8. UPDATE openEditModal (add manualSoldCount)
  const openEditModal = (item) => {
    setSelectedItem(item);
    setEditData({
      currentStock: item.currentStock,
      minimumStock: item.minimumStock,
      maximumStock: item.maximumStock || '',
      location: item.location || '',
      notes: item.notes || '',
      manualSoldCount: item.manualSoldCount || 0
    });
    setShowEditModal(true);
  };

  const openRestockModal = (item) => {
    setSelectedItem(item);
    setRestockQuantity('');
    setShowRestockModal(true);
  };

  const filteredInventory = inventory.filter(item => {
    const productName = (item.productInfo?.name || item.Product?.name || '').toLowerCase();
    const matchesSearch = searchTerm === '' || productName.includes(searchTerm.toLowerCase());
    const matchesFilter = 
      filter === 'all' ||
      (filter === 'in_stock' && item.stockStatus === 'in_stock') ||
      (filter === 'low_stock' && item.stockStatus === 'low_stock') ||
      (filter === 'out_of_stock' && item.stockStatus === 'out_of_stock');

    return matchesSearch && matchesFilter;
  });

  const getStockStatusBadge = (status) => {
    const badges = {
      in_stock: <span className="badge badge-success">In Stock</span>,
      low_stock: <span className="badge badge-warning">Low Stock</span>,
      out_of_stock: <span className="badge badge-danger">Out of Stock</span>
    };
    return badges[status] || badges.in_stock;
  };

  // ========== HELPER FUNCTION for expiry status badge ==========
  const getExpiryStatusBadge = (item) => {
    if (item.isExpired) {
      return <span className="badge badge-danger">❌ Expired</span>;
    } else if (item.daysUntilExpiry <= 7) {
      return <span className="badge badge-danger">⚠️ Expires in {item.daysUntilExpiry} days</span>;
    } else if (item.daysUntilExpiry <= 30) {
      return <span className="badge badge-warning">⏰ Expires in {item.daysUntilExpiry} days</span>;
    }
    return null;
  };

  // ========== HELPER FUNCTION for return status badge ==========
  const getReturnStatusBadge = (status) => {
    const badges = {
      none: null,
      requested: <span className="badge badge-warning">🔄 Return Requested</span>,
      approved: <span className="badge badge-success">✅ Return Approved</span>,
      rejected: <span className="badge badge-danger">❌ Return Rejected</span>
    };
    return badges[status] || null;
  };

  // ========== HANDLE: Request expiry return ==========
  const handleRequestExpiryReturn = async (e) => {
    e.preventDefault();
    
    if (!expiryReturnReason.trim()) {
      setMessage({ type: 'error', text: 'Please provide a return reason' });
      return;
    }

    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/inventory/${selectedExpiryItem.id}/expiry-return`,
        { returnReason: expiryReturnReason }
      );
      
      setMessage({ 
        type: 'success', 
        text: 'Return request submitted successfully! Waiting for company approval.' 
      });
      setShowExpiryReturnModal(false);
      setSelectedExpiryItem(null);
      setExpiryReturnReason('');
      fetchExpiredProducts();
      fetchInventory();
      
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Failed to submit return request' 
      });
    }
  };

  // ========== OPEN expiry return modal ==========
  const openExpiryReturnModal = (item) => {
    setSelectedExpiryItem(item);
    setExpiryReturnReason('');
    setShowExpiryReturnModal(true);
  };

  // ========== RENDER ==========
  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="dashboard-header">
          <h1>📦 My Inventory</h1>
          <button onClick={() => setShowAddModal(true)} className="btn btn-primary">
            + Add Product
          </button>
        </div>

        {message.text && (
          <div className={message.type === 'error' ? 'error' : 'success'}>
            {message.text}
          </div>
        )}

        {/* Statistics Cards */}
        <div className="stats-grid">
          <div className="stat-card-modern">
            <div className="stat-icon">📦</div>
            <div className="stat-content">
              <h3>{statistics.totalProducts || 0}</h3>
              <p>Total Products</p>
            </div>
          </div>

          <div className="stat-card-modern revenue">
            <div className="stat-icon">💰</div>
            <div className="stat-content">
              <h3>৳{statistics.totalStockValue || '0.00'}</h3>
              <p>Total Stock Value</p>
            </div>
          </div>

          <div className="stat-card-modern">
            <div className="stat-icon">⚠️</div>
            <div className="stat-content">
              <h3>{statistics.lowStockItems || 0}</h3>
              <p>Low Stock Items</p>
            </div>
          </div>

          <div className="stat-card-modern">
            <div className="stat-icon">❌</div>
            <div className="stat-content">
              <h3>{statistics.outOfStockItems || 0}</h3>
              <p>Out of Stock</p>
            </div>
          </div>
        </div>

        {/* =========================
            🆕 TAB NAVIGATION (replaces previous Filters section)
            ========================= */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input"
              style={{ flex: '1', minWidth: '200px' }}
            />

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                className={`btn ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilter('all')}
              >
                All
              </button>
              <button
                className={`btn ${filter === 'in_stock' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilter('in_stock')}
              >
                In Stock
              </button>
              <button
                className={`btn ${filter === 'low_stock' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilter('low_stock')}
              >
                Low Stock
              </button>
              <button
                className={`btn ${filter === 'out_of_stock' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilter('out_of_stock')}
              >
                Out of Stock
              </button>
            </div>
          </div>

          {/* 🆕 TAB NAV */}
          <div className="filter-tabs" style={{ marginTop: '16px', marginBottom: '0' }}>
            <button 
              className={!showExpiryTab ? 'tab active' : 'tab'}
              onClick={() => setShowExpiryTab(false)}
            >
              📦 All Inventory
            </button>
            <button 
              className={showExpiryTab ? 'tab active' : 'tab'}
              onClick={() => {
                setShowExpiryTab(true);
                fetchExpiredProducts();
              }}
              style={{ position: 'relative' }}
            >
              ⏰ Expired / Near Expiry
              {expiredProducts.length > 0 && (
                <span style={{ 
                  marginLeft: '8px', 
                  background: '#fee2e2', 
                  color: '#991b1b',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: '600'
                }}>
                  {expiredProducts.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* CONDITIONAL RENDER BASED ON TAB */}
        {!showExpiryTab ? (
          <>
            {/* Inventory Table (existing) */}
            <div className="card">
              {loading ? (
                <div className="loading-container">
                  <div className="loading-spinner"></div>
                  <p>Loading inventory...</p>
                </div>
              ) : filteredInventory.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📦</div>
                  <h3>No inventory items found</h3>
                  <p>Add products to start tracking your inventory</p>
                </div>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Company</th>
                      <th>Current Stock</th>
                      <th>Min Stock</th>
                      <th>Sold</th>
                      <th>Location</th>
                      <th>Status</th>
                      <th>Last Restocked</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInventory.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            {(item.productInfo?.image || item.Product?.image) ? (
                              <img
                                src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${item.productInfo?.image || item.Product?.image}`}
                                alt={(item.productInfo?.name || item.Product?.name) || 'Product'}
                                style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }}
                              />
                            ) : (
                              <div style={{ width: '40px', height: '40px', background: '#e5e7eb', borderRadius: '4px' }} />
                            )}
                            <div>
                              <strong>{item.productInfo?.name || item.Product?.name}</strong>
                              {item.isCustomProduct && (
                                <span style={{ 
                                  marginLeft: '5px', fontSize: '10px', background: '#dbeafe', 
                                  color: '#1e40af', padding: '2px 6px', borderRadius: '4px'
                                }}>
                                  Custom
                                </span>
                              )}
                              <div style={{ fontSize: '12px', color: '#6b7280' }}>
                                ৳{parseFloat(item.productInfo?.price || item.Product?.price || 0).toFixed(2)}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{item.productInfo?.supplier || item.Product?.Company?.companyName || '-'}</td>
                        <td>
                          <strong style={{ fontSize: '16px' }}>{item.currentStock}</strong>
                        </td>
                        <td>{item.minimumStock}</td>
                        <td>
                          <span style={{ color: '#10b981', fontWeight: '600' }}>
                            {Number(item.manualSoldCount) || 0}
                          </span>
                        </td>
                        <td>{item.location || '-'}</td>
                        <td>{getStockStatusBadge(item.stockStatus)}</td>
                        <td>
                          {item.lastRestockedAt 
                            ? new Date(item.lastRestockedAt).toLocaleDateString()
                            : 'Never'
                          }
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '5px' }}>
                            <button
                              onClick={() => openRestockModal(item)}
                              className="btn btn-success btn-sm"
                              title="Restock"
                            >
                              +
                            </button>
                            <button
                              onClick={() => openEditModal(item)}
                              className="btn btn-secondary btn-sm"
                              title="Edit"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => handleDelete(item.id)}
                              className="btn btn-danger btn-sm"
                              title="Remove"
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        ) : (
          <>
            {/* 🆕 EXPIRED PRODUCTS TAB */}
            <div className="card">
              <h3 style={{ marginBottom: '15px' }}>Expired / Near-Expiry Products (Next 30 Days)</h3>
              
              {expiryLoading ? (
                <div className="loading-container">
                  <div className="loading-spinner"></div>
                  <p>Loading expired products...</p>
                </div>
              ) : expiredProducts.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">✅</div>
                  <h3>No Expired Products</h3>
                  <p>All your products are within expiry date!</p>
                </div>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Company</th>
                      <th>Current Stock</th>
                      <th>Expiry Date</th>
                      <th>Status</th>
                      <th>Return Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expiredProducts.map((item) => (
                      <tr key={item.id} style={{ 
                        backgroundColor: item.isExpired ? '#fee2e2' : item.daysUntilExpiry <= 7 ? '#fef3c7' : 'transparent'
                      }}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            {item.Product?.image ? (
                              <img
                                src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${item.Product.image}`}
                                alt={item.Product.name}
                                style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }}
                              />
                            ) : (
                              <div style={{ width: '40px', height: '40px', background: '#e5e7eb', borderRadius: '4px' }} />
                            )}
                            <div>
                              <strong>{item.Product?.name}</strong>
                              <div style={{ fontSize: '12px', color: '#6b7280' }}>
                                ৳{parseFloat(item.Product?.price || 0).toFixed(2)}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{item.Product?.Company?.companyName || '-'}</td>
                        <td>
                          <strong style={{ fontSize: '16px' }}>{item.currentStock}</strong>
                        </td>
                        <td>
                          {item.Product?.expiryDate 
                            ? new Date(item.Product.expiryDate).toLocaleDateString()
                            : 'N/A'
                          }
                        </td>
                        <td>{getExpiryStatusBadge(item)}</td>
                        <td>
                          {getReturnStatusBadge(item.expiryReturnStatus)}
                          {item.expiryReturnStatus === 'rejected' && item.expiryReturnRejectionReason && (
                            <div style={{ fontSize: '12px', color: '#991b1b', marginTop: '5px' }}>
                              Reason: {item.expiryReturnRejectionReason}
                            </div>
                          )}
                        </td>
                        <td>
                          {item.canRequestReturn ? (
                            <button
                              onClick={() => openExpiryReturnModal(item)}
                              className="btn btn-warning btn-sm"
                              title="Request Return"
                            >
                              🔄 Request Return
                            </button>
                          ) : item.expiryReturnStatus === 'requested' ? (
                            <span style={{ color: '#6b7280', fontSize: '13px' }}>
                              Awaiting company response
                            </span>
                          ) : item.expiryReturnStatus === 'approved' ? (
                            <span style={{ color: '#10b981', fontSize: '13px' }}>
                              ✅ Returned
                            </span>
                          ) : (
                            <span style={{ color: '#6b7280', fontSize: '13px' }}>
                              {item.currentStock === 0 ? 'Out of stock' : 'Cannot return'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {/* 🆕 EXPIRY RETURN REQUEST MODAL */}
        {showExpiryReturnModal && selectedExpiryItem && (
          <div className="modal-overlay" onClick={() => setShowExpiryReturnModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Request Expiry Return</h2>
                <button onClick={() => setShowExpiryReturnModal(false)} className="close-btn">×</button>
              </div>

              <form onSubmit={handleRequestExpiryReturn}>
                <div style={{ padding: '20px' }}>
                  <div style={{ 
                    backgroundColor: '#f3f4f6', 
                    padding: '15px', 
                    borderRadius: '5px',
                    marginBottom: '20px'
                  }}>
                    <p style={{ margin: '0 0 5px 0', fontWeight: 'bold' }}>
                      Product: {selectedExpiryItem.Product?.name}
                    </p>
                    <p style={{ margin: '0 0 5px 0', color: '#374151' }}>
                      Company: {selectedExpiryItem.Product?.Company?.companyName}
                    </p>
                    <p style={{ margin: '0 0 5px 0', color: '#374151' }}>
                      Current Stock: <strong>{selectedExpiryItem.currentStock}</strong> units
                    </p>
                    <p style={{ margin: '0', color: selectedExpiryItem.isExpired ? '#991b1b' : '#92400e' }}>
                      {selectedExpiryItem.isExpired 
                        ? `❌ Expired on ${new Date(selectedExpiryItem.Product.expiryDate).toLocaleDateString()}`
                        : `⏰ Expires in ${selectedExpiryItem.daysUntilExpiry} days`
                      }
                    </p>
                  </div>

                  <p style={{ marginBottom: '15px', color: '#6b7280' }}>
                    Request to return this expired/near-expiry product to the company. 
                    The company will review and approve/reject your request.
                  </p>
                  
                  <div className="form-group">
                    <label>Return Reason *</label>
                    <textarea
                      value={expiryReturnReason}
                      onChange={(e) => setExpiryReturnReason(e.target.value)}
                      className="textarea"
                      rows="4"
                      placeholder="e.g., Product expired, Near expiry date, Cannot sell..."
                      required
                    />
                  </div>

                  <div style={{ 
                    backgroundColor: '#fef3c7', 
                    padding: '15px', 
                    borderRadius: '5px',
                    marginTop: '15px',
                    fontSize: '14px'
                  }}>
                    <strong>⚠️ Return Policy:</strong>
                    <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
                      <li>Company approval is required</li>
                      <li>All {selectedExpiryItem.currentStock} units will be returned</li>
                      <li>Stock will be restored to company upon approval</li>
                      <li>Item will be removed from your inventory</li>
                    </ul>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', padding: '0 20px 20px' }}>
                  <button 
                    type="submit" 
                    className="btn btn-warning" 
                    style={{ flex: 1 }}
                  >
                    Submit Return Request
                  </button>
                  <button 
                    type="button"
                    onClick={() => setShowExpiryReturnModal(false)} 
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Add Product Modal */}
        {showAddModal && (
          <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Add Product to Inventory</h2>
                <button onClick={() => setShowAddModal(false)} className="close-btn">×</button>
              </div>

              <form onSubmit={handleAddToInventory}>
                {/* 10. ADD RADIO BUTTONS */}
                <div className="form-group">
                  <label>Product Type</label>
                  <div style={{ display: 'flex', gap: '20px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="productType"
                        value="platform"
                        checked={addData.productType === 'platform'}
                        onChange={(e) => setAddData({ ...addData, productType: e.target.value })}
                      />
                      Platform Product
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="productType"
                        value="custom"
                        checked={addData.productType === 'custom'}
                        onChange={(e) => setAddData({ ...addData, productType: e.target.value })}
                      />
                      Custom Product
                    </label>
                  </div>
                </div>

                {addData.productType === 'platform' ? (
                  <div className="form-group">
                    <label>Platform Product *</label>
                    <select
                      value={addData.productId}
                      onChange={(e) => setAddData({ ...addData, productId: e.target.value })}
                      className="input"
                      required
                    >
                      <option value="">Select a product</option>
                      {availableProducts.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name} - {p.Company?.companyName}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="form-group">
                    <button
                      type="button"
                      onClick={() => setShowCustomProductModal(true)}
                      className="btn btn-secondary"
                      style={{ marginBottom: '10px' }}
                    >
                      + Create New Custom Product
                    </button>
                    <label>Or Select Existing Custom Product *</label>
                    <select
                      value={addData.customProductId}
                      onChange={(e) => setAddData({ ...addData, customProductId: e.target.value })}
                      className="input"
                      required
                    >
                      <option value="">Select a custom product</option>
                      {customProducts.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name} - {p.supplier}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="form-group">
                  <label>Initial Quantity *</label>
                  <input
                    type="number"
                    value={addData.quantity}
                    onChange={(e) => setAddData({ ...addData, quantity: e.target.value })}
                    className="input"
                    min="0"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Minimum Stock Level</label>
                  <input
                    type="number"
                    value={addData.minimumStock}
                    onChange={(e) => setAddData({ ...addData, minimumStock: e.target.value })}
                    className="input"
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label>Storage Location</label>
                  <input
                    type="text"
                    value={addData.location}
                    onChange={(e) => setAddData({ ...addData, location: e.target.value })}
                    className="input"
                    placeholder="e.g., Shelf A1, Room 2"
                  />
                </div>

                <div className="form-group">
                  <label>Notes</label>
                  <textarea
                    value={addData.notes}
                    onChange={(e) => setAddData({ ...addData, notes: e.target.value })}
                    className="textarea"
                    rows="3"
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                    Add to Inventory
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Modal */}
        {showEditModal && selectedItem && (
          <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Edit Inventory Item</h2>
                <button onClick={() => setShowEditModal(false)} className="close-btn">×</button>
              </div>

              <div style={{ marginBottom: '20px', padding: '10px', background: '#f9fafb', borderRadius: '8px' }}>
                <strong>{selectedItem.productInfo?.name || selectedItem.Product?.name}</strong>
              </div>

              <form onSubmit={handleUpdateInventory}>
                <div className="form-group">
                  <label>Current Stock</label>
                  <input
                    type="number"
                    value={editData.currentStock}
                    onChange={(e) => {
                        const typed = parseInt(e.target.value);
                        const prevStock = Number(selectedItem.currentStock || 0);
                        const prevSold = Number(selectedItem.manualSoldCount || 0);

                        if (isNaN(typed)) return;

                        // if user sets a stock value, compute how that changes sold:
                        // stockDiff = prevStock - newStock. If positive => sold increased by stockDiff.
                        const newStock = Math.max(0, typed);
                        const stockDiff = prevStock - newStock;

                        let newSold = prevSold;
                        if (stockDiff > 0) {
                        // more sold happened
                        newSold = prevSold + stockDiff;
                        } else if (stockDiff < 0) {
                        // stock increased: reduce sold (but never below 0)
                        newSold = Math.max(0, prevSold - Math.abs(stockDiff));
                        }

                        setEditData({
                        ...editData,
                        currentStock: newStock,
                        manualSoldCount: newSold
                        });
                    }}
                    className="input"
                  />
                
                  {parseInt(editData.currentStock) < 0 && (
                    <small style={{ color: 'red', fontWeight: '600' }}>
                    ⚠ Stock cannot be negative!
                    </small>
                  )}
                </div>


                <div className="form-group">
                  <label>Minimum Stock</label>
                  <input
                    type="number"
                    value={editData.minimumStock}
                    onChange={(e) => setEditData({ ...editData, minimumStock: e.target.value })}
                    className="input"
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label>Maximum Stock</label>
                  <input
                    type="number"
                    value={editData.maximumStock}
                    onChange={(e) => setEditData({ ...editData, maximumStock: e.target.value })}
                    className="input"
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label>Location</label>
                  <input
                    type="text"
                    value={editData.location}
                    onChange={(e) => setEditData({ ...editData, location: e.target.value })}
                    className="input"
                  />
                </div>

                <div className="form-group">
                  <label>Notes</label>
                  <textarea
                    value={editData.notes}
                    onChange={(e) => setEditData({ ...editData, notes: e.target.value })}
                    className="textarea"
                    rows="3"
                  />
                </div>

                {/* 11. ADD SOLD COUNT FIELD */}
                <div className="form-group">
                  <label>Sold Count (Manual)</label>
                  <input
                    type="number"
                    value={editData.manualSoldCount}
                    onChange={(e) => {
                        // parse typed value
                        const typed = parseInt(e.target.value || 0);
                        const prevSold = Number(selectedItem.manualSoldCount || 0);
                        const prevStock = Number(selectedItem.currentStock || 0);

                        // maximum possible sold = previous sold + available stock
                        const maxPossibleSold = prevSold + prevStock;

                        // cap the new sold to the maximum possible
                        let newSold = isNaN(typed) ? prevSold : typed;
                        let capped = false;
                        if (newSold > maxPossibleSold) {
                        newSold = maxPossibleSold;
                        capped = true;
                        }
                        if (newSold < 0) newSold = 0;

                        // compute resulting stock deterministically
                        const newStock = Math.max(0, prevStock - (newSold - prevSold));

                        setEditData({
                        ...editData,
                        manualSoldCount: newSold,
                        currentStock: newStock
                        });

                        // optionally show short user message if capped
                        if (capped) {
                        setMessage({ type: 'error', text: `Sold count capped to ${newSold} (only ${prevStock} units available).` });
                        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
                        }
                    }}
                    className="input"
                    min="0"
                  />


                  <small style={{ color: '#6b7280' }}>
                    Manually track units sold. (All products supported)
                  </small>
                </div>


                <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                    Update
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Restock Modal */}
        {showRestockModal && selectedItem && (
          <div className="modal-overlay" onClick={() => setShowRestockModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Restock Product</h2>
                <button onClick={() => setShowRestockModal(false)} className="close-btn">×</button>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <strong>{selectedItem.productInfo?.name || selectedItem.Product?.name}</strong>
                <p style={{ margin: '10px 0 0 0', color: '#6b7280' }}>
                  Current Stock: <strong>{selectedItem.currentStock}</strong>
                </p>
              </div>

              <form onSubmit={handleRestock}>
                <div className="form-group">
                  <label>Quantity to Add *</label>
                  <input
                    type="number"
                    value={restockQuantity}
                    onChange={(e) => setRestockQuantity(e.target.value)}
                    className="input"
                    min="1"
                    required
                    autoFocus
                  />
                  <small style={{ color: '#6b7280' }}>
                    New stock will be: {selectedItem.currentStock + (parseInt(restockQuantity) || 0)}
                  </small>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                  <button type="submit" className="btn btn-success" style={{ flex: 1 }}>
                    Restock
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRestockModal(false)}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Custom Product Creation Modal (12) */}
        {showCustomProductModal && (
          <div className="modal-overlay" onClick={() => setShowCustomProductModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Create Custom Product</h2>
                <button onClick={() => setShowCustomProductModal(false)} className="close-btn">×</button>
              </div>

              <form onSubmit={handleCreateCustomProduct}>
                <div className="form-group">
                  <label>Product Name *</label>
                  <input
                    type="text"
                    value={customProductData.name}
                    onChange={(e) => setCustomProductData({ ...customProductData, name: e.target.value })}
                    className="input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    value={customProductData.description}
                    onChange={(e) => setCustomProductData({ ...customProductData, description: e.target.value })}
                    className="textarea"
                    rows="3"
                  />
                </div>

                <div className="form-group">
                  <label>SKU</label>
                  <input
                    type="text"
                    value={customProductData.sku}
                    onChange={(e) => setCustomProductData({ ...customProductData, sku: e.target.value })}
                    className="input"
                  />
                </div>

                <div className="form-group">
                  <label>Price *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={customProductData.price}
                    onChange={(e) => setCustomProductData({ ...customProductData, price: e.target.value })}
                    className="input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Category</label>
                  <input
                    type="text"
                    value={customProductData.category}
                    onChange={(e) => setCustomProductData({ ...customProductData, category: e.target.value })}
                    className="input"
                    placeholder="e.g., Electronics, Stationery"
                  />
                </div>

                <div className="form-group">
                  <label>Supplier/Source</label>
                  <input
                    type="text"
                    value={customProductData.supplier}
                    onChange={(e) => setCustomProductData({ ...customProductData, supplier: e.target.value })}
                    className="input"
                    placeholder="e.g., Local Market, ABC Wholesale"
                  />
                </div>

                <div className="form-group">
                  <label>Product Image (Optional)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setCustomProductImage(e.target.files[0])}
                    className="input"
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                    Create Product
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCustomProductModal(false)}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
