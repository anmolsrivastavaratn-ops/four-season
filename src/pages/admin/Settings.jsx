import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Settings as SettingsIcon, Shield, DollarSign, Gift, Percent, Save, Printer } from 'lucide-react';
import { initQz, getSystemPrinters } from '../../utils/qzHelper';

const Settings = () => {
  const { settings, updateSettings } = useAuth();
  const { showToast } = useToast();

  // Form states
  const [currency, setCurrency] = useState('INR');
  const [taxRate, setTaxRate] = useState('0');
  const [loyaltyEnabled, setLoyaltyEnabled] = useState(true);
  const [pointsPerVisit, setPointsPerVisit] = useState('10');
  const [visitPointsThreshold, setVisitPointsThreshold] = useState('100');
  const [freeItemDescription, setFreeItemDescription] = useState('');
  const [autoAcceptOrders, setAutoAcceptOrders] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Printer routing states
  const [billPrinter, setBillPrinter] = useState(() => localStorage.getItem('bill_printer_name') || 'Default');
  const [kitchenPrinter, setKitchenPrinter] = useState(() => localStorage.getItem('kitchen_printer_name') || 'Kitchen Printer');
  const [printersList, setPrintersList] = useState([]);
  const [qzConnected, setQzConnected] = useState(false);

  // Load available system printers if QZ Tray is active
  useEffect(() => {
    const loadPrinters = async () => {
      const active = await initQz();
      setQzConnected(active);
      if (active) {
        const list = await getSystemPrinters();
        setPrintersList(list);
      }
    };
    loadPrinters();
  }, []);

  // Sync state with loaded settings
  useEffect(() => {
    if (settings) {
      setCurrency(settings.currency || 'INR');
      setTaxRate(settings.tax_rate.toString() || '0');
      setLoyaltyEnabled(settings.loyalty_enabled ?? true);
      setPointsPerVisit((settings.points_per_visit || 10).toString());
      setVisitPointsThreshold((settings.visit_points_threshold || 100).toString());
      setFreeItemDescription(settings.free_item_description || '');
      setAutoAcceptOrders(settings.auto_accept_orders ?? false);
    }
  }, [settings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const taxNum = parseFloat(taxRate);
    const ptsNum = parseInt(pointsPerVisit);
    const thresholdNum = parseInt(visitPointsThreshold);

    if (isNaN(taxNum) || taxNum < 0) {
      showToast('Please enter a valid tax percentage.', 'warning');
      setSubmitting(false);
      return;
    }

    try {
      await updateSettings({
        currency,
        tax_rate: taxNum,
        loyalty_enabled: loyaltyEnabled,
        points_per_visit: ptsNum || 0,
        visit_points_threshold: thresholdNum || 100,
        free_item_description: freeItemDescription.trim(),
        auto_accept_orders: autoAcceptOrders
      });

      // Save printers locally (per-device config)
      localStorage.setItem('bill_printer_name', billPrinter);
      localStorage.setItem('kitchen_printer_name', kitchenPrinter);
      
    } catch (err) {
      console.error(err);
      showToast('Error saving settings.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div>
        <h2 className="text-3xl font-bold font-display text-slate-100 tracking-tight">System Settings</h2>
        <p className="text-sm text-slate-400 mt-1">Configure invoicing currencies, taxes, and customer rewards rules</p>
      </div>

      <div className="max-w-3xl">
        <div className="glass-panel border border-dark-800/40 rounded-3xl p-6 shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* 1. General Invoicing section */}
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-200 flex items-center gap-2 pb-2 border-b border-dark-800/60">
                <DollarSign className="w-5 h-5 text-brand-400" />
                <span>Invoicing & Currency</span>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Currency selector */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">Active Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full glass-input"
                  >
                    <option value="INR">Indian Rupee (₹)</option>
                    <option value="USD">US Dollar ($)</option>
                    <option value="EUR">Euro (€)</option>
                    <option value="GBP">British Pound (£)</option>
                  </select>
                </div>

                {/* Tax Rate */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">Tax / VAT Rate (%)</label>
                  <div className="relative">
                    <Percent className="absolute left-3.5 top-3.5 text-slate-500 w-5 h-5" />
                    <input
                      type="number"
                      step="0.01"
                      placeholder="e.g. 5.00"
                      value={taxRate}
                      onChange={(e) => setTaxRate(e.target.value)}
                      className="w-full pl-11 glass-input"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Calculates dynamically at check-out in customer carts.</p>
                </div>
              </div>
            </div>

            {/* 2. Order Acceptance Settings */}
            <div className="space-y-4 pt-4">
              <h3 className="text-base font-bold text-slate-200 flex items-center gap-2 pb-2 border-b border-dark-800/60">
                <Shield className="w-5 h-5 text-amber-500" />
                <span>Order Automation</span>
              </h3>
              
              <div className="flex justify-between items-center bg-dark-950/60 p-4 border border-dark-800 rounded-2xl">
                <div>
                  <p className="text-sm font-bold text-slate-200">Auto-Accept Guest Orders</p>
                  <p className="text-xs text-slate-500">When enabled, guest table orders bypass "Pending" status and start preparing immediately.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={autoAcceptOrders}
                    onChange={(e) => setAutoAcceptOrders(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-dark-850 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-500 peer-checked:after:bg-dark-950 peer-checked:after:border-brand-500"></div>
                </label>
              </div>
            </div>

            {/* 2. Loyalty Settings section */}
            <div className="space-y-4 pt-4">
              <div className="flex justify-between items-center pb-2 border-b border-dark-800/60">
                <h3 className="text-base font-bold text-slate-200 flex items-center gap-2">
                  <Gift className="w-5 h-5 text-purple-400" />
                  <span>Loyalty & Dine-in Rewards</span>
                </h3>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={loyaltyEnabled}
                    onChange={(e) => setLoyaltyEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-dark-850 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-500 peer-checked:after:bg-dark-950 peer-checked:after:border-brand-500"></div>
                </label>
              </div>

              {loyaltyEnabled && (
                <div className="space-y-5 pt-2">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Points per visit */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">Points Per Scan/Visit</label>
                      <input
                        type="number"
                        placeholder="e.g. 10"
                        value={pointsPerVisit}
                        onChange={(e) => setPointsPerVisit(e.target.value)}
                        className="w-full glass-input"
                      />
                      <p className="text-[10px] text-slate-500 mt-1">Diners gain these points on every submitted table order.</p>
                    </div>

                    {/* Milestone threshold */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">Default Reward Target (Threshold)</label>
                      <input
                        type="number"
                        placeholder="e.g. 100"
                        value={visitPointsThreshold}
                        onChange={(e) => setVisitPointsThreshold(e.target.value)}
                        className="w-full glass-input"
                      />
                      <p className="text-[10px] text-slate-500 mt-1">Points milestone required to claim default freebies.</p>
                    </div>
                  </div>

                  {/* Free item description */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">Default Free Item Description</label>
                    <input
                      type="text"
                      placeholder="e.g. Free Hot Chocolate Fudge or Margherita Pizza slice"
                      value={freeItemDescription}
                      onChange={(e) => setFreeItemDescription(e.target.value)}
                      className="w-full glass-input"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 4. Printer Routing Settings (QZ Tray Integration) */}
            <div className="space-y-4 pt-4 border-t border-dark-800/40">
              <h3 className="text-base font-bold text-slate-200 flex items-center gap-2 pb-2 border-b border-dark-800/60">
                <Printer className="w-5 h-5 text-sky-400" />
                <span>Printer Routing (Local Setup)</span>
              </h3>
              
              <div className="bg-dark-950/60 p-4 border border-dark-800 rounded-2xl space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-dark-800/20">
                  <div>
                    <p className="text-sm font-bold text-slate-200">QZ Tray Connection</p>
                    <p className="text-xs text-slate-500">QZ Tray software must be running locally on this computer to print directly.</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${qzConnected ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                    {qzConnected ? 'Active (Connected)' : 'Inactive (Not Running)'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Bill/Invoice Printer */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">Bill / Invoice Printer</label>
                    {qzConnected && printersList.length > 0 ? (
                      <select
                        value={billPrinter}
                        onChange={(e) => setBillPrinter(e.target.value)}
                        className="w-full glass-input"
                      >
                        <option value="Default">Windows Default Printer</option>
                        {printersList.map((p, idx) => (
                          <option key={idx} value={p}>{p}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={billPrinter}
                        onChange={(e) => setBillPrinter(e.target.value)}
                        placeholder="e.g. Default"
                        className="w-full glass-input"
                      />
                    )}
                    <p className="text-[10px] text-slate-500 mt-1">Select or type the printer name for customer bills.</p>
                  </div>

                  {/* KOT/Kitchen Printer */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">KOT / Kitchen Printer</label>
                    {qzConnected && printersList.length > 0 ? (
                      <select
                        value={kitchenPrinter}
                        onChange={(e) => setKitchenPrinter(e.target.value)}
                        className="w-full glass-input"
                      >
                        {printersList.map((p, idx) => (
                          <option key={idx} value={p}>{p}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={kitchenPrinter}
                        onChange={(e) => setKitchenPrinter(e.target.value)}
                        placeholder="e.g. Kitchen Printer"
                        className="w-full glass-input"
                      />
                    )}
                    <p className="text-[10px] text-slate-500 mt-1">Select or type the printer name for kitchen tickets.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Save settings */}
            <div className="pt-4 flex items-center justify-between border-t border-dark-800/40">
              <div className="flex items-center gap-2 text-slate-400 text-xs">
                <Shield className="w-4 h-4 text-emerald-500" />
                <span>Settings lock updates RLS policies.</span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="py-3.5 px-6 rounded-2xl bg-brand-500 hover:bg-brand-400 text-dark-950 font-bold text-sm shadow-lg shadow-brand-500/10 flex items-center gap-1.5 transition-all disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{submitting ? 'Saving settings...' : 'Save Settings'}</span>
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
};

export default Settings;
