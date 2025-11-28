// ==========================================
// FILE: frontend/src/App.jsx
// UPDATED: Added OrderSuccess route for COD
// ==========================================
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import CompanyDashboard from './pages/CompanyDashboard';
import CompanyOrders from './pages/CompanyOrders';
import CompanyAnalytics from './pages/CompanyAnalytics';
import CompanyChat from './pages/CompanyChat';
import StorekeeperDashboard from './pages/StorekeeperDashboard';
import CompaniesList from './pages/CompaniesList';
import CompanyProducts from './pages/CompanyProducts';
import Chat from './pages/Chat';
import AdminDashboard from './pages/AdminDashboard';
import MyOrders from './pages/MyOrders';
import AdminSettings from './pages/AdminSettings';
import Feedback from './pages/Feedback';
import AdminFeedback from './pages/AdminFeedback';
import ProductDetail from './pages/ProductDetail';
import CompanyQuestions from './pages/CompanyQuestions';
import CompanyReviews from './pages/CompanyReviews';
import StorekeeperInventory from './pages/StorekeeperInventory';
import Checkout from './pages/Checkout';
import PaymentSuccess from './pages/PaymentSuccess';
import PaymentFailed from './pages/PaymentFailed';
import OrderSuccess from './pages/OrderSuccess'; // ✅ NEW
import CompanyExpiryReturns from './pages/CompanyExpiryReturns';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          {/* Company Routes */}
          <Route path="/company" element={
            <PrivateRoute allowedRoles={['company']}>
              <CompanyDashboard />
            </PrivateRoute>
          } />
          
          <Route path="/company/orders" element={
            <PrivateRoute allowedRoles={['company']}>
              <CompanyOrders />
            </PrivateRoute>
          } />

          <Route path="/company/analytics" element={
            <PrivateRoute allowedRoles={['company']}>
              <CompanyAnalytics />
            </PrivateRoute>
          } />

          <Route path="/company/reviews" element={
            <PrivateRoute allowedRoles={['company']}>
              <CompanyReviews />
            </PrivateRoute>
          } />

          <Route path="/company/questions" element={
            <PrivateRoute allowedRoles={['company']}>
              <CompanyQuestions />
            </PrivateRoute>
          } />

          <Route path="/company/chat" element={
            <PrivateRoute allowedRoles={['company']}>
              <CompanyChat />
            </PrivateRoute>
          } />
          
          {/* Storekeeper Routes */}
          <Route path="/storekeeper" element={
            <PrivateRoute allowedRoles={['storekeeper']}>
              <StorekeeperDashboard />
            </PrivateRoute>
          } />

          <Route path="/product/:productId" element={
            <PrivateRoute allowedRoles={['storekeeper']}>
              <ProductDetail />
            </PrivateRoute>
          } />

          <Route path="/companies" element={
            <PrivateRoute allowedRoles={['storekeeper']}>
              <CompaniesList />
            </PrivateRoute>
          } />

          <Route path="/companies/:companyId/products" element={
            <PrivateRoute allowedRoles={['storekeeper']}>
              <CompanyProducts />
            </PrivateRoute>
          } />

          <Route path="/chat/:companyId" element={
            <PrivateRoute allowedRoles={['storekeeper']}>
              <Chat />
            </PrivateRoute>
          } />

          <Route path="/my-orders" element={
            <PrivateRoute allowedRoles={['storekeeper']}>
              <MyOrders />
            </PrivateRoute>
          } />

          {/* Checkout and Payment Routes */}
          <Route path="/checkout" element={
            <PrivateRoute allowedRoles={['storekeeper']}>
              <Checkout />
            </PrivateRoute>
          } />

          {/* ✅ Payment Success - For SSL Commerce / Mobile Banking */}
          <Route path="/payment-success" element={
            <PrivateRoute allowedRoles={['storekeeper']}>
              <PaymentSuccess />
            </PrivateRoute>
          } />

          {/* ✅ Order Success - For Cash on Delivery */}
          <Route path="/order-success" element={
            <PrivateRoute allowedRoles={['storekeeper']}>
              <OrderSuccess />
            </PrivateRoute>
          } />

          <Route path="/payment-failed" element={
            <PrivateRoute allowedRoles={['storekeeper']}>
              <PaymentFailed />
            </PrivateRoute>
          } />

          {/* Feedback Routes */}
          <Route path="/feedback" element={
            <PrivateRoute allowedRoles={['storekeeper', 'company']}>
              <Feedback />
            </PrivateRoute>
          } />
          
          {/* Admin Routes */}
          <Route path="/admin" element={
            <PrivateRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </PrivateRoute>
          } />

          <Route path="/admin/settings" element={
            <PrivateRoute allowedRoles={['admin']}>
              <AdminSettings />
            </PrivateRoute>
          } />

          <Route path="/admin/feedback" element={
            <PrivateRoute allowedRoles={['admin']}>
              <AdminFeedback />
            </PrivateRoute>
          } />

          <Route path="/inventory" element={
            <PrivateRoute allowedRoles={['storekeeper']}>
              <StorekeeperInventory />
            </PrivateRoute>
          } />
          <Route 
            path="/company/expiry-returns" 
            element={<CompanyExpiryReturns />} 
          />
          
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;