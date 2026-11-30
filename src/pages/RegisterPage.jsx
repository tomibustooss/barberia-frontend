import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { registrarCliente } from '../services/barberiaApi';

const initialForm = {
  run: '',
  nombres: '',
  apellidos: '',
  correo: '',
  telefono: '',
  password: '',
  confirmPassword: ''
};

function validarRun(run) {
  const normalizado = run.replace(/\./g, '').replace(/-/g, '').toUpperCase();
  if (!/^\d{7,8}[\dK]$/.test(normalizado)) return false;

  const cuerpo = normalizado.slice(0, -1);
  let factor = 2;
  let suma = 0;
  for (let index = cuerpo.length - 1; index >= 0; index -= 1) {
    suma += Number(cuerpo[index]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const digito = 11 - (suma % 11);
  const verificador = digito === 11 ? '0' : digito === 10 ? 'K' : String(digito);
  return normalizado.endsWith(verificador);
}

function RegisterPage() {
  const [form, setForm] = useState(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const returnPath = () => {
    const from = location.state?.from;
    if (from?.pathname) return `${from.pathname}${from.search || ''}${from.hash || ''}`;
    const redirect = new URLSearchParams(location.search).get('redirect');
    return redirect?.startsWith('/') && !redirect.startsWith('//') ? redirect : '/clientes';
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (Object.values(form).some((value) => !value.trim())) {
      setError('Completa todos los campos.');
      return;
    }
    if (!validarRun(form.run)) {
      setError('Ingresa un RUN chileno válido.');
      return;
    }
    if (form.password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    try {
      const session = await registrarCliente({
        run: form.run.replace(/\./g, '').toUpperCase(),
        nombres: form.nombres.trim(),
        apellidos: form.apellidos.trim(),
        correo: form.correo.trim(),
        telefono: form.telefono.trim(),
        password: form.password
      });
      if (!session?.token) throw new Error('La API registró la cuenta, pero no devolvió un token de sesión.');
      login(session);
      navigate(returnPath(), { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'No se pudo crear la cuenta. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  const passwordType = showPassword ? 'text' : 'password';

  return (
    <div className="container py-5">
      <div className="mx-auto card border-0 shadow-sm p-4 login-card">
        <h1 className="h3 mb-1">Crear cuenta</h1>
        <p className="text-muted mb-4 small">Regístrate para reservar y administrar tus citas.</p>
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label" htmlFor="run">RUN</label>
            <input id="run" className="form-control" name="run" value={form.run} onChange={handleChange} placeholder="12345678-9" autoComplete="off" required />
          </div>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label" htmlFor="nombres">Nombres</label>
              <input id="nombres" className="form-control" name="nombres" value={form.nombres} onChange={handleChange} autoComplete="given-name" required />
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="apellidos">Apellidos</label>
              <input id="apellidos" className="form-control" name="apellidos" value={form.apellidos} onChange={handleChange} autoComplete="family-name" required />
            </div>
          </div>
          <div className="mt-3">
            <label className="form-label" htmlFor="correo">Correo</label>
            <input id="correo" className="form-control" type="email" name="correo" value={form.correo} onChange={handleChange} autoComplete="email" required />
          </div>
          <div className="mt-3">
            <label className="form-label" htmlFor="telefono">Teléfono</label>
            <input id="telefono" className="form-control" type="tel" name="telefono" value={form.telefono} onChange={handleChange} autoComplete="tel" required />
          </div>
          <div className="mt-3">
            <label className="form-label" htmlFor="password">Contraseña</label>
            <input id="password" className="form-control" type={passwordType} name="password" value={form.password} onChange={handleChange} autoComplete="new-password" minLength="8" required />
          </div>
          <div className="mt-3">
            <label className="form-label" htmlFor="confirmPassword">Confirmar contraseña</label>
            <input id="confirmPassword" className="form-control" type={passwordType} name="confirmPassword" value={form.confirmPassword} onChange={handleChange} autoComplete="new-password" minLength="8" required />
          </div>
          <div className="form-check mt-3">
            <input id="showPassword" className="form-check-input" type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} />
            <label className="form-check-label" htmlFor="showPassword">Mostrar contraseñas</label>
          </div>
          <button className="btn btn-warning w-100 mt-4" type="submit" disabled={loading}>
            {loading ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>
        </form>
        {error && <div className="alert alert-danger mt-3 mb-0" role="alert">{error}</div>}
        <p className="mt-4 mb-0 text-center">
          ¿Ya tienes cuenta?{' '}
          <Link to={`/login${location.search}`} state={location.state} className="fw-semibold text-dark">Inicia sesión</Link>
        </p>
      </div>
    </div>
  );
}

export default RegisterPage;
