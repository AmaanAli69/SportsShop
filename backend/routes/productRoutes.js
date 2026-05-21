const express       = require('express');
const router        = express.Router();
const Product       = require('../models/Product');
const asyncHandler  = require('express-async-handler');
const { protect, admin } = require('../middleware/authMiddleware');
const slugify       = require('../utils/slugify');

// ─────────────────────────────────────────────────────────────────────────────
// generateUniqueSlug
// Produces a clean slug from `name`. If that slug already exists in MongoDB
// (excluding `excludeId` so a product can keep its own slug on updates), a
// numeric suffix is appended and tried again: my-product → my-product-2 → …
// This avoids the ugly timestamp suffix that was used before.
// ─────────────────────────────────────────────────────────────────────────────
async function generateUniqueSlug(name, excludeId = null) {
  const base    = slugify(name || 'product');
  let candidate = base;
  let suffix    = 2; // start at -2 so the first collision becomes "slug-2"

  for (;;) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };

    // Only need to know whether a document exists — .lean() + select('_id') is cheap
    const collision = await Product.findOne(query).select('_id').lean();
    if (!collision) return candidate;
    candidate = `${base}-${suffix++}`;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products  —  all products
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', asyncHandler(async (req, res) => {
  const products = await Product.find({});
  res.json(products);
}));

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products/:id  —  single product by ObjectId OR by slug
//
// Keeping a single /:id route means every existing link (/product/69b31…) keeps
// working without any redirect needed.  We distinguish the two cases via a
// simple regex: MongoDB ObjectIds are exactly 24 hex characters.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/:id', asyncHandler(async (req, res) => {
  const param      = req.params.id;
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(param);

  const product = isObjectId
    ? await Product.findById(param)
    : await Product.findOne({ slug: param });

  if (product) { res.json(product); }
  else { res.status(404); throw new Error('Product not found'); }
}));

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/products  —  create product (admin only)
// ─────────────────────────────────────────────────────────────────────────────
router.post('/', protect, admin, asyncHandler(async (req, res) => {
  const {
    name, price, description, category, countInStock,
    image, metaTitle, metaDescription, metaKeywords,
  } = req.body;

  // Auto-generate a clean unique slug from the product name
  const slug = await generateUniqueSlug(name || 'new-product');

  const product = new Product({
    name, price, description, category, countInStock, image, slug,
    metaTitle:       metaTitle       || name        || '',
    metaDescription: metaDescription || description || '',
    metaKeywords:    metaKeywords    || category    || '',
  });

  const created = await product.save();
  res.status(201).json(created);
}));

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/products/:id  —  update product (admin only)
//
// Slug resolution priority (highest → lowest):
//   1. Admin explicitly supplied a non-empty `slug` in the request body
//      → sanitise it and enforce uniqueness.
//   2. Admin did NOT send a slug but changed the product name
//      → auto-regenerate from the new name.
//   3. Neither changed → keep the existing slug untouched.
// ─────────────────────────────────────────────────────────────────────────────
router.put('/:id', protect, admin, asyncHandler(async (req, res) => {
  const {
    name, price, description, category, countInStock, image,
    metaTitle, metaDescription, metaKeywords,
    slug: rawSlug,       // admin-supplied slug (may be undefined / empty)
  } = req.body;

  const product = await Product.findById(req.params.id);
  if (!product) { res.status(404); throw new Error('Product not found'); }

  // ── core fields ────────────────────────────────────────────────────────────
  product.name         = name         ?? product.name;
  product.price        = price        ?? product.price;
  product.description  = description  ?? product.description;
  product.category     = category     ?? product.category;
  product.countInStock = countInStock ?? product.countInStock;
  product.image        = image        ?? product.image;

  // ── SEO meta fields ────────────────────────────────────────────────────────
  if (metaTitle       !== undefined) product.metaTitle       = metaTitle;
  if (metaDescription !== undefined) product.metaDescription = metaDescription;
  if (metaKeywords    !== undefined) product.metaKeywords    = metaKeywords;

  // ── slug resolution ────────────────────────────────────────────────────────
  const trimmedSlug = rawSlug?.trim();

  if (trimmedSlug) {
    // Admin provided a custom slug — sanitise it so it stays URL-safe
    const sanitised = slugify(trimmedSlug);
    if (!sanitised) {
      res.status(400);
      throw new Error('The slug you entered produced an empty string after sanitisation. Please use letters, numbers, or hyphens.');
    }
    // Check uniqueness (exclude this product so it can keep its own slug)
    const collision = await Product.findOne({ slug: sanitised, _id: { $ne: product._id } }).lean();
    if (collision) {
      res.status(400);
      throw new Error(`Slug "${sanitised}" is already used by another product. Please choose a different slug.`);
    }
    product.slug = sanitised;
  } else if (name && name !== product.name) {
    // Name changed but admin left slug empty → auto-regenerate
    product.slug = await generateUniqueSlug(name, product._id);
  }
  // else: nothing changed → keep existing slug

  const updated = await product.save();
  res.json(updated);
}));

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/products/:id  —  delete product (admin only)
// ─────────────────────────────────────────────────────────────────────────────
router.delete('/:id', protect, admin, asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (product) {
    await Product.deleteOne({ _id: req.params.id });
    res.json({ message: 'Product removed' });
  } else {
    res.status(404);
    throw new Error('Product not found');
  }
}));

module.exports = router;
