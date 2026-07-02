import React from 'react';

export const LoadingSpinner = ({ size = 'md' }) => {
  const sizes = {
    sm: 'w-6 h-6 border-2',
    md: 'w-10 h-10 border-3',
    lg: 'w-16 h-16 border-4',
  };

  return (
    <div className={`border-[#DA291C]/20 border-t-[#DA291C] rounded-full animate-spin ${sizes[size]}`} />
  );
};

export const PageLoader = ({ message = 'Loading details...' }) => {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#FFFDF9] gap-4">
      <div className="relative flex items-center justify-center">
        {/* McDonald's red/yellow styled loading spinner */}
        <div className="w-16 h-16 rounded-full border-4 border-[#FFC72C] border-t-[#DA291C] animate-spin" />
      </div>
      <p className="text-[#DA291C] font-black text-sm uppercase tracking-wider animate-pulse">{message}</p>
    </div>
  );
};

export const CardSkeleton = () => {
  return (
    <div className="glass-card skeleton-shimmer flex flex-col gap-4 min-h-[150px]">
      <div className="w-1/3 h-5 bg-stone-200/70 rounded-md" />
      <div className="w-2/3 h-8 bg-stone-200/70 rounded-md" />
      <div className="w-1/2 h-4 bg-stone-200/70 rounded-md" />
    </div>
  );
};

export const TableSkeleton = ({ rows = 5 }) => {
  return (
    <div className="w-full glass-panel rounded-2xl overflow-hidden p-6 space-y-4">
      <div className="flex justify-between items-center pb-4 border-b border-stone-200/50">
        <div className="w-48 h-6 bg-stone-200/70 rounded skeleton-shimmer" />
        <div className="w-24 h-8 bg-stone-200/70 rounded skeleton-shimmer" />
      </div>
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="flex gap-4 items-center py-3 border-b border-stone-200/30 last:border-0">
          <div className="w-10 h-10 rounded-full bg-stone-200/70 skeleton-shimmer shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="w-1/3 h-4 bg-stone-200/70 rounded skeleton-shimmer" />
            <div className="w-1/4 h-3 bg-stone-200/70 rounded skeleton-shimmer" />
          </div>
          <div className="w-20 h-6 bg-stone-200/70 rounded skeleton-shimmer" />
        </div>
      ))}
    </div>
  );
};
