// ==========================================
// FILE: backend/src/routes/reviewRoutes.js
// CREATE THIS NEW FILE
// ==========================================
const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const questionController = require('../controllers/questionController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');

// Configure multer for review images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/reviews/');
  },
  filename: (req, file, cb) => {
    cb(null, `review-${Date.now()}-${Math.random().toString(36).substr(2, 9)}${path.extname(file.originalname)}`);
  }
});

const reviewUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
}).array('images', 5); // Max 5 images

// Review routes
router.post('/submit', 
  authenticate, 
  reviewUpload,
  reviewController.submitReview
);

router.get('/product/:productId', 
  reviewController.getProductReviews
);

router.get('/buyer-gallery/:productId', 
  reviewController.getBuyerGallery
);

router.get('/my-reviews', 
  authenticate, 
  reviewController.getUserReviews
);

router.put('/:reviewId/reply', 
  authenticate, 
  authorize('company'),
  reviewController.replyToReview
);

// Question routes
router.post('/questions/ask', 
  authenticate, 
  questionController.askQuestion
);

router.get('/questions/product/:productId', 
  questionController.getProductQuestions
);

router.put('/questions/:questionId/answer', 
  authenticate, 
  authorize('company', 'admin'),
  questionController.answerQuestion
);

router.get('/questions/my-questions', 
  authenticate, 
  questionController.getUserQuestions
);

module.exports = router;