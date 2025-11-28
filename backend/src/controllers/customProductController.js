// ==========================================
// FILE: backend/src/controllers/customProductController.js
// CREATE THIS NEW FILE
// ==========================================
const CustomProduct = require('../models/CustomProduct');
const path = require('path');
const fs = require('fs');

const deleteImage = (imagePath) => {
  if (imagePath) {
    const fullPath = path.join(__dirname, '../../', imagePath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }
};

// Create custom product
exports.createCustomProduct = async (req, res) => {
  try {
    const { name, description, sku, price, category, supplier } = req.body;
    const storekeeperId = req.user.id;

    const image = req.file ? `/uploads/products/${req.file.filename}` : null;

    const customProduct = await CustomProduct.create({
      storekeeperId,
      name,
      description,
      sku,
      price,
      category,
      supplier,
      image
    });

    res.status(201).json({
      message: 'Custom product created successfully',
      product: customProduct
    });
  } catch (error) {
    console.error('Create custom product error:', error);
    if (req.file) {
      deleteImage(`/uploads/products/${req.file.filename}`);
    }
    res.status(500).json({ message: 'Failed to create custom product' });
  }
};

// Get storekeeper's custom products
exports.getCustomProducts = async (req, res) => {
  try {
    const storekeeperId = req.user.id;

    const products = await CustomProduct.findAll({
      where: { storekeeperId },
      order: [['createdAt', 'DESC']]
    });

    res.json({ products });
  } catch (error) {
    console.error('Get custom products error:', error);
    res.status(500).json({ message: 'Failed to fetch custom products' });
  }
};

// Update custom product
exports.updateCustomProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const storekeeperId = req.user.id;

    const product = await CustomProduct.findOne({
      where: { id: productId, storekeeperId }
    });

    if (!product) {
      return res.status(404).json({ message: 'Custom product not found' });
    }

    // Handle image update
    if (req.file) {
      deleteImage(product.image);
      req.body.image = `/uploads/products/${req.file.filename}`;
    }

    await product.update(req.body);

    res.json({
      message: 'Custom product updated successfully',
      product
    });
  } catch (error) {
    console.error('Update custom product error:', error);
    if (req.file) {
      deleteImage(`/uploads/products/${req.file.filename}`);
    }
    res.status(500).json({ message: 'Failed to update custom product' });
  }
};

// Delete custom product
exports.deleteCustomProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const storekeeperId = req.user.id;

    const product = await CustomProduct.findOne({
      where: { id: productId, storekeeperId }
    });

    if (!product) {
      return res.status(404).json({ message: 'Custom product not found' });
    }

    deleteImage(product.image);
    await product.destroy();

    res.json({ message: 'Custom product deleted successfully' });
  } catch (error) {
    console.error('Delete custom product error:', error);
    res.status(500).json({ message: 'Failed to delete custom product' });
  }
};