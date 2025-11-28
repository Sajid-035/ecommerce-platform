const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

router.get('/company', 
  authenticate, 
  authorize('company'), 
  analyticsController.getCompanyAnalytics
);

router.get('/storekeeper', 
  authenticate, 
  authorize('storekeeper'), 
  analyticsController.getStorekeeperAnalytics
);

module.exports = router;