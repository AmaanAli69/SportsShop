const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name:          { type: String, required: true },
  description:   { type: String },
  category:      { type: String },
  price:         { type: Number, required: true },
  countInStock:  { type: Number, default: 0 },
  image:         { type: String },
  views:         { type: Number, default: 0 },  // Track product views for trending analytics

  // ── SEO & Meta ──────────────────────────────────────────────────────────────
  slug:          { type: String, unique: true, sparse: true },   // URL-friendly slug
  metaTitle:     { type: String, default: '' },                  // <title> override
  metaDescription: { type: String, default: '' },               // <meta name="description">
  metaKeywords:  { type: String, default: '' },                  // <meta name="keywords">
}, {
  timestamps: true,
});

module.exports = mongoose.model('Product', productSchema);
