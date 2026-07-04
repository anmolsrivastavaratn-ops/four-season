import React, { lazy, Suspense } from 'react';
import { HashRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';

// Context Providers
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { OrderProvider } from './context/OrderContext';
import { CartProvider } from './context/CartContext';

// Guards & Layouts
import ProtectedRoute from './components/ProtectedRoute';
import Sidebar from './components/Sidebar';
import { PageLoader } from './components/LoadingSpinner';
import ErrorBoundary from './components/ErrorBoundary';

// Customer Pages
import Menu from './pages/customer/Menu';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Admin Dashboard Pages
import Dashboard from './pages/admin/Dashboard';
import Orders from './pages/admin/Orders';
import MenuManagement from './pages/admin/MenuManagement';
import Categories from './pages/admin/Categories';
import QRGenerator from './pages/admin/QRGenerator';
import LoyaltyOffers from './pages/admin/LoyaltyOffers';
import Profile from './pages/admin/Profile';
import Settings from './pages/admin/Settings';

// Layout wrapper for all Admin dashboard subroutes
const AdminLayout = () => {
  return (
    <div className="min-h-screen bg-[#FFFDF9] flex flex-col lg:flex-row relative">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-y-auto max-h-screen no-scrollbar bg-[#FFFDF9] admin-light-override">
        <Outlet />
      </main>
    </div>
  );
};

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <ErrorBoundary>
          <Router>
            <Suspense fallback={<PageLoader message="Loading page..." />}>
              <Routes>
                {/* PUBLIC AUTHENTICATION ROUTES */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* CUSTOMER DIGITAL MENU ROUTE (Cart & Checkout logic active) */}
                <Route 
                  path="/menu/:slug" 
                  element={
                    <CartProvider>
                      <Menu />
                    </CartProvider>
                  } 
                />

                {/* PROTECTED RESTAURANT ADMIN DASHBOARD ROUTES */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute>
                      <OrderProvider>
                        <AdminLayout />
                      </OrderProvider>
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="orders" element={<Orders />} />
                  <Route path="menu" element={<MenuManagement />} />
                  <Route path="categories" element={<Categories />} />
                  <Route path="tables" element={<QRGenerator />} />
                  <Route path="loyalty" element={<LoyaltyOffers />} />
                  <Route path="profile" element={<Profile />} />
                  <Route path="settings" element={<Settings />} />
                </Route>

                {/* DEFAULT REDIRECT ROOT */}
                <Route path="/" element={<Navigate to="/login" replace />} />
                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </Suspense>
          </Router>
        </ErrorBoundary>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
