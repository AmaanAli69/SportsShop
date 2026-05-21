import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Store } from '../Store';
import { Helmet } from 'react-helmet-async';
import AdminPanelHeader from '../components/AdminPanelHeader';

const CATEGORIES = [
  'Cricket', 'Football', 'Basketball', 'Tennis', 'Badminton',
  'Fitness', 'Gym Equipment', 'Sports Shoes', 'Sportswear', 'Accessories',
];
const FALLBACK = 'https://placehold.co/300x300/1e293b/ffffff?text=Preview';

function clientSlugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function AdminProductDraftEditScreen() {
  const navigate = useNavigate();
  const { id: draftId } = useParams();
  const { state } = useContext(Store);
  const { userInfo } = state;
  const authHeader = { headers: { Authorization: `Bearer ${userInfo?.token}` } };

  // ── Form fields ──────────────────────────────────────────────────────────
  const [name,             setName]             = useState('');
  const [price,            setPrice]            = useState('');
  const [image,            setImage]            = useState('');
  const [imgPreview,       setImgPreview]       = useState('');
  const [category,         setCategory]         = useState('');
  const [countInStock,     setCountInStock]     = useState('');
  const [description,      setDescription]      = useState('');
  const [slug,             setSlug]             = useState('');
  const [slugTouched,      setSlugTouched]      = useState(false);
  const [slugError,        setSlugError]        = useState('');
  const [metaTitle,        setMetaTitle]        = useState('');
  const [metaDescription,  setMetaDescription]  = useState('');
  const [metaKeywords,     setMetaKeywords]     = useState('');

  // ── UI state ─────────────────────────────────────────────────────────────
  const [activeTab,  setActiveTab]  = useState('details');
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error,      setError]      = useState('');
  const [success,    setSuccess]    = useState('');
  const [draftStatus, setDraftStatus] = useState('draft');

  useEffect(() => {
    const fetchDraft = async () => {
      try {
        const { data } = await axios.get(`/api/product-drafts/${draftId}`, authHeader);
        setName(data.name             || '');
        setPrice(data.price           ?? '');
        setImage(data.image           || '');
        setImgPreview(data.image      || '');
        setCategory(data.category     || '');
        setCountInStock(data.countInStock ?? '');
        setDescription(data.description  || '');
        setSlug(data.slug             || clientSlugify(data.name || ''));
        setMetaTitle(data.metaTitle          || '');
        setMetaDescription(data.metaDescription || '');
        setMetaKeywords(data.metaKeywords    || '');
        setDraftStatus(data.status    || 'draft');
      } catch (err) {
        setError('Failed to load draft.');
      } finally {
        setLoading(false);
      }
    };
    fetchDraft();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftId]);

  const handleNameChange = (e) => {
    const v = e.target.value;
    setName(v);
    if (!slugTouched) setSlug(clientSlugify(v));
  };

  const handleSlugChange = (e) => {
    setSlug(e.target.value);
    setSlugTouched(true);
    setSlugError('');
  };

  const handleSlugBlur = () => {
    const s = clientSlugify(slug);
    setSlug(s);
    if (slugTouched && !s) setSlugError('Slug cannot be empty.');
    else setSlugError('');
  };

  const handleRegenerateSlug = () => {
    setSlug(clientSlugify(name || ''));
    setSlugTouched(false);
    setSlugError('');
  };

  // ── Save Draft ────────────────────────────────────────────────────────────
  const saveHandler = async (e) => {
    if (e) e.preventDefault();
    const finalSlug = clientSlugify(slug);
    if (!finalSlug) { setSlugError('Slug cannot be empty.'); setActiveTab('seo'); return; }

    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await axios.put(`/api/product-drafts/${draftId}`, {
        name, price: Number(price), countInStock: Number(countInStock),
        category, image, description, slug: finalSlug,
        metaTitle, metaDescription, metaKeywords,
      }, authHeader);
      setSuccess('✅ Draft saved successfully.');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save draft.';
      setError(msg);
      if (msg.toLowerCase().includes('slug')) { setActiveTab('seo'); setSlugError(msg); }
    } finally {
      setSaving(false);
    }
  };

  // ── Publish Draft ─────────────────────────────────────────────────────────
  const publishHandler = async () => {
    // Client-side validation before publishing
    const missingFields = [];
    if (!name?.trim())                missingFields.push('Name');
    if (!description?.trim())         missingFields.push('Description');
    if (!category?.trim())            missingFields.push('Category');
    if (!image?.trim())               missingFields.push('Image URL');
    if (!price || Number(price) <= 0) missingFields.push('Price (must be > 0)');
    if (!slug?.trim())                missingFields.push('Slug');

    if (missingFields.length > 0) {
      setError(`Please fill in the following fields before publishing: ${missingFields.join(', ')}.`);
      return;
    }

    // Save latest edits first
    await saveHandler(null);

    setPublishing(true);
    setError('');
    try {
      const { data } = await axios.post(`/api/product-drafts/${draftId}/publish`, {}, authHeader);
      setSuccess(`🚀 Published! Product "${data.product.name}" is now live.`);
      setTimeout(() => {
        navigate(`/admin/product/${data.product._id}/edit`);
      }, 1800);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish draft.');
    } finally {
      setPublishing(false);
    }
  };

  // ── Loading / guard ───────────────────────────────────────────────────────
  if (loading) return (
    <div className="loading-spinner"><div className="spinner-ring"></div><span>Loading draft…</span></div>
  );

  const isPublished = draftStatus === 'published';
  const isAutoSlug  = slug === clientSlugify(name);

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

  return (
    <>
      <Helmet>
        <title>Edit Draft — Admin — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <AdminPanelHeader active="drafts" />

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <Link to="/admin/product-drafts" className="admin-back-link">← Back to Drafts</Link>
        <span style={{ color: 'var(--text-muted)' }}>›</span>
        <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Edit Draft</span>
        <span style={{
          padding: '2px 10px',
          borderRadius: 20,
          fontSize: '11px',
          fontWeight: 700,
          textTransform: 'uppercase',
          background: isPublished ? '#dcfce7' : '#fef9c3',
          color:      isPublished ? '#166534' : '#854d0e',
          marginLeft: 6,
        }}>
          {draftStatus}
        </span>
      </div>

      {error   && <div className="alert alert-danger mb-3"  style={{ borderRadius: 10 }}>⚠️ {error}</div>}
      {success && <div className="alert alert-success mb-3" style={{ borderRadius: 10 }}>{success}</div>}

      {isPublished && (
        <div className="alert alert-warning mb-3" style={{ borderRadius: 10 }}>
          ⚠️ This draft has already been published. Changes cannot be saved. Edit the live product instead.
        </div>
      )}

      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 0 }}>
        <button style={tabStyle('details')} onClick={() => setActiveTab('details')}>📦 Product Details</button>
        <button style={tabStyle('seo')}     onClick={() => setActiveTab('seo')}>🔍 SEO &amp; Meta</button>
      </div>

      <div className="admin-edit-layout" style={{ borderTop: '3px solid var(--primary)', borderRadius: '0 10px 10px 10px' }}>

        {/* ── PRODUCT DETAILS TAB ──────────────────────────────────────────── */}
        {activeTab === 'details' && (
          <>
            <div className="admin-edit-form-panel">
              <div className="admin-edit-panel-title">Draft Details</div>
              <form onSubmit={saveHandler}>

                <div className="admin-form-group">
                  <label className="admin-form-label">Product Name *</label>
                  <input className="admin-form-input" type="text" required
                    value={name} onChange={handleNameChange}
                    placeholder="e.g. Leather Shoulder Bag"
                    disabled={isPublished} />
                </div>

                <div className="admin-form-row-2">
                  <div className="admin-form-group">
                    <label className="admin-form-label">Price (PKR) *</label>
                    <input className="admin-form-input" type="number" min="0" step="0.01" required
                      value={price} onChange={(e) => setPrice(e.target.value)}
                      placeholder="0.00" disabled={isPublished} />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Count in Stock *</label>
                    <input className="admin-form-input" type="number" min="0" required
                      value={countInStock} onChange={(e) => setCountInStock(e.target.value)}
                      placeholder="0" disabled={isPublished} />
                  </div>
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Category *</label>
                  <select className="admin-form-input" required value={category}
                    onChange={(e) => setCategory(e.target.value)} disabled={isPublished}>
                    <option value="">Select category…</option>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Image URL</label>
                  <input className="admin-form-input" type="text" value={image}
                    onChange={(e) => { setImage(e.target.value); setImgPreview(e.target.value); }}
                    placeholder="https://images.unsplash.com/…" disabled={isPublished} />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Description</label>
                  <textarea className="admin-form-input" rows={5} value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Product description…" style={{ resize: 'vertical' }}
                    disabled={isPublished} />
                </div>

                {/* Action buttons */}
                {!isPublished && (
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <button type="submit" className="admin-btn-save" disabled={saving}>
                      {saving ? 'Saving…' : '💾 Save Draft'}
                    </button>
                    <button
                      type="button"
                      className="admin-btn-save"
                      style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                      onClick={publishHandler}
                      disabled={publishing || saving}
                    >
                      {publishing ? 'Publishing…' : '🚀 Publish Draft'}
                    </button>
                    <Link to="/admin/product-drafts" className="admin-back-link"
                      style={{ padding: '10px 18px', borderRadius: 10, border: '1px solid var(--border)', fontSize: '0.88rem' }}>
                      ← Back to Drafts
                    </Link>
                  </div>
                )}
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
                <div style={{ marginTop: 8, padding: '4px 10px', background: '#fef9c3', borderRadius: 8, fontSize: '11px', color: '#92400e', display: 'inline-block' }}>
                  ✨ AI Draft
                </div>
              </div>
            </div>
          </>
        )}

        {/* ── SEO TAB ──────────────────────────────────────────────────────── */}
        {activeTab === 'seo' && (
          <div className="admin-edit-form-panel" style={{ gridColumn: '1 / -1' }}>
            <div className="admin-edit-panel-title">🔍 SEO &amp; Meta Details</div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 20 }}>
              AI-generated SEO content. Review and adjust before publishing.
            </p>

            <form onSubmit={saveHandler}>
              {/* Slug */}
              <div className="admin-form-group">
                <label className="admin-form-label">
                  URL Slug *
                  <span style={{ fontSize: '0.73rem', fontWeight: 400, marginLeft: 8, color: isAutoSlug ? '#16a34a' : '#f59e0b' }}>
                    {isAutoSlug ? '✓ auto-generated' : '✎ manually edited'}
                  </span>
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="admin-form-input" type="text"
                    value={slug} onChange={handleSlugChange} onBlur={handleSlugBlur}
                    placeholder="e.g. leather-shoulder-bag"
                    disabled={isPublished}
                    style={{ flex: 1, borderColor: slugError ? '#dc2626' : undefined, fontFamily: 'monospace', fontSize: '0.88rem' }} />
                  {!isPublished && (
                    <button type="button" onClick={handleRegenerateSlug}
                      style={{ padding: '0 14px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-2)', cursor: 'pointer', fontSize: '1rem', color: 'var(--navy)', flexShrink: 0 }}>
                      ↺ Regenerate
                    </button>
                  )}
                </div>
                {slugError && <p style={{ fontSize: '0.75rem', color: '#dc2626', marginTop: 4 }}>{slugError}</p>}
                {slug && (
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    URL: <strong style={{ fontFamily: 'monospace', color: 'var(--navy)' }}>
                      www.sportsshop.com/product/{clientSlugify(slug) || '…'}
                    </strong>
                  </p>
                )}
              </div>

              {/* Meta Title */}
              <div className="admin-form-group">
                <label className="admin-form-label">
                  Meta Title
                  <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginLeft: 8, fontWeight: 400 }}>(ideal: 50–60 characters)</span>
                </label>
                <input className="admin-form-input" type="text" value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)} maxLength={70}
                  placeholder={name || 'Product meta title'}
                  disabled={isPublished} />
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
                  <span style={{ fontSize: '0.72rem', color: metaTitle.length > 60 ? '#dc2626' : 'var(--text-muted)', fontWeight: 600 }}>
                    {metaTitle.length}/60
                  </span>
                </div>
              </div>

              {/* Meta Description */}
              <div className="admin-form-group">
                <label className="admin-form-label">
                  Meta Description
                  <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginLeft: 8, fontWeight: 400 }}>(ideal: 150–160 characters)</span>
                </label>
                <textarea className="admin-form-input" rows={3} value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)} maxLength={200}
                  style={{ resize: 'vertical' }} disabled={isPublished} />
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
                  <span style={{ fontSize: '0.72rem', color: metaDescription.length > 160 ? '#dc2626' : 'var(--text-muted)', fontWeight: 600 }}>
                    {metaDescription.length}/160
                  </span>
                </div>
              </div>

              {/* Meta Keywords */}
              <div className="admin-form-group">
                <label className="admin-form-label">
                  Meta Keywords
                  <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginLeft: 8, fontWeight: 400 }}>(comma-separated)</span>
                </label>
                <input className="admin-form-input" type="text" value={metaKeywords}
                  onChange={(e) => setMetaKeywords(e.target.value)}
                  placeholder="e.g. leather bag, shoulder bag, handbag"
                  disabled={isPublished} />
              </div>

              {/* Google Preview */}
              <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, padding: '1.2rem', marginBottom: 20 }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  🔍 Google Search Preview
                </div>
                <div style={{ color: '#1a0dab', fontSize: '1.05rem', fontWeight: 500, marginBottom: 3, fontFamily: 'Arial, sans-serif', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {metaTitle || name || 'Product Title'}
                </div>
                <div style={{ color: '#006621', fontSize: '0.82rem', marginBottom: 4 }}>
                  www.sportsshop.com/product/{clientSlugify(slug) || draftId}
                </div>
                <div style={{ color: '#545454', fontSize: '0.88rem', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {metaDescription || description || 'Product description will appear here in search results.'}
                </div>
              </div>

              {/* Action buttons */}
              {!isPublished && (
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="submit" className="admin-btn-save" disabled={saving}>
                    {saving ? 'Saving…' : '💾 Save Draft'}
                  </button>
                  <button
                    type="button"
                    className="admin-btn-save"
                    style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                    onClick={publishHandler}
                    disabled={publishing || saving}
                  >
                    {publishing ? 'Publishing…' : '🚀 Publish Draft'}
                  </button>
                  <Link to="/admin/product-drafts" className="admin-back-link"
                    style={{ padding: '10px 18px', borderRadius: 10, border: '1px solid var(--border)', fontSize: '0.88rem' }}>
                    ← Back to Drafts
                  </Link>
                </div>
              )}
            </form>
          </div>
        )}
      </div>
    </>
  );
}
