import React from 'react';
import { Card, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';

const FALLBACK =
  'https://placehold.co/500x500/1e293b/ffffff?text=SportsShop';

export default function Product({ product }) {
  // Prefer the SEO-friendly slug URL; fall back to MongoDB ObjectId so cards
  // keep working even for legacy products that have no slug yet.
  const productUrl = `/product/${product.slug || product._id}`;

  // Descriptive alt text: "<Name> – <Category> | SportsShop"
  // Helps image-search crawlers understand what's in the photo.
  const imgAlt = product.category
    ? `${product.name} – ${product.category} | SportsShop`
    : `${product.name} | SportsShop`;

  return (
    <Card className="product-card">
      <Link to={productUrl}>
        <div className="card-img-wrapper">
          <Card.Img
            src={product.image || FALLBACK}
            variant="top"
            alt={imgAlt}
            className="card-img-top"
            // loading="lazy" defers off-screen card images; the browser's
            // native lazy-loading is zero-JS and has no performance cost.
            loading="lazy"
            crossOrigin="anonymous"
            referrerPolicy="no-referrer"
            onError={(e) => { e.target.src = FALLBACK; }}
          />
          <div className="img-overlay">
            <Button size="sm" className="quick-view-btn">Quick View</Button>
          </div>
        </div>
      </Link>
      <Card.Body>
        {product.category && (
          <span className="product-category-badge">{product.category}</span>
        )}
        <Link to={productUrl}>
          <Card.Title as="div" className="product-name">
            {product.name}
          </Card.Title>
        </Link>
        <div className="d-flex align-items-center">
          <Card.Text className="product-price mb-0">
            PKR {product.price.toFixed(2)}
          </Card.Text>
          <span className={`product-stock-badge ${product.countInStock > 0 ? 'in-stock' : 'out-stock'}`}>
            {product.countInStock > 0 ? 'In Stock' : 'Out of Stock'}
          </span>
        </div>
      </Card.Body>
    </Card>
  );
}
