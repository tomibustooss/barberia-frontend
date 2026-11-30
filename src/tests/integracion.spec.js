import {
  adaptarBarbero,
  adaptarCita,
  adaptarPago,
  adaptarPromocion,
  createAppointment
} from '../services/barberiaApi';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, tokenVigente } from '../context/AuthContext.jsx';
import PrivateRoute from '../components/PrivateRoute.jsx';

/** Crea un JWT falso (sin firma real) solo para probar la lectura del campo exp */
function jwtCon(payload) {
  const base = (obj) => btoa(JSON.stringify(obj)).replace(/=+$/, '');
  return `${base({ alg: 'HS256' })}.${base(payload)}.firma`;
}

describe('Adaptadores backend → vista', () => {
  it('convierte la especialidad del barbero (objeto) en texto y completa la foto', () => {
    const barbero = adaptarBarbero({ id: 1, nombre: 'Miguel Ortega', especialidad: { id: 1, nombre: 'Cortes modernos' } });
    expect(barbero.especialidad).toBe('Cortes modernos');
    expect(barbero.foto).toContain('unsplash');
  });

  it('arma el título, el descuento y la vigencia de una promoción del backend', () => {
    const promo = adaptarPromocion({ id: 1, codigo: 'COMBO20', descuentoPorcentaje: 20, fechaFin: '2026-12-31' });
    expect(promo.titulo).toBe('Código COMBO20');
    expect(promo.descuento).toBe('20% OFF');
    expect(promo.vigencia).toBe('Hasta el 31-12-2026');
  });

  it('toma los nombres de la cita desde los datos enriquecidos y recorta la hora', () => {
    const cita = adaptarCita({
      id: 5, hora: '10:30:00',
      datosServicio: { nombre: 'Corte clásico' },
      datosBarbero: { nombre: 'Lucas Rojas' }
    });
    expect(cita.servicioNombre).toBe('Corte clásico');
    expect(cita.barberoNombre).toBe('Lucas Rojas');
    expect(cita.hora).toBe('10:30');
  });

  it('usa el número de cita como concepto si el pago no trae uno', () => {
    expect(adaptarPago({ id: 1, citaId: 7, monto: 18000 }).concepto).toBe('Cita N° 7');
  });
});

describe('Reserva de citas', () => {
  beforeEach(() => localStorage.clear());

  it('pide iniciar sesión antes de reservar', async () => {
    const respuesta = await createAppointment({ servicioId: 1, barberoId: 1, fecha: '2026-12-10', hora: '10:00' });
    expect(respuesta.error).toContain('iniciar sesión');
  });

  it('no deja reservar a una cuenta de administrador', async () => {
    localStorage.setItem('barberia_auth', JSON.stringify({ id: 1, rol: 'ADMIN', token: 'x' }));
    const respuesta = await createAppointment({ servicioId: 1, barberoId: 1, fecha: '2026-12-10', hora: '10:00' });
    expect(respuesta.error).toContain('cliente');
  });
});

describe('Sesión (vencimiento del JWT)', () => {
  it('acepta un token que vence en el futuro', () => {
    expect(tokenVigente(jwtCon({ exp: Math.floor(Date.now() / 1000) + 3600 }))).toBe(true);
  });

  it('rechaza un token vencido o mal formado', () => {
    expect(tokenVigente(jwtCon({ exp: Math.floor(Date.now() / 1000) - 10 }))).toBe(false);
    expect(tokenVigente('no-es-un-jwt')).toBe(false);
  });
});

describe('Sesión al recargar (F5) en una ruta protegida', () => {
  beforeEach(() => localStorage.clear());

  function montarEn(ruta) {
    return render(
      <MemoryRouter initialEntries={[ruta]}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<p>pantalla de login</p>} />
            <Route path="/" element={<p>pantalla de inicio</p>} />
            <Route path="/clientes" element={<PrivateRoute><p>área del cliente</p></PrivateRoute>} />
            <Route path="/administracion" element={<PrivateRoute adminOnly><p>panel admin</p></PrivateRoute>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );
  }

  it('con una sesión guardada vigente se queda en la página protegida', () => {
    localStorage.setItem('barberia_auth', JSON.stringify({
      id: 2, rol: 'CLIENTE', nombre: 'Ana', token: jwtCon({ exp: Math.floor(Date.now() / 1000) + 3600 })
    }));
    montarEn('/clientes');
    expect(screen.getByText('área del cliente')).toBeTruthy();
  });

  it('sin sesión manda al login', () => {
    montarEn('/clientes');
    expect(screen.getByText('pantalla de login')).toBeTruthy();
  });

  it('un cliente que entra a /administracion vuelve al inicio', () => {
    localStorage.setItem('barberia_auth', JSON.stringify({
      id: 2, rol: 'CLIENTE', token: jwtCon({ exp: Math.floor(Date.now() / 1000) + 3600 })
    }));
    montarEn('/administracion');
    expect(screen.getByText('pantalla de inicio')).toBeTruthy();
  });
});
