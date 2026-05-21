const mongoose = require('mongoose');

const productDraftSchema = new mongoose.Schema({
  // ── Core product fields (mirrors Product model) ──────────────────────────
  name:             { type: String, required: true },
  description:      { type: String, default: '' },
  category:         { type: String, default: '' },
  price:            { type: Number, default: 0 },
  countInStock:     { type: Number, default: 0 },
  image:            { type: String, default: '' },
  views:            { type: Number, default: 0 },

  // ── SEO fields ────────────────────────────────────────────────────────────
  slug:             { type: String, default: '' },
  metaTitle:        { type: String, default: '' },
  metaDescription:  { type: String, default: '' },
  metaKeywords:     { type: String, default: '' },

  // ── Draft-specific metadata ───────────────────────────────────────────────
  generatedByAI:    { type: Boolean, default: true },
  source:           { type: String, enum: ['chatbot', 'add-product'], default: 'chatbot' },
  status:           { type: String, enum: ['draft', 'published', 'rejected'], default: 'draft' },

  // ── Original user inputs that were fed to the AI ──────────────────────────
  aiPromptInput: {
    name:             { type: String, default: '' },
    basicDescription: { type: String, default: '' },
    category:         { type: String, default: '' },
    price:            { type: Number, default: 0 },
    countInStock:     { type: Number, default: 0 },
    image:            { type: String, default: '' },
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('ProductDraft', productDraftSchema);
