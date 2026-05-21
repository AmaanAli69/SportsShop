import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Store } from '../Store';
import { Helmet } from 'react-helmet-async';

const STATUS_STYLE = {
  unpaid:     { label: '⏳ Unpaid',      color: '#dc2626', bg: '#fee2e2' },
  paid:       { label: '💳 Paid',        color: '#1d4ed8', bg: '#dbeafe' },
  processing: { label: '⚙️ Processing',  color: '#a16207', bg: '#fef9c3' },
  shipped:    { label: '🚚 Shipped',     color: '#0369a1', bg: '#e0f2fe' },
  delivered:  { label: '✅ Delivered',   color: '#16a34a', bg: '#dcfce7' },
};

const TRACKING_STEPS_DEFAULT = ['unpaid', 'paid', 'processing', 'shipped', 'delivered'];
const TRACKING_STEPS_COD = ['unpaid', 'processing', 'shipped', 'delivered', 'paid'];

function getTrackingSteps(order) {
  const isCOD = order.paymentMethod?.toLowerCase() === 'cash on delivery';
  return isCOD ? TRACKING_STEPS_COD : TRACKING_STEPS_DEFAULT;
}

function getStatus(order) {
  if (order.status) return order.status;
  if (order.isDelivered) return 'delivered';
  if (order.isPaid) return 'processing';
  return 'unpaid';
}

