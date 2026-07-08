import React, { useState, useMemo, useEffect } from 'react';
import { useOrders } from '../../context/OrderContext';
import { useAuth } from '../../context/AuthContext';
import { PageLoader } from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import { 
  ShoppingBag, 
  Clock, 
  User, 
  MessageSquare, 
  Check, 
  X, 
  Flame,
  ChevronRight,
  TrendingUp,
  Printer
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Orders = () => {
  const { orders, loadingOrders, updateOrderStatus } = useOrders();
  const { settings, restaurant, updateSettings } = useAuth();
  const [activeTab, setActiveTab] = useState('pending');
  const [printOrder, setPrintOrder] = useState(null);
  const [kotOrder, setKotOrder] = useState(null);
  const [applyGST, setApplyGST] = useState(true);
  const [autoPrint, setAutoPrint] = useState(() => localStorage.getItem('auto_print_kot') === 'true');

  const toggleAutoPrint = () => {
    const newVal = !autoPrint;
    setAutoPrint(newVal);
    localStorage.setItem('auto_print_kot', newVal ? 'true' : 'false');
  };

  const requireConfirmation = !settings?.auto_accept_orders;

  const toggleConfirmationMode = async () => {
    try {
      await updateSettings({
        auto_accept_orders: !settings?.auto_accept_orders
      });
    } catch (err) {
      console.error('Error toggling confirmation mode:', err);
    }
  };

  // ── Popup-based thermal print helpers ──
  // These open a new browser window with ONLY the receipt/KOT HTML.
  // This avoids A4 page layout, browser headers/footers, and extra blank pages.
  
  const openPrintPopup = (htmlContent) => {
    const printWindow = window.open('', '_blank', 'width=350,height=600');
    if (!printWindow) return;
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const buildReceiptHtml = (order, withGST) => {
    const taxRate = settings?.tax_rate || 5;
    const subtotal = order.items?.reduce((sum, item) => sum + (item.price * item.quantity), 0) || 0;
    const tax = withGST ? subtotal * taxRate / 100 : 0;
    const grandTotal = subtotal + tax;
    const orderId = order.id.substring(0, 8).toUpperCase();
    const dateStr = new Date(order.created_at).toLocaleDateString();
    const timeStr = new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const currency = settings?.currency === 'USD' ? '$' : '₹';

    const itemsHtml = order.items?.map(item => `
      <tr>
        <td style="padding:4px 0;vertical-align:top;font-weight:900;">
          ${item.name}
          ${item.variant_name ? `<div style="font-size:10px;color:#000;text-transform:uppercase;margin-top:2px;font-weight:900;">${item.variant_name}</div>` : ''}
        </td>
        <td style="padding:4px 0;text-align:center;font-weight:900;font-size:13px;">x${item.quantity}</td>
        <td style="padding:4px 0;text-align:right;font-weight:900;font-size:13px;">${currency}${(item.price * item.quantity).toFixed(2)}</td>
      </tr>
    `).join('') || '';

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title> </title>
  <style>
    @page { size: 80mm auto; margin: 0mm !important; padding: 0; }
    * { margin: 0; padding: 0; box-sizing: border-box; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important; font-weight: 900 !important; }
    html, body { width: 80mm; margin: 0; padding: 0; }
    body {
      color: #000;
      padding: 4mm;
      -webkit-print-color-adjust: exact;
    }
    h2 { font-size: 18px; text-align: center; text-transform: uppercase; margin-bottom: 4px; }
    .divider { border-top: 2px dashed #000; margin: 8px 0; height: 0; }
    .meta td { padding: 2px 0; font-size: 13px; }
    .items { width: 100%; border-collapse: collapse; margin-top: 4px; }
    .items th { font-size: 13px; padding: 5px 0; border-bottom: 2px solid #000; }
    .items td { font-size: 13px; vertical-align: top; padding: 5px 0; }
    .totals td { padding: 3px 0; font-size: 13px; }
    .grand td { font-size: 16px; padding: 6px 0; border-top: 2px solid #000; border-bottom: 2px solid #000; }
    .footer { text-align: center; font-size: 11px; margin-top: 15px; color: #000; line-height: 1.4; }
    @media print {
      @page { size: 80mm auto; margin: 0mm !important; }
      html, body { width: 80mm; margin: 0; padding: 0; }
      body { padding: 3mm; }
    }
  </style>
</head>
<body>
  <h2>${restaurant?.name || 'RESTAURANT'}</h2>
  ${restaurant?.address ? `<div style="text-align:center;font-size:11px;color:#000;font-weight:900;margin-top:2px;">${restaurant.address}</div>` : ''}
  ${restaurant?.phone ? `<div style="text-align:center;font-size:11px;color:#000;font-weight:900;margin-top:2px;">Ph: ${restaurant.phone}</div>` : ''}
  ${restaurant?.gst_number ? `<div style="text-align:center;font-size:11px;color:#000;font-weight:900;margin-top:2px;">GSTIN: ${restaurant.gst_number}</div>` : ''}
  <div class="divider"></div>
  
  <table class="meta" style="width:100%;">
    <tr><td>ORDER: #${orderId}</td><td style="text-align:right;">TABLE: ${order.table_number}</td></tr>
    <tr><td>DATE: ${dateStr}</td><td style="text-align:right;">TIME: ${timeStr}</td></tr>
    ${order.customer_name ? `<tr><td colspan="2">CUSTOMER: ${order.customer_name}</td></tr>` : ''}
  </table>
  <div class="divider"></div>

  <table class="items">
    <thead>
      <tr>
        <th style="text-align:left;width:50%;">ITEM</th>
        <th style="text-align:center;width:16%;">QTY</th>
        <th style="text-align:right;width:34%;">AMOUNT</th>
      </tr>
    </thead>
    <tbody>${itemsHtml}</tbody>
  </table>
  <div class="divider"></div>

  <table class="totals" style="width:100%;">
    <tr><td>Subtotal</td><td style="text-align:right;">${currency}${subtotal.toFixed(2)}</td></tr>
    ${withGST ? `<tr><td>GST (${taxRate}%)</td><td style="text-align:right;">${currency}${tax.toFixed(2)}</td></tr>` : ''}
  </table>
  <div class="divider"></div>
  <table class="grand" style="width:100%;">
    <tr><td>GRAND TOTAL</td><td style="text-align:right;">${currency}${grandTotal.toFixed(2)}</td></tr>
  </table>
  <div class="divider"></div>

  <div class="footer">
    <div style="font-weight:900;">THANK YOU FOR VISITING!</div>
    <div style="font-weight:900; margin-top:2px;">COME BACK SOON</div>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 100);
      window.onafterprint = function() { window.close(); };
    };
  </script>
</body>
</html>`;
  };

  const buildKOTHtml = (order) => {
    const orderId = order.id.substring(0, 8).toUpperCase();
    const timeStr = new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Filter items for add-on KOT logic
    const filteredItems = order.items?.filter(item => {
      const isAddOn = order.items.some(i => i.status === 'accepted') && order.items.some(i => i.status === 'pending');
      if (isAddOn) return item.status === 'pending';
      return true;
    }) || [];

    const itemsHtml = filteredItems.map(item => {
      const isExtra = item.status === 'pending' && order.items.some(i => i.status === 'accepted');
      return `
      <tr>
        <td style="padding:6px 0;font-weight:900;font-size:14px;">
          ${item.name}${isExtra ? ' <span style="font-size:10px;background:#000;color:#fff;padding:2px 6px;border-radius:4px;font-weight:900;">NEW</span>' : ''}
          ${item.variant_name ? `<div style="font-size:11px;color:#000;text-transform:uppercase;margin-top:3px;font-weight:900;">${item.variant_name}</div>` : ''}
        </td>
        <td style="padding:6px 0;text-align:center;font-weight:900;font-size:18px;">${item.quantity}</td>
      </tr>`;
    }).join('');

    const specialHtml = order.special_instructions ? `
      <div style="margin-top:12px;padding:10px;border:3px dashed #000;border-radius:8px;">
        <div style="font-size:11px;font-weight:900;text-transform:uppercase;color:#000;margin-bottom:4px;">Special Instructions:</div>
        <div style="font-size:14px;font-weight:900;">${order.special_instructions}</div>
      </div>` : '';

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title> </title>
  <style>
    @page { size: 80mm auto; margin: 0mm !important; padding: 0; }
    * { margin: 0; padding: 0; box-sizing: border-box; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important; font-weight: 900 !important; }
    html, body { width: 80mm; margin: 0; padding: 0; }
    body {
      color: #000;
      padding: 4mm;
      -webkit-print-color-adjust: exact;
    }
    h2 { font-size: 18px; text-align: center; text-transform: uppercase; letter-spacing: 1px; }
    .divider { border-top: 2px dashed #000; margin: 8px 0; height: 0; }
    .table-num { font-size: 24px; font-weight: 900; margin-top: 4px; }
    .meta td { padding: 2px 0; font-size: 12px; }
    .items { width: 100%; border-collapse: collapse; margin-top: 4px; }
    .items th { font-size: 13px; text-align: left; padding: 6px 0; border-bottom: 2px solid #000; }
    .items th:last-child { text-align: center; }
    .items td { vertical-align: top; }
    @media print {
      @page { size: 80mm auto; margin: 0mm !important; }
      html, body { width: 80mm; margin: 0; padding: 0; }
      body { padding: 3mm; }
    }
  </style>
</head>
<body>
  <h2>KITCHEN ORDER TICKET</h2>
  <div class="divider"></div>
  
  <div class="table-num">TABLE: ${order.table_number}</div>
  <table class="meta" style="width:100%;">
    <tr>
      <td>ORDER: #${orderId}</td>
      <td style="text-align:right;">${timeStr}</td>
    </tr>
  </table>
  <div class="divider"></div>

  <table class="items">
    <thead>
      <tr><th style="width:75%;">ITEM</th><th style="width:25%;text-align:center;">QTY</th></tr>
    </thead>
    <tbody>${itemsHtml}</tbody>
  </table>
  <div class="divider"></div>
  ${specialHtml}

  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 100);
      window.onafterprint = function() { window.close(); };
    };
  </script>
</body>
</html>`;
  };l>`;
  };

  const handleOpenPrint = (order) => {
    setPrintOrder(order);
    setApplyGST(true);
    // Don't auto-print — user will click "Print Invoice" button after optionally toggling GST
  };

  const handleOpenKOT = async (order) => {
    setKotOrder(order);
    
    // Cache printed item IDs to avoid double automatic printing
    try {
      const saved = localStorage.getItem('printed_item_ids');
      const printedMap = saved ? JSON.parse(saved) : {};
      order.items?.forEach(item => {
        printedMap[item.id] = true;
      });
      localStorage.setItem('printed_item_ids', JSON.stringify(printedMap));
    } catch (e) {
      console.error('Error caching printed item IDs:', e);
    }

    const html = buildKOTHtml(order);
    // Print KOT directly via browser popup
    openPrintPopup(html);
  };


  const tabs = [
    { id: 'pending', name: 'Pending Orders', color: 'bg-amber-500 text-amber-500' },
    { id: 'accepted', name: 'Preparing', color: 'bg-sky-500 text-sky-500' },
    { id: 'completed', name: 'Completed', color: 'bg-emerald-500 text-emerald-500' },
    { id: 'rejected', name: 'Rejected', color: 'bg-rose-500 text-rose-500' },
  ];

  // Helper to format currency
  const formatVal = (val) => {
    const symbol = settings?.currency === 'USD' ? '$' : '₹';
    return `${symbol}${Number(val).toFixed(2)}`;
  };

  // Group orders by activeTab
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => order.status === activeTab);
  }, [orders, activeTab]);

  // Calculate duration elapsed since order submission
  const getElapsedMinutes = (createdAt) => {
    const elapsedMs = Date.now() - new Date(createdAt).getTime();
    const mins = Math.floor(elapsedMs / 1000 / 60);
    if (mins < 1) return 'Just now';
    if (mins === 1) return '1 min ago';
    return `${mins} mins ago`;
  };

  if (loadingOrders) {
    return <PageLoader message="Connecting live orders feed..." />;
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display text-slate-100 tracking-tight">Live Order Management</h2>
          <p className="text-sm text-slate-400 mt-1">Accept, reject and track kitchen preparation orders live</p>
        </div>

        {/* Auto-Print Toggle in Live Orders Screen Header */}
        <div className="flex items-center gap-3 bg-dark-900/60 border border-dark-800 px-4 py-2.5 rounded-2xl shrink-0 self-start sm:self-center">
          <Printer className={`w-4.5 h-4.5 ${autoPrint ? 'text-brand-400 animate-pulse' : 'text-slate-500'}`} />
          <div className="flex flex-col">
            <span className="text-xs font-bold text-slate-200 leading-none">Auto-Print KOT</span>
            <span className="text-[9px] text-slate-500 mt-0.5">Prints automatically on this PC</span>
          </div>
          <button
            onClick={toggleAutoPrint}
            className={`w-9 h-5 rounded-full p-0.5 transition-all cursor-pointer border flex items-center relative ${
              autoPrint ? 'bg-brand-500 border-brand-500 justify-end' : 'bg-dark-950 border-dark-800 justify-start'
            }`}
          >
            <motion.div
              layout
              className={`w-3.5 h-3.5 rounded-full shadow ${autoPrint ? 'bg-dark-950' : 'bg-slate-400'}`}
            />
          </button>
        </div>

        {/* Require Acceptance Toggle in Live Orders Screen Header */}
        <div className="flex items-center gap-3 bg-dark-900/60 border border-dark-800 px-4 py-2.5 rounded-2xl shrink-0 self-start sm:self-center">
          <Clock className={`w-4.5 h-4.5 ${requireConfirmation ? 'text-brand-400 animate-pulse' : 'text-slate-500'}`} />
          <div className="flex flex-col">
            <span className="text-xs font-bold text-slate-200 leading-none">Confirm before KOT</span>
            <span className="text-[9px] text-slate-500 mt-0.5">{requireConfirmation ? 'Must accept on app' : 'Print instantly'}</span>
          </div>
          <button
            onClick={toggleConfirmationMode}
            className={`w-9 h-5 rounded-full p-0.5 transition-all cursor-pointer border flex items-center relative ${
              requireConfirmation ? 'bg-brand-500 border-brand-500 justify-end' : 'bg-dark-950 border-dark-800 justify-start'
            }`}
          >
            <motion.div
              layout
              className={`w-3.5 h-3.5 rounded-full shadow ${requireConfirmation ? 'bg-dark-950' : 'bg-slate-400'}`}
            />
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-dark-800 gap-1 overflow-x-auto no-scrollbar py-1">
        {tabs.map((tab) => {
          const count = orders.filter(o => o.status === tab.id).length;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all relative shrink-0 flex items-center gap-2
                ${isActive 
                  ? 'text-brand-400 bg-brand-500/10' 
                  : 'text-slate-400 hover:text-slate-200 hover:bg-dark-900/40'
                }
              `}
            >
              <span>{tab.name}</span>
              {count > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold 
                  ${tab.id === 'pending' ? 'bg-amber-500 text-dark-950 animate-pulse' : 'bg-dark-800 text-slate-300'}
                `}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Orders List / Queue */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredOrders.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="col-span-full py-16 text-center text-slate-500 bg-dark-900/10 border border-dark-800/40 rounded-2xl p-6"
            >
              <ShoppingBag className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-medium">No {activeTab} orders in queue</p>
              <p className="text-xs text-slate-600 mt-1">Dining orders appear here when customers scan table QR codes.</p>
            </motion.div>
          ) : (
            filteredOrders.map((order) => (
              <motion.div
                key={order.id}
                layout
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                className="glass-card flex flex-col justify-between border border-dark-800/50 relative overflow-hidden group min-h-[280px]"
              >
                {/* Visual glow accent on pending cards */}
                {order.status === 'pending' && (
                  <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 animate-pulse" />
                )}

                {/* Top Details Header */}
                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-lg font-bold text-slate-200">Table {order.table_number}</h4>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">ID: #{order.id.substring(0, 8).toUpperCase()}</p>
                    </div>
                    
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 bg-dark-950 border border-dark-800 px-2.5 py-1 rounded-full shrink-0">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      <span>{getElapsedMinutes(order.created_at)}</span>
                    </div>
                  </div>

                  {/* Customer details if loyalty member */}
                  {(order.customer_name || order.customer_phone) && (
                    <div className="flex items-center gap-2 text-xs bg-dark-950/60 p-2.5 border border-dark-800 rounded-xl">
                      <User className="w-4 h-4 text-brand-400 shrink-0" />
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-300 truncate block">
                          {order.customer_name || 'Anonymous customer'}
                        </span>
                        <span className="text-[10px] text-slate-500 block">{order.customer_phone}</span>
                      </div>
                    </div>
                  )}

                  {/* Items list */}
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Ordered Items</p>
                    <div className="space-y-2 pr-1">
                      {order.items?.map((item) => {
                        // If item is pending but there are already accepted items in this order session, mark as extra
                        const isExtra = item.status === 'pending' && order.items.some(i => i.status === 'accepted');

                        return (
                          <div key={item.id} className={`flex justify-between text-sm items-center py-2.5 transition-all ${isExtra ? 'bg-amber-500/5 rounded-xl px-3 border border-amber-500/15 my-1.5 shadow-sm' : ''}`}>
                            <span className={`font-semibold flex flex-wrap items-center gap-2 min-w-0 ${isExtra ? 'text-amber-400' : 'text-slate-300'}`}>
                              <span className="flex items-center flex-wrap gap-1">
                                <span>{item.quantity}x {item.name}</span>
                                {item.variant_name && (
                                  <span className="text-[10px] font-bold text-slate-400 bg-dark-800 border border-dark-700 px-1.5 py-0.5 rounded ml-1">
                                    {item.variant_name}
                                  </span>
                                )}
                              </span>
                              {isExtra && (
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-gradient-to-r from-amber-500 to-amber-600 text-dark-950 tracking-wider shrink-0 animate-pulse shadow-lg shadow-amber-500/30">
                                  ★ NEW ADD-ON
                                </span>
                              )}
                            </span>
                            <span className={`font-semibold shrink-0 ${isExtra ? 'text-amber-300' : 'text-slate-400'}`}>
                              {formatVal(item.price * item.quantity)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Special Instructions Note */}
                  {order.special_instructions && (
                    <div className="bg-amber-500/5 border border-amber-500/10 p-2.5 rounded-xl flex gap-2 items-start">
                      <MessageSquare className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-400 font-medium leading-relaxed">
                        "{order.special_instructions}"
                      </p>
                    </div>
                  )}
                </div>

                {/* Bottom details / Action buttons */}
                <div className="pt-4 border-t border-dark-800/40 mt-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Total Amount</p>
                    <p className="text-lg font-bold text-slate-200">{formatVal(order.total_amount)}</p>
                  </div>

                  {/* Dynamic buttons */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleOpenKOT(order)}
                      className="btn-outline-print p-2.5 rounded-xl border border-sky-500 bg-white text-sky-600 hover:bg-sky-50 transition-colors shrink-0"
                      title="Print Kitchen Ticket (KOT)"
                    >
                      <Flame className="w-4.5 h-4.5" />
                    </button>
                    <button
                      onClick={() => handleOpenPrint(order)}
                      className="btn-outline-print p-2.5 rounded-xl border border-[#DA291C] bg-white text-[#FFC72C] hover:bg-[#FFF9E0] transition-colors shrink-0"
                      title="Print Bill / Invoice"
                    >
                      <Printer className="w-4.5 h-4.5" />
                    </button>

                    {order.status === 'pending' && requireConfirmation && (
                      <>
                        <button
                          onClick={() => updateOrderStatus(order.id, 'rejected')}
                          className="p-2.5 rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/30 transition-colors"
                          title="Reject Order"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            updateOrderStatus(order.id, 'accepted');
                            handleOpenKOT(order);
                          }}
                          className="px-4 py-2.5 rounded-xl bg-brand-500 text-dark-950 font-bold text-xs hover:bg-brand-400 flex items-center gap-1.5 shadow-lg shadow-brand-500/10"
                        >
                          <Check className="w-4.5 h-4.5 stroke-[2.5]" />
                          <span>Accept</span>
                        </button>
                      </>
                    )}

                    {order.status === 'accepted' && (
                      <button
                        onClick={() => updateOrderStatus(order.id, 'completed')}
                        className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-dark-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/10"
                      >
                        <Check className="w-4.5 h-4.5 stroke-[2.5]" />
                        <span>Mark Completed</span>
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* Printable Receipt Modal */}
      {printOrder && (
        <Modal
          isOpen={!!printOrder}
          onClose={() => setPrintOrder(null)}
          title="Print Bill / Invoice"
          size="md"
        >
          <div className="space-y-6 text-slate-200">
            {/* Tax toggling option (Hidden in print output) */}
            <div className="no-print flex items-center justify-between p-4 bg-dark-950 border border-dark-800 rounded-2xl">
              <div>
                <p className="text-sm font-bold text-slate-200">Apply GST Tax to Bill?</p>
                <p className="text-xs text-slate-500">{`Check to add GST (${settings?.tax_rate || 5}%) to the items subtotal.`}</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyGST}
                  onChange={(e) => setApplyGST(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-dark-850 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-500 peer-checked:after:bg-dark-950 peer-checked:after:border-brand-500"></div>
              </label>
            </div>

            {/* Receipt layout container */}
            <div id="printable-receipt" className="bg-white text-dark-950 p-6 rounded-2xl border border-stone-300 font-sans text-sm max-w-sm mx-auto shadow-sm" style={{ fontWeight: 900 }}>
              <div className="text-center space-y-1">
                <h3 className="text-lg font-black uppercase tracking-tight text-dark-950">{restaurant?.name || 'RESTAURANT'}</h3>
                {restaurant?.address && <p className="text-[11px] text-stone-900 font-black">{restaurant.address}</p>}
                {restaurant?.phone && <p className="text-[11px] text-stone-900 font-black">Ph: {restaurant.phone}</p>}
                {restaurant?.gst_number && <p className="text-[11px] text-stone-900 font-black">GSTIN: {restaurant.gst_number}</p>}
                <div className="border-t-2 border-dashed border-dark-950 my-3"></div>
              </div>

              <div className="space-y-1 text-xs text-stone-900 mt-3 font-black">
                <div className="flex justify-between">
                  <span>ORDER: #{printOrder.id.substring(0, 8).toUpperCase()}</span>
                  <span>TABLE: {printOrder.table_number}</span>
                </div>
                <div className="flex justify-between">
                  <span>DATE: {new Date(printOrder.created_at).toLocaleDateString()}</span>
                  <span>TIME: {new Date(printOrder.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                {printOrder.customer_name && <div>CUSTOMER: {printOrder.customer_name}</div>}
                <div className="border-t-2 border-dashed border-dark-950 my-3"></div>
              </div>

              {/* Items Table */}
              <div className="space-y-2 mt-3 text-xs font-black">
                <div className="flex justify-between font-black text-dark-950">
                  <span className="w-1/2">ITEM</span>
                  <span className="w-1/6 text-center">QTY</span>
                  <span className="w-1/3 text-right">AMOUNT</span>
                </div>
                <div className="border-t-2 border-dark-950 my-2"></div>
                {printOrder.items?.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm py-1 border-b border-gray-200 last:border-0 items-start font-black text-stone-900">
                    <span className="w-1/2 flex-1 font-black">
                      {item.name}
                      {item.variant_name && <span className="block text-[10px] text-stone-750 font-black uppercase mt-0.5">{item.variant_name}</span>}
                    </span>
                    <span className="w-1/4 text-center font-black">x{item.quantity}</span>
                    <span className="w-1/3 text-right font-black">₹{(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
                <div className="border-t-2 border-dark-950 my-2"></div>
              </div>

              {/* Bill Totals */}
              <div className="space-y-1.5 text-xs text-stone-900 mt-4 font-black">
                <div className="flex justify-between font-black">
                  <span>Subtotal</span>
                  <span>₹{parseFloat(printOrder.items?.reduce((sum, item) => sum + (item.price * item.quantity), 0) || 0).toFixed(2)}</span>
                </div>
                
                {applyGST && (
                  <div className="flex justify-between text-[11px] font-black">
                    <span>{`GST (${settings?.tax_rate || 5}%)`}</span>
                    <span>₹{parseFloat(printOrder.items?.reduce((sum, item) => sum + (item.price * item.quantity), 0) * (settings?.tax_rate || 5) / 100).toFixed(2)}</span>
                  </div>
                )}

                <div className="border-t-2 border-dashed border-dark-950 my-3"></div>
                <div className="flex justify-between text-sm font-black text-dark-950">
                  <span>GRAND TOTAL</span>
                  <span>
                    ₹{parseFloat(
                      printOrder.items?.reduce((sum, item) => sum + (item.price * item.quantity), 0) * 
                      (1 + (applyGST ? (settings?.tax_rate || 5) / 100 : 0))
                    ).toFixed(2)}
                  </span>
                </div>
                <div className="border-t-2 border-dashed border-dark-950 my-3"></div>
              </div>

              <div className="text-center text-[10px] text-stone-900 mt-6 space-y-1 font-black">
                <p className="font-black">THANK YOU FOR VISITING!</p>
                <p className="font-black">COME BACK SOON</p>
              </div>
            </div>

            {/* Print Action Buttons (Hidden in print output) */}
            <div className="no-print flex gap-3">
              <button
                onClick={() => setPrintOrder(null)}
                className="flex-1 py-3 rounded-xl bg-dark-900 hover:bg-dark-850 text-slate-400 hover:text-slate-200 border border-dark-800 text-sm font-semibold transition-colors"
              >
                Close
              </button>
              <button
                onClick={async () => {
                  const billHtml = buildReceiptHtml(printOrder, applyGST);
                  const billPrinter = localStorage.getItem('bill_printer_name') || 'Default';
                  const qzPrinted = await printHTMLDirectly(billPrinter, billHtml);
                  if (!qzPrinted) {
                    openPrintPopup(billHtml);
                  }
                }}
                className="flex-1 py-3 rounded-xl bg-brand-500 hover:bg-brand-400 text-dark-950 text-sm font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-brand-500/10 transition-transform active:scale-95"
              >
                <Printer className="w-4 h-4" />
                <span>Print Invoice</span>
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Printable KOT Modal */}
      {kotOrder && (
        <Modal
          isOpen={!!kotOrder}
          onClose={() => setKotOrder(null)}
          title="Print Kitchen Ticket (KOT)"
          size="md"
        >
          <div className="space-y-6 text-slate-200">
            {/* KOT layout container */}
            <div id="printable-kot" className="bg-white text-dark-950 p-6 rounded-2xl border border-stone-200 font-mono text-sm max-w-sm mx-auto shadow-sm">
              <div className="text-center space-y-1">
                <h3 className="text-xl font-black uppercase tracking-tight text-dark-950">KITCHEN ORDER TICKET</h3>
                <p className="text-stone-400">--------------------------------</p>
              </div>

              <div className="space-y-1 text-sm font-bold text-dark-950 mt-3">
                <div className="flex justify-between text-xl">
                  <span>TABLE: {kotOrder.table_number}</span>
                </div>
                <div className="flex justify-between text-xs font-normal text-stone-700 mt-1">
                  <span>ORDER: #{kotOrder.id.substring(0, 8).toUpperCase()}</span>
                  <span>{new Date(kotOrder.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <p className="text-stone-400 font-normal mt-2">--------------------------------</p>
              </div>

              {/* Items Table */}
              <div className="space-y-2 mt-3 text-sm">
                <div className="flex justify-between font-black text-dark-950">
                  <span className="w-3/4">ITEM</span>
                  <span className="w-1/4 text-center">QTY</span>
                </div>
                <p className="text-stone-400">--------------------------------</p>
                {kotOrder.items?.filter(item => {
                  const isAddOn = kotOrder.items.some(i => i.status === 'accepted') && kotOrder.items.some(i => i.status === 'pending');
                  if (isAddOn) {
                    return item.status === 'pending';
                  }
                  return true;
                }).map((item) => {
                  const isExtra = item.status === 'pending' && kotOrder.items.some(i => i.status === 'accepted');
                  return (
                    <div key={item.id} className={`flex justify-between font-bold ${isExtra ? 'text-sky-700 bg-sky-50 p-1 rounded -mx-1' : 'text-dark-950 py-1'}`}>
                      <span className="w-3/4 pr-2 flex flex-col justify-center">
                        <span className="flex items-center gap-1">
                          {item.name} 
                          {isExtra && <span className="text-[10px] bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded-full whitespace-nowrap">NEW</span>}
                        </span>
                        {item.variant_name && <span className="text-[10px] text-stone-500 uppercase mt-0.5">{item.variant_name}</span>}
                      </span>
                      <span className="w-1/4 text-center text-lg">{item.quantity}</span>
                    </div>
                  );
                })}
                <p className="text-stone-400">--------------------------------</p>
              </div>

              {kotOrder.special_instructions && (
                <div className="mt-4 p-3 border-2 border-dashed border-stone-300 rounded-lg">
                  <p className="text-xs font-bold uppercase text-stone-500 mb-1">Special Instructions:</p>
                  <p className="text-sm font-bold text-dark-950">{kotOrder.special_instructions}</p>
                </div>
              )}
            </div>

            {/* Print Action Buttons */}
            <div className="no-print flex gap-3">
              <button
                onClick={() => setKotOrder(null)}
                className="flex-1 py-3 rounded-xl bg-dark-900 hover:bg-dark-850 text-slate-400 hover:text-slate-200 border border-dark-800 text-sm font-semibold transition-colors"
              >
                Close
              </button>
              <button
                onClick={async () => {
                  const kotHtml = buildKOTHtml(kotOrder);
                  const kitchenPrinter = localStorage.getItem('kitchen_printer_name') || 'Kitchen Printer';
                  const qzPrinted = await printHTMLDirectly(kitchenPrinter, kotHtml);
                  if (!qzPrinted) {
                    openPrintPopup(kotHtml);
                  }
                }}
                className="flex-1 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-sm font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-sky-500/10 transition-transform active:scale-95"
              >
                <Printer className="w-4 h-4" />
                <span>Print KOT</span>
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Orders;
