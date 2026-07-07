import React, { useEffect, useState } from 'react';
import { useOrders } from '../context/OrderContext';
import { printHTMLDirectly } from '../utils/qzHelper';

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
      if (order.status !== 'pending' && order.status !== 'accepted') continue;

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

  // When currentPrint is set, print using QZ Tray or fallback to hidden iframe
  useEffect(() => {
    if (!currentPrint) return;

    const timer = setTimeout(async () => {
      try {
        // Build KOT HTML
        const order = currentPrint.order;
        const items = currentPrint.items;
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const orderId = order.id.substring(0, 8).toUpperCase();

        const itemsHtml = items.map(item => `
          <tr>
            <td style="padding:4px 0;font-weight:700;">
              ${item.name}
              ${item.variant_name ? `<div style="font-size:10px;color:#666;text-transform:uppercase;margin-top:2px;">${item.variant_name}</div>` : ''}
            </td>
            <td style="padding:4px 0;text-align:center;font-weight:700;font-size:16px;">${item.quantity}</td>
          </tr>
        `).join('');

        const specialHtml = order.special_instructions ? `
          <div style="margin-top:10px;padding:8px;border:2px dashed #999;border-radius:6px;">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#666;margin-bottom:4px;">Special Instructions:</div>
            <div style="font-size:13px;font-weight:700;">${order.special_instructions}</div>
          </div>
        ` : '';

        const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title> </title>
  <style>
    @page { size: 80mm auto; margin: 0mm !important; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 80mm; margin: 0; padding: 0; }
    body {
      font-family: 'Courier New', Courier, monospace;
      font-size: 13px;
      font-weight: 900;
      color: #000;
      padding: 3mm;
    }
    h2 { font-size: 16px; text-align: center; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; }
    .divider { text-align: center; color: #000; margin: 6px 0; font-size: 12px; }
    .table-num { font-size: 20px; font-weight: 900; }
    .meta td { padding: 2px 0; font-size: 11px; }
    .items { width: 100%; border-collapse: collapse; }
    .items th { font-size: 12px; font-weight: 900; text-align: left; padding: 4px 0; border-bottom: 1px dashed #000; }
    .items th:last-child { text-align: center; }
    .items td { font-size: 13px; vertical-align: top; }
    @media print {
      @page { size: 80mm auto; margin: 0mm !important; }
      html, body { width: 80mm; margin: 0; padding: 0; }
      body { padding: 2mm; }
    }
  </style>
</head>
<body>
  <h2>KITCHEN ORDER TICKET</h2>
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
</body>
</html>`;

        // 1. Try printing via QZ Tray to the configured Kitchen Printer
        const kitchenPrinter = localStorage.getItem('kitchen_printer_name') || 'Kitchen Printer';
        const qzPrinted = await printHTMLDirectly(kitchenPrinter, html);
        
        if (qzPrinted) {
          console.log(`KOT printed successfully via QZ Tray to printer: "${kitchenPrinter}"`);
          return;
        }

        // 2. Fallback to browser print using hidden iframe if QZ Tray is not running
        console.log('QZ Tray not active. Falling back to browser print.');
        let iframe = document.getElementById('kot-print-frame');
        if (!iframe) {
          iframe = document.createElement('iframe');
          iframe.id = 'kot-print-frame';
          iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;overflow:hidden;';
          document.body.appendChild(iframe);
        }

        const iframeDoc = iframe.contentWindow || iframe.contentDocument;
        const doc = iframeDoc.document || iframeDoc;
        doc.open();
        doc.write(html);
        doc.close();

        // Wait for iframe content to render, then trigger print
        setTimeout(() => {
          try {
            iframe.contentWindow.print();
          } catch (e) {
            console.error('Iframe print failed, trying main window:', e);
            window.print();
          }
        }, 200);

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
