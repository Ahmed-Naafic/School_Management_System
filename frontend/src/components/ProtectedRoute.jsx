import React from 'react';
import { useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';

const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const location = useLocation();

  // TEMPORARILY BYPASS AUTHENTICATION - REMOVE THIS FOR PRODUCTION
  // if (!isAuthenticated) {
  //   return <Navigate to="/login" state={{ from: location }} replace />;
  // }

  // if (requiredRole && user?.role !== requiredRole) {
  //   return <Navigate to="/dashboard" replace />;
  // }

  return children;
};

export default ProtectedRoute;


