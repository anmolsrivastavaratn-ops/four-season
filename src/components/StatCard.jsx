import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

const StatCard = ({ title, value, change, changeType = 'increase', icon: Icon, color = 'brand' }) => {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="stat-card-yellow bg-[#DA291C] rounded-3xl p-6 border border-[#DA291C]/20 shadow-sm hover:shadow-md transition-all group cursor-pointer relative overflow-hidden"
    >
      {/* Decorative gradient corner */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-white/10 to-transparent rounded-bl-full pointer-events-none" />

      <div className="flex justify-between items-start">
        <div className="space-y-3">
          <p className="text-xs font-black text-[#FFC72C] uppercase tracking-wider">{title}</p>
          <h3 className="text-3xl font-black font-display text-white tracking-tight">{value}</h3>
        </div>
        
        {Icon && (
          <div className="p-3 rounded-xl bg-white/10 text-[#FFC72C] border border-white/20 transition-colors">
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {change !== undefined && (
        <div className="flex items-center gap-1.5 mt-4">
          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-black bg-white/15 text-[#FFC72C]">
            {changeType === 'increase' ? (
              <ArrowUpRight className="w-3 h-3 text-[#FFC72C]" />
            ) : (
              <ArrowDownRight className="w-3 h-3 text-[#FFC72C]" />
            )}
            {change}
          </span>
          <span className="text-[11px] text-red-100/80 font-bold">vs yesterday</span>
        </div>
      )}
    </motion.div>
  );
};

export default StatCard;
