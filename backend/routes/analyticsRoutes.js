/**
 * analyticsRoutes.js
 * ──────────────────
 * All analytics endpoints for the admin dashboard.
 * Mount in server.js:  app.use('/api/analytics', analyticsRoutes);
 *
 * Every route requires:  protect + admin  (existing middleware)
 * No existing routes, collections, or field names are altered.
 */

const express        = require('express');
const router         = express.Router();
const asyncHandler   = require('express-async-handler');
const mongoose       = require('mongoose');
const Order          = require('../models/Order');
const Product        = require('../models/Product');
const User           = require('../models/User');
const { protect, admin } = require('../middleware/authMiddleware');

const ORDER_STATUSES = ['unpaid', 'paid', 'processing', 'shipped', 'delivered'];

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Returns a Date object at 00:00:00 UTC for `daysAgo` days before today. */
function daysBack(n) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

/** Today at 00:00:00 UTC */
function todayStart() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/** First day of this calendar month, 00:00:00 UTC */
function monthStart() {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/** First day of last calendar month, 00:00:00 UTC */
function lastMonthStart() {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCMonth(d.getUTCMonth() - 1);
  return d;
}

/** Growth percentage, safe for zero-division. */
function growth(current, previous) {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

async function getCategoryProductIds(category) {
  if (!category) return null;
  const productIds = await Product.find({ category }).select('_id').lean();
  return productIds.map((p) => p._id);
}

function applyOrderStatus(match, orderStatus) {
  if (orderStatus) {
    match.status = orderStatus;
  }
  return match;
}

// GET /api/analytics/filter-options
router.get('/filter-options', protect, admin, asyncHandler(async (req, res) => {
  const rawCategories = await Product.distinct('category');
  const categories = rawCategories
    .map((c) => (typeof c === 'string' ? c.trim() : ''))
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  res.json({ categories, orderStatuses: ORDER_STATUSES });
}));

// ─── 1. KPI Summary ─────────────────────────────────────────────────────────
// GET /api/analytics/kpi
router.get('/kpi', protect, admin, asyncHandler(async (req, res) => {
  const category = req.query.category || '';
  const orderStatus = req.query.orderStatus || '';
  const categoryProductIds = await getCategoryProductIds(category);

  if (category && categoryProductIds.length === 0) {
    return res.json({
      revenue: {
        total: 0,
        today: 0,
        weekly: 0,
        monthly: 0,
        monthlyGrowth: 0,
      },
      orders: {
        total: 0,
        paid: 0,
        unpaid: 0,
        processing: 0,
        shipped: 0,
        delivered: 0,
        aov: 0,
      },
      products: {
        total: 0,
        lowStock: 0,
        outOfStock: 0,
      },
      customers: {
        total: 0,
        newMonth: 0,
      },
    });
  }

  const basePaidMatch = applyOrderStatus({ isPaid: true }, orderStatus);
  const baseOrderMatch = applyOrderStatus({}, orderStatus);
  const categoryOrderMatch = categoryProductIds
    ? { 'orderItems.product': { $in: categoryProductIds } }
    : {};

  const paidRevenuePipeline = (dateMatch = {}) => {
    if (!categoryProductIds) {
      return [
        { $match: { ...basePaidMatch, ...dateMatch } },
        { $group: { _id: null, total: { $sum: '$totalPrice' } } },
      ];
    }

    return [
      { $match: { ...basePaidMatch, ...dateMatch } },
      { $unwind: '$orderItems' },
      { $match: { 'orderItems.product': { $in: categoryProductIds } } },
      { $group: { _id: null, total: { $sum: { $multiply: ['$orderItems.qty', '$orderItems.price'] } } } },
    ];
  };

  const [
    today, week, thisMonth, lastMonth,
    orderStats, productStats, userCount, newUsersThisMonth,
  ] = await Promise.all([
    // Today revenue (paid orders)
    Order.aggregate(paidRevenuePipeline({ paidAt: { $gte: todayStart() } })),
    // Last 7 days revenue
    Order.aggregate(paidRevenuePipeline({ paidAt: { $gte: daysBack(7) } })),
    // This month revenue
    Order.aggregate(paidRevenuePipeline({ paidAt: { $gte: monthStart() } })),
    // Last month revenue (for growth %)
    Order.aggregate(paidRevenuePipeline({ paidAt: { $gte: lastMonthStart(), $lt: monthStart() } })),
    // Order counts by status + total + AOV
    Order.aggregate([
      ...(categoryProductIds ? [{ $match: categoryOrderMatch }] : []),
      ...(orderStatus ? [{ $match: { status: orderStatus } }] : []),
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          revenue: { $sum: { $cond: ['$isPaid', '$totalPrice', 0] } },
        },
      },
    ]),
    // Product stats
    Product.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          lowStock: { $sum: { $cond: [{ $and: [{ $gt: ['$countInStock', 0] }, { $lte: ['$countInStock', 5] }] }, 1, 0] } },
          outOfStock: { $sum: { $cond: [{ $eq: ['$countInStock', 0] }, 1, 0] } },
        },
      },
    ]),
    User.countDocuments({ isAdmin: false }),
    User.countDocuments({ isAdmin: false, createdAt: { $gte: monthStart() } }),
  ]);

  // Flatten order stats
  const statusMap = {};
  let totalOrders = 0;
  let totalPaidRevenue = 0;
  orderStats.forEach(({ _id, count, revenue }) => {
    statusMap[_id] = count;
    totalOrders += count;
    totalPaidRevenue += revenue;
  });

  const allOrders = await Order.countDocuments({ ...baseOrderMatch, ...categoryOrderMatch });
  const allPaidOrders = await Order.countDocuments({ ...basePaidMatch, ...categoryOrderMatch });

  const monthlyRev  = thisMonth[0]?.total  || 0;
  const prevRev     = lastMonth[0]?.total   || 0;
  const weekRev     = week[0]?.total        || 0;
  const todayRev    = today[0]?.total       || 0;

  const totalRevenue = (await Order.aggregate(paidRevenuePipeline()))[0]?.total || 0;

  const ps = productStats[0] || { total: 0, lowStock: 0, outOfStock: 0 };

  res.json({
    revenue: {
      total:          totalRevenue,
      today:          todayRev,
      weekly:         weekRev,
      monthly:        monthlyRev,
      monthlyGrowth:  growth(monthlyRev, prevRev),
    },
    orders: {
      total:      allOrders,
      paid:       statusMap.paid       || 0,
      unpaid:     statusMap.unpaid     || 0,
      processing: statusMap.processing || 0,
      shipped:    statusMap.shipped    || 0,
      delivered:  statusMap.delivered  || 0,
      aov:        allPaidOrders > 0 ? (totalRevenue / allPaidOrders) : 0,
    },
    products: {
      total:      ps.total,
      lowStock:   ps.lowStock,
      outOfStock: ps.outOfStock,
    },
    customers: {
      total:    userCount,
      newMonth: newUsersThisMonth,
    },
  });
}));

