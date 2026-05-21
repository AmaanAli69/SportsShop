import React, { useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { Store } from '../../Store';
import { C, loadChartJs, Panel, SectionTitle, ChartCanvas } from './AnalyticsShared';

function buildCustomerChart(canvas, growth) {
  return new window.Chart(canvas, {
    type: 'line',
    data: {
      labels: growth.map((item) => item.date),
      datasets: [{
        label: 'New Customers',
        data: growth.map((item) => item.count),
        borderColor: C.purple,
        backgroundColor: C.purple + '1f',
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

export default function CustomersAnalyticsScreen() {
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

  const [userGrowth, setUserGrowth] = useState([]);
  const [topCustomers, setTopCustomers] = useState([]);
  const [error, setError] = useState('');
  const [chartReady, setChartReady] = useState(false);

  useEffect(() => { loadChartJs(() => setChartReady(true)); }, []);

  useEffect(() => {
    const fetch = async () => {
      if (!authHeader) return;
      setError('');
      const customerParams = new URLSearchParams({ days: dateRange });
      const topCustomerParams = new URLSearchParams({ days: dateRange });
      if (category) topCustomerParams.set('category', category);
      if (orderStatus) topCustomerParams.set('orderStatus', orderStatus);

      const requests = [
        { key: 'user-growth', req: axios.get(`/api/analytics/user-growth?${customerParams.toString()}`, authHeader) },
        { key: 'top-customers', req: axios.get(`/api/analytics/top-customers?limit=8&${topCustomerParams.toString()}`, authHeader) },
      ];

      const results = await Promise.allSettled(requests.map((item) => item.req));
      const failed = [];

      results.forEach((result, index) => {
        const key = requests[index].key;
        if (result.status === 'fulfilled') {
          if (key === 'user-growth') setUserGrowth(result.value.data);
          if (key === 'top-customers') setTopCustomers(result.value.data);
        } else {
          failed.push(key);
        }
      });

      if (failed.length > 0) {
        setError(`Some customer analytics failed to load: ${failed.join(', ')}.`);
      }
    };
    fetch();
  }, [authHeader, dateRange, category, orderStatus]);

  return (
    <>
      <Helmet>
        <title>Admin — Customer Analytics — SportsShop</title>
      </Helmet>
      {error && <div className="alert alert-danger mb-3">⚠️ {error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: '1.5rem' }}>
        <Panel>
          <SectionTitle>Customer Growth</SectionTitle>
          <div style={{ minHeight: 260 }}>
            {chartReady && userGrowth.length > 0 ? (
              <ChartCanvas id="customerGrowthChart" builder={(canvas) => buildCustomerChart(canvas, userGrowth)} deps={[userGrowth, chartReady]} />
            ) : (
              <p style={{ color: C.muted }}>Loading customer trend…</p>
            )}
          </div>
        </Panel>
        <Panel>
          <SectionTitle
            action={
              topCustomers.length > 0 && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => {
                      const rows = topCustomers.map((c, idx) => ({
                        '#': idx + 1,
                        Name: c.name,
                        Email: c.email,
                        Orders: c.orders,
                        Spent: c.spent,
                      }));
                      import('./AnalyticsShared').then(({ exportCSV }) =>
                        exportCSV(rows, 'top-buyers.csv')
                      );
                    }}
                  >
                    Export CSV
                  </button>
                  <button
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => {
                      const headers = ['#', 'Name', 'Email', 'Orders', 'Spent'];
                      const rows = topCustomers.map((c, idx) => [
                        idx + 1,
                        c.name,
                        c.email,
                        c.orders,
                        c.spent,
                      ]);
                      import('./AnalyticsShared').then(({ exportPDFReport }) =>
                        exportPDFReport({
                          title: 'Top Buyers',
                          headers,
                          rows,
                          filename: 'top-buyers.pdf',
                        })
                      );
                    }}
                  >
                    Export PDF
                  </button>
                </div>
              )
            }
          >
            Top Buyers
          </SectionTitle>
          <div style={{ display: 'grid', gap: 10 }}>
            {topCustomers.map((customer, idx) => (
              <div key={customer._id} style={{ padding: 12, borderRadius: 14, background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, color: C.navy }}>{customer.name}</div>
                  <div style={{ color: C.muted, fontSize: '0.85rem' }}>{customer.email}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, color: C.success }}>{customer.orders} orders</div>
                  <div style={{ color: C.muted, fontSize: '0.85rem' }}>{customer.spent ? customer.spent.toFixed(0) : 0} PKR</div>
                </div>
              </div>
            ))}
            {topCustomers.length === 0 && <p style={{ color: C.muted }}>No top buyer data available yet.</p>}
          </div>
        </Panel>
      </div>

      <Panel>
        <SectionTitle>Customer Activity</SectionTitle>
        <p style={{ color: C.muted, fontSize: '0.95rem', lineHeight: 1.7 }}>
          Monitor new customer acquisition and repeat purchase behavior. This section helps you track whether marketing and retention programs are driving sustainable growth.
        </p>
      </Panel>
    </>
  );
}
