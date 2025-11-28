const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

// All routes require admin role
router.use(authenticate);
router.use(authorize('admin'));

// User management
router.get('/users', adminController.getAllUsers);
router.get('/users/:id', adminController.getUserById);
router.put('/users/:id/toggle-status', adminController.toggleUserStatus);
router.put('/users/:id/toggle-verification', adminController.toggleCompanyVerification);
router.delete('/users/:id', adminController.deleteUser);

// Statistics
router.get('/stats', adminController.getPlatformStats);

// Orders
router.get('/orders', adminController.getAllOrders);

// Activities
router.get('/activities', adminController.getRecentActivities);

module.exports = router;