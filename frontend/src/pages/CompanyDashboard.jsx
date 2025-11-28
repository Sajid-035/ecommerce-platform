import { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import './Dashboard.css';

export default function CompanyDashboard() {
  const [products, setProducts] = useState([]);
  const [companyProfile, setCompanyProfile] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showModal, setShowModal] = useState(false); // Renamed for clarity
  const [editingProduct, setEditingProduct] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // State for product form
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    sku: '',
    expiryDate: '',
    reorderThreshold: '10'
  });

  // State for profile form
  const [logoPreview, setLogoPreview] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [profileData, setProfileData] = useState({
    companyName: '',
    description: '',
    address: '',
    phone: ''
  });

  useEffect(() => {
    fetchProducts();
    fetchCompanyProfile();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/products`);
      setProducts(response.data.products);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchCompanyProfile = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/companies/profile`);
      const company = response.data.company;
      setCompanyProfile(company);
      setProfileData({
        companyName: company.companyName || '',
        description: company.description || '',
        address: company.address || '',
        phone: company.phone || ''
      });
      if (company.logo) {
        setLogoPreview(`${import.meta.env.VITE_API_URL.replace('/api', '')}${company.logo}`);
      }
    } catch (error){
      console.error('Error fetching company profile:', error);
    }
  };

  // Profile Modal Handlers
  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setMessage({ type: 'error', text: 'Logo size must be less than 2MB' });
        return;
      }
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        setMessage({ type: 'error', text: 'Only JPEG, PNG, GIF, and WebP images are allowed' });
        return;
      }
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setLogoPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleProfileChange = (e) => {
    setProfileData({ ...profileData, [e.target.name]: e.target.value });
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    const submitData = new FormData();
    submitData.append('companyName', profileData.companyName);
    submitData.append('description', profileData.description);
    submitData.append('address', profileData.address);
    submitData.append('phone', profileData.phone);
    if (logoFile) {
      submitData.append('logo', logoFile);
    }

    try {
      await axios.put(`${import.meta.env.VITE_API_URL}/companies/profile`, submitData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      fetchCompanyProfile();
      setShowProfileModal(false);
      setLogoFile(null);
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update profile' });
    } finally {
      setLoading(false);
    }
  };

  // Product Modal Handlers
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setMessage({ type: 'error', text: 'Image size must be less than 5MB' });
        return;
      }
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        setMessage({ type: 'error', text: 'Only JPEG, PNG, GIF, and WebP images are allowed' });
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    const submitData = new FormData();
    Object.keys(formData).forEach(key => submitData.append(key, formData[key]));
    if (imageFile) {
      submitData.append('image', imageFile);
    }

    try {
      if (editingProduct) {
        await axios.put(`${import.meta.env.VITE_API_URL}/products/${editingProduct.id}`, submitData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setMessage({ type: 'success', text: 'Product updated successfully!' });
      } else {
        await axios.post(`${import.meta.env.VITE_API_URL}/products`, submitData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setMessage({ type: 'success', text: 'Product created successfully!' });
      }
      fetchProducts();
      closeModal();
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Operation failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description || '',
      price: product.price,
      stock: product.stock,
      sku: product.sku || '',
      expiryDate: product.expiryDate ? product.expiryDate.split('T')[0] : '',
      reorderThreshold: product.reorderThreshold || '10'
    });
    if (product.image) {
      setImagePreview(`${import.meta.env.VITE_API_URL.replace('/api', '')}${product.image}`);
    } else {
      setImagePreview(null);
    }
    setImageFile(null);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/products/${id}`);
      setMessage({ type: 'success', text: 'Product deleted successfully!' });
      fetchProducts();
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Delete failed' });
    }
  };

  const openModal = () => {
    setEditingProduct(null);
    setFormData({
      name: '', description: '', price: '', stock: '', sku: '',
      expiryDate: '', reorderThreshold: '10'
    });
    setImagePreview(null);
    setImageFile(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingProduct(null);
    // Reset states if needed
  };

  return (
    <div>
      <Navbar />
      <div className="container">
        {/* Company Profile Header */}
        <div className="company-profile-header">
          <div className="profile-info">
            {logoPreview ? (
              <img src={logoPreview} alt="Company Logo" className="company-logo-display" />
            ) : (
              <div className="company-logo-placeholder">
                {companyProfile?.companyName?.charAt(0) || 'C'}
              </div>
            )}
            <div>
              <h1>
                {companyProfile?.companyName || 'Company Name'}
                {companyProfile?.User?.isVerified && (
                  <span className="verified-badge" title="Verified Company">✓</span>
                )}
              </h1>
              <p className="company-desc">{companyProfile?.description || 'No description provided.'}</p>
              <button onClick={() => setShowProfileModal(true)} className="btn btn-secondary btn-sm">
                Edit Profile
              </button>
            </div>
          </div>
        </div>

        {/* Products Section */}
        <div className="dashboard-header">
          <h2>My Products</h2>
          <button onClick={openModal} className="btn btn-primary">
            Add New Product
          </button>
        </div>

        {message.text && (
          <div className={message.type === 'error' ? 'error' : 'success'}>
            {message.text}
          </div>
        )}

        <div className="card">
          {products.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
              No products yet. Click "Add New Product" to get started!
            </p>
          ) : (
            <div className="product-grid-company">
              {products.map((product) => (
                <div key={product.id} className="product-card-company">
                  <div className="product-image-container">
                    {product.image ? (
                      <img
                        src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${product.image}`}
                        alt={product.name}
                        className="product-img"
                      />
                    ) : (
                      <div className="product-image-placeholder">No Image</div>
                    )}
                    {product.stock < product.reorderThreshold && (
                      <span className="product-badge-overlay badge badge-warning">Low Stock</span>
                    )}
                  </div>
                  <div className="product-card-content">
                    <h3>{product.name}</h3>
                    {product.sku && <p className="product-sku">SKU: {product.sku}</p>}
                    {product.description && <p className="product-description">{product.description}</p>}
                    <div className="product-details-grid">
                      <div className="detail-item">
                        <span className="detail-label">Price:</span>
                        <span className="detail-value price">৳{product.price}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Stock:</span>
                        <span className={`badge ${product.stock < product.reorderThreshold ? 'badge-warning' : 'badge-success'}`}>
                          {product.stock}
                        </span>
                      </div>
                    </div>
                    <div className="product-actions">
                      <button onClick={() => handleEdit(product)} className="btn btn-secondary">Edit</button>
                      <button onClick={() => handleDelete(product.id)} className="btn btn-danger">Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Profile Edit Modal */}
      {showProfileModal && (
        <div className="modal-overlay" onClick={() => setShowProfileModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Company Profile</h2>
              <button onClick={() => setShowProfileModal(false)} className="close-btn">×</button>
            </div>
            <form onSubmit={handleProfileSubmit}>
              <div className="form-group">
                <label>Company Logo</label>
                <div className="logo-upload-container">
                  {logoPreview && <div className="logo-preview"><img src={logoPreview} alt="Logo Preview" /></div>}
                  <input type="file" accept="image/*" onChange={handleLogoChange} className="input" id="logo-upload" />
                  <label htmlFor="logo-upload" className="btn btn-secondary upload-btn">
                    {logoPreview ? 'Change Logo' : 'Upload Logo'}
                  </label>
                  <small style={{ display: 'block', marginTop: '5px', color: '#6b7280' }}>Max 2MB • JPEG, PNG, GIF, WebP</small>
                </div>
              </div>
              <div className="form-group">
                <label>Company Name *</label>
                <input type="text" name="companyName" value={profileData.companyName} onChange={handleProfileChange} className="input" required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea name="description" value={profileData.description} onChange={handleProfileChange} className="textarea" />
              </div>
              <div className="form-group">
                <label>Address</label>
                <textarea name="address" value={profileData.address} onChange={handleProfileChange} className="textarea" />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input type="tel" name="phone" value={profileData.phone} onChange={handleProfileChange} className="input" />
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button type="submit" disabled={loading} className="btn btn-primary" style={{ flex: 1 }}>
                  {loading ? 'Saving...' : 'Save Profile'}
                </button>
                <button type="button" onClick={() => setShowProfileModal(false)} className="btn btn-secondary">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
              <button onClick={closeModal} className="close-btn">×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Product Image</label>
                <div className="image-upload-container">
                  {imagePreview && <div className="image-preview"><img src={imagePreview} alt="Preview" /></div>}
                  <input type="file" accept="image/*" onChange={handleImageChange} className="input" id="image-upload" />
                  <label htmlFor="image-upload" className="btn btn-secondary upload-btn">
                    {imagePreview ? 'Change Image' : 'Choose Image'}
                  </label>
                  <small style={{ display: 'block', marginTop: '5px', color: '#6b7280' }}>Accepted: JPEG, PNG, GIF, WebP (Max 5MB)</small>
                </div>
              </div>
              <div className="form-group">
                <label>Product Name *</label>
                <input type="text" name="name" value={formData.name} onChange={handleChange} className="input" required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} className="textarea" />
              </div>
              <div className="grid grid-2">
                <div className="form-group">
                  <label>Price *</label>
                  <input type="number" name="price" value={formData.price} onChange={handleChange} className="input" step="0.01" min="0" required />
                </div>
                <div className="form-group">
                  <label>Stock *</label>
                  <input type="number" name="stock" value={formData.stock} onChange={handleChange} className="input" min="0" required />
                </div>
              </div>
              <div className="grid grid-2">
                <div className="form-group">
                  <label>SKU</label>
                  <input type="text" name="sku" value={formData.sku} onChange={handleChange} className="input" />
                </div>
                <div className="form-group">
                  <label>Reorder Threshold</label>
                  <input type="number" name="reorderThreshold" value={formData.reorderThreshold} onChange={handleChange} className="input" min="0" />
                </div>
              </div>
              <div className="form-group">
                <label>Expiry Date</label>
                <input type="date" name="expiryDate" value={formData.expiryDate} onChange={handleChange} className="input" />
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button type="submit" disabled={loading} className="btn btn-primary" style={{ flex: 1 }}>
                  {loading ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}
                </button>
                <button type="button" onClick={closeModal} className="btn btn-secondary">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}