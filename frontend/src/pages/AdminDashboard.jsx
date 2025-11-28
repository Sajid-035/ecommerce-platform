import { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import './Dashboard.css';
import './Admin.css';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [activities, setActivities] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [userFilter, setUserFilter] = useState({ role: 'all', status: 'all', search: '' });
  const [selectedUser, setSelectedUser] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchStats();
    fetchActivities();
  }, []);

  // Run once when switching tabs
  useEffect(() => {
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'orders') fetchOrders();
  }, [activeTab]);

  // Debounce filter changes
  useEffect(() => {
    if (activeTab !== 'users') return;
    const delay = setTimeout(() => fetchUsers(), 300);
    return () => clearTimeout(delay);
  }, [userFilter]);


  const fetchStats = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/admin/stats`);
      setStats(response.data.stats);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const params = new URLSearchParams();
      if (userFilter.role !== 'all') params.append('role', userFilter.role);
      if (userFilter.status !== 'all') params.append('status', userFilter.status);
      if (userFilter.search) params.append('search', userFilter.search);

      const response = await axios.get(`${import.meta.env.VITE_API_URL}/admin/users?${params}`);
      setUsers(response.data.users);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/admin/orders`);
      setOrders(response.data.orders);
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  };

  const fetchActivities = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/admin/activities`);
      setActivities(response.data);
    } catch (error) {
      console.error('Error fetching activities:', error);
    }
  };

  const toggleUserStatus = async (userId) => {
    try {
      const response = await axios.put(`${import.meta.env.VITE_API_URL}/admin/users/${userId}/toggle-status`);
      setMessage({ type: 'success', text: response.data.message });
      fetchUsers();
      fetchStats();
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update status' });
    }
  };

  const toggleVerification = async (userId) => {
    try {
      const response = await axios.put(`${import.meta.env.VITE_API_URL}/admin/users/${userId}/toggle-verification`);
      setMessage({ type: 'success', text: response.data.message });
      fetchUsers();
      fetchStats();
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update verification' });
    }
  };

  const deleteUser = async (userId) => {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;

    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/admin/users/${userId}`);
      setMessage({ type: 'success', text: 'User deleted successfully' });
      fetchUsers();
      fetchStats();
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to delete user' });
    }
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="container">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="admin-header">
          <h1>Admin Dashboard</h1>
          <p className="admin-subtitle">Manage your e-commerce platform</p>
        </div>

        {message.text && (
          <div className={message.type === 'error' ? 'error' : 'success'}>
            {message.text}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="admin-tabs">
          <button 
            className={activeTab === 'overview' ? 'admin-tab active' : 'admin-tab'}
            onClick={() => setActiveTab('overview')}
          >
            📊 Overview
          </button>
          <button 
            className={activeTab === 'users' ? 'admin-tab active' : 'admin-tab'}
            onClick={() => setActiveTab('users')}
          >
            👥 Users
          </button>
          <button 
            className={activeTab === 'orders' ? 'admin-tab active' : 'admin-tab'}
            onClick={() => setActiveTab('orders')}
          >
            📦 Orders
          </button>
          <button 
            className={activeTab === 'activities' ? 'admin-tab active' : 'admin-tab'}
            onClick={() => setActiveTab('activities')}
          >
            🕐 Activities
          </button>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && stats && (
          <div className="admin-content">
            <h2>Platform Statistics</h2>
            
            {/* User Stats */}
            <div className="stats-section">
              <h3>👥 Users</h3>
              <div className="stats-grid">
                <div className="stat-card-admin">
                  <div className="stat-number">{stats.users.total}</div>
                  <div className="stat-label">Total Users</div>
                </div>
                <div className="stat-card-admin">
                  <div className="stat-number">{stats.users.companies}</div>
                  <div className="stat-label">Companies</div>
                </div>
                <div className="stat-card-admin">
                  <div className="stat-number">{stats.users.storekeepers}</div>
                  <div className="stat-label">Storekeepers</div>
                </div>
                <div className="stat-card-admin">
                  <div className="stat-number">{stats.users.active}</div>
                  <div className="stat-label">Active Users</div>
                </div>
                <div className="stat-card-admin">
                  <div className="stat-number">{stats.users.verifiedCompanies}</div>
                  <div className="stat-label">Verified Companies</div>
                </div>
                <div className="stat-card-admin">
                  <div className="stat-number">{stats.users.recentRegistrations}</div>
                  <div className="stat-label">New (30 days)</div>
                </div>
              </div>
            </div>

            {/* Product Stats */}
            <div className="stats-section">
              <h3>📦 Products</h3>
              <div className="stats-grid">
                <div className="stat-card-admin">
                  <div className="stat-number">{stats.products.total}</div>
                  <div className="stat-label">Total Products</div>
                </div>
                <div className="stat-card-admin">
                  <div className="stat-number">{stats.products.active}</div>
                  <div className="stat-label">Active Products</div>
                </div>
                <div className="stat-card-admin warning">
                  <div className="stat-number">{stats.products.lowStock}</div>
                  <div className="stat-label">Low Stock</div>
                </div>
              </div>
            </div>

            {/* Order Stats */}
            <div className="stats-section">
              <h3>🛒 Orders</h3>
              <div className="stats-grid">
                <div className="stat-card-admin">
                  <div className="stat-number">{stats.orders.total}</div>
                  <div className="stat-label">Total Orders</div>
                </div>
                <div className="stat-card-admin">
                  <div className="stat-number">{stats.orders.pending}</div>
                  <div className="stat-label">Pending</div>
                </div>
                <div className="stat-card-admin success">
                  <div className="stat-number">{stats.orders.delivered}</div>
                  <div className="stat-label">Delivered</div>
                </div>
                <div className="stat-card-admin revenue">
                  <div className="stat-number">৳{stats.orders.totalRevenue.toFixed(2)}</div>
                  <div className="stat-label">Total Revenue</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="admin-content">
            <div className="content-header">
              <h2>User Management</h2>
              <div className="filters">
                <select 
                  value={userFilter.role}
                  onChange={(e) => setUserFilter({...userFilter, role: e.target.value})}
                  className="input filter-input"
                >
                  <option value="all">All Roles</option>
                  <option value="company">Companies</option>
                  <option value="storekeeper">Storekeepers</option>
                  <option value="admin">Admins</option>
                </select>

                <select 
                  value={userFilter.status}
                  onChange={(e) => setUserFilter({...userFilter, status: e.target.value})}
                  className="input filter-input"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Suspended</option>
                </select>

                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={userFilter.search}
                  onChange={(e) => setUserFilter({...userFilter, search: e.target.value})}
                  className="input filter-input"
                />
              </div>
            </div>

            <div className="card">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Verified</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <strong>{user.name}</strong>
                        {user.Company && (
                          <div style={{ fontSize: '12px', color: '#6b7280' }}>
                            {user.Company.companyName}
                          </div>
                        )}
                      </td>
                      <td>{user.email}</td>
                      <td>
                        <span className={`badge badge-${
                          user.role === 'admin' ? 'danger' : 
                          user.role === 'company' ? 'primary' : 'info'
                        }`}>
                          {user.role.toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${user.isActive ? 'success' : 'danger'}`}>
                          {user.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td>
                        {user.role === 'company' && (
                          <span className={`badge badge-${user.isVerified ? 'success' : 'warning'}`}>
                            {user.isVerified ? 'Verified' : 'Unverified'}
                          </span>
                        )}
                      </td>
                      <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                      <td>
                        <div className="action-buttons">
                          <button
                            onClick={() => toggleUserStatus(user.id)}
                            className={`btn btn-sm ${user.isActive ? 'btn-warning' : 'btn-success'}`}
                            title={user.isActive ? 'Suspend' : 'Activate'}
                          >
                            {user.isActive ? '🚫' : '✓'}
                          </button>
                          {user.role === 'company' && (
                            <button
                              onClick={() => toggleVerification(user.id)}
                              className="btn btn-sm btn-info"
                              title={user.isVerified ? 'Unverify' : 'Verify'}
                            >
                              {user.isVerified ? '✓✓' : '✓'}
                            </button>
                          )}
                          <button
                            onClick={() => deleteUser(user.id)}
                            className="btn btn-sm btn-danger"
                            title="Delete"
                          >
                            🗑
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="admin-content">
            <h2>All Platform Orders</h2>
            <div className="card">
              <table className="table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Storekeeper</th>
                    <th>Company</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td>#{order.id.slice(0, 8)}</td>
                      <td>{order.storekeeper.name}</td>
                      <td>{order.Company.companyName}</td>
                      <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                      <td className="order-amount">৳{parseFloat(order.totalAmount).toFixed(2)}</td>
                      <td>
                        <span className={`badge badge-${
                          order.status === 'pending' ? 'warning' :
                          order.status === 'delivered' ? 'success' :
                          order.status === 'cancelled' ? 'danger' : 'info'
                        }`}>
                          {order.status.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Activities Tab */}
        {activeTab === 'activities' && activities && (
          <div className="admin-content">
            <h2>Recent Activities</h2>
            
            <div className="activity-grid">
              {/* Recent Users */}
              <div className="activity-card">
                <h3>👥 Recent Users</h3>
                <div className="activity-list">
                  {activities.recentUsers.map((user) => (
                    <div key={user.id} className="activity-item">
                      <div>
                        <strong>{user.name}</strong>
                        <span className={`badge badge-${user.role === 'company' ? 'primary' : 'info'}`} style={{marginLeft: '10px'}}>
                          {user.role}
                        </span>
                      </div>
                      <small>{new Date(user.createdAt).toLocaleString()}</small>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Orders */}
              <div className="activity-card">
                <h3>📦 Recent Orders</h3>
                <div className="activity-list">
                  {activities.recentOrders.map((order) => (
                    <div key={order.id} className="activity-item">
                      <div>
                        <strong>{order.storekeeper.name}</strong>
                        <span style={{color: '#10b981', marginLeft: '10px'}}>
                          ৳{parseFloat(order.totalAmount).toFixed(2)}
                        </span>
                      </div>
                      <small>{new Date(order.createdAt).toLocaleString()}</small>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Products */}
              <div className="activity-card">
                <h3>🛍️ Recent Products</h3>
                <div className="activity-list">
                  {activities.recentProducts.map((product) => (
                    <div key={product.id} className="activity-item">
                      <div>
                        <strong>{product.name}</strong>
                        <small style={{marginLeft: '10px', color: '#6b7280'}}>
                          by {product.Company.companyName}
                        </small>
                      </div>
                      <small>{new Date(product.createdAt).toLocaleString()}</small>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}