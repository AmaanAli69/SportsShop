import React, { useEffect, useState, useContext, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Row, Col } from 'react-bootstrap';
import { Store } from '../Store';
import { Helmet } from 'react-helmet-async';

const FALLBACK = 'https://placehold.co/300x200/1e293b/ffffff?text=SportsShop';

export default function WishlistScreen() {
  const navigate = useNavigate();
  const { state, dispatch } = useContext(Store);
  const { userInfo } = state;

  const [wishlist, setWishlist] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [removing, setRemoving] = useState(null); // productId being removed

  const authHeader = useMemo(
    () => ({ headers: { Authorization: `Bearer ${userInfo?.token}` } }),
    [userInfo?.token]
  );

  useEffect(() => {
    const fetchWishlist = async () => {
      try {
        const { data } = await axios.get('/api/users/wishlist', authHeader);
        setWishlist(data);
        // Sync IDs into global store so heart icons stay accurate
        dispatch({ type: 'WISHLIST_SYNC', payload: data.map(p => p._id) });
      } catch (err) {
        setError('Failed to load wishlist.');
      } finally { setLoading(false); }
    };
    if (userInfo) fetchWishlist();
  }, [userInfo, authHeader, dispatch]);

  const removeFromWishlist = async (productId) => {
    setRemoving(productId);
    try {
      await axios.post(`/api/users/wishlist/${productId}`, {}, authHeader);
      setWishlist(prev => prev.filter(p => p._id !== productId));
      dispatch({ type: 'WISHLIST_TOGGLE', payload: productId });
    } catch (err) {
      setError('Failed to remove item.');
    } finally { setRemoving(null); }
  };

  const addToCart = (product) => {
    dispatch({ type: 'CART_ADD_ITEM', payload: { ...product, qty: 1 } });
    navigate('/cart');
  };

  if (loading) return (
    <div className="loading-spinner"><div className="spinner-ring"></div><span>Loading wishlist…</span></div>
  );

  return (
    <>
      <Helmet>
        <title>My Wishlist — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: "'Oswald', sans-serif", fontWeight: 700, fontSize: '2rem', color: 'var(--navy)', marginBottom: 4 }}>
            ❤️ My Wishlist
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
            {wishlist.length} saved item{wishlist.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Link to="/products" style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.9rem' }}>
          ← Continue Shopping
        </Link>
      </div>

      {error && <div className="alert alert-danger mb-3" style={{ borderRadius: 10 }}>⚠️ {error}</div>}

      {wishlist.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '5rem 2rem' }}>
          <div style={{ fontSize: '4rem', marginBottom: 16 }}>💔</div>
          <h3 style={{ fontFamily: "'Oswald', sans-serif", color: 'var(--navy)', marginBottom: 8 }}>
            Your Wishlist is Empty
          </h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
            Browse our products and tap the ❤️ to save items for later.
          </p>
          <Link to="/products">
            <button className="admin-btn-create" style={{ padding: '12px 32px' }}>
              Browse Products
            </button>
          </Link>
        </div>
      ) : (
        <Row>
          {wishlist.map((product) => (
            <Col key={product._id} sm={12} md={6} lg={4} xl={3} className="mb-4">
              <div style={{
                background: '#fff',
                borderRadius: 16,
                border: '1px solid var(--border)',
                overflow: 'hidden',
                boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
                transition: 'transform 0.2s, box-shadow 0.2s',
                display: 'flex',
                flexDirection: 'column',
              }}>
                {/* Image */}
                <div style={{ position: 'relative' }}>
                  <Link to={`/product/${product._id}`}>
                    <img
                      src={product.image || FALLBACK}
                      alt={product.name}
                      crossOrigin="anonymous"
                      referrerPolicy="no-referrer"
                      onError={(e) => { e.target.src = FALLBACK; }}
                      style={{ width: '100%', height: 200, objectFit: 'cover' }}
                    />
                  </Link>
                  {/* Remove from wishlist */}
                  <button
                    onClick={() => removeFromWishlist(product._id)}
                    disabled={removing === product._id}
                    title="Remove from wishlist"
                    style={{
                      position: 'absolute', top: 10, right: 10,
                      background: '#fff', border: 'none',
                      borderRadius: '50%', width: 36, height: 36,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                      fontSize: '1.1rem', transition: 'transform 0.2s',
                    }}
                  >
                    {removing === product._id ? '…' : '❤️'}
                  </button>
                  {/* Stock badge */}
                  {product.countInStock === 0 && (
                    <div style={{
                      position: 'absolute', bottom: 10, left: 10,
                      background: '#dc2626', color: '#fff',
                      borderRadius: 6, padding: '3px 10px',
                      fontSize: '0.75rem', fontWeight: 700,
                    }}>
                      Out of Stock
                    </div>
                  )}
                </div>

                {/* Info */}
                <div style={{ padding: '1rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  {product.category && (
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--primary)', marginBottom: 4 }}>
                      {product.category}
                    </div>
                  )}
                  <Link to={`/product/${product._id}`} style={{ textDecoration: 'none' }}>
                    <div style={{ fontFamily: "'Oswald', sans-serif", fontWeight: 600, fontSize: '1rem', color: 'var(--navy)', marginBottom: 8, lineHeight: 1.3 }}>
                      {product.name}
                    </div>
                  </Link>
                  <div style={{ fontFamily: "'Oswald', sans-serif", fontWeight: 700, fontSize: '1.2rem', color: 'var(--primary)', marginBottom: 12 }}>
                    PKR {product.price?.toFixed(2)}
                  </div>

                  <div style={{ marginTop: 'auto', display: 'flex', gap: 8 }}>
                    <button
                      onClick={() => addToCart(product)}
                      disabled={product.countInStock === 0}
                      style={{
                        flex: 1, padding: '10px', borderRadius: 10, border: 'none',
                        background: product.countInStock === 0 ? 'var(--border)' : 'var(--primary)',
                        color: product.countInStock === 0 ? 'var(--text-muted)' : '#fff',
                        fontFamily: "'Oswald', sans-serif", fontWeight: 600,
                        fontSize: '0.85rem', letterSpacing: '0.06em',
                        cursor: product.countInStock === 0 ? 'not-allowed' : 'pointer',
                        transition: 'background 0.2s',
                      }}
                    >
                      {product.countInStock === 0 ? 'Out of Stock' : '🛒 Add to Cart'}
                    </button>
                    <button
                      onClick={() => removeFromWishlist(product._id)}
                      title="Remove"
                      style={{
                        padding: '10px 14px', borderRadius: 10,
                        border: '2px solid #fee2e2', background: '#fff',
                        color: '#dc2626', cursor: 'pointer', fontWeight: 700,
                        fontSize: '0.85rem', transition: 'all 0.2s',
                      }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              </div>
            </Col>
          ))}
        </Row>
      )}
    </>
  );
}
