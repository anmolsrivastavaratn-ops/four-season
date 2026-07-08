import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { motion } from 'framer-motion';
import { Mail, Lock, Store, Sparkles, UserPlus } from 'lucide-react';

const Register = () => {
  const [restaurantName, setRestaurantName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!restaurantName || !email || !password) return;
    setLoading(true);

    const res = await register(email, password, restaurantName);
    setLoading(false);
    if (res.success) {
      navigate('/login');
    }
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
          <h2 className="text-xl font-bold font-display text-stone-900 tracking-tight">Create an Account</h2>
          <p className="text-sm text-stone-500 mt-1 font-medium">Get your digital restaurant QR menu online in minutes</p>
        </div>

        <div className="bg-white rounded-3xl p-8 border border-stone-200/60 shadow-xl shadow-[#DA291C]/5 relative">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Restaurant Name Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-500 uppercase tracking-widest">Restaurant Name</label>
              <div className="relative">
                <Store className="absolute left-3.5 top-3.5 text-stone-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="e.g. Bella Italia Bistro"
                  required
                  value={restaurantName}
                  onChange={(e) => setRestaurantName(e.target.value)}
                  className="w-full pl-11 py-3 text-sm bg-stone-50 border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#DA291C]/20 focus:border-[#DA291C] placeholder:text-stone-400 font-medium transition-all"
                />
              </div>
            </div>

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
              <label className="block text-xs font-bold text-stone-500 uppercase tracking-widest">Password</label>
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

            {/* Register Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 mt-2 bg-gradient-to-r from-[#DA291C] to-[#E83C2F] hover:from-[#C21E14] hover:to-[#DA291C] text-white font-black font-display tracking-wide text-base rounded-2xl flex items-center justify-center gap-2 shadow-xl shadow-red-600/20 transition-all active:scale-95 disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <UserPlus className="w-5 h-5" />
                  <span>Create Account</span>
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-sm font-medium text-stone-500 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-[#DA291C] hover:underline font-bold">
            Log In
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Register;
