// ==========================================
// FILE: backend/src/routes/authRoutes.js
// ==========================================
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimiter');


router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/profile', authenticate, authController.getProfile);
/*
router.post('/register', 
  validate(registerValidation),
  authController.register
);

router.post('/login', 
  authLimiter,
  validate(loginValidation),
  authController.login
);

router.get('/profile', 
  authenticate, 
  authController.getProfile
);*/

module.exports = router;