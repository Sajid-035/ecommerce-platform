// ==========================================
// FILE: backend/src/routes/paymentRoutes.js
// FIXED - Added GET routes for SSL Commerce callbacks
// ==========================================
const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

// @route   POST /api/payments/initiate
// @desc    Initiate payment for selected companies
// @access  Private (Storekeeper)
router.post('/initiate', 
  authenticate, 
  authorize('storekeeper'), 
  paymentController.initiatePayment
);

// ✅ SSL Commerce success callback - BOTH POST and GET
// @route   POST/GET /api/payments/success
// @desc    SSL Commerce success callback
// @access  Public (SSL Commerce callback)
router.post('/success', paymentController.paymentSuccess);
router.get('/success', paymentController.paymentSuccess); // ✅ ADDED

// ✅ SSL Commerce fail callback - BOTH POST and GET
// @route   POST/GET /api/payments/fail
// @desc    SSL Commerce fail callback
// @access  Public (SSL Commerce callback)
router.post('/fail', paymentController.paymentFail);
router.get('/fail', paymentController.paymentFail); // ✅ ADDED

// ✅ SSL Commerce cancel callback - BOTH POST and GET
// @route   POST/GET /api/payments/cancel
// @desc    SSL Commerce cancel callback
// @access  Public (SSL Commerce callback)
router.post('/cancel', paymentController.paymentCancel);
router.get('/cancel', paymentController.paymentCancel); // ✅ ADDED

// @route   POST /api/payments/ipn
// @desc    SSL Commerce IPN callback
// @access  Public (SSL Commerce callback)
router.post('/ipn', paymentController.paymentIPN);

// @route   GET /api/payments/:paymentId
// @desc    Get payment details
// @access  Private (Storekeeper, Admin)
router.get('/:paymentId', 
  authenticate, 
  paymentController.getPaymentDetails
);

module.exports = router;