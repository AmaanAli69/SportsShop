import React, { Suspense, useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { NavLink, Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import FilterBar from './adminAnalytics/FilterBar';
import { Store } from '../Store';
import AdminPanelHeader from '../components/AdminPanelHeader';

const AnalyticsOverviewScreen = React.lazy(() => import('./AdminAnalyticsScreen'));
const RevenueAnalyticsScreen = React.lazy(() => import('./adminAnalytics/RevenueAnalyticsScreen'));
const ProductsAnalyticsScreen = React.lazy(() => import('./adminAnalytics/ProductsAnalyticsScreen'));
const OrdersAnalyticsScreen = React.lazy(() => import('./adminAnalytics/OrdersAnalyticsScreen'));
const CustomersAnalyticsScreen = React.lazy(() => import('./adminAnalytics/CustomersAnalyticsScreen'));
const InventoryAnalyticsScreen = React.lazy(() => import('./adminAnalytics/InventoryAnalyticsScreen'));
const TrendsAnalyticsScreen = React.lazy(() => import('./adminAnalytics/TrendsAnalyticsScreen'));
const AiSalesPredictionScreen = React.lazy(() => import('./adminAnalytics/AiSalesPredictionScreen'));

const tabs = [
  { to: '/admin/analytics/overview', label: 'Overview' },
  { to: '/admin/analytics/revenue', label: 'Revenue' },
  { to: '/admin/analytics/products', label: 'Products' },
  { to: '/admin/analytics/orders', label: 'Orders' },
  { to: '/admin/analytics/customers', label: 'Customers' },
  { to: '/admin/analytics/inventory', label: 'Inventory' },
  { to: '/admin/analytics/trends', label: 'Trends' },
  { to: '/admin/analytics/ai-sales-prediction', label: 'AI Sales' },
];

export default function AdminAnalyticsShell() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { state } = useContext(Store);
  const { userInfo } = state;

  const authHeader = useMemo(
    () => (userInfo?.token ? { headers: { Authorization: `Bearer ${userInfo.token}` } } : null),
    [userInfo?.token]
  );

  const [filters, setFilters] = useState({
    dateRange: searchParams.get('dateRange') || '30',
    category: searchParams.get('category') || '',
    orderStatus: searchParams.get('orderStatus') || '',
  });
  const [filterOptions, setFilterOptions] = useState({ categories: [], orderStatuses: [] });

  useEffect(() => {
    const fetchFilterOptions = async () => {
      if (!authHeader) return;
      try {
        const { data } = await axios.get('/api/analytics/filter-options', authHeader);
        setFilterOptions({
          categories: Array.isArray(data.categories) ? data.categories : [],
          orderStatuses: Array.isArray(data.orderStatuses) ? data.orderStatuses : [],
        });
      } catch {
        setFilterOptions({ categories: [], orderStatuses: [] });
      }
    };

    fetchFilterOptions();
  }, [authHeader]);

  const handleFiltersChange = (newFilters) => {
    setFilters(newFilters);
    setSearchParams({
      dateRange: newFilters.dateRange || '30',
      category: newFilters.category || '',
      orderStatus: newFilters.orderStatus || '',
    });
  };

  return (
    <>
      <Helmet>
        <title>Admin — Analytics — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <AdminPanelHeader active="analytics" />

      <div className="analytics-tabs">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={`${tab.to}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`}
            className={({ isActive }) => `analytics-tab${isActive ? ' active' : ''}`}
          >
            {tab.label}
          </NavLink>
        ))}
      </div>

      <FilterBar
        filters={filters}
        onFiltersChange={handleFiltersChange}
        categories={filterOptions.categories}
        orderStatuses={filterOptions.orderStatuses}
      />

      <Suspense fallback={<div className="loading-spinner" style={{ marginTop: 24 }}><div className="spinner-ring"></div><span>Loading analytics section…</span></div>}>
        <Routes>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<AnalyticsOverviewScreen />} />
          <Route path="revenue" element={<RevenueAnalyticsScreen />} />
          <Route path="products" element={<ProductsAnalyticsScreen />} />
          <Route path="orders" element={<OrdersAnalyticsScreen />} />
          <Route path="customers" element={<CustomersAnalyticsScreen />} />
          <Route path="inventory" element={<InventoryAnalyticsScreen />} />
          <Route path="trends" element={<TrendsAnalyticsScreen />} />
          <Route path="ai-sales-prediction" element={<AiSalesPredictionScreen />} />
          <Route path="*" element={<Navigate to="overview" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}

