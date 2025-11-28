// ==========================================
// FILE: backend/src/models/Order.js
// FIXED VERSION - Allow NULL temporarily for migration
// ==========================================
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Company = require('./Company');

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  storekeeperId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  companyId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'companies',
      key: 'id'
    }
  },
  paymentId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'payments',
      key: 'id'
    }
  },
  totalAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'),
    defaultValue: 'pending',
    allowNull: false
  },
  paymentMethod: {
    type: DataTypes.ENUM('sslcommerz', 'cash_on_delivery'),
    allowNull: true, // ✅ CHANGED: Temporarily allow NULL for migration
    defaultValue: 'cash_on_delivery' // ✅ ADDED: Default value
  },
  isPaid: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  paidAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  // Cancellation fields
  cancellationReason: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  cancelledAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  // Return request fields
  returnStatus: {
    type: DataTypes.ENUM('requested', 'approved', 'rejected'),
    allowNull: true
  },
  returnReason: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  returnRequestedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  returnApprovedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  returnRejectedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  returnRejectionReason: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  timestamps: true,
  tableName: 'orders'
});

// Associations
User.hasMany(Order, { foreignKey: 'storekeeperId' });
Order.belongsTo(User, { as: 'storekeeper', foreignKey: 'storekeeperId' });

Company.hasMany(Order, { foreignKey: 'companyId' });
Order.belongsTo(Company, { foreignKey: 'companyId' });

module.exports = Order;