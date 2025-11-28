// ==========================================
// FILE: backend/src/controllers/chatController.js
// CREATE THIS NEW FILE
// ==========================================
const Chat = require('../models/Chat');
const Company = require('../models/Company');
const User = require('../models/User');
const { Op } = require('sequelize');

// Send message (storekeeper or company)
exports.sendMessage = async (req, res) => {
  try {
    const { companyId, message } = req.body;
    const senderRole = req.user.role;

    // If company is sending, get their company ID
    let actualCompanyId = companyId;
    if (senderRole === 'company') {
      const company = await Company.findOne({ where: { userId: req.user.id } });
      if (!company) {
        return res.status(404).json({ message: 'Company profile not found' });
      }
      actualCompanyId = company.id;
    }

    const chat = await Chat.create({
      storekeeperId: senderRole === 'storekeeper' ? req.user.id : req.body.storekeeperId,
      companyId: actualCompanyId,
      message,
      senderRole
    });

    res.status(201).json({ message: 'Message sent', chat });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Failed to send message' });
  }
};

// Get conversation between storekeeper and company
exports.getConversation = async (req, res) => {
  try {
    const { companyId } = req.params;
    const userRole = req.user.role;

    let whereClause = {};

    if (userRole === 'storekeeper') {
      whereClause = {
        storekeeperId: req.user.id,
        companyId
      };
    } else if (userRole === 'company') {
      const company = await Company.findOne({ where: { userId: req.user.id } });
      if (!company) {
        return res.status(404).json({ message: 'Company profile not found' });
      }
      whereClause = {
        companyId: company.id
      };
      // If storekeeperId is provided, filter by it
      if (req.query.storekeeperId) {
        whereClause.storekeeperId = req.query.storekeeperId;
      }
    }

    const messages = await Chat.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'storekeeper',
          attributes: ['id', 'name', 'email']
        },
        {
          model: Company,
          attributes: ['id', 'companyName', 'logo'],
          include: [{
            model: User,
            attributes: ['id', 'name']
          }]
        }
      ],
      order: [['createdAt', 'ASC']]
    });

    // Mark messages as read
    if (userRole === 'company') {
      await Chat.update(
        { isRead: true },
        { 
          where: { 
            ...whereClause,
            senderRole: 'storekeeper',
            isRead: false
          }
        }
      );
    } else if (userRole === 'storekeeper') {
      await Chat.update(
        { isRead: true },
        { 
          where: { 
            ...whereClause,
            senderRole: 'company',
            isRead: false
          }
        }
      );
    }

    res.json({ messages });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ message: 'Failed to fetch conversation' });
  }
};

// Get all conversations for company (list of storekeepers who messaged)
exports.getCompanyConversations = async (req, res) => {
  try {
    const company = await Company.findOne({ where: { userId: req.user.id } });
    if (!company) {
      return res.status(404).json({ message: 'Company profile not found' });
    }

    // Get unique storekeepers who have messaged this company
    const conversations = await Chat.findAll({
      where: { companyId: company.id },
      attributes: ['storekeeperId'],
      group: ['storekeeperId', 'storekeeper.id', 'storekeeper.name', 'storekeeper.email'],
      include: [{
        model: User,
        as: 'storekeeper',
        attributes: ['id', 'name', 'email']
      }]
    });

    // Get unread count for each storekeeper
    const conversationsWithUnread = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await Chat.count({
          where: {
            companyId: company.id,
            storekeeperId: conv.storekeeperId,
            senderRole: 'storekeeper',
            isRead: false
          }
        });

        const lastMessage = await Chat.findOne({
          where: {
            companyId: company.id,
            storekeeperId: conv.storekeeperId
          },
          order: [['createdAt', 'DESC']]
        });

        return {
          storekeeper: conv.storekeeper,
          unreadCount,
          lastMessage: lastMessage?.message,
          lastMessageTime: lastMessage?.createdAt
        };
      })
    );

    res.json({ conversations: conversationsWithUnread });
  } catch (error) {
    console.error('Get company conversations error:', error);
    res.status(500).json({ message: 'Failed to fetch conversations' });
  }
};

// Get unread message count
exports.getUnreadCount = async (req, res) => {
  try {
    const userRole = req.user.role;
    let whereClause = {};

    if (userRole === 'storekeeper') {
      whereClause = {
        storekeeperId: req.user.id,
        senderRole: 'company',
        isRead: false
      };
    } else if (userRole === 'company') {
      const company = await Company.findOne({ where: { userId: req.user.id } });
      if (!company) {
        return res.status(404).json({ message: 'Company profile not found' });
      }
      whereClause = {
        companyId: company.id,
        senderRole: 'storekeeper',
        isRead: false
      };
    }

    const count = await Chat.count({ where: whereClause });
    res.json({ unreadCount: count });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ message: 'Failed to fetch unread count' });
  }
};