// ─── 2. Revenue Chart (daily points for last N days) ────────────────────────
// GET /api/analytics/revenue?days=30&category=Sports
router.get('/revenue', protect, admin, asyncHandler(async (req, res) => {
  const days = Math.min(parseInt(req.query.days) || 30, 365);
  const category = req.query.category || '';
  const orderStatus = req.query.orderStatus || '';
  const since = daysBack(days);

  let match = applyOrderStatus({ isPaid: true, paidAt: { $gte: since } }, orderStatus);
  
  if (category) {
    const productIdSet = await getCategoryProductIds(category);

    if (productIdSet.length === 0) {
      const empty = [];
      for (let i = days - 1; i >= 0; i--) {
        const d = daysBack(i);
        const key = d.toISOString().slice(0, 10);
        empty.push({ date: key, revenue: 0, orders: 0 });
      }
      return res.json(empty);
    }
    
    const data = await Order.aggregate([
      { $match: match },
      { $unwind: '$orderItems' },
      { $match: { 'orderItems.product': { $in: productIdSet } } },
      {
        $group: {
          _id: {
            year:  { $year:  '$paidAt' },
            month: { $month: '$paidAt' },
            day:   { $dayOfMonth: '$paidAt' },
          },
          revenue: { $sum: { $multiply: ['$orderItems.qty', '$orderItems.price'] } },
          orders:  { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
    ]);
    
    const map = {};
    data.forEach(({ _id, revenue, orders }) => {
      const key = `${_id.year}-${String(_id.month).padStart(2,'0')}-${String(_id.day).padStart(2,'0')}`;
      map[key] = { revenue, orders };
    });

    const result = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = daysBack(i);
      const key = d.toISOString().slice(0, 10);
      result.push({
        date:    key,
        revenue: map[key]?.revenue || 0,
        orders:  map[key]?.orders  || 0,
      });
    }

    res.json(result);
  } else {
    const data = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            year:  { $year:  '$paidAt' },
            month: { $month: '$paidAt' },
            day:   { $dayOfMonth: '$paidAt' },
          },
          revenue: { $sum: '$totalPrice' },
          orders:  { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
    ]);

    const map = {};
    data.forEach(({ _id, revenue, orders }) => {
      const key = `${_id.year}-${String(_id.month).padStart(2,'0')}-${String(_id.day).padStart(2,'0')}`;
      map[key] = { revenue, orders };
    });

    const result = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = daysBack(i);
      const key = d.toISOString().slice(0, 10);
      result.push({
        date:    key,
        revenue: map[key]?.revenue || 0,
        orders:  map[key]?.orders  || 0,
      });
    }

    res.json(result);
  }
}));