export default function OrderHistoryScreen() {
  const { state } = useContext(Store);
  const { userInfo } = state;
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [filter,  setFilter]  = useState('all');

  useEffect(() => {
    if (!userInfo) return;
    axios.get('/api/orders/myorders', {
      headers: { Authorization: `Bearer ${userInfo.token}` },
    })
      .then(({ data }) => setOrders(data))
      .catch(() => setError('Failed to load your orders.'))
      .finally(() => setLoading(false));
  }, [userInfo]);

  const FILTER_TABS = ['all', ...TRACKING_STEPS_DEFAULT];

  const filtered = filter === 'all'
    ? orders
    : orders.filter(o => getStatus(o) === filter);

  return (
    <>
      <Helmet>
        <title>Order History — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: "'Oswald', sans-serif", fontWeight: 700, fontSize: '2rem', color: 'var(--navy)', marginBottom: 4 }}>
            📋 Order History
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
            {orders.length} order{orders.length !== 1 ? 's' : ''} placed
          </p>
        </div>
        <Link to="/products" style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.9rem' }}>
          ← Continue Shopping
        </Link>
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {FILTER_TABS.map(f => {
          const count = f === 'all' ? orders.length : orders.filter(o => getStatus(o) === f).length;
          const st = STATUS_STYLE[f];
          return (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: '7px 16px', borderRadius: 20, border: '2px solid',
              fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', textTransform: 'capitalize',
              borderColor: filter === f ? (st?.color || 'var(--primary)') : 'var(--border)',
              background:  filter === f ? (st?.color || 'var(--primary)') : '#fff',
              color:       filter === f ? '#fff' : 'var(--text-muted)',
              transition: 'all 0.2s',
            }}>
              {f === 'all' ? `All (${count})` : `${st.label} (${count})`}
            </button>
          );
        })}
      </div>

      {error && <div className="alert alert-danger mb-3" style={{ borderRadius: 10 }}>⚠️ {error}</div>}

      {loading ? (
        <div className="loading-spinner"><div className="spinner-ring"></div><span>Loading orders…</span></div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>📦</div>
          <h3 style={{ fontFamily: "'Oswald', sans-serif", color: 'var(--navy)', marginBottom: 8 }}>
            {filter === 'all' ? 'No Orders Yet' : 'No Orders in This Category'}
          </h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
            {filter === 'all' ? "You haven't placed any orders yet." : 'Try switching to a different filter.'}
          </p>
          <Link to="/products">
            <button className="admin-btn-create" style={{ padding: '12px 32px' }}>Browse Products</button>
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {filtered.map((order) => {
            const currentStatus = getStatus(order);
            const st = STATUS_STYLE[currentStatus];
            const trackingSteps = getTrackingSteps(order);
            const stepIndex = trackingSteps.indexOf(currentStatus);
            return (
              <div key={order._id} style={{
                background: '#fff', border: '1px solid var(--border)',
                borderRadius: 16, overflow: 'hidden',
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
              }}>
                {/* Header */}
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '1rem 1.5rem', background: 'var(--surface-2)',
                  borderBottom: '1px solid var(--border)', flexWrap: 'wrap', gap: 12,
                }}>
                  <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2 }}>Order ID</div>
                      <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--navy)', fontSize: '0.9rem' }}>
                        #{order._id.slice(-8).toUpperCase()}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2 }}>Date</div>
                      <div style={{ fontWeight: 600, color: 'var(--navy)', fontSize: '0.88rem' }}>
                        {new Date(order.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2 }}>Total</div>
                      <div style={{ fontFamily: "'Oswald', sans-serif", fontWeight: 700, color: 'var(--primary)', fontSize: '1rem' }}>
                        PKR {order.totalPrice.toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2 }}>Payment</div>
                      <div style={{ fontWeight: 600, color: 'var(--navy)', fontSize: '0.88rem' }}>{order.paymentMethod}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{
                      padding: '5px 14px', borderRadius: 20,
                      background: st.bg, color: st.color,
                      fontWeight: 700, fontSize: '0.8rem',
                    }}>
                      {st.label}
                    </span>
                    <Link to={`/order/${order._id}`} style={{
                      padding: '6px 16px', borderRadius: 10,
                      background: 'var(--primary)', color: '#fff',
                      fontFamily: "'Oswald', sans-serif", fontWeight: 600,
                      fontSize: '0.82rem', textDecoration: 'none', letterSpacing: '0.06em',
                    }}>
                      View →
                    </Link>
                  </div>
                </div>

                {/* Items preview */}
                <div style={{ padding: '1rem 1.5rem', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                  {order.orderItems.slice(0, 4).map((item, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <img
                        src={item.image || 'https://placehold.co/40x40/1e293b/ffffff?text=P'}
                        alt={item.name}
                        crossOrigin="anonymous"
                        referrerPolicy="no-referrer"
                        onError={e => { e.target.src = 'https://placehold.co/40x40/1e293b/ffffff?text=P'; }}
                        style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border)' }}
                      />
                      <div>
                        <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--navy)', maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Qty: {item.qty}</div>
                      </div>
                    </div>
                  ))}
                  {order.orderItems.length > 4 && (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      +{order.orderItems.length - 4} more
                    </div>
                  )}
                </div>

                {/* 5-step tracking bar */}
                <div style={{ padding: '0 1.5rem 1rem', display: 'flex', alignItems: 'flex-start', gap: 0 }}>
                  {trackingSteps.map((step, i) => {
                    const done = i <= stepIndex;
                    const active = i === stepIndex;
                    const stepSt = STATUS_STYLE[step];
                    return (
                      <React.Fragment key={step}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 0, flex: '0 0 auto' }}>
                          <div style={{
                            width: 24, height: 24, borderRadius: '50%',
                            background: done ? (active ? stepSt.color : 'var(--primary)') : 'var(--border)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: done ? '#fff' : 'var(--text-muted)',
                            fontSize: '0.6rem', fontWeight: 700,
                            boxShadow: active ? `0 0 0 3px ${stepSt.bg}` : 'none',
                            transition: 'all 0.3s',
                          }}>
                            {done ? '✓' : i + 1}
                          </div>
                          <div style={{
                            fontSize: '0.6rem', textAlign: 'center', whiteSpace: 'nowrap',
                            color: done ? (active ? stepSt.color : 'var(--primary)') : 'var(--text-muted)',
                            fontWeight: done ? 700 : 400,
                            textTransform: 'capitalize',
                          }}>
                            {step}
                          </div>
                        </div>
                        {i < trackingSteps.length - 1 && (
                          <div style={{
                            flex: 1, height: 2, alignSelf: 'flex-start', marginTop: 11,
                            background: i < stepIndex ? 'var(--primary)' : 'var(--border)',
                            transition: 'background 0.3s',
                          }} />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
