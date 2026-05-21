const express    = require('express');
const path       = require('path');
const mongoose   = require('mongoose');
const cors       = require('cors');
const bodyParser = require('body-parser');
const dotenv     = require('dotenv');

dotenv.config();

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use('/uploads', express.static(path.join(__dirname, '/uploads')));

const { notFound, errorHandler } = require('./middleware/errorMiddleware');


// ─────────────────────────────────────────────────────────────────────────────
// backfillSlugs — runs ONCE at startup.
//
// Finds every product whose `slug` field is missing, null, or an empty string,
// then generates a clean, unique, title-derived slug and saves it.
//
// On subsequent server restarts the query returns 0 rows so the function
// exits immediately — no performance impact on a running store.
// ─────────────────────────────────────────────────────────────────────────────
async function backfillSlugs() {
  const Product = require('./models/Product');
  const slugify  = require('./utils/slugify');

  // Match documents where slug is absent, explicitly null, or an empty string
  const needsSlug = await Product.find({
    $or: [
      { slug: { $exists: false } },
      { slug: null },
      { slug: '' },
    ],
  }).select('_id name').lean();

  if (needsSlug.length === 0) {
    console.log('[slug-backfill] All products already have slugs — nothing to do.');
    return;
  }

  console.log(`[slug-backfill] Generating slugs for ${needsSlug.length} product(s)…`);

  for (const p of needsSlug) {
    const base    = slugify(p.name || 'product');
    let candidate = base;
    let suffix    = 2;

    // Find a candidate that doesn't collide with any already-saved slug
    for (;;) {
      const collision = await Product
        .findOne({ slug: candidate, _id: { $ne: p._id } })
        .select('_id')
        .lean();
      if (!collision) break;
      candidate = `${base}-${suffix++}`;
    }

    await Product.updateOne({ _id: p._id }, { $set: { slug: candidate } });
    console.log(`[slug-backfill]   "${p.name}"  →  ${candidate}`);
  }

  console.log('[slug-backfill] Done.');
}

// ─────────────────────────────────────────────────────────────────────────────
// MongoDB connection — backfill runs immediately after connect succeeds
// ─────────────────────────────────────────────────────────────────────────────
mongoose
  .connect(process.env.MONGODB_URI, {
    useNewUrlParser:    true,
    useUnifiedTopology: true,
  })
  .then(async () => {
    console.log('MongoDB connected');
    await backfillSlugs();   // ← idempotent; safe on every restart
  })
  .catch((err) => console.error('MongoDB connection error:', err));

// ─────────────────────────────────────────────────────────────────────────────
// Routes
// ─────────────────────────────────────────────────────────────────────────────
const userRoutes         = require('./routes/userRoutes');
const productRoutes      = require('./routes/productRoutes');
const orderRoutes        = require('./routes/orderRoutes');
const sitemapRoutes      = require('./routes/sitemapRoutes');
const chatRoutes         = require('./routes/chatRoutes');
const analyticsRoutes    = require('./routes/analyticsRoutes');
const productDraftRoutes = require('./routes/productDraftRoutes');
const aiSalesPredictionRoutes = require('./routes/aiSalesPredictionRoutes');

app.use('/api/analytics',      analyticsRoutes);
app.use('/api/users',          userRoutes);
app.use('/api/products',       productRoutes);
app.use('/api/orders',         orderRoutes);
app.use('/api/chat',           chatRoutes);
app.use('/api/product-drafts', productDraftRoutes);
app.use('/api/admin',          aiSalesPredictionRoutes);

// ── Dynamic XML Sitemap for SEO crawlers ──────────────────────────────────────
app.use('/sitemap.xml', sitemapRoutes);

// ── PayPal sandbox client-id ───────────────────────────────────────────────────
app.get('/api/config/paypal', (req, res) => {
  res.send(process.env.PAYPAL_CLIENT_ID || 'sb');
});

// ── Health check ───────────────────────────────────────────────────────────────
app.get('/api', (req, res) => res.send('API is running'));
app.get('/',    (req, res) => res.send('API is running'));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
