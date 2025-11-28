const { Op } = require('sequelize');
const sequelize = require('../config/database');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const Product = require('../models/Product');
const Company = require('../models/Company');

// Get company analytics
exports.getCompanyAnalytics = async (req, res) => {
  try {
    const company = await Company.findOne({ where: { userId: req.user.id } });
    
    if (!company) {
      return res.status(404).json({ message: 'Company profile not found' });
    }

    // Get date range (last 30 days by default)
    const { startDate, endDate } = req.query;
    const end = endDate ? new Date(endDate) : new Date();
    const start = startDate ? new Date(startDate) : new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Total revenue
    const orders = await Order.findAll({
      where: { 
        companyId: company.id,
        status: { [Op.ne]: 'cancelled' },
        createdAt: { [Op.between]: [start, end] }
      },
      attributes: ['totalAmount', 'status', 'createdAt']
    });

    const totalRevenue = orders.reduce((sum, o) => sum + parseFloat(o.totalAmount), 0);
    
    // Revenue by status
    const revenueByStatus = {
      pending: 0,
      accepted: 0,
      shipped: 0,
      delivered: 0
    };
    
    orders.forEach(order => {
      if (revenueByStatus[order.status] !== undefined) {
        revenueByStatus[order.status] += parseFloat(order.totalAmount);
      }
    });

    // Best selling products
    const bestSelling = await OrderItem.findAll({
      attributes: [
        'productId',
        [sequelize.fn('SUM', sequelize.col('quantity')), 'totalSold'],
        [sequelize.fn('SUM', sequelize.literal('quantity * "OrderItem"."price"')), 'totalRevenue']
      ],
      include: [{
        model: Product,
        where: { companyId: company.id },
        attributes: ['name', 'price', 'stock']
      }, {
        model: Order,
        where: { 
          status: { [Op.ne]: 'cancelled' },
          createdAt: { [Op.between]: [start, end] }
        },
        attributes: []
      }],
      group: ['productId', 'Product.id'],
      order: [[sequelize.literal('"totalSold"'), 'DESC']],
      limit: 10
    });

    // Revenue trend (daily)
    const revenueTrend = await Order.findAll({
      where: { 
        companyId: company.id,
        status: { [Op.ne]: 'cancelled' },
        createdAt: { [Op.between]: [start, end] }
      },
      attributes: [
        [sequelize.fn('DATE', sequelize.col('createdAt')), 'date'],
        [sequelize.fn('SUM', sequelize.col('totalAmount')), 'revenue'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'orderCount']
      ],
      group: [sequelize.fn('DATE', sequelize.col('createdAt'))],
      order: [[sequelize.fn('DATE', sequelize.col('createdAt')), 'ASC']]
    });

    // Product performance
    const productCount = await Product.count({ 
      where: { companyId: company.id, isActive: true } 
    });
    
    const lowStockProducts = await Product.count({
      where: { 
        companyId: company.id,
        isActive: true,
        stock: { [Op.lte]: sequelize.col('reorderThreshold') }
      }
    });

    res.json({
      summary: {
        totalRevenue,
        totalOrders: orders.length,
        productCount,
        lowStockProducts
      },
      revenueByStatus,
      bestSelling,
      revenueTrend
    });
  } catch (error) {
    console.error('Get company analytics error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch analytics', 
      error: error.message 
    });
  }
};

// Get storekeeper analytics
exports.getStorekeeperAnalytics = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const end = endDate ? new Date(endDate) : new Date();
    const start = startDate ? new Date(startDate) : new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Total spending
    const orders = await Order.findAll({
      where: { 
        storekeeperId: req.user.id,
        status: { [Op.ne]: 'cancelled' },
        createdAt: { [Op.between]: [start, end] }
      },
      attributes: ['totalAmount', 'status', 'createdAt']
    });

    const totalSpending = orders.reduce((sum, o) => sum + parseFloat(o.totalAmount), 0);

    // Most purchased products
    const mostPurchased = await OrderItem.findAll({
      attributes: [
        'productId',
        [sequelize.fn('SUM', sequelize.col('quantity')), 'totalQuantity'],
        [sequelize.fn('SUM', sequelize.literal('quantity * price')), 'totalSpent']
      ],
      include: [{
        model: Product,
        attributes: ['name', 'price']
      }, {
        model: Order,
        where: { 
          storekeeperId: req.user.id,
          status: { [Op.ne]: 'cancelled' },
          createdAt: { [Op.between]: [start, end] }
        },
        attributes: []
      }],
      group: ['productId', 'Product.id'],
      order: [[sequelize.literal('totalQuantity'), 'DESC']],
      limit: 10
    });

    // Spending trend
    const spendingTrend = await Order.findAll({
      where: { 
        storekeeperId: req.user.id,
        status: { [Op.ne]: 'cancelled' },
        createdAt: { [Op.between]: [start, end] }
      },
      attributes: [
        [sequelize.fn('DATE', sequelize.col('createdAt')), 'date'],
        [sequelize.fn('SUM', sequelize.col('totalAmount')), 'spending'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'orderCount']
      ],
      group: [sequelize.fn('DATE', sequelize.col('createdAt'))],
      order: [[sequelize.fn('DATE', sequelize.col('createdAt')), 'ASC']]
    });

    res.json({
      summary: {
        totalSpending,
        totalOrders: orders.length,
        averageOrderValue: orders.length > 0 ? totalSpending / orders.length : 0
      },
      mostPurchased,
      spendingTrend
    });
  } catch (error) {
    console.error('Get storekeeper analytics error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch analytics', 
      error: error.message 
    });
  }
};
