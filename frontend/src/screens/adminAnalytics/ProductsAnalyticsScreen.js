import React, { useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { Store } from '../../Store';
import { C, fmt, loadChartJs, Panel, SectionTitle, ChartCanvas } from './AnalyticsShared';

function buildCategoryChart(canvas, data) {
  const palette = [C.primary, C.blue, C.success, C.amber, C.purple, C.cyan, C.rose, '#f59e0b', '#10b981'];
  return new window.Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: data.map((item) => item.category),
      datasets: [{
        data: data.map((item) => item.revenue),
        backgroundColor: palette.slice(0, data.length),
        borderColor: '#fff',
        borderWidth: 2,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom', labels: { color: C.navy, font: { size: 11 } } } },
      cutout: '62%',
    },
  });
}

export default function ProductsAnalyticsScreen() {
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

  const [categories, setCategories] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [inventory, setInventory] = useState({ lowStock: [], outOfStock: [] });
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

      const inventoryParams = new URLSearchParams();
      if (category) inventoryParams.set('category', category);

      const requests = [
        { key: 'categories', req: axios.get(`/api/analytics/categories?${params.toString()}`, authHeader) },
        { key: 'top-products', req: axios.get(`/api/analytics/top-products?limit=8&${params.toString()}`, authHeader) },
        { key: 'inventory', req: axios.get(`/api/analytics/inventory${inventoryParams.toString() ? `?${inventoryParams.toString()}` : ''}`, authHeader) },
      ];

      const results = await Promise.allSettled(requests.map((item) => item.req));
      const failed = [];

      results.forEach((result, index) => {
        const key = requests[index].key;
        if (result.status === 'fulfilled') {
          if (key === 'categories') setCategories(result.value.data);
          if (key === 'top-products') setTopProducts(result.value.data);
          if (key === 'inventory') setInventory(result.value.data);
        } else {
          failed.push(key);
        }
      });

      if (failed.length > 0) {
        setError(`Some product analytics failed to load: ${failed.join(', ')}.`);
      }
    };
    fetch();
  }, [authHeader, dateRange, category, orderStatus]);

  return (
    <>
      <Helmet>
        <title>Admin — Product Analytics — SportsShop</title>
      </Helmet>
      {error && <div className="alert alert-danger mb-3">⚠️ {error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: '1.5rem' }}>
        <Panel>
          <SectionTitle>Category Performance</SectionTitle>
          <div style={{ height: 200 }}>
            {chartReady && categories.length > 0 ? (
              <ChartCanvas id="catPerfChart" builder={(canvas) => buildCategoryChart(canvas, categories)} deps={[categories, chartReady]} />
            ) : (
              <p style={{ color: C.muted }}>Waiting for category data…</p>
            )}
          </div>
        </Panel>
        <Panel>
          <SectionTitle>Stock Alerts</SectionTitle>
          {inventory.outOfStock.length > 0 ? (
            <div style={{ marginBottom: 12 }}>
              <strong style={{ color: C.rose }}>Out of Stock</strong> — {inventory.outOfStock.length} product(s)
            </div>
          ) : (
            <div style={{ color: C.success, fontWeight: 700, marginBottom: 12 }}>No products currently out of stock.</div>
          )}
          {inventory.lowStock.length > 0 ? (
            <div>
              <strong style={{ color: C.amber }}>Low Stock</strong> — {inventory.lowStock.length} product(s)
            </div>
          ) : (
            <div style={{ color: C.success, fontWeight: 700 }}>No low-stock warnings.</div>
          )}
        </Panel>
      </div>

      <Panel style={{ marginBottom: '1.5rem' }}>
        <SectionTitle
          action={
            topProducts.length > 0 && (
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => {
                    const rows = topProducts.map((p, idx) => ({
                      '#': idx + 1,
                      Product: p.name,
                      Category: p.category,
                      Units: p.units,
                      Revenue: p.revenue,
                    }));
                    import('./AnalyticsShared').then(({ exportCSV }) =>
                      exportCSV(rows, 'top-selling-products.csv')
                    );
                  }}
                >
                  Export CSV
                </button>
                <button
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => {
                    const headers = ['#', 'Product', 'Category', 'Units', 'Revenue'];
                    const rows = topProducts.map((p, idx) => [
                      idx + 1,
                      p.name,
                      p.category,
                      p.units,
                      p.revenue,
                    ]);
                    import('./AnalyticsShared').then(({ exportPDFReport }) =>
                      exportPDFReport({
                        title: 'Top Selling Products',
                        headers,
                        rows,
                        filename: 'top-selling-products.pdf',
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
          Top Selling Products
        </SectionTitle>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ background: C.surface2 }}>
                {['#', 'Product', 'Category', 'Units', 'Revenue'].map((label) => (
                  <th key={label} style={{ textAlign: 'left', padding: 12, fontSize: '0.78rem', color: C.muted, letterSpacing: '0.05em' }}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topProducts.map((product, idx) => (
                <tr key={product._id} style={{ borderBottom: `1px solid ${C.border}` }}>
                  <td style={{ padding: 12, fontWeight: 700 }}>{idx + 1}</td>
                  <td style={{ padding: 12 }}>{product.name}</td>
                  <td style={{ padding: 12, color: C.muted }}>{product.category}</td>
                  <td style={{ padding: 12, fontWeight: 700 }}>{product.units}</td>
                  <td style={{ padding: 12, fontWeight: 700, color: C.success }}>{fmt(product.revenue)}</td>
                </tr>
              ))}
              {topProducts.length === 0 && (
                <tr><td colSpan={5} style={{ padding: 18, textAlign: 'center', color: C.muted }}>No top product data available yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel>
        <SectionTitle
          action={
            (inventory.lowStock.length > 0 || inventory.outOfStock.length > 0) && (
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => {
                    const rows = [
                      ...inventory.outOfStock.map((item) => ({
                        Type: 'Out of Stock',
                        Product: item.name,
                        Category: item.category,
                        'Count In Stock': 0,
                      })),
                      ...inventory.lowStock.map((item) => ({
                        Type: 'Low Stock',
                        Product: item.name,
                        Category: item.category,
                        'Count In Stock': item.countInStock,
                      })),
                    ];
                    import('./AnalyticsShared').then(({ exportCSV }) =>
                      exportCSV(rows, 'inventory-alerts.csv')
                    );
                  }}
                >
                  Export CSV
                </button>
                <button
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => {
                    const headers = ['Type', 'Product', 'Category', 'Count In Stock'];
                    const rows = [
                      ...inventory.outOfStock.map((item) => [
                        'Out of Stock',
                        item.name,
                        item.category,
                        0,
                      ]),
                      ...inventory.lowStock.map((item) => [
                        'Low Stock',
                        item.name,
                        item.category,
                        item.countInStock,
                      ]),
                    ];
                    import('./AnalyticsShared').then(({ exportPDFReport }) =>
                      exportPDFReport({
                        title: 'Inventory Alerts',
                        headers,
                        rows,
                        filename: 'inventory-alerts.pdf',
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
          Inventory Snapshot
        </SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <h3 style={{ marginBottom: 12, color: C.navy }}>Out of Stock</h3>
            {inventory.outOfStock.slice(0, 5).map((item) => (
              <div key={item._id} style={{ marginBottom: 10, padding: 10, borderRadius: 12, background: '#fff6f6', border: `1px solid ${C.rose + '33'}` }}>
                <div style={{ fontWeight: 700 }}>{item.name}</div>
                <div style={{ fontSize: '0.85rem', color: C.muted }}>{item.category}</div>
              </div>
            ))}
            {inventory.outOfStock.length === 0 && <p style={{ color: C.muted }}>No out of stock alerts.</p>}
          </div>
          <div>
            <h3 style={{ marginBottom: 12, color: C.navy }}>Low Stock</h3>
            {inventory.lowStock.slice(0, 5).map((item) => (
              <div key={item._id} style={{ marginBottom: 10, padding: 10, borderRadius: 12, background: '#fffaf0', border: `1px solid ${C.amber + '33'}` }}>
                <div style={{ fontWeight: 700 }}>{item.name}</div>
                <div style={{ fontSize: '0.85rem', color: C.muted }}>{item.countInStock} left</div>
              </div>
            ))}
            {inventory.lowStock.length === 0 && <p style={{ color: C.muted }}>No low stock alerts.</p>}
          </div>
        </div>
      </Panel>
    </>
  );
}
