import React, { useEffect, useState, useContext, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Store } from '../Store';
import { Helmet } from 'react-helmet-async';
import AdminPanelHeader from '../components/AdminPanelHeader';

const FALLBACK = 'https://placehold.co/48x48/1e293b/ffffff?text=P';

export default function AdminProductListScreen() {
  const navigate = useNavigate();
  const { state } = useContext(Store);
  const { userInfo } = state;

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const authHeader = useMemo(
    () => ({ headers: { Authorization: `Bearer ${userInfo?.token}` } }),
    [userInfo?.token]
  );

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/products', authHeader);
      setProducts(data);
    } catch (err) {
      setError('Failed to load products.');
    } finally { setLoading(false); }
  }, [authHeader]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const createHandler = async () => {
    setCreating(true);
    try {
      const { data } = await axios.post('/api/products',
        { name: 'New Product', price: 0, countInStock: 0, category: 'Uncategorized', description: 'Enter description', image: '' },
        authHeader
      );
      navigate(`/admin/product/${data._id}/edit`);
    } catch (err) {
      setError('Failed to create product.');
      setCreating(false);
    }
  };

  const deleteHandler = async (id) => {
    setDeleteId(id);
  };

  const confirmDelete = async () => {
    try {
      await axios.delete(`/api/products/${deleteId}`, authHeader);
      setProducts(products.filter((p) => p._id !== deleteId));
      setSuccess('Product deleted successfully.');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to delete product.');
    } finally { setDeleteId(null); }
  };

  const totalValue = products.reduce((a, p) => a + p.price * p.countInStock, 0);

  return (
    <>
      <Helmet>
        <title>Admin — Products — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <AdminPanelHeader active="products" />

      {/* Stats row */}
      <div className="admin-stats-row">
        <div className="admin-stat-card">
          <div className="admin-stat-num">{products.length}</div>
          <div className="admin-stat-label">Total Products</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-num">{products.filter(p => p.countInStock > 0).length}</div>
          <div className="admin-stat-label">In Stock</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-num">{products.filter(p => p.countInStock === 0).length}</div>
          <div className="admin-stat-label">Out of Stock</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-num">PKR {totalValue.toFixed(0)}</div>
          <div className="admin-stat-label">Inventory Value</div>
        </div>
      </div>

      {/* Header */}
      <div className="admin-section-header">
        <h1 className="admin-section-title">Products</h1>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link
            to="/admin/product-drafts"
            style={{
              padding: '10px 18px',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              color: '#fff',
              borderRadius: 10,
              textDecoration: 'none',
              fontFamily: "'Oswald', sans-serif",
              fontWeight: 600,
              fontSize: '0.88rem',
              letterSpacing: '0.06em',
              whiteSpace: 'nowrap',
            }}
          >
            ✨ AI Drafts
          </Link>
          <button className="admin-btn-create" onClick={createHandler} disabled={creating}>
            {creating ? 'Creating…' : '+ Add New Product'}
          </button>
        </div>
      </div>

      {error   && <div className="alert alert-danger mb-3"   style={{ borderRadius: 10 }}>⚠️ {error}</div>}
      {success && <div className="alert alert-success mb-3"  style={{ borderRadius: 10 }}>✅ {success}</div>}

      {loading ? (
        <div className="loading-spinner"><div className="spinner-ring"></div><span>Loading products…</span></div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product._id}>
                  <td>
                    <div className="admin-product-cell">
                      <img
                        src={product.image || FALLBACK}
                        alt={product.name}
                        className="admin-product-thumb"
                        crossOrigin="anonymous"
                        referrerPolicy="no-referrer"
                        onError={(e) => { e.target.src = FALLBACK; }}
                      />
                      <div>
                        <div className="admin-product-name">{product.name}</div>
                        <div className="admin-product-id">#{product._id.slice(-8)}</div>
                      </div>
                    </div>
                  </td>
                  <td><span className="admin-category-badge">{product.category}</span></td>
                  <td><strong>PKR {product.price.toFixed(2)}</strong></td>
                  <td>
                    <span className={`admin-stock-badge ${product.countInStock > 0 ? 'in' : 'out'}`}>
                      {product.countInStock > 0 ? `${product.countInStock} left` : 'Out of Stock'}
                    </span>
                  </td>
                  <td>
                    <div className="admin-action-btns">
                      <Link to={`/admin/product/${product._id}/edit`} className="admin-btn-edit">✏️ Edit</Link>
                      <button className="admin-btn-delete" onClick={() => deleteHandler(product._id)}>🗑️ Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="admin-modal-overlay" onClick={() => setDeleteId(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-icon">🗑️</div>
            <h3>Delete Product?</h3>
            <p>This action cannot be undone. The product will be permanently removed.</p>
            <div className="admin-modal-btns">
              <button className="admin-modal-cancel" onClick={() => setDeleteId(null)}>Cancel</button>
              <button className="admin-modal-confirm" onClick={confirmDelete}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}