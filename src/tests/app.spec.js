import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import ServiceCard from '../components/ServiceCard.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { mockServices } from '../data/mockData.js';

/** Wrapper que provee router y contexto de autenticación para los tests */
function TestWrapper({ children }) {
  return (
    <MemoryRouter>
      <AuthProvider>{children}</AuthProvider>
    </MemoryRouter>
  );
}

describe('ServiceCard', () => {
  it('renderiza la información del servicio y ejecuta el callback de selección', () => {
    const onSelect = jasmine.createSpy('onSelect');

    render(
      <TestWrapper>
        <ServiceCard service={mockServices[0]} onSelect={onSelect} />
      </TestWrapper>
    );

    expect(screen.getByText('Corte clásico')).toBeTruthy();
    expect(screen.getByText('Cabello')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Agendar' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Agendar' }));
    expect(onSelect).toHaveBeenCalledWith(mockServices[0]);
  });

  it('navega al formulario con el servicio seleccionado si no recibe callback', () => {
    function CurrentUrl() {
      const location = useLocation();
      return <p>{location.pathname}{location.search}</p>;
    }

    render(
      <MemoryRouter initialEntries={['/servicios']}>
        <AuthProvider>
          <Routes>
            <Route path="/servicios" element={<ServiceCard service={mockServices[0]} />} />
            <Route path="/agendamiento" element={<CurrentUrl />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Agendar' }));
    expect(screen.getByText('/agendamiento?servicioId=1')).toBeTruthy();
  });
});

describe('LoginPage', () => {
  it('actualiza el estado del formulario al escribir datos', () => {
    render(
      <TestWrapper>
        <LoginPage />
      </TestWrapper>
    );

    const emailInput = screen.getByLabelText('Correo');
    const passwordInput = screen.getByLabelText('Contraseña');

    fireEvent.change(emailInput, { target: { value: 'cliente@barberia.cl' } });
    fireEvent.change(passwordInput, { target: { value: '123456' } });

    expect(emailInput.value).toBe('cliente@barberia.cl');
    expect(passwordInput.value).toBe('123456');
  });

  describe('RegisterPage', () => {
    it('valida el RUN antes de enviar el registro y permite mostrar la contraseña', () => {
      const { container } = render(
        <TestWrapper>
          <RegisterPage />
        </TestWrapper>
      );

      const values = {
        run: '12345678-9',
        nombres: 'Camila',
        apellidos: 'Prueba',
        correo: 'camila@example.cl',
        telefono: '+56911112222',
        password: 'segura123',
        confirmPassword: 'segura123'
      };
      Object.entries(values).forEach(([name, value]) => {
        fireEvent.change(screen.getByLabelText(name === 'confirmPassword' ? 'Confirmar contraseña' : name === 'nombres' ? 'Nombres' : name === 'apellidos' ? 'Apellidos' : name === 'run' ? 'RUN' : name === 'correo' ? 'Correo' : name === 'telefono' ? 'Teléfono' : 'Contraseña'), {
          target: { value }
        });
      });

      fireEvent.click(screen.getByLabelText('Mostrar contraseñas'));
      expect(screen.getByLabelText('Contraseña').type).toBe('text');
      fireEvent.submit(container.querySelector('form'));
      expect(screen.getByRole('alert').textContent).toContain('RUN chileno válido');
    });
  });

  it('muestra error si se intenta ingresar sin completar campos', () => {
    render(
      <TestWrapper>
        <LoginPage />
      </TestWrapper>
    );

    fireEvent.click(screen.getByRole('button', { name: /ingresar/i }));
    expect(screen.getByText('Debe ingresar correo y contraseña.')).toBeTruthy();
  });
});
