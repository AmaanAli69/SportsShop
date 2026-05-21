import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Store } from '../Store';

const SITE_URL = 'https://www.sportsshop.com';

const SPORTS = [
  { icon: '🏏', name: 'Cricket' },
  { icon: '⚽', name: 'Football' },
  { icon: '🎾', name: 'Tennis' },
  { icon: '🏀', name: 'Basketball' },
  { icon: '🏸', name: 'Badminton' },
  { icon: '🏊', name: 'Swimming' },
  { icon: '🏃', name: 'Running' },
  { icon: '⛳', name: 'Golf' },
];

// JSON-LD: WebSite with SearchAction for Google Sitelinks Search Box
const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'SportsShop',
  url: SITE_URL,
  description: "Pakistan's premier online sports equipment store.",
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE_URL}/products?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
};

// JSON-LD: Organization
const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'SportsShop',
  url: SITE_URL,
  logo: `${SITE_URL}/logo192.png`,
  description: "Pakistan's premier online sports equipment store offering cricket, football, tennis, basketball and more.",
  sameAs: [
    'https://www.facebook.com/SportsShopPK',
    'https://twitter.com/SportsShopPK',
    'https://www.instagram.com/SportsShopPK',
  ],
};

export default function LandingScreen() {
  const { state } = useContext(Store);
  const navigate  = useNavigate();

  if (state.userInfo) {
    navigate('/products', { replace: true });
    return null;
  }

  return (
    <>
      <Helmet>
        {/* ── Primary SEO ─────────────────────────────────────── */}
        <title>SportsShop — Pakistan's Premier Sports Equipment Store</title>
        <meta name="description"
          content="SportsShop is Pakistan's premier online destination for professional-grade sports equipment. Cricket, football, tennis, basketball, badminton, running, swimming and golf gear. Free delivery on PKR 5000+." />
        <meta name="keywords"
          content="sports shop pakistan, cricket gear, football equipment, tennis racket, basketball shoes, badminton racket, running shoes, golf clubs, buy sports equipment online pakistan" />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href={SITE_URL} />

        {/* ── Open Graph ──────────────────────────────────────── */}
        <meta property="og:type"        content="website" />
        <meta property="og:site_name"   content="SportsShop" />
        <meta property="og:title"       content="SportsShop — Pakistan's Premier Sports Equipment Store" />
        <meta property="og:description" content="Professional-grade sports gear for cricket, football, tennis, basketball and more. Free delivery on PKR 5000+." />
        <meta property="og:url"         content={SITE_URL} />
        <meta property="og:image"       content={`${SITE_URL}/og-image.jpg`} />
        <meta property="og:image:width"  content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:locale"      content="en_PK" />

        {/* ── Twitter Card ────────────────────────────────────── */}
        <meta name="twitter:card"        content="summary_large_image" />
        <meta name="twitter:site"        content="@SportsShopPK" />
        <meta name="twitter:title"       content="SportsShop — Pakistan's Premier Sports Equipment Store" />
        <meta name="twitter:description" content="Professional sports gear for every athlete. Cricket, football, tennis, basketball and more. Free delivery PKR 5000+." />
        <meta name="twitter:image"       content={`${SITE_URL}/og-image.jpg`} />

        {/* ── JSON-LD ──────────────────────────────────────────── */}
        <script type="application/ld+json">
          {JSON.stringify(websiteSchema)}
        </script>
        <script type="application/ld+json">
          {JSON.stringify(organizationSchema)}
        </script>
      </Helmet>

      {/* ── Hero ── */}
      <div className="landing-hero">
        <div className="landing-hero-content">
          <div className="landing-eyebrow">🏆 Premium Sports Equipment</div>
          <h1 className="landing-title">
            Play Harder.<br />
            <span className="landing-title-accent">Shop Smarter.</span>
          </h1>
          <p className="landing-subtitle">
            The one-stop destination for professional-grade sports gear —
            cricket, football, tennis, basketball, and more.
          </p>
          <div className="landing-cta-row">
            <Link to="/register" className="btn landing-btn-primary">
              Create Free Account →
            </Link>
            <Link to="/signin" className="btn landing-btn-primary">
              Sign In
            </Link>
          </div>
          <p className="landing-note">
            Already a member? <Link to="/signin">Sign in to shop</Link>
          </p>
        </div>
        <div className="landing-hero-visual">
          <div className="landing-sport-grid">
            {SPORTS.map((s) => (
              <div key={s.name} className="landing-sport-chip">
                <span>{s.icon}</span>
                <span>{s.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Features ── */}
      <div className="landing-features">
        {[
          { icon: '✅', title: '100% Genuine', desc: 'All products are authentic and quality-verified.' },
          { icon: '🚚', title: 'Fast Delivery', desc: 'Free shipping on orders over PKR 5000.' },
          { icon: '↩️', title: '30-Day Returns', desc: 'Easy hassle-free return policy.' },
          { icon: '🔒', title: 'Secure Payments', desc: '256-bit SSL encrypted checkout.' },
        ].map((f) => (
          <div key={f.title} className="landing-feature-card">
            <div className="landing-feature-icon">{f.icon}</div>
            <div className="landing-feature-title">{f.title}</div>
            <div className="landing-feature-desc">{f.desc}</div>
          </div>
        ))}
      </div>

      {/* ── Auth Cards ── */}
      <div className="landing-auth-section">
        <div className="landing-auth-card landing-auth-register">
          <div className="landing-auth-icon">👤</div>
          <h3>New Customer?</h3>
          <p>Create your account to start browsing thousands of sports products and place your first order.</p>
          <Link to="/register" className="btn landing-btn-primary" style={{ width: '100%' }}>
            Register Now
          </Link>
        </div>
        <div className="landing-auth-card landing-auth-signin">
          <div className="landing-auth-icon">🔑</div>
          <h3>Returning Customer?</h3>
          <p>Welcome back! Sign in to access your cart, order history, and exclusive member offers.</p>
          <Link to="/signin" className="btn landing-btn-primary" style={{ width: '100%' }}>
            Sign In
          </Link>
        </div>
      </div>
    </>
  );
}
