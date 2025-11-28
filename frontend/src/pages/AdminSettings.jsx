import { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import './Dashboard.css';

export default function AdminSettings() {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [editValues, setEditValues] = useState({});

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/settings`);
      setSettings(response.data.settings);
      setEditValues(response.data.settings);
    } catch (error) {
      console.error('Error fetching settings:', error);
      setMessage({ type: 'error', text: 'Failed to load settings' });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key, value) => {
    setEditValues({
      ...editValues,
      [key]: value
    });
  };

  const handleSave = async (key, type) => {
    setSaving(true);
    try {
      await axios.put(`${import.meta.env.VITE_API_URL}/settings`, {
        key,
        value: editValues[key],
        type
      });

      setMessage({ type: 'success', text: 'Setting updated successfully!' });
      fetchSettings();
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to update setting' });
    } finally {
      setSaving(false);
    }
  };

  const initializeDefaults = async () => {
    if (!confirm('This will reset all settings to defaults. Continue?')) return;
    
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/settings/initialize`);
      setMessage({ type: 'success', text: 'Settings initialized!' });
      fetchSettings();
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to initialize settings' });
    }
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="container">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading settings...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="dashboard-header">
          <h1>⚙️ Global Settings</h1>
          <button onClick={initializeDefaults} className="btn btn-secondary">
            Initialize Defaults
          </button>
        </div>

        {message.text && (
          <div className={message.type === 'error' ? 'error' : 'success'}>
            {message.text}
          </div>
        )}

        {/* Commission & Fees */}
        <div className="settings-section">
          <h3>💰 Commission & Fees</h3>
          
          <div className="settings-row">
            <div>
              <div className="settings-label">Platform Commission</div>
              <div className="settings-value">Percentage charged on each sale</div>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <input
                type="number"
                value={editValues.commission_rate || 0}
                onChange={(e) => handleChange('commission_rate', e.target.value)}
                className="input settings-input"
                min="0"
                max="100"
                step="0.1"
              />
              <span>%</span>
              <button 
                onClick={() => handleSave('commission_rate', 'number')}
                className="btn btn-primary btn-sm"
                disabled={saving}
              >
                Save
              </button>
            </div>
          </div>

          <div className="settings-row">
            <div>
              <div className="settings-label">Payment Processing Fee</div>
              <div className="settings-value">Fee for payment transactions</div>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <input
                type="number"
                value={editValues.payment_fee || 0}
                onChange={(e) => handleChange('payment_fee', e.target.value)}
                className="input settings-input"
                min="0"
                max="100"
                step="0.1"
              />
              <span>%</span>
              <button 
                onClick={() => handleSave('payment_fee', 'number')}
                className="btn btn-primary btn-sm"
                disabled={saving}
              >
                Save
              </button>
            </div>
          </div>
        </div>

        {/* Order Limits */}
        <div className="settings-section">
          <h3>📦 Order Limits</h3>
          
          <div className="settings-row">
            <div>
              <div className="settings-label">Minimum Order Amount</div>
              <div className="settings-value">Minimum value per order</div>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <span>৳</span>
              <input
                type="number"
                value={editValues.min_order_amount || 0}
                onChange={(e) => handleChange('min_order_amount', e.target.value)}
                className="input settings-input"
                min="0"
              />
              <button 
                onClick={() => handleSave('min_order_amount', 'number')}
                className="btn btn-primary btn-sm"
                disabled={saving}
              >
                Save
              </button>
            </div>
          </div>

          <div className="settings-row">
            <div>
              <div className="settings-label">Maximum Order Amount</div>
              <div className="settings-value">Maximum value per order</div>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <span>৳</span>
              <input
                type="number"
                value={editValues.max_order_amount || 0}
                onChange={(e) => handleChange('max_order_amount', e.target.value)}
                className="input settings-input"
                min="0"
              />
              <button 
                onClick={() => handleSave('max_order_amount', 'number')}
                className="btn btn-primary btn-sm"
                disabled={saving}
              >
                Save
              </button>
            </div>
          </div>
        </div>

        {/* Returns Policy */}
        <div className="settings-section">
          <h3>🔄 Returns & Refunds</h3>
          
          <div className="settings-row">
            <div>
              <div className="settings-label">Allow Returns</div>
              <div className="settings-value">Enable order returns</div>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <select
                value={editValues.allow_returns || 'false'}
                onChange={(e) => handleChange('allow_returns', e.target.value)}
                className="input settings-input"
              >
                <option value="true">Enabled</option>
                <option value="false">Disabled</option>
              </select>
              <button 
                onClick={() => handleSave('allow_returns', 'boolean')}
                className="btn btn-primary btn-sm"
                disabled={saving}
              >
                Save
              </button>
            </div>
          </div>

          <div className="settings-row">
            <div>
              <div className="settings-label">Return Window</div>
              <div className="settings-value">Days allowed for returns</div>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <input
                type="number"
                value={editValues.return_window_days || 7}
                onChange={(e) => handleChange('return_window_days', e.target.value)}
                className="input settings-input"
                min="1"
                max="90"
              />
              <span>days</span>
              <button 
                onClick={() => handleSave('return_window_days', 'number')}
                className="btn btn-primary btn-sm"
                disabled={saving}
              >
                Save
              </button>
            </div>
          </div>
        </div>

        {/* Platform Info */}
        <div className="settings-section">
          <h3>ℹ️ Platform Information</h3>
          
          <div className="settings-row">
            <div>
              <div className="settings-label">Platform Name</div>
              <div className="settings-value">Display name of the platform</div>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <input
                type="text"
                value={editValues.platform_name || ''}
                onChange={(e) => handleChange('platform_name', e.target.value)}
                className="input settings-input"
              />
              <button 
                onClick={() => handleSave('platform_name', 'string')}
                className="btn btn-primary btn-sm"
                disabled={saving}
              >
                Save
              </button>
            </div>
          </div>

          <div className="settings-row">
            <div>
              <div className="settings-label">Support Email</div>
              <div className="settings-value">Contact email for support</div>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <input
                type="email"
                value={editValues.support_email || ''}
                onChange={(e) => handleChange('support_email', e.target.value)}
                className="input settings-input"
              />
              <button 
                onClick={() => handleSave('support_email', 'string')}
                className="btn btn-primary btn-sm"
                disabled={saving}
              >
                Save
              </button>
            </div>
          </div>

          <div className="settings-row">
            <div>
              <div className="settings-label">Maintenance Mode</div>
              <div className="settings-value">Temporarily disable platform access</div>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <select
                value={editValues.maintenance_mode || 'false'}
                onChange={(e) => handleChange('maintenance_mode', e.target.value)}
                className="input settings-input"
              >
                <option value="false">Off</option>
                <option value="true">On</option>
              </select>
              <button 
                onClick={() => handleSave('maintenance_mode', 'boolean')}
                className="btn btn-primary btn-sm"
                disabled={saving}
              >
                Save
              </button>
            </div>
          </div>
        </div>

        {/* Current Settings Summary */}
        <div className="card">
          <h3>📊 Current Configuration</h3>
          <div className="summary-grid">
            <div className="summary-item">
              <span className="commission-badge">{settings.commission_rate || 0}%</span>
              <span>Commission</span>
            </div>
            <div className="summary-item">
              <span className="commission-badge">{settings.payment_fee || 0}%</span>
              <span>Payment Fee</span>
            </div>
            <div className="summary-item">
              <span className="commission-badge">৳{settings.min_order_amount || 0}</span>
              <span>Min Order</span>
            </div>
            <div className="summary-item">
              <span className="commission-badge">৳{settings.max_order_amount || 0}</span>
              <span>Max Order</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}