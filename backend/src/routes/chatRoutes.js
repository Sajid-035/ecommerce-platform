// ==========================================
// FILE: backend/src/routes/chatRoutes.js
// CREATE THIS NEW FILE
// ==========================================
const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

// Send message (both storekeeper and company)
router.post('/send', 
  authenticate, 
  chatController.sendMessage
);

// Get conversation
router.get('/conversation/:companyId', 
  authenticate, 
  chatController.getConversation
);

// Get all conversations (for company)
router.get('/conversations', 
  authenticate, 
  authorize('company'),
  chatController.getCompanyConversations
);

// Get unread count
router.get('/unread', 
  authenticate, 
  chatController.getUnreadCount
);

module.exports = router;