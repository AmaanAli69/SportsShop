import React, { useEffect, useRef } from 'react';
import { Chart, registerables } from 'chart.js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

Chart.register(...registerables);
// Make Chart available on window so builder functions in screens can use new window.Chart(...)
if (!window.Chart) window.Chart = Chart;

export const C = {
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
  shadow:   '0 1px 4px rgba(0,0,0,.06)',
};

export const fmt = (n) =>
  n >= 1_000_000
    ? `PKR ${(n / 1_000_000).toFixed(1)}M`
    : n >= 1_000
    ? `PKR ${(n / 1_000).toFixed(1)}K`
    : `PKR ${Number(n).toFixed(0)}`;

export const shortDate = (iso) => {
  const d = new Date(iso);
  return `${d.getDate()}/${d.getMonth() + 1}`;
};

export const pct = (n) => (n >= 0 ? `+${n}%` : `${n}%`);

// Chart.js is now imported from npm — this is a synchronous no-op kept for API compatibility
export function loadChartJs(cb) {
  cb();
}

export function Panel({ children, style = {} }) {
  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 18,
        padding: '1.4rem',
        border: `1px solid ${C.border}`,
        boxShadow: C.shadow,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children, action }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
      <h2
        style={{
          fontFamily: 'Oswald, sans-serif',
          fontSize: '1rem',
          fontWeight: 700,
          color: C.navy,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          margin: 0,
          borderLeft: `3px solid ${C.primary}`,
          paddingLeft: 10,
        }}
      >
        {children}
      </h2>
      {action}
    </div>
  );
}

export function KpiCard({ icon, label, value, sub, growth, accent = C.primary }) {
  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 16,
        padding: '1.3rem 1.4rem',
        border: `1px solid ${C.border}`,
        boxShadow: C.shadow,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: accent + '18',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.2rem',
          }}
        >
          {icon}
        </span>
        {growth !== undefined && (
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: 20,
              background: growth >= 0 ? '#dcfce7' : '#fee2e2',
              color: growth >= 0 ? C.success : C.rose,
            }}
          >
            {pct(growth)}
          </span>
        )}
      </div>
      <div style={{ fontSize: '1.55rem', fontWeight: 700, fontFamily: 'Oswald, sans-serif', color: C.navy, lineHeight: 1.1 }}>
        {value}
      </div>
      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {label}
      </div>
      {sub && <div style={{ fontSize: '0.78rem', color: C.muted }}>{sub}</div>}
    </div>
  );
}

export function ChartCanvas({ id, builder, deps }) {
  const ref = useRef(null);
  const instanceRef = useRef(null);

  useEffect(() => {
    if (!ref.current || !window.Chart) return;
    if (instanceRef.current) {
      instanceRef.current.destroy();
    }
    instanceRef.current = builder(ref.current);
    return () => {
      if (instanceRef.current) {
        instanceRef.current.destroy();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return <canvas ref={ref} id={id} style={{ width: '100%', height: '100%' }} />;
}

export function exportCSV(rows, filename) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]).join(',');
  const lines = rows.map((r) => Object.values(r).map((v) => `"${v}"`).join(','));
  const blob = new Blob([[headers, ...lines].join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportPDFReport({ title, metrics = [], headers = [], rows = [], filename = 'analytics-report.pdf' }) {
  const doc = new jsPDF();
  let y = 16;

  doc.setFontSize(16);
  doc.text(title || 'Analytics Report', 14, y);
  y += 8;

  doc.setFontSize(10);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, y);
  y += 8;

  metrics.forEach((line) => {
    doc.text(String(line), 14, y);
    y += 6;
  });

  if (headers.length && rows.length) {
    autoTable(doc, {
      startY: y + 2,
      head: [headers],
      body: rows,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [232, 65, 10] },
    });
  }

  doc.save(filename);
}

export function generateSummary(kpi, topCategory) {
  const insights = [];
  if (!kpi) return insights;
  if (kpi.revenue.monthlyGrowth > 0) insights.push(`Revenue is up ${kpi.revenue.monthlyGrowth}% versus last month.`);
  else if (kpi.revenue.monthlyGrowth < 0) insights.push(`Revenue is down ${Math.abs(kpi.revenue.monthlyGrowth)}% versus last month.`);
  if (topCategory) insights.push(`Top performing category this period: ${topCategory}.`);
  if (kpi.products.outOfStock > 0) insights.push(`${kpi.products.outOfStock} product(s) are out of stock.`);
  if (kpi.products.lowStock > 0) insights.push(`${kpi.products.lowStock} product(s) are low on stock.`);
  if (kpi.customers.newMonth > 0) insights.push(`${kpi.customers.newMonth} new customer(s) joined this month.`);
  return insights;
}