// ─── 3. Category Analytics ───────────────────────────────────────────────────
// GET /api/analytics/categories?days=30&category=Sports
router.get('/categories', protect, admin, asyncHandler(async (req, res) => {
  const days = Math.min(parseInt(req.query.days) || 30, 365);
  const categoryFilter = req.query.category || '';
  const orderStatus = req.query.orderStatus || '';
  const since = daysBack(days);

  let match = applyOrderStatus({ isPaid: true, paidAt: { $gte: since } }, orderStatus);

  const revenueByCategory = await Order.aggregate([
    { $match: match },
    { $unwind: '$orderItems' },
    {
      $lookup: {
        from:         'products',
        localField:   'orderItems.product',
        foreignField: '_id',
        as:           'productDoc',
      },
    },
    { $unwind: '$productDoc' },
    ...(categoryFilter ? [{ $match: { 'productDoc.category': categoryFilter } }] : []),
    {
      $group: {
        _id:     '$productDoc.category',
        revenue: { $sum: { $multiply: ['$orderItems.qty', '$orderItems.price'] } },
        units:   { $sum: '$orderItems.qty' },
        orders:  { $sum: 1 },
      },
    },
    { $sort: { revenue: -1 } },
  ]);

  res.json(revenueByCategory.map(c => ({
    category: c._id || 'Uncategorized',
    revenue:  c.revenue,
    units:    c.units,
    orders:   c.orders,
  })));
}));

