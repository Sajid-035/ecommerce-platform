// ==========================================
// FILE: backend/src/models/Payment.js
// ==========================================
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');

const Payment = sequelize.define('Payment', {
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
  // SSL Commerce transaction details
  transactionId: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true
  },
  sessionKey: {
    type: DataTypes.STRING,
    allowNull: true
  },
  gatewayPageURL: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // Payment details
  totalAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  paymentMethod: {
    type: DataTypes.ENUM('sslcommerz', 'cash_on_delivery'),
    allowNull: false
  },
  paymentStatus: {
    type: DataTypes.ENUM('pending', 'processing', 'completed', 'failed', 'cancelled'),
    defaultValue: 'pending',
    allowNull: false
  },
  // SSL Commerce response data
  cardType: {
    type: DataTypes.STRING,
    allowNull: true
  },
  cardNo: {
    type: DataTypes.STRING,
    allowNull: true
  },
  bankTransactionId: {
    type: DataTypes.STRING,
    allowNull: true
  },
  validationId: {
    type: DataTypes.STRING,
    allowNull: true
  },
  // Company distribution (JSON array)
  companyDistribution: {
    type: DataTypes.JSON,
    allowNull: false,
    comment: 'Array of {companyId, amount, orderIds}'
  },
  // Cart data snapshot
  cartSnapshot: {
    type: DataTypes.JSON,
    allowNull: false,
    comment: 'Snapshot of cart items at payment time'
  },
  // Additional info
  currency: {
    type: DataTypes.STRING,
    defaultValue: 'BDT'
  },
  ipnResponse: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: 'IPN validation response from SSL Commerce'
  },
  failureReason: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  timestamps: true,
  tableName: 'payments'
});

// Associations
User.hasMany(Payment, { foreignKey: 'storekeeperId' });
Payment.belongsTo(User, { as: 'storekeeper', foreignKey: 'storekeeperId' });

module.exports = Payment;