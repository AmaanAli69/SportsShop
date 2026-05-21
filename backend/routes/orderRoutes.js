const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const asyncHandler = require('express-async-handler');
const { protect, admin } = require('../middleware/authMiddleware');

// @route   POST /api/orders
// @access  Private
router.post('/', protect, asyncHandler(async (req, res) => {
  const { orderItems, shippingAddress, paymentMethod, itemsPrice, taxPrice, shippingPrice, totalPrice } = req.body;
  if (!orderItems || orderItems.length === 0) {
    res.status(400); throw new Error('No order items');
  }
  const order = new Order({
    user: req.user._id,
    orderItems, shippingAddress, paymentMethod,
    itemsPrice, taxPrice, shippingPrice, totalPrice,
  });
  const createdOrder = await order.save();
  res.status(201).json(createdOrder);
}));

// @route   GET /api/orders/myorders  ← MUST be before /:id
// @access  Private
router.get('/myorders', protect, asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(orders);
}));

// @route   GET /api/orders  (all orders for admin)  ← MUST be before /:id
// @access  Private/Admin
router.get('/', protect, admin, asyncHandler(async (req, res) => {
  const orders = await Order.find({}).populate('user', 'id name email').sort({ createdAt: -1 });
  res.json(orders);
}));

// @route   GET /api/orders/:id
// @access  Private
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (order) { res.json(order); }
  else { res.status(404); throw new Error('Order not found'); }
}));

// @route   PUT /api/orders/:id/pay   — called after PayPal / Stripe sandbox success
// @access  Private
router.put('/:id/pay', protect, asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (order) {
    order.isPaid = true;
    order.paidAt = Date.now();
    // Store payment result details sent from the client (PayPal / Stripe)
    order.paymentResult = {
      id:           req.body.id,
      status:       req.body.status,
      update_time:  req.body.update_time,
      email_address: req.body.payer?.email_address,
    };
    const updatedOrder = await order.save();
    const populatedOrder = await Order.findById(updatedOrder._id).populate('user', 'name email');
    res.json(populatedOrder);
  } else {
    res.status(404); throw new Error('Order not found');
  }
}));

// @route   PUT /api/orders/:id/deliver
// @access  Private/Admin
router.put('/:id/deliver', protect, admin, asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (order) {
    order.isDelivered = true;
    order.deliveredAt = Date.now();
    const updatedOrder = await order.save();
    const populatedOrder = await Order.findById(updatedOrder._id).populate('user', 'name email');
    res.json(populatedOrder);
  } else {
    res.status(404); throw new Error('Order not found');
  }
}));

// @route   PUT /api/orders/:id/status  (admin sets any status)
// @access  Private/Admin
router.put('/:id/status', protect, admin, asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowed = ['unpaid', 'paid', 'processing', 'shipped', 'delivered'];
  if (!allowed.includes(status)) {
    res.status(400); throw new Error('Invalid status');
  }
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }

  const isCOD = order.paymentMethod?.toLowerCase() === 'cash on delivery';

  // Validate status transitions based on payment method
  if (isCOD) {
    // For COD: unpaid → processing → shipped → delivered → paid
    const validTransitions = {
      'unpaid': ['processing'],
      'processing': ['shipped'],
      'shipped': ['delivered'],
      'delivered': ['paid'],
      'paid': ['paid'], // Can stay at paid
    };
    const currentStatus = order.status || 'unpaid';
    if (!validTransitions[currentStatus]?.includes(status)) {
      res.status(400);
      throw new Error(`Invalid status transition from ${currentStatus} to ${status} for COD orders`);
    }
  } else {
    // For PayPal/Credit Card: unpaid → paid → processing → shipped → delivered
    const validTransitions = {
      'unpaid': ['paid'],
      'paid': ['processing'],
      'processing': ['shipped'],
      'shipped': ['delivered'],
      'delivered': ['delivered'], // Can stay at delivered
    };
    const currentStatus = order.status || 'unpaid';
    if (!validTransitions[currentStatus]?.includes(status)) {
      res.status(400);
      throw new Error(`Invalid status transition from ${currentStatus} to ${status}`);
    }
  }

  order.status = status;

  // Keep isPaid / isDelivered flags in sync
  if (isCOD) {
    // For COD, only mark as paid when status is 'paid'
    if (status === 'paid') {
      order.isPaid = true;
      order.paidAt = order.paidAt || Date.now();
    } else if (status === 'delivered') {
      order.isDelivered = true;
      order.deliveredAt = order.deliveredAt || Date.now();
    }
  } else {
    // For other payment methods
    if (status === 'unpaid') {
      order.isPaid = false;
      order.isDelivered = false;
      order.paidAt = undefined;
      order.deliveredAt = undefined;
    } else if (status === 'paid') {
      order.isPaid = true;
      order.isDelivered = false;
      order.paidAt = order.paidAt || Date.now();
      order.deliveredAt = undefined;
    } else if (status === 'processing' || status === 'shipped') {
      order.isPaid = true;
      order.isDelivered = false;
      order.paidAt = order.paidAt || Date.now();
    } else if (status === 'delivered') {
      order.isPaid = true;
      order.isDelivered = true;
      order.paidAt = order.paidAt || Date.now();
      order.deliveredAt = order.deliveredAt || Date.now();
    }
  }

  const updated = await order.save();
  const populatedOrder = await Order.findById(updated._id).populate('user', 'name email');
  res.json(populatedOrder);
}));

module.exports = router;
