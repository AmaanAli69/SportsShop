import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Button } from 'react-bootstrap';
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

export default function ShippingScreen() {
  const navigate = useNavigate();
  const { state, dispatch } = useContext(Store);
  const { cart: { shippingAddress } } = state;

  const [address,    setAddress]    = useState(shippingAddress.address    || '');
  const [city,       setCity]       = useState(shippingAddress.city       || '');
  const [postalCode, setPostalCode] = useState(shippingAddress.postalCode || '');
  const [country,    setCountry]    = useState(shippingAddress.country    || '');
  const [phone,      setPhone]      = useState(shippingAddress.phone      || '');
  const [fullName,   setFullName]   = useState(shippingAddress.fullName   || '');

  const submitHandler = (e) => {
    e.preventDefault();
    const addr = { address, city, postalCode, country, phone, fullName };
    dispatch({ type: 'CART_SAVE_SHIPPING_ADDRESS', payload: addr });
    localStorage.setItem('shippingAddress', JSON.stringify(addr));
    navigate('/payment');
  };

  return (
    <>
      <Helmet>
        <title>Shipping Address — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <CheckoutSteps step={2} />

      <div className="checkout-card">
        <div className="checkout-card-title">📦 Shipping Details</div>
        <p className="checkout-card-sub">Where should we deliver your order?</p>

        <Form onSubmit={submitHandler}>
          <div className="form-row-2" style={{ marginBottom: 16 }}>
            <div>
              <Form.Label className="form-label">Full Name</Form.Label>
              <Form.Control
                className="form-control"
                placeholder="John Smith"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div>
              <Form.Label className="form-label">Phone Number</Form.Label>
              <Form.Control
                className="form-control"
                placeholder="+1 555 000 0000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <Form.Label className="form-label">Street Address</Form.Label>
            <Form.Control
              className="form-control"
              placeholder="123 Main Street, Apt 4B"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div className="form-row-2" style={{ marginBottom: 16 }}>
            <div>
              <Form.Label className="form-label">City</Form.Label>
              <Form.Control
                className="form-control"
                placeholder="New York"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <div>
              <Form.Label className="form-label">Postal / ZIP Code</Form.Label>
              <Form.Control
                className="form-control"
                placeholder="10001"
                required
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
              />
            </div>
          </div>

          <div style={{ marginBottom: 24 }}>
            <Form.Label className="form-label">Country</Form.Label>
            <Form.Control
              as="select"
              className="form-control"
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            >
              <option value="">Select country…</option>
              {['United States','Pakistan','United Kingdom','Canada','Australia','Germany','France','India','UAE','Saudi Arabia'].map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Form.Control>
          </div>

          {/* Delivery info box */}
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px', marginBottom: 20, fontSize: '0.85rem', color: '#15803d' }}>
            🚚 <strong>Free delivery</strong> on orders over PKR 5000 · Standard delivery 3–5 business days
          </div>

          <Button type="submit" className="btn-continue btn-primary">
            Continue to Payment →
          </Button>
        </Form>
      </div>
    </>
  );
}