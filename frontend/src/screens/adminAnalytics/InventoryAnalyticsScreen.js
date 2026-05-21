import React, { useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { Store } from '../../Store';
import { C, Panel, SectionTitle } from './AnalyticsShared';

export default function InventoryAnalyticsScreen() {
  const [searchParams] = useSearchParams();
  const category = searchParams.get('category') || '';

  const { state } = useContext(Store);
  const { userInfo } = state;
  const authHeader = useMemo(
    () => (userInfo?.token ? { headers: { Authorization: `Bearer ${userInfo.token}` } } : null),
    [userInfo?.token]
  );

  const [inventory, setInventory] = useState({ lowStock: [], outOfStock: [] });
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchInventory = async () => {
      if (!authHeader) return;
      setError('');
      try {
        const params = new URLSearchParams();
        if (category) params.set('category', category);

        const { data } = await axios.get(`/api/analytics/inventory${params.toString() ? `?${params.toString()}` : ''}`, authHeader);
        setInventory(data);
      } catch (err) {
        setError('Unable to load inventory analytics.');
      }
    };
    fetchInventory();
  }, [authHeader, category]);

  return (
    <>
      <Helmet>
        <title>Admin — Inventory Analytics — SportsShop</title>
      </Helmet>
      {error && <div className="alert alert-danger mb-3">⚠️ {error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: '1.5rem' }}>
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
            Low Stock Products
          </SectionTitle>
          {inventory.lowStock.length > 0 ? (
            inventory.lowStock.slice(0, 8).map((product) => (
              <div key={product._id} style={{ padding: 12, borderRadius: 14, border: `1px solid ${C.border}`, marginBottom: 10 }}>
                <div style={{ fontWeight: 700, color: C.navy }}>{product.name}</div>
                <div style={{ fontSize: '0.85rem', color: C.muted }}>{product.category}</div>
                <div style={{ marginTop: 6, fontWeight: 700, color: C.amber }}>{product.countInStock} left</div>
              </div>
            ))
          ) : (
            <p style={{ color: C.muted }}>No low stock items.</p>
          )}
        </Panel>

        <Panel>
          <SectionTitle>Out of Stock</SectionTitle>
          {inventory.outOfStock.length > 0 ? (
            inventory.outOfStock.slice(0, 8).map((product) => (
              <div key={product._id} style={{ padding: 12, borderRadius: 14, border: `1px solid ${C.border}`, marginBottom: 10, background: '#fff6f6' }}>
                <div style={{ fontWeight: 700, color: C.navy }}>{product.name}</div>
                <div style={{ fontSize: '0.85rem', color: C.muted }}>{product.category}</div>
              </div>
            ))
          ) : (
            <p style={{ color: C.muted }}>No out of stock items.</p>
          )}
        </Panel>
      </div>

      <Panel>
        <SectionTitle>Inventory Health</SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14 }}>
          <div style={{ padding: 16, borderRadius: 16, border: `1px solid ${C.border}`, background: '#fff' }}>
            <div style={{ fontSize: '0.75rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Low Stock</div>
            <div style={{ marginTop: 8, fontSize: '1.4rem', fontWeight: 700, color: C.amber }}>{inventory.lowStock.length}</div>
          </div>
          <div style={{ padding: 16, borderRadius: 16, border: `1px solid ${C.border}`, background: '#fff' }}>
            <div style={{ fontSize: '0.75rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Out of Stock</div>
            <div style={{ marginTop: 8, fontSize: '1.4rem', fontWeight: 700, color: C.rose }}>{inventory.outOfStock.length}</div>
          </div>
        </div>

        <div style={{ marginTop: 16, color: C.muted, fontSize: '0.95rem' }}>
          Inventory analytics helps you identify supply risks before they impact order fulfillment. Keep this page updated as inventory levels change.
        </div>
      </Panel>
    </>
  );
}
