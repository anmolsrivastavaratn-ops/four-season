import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFFDF9] flex flex-col items-center justify-center relative overflow-hidden">
        <div className="flex flex-col items-center gap-4 z-10">
          <div className="w-16 h-16 border-4 border-[#FFC72C] border-t-[#DA291C] rounded-full animate-spin" />
          <h2 className="text-xl font-display font-bold text-[#DA291C] animate-pulse">
            Verifying Credentials...
          </h2>
          <p className="text-sm text-stone-500 font-medium">Securing your session</p>
        </div>
      </div>
    );
  }

  if (!session) {
    // Redirect to login page but save the current location they tried to go to
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

export default ProtectedRoute;
