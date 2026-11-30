import React, { useCallback, useEffect, useState } from 'react';
import {
  createBarber,
  createService,
  deleteInventory,
  deleteService,
  getAdminRecords,
  updateAppointmentStatus,
  updateInventory,
  updatePaymentStatus,
  updateService
} from '../services/barberiaApi';

const emptyRecords = { servicios: [], barberos: [], sucursales: [], citas: [], promociones: [], inventario: [], pagos: [] };
const emptyService = { nombre: '', duracionMinutos: '', precio: '', categoria: '', descripcion: '', imagen: '', popular: false };
const emptyBarber = { nombre: '', run: '', correo: '', password: '', especialidadId: '' };
const appointmentStatuses = ['PENDIENTE', 'CONFIRMADA', 'COMPLETADA', 'CANCELADA'];
const paymentStatuses = ['PENDIENTE', 'PAGADO', 'RECHAZADO', 'ANULADO'];

function AdminPage() {
  const [records, setRecords] = useState(emptyRecords);
  const [serviceDrafts, setServiceDrafts] = useState({});
  const [inventoryDrafts, setInventoryDrafts] = useState({});
  const [newService, setNewService] = useState(emptyService);
  const [newBarber, setNewBarber] = useState(emptyBarber);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadRecords = useCallback(async () => {
    setError('');
    const data = await getAdminRecords();
    setRecords(data);
    setServiceDrafts(Object.fromEntries(data.servicios.map((item) => [item.id, {
      ...item,
      duracionMinutos: item.duracionMinutos ?? '',
      precio: item.precio ?? ''
    }])));
    setInventoryDrafts(Object.fromEntries(data.inventario.map((item) => [item.id, {
      ...item,
      stockActual: item.stockActual ?? item.stock ?? 0
    }])));
  }, []);

  useEffect(() => {
    loadRecords()
      .then(() => setLoaded(true))
      .catch((loadError) => setError(loadError.message || 'No se pudieron cargar los datos administrativos.'))
      .finally(() => setLoading(false));
  }, [loadRecords]);

  const runAction = async (action, successMessage) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
      await loadRecords();
      setLoaded(true);
      setNotice(successMessage);
    } catch (actionError) {
      setError(actionError.message || 'La operación no se pudo completar.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateService = (event) => {
    event.preventDefault();
    runAction(async () => {
      await createService({
        ...newService,
        duracionMinutos: Number(newService.duracionMinutos),
        precio: Number(newService.precio)
      });
      setNewService(emptyService);
    }, 'Servicio creado correctamente.');
  };

  const handleCreateBarber = (event) => {
    event.preventDefault();
    runAction(async () => {
      await createBarber({
        nombre: newBarber.nombre,
        run: newBarber.run,
        correo: newBarber.correo,
        password: newBarber.password,
        especialidad: newBarber.especialidadId ? { id: Number(newBarber.especialidadId) } : null
      });
      setNewBarber(emptyBarber);
    }, 'Barbero creado correctamente.');
  };

  if (loading) {
    return <div className="container py-5"><p role="status">Cargando panel administrativo…</p></div>;
  }

  if (!loaded) {
    return (
      <div className="container py-5">
        <h1 className="h3 mb-3">Gestión de barbería</h1>
        <div className="alert alert-danger" role="alert">{error || 'No se pudieron cargar los datos administrativos.'}</div>
        <button className="btn btn-outline-dark" type="button" onClick={() => {
          setLoading(true);
          loadRecords().then(() => setLoaded(true))
            .catch((loadError) => setError(loadError.message || 'No se pudieron cargar los datos administrativos.'))
            .finally(() => setLoading(false));
        }}>Reintentar</button>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <div className="mb-4">
        <span className="section-tag">Panel administrativo</span>
        <h1 className="mb-0">Gestión de barbería</h1>
      </div>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      <div className="row g-3 mb-4">
        {[
          ['Citas', records.citas.length],
          ['Servicios', records.servicios.length],
          ['Barberos', records.barberos.length],
          ['Pagos', records.pagos.length]
        ].map(([label, count]) => (
          <div className="col-6 col-lg-3" key={label}>
            <div className="stat-box py-3">
              <div className="stat-box__number">{count}</div>
              <div className="stat-box__label">{label} registrados</div>
            </div>
          </div>
        ))}
      </div>
      <div className="row g-4">
        <div className="col-12">
          <section className="card border-0 shadow-sm p-4">
            <h2 className="h4">Servicios</h2>
            <form className="row g-2 align-items-end mb-4" onSubmit={handleCreateService}>
              <div className="col-md-3"><label className="form-label" htmlFor="service-name">Nombre</label><input id="service-name" className="form-control" value={newService.nombre} onChange={(event) => setNewService({ ...newService, nombre: event.target.value })} required /></div>
              <div className="col-md-2"><label className="form-label" htmlFor="service-duration">Duración (min)</label><input id="service-duration" className="form-control" type="number" min="1" value={newService.duracionMinutos} onChange={(event) => setNewService({ ...newService, duracionMinutos: event.target.value })} required /></div>
              <div className="col-md-2"><label className="form-label" htmlFor="service-price">Precio</label><input id="service-price" className="form-control" type="number" min="0" value={newService.precio} onChange={(event) => setNewService({ ...newService, precio: event.target.value })} required /></div>
              <div className="col-md-3"><label className="form-label" htmlFor="service-category">Categoría</label><input id="service-category" className="form-control" value={newService.categoria} onChange={(event) => setNewService({ ...newService, categoria: event.target.value })} /></div>
              <div className="col-md-2"><button className="btn btn-warning w-100" disabled={busy}>Agregar servicio</button></div>
            </form>
            {records.servicios.length === 0 ? <p className="text-muted mb-0">No hay servicios registrados.</p> : (
              <div className="table-responsive">
                <table className="table align-middle">
                  <thead><tr><th>Nombre</th><th>Duración</th><th>Precio</th><th>Categoría</th><th>Acciones</th></tr></thead>
                  <tbody>{records.servicios.map((service) => {
                    const draft = serviceDrafts[service.id] || service;
                    return (
                      <tr key={service.id}>
                        <td><input aria-label={`Nombre de ${service.nombre}`} className="form-control" value={draft.nombre || ''} onChange={(event) => setServiceDrafts({ ...serviceDrafts, [service.id]: { ...draft, nombre: event.target.value } })} /></td>
                        <td><input aria-label={`Duración de ${service.nombre}`} className="form-control" type="number" min="1" value={draft.duracionMinutos ?? ''} onChange={(event) => setServiceDrafts({ ...serviceDrafts, [service.id]: { ...draft, duracionMinutos: event.target.value } })} /></td>
                        <td><input aria-label={`Precio de ${service.nombre}`} className="form-control" type="number" min="0" value={draft.precio ?? ''} onChange={(event) => setServiceDrafts({ ...serviceDrafts, [service.id]: { ...draft, precio: event.target.value } })} /></td>
                        <td>{service.categoria || '—'}</td>
                        <td className="text-nowrap">
                          <button className="btn btn-sm btn-outline-dark me-2" disabled={busy} onClick={() => runAction(() => updateService(service.id, { ...draft, duracionMinutos: Number(draft.duracionMinutos), precio: Number(draft.precio) }), 'Servicio actualizado.')}>Guardar</button>
                          <button className="btn btn-sm btn-outline-danger" disabled={busy} onClick={() => { if (window.confirm(`¿Eliminar ${service.nombre}?`)) runAction(() => deleteService(service.id), 'Servicio eliminado.'); }}>Eliminar</button>
                        </td>
                      </tr>
                    );
                  })}</tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="col-lg-6">
          <section className="card border-0 shadow-sm p-4 h-100">
            <h2 className="h4">Barberos</h2>
            <form className="row g-2 mb-3" onSubmit={handleCreateBarber}>
              <div className="col-6"><label className="form-label" htmlFor="barber-name">Nombre</label><input id="barber-name" className="form-control" value={newBarber.nombre} onChange={(event) => setNewBarber({ ...newBarber, nombre: event.target.value })} required /></div>
              <div className="col-6"><label className="form-label" htmlFor="barber-run">RUN</label><input id="barber-run" className="form-control" value={newBarber.run} onChange={(event) => setNewBarber({ ...newBarber, run: event.target.value })} required /></div>
              <div className="col-6"><label className="form-label" htmlFor="barber-email">Correo</label><input id="barber-email" className="form-control" type="email" value={newBarber.correo} onChange={(event) => setNewBarber({ ...newBarber, correo: event.target.value })} required /></div>
              <div className="col-6"><label className="form-label" htmlFor="barber-password">Contraseña inicial</label><input id="barber-password" className="form-control" type="password" minLength={8} value={newBarber.password} onChange={(event) => setNewBarber({ ...newBarber, password: event.target.value })} required /></div>
              <div className="col-6"><label className="form-label" htmlFor="barber-specialty">ID especialidad</label><input id="barber-specialty" className="form-control" type="number" min="1" value={newBarber.especialidadId} onChange={(event) => setNewBarber({ ...newBarber, especialidadId: event.target.value })} /></div>
              <div className="col-6 d-flex align-items-end"><button className="btn btn-warning w-100" disabled={busy}>Agregar barbero</button></div>
            </form>
            {records.barberos.length ? <ul className="list-group list-group-flush">{records.barberos.map((barber) => <li key={barber.id} className="list-group-item d-flex justify-content-between"><span>{barber.nombre}</span><span>{barber.especialidad || 'Sin especialidad'}</span></li>)}</ul> : <p className="text-muted mb-0">No hay barberos registrados.</p>}
            <small className="text-muted mt-2">El backend ofrece creación y consulta de barberos; no expone edición ni eliminación.</small>
          </section>
        </div>

        <div className="col-lg-6">
          <section className="card border-0 shadow-sm p-4 h-100">
            <h2 className="h4">Citas</h2>
            {records.citas.length ? <div className="table-responsive"><table className="table align-middle"><thead><tr><th>Fecha</th><th>Servicio / barbero</th><th>Estado</th><th>Cambiar estado</th></tr></thead><tbody>
              {records.citas.map((appointment) => <tr key={appointment.id}>
                <td>{appointment.fecha}<br />{appointment.hora}</td>
                <td>{appointment.servicioNombre || `#${appointment.servicioId}`}<br /><small>{appointment.barberoNombre || `#${appointment.barberoId}`}</small></td>
                <td>{appointment.estado}</td>
                <td><select className="form-select form-select-sm" aria-label={`Estado de cita ${appointment.id}`} value={appointment.estado} disabled={busy} onChange={(event) => runAction(() => updateAppointmentStatus(appointment.id, event.target.value), 'Estado de cita actualizado.')}>{[...new Set([...appointmentStatuses, appointment.estado].filter(Boolean))].map((status) => <option key={status}>{status}</option>)}</select></td>
              </tr>)}
            </tbody></table></div> : <p className="text-muted mb-0">No hay citas registradas.</p>}
          </section>
        </div>

        <div className="col-lg-6">
          <section className="card border-0 shadow-sm p-4 h-100">
            <h2 className="h4">Inventario</h2>
            {records.inventario.length ? <div className="table-responsive"><table className="table align-middle"><thead><tr><th>Producto</th><th>Stock</th><th>Precio</th><th>Acción</th></tr></thead><tbody>
              {records.inventario.map((item) => {
                const draft = inventoryDrafts[item.id] || item;
                return <tr key={item.id}>
                  <td>{item.producto}</td>
                  <td><input className="form-control form-control-sm" aria-label={`Stock de ${item.producto}`} type="number" min="0" value={draft.stockActual} onChange={(event) => setInventoryDrafts({ ...inventoryDrafts, [item.id]: { ...draft, stockActual: event.target.value } })} /></td>
                  <td>${Number(item.precioUnitario || 0).toLocaleString('es-CL')}</td>
                  <td className="text-nowrap">
                    <button className="btn btn-sm btn-outline-dark me-2" disabled={busy} onClick={() => runAction(() => updateInventory(item.id, { ...draft, productoNombre: item.productoNombre || item.producto, stockActual: Number(draft.stockActual), stockMinimo: Number(draft.stockMinimo || 0), precioUnitario: Number(draft.precioUnitario || 0) }), 'Inventario actualizado.')}>Guardar</button>
                    <button className="btn btn-sm btn-outline-danger" disabled={busy} onClick={() => { if (window.confirm(`¿Eliminar ${item.producto}?`)) runAction(() => deleteInventory(item.id), 'Producto eliminado.'); }}>Eliminar</button>
                  </td>
                </tr>;
              })}
            </tbody></table></div> : <p className="text-muted mb-0">No hay productos registrados.</p>}
          </section>
        </div>

        <div className="col-lg-6">
          <section className="card border-0 shadow-sm p-4 h-100">
            <h2 className="h4">Sucursales</h2>
            {records.sucursales.length ? <ul className="list-group list-group-flush">{records.sucursales.map((branch) => <li className="list-group-item" key={branch.id}><strong>{branch.nombre}</strong><br /><span className="text-muted">{branch.direccion}</span></li>)}</ul> : <p className="text-muted mb-0">No hay sucursales registradas.</p>}
          </section>
        </div>

        <div className="col-lg-6">
          <section className="card border-0 shadow-sm p-4 h-100">
            <h2 className="h4">Promociones</h2>
            {records.promociones.length ? <ul className="list-group list-group-flush">{records.promociones.map((promotion) => <li className="list-group-item" key={promotion.id}><strong>{promotion.titulo}</strong><br /><span className="text-muted">{promotion.descuento} · {promotion.vigencia}</span></li>)}</ul> : <p className="text-muted mb-0">No hay promociones registradas.</p>}
          </section>
        </div>

        <div className="col-lg-6">
          <section className="card border-0 shadow-sm p-4 h-100">
            <h2 className="h4">Pagos</h2>
            {records.pagos.length ? <div className="table-responsive"><table className="table align-middle"><thead><tr><th>Pago</th><th>Monto</th><th>Estado</th><th>Actualizar</th></tr></thead><tbody>
              {records.pagos.map((payment) => <tr key={payment.id}>
                <td>{payment.concepto}</td><td>${payment.monto.toLocaleString('es-CL')}</td><td>{payment.estado}</td>
                <td><select className="form-select form-select-sm" aria-label={`Estado de pago ${payment.id}`} value={payment.estado} disabled={busy} onChange={(event) => runAction(() => updatePaymentStatus(payment.id, event.target.value), 'Estado de pago actualizado.')}>{[...new Set([...paymentStatuses, payment.estado].filter(Boolean))].map((status) => <option key={status}>{status}</option>)}</select></td>
              </tr>)}
            </tbody></table></div> : <p className="text-muted mb-0">No hay pagos registrados.</p>}
          </section>
        </div>
      </div>
    </div>
  );
}

export default AdminPage;
