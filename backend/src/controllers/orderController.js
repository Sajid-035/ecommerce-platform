// ==========================================
// FILE: backend/src/controllers/orderController.js
// UPDATED - Auto-add to inventory when order is delivered
// ==========================================
const sequelize = require('../config/database');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const Product = require('../models/Product');
const Company = require('../models/Company');
const User = require('../models/User');
const Inventory = require('../models/Inventory'); // ✅ ADD THIS

// NOTE: Order creation is now handled by paymentController.js
// This controller only handles order management

// Get orders for the logged-in storekeeper
exports.getStorekeeperOrders = async (req, res) => {
  try {
    const orders = await Order.findAll({
      where: { storekeeperId: req.user.id },
      include: [
        { model: Company, attributes: ['companyName'] },
        { 
          model: OrderItem, 
          include: [{ model: Product, attributes: ['name'] }] 
        }
      ],
      order: [['createdAt', 'DESC']]
    });
    res.json({ orders });
  } catch (error) {
    console.error('Get storekeeper orders error:', error);
    res.status(500).json({ message: 'Failed to fetch orders', error: error.message });
  }
};

// Get all orders for a company's products
exports.getCompanyOrders = async (req, res) => {
  try {
    const company = await Company.findOne({ where: { userId: req.user.id } });
    
    if (!company) {
      return res.status(404).json({ message: 'Company profile not found' });
    }

    const orders = await Order.findAll({
      where: { companyId: company.id },
      include: [
        { 
          model: User, 
          as: 'storekeeper',
          attributes: ['name', 'email'] 
        },
        { 
          model: OrderItem, 
          include: [{ 
            model: Product, 
            attributes: ['name', 'price'] 
          }] 
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({ orders });
  } catch (error) {
    console.error('Get company orders error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch orders', 
      error: error.message
    });
  }
};

// ✅ NEW HELPER FUNCTION: Add order items to storekeeper inventory
async function addOrderToInventory(order, transaction) {
  try {
    console.log(`📦 Adding order ${order.id} to storekeeper inventory...`);

    // Get all order items with product details
    const orderItems = await OrderItem.findAll({
      where: { orderId: order.id },
      include: [{ model: Product }],
      transaction
    });

    for (const orderItem of orderItems) {
      const product = orderItem.Product;
      const orderedQuantity = orderItem.quantity;

      // Check if this product already exists in storekeeper's inventory
      let inventoryItem = await Inventory.findOne({
        where: {
          storekeeperId: order.storekeeperId,
          productId: product.id
        },
        transaction
      });

      if (inventoryItem) {
        // ✅ Product exists in inventory - increase stock
        console.log(`  ➕ Updating existing inventory: ${product.name} (+${orderedQuantity})`);
        
        inventoryItem.currentStock += orderedQuantity;
        inventoryItem.lastRestockedAt = new Date();
        
        // If location is empty, set to "Warehouse"
        if (!inventoryItem.location || inventoryItem.location.trim() === '') {
          inventoryItem.location = 'Warehouse';
        }
        
        await inventoryItem.save({ transaction });
        
        console.log(`  ✅ Updated: ${product.name} - New stock: ${inventoryItem.currentStock}`);
      } else {
        // ✅ New product - create inventory entry
        console.log(`  ➕ Creating new inventory entry: ${product.name}`);
        
        inventoryItem = await Inventory.create({
          storekeeperId: order.storekeeperId,
          productId: product.id,
          customProductId: null,
          currentStock: orderedQuantity,
          minimumStock: orderedQuantity, // Use ordered quantity as minimum stock for new entries
          maximumStock: null,
          location: 'Warehouse', // Default location for new entries
          notes: `Auto-added from order #${order.id.slice(0, 8)}`,
          manualSoldCount: 0,
          lastRestockedAt: new Date()
        }, { transaction });
        
        console.log(`  ✅ Created: ${product.name} - Initial stock: ${orderedQuantity}`);
      }
    }

    console.log(`✅ Successfully added order ${order.id} to inventory`);
    return true;
  } catch (error) {
    console.error('❌ Error adding order to inventory:', error);
    throw error;
  }
}

// Update order status (Company) - UPDATED: Auto-add to inventory when delivered
exports.updateOrderStatus = async (req, res) => {
  const t = await sequelize.transaction();
  
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    // UPDATED: Removed "accepted" from valid statuses
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const order = await Order.findByPk(orderId, {
      include: [
        { model: Company },
        { model: OrderItem }
      ],
      transaction: t
    });

    if (!order) {
      await t.rollback();
      return res.status(404).json({ message: 'Order not found' });
    }

    const company = await Company.findOne({ 
      where: { userId: req.user.id },
      transaction: t 
    });
    
    if (!company || order.companyId !== company.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Not authorized to update this order' });
    }

    // UPDATED: Cannot cancel paid orders (only unpaid/COD before processing)
    if (status === 'cancelled') {
      if (order.isPaid && order.paymentMethod === 'sslcommerz') {
        await t.rollback();
        return res.status(400).json({ 
          message: 'Cannot cancel paid orders. Customer must request return instead.' 
        });
      }
      
      // Restore stock for cancelled orders
      for (const orderItem of order.OrderItems) {
        const product = await Product.findByPk(orderItem.productId, { transaction: t });
        if (product) {
          product.stock += orderItem.quantity;
          await product.save({ transaction: t });
        }
      }
    }

    const oldStatus = order.status;
    order.status = status;
    await order.save({ transaction: t });

    // ✅ NEW: If status changed to "delivered", add products to storekeeper inventory
    if (status === 'delivered' && oldStatus !== 'delivered') {
      console.log(`🚚 Order marked as delivered - adding to inventory...`);
      await addOrderToInventory(order, t);
    }

    await t.commit();

    const updatedOrder = await Order.findByPk(orderId, {
      include: [
        { model: Company },
        { 
          model: OrderItem, 
          include: [{ model: Product }] 
        },
        { 
          model: User, 
          as: 'storekeeper',
          attributes: ['name', 'email'] 
        }
      ]
    });

    // ✅ Enhanced success message
    let message = `Order status updated to ${status}`;
    if (status === 'delivered') {
      message += '. Products have been automatically added to storekeeper inventory.';
    }

    res.json({ 
      message, 
      order: updatedOrder
    });

  } catch (error) {
    await t.rollback();
    console.error('Update order status error:', error);
    res.status(500).json({ message: 'Failed to update order status', error: error.message });
  }
};

// Cancel order (Storekeeper) - UPDATED: Only before shipped
exports.cancelOrder = async (req, res) => {
  const t = await sequelize.transaction();
  
  try {
    const { orderId } = req.params;

    const order = await Order.findByPk(orderId, {
      include: [{ model: OrderItem }],
      transaction: t
    });

    if (!order) {
      await t.rollback();
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.storekeeperId !== req.user.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Not authorized to cancel this order' });
    }

    // UPDATED: Can only cancel before shipped (not just pending)
    if (['shipped', 'delivered', 'returned'].includes(order.status)) {
      await t.rollback();
      return res.status(400).json({ 
        message: 'Cannot cancel order after it has been shipped. Please request a return instead.' 
      });
    }

    if (order.status === 'cancelled') {
      await t.rollback();
      return res.status(400).json({ message: 'Order is already cancelled' });
    }

    // For paid orders, inform user they may need to wait for refund
    let message = 'Order cancelled successfully and stock has been restored';
    if (order.isPaid && order.paymentMethod === 'sslcommerz') {
      message = 'Order cancelled successfully. Refund will be processed within 7-10 business days.';
    }

    // Restore stock for all items
    for (const orderItem of order.OrderItems) {
      const product = await Product.findByPk(orderItem.productId, { transaction: t });
      if (product) {
        product.stock += orderItem.quantity;
        await product.save({ transaction: t });
      }
    }

    order.status = 'cancelled';
    order.cancellationReason = 'Cancelled by storekeeper';
    order.cancelledAt = new Date();
    await order.save({ transaction: t });

    await t.commit();

    res.json({ message, order });

  } catch (error) {
    await t.rollback();
    console.error('Cancel order error:', error);
    res.status(500).json({ message: 'Failed to cancel order', error: error.message });
  }
};

// Request return (Storekeeper) - Only if delivered within 4 days
exports.requestReturn = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { returnReason } = req.body;

    if (!returnReason || returnReason.trim() === '') {
      return res.status(400).json({ message: 'Return reason is required' });
    }

    const order = await Order.findByPk(orderId, {
      include: [
        { model: Company, attributes: ['companyName'] },
        { model: OrderItem }
      ]
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.storekeeperId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to return this order' });
    }

    if (order.status !== 'delivered') {
      return res.status(400).json({ 
        message: 'Can only request return for delivered orders' 
      });
    }

    // Check if order was delivered within 4 days
    const deliveryDate = order.updatedAt;
    const currentDate = new Date();
    const daysDifference = Math.floor((currentDate - deliveryDate) / (1000 * 60 * 60 * 24));

    if (daysDifference > 4) {
      return res.status(400).json({ 
        message: `Return period has expired. Returns are only accepted within 4 days of delivery.` 
      });
    }

    if (order.returnStatus) {
      return res.status(400).json({ 
        message: `Return already ${order.returnStatus}` 
      });
    }

    order.returnStatus = 'requested';
    order.returnReason = returnReason;
    order.returnRequestedAt = new Date();
    await order.save();

    res.json({ 
      message: 'Return request submitted successfully.', 
      order 
    });

  } catch (error) {
    console.error('Request return error:', error);
    res.status(500).json({ message: 'Failed to request return', error: error.message });
  }
};

// Handle return request (Company) - UPDATED: Remove from inventory when approved
exports.handleReturnRequest = async (req, res) => {
  const t = await sequelize.transaction();
  
  try {
    const { orderId } = req.params;
    const { action, rejectionReason } = req.body;

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Action must be either approve or reject' });
    }

    if (action === 'reject' && (!rejectionReason || rejectionReason.trim() === '')) {
      return res.status(400).json({ message: 'Rejection reason is required' });
    }

    const order = await Order.findByPk(orderId, {
      include: [{ model: OrderItem }],
      transaction: t
    });

    if (!order) {
      await t.rollback();
      return res.status(404).json({ message: 'Order not found' });
    }

    const company = await Company.findOne({ 
      where: { userId: req.user.id },
      transaction: t 
    });
    
    if (!company || order.companyId !== company.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Not authorized to handle this return' });
    }

    if (order.returnStatus !== 'requested') {
      await t.rollback();
      return res.status(400).json({ 
        message: 'No pending return request for this order' 
      });
    }

    if (action === 'approve') {
      // ✅ Restore stock to company
      for (const orderItem of order.OrderItems) {
        const product = await Product.findByPk(orderItem.productId, { transaction: t });
        if (product) {
          product.stock += orderItem.quantity;
          await product.save({ transaction: t });
        }
      }

      // ✅ NEW: Remove from storekeeper inventory
      console.log(`🔄 Return approved - removing from storekeeper inventory...`);
      for (const orderItem of order.OrderItems) {
        const inventoryItem = await Inventory.findOne({
          where: {
            storekeeperId: order.storekeeperId,
            productId: orderItem.productId
          },
          transaction: t
        });

        if (inventoryItem) {
          // Decrease inventory stock
          const newStock = Math.max(0, inventoryItem.currentStock - orderItem.quantity);
          inventoryItem.currentStock = newStock;
          
          // If stock becomes 0, optionally delete the inventory item
          if (newStock === 0) {
            console.log(`  🗑️  Removing ${orderItem.Product?.name} from inventory (stock reached 0)`);
            await inventoryItem.destroy({ transaction: t });
          } else {
            console.log(`  ➖ Decreased stock for ${orderItem.Product?.name}: ${inventoryItem.currentStock} → ${newStock}`);
            await inventoryItem.save({ transaction: t });
          }
        }
      }

      order.returnStatus = 'approved';
      order.returnApprovedAt = new Date();
      order.status = 'returned';
      await order.save({ transaction: t });

      await t.commit();

      res.json({ 
        message: 'Return approved. Stock restored to company and removed from storekeeper inventory.', 
        order 
      });

    } else {
      order.returnStatus = 'rejected';
      order.returnRejectionReason = rejectionReason;
      order.returnRejectedAt = new Date();
      await order.save({ transaction: t });

      await t.commit();

      res.json({ 
        message: 'Return request rejected', 
        order 
      });
    }

  } catch (error) {
    await t.rollback();
    console.error('Handle return request error:', error);
    res.status(500).json({ message: 'Failed to handle return request', error: error.message });
  }
};

