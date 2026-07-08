import React, { lazy, Suspense, useState, useEffect } from 'react';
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
import KOTAutoPrinter from './components/KOTAutoPrinter';

// Mobile Order App Components
import MobileProtectedRoute from './components/MobileProtectedRoute';
const MobileLogin = lazy(() => import('./pages/mobile/MobileLogin'));
const MobileOrders = lazy(() => import('./pages/mobile/MobileOrders'));

// Customer Pages
const Menu = lazy(() => import('./pages/customer/Menu'));

// Auth Pages
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));

// Admin Dashboard Pages
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const Orders = lazy(() => import('./pages/admin/Orders'));
const MenuManagement = lazy(() => import('./pages/admin/MenuManagement'));
const Categories = lazy(() => import('./pages/admin/Categories'));
const QRGenerator = lazy(() => import('./pages/admin/QRGenerator'));
const LoyaltyOffers = lazy(() => import('./pages/admin/LoyaltyOffers'));
const Profile = lazy(() => import('./pages/admin/Profile'));
const Settings = lazy(() => import('./pages/admin/Settings'));

const SplashScreen = () => {
  return (
    <div className="fixed inset-0 z-[9999] bg-[#FFFDF9] flex flex-col items-center justify-center p-6 text-center select-none overflow-hidden">
      {/* Background radial gradient */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#FFC72C]/10 rounded-full blur-[100px] pointer-events-none" />
      
      <div className="relative z-10 flex flex-col items-center animate-pulse">
        {/* Logo Image */}
        <div className="w-40 h-40 md:w-48 md:h-48 rounded-full bg-white shadow-2xl shadow-[#DA291C]/10 border-4 border-white flex items-center justify-center overflow-hidden mb-8 relative">
          <img src="/logo.png" alt="ScanKaro Eats Logo" className="w-full h-full object-cover" onError={(e) => {
             e.target.style.display = 'none';
             e.target.nextSibling.style.display = 'flex';
          }} />
          <div className="hidden absolute inset-0 bg-[#FFC72C] flex-col items-center justify-center font-display text-white">
            <span className="font-black text-6xl">S</span>
          </div>
        </div>

        <h1 className="text-4xl md:text-5xl font-black font-display text-[#DA291C] tracking-tight uppercase mb-3 drop-shadow-sm">ScanKaro Eats</h1>
        <p className="text-sm font-bold text-[#DA291C]/70 tracking-widest uppercase">Scan • Choose • Eat • Enjoy</p>

        <div className="mt-12 flex gap-3">
          <div className="w-3 h-3 rounded-full bg-[#DA291C] animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-3 h-3 rounded-full bg-[#FFC72C] animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-3 h-3 rounded-full bg-[#DA291C] animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
};

// Layout wrapper for all Admin dashboard subroutes
const AdminLayout = () => {
  return (
    <div className="min-h-screen bg-[#FFFDF9] flex flex-col lg:flex-row relative">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-y-auto max-h-screen no-scrollbar bg-[#FFFDF9] admin-light-override">
        <Outlet />
      </main>
      <KOTAutoPrinter />
    </div>
  );
};

function App() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2500); // Show splash for 2.5 seconds
    return () => clearTimeout(timer);
  }, []);


  if (showSplash) {
    return <SplashScreen />;
  }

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
                <Route path="/mobile-login" element={<MobileLogin />} />
                <Route 
                  path="/mobile-orders" 
                  element={
                    <MobileProtectedRoute>
                      <OrderProvider>
                        <MobileOrders />
                      </OrderProvider>
                    </MobileProtectedRoute>
                  } 
                />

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
