// ==========================================
// FILE: backend/src/controllers/inventoryController.js
// ==========================================
const Inventory = require('../models/Inventory');
const Product = require('../models/Product');
const Company = require('../models/Company');
const User = require('../models/User');
const CustomProduct = require("../models/CustomProduct");
const sequelize = require('../config/database');

// Get storekeeper's inventory dashboard
exports.getInventoryDashboard = async (req, res) => {
  try {
    const storekeeperId = req.user.id;

    // Get all inventory items (both platform and custom products)
    const inventoryItems = await Inventory.findAll({
      where: { storekeeperId },
      include: [
        {
          model: Product,
          required: false,
          include: [{
            model: Company,
            attributes: ['companyName', 'phone'],
            include: [{
              model: User,
              attributes: ['isVerified']
            }]
          }]
        },
        {
          model: CustomProduct,
          required: false
        }
      ],
      order: [['updatedAt', 'DESC']]
    });

    // Calculate statistics
    const totalProducts = inventoryItems.length;
    const totalStockValue = inventoryItems.reduce((sum, item) => {
      const product = item.Product || item.CustomProduct;
      return sum + (item.currentStock * parseFloat(product.price));
    }, 0);

    const lowStockItems = inventoryItems.filter(
      item => item.currentStock <= item.minimumStock && item.currentStock > 0
    ).length;

    const outOfStockItems = inventoryItems.filter(
      item => item.currentStock === 0
    ).length;

    // Format items with manual sold count only (no automatic calculation)
    const inventoryWithStats = inventoryItems.map(item => {
      const isCustom = !!item.CustomProduct;
      const product = item.Product || item.CustomProduct;
      
      return {
        ...item.toJSON(),
        isCustomProduct: isCustom,
        productInfo: {
          id: product.id,
          name: product.name,
          description: product.description,
          price: product.price,
          sku: product.sku,
          image: product.image,
          supplier: isCustom ? product.supplier : product.Company?.companyName
        },
        soldCount: item.manualSoldCount || 0, // Always use manual sold count
        stockStatus: item.currentStock === 0 ? 'out_of_stock' :
                     item.currentStock <= item.minimumStock ? 'low_stock' : 'in_stock'
      };
    });

    res.json({
      inventory: inventoryWithStats,
      statistics: {
        totalProducts,
        totalStockValue: totalStockValue.toFixed(2),
        lowStockItems,
        outOfStockItems
      }
    });
  } catch (error) {
    console.error('Get inventory dashboard error:', error);
    res.status(500).json({ message: 'Failed to fetch inventory' });
  }
};

// Add product to inventory
exports.addToInventory = async (req, res) => {
  try {
    const { productId, customProductId, quantity, minimumStock, location, notes } = req.body;
    const storekeeperId = req.user.id;

    // Check if either productId or customProductId is provided
    if (!productId && !customProductId) {
      return res.status(400).json({ message: 'Please provide either productId or customProductId' });
    }

    // Check if product exists
    if (productId) {
      const product = await Product.findByPk(productId);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }
    }

    if (customProductId) {
      const customProduct = await CustomProduct.findOne({
        where: { id: customProductId, storekeeperId }
      });
      if (!customProduct) {
        return res.status(404).json({ message: 'Custom product not found' });
      }
    }

    // Check if inventory item already exists
    let inventoryItem = await Inventory.findOne({
      where: { 
        storekeeperId, 
        ...(productId ? { productId } : { customProductId })
      }
    });

    if (inventoryItem) {
      // Update existing inventory
      inventoryItem.currentStock += parseInt(quantity);
      if (minimumStock !== undefined) inventoryItem.minimumStock = minimumStock;
      if (location) inventoryItem.location = location;
      if (notes) inventoryItem.notes = notes;
      inventoryItem.lastRestockedAt = new Date();
      await inventoryItem.save();

      res.json({ 
        message: 'Inventory updated successfully', 
        inventory: inventoryItem 
      });
    } else {
      // Create new inventory item
      inventoryItem = await Inventory.create({
        storekeeperId,
        productId,
        customProductId,
        currentStock: parseInt(quantity),
        minimumStock: minimumStock || 10,
        location,
        notes,
        manualSoldCount: 0,
        lastRestockedAt: new Date()
      });

      res.status(201).json({ 
        message: 'Product added to inventory', 
        inventory: inventoryItem 
      });
    }
  } catch (error) {
    console.error('Add to inventory error:', error);
    res.status(500).json({ message: 'Failed to add to inventory' });
  }
};

