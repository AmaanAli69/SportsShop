import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from 'react-bootstrap';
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

const PAYMENT_METHODS = [
  { id: 'PayPal',     icon: '🅿️', name: 'PayPal',      sub: 'Pay securely with your PayPal account' },
  { id: 'Stripe',     icon: '💳', name: 'Credit Card', sub: 'Visa, Mastercard, Amex via Stripe' },
  { id: 'CashOnDelivery', icon: '💵', name: 'Cash on Delivery', sub: 'Pay when your order arrives' },
];

export default function PaymentScreen() {
  const navigate = useNavigate();
  const { state, dispatch } = useContext(Store);
  const { cart: { paymentMethod } } = state;
  const [selected, setSelected] = useState(paymentMethod || 'PayPal');

  const submitHandler = (e) => {
    e.preventDefault();
    dispatch({ type: 'CART_SAVE_PAYMENT_METHOD', payload: selected });
    localStorage.setItem('paymentMethod', selected);
    navigate('/placeorder');
  };

  return (
    <>
      <Helmet>
        <title>Payment Method — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <CheckoutSteps step={3} />

      <div className="checkout-card">
        <div className="checkout-card-title">💳 Payment Method</div>
        <p className="checkout-card-sub">Choose how you'd like to pay.</p>

        <form onSubmit={submitHandler}>
          <div className="payment-options">
            {PAYMENT_METHODS.map((m) => (
              <div
                key={m.id}
                className={`payment-option-card ${selected === m.id ? 'selected' : ''}`}
                onClick={() => setSelected(m.id)}
              >
                <span className="payment-option-icon">{m.icon}</span>
                <div>
                  <div className="payment-option-name">{m.name}</div>
                  <div className="payment-option-sub">{m.sub}</div>
                </div>
                <input
                  type="radio"
                  className="payment-option-radio"
                  name="paymentMethod"
                  value={m.id}
                  checked={selected === m.id}
                  onChange={() => setSelected(m.id)}
                />
              </div>
            ))}
          </div>

          <div style={{ background: '#f8fafc', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 16px', marginBottom: 20, fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', gap: 8 }}>
            🔒 <span>Your payment information is 256-bit SSL encrypted and never stored on our servers.</span>
          </div>

          <Button type="submit" className="btn-continue btn-primary">
            Review Order →
          </Button>
        </form>
      </div>
    </>
  );
}