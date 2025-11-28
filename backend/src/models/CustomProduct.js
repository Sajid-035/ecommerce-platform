// ==========================================
// FILE: backend/src/models/CustomProduct.js
// CREATE THIS NEW FILE
// ==========================================
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');

const CustomProduct = sequelize.define('CustomProduct', {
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
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  sku: {
    type: DataTypes.STRING,
    allowNull: true
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0
    }
  },
  category: {
    type: DataTypes.STRING,
    allowNull: true
  },
  supplier: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Offline supplier name'
  },
  image: {
    type: DataTypes.STRING,
    allowNull: true
  }
}, {
  timestamps: true,
  tableName: 'custom_products'
});

// Associations
User.hasMany(CustomProduct, { foreignKey: 'storekeeperId' });
CustomProduct.belongsTo(User, { as: 'storekeeper', foreignKey: 'storekeeperId' });

module.exports = CustomProduct;