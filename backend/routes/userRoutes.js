const express = require('express');
const router = express.Router();
const User = require('../models/User');
const asyncHandler = require('express-async-handler');
const jwt = require('jsonwebtoken');
const { protect, admin } = require('../middleware/authMiddleware');

// ── Token generator ────────────────────────────────────────────────────────────
const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

// ─────────────────────────────────────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────────────────────────────────────

// @route   POST /api/users/register
// @access  Public
router.post('/register', asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const userExists = await User.findOne({ email });
  if (userExists) {
    res.status(400); throw new Error('User already exists');
  }

  const user = await User.create({ name, email, password });
  if (user) {
    res.status(201).json({
      _id:     user._id,
      name:    user.name,
      email:   user.email,
      isAdmin: user.isAdmin,
      token:   generateToken(user._id),
    });
  } else {
    res.status(400); throw new Error('Invalid user data');
  }
}));

// @route   POST /api/users/login
// @access  Public
router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (user && (await user.matchPassword(password))) {
    res.json({
      _id:     user._id,
      name:    user.name,
      email:   user.email,
      isAdmin: user.isAdmin,
      token:   generateToken(user._id),
    });
  } else {
    res.status(401); throw new Error('Invalid email or password');
  }
}));

// @route   PUT /api/users/profile
// @access  Private
router.put('/profile', protect, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user) {
    user.name  = req.body.name  || user.name;
    user.email = req.body.email || user.email;
    if (req.body.password) user.password = req.body.password;

    const updatedUser = await user.save();
    res.json({
      _id:     updatedUser._id,
      name:    updatedUser.name,
      email:   updatedUser.email,
      isAdmin: updatedUser.isAdmin,
      token:   generateToken(updatedUser._id),
    });
  } else {
    res.status(404); throw new Error('User not found');
  }
}));

// ─────────────────────────────────────────────────────────────────────────────
// WISHLIST  (must come before /:id routes to avoid route collisions)
// ─────────────────────────────────────────────────────────────────────────────

// @route   GET /api/users/wishlist
// @access  Private
router.get('/wishlist', protect, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('wishlist');
  if (!user) { res.status(404); throw new Error('User not found'); }
  res.json(user.wishlist);
}));

// @route   POST /api/users/wishlist/:productId   (toggles add/remove)
// @access  Private
router.post('/wishlist/:productId', protect, asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const user = await User.findById(req.user._id);
  if (!user) { res.status(404); throw new Error('User not found'); }

  const idx = user.wishlist.findIndex((id) => id.toString() === productId);
  let action;
  if (idx === -1) {
    user.wishlist.push(productId);
    action = 'added';
  } else {
    user.wishlist.splice(idx, 1);
    action = 'removed';
  }
  await user.save();
  res.json({ action, wishlist: user.wishlist });
}));

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN — USER MANAGEMENT
// ─────────────────────────────────────────────────────────────────────────────

// @route   GET /api/users
// @access  Private/Admin
router.get('/', protect, admin, asyncHandler(async (req, res) => {
  const users = await User.find({}).select('-password').sort({ createdAt: -1 });
  res.json(users);
}));

// @route   GET /api/users/:id
// @access  Private/Admin
router.get('/:id', protect, admin, asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (user) { res.json(user); }
  else { res.status(404); throw new Error('User not found'); }
}));

// @route   PUT /api/users/:id   (admin can toggle isAdmin flag)
// @access  Private/Admin
router.put('/:id', protect, admin, asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (user) {
    user.name    = req.body.name    ?? user.name;
    user.email   = req.body.email   ?? user.email;
    user.isAdmin = req.body.isAdmin ?? user.isAdmin;
    const updated = await user.save();
    res.json({
      _id:     updated._id,
      name:    updated.name,
      email:   updated.email,
      isAdmin: updated.isAdmin,
    });
  } else {
    res.status(404); throw new Error('User not found');
  }
}));

// @route   DELETE /api/users/:id
// @access  Private/Admin
router.delete('/:id', protect, admin, asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (user) {
    if (user.isAdmin) {
      res.status(400); throw new Error('Cannot delete admin user');
    }
    await User.deleteOne({ _id: req.params.id });
    res.json({ message: 'User removed' });
  } else {
    res.status(404); throw new Error('User not found');
  }
}));

module.exports = router;
