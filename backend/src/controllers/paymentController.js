// ==========================================
// FILE: backend/src/controllers/paymentController.js
// COMPLETE FIX - SSL Commerce callback handling + Order creation
// ==========================================
const sequelize = require('../config/database');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const Product = require('../models/Product');
const Company = require('../models/Company');
const User = require('../models/User');
const SSLCommerzPayment = require('sslcommerz-lts');

// Initialize SSLCommerz
const store_id = process.env.SSL_STORE_ID;
const store_passwd = process.env.SSL_STORE_PASSWORD;
const is_live = process.env.SSL_IS_LIVE === 'true';
const test_mode = process.env.SSL_TEST_MODE === 'true';

// ✅ FIX: Ensure URLs don't have double slashes
const BACKEND_URL = process.env.BACKEND_URL?.replace(/\/+$/, ''); // Remove trailing slash
const FRONTEND_URL = process.env.FRONTEND_URL?.replace(/\/+$/, '');

console.log('🔧 Payment Configuration:');
console.log('Backend URL:', BACKEND_URL);
console.log('Frontend URL:', FRONTEND_URL);
console.log('Test Mode:', test_mode);
console.log('Store ID:', store_id ? '✅ Set' : '❌ Not Set');

// Initiate Payment Session
exports.initiatePayment = async (req, res) => {
  const { selectedCompanies, paymentMethod } = req.body;
  const storekeeperId = req.user.id;

  console.log('🔵 Payment Initiation Started');
  console.log('Payment Method:', paymentMethod);
  console.log('Selected Companies:', selectedCompanies?.length);

  if (!selectedCompanies || selectedCompanies.length === 0) {
    return res.status(400).json({ message: 'No companies selected for checkout' });
  }

  if (!['sslcommerz', 'cash_on_delivery'].includes(paymentMethod)) {
    return res.status(400).json({ message: 'Invalid payment method' });
  }

  const t = await sequelize.transaction();

  try {
    // Validate and calculate totals
    let totalAmount = 0;
    const companyDistribution = [];
    const cartSnapshot = [];

    for (const company of selectedCompanies) {
      let companyTotal = 0;
      const companyItems = [];

      for (const item of company.items) {
        const product = await Product.findByPk(item.id, { transaction: t });
        
        if (!product) {
          throw new Error(`Product ${item.id} not found`);
        }
        if (product.stock < item.quantity) {
          throw new Error(`Insufficient stock for ${product.name}`);
        }

        const itemTotal = parseFloat(product.price) * item.quantity;
        companyTotal += itemTotal;

        companyItems.push({
          productId: item.id,
          name: product.name,
          price: product.price,
          quantity: item.quantity,
          subtotal: itemTotal
        });
      }

      companyDistribution.push({
        companyId: company.companyId,
        companyName: company.companyName,
        amount: companyTotal,
        items: companyItems
      });

      cartSnapshot.push(...companyItems);
      totalAmount += companyTotal;
    }

    console.log('✅ Validation complete. Total:', totalAmount);

    // Create payment record
    const payment = await Payment.create({
      storekeeperId,
      totalAmount,
      paymentMethod,
      paymentStatus: paymentMethod === 'cash_on_delivery' ? 'completed' : 'pending',
      companyDistribution,
      cartSnapshot,
      currency: 'BDT'
    }, { transaction: t });

    console.log('✅ Payment record created:', payment.id);

    // ✅ CASE 1: Cash on Delivery - Create orders immediately
    if (paymentMethod === 'cash_on_delivery') {
      console.log('💵 Cash on Delivery - Creating orders immediately');
      
      const orderIds = await createOrdersFromPayment(payment, t);
      
      console.log('✅ Orders created:', orderIds);

      await payment.update({
        companyDistribution: payment.companyDistribution.map((dist, idx) => ({
          ...dist,
          orderIds: [orderIds[idx]]
        }))
      }, { transaction: t });

      await t.commit();

      console.log('✅ Cash on Delivery complete');

      return res.json({
        success: true,
        paymentMethod: 'cash_on_delivery',
        paymentId: payment.id,
        orders: orderIds,
        redirectUrl: `/order-success?paymentId=${payment.id}`,
        message: 'Orders placed successfully with Cash on Delivery'
      });
    }

    // ✅ CASE 2: Test Mode - Simulate successful payment
    if (test_mode || !store_id || !store_passwd) {
      console.log('⚠️ Running in TEST MODE - SSL Commerce bypassed');
      
      const transactionId = `TEST_TXN${Date.now()}`;
      
      await payment.update({
        transactionId,
        paymentStatus: 'completed',
        validationId: 'TEST_VALIDATION',
        cardType: 'TEST',
        cardNo: 'XXXX-XXXX-XXXX-1234'
      }, { transaction: t });

      const orderIds = await createOrdersFromPayment(payment, t);
      
      console.log('✅ Test orders created:', orderIds);

      await payment.update({
        companyDistribution: payment.companyDistribution.map((dist, idx) => ({
          ...dist,
          orderIds: [orderIds[idx]]
        }))
      }, { transaction: t });

      await t.commit();

      console.log('✅ Test Mode payment complete');

      return res.json({
        success: true,
        paymentMethod: 'sslcommerz',
        testMode: true,
        redirectUrl: `/payment-success?paymentId=${payment.id}`,
        paymentId: payment.id,
        transactionId,
        message: '⚠️ TEST MODE: Payment simulated successfully'
      });
    }

    // ✅ CASE 3: SSL Commerce Production
    console.log('🔐 Initializing SSL Commerce payment');
    
    const transactionId = `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const user = await User.findByPk(storekeeperId);
    
    // ✅ FIX: Proper callback URLs without double slashes
    const data = {
      total_amount: totalAmount,
      currency: 'BDT',
      tran_id: transactionId,
      success_url: `${BACKEND_URL}/api/payments/success`,
      fail_url: `${BACKEND_URL}/api/payments/fail`,
      cancel_url: `${BACKEND_URL}/api/payments/cancel`,
      ipn_url: `${BACKEND_URL}/api/payments/ipn`,
      shipping_method: 'NO',
      product_name: `Order for ${companyDistribution.length} companies`,
      product_category: 'General',
      product_profile: 'general',
      cus_name: user?.name || req.user.name || 'Customer',
      cus_email: user?.email || req.user.email || 'customer@example.com',
      cus_add1: 'Dhaka',
      cus_city: 'Dhaka',
      cus_postcode: '1000',
      cus_country: 'Bangladesh',
      cus_phone: user?.phone || '01700000000',
      value_a: payment.id,
      value_b: storekeeperId,
      value_c: 'multi_company_order'
    };

    console.log('📤 SSL Commerce Request URLs:');
    console.log('Success URL:', data.success_url);
    console.log('Fail URL:', data.fail_url);
    console.log('Cancel URL:', data.cancel_url);

    const sslcz = new SSLCommerzPayment(store_id, store_passwd, is_live);
    const apiResponse = await sslcz.init(data);

    console.log('📥 SSL Commerce Response:', apiResponse?.status);

    if (apiResponse?.GatewayPageURL) {
      await payment.update({
        transactionId,
        sessionKey: apiResponse.sessionkey,
        gatewayPageURL: apiResponse.GatewayPageURL,
        paymentStatus: 'processing'
      }, { transaction: t });

      await t.commit();

      console.log('✅ SSL Commerce initialized successfully');

      res.json({
        success: true,
        paymentMethod: 'sslcommerz',
        gatewayPageURL: apiResponse.GatewayPageURL,
        paymentId: payment.id,
        transactionId
      });
    } else {
      console.error('❌ SSL Commerce initialization failed:', apiResponse);
      throw new Error(`Failed to initialize SSL Commerce payment: ${apiResponse?.failedreason || 'Unknown error'}`);
    }

  } catch (error) {
    await t.rollback();
    console.error('❌ Payment initiation error:', error);
    res.status(500).json({ 
      message: 'Failed to initiate payment', 
      error: error.message 
    });
  }
};

// ✅ SSL Commerce Success Callback (GET and POST)
exports.paymentSuccess = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    console.log('✅ Payment Success Callback Received');
    console.log('Method:', req.method);
    
    // SSL Commerce sends data via GET or POST
    const data = req.method === 'GET' ? req.query : req.body;
    const { tran_id, val_id, amount, card_type, store_amount, card_no, bank_tran_id } = data;

    console.log('Transaction ID:', tran_id);
    console.log('Validation ID:', val_id);
    console.log('Amount:', amount);

    if (!tran_id) {
      console.error('❌ No transaction ID received');
      await t.rollback();
      return res.redirect(`${FRONTEND_URL}/payment-failed?error=payment_not_found`);
    }

    const payment = await Payment.findOne({
      where: { transactionId: tran_id },
      transaction: t
    });

    if (!payment) {
      console.error('❌ Payment not found for transaction:', tran_id);
      await t.rollback();
      return res.redirect(`${FRONTEND_URL}/payment-failed?error=payment_not_found`);
    }

    console.log('✅ Payment found:', payment.id);

    // ✅ Validate payment with SSL Commerce
    console.log('🔍 Validating with SSL Commerce...');
    const sslcz = new SSLCommerzPayment(store_id, store_passwd, is_live);
    const validation = await sslcz.validate({ val_id });

    console.log('SSL Commerce validation status:', validation.status);

    if (validation.status === 'VALID' || validation.status === 'VALIDATED') {
      console.log('✅ Payment validated - Creating orders');

      await payment.update({
        paymentStatus: 'completed',
        validationId: val_id,
        cardType: card_type,
        cardNo: card_no,
        bankTransactionId: bank_tran_id,
        ipnResponse: validation
      }, { transaction: t });

      // ✅ Create orders from validated payment
      const orderIds = await createOrdersFromPayment(payment, t);

      console.log('✅ Orders created:', orderIds);

      const updatedDistribution = payment.companyDistribution.map((dist, idx) => ({
        ...dist,
        orderIds: [orderIds[idx]]
      }));

      await payment.update({
        companyDistribution: updatedDistribution
      }, { transaction: t });

      await t.commit();

      console.log('✅ Payment success complete - Redirecting to frontend');

      return res.redirect(`${FRONTEND_URL}/payment-success?paymentId=${payment.id}`);
    } else {
      console.error('❌ Payment validation failed:', validation);
      
      await payment.update({
        paymentStatus: 'failed',
        failureReason: 'Payment validation failed'
      }, { transaction: t });

      await t.rollback();
      return res.redirect(`${FRONTEND_URL}/payment-failed?error=validation_failed`);
    }

  } catch (error) {
    await t.rollback();
    console.error('❌ Payment success handler error:', error);
    console.error('Error stack:', error.stack);
    res.redirect(`${FRONTEND_URL}/payment-failed?error=processing_error`);
  }
};

// ✅ SSL Commerce Fail Callback (GET and POST)
exports.paymentFail = async (req, res) => {
  try {
    console.log('❌ Payment Failed Callback');
    
    const data = req.method === 'GET' ? req.query : req.body;
    const { tran_id } = data;

    console.log('Failed Transaction ID:', tran_id);

    if (tran_id) {
      const payment = await Payment.findOne({ where: { transactionId: tran_id } });
      
      if (payment) {
        await payment.update({
          paymentStatus: 'failed',
          failureReason: 'Payment failed at gateway'
        });
        console.log('✅ Payment marked as failed');
      }
    }

    res.redirect(`${FRONTEND_URL}/payment-failed?error=payment_failed`);
  } catch (error) {
    console.error('❌ Payment fail handler error:', error);
    res.redirect(`${FRONTEND_URL}/payment-failed?error=unknown`);
  }
};

// ✅ SSL Commerce Cancel Callback (GET and POST)
exports.paymentCancel = async (req, res) => {
  try {
    console.log('⚠️ Payment Cancelled');
    
    const data = req.method === 'GET' ? req.query : req.body;
    const { tran_id } = data;

    console.log('Cancelled Transaction ID:', tran_id);

    if (tran_id) {
      const payment = await Payment.findOne({ where: { transactionId: tran_id } });
      
      if (payment) {
        await payment.update({
          paymentStatus: 'cancelled',
          failureReason: 'Payment cancelled by user'
        });
        console.log('✅ Payment marked as cancelled');
      }
    }

    res.redirect(`${FRONTEND_URL}/checkout?cancelled=true`);
  } catch (error) {
    console.error('❌ Payment cancel handler error:', error);
    res.redirect(`${FRONTEND_URL}/checkout?error=true`);
  }
};

// IPN Handler
exports.paymentIPN = async (req, res) => {
  try {
    console.log('📡 IPN Received');
    const { tran_id, val_id, status } = req.body;

    console.log('IPN Data:', { tran_id, val_id, status });

    const payment = await Payment.findOne({ where: { transactionId: tran_id } });

    if (payment && status === 'VALID') {
      await payment.update({
        paymentStatus: 'completed',
        validationId: val_id,
        ipnResponse: req.body
      });
      console.log('✅ IPN processed successfully');
    }

    res.status(200).send('IPN received');
  } catch (error) {
    console.error('❌ IPN handler error:', error);
    res.status(500).send('IPN processing failed');
  }
};

// ✅ Helper function to create orders from payment
async function createOrdersFromPayment(payment, transaction) {
  const orderIds = [];

  console.log('📦 Creating orders for payment:', payment.id);
  console.log('Payment method:', payment.paymentMethod);
  console.log('Companies:', payment.companyDistribution.length);

  for (const companyDist of payment.companyDistribution) {
    console.log(`  → Creating order for company: ${companyDist.companyName}`);

    const order = await Order.create({
      storekeeperId: payment.storekeeperId,
      companyId: companyDist.companyId,
      paymentId: payment.id,
      totalAmount: companyDist.amount,
      paymentMethod: payment.paymentMethod,
      // ✅ IMPORTANT: SSL Commerce payments are already paid, COD is not
      isPaid: payment.paymentMethod === 'sslcommerz',
      paidAt: payment.paymentMethod === 'sslcommerz' ? new Date() : null,
      status: 'pending'
    }, { transaction });

    console.log(`  ✅ Order created: ${order.id}`);

    // Create order items and reduce stock
    for (const item of companyDist.items) {
      await OrderItem.create({
        orderId: order.id,
        productId: item.productId,
        quantity: item.quantity,
        price: item.price
      }, { transaction });

      const product = await Product.findByPk(item.productId, { transaction });
      if (product) {
        product.stock -= item.quantity;
        await product.save({ transaction });
        console.log(`    📉 Stock reduced: ${product.name} (${item.quantity} units)`);
      }
    }

    orderIds.push(order.id);
  }

  console.log('✅ All orders created successfully:', orderIds);
  return orderIds;
}

// Get payment details
exports.getPaymentDetails = async (req, res) => {
  try {
    const { paymentId } = req.params;

    const payment = await Payment.findByPk(paymentId, {
      include: [
        { 
          model: User,
          as: 'storekeeper',
          attributes: ['name', 'email'] 
        }
      ]
    });

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    if (payment.storekeeperId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json({ payment });
  } catch (error) {
    console.error('Get payment details error:', error);
    res.status(500).json({ message: 'Failed to fetch payment details' });
  }
};

module.exports = exports;