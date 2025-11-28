// ==========================================
// FILE: backend/src/routes/orderRoutes.js
// UPDATED - Integrated with payment system
// ==========================================
const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const paymentController = require('../controllers/paymentController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

// ============================================
// STOREKEEPER ROUTES
// ============================================

// @route   POST /api/orders
// @desc    Create a new order from the cart (now handled by payment system)
// @access  Private (Storekeeper)
// NOTE: Order creation is now done through /api/payments/initiate
router.post('/', 
  authenticate, 
  authorize('storekeeper'), 
  paymentController.initiatePayment
);

// @route   GET /api/orders/my-orders
// @desc    Get all orders for the logged-in storekeeper
// @access  Private (Storekeeper)
router.get('/my-orders', 
  authenticate, 
  authorize('storekeeper'), 
  orderController.getStorekeeperOrders
);

// @route   PUT /api/orders/:orderId/cancel
// @desc    Cancel an order (only before shipped)
// @access  Private (Storekeeper)
router.put('/:orderId/cancel', 
  authenticate, 
  authorize('storekeeper'), 
  orderController.cancelOrder
);

// @route   POST /api/orders/:orderId/return
// @desc    Request return for delivered order (within 4 days)
// @access  Private (Storekeeper)
router.post('/:orderId/return', 
  authenticate, 
  authorize('storekeeper'), 
  orderController.requestReturn
);

// ============================================
// COMPANY ROUTES
// ============================================

// @route   GET /api/orders/company
// @desc    Get all orders for company's products
// @access  Private (Company)
router.get('/company', 
  authenticate, 
  authorize('company'), 
  orderController.getCompanyOrders
);

// @route   GET /api/orders/company/stats
// @desc    Get order statistics for company
// @access  Private (Company)
router.get('/company/stats', 
  authenticate, 
  authorize('company'), 
  orderController.getCompanyOrderStats
);

// @route   PUT /api/orders/:orderId/status
// @desc    Update order status (pending -> processing -> shipped -> delivered)
// @access  Private (Company)
router.put('/:orderId/status', 
  authenticate, 
  authorize('company'), 
  orderController.updateOrderStatus
);

// @route   PUT /api/orders/:orderId/return/handle
// @desc    Approve or reject return request
// @access  Private (Company)
router.put('/:orderId/return/handle', 
  authenticate, 
  authorize('company'), 
  orderController.handleReturnRequest
);

module.exports = router;