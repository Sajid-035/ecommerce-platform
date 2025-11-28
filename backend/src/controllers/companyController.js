// ==========================================
// FILE: backend/src/controllers/companyController.js
// ==========================================
const Company = require('../models/Company');
const User = require('../models/User');
const path = require('path');
const fs = require('fs');
const Product = require('../models/Product'); // <-- ADD THIS LINE
const { Op } = require('sequelize'); // <-- ADD THIS LINE

const deleteLogo = (logoPath) => {
  if (logoPath && logoPath !== '/uploads/logos/default-logo.png') {
    const fullPath = path.join(__dirname, '../../', logoPath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }
};
exports.getCompanyProfile = async (req, res) => {
  try {
    const company = await Company.findOne({
      where: { userId: req.user.id },
      include: [{
        model: User,
        attributes: ['name', 'email']
      }]
    });

    if (!company) {
      return res.status(404).json({ message: 'Company profile not found' });
    }

    res.json({ company });
  } catch (error) {
    console.error('Get company profile error:', error);
    res.status(500).json({ message: 'Failed to fetch company profile' });
  }
};

exports.updateCompanyProfile = async (req, res) => {
  try {
    const { companyName, description, address, phone } = req.body;

    // Create update object first
    const updateData = {
      companyName,
      description,
      address,
      phone
    };

    // Find existing company
    let company = await Company.findOne({ where: { userId: req.user.id } });

    // If uploading new logo
    if (req.file) {
      if (company && company.logo) {
        deleteLogo(company.logo); // remove old file
      }
      updateData.logo = `/uploads/logos/${req.file.filename}`;
    }

    // Create new company record if missing
    if (!company) {
      company = await Company.create({
        userId: req.user.id,
        ...updateData
      });
    } else {
      await company.update(updateData);
    }

    res.json({
      message: 'Company profile updated successfully',
      company
    });

  } catch (error) {
    console.error('Update company profile error:', error);

    // Delete newly uploaded file if failing
    if (req.file) {
      deleteLogo(`/uploads/logos/${req.file.filename}`);
    }

    res.status(500).json({ message: 'Failed to update company profile' });
  }
};

exports.getAllCompanies = async (req, res) => {
  try {
    const companies = await Company.findAll({
      include: [{
        model: User,
        attributes: ['id', 'name', 'email', 'isVerified', 'isActive'],
        where: { isActive: true }
      }],
      order: [['createdAt', 'DESC']]
    });

    res.json({ companies });
  } catch (error) {
    console.error('Get all companies error:', error);
    res.status(500).json({ message: 'Failed to fetch companies' });
  }
};

// Get company products (for storekeepers)
exports.getCompanyProducts = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { search, minPrice, maxPrice, sortBy } = req.query;

    const company = await Company.findByPk(companyId, {
      include: [{
        model: User,
        attributes: ['id', 'name', 'isVerified']
      }]
    });

    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    let whereClause = { 
      companyId,
      isActive: true 
    };

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } }
      ];
    }

    if (minPrice || maxPrice) {
      whereClause.price = {};
      if (minPrice) whereClause.price[Op.gte] = parseFloat(minPrice);
      if (maxPrice) whereClause.price[Op.lte] = parseFloat(maxPrice);
    }

    let order = [['createdAt', 'DESC']];
    if (sortBy === 'price-asc') order = [['price', 'ASC']];
    if (sortBy === 'price-desc') order = [['price', 'DESC']];
    if (sortBy === 'name') order = [['name', 'ASC']];

    const products = await Product.findAll({
      where: whereClause,
      order
    });

    res.json({ company, products });
  } catch (error) {
    console.error('Get company products error:', error);
    res.status(500).json({ message: 'Failed to fetch company products' });
  }
};

