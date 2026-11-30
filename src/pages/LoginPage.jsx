import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { loginUsuario } from '../services/barberiaApi';

function LoginPage() {
  const [credentials, setCredentials] = useState({ correo: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const returnPath = () => {
    const from = location.state?.from;
    if (from?.pathname) return `${from.pathname}${from.search || ''}${from.hash || ''}`;
    const redirect = new URLSearchParams(location.search).get('redirect');
    return redirect?.startsWith('/') && !redirect.startsWith('//') ? redirect : '';
  };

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
      const data = await loginUsuario(credentials);
      login(data);

      navigate(returnPath() || (data.rol === 'ADMIN' ? '/administracion' : '/clientes'), { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'No se pudo iniciar sesión. Intenta nuevamente.');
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

        {error && <div className="alert alert-danger mt-3 mb-0" role="alert">{error}</div>}
        <p className="mt-4 mb-0 text-center">
          ¿Aún no tienes cuenta?{' '}
          <Link to={`/registro${location.search}`} state={location.state} className="fw-semibold text-dark">Crear cuenta</Link>
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