// ─── 4. Top Selling Products ─────────────────────────────────────────────────
// GET /api/analytics/top-products?limit=10&days=30&category=Sports
router.get('/top-products', protect, admin, asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  const days = Math.min(parseInt(req.query.days) || 30, 365);
  const categoryFilter = req.query.category || '';
  const orderStatus = req.query.orderStatus || '';
  const since = daysBack(days);

  let match = applyOrderStatus({ isPaid: true, paidAt: { $gte: since } }, orderStatus);
  const matchAfterLookup = categoryFilter ? { 'product.category': categoryFilter } : {};

  const top = await Order.aggregate([
    { $match: match },
    { $unwind: '$orderItems' },
    {
      $group: {
        _id:     '$orderItems.product',
        name:    { $first: '$orderItems.name' },
        units:   { $sum: '$orderItems.qty' },
        orders:  { $sum: 1 },
        revenue: { $sum: { $multiply: ['$orderItems.qty', '$orderItems.price'] } },
      },
    },
    ...(categoryFilter ? [] : [{ $sort: { revenue: -1 } }]),
    {
      $lookup: {
        from:         'products',
        localField:   '_id',
        foreignField: '_id',
        as:           'product',
      },
    },
    ...(categoryFilter ? [{ $match: { 'product.category': categoryFilter } }] : []),
    { $sort: { revenue: -1 } },
    { $limit: limit },
    {
      $project: {
        _id: 1, name: 1, units: 1, revenue: 1, orders: 1,
        image:        { $ifNull: [{ $first: '$product.image' }, ''] },
        category:     { $ifNull: [{ $first: '$product.category' }, ''] },
        countInStock: { $ifNull: [{ $first: '$product.countInStock' }, 0] },
      },
    },
  ]);

  res.json(top);
}));

// ─── 5. Inventory Alerts ────────────────────────────────────────────────────
// GET /api/analytics/inventory
router.get('/inventory', protect, admin, asyncHandler(async (req, res) => {
  const category = req.query.category || '';
  const categoryMatch = category ? { category } : {};

  const [lowStock, outOfStock] = await Promise.all([
    Product.find({ ...categoryMatch, countInStock: { $gt: 0, $lte: 5 } })
      .select('name category countInStock price image')
      .sort({ countInStock: 1 })
      .limit(20)
      .lean(),
    Product.find({ ...categoryMatch, countInStock: 0 })
      .select('name category countInStock price image')
      .sort({ updatedAt: -1 })
      .limit(20)
      .lean(),
  ]);

  res.json({ lowStock, outOfStock });
}));

// ─── 6. Order Status Distribution ───────────────────────────────────────────
// GET /api/analytics/order-status
router.get('/order-status', protect, admin, asyncHandler(async (req, res) => {
  const days = Math.min(parseInt(req.query.days, 10) || 30, 365);
  const orderStatus = req.query.orderStatus || '';
  const category = req.query.category || '';
  const match = { createdAt: { $gte: daysBack(days) } };
  if (orderStatus) {
    match.status = orderStatus;
  }

  const categoryProductIds = await getCategoryProductIds(category);

  if (category && categoryProductIds.length === 0) {
    return res.json([]);
  }

  const data = await Order.aggregate([
    { $match: match },
    ...(categoryProductIds ? [{ $match: { 'orderItems.product': { $in: categoryProductIds } } }] : []),
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const total = data.reduce((s, d) => s + d.count, 0);
  res.json(data.map(d => ({
    status: d._id || 'unpaid',
    count:  d.count,
    pct:    total > 0 ? Math.round((d.count / total) * 100) : 0,
  })));
}));

// ─── 7. Top Customers ───────────────────────────────────────────────────────
// GET /api/analytics/top-customers?limit=10
router.get('/top-customers', protect, admin, asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  const days = Math.min(parseInt(req.query.days, 10) || 30, 365);
  const category = req.query.category || '';
  const orderStatus = req.query.orderStatus || '';
  const categoryProductIds = await getCategoryProductIds(category);

  if (category && categoryProductIds.length === 0) {
    return res.json([]);
  }

  const match = applyOrderStatus({ isPaid: true, paidAt: { $gte: daysBack(days) } }, orderStatus);

  const top = await Order.aggregate([
    { $match: match },
    ...(categoryProductIds ? [{ $match: { 'orderItems.product': { $in: categoryProductIds } } }] : []),
    {
      $group: {
        _id:    '$user',
        spent:  { $sum: '$totalPrice' },
        orders: { $sum: 1 },
      },
    },
    { $sort: { spent: -1 } },
    { $limit: limit },
    {
      $lookup: {
        from:         'users',
        localField:   '_id',
        foreignField: '_id',
        as:           'user',
      },
    },
    {
      $project: {
        _id: 1, spent: 1, orders: 1,
        name:  { $ifNull: [{ $first: '$user.name' },  'Unknown'] },
        email: { $ifNull: [{ $first: '$user.email' }, ''] },
      },
    },
  ]);

  res.json(top);
}));

