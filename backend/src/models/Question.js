// ==========================================
// FILE: backend/src/models/Question.js
// CREATE THIS NEW FILE
// ==========================================
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Product = require('./Product');

const Question = sequelize.define('Question', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  productId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'products',
      key: 'id'
    }
  },
  question: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  answer: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  answeredBy: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  answeredAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  timestamps: true,
  tableName: 'questions'
});

// Associations
User.hasMany(Question, { foreignKey: 'userId', as: 'questions' });
Question.belongsTo(User, { foreignKey: 'userId', as: 'askedBy' });

User.hasMany(Question, { foreignKey: 'answeredBy', as: 'answeredQuestions' });
Question.belongsTo(User, { foreignKey: 'answeredBy', as: 'answerer' });

Product.hasMany(Question, { foreignKey: 'productId' });
Question.belongsTo(Product, { foreignKey: 'productId' });

module.exports = Question;