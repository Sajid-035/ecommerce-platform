const Feedback = require('../models/Feedback');
const User = require('../models/User');

// Submit feedback (any user)
exports.submitFeedback = async (req, res) => {
  try {
    const { type, subject, message } = req.body;

    const feedback = await Feedback.create({
      userId: req.user.id,
      type,
      subject,
      message
    });

    res.status(201).json({ 
      message: 'Feedback submitted successfully', 
      feedback 
    });
  } catch (error) {
    console.error('Submit feedback error:', error);
    res.status(500).json({ message: 'Failed to submit feedback' });
  }
};

// Get user's feedback
exports.getUserFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.findAll({
      where: { userId: req.user.id },
      order: [['createdAt', 'DESC']]
    });

    res.json({ feedback });
  } catch (error) {
    console.error('Get user feedback error:', error);
    res.status(500).json({ message: 'Failed to fetch feedback' });
  }
};

// Get all feedback (admin)
exports.getAllFeedback = async (req, res) => {
  try {
    const { status, type } = req.query;
    
    let whereClause = {};
    if (status) whereClause.status = status;
    if (type) whereClause.type = type;

    const feedback = await Feedback.findAll({
      where: whereClause,
      include: [{
        model: User,
        attributes: ['name', 'email', 'role']
      }],
      order: [['createdAt', 'DESC']]
    });

    res.json({ feedback });
  } catch (error) {
    console.error('Get all feedback error:', error);
    res.status(500).json({ message: 'Failed to fetch feedback' });
  }
};

// Update feedback status (admin)
exports.updateFeedbackStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminResponse } = req.body;

    const feedback = await Feedback.findByPk(id);
    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    feedback.status = status;
    if (adminResponse) feedback.adminResponse = adminResponse;
    await feedback.save();

    res.json({ 
      message: 'Feedback updated successfully', 
      feedback 
    });
  } catch (error) {
    console.error('Update feedback error:', error);
    res.status(500).json({ message: 'Failed to update feedback' });
  }
};