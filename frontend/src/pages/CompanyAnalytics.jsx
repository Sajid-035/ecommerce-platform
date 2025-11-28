import { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import './Dashboard.css';
import './Analytics.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

export default function CompanyAnalytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30'); // days

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  const fetchAnalytics = async () => {
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(dateRange));

      const response = await axios.get(`${import.meta.env.VITE_API_URL}/analytics/company`, {
        params: {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString()
        }
      });

      setAnalytics(response.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="container">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading analytics...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div>
        <Navbar />
        <div className="container">
          <div className="error">Failed to load analytics</div>
        </div>
      </div>
    );
  }

  // Prepare revenue trend chart data
  const revenueTrendData = {
    labels: analytics.revenueTrend.map(item => 
      new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    ),
    datasets: [
      {
        label: 'Revenue',
        data: analytics.revenueTrend.map(item => parseFloat(item.revenue)),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
        fill: true
      }
    ]
  };

  // Prepare revenue by status chart data
  const revenueByStatusData = {
    labels: ['Pending', 'Accepted', 'Shipped', 'Delivered'],
    datasets: [
      {
        data: [
          analytics.revenueByStatus.pending,
          analytics.revenueByStatus.accepted,
          analytics.revenueByStatus.shipped,
          analytics.revenueByStatus.delivered
        ],
        backgroundColor: [
          'rgba(251, 191, 36, 0.8)',
          'rgba(59, 130, 246, 0.8)',
          'rgba(139, 92, 246, 0.8)',
          'rgba(16, 185, 129, 0.8)'
        ],
        borderColor: [
          'rgb(251, 191, 36)',
          'rgb(59, 130, 246)',
          'rgb(139, 92, 246)',
          'rgb(16, 185, 129)'
        ],
        borderWidth: 2
      }
    ]
  };

  // Best selling products chart
  const bestSellingData = {
    labels: analytics.bestSelling.slice(0, 5).map(item => item.Product.name),
    datasets: [
      {
        label: 'Units Sold',
        data: analytics.bestSelling.slice(0, 5).map(item => parseInt(item.totalSold)),
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        borderColor: 'rgb(59, 130, 246)',
        borderWidth: 1
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      }
    },
    scales: {
      y: {
        beginAtZero: true
      }
    }
  };

  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="analytics-header">
          <h1>📊 Sales Analytics</h1>
          <div className="date-range-selector">
            <label>Time Period:</label>
            <select 
              value={dateRange} 
              onChange={(e) => setDateRange(e.target.value)}
              className="input"
            >
              <option value="7">Last 7 Days</option>
              <option value="30">Last 30 Days</option>
              <option value="60">Last 60 Days</option>
              <option value="90">Last 90 Days</option>
            </select>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="analytics-summary">
          <div className="summary-card revenue">
            <div className="summary-icon">💰</div>
            <div className="summary-content">
              <h3>৳{analytics.summary.totalRevenue.toFixed(2)}</h3>
              <p>Total Revenue</p>
            </div>
          </div>

          <div className="summary-card orders">
            <div className="summary-icon">📦</div>
            <div className="summary-content">
              <h3>{analytics.summary.totalOrders}</h3>
              <p>Total Orders</p>
            </div>
          </div>

          <div className="summary-card products">
            <div className="summary-icon">🛍️</div>
            <div className="summary-content">
              <h3>{analytics.summary.productCount}</h3>
              <p>Active Products</p>
            </div>
          </div>

          <div className="summary-card lowstock">
            <div className="summary-icon">⚠️</div>
            <div className="summary-content">
              <h3>{analytics.summary.lowStockProducts}</h3>
              <p>Low Stock Alerts</p>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="charts-grid">
          {/* Revenue Trend */}
          <div className="chart-card full-width">
            <h3>Revenue Trend</h3>
            <div className="chart-container">
              <Line data={revenueTrendData} options={chartOptions} />
            </div>
          </div>

          {/* Revenue by Status */}
          <div className="chart-card">
            <h3>Revenue by Order Status</h3>
            <div className="chart-container">
              <Doughnut 
                data={revenueByStatusData} 
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom'
                    }
                  }
                }}
              />
            </div>
          </div>

          {/* Best Selling Products */}
          <div className="chart-card">
            <h3>Top 5 Best Sellers</h3>
            <div className="chart-container">
              <Bar data={bestSellingData} options={chartOptions} />
            </div>
          </div>
        </div>

        {/* Best Selling Products Table */}
        <div className="card">
          <h2>Best Selling Products</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Units Sold</th>
                <th>Revenue</th>
                <th>Current Stock</th>
                <th>Price</th>
              </tr>
            </thead>
            <tbody>
              {analytics.bestSelling.map((item) => (
                <tr key={item.productId}>
                  <td><strong>{item.Product.name}</strong></td>
                  <td>{item.totalSold}</td>
                  <td className="order-amount">৳{parseFloat(item.totalRevenue).toFixed(2)}</td>
                  <td>
                    <span className={`badge ${
                      item.Product.stock > 10 ? 'badge-success' : 'badge-warning'
                    }`}>
                      {item.Product.stock}
                    </span>
                  </td>
                  <td>৳{parseFloat(item.Product.price).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}