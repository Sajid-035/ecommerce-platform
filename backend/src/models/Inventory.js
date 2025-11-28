// ==========================================
// FILE: backend/src/models/Inventory.js
// ==========================================
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Product = require('./Product');
const CustomProduct = require('./CustomProduct');

const Inventory = sequelize.define('Inventory', {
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
  productId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'products',
      key: 'id'
    }
  },
  customProductId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'custom_products',
      key: 'id'
    }
  },
  currentStock: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0
    }
  },
  minimumStock: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 10,
    validate: {
      min: 0
    }
  },
  maximumStock: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 0
    }
  },
  location: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Storage location (e.g., Shelf A1, Room 2)'
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  manualSoldCount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0
    },
    comment: 'Manually tracked sold count by storekeeper'
  },
  lastRestockedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },

  // ============================================================
  // ADDED FIELDS (expiry return system)
  // ============================================================
  expiryReturnStatus: {
    type: DataTypes.ENUM('none', 'requested', 'approved', 'rejected'),
    allowNull: false,
    defaultValue: 'none',
    comment: 'Return status for expired products'
  },
  expiryReturnReason: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Reason for requesting return of expired product'
  },
  expiryReturnRequestedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  expiryReturnApprovedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  expiryReturnRejectedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  expiryReturnRejectionReason: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  timestamps: true,
  tableName: 'inventories',
  indexes: [
    {
      unique: true,
      fields: ['storekeeperId', 'productId'],
      where: {
        productId: { [sequelize.Sequelize.Op.ne]: null }
      }
    },
    {
      unique: true,
      fields: ['storekeeperId', 'customProductId'],
      where: {
        customProductId: { [sequelize.Sequelize.Op.ne]: null }
      }
    }
  ]
});

// Associations
User.hasMany(Inventory, { foreignKey: 'storekeeperId' });
Inventory.belongsTo(User, { as: 'storekeeper', foreignKey: 'storekeeperId' });

Product.hasMany(Inventory, { foreignKey: 'productId' });
Inventory.belongsTo(Product, { foreignKey: 'productId' });

CustomProduct.hasMany(Inventory, { foreignKey: 'customProductId' });
Inventory.belongsTo(CustomProduct, { foreignKey: 'customProductId' });

module.exports = Inventory;
