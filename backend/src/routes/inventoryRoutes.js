// ==========================================
// FILE: backend/src/routes/inventoryRoutes.js
// CREATE THIS NEW FILE
// ==========================================
const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

// All routes require storekeeper authentication
router.use(authenticate);
router.use(authorize('storekeeper'));

// Get inventory dashboard
router.get('/dashboard', inventoryController.getInventoryDashboard);

// Get inventory statistics
router.get('/stats', inventoryController.getInventoryStats);

// Get low stock alerts
router.get('/low-stock', inventoryController.getLowStockAlerts);

// Add product to inventory
router.post('/add', inventoryController.addToInventory);

// Update inventory item
router.put('/:inventoryId', inventoryController.updateInventory);

// Restock inventory item
router.put('/:inventoryId/restock', inventoryController.restockInventory);

// Remove product from inventory
router.delete('/:inventoryId', inventoryController.removeFromInventory);
// Expired product management
router.get('/expired', inventoryController.getExpiredProducts);
router.post('/:inventoryId/expiry-return', inventoryController.requestExpiryReturn);

module.exports = router;