import React from 'react';
import { NavLink } from 'react-router-dom';

export default function AdminPanelHeader({ active = '' }) {
  const linkClass = (key) => `admin-topbar-link${active === key ? ' active' : ''}`;

  return (
    <>
      <div className="admin-topbar">
        <div className="admin-topbar-title">⚙️ Admin Panel · 📊 Analytics</div>
        <div className="admin-topbar-links">
          <NavLink to="/admin/analytics/overview" className={linkClass('analytics')}>📊 Analytics</NavLink>
          <NavLink to="/admin/products" className={linkClass('products')}>📦 Products</NavLink>
          <NavLink to="/admin/product-drafts" className={linkClass('drafts')}>✨ AI Drafts</NavLink>
          <NavLink to="/admin/orders" className={linkClass('orders')}>📋 Orders</NavLink>
          <NavLink to="/admin/users" className={linkClass('users')}>👥 Users</NavLink>
          <NavLink to="/products" className={linkClass('store')}>🛍️ View Store</NavLink>
        </div>
      </div>
      <div className="admin-section-header" style={{ marginBottom: '0.75rem' }}>
        <h1 className="admin-section-title">📊 Analytics Dashboard</h1>
      </div>
    </>
  );
}
