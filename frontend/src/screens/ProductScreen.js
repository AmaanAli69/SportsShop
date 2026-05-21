import React, { useEffect, useState, useContext } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Row, Col, Button } from 'react-bootstrap';
import { Store } from '../Store';

const SITE_URL = 'https://www.sportsshop.com';
const FALLBACK  = 'https://placehold.co/600x500/1e293b/ffffff?text=SportsShop';

const SPECS_MAP = {
  Cricket:    [['Sport','Cricket'],['Material','English Willow / Leather'],['Grade','Professional'],['Usage','Match & Training'],['Warranty','6 months']],
  Football:   [['Sport','Football'],['Material','Polyurethane / Leather'],['Size','Size 5'],['Certification','FIFA Approved'],['Warranty','6 months']],
  Tennis:     [['Sport','Tennis'],['Frame','Graphite Composite'],['Head Size','95–100 sq. in.'],['Weight','295–354g'],['Warranty','1 year']],
  Basketball: [['Sport','Basketball'],['Material','Full-Grain Leather'],['Size','Size 7'],['Court','Indoor / Outdoor'],['Warranty','6 months']],
  Badminton:  [['Sport','Badminton'],['Frame','High-Modulus Graphite'],['Balance','Head Heavy'],['Weight','4U (80–84g)'],['Warranty','1 year']],
  Running:    [['Sport','Running'],['Upper','Engineered Mesh'],['Sole','Rubber Outsole'],['Drop','10mm'],['Warranty','1 year']],
  Swimming:   [['Sport','Swimming'],['Material','Polyurethane / Nylon'],['Certification','FINA Approved'],['UV Protection','Yes'],['Warranty','6 months']],
  Golf:       [['Sport','Golf'],['Loft','Adjustable 9°–12°'],['Shaft','Stiff / Regular'],['Material','Titanium / Carbon'],['Warranty','2 years']],
};

const HIGHLIGHTS_MAP = {
  Cricket:    ['Premium grade willow construction','Competition-ready weight and balance','Extended grip life','Anti-scuff protection included'],
  Football:   ['FIFA Quality Pro certified','Thermally bonded seamless panels','Optimal air retention','All-weather performance'],
  Tennis:     ['Vibration dampening frame technology','Extended string life','Aerodynamic beam design','Sweat-absorbent grip'],
  Basketball: ['Break-in leather improves with use','Deep pebble channel alignment','Consistent bounce retention','Approved for league play'],
  Badminton:  ['Lightning-fast swing response','Exceptional smash power transfer','Frame flex resistance technology','Comfortable T-joint design'],
  Running:    ['Responsive cushioning system','Breathable mesh upper','Durable rubber outsole','Ortholite sockliner'],
  Swimming:   ['Competition-grade performance','Chlorine-resistant material','Minimal water drag design','UV400 sun protection'],
  Golf:       ['Precision face milling','Optimized center of gravity','Consistent ball flight','Premium head cover included'],
};

const MOCK_REVIEWS = [
  { name: 'Ahmed K.', rating: 5, date: 'Feb 2025', text: 'Absolutely fantastic quality. Exactly as described and arrived well packaged. Very happy with this purchase.' },
  { name: 'Sarah M.', rating: 4, date: 'Jan 2025', text: 'Great product for the price. Performs well and looks premium. Would definitely recommend to fellow athletes.' },
  { name: 'James T.', rating: 5, date: 'Dec 2024', text: 'Top-notch quality. Been using it for 3 months and it holds up perfectly. Fast delivery too!' },
];

function Stars({ count = 5 }) {
  return (
    <div className="stars">
      {[1,2,3,4,5].map(i => (
        <span key={i} style={{ color: i <= count ? '#f59e0b' : '#d1d5db' }}>★</span>
      ))}
    </div>
  );
}

export default function ProductScreen() {
  const { id: productId } = useParams();
  const navigate = useNavigate();

  const [product,   setProduct]   = useState({});
  const [qty,       setQty]       = useState(1);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [activeTab, setActiveTab] = useState('description');
  const [added,     setAdded]     = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  const { state, dispatch } = useContext(Store);
  const { userInfo, wishlistIds } = state;
  const isWishlisted = wishlistIds?.includes(productId);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const { data } = await axios.get(`/api/products/${productId}`);
        setProduct(data);
      } catch (err) {
        setError(err.message);
      } finally { setLoading(false); }
    };
    fetchProduct();
  }, [productId]);

  const addToCartHandler = () => {
    dispatch({ type: 'CART_ADD_ITEM', payload: { ...product, qty } });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const buyNowHandler = () => {
    dispatch({ type: 'CART_ADD_ITEM', payload: { ...product, qty } });
    navigate('/cart');
  };

  const wishlistHandler = async () => {
    if (!userInfo) { navigate('/signin?redirect=/product/' + productId); return; }
    setWishlistLoading(true);
    try {
      await axios.post(`/api/users/wishlist/${productId}`, {}, {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      dispatch({ type: 'WISHLIST_TOGGLE', payload: productId });
    } catch (err) {
      console.error('Wishlist toggle failed:', err);
    } finally { setWishlistLoading(false); }
  };

  const specs      = SPECS_MAP[product.category]      || [['Category', product.category || 'Sports'], ['Price', `PKR ${product.price}`], ['In Stock', product.countInStock]];
  const highlights = HIGHLIGHTS_MAP[product.category] || ['Professional-grade quality','Built for performance','Durable materials','Great value'];
  const originalPrice = product.price ? (product.price * 1.2).toFixed(2) : null;
  const savings       = product.price ? (product.price * 0.2).toFixed(2)  : null;

  // ── Derived SEO values (fall back to product fields if admin left them blank) ──
  const seoTitle       = product.metaTitle       || `${product.name} — SportsShop`;
  const seoDescription = product.metaDescription || product.description || '';
  const seoKeywords    = product.metaKeywords    || '';

  // Prefer the clean slug URL for canonical/OG/JSON-LD so that even a visitor
  // who lands on the legacy ObjectId URL (/product/69b31…) tells Google the
  // authoritative URL is the slug one — preventing duplicate-content issues.
  const canonicalUrl   = product.slug
    ? `${SITE_URL}/product/${product.slug}`
    : `${SITE_URL}/product/${productId}`;

  const productImage   = product.image || FALLBACK;

  // Descriptive image alt: "<Name> – <Category> Sports Equipment | SportsShop"
  // Much more informative for Google Image Search than just the product name.
  const productImgAlt  = product.category
    ? `${product.name} – ${product.category} Sports Equipment | SportsShop`
    : `${product.name} | SportsShop`;

  // ── JSON-LD Structured Data (Product schema) ──────────────────────────────
  const structuredData = product._id ? {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    description: product.description || '',
    image: productImage,
    sku: product._id,
    brand: {
      '@type': 'Brand',
      name: 'SportsShop',
    },
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'PKR',
      price: product.price,
      priceValidUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      availability: product.countInStock > 0
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: 'SportsShop',
        url: SITE_URL,
      },
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.2',
      reviewCount: String(MOCK_REVIEWS.length),
      bestRating: '5',
      worstRating: '1',
    },
    review: MOCK_REVIEWS.map(r => ({
      '@type': 'Review',
      reviewRating: {
        '@type': 'Rating',
        ratingValue: String(r.rating),
        bestRating: '5',
      },
      author: { '@type': 'Person', name: r.name },
      datePublished: r.date,
      reviewBody: r.text,
    })),
  } : null;

  // ── Breadcrumb JSON-LD ────────────────────────────────────────────────────
  const breadcrumbData = product._id ? {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home',     item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: product.category || 'Products', item: `${SITE_URL}/products` },
      { '@type': 'ListItem', position: 3, name: product.name, item: canonicalUrl },
    ],
  } : null;

  if (loading) return (
    <div className="loading-spinner"><div className="spinner-ring"></div><span>Loading product…</span></div>
  );
  if (error) return <div className="alert alert-danger m-3">⚠️ {error}</div>;

  return (
    <div>
      <Helmet>
        {/* ── Primary SEO ─────────────────────────────────────── */}
        <title>{seoTitle}</title>
        <meta name="description" content={seoDescription} />
        {seoKeywords && <meta name="keywords" content={seoKeywords} />}
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href={canonicalUrl} />

        {/* ── Open Graph ──────────────────────────────────────── */}
        <meta property="og:type"        content="product" />
        <meta property="og:site_name"   content="SportsShop" />
        <meta property="og:title"       content={seoTitle} />
        <meta property="og:description" content={seoDescription} />
        <meta property="og:url"         content={canonicalUrl} />
        <meta property="og:image"       content={productImage} />
        <meta property="og:image:alt"   content={productImgAlt} />
        <meta property="product:price:amount"   content={String(product.price)} />
        <meta property="product:price:currency" content="PKR" />

        {/* ── Twitter Card ────────────────────────────────────── */}
        <meta name="twitter:card"        content="summary_large_image" />
        <meta name="twitter:site"        content="@SportsShopPK" />
        <meta name="twitter:title"       content={seoTitle} />
        <meta name="twitter:description" content={seoDescription} />
        <meta name="twitter:image"       content={productImage} />
        <meta name="twitter:image:alt"   content={productImgAlt} />

        {/* ── JSON-LD Structured Data ──────────────────────────── */}
        {structuredData && (
          <script type="application/ld+json">
            {JSON.stringify(structuredData)}
          </script>
        )}
        {breadcrumbData && (
          <script type="application/ld+json">
            {JSON.stringify(breadcrumbData)}
          </script>
        )}
      </Helmet>

      {/* Breadcrumb */}
      <div className="breadcrumb-nav mb-3">
        <Link to="/">Home</Link>
        <span className="sep">›</span>
        <Link to="/products">{product.category || 'Products'}</Link>
        <span className="sep">›</span>
        <span className="current">{product.name}</span>
      </div>

      {/* Main product panel */}
      <div className="product-page-wrapper">
        <Row>
          {/* Image */}
          <Col md={5} className="mb-4 mb-md-0">
            <div className="product-gallery">
              <div className="img-zoom-wrapper">
                <div className="product-badge-overlay">
                  <span className="badge-new">New Arrival</span>
                  {product.countInStock > 0 && (
                    <span className="badge-free-ship">Free Ship PKR 5000+</span>
                  )}
                </div>
                <img
                  src={product.image || FALLBACK}
                  alt={productImgAlt}
                  className="product-main-img"
                  // loading="eager" is the browser default but we declare it
                  // explicitly: this is the Largest Contentful Paint element,
                  // so it must never be lazy-loaded.
                  loading="eager"
                  crossOrigin="anonymous"
                  referrerPolicy="no-referrer"
                  onError={(e) => { e.target.src = FALLBACK; }}
                />
              </div>
            </div>
          </Col>

          {/* Info */}
          <Col md={7}>
            <div className="product-info-panel">
              {product.category && (
                <div className="product-page-category">🏆 {product.category}</div>
              )}

              <h1 className="product-page-title">{product.name}</h1>

              <div className="rating-row">
                <Stars count={4} />
                <span className="rating-count">4.2</span>
                <span className="reviews-link">({MOCK_REVIEWS.length} reviews)</span>
                <span style={{ color: '#d1d5db' }}>|</span>
                <span style={{ fontSize: '0.82rem', color: '#16a34a', fontWeight: 600 }}>✓ Verified Product</span>
              </div>

              {/* Price */}
              <div className="price-block">
                <div>
                  <div className="price-main">PKR {product.price?.toFixed(2)}</div>
                  <div className="d-flex align-items-center gap-2 mt-1">
                    <span className="price-original">PKR {originalPrice}</span>
                    <span className="price-saving">Save PKR {savings}</span>
                  </div>
                </div>
              </div>

              {/* Stock */}
              <div className="stock-row">
                <div className={`stock-dot ${product.countInStock > 0 ? 'green' : 'red'}`}></div>
                <span className={`stock-text ${product.countInStock > 0 ? 'green' : 'red'}`}>
                  {product.countInStock > 0 ? 'In Stock' : 'Out of Stock'}
                </span>
                {product.countInStock > 0 && product.countInStock <= 10 && (
                  <span className="stock-count">Only {product.countInStock} left!</span>
                )}
              </div>

              {/* Highlights */}
              <ul className="highlights-list">
                {highlights.map((h, i) => <li key={i}>{h}</li>)}
              </ul>

              {/* Qty */}
              {product.countInStock > 0 && (
                <>
                  <div className="qty-label">Quantity</div>
                  <div className="qty-selector">
                    <button className="qty-btn" onClick={() => setQty(q => Math.max(1, q - 1))} disabled={qty <= 1}>−</button>
                    <div className="qty-display">{qty}</div>
                    <button className="qty-btn" onClick={() => setQty(q => Math.min(product.countInStock, q + 1))} disabled={qty >= product.countInStock}>+</button>
                  </div>
                </>
              )}

              {/* Action buttons */}
              <div className="action-buttons">
                <Button className="btn-add-cart" onClick={addToCartHandler} disabled={product.countInStock === 0}>
                  {added ? '✓ Added to Cart!' : '🛒 Add to Cart'}
                </Button>
                <Button
                  variant="outline-primary"
                  style={{ flex: 1, minWidth: 120, borderRadius: 12, fontFamily: "'Oswald',sans-serif", fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', padding: '0.85rem 1rem', fontSize: '0.9rem' }}
                  onClick={buyNowHandler}
                  disabled={product.countInStock === 0}
                >
                  Buy Now
                </Button>
                <button
                  className={`btn-wishlist ${isWishlisted ? 'wishlisted' : ''}`}
                  onClick={wishlistHandler}
                  disabled={wishlistLoading}
                  title={userInfo ? (isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist') : 'Sign in to add to wishlist'}
                >
                  {wishlistLoading ? '…' : isWishlisted ? '❤️' : '🤍'}
                </button>
              </div>

              {!userInfo && (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 8 }}>
                  <Link to={`/signin?redirect=/product/${productId}`} style={{ color: 'var(--primary)', fontWeight: 600 }}>
                    Sign in
                  </Link>{' '}to save items to your wishlist.
                </div>
              )}

              {/* Delivery info */}
              <div className="delivery-info">
                {[
                  { icon: '🚚', title: 'Free Delivery',   sub: 'On orders over PKR 5000. Delivered in 3–5 business days.' },
                  { icon: '↩️', title: '30-Day Returns',  sub: 'Easy returns on all unused items in original packaging.' },
                  { icon: '🔒', title: 'Secure Checkout', sub: 'SSL encrypted. 100% secure payments.' },
                  { icon: '✅', title: '100% Genuine',    sub: 'All products are authentic and quality-checked.' },
                ].map(({ icon, title, sub }) => (
                  <div key={title} className="delivery-row">
                    <span className="delivery-icon">{icon}</span>
                    <div>
                      <div className="delivery-title">{title}</div>
                      <div className="delivery-sub">{sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Col>
        </Row>
      </div>

      {/* Tabs */}
      <div className="product-tabs-wrapper">
        <div className="product-tabs-nav">
          {['description', 'specifications', 'reviews'].map(tab => (
            <button
              key={tab}
              className={`product-tab-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              {tab === 'reviews' && ` (${MOCK_REVIEWS.length})`}
            </button>
          ))}
        </div>

        <div className="product-tab-panel">
          {activeTab === 'description' && (
            <div>
              <p className="description-text">{product.description}</p>
              <div style={{ marginTop: '1.5rem', padding: '1.2rem', background: '#f8fafc', borderRadius: 10, borderLeft: '4px solid var(--primary)' }}>
                <strong style={{ fontFamily: "'Oswald',sans-serif", textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '0.85rem', color: 'var(--navy)' }}>
                  Pro Tip:
                </strong>
                <span style={{ fontSize: '0.9rem', color: '#374151', marginLeft: 8 }}>
                  This product is recommended for intermediate to advanced athletes seeking professional-grade performance.
                </span>
              </div>
            </div>
          )}

          {activeTab === 'specifications' && (
            <table className="spec-table">
              <tbody>
                {specs.map(([k, v], i) => <tr key={i}><td>{k}</td><td>{v}</td></tr>)}
                <tr><td>Price</td><td>PKR {product.price?.toFixed(2)}</td></tr>
                <tr><td>In Stock</td><td>{product.countInStock} units</td></tr>
              </tbody>
            </table>
          )}

          {activeTab === 'reviews' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', marginBottom: '1.5rem', padding: '1.2rem', background: 'var(--surface-2)', borderRadius: 10, flexWrap: 'wrap' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: "'Oswald',sans-serif", fontSize: '3rem', fontWeight: 700, color: 'var(--navy)', lineHeight: 1 }}>4.2</div>
                  <Stars count={4} />
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>Based on {MOCK_REVIEWS.length} reviews</div>
                </div>
                <div style={{ flex: 1, minWidth: 200 }}>
                  {[5,4,3,2,1].map(s => (
                    <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', width: 14 }}>{s}</span>
                      <span style={{ color: '#f59e0b', fontSize: '0.8rem' }}>★</span>
                      <div style={{ flex: 1, height: 6, background: 'var(--border)', borderRadius: 10, overflow: 'hidden' }}>
                        <div style={{ height: '100%', background: '#f59e0b', borderRadius: 10, width: s === 5 ? '60%' : s === 4 ? '30%' : '10%' }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {MOCK_REVIEWS.map((r, i) => (
                <div key={i} className="review-card">
                  <div className="review-header">
                    <div className="reviewer-avatar">{r.name[0]}</div>
                    <div>
                      <div className="reviewer-name">{r.name}</div>
                      <div className="review-date">{r.date}</div>
                    </div>
                    <div style={{ marginLeft: 'auto' }}><Stars count={r.rating} /></div>
                  </div>
                  <p className="review-body">{r.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
