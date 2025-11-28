const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

router.get('/', 
  authenticate, 
  authorize('admin'), 
  settingsController.getAllSettings
);

router.put('/', 
  authenticate, 
  authorize('admin'), 
  settingsController.updateSetting
);

router.post('/initialize', 
  authenticate, 
  authorize('admin'), 
  settingsController.initializeSettings
);

module.exports = router;