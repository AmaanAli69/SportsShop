import React, { useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { Store } from '../../Store';
import { C, fmt, loadChartJs, Panel, SectionTitle, KpiCard, ChartCanvas, exportCSV, exportPDFReport } from './AnalyticsShared';

function buildRevenueChart(canvas, data) {
  const labels = data.map((item) => item.date);
  return new window.Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Revenue',
          data: data.map((item) => item.revenue),
          borderColor: C.primary,
          backgroundColor: C.primary + '18',
          tension: 0.35,
          fill: true,
          pointRadius: 2,
        },
      ],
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

function buildOrdersChart(canvas, data) {
  const labels = data.map((item) => item.date);
  return new window.Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Orders',
          data: data.map((item) => item.orders),
          backgroundColor: C.blue + 'cc',
          borderRadius: 6,
        },
      ],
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

export default function RevenueAnalyticsScreen() {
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
  const [error, setError] = useState('');
  const [chartReady, setChartReady] = useState(false);

  useEffect(() => { loadChartJs(() => setChartReady(true)); }, []);

  useEffect(() => {
    const fetch = async () => {
      if (!authHeader) return;
      setError('');
      try {
        const params = new URLSearchParams({ days: dateRange });
        if (category) params.set('category', category);
        if (orderStatus) params.set('orderStatus', orderStatus);
        const [kpiRes, revenueRes] = await Promise.all([
          axios.get(`/api/analytics/kpi?${params.toString()}`, authHeader),
          axios.get(`/api/analytics/revenue?${params.toString()}`, authHeader),
        ]);
        setKpi(kpiRes.data);
        setRevenue(revenueRes.data);
      } catch (err) {
        setError('Unable to load revenue analytics.');
      }
    };
    fetch();
  }, [authHeader, dateRange, category, orderStatus]);

  const downloadCsv = () => {
    if (!revenue.length) return;
    const rows = revenue.map((item) => ({
      date: item.date,
      revenue: Number(item.revenue || 0).toFixed(2),
      orders: item.orders || 0,
    }));
    exportCSV(rows, `revenue-${dateRange}d.csv`);
  };

  const downloadPdf = () => {
    if (!kpi && !revenue.length) return;
    exportPDFReport({
      title: `Revenue Analytics (${dateRange} Days)`,
      metrics: [
        `Daily Revenue: ${kpi ? fmt(kpi.revenue.today) : 'N/A'}`,
        `Weekly Revenue: ${kpi ? fmt(kpi.revenue.weekly) : 'N/A'}`,
        `Monthly Revenue: ${kpi ? fmt(kpi.revenue.monthly) : 'N/A'}`,
        `Total Revenue: ${kpi ? fmt(kpi.revenue.total) : 'N/A'}`,
        `Average Order Value: ${kpi ? fmt(kpi.orders.aov) : 'N/A'}`,
      ],
      headers: ['Date', 'Revenue', 'Orders'],
      rows: revenue.map((item) => [item.date, Number(item.revenue || 0).toFixed(2), String(item.orders || 0)]),
      filename: `revenue-${dateRange}d.pdf`,
    });
  };

  return (
    <>
      <Helmet>
        <title>Admin — Revenue Analytics — SportsShop</title>
      </Helmet>
      {error && <div className="alert alert-danger mb-3">⚠️ {error}</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: '1.5rem' }}>
        <KpiCard icon="🌤️" label="Daily Revenue" value={kpi ? fmt(kpi.revenue.today) : '…'} sub="Today" />
        <KpiCard icon="💰" label="Total Revenue" value={kpi ? fmt(kpi.revenue.total) : '…'} sub="All-time sales" />
        <KpiCard icon="📆" label="Monthly Revenue" value={kpi ? fmt(kpi.revenue.monthly) : '…'} growth={kpi?.revenue.monthlyGrowth} sub="Last 30 days" />
        <KpiCard icon="📅" label="Weekly Revenue" value={kpi ? fmt(kpi.revenue.weekly) : '…'} sub="Last 7 days" />
        <KpiCard icon="🧾" label="Avg Order Value" value={kpi ? fmt(kpi.orders.aov) : '…'} sub="Paid orders only" />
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
            Revenue Trend ({dateRange}D)
          </SectionTitle>
          <div style={{ height: 280 }}>
            {chartReady && revenue.length > 0 ? (
              <ChartCanvas id="revChart" builder={(canvas) => buildRevenueChart(canvas, revenue)} deps={[revenue, chartReady]} />
            ) : (
              <p style={{ color: C.muted }}>Loading revenue chart…</p>
            )}
          </div>
        </Panel>
        <Panel>
          <SectionTitle>Orders Trend</SectionTitle>
          <div style={{ height: 280 }}>
            {chartReady && revenue.length > 0 ? (
              <ChartCanvas id="ordersStream" builder={(canvas) => buildOrdersChart(canvas, revenue)} deps={[revenue, chartReady]} />
            ) : (
              <p style={{ color: C.muted }}>Loading order trends…</p>
            )}
          </div>
        </Panel>
      </div>

      <Panel>
        <SectionTitle>Revenue Summary</SectionTitle>
        <div style={{ display: 'grid', gap: 10, fontSize: '0.95rem', color: C.muted }}>
          <p>Revenue analytics helps you understand seasonal demand, pricing trends, and performance versus previous periods. Use this section to spot growth patterns and compare daily sales momentum.</p>
          <ul style={{ margin: 0, paddingLeft: 20, color: C.muted }}>
            <li>Revenue chart covers the selected period and surfaces order volume alongside daily totals.</li>
            <li>Average order value and monthly revenue are derived from paid order history.</li>
            <li>Refresh after order imports or inventory updates to keep the graph aligned with live sales.</li>
          </ul>
        </div>
      </Panel>
    </>
  );
}

