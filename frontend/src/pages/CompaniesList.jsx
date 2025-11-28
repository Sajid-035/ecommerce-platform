// ==========================================
// FILE: frontend/src/pages/CompaniesList.jsx
// CREATE THIS NEW FILE
// ==========================================
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import './Dashboard.css';

export default function CompaniesList() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/companies/all`);
      setCompanies(response.data.companies);
    } catch (error) {
      console.error('Error fetching companies:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCompanies = companies.filter(company =>
    company.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    company.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="dashboard-header">
          <h1>🏢 Browse Companies</h1>
          <input
            type="text"
            placeholder="Search companies..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input"
            style={{ width: '300px' }}
          />
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading companies...</p>
          </div>
        ) : filteredCompanies.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-icon">🏢</div>
            <h3>No companies found</h3>
            <p>Try adjusting your search</p>
          </div>
        ) : (
          <div className="product-grid">
            {filteredCompanies.map((company) => (
              <div key={company.id} className="product-card" style={{ cursor: 'pointer' }}>
                <div className="product-image-wrapper">
                  {company.logo ? (
                    <img
                      src={`${import.meta.env.VITE_API_URL.replace('/api', '')}${company.logo}`}
                      alt={company.companyName}
                      className="product-img"
                      style={{ objectFit: 'contain' }}
                    />
                  ) : (
                    <div className="product-image-placeholder">
                      {company.companyName.charAt(0)}
                    </div>
                  )}
                  {company.User?.isVerified && (
                    <div className="product-badge-container">
                      <span className="badge badge-success" title="Verified Company">
                        ✓ Verified
                      </span>
                    </div>
                  )}
                </div>

                <h3>{company.companyName}</h3>
                {company.description && (
                  <p className="product-description">{company.description}</p>
                )}
                
                <div style={{ marginTop: '10px' }}>
                  {company.address && (
                    <p style={{ fontSize: '13px', color: '#6b7280', margin: '5px 0' }}>
                      📍 {company.address}
                    </p>
                  )}
                  {company.phone && (
                    <p style={{ fontSize: '13px', color: '#6b7280', margin: '5px 0' }}>
                      📞 {company.phone}
                    </p>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
                  <button
                    onClick={() => navigate(`/companies/${company.id}/products`)}
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                  >
                    View Products
                  </button>
                  <button
                    onClick={() => navigate(`/chat/${company.id}`)}
                    className="btn btn-secondary"
                    style={{ flex: 1 }}
                  >
                    💬 Chat
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}