// Update inventory item (including manual sold count)
exports.updateInventory = async (req, res) => {
  try {
    const { inventoryId } = req.params;
    const { currentStock, minimumStock, maximumStock, location, notes, manualSoldCount } = req.body;
    const storekeeperId = req.user.id;

    const inventoryItem = await Inventory.findOne({
      where: { id: inventoryId, storekeeperId }
    });

    if (!inventoryItem) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    // Update fields
    if (currentStock !== undefined) inventoryItem.currentStock = parseInt(currentStock);
    if (minimumStock !== undefined) inventoryItem.minimumStock = parseInt(minimumStock);
    if (maximumStock !== undefined) inventoryItem.maximumStock = parseInt(maximumStock);
    if (location !== undefined) inventoryItem.location = location;
    if (notes !== undefined) inventoryItem.notes = notes;
    if (manualSoldCount !== undefined) inventoryItem.manualSoldCount = parseInt(manualSoldCount);

    await inventoryItem.save();

    res.json({ 
      message: 'Inventory updated successfully', 
      inventory: inventoryItem 
    });
  } catch (error) {
    console.error('Update inventory error:', error);
    res.status(500).json({ message: 'Failed to update inventory' });
  }
};

// Restock inventory item
exports.restockInventory = async (req, res) => {
  try {
    const { inventoryId } = req.params;
    const { quantity } = req.body;
    const storekeeperId = req.user.id;

    const inventoryItem = await Inventory.findOne({
      where: { id: inventoryId, storekeeperId }
    });

    if (!inventoryItem) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    inventoryItem.currentStock += parseInt(quantity);
    inventoryItem.lastRestockedAt = new Date();
    await inventoryItem.save();

    res.json({ 
      message: `Successfully restocked ${quantity} units`, 
      inventory: inventoryItem 
    });
  } catch (error) {
    console.error('Restock inventory error:', error);
    res.status(500).json({ message: 'Failed to restock inventory' });
  }
};

// Remove product from inventory
exports.removeFromInventory = async (req, res) => {
  try {
    const { inventoryId } = req.params;
    const storekeeperId = req.user.id;

    const inventoryItem = await Inventory.findOne({
      where: { id: inventoryId, storekeeperId }
    });

    if (!inventoryItem) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    await inventoryItem.destroy();

    res.json({ message: 'Product removed from inventory' });
  } catch (error) {
    console.error('Remove from inventory error:', error);
    res.status(500).json({ message: 'Failed to remove from inventory' });
  }
};

// Get low stock alerts
exports.getLowStockAlerts = async (req, res) => {
  try {
    const storekeeperId = req.user.id;

    const lowStockItems = await Inventory.findAll({
      where: {
        storekeeperId,
        currentStock: {
          [sequelize.Sequelize.Op.lte]: sequelize.col('minimumStock'),
          [sequelize.Sequelize.Op.gt]: 0
        }
      },
      include: [
        {
          model: Product,
          required: false,
          include: [{
            model: Company,
            attributes: ['companyName', 'phone']
          }]
        },
        {
          model: CustomProduct,
          required: false
        }
      ],
      order: [['currentStock', 'ASC']]
    });

    res.json({ lowStockItems });
  } catch (error) {
    console.error('Get low stock alerts error:', error);
    res.status(500).json({ message: 'Failed to fetch low stock alerts' });
  }
};

// Get inventory statistics
exports.getInventoryStats = async (req, res) => {
  try {
    const storekeeperId = req.user.id;

    const inventoryItems = await Inventory.findAll({
      where: { storekeeperId },
      include: [
        {
          model: Product,
          required: false
        },
        {
          model: CustomProduct,
          required: false
        }
      ]
    });

    const totalProducts = inventoryItems.length;
    const totalStock = inventoryItems.reduce((sum, item) => sum + item.currentStock, 0);
    const totalValue = inventoryItems.reduce((sum, item) => {
      const product = item.Product || item.CustomProduct;
      return sum + (item.currentStock * parseFloat(product.price));
    }, 0);

    const lowStock = inventoryItems.filter(
      item => item.currentStock <= item.minimumStock && item.currentStock > 0
    ).length;

    const outOfStock = inventoryItems.filter(item => item.currentStock === 0).length;
    const inStock = inventoryItems.filter(
      item => item.currentStock > item.minimumStock
    ).length;

    res.json({
      statistics: {
        totalProducts,
        totalStock,
        totalValue: totalValue.toFixed(2),
        lowStock,
        outOfStock,
        inStock
      }
    });
  } catch (error) {
    console.error('Get inventory stats error:', error);
    res.status(500).json({ message: 'Failed to fetch inventory statistics' });
  }
};
// Get expired/near-expiry products
exports.getExpiredProducts = async (req, res) => {
  try {
    const storekeeperId = req.user.id;
    const { daysThreshold = 30 } = req.query; // Products expiring in next 30 days

    const currentDate = new Date();
    const thresholdDate = new Date();
    thresholdDate.setDate(currentDate.getDate() + parseInt(daysThreshold));

    const expiredItems = await Inventory.findAll({
      where: {
        storekeeperId,
        productId: { [sequelize.Sequelize.Op.ne]: null } // Only platform products
      },
      include: [
        {
          model: Product,
          required: true,
          where: {
            expiryDate: {
              [sequelize.Sequelize.Op.lte]: thresholdDate,
              [sequelize.Sequelize.Op.ne]: null
            }
          },
          include: [{
            model: Company,
            attributes: ['id', 'companyName', 'phone']
          }]
        }
      ],
      order: [[Product, 'expiryDate', 'ASC']]
    });

    const formattedItems = expiredItems.map(item => {
      const daysUntilExpiry = Math.floor(
        (new Date(item.Product.expiryDate) - currentDate) / (1000 * 60 * 60 * 24)
      );

      return {
        ...item.toJSON(),
        daysUntilExpiry,
        isExpired: daysUntilExpiry < 0,
        canRequestReturn: item.expiryReturnStatus === 'none' && item.currentStock > 0
      };
    });

    res.json({ expiredItems: formattedItems });
  } catch (error) {
    console.error('Get expired products error:', error);
    res.status(500).json({ message: 'Failed to fetch expired products' });
  }
};

// Request return for expired product
exports.requestExpiryReturn = async (req, res) => {
  try {
    const { inventoryId } = req.params;
    const { returnReason } = req.body;
    const storekeeperId = req.user.id;

    if (!returnReason || returnReason.trim() === '') {
      return res.status(400).json({ message: 'Return reason is required' });
    }

    const inventoryItem = await Inventory.findOne({
      where: { id: inventoryId, storekeeperId },
      include: [{
        model: Product,
        include: [{ model: Company }]
      }]
    });

    if (!inventoryItem) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    if (!inventoryItem.productId) {
      return res.status(400).json({ 
        message: 'Cannot return custom products. Only platform products can be returned.' 
      });
    }

    if (inventoryItem.expiryReturnStatus !== 'none') {
      return res.status(400).json({ 
        message: `Return already ${inventoryItem.expiryReturnStatus}` 
      });
    }

    if (inventoryItem.currentStock === 0) {
      return res.status(400).json({ 
        message: 'Cannot request return for out-of-stock items' 
      });
    }

    inventoryItem.expiryReturnStatus = 'requested';
    inventoryItem.expiryReturnReason = returnReason;
    inventoryItem.expiryReturnRequestedAt = new Date();
    await inventoryItem.save();

    res.json({ 
      message: 'Return request submitted successfully. Waiting for company approval.',
      inventoryItem 
    });
  } catch (error) {
    console.error('Request expiry return error:', error);
    res.status(500).json({ message: 'Failed to submit return request' });
  }
};

