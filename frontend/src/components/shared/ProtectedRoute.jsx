// src/components/shared/ProtectedRoute.jsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import { LoadingScreen } from './UI';

const ProtectedRoute = ({ children, roles }) => {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    // Redirect to their correct home
    const roleHome = { CLIENT: '/client', DRIVER: '/driver', ADMIN: '/admin' };
    return <Navigate to={roleHome[user.role] || '/login'} replace />;
  }

  return children;
};

export default ProtectedRoute;
