const User = require('./User');
const Company = require('./Company');
const Product = require('./Product');
const Order = require('./Order');
const OrderItem = require('./OrderItem');
const Setting = require('./Setting');
const Feedback = require('./Feedback');
const Chat = require('./Chat');

const Review = require('./Review');
const Question = require('./Question');
const Inventory = require('./Inventory');
const CustomProduct = require('./CustomProduct');
const Payment = require('./Payment');

// ... existing associations ...

Payment.hasMany(Order, { foreignKey: 'paymentId' });
Order.belongsTo(Payment, { foreignKey: 'paymentId' });

module.exports = {
  User,
  Company,
  Product,
  Order,
  OrderItem,
  Payment,
  Setting,
  Feedback,
  Chat ,
  Review,
  Question,
  Inventory,
  CustomProduct
};