// ─── 8. Trending Products ───────────────────────────────────────────────────
// GET /api/analytics/trending-products?limit=5&days=30&category=Sports
router.get('/trending-products', protect, admin, asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 5, 50);
  const days = Math.min(parseInt(req.query.days, 10) || 30, 365);
  const categoryFilter = req.query.category || '';
  const orderStatus = req.query.orderStatus || '';

  const data = await Order.aggregate([
    { $match: applyOrderStatus({ isPaid: true, paidAt: { $gte: daysBack(days) } }, orderStatus) },
    { $unwind: '$orderItems' },
    {
      $lookup: {
        from: 'products',
        localField: 'orderItems.product',
        foreignField: '_id',
        as: 'product',
      },
    },
    { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
    ...(categoryFilter ? [{ $match: { 'product.category': categoryFilter } }] : []),
    {
      $group: {
        _id: '$orderItems.product',
        name: { $first: '$orderItems.name' },
        orders: { $sum: 1 },
        units: { $sum: '$orderItems.qty' },
        revenue: { $sum: { $multiply: ['$orderItems.qty', '$orderItems.price'] } },
        category: { $first: '$product.category' },
      },
    },
    { $sort: { orders: -1, revenue: -1 } },
    { $limit: limit },
  ]);

  res.json(data);
}));

// ─── 9. Top Viewed Products ─────────────────────────────────────────────────
// GET /api/analytics/top-views?limit=5&category=Sports
router.get('/top-views', protect, admin, asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 5, 50);
  const categoryFilter = req.query.category || '';

  const query = categoryFilter ? { category: categoryFilter } : {};
  const products = await Product.find(query)
    .select('_id name category views')
    .sort({ views: -1, createdAt: -1 })
    .limit(limit)
    .lean();

  res.json(products);
}));

// ─── 10. Customer Registration Trend (last 30 days) ─────────────────────────
// GET /api/analytics/user-growth?days=30
router.get('/user-growth', protect, admin, asyncHandler(async (req, res) => {
  const days  = Math.min(parseInt(req.query.days) || 30, 365);
  const since = daysBack(days);

  const data = await User.aggregate([
    { $match: { isAdmin: false, createdAt: { $gte: since } } },
    {
      $group: {
        _id: {
          year:  { $year:  '$createdAt' },
          month: { $month: '$createdAt' },
          day:   { $dayOfMonth: '$createdAt' },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
  ]);

  const map = {};
  data.forEach(({ _id, count }) => {
    const key = `${_id.year}-${String(_id.month).padStart(2,'0')}-${String(_id.day).padStart(2,'0')}`;
    map[key] = count;
  });

  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d   = daysBack(i);
    const key = d.toISOString().slice(0, 10);
    result.push({ date: key, count: map[key] || 0 });
  }

  res.json(result);
}));

// ─── 11. Recent Activity ─────────────────────────────────────────────────────
// GET /api/analytics/recent
router.get('/recent', protect, admin, asyncHandler(async (req, res) => {
  const days = Math.min(parseInt(req.query.days, 10) || 30, 365);
  const category = req.query.category || '';
  const orderStatus = req.query.orderStatus || '';
  const categoryProductIds = await getCategoryProductIds(category);
  const recentOrderMatch = applyOrderStatus({ createdAt: { $gte: daysBack(days) } }, orderStatus);

  if (categoryProductIds) {
    recentOrderMatch['orderItems.product'] = { $in: categoryProductIds };
  }

  const [recentOrders, recentUsers] = await Promise.all([
    Order.find(recentOrderMatch)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(8)
      .select('_id status totalPrice isPaid createdAt user')
      .lean(),
    User.find({ isAdmin: false })
      .sort({ createdAt: -1 })
      .limit(6)
      .select('name email createdAt')
      .lean(),
  ]);

  res.json({ recentOrders, recentUsers });
}));

module.exports = router;
