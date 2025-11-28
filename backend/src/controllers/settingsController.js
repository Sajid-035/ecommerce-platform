const Setting = require('../models/Setting');

// Get all settings
exports.getAllSettings = async (req, res) => {
  try {
    const settings = await Setting.findAll({
      order: [['key', 'ASC']]
    });

    // Convert to key-value object
    const settingsObj = {};
    settings.forEach(setting => {
      let value = setting.value;
      if (setting.type === 'number') value = parseFloat(value);
      if (setting.type === 'boolean') value = value === 'true';
      if (setting.type === 'json') value = JSON.parse(value);
      settingsObj[setting.key] = value;
    });

    res.json({ settings: settingsObj, raw: settings });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ message: 'Failed to fetch settings' });
  }
};

// Update setting
exports.updateSetting = async (req, res) => {
  try {
    const { key, value, type } = req.body;

    let [setting, created] = await Setting.findOrCreate({
      where: { key },
      defaults: { value: String(value), type: type || 'string' }
    });

    if (!created) {
      setting.value = String(value);
      if (type) setting.type = type;
      await setting.save();
    }

    res.json({ 
      message: 'Setting updated successfully', 
      setting 
    });
  } catch (error) {
    console.error('Update setting error:', error);
    res.status(500).json({ message: 'Failed to update setting' });
  }
};

// Initialize default settings
exports.initializeSettings = async (req, res) => {
  try {
    const defaults = [
      { key: 'commission_rate', value: '5', type: 'number', description: 'Platform commission percentage' },
      { key: 'payment_fee', value: '2', type: 'number', description: 'Payment processing fee percentage' },
      { key: 'min_order_amount', value: '100', type: 'number', description: 'Minimum order amount' },
      { key: 'max_order_amount', value: '100000', type: 'number', description: 'Maximum order amount' },
      { key: 'allow_returns', value: 'true', type: 'boolean', description: 'Allow order returns' },
      { key: 'return_window_days', value: '7', type: 'number', description: 'Days allowed for returns' },
      { key: 'platform_name', value: 'E-Commerce Platform', type: 'string', description: 'Platform name' },
      { key: 'support_email', value: 'support@platform.com', type: 'string', description: 'Support email' },
      { key: 'maintenance_mode', value: 'false', type: 'boolean', description: 'Maintenance mode' }
    ];

    for (const def of defaults) {
      await Setting.findOrCreate({
        where: { key: def.key },
        defaults: def
      });
    }

    res.json({ message: 'Settings initialized successfully' });
  } catch (error) {
    console.error('Initialize settings error:', error);
    res.status(500).json({ message: 'Failed to initialize settings' });
  }
};
