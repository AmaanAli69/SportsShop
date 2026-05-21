/**
 * AdminAnalyticsScreen.js
 * ───────────────────────
 * Production analytics dashboard for SportsShop admin panel.
 *
 * Uses only:
 *   • existing Store context (userInfo / token)
 *   • existing CSS variables and admin-* classes from App.css
 *   • axios (already installed)
 *   • Chart.js via CDN script tag (added once via useEffect)
 *
 * No new npm packages required on the frontend.
 * Add to App.js routes:
 *   import AdminAnalyticsScreen from './screens/AdminAnalyticsScreen';
 *   <Route path="/admin/analytics" element={<AdminRoute><AdminAnalyticsScreen /></AdminRoute>} />
 * Add link in Header or admin topbar.
 */

import React, { useEffect, useState, useContext, useRef, useCallback, useMemo } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { Chart, registerables } from 'chart.js';
import { useSearchParams } from 'react-router-dom';
import { Store } from '../Store';
import { exportCSV, exportPDFReport } from './adminAnalytics/AnalyticsShared';

Chart.register(...registerables);
if (!window.Chart) window.Chart = Chart;

// ─── Palette (matches existing CSS vars) ────────────────────────────────────
const C = {
  primary:  '#e8410a',
  navy:     '#0f172a',
  navyMid:  '#1e293b',
  success:  '#16a34a',
  blue:     '#1d4ed8',
  amber:    '#a16207',
  purple:   '#7c3aed',
  cyan:     '#0369a1',
  rose:     '#e11d48',
  muted:    '#64748b',
  border:   '#e2e8f0',
  surface2: '#f8fafc',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmt = (n) =>
  n >= 1_000_000
    ? `PKR ${(n / 1_000_000).toFixed(1)}M`
    : n >= 1_000
    ? `PKR ${(n / 1_000).toFixed(1)}K`
    : `PKR ${Number(n).toFixed(0)}`;

const pct = (n) => (n >= 0 ? `+${n}%` : `${n}%`);

function shortDate(iso) {
  const d = new Date(iso);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

// ─── Chart.js loader (no-op — Chart.js is now imported from npm) ─────────────
function loadChartJs(cb) { cb(); }

// ─── Sub-components ──────────────────────────────────────────────────────────

/** Reusable KPI card */
function KpiCard({ icon, label, value, sub, growth: g, accent = C.primary }) {
  return (
    <div style={{
      background: '#fff', borderRadius: 14, padding: '1.2rem 1.4rem',
      border: `1px solid ${C.border}`, boxShadow: '0 1px 4px rgba(0,0,0,.06)',
      display: 'flex', flexDirection: 'column', gap: 6,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{
          width: 38, height: 38, borderRadius: 10, background: accent + '18',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.2rem',
        }}>{icon}</span>
        {g !== undefined && (
          <span style={{
            fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px',
            borderRadius: 20, background: g >= 0 ? '#dcfce7' : '#fee2e2',
            color: g >= 0 ? C.success : C.rose,
          }}>{pct(g)}</span>
        )}
      </div>
      <div style={{ fontSize: '1.55rem', fontWeight: 700, fontFamily: 'Oswald, sans-serif', color: C.navy, lineHeight: 1.1 }}>
        {value}
      </div>
      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {label}
      </div>
      {sub && <div style={{ fontSize: '0.75rem', color: C.muted }}>{sub}</div>}
    </div>
  );
}

/** Section title */
function SectionTitle({ children, action }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
      <h2 style={{
        fontFamily: 'Oswald, sans-serif', fontSize: '1.05rem', fontWeight: 700,
        color: C.navy, textTransform: 'uppercase', letterSpacing: '0.06em', margin: 0,
        borderLeft: `3px solid ${C.primary}`, paddingLeft: 10,
      }}>{children}</h2>
      {action}
    </div>
  );
}

/** Thin panel wrapper */
function Panel({ children, style = {} }) {
  return (
    <div style={{
      background: '#fff', borderRadius: 14, padding: '1.4rem',
      border: `1px solid ${C.border}`, boxShadow: '0 1px 4px rgba(0,0,0,.06)',
      ...style,
    }}>{children}</div>
  );
}

/** Canvas chart wrapper — destroys previous Chart.js instance before re-render */
function ChartCanvas({ id, builder, deps }) {
  const ref = useRef(null);
  const instanceRef = useRef(null);

  useEffect(() => {
    if (!ref.current || !window.Chart) return;
    if (instanceRef.current) { instanceRef.current.destroy(); }
    instanceRef.current = builder(ref.current);
    return () => { if (instanceRef.current) instanceRef.current.destroy(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return <canvas ref={ref} id={id} style={{ width: '100%' }} />;
}

// ─── Smart Summary generator (rule-based) ────────────────────────────────────
function generateSummary(kpi, topCategory) {
  const insights = [];
  if (kpi.revenue.monthlyGrowth > 0)
    insights.push(`📈 Revenue is up ${kpi.revenue.monthlyGrowth}% compared to last month.`);
  else if (kpi.revenue.monthlyGrowth < 0)
    insights.push(`📉 Revenue dipped ${Math.abs(kpi.revenue.monthlyGrowth)}% vs last month.`);
  if (topCategory)
    insights.push(`🏆 Top category this period: ${topCategory}.`);
  if (kpi.products.outOfStock > 0)
    insights.push(`⚠️ ${kpi.products.outOfStock} product(s) are out of stock.`);
  if (kpi.products.lowStock > 0)
    insights.push(`🟡 ${kpi.products.lowStock} product(s) are running low on stock (≤5 units).`);
  if (kpi.customers.newMonth > 0)
    insights.push(`👥 ${kpi.customers.newMonth} new customer(s) joined this month.`);
  if (kpi.orders.delivered > 0)
    insights.push(`✅ ${kpi.orders.delivered} order(s) successfully delivered.`);
  if (kpi.revenue.today === 0)
    insights.push(`💡 No sales recorded today yet.`);
  return insights;
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AdminAnalyticsScreen() {
  const [searchParams] = useSearchParams();
  const dateRange = searchParams.get('dateRange') || '30';
  const category = searchParams.get('category') || '';
  const orderStatus = searchParams.get('orderStatus') || '';

  const { state }    = useContext(Store);
  const { userInfo } = state;
  const authHeader   = useMemo(() => {
    return userInfo?.token
      ? { headers: { Authorization: `Bearer ${userInfo.token}` } }
      : null;
  }, [userInfo?.token]);

  // Data state
  const [kpi,       setKpi]     = useState(null);
  const [revenue,   setRevenue] = useState([]);
  const [recent,    setRecent]  = useState({ recentOrders: [], recentUsers: [] });
  const [loading,   setLoading] = useState(true);
  const [error,     setError]   = useState('');
  const [chartReady, setChartReady] = useState(false);

  // Load Chart.js once
  useEffect(() => { loadChartJs(() => setChartReady(true)); }, []);

  // Fetch all data
  const fetchAll = useCallback(async () => {
    if (!authHeader) {
      setLoading(false);
      setError('Admin authorization not available. Please sign in again.');
      return;
    }
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ days: dateRange });
    if (category) params.set('category', category);
    if (orderStatus) params.set('orderStatus', orderStatus);

    const requests = [
      { key: 'kpi',     url: `/api/analytics/kpi?${params.toString()}`,      setter: setKpi },
      { key: 'revenue', url: `/api/analytics/revenue?${params.toString()}`,  setter: setRevenue },
      { key: 'recent',  url: `/api/analytics/recent?${params.toString()}`,   setter: setRecent },
    ];

    const results = await Promise.allSettled(
      requests.map((req) => axios.get(req.url, authHeader))
    );

    const errors = [];
    results.forEach((result, index) => {
      const request = requests[index];
      if (result.status === 'fulfilled') {
        request.setter(result.value.data);
      } else {
        const err = result.reason;
        const message = err.response?.data?.message || err.message || 'Unknown error';
        errors.push(`${request.key}: ${message}`);
        console.error(`Analytics ${request.key} failed:`, err);
      }
    });

    if (errors.length > 0) {
      setError(errors.length === requests.length
        ? `Failed to load analytics. ${errors.join(' | ')}`
        : `Some analytics data failed to load. ${errors.join(' | ')}`
      );
    }
    setLoading(false);
  }, [authHeader, dateRange, category, orderStatus]);

  useEffect(() => {
    if (authHeader) fetchAll();
  }, [fetchAll, authHeader]);

  // ─── Chart builders ────────────────────────────────────────────────────────
  const buildRevenueChart = useCallback((canvas) => {
    const labels = revenue.map(r => shortDate(r.date));
    return new window.Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label:           'Revenue (PKR)',
          data:            revenue.map(r => r.revenue),
          borderColor:     C.primary,
          backgroundColor: C.primary + '18',
          tension:         0.4,
          fill:            true,
          pointRadius:     2,
          pointHoverRadius:5,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => `PKR ${ctx.parsed.y.toFixed(0)}` } } },
        scales: {
          y: { beginAtZero: true, grid: { color: '#f1f5f9' }, ticks: { callback: v => `${(v/1000).toFixed(0)}K` } },
          x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } },
        },
      },
    });
  }, [revenue]);

  const buildOrdersChart = useCallback((canvas) => {
    const labels = revenue.map(r => shortDate(r.date));
    return new window.Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label:           'Orders',
          data:            revenue.map(r => r.orders),
          backgroundColor: C.blue + 'cc',
          borderRadius:    4,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, grid: { color: '#f1f5f9' }, ticks: { precision: 0 } },
          x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } },
        },
      },
    });
  }, [revenue]);

  // ─── Render ────────────────────────────────────────────────────────────────
  const summary = kpi ? generateSummary(kpi) : [];

  const downloadCsv = () => {
    if (!revenue.length) return;
    const rows = revenue.map((item) => ({
      date: item.date,
      revenue: Number(item.revenue || 0).toFixed(2),
      orders: item.orders || 0,
    }));
    exportCSV(rows, `overview-${dateRange}d.csv`);
  };

  const downloadPdf = () => {
    if (!kpi && !revenue.length) return;
    exportPDFReport({
      title: `Analytics Overview (${dateRange} Days)`,
      metrics: [
        `Daily Revenue: ${kpi ? fmt(kpi.revenue.today) : 'N/A'}`,
        `Total Revenue: ${kpi ? fmt(kpi.revenue.total) : 'N/A'}`,
        `Monthly Revenue: ${kpi ? fmt(kpi.revenue.monthly) : 'N/A'}`,
        `Average Order Value: ${kpi ? fmt(kpi.orders.aov) : 'N/A'}`,
      ],
      headers: ['Date', 'Revenue', 'Orders'],
      rows: revenue.map((item) => [item.date, Number(item.revenue || 0).toFixed(2), String(item.orders || 0)]),
      filename: `overview-${dateRange}d.pdf`,
    });
  };

  return (
    <>
      <Helmet>
        <title>Admin — Analytics — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      {error && <div className="alert alert-danger mb-3" style={{ borderRadius: 10 }}>⚠️ {error}</div>}

      {loading ? (
        <div className="loading-spinner"><div className="spinner-ring"></div><span>Loading analytics overview…</span></div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: '1.5rem' }}>
            <KpiCard icon="🌤️" label="Daily Revenue" value={kpi ? fmt(kpi.revenue.today) : '—'} accent={C.success} />
            <KpiCard icon="💰" label="Total Revenue" value={kpi ? fmt(kpi.revenue.total) : '—'} accent={C.primary} />
            <KpiCard icon="📆" label="Monthly Revenue" value={kpi ? fmt(kpi.revenue.monthly) : '—'} growth={kpi?.revenue.monthlyGrowth} accent={C.blue} />
            <KpiCard icon="🧾" label="Avg Order Value" value={kpi ? fmt(kpi.orders.aov) : '—'} accent={C.amber} />
            <KpiCard icon="👥" label="New Customers" value={kpi ? kpi.customers.newMonth : '—'} accent={C.purple} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: '1.5rem' }}>
            <Panel>
              <SectionTitle
                action={
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={downloadCsv} style={{ border: `1px solid ${C.border}`, background: '#fff', borderRadius: 8, padding: '6px 10px', fontSize: '0.8rem', fontWeight: 700, color: C.navy, cursor: 'pointer' }}>CSV</button>
                    <button onClick={downloadPdf} style={{ border: `1px solid ${C.primary}`, background: C.primary, borderRadius: 8, padding: '6px 10px', fontSize: '0.8rem', fontWeight: 700, color: '#fff', cursor: 'pointer' }}>PDF</button>
                  </div>
                }
              >
                Snapshot
              </SectionTitle>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, minHeight: 240 }}>
                <div style={{ minHeight: 240 }}>
                  {chartReady && revenue.length > 0 ? (
                    <ChartCanvas id="overviewRevenueChart" builder={buildRevenueChart} deps={[revenue, chartReady]} />
                  ) : (
                    <p style={{ color: C.muted }}>Revenue chart unavailable.</p>
                  )}
                </div>
                <div style={{ minHeight: 240 }}>
                  {chartReady && revenue.length > 0 ? (
                    <ChartCanvas id="overviewOrdersChart" builder={buildOrdersChart} deps={[revenue, chartReady]} />
                  ) : (
                    <p style={{ color: C.muted }}>Orders chart unavailable.</p>
                  )}
                </div>
              </div>
            </Panel>
            <Panel>
              <SectionTitle>Quick Insights</SectionTitle>
              <div style={{ display: 'grid', gap: 10 }}>
                {summary.length > 0 ? summary.map((text, idx) => (
                  <div key={idx} style={{ padding: 14, borderRadius: 14, border: `1px solid ${C.border}`, background: '#f8fafc' }}>{text}</div>
                )) : (
                  <p style={{ color: C.muted }}>Insights appear after analytics data loads.</p>
                )}
              </div>
            </Panel>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Panel>
              <SectionTitle>Recent Orders</SectionTitle>
              <div style={{ display: 'grid', gap: 10 }}>
                {recent.recentOrders.length > 0 ? recent.recentOrders.slice(0, 5).map((order) => (
                  <div key={order._id} style={{ padding: 14, borderRadius: 14, border: `1px solid ${C.border}`, background: '#fff' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700, color: C.navy }}>{order.user?.name || 'Guest'}</div>
                        <div style={{ color: C.muted, fontSize: '0.85rem' }}>#{order._id.slice(-8).toUpperCase()} · {new Date(order.createdAt).toLocaleDateString()}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 700, color: C.navy }}>PKR {order.totalPrice?.toFixed(0)}</div>
                        <div style={{ color: C.muted, fontSize: '0.8rem' }}>{order.status}</div>
                      </div>
                    </div>
                  </div>
                )) : <p style={{ color: C.muted }}>No recent orders available.</p>}
              </div>
            </Panel>

            <Panel>
              <SectionTitle>Recent Customers</SectionTitle>
              <div style={{ display: 'grid', gap: 10 }}>
                {recent.recentUsers.length > 0 ? recent.recentUsers.slice(0, 5).map((user) => (
                  <div key={user._id} style={{ padding: 14, borderRadius: 14, border: `1px solid ${C.border}`, background: '#fff' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700, color: C.navy }}>{user.name}</div>
                        <div style={{ color: C.muted, fontSize: '0.85rem' }}>{user.email}</div>
                      </div>
                      <div style={{ color: C.muted, fontSize: '0.8rem' }}>{new Date(user.createdAt).toLocaleDateString()}</div>
                    </div>
                  </div>
                )) : <p style={{ color: C.muted }}>No new customer activity yet.</p>}
              </div>
            </Panel>
          </div>
        </>
      )}
    </>
  );
}