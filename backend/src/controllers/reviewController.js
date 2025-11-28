// ==========================================
// FILE: backend/src/controllers/reviewController.js
// CREATE THIS NEW FILE
// ==========================================
const Review = require('../models/Review');
const Product = require('../models/Product');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const User = require('../models/User');
const { Op } = require('sequelize');
const Company = require('../models/Company');


// Submit review
exports.submitReview = async (req, res) => {
  try {
    const { productId, rating, comment, orderId } = req.body;
    const userId = req.user.id;

    // Check if product exists
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check if user has purchased this product
    let isVerifiedPurchase = false;
    if (orderId) {
      const order = await Order.findOne({
        where: { 
          id: orderId, 
          storekeeperId: userId 
        },
        include: [{
          model: OrderItem,
          where: { productId }
        }]
      });
      isVerifiedPurchase = !!order;
    }

    // Check if user already reviewed this product
    const existingReview = await Review.findOne({
      where: { userId, productId }
    });

    if (existingReview) {
      return res.status(400).json({ message: 'You have already reviewed this product' });
    }

    // Handle image uploads
    const images = req.files ? req.files.map(file => `/uploads/reviews/${file.filename}`) : [];

    const review = await Review.create({
      userId,
      productId,
      orderId,
      rating,
      comment,
      images,
      isVerifiedPurchase
    });

    res.status(201).json({ message: 'Review submitted successfully', review });
  } catch (error) {
    console.error('Submit review error:', error);
    res.status(500).json({ message: 'Failed to submit review' });
  }
};

// Get reviews for a product
exports.getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    const { withImages, rating } = req.query;

    let whereClause = { productId };
    
    if (withImages === 'true') {
      whereClause.images = { [Op.not]: [] };
    }
    
    if (rating) {
      whereClause.rating = parseInt(rating);
    }

    const reviews = await Review.findAll({
      where: whereClause,
      include: [{
        model: User,
        attributes: ['id', 'name']
      }],
      order: [['createdAt', 'DESC']]
    });

    // Calculate rating statistics
    const totalReviews = reviews.length;
    const avgRating = totalReviews > 0 
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews 
      : 0;
    
    const ratingDistribution = {
      5: reviews.filter(r => r.rating === 5).length,
      4: reviews.filter(r => r.rating === 4).length,
      3: reviews.filter(r => r.rating === 3).length,
      2: reviews.filter(r => r.rating === 2).length,
      1: reviews.filter(r => r.rating === 1).length
    };

    const reviewsWithImages = reviews.filter(r => r.images && r.images.length > 0).length;

    res.json({ 
      reviews,
      statistics: {
        totalReviews,
        avgRating: avgRating.toFixed(1),
        ratingDistribution,
        reviewsWithImages
      }
    });
  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ message: 'Failed to fetch reviews' });
  }
};

// Get buyer gallery (all review images for a product)
exports.getBuyerGallery = async (req, res) => {
  try {
    const { productId } = req.params;

    const reviews = await Review.findAll({
      where: { 
        productId,
        images: { [Op.not]: [] }
      },
      attributes: ['images'],
      limit: 20
    });

    const gallery = reviews.flatMap(r => r.images);

    res.json({ gallery });
  } catch (error) {
    console.error('Get buyer gallery error:', error);
    res.status(500).json({ message: 'Failed to fetch buyer gallery' });
  }
};

// Get user's reviews
exports.getUserReviews = async (req, res) => {
  try {
    const reviews = await Review.findAll({
      where: { userId: req.user.id },
      include: [{
        model: Product,
        attributes: ['id', 'name', 'image']
      }],
      order: [['createdAt', 'DESC']]
    });

    res.json({ reviews });
  } catch (error) {
    console.error('Get user reviews error:', error);
    res.status(500).json({ message: 'Failed to fetch reviews' });
  }
};

exports.replyToReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { companyReply } = req.body;
    const userId = req.user.id;

    // Find the review with product and company info
    const review = await Review.findByPk(reviewId, {
      include: [{
        model: Product,
        include: [{
          model: Company
        }]
      }]
    });

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if the user is the company owner of this product
    const company = await Company.findOne({ where: { userId } });
    if (!company || review.Product.companyId !== company.id) {
      return res.status(403).json({ message: 'Not authorized to reply to this review' });
    }

    // Update the review with company reply
    review.companyReply = companyReply;
    review.repliedAt = new Date();
    await review.save();

    res.json({ 
      message: 'Reply submitted successfully', 
      review 
    });
  } catch (error) {
    console.error('Reply to review error:', error);
    res.status(500).json({ message: 'Failed to submit reply' });
  }
};