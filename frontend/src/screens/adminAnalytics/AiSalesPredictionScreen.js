import React, { useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { Store } from '../../Store';
import { C, fmt, Panel, SectionTitle, KpiCard } from './AnalyticsShared';

function ProductTable({ title, rows, emptyText, rightColumnLabel = '30D Sales' }) {
  return (
    <Panel>
      <SectionTitle>{title}</SectionTitle>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ background: C.surface2 }}>
              {['Product', 'Category', rightColumnLabel, 'Stock'].map((label) => (
                <th
                  key={label}
                  style={{
                    textAlign: 'left',
                    padding: 12,
                    fontSize: '0.78rem',
                    color: C.muted,
                    letterSpacing: '0.05em',
                  }}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row._id} style={{ borderBottom: `1px solid ${C.border}` }}>
                <td style={{ padding: 12, fontWeight: 700, color: C.navy }}>{row.name}</td>
                <td style={{ padding: 12, color: C.muted }}>{row.category || 'Uncategorized'}</td>
                <td style={{ padding: 12 }}>{row.salesSignal ?? row.sold30Days ?? 0}</td>
                <td style={{ padding: 12 }}>{row.countInStock ?? 0}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} style={{ padding: 16, color: C.muted, textAlign: 'center' }}>{emptyText}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}


export default function AiSalesPredictionScreen() {
  const [searchParams] = useSearchParams();
  const category = searchParams.get('category') || '';
  const dateRange = searchParams.get('dateRange') || '30';

  const { state } = useContext(Store);
  const { userInfo } = state;

  const authHeader = useMemo(
    () => (userInfo?.token ? { headers: { Authorization: `Bearer ${userInfo.token}` } } : null),
    [userInfo?.token]
  );

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [windowUsed, setWindowUsed] = useState('');

  // Helper to pick the window text
  function getWindowText(days) {
    if (days <= 7) return 'last 7 days';
    if (days <= 30) return 'last 30 days';
    if (days <= 90) return 'last 90 days';
    if (days <= 365) return 'last 1 year';
    return 'all-time';
  }

  useEffect(() => {
    const fetchPrediction = async () => {
      if (!authHeader) {
        setError('Admin authorization not available. Please sign in again.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');

        const params = new URLSearchParams();
        if (category) {
          params.set('category', category);
        }
        if (dateRange) {
          params.set('dateRange', dateRange);
        }

        const url = `/api/admin/ai-sales-prediction${params.toString() ? `?${params.toString()}` : ''}`;
        const res = await axios.get(url, authHeader);
        setData(res.data);

        // Infer window used from the prediction values
        // If all values are zero, fallback to filter
        let used = 'last 1 year';
        if (dateRange === '7') used = 'last 7 days';
        else if (dateRange === '90') used = 'last 90 days';
        else if (dateRange === '365') used = 'last 1 year';

        // If backend returns a topSellingProducts array with nonzero salesSignal, infer window
        // Otherwise, fallback to filter
        if (res.data && Array.isArray(res.data.trendingProducts) && res.data.trendingProducts.length > 0) {
          // If any trending product has salesSignal > 0, use the filter window
          const maxSignal = Math.max(...res.data.trendingProducts.map(p => p.salesSignal || 0));
          if (maxSignal > 0) {
            used = getWindowText(Number(dateRange));
          } else {
            used = 'all-time';
          }
        }
        setWindowUsed(used);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load AI sales prediction.');
      } finally {
        setLoading(false);
      }
    };

    fetchPrediction();
  }, [authHeader, category, dateRange]);

  // Fancy subtitle for KPI cards
  const fancySubtitle = `Projection based on ${windowUsed}`;

  return (
    <>
      <Helmet>
        <title>Admin - AI Sales Prediction - SportsShop</title>
      </Helmet>

      {error && <div className="alert alert-danger mb-3">{error}</div>}

      {loading ? (
        <div className="loading-spinner" style={{ marginTop: 16 }}>
          <div className="spinner-ring"></div>
          <span>Generating AI prediction...</span>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
            <span style={{ fontSize: '0.98rem', color: C.muted, fontWeight: 700, letterSpacing: '0.03em', background: '#f3f4f6', borderRadius: 8, padding: '6px 16px' }}>
              Data window used: <span style={{ color: C.primary }}>{windowUsed}</span>
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: '1.5rem' }}>
            <KpiCard icon="📅" label="Predicted Revenue Next 7 Days" value={fmt(data?.predictedRevenue7Days || 0)} sub={fancySubtitle} />
            <KpiCard icon="🧾" label="Predicted Orders Next 7 Days" value={String(data?.predictedOrders7Days || 0)} sub={fancySubtitle} />
            <KpiCard icon="🗓️" label="Predicted Revenue Next 30 Days" value={fmt(data?.predictedRevenue30Days || 0)} sub={fancySubtitle} />
            <KpiCard icon="📦" label="Predicted Orders Next 30 Days" value={String(data?.predictedOrders30Days || 0)} sub={fancySubtitle} />
            <KpiCard icon="🏆" label="Top Predicted Category" value={data?.topPredictedCategory || 'N/A'} sub="Highest recent demand" />
          </div>

          <Panel style={{ marginBottom: '1.5rem' }}>
            <SectionTitle>AI Summary</SectionTitle>
            <p style={{ margin: 0, color: C.navy, lineHeight: 1.55 }}>
              {data?.aiSummary
                ? data.aiSummary.replace(/last 30 days|last 90 days|last 1 year|all-time/gi, windowUsed)
                : 'No AI summary available yet.'}
            </p>
          </Panel>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: '1.5rem' }}>
            <ProductTable
              title="Top Selling Products"
              rows={data?.topSellingProducts || []}
              emptyText="No top-selling products found from existing orders."
              rightColumnLabel="Sales Signal"
            />
            <ProductTable
              title="Trending Products"
              rows={data?.trendingProducts || []}
              emptyText="No trending products found from current order data."
              rightColumnLabel="Sales Signal"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16, marginBottom: '1.5rem' }}>
            <ProductTable
              title="Slow Selling Products"
              rows={data?.slowSellingProducts || []}
              emptyText="No slow-selling products currently detected."
              rightColumnLabel="Sales Signal"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16, marginBottom: '1.5rem' }}>
            <ProductTable
              title="Low Stock Risk Products"
              rows={data?.lowStockRiskProducts || []}
              emptyText="No low-stock risks found right now."
              rightColumnLabel="Sales Signal"
            />
          </div>

          <Panel>
            <SectionTitle>Stock Recommendations</SectionTitle>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ background: C.surface2 }}>
                    {['Product', 'Action', 'Category', 'Recommended Add Units', 'Reason'].map((label) => (
                      <th
                        key={label}
                        style={{ textAlign: 'left', padding: 12, fontSize: '0.78rem', color: C.muted, letterSpacing: '0.05em' }}
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(data?.stockRecommendations || []).map((item, idx) => (
                    <tr key={`${item.productId}-${idx}`} style={{ borderBottom: `1px solid ${C.border}` }}>
                      <td style={{ padding: 12, fontWeight: 700 }}>{item.productName}</td>
                      <td style={{ padding: 12, textTransform: 'capitalize' }}>{item.action}</td>
                      <td style={{ padding: 12 }}>{item.category || 'Uncategorized'}</td>
                      <td style={{ padding: 12 }}>{item.recommendedAddUnits || 0}</td>
                      <td style={{ padding: 12, color: C.muted }}>{item.reason}</td>
                    </tr>
                  ))}
                  {(data?.stockRecommendations || []).length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ padding: 16, color: C.muted, textAlign: 'center' }}>
                        No stock recommendations available from current data.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </>
  );
}
