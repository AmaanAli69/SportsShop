import React, { useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { Store } from '../../Store';
import { C, pct, fmt, generateSummary, loadChartJs, Panel, SectionTitle, ChartCanvas } from './AnalyticsShared';

function buildTrendChart(canvas, data) {
  return new window.Chart(canvas, {
    type: 'line',
    data: {
      labels: data.map((item) => item.date),
      datasets: [{
        label: 'Revenue',
        data: data.map((item) => item.revenue),
        borderColor: C.primary,
        backgroundColor: C.primary + '18',
        tension: 0.35,
        fill: true,
        pointRadius: 2,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, grid: { color: '#f1f5f9' } },
        x: { grid: { display: false }, ticks: { maxTicksLimit: 9 } },
      },
    },
  });
}

export default function TrendsAnalyticsScreen() {
  const [searchParams] = useSearchParams();
  const dateRange = searchParams.get('dateRange') || '30';
  const category = searchParams.get('category') || '';
  const orderStatus = searchParams.get('orderStatus') || '';

  const { state } = useContext(Store);
  const { userInfo } = state;
  const authHeader = useMemo(
    () => (userInfo?.token ? { headers: { Authorization: `Bearer ${userInfo.token}` } } : null),
    [userInfo?.token]
  );

  const [kpi, setKpi] = useState(null);
  const [revenue, setRevenue] = useState([]);
  const [categories, setCategories] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [trendingProducts, setTrendingProducts] = useState([]);
  const [likelyToTrend, setLikelyToTrend] = useState([]);
  const [error, setError] = useState('');
  const [chartReady, setChartReady] = useState(false);

  useEffect(() => { loadChartJs(() => setChartReady(true)); }, []);

  useEffect(() => {
    const fetch = async () => {
      if (!authHeader) return;
      setError('');
      const params = new URLSearchParams({ days: dateRange });
      if (category) params.set('category', category);
      if (orderStatus) params.set('orderStatus', orderStatus);

      const topViewsParams = new URLSearchParams({ limit: '5' });
      if (category) topViewsParams.set('category', category);

      const requests = [
        { key: 'kpi', req: axios.get(`/api/analytics/kpi?${params.toString()}`, authHeader) },
        { key: 'revenue', req: axios.get(`/api/analytics/revenue?${params.toString()}`, authHeader) },
        { key: 'categories', req: axios.get(`/api/analytics/categories?${params.toString()}`, authHeader) },
        { key: 'top-products', req: axios.get(`/api/analytics/top-products?limit=5&${params.toString()}`, authHeader) },
        { key: 'trending-products', req: axios.get(`/api/analytics/trending-products?limit=5&${params.toString()}`, authHeader) },
        { key: 'top-views', req: axios.get(`/api/analytics/top-views?${topViewsParams.toString()}`, authHeader) },
      ];

      const results = await Promise.allSettled(requests.map((item) => item.req));
      const failed = [];

      results.forEach((result, index) => {
        const key = requests[index].key;
        if (result.status === 'fulfilled') {
          if (key === 'kpi') setKpi(result.value.data);
          if (key === 'revenue') setRevenue(result.value.data);
          if (key === 'categories') setCategories(result.value.data);
          if (key === 'top-products') setTopProducts(result.value.data);
          if (key === 'trending-products') setTrendingProducts(result.value.data);
          if (key === 'top-views') setLikelyToTrend(result.value.data);
        } else {
          failed.push(key);
        }
      });

      if (failed.length > 0) {
        setError(`Some trends analytics failed to load: ${failed.join(', ')}.`);
      }
    };
    fetch();
  }, [authHeader, dateRange, category, orderStatus]);

  const insights = generateSummary(kpi, categories[0]?.category);

  return (
    <>
      <Helmet>
        <title>Admin — Trends & Insights — SportsShop</title>
      </Helmet>
      {error && <div className="alert alert-danger mb-3">⚠️ {error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: '1.5rem' }}>
        <Panel>
          <SectionTitle>Top Category</SectionTitle>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: C.navy }}>{categories[0]?.category || '—'}</div>
          <div style={{ color: C.muted, marginTop: 6, fontSize: '0.9rem' }}>{categories[0] ? `${fmt(categories[0].revenue)} revenue` : 'No data'}</div>
        </Panel>
        <Panel>
          <SectionTitle>Monthly Growth</SectionTitle>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: C.success }}>{kpi ? pct(kpi.revenue.monthlyGrowth) : '—'}</div>
          <div style={{ color: C.muted, marginTop: 6, fontSize: '0.9rem' }}>vs prior month</div>
        </Panel>
        <Panel>
          <SectionTitle>Inventory Alert</SectionTitle>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: kpi?.products.outOfStock > 0 ? C.rose : C.success }}>
            {kpi ? kpi.products.outOfStock : '—'}
          </div>
          <div style={{ color: C.muted, marginTop: 6, fontSize: '0.9rem' }}>Out of stock</div>
        </Panel>
      </div>

      {/* Trend Chart - Smaller */}
      <Panel style={{ marginBottom: '1.5rem' }}>
        <SectionTitle>Revenue Trend ({dateRange}D)</SectionTitle>
        <div style={{ height: 200 }}>
          {chartReady && revenue.length > 0 ? (
            <ChartCanvas id="trendRevenueChart" builder={(canvas) => buildTrendChart(canvas, revenue)} deps={[revenue, chartReady]} />
          ) : (
            <p style={{ color: C.muted }}>Loading trend chart…</p>
          )}
        </div>
      </Panel>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: '1.5rem' }}>
        {/* Category-wise Trend */}
        <Panel>
          <SectionTitle>Category Trends</SectionTitle>
          {categories.length > 0 ? (
            <div style={{ display: 'grid', gap: 8 }}>
              {categories.slice(0, 5).map((cat, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${C.border}` }}>
                  <div style={{ color: C.navy, fontWeight: 600 }}>{cat.category}</div>
                  <div style={{ color: C.success, fontWeight: 700 }}>{fmt(cat.revenue)}</div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: C.muted }}>No category data available.</p>
          )}
        </Panel>

        {/* Top Selling Products */}
        <Panel>
          <SectionTitle>Top Selling Products</SectionTitle>
          {topProducts.length > 0 ? (
            <div style={{ display: 'grid', gap: 8 }}>
              {topProducts.slice(0, 5).map((product, idx) => (
                <div key={product._id || idx} style={{ padding: '8px 0', borderBottom: `1px solid ${C.border}` }}>
                  <div style={{ color: C.navy, fontWeight: 600, fontSize: '0.9rem' }}>{idx + 1}. {product.name}</div>
                  <div style={{ color: C.muted, fontSize: '0.8rem', marginTop: 4 }}>
                    {product.orders} orders • {fmt(product.revenue)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: C.muted }}>No product data available.</p>
          )}
        </Panel>
      </div>

      {/* Trending Products */}
      <Panel style={{ marginBottom: '1.5rem' }}>
        <SectionTitle>🔥 Currently Trending</SectionTitle>
        {trendingProducts.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
            {trendingProducts.map((product, idx) => (
              <div key={product._id || idx} style={{
                padding: 12,
                borderRadius: 12,
                border: `1px solid ${C.border}`,
                background: '#f8fafc',
                display: 'flex',
                flexDirection: 'column',
              }}>
                <div style={{ fontSize: '0.8rem', color: C.primary, fontWeight: 700 }}>#{idx + 1} Trending</div>
                <div style={{ fontWeight: 700, color: C.navy, fontSize: '0.9rem', marginTop: 6 }}>{product.name}</div>
                <div style={{ color: C.muted, fontSize: '0.75rem', marginTop: 4 }}>{product.orders} orders</div>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: C.muted }}>No trending products yet.</p>
        )}
      </Panel>

      {/* Likely to Trend Soon */}
      <Panel style={{ marginBottom: '1.5rem' }}>
        <SectionTitle>👀 Likely to Trend Soon</SectionTitle>
        <div style={{ fontSize: '0.85rem', color: C.muted, marginBottom: '1rem' }}>Based on view count and engagement</div>
        {likelyToTrend.length > 0 ? (
          <div style={{ display: 'grid', gap: 10 }}>
            {likelyToTrend.map((product, idx) => (
              <div key={product._id || idx} style={{
                padding: 12,
                borderRadius: 12,
                border: `1px solid ${C.border}`,
                background: '#f8fafc',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
                <div>
                  <div style={{ fontWeight: 700, color: C.navy }}>{product.name}</div>
                  <div style={{ color: C.muted, fontSize: '0.85rem', marginTop: 4 }}>Category: {product.category}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: C.amber }}>👁️ {product.views || 0}</div>
                  <div style={{ color: C.muted, fontSize: '0.75rem', marginTop: 2 }}>views</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: C.muted }}>No view data available yet.</p>
        )}
      </Panel>

      {/* Smart Insights */}
      <Panel>
        <SectionTitle>💡 Smart Insights</SectionTitle>
        <div style={{ display: 'grid', gap: 10 }}>
          {insights.length > 0 ? (
            insights.map((insight, index) => (
              <div key={index} style={{ padding: 12, borderRadius: 12, background: '#f8fafc', border: `1px solid ${C.border}`, fontSize: '0.9rem' }}>
                {insight}
              </div>
            ))
          ) : (
            <p style={{ color: C.muted }}>Insights will populate once sales and inventory data are available.</p>
          )}
        </div>
      </Panel>
    </>
  );
}

