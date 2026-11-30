import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createAppointment, getAvailability, getBarbers, getBranches, getServices } from '../services/barberiaApi';
import { useAuth } from '../context/AuthContext';

const DRAFT_KEY = 'barberia_booking_draft';
const initialForm = { servicioId: '', barberoId: '', sucursalId: '', fecha: '', hora: '' };

function readDraft() {
  try {
    return { ...initialForm, ...JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}') };
  } catch {
    return initialForm;
  }
}

function fechaLocalActual() {
  const ahora = new Date();
  ahora.setMinutes(ahora.getMinutes() - ahora.getTimezoneOffset());
  return ahora.toISOString().slice(0, 10);
}

function BookingPage() {
  const { user } = useAuth();
  const [services, setServices] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState(readDraft);
  const [availability, setAvailability] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const serviceId = new URLSearchParams(location.search).get('servicioId');
    if (serviceId) setForm((current) => ({ ...current, servicioId }));
  }, [location.search]);

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    } catch {
      setError('No fue posible conservar la selección de la reserva en este navegador.');
    }
  }, [form]);

  useEffect(() => {
    let active = true;
    Promise.all([getServices(), getBarbers(), getBranches()])
      .then(([serviceList, barberList, branchList]) => {
        if (!active) return;
        setServices(serviceList);
        setBarbers(barberList);
        setBranches(branchList);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'No se pudo cargar la información para reservar.');
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });
    return () => { active = false; };
  }, []);

  const selectedService = useMemo(
    () => services.find((service) => Number(service.id) === Number(form.servicioId)) || null,
    [services, form.servicioId]
  );
  const selectedBarber = barbers.find((barber) => Number(barber.id) === Number(form.barberoId));
  const selectedBranch = branches.find((branch) => Number(branch.id) === Number(form.sucursalId));
  const canCheckAvailability = Boolean(form.fecha && form.barberoId && form.servicioId && form.sucursalId);

  useEffect(() => {
    if (!canCheckAvailability) {
      setAvailability([]);
      return undefined;
    }

    let active = true;
    setLoadingAvailability(true);
    setError('');
    getAvailability(form)
      .then((slots) => {
        if (active) setAvailability(slots);
      })
      .catch((availabilityError) => {
        if (active) {
          setAvailability([]);
          setError(availabilityError.message || 'No se pudo consultar la disponibilidad.');
        }
      })
      .finally(() => {
        if (active) setLoadingAvailability(false);
      });
    return () => { active = false; };
  }, [canCheckAvailability, form.fecha, form.barberoId, form.servicioId, form.sucursalId]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'fecha' || name === 'barberoId' || name === 'servicioId' || name === 'sucursalId'
        ? { hora: '' }
        : {})
    }));
    setError('');
    setResult(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setResult(null);

    if (!form.servicioId || !form.barberoId || !form.sucursalId || !form.fecha || !form.hora) {
      setError('Selecciona servicio, barbero, sucursal, fecha y horario.');
      return;
    }
    if (!user) {
      try {
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form));
      } catch {
        setError('No fue posible guardar la selección para continuar después de iniciar sesión.');
        return;
      }
      const redirect = `/agendamiento?servicioId=${encodeURIComponent(form.servicioId)}`;
      navigate(`/login?redirect=${encodeURIComponent(redirect)}`);
      return;
    }

    setSubmitting(true);
    try {
      const appointment = await createAppointment(form);
      setResult(appointment);
      setForm(initialForm);
      sessionStorage.removeItem(DRAFT_KEY);
    } catch (requestError) {
      setError(requestError.message || 'No se pudo completar la reserva.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedSlot = availability.some((slot) => String(slot).slice(0, 5) === form.hora);

  return (
    <div className="container py-5">
      <div className="mb-4">
        <span className="section-tag">Agendamiento</span>
        <h1 className="mb-0">Reserva tu cita</h1>
      </div>

      {loadingData ? (
        <div className="alert alert-info" role="status">Cargando servicios y disponibilidad…</div>
      ) : (
        <div className="row g-4 align-items-start">
          <div className="col-lg-7">
            <form className="card border-0 shadow-sm p-4" onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label" htmlFor="booking-service">Servicio</label>
                  <select id="booking-service" className="form-select" name="servicioId" value={form.servicioId} onChange={handleChange} required>
                    <option value="">Seleccione un servicio</option>
                    {services.map((service) => <option key={service.id} value={service.id}>{service.nombre}</option>)}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="booking-barber">Barbero</label>
                  <select id="booking-barber" className="form-select" name="barberoId" value={form.barberoId} onChange={handleChange} required>
                    <option value="">Seleccione un barbero</option>
                    {barbers.map((barber) => <option key={barber.id} value={barber.id}>{barber.nombre}</option>)}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="booking-branch">Sucursal</label>
                  <select id="booking-branch" className="form-select" name="sucursalId" value={form.sucursalId} onChange={handleChange} required>
                    <option value="">Seleccione una sucursal</option>
                    {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.nombre}</option>)}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="booking-date">Fecha</label>
                  <input id="booking-date" className="form-control" type="date" name="fecha" min={fechaLocalActual()} value={form.fecha} onChange={handleChange} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="booking-time">Horario disponible</label>
                  <select id="booking-time" className="form-select" name="hora" value={form.hora} onChange={handleChange} disabled={!canCheckAvailability || loadingAvailability || !availability.length} required>
                    <option value="">{loadingAvailability ? 'Consultando horarios…' : 'Seleccione un horario'}</option>
                    {availability.map((slot) => {
                      const time = String(slot).slice(0, 5);
                      return <option key={time} value={time}>{time}</option>;
                    })}
                  </select>
                  {canCheckAvailability && !loadingAvailability && !availability.length && (
                    <div className="form-text">No hay horarios disponibles para esta selección.</div>
                  )}
                  {form.hora && !selectedSlot && <div className="form-text text-danger">Ese horario ya no está disponible. Selecciona otro.</div>}
                </div>
              </div>

              {!user && (
                <div className="alert alert-info mt-4 mb-0">
                  Al confirmar podrás iniciar sesión o <Link to={`/registro?redirect=${encodeURIComponent(`/agendamiento?servicioId=${form.servicioId}`)}`}>crear una cuenta</Link>. Conservaremos tu selección.
                </div>
              )}
              <div className="mt-4 d-flex gap-3 flex-wrap">
                <button className="btn btn-warning" type="submit" disabled={submitting || loadingAvailability || !selectedSlot}>
                  {submitting ? 'Confirmando…' : 'Confirmar reserva'}
                </button>
                <button className="btn btn-outline-dark" type="button" onClick={() => { setForm(initialForm); setError(''); setResult(null); }}>
                  Reiniciar
                </button>
              </div>
            </form>
          </div>

          <aside className="col-lg-5">
            <div className="card border-0 shadow-sm p-4 summary-card">
              <h2 className="h4">Resumen de la reserva</h2>
              <p className="mb-1"><strong>Servicio:</strong> {selectedService?.nombre || '---'}</p>
              <p className="mb-1"><strong>Barbero:</strong> {selectedBarber?.nombre || '---'}</p>
              <p className="mb-1"><strong>Sucursal:</strong> {selectedBranch?.nombre || '---'}</p>
              <p className="mb-1"><strong>Fecha:</strong> {form.fecha || '---'}</p>
              <p className="mb-1"><strong>Horario:</strong> {form.hora || '---'}</p>
              <p className="mb-0"><strong>Precio:</strong> {selectedService ? `$${selectedService.precio.toLocaleString('es-CL')}` : '---'}</p>
            </div>

            {error && <div className="alert alert-danger mt-3 mb-0" role="alert">{error}</div>}
            {result && (
              <div className="alert alert-success mt-3 mb-0" role="status">
                <strong>¡Reserva confirmada!</strong> Código #{result.id}.{' '}
                <Link to="/clientes" className="alert-link">Ir a Mis citas</Link>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

export default BookingPage;
