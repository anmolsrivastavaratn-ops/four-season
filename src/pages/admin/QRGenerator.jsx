import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageLoader } from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import { QRCodeSVG } from 'qrcode.react';
import { Plus, Trash, Download, Printer, QrCode } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const QRGenerator = () => {
  const { restaurant } = useAuth();
  const { showToast } = useToast();

  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tableNumber, setTableNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Reference for printing card
  const printRef = useRef(null);

  const fetchTables = async (isBackground = false) => {
    if (!restaurant) {
      setLoading(false);
      return;
    }
    if (!isBackground) {
      setLoading(true);
    }
    try {
      const { data, error } = await supabase
        .from('tables')
        .select('*')
        .eq('restaurant_id', restaurant.id)
        .order('table_number', { ascending: true });
      if (!error && data) {
        // Sort numerically since table_number is text
        const sorted = [...data].sort((a, b) => {
          return (parseInt(a.table_number) || 0) - (parseInt(b.table_number) || 0);
        });
        setTables(sorted);
        localStorage.setItem(`admin_tables_${restaurant.id}`, JSON.stringify(sorted));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (restaurant) {
      const cached = localStorage.getItem(`admin_tables_${restaurant.id}`);
      if (cached) {
        try {
          setTables(JSON.parse(cached));
          setLoading(false);
          fetchTables(true);
          return;
        } catch (e) {
          console.error(e);
        }
      }
      fetchTables(false);
    }
  }, [restaurant]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!tableNumber) return;
    if (!restaurant) {
      showToast('No active restaurant profile loaded. Please register a new account.', 'error');
      return;
    }
    setSubmitting(true);

    try {
      // Check if table number already exists
      if (tables.find((t) => t.table_number === tableNumber.trim())) {
        showToast(`Table ${tableNumber} already exists.`, 'warning');
        setSubmitting(false);
        return;
      }

      const { error } = await supabase
        .from('tables')
        .insert({
          restaurant_id: restaurant.id,
          table_number: tableNumber.trim()
        });

      if (error) throw error;
      showToast(`Table ${tableNumber} created successfully!`, 'success');
      setIsModalOpen(false);
      setTableNumber('');
      fetchTables(true);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (tableId, number) => {
    if (!window.confirm(`Are you sure you want to remove Table ${number}? Any scans of this QR will no longer auto-detect the table.`)) return;

    try {
      const { error } = await supabase
        .from('tables')
        .delete()
        .eq('id', tableId);

      if (error) throw error;
      showToast(`Table ${number} deleted.`, 'success');
      fetchTables(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const getQRValue = (table) => {
    if (!restaurant || !table) return '';
    // Generate Hash Router URL with secure table UUID to prevent URL spoofing
    return `${window.location.origin}${window.location.pathname}#/menu/${restaurant.slug}?table=${table.id}`;
  };

  const downloadQR = (tableNum) => {
    const svg = document.getElementById(`qr-svg-${tableNum}`);
    if (!svg) return;
    
    const svgString = new XMLSerializer().serializeToString(svg);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const URL = window.URL || window.webkitURL || window;
    const blobURL = URL.createObjectURL(svgBlob);
    
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1000;
      canvas.height = 1000;
      const context = canvas.getContext('2d');
      
      // Draw white background
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 50, 50, 900, 900);
      
      const pngURL = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.href = pngURL;
      downloadLink.download = `${restaurant.slug}-table-${tableNum}-qr.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    };
    image.src = blobURL;
    showToast(`Downloading Table ${tableNum} QR Code PNG...`, 'info');
  };

  const printQRCard = (table) => {
    const qrValue = getQRValue(table);
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Print QR Card - Table ${table.table_number}</title>
          <style>
            body {
              font-family: 'Inter', sans-serif;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 90vh;
              background-color: #fafafa;
              margin: 0;
            }
            .card {
              width: 320px;
              padding: 40px;
              background: white;
              border-radius: 24px;
              box-shadow: 0 4px 20px rgba(0,0,0,0.08);
              text-align: center;
              border: 1px solid #eaeaea;
            }
            .logo-text {
              font-size: 20px;
              font-weight: 800;
              color: #f59e0b;
              margin-bottom: 5px;
            }
            .rest-name {
              font-size: 24px;
              font-weight: 700;
              color: #1f2937;
              margin-bottom: 24px;
            }
            .qr-container {
              display: inline-block;
              padding: 15px;
              background: #fafafa;
              border: 1px solid #eaeaea;
              border-radius: 16px;
              margin-bottom: 24px;
            }
            .instructions {
              font-size: 16px;
              font-weight: 600;
              color: #374151;
            }
            .sub-instructions {
              font-size: 12px;
              color: #6b7280;
              margin-top: 5px;
            }
            .table-badge {
              display: inline-block;
              padding: 6px 16px;
              background: #111827;
              color: #f59e0b;
              border-radius: 99px;
              font-weight: 700;
              font-size: 14px;
              margin-bottom: 20px;
            }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="logo-text">Smart QR Menu</div>
            <div class="rest-name">${restaurant.name}</div>
            
            <div class="table-badge">TABLE ${table.table_number}</div>
            
            <div class="qr-container" id="qr-target"></div>
            
            <div class="instructions">Scan to View Menu & Order</div>
            <div class="sub-instructions">No app installation required</div>
          </div>
          <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
          <script>
            new QRCode(document.getElementById("qr-target"), {
              text: "${qrValue}",
              width: 180,
              height: 180,
              colorDark : "#000000",
              colorLight : "#ffffff",
              correctLevel : QRCode.CorrectLevel.H
            });
            window.onload = function() {
              window.print();
              setTimeout(() => { window.close(); }, 500);
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (loading) {
    return <PageLoader message="Loading restaurant tables list..." />;
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display text-slate-100 tracking-tight">QR Code Generator</h2>
          <p className="text-sm text-slate-400 mt-1">Manage restaurant dining tables and download scan-to-order cards</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-5 py-3 rounded-2xl bg-brand-500 hover:bg-brand-400 text-dark-950 font-bold text-sm flex items-center gap-1.5 shadow-lg shadow-brand-500/10 transition-transform active:scale-95 shrink-0"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
          <span>Add New Table</span>
        </button>
      </div>

      {/* Tables Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <AnimatePresence mode="popLayout">
          {tables.length === 0 ? (
            <div className="col-span-full py-16 text-center text-slate-500 bg-dark-900/10 border border-dark-800/40 rounded-2xl p-6">
              <QrCode className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-medium">No Dining Tables Configured</p>
              <p className="text-xs text-slate-600 mt-1">Add tables (e.g. Table 1, Table 2) to generate unique dining QR codes.</p>
            </div>
          ) : (
            tables.map((table) => {
              const qrValue = getQRValue(table);
              return (
                <motion.div
                  key={table.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ type: 'spring', duration: 0.3 }}
                  className="glass-card flex flex-col items-center justify-between border border-dark-800/40 hover:border-dark-700/60 p-6 group text-center"
                >
                  <div className="space-y-4 w-full">
                    {/* Badge header */}
                    <div className="flex justify-between items-center w-full">
                      <span className="px-2.5 py-1 text-xs font-bold bg-brand-500/10 text-brand-400 border border-brand-500/25 rounded-full">
                        Table {table.table_number}
                      </span>
                      <button
                        onClick={() => handleDelete(table.id, table.table_number)}
                        className="p-1.5 rounded-lg bg-rose-500/5 hover:bg-rose-500 hover:text-dark-950 text-rose-400 transition-colors opacity-0 group-hover:opacity-100"
                        title="Delete Table"
                      >
                        <Trash className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* QR Code Container */}
                    <div className="bg-white p-3 rounded-2xl shadow-inner inline-block my-2">
                      <QRCodeSVG
                        id={`qr-svg-${table.table_number}`}
                        value={qrValue}
                        size={150}
                        level="H"
                        includeMargin={false}
                      />
                    </div>

                    <a 
                      href={qrValue} 
                      target="_blank" 
                      rel="noreferrer"
                      className="text-[11px] text-brand-400 hover:text-brand-300 hover:underline truncate w-full font-mono bg-dark-950/80 px-2 py-1.5 rounded border border-dark-850 cursor-pointer text-center block mt-1"
                      title="Click to open menu in new tab"
                    >
                      Test Menu Link
                    </a>
                  </div>

                  {/* Actions Tray */}
                  <div className="grid grid-cols-2 gap-2.5 w-full mt-4">
                    <button
                      onClick={() => downloadQR(table.table_number)}
                      className="py-2.5 px-3 rounded-xl bg-dark-800 hover:bg-dark-700 text-slate-200 hover:text-white transition-colors text-xs font-bold flex items-center justify-center gap-1 border border-dark-700"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>PNG</span>
                    </button>
                    <button
                      onClick={() => printQRCard(table)}
                      className="py-2.5 px-3 rounded-xl bg-brand-500 hover:bg-brand-400 text-dark-950 transition-colors text-xs font-bold flex items-center justify-center gap-1 shadow-lg shadow-brand-500/5"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Card</span>
                    </button>
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Add table modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Restaurant Table"
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Table Identifier (Number/Name)</label>
            <input
              type="text"
              placeholder="e.g. 5, 5B, Patio 2"
              required
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              className="w-full text-sm p-3 bg-dark-950 border border-dark-800 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
            />
            <p className="text-[10px] text-slate-500 mt-1">This will automatically be read by the camera scanner and attached to orders.</p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-gradient-to-tr from-brand-600 to-amber-500 hover:from-brand-500 hover:to-amber-400 text-dark-950 font-bold text-sm rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-brand-500/10"
          >
            {submitting ? (
              <div className="w-4 h-4 border-2 border-dark-950/20 border-t-dark-950 rounded-full animate-spin" />
            ) : (
              <span>Generate QR Code</span>
            )}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default QRGenerator;
