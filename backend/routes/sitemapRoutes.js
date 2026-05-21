/**
 * sitemapRoutes.js
 * Serves a dynamic XML sitemap that crawlers can read.
 * Mount with: app.use('/sitemap.xml', require('./routes/sitemapRoutes'));
 */
const express      = require('express');
const router       = express.Router();
const asyncHandler = require('express-async-handler');
const Product      = require('../models/Product');

const SITE_URL  = process.env.SITE_URL || 'https://www.sportsshop.com';
const PRIORITY  = { home: '1.0', products: '0.9', product: '0.8' };
const CHANGE    = { home: 'daily', products: 'daily', product: 'weekly' };

function toXmlDate(d) {
  return new Date(d).toISOString().split('T')[0];
}

function buildUrl({ loc, lastmod, changefreq, priority }) {
  return `
  <url>
    <loc>${loc}</loc>
    ${lastmod    ? `<lastmod>${lastmod}</lastmod>` : ''}
    ${changefreq ? `<changefreq>${changefreq}</changefreq>` : ''}
    ${priority   ? `<priority>${priority}</priority>` : ''}
  </url>`;
}

router.get('/', asyncHandler(async (req, res) => {
  const products = await Product.find({}, '_id slug updatedAt').lean();
  const today    = toXmlDate(new Date());

  const staticUrls = [
    buildUrl({ loc: `${SITE_URL}/`,        lastmod: today, changefreq: CHANGE.home,     priority: PRIORITY.home }),
    buildUrl({ loc: `${SITE_URL}/products`, lastmod: today, changefreq: CHANGE.products, priority: PRIORITY.products }),
  ];

  const productUrls = products.map((p) => buildUrl({
    // Prefer the SEO-friendly slug; fall back to MongoDB ObjectId so every
    // product (including legacy ones without a slug) is always indexed.
    loc:        `${SITE_URL}/product/${p.slug || p._id}`,
    lastmod:    toXmlDate(p.updatedAt || new Date()),
    changefreq: CHANGE.product,
    priority:   PRIORITY.product,
  }));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticUrls, ...productUrls].join('')}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml');
  res.setHeader('Cache-Control', 'public, max-age=3600'); // cache 1 hour
  res.status(200).send(xml);
}));

module.exports = router;
