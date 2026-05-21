import React, { useContext, useEffect, useState, useRef, useMemo } from 'react';
import axios from 'axios';
import { useParams, Link } from 'react-router-dom';
import { Row, Col } from 'react-bootstrap';
import { Store } from '../Store';
import { Helmet } from 'react-helmet-async';

const FALLBACK = 'https://placehold.co/56x56/1e293b/ffffff?text=Item';

// ── Dynamically load PayPal JS SDK then resolve ────────────────────────────
function loadPayPalScript(clientId) {
  return new Promise((resolve, reject) => {
    // Avoid double-loading
    if (document.getElementById('paypal-sdk')) { resolve(); return; }
    const script = document.createElement('script');
    script.id  = 'paypal-sdk';
    script.src = `https://www.paypal.com/sdk/js?client-id=${clientId}&currency=USD`;
    script.async = true;
    script.onload  = resolve;
    script.onerror = () => reject(new Error('PayPal SDK failed to load'));
    document.body.appendChild(script);
  });
}

export default function OrderScreen() {
  const { id: orderId } = useParams();
  const { state } = useContext(Store);
  const { userInfo } = state;

  const [order,          setOrder]          = useState(null);
  const [loading,        setLoading]        = useState(true);
  const [error,          setError]          = useState('');
  const [paypalReady,    setPaypalReady]    = useState(false);
  const [paypalError,    setPaypalError]    = useState('');
  const [paying,         setPaying]         = useState(false);
  const [paySuccess,     setPaySuccess]     = useState(false);
  const paypalContainerRef = useRef(null);
  const buttonsRendered    = useRef(false);

  const authHeader = useMemo(
    () => ({ headers: { Authorization: `Bearer ${userInfo?.token}` } }),
    [userInfo?.token]
  );

  // ── Fetch order ────────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const { data } = await axios.get(`/api/orders/${orderId}`, authHeader);
        setOrder(data);
      } catch (err) {
        setError(err.response?.data?.message || err.message);
      } finally { setLoading(false); }
    };
    if (userInfo) fetchOrder();
  }, [orderId, userInfo, authHeader]);

  // ── Load PayPal SDK once order is known and unpaid ─────────────────────────
  useEffect(() => {
    if (!order || order.isPaid) return;

    const initPayPal = async () => {
      try {
        // Fetch sandbox client ID from our backend
        const { data: clientId } = await axios.get('/api/config/paypal');
        await loadPayPalScript(clientId);
        setPaypalReady(true);
      } catch (err) {
        setPaypalError('PayPal could not be loaded. Please try refreshing.');
      }
    };
    initPayPal();
  }, [order]);

  // ── Render PayPal buttons once SDK is ready ────────────────────────────────
  useEffect(() => {
    if (!paypalReady || !paypalContainerRef.current || buttonsRendered.current) return;
    if (!window.paypal) return;

    buttonsRendered.current = true;

    window.paypal.Buttons({
      style: { layout: 'vertical', color: 'gold', shape: 'rect', label: 'paypal' },

      createOrder: (data, actions) => {
        return actions.order.create({
          purchase_units: [{
            amount: {
              value: order.totalPrice.toFixed(2),
              currency_code: 'USD',
            },
            description: `SportsShop Order #${orderId.slice(-8).toUpperCase()}`,
          }],
        });
      },

      onApprove: async (data, actions) => {
        setPaying(true);
        try {
          const paymentResult = await actions.order.capture();
          // Mark order as paid in our backend
          const { data: updatedOrder } = await axios.put(
            `/api/orders/${orderId}/pay`,
            paymentResult,
            authHeader
          );
          setOrder(updatedOrder);
          setPaySuccess(true);
        } catch (err) {
          setPaypalError('Payment captured but failed to update order. Contact support.');
        } finally { setPaying(false); }
      },

      onError: (err) => {
        setPaypalError('PayPal payment failed. Please try again.');
        console.error('PayPal error:', err);
      },

      onCancel: () => {
        setPaypalError('Payment cancelled.');
      },
    }).render(paypalContainerRef.current);
  }, [paypalReady, order, orderId, authHeader]);

  // ── Loading / error states ─────────────────────────────────────────────────
  if (loading) return (
    <div className="loading-spinner"><div className="spinner-ring"></div><span>Loading order…</span></div>
  );
  if (error)  return <div className="alert alert-danger">{error}</div>;
  if (!order) return null;

  const payIcon = order.paymentMethod === 'PayPal' ? '🅿️'
                : order.paymentMethod === 'Stripe'  ? '💳' : '💵';

  return (
    <>
      <Helmet>
        <title>Order #{order._id?.slice(-8).toUpperCase()} — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      {/* Confirmation / status banner */}
      <div className="order-confirmation-banner">
        <div className="order-conf-icon">
          {paySuccess || order.isPaid ? '✅' : '📋'}
        </div>
        <div>
          <div className="order-conf-title">
            {paySuccess ? 'Payment Successful!' : order.isPaid ? 'Order Confirmed!' : 'Order Placed!'}
          </div>
          <div className="order-conf-id">Order ID: #{order._id?.slice(-8).toUpperCase()}</div>
          {order.user && (
            <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.6)', marginTop: 4 }}>
              Placed by {order.user.name} · {order.user.email}
            </div>
          )}
        </div>
        <div className="order-status-badge pending">
          {(() => {
            const s = order.status || (order.isDelivered ? 'delivered' : order.isPaid ? 'processing' : 'unpaid');
            const map = { unpaid:'⏳ Unpaid', paid:'💳 Paid', processing:'⚙️ Processing', shipped:'🚚 Shipped', delivered:'✅ Delivered' };
            return map[s] || s;
          })()}
        </div>
      </div>

      <Row>
        <Col lg={8} className="mb-4">
          {/* Delivery */}
          <div className="placeorder-section">
            <div className="placeorder-section-head">
              <span className="placeorder-section-icon">📦</span>
              <h2>Delivery Information</h2>
            </div>
            <div className="placeorder-section-body">
              <p>
                <strong>Recipient:</strong> {order.user?.name}<br />
                <strong>Email:</strong>{' '}
                <a href={`mailto:${order.user?.email}`}>{order.user?.email}</a><br />
                <strong>Address:</strong>{' '}
                {order.shippingAddress.address}, {order.shippingAddress.city}{' '}
                {order.shippingAddress.postalCode}, {order.shippingAddress.country}
              </p>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                padding: '6px 14px', borderRadius: 50,
                background: order.isDelivered ? '#dcfce7' : '#fef9c3',
                color:      order.isDelivered ? '#16a34a' : '#a16207',
                fontWeight: 700, fontSize: '0.82rem',
              }}>
                {order.isDelivered
                  ? `✓ Delivered on ${new Date(order.deliveredAt).toLocaleDateString()}`
                  : '⏳ Not yet delivered'}
              </div>
            </div>
          </div>

          {/* Payment */}
          <div className="placeorder-section">
            <div className="placeorder-section-head">
              <span className="placeorder-section-icon">{payIcon}</span>
              <h2>Payment</h2>
            </div>
            <div className="placeorder-section-body">
              <p><strong>Method:</strong> {order.paymentMethod}</p>

              {/* ── Payment status badge ───────────────────────────────────── */}
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                padding: '6px 14px', borderRadius: 50,
                background: (order.isPaid || paySuccess) ? '#dcfce7' : '#fee2e2',
                color:      (order.isPaid || paySuccess) ? '#16a34a' : '#dc2626',
                fontWeight: 700, fontSize: '0.82rem',
              }}>
                {order.isPaid
                  ? `✓ Paid on ${new Date(order.paidAt).toLocaleDateString()}`
                  : paySuccess
                  ? '✓ Payment received!'
                  : '✕ Not yet paid'}
              </div>

              {/* ── PayPal Sandbox Buttons ─────────────────────────────────── */}
              {!order.isPaid && !paySuccess && (
                <div style={{ marginTop: 20 }}>
                  <div style={{
                    padding: '1rem', background: '#f8fafc',
                    borderRadius: 12, border: '1px solid var(--border)', marginBottom: 12,
                  }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                      💳 Pay with PayPal Sandbox
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Use your PayPal sandbox buyer account to complete the payment.
                      Amount due: <strong>PKR {order.totalPrice.toFixed(2)}</strong>
                    </div>
                  </div>

                  {paying && (
                    <div className="loading-spinner" style={{ padding: '1rem' }}>
                      <div className="spinner-ring"></div>
                      <span>Processing payment…</span>
                    </div>
                  )}

                  {paypalError && (
                    <div className="alert alert-danger mb-3" style={{ fontSize: '0.85rem', borderRadius: 10 }}>
                      ⚠️ {paypalError}
                    </div>
                  )}

                  {!paypalReady && !paypalError && (
                    <div className="loading-spinner" style={{ padding: '0.5rem' }}>
                      <div className="spinner-ring"></div>
                      <span>Loading PayPal…</span>
                    </div>
                  )}

                  {/* PayPal mounts buttons here */}
                  <div ref={paypalContainerRef} id="paypal-button-container" style={{ marginTop: 8 }} />
                </div>
              )}

              {paySuccess && (
                <div className="alert alert-success mt-3" style={{ borderRadius: 10, fontSize: '0.9rem' }}>
                  🎉 Thank you! Your payment has been processed successfully via PayPal sandbox.
                </div>
              )}
            </div>
          </div>

          {/* Order items */}
          <div className="placeorder-section">
            <div className="placeorder-section-head">
              <span className="placeorder-section-icon">🛒</span>
              <h2>Order Items</h2>
            </div>
            <div className="placeorder-section-body">
              {order.orderItems.map((item, i) => (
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
                    <Link to={`/product/${item.product}`} style={{ color: 'var(--navy)' }}>{item.name}</Link>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      Qty: {item.qty} × PKR {item.price.toFixed(2)}
                    </div>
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
              <div className="summary-line"><span>Items</span><span>PKR {order.itemsPrice.toFixed(2)}</span></div>
              <div className="summary-line">
                <span>Shipping</span>
                <span className={order.shippingPrice === 0 ? 'free' : ''}>
                  {order.shippingPrice === 0 ? 'FREE' : `PKR ${order.shippingPrice.toFixed(2)}`}
                </span>
              </div>
              <div className="summary-line"><span>Tax</span><span>PKR {order.taxPrice.toFixed(2)}</span></div>
              <div className="summary-line total"><span>Total</span><span>PKR {order.totalPrice.toFixed(2)}</span></div>

              {/* Tracking timeline — 5-step, driven by order.status */}
              <div style={{ marginTop: 20 }}>
                <div style={{ fontFamily: "'Oswald', sans-serif", fontWeight: 600, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--navy)', marginBottom: 12 }}>
                  Order Tracking
                </div>
                {(() => {
                  const isCOD = order.paymentMethod?.toLowerCase() === 'cash on delivery';
                  const STATUS_ORDER = isCOD
                    ? ['unpaid', 'processing', 'shipped', 'delivered', 'paid']
                    : ['unpaid', 'paid', 'processing', 'shipped', 'delivered'];
                  const STATUS_META  = {
                    unpaid:     { label: 'Unpaid',     icon: '⏳', color: '#dc2626' },
                    paid:       { label: 'Paid',       icon: '💳', color: '#1d4ed8' },
                    processing: { label: 'Processing', icon: '⚙️', color: '#a16207' },
                    shipped:    { label: 'Shipped',    icon: '🚚', color: '#0369a1' },
                    delivered:  { label: 'Delivered',  icon: '✅', color: '#16a34a' },
                  };
                  const currentStatus = order.status
                    || (order.isDelivered ? 'delivered' : order.isPaid ? (isCOD ? 'paid' : 'processing') : 'unpaid');
                  const currentIdx = STATUS_ORDER.indexOf(currentStatus);
                  return STATUS_ORDER.map((s, i) => {
                    const done   = i <= currentIdx;
                    const active = i === currentIdx;
                    const meta   = STATUS_META[s];
                    const date   = s === 'unpaid'     ? new Date(order.createdAt).toLocaleDateString()
                                 : s === 'paid'       ? (order.paidAt ? new Date(order.paidAt).toLocaleDateString() : '')
                                 : s === 'delivered'  ? (order.deliveredAt ? new Date(order.deliveredAt).toLocaleDateString() : '')
                                 : '';
                    return (
                      <div key={s} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
                        <div style={{
                          width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: done ? (active ? meta.color : 'var(--primary)') : 'var(--border)',
                          color: done ? '#fff' : 'var(--text-muted)',
                          fontSize: done ? '0.65rem' : '0.8rem',
                          fontWeight: 700,
                          boxShadow: active ? `0 0 0 3px ${meta.color}33` : 'none',
                          transition: 'all 0.3s',
                        }}>
                          {done ? '✓' : meta.icon}
                        </div>
                        <div style={{ flex: 1, paddingTop: 4 }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: active ? 700 : 600, color: done ? (active ? meta.color : 'var(--navy)') : 'var(--text-muted)' }}>
                            {meta.label} {active && <span style={{ fontSize: '0.7rem', background: meta.color + '18', color: meta.color, padding: '1px 6px', borderRadius: 8, marginLeft: 4 }}>Current</span>}
                          </div>
                          {date && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{date}</div>}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>

              <div style={{ marginTop: 16, padding: '14px', background: 'var(--surface-2)', borderRadius: 10, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.7 }}>
                🚚 Expected delivery: 3–5 business days.<br />
                💬 Support: support@sportsshop.com
              </div>

              <Link to="/products">
                <button style={{
                  width: '100%', marginTop: 16, padding: '0.85rem',
                  fontFamily: "'Oswald', sans-serif", fontSize: '0.95rem', fontWeight: 600,
                  letterSpacing: '0.08em', textTransform: 'uppercase',
                  borderRadius: 12, border: '2px solid var(--navy)', background: '#fff',
                  color: 'var(--navy)', cursor: 'pointer',
                }}>
                  Continue Shopping →
                </button>
              </Link>
            </div>
          </div>
        </Col>
      </Row>
    </>
  );
}
