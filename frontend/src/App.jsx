import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider, useDispatch } from 'react-redux';
import store from './store';
import { useAuth } from './store/hooks';
import { fetchCurrentUser } from './store/slices/authSlice';
import { fetchCart } from './store/slices/cartSlice';

// Layouts
import CustomerLayout from './components/layout/CustomerLayout';
import SuperAdminLayout from './components/layout/SuperAdminLayout';
import ShopAdminLayout from './components/layout/ShopAdminLayout';
import ScrollToTop from './components/common/ScrollToTop';

// Customer Pages
import HomePage from './pages/customer/HomePage';
import ShopsPage from './pages/customer/ShopsPage';
import ShopDetailPage from './pages/customer/ShopDetailPage';
import ProductsPage from './pages/customer/ProductsPage';
import ProductDetailPage from './pages/customer/ProductDetailPage';
import CartPage from './pages/customer/CartPage';
import CheckoutPage from './pages/customer/CheckoutPage';
import MyOrdersPage from './pages/customer/MyOrdersPage';
import OrderDetailPage from './pages/customer/OrderDetailPage';
import ProfilePage from './pages/customer/ProfilePage';
import LoginPage from './pages/customer/LoginPage';
import RegisterPage from './pages/customer/RegisterPage';
import NewShopkeeperPage from './pages/customer/NewShopkeeperPage';
import CouponsPage from './pages/customer/CouponsPage';
import CustomerCarePage from './pages/customer/CustomerCarePage';

// Super Admin Pages
import SuperAdminDashboard from './pages/admin/SuperAdminDashboard';
import SuperAdminShops from './pages/admin/SuperAdminShops';
import SuperAdminUsers from './pages/admin/SuperAdminUsers';
import SuperAdminCategories from './pages/admin/SuperAdminCategories';
import SuperAdminOrders from './pages/admin/SuperAdminOrders';
import SuperAdminReports from './pages/admin/SuperAdminReports';
import SuperAdminSettings from './pages/admin/SuperAdminSettings';
import SuperAdminSections from './pages/admin/SuperAdminSections';

// Shop Admin Pages
import ShopAdminDashboard from './pages/shop/ShopAdminDashboard';
import ShopAdminProfile from './pages/shop/ShopAdminProfile';
import ShopAdminProducts from './pages/shop/ShopAdminProducts';
import ShopAdminProductForm from './pages/shop/ShopAdminProductForm';
import ShopAdminInventory from './pages/shop/ShopAdminInventory';
import ShopAdminOrders from './pages/shop/ShopAdminOrders';
import ShopAdminCoupons from './pages/shop/ShopAdminCoupons';
import ShopAdminReviews from './pages/shop/ShopAdminReviews';
import ShopAdminCategories from './pages/shop/ShopAdminCategories';

// AppInitializer dispatches initial session verification and cart load
const AppInitializer = ({ children }) => {
  const dispatch = useDispatch();
  const { token, isAuthenticated } = useAuth();

  useEffect(() => {
    if (token) {
      dispatch(fetchCurrentUser());
    }
  }, [dispatch, token]);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchCart());
    }
  }, [dispatch, isAuthenticated]);

  return children;
};

function App() {
  return (
    <Provider store={store}>
      <AppInitializer>
        <Router>
          <ScrollToTop />
          <Routes>
            {/* Customer Public & Account Routes */}
            <Route path="/" element={<CustomerLayout />}>
              <Route index element={<HomePage />} />
              <Route path="shops" element={<ShopsPage />} />
              <Route path="shops/:slug" element={<ShopDetailPage />} />
              <Route path="products" element={<ProductsPage />} />
              <Route path="products/:slug" element={<ProductDetailPage />} />
              <Route path="cart" element={<CartPage />} />
              <Route path="checkout" element={<CheckoutPage />} />
              <Route path="my-orders" element={<MyOrdersPage />} />
              <Route path="orders/:id" element={<OrderDetailPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="newshopkeeper" element={<NewShopkeeperPage />} />
              <Route path="coupons" element={<CouponsPage />} />
              <Route path="customer-care" element={<CustomerCarePage />} />
              <Route path="helpline" element={<CustomerCarePage />} />
            </Route>

            {/* Super Admin Protected Routes */}
            <Route path="/admin" element={<SuperAdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<SuperAdminDashboard />} />
              <Route path="shops" element={<SuperAdminShops />} />
              <Route path="users" element={<SuperAdminUsers />} />
              <Route path="categories" element={<SuperAdminCategories />} />
              <Route path="orders" element={<SuperAdminOrders />} />
              <Route path="reports" element={<SuperAdminReports />} />
              <Route path="sections" element={<SuperAdminSections />} />
              <Route path="settings" element={<SuperAdminSettings />} />
            </Route>

            {/* Shop Admin Protected Routes */}
            <Route path="/shop" element={<ShopAdminLayout />}>
              <Route index element={<Navigate to="/shop/dashboard" replace />} />
              <Route path="dashboard" element={<ShopAdminDashboard />} />
              <Route path="profile" element={<ShopAdminProfile />} />
              <Route path="products" element={<ShopAdminProducts />} />
              <Route path="products/new" element={<ShopAdminProductForm />} />
              <Route path="products/edit/:id" element={<ShopAdminProductForm />} />
              <Route path="categories" element={<ShopAdminCategories />} />
              <Route path="inventory" element={<ShopAdminInventory />} />
              <Route path="orders" element={<ShopAdminOrders />} />
              <Route path="coupons" element={<ShopAdminCoupons />} />
              <Route path="reviews" element={<ShopAdminReviews />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </AppInitializer>
    </Provider>
  );
}

export default App;
