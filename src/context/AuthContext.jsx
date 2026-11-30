import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const AUTH_KEY = 'barberia_auth';

/**
 * AuthContext — gestiona la sesión JWT del usuario.
 *
 * Almacena en localStorage:
 *   { token, id, correo, nombre, rol }
 *
 * Provee:
 *   user    → objeto con datos del usuario autenticado (null si no hay sesión)
 *   token   → JWT string (null si no hay sesión)
 *   login   → función para iniciar sesión
 *   logout  → función para cerrar sesión
 *   isAdmin → booleano, true si rol === 'ADMIN'
 */
const AuthContext = createContext(null);

/**
 * Revisa la fecha de vencimiento (exp) que trae el JWT.
 * Si el token ya venció, la sesión guardada no sirve y se borra.
 */
export function tokenVigente(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return !payload.exp || payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

/** Lee la sesión guardada; si el JWT venció, la borra y devuelve null */
function leerSesionGuardada() {
  try {
    const stored = localStorage.getItem(AUTH_KEY);
    if (!stored) return null;
    const data = JSON.parse(stored);
    if (tokenVigente(data.token)) return data;
    localStorage.removeItem(AUTH_KEY);
  } catch {
    localStorage.removeItem(AUTH_KEY);
  }
  return null;
}

export function AuthProvider({ children }) {
  // La sesión se lee de localStorage ANTES del primer render (inicializador de useState).
  // Antes se leía en un useEffect, y al recargar (F5) en una ruta protegida
  // PrivateRoute alcanzaba a ver user = null y mandaba al login.
  const [user, setUser] = useState(leerSesionGuardada);
  const [token, setToken] = useState(() => user?.token ?? null);

  /** Guarda los datos de sesión devueltos por el backend */
  const login = useCallback((authData) => {
    localStorage.setItem(AUTH_KEY, JSON.stringify(authData));
    setUser(authData);
    setToken(authData.token);
  }, []);

  /** Elimina la sesión */
  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_KEY);
    setUser(null);
    setToken(null);
  }, []);

  useEffect(() => {
    const expireSession = () => logout();
    window.addEventListener('barberia:session-expired', expireSession);
    return () => window.removeEventListener('barberia:session-expired', expireSession);
  }, [logout]);

  const isAdmin = user?.rol === 'ADMIN';

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

/** Hook para acceder al contexto de autenticación desde cualquier componente */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  }
  return context;
}

export default AuthContext;
