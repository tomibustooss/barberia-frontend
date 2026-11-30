const API_BASE = 'http://localhost:8081';
const AUTH_KEY = 'barberia_auth';
const REQUEST_TIMEOUT_MS = 8000;

const getSesion = () => {
  try {
    const stored = localStorage.getItem(AUTH_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

export const getClienteIdActual = () => getSesion()?.id ?? null;

const authHeaders = (extra = {}) => {
  const headers = { ...extra };
  const token = getSesion()?.token;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!headers['Content-Type'] && headers['content-type'] === undefined) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
};

async function requestJson(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: authHeaders(options.headers || {})
    });

    if (!response.ok) {
      if (response.status === 401 && !path.startsWith('/auth/')) {
        localStorage.removeItem(AUTH_KEY);
        window.dispatchEvent(new CustomEvent('barberia:session-expired'));
      }
      const body = await response.text();
      throw new Error(body || `La solicitud falló (HTTP ${response.status}).`);
    }

    if (response.status === 204) return null;
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('La solicitud excedió el tiempo máximo de espera. Intenta nuevamente.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

const lista = (datos) => (Array.isArray(datos) ? datos : []);

const formatearFecha = (iso) => {
  if (!iso) return '';
  const [anio, mes, dia] = String(iso).split('-');
  return `${dia}-${mes}-${anio}`;
};

export const adaptarServicio = (servicio) => ({
  ...servicio,
  precio: Number(servicio.precio ?? 0),
  duracionMinutos: servicio.duracionMinutos ?? servicio.duracion ?? ''
});

export const adaptarBarbero = (barbero) => ({
  ...barbero,
  especialidad: typeof barbero.especialidad === 'object' && barbero.especialidad !== null
    ? barbero.especialidad.nombre
    : (barbero.especialidad ?? '')
});

export const adaptarSucursal = (sucursal) => ({ ...sucursal });

export const adaptarPromocion = (promocion) => ({
  ...promocion,
  titulo: promocion.titulo ?? (promocion.codigo ? `Código ${promocion.codigo}` : 'Promoción'),
  descuento: promocion.descuento ?? (promocion.descuentoPorcentaje != null ? `${promocion.descuentoPorcentaje}% OFF` : ''),
  vigencia: promocion.vigencia ?? (promocion.fechaFin ? `Hasta el ${formatearFecha(promocion.fechaFin)}` : '')
});

export const adaptarCita = (cita) => ({
  ...cita,
  servicioNombre: cita.servicioNombre ?? cita.datosServicio?.nombre,
  barberoNombre: cita.barberoNombre ?? cita.datosBarbero?.nombre,
  sucursalNombre: cita.sucursalNombre ?? cita.datosSucursal?.nombre,
  hora: cita.hora ? String(cita.hora).slice(0, 5) : cita.hora
});

export const adaptarInventario = (item) => ({
  ...item,
  producto: item.producto ?? item.productoNombre,
  stock: item.stock ?? item.stockActual ?? 0
});

export const adaptarPago = (pago) => ({
  ...pago,
  concepto: pago.concepto ?? pago.datosCita?.datosServicio?.nombre ?? `Cita N° ${pago.citaId}`,
  monto: Number(pago.monto ?? 0)
});

export const loginUsuario = (credentials) => requestJson('/auth/login', {
  method: 'POST',
  body: JSON.stringify(credentials)
});

export const registrarCliente = (datos) => requestJson('/auth/registro', {
  method: 'POST',
  body: JSON.stringify(datos)
});

export const getServices = async () =>
  lista(await requestJson('/api/v1/servicios')).map(adaptarServicio);

export const getBarbers = async () =>
  lista(await requestJson('/api/v1/barberos')).map(adaptarBarbero);

export const getBranches = async () =>
  lista(await requestJson('/sucursales')).map(adaptarSucursal);

export const getPromotions = async () =>
  lista(await requestJson('/promociones')).map(adaptarPromocion);

export const getClients = async () => requestJson('/clientes');

export const getAvailability = async ({ fecha, barberoId, servicioId, sucursalId }) => {
  const params = new URLSearchParams({ fecha, barberoId, servicioId, sucursalId });
  return lista(await requestJson(`/api/v1/citas/disponibilidad?${params}`));
};

export const getAppointments = async (clientId) => {
  if (!clientId) throw new Error('No se pudo identificar la sesión del cliente.');
  return lista(await requestJson(`/api/v1/citas/cliente/${clientId}`)).map(adaptarCita);
};

export const createAppointment = async (payload) => {
  const session = getSesion();
  if (!session) throw new Error('Debes iniciar sesión o crear una cuenta para reservar.');
  if (session.rol !== 'CLIENTE') throw new Error('Solo las cuentas de cliente pueden reservar.');

  return adaptarCita(await requestJson('/api/v1/citas', {
    method: 'POST',
    body: JSON.stringify({
      servicioId: Number(payload.servicioId),
      barberoId: Number(payload.barberoId),
      sucursalId: Number(payload.sucursalId),
      fecha: payload.fecha,
      hora: payload.hora
    })
  }));
};

export const updateAppointmentStatus = async (id, estado) =>
  adaptarCita(await requestJson(`/api/v1/citas/${id}/estado`, {
    method: 'POST',
    body: JSON.stringify({ estado })
  }));

export const getAdminRecords = async () => {
  const [servicios, barberos, sucursales, citas, promociones, inventario, pagos] = await Promise.all([
    getServices(),
    getBarbers(),
    getBranches(),
    requestJson('/api/v1/citas'),
    getPromotions(),
    requestJson('/inventario'),
    requestJson('/api/v1/pagos')
  ]);
  return {
    servicios,
    barberos,
    sucursales,
    citas: lista(citas).map(adaptarCita),
    promociones,
    inventario: lista(inventario).map(adaptarInventario),
    pagos: lista(pagos).map(adaptarPago)
  };
};

export const createService = async (service) =>
  adaptarServicio(await requestJson('/api/v1/servicios', {
    method: 'POST',
    body: JSON.stringify(service)
  }));

export const updateService = async (id, service) =>
  adaptarServicio(await requestJson(`/api/v1/servicios/${id}`, {
    method: 'PUT',
    body: JSON.stringify(service)
  }));

export const deleteService = (id) => requestJson(`/api/v1/servicios/${id}`, { method: 'DELETE' });

export const createBarber = async (barber) =>
  adaptarBarbero(await requestJson('/api/v1/barberos', {
    method: 'POST',
    body: JSON.stringify(barber)
  }));

export const updateInventory = async (id, item) =>
  adaptarInventario(await requestJson(`/inventario/${id}`, {
    method: 'PUT',
    body: JSON.stringify(item)
  }));

export const deleteInventory = (id) => requestJson(`/inventario/${id}`, { method: 'DELETE' });

export const updatePaymentStatus = (id, estado) =>
  requestJson(`/api/v1/pagos/${id}/estado?estado=${encodeURIComponent(estado)}`, { method: 'PATCH' });
