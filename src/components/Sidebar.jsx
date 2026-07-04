import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../context/OrderContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Utensils, 
  Layers, 
  QrCode, 
  Gift, 
  User, 
  Settings, 
  LogOut, 
  Menu, 
  X,
  Database
} from 'lucide-react';

const Sidebar = () => {
  const { restaurant, logout, isDemoMode } = useAuth();
  const { pendingCount } = useOrders();
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Live Orders', path: '/admin/orders', icon: ShoppingBag, badge: pendingCount },
    { name: 'Menu Items', path: '/admin/menu', icon: Utensils },
    { name: 'Categories', path: '/admin/categories', icon: Layers },
    { name: 'QR Codes', path: '/admin/tables', icon: QrCode },
    { name: 'Loyalty & Offers', path: '/admin/loyalty', icon: Gift },
    { name: 'Restaurant Profile', path: '/admin/profile', icon: User },
    { name: 'Settings', path: '/admin/settings', icon: Settings },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full bg-white">
      {/* Brand Header */}
      <div className="p-6 border-b border-stone-200/60 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-500 to-brand-400 flex items-center justify-center shadow-md">
            <span className="font-display font-extrabold text-white text-lg">S</span>
          </div>
          <div>
            <h1 className="font-display font-black text-stone-900 tracking-tight leading-none text-base">ScanKaro Eats</h1>
            <p className="text-[10px] text-stone-500 uppercase tracking-widest mt-1 font-bold">Restaurant SaaS</p>
          </div>
        </div>
        {isMobile && (
          <button 
            onClick={() => setIsOpen(false)}
            className="p-1 rounded-lg bg-stone-100 text-stone-500 hover:text-stone-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Restaurant Overview */}
      <div className="px-6 py-4 border-b border-stone-200/60 bg-stone-50/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-stone-100 border border-stone-200 overflow-hidden flex items-center justify-center">
            {restaurant?.logo_url ? (
              <img src={restaurant.logo_url} alt="Logo" className="w-full h-full object-cover" />
            ) : (
              <Utensils className="w-5 h-5 text-stone-400" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-stone-800 truncate">{restaurant?.name || 'Loading...'}</p>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-[#DA291C]/10 text-[#DA291C] border border-[#DA291C]/25 mt-1">
              Active Panel
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto no-scrollbar">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => isMobile && setIsOpen(false)}
              className={({ isActive }) => `
                relative flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group
                ${isActive 
                  ? 'bg-[#DA291C]/10 text-[#DA291C] font-bold border-l-4 border-[#DA291C] pl-3' 
                  : 'text-stone-600 hover:text-[#DA291C] hover:bg-stone-50 border-l-4 border-transparent'
                }
              `}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-5 h-5 transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-[#DA291C]' : 'text-stone-500'}`} />
                <span className="text-sm">{item.name}</span>
              </div>
              
              {item.badge > 0 && (
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-[#DA291C] text-white animate-bounce">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Info / Logout */}
      <div className="p-4 border-t border-stone-200/60 space-y-4 bg-white">
        {isDemoMode && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/5 border border-amber-500/10 text-amber-600 text-xs">
            <Database className="w-4 h-4 shrink-0" />
            <span className="font-medium">Using Local Demo DB</span>
          </div>
        )}
        
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-stone-500 hover:text-rose-600 hover:bg-rose-50 transition-all duration-200"
        >
          <LogOut className="w-5 h-5 text-stone-400 group-hover:text-rose-500" />
          <span className="text-sm font-bold">Log Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <header className="lg:hidden h-16 bg-white border-b border-stone-200/60 flex items-center justify-between px-6 sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-500 to-brand-400 flex items-center justify-center">
            <span className="font-display font-extrabold text-white text-sm">S</span>
          </div>
          <span className="font-display font-bold text-stone-900 text-sm">ScanKaro Eats</span>
        </div>
        
        <div className="flex items-center gap-3">
          {pendingCount > 0 && (
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-[#DA291C] text-white animate-pulse">
              {pendingCount} New
            </span>
          )}
          <button
            onClick={() => setIsOpen(true)}
            className="p-2 rounded-xl bg-stone-50 border border-stone-200 text-stone-700 hover:text-stone-950 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Overlay Side Drawer */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black z-50 lg:hidden"
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-80 bg-white border-r border-stone-200/60 z-50 lg:hidden shadow-2xl"
            >
              <SidebarContent isMobile={true} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-72 h-screen sticky top-0 bg-white border-r border-stone-200/60 shrink-0">
        <SidebarContent />
      </aside>
    </>
  );
};

export default Sidebar;
