import React, { useState, useMemo } from 'react';
import { useOrders } from '../../context/OrderContext';
import { useAuth } from '../../context/AuthContext';
import { PageLoader } from '../../components/LoadingSpinner';
import { 
  ShoppingBag, 
  Clock, 
  User, 
  MessageSquare, 
  Check, 
  X, 
  LogOut, 
  ChevronRight, 
  History,
  Activity,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const MobileOrders = () => {
  const { orders, loadingOrders, updateOrderStatus } = useOrders();
  const { restaurant, logout, settings } = useAuth();
  const requireConfirmation = !settings?.auto_accept_orders;
  const [activeTab, setActiveTab] = useState(requireConfirmation ? 'pending' : 'accepted'); // pending, accepted, history
  const [actioningOrderId, setActioningOrderId] = useState(null);

  // Group and sort orders
  const pendingOrders = useMemo(() => {
    return orders.filter(o => o.status === 'pending');
  }, [orders]);

  const preparingOrders = useMemo(() => {
    return orders.filter(o => o.status === 'accepted');
  }, [orders]);

  const historyOrders = useMemo(() => {
    return orders.filter(o => o.status === 'completed' || o.status === 'rejected');
  }, [orders]);

  const displayedOrders = useMemo(() => {
    if (activeTab === 'pending') return pendingOrders;
    if (activeTab === 'accepted') return preparingOrders;
    return historyOrders.slice(0, 30); // limit history view to latest 30 orders
  }, [activeTab, pendingOrders, preparingOrders, historyOrders]);

  const formatVal = (val) => {
    const symbol = settings?.currency === 'USD' ? '$' : '₹';
    return `${symbol}${Number(val).toFixed(2)}`;
  };

  const getElapsedMinutes = (createdAt) => {
    const elapsedMs = Date.now() - new Date(createdAt).getTime();
    const mins = Math.floor(elapsedMs / 1000 / 60);
    if (mins < 1) return 'Just now';
    if (mins === 1) return '1m ago';
    return `${mins}m ago`;
  };

  const handleStatusUpdate = async (orderId, newStatus) => {
    setActioningOrderId(orderId);
    await updateOrderStatus(orderId, newStatus);
    setActioningOrderId(null);
  };

  if (loadingOrders) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <PageLoader message="Connecting live orders..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-slate-900/80 backdrop-blur-md border-b border-slate-800/80 px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#DA291C] to-[#FFC72C] flex items-center justify-center font-display font-black text-white shadow-md shadow-[#DA291C]/25 text-lg select-none">
            S
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-100 truncate w-36 sm:w-48 leading-tight">
              {restaurant?.name || 'ScanKaro Eats'}
            </h1>
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
              <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Live Queue</span>
            </div>
          </div>
        </div>

        <button 
          onClick={logout}
          className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-100 rounded-xl border border-slate-700/60 transition-colors"
          title="Log Out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-slate-900 px-3 py-2 flex border-b border-slate-800/50 gap-1.5">
        {[
          ...(requireConfirmation ? [{ id: 'pending', name: 'New', count: pendingOrders.length, color: 'bg-amber-500/10 text-amber-400 border border-amber-500/20' }] : []),
          { id: 'accepted', name: 'Preparing', count: preparingOrders.length, color: 'bg-sky-500/10 text-sky-400 border border-sky-500/20' },
          { id: 'history', name: 'History', count: 0, icon: History, color: 'bg-slate-800 text-slate-400' }
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-2.5 px-2 rounded-xl text-xs font-bold transition-all relative flex items-center justify-center gap-1.5 select-none
                ${isActive 
                  ? 'text-slate-950 bg-brand-500 shadow-md shadow-brand-500/20' 
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }
              `}
            >
              {tab.icon && <tab.icon className="w-3.5 h-3.5" />}
              <span>{tab.name}</span>
              {tab.count > 0 && !isActive && (
                <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-black shrink-0 ${tab.color}`}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 p-4 overflow-y-auto max-h-[calc(100vh-115px)]">
        <AnimatePresence mode="popLayout">
          {displayedOrders.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="py-16 text-center text-slate-500 flex flex-col items-center justify-center bg-slate-900/20 border border-slate-850 rounded-2xl p-6 mt-4"
            >
              {activeTab === 'pending' ? (
                <>
                  <ShoppingBag className="w-10 h-10 text-slate-700 mb-3" />
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">All caught up!</p>
                  <p className="text-[11px] text-slate-600 mt-1">New customer orders will appear here in real-time.</p>
                </>
              ) : activeTab === 'accepted' ? (
                <>
                  <Activity className="w-10 h-10 text-slate-700 mb-3" />
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">No active orders</p>
                  <p className="text-[11px] text-slate-600 mt-1">Accept new orders to push them to preparation.</p>
                </>
              ) : (
                <>
                  <History className="w-10 h-10 text-slate-700 mb-3" />
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">No history recorded</p>
                  <p className="text-[11px] text-slate-600 mt-1">Processed orders will be listed here.</p>
                </>
              )}
            </motion.div>
          ) : (
            <div className="space-y-4">
              {displayedOrders.map((order) => (
                <motion.div
                  key={order.id}
                  layout
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                  className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 flex flex-col justify-between shadow-xl relative overflow-hidden"
                >
                  {/* Status Indicator Bar */}
                  <div className={`absolute top-0 inset-x-0 h-1 ${
                    order.status === 'pending' 
                      ? 'bg-amber-500 animate-pulse' 
                      : order.status === 'accepted' 
                        ? 'bg-sky-500' 
                        : order.status === 'completed'
                          ? 'bg-emerald-500'
                          : 'bg-rose-500'
                  }`} />

                  {/* Header Row */}
                  <div className="flex justify-between items-start mb-3 pt-1">
                    <div>
                      <h4 className="text-base font-black text-slate-200">Table {order.table_number}</h4>
                      <p className="text-[9px] text-slate-500 font-mono mt-0.5 uppercase">ID: #{order.id.substring(0, 8)}</p>
                    </div>
                    
                    <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 bg-slate-950 border border-slate-850 px-2 py-0.5 rounded-full shrink-0">
                      <Clock className="w-3 h-3 text-slate-500" />
                      <span>{getElapsedMinutes(order.created_at)}</span>
                    </div>
                  </div>

                  {/* Customer Information (Optional) */}
                  {(order.customer_name || order.customer_phone) && (
                    <div className="flex items-center gap-2 text-[11px] bg-slate-950/60 p-2 border border-slate-850 rounded-xl mb-3">
                      <User className="w-3.5 h-3.5 text-brand-400 shrink-0" />
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-300 truncate block">
                          {order.customer_name || 'Loyalty Member'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Order Items List */}
                  <div className="space-y-1.5 border-t border-slate-800/60 pt-3 mb-3">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Items list</p>
                    <div className="divide-y divide-slate-850">
                      {order.items?.map((item) => (
                        <div key={item.id} className="flex justify-between py-2 text-xs items-start">
                          <div className="pr-2 min-w-0">
                            <span className="font-bold text-slate-200 block leading-tight">
                              {item.quantity}x {item.name}
                            </span>
                            {item.variant_name && (
                              <span className="inline-block text-[9px] font-bold text-slate-400 bg-slate-800 border border-slate-700/60 px-1 py-0.2 rounded mt-1 uppercase">
                                {item.variant_name}
                              </span>
                            )}
                          </div>
                          <span className="font-semibold text-slate-400 shrink-0">
                            {formatVal(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Special Instructions */}
                  {order.special_instructions && (
                    <div className="bg-amber-500/5 border border-amber-500/10 p-2.5 rounded-xl flex gap-2 items-start mb-3">
                      <MessageSquare className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <p className="text-[11px] text-amber-400 font-medium leading-normal">
                        "{order.special_instructions}"
                      </p>
                    </div>
                  )}

                  {/* Total & Actions */}
                  <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between gap-3 mt-1">
                    <div>
                      <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Total Amount</p>
                      <p className="text-base font-black text-slate-200">{formatVal(order.total_amount)}</p>
                    </div>

                    <div className="flex gap-2 shrink-0">
                      {order.status === 'pending' && requireConfirmation && (
                        <>
                          <button
                            disabled={actioningOrderId === order.id}
                            onClick={() => handleStatusUpdate(order.id, 'rejected')}
                            className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/10 text-rose-400 transition-colors disabled:opacity-50 cursor-pointer"
                            title="Reject Order"
                          >
                            <X className="w-4 h-4 stroke-[2.5]" />
                          </button>
                          
                          <button
                            disabled={actioningOrderId === order.id}
                            onClick={() => handleStatusUpdate(order.id, 'accepted')}
                            className="px-5 py-3 rounded-xl bg-brand-500 text-dark-950 font-black text-xs hover:bg-brand-400 flex items-center gap-1 shadow-md shadow-brand-500/10 transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <Check className="w-4 h-4 stroke-[3]" />
                            <span>ACCEPT</span>
                          </button>
                        </>
                      )}

                      {order.status === 'accepted' && (
                        <button
                          disabled={actioningOrderId === order.id}
                          onClick={() => handleStatusUpdate(order.id, 'completed')}
                          className="px-5 py-3 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs hover:bg-emerald-400 flex items-center gap-1 shadow-md shadow-emerald-500/10 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <Check className="w-4 h-4 stroke-[3]" />
                          <span>MARK COMPLETED</span>
                        </button>
                      )}

                      {order.status === 'completed' && (
                        <span className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold uppercase tracking-wider select-none">
                          Completed
                        </span>
                      )}

                      {order.status === 'rejected' && (
                        <span className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-bold uppercase tracking-wider select-none">
                          Rejected
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default MobileOrders;
