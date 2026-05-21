import React, { useEffect, useState, useContext, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Store } from '../Store';
import { Helmet } from 'react-helmet-async';
import AdminPanelHeader from '../components/AdminPanelHeader';

const FALLBACK = 'https://placehold.co/48x48/1e293b/ffffff?text=P';

const STATUS_COLORS = {
  draft:     { background: '#fef9c3', color: '#854d0e' },
  published: { background: '#dcfce7', color: '#166534' },
  rejected:  { background: '#fee2e2', color: '#991b1b' },
};

const SOURCE_LABELS = {
  chatbot:     '🤖 Chatbot',
  'add-product': '🖊️ Edit Page',
};

export default function AdminProductDraftListScreen() {
  const { state } = useContext(Store);
  const { userInfo } = state;
  const authHeader = useMemo(
    () => ({ headers: { Authorization: `Bearer ${userInfo?.token}` } }),
    [userInfo?.token]
  );

  const [drafts,      setDrafts]      = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [success,     setSuccess]     = useState('');
  const [publishing,  setPublishing]  = useState(null);
  const [rejectId,    setRejectId]    = useState(null);

  const fetchDrafts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await axios.get('/api/product-drafts', authHeader);
      setDrafts(data);
    } catch (err) {
      setError('Failed to load product drafts.');
    } finally {
      setLoading(false);
    }
  }, [authHeader]);

  useEffect(() => { fetchDrafts(); }, [fetchDrafts]);

  const publishHandler = async (id) => {
    setPublishing(id);
    setError('');
    try {
      const { data } = await axios.post(`/api/product-drafts/${id}/publish`, {}, authHeader);
      setSuccess(`✅ "${data.product.name}" published! You can view it in the Products list.`);
      setTimeout(() => setSuccess(''), 5000);
      fetchDrafts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish draft.');
    } finally {
      setPublishing(null);
    }
  };

  const rejectHandler = async (id) => {
    setError('');
    try {
      await axios.delete(`/api/product-drafts/${id}`, authHeader);
      setSuccess('Draft rejected.');
      setTimeout(() => setSuccess(''), 3000);
      setRejectId(null);
      fetchDrafts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reject draft.');
      setRejectId(null);
    }
  };

  const draftCount     = drafts.filter(d => d.status === 'draft').length;
  const publishedCount = drafts.filter(d => d.status === 'published').length;
  const rejectedCount  = drafts.filter(d => d.status === 'rejected').length;

  return (
    <>
      <Helmet>
        <title>Admin — Product Drafts — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <AdminPanelHeader active="drafts" />

      {/* Stats row */}
      <div className="admin-stats-row">
        <div className="admin-stat-card">
          <div className="admin-stat-num">{drafts.length}</div>
          <div className="admin-stat-label">Total Drafts</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-num">{draftCount}</div>
          <div className="admin-stat-label">Pending Review</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-num">{publishedCount}</div>
          <div className="admin-stat-label">Published</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-num">{rejectedCount}</div>
          <div className="admin-stat-label">Rejected</div>
        </div>
      </div>

      {/* Header */}
      <div className="admin-section-header">
        <h1 className="admin-section-title">✨ AI Product Drafts</h1>
        <Link to="/admin/products" className="admin-btn-create" style={{ textDecoration: 'none' }}>
          ← Back to Products
        </Link>
      </div>

      {error   && <div className="alert alert-danger mb-3"  style={{ borderRadius: 10 }}>⚠️ {error}</div>}
      {success && <div className="alert alert-success mb-3" style={{ borderRadius: 10 }}>{success}</div>}

      {loading ? (
        <div className="loading-spinner"><div className="spinner-ring"></div><span>Loading drafts…</span></div>
      ) : drafts.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          color: 'var(--text-muted)',
          background: 'var(--surface-2)',
          borderRadius: 12,
        }}>
          <div style={{ fontSize: '3rem', marginBottom: 12 }}>✨</div>
          <div style={{ fontFamily: "'Oswald', sans-serif", fontSize: '1.2rem', fontWeight: 600, marginBottom: 8 }}>
            No drafts yet
          </div>
          <p style={{ fontSize: '0.9rem' }}>
            Use the chatbot's <strong>✨ Create AI Product Draft</strong> button, or click
            <strong> ✨ Generate AI Content</strong> from any product edit page.
          </p>
        </div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Source</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {drafts.map((draft) => (
                <tr key={draft._id} style={{ opacity: draft.status !== 'draft' ? 0.7 : 1 }}>
                  <td>
                    <div className="admin-product-cell">
                      <img
                        src={draft.image || FALLBACK}
                        alt={draft.name}
                        className="admin-product-thumb"
                        crossOrigin="anonymous"
                        referrerPolicy="no-referrer"
                        onError={(e) => { e.target.src = FALLBACK; }}
                      />
                      <div>
                        <div className="admin-product-name">{draft.name}</div>
                        <div className="admin-product-id">#{draft._id.slice(-8)}</div>
                      </div>
                    </div>
                  </td>
                  <td><span className="admin-category-badge">{draft.category || '—'}</span></td>
                  <td><strong>PKR {Number(draft.price).toFixed(2)}</strong></td>
                  <td>
                    <span className={`admin-stock-badge ${draft.countInStock > 0 ? 'in' : 'out'}`}>
                      {draft.countInStock > 0 ? `${draft.countInStock} left` : 'Out of Stock'}
                    </span>
                  </td>
                  <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {SOURCE_LABELS[draft.source] || draft.source}
                  </td>
                  <td>
                    <span style={{
                      padding: '3px 10px',
                      borderRadius: 20,
                      fontSize: '11px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      ...STATUS_COLORS[draft.status],
                    }}>
                      {draft.status}
                    </span>
                  </td>
                  <td style={{ fontSize: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {new Date(draft.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    <div className="admin-action-btns">
                      {/* Edit — only for pending drafts */}
                      {draft.status === 'draft' && (
                        <Link
                          to={`/admin/product-drafts/${draft._id}/edit`}
                          className="admin-btn-edit"
                        >
                          ✏️ Edit
                        </Link>
                      )}

                      {/* Publish — only for pending drafts */}
                      {draft.status === 'draft' && (
                        <button
                          className="admin-btn-save"
                          style={{ padding: '5px 12px', fontSize: '12px', cursor: 'pointer' }}
                          onClick={() => publishHandler(draft._id)}
                          disabled={publishing === draft._id}
                        >
                          {publishing === draft._id ? '…' : '🚀 Publish'}
                        </button>
                      )}

                      {/* Reject/Delete */}
                      <button
                        className="admin-btn-delete"
                        onClick={() => setRejectId(draft._id)}
                      >
                        {draft.status === 'draft' ? '🗑️ Reject' : '🗑️ Delete'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Reject/Delete Confirmation Modal */}
      {rejectId && (
        <div className="admin-modal-overlay" onClick={() => setRejectId(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-icon">🗑️</div>
            <h3>Reject Draft?</h3>
            <p>The draft will be marked as rejected. You can delete it permanently afterwards.</p>
            <div className="admin-modal-btns">
              <button className="admin-modal-cancel" onClick={() => setRejectId(null)}>Cancel</button>
              <button className="admin-modal-confirm" onClick={() => rejectHandler(rejectId)}>Yes, Reject</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
