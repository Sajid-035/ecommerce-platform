// ==========================================
// FILE: backend/src/models/Chat.js
// CREATE THIS NEW FILE
// ==========================================
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Company = require('./Company');

const Chat = sequelize.define('Chat', {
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
  message: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  senderRole: {
    type: DataTypes.ENUM('storekeeper', 'company'),
    allowNull: false
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  timestamps: true,
  tableName: 'chats'
});

// Associations
User.hasMany(Chat, { foreignKey: 'storekeeperId' });
Chat.belongsTo(User, { as: 'storekeeper', foreignKey: 'storekeeperId' });

Company.hasMany(Chat, { foreignKey: 'companyId' });
Chat.belongsTo(Company, { foreignKey: 'companyId' });

module.exports = Chat;