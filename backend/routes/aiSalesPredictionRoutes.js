const express = require('express');
const asyncHandler = require('express-async-handler');
const OpenAI = require('openai');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { protect, admin } = require('../middleware/authMiddleware');

const router = express.Router();

function daysBack(n) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

function toCurrency(n) {
  return Number(n || 0).toFixed(2);
}

function toInteger(n) {
  return Math.max(0, Math.round(Number(n || 0)));
}

async function buildAiSummary(payload) {
  const fallback = `Based on the last 30 days, SportsShop is projected to generate PKR ${toCurrency(payload.predictedRevenue30Days)} and ${payload.predictedOrders30Days} orders in the next month. Top expected category is ${payload.topPredictedCategory || 'N/A'}. Focus restocking low-stock winners and promoting slow-moving inventory to keep cash flow healthy.`;

  if (!process.env.OPENAI_API_KEY) {
    return fallback;
  }

  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const promptData = {
      predictedRevenue7Days: payload.predictedRevenue7Days,
      predictedOrders7Days: payload.predictedOrders7Days,
      predictedRevenue30Days: payload.predictedRevenue30Days,
      predictedOrders30Days: payload.predictedOrders30Days,
      topPredictedCategory: payload.topPredictedCategory,
      trendingProducts: payload.trendingProducts.slice(0, 3),
      slowSellingProducts: payload.slowSellingProducts.slice(0, 3),
      lowStockRiskProducts: payload.lowStockRiskProducts.slice(0, 3),
    };

    const response = await client.responses.create({
      model: 'gpt-4o-mini',
      input: [
        {
          role: 'system',
          content: 'You are an e-commerce sales analyst for a sports store. Write concise, business-friendly summaries with practical actions. Keep under 90 words.',
        },
        {
          role: 'user',
          content: `Create a short AI summary for this SportsShop prediction dataset: ${JSON.stringify(promptData)}`,
        },
      ],
    });

    const summary = response.output_text?.trim();
    return summary || fallback;
  } catch (err) {
    return fallback;
  }
}

// GET /api/admin/ai-sales-prediction

router.get('/ai-sales-prediction', protect, admin, asyncHandler(async (req, res) => {
  // Use dateRange from query, default to 30
  const dateRange = Math.max(1, Math.min(365, parseInt(req.query.dateRange || '30', 10)));
  const sinceWindow = daysBack(dateRange);
  const categoryFilter = (req.query.category || '').trim();

  const products = await Product.find({}).select('_id name category countInStock views').lean();

  let filteredProducts = products;
  if (categoryFilter) {
    filteredProducts = products.filter((p) => (p.category || '').toLowerCase() === categoryFilter.toLowerCase());
  }

  const allowedProductIds = new Set(filteredProducts.map((p) => String(p._id)));
  const productById = new Map(filteredProducts.map((p) => [String(p._id), p]));

  const allOrders = await Order.find({})
    .select('orderItems totalPrice createdAt')
    .lean();

  function computeWindowStats(orders, windowDays) {
    let totalRevenue = 0;
    let totalOrders = 0;
    const productSales = new Map();
    const categorySales = new Map();

    for (const order of orders) {
      let hasIncludedItem = false;
      let orderRevenueForIncludedItems = 0;

      for (const item of order.orderItems || []) {
        const productId = String(item.product);
        if (allowedProductIds.size && !allowedProductIds.has(productId)) {
          continue;
        }

        hasIncludedItem = true;
        const qty = Number(item.qty || 0);
        const lineRevenue = qty * Number(item.price || 0);
        orderRevenueForIncludedItems += lineRevenue;

        productSales.set(productId, (productSales.get(productId) || 0) + qty);

        const matchedProduct = productById.get(productId);
        const category = (matchedProduct?.category || 'Uncategorized').trim() || 'Uncategorized';
        categorySales.set(category, (categorySales.get(category) || 0) + qty);
      }

      if (hasIncludedItem) {
        totalOrders += 1;
        totalRevenue += orderRevenueForIncludedItems || Number(order.totalPrice || 0);
      }
    }

    return { totalRevenue, totalOrders, productSales, categorySales, windowDays };
  }


  // Compute stats for the selected window and fallback windows
  const ordersWindow = allOrders.filter((o) => new Date(o.createdAt) >= sinceWindow);
  const orders90 = allOrders.filter((o) => new Date(o.createdAt) >= daysBack(90));
  const orders365 = allOrders.filter((o) => new Date(o.createdAt) >= daysBack(365));

  const statsWindow = computeWindowStats(ordersWindow, dateRange);
  const stats90 = computeWindowStats(orders90, 90);
  const stats365 = computeWindowStats(orders365, 365);
  const statsAll = computeWindowStats(allOrders, Math.max(30, allOrders.length ? 365 : 30));

  // Rule-based baseline: use selected window, fallback if empty
  let averageDailyRevenue = statsWindow.totalRevenue / Math.max(dateRange, 1);
  let averageDailyOrders = statsWindow.totalOrders / Math.max(dateRange, 1);

  if (statsWindow.totalOrders === 0) {
    const fallback = stats90.totalOrders > 0
      ? stats90
      : stats365.totalOrders > 0
      ? stats365
      : statsAll;
    averageDailyRevenue = fallback.totalRevenue / Math.max(fallback.windowDays, 1);
    averageDailyOrders = fallback.totalOrders / Math.max(fallback.windowDays, 1);
  }

  const predictedRevenue7Days = averageDailyRevenue * 7;
  const predictedRevenue30Days = averageDailyRevenue * 30;
  const predictedOrders7Days = averageDailyOrders * 7;
  const predictedOrders30Days = averageDailyOrders * 30;

  const demandMap = statsWindow.productSales.size > 0
    ? statsWindow.productSales
    : stats90.productSales.size > 0
    ? stats90.productSales
    : stats365.productSales.size > 0
    ? stats365.productSales
    : statsAll.productSales;

  const categoryDemandMap = statsWindow.categorySales.size > 0
    ? statsWindow.categorySales
    : stats90.categorySales.size > 0
    ? stats90.categorySales
    : stats365.categorySales.size > 0
    ? stats365.categorySales
    : statsAll.categorySales;

  const productInsights = filteredProducts.map((p) => {
    const pid = String(p._id);
    const soldWindow = statsWindow.productSales.get(pid) || 0;
    const soldSignal = demandMap.get(pid) || 0;
    const soldAllTime = statsAll.productSales.get(pid) || 0;
    const views = Number(p.views || 0);
    const stock = Number(p.countInStock || 0);

    // Rule score blends sales demand with view momentum.
    const trendScore = soldWindow * 2.2 + soldSignal * 1.4 + Math.min(views, 2000) / 120;

    return {
      _id: p._id,
      name: p.name,
      category: p.category || 'Uncategorized',
      countInStock: stock,
      views,
      soldWindow,
      salesSignal: soldSignal,
      soldAllTime,
      trendScore,
    };
  });

  const topSellingProducts = productInsights
    .filter((p) => p.soldAllTime > 0)
    .sort((a, b) => b.soldAllTime - a.soldAllTime)
    .slice(0, 8);

  const trendingProducts = productInsights
    .filter((p) => p.salesSignal > 0 || p.views > 0)
    .sort((a, b) => b.trendScore - a.trendScore)
    .slice(0, 8);

  const slowSellingProducts = productInsights
    .filter((p) => p.countInStock > 0 && p.salesSignal <= 1)
    .sort((a, b) => a.salesSignal - b.salesSignal || b.countInStock - a.countInStock)
    .slice(0, 8);

  const lowStockRiskProducts = productInsights
    .filter((p) => p.salesSignal >= 2 && p.countInStock > 0 && p.countInStock <= Math.max(5, Math.ceil(p.salesSignal / 2)))
    .sort((a, b) => {
      const aPressure = a.salesSignal / Math.max(a.countInStock, 1);
      const bPressure = b.salesSignal / Math.max(b.countInStock, 1);
      return bPressure - aPressure;
    })
    .slice(0, 8);

  const topPredictedCategory = [...categoryDemandMap.entries()]
    .sort((a, b) => b[1] - a[1])[0]?.[0] || '';

  const stockRecommendations = [];

  for (const p of lowStockRiskProducts.slice(0, 5)) {
    const target = Math.max(p.salesSignal, 10);
    const suggestAdd = Math.max(0, target - p.countInStock);
    stockRecommendations.push({
      productId: p._id,
      productName: p.name,
      category: p.category,
      action: 'restock',
      reason: 'Demand trend is high relative to available stock.',
      recommendedAddUnits: suggestAdd,
    });
  }

  if (stockRecommendations.length < 5) {
    for (const p of topSellingProducts) {
      if (stockRecommendations.length >= 5) break;
      if (p.countInStock > 0 && p.countInStock <= 8 && !stockRecommendations.some((r) => String(r.productId) === String(p._id))) {
        stockRecommendations.push({
          productId: p._id,
          productName: p.name,
          category: p.category,
          action: 'restock',
          reason: 'Historically top-selling product with limited stock.',
          recommendedAddUnits: Math.max(0, 12 - p.countInStock),
        });
      }
    }
  }

  for (const p of slowSellingProducts.slice(0, 5)) {
    stockRecommendations.push({
      productId: p._id,
      productName: p.name,
      category: p.category,
      action: 'promote',
      reason: 'Low demand signal while inventory remains available.',
      recommendedAddUnits: 0,
    });
  }

  const uniqueRecommendations = [];
  const seenRecommendationIds = new Set();
  for (const rec of stockRecommendations) {
    const id = String(rec.productId);
    if (seenRecommendationIds.has(id)) continue;
    seenRecommendationIds.add(id);
    uniqueRecommendations.push(rec);
    if (uniqueRecommendations.length >= 10) break;
  }

  const responsePayload = {
    predictedRevenue7Days: Number(toCurrency(predictedRevenue7Days)),
    predictedOrders7Days: toInteger(predictedOrders7Days),
    predictedRevenue30Days: Number(toCurrency(predictedRevenue30Days)),
    predictedOrders30Days: toInteger(predictedOrders30Days),
    topPredictedCategory,
    topSellingProducts,
    trendingProducts,
    slowSellingProducts,
    lowStockRiskProducts,
    stockRecommendations: uniqueRecommendations,
    aiSummary: '',
  };

  responsePayload.aiSummary = await buildAiSummary(responsePayload);

  res.json(responsePayload);
}));

module.exports = router;
