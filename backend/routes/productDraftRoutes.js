const express      = require('express');
const router       = express.Router();
const asyncHandler = require('express-async-handler');
const ProductDraft = require('../models/ProductDraft');
const Product      = require('../models/Product');
const { protect, admin } = require('../middleware/authMiddleware');
const slugify      = require('../utils/slugify');

// ─────────────────────────────────────────────────────────────────────────────
// generateUniqueSlugForDraft
// Checks uniqueness against the live Product collection (so published slugs
// never collide) and also against existing drafts.
// ─────────────────────────────────────────────────────────────────────────────
async function generateUniqueSlugForDraft(name, excludeDraftId = null) {
  const base    = slugify(name || 'product');
  let candidate = base;
  let suffix    = 2;

  for (;;) {
    // Check against real products
    const productCollision = await Product.findOne({ slug: candidate }).select('_id').lean();
    if (productCollision) { candidate = `${base}-${suffix++}`; continue; }

    // Check against other drafts
    const draftQuery = { slug: candidate };
    if (excludeDraftId) draftQuery._id = { $ne: excludeDraftId };
    const draftCollision = await ProductDraft.findOne(draftQuery).select('_id').lean();
    if (draftCollision) { candidate = `${base}-${suffix++}`; continue; }

    return candidate;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Sports category detection helper
// ─────────────────────────────────────────────────────────────────────────────
const SPORTS_CATEGORIES = [
  'Cricket', 'Football', 'Basketball', 'Tennis', 'Badminton',
  'Fitness', 'Gym Equipment', 'Sports Shoes', 'Sportswear', 'Accessories',
];

function detectSportsCategory(idea) {
  const m = (idea || '').toLowerCase();
  if (/cricket|bat|leather.*ball|wicket|stump|glove.*cricket/.test(m)) return 'Cricket';
  if (/football|soccer/.test(m))       return 'Football';
  if (/basketball/.test(m))            return 'Basketball';
  if (/tennis/.test(m))                return 'Tennis';
  if (/badminton|shuttle/.test(m))     return 'Badminton';
  if (/gym|dumbbell|barbell|weight|bench|kettlebell/.test(m)) return 'Gym Equipment';
  if (/fitness|yoga|resistance|band|jump.*rope/.test(m))     return 'Fitness';
  if (/shoe|boot|cleat|sneaker|footwear/.test(m))            return 'Sports Shoes';
  if (/jersey|shirt|shorts|tracksuit|sportswear|uniform/.test(m)) return 'Sportswear';
  return 'Accessories';
}

// ─────────────────────────────────────────────────────────────────────────────
// fallbackGenerator
// Creates clean, realistic sports product content without an AI API call.
// Accepts productIdea string. Price/stock/image left empty for admin to fill.
// ─────────────────────────────────────────────────────────────────────────────
function fallbackGenerator(productIdea) {
  const name     = (productIdea || '').trim();
  const category = detectSportsCategory(name);

  // ── description ──────────────────────────────────────────────────────────
  const description =
    `${name} is a high-quality ${category.toLowerCase()} product built for performance and durability. ` +
    `Designed for both beginners and professionals, it delivers consistent results on the field or in the gym. ` +
    `Available now at SportsShop with fast delivery across Pakistan.`;

  // ── slug ─────────────────────────────────────────────────────────────────
  const slug = slugify(name || 'product');

  // ── metaTitle (≤ 60 chars) ───────────────────────────────────────────────
  const rawTitle  = `${name} — ${category} | SportsShop`;
  const metaTitle = rawTitle.length > 60 ? rawTitle.slice(0, 57) + '…' : rawTitle;

  // ── metaDescription (≤ 160 chars) ────────────────────────────────────────
  const rawMeta  = `Buy ${name} online in Pakistan. Premium ${category.toLowerCase()} gear with fast delivery. Free shipping on orders above PKR 5,000.`;
  const metaDescription = rawMeta.length > 160 ? rawMeta.slice(0, 157) + '…' : rawMeta;

  // ── metaKeywords ─────────────────────────────────────────────────────────
  const metaKeywords = [
    name.toLowerCase(),
    category.toLowerCase(),
    'sports equipment',
    'buy online pakistan',
    'sportsshop',
  ].join(', ');

  return {
    name,
    description,
    category,
    price:           0,
    countInStock:    0,
    image:           '',
    slug,
    metaTitle,
    metaDescription,
    metaKeywords,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// openAIGenerator
// Calls OpenAI API and returns structured sports product content.
// Accepts only productIdea. Falls back to fallbackGenerator on any error.
// ─────────────────────────────────────────────────────────────────────────────
async function openAIGenerator(productIdea) {
  const prompt = `You are a professional sports e-commerce product content writer for SportsShop Pakistan.
The store sells ONLY sports products. Valid categories are STRICTLY:
Cricket, Football, Basketball, Tennis, Badminton, Fitness, Gym Equipment, Sports Shoes, Sportswear, Accessories.

Generate professional product content based on this product idea: "${productIdea}"

Rules:
- name: Clean product title derived from the idea (title case).
- description: 2-3 engaging sentences about the product. Do NOT mention price or stock.
- category: Choose ONE from the valid categories list above. Do NOT invent new categories.
- slug: lowercase, hyphens only, no spaces, derived from name.
- metaTitle: under 60 characters, include product name and category.
- metaDescription: under 160 characters, mention buying online in Pakistan.
- metaKeywords: comma-separated string of 5-7 relevant keywords.
- price: always null — do NOT guess price.
- countInStock: always 0.
- image: always empty string "".
- Do NOT invent brand names, celebrity endorsements, or fake data.

Respond ONLY with a valid JSON object. No preamble, no markdown, no backticks. Just raw JSON.

Required JSON structure:
{
  "name": "",
  "description": "",
  "category": "",
  "price": null,
  "countInStock": 0,
  "image": "",
  "slug": "",
  "metaTitle": "",
  "metaDescription": "",
  "metaKeywords": ""
}`;

  try {
    const { default: OpenAI } = await import('openai');
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 600,
      temperature: 0.7,
    });

    const rawText = completion.choices[0]?.message?.content?.trim() || '';
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    const parsed  = JSON.parse(cleaned);

    // Enforce safe defaults — never let AI set factual data
    parsed.price        = 0;
    parsed.countInStock = 0;
    parsed.image        = '';

    // Enforce char limits defensively
    if (parsed.metaTitle?.length > 60) {
      parsed.metaTitle = parsed.metaTitle.slice(0, 57) + '…';
    }
    if (parsed.metaDescription?.length > 160) {
      parsed.metaDescription = parsed.metaDescription.slice(0, 157) + '…';
    }

    // Validate category against allowed list
    const VALID_CATEGORIES = [
      'Cricket', 'Football', 'Basketball', 'Tennis', 'Badminton',
      'Fitness', 'Gym Equipment', 'Sports Shoes', 'Sportswear', 'Accessories',
    ];
    if (!VALID_CATEGORIES.includes(parsed.category)) {
      parsed.category = detectSportsCategory(productIdea);
    }

    // Ensure slug is clean
    parsed.slug = slugify(parsed.slug || parsed.name || productIdea);

    return parsed;
  } catch (err) {
    console.warn('[AI-Draft] OpenAI call failed, using fallback generator:', err.message);
    return fallbackGenerator(productIdea);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// generateContent  — picks OpenAI or fallback based on env
// ─────────────────────────────────────────────────────────────────────────────
async function generateContent(productIdea) {
  if (process.env.OPENAI_API_KEY) {
    return openAIGenerator(productIdea);
  }
  return fallbackGenerator(productIdea);
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/product-drafts/generate  — create AI draft
// ─────────────────────────────────────────────────────────────────────────────
router.post('/generate', protect, admin, asyncHandler(async (req, res) => {
  const {
    productIdea,
    // Legacy fields from the admin UI (add-product page) — kept for backwards compat
    name,
    basicDescription,
    category,
    price,
    countInStock,
    image,
    source = 'chatbot',
  } = req.body;

  // Chatbot path: only productIdea is provided
  const isIdeaMode = !!productIdea;
  const ideaInput  = isIdeaMode ? productIdea.trim() : (name || '').trim();

  if (!ideaInput) {
    res.status(400);
    throw new Error('Product name or product idea is required to generate a draft.');
  }

  let generated;
  if (isIdeaMode) {
    // Single-field chatbot mode: AI generates everything from the idea
    generated = await generateContent(ideaInput);
  } else {
    // Legacy multi-field mode (admin UI): pass full input object
    generated = await generateContent(ideaInput);
    // For legacy mode, preserve provided price/stock/image if AI returned nulls
    if (generated.price === null && price !== undefined)   generated.price        = Number(price) || 0;
    if (generated.countInStock === 0 && countInStock)      generated.countInStock = Number(countInStock) || 0;
    if (!generated.image && image)                         generated.image        = image || '';
  }

  // Ensure the slug is unique across products + drafts
  const uniqueSlug = await generateUniqueSlugForDraft(generated.slug || generated.name || ideaInput);
  generated.slug   = uniqueSlug;

  const draft = new ProductDraft({
    name:             generated.name        || ideaInput,
    description:      generated.description || '',
    category:         generated.category    || (isIdeaMode ? detectSportsCategory(ideaInput) : (category || '')),
    price:            generated.price       ?? 0,
    countInStock:     generated.countInStock ?? 0,
    image:            generated.image       || '',
    slug:             generated.slug,
    metaTitle:        generated.metaTitle        || '',
    metaDescription:  generated.metaDescription  || '',
    metaKeywords:     generated.metaKeywords     || '',
    generatedByAI:    true,
    source:           ['chatbot', 'add-product'].includes(source) ? source : 'chatbot',
    status:           'draft',
    aiPromptInput: {
      name:             isIdeaMode ? generated.name || ideaInput : name,
      basicDescription: isIdeaMode ? ideaInput : (basicDescription || ''),
      category:         generated.category || '',
      price:            generated.price ?? 0,
      countInStock:     generated.countInStock ?? 0,
      image:            generated.image || '',
    },
  });

  const created = await draft.save();
  res.status(201).json(created);
}));

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/product-drafts  — list all drafts (newest first)
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', protect, admin, asyncHandler(async (req, res) => {
  const drafts = await ProductDraft.find({}).sort({ createdAt: -1 });
  res.json(drafts);
}));

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/product-drafts/:id  — single draft
// ─────────────────────────────────────────────────────────────────────────────
router.get('/:id', protect, admin, asyncHandler(async (req, res) => {
  const draft = await ProductDraft.findById(req.params.id);
  if (!draft) { res.status(404); throw new Error('Draft not found'); }
  res.json(draft);
}));

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/product-drafts/:id  — update draft fields
// ─────────────────────────────────────────────────────────────────────────────
router.put('/:id', protect, admin, asyncHandler(async (req, res) => {
  const draft = await ProductDraft.findById(req.params.id);
  if (!draft) { res.status(404); throw new Error('Draft not found'); }

  if (draft.status === 'published') {
    res.status(400);
    throw new Error('Cannot edit a published draft. Edit the product directly.');
  }

  const {
    name, price, countInStock, category, image,
    description, slug, metaTitle, metaDescription, metaKeywords,
  } = req.body;

  if (name         !== undefined) draft.name         = name;
  if (price        !== undefined) draft.price        = Number(price);
  if (countInStock !== undefined) draft.countInStock = Number(countInStock);
  if (category     !== undefined) draft.category     = category;
  if (image        !== undefined) draft.image        = image;
  if (description  !== undefined) draft.description  = description;
  if (metaTitle    !== undefined) draft.metaTitle    = metaTitle;
  if (metaDescription !== undefined) draft.metaDescription = metaDescription;
  if (metaKeywords !== undefined) draft.metaKeywords = metaKeywords;

  if (slug !== undefined) {
    const sanitised = slugify(slug);
    if (!sanitised) { res.status(400); throw new Error('Slug cannot be empty.'); }
    // Check uniqueness
    const collision = await Product.findOne({ slug: sanitised }).lean();
    if (collision) { res.status(400); throw new Error(`Slug "${sanitised}" is already used by a live product.`); }
    const draftCollision = await ProductDraft.findOne({ slug: sanitised, _id: { $ne: draft._id } }).lean();
    if (draftCollision) { res.status(400); throw new Error(`Slug "${sanitised}" is already used by another draft.`); }
    draft.slug = sanitised;
  }

  const updated = await draft.save();
  res.json(updated);
}));

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/product-drafts/:id/publish  — publish draft → live Product
// ─────────────────────────────────────────────────────────────────────────────
router.post('/:id/publish', protect, admin, asyncHandler(async (req, res) => {
  const draft = await ProductDraft.findById(req.params.id);
  if (!draft) { res.status(404); throw new Error('Draft not found'); }

  if (draft.status === 'published') {
    res.status(400);
    throw new Error('This draft has already been published.');
  }

  // Ensure slug uniqueness before writing to Product collection
    // Validate required fields before publishing
    const missing = [];
    if (!draft.name?.trim())        missing.push('name');
    if (!draft.description?.trim()) missing.push('description');
    if (!draft.category?.trim())    missing.push('category');
    if (!draft.image?.trim())       missing.push('image');
    if (!draft.slug?.trim())        missing.push('slug');
    if (!draft.price || draft.price <= 0) missing.push('price (must be greater than 0)');

    if (missing.length > 0) {
      res.status(400);
      throw new Error(`Cannot publish draft. Missing or invalid fields: ${missing.join(', ')}.`);
    }

    // Ensure slug uniqueness before writing to Product collection
  let finalSlug = draft.slug || slugify(draft.name || 'product');
  const slugCollision = await Product.findOne({ slug: finalSlug }).lean();
  if (slugCollision) {
    // Generate a fresh unique slug
    const base  = slugify(draft.name || 'product');
    let   cand  = base;
    let   suf   = 2;
    while (await Product.findOne({ slug: cand }).lean()) {
      cand = `${base}-${suf++}`;
    }
    finalSlug = cand;
  }

  const product = new Product({
    name:             draft.name,
    description:      draft.description,
    category:         draft.category,
    price:            draft.price,
    countInStock:     draft.countInStock,
    image:            draft.image,
    slug:             finalSlug,
    metaTitle:        draft.metaTitle,
    metaDescription:  draft.metaDescription,
    metaKeywords:     draft.metaKeywords,
    views:            0,
  });

  const createdProduct = await product.save();

  // Mark the draft as published
  draft.status = 'published';
  await draft.save();

  res.status(201).json({ product: createdProduct, draft });
}));

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/product-drafts/:id  — reject / delete draft
// ─────────────────────────────────────────────────────────────────────────────
router.delete('/:id', protect, admin, asyncHandler(async (req, res) => {
  const draft = await ProductDraft.findById(req.params.id);
  if (!draft) { res.status(404); throw new Error('Draft not found'); }

  if (draft.status === 'draft') {
    draft.status = 'rejected';
    await draft.save();
    res.json({ message: 'Draft rejected', draft });
  } else {
    // For published/rejected drafts allow hard-delete on second call
    await ProductDraft.deleteOne({ _id: draft._id });
    res.json({ message: 'Draft deleted' });
  }
}));

module.exports = router;
