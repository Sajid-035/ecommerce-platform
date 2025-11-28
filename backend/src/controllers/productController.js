const Product = require('../models/Product');
const Company = require('../models/Company');
const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');
const User = require('../models/User');

const deleteImage = (imagePath) => {
  if (imagePath && imagePath !== '/uploads/products/placeholder.png') {
    const fullPath = path.join(__dirname, '../../', imagePath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }
};

exports.createProduct = async (req, res) => {
  try {
    const { name, description, price, stock, sku, expiryDate, reorderThreshold } = req.body;

    const company = await Company.findOne({ where: { userId: req.user.id } });
    if (!company) {
      return res.status(404).json({ message: 'Company profile not found. Please complete your profile first.' });
    }

    // Get image path if uploaded
    const image = req.file ? `/uploads/products/${req.file.filename}` : null;

    const product = await Product.create({
      companyId: company.id,
      name,
      description,
      price,
      stock,
      sku,
      image, // Add image path
      expiryDate,
      reorderThreshold
    });

    res.status(201).json({
      message: 'Product created successfully',
      product
    });
  } catch (error) {
    console.error('Create product error:', error);
    // Delete uploaded file if product creation fails
    if (req.file) {
      deleteImage(`/uploads/products/${req.file.filename}`);
    }
    res.status(500).json({ message: 'Failed to create product', error: error.message });
  }
};

exports.getProducts = async (req, res) => {
  try {
    const { search, minPrice, maxPrice, company, sortBy, sortOrder } = req.query;
    let whereClause = { isActive: true };

    if (req.user.role === 'company') {
      const companyRecord = await Company.findOne({ where: { userId: req.user.id } });
      if (companyRecord) {
        whereClause.companyId = companyRecord.id;
      }
    }

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
        { sku: { [Op.iLike]: `%${search}%` } }
      ];
    }

    if (minPrice || maxPrice) {
      whereClause.price = {};
      if (minPrice) whereClause.price[Op.gte] = parseFloat(minPrice);
      if (maxPrice) whereClause.price[Op.lte] = parseFloat(maxPrice);
    }

    if (company) {
      whereClause.companyId = company;
    }

    let order = [['createdAt', 'DESC']];
    if (sortBy) {
      const direction = sortOrder === 'asc' ? 'ASC' : 'DESC';
      if (sortBy === 'price') {
        order = [['price', direction]];
      } else if (sortBy === 'name') {
        order = [['name', direction]];
      } else if (sortBy === 'stock') {
        order = [['stock', direction]];
      }
    }

    const products = await Product.findAll({
      where: whereClause,
      include: [{
        model: Company,
        attributes: ['id', 'companyName', 'logo', 'address'],
        include: [{
          model: User,
          attributes: ['isVerified']
        }]
      }],
      order
    });

    // Add sold count and average rating for each product
    const Review = require('../models/Review');
    const OrderItem = require('../models/OrderItem');
    const Order = require('../models/Order');

    const productsWithStats = await Promise.all(
      products.map(async (product) => {
        // Calculate sold count from delivered orders
        const soldCount = await OrderItem.sum('quantity', {
          where: { productId: product.id },
          include: [{
            model: Order,
            where: { status: 'delivered' },
            attributes: []
          }]
        }) || 0;

        // Calculate average rating from reviews
        const reviews = await Review.findAll({
          where: { productId: product.id },
          attributes: ['rating']
        });

        const avgRating = reviews.length > 0
          ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
          : 0;

        return {
          ...product.toJSON(),
          soldCount: parseInt(soldCount),
          avgRating: parseFloat(avgRating),
          reviewCount: reviews.length
        };
      })
    );

    res.json({ products: productsWithStats });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ message: 'Failed to fetch products' });
  }
};

exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [{
        model: Company,
        attributes: ['id', 'companyName', 'address', 'phone', 'logo', 'description'],
        include: [{
          model: User,
          attributes: ['id', 'name', 'isVerified']
        }]
      }]
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Get review statistics
    const Review = require('../models/Review');
    const reviews = await Review.findAll({
      where: { productId: req.params.id }
    });

    const totalReviews = reviews.length;
    const avgRating = totalReviews > 0 
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews 
      : 0;
    
    const reviewsWithImages = reviews.filter(r => r.images && r.images.length > 0).length;

    // Get similar products (from all companies, different product)
    const similarProducts = await Product.findAll({
      where: {
        id: { [Op.ne]: product.id },
        isActive: true
      },
      limit: 10,
      order: [['createdAt', 'DESC']],
      include: [{
        model: Company,
        attributes: ['companyName']
      }]
    });

    res.json({ 
      product,
      reviewStats: {
        totalReviews,
        avgRating: avgRating.toFixed(1),
        reviewsWithImages
      },
      similarProducts
    });
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ message: 'Failed to fetch product' });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const company = await Company.findOne({ where: { userId: req.user.id } });
    if (!company || product.companyId !== company.id) {
      return res.status(403).json({ message: 'Not authorized to update this product' });
    }

    // Handle image update
    if (req.file) {
      // Delete old image
      deleteImage(product.image);
      // Set new image
      req.body.image = `/uploads/products/${req.file.filename}`;
    }

    await product.update(req.body);

    res.json({
      message: 'Product updated successfully',
      product
    });
  } catch (error) {
    console.error('Update product error:', error);
    // Delete uploaded file if update fails
    if (req.file) {
      deleteImage(`/uploads/products/${req.file.filename}`);
    }
    res.status(500).json({ message: 'Failed to update product' });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const company = await Company.findOne({ where: { userId: req.user.id } });
    if (!company || product.companyId !== company.id) {
      return res.status(403).json({ message: 'Not authorized to delete this product' });
    }

    // Delete image file
    deleteImage(product.image);

    // Soft delete
    await product.update({ isActive: false });

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ message: 'Failed to delete product' });
  }
};