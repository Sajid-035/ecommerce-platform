// ==========================================
// FILE: backend/src/routes/companyRoutes.js
// ==========================================
const express = require('express');
const router = express.Router();
const companyController = require('../controllers/companyController');
const inventoryController = require('../controllers/inventoryController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { logoUpload } = require('../config/upload');

// Expiry return management (Company) - MUST BE BEFORE OTHER ROUTES
router.get('/expiry-returns/pending-count', 
  authenticate, 
  authorize('company'), 
  inventoryController.getPendingExpiryReturnCount
);

router.get('/expiry-returns', 
  authenticate, 
  authorize('company'), 
  inventoryController.getCompanyExpiryReturns
);

router.put('/expiry-returns/:inventoryId/handle', 
  authenticate, 
  authorize('company'), 
  inventoryController.handleExpiryReturn
);

// Other company routes below
router.get('/all', 
  authenticate, 
  authorize('storekeeper'), 
  companyController.getAllCompanies
);

router.get('/profile', 
  authenticate, 
  authorize('company'), 
  companyController.getCompanyProfile
);

router.put('/profile', 
  authenticate, 
  authorize('company'), 
  logoUpload,
  companyController.updateCompanyProfile
);

// Get company products (for storekeepers)
router.get('/:companyId/products', 
  authenticate, 
  authorize('storekeeper'), 
  companyController.getCompanyProducts
);

module.exports = router;