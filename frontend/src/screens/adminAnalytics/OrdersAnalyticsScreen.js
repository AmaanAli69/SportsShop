import React, { useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { Store } from '../../Store';
import { C, loadChartJs, Panel, SectionTitle, ChartCanvas } from './AnalyticsShared';

function buildStatusChart(canvas, orderStatus) {
  return new window.Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: orderStatus.map((entry) => entry.status),
      datasets: [{
        data: orderStatus.map((entry) => entry.count),
        backgroundColor: orderStatus.map((entry) => {
          const palette = {
            unpaid: '#fb7185',
            paid: '#2563eb',
            processing: '#d97706',
            shipped: '#0284c7',
            delivered: '#16a34a',
          };
          return palette[entry.status] || C.muted;
        }),
        borderColor: '#fff',
        borderWidth: 2,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { color: C.navy } },
      },
      cutout: '62%',
    },
  });
}

export default function OrdersAnalyticsScreen() {
  const [searchParams] = useSearchParams();
  const dateRange = searchParams.get('dateRange') || '30';
  const category = searchParams.get('category') || '';
  const orderStatusFilter = searchParams.get('orderStatus') || '';

  const { state } = useContext(Store);
  const { userInfo } = state;
  const authHeader = useMemo(
    () => (userInfo?.token ? { headers: { Authorization: `Bearer ${userInfo.token}` } } : null),
    [userInfo?.token]
  );

  const [orderStatus, setOrderStatus] = useState([]);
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
        if (orderStatusFilter) params.set('orderStatus', orderStatusFilter);

        const { data } = await axios.get(`/api/analytics/order-status?${params.toString()}`, authHeader);
        setOrderStatus(data);
      } catch (err) {
        setError('Unable to load order status analytics.');
      }
    };
    fetch();
  }, [authHeader, dateRange, category, orderStatusFilter]);

  return (
    <>
      <Helmet>
        <title>Admin — Order Analytics — SportsShop</title>
      </Helmet>
      {error && <div className="alert alert-danger mb-3">⚠️ {error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: '1.5rem' }}>
        <Panel>
          <SectionTitle>Order Status Distribution</SectionTitle>
          <div style={{ height: 300 }}>
            {chartReady && orderStatus.length > 0 ? (
              <ChartCanvas id="orderStatusChart" builder={(canvas) => buildStatusChart(canvas, orderStatus)} deps={[orderStatus, chartReady]} />
            ) : (
              <p style={{ color: C.muted }}>Loading status distribution…</p>
            )}
          </div>
        </Panel>
        <Panel>
          <SectionTitle
            action={
              orderStatus.length > 0 && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => {
                      const rows = orderStatus.map((s) => ({
                        Status: s.status,
                        Orders: s.count,
                      }));
                      import('./AnalyticsShared').then(({ exportCSV }) =>
                        exportCSV(rows, 'order-health.csv')
                      );
                    }}
                  >
                    Export CSV
                  </button>
                  <button
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => {
                      const headers = ['Status', 'Orders'];
                      const rows = orderStatus.map((s) => [s.status, s.count]);
                      import('./AnalyticsShared').then(({ exportPDFReport }) =>
                        exportPDFReport({
                          title: 'Order Health',
                          headers,
                          rows,
                          filename: 'order-health.pdf',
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
            Order Health
          </SectionTitle>
          <div style={{ display: 'grid', gap: 10 }}>
            {orderStatus.map((status) => (
              <div key={status.status} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ color: C.navy, fontWeight: 700, textTransform: 'capitalize' }}>{status.status}</div>
                <div style={{ color: C.muted }}>{status.count} orders</div>
              </div>
            ))}
            {orderStatus.length === 0 && <p style={{ color: C.muted }}>No order status data available yet.</p>}
          </div>
        </Panel>
      </div>

      <Panel>
        <SectionTitle>Order Fulfillment Notes</SectionTitle>
        <div style={{ color: C.muted, fontSize: '0.95rem', lineHeight: 1.7 }}>
          <p>Use order status distributions to identify bottlenecks in your fulfillment pipeline.</p>
          <ul style={{ paddingLeft: 20, margin: 0 }}>
            <li>High unpaid counts may indicate checkout or payment gateway issues.</li>
            <li>Large processing volumes can mean capacity or shipping delays.</li>
            <li>Delivered orders are a strong signal that the fulfillment process is healthy.</li>
          </ul>
        </div>
      </Panel>
    </>
  );
}