// Get order statistics for company
exports.getCompanyOrderStats = async (req, res) => {
  try {
    const company = await Company.findOne({ where: { userId: req.user.id } });
    
    if (!company) {
      return res.status(404).json({ message: 'Company profile not found' });
    }

    const orders = await Order.findAll({
      where: { companyId: company.id },
      attributes: ['status', 'totalAmount', 'returnStatus']
    });

    const stats = {
      totalOrders: orders.length,
      pendingOrders: orders.filter(o => o.status === 'pending').length,
      processingOrders: orders.filter(o => o.status === 'processing').length,
      shippedOrders: orders.filter(o => o.status === 'shipped').length,
      deliveredOrders: orders.filter(o => o.status === 'delivered').length,
      cancelledOrders: orders.filter(o => o.status === 'cancelled').length,
      returnedOrders: orders.filter(o => o.status === 'returned').length,
      pendingReturns: orders.filter(o => o.returnStatus === 'requested').length,
      totalRevenue: orders
        .filter(o => !['cancelled', 'returned'].includes(o.status))
        .reduce((sum, o) => sum + parseFloat(o.totalAmount), 0)
    };

    res.json({ stats });
  } catch (error) {
    console.error('Get order stats error:', error);
    res.status(500).json({ message: 'Failed to fetch order statistics', error: error.message });
  }
};

module.exports = exports;