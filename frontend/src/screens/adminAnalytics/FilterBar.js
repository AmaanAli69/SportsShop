import React from 'react';
import { C } from './AnalyticsShared';

export default function FilterBar({
  filters,
  onFiltersChange,
  showCategories = true,
  showOrderStatus = true,
  categories = [],
  orderStatuses = [],
}) {
  const handleDateRangeChange = (e) => {
    onFiltersChange({ ...filters, dateRange: e.target.value });
  };

  const handleCategoryChange = (e) => {
    onFiltersChange({ ...filters, category: e.target.value });
  };

  const handleOrderStatusChange = (e) => {
    onFiltersChange({ ...filters, orderStatus: e.target.value });
  };

  const dateRangeOptions = [
    { value: '7', label: 'Last 7 Days' },
    { value: '30', label: 'Last 30 Days' },
    { value: '90', label: 'Last 90 Days' },
    { value: '365', label: 'Last Year' },
  ];

  const statusSource = orderStatuses.length
    ? orderStatuses
    : ['unpaid', 'paid', 'processing', 'shipped', 'delivered'];

  const orderStatusOptions = [
    { value: '', label: 'All Status' },
    ...statusSource.map((value) => ({
      value,
      label: value.charAt(0).toUpperCase() + value.slice(1),
    })),
  ];

  const categoryOptions = [
    { value: '', label: 'All Categories' },
    ...categories.map((value) => ({ value, label: value })),
  ];

  return (
    <div style={{
      background: '#fff',
      borderRadius: 14,
      padding: '1.2rem',
      border: `1px solid ${C.border}`,
      marginBottom: '1.5rem',
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: 12,
    }}>
      {/* Date Range Filter */}
      <div>
        <label style={{ fontSize: '0.78rem', fontWeight: 700, color: C.muted, textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
          📅 Date Range
        </label>
        <select
          value={filters.dateRange || '30'}
          onChange={handleDateRangeChange}
          style={{
            width: '100%',
            padding: '8px 12px',
            borderRadius: 8,
            border: `1px solid ${C.border}`,
            fontFamily: 'inherit',
            fontSize: '0.9rem',
            color: C.navy,
            cursor: 'pointer',
            background: '#fff',
          }}
        >
          {dateRangeOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* Category Filter */}
      {showCategories && (
        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: C.muted, textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
            📦 Category
          </label>
          <select
            value={filters.category || ''}
            onChange={handleCategoryChange}
            style={{
              width: '100%',
              padding: '8px 12px',
              borderRadius: 8,
              border: `1px solid ${C.border}`,
              fontFamily: 'inherit',
              fontSize: '0.9rem',
              color: C.navy,
              cursor: 'pointer',
              background: '#fff',
            }}
          >
            {categoryOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      )}

      {/* Order Status Filter */}
      {showOrderStatus && (
        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: C.muted, textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
            📋 Order Status
          </label>
          <select
            value={filters.orderStatus || ''}
            onChange={handleOrderStatusChange}
            style={{
              width: '100%',
              padding: '8px 12px',
              borderRadius: 8,
              border: `1px solid ${C.border}`,
              fontFamily: 'inherit',
              fontSize: '0.9rem',
              color: C.navy,
              cursor: 'pointer',
              background: '#fff',
            }}
          >
            {orderStatusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      )}

      {/* Reset Button */}
      <div style={{ display: 'flex', alignItems: 'flex-end' }}>
        <button
          onClick={() => onFiltersChange({ dateRange: '30', category: '', orderStatus: '' })}
          style={{
            width: '100%',
            padding: '8px 12px',
            borderRadius: 8,
            border: `1px solid ${C.primary}`,
            background: C.primary,
            color: '#fff',
            fontWeight: 700,
            cursor: 'pointer',
            fontSize: '0.9rem',
            transition: 'opacity 0.2s',
          }}
          onMouseEnter={(e) => e.target.style.opacity = '0.9'}
          onMouseLeave={(e) => e.target.style.opacity = '1'}
        >
          🔄 Reset
        </button>
      </div>
    </div>
  );
}
