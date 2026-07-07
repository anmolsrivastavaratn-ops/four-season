import React, { useEffect, useState } from 'react';
import { useOrders } from '../context/OrderContext';

const KOTAutoPrinter = () => {
  const { orders, loadingOrders } = useOrders();
  
  const [currentPrint, setCurrentPrint] = useState(null);
  const [isPrinting, setIsPrinting] = useState(false);

  // Load printed items from local storage
  const [printedItemIds, setPrintedItemIds] = useState(() => {
    try {
      const saved = localStorage.getItem('printed_item_ids');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  const markItemsAsPrinted = (itemIds) => {
    setPrintedItemIds(prev => {
      const updated = { ...prev };
      itemIds.forEach(id => {
        updated[id] = true;
      });
      localStorage.setItem('printed_item_ids', JSON.stringify(updated));
      return updated;
    });
  };

  useEffect(() => {
    // Read directly to get the latest setting
    const autoPrintEnabled = localStorage.getItem('auto_print_kot') === 'true';
    if (!autoPrintEnabled || loadingOrders || orders.length === 0 || isPrinting) return;

    // Read fresh printed items directly from localStorage to prevent multi-tab print race conditions
    let freshPrintedIds = {};
    try {
      const saved = localStorage.getItem('printed_item_ids');
      freshPrintedIds = saved ? JSON.parse(saved) : {};
    } catch (e) {
      freshPrintedIds = {};
    }

    // Scan for unprinted items in active orders (pending or accepted)
    for (const order of orders) {
      // Only process orders that are in pending or accepted status
      if (order.status !== 'pending' && order.status !== 'accepted') continue;

      const unprintedItems = order.items?.filter(item => !freshPrintedIds[item.id]) || [];
      if (unprintedItems.length > 0) {
        // Immediately mark them as printed in localStorage and state BEFORE triggering print dialog.
        // This blocks other tabs from triggering prints for the same items.
        const updated = { ...freshPrintedIds };
        unprintedItems.forEach(item => {
          updated[item.id] = true;
        });
        localStorage.setItem('printed_item_ids', JSON.stringify(updated));
        setPrintedItemIds(updated);

        // Start printing this order's new items
        setIsPrinting(true);
        setCurrentPrint({ order, items: unprintedItems });
        break; // Process one order at a time to avoid browser print blocking/spooling collisions
      }
    }
  }, [orders, loadingOrders, isPrinting]);

  useEffect(() => {
    if (!currentPrint) return;

    const timer = setTimeout(() => {
      try {
        window.print();
      } catch (e) {
        console.error('KOT Auto-Print error:', e);
      } finally {
        // Reset current print state
        setCurrentPrint(null);
        
        // Cooldown between prints to avoid overlapping print window events
        setTimeout(() => {
          setIsPrinting(false);
        }, 1200);
      }
    }, 400); // 400ms to allow DOM to render and stabilize

    return () => clearTimeout(timer);
  }, [currentPrint]);


  if (!currentPrint) return null;

  return (
    <div className="hidden print:block font-mono text-xs">
      <div id="printable-kot" className="bg-white text-dark-950 p-6 rounded-2xl border border-stone-200 text-sm max-w-sm mx-auto shadow-sm">
        <div className="text-center space-y-1">
          <h3 className="text-xl font-black uppercase tracking-tight text-dark-950">KITCHEN ORDER TICKET</h3>
          <p className="text-stone-400">--------------------------------</p>
        </div>

        <div className="space-y-1 text-sm font-bold text-dark-950 mt-3">
          <div className="flex justify-between text-xl">
            <span>TABLE: {currentPrint.order.table_number}</span>
          </div>
          <div className="flex justify-between text-xs font-normal text-stone-700 mt-1">
            <span>ORDER: #{currentPrint.order.id.substring(0, 8).toUpperCase()}</span>
            <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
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
          {currentPrint.items.map((item) => (
            <div key={item.id} className="flex justify-between font-bold text-dark-950 py-1">
              <span className="w-3/4 pr-2 flex flex-col justify-center">
                <span className="flex items-center gap-1">
                  {item.name} 
                  <span className="text-[10px] bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded-full whitespace-nowrap">NEW</span>
                </span>
                {item.variant_name && <span className="text-[10px] text-stone-500 uppercase mt-0.5">{item.variant_name}</span>}
              </span>
              <span className="w-1/4 text-center text-lg">{item.quantity}</span>
            </div>
          ))}
          <p className="text-stone-400">--------------------------------</p>
        </div>

        {currentPrint.order.special_instructions && (
          <div className="mt-4 p-3 border-2 border-dashed border-stone-300 rounded-lg">
            <p className="text-xs font-bold uppercase text-stone-500 mb-1">Special Instructions:</p>
            <p className="text-sm font-bold text-dark-950">{currentPrint.order.special_instructions}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default KOTAutoPrinter;
