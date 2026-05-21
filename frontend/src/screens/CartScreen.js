import React, { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Row, Col, Button, Form } from 'react-bootstrap';
import { Store } from '../Store';
import { Helmet } from 'react-helmet-async';

const FALLBACK = 'https://placehold.co/90x90/1e293b/ffffff?text=Item';

export default function CartScreen() {
  const navigate = useNavigate();
  const { state, dispatch } = useContext(Store);
  const { cart: { cartItems } } = state;

  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState('');

  const updateQty = (item, newQty) => {
    dispatch({ type: 'CART_ADD_ITEM', payload: { ...item, qty: newQty } });
  };

  const removeItem = (item) => {
    dispatch({ type: 'CART_REMOVE_ITEM', payload: item });
  };

  const applyPromo = () => {
    if (promoCode.toUpperCase() === 'SPORTS10') {
      setPromoApplied(true);
      setPromoError('');
    } else {
      setPromoError('Invalid promo code.');
      setPromoApplied(false);
    }
  };

  const subtotal     = cartItems.reduce((a, c) => a + c.qty * c.price, 0);
  const discount     = promoApplied ? subtotal * 0.1 : 0;
  const shipping     = subtotal > 100 ? 0 : cartItems.length > 0 ? 9.99 : 0;
  const tax          = (subtotal - discount) * 0.15;
  const total        = subtotal - discount + shipping + tax;
  const totalItems   = cartItems.reduce((a, c) => a + c.qty, 0);

  return (
    <>
      <Helmet>
        <title>Shopping Cart — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <Row>
        <Col lg={8} className="mb-4">
          <div className="cart-header">
            <h1 className="cart-title">Shopping Cart</h1>
            {cartItems.length > 0 && (
              <span className="cart-item-count">{totalItems} item{totalItems !== 1 ? 's' : ''}</span>
            )}
          </div>

          {cartItems.length === 0 ? (
            <div className="cart-empty">
              <div className="cart-empty-icon">🛒</div>
              <h3>Your Cart is Empty</h3>
              <p>Looks like you haven't added any items yet.</p>
              <Link to="/">
                <Button className="btn-add-cart" style={{ minWidth: 200 }}>
                  Browse Products
                </Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="cart-items-wrapper">
                {cartItems.map((item) => (
                  <div key={item._id} className="cart-item-row">
                    {/* Image */}
                    <img
                      src={item.image || FALLBACK}
                      alt={item.name}
                      className="cart-item-img"
                      crossOrigin="anonymous"
                      referrerPolicy="no-referrer"
                      onError={(e) => { e.target.src = FALLBACK; }}
                    />

                    {/* Details */}
                    <div className="cart-item-details">
                      {item.category && (
                        <div className="cart-item-category">{item.category}</div>
                      )}
                      <Link to={`/product/${item._id}`}>
                        <div className="cart-item-name">{item.name}</div>
                      </Link>
                      <div className="cart-item-price-unit">PKR {item.price.toFixed(2)} each</div>
                    </div>

                    {/* Qty control */}
                    <div className="cart-item-qty-wrap">
                      <span className="cart-qty-label">Qty</span>
                      <div className="cart-qty-ctrl">
                        <button
                          className="cart-qty-btn"
                          onClick={() => updateQty(item, item.qty - 1)}
                          disabled={item.qty <= 1}
                        >−</button>
                        <div className="cart-qty-num">{item.qty}</div>
                        <button
                          className="cart-qty-btn"
                          onClick={() => updateQty(item, item.qty + 1)}
                          disabled={item.qty >= item.countInStock}
                        >+</button>
                      </div>
                    </div>

                    {/* Line total */}
                    <div className="cart-item-total">
                      PKR {(item.qty * item.price).toFixed(2)}
                    </div>

                    {/* Remove */}
                    <button
                      className="cart-remove-btn"
                      onClick={() => removeItem(item)}
                      title="Remove item"
                    >✕</button>
                  </div>
                ))}
              </div>

              <div className="continue-shopping mt-3">
                <Link to="/">← Continue Shopping</Link>
              </div>
            </>
          )}
        </Col>

        {/* Summary */}
        <Col lg={4}>
          <div className="cart-summary-panel">
            <div className="cart-summary-head">Order Summary</div>
            <div className="cart-summary-body">

              {/* Promo code */}
              <div className="promo-section">
                <div className="promo-label">Promo Code</div>
                <div className="promo-input-row">
                  <Form.Control
                    className="promo-input"
                    placeholder="Enter code"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                  />
                  <Button className="btn-primary promo-btn" onClick={applyPromo}>Apply</Button>
                </div>
                {promoApplied && (
                  <div style={{ color: 'var(--success)', fontSize: '0.8rem', fontWeight: 700, marginTop: 6 }}>
                    ✓ Code applied! 10% off
                  </div>
                )}
                {promoError && (
                  <div style={{ color: '#dc2626', fontSize: '0.8rem', fontWeight: 600, marginTop: 6 }}>
                    {promoError}
                  </div>
                )}
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  Try: <strong>SPORTS10</strong>
                </div>
              </div>

              <hr style={{ margin: '1rem 0', borderColor: 'var(--border)' }} />

              <div className="summary-line">
                <span>Subtotal ({totalItems} item{totalItems !== 1 ? 's' : ''})</span>
                <span>PKR {subtotal.toFixed(2)}</span>
              </div>
              {promoApplied && (
                <div className="summary-line" style={{ color: 'var(--success)' }}>
                  <span>Discount (10%)</span>
                  <span>−PKR {discount.toFixed(2)}</span>
                </div>
              )}
              <div className="summary-line">
                <span>Shipping</span>
                <span className={shipping === 0 ? 'free' : ''}>
                  {shipping === 0 ? (cartItems.length > 0 ? 'FREE' : '—') : `PKR ${shipping.toFixed(2)}`}
                </span>
              </div>
              {subtotal > 0 && subtotal <= 100 && (
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                  Add PKR {(100 - subtotal).toFixed(2)} more for free shipping!
                </div>
              )}
              <div className="summary-line">
                <span>Tax (15%)</span>
                <span>PKR {tax.toFixed(2)}</span>
              </div>
              <div className="summary-line total">
                <span>Total</span>
                <span>PKR {total.toFixed(2)}</span>
              </div>

              <Button
                className="btn-checkout"
                disabled={cartItems.length === 0}
                onClick={() => navigate('/signin?redirect=/shipping')}
              >
                Proceed to Checkout →
              </Button>

              <div className="secure-badge">
                🔒 Secure & Encrypted Checkout
              </div>

              {/* Accepted payments */}
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                {['💳 Visa', '💳 Mastercard', '🅿️ PayPal', '💰 Stripe'].map(p => (
                  <span key={p} style={{ fontSize: '0.72rem', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 6, padding: '3px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>{p}</span>
                ))}
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </>
  );
}