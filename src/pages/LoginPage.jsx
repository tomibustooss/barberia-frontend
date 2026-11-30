import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_BASE = 'http://localhost:8081';

function LoginPage() {
  const [credentials, setCredentials] = useState({ correo: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setCredentials((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!credentials.correo || !credentials.password) {
      setError('Debe ingresar correo y contraseña.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
      });

      if (!response.ok) {
        const msg = await response.text();
        setError(msg || 'Credenciales incorrectas. Intente nuevamente.');
        return;
      }

      const data = await response.json();
      // data = { token, id, correo, nombre, rol }
      login(data);

      // Redirigir según rol
      if (data.rol === 'ADMIN') {
        navigate('/administracion');
      } else {
        navigate('/clientes');
      }
    } catch {
      setError('No se pudo conectar con el servidor. Verifique que el backend esté activo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="mx-auto card border-0 shadow-sm p-4 login-card">
        <h1 className="h3 mb-1">Iniciar sesión</h1>
        <p className="text-muted mb-4 small">Accede a tu área personal o al panel de administración.</p>

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label" htmlFor="correo">Correo</label>
            <input
              id="correo"
              className="form-control"
              type="email"
              name="correo"
              value={credentials.correo}
              onChange={handleChange}
              placeholder="correo@ejemplo.com"
              autoComplete="email"
            />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="password">Contraseña</label>
            <input
              id="password"
              className="form-control"
              type="password"
              name="password"
              value={credentials.password}
              onChange={handleChange}
              autoComplete="current-password"
            />
          </div>

          <button className="btn btn-dark w-100" type="submit" disabled={loading}>
            {loading ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>

        {error && (
          <div className="alert alert-danger mt-3 mb-0">
            {error}
          </div>
        )}

        {/* Ayuda para la demo */}
        <div className="mt-4 p-3 bg-light rounded small text-muted">
          <strong>Demo:</strong><br />
          Admin: <code>admin@barberia.cl</code> / <code>admin123</code><br />
          Cliente: <code>cliente@barberia.cl</code> / <code>cliente123</code>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