// Get expiry return requests for company
exports.getCompanyExpiryReturns = async (req, res) => {
  try {
    const company = await Company.findOne({ where: { userId: req.user.id } });
    
    if (!company) {
      return res.status(404).json({ message: 'Company profile not found' });
    }

    const returnRequests = await Inventory.findAll({
      where: {
        expiryReturnStatus: { [sequelize.Sequelize.Op.ne]: 'none' }
      },
      include: [
        {
          model: Product,
          required: true,
          where: { companyId: company.id },
          include: [{ model: Company, attributes: ['companyName'] }]
        },
        {
          model: User,
          as: 'storekeeper',
          attributes: ['name', 'email']
        }
      ],
      order: [['expiryReturnRequestedAt', 'DESC']]
    });

    res.json({ returnRequests });
  } catch (error) {
    console.error('Get company expiry returns error:', error);
    res.status(500).json({ message: 'Failed to fetch return requests' });
  }
};

// Handle expiry return request (Company)
exports.handleExpiryReturn = async (req, res) => {
  const t = await sequelize.transaction();
  
  try {
    const { inventoryId } = req.params;
    const { action, rejectionReason } = req.body;

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Action must be either approve or reject' });
    }

    if (action === 'reject' && (!rejectionReason || rejectionReason.trim() === '')) {
      return res.status(400).json({ message: 'Rejection reason is required' });
    }

    const inventoryItem = await Inventory.findByPk(inventoryId, {
      include: [{
        model: Product,
        include: [{ model: Company }]
      }],
      transaction: t
    });

    if (!inventoryItem) {
      await t.rollback();
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    const company = await Company.findOne({ 
      where: { userId: req.user.id },
      transaction: t 
    });
    
    if (!company || inventoryItem.Product.companyId !== company.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Not authorized to handle this return' });
    }

    if (inventoryItem.expiryReturnStatus !== 'requested') {
      await t.rollback();
      return res.status(400).json({ 
        message: 'No pending return request for this item' 
      });
    }

    if (action === 'approve') {
      // Restore stock to company
      const product = await Product.findByPk(inventoryItem.productId, { transaction: t });
      if (product) {
        product.stock += inventoryItem.currentStock;
        await product.save({ transaction: t });
      }

      // Remove from storekeeper inventory or set to 0
      inventoryItem.currentStock = 0;
      inventoryItem.expiryReturnStatus = 'approved';
      inventoryItem.expiryReturnApprovedAt = new Date();
      await inventoryItem.save({ transaction: t });

      await t.commit();

      res.json({ 
        message: 'Return approved. Stock restored to company and removed from storekeeper inventory.',
        inventoryItem 
      });

    } else {
      inventoryItem.expiryReturnStatus = 'rejected';
      inventoryItem.expiryReturnRejectionReason = rejectionReason;
      inventoryItem.expiryReturnRejectedAt = new Date();
      await inventoryItem.save({ transaction: t });

      await t.commit();

      res.json({ 
        message: 'Return request rejected',
        inventoryItem 
      });
    }

  } catch (error) {
    await t.rollback();
    console.error('Handle expiry return error:', error);
    res.status(500).json({ message: 'Failed to handle return request' });
  }
};

// Get pending expiry return count for company
exports.getPendingExpiryReturnCount = async (req, res) => {
  try {
    const { Inventory, Product, Company } = require('../models');

    // First, find the company
    const company = await Company.findOne({ where: { userId: req.user.id } });
    
    if (!company) {
      return res.json({ count: 0 });
    }

    const count = await Inventory.count({
      where: {
        expiryReturnStatus: 'requested'
      },
      include: [{
        model: Product,
        where: { companyId: company.id },
        attributes: [],
        required: true
      }]
    });

    res.json({ count });
  } catch (error) {
    console.error('Error fetching pending count:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};