import React, { useState, useEffect, useRef, useContext } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Store } from '../Store';
import { Helmet } from 'react-helmet-async';
import AdminPanelHeader from '../components/AdminPanelHeader';

const CATEGORIES = [
  'Cricket', 'Football', 'Basketball', 'Tennis', 'Badminton',
  'Fitness', 'Gym Equipment', 'Sports Shoes', 'Sportswear', 'Accessories',
];
const FALLBACK   = 'https://placehold.co/300x300/1e293b/ffffff?text=Preview';

// ─────────────────────────────────────────────────────────────────────────────
// clientSlugify — mirrors the backend util so the slug preview is accurate
// before the form is saved.
// ─────────────────────────────────────────────────────────────────────────────
function clientSlugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function AdminProductEditScreen() {
  const navigate = useNavigate();
  const { id: productId } = useParams();
  const { state } = useContext(Store);
  const { userInfo } = state;
  const authHeader = { headers: { Authorization: `Bearer ${userInfo?.token}` } };

  // ── Core fields ─────────────────────────────────────────────────────────────
  const [name,         setName]         = useState('');
  const [price,        setPrice]        = useState('');
  const [image,        setImage]        = useState('');
  const [category,     setCategory]     = useState('');
  const [countInStock, setCountInStock] = useState('');
  const [description,  setDescription]  = useState('');

  // ── SEO / Meta fields ────────────────────────────────────────────────────────
  const [metaTitle,       setMetaTitle]       = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [metaKeywords,    setMetaKeywords]     = useState('');

  // ── Slug state ───────────────────────────────────────────────────────────────
  // `slug`         — the current value shown / edited in the input
  // `slugTouched`  — true once the admin manually edits the slug field;
  //                  while false the slug auto-syncs when the name changes.
  const [slug,        setSlug]        = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugError,   setSlugError]   = useState('');

  // ── UI state ─────────────────────────────────────────────────────────────────
  const [imgPreview, setImgPreview] = useState('');
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);
  const [error,      setError]      = useState('');
  const [success,    setSuccess]    = useState(false);
  const [activeTab,  setActiveTab]  = useState('details');

  // ── AI draft generation state ─────────────────────────────────────────────
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiSuccess,    setAiSuccess]    = useState('');

  // Track whether the slug was already set by the server (vs. brand-new product)
  const originalSlugRef = useRef('');

  // ─────────────────────────────────────────────────────────────────────────────
  // Load product from API
  // ─────────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const { data } = await axios.get(`/api/products/${productId}`);
        setName(data.name               || '');
        setPrice(data.price             || '');
        setImage(data.image             || '');
        setImgPreview(data.image        || '');
        setCategory(data.category       || '');
        setCountInStock(data.countInStock ?? '');
        setDescription(data.description  || '');
        setMetaTitle(data.metaTitle          || '');
        setMetaDescription(data.metaDescription || '');
        setMetaKeywords(data.metaKeywords       || '');

        // Populate slug — if the server already has one, use it as-is.
        // If not (edge-case: product created before migration ran) derive
        // it client-side from the name so the field isn't left blank.
        const serverSlug = data.slug || clientSlugify(data.name || '');
        setSlug(serverSlug);
        originalSlugRef.current = serverSlug;
        // Don't mark as touched — let name changes still auto-sync
        setSlugTouched(false);
      } catch (err) {
        setError('Failed to load product.');
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [productId]);

  // ─────────────────────────────────────────────────────────────────────────────
  // Auto-sync slug from name while admin hasn't manually edited the slug field.
  // ─────────────────────────────────────────────────────────────────────────────
  const handleNameChange = (e) => {
    const newName = e.target.value;
    setName(newName);
    if (!slugTouched) {
      setSlug(clientSlugify(newName));
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Manual slug editing
  // ─────────────────────────────────────────────────────────────────────────────
  const handleSlugChange = (e) => {
    // Allow the user to type freely; we only sanitise on blur so the cursor
    // position isn't disrupted while they're mid-word.
    setSlug(e.target.value);
    setSlugTouched(true);
    setSlugError('');
  };

  const handleSlugBlur = () => {
    // Sanitise when focus leaves the field
    const sanitised = clientSlugify(slug);
    setSlug(sanitised);
    if (slugTouched && !sanitised) {
      setSlugError('Slug cannot be empty. Click ↺ to regenerate from the product name.');
    } else {
      setSlugError('');
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Regenerate slug from the current name (resets manual-edit lock)
  // ─────────────────────────────────────────────────────────────────────────────
  const handleRegenerateSlug = () => {
    const regen = clientSlugify(name || '');
    setSlug(regen);
    setSlugTouched(false);
    setSlugError('');
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Generate AI Draft from current product form values
  // ─────────────────────────────────────────────────────────────────────────────
  const generateAiDraftHandler = async () => {
    setAiGenerating(true);
    setError('');
    setAiSuccess('');
    try {
      await axios.post(
        '/api/product-drafts/generate',
        {
          name:             name,
          basicDescription: description,
          category:         category,
          price:            Number(price) || 0,
          countInStock:     Number(countInStock) || 0,
          image:            image || '',
          source:           'add-product',
        },
        authHeader,
      );
      setAiSuccess('✨ AI product draft created. Review it in Admin › Product Drafts.');
      setTimeout(() => setAiSuccess(''), 5000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate AI draft.');
    } finally {
      setAiGenerating(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Submit
  // ─────────────────────────────────────────────────────────────────────────────
  const submitHandler = async (e) => {
    e.preventDefault();

    const finalSlug = clientSlugify(slug);
    if (!finalSlug) {
      setSlugError('Slug cannot be empty. Click ↺ to regenerate.');
      setActiveTab('seo');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await axios.put(
        `/api/products/${productId}`,
        {
          name, price: Number(price), image, category,
          countInStock: Number(countInStock), description,
          metaTitle, metaDescription, metaKeywords,
          slug: finalSlug,   // ← always send the slug; backend validates uniqueness
        },
        authHeader,
      );
      setSuccess(true);
      setTimeout(() => navigate('/admin/products'), 1200);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update product.';
      setError(msg);
      // If the error is about the slug, surface the SEO tab automatically
      if (msg.toLowerCase().includes('slug')) {
        setActiveTab('seo');
        setSlugError(msg);
      }
      setSaving(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Helpers
  // ─────────────────────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="loading-spinner"><div className="spinner-ring"></div><span>Loading…</span></div>
  );

  const tabStyle = (t) => ({
    padding: '10px 22px',
    borderRadius: '10px 10px 0 0',
    border: 'none',
    fontFamily: "'Oswald', sans-serif",
    fontWeight: 600,
    fontSize: '0.88rem',
    letterSpacing: '0.06em',
    cursor: 'pointer',
    background: activeTab === t ? 'var(--primary)' : 'var(--surface-2)',
    color: activeTab === t ? '#fff' : 'var(--text-muted)',
    transition: 'all 0.2s',
  });

  // Is slug currently identical to what would be auto-generated from name?
  const isAutoSlug = slug === clientSlugify(name);

  return (
    <>
      <Helmet>
        <title>Edit Product — Admin — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <AdminPanelHeader active="products" />

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <Link to="/admin/products" className="admin-back-link">← Back to Products</Link>
        <span style={{ color: 'var(--text-muted)' }}>›</span>
        <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Edit Product</span>
      </div>

      {error   && <div className="alert alert-danger mb-3"  style={{ borderRadius: 10 }}>⚠️ {error}</div>}
      {success && <div className="alert alert-success mb-3" style={{ borderRadius: 10 }}>✅ Product updated! Redirecting…</div>}
      {aiSuccess && <div className="alert alert-info mb-3" style={{ borderRadius: 10, background: '#ede9fe', color: '#4c1d95', border: '1px solid #c4b5fd' }}>{aiSuccess}</div>}

      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 0 }}>
        <button style={tabStyle('details')} onClick={() => setActiveTab('details')}>📦 Product Details</button>
        <button style={tabStyle('seo')}     onClick={() => setActiveTab('seo')}>🔍 SEO & Meta</button>
      </div>

      <div className="admin-edit-layout" style={{ borderTop: '3px solid var(--primary)', borderRadius: '0 10px 10px 10px' }}>

        {/* ── PRODUCT DETAILS TAB ─────────────────────────────────────────── */}
        {activeTab === 'details' && (
          <>
            <div className="admin-edit-form-panel">
              <div className="admin-edit-panel-title">Product Details</div>
              <form onSubmit={submitHandler}>

                <div className="admin-form-group">
                  <label className="admin-form-label">Product Name *</label>
                  <input
                    className="admin-form-input"
                    type="text"
                    required
                    value={name}
                    onChange={handleNameChange}
                    placeholder="e.g. Wilson Pro Staff Racket"
                  />
                  {/* Live slug hint beneath the name field */}
                  {name && (
                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      URL slug: <strong style={{ color: 'var(--navy)' }}>{clientSlugify(name) || '—'}</strong>
                      {!isAutoSlug && (
                        <span style={{ color: '#f59e0b', marginLeft: 6 }}>
                          ⚠ slug overridden — go to SEO tab to review
                        </span>
                      )}
                    </p>
                  )}
                </div>

                <div className="admin-form-row-2">
                  <div className="admin-form-group">
                    <label className="admin-form-label">Price (PKR) *</label>
                    <input className="admin-form-input" type="number" min="0" step="0.01" required
                      value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Count in Stock *</label>
                    <input className="admin-form-input" type="number" min="0" required
                      value={countInStock} onChange={(e) => setCountInStock(e.target.value)} placeholder="0" />
                  </div>
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Category *</label>
                  <select className="admin-form-input" required value={category}
                    onChange={(e) => setCategory(e.target.value)}>
                    <option value="">Select category…</option>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Image URL</label>
                  <input className="admin-form-input" type="text" value={image}
                    onChange={(e) => { setImage(e.target.value); setImgPreview(e.target.value); }}
                    placeholder="https://images.unsplash.com/…" />
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    Paste a direct image URL (Unsplash, etc.)
                  </p>
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Description</label>
                  <textarea className="admin-form-input" rows={5} value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Detailed product description…"
                    style={{ resize: 'vertical' }} />
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="submit" className="admin-btn-save" disabled={saving || success}>
                    {saving ? 'Saving…' : success ? '✅ Saved!' : '💾 Save Changes'}
                  </button>
                  <button
                    type="button"
                    onClick={generateAiDraftHandler}
                    disabled={aiGenerating}
                    style={{
                      padding: '10px 18px',
                      background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 10,
                      fontFamily: "'Oswald', sans-serif",
                      fontWeight: 600,
                      fontSize: '0.88rem',
                      letterSpacing: '0.06em',
                      cursor: aiGenerating ? 'not-allowed' : 'pointer',
                      opacity: aiGenerating ? 0.7 : 1,
                    }}
                  >
                    {aiGenerating ? '✨ Generating…' : '✨ Generate AI Content'}
                  </button>
                </div>
              </form>
            </div>

            {/* Preview panel */}
            <div className="admin-edit-preview-panel">
              <div className="admin-edit-panel-title">Live Preview</div>
              <div className="admin-img-preview-box">
                <img src={imgPreview || FALLBACK} alt="Preview"
                  crossOrigin="anonymous" referrerPolicy="no-referrer"
                  onError={(e) => { e.target.src = FALLBACK; }} />
              </div>
              <div className="admin-preview-card">
                <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--primary)', marginBottom: 4 }}>
                  {category || 'Category'}
                </div>
                <div style={{ fontFamily: "'Oswald',sans-serif", fontWeight: 600, fontSize: '1rem', color: 'var(--navy)', marginBottom: 6 }}>
                  {name || 'Product Name'}
                </div>
                <div style={{ fontFamily: "'Oswald',sans-serif", fontWeight: 700, fontSize: '1.3rem', color: 'var(--primary)' }}>
                  PKR {price || '0.00'}
                </div>
                <div style={{ fontSize: '0.8rem', marginTop: 6, color: Number(countInStock) > 0 ? 'var(--success)' : '#dc2626', fontWeight: 700 }}>
                  {Number(countInStock) > 0 ? `✓ ${countInStock} in stock` : '✕ Out of stock'}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ── SEO & META TAB ──────────────────────────────────────────────── */}
        {activeTab === 'seo' && (
          <div className="admin-edit-form-panel" style={{ gridColumn: '1 / -1' }}>
            <div className="admin-edit-panel-title">🔍 SEO & Meta Details</div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 20 }}>
              Control how search engines display this product. Leaving meta fields blank falls back to the product name and description.
            </p>

            <form onSubmit={submitHandler}>

              {/* ── URL SLUG ─────────────────────────────────────────────── */}
              <div className="admin-form-group">
                <label className="admin-form-label">
                  URL Slug *
                  <span style={{ fontSize: '0.73rem', fontWeight: 400, marginLeft: 8, color: isAutoSlug ? '#16a34a' : '#f59e0b' }}>
                    {isAutoSlug ? '✓ auto-generated from name' : '✎ manually edited'}
                  </span>
                </label>

                {/* Slug input + regenerate button in one row */}
                <div style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
                  <input
                    className="admin-form-input"
                    type="text"
                    value={slug}
                    onChange={handleSlugChange}
                    onBlur={handleSlugBlur}
                    placeholder="e.g. wilson-pro-staff-racket"
                    style={{
                      flex: 1,
                      borderColor: slugError ? '#dc2626' : undefined,
                      fontFamily: 'monospace',
                      fontSize: '0.88rem',
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleRegenerateSlug}
                    title="Regenerate slug from product name"
                    style={{
                      padding: '0 14px',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                      background: 'var(--surface-2)',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      color: 'var(--navy)',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    ↺ Regenerate
                  </button>
                </div>

                {/* Validation error */}
                {slugError && (
                  <p style={{ fontSize: '0.75rem', color: '#dc2626', marginTop: 4 }}>{slugError}</p>
                )}

                {/* Helpful hints */}
                <div style={{ marginTop: 5, fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  <span>Only lowercase letters, numbers, and hyphens are allowed. Special characters are stripped automatically on save.</span>
                  <br />
                  {slug && (
                    <span>
                      Public URL: <strong style={{ color: 'var(--navy)', fontFamily: 'monospace' }}>
                        www.sportsshop.com/product/{clientSlugify(slug) || '…'}
                      </strong>
                    </span>
                  )}
                </div>
              </div>

              {/* ── META TITLE ───────────────────────────────────────────── */}
              <div className="admin-form-group">
                <label className="admin-form-label">
                  Meta Title
                  <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginLeft: 8, fontWeight: 400 }}>
                    (ideal: 50–60 characters)
                  </span>
                </label>
                <input className="admin-form-input" type="text" value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder={name || 'e.g. Wilson Pro Staff Tennis Racket — SportsShop'}
                  maxLength={70} />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Appears in browser tab and Google search results.
                  </span>
                  <span style={{ fontSize: '0.72rem', color: metaTitle.length > 60 ? '#dc2626' : 'var(--text-muted)', fontWeight: 600 }}>
                    {metaTitle.length}/60
                  </span>
                </div>
              </div>

              {/* ── META DESCRIPTION ─────────────────────────────────────── */}
              <div className="admin-form-group">
                <label className="admin-form-label">
                  Meta Description
                  <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginLeft: 8, fontWeight: 400 }}>
                    (ideal: 150–160 characters)
                  </span>
                </label>
                <textarea className="admin-form-input" rows={3} value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder={description || 'e.g. Buy the Wilson Pro Staff racket — professional graphite frame with superior control. Free delivery on PKR 5000+.'}
                  maxLength={200} style={{ resize: 'vertical' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    The snippet shown below your URL in search results.
                  </span>
                  <span style={{ fontSize: '0.72rem', color: metaDescription.length > 160 ? '#dc2626' : 'var(--text-muted)', fontWeight: 600 }}>
                    {metaDescription.length}/160
                  </span>
                </div>
              </div>

              {/* ── META KEYWORDS ────────────────────────────────────────── */}
              <div className="admin-form-group">
                <label className="admin-form-label">
                  Meta Keywords
                  <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginLeft: 8, fontWeight: 400 }}>
                    (comma-separated)
                  </span>
                </label>
                <input className="admin-form-input" type="text" value={metaKeywords}
                  onChange={(e) => setMetaKeywords(e.target.value)}
                  placeholder="e.g. tennis racket, wilson, professional racket, sports equipment" />
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  While most modern search engines ignore keywords, they're useful for internal site search.
                </p>
              </div>

              {/* ── GOOGLE SERP PREVIEW ──────────────────────────────────── */}
              <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, padding: '1.2rem', marginBottom: 20 }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  🔍 Google Search Preview
                </div>
                <div style={{ color: '#1a0dab', fontSize: '1.05rem', fontWeight: 500, marginBottom: 3, fontFamily: 'Arial, sans-serif', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {metaTitle || name || 'Product Title'}
                </div>
                {/* SERP URL reflects the live slug as the admin types */}
                <div style={{ color: '#006621', fontSize: '0.82rem', marginBottom: 4 }}>
                  www.sportsshop.com/product/{clientSlugify(slug) || productId}
                </div>
                <div style={{ color: '#545454', fontSize: '0.88rem', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {metaDescription || description || 'Product description will appear here in search results.'}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="submit" className="admin-btn-save" disabled={saving || success}>
                  {saving ? 'Saving…' : success ? '✅ Saved!' : '💾 Save SEO Details'}
                </button>
                <button
                  type="button"
                  onClick={generateAiDraftHandler}
                  disabled={aiGenerating}
                  style={{
                    padding: '10px 18px',
                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 10,
                    fontFamily: "'Oswald', sans-serif",
                    fontWeight: 600,
                    fontSize: '0.88rem',
                    letterSpacing: '0.06em',
                    cursor: aiGenerating ? 'not-allowed' : 'pointer',
                    opacity: aiGenerating ? 0.7 : 1,
                  }}
                >
                  {aiGenerating ? '✨ Generating…' : '✨ Generate AI Content'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </>
  );
}
