const express = require('express');
const router = express.Router();
const feedbackController = require('../controllers/feedbackController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

// User routes
router.post('/', 
  authenticate, 
  feedbackController.submitFeedback
);

router.get('/my-feedback', 
  authenticate, 
  feedbackController.getUserFeedback
);

// Admin routes
router.get('/all', 
  authenticate, 
  authorize('admin'), 
  feedbackController.getAllFeedback
);

router.put('/:id', 
  authenticate, 
  authorize('admin'), 
  feedbackController.updateFeedbackStatus
);

module.exports = router;