import React, { useEffect, useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Store } from '../Store';
import { Helmet } from 'react-helmet-async';
import AdminPanelHeader from '../components/AdminPanelHeader';

const STATUS_OPTIONS = ['unpaid', 'paid', 'processing', 'shipped', 'delivered'];

const STATUS_STYLE = {
  unpaid:     { bg: '#fee2e2', color: '#dc2626', label: '⏳ Unpaid' },
  paid:       { bg: '#dbeafe', color: '#1d4ed8', label: '💳 Paid' },
  processing: { bg: '#fef9c3', color: '#a16207', label: '⚙️ Processing' },
  shipped:    { bg: '#e0f2fe', color: '#0369a1', label: '🚚 Shipped' },
  delivered:  { bg: '#dcfce7', color: '#16a34a', label: '✅ Delivered' },
};

function getStatus(order) {
  if (order.status) return order.status;
  if (order.isDelivered) return 'delivered';
  if (order.isPaid) return 'processing';
  return 'unpaid';
}

function getValidNextStatuses(order) {
  const currentStatus = getStatus(order);
  const isCOD = order.paymentMethod?.toLowerCase() === 'cash on delivery';

  if (isCOD) {
    // For COD: unpaid → processing → shipped → delivered → paid
    const transitions = {
      'unpaid': ['unpaid', 'processing'],
      'processing': ['processing', 'shipped'],
      'shipped': ['shipped', 'delivered'],
      'delivered': ['delivered', 'paid'],
      'paid': ['paid'],
    };
    return transitions[currentStatus] || ['unpaid'];
  } else {
    // For PayPal/Credit Card: unpaid → paid → processing → shipped → delivered
    const transitions = {
      'unpaid': ['unpaid', 'paid'],
      'paid': ['paid', 'processing'],
      'processing': ['processing', 'shipped'],
      'shipped': ['shipped', 'delivered'],
      'delivered': ['delivered'],
    };
    return transitions[currentStatus] || ['unpaid'];
  }
}

export default function AdminOrderListScreen() {
  const { state } = useContext(Store);
  const { userInfo } = state;
  const [orders,   setOrders]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [filter,   setFilter]   = useState('all');
  const [updating, setUpdating] = useState({});

  const authHeader = { headers: { Authorization: `Bearer ${userInfo?.token}` } };

  useEffect(() => {
    axios.get('/api/orders', authHeader)
      .then(({ data }) => setOrders(data))
      .catch(() => setError('Failed to load orders.'))
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdating(u => ({ ...u, [orderId]: true }));
    try {
      const { data: updated } = await axios.put(
        `/api/orders/${orderId}/status`,
        { status: newStatus },
        authHeader
      );
      setOrders(prev => prev.map(o => o._id === updated._id ? updated : o));
    } catch {
      setError('Failed to update order status.');
    } finally {
      setUpdating(u => ({ ...u, [orderId]: false }));
    }
  };

  const FILTER_TABS = ['all', ...STATUS_OPTIONS];

  const filtered = filter === 'all'
    ? orders
    : orders.filter(o => getStatus(o) === filter);

  const totalRevenue = orders.filter(o => o.isPaid).reduce((a, o) => a + o.totalPrice, 0);

  return (
    <>
      <Helmet>
        <title>Admin — Orders — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <AdminPanelHeader active="orders" />

      <div className="admin-stats-row">
        <div className="admin-stat-card">
          <div className="admin-stat-num">{orders.length}</div>
          <div className="admin-stat-label">Total Orders</div>
        </div>
        {STATUS_OPTIONS.map(s => (
          <div className="admin-stat-card" key={s}>
            <div className="admin-stat-num">{orders.filter(o => getStatus(o) === s).length}</div>
            <div className="admin-stat-label" style={{ textTransform: 'capitalize' }}>{s}</div>
          </div>
        ))}
        <div className="admin-stat-card">
          <div className="admin-stat-num">PKR {totalRevenue.toFixed(0)}</div>
          <div className="admin-stat-label">Revenue</div>
        </div>
      </div>

      <div className="admin-section-header">
        <h1 className="admin-section-title">Orders</h1>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {FILTER_TABS.map(f => {
            const count = f === 'all' ? orders.length : orders.filter(o => getStatus(o) === f).length;
            const st = STATUS_STYLE[f];
            return (
              <button key={f} onClick={() => setFilter(f)} style={{
                padding: '5px 12px', borderRadius: 8, border: '2px solid',
                fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', textTransform: 'capitalize',
                borderColor: filter === f ? (st?.color || 'var(--primary)') : 'var(--border)',
                background:  filter === f ? (st?.color || 'var(--primary)') : '#fff',
                color:       filter === f ? '#fff' : 'var(--text-muted)',
              }}>
                {f === 'all' ? `All (${count})` : `${st.label} (${count})`}
              </button>
            );
          })}
        </div>
      </div>

      {error && <div className="alert alert-danger mb-3" style={{ borderRadius: 10 }}>⚠️ {error}</div>}

      {loading ? (
        <div className="loading-spinner"><div className="spinner-ring"></div><span>Loading orders…</span></div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>No orders found.</div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Total</th>
                <th>Status</th>
                <th>Change Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((order) => {
                const currentStatus = getStatus(order);
                const st = STATUS_STYLE[currentStatus];
                return (
                  <tr key={order._id}>
                    <td>
                      <span style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        #{order._id.slice(-8).toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--navy)' }}>{order.user?.name || 'Guest'}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{order.user?.email}</div>
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>{new Date(order.createdAt).toLocaleDateString()}</td>
                    <td><strong>PKR {order.totalPrice.toFixed(2)}</strong></td>
                    <td>
                      <span style={{
                        padding: '4px 10px', borderRadius: 20,
                        background: st.bg, color: st.color,
                        fontWeight: 700, fontSize: '0.78rem', whiteSpace: 'nowrap',
                      }}>
                        {st.label}
                      </span>
                    </td>
                    <td>
                      <select
                        value={currentStatus}
                        disabled={updating[order._id]}
                        onChange={e => handleStatusChange(order._id, e.target.value)}
                        style={{
                          padding: '5px 10px', borderRadius: 8,
                          border: `2px solid ${st.color}`,
                          background: st.bg, color: st.color,
                          fontWeight: 700, fontSize: '0.78rem',
                          cursor: 'pointer', outline: 'none',
                          opacity: updating[order._id] ? 0.5 : 1,
                        }}
                      >
                        {getValidNextStatuses(order).map(s => (
                          <option key={s} value={s} style={{ background: '#fff', color: '#111' }}>
                            {STATUS_STYLE[s].label}
                          </option>
                        ))}
                      </select>
                      {updating[order._id] && (
                        <span style={{ marginLeft: 6, fontSize: '0.72rem', color: 'var(--text-muted)' }}>saving…</span>
                      )}
                    </td>
                    <td>
                      <Link to={`/order/${order._id}`} className="admin-btn-edit">👁️ View</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
