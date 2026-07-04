import React, { useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { motion } from 'framer-motion';
import { Mail, Lock, LogIn, Sparkles, Database, Download } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loadingForm, setLoadingForm] = useState(false);
  
  const { login, session, loading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-brand-500 border-t-brand-400 rounded-full animate-spin" />
      </div>
    );
  }

  if (session) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoadingForm(true);
    
    const res = await login(email, password);
    setLoadingForm(false);
    if (res.success) {
      navigate('/admin/dashboard');
    }
  };

  const handleDownloadPrintSetup = () => {
    const currentUrl = window.location.origin;
    const batContent = `@echo off
set SCRIPT="%TEMP%\\CreateShortcut.vbs"
echo Set oWS = WScript.CreateObject("WScript.Shell") > %SCRIPT%
echo sLinkFile = oWS.SpecialFolders("Desktop") ^& "\\ScanKaro Eats POS.lnk" >> %SCRIPT%
echo Set oLink = oWS.CreateShortcut(sLinkFile) >> %SCRIPT%
echo oLink.TargetPath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" >> %SCRIPT%
echo oLink.Arguments = "--kiosk-printing --app=${currentUrl} --user-data-dir=" ^& Chr(34) ^& "%LOCALAPPDATA%\\ScanKaroPOS" ^& Chr(34) >> %SCRIPT%
echo oLink.Description = "ScanKaro Eats Auto-Print POS" >> %SCRIPT%
echo oLink.IconLocation = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe, 0" >> %SCRIPT%
echo oLink.Save >> %SCRIPT%
echo MsgBox "Desktop shortcut 'ScanKaro Eats POS' has been created successfully! You can now use it from your desktop for silent KOT printing.", 64, "Install Success" >> %SCRIPT%
cscript //nologo %SCRIPT%
del %SCRIPT%`;

    const blob = new Blob([batContent], { type: 'application/bat' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Install_SCAN_karo_EATS.bat';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-dark-950 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Decorative Glows */}
      <div className="absolute top-1/4 left-1/4 w-[450px] h-[450px] bg-brand-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] bg-purple-500/10 rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', damping: 25 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-600 to-amber-400 flex items-center justify-center shadow-lg shadow-brand-500/20 mx-auto mb-4">
            <span className="font-display font-black text-dark-950 text-2xl">S</span>
          </div>
          <h1 className="text-3xl font-black font-display text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-amber-400 tracking-tight mb-1">
            SCAN करो EATS
          </h1>
          <h2 className="text-xl font-bold font-display text-slate-100 tracking-tight">Welcome Back</h2>
          <p className="text-sm text-slate-400 mt-1">Manage your digital QR menu and live orders</p>
        </div>

        <div className="glass-panel rounded-3xl p-8 border border-dark-800/80 shadow-2xl relative">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 text-slate-500 w-5 h-5" />
                <input
                  type="email"
                  placeholder="e.g. owner@restaurant.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 glass-input"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">Password</label>
                <a href="#/forgot-password" className="text-xs text-brand-400 hover:underline">Forgot password?</a>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 text-slate-500 w-5 h-5" />
                <input
                  type="password"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 glass-input"
                />
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loadingForm}
              className="w-full py-4 bg-gradient-to-tr from-brand-600 to-amber-500 hover:from-brand-500 hover:to-amber-400 text-dark-950 font-bold text-base rounded-2xl flex items-center justify-center gap-2 shadow-xl shadow-brand-500/10 transition-all active:scale-95 disabled:opacity-50"
            >
              {loadingForm ? (
                <div className="w-5 h-5 border-2 border-dark-950/20 border-t-dark-950 rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  <span>Log In to Dashboard</span>
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-slate-400 mt-6">
          New to SCAN करो EATS?{' '}
          <Link to="/register" className="text-brand-400 hover:underline font-semibold">
            Create an Account
          </Link>
        </p>

        {/* 1-Click Print Installer for Restaurants */}
        <div className="mt-8 pt-8 border-t border-dark-800 text-center">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">Restaurant PC Setup</p>
          <button 
            type="button"
            onClick={handleDownloadPrintSetup}
            className="inline-flex items-center justify-center w-full gap-2 px-4 py-3 bg-dark-900 hover:bg-dark-800 border border-dark-700 rounded-xl text-sm font-semibold text-slate-300 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-sky-400" />
            <span>Install SCAN करो EATS Desktop App</span>
          </button>
          <p className="text-[10px] text-slate-500 mt-2">Download this 1-click shortcut on your reception PC for true silent KOT printing.</p>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
