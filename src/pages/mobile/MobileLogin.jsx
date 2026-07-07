import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { motion } from 'framer-motion';
import { Mail, Lock, LogIn } from 'lucide-react';

const MobileLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loadingForm, setLoadingForm] = useState(false);
  
  const { login, session, loading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#FFC72C] border-t-[#DA291C] rounded-full animate-spin" />
      </div>
    );
  }

  if (session) {
    return <Navigate to="/mobile-orders" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoadingForm(true);
    
    const res = await login(email, password);
    setLoadingForm(false);
    if (res.success) {
      navigate('/mobile-orders');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center p-6 relative overflow-hidden text-slate-100">
      {/* Background Decorative Glows */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-[#FFC72C]/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-[#DA291C]/15 rounded-full blur-[100px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', damping: 25 }}
        className="w-full max-w-sm mx-auto relative z-10"
      >
        <div className="text-center mb-8">
          <div className="w-20 h-20 rounded-full bg-slate-900 shadow-2xl border-2 border-slate-800 flex items-center justify-center overflow-hidden mx-auto mb-4">
            <img src="/logo.png" alt="ScanKaro Eats Logo" className="w-full h-full object-cover" onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }} />
            <div className="hidden absolute inset-0 bg-[#FFC72C] flex-col items-center justify-center font-display text-white">
              <span className="font-black text-3xl">S</span>
            </div>
          </div>
          <h1 className="text-2xl font-black font-display text-[#DA291C] tracking-tight mb-1 uppercase">
            ScanKaro Eats
          </h1>
          <h2 className="text-lg font-bold font-display text-slate-300 tracking-tight">Order Manager App</h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">Log in to accept and reject kitchen orders live</p>
        </div>

        <div className="bg-slate-900/60 backdrop-blur-md rounded-3xl p-6 border border-slate-800/80 shadow-2xl shadow-[#DA291C]/5">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 text-slate-500 w-5 h-5" />
                <input
                  type="email"
                  placeholder="owner@restaurant.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 py-3 text-sm bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#DA291C]/30 focus:border-[#DA291C] placeholder:text-slate-600 font-medium transition-all"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 text-slate-500 w-5 h-5" />
                <input
                  type="password"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 py-3 text-sm bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#DA291C]/30 focus:border-[#DA291C] placeholder:text-slate-600 font-medium transition-all"
                />
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loadingForm}
              className="w-full py-3.5 mt-2 bg-gradient-to-r from-[#DA291C] to-[#E83C2F] hover:from-[#C21E14] hover:to-[#DA291C] text-white font-black font-display tracking-wide text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-red-900/40 transition-all active:scale-95 disabled:opacity-70 disabled:active:scale-100 cursor-pointer"
            >
              {loadingForm ? (
                <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Log In to App</span>
                </>
              )}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default MobileLogin;
