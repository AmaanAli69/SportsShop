import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Container } from 'react-bootstrap';
import { useContext } from 'react';
import { Store, StoreProvider } from './Store';
import Header from './components/Header';
import Footer from './components/Footer';
import HomeScreen from './screens/HomeScreen';
import ProductScreen from './screens/ProductScreen';
import CartScreen from './screens/CartScreen';
import SigninScreen from './screens/SigninScreen';
import RegisterScreen from './screens/RegisterScreen';
import ProfileScreen from './screens/ProfileScreen';
import ShippingScreen from './screens/ShippingScreen';
import PaymentScreen from './screens/PaymentScreen';
import PlaceOrderScreen from './screens/PlaceOrderScreen';
import OrderScreen from './screens/OrderScreen';
import OrderHistoryScreen from './screens/OrderHistoryScreen';
import WishlistScreen from './screens/WishlistScreen';
import AdminProductListScreen from './screens/AdminProductListScreen';
import AdminProductEditScreen from './screens/AdminProductEditScreen';
import AdminOrderListScreen from './screens/AdminOrderListScreen';
import AdminUserListScreen from './screens/AdminUserListScreen';
import AdminProductDraftListScreen from './screens/AdminProductDraftListScreen';
import AdminProductDraftEditScreen from './screens/AdminProductDraftEditScreen';
import LandingScreen from './screens/LandingScreen';
import ChatBot from './components/ChatBot';
import './App.css';
import AdminAnalyticsShell from './screens/AdminAnalyticsShell';

function PrivateRoute({ children }) {
  const { state } = useContext(Store);
  const location = useLocation();
  return state.userInfo
    ? children
    : <Navigate to={`/signin?redirect=${encodeURIComponent(location.pathname)}`} replace />;
}

function AdminRoute({ children }) {
  const { state } = useContext(Store);
  return state.userInfo?.isAdmin
    ? children
    : <Navigate to="/signin" replace />;
}

function AppRoutes() {
  return (
    <>
      <Header />
      <main className="py-3">
        <Container>
          <Routes>
            {/* Public */}
            <Route path="/"           element={<LandingScreen />} />
            <Route path="/products"   element={<HomeScreen />} />
            <Route path="/product/:id" element={<ProductScreen />} />
            <Route path="/signin"     element={<SigninScreen />} />
            <Route path="/register"   element={<RegisterScreen />} />

            {/* Private — must be logged in */}
            <Route path="/cart"       element={<PrivateRoute><CartScreen /></PrivateRoute>} />
            <Route path="/profile"    element={<PrivateRoute><ProfileScreen /></PrivateRoute>} />
            <Route path="/shipping"   element={<PrivateRoute><ShippingScreen /></PrivateRoute>} />
            <Route path="/payment"    element={<PrivateRoute><PaymentScreen /></PrivateRoute>} />
            <Route path="/placeorder" element={<PrivateRoute><PlaceOrderScreen /></PrivateRoute>} />
            <Route path="/order/:id"  element={<PrivateRoute><OrderScreen /></PrivateRoute>} />
            <Route path="/orderhistory" element={<PrivateRoute><OrderHistoryScreen /></PrivateRoute>} />
            <Route path="/wishlist"   element={<PrivateRoute><WishlistScreen /></PrivateRoute>} />

            {/* Admin — must be admin */}
            <Route path="/admin/products"         element={<AdminRoute><AdminProductListScreen /></AdminRoute>} />
            <Route path="/admin/product/:id/edit" element={<AdminRoute><AdminProductEditScreen /></AdminRoute>} />
            <Route path="/admin/orders"           element={<AdminRoute><AdminOrderListScreen /></AdminRoute>} />
            <Route path="/admin/users"            element={<AdminRoute><AdminUserListScreen /></AdminRoute>} />
            <Route path="/admin/analytics/*"      element={<AdminRoute><AdminAnalyticsShell /></AdminRoute>} />
            <Route path="/admin/product-drafts"              element={<AdminRoute><AdminProductDraftListScreen /></AdminRoute>} />
            <Route path="/admin/product-drafts/:id/edit"     element={<AdminRoute><AdminProductDraftEditScreen /></AdminRoute>} />

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Container>
      </main>
      <Footer />
      <ChatBot />
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <AppRoutes />
      </StoreProvider>
    </BrowserRouter>
  );
}

export default App;
