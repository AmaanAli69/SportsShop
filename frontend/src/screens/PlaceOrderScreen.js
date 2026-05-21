import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Row, Col, Button } from 'react-bootstrap';
import axios from 'axios';
import { Store } from '../Store';
import { Helmet } from 'react-helmet-async';

function CheckoutSteps({ step }) {
  const steps = ['Cart', 'Shipping', 'Payment', 'Review'];
  return (
    <div className="checkout-progress">
      {steps.map((s, i) => (
        <React.Fragment key={s}>
          <div className={`cs-step ${i + 1 === step ? 'active' : i + 1 < step ? 'done' : ''}`}>
            <div className="cs-circle">{i + 1 < step ? '✓' : i + 1}</div>
            <div className="cs-label">{s}</div>
          </div>
          {i < steps.length - 1 && (
            <div className={`cs-line ${i + 1 < step ? 'done' : ''}`}></div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

const FALLBACK = 'https://placehold.co/56x56/1e293b/ffffff?text=Item';

export default function PlaceOrderScreen() {
  const navigate = useNavigate();
  const { state, dispatch } = useContext(Store);
  const { cart: { cartItems, shippingAddress, paymentMethod }, userInfo } = state;
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  const itemsPrice    = cartItems.reduce((a, c) => a + c.price * c.qty, 0);
  const shippingPrice = itemsPrice > 100 ? 0 : 9.99;
  const taxPrice      = 0.15 * itemsPrice;
  const totalPrice    = itemsPrice + shippingPrice + taxPrice;

  useEffect(() => {
    if (cartItems.length === 0) navigate('/');
  }, [cartItems, navigate]);

  const placeOrderHandler = async () => {
    setPlacing(true);
    setError('');
    try {
      const { data } = await axios.post(
        '/api/orders',
        { 
          orderItems: cartItems.map(item => ({ ...item, product: item._id })), 
          shippingAddress, 
          paymentMethod, 
          itemsPrice, 
          shippingPrice, 
          taxPrice, 
          totalPrice 
        },
        { headers: { Authorization: `Bearer ${userInfo.token}` } }
      );
      dispatch({ type: 'CART_CLEAR' });
      localStorage.removeItem('cartItems');
      navigate(`/order/${data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
      setPlacing(false);
    }
  };

  const payIcon = paymentMethod === 'PayPal' ? '🅿️' : paymentMethod === 'Stripe' ? '💳' : '💵';

  return (
    <>
      <Helmet>
        <title>Review Order — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <CheckoutSteps step={4} />

      <Row>
        <Col lg={8} className="mb-4">
          {/* Shipping */}
          <div className="placeorder-section">
            <div className="placeorder-section-head">
              <span className="placeorder-section-icon">📦</span>
              <h2>Delivery Address</h2>
            </div>
            <div className="placeorder-section-body">
              <p>
                <strong>{shippingAddress.fullName}</strong><br />
                {shippingAddress.address}, {shippingAddress.city}, {shippingAddress.postalCode}<br />
                {shippingAddress.country}
                {shippingAddress.phone && <><br />{shippingAddress.phone}</>}
              </p>
              <Link to="/shipping" style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.85rem' }}>
                ✏️ Edit address
              </Link>
            </div>
          </div>

          {/* Payment */}
          <div className="placeorder-section">
            <div className="placeorder-section-head">
              <span className="placeorder-section-icon">{payIcon}</span>
              <h2>Payment Method</h2>
            </div>
            <div className="placeorder-section-body">
              <p><strong>{paymentMethod}</strong></p>
              <Link to="/payment" style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.85rem' }}>
                ✏️ Change payment
              </Link>
            </div>
          </div>

          {/* Order items */}
          <div className="placeorder-section">
            <div className="placeorder-section-head">
              <span className="placeorder-section-icon">🛒</span>
              <h2>Order Items ({cartItems.reduce((a, c) => a + c.qty, 0)})</h2>
            </div>
            <div className="placeorder-section-body">
              {cartItems.map((item, i) => (
                <div key={i} className="placeorder-item-row">
                  <img
                    src={item.image || FALLBACK}
                    alt={item.name}
                    className="placeorder-item-img"
                    crossOrigin="anonymous"
                    referrerPolicy="no-referrer"
                    onError={(e) => { e.target.src = FALLBACK; }}
                  />
                  <div className="placeorder-item-name">
                    <Link to={`/product/${item._id}`} style={{ color: 'var(--navy)' }}>{item.name}</Link>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>Qty: {item.qty}</div>
                  </div>
                  <div className="placeorder-item-price">
                    PKR {(item.qty * item.price).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Col>

        {/* Summary */}
        <Col lg={4}>
          <div className="placeorder-summary">
            <div className="placeorder-summary-head">Order Summary</div>
            <div className="placeorder-summary-body">
              <div className="summary-line">
                <span>Items ({cartItems.reduce((a, c) => a + c.qty, 0)})</span>
                <span>PKR {itemsPrice.toFixed(2)}</span>
              </div>
              <div className="summary-line">
                <span>Shipping</span>
                <span className={shippingPrice === 0 ? 'free' : ''}>{shippingPrice === 0 ? 'FREE' : `PKR ${shippingPrice.toFixed(2)}`}</span>
              </div>
              <div className="summary-line">
                <span>Tax (15%)</span>
                <span>PKR {taxPrice.toFixed(2)}</span>
              </div>
              <div className="summary-line total">
                <span>Total</span>
                <span>PKR {totalPrice.toFixed(2)}</span>
              </div>

              {error && (
                <div className="alert alert-danger mt-3 py-2" style={{ fontSize: '0.85rem', borderRadius: 8 }}>
                  ⚠️ {error}
                </div>
              )}

              <Button
                className="btn-place-order"
                onClick={placeOrderHandler}
                disabled={placing || cartItems.length === 0}
              >
                {placing ? 'Placing Order…' : '🏆 Place Order'}
              </Button>

              <div className="secure-badge mt-2">
                🔒 Your order is protected
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </>
  );
}