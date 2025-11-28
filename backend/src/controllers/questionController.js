// ==========================================
// FILE: backend/src/controllers/questionController.js
// CREATE THIS NEW FILE
// ==========================================
const { Op } = require('sequelize');
const Question = require('../models/Question');
const Product = require('../models/Product');
const Company = require('../models/Company');
const User = require('../models/User');

// Ask a question
exports.askQuestion = async (req, res) => {
  try {
    const { productId, question } = req.body;
    const userId = req.user.id;

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const newQuestion = await Question.create({
      userId,
      productId,
      question
    });

    res.status(201).json({ message: 'Question submitted successfully', question: newQuestion });
  } catch (error) {
    console.error('Ask question error:', error);
    res.status(500).json({ message: 'Failed to submit question' });
  }
};

// Get questions for a product
exports.getProductQuestions = async (req, res) => {
  try {
    const { productId } = req.params;
    const { answered } = req.query;

    let whereClause = { productId };
    
    if (answered === 'true') {
      whereClause.answer = { [Op.not]: null };
    } else if (answered === 'false') {
      whereClause.answer = null;
    }

    const questions = await Question.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'askedBy',
          attributes: ['id', 'name']
        },
        {
          model: User,
          as: 'answerer',
          attributes: ['id', 'name', 'role']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({ questions });
  } catch (error) {
    console.error('Get questions error:', error);
    res.status(500).json({ message: 'Failed to fetch questions' });
  }
};

// Answer a question (Company or Admin)
exports.answerQuestion = async (req, res) => {
  try {
    const { questionId } = req.params;
    const { answer } = req.body;
    const userId = req.user.id;

    const question = await Question.findByPk(questionId, {
      include: [{
        model: Product,
        include: [{ model: Company }]
      }]
    });

    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    // Check if user is authorized to answer
    const isAdmin = req.user.role === 'admin';
    const isCompanyOwner = req.user.role === 'company' && 
      question.Product.Company.userId === userId;

    if (!isAdmin && !isCompanyOwner) {
      return res.status(403).json({ message: 'Not authorized to answer this question' });
    }

    question.answer = answer;
    question.answeredBy = userId;
    question.answeredAt = new Date();
    await question.save();

    res.json({ message: 'Question answered successfully', question });
  } catch (error) {
    console.error('Answer question error:', error);
    res.status(500).json({ message: 'Failed to answer question' });
  }
};

// Get user's questions
exports.getUserQuestions = async (req, res) => {
  try {
    const questions = await Question.findAll({
      where: { userId: req.user.id },
      include: [
        {
          model: Product,
          attributes: ['id', 'name', 'image']
        },
        {
          model: User,
          as: 'answerer',
          attributes: ['name', 'role']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({ questions });
  } catch (error) {
    console.error('Get user questions error:', error);
    res.status(500).json({ message: 'Failed to fetch questions' });
  }
};