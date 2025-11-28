// ==========================================
// FILE: backend/src/routes/customProductRoutes.js
// CREATE THIS NEW FILE
// ==========================================
const express = require('express');
const router = express.Router();
const customProductController = require('../controllers/customProductController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { productUpload } = require('../config/upload');

// All routes require storekeeper authentication
router.use(authenticate);
router.use(authorize('storekeeper'));

// Create custom product
router.post('/', 
  productUpload,
  customProductController.createCustomProduct
);

// Get storekeeper's custom products
router.get('/', 
  customProductController.getCustomProducts
);

// Update custom product
router.put('/:productId', 
  productUpload,
  customProductController.updateCustomProduct
);

// Delete custom product
router.delete('/:productId', 
  customProductController.deleteCustomProduct
);

module.exports = router;