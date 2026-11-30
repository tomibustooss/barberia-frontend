import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * PrivateRoute — protege rutas que requieren autenticación.
 *
 * Props:
 *   children    → componente a renderizar si hay sesión válida
 *   adminOnly   → si es true, además requiere rol ADMIN
 *
 * Si no hay sesión → redirige a /login
 * Si no tiene el rol requerido → redirige a / con mensaje (implementable)
 */
function PrivateRoute({ children, adminOnly = false }) {
  const { user, isAdmin } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default PrivateRoute;
