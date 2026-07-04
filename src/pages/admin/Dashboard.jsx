import React, { useMemo, useState } from 'react';
import { useOrders } from '../../context/OrderContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabaseClient';
import StatCard from '../../components/StatCard';
import { CardSkeleton } from '../../components/LoadingSpinner';
import { 
  DollarSign, 
  ShoppingBag, 
  Users, 
  TrendingUp,
  Clock,
  ArrowRight,
  Utensils,
  Download
} from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { orders, loadingOrders, refreshOrders } = useOrders();
  const { settings, restaurant } = useAuth();
  const { showToast } = useToast();
  const [purging, setPurging] = useState(false);

  const handleDownloadAndPurge = async () => {
    if (!window.confirm("WARNING: This will download a CSV report of all historical sales, and then delete all orders older than 30 days from the database to free up storage space. Do you want to proceed?")) {
      return;
    }

    setPurging(true);
    try {
      // 1. Fetch all orders
      const { data: allOrders, error: fetchErr } = await supabase
        .from('orders')
        .select(`
          id, 
          table_number, 
          customer_name, 
          customer_phone, 
          status, 
          total_amount, 
          special_instructions, 
          created_at
        `)
        .eq('restaurant_id', restaurant.id)
        .order('created_at', { ascending: false });

      if (fetchErr) throw fetchErr;

      if (!allOrders || allOrders.length === 0) {
        showToast("No sales records found to export.", "info");
        setPurging(false);
        return;
      }

      // 2. Generate CSV Content
      const headers = ["Order ID", "Table", "Customer Name", "Phone", "Status", "Amount", "Special Instructions", "Date"];
      const csvRows = [headers.join(",")];

      allOrders.forEach(o => {
        const dateStr = new Date(o.created_at).toLocaleString();
        const row = [
          `"${o.id}"`,
          o.table_number,
          `"${(o.customer_name || '').replace(/"/g, '""')}"`,
          o.customer_phone ? `"\\t${o.customer_phone}"` : '""',
          o.status,
          o.total_amount,
          `"${(o.special_instructions || '').replace(/"/g, '""')}"`,
          `"${dateStr}"`
        ];
        csvRows.push(row.join(","));
      });

      const csvContent = csvRows.join("\n");

      // 3. Trigger Download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `sales_report_${restaurant.slug || 'orders'}_${new Date().toISOString().slice(0,10)}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // 4. Purge orders older than 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const thirtyDaysAgoStr = thirtyDaysAgo.toISOString();

      const { error: deleteErr } = await supabase
        .from('orders')
        .delete()
        .eq('restaurant_id', restaurant.id)
        .lt('created_at', thirtyDaysAgoStr);

      if (deleteErr) throw deleteErr;

      showToast("Sales Report downloaded & old history cleaned up successfully!", "success");
      
      // Re-fetch orders context
      if (typeof refreshOrders === 'function') {
        refreshOrders();
      }
    } catch (err) {
      console.error(err);
      showToast(err.message || "Failed to download and purge sales history.", "error");
    } finally {
      setPurging(false);
    }
  };

  // Helper to format currency
  const formatValue = (val) => {
    const symbol = settings?.currency === 'USD' ? '$' : '₹';
    return `${symbol}${Number(val).toFixed(2)}`;
  };

  // Calculate statistics for Today
  const stats = useMemo(() => {
    const today = new Date().toDateString();
    
    const todayOrders = orders.filter(order => 
      new Date(order.created_at).toDateString() === today
    );

    const completedToday = todayOrders.filter(o => o.status === 'completed');
    const revenue = completedToday.reduce((acc, order) => acc + Number(order.total_amount), 0);
    const avgOrderValue = completedToday.length > 0 ? revenue / completedToday.length : 0;
    
    // Active orders in kitchen
    const activeOrders = orders.filter(o => o.status === 'pending' || o.status === 'accepted').length;

    return {
      revenue,
      orderCount: todayOrders.length,
      activeOrders,
      avgOrderValue
    };
  }, [orders]);

  if (loadingOrders) {
    return (
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <div className="h-8 w-48 bg-dark-800 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    );
  }

  // Slice recent 5 orders
  const recentOrders = orders.slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display text-slate-100 tracking-tight">
            Dashboard Overview
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Realtime dining analytics for {restaurant?.name || 'your restaurant'}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold bg-dark-900 border border-dark-800 px-3 py-1.5 rounded-full text-brand-400">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Supabase Live Sync Active</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard 
          title="Today's Sales" 
          value={formatValue(stats.revenue)} 
          icon={DollarSign}
          color="emerald"
        />
        <StatCard 
          title="Today's Orders" 
          value={stats.orderCount} 
          icon={ShoppingBag}
          color="brand"
        />
        <StatCard 
          title="Live Kitchen Orders" 
          value={stats.activeOrders} 
          icon={Clock}
          color="rose"
        />
      </div>

      {/* Main Panel Content split in 2 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Recent Orders Log */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-slate-200">Recent Table Orders</h3>
            <Link 
              to="/admin/orders" 
              className="text-xs text-brand-400 hover:text-brand-300 font-semibold flex items-center gap-1 group"
            >
              <span>View All Live Queue</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="glass-panel border border-dark-800/50 rounded-2xl overflow-hidden shadow-xl">
            {recentOrders.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                <Utensils className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <p className="text-sm">No orders received yet.</p>
                <p className="text-xs text-slate-600 mt-1">Scan a table QR to submit orders.</p>
              </div>
            ) : (
              <div className="divide-y divide-dark-800/40">
                {recentOrders.map((order) => {
                  const statusColors = {
                    pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
                    accepted: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
                    completed: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
                    rejected: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
                  };

                  return (
                    <div key={order.id} className="p-5 flex items-center justify-between gap-4 hover:bg-dark-900/10 transition-colors">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-slate-200">Table {order.table_number}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${statusColors[order.status]}`}>
                            {order.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 truncate">
                          {order.items.map(item => `${item.quantity}x ${item.name}${item.variant_name ? ` (${item.variant_name})` : ''}`).join(', ')}
                        </p>
                        <p className="text-[10px] text-slate-500 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </p>
                      </div>
                      
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-slate-200">{formatValue(order.total_amount)}</p>
                        {order.customer_name && (
                          <p className="text-xs text-slate-500 mt-0.5">{order.customer_name}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Quick Status / Tips / Optimizer */}
        <div className="space-y-6">
          <h3 className="text-lg font-bold text-slate-200">Database Storage Optimizer</h3>
          <div className="glass-card flex flex-col gap-4 border border-dark-800/40 p-5">
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-200">Export & Clean Storage</h4>
              <p className="text-xs text-slate-400">Download a CSV spreadsheet of all sales, and clear orders older than 1 month from Supabase to free up database limits.</p>
            </div>
            
            <button
              onClick={handleDownloadAndPurge}
              disabled={purging}
              className="w-full py-3 rounded-xl bg-gradient-to-tr from-brand-600 to-amber-500 hover:from-brand-500 hover:to-amber-400 text-dark-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-brand-500/10 transition-transform active:scale-95"
            >
              {purging ? (
                <div className="w-4 h-4 border-2 border-dark-950/20 border-t-dark-950 rounded-full animate-spin" />
              ) : (
                <>
                  <Download className="w-4.5 h-4.5 stroke-[2.5]" />
                  <span>Export & Purge History</span>
                </>
              )}
            </button>
          </div>

          <h3 className="text-lg font-bold text-slate-200">Quick Tips</h3>
          
          <div className="glass-card flex flex-col gap-4">
            <div className="flex gap-3.5 items-start">
              <div className="p-2.5 rounded-xl bg-brand-500/10 border border-brand-500/20 text-brand-400 shrink-0">
                <Utensils className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-200">Generate Table QR Codes</h4>
                <p className="text-xs text-slate-400">Head to QR Codes tab to download printable cards with unique URLs for your tables.</p>
              </div>
            </div>

            <div className="flex gap-3.5 items-start">
              <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-200">Setup Customer Loyalty</h4>
                <p className="text-xs text-slate-400">Turn on loyalty schemes under Settings, and create milestone offers to increase repeat dine-ins.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
