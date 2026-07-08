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
      <div className="min-h-screen bg-[#FFFDF9] flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#FFC72C] border-t-[#DA291C] rounded-full animate-spin" />
      </div>
    );
  }

  // Automatically route Capacitor mobile wrapper sessions to mobile app screens
  if (window.Capacitor) {
    return <Navigate to={session ? "/mobile-orders" : "/mobile-login"} replace />;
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
set "CHROME_PATH="

:: Try HKLM registry for Chrome App Path
for /f "tokens=2,*" %%A in ('reg query "HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe" /ve 2^>nul') do (
    set "CHROME_PATH=%%B"
)
:: Try HKCU registry for Chrome App Path
if "%CHROME_PATH%"=="" (
    for /f "tokens=2,*" %%A in ('reg query "HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe" /ve 2^>nul') do (
        set "CHROME_PATH=%%B"
    )
)

:: Try common Chrome install folders
if "%CHROME_PATH%"=="" (
    if exist "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" (
        set "CHROME_PATH=C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
    ) else if exist "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe" (
        set "CHROME_PATH=C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"
    ) else if exist "%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe" (
        set "CHROME_PATH=%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe"
    )
)

:: Clean quotes from Chrome path if present
if not "%CHROME_PATH%"=="" (
    set "CHROME_PATH=%CHROME_PATH:"=%"
)

set "TARGET_PATH=%CHROME_PATH%"

:: Fallback to Microsoft Edge if Chrome not found
if "%TARGET_PATH%"=="" (
    set "EDGE_PATH="
    for /f "tokens=2,*" %%A in ('reg query "HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\msedge.exe" /ve 2^>nul') do (
        set "EDGE_PATH=%%B"
    )
    if "%EDGE_PATH%"=="" (
        if exist "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe" (
            set "EDGE_PATH=C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
        ) else if exist "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe" (
            set "EDGE_PATH=C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe"
        )
    )
    if not "%EDGE_PATH%"=="" (
        set "EDGE_PATH=%EDGE_PATH:"=%"
        set "TARGET_PATH=%EDGE_PATH%"
    )
)

:: Ultimate fallback if neither is found
if "%TARGET_PATH%"=="" (
    set "TARGET_PATH=C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
)

:: Replace single backslashes with double backslashes for VBScript
set "ESC_PATH=%TARGET_PATH:\\=\\\\%"
set "ESC_PATH=%ESC_PATH:\=\\%"

set SCRIPT="%TEMP%\\CreateShortcut.vbs"
echo Set oWS = WScript.CreateObject("WScript.Shell") > %SCRIPT%
echo sLinkFile = oWS.SpecialFolders("Desktop") ^& "\\ScanKaro Eats POS.lnk" >> %SCRIPT%
echo Set oLink = oWS.CreateShortcut(sLinkFile) >> %SCRIPT%
echo oLink.TargetPath = "%ESC_PATH%" >> %SCRIPT%
echo oLink.Arguments = "--kiosk-printing --app=${currentUrl} --user-data-dir=" ^& Chr(34) ^& "%LOCALAPPDATA%\\ScanKaroPOS" ^& Chr(34) >> %SCRIPT%
echo oLink.Description = "ScanKaro Eats Auto-Print POS" >> %SCRIPT%
echo oLink.IconLocation = "%ESC_PATH%, 0" >> %SCRIPT%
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
    <div className="min-h-screen bg-[#FFFDF9] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Decorative Glows */}
      <div className="absolute top-1/4 left-1/4 w-[450px] h-[450px] bg-[#FFC72C]/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] bg-[#DA291C]/10 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', damping: 25 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <div className="w-24 h-24 rounded-full bg-white shadow-xl shadow-[#DA291C]/10 border-4 border-white flex items-center justify-center overflow-hidden mx-auto mb-4 relative">
            <img src="/logo.png" alt="ScanKaro Eats Logo" className="w-full h-full object-cover" onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }} />
            <div className="hidden absolute inset-0 bg-[#FFC72C] flex-col items-center justify-center font-display text-white">
              <span className="font-black text-4xl">S</span>
            </div>
          </div>
          <h1 className="text-3xl font-black font-display text-[#DA291C] tracking-tight mb-1 uppercase">
            ScanKaro Eats
          </h1>
          <h2 className="text-xl font-bold font-display text-stone-900 tracking-tight">Welcome Back</h2>
          <p className="text-sm text-stone-500 mt-1 font-medium">Manage your digital QR menu and live orders</p>
        </div>

        <div className="bg-white rounded-3xl p-8 border border-stone-200/60 shadow-xl shadow-[#DA291C]/5 relative">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-500 uppercase tracking-widest">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 text-stone-400 w-5 h-5" />
                <input
                  type="email"
                  placeholder="e.g. owner@restaurant.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 py-3 text-sm bg-stone-50 border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#DA291C]/20 focus:border-[#DA291C] placeholder:text-stone-400 font-medium transition-all"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-widest">Password</label>
                <a href="#/forgot-password" className="text-xs font-bold text-[#DA291C] hover:underline">Forgot password?</a>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 text-stone-400 w-5 h-5" />
                <input
                  type="password"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 py-3 text-sm bg-stone-50 border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#DA291C]/20 focus:border-[#DA291C] placeholder:text-stone-400 font-medium transition-all"
                />
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loadingForm}
              className="w-full py-4 mt-2 bg-gradient-to-r from-[#DA291C] to-[#E83C2F] hover:from-[#C21E14] hover:to-[#DA291C] text-white font-black font-display tracking-wide text-base rounded-2xl flex items-center justify-center gap-2 shadow-xl shadow-red-600/20 transition-all active:scale-95 disabled:opacity-70 disabled:active:scale-100"
            >
              {loadingForm ? (
                <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  <span>Log In to Dashboard</span>
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-sm font-medium text-stone-500 mt-6">
          New to ScanKaro Eats?{' '}
          <Link to="/register" className="text-[#DA291C] hover:underline font-bold">
            Create an Account
          </Link>
        </p>

        {/* 1-Click Print Installer for Restaurants */}
        <div className="mt-8 pt-8 border-t border-stone-200/60 text-center">
          <p className="text-[11px] font-bold text-stone-400 uppercase tracking-widest mb-3">Restaurant PC Setup</p>
          <button 
            type="button"
            onClick={handleDownloadPrintSetup}
            className="inline-flex items-center justify-center w-full gap-2 px-4 py-3 bg-white hover:bg-stone-50 border border-stone-200 rounded-xl text-sm font-bold text-stone-700 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-[#DA291C]" />
            <span>Install Desktop App</span>
          </button>
          <p className="text-[10px] text-stone-400 font-medium mt-2 leading-relaxed">Download this 1-click shortcut on your reception PC for true silent KOT printing.</p>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
