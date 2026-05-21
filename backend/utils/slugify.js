/**
 * slugify.js — shared pure utility used by productRoutes AND the startup migration.
 * Converts any string into a URL-safe lowercase slug.
 *
 *   slugify('SG Club Cricket Helmet (Steel Grill)!')
 *   // → 'sg-club-cricket-helmet-steel-grill'
 */
function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-')        // spaces / underscores → dash
    .replace(/[^a-z0-9-]/g, '')    // strip every non-alphanumeric / non-dash char
    .replace(/-{2,}/g, '-')         // collapse consecutive dashes
    .replace(/^-+|-+$/g, '');       // strip leading / trailing dashes
}

module.exports = slugify;
