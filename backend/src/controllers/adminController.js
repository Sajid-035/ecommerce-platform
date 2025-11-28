const User = require('../models/User');
const Company = require('../models/Company');
const Product = require('../models/Product');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const { Op } = require('sequelize');

// Get all users
exports.getAllUsers = async (req, res) => {
  try {
    const { role, status, search } = req.query;
    
    let whereClause = {};
    
    // Filter by role
    if (role && role !== 'all') {
      whereClause.role = role;
    }
    
    // Filter by status
    if (status === 'active') {
      whereClause.isActive = true;
    } else if (status === 'inactive') {
      whereClause.isActive = false;
    }
    
    // Search by name or email
    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } }
      ];
    }

    const users = await User.findAll({
      where: whereClause,
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Company,
          required: false,
          attributes: ['companyName', 'phone', 'address']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({ users });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ message: 'Failed to fetch users', error: error.message });
  }
};

// Get user by ID
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Company,
          required: false
        }
      ]
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Failed to fetch user', error: error.message });
  }
};

// Toggle user active status (suspend/activate)
exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Don't allow admin to suspend themselves
    if (user.id === req.user.id) {
      return res.status(400).json({ message: 'Cannot suspend your own account' });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({ 
      message: `User ${user.isActive ? 'activated' : 'suspended'} successfully`,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        isActive: user.isActive
      }
    });
  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({ message: 'Failed to update user status', error: error.message });
  }
};

// Verify/unverify company
exports.toggleCompanyVerification = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role !== 'company') {
      return res.status(400).json({ message: 'User is not a company' });
    }

    user.isVerified = !user.isVerified;
    await user.save();

    res.json({ 
      message: `Company ${user.isVerified ? 'verified' : 'unverified'} successfully`,
      user: {
        id: user.id,
        name: user.name,
        isVerified: user.isVerified
      }
    });
  } catch (error) {
    console.error('Toggle company verification error:', error);
    res.status(500).json({ message: 'Failed to update verification status', error: error.message });
  }
};

// Delete user
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Don't allow admin to delete themselves
    if (user.id === req.user.id) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    await user.destroy();

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Failed to delete user', error: error.message });
  }
};

// Get platform statistics
exports.getPlatformStats = async (req, res) => {
  try {
    const totalUsers = await User.count();
    const totalCompanies = await User.count({ where: { role: 'company' } });
    const totalStorekeepers = await User.count({ where: { role: 'storekeeper' } });
    const activeUsers = await User.count({ where: { isActive: true } });
    const verifiedCompanies = await User.count({ 
      where: { role: 'company', isVerified: true } 
    });

    const totalProducts = await Product.count();
    const activeProducts = await Product.count({ where: { isActive: true } });
    const lowStockProducts = await Product.count({ 
      where: { 
        stock: { [Op.lte]: 10 },
        isActive: true 
      } 
    });

    const totalOrders = await Order.count();
    const pendingOrders = await Order.count({ where: { status: 'pending' } });
    const deliveredOrders = await Order.count({ where: { status: 'delivered' } });

    const orders = await Order.findAll({
      attributes: ['totalAmount', 'status']
    });

    const totalRevenue = orders
      .filter(o => o.status !== 'cancelled')
      .reduce((sum, o) => sum + parseFloat(o.totalAmount), 0);

    // Recent registrations (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentUsers = await User.count({
      where: {
        createdAt: { [Op.gte]: thirtyDaysAgo }
      }
    });

    const stats = {
      users: {
        total: totalUsers,
        companies: totalCompanies,
        storekeepers: totalStorekeepers,
        active: activeUsers,
        verifiedCompanies,
        recentRegistrations: recentUsers
      },
      products: {
        total: totalProducts,
        active: activeProducts,
        lowStock: lowStockProducts
      },
      orders: {
        total: totalOrders,
        pending: pendingOrders,
        delivered: deliveredOrders,
        totalRevenue
      }
    };

    res.json({ stats });
  } catch (error) {
    console.error('Get platform stats error:', error);
    res.status(500).json({ message: 'Failed to fetch statistics', error: error.message });
  }
};

// Get all orders (admin view)
exports.getAllOrders = async (req, res) => {
  try {
    const { status } = req.query;
    
    let whereClause = {};
    if (status && status !== 'all') {
      whereClause.status = status;
    }

    const orders = await Order.findAll({
      where: whereClause,
      include: [
        { 
          model: User, 
          as: 'storekeeper',
          attributes: ['name', 'email'] 
        },
        { 
          model: Company,
          attributes: ['companyName'] 
        },
        { 
          model: OrderItem,
          include: [{ 
            model: Product, 
            attributes: ['name', 'price'] 
          }] 
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: 100
    });

    res.json({ orders });
  } catch (error) {
    console.error('Get all orders error:', error);
    res.status(500).json({ message: 'Failed to fetch orders', error: error.message });
  }
};

// Get recent activities
exports.getRecentActivities = async (req, res) => {
  try {
    // Get recent orders
    const recentOrders = await Order.findAll({
      include: [
        { 
          model: User, 
          as: 'storekeeper',
          attributes: ['name'] 
        },
        { 
          model: Company,
          attributes: ['companyName'] 
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: 10
    });

    // Get recent users
    const recentUsers = await User.findAll({
      attributes: ['id', 'name', 'email', 'role', 'createdAt'],
      order: [['createdAt', 'DESC']],
      limit: 10
    });

    // Get recent products
    const recentProducts = await Product.findAll({
      include: [{ 
        model: Company,
        attributes: ['companyName'] 
      }],
      order: [['createdAt', 'DESC']],
      limit: 10
    });

    res.json({
      recentOrders,
      recentUsers,
      recentProducts
    });
  } catch (error) {
    console.error('Get recent activities error:', error);
    res.status(500).json({ message: 'Failed to fetch recent activities', error: error.message });
  }
};