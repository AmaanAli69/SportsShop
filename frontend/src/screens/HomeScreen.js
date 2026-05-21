import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { Row, Col, Button } from 'react-bootstrap';
import Product from '../components/Product';

const SITE_URL   = 'https://www.sportsshop.com';
const CATEGORIES = ['All', 'Cricket', 'Football', 'Tennis', 'Basketball', 'Badminton', 'Running', 'Swimming', 'Golf'];

// JSON-LD: ItemList — helps Google show product listings in rich results
function buildItemListSchema(products) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'SportsShop — All Products',
    url: `${SITE_URL}/products`,
    numberOfItems: products.length,
    itemListElement: products.slice(0, 20).map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      // Prefer slug URL so structured data matches the canonical URL
      url: `${SITE_URL}/product/${p.slug || p._id}`,
      name: p.name,
    })),
  };
}

// JSON-LD: Store / LocalBusiness
const storeSchema = {
  '@context': 'https://schema.org',
  '@type': 'Store',
  name: 'SportsShop',
  url: SITE_URL,
  description: "Pakistan's premier online sports equipment store.",
  telephone: '+92-XXX-XXXXXXX',
  address: {
    '@type': 'PostalAddress',
    addressCountry: 'PK',
  },
  priceRange: 'PKR 10 – PKR 50000',
  currenciesAccepted: 'PKR',
  paymentAccepted: 'Cash, Credit Card',
};

export default function HomeScreen() {
  const [products,        setProducts]        = useState([]);
  const [loading,         setLoading]         = useState(true);
  const [error,           setError]           = useState('');
  const [activeCategory,  setActiveCategory]  = useState('All');

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const { data } = await axios.get('/api/products');
        setProducts(data);
        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const filtered =
    activeCategory === 'All'
      ? products
      : products.filter((p) => p.category === activeCategory);

  const scrollToProducts = () => {
    document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Build category-specific SEO values
  const isFiltered = activeCategory !== 'All';
  const pageTitle  = isFiltered
    ? `${activeCategory} Equipment — SportsShop`
    : 'Shop Sports Equipment — SportsShop';
  const pageDesc   = isFiltered
    ? `Shop professional-grade ${activeCategory.toLowerCase()} equipment at SportsShop. Free delivery on PKR 5000+. Genuine products, easy returns.`
    : 'Browse top-quality sports equipment for cricket, football, tennis, basketball, badminton, running, swimming and golf. Free delivery on orders over PKR 5000.';
  const canonicalUrl = `${SITE_URL}/products`;

  return (
    <div>
      <Helmet>
        {/* ── Primary SEO ─────────────────────────────────────── */}
        <title>{pageTitle}</title>
        <meta name="description" content={pageDesc} />
        <meta name="keywords"    content={`sports equipment pakistan, ${activeCategory.toLowerCase()} gear, buy sports online, sportsshop`} />
        <meta name="robots"      content="index, follow" />
        <link rel="canonical"    href={canonicalUrl} />

        {/* ── Open Graph ──────────────────────────────────────── */}
        <meta property="og:type"        content="website" />
        <meta property="og:site_name"   content="SportsShop" />
        <meta property="og:title"       content={pageTitle} />
        <meta property="og:description" content={pageDesc} />
        <meta property="og:url"         content={canonicalUrl} />
        <meta property="og:image"       content={`${SITE_URL}/og-image.jpg`} />

        {/* ── Twitter Card ────────────────────────────────────── */}
        <meta name="twitter:card"        content="summary_large_image" />
        <meta name="twitter:site"        content="@SportsShopPK" />
        <meta name="twitter:title"       content={pageTitle} />
        <meta name="twitter:description" content={pageDesc} />
        <meta name="twitter:image"       content={`${SITE_URL}/og-image.jpg`} />

        {/* ── JSON-LD ──────────────────────────────────────────── */}
        <script type="application/ld+json">
          {JSON.stringify(storeSchema)}
        </script>
        {products.length > 0 && (
          <script type="application/ld+json">
            {JSON.stringify(buildItemListSchema(filtered))}
          </script>
        )}
      </Helmet>

      {/* ── Hero ── */}
      <div className="hero">
        <div className="hero-content">
          <h1>
            Your Game.<br />
            <span>Our Gear.</span>
          </h1>
          <p>
            Premium sports equipment for every athlete — from weekend warriors to professional champions.
          </p>
          <Button className="hero-btn" onClick={scrollToProducts}>
            Shop Now →
          </Button>
        </div>
        <div className="hero-stats">
          <div className="hero-stat">
            <span className="stat-num">18+</span>
            <span className="stat-label">Products</span>
          </div>
          <div className="hero-stat">
            <span className="stat-num">8</span>
            <span className="stat-label">Sports</span>
          </div>
          <div className="hero-stat">
            <span className="stat-num">100%</span>
            <span className="stat-label">Genuine</span>
          </div>
        </div>
      </div>

      {/* ── Products ── */}
      <div id="products-section">
        <h2 className="section-heading">Latest Products</h2>

        {/* Category Filter */}
        <div className="category-filters">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`category-pill ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="loading-spinner">
            <div className="spinner-ring"></div>
            <span>Loading products…</span>
          </div>
        ) : error ? (
          <div className="alert alert-danger" role="alert">
            ⚠️ {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-5 text-muted">
            No products found in this category.
          </div>
        ) : (
          <Row>
            {filtered.map((product) => (
              <Col key={product._id} sm={12} md={6} lg={4} xl={3} className="mb-4">
                <Product product={product} />
              </Col>
            ))}
          </Row>
        )}
      </div>
    </div>
  );
}
