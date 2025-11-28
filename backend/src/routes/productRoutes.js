const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { uploadLimiter } = require('../middleware/rateLimiter');
const { productValidation, validate } = require('../middleware/validation');
const { productUpload } = require('../config/upload');
router.post('/', 
  authenticate, 
  authorize('company'),
  uploadLimiter,
  productUpload,
  validate(productValidation),
  productController.createProduct
);

router.get('/', 
  authenticate, 
  productController.getProducts
);

router.get('/:id', 
  authenticate, 
  productController.getProductById
);

router.put('/:id', 
  authenticate, 
  authorize('company'),
  uploadLimiter,
  productUpload,
  validate(productValidation),
  productController.updateProduct
);

router.delete('/:id', 
  authenticate, 
  authorize('company'), 
  productController.deleteProduct
);

module.exports = router;