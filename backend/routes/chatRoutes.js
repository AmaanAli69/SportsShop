const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { protect } = require('../middleware/authMiddleware');

// ─── Intent Detection ──────────────────────────────────────────────────────
function detectIntent(msg) {
  const m = msg.toLowerCase();

  if (/\b(order|track|where is|delivery|status|shipped|dispatch)\b/.test(m)) return 'ORDER_TRACK';
  if (/\b(cart|add to cart|remove from cart|checkout|basket)\b/.test(m)) return 'CART';
  if (/\b(coupon|discount|promo|voucher|code)\b/.test(m)) return 'COUPON';
  if (/\b(recommend|suggest|popular|trending|best|top|similar|also bought|customers also)\b/.test(m)) return 'RECOMMEND';
  if (/\b(search|find|show|looking for|need|want|buy|get me|under \$|under pkr|cheap|affordable)\b/.test(m)) return 'SEARCH';
  if (/\b(return|refund|exchange|policy|how to return)\b/.test(m)) return 'FAQ_RETURN';
  if (/\b(shipping|delivery|how long|when will|dispatch|free delivery)\b/.test(m)) return 'FAQ_SHIPPING';
  if (/\b(payment|pay|methods|card|cash|paypal|stripe|cod)\b/.test(m)) return 'FAQ_PAYMENT';
  if (/\b(hello|hi|hey|start|help|what can|menu)\b/.test(m)) return 'GREETING';

  return 'UNKNOWN';
}

// ─── Extract price ceiling from message ───────────────────────────────────
function extractPrice(msg) {
  const m = msg.toLowerCase();
  const match = m.match(/under\s+(?:pkr\s*|rs\.?\s*|\$\s*)?([\d,]+)/i)
    || m.match(/([\d,]+)\s*(?:pkr|rs|rupees|\$)/i)
    || m.match(/(?:less than|below|max|maximum)\s+(?:pkr\s*|rs\.?\s*|\$\s*)?([\d,]+)/i);
  return match ? parseFloat(match[1].replace(/,/g, '')) : null;
}

// ─── Extract category/keyword from message ─────────────────────────────────
function extractKeyword(msg) {
  const cats = ['cricket', 'football', 'tennis', 'basketball', 'badminton', 'running', 'swimming', 'golf'];
  const m = msg.toLowerCase();
  for (const c of cats) {
    if (m.includes(c)) return c;
  }
  return null;
}

function formatProducts(products) {
  return products.slice(0, 5).map(p =>
    `• *${p.name}* — PKR ${p.price.toLocaleString()} | Category: ${p.category} | ID: ${p._id}`
  ).join('\n');
}

// ─── POST /api/chat ────────────────────────────────────────────────────────
router.post('/', asyncHandler(async (req, res) => {
  const { message, userId } = req.body;
  if (!message) return res.status(400).json({ reply: 'Please send a message.' });

  const intent = detectIntent(message);
  let reply = '';
  let data = null;

  // ── GREETING ──────────────────────────────────────────────────────────────
  if (intent === 'GREETING') {
    reply = `👋 Hi there! Welcome to **SportsShop AI Assistant**! I can help you with:\n\n` +
      `🔍 **Product Search** — "Show me cricket bats under PKR 3000"\n` +
      `🌟 **Recommendations** — "What's trending in football?"\n` +
      `📦 **Order Tracking** — "Where is my order?"\n` +
      `🛒 **Cart Help** — "What's in my cart?"\n` +
      `❓ **FAQ** — "What is your return policy?"\n\nHow can I help you today?`;
  }

  // ── PRODUCT SEARCH ────────────────────────────────────────────────────────
  else if (intent === 'SEARCH') {
    const keyword = extractKeyword(message);
    const maxPrice = extractPrice(message);

    // Extract any meaningful product word beyond sports categories (e.g. "bat", "shoes", "jersey")
    const STOP = new Set(['show','find','need','want','some','that','this','with','from','into',
      'have','been','will','they','their','them','then','there','these','those','under','pkr',
      'get','me','buy','search','looking','for','cheap','affordable','best','top','products','items','me']);
    const rawWords = message.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/)
      .filter(w => w.length > 2 && !STOP.has(w));
    const productWord = keyword || (rawWords.length ? rawWords[0] : null);

    let query = {};
    if (productWord) {
      query.$or = [
        { name: { $regex: productWord, $options: 'i' } },
        { category: { $regex: productWord, $options: 'i' } },
        { description: { $regex: productWord, $options: 'i' } },
      ];
    }
    if (maxPrice) query.price = { $lte: maxPrice };

    const products = productWord || maxPrice
      ? await Product.find(query).limit(6)
      : await Product.find({}).sort({ createdAt: -1 }).limit(6);

    if (products.length) {
      reply = `🔍 Found **${products.length}** product(s)${productWord ? ` for "${productWord}"` : ''}:${maxPrice ? ` under PKR ${maxPrice.toLocaleString()}` : ''}\n\n${formatProducts(products)}\n\nClick any product ID to view details, or ask me to add one to your cart!`;
      data = { type: 'products', products: products.map(p => ({ _id: p._id, name: p.name, price: p.price, image: p.image, category: p.category })) };
    } else {
      reply = `😕 No products found${productWord ? ` for "${productWord}"` : ''}${maxPrice ? ` under PKR ${maxPrice.toLocaleString()}` : ''}. Try a different keyword or browse all products.`;
    }
  }

  // ── RECOMMENDATIONS ───────────────────────────────────────────────────────
  else if (intent === 'RECOMMEND') {
    const keyword = extractKeyword(message);
    let products;
    if (keyword) {
      products = await Product.find({
        $or: [
          { name: { $regex: keyword, $options: 'i' } },
          { category: { $regex: keyword, $options: 'i' } },
        ]
      }).limit(5);
    } else {
      // Return most recent (trending proxy) products
      products = await Product.find({}).sort({ createdAt: -1 }).limit(5);
    }

    if (products.length) {
      reply = `⭐ Here are our **top picks**${keyword ? ` for ${keyword}` : ' (Trending Now)'}:\n\n${formatProducts(products)}\n\n💡 Customers who bought these also loved: browse the same category for more!`;
      data = { type: 'products', products: products.map(p => ({ _id: p._id, name: p.name, price: p.price, image: p.image, category: p.category })) };
    } else {
      reply = `I couldn't find specific recommendations right now. Browse our full catalogue at /products!`;
    }
  }

  // ── ORDER TRACKING ────────────────────────────────────────────────────────
  else if (intent === 'ORDER_TRACK') {
    if (!userId) {
      reply = `🔐 Please **sign in** to track your orders. Once logged in, I can show you real-time order status and delivery timeline!`;
    } else {
      const orders = await Order.find({ user: userId }).sort({ createdAt: -1 }).limit(3);
      if (!orders.length) {
        reply = `📭 You don't have any orders yet. Start shopping and I'll help you track everything!`;
      } else {
        const orderLines = orders.map(o => {
          const status = o.isDelivered ? '✅ Delivered' : o.isPaid ? '🚚 Shipped / In Transit' : '⏳ Processing / Awaiting Payment';
          const date = new Date(o.createdAt).toLocaleDateString();
          return `• Order #${o._id.toString().slice(-6).toUpperCase()} | PKR ${o.totalPrice.toLocaleString()} | ${date} | ${status}`;
        }).join('\n');
        reply = `📦 **Your Recent Orders:**\n\n${orderLines}\n\nFor full details, visit your Order History page, or ask me about a specific order!`;
        data = { type: 'orders', orders };
      }
    }
  }

  // ── CART ASSISTANCE ───────────────────────────────────────────────────────
  else if (intent === 'CART') {
    reply = `🛒 **Cart Assistant**\n\nHere's what I can do with your cart:\n\n` +
      `• Say **"add [product name] to cart"** to add an item\n` +
      `• Say **"remove [product name] from cart"** to remove an item\n` +
      `• Visit **/cart** to view and manage your full cart\n` +
      `• Proceed to **/shipping** to start checkout\n\n` +
      `💡 Tip: You can also use a coupon code at checkout for extra savings!`;
  }

  // ── COUPON ────────────────────────────────────────────────────────────────
  else if (intent === 'COUPON') {
    reply = `🎟️ **Coupon Codes**\n\nYou can apply coupon codes at checkout on the Place Order page.\n\n` +
      `Current active promotions:\n• **SPORTS10** — 10% off on orders above PKR 5,000\n• **NEWUSER20** — 20% off for first-time buyers\n• **FREESHIP** — Free shipping on any order\n\n` +
      `Simply enter the code in the coupon field at checkout. Happy shopping! 🎉`;
  }

  // ── FAQ: RETURN ───────────────────────────────────────────────────────────
  else if (intent === 'FAQ_RETURN') {
    reply = `↩️ **Return & Refund Policy**\n\n` +
      `✅ **Easy 7-Day Returns** — Return any product within 7 days of delivery\n` +
      `✅ **Condition** — Items must be unused, in original packaging\n` +
      `✅ **Refund** — Processed within 3-5 business days to your original payment method\n` +
      `✅ **Exchange** — Available for size/colour issues, subject to stock availability\n\n` +
      `📧 To initiate a return, email us at **returns@sportsshop.com** or call **+92-300-0000000**`;
  }

  // ── FAQ: SHIPPING ─────────────────────────────────────────────────────────
  else if (intent === 'FAQ_SHIPPING') {
    reply = `🚚 **Shipping Information**\n\n` +
      `📦 **Standard Delivery** — 3-5 business days | PKR 200\n` +
      `⚡ **Express Delivery** — 1-2 business days | PKR 500\n` +
      `🎁 **Free Shipping** — On all orders above PKR 5,000!\n\n` +
      `We deliver across all major cities in Pakistan including Karachi, Lahore, Islamabad, Peshawar, and Quetta.\n\n` +
      `📍 Track your order at any time — just ask me "Where is my order?"`;
  }

  // ── FAQ: PAYMENT ──────────────────────────────────────────────────────────
  else if (intent === 'FAQ_PAYMENT') {
    reply = `💳 **Payment Methods**\n\n` +
      `We accept the following payment options:\n\n` +
      `💵 **Cash on Delivery (COD)** — Pay when you receive\n` +
      `💳 **Credit/Debit Card** — Visa, Mastercard, UnionPay\n` +
      `🅿️ **PayPal** — Secure online payments\n` +
      `📱 **JazzCash / EasyPaisa** — Mobile wallet payments\n\n` +
      `All online transactions are secured with 256-bit SSL encryption. 🔒`;
  }

  // ── UNKNOWN ───────────────────────────────────────────────────────────────
  else {
    reply = `🤔 I'm not sure I understood that. Here are some things I can help with:\n\n` +
      `🔍 Search: *"Show me football shoes under PKR 5000"*\n` +
      `📦 Track: *"Where is my order?"*\n` +
      `🌟 Recommend: *"What's trending?"*\n` +
      `🛒 Cart: *"Help me with my cart"*\n` +
      `❓ FAQ: *"What is your return policy?"*`;
  }

  res.json({ reply, data, intent });
}));

// ─── GET /api/chat/suggestions?q=query ────────────────────────────────────
router.get('/suggestions', asyncHandler(async (req, res) => {
  const q = req.query.q || '';
  if (q.length < 2) return res.json([]);

  const products = await Product.find({
    $or: [
      { name: { $regex: q, $options: 'i' } },
      { category: { $regex: q, $options: 'i' } },
    ]
  }).limit(5).select('name category price');

  const suggestions = products.map(p => ({
    text: `${p.name} — PKR ${p.price.toLocaleString()}`,
    id: p._id,
    category: p.category,
  }));

  res.json(suggestions);
}));

module.exports = router;