import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import CustomerLayout from './layouts/CustomerLayout.jsx';
import ShopLayout from './layouts/ShopLayout.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { FullPageSpinner } from './components/Feedback.jsx';

const Home = lazy(() => import('./pages/Home.jsx'));
const Search = lazy(() => import('./pages/Search.jsx'));
const ProductDetail = lazy(() => import('./pages/ProductDetail.jsx'));
const Shops = lazy(() => import('./pages/Shops.jsx'));
const ShopDetail = lazy(() => import('./pages/ShopDetail.jsx'));
const Cart = lazy(() => import('./pages/Cart.jsx'));
const Orders = lazy(() => import('./pages/Orders.jsx'));
const OrderDetail = lazy(() => import('./pages/OrderDetail.jsx'));
const Account = lazy(() => import('./pages/Account.jsx'));
const Favorites = lazy(() => import('./pages/Favorites.jsx'));
const Notifications = lazy(() => import('./pages/Notifications.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword.jsx'));
const ResetPassword = lazy(() => import('./pages/ResetPassword.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const Dashboard = lazy(() => import('./pages/shop/Dashboard.jsx'));
const Products = lazy(() => import('./pages/shop/Products.jsx'));
const ProductForm = lazy(() => import('./pages/shop/ProductForm.jsx'));
const ShopOrders = lazy(() => import('./pages/shop/ShopOrders.jsx'));
const ShopProfile = lazy(() => import('./pages/shop/ShopProfile.jsx'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin.jsx'));
const AdminShops = lazy(() => import('./pages/admin/AdminShops.jsx'));

export default function App() {
  return (
    <Suspense fallback={<FullPageSpinner />}>
      <Routes>
        <Route element={<CustomerLayout />}>
          <Route index element={<Home />} />
          <Route path="search" element={<Search />} />
          <Route path="products/:id" element={<ProductDetail />} />
          <Route path="shops" element={<Shops />} />
          <Route path="shops/:id" element={<ShopDetail />} />
          <Route element={<ProtectedRoute roles={['customer']} />}>
            <Route path="cart" element={<Cart />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="account" element={<Account />} />
            <Route path="favorites" element={<Favorites />} />
            <Route path="notifications" element={<Notifications />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route element={<AuthLayout />}>
          <Route path="login" element={<Login />} />
          <Route path="admin/login" element={<AdminLogin />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route path="register" element={<Navigate to="/register/customer" replace />} />
          <Route path="register/:role" element={<Register />} />
        </Route>

        <Route path="shop" element={<ProtectedRoute roles={['shopkeeper']}><ShopLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="products/new" element={<ProductForm />} />
          <Route path="products/:id/edit" element={<ProductForm />} />
          <Route path="orders" element={<ShopOrders />} />
          <Route path="orders/:id" element={<OrderDetail />} />
          <Route path="profile" element={<ShopProfile />} />
        </Route>

        <Route path="admin" element={<ProtectedRoute roles={['admin']} />}>
          <Route index element={<Navigate to="shops" replace />} />
          <Route path="shops" element={<AdminShops />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
