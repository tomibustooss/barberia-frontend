import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAppointments, updateAppointmentStatus } from '../services/barberiaApi';
import { useAuth } from '../context/AuthContext';

const statusClass = {
  PENDIENTE: 'text-bg-warning',
  CONFIRMADA: 'text-bg-primary',
  COMPLETADA: 'text-bg-success',
  CANCELADA: 'text-bg-secondary'
};

const statusLabel = {
  PENDIENTE: 'Pendiente',
  CONFIRMADA: 'Confirmada',
  COMPLETADA: 'Completada',
  CANCELADA: 'Cancelada'
};

const puedeCancelar = (appointment) => {
  const estado = String(appointment.estado || '').toUpperCase();
  const fechaHora = new Date(`${appointment.fecha}T${appointment.hora || '00:00'}`);
  return ['PENDIENTE', 'CONFIRMADA'].includes(estado) && fechaHora > new Date();
};

function ClientAreaPage() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setAppointments(await getAppointments(user?.id));
    } catch (loadError) {
      setError(loadError.message || 'No se pudieron cargar tus citas.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { loadAppointments(); }, [loadAppointments]);

  const handleCancel = async (appointment) => {
    if (!window.confirm(`¿Confirmas cancelar la cita del ${appointment.fecha} a las ${appointment.hora}?`)) return;
    setCancellingId(appointment.id);
    setError('');
    try {
      await updateAppointmentStatus(appointment.id, 'CANCELADA');
      await loadAppointments();
    } catch (cancelError) {
      setError(cancelError.message || 'No se pudo cancelar la cita.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="container py-5">
      <div className="mb-4">
        <span className="section-tag">Cliente</span>
        <h1 className="mb-0">Mi área personal</h1>
        {user && <p className="text-muted mt-1 mb-0">Bienvenido/a, <strong>{user.nombre || user.correo}</strong></p>}
      </div>
      <div className="card border-0 shadow-sm p-4">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
          <h2 className="h4 mb-0">Mis citas</h2>
          <Link to="/agendamiento" className="btn btn-warning">Reservar otra cita</Link>
        </div>
        {error && <div className="alert alert-danger mt-3 mb-0" role="alert">{error}</div>}
        {loading ? (
          <p className="text-muted mt-4 mb-0" role="status">Cargando tus citas…</p>
        ) : error ? (
          <div className="mt-4"><button className="btn btn-outline-dark" type="button" onClick={loadAppointments}>Reintentar</button></div>
        ) : appointments.length === 0 ? (
          <div className="text-center py-5">
            <p className="text-muted mb-3">Todavía no tienes citas agendadas.</p>
            <Link to="/servicios" className="btn btn-outline-dark">Explorar servicios</Link>
          </div>
        ) : (
          <div className="row g-3 mt-1">
            {appointments.map((appointment) => {
              const status = String(appointment.estado || '').toUpperCase();
              return (
                <div className="col-12 col-xl-6" key={appointment.id}>
                  <article className="appointment-card h-100 p-3 rounded border">
                    <div className="d-flex justify-content-between align-items-start gap-3">
                      <h3 className="h5 mb-3">{appointment.servicioNombre || `Servicio #${appointment.servicioId}`}</h3>
                      <span className={`badge ${statusClass[status] || 'text-bg-secondary'}`}>
                        {statusLabel[status] || appointment.estado}
                      </span>
                    </div>
                    <p className="mb-1"><strong>Barbero:</strong> {appointment.barberoNombre || `#${appointment.barberoId}`}</p>
                    {appointment.sucursalNombre && <p className="mb-1"><strong>Sucursal:</strong> {appointment.sucursalNombre}</p>}
                    <p className="mb-1"><strong>Fecha y hora:</strong> {appointment.fecha} · {appointment.hora}</p>
                    <p className="mb-3"><strong>Precio:</strong> ${Number(appointment.costo || 0).toLocaleString('es-CL')}</p>
                    {puedeCancelar(appointment) && (
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        disabled={cancellingId === appointment.id}
                        onClick={() => handleCancel(appointment)}
                      >
                        {cancellingId === appointment.id ? 'Cancelando…' : 'Cancelar cita'}
                      </button>
                    )}
                  </article>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default ClientAreaPage;
