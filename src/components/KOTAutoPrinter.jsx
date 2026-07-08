import React, { useEffect, useState } from 'react';
import { useOrders } from '../context/OrderContext';
import { useAuth } from '../context/AuthContext';

const KOTAutoPrinter = () => {
  const { orders, loadingOrders, updateOrderStatus } = useOrders();
  const { settings } = useAuth();
  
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

  useEffect(() => {
    if (loadingOrders || orders.length === 0) return;

    // Auto-promote any pending orders to accepted first (always auto-accept now that confirm mode is removed)
    for (const order of orders) {
      if (order.status === 'pending') {
        updateOrderStatus(order.id, 'accepted');
        return; // Exit and wait for the status update to reflect before printing
      }
    }

    // Read directly to get the latest setting
    const autoPrintEnabled = localStorage.getItem('auto_print_kot') === 'true';
    if (!autoPrintEnabled || isPrinting) return;

    // Read fresh printed items directly from localStorage to prevent multi-tab print race conditions
    let freshPrintedIds = {};
    try {
      const saved = localStorage.getItem('printed_item_ids');
      freshPrintedIds = saved ? JSON.parse(saved) : {};
    } catch (e) {
      freshPrintedIds = {};
    }

    // Scan for unprinted items — ONLY in accepted orders
    for (const order of orders) {
      if (order.status !== 'accepted') continue;

      const unprintedItems = order.items?.filter(item => !freshPrintedIds[item.id]) || [];

      if (unprintedItems.length > 0) {
        // Immediately mark them as printed in localStorage BEFORE triggering print
        const updated = { ...freshPrintedIds };
        unprintedItems.forEach(item => {
          updated[item.id] = true;
        });
        localStorage.setItem('printed_item_ids', JSON.stringify(updated));
        setPrintedItemIds(updated);

        // Start printing
        setIsPrinting(true);
        setCurrentPrint({ order, items: unprintedItems });
        break;
      }
    }
  }, [orders, loadingOrders, isPrinting]);

  // When currentPrint is set, print using a pop-up window
  useEffect(() => {
    if (!currentPrint) return;

    const timer = setTimeout(async () => {
      try {
        // Build KOT HTML
        const order = currentPrint.order;
        const items = currentPrint.items;
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const orderId = order.id.substring(0, 8).toUpperCase();

        // Read fresh printed items list to identify add-ons
        let freshPrintedIds = {};
        try {
          const saved = localStorage.getItem('printed_item_ids');
          freshPrintedIds = saved ? JSON.parse(saved) : {};
        } catch (e) {
          freshPrintedIds = {};
        }

        // Identify if this is a subsequent print of items (add-on)
        const hasPrintedItems = order.items?.some(i => freshPrintedIds[i.id] && !items.some(unprinted => unprinted.id === i.id));

        const itemsHtml = items.map(item => {
          const isExtra = hasPrintedItems;
          return `
          <tr>
            <td style="padding:5px 0;font-weight:900;font-size:18px;text-transform:uppercase;font-family:'Courier New', Courier, monospace;">
              ${item.name}${isExtra ? ` <span style="font-size:16px;color:#000000;font-weight:900;margin-left:6px;display:inline-block;font-family:'Courier New', Courier, monospace !important;">[NEW]</span>` : ''}
              ${item.variant_name ? `<div style="font-size:14px;color:#000;text-transform:uppercase;margin-top:2px;font-weight:900;font-family:'Courier New', Courier, monospace;">${item.variant_name}</div>` : ''}
            </td>
            <td style="padding:5px 0;text-align:center;font-weight:900;font-size:18px;font-family:'Courier New', Courier, monospace;">${item.quantity}</td>
          </tr>`;
        }).join('');

        const specialHtml = order.special_instructions ? `
          <div style="margin-top:12px;padding:8px;border:2px dashed #000;border-radius:6px;font-family:'Courier New', Courier, monospace;">
            <div style="font-size:11px;font-weight:900;text-transform:uppercase;color:#000;margin-bottom:4px;">Special Instructions:</div>
            <div style="font-size:15px;font-weight:900;">${order.special_instructions}</div>
          </div>
        ` : '';

        const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title> </title>
  <style>
    @page { size: 80mm auto; margin: 0mm !important; }
    * { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Courier New', Courier, monospace !important; font-weight: 900 !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body { width: 80mm; margin: 0; padding: 0; }
    body {
      color: #000;
      padding: 3mm;
    }
    h2 { font-size: 18px; text-align: center; text-transform: uppercase; letter-spacing: 1px; }
    .divider { text-align: center; color: #000; margin: 6px 0; font-size: 14px; }
    .table-num { font-size: 24px; margin-bottom: 2px; }
    .meta td { padding: 2px 0; font-size: 13px; }
    .items { width: 100%; border-collapse: collapse; }
    .items th { font-size: 13px; text-align: left; padding: 5px 0; border-bottom: 2px solid #000; }
    .items th:last-child { text-align: center; }
    .items td { font-size: 18px; vertical-align: top; }
    @media print {
      @page { size: 80mm auto; margin: 0mm !important; }
      html, body { width: 80mm; margin: 0; padding: 0; }
      body { padding: 2mm; }
    }
  </style>
</head>
<body>
  <h2>KITCHEN ORDER</h2>
  <div class="divider">--------------------------------</div>
  <div class="table-num">TABLE: ${order.table_number}</div>
  <table class="meta" style="width:100%;">
    <tr>
      <td>ORDER: #${orderId}</td>
      <td style="text-align:right;">${timeStr}</td>
    </tr>
  </table>
  <div class="divider">--------------------------------</div>
  <table class="items">
    <thead>
      <tr><th style="width:75%;">ITEM</th><th style="width:25%;text-align:center;">QTY</th></tr>
    </thead>
    <tbody>${itemsHtml}</tbody>
  </table>
  <div class="divider">--------------------------------</div>
  ${specialHtml}

  <script>
    window.onload = function() {
      setTimeout(function() { 
        window.focus();
        window.print(); 
      }, 150);
    };
  </script>
</body>
</html>`;

        // Print silently using a hidden iframe to bypass popup blocker
        console.log('Triggering KOT print via hidden iframe.');
        let iframe = document.getElementById('kot-print-iframe');
        if (!iframe) {
          iframe = document.createElement('iframe');
          iframe.id = 'kot-print-iframe';
          iframe.style.position = 'absolute';
          iframe.style.width = '0px';
          iframe.style.height = '0px';
          iframe.style.border = 'none';
          iframe.style.top = '-1000px';
          iframe.style.left = '-1000px';
          document.body.appendChild(iframe);
        }

        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(html);
        doc.close();

      } catch (e) {
        console.error('KOT Auto-Print error:', e);
      } finally {
        setCurrentPrint(null);
        setTimeout(() => {
          setIsPrinting(false);
        }, 2000);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [currentPrint]);

  // This component renders nothing visible
  return null;
};

export default KOTAutoPrinter;
