import {
  mockAppointments,
  mockBarbers,
  mockBranches,
  mockClientes,
  mockPromotions,
  mockServices
} from '../data/mockData';

const API_BASE = 'http://localhost:8081';
const AUTH_KEY = 'barberia_auth';

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Devuelve el token JWT almacenado, o null si no hay sesión */
const getToken = () => {
  try {
    const stored = localStorage.getItem(AUTH_KEY);
    return stored ? JSON.parse(stored).token : null;
  } catch {
    return null;
  }
};

/** Devuelve la sesión guardada ({ token, id, correo, nombre, rol }) o null */
const getSesion = () => {
  try {
    const stored = localStorage.getItem(AUTH_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

/** Devuelve el id del usuario autenticado, o 1 como fallback para demo */
export const getClienteIdActual = () => getSesion()?.id ?? 1;

/** Headers base con Authorization JWT si hay sesión */
const authHeaders = (extra = {}) => {
  const headers = { 'Content-Type': 'application/json', ...extra };
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

/** Fetch genérico con fallback a datos mock si el backend no responde */
async function fetchJson(url, fallbackData, options = {}) {
  try {
    // primero las opciones y despues los headers combinados (si no, options.headers
    // reemplazaba al header Authorization)
    const response = await fetch(url, {
      ...options,
      headers: authHeaders(options.headers || {})
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return await response.json();
  } catch {
    return fallbackData;
  }
}

// ─── LocalStorage para citas (caché local) ──────────────────────────────────

const LOCAL_APPOINTMENTS_KEY = 'barberia_local_appointments';

const readLocalAppointments = () => {
  try {
    const stored = localStorage.getItem(LOCAL_APPOINTMENTS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const writeLocalAppointments = (appointments) => {
  try {
    localStorage.setItem(LOCAL_APPOINTMENTS_KEY, JSON.stringify(appointments));
  } catch {
    // Ignorar si localStorage no está disponible
  }
};

const timeToMinutes = (timeString) => {
  const [hours = '0', minutes = '0'] = String(timeString || '00:00').split(':');
  return Number(hours) * 60 + Number(minutes);
};

const hasSchedulingConflict = (candidate, existing) => {
  if (!candidate || !existing) return false;
  if (Number(candidate.barberoId) !== Number(existing.barberoId)) return false;
  if (String(candidate.fecha) !== String(existing.fecha)) return false;
  return Math.abs(timeToMinutes(candidate.hora) - timeToMinutes(existing.hora)) <= 40;
};

// ─── Adaptadores backend → vista ────────────────────────────────────────────
// Los microservicios devuelven sus entidades tal cual (por ejemplo, la especialidad
// del barbero es un objeto y la promoción trae descuentoPorcentaje). Estas funciones
// las dejan con los campos que usan las tarjetas y tablas, así las páginas funcionan
// igual con el backend encendido o con los datos de demo.

const lista = (datos) => (Array.isArray(datos) ? datos : []);

const formatearFecha = (iso) => {
  if (!iso) return '';
  const [anio, mes, dia] = String(iso).split('-');
  return `${dia}-${mes}-${anio}`;
};

export const adaptarServicio = (s) => ({
  ...s,
  precio: Number(s.precio ?? 0),
  duracionMinutos: s.duracionMinutos ?? s.duracion ?? ''
});

export const adaptarBarbero = (b) => {
  // la foto, experiencia y calificación son de presentación: se toman de los datos de demo
  const demo = mockBarbers.find((m) => Number(m.id) === Number(b.id)) || {};
  return {
    ...demo,
    ...b,
    especialidad: typeof b.especialidad === 'object' && b.especialidad !== null
      ? b.especialidad.nombre
      : (b.especialidad ?? demo.especialidad ?? ''),
    foto: b.foto ?? demo.foto,
    experiencia: b.experiencia ?? demo.experiencia ?? '',
    calificacion: b.calificacion ?? demo.calificacion ?? '5.0',
    descripcion: b.descripcion ?? demo.descripcion ?? ''
  };
};

export const adaptarSucursal = (s) => {
  const demo = mockBranches.find((m) => Number(m.id) === Number(s.id)) || {};
  return { ...s, horario: s.horario ?? demo.horario ?? 'Consultar horario' };
};

export const adaptarPromocion = (p) => ({
  ...p,
  titulo: p.titulo ?? (p.codigo ? `Código ${p.codigo}` : 'Promoción'),
  descuento: p.descuento ?? (p.descuentoPorcentaje != null ? `${p.descuentoPorcentaje}% OFF` : ''),
  vigencia: p.vigencia ?? (p.fechaFin ? `Hasta el ${formatearFecha(p.fechaFin)}` : 'Vigencia por confirmar')
});

export const adaptarCita = (c) => ({
  ...c,
  servicioNombre: c.servicioNombre ?? c.datosServicio?.nombre,
  barberoNombre: c.barberoNombre ?? c.datosBarbero?.nombre,
  hora: c.hora ? String(c.hora).slice(0, 5) : c.hora
});

export const adaptarInventario = (i) => ({
  ...i,
  producto: i.producto ?? i.productoNombre,
  stock: i.stock ?? i.stockActual ?? 0
});

export const adaptarPago = (p) => ({
  ...p,
  concepto: p.concepto ?? p.datosCita?.datosServicio?.nombre ?? `Cita N° ${p.citaId}`,
  monto: Number(p.monto ?? 0)
});

// ─── API pública ─────────────────────────────────────────────────────────────

export const getServices = async () =>
  lista(await fetchJson(`${API_BASE}/api/v1/servicios`, mockServices)).map(adaptarServicio);

export const getBarbers = async () =>
  lista(await fetchJson(`${API_BASE}/api/v1/barberos`, mockBarbers)).map(adaptarBarbero);

export const getBranches = async () =>
  lista(await fetchJson(`${API_BASE}/sucursales`, mockBranches)).map(adaptarSucursal);

export const getPromotions = async () =>
  lista(await fetchJson(`${API_BASE}/promociones`, mockPromotions)).map(adaptarPromocion);

export const getClients = async () =>
  fetchJson(`${API_BASE}/clientes`, mockClientes);

// ─── Citas ───────────────────────────────────────────────────────────────────

export const getAppointments = async (clientId) => {
  const sesion = getSesion();
  const id = clientId || getClienteIdActual();

  const remoteAppointments = lista(await fetchJson(
    `${API_BASE}/api/v1/citas/cliente/${id}`,
    [],
    { headers: { rol: sesion?.rol || 'CLIENTE', usuarioId: String(id) } }
  )).map(adaptarCita);

  const localAppointments = readLocalAppointments().filter(
    (a) => Number(a.clienteId) === Number(id)
  );

  const combined = [...(Array.isArray(remoteAppointments) ? remoteAppointments : []), ...localAppointments];
  const byId = new Map();
  const withoutId = [];

  combined.forEach((a) => {
    if (a.id == null) { withoutId.push(a); return; }
    byId.set(String(a.id), a);
  });

  return [...byId.values(), ...withoutId];
};

export const createAppointment = async (payload) => {
  const sesion = getSesion();

  // Solo un cliente con sesión puede reservar (el backend responde 403 a otros roles)
  if (!sesion) {
    return { error: 'Debes iniciar sesión como cliente para reservar una hora.' };
  }
  if (sesion.rol !== 'CLIENTE') {
    return { error: 'Solo las cuentas de cliente pueden reservar horas.' };
  }

  const clienteId = sesion.id;
  const appointment = {
    ...payload,
    clienteId,
    estado: 'PENDIENTE',
    servicioNombre: payload.servicioNombre || 'Servicio seleccionado',
    barberoNombre: payload.barberoNombre || 'Barbero seleccionado',
    sucursalNombre: payload.sucursalNombre || 'Sucursal seleccionada'
  };

  const existingAppointments = await getAppointments(clienteId);
  const hasConflict = existingAppointments.some((e) => hasSchedulingConflict(appointment, e));

  if (hasConflict) {
    return {
      error: 'Esta hora ya está ocupada para ese barbero. Elige otra hora con al menos 40 minutos de diferencia.'
    };
  }

  // Al backend solo van los campos de la entidad Cita (sin id: lo genera la base de datos)
  const cuerpo = {
    fecha: appointment.fecha,
    hora: appointment.hora,
    costo: appointment.costo,
    estado: 'PENDIENTE',
    clienteId,
    barberoId: appointment.barberoId,
    servicioId: appointment.servicioId
  };

  let response;
  try {
    response = await fetch(`${API_BASE}/api/v1/citas`, {
      method: 'POST',
      headers: authHeaders({ rol: sesion.rol, usuarioId: String(clienteId) }),
      body: JSON.stringify(cuerpo)
    });
  } catch {
    // Sin conexión con el backend: la cita queda guardada en este navegador (modo demo)
    const local = { ...appointment, id: Date.now() };
    writeLocalAppointments([local, ...readLocalAppointments()]);
    return local;
  }

  if (!response.ok) {
    const mensaje = await response.text().catch(() => '');
    return { error: mensaje || `No se pudo reservar la cita (error ${response.status}).` };
  }

  const creada = adaptarCita(await response.json());
  return {
    ...creada,
    servicioNombre: creada.servicioNombre || appointment.servicioNombre,
    barberoNombre: creada.barberoNombre || appointment.barberoNombre,
    sucursalNombre: appointment.sucursalNombre
  };
};

// ─── Admin ───────────────────────────────────────────────────────────────────

export const getAdminRecords = async () => ({
  servicios: await getServices(),
  barberos: await getBarbers(),
  sucursales: await getBranches(),
  citas: lista(await fetchJson(`${API_BASE}/api/v1/citas`, [])).map(adaptarCita),
  promociones: await getPromotions(),
  inventario: lista(await fetchJson(`${API_BASE}/inventario`, [
    { id: 1, producto: 'Gel para cabello', stock: 32, categoria: 'Producto de cuidado' },
    { id: 2, producto: 'Máquina de recorte', stock: 4, categoria: 'Equipo' }
  ])).map(adaptarInventario),
  pagos: lista(await fetchJson(`${API_BASE}/api/v1/pagos`, [
    { id: 1, concepto: 'Corte clásico', monto: 18000, metodo: 'Tarjeta', estado: 'Pagado' },
    { id: 2, concepto: 'Combo corte + barba', monto: 26000, metodo: 'WebPay', estado: 'Pendiente' }
  ])).map(adaptarPago)
});
