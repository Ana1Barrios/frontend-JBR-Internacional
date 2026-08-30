import { supabase } from './supabaseClient.js';

const API_URL = import.meta.env.VITE_API_URL;

let refrescoEnCurso = null;
function refrescarSesion() {
  if (!refrescoEnCurso) {
    refrescoEnCurso = supabase.auth.refreshSession().finally(() => {
      refrescoEnCurso = null;
    });
  }
  return refrescoEnCurso;
}

async function apiFetch(token, path, { method = 'GET', body } = {}, _reintentado = false) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;

  const data = await res.json().catch(() => null);

  if (res.status === 401 && !_reintentado) {
    console.warn(`[api] 401 en ${path}:`, data?.error || '(sin mensaje)');

    const { data: refrescado, error } = await refrescarSesion();
    if (!error && refrescado?.session?.access_token) {
      return apiFetch(refrescado.session.access_token, path, { method, body }, true);
    }
    console.error('[api] refreshSession() falló:', error?.message || '(sin detalle)');
    throw new Error('Tu sesión expiró. Cerrá sesión y volvé a ingresar.');
  }

  if (!res.ok) {
    const mensaje = data?.error || `Error ${res.status} al llamar a ${path}`;
    throw new Error(mensaje);
  }

  return data;
}

async function abrirPdf(token, id, _reintentado = false) {
  const res = await fetch(`${API_URL}/api/cotizaciones/${id}/pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  const contentType = res.headers.get('content-type') || '';

  if (res.status === 401 && !_reintentado) {
    console.warn('[api] 401 al pedir el PDF');
    const { data: refrescado, error } = await refrescarSesion();
    if (!error && refrescado?.session?.access_token) {
      return abrirPdf(refrescado.session.access_token, id, true);
    }
    throw new Error('Tu sesión expiró. Cerrá sesión y volvé a ingresar.');
  }

  if (!res.ok || contentType.includes('application/json')) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error || `Error ${res.status} al generar el PDF`);
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
}

async function subirDocumentoImpl(token, { operacion_id, tipo_documento, notas, archivo }, _reintentado = false) {
  const formData = new FormData();
  formData.append('operacion_id', operacion_id);
  formData.append('tipo_documento', tipo_documento);
  if (notas) formData.append('notas', notas);
  formData.append('archivo', archivo);

  const res = await fetch(`${API_URL}/api/documentos`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  const data = await res.json().catch(() => null);

  if (res.status === 401 && !_reintentado) {
    const { data: refrescado, error } = await refrescarSesion();
    if (!error && refrescado?.session?.access_token) {
      return subirDocumentoImpl(refrescado.session.access_token, { operacion_id, tipo_documento, notas, archivo }, true);
    }
    throw new Error('Tu sesión expiró. Cerrá sesión y volvé a ingresar.');
  }

  if (!res.ok) throw new Error(data?.error || `Error ${res.status} al subir el documento`);
  return data;
}

export const api = {
  // ---- Clientes ----
  buscarClientes: (token, nombre) =>
    apiFetch(token, `/api/clientes${nombre ? `?nombre=${encodeURIComponent(nombre)}` : ''}`),
  listarClientes: (token) => apiFetch(token, '/api/clientes'),
  crearCliente: (token, cliente) =>
    apiFetch(token, '/api/clientes', { method: 'POST', body: cliente }),
  actualizarCliente: (token, id, cliente) =>
    apiFetch(token, `/api/clientes/${id}`, { method: 'PUT', body: cliente }),

  // ---- Proveedores ----
  buscarProveedores: (token, nombre) =>
    apiFetch(token, `/api/proveedores${nombre ? `?nombre=${encodeURIComponent(nombre)}` : ''}`),
  listarProveedores: (token) => apiFetch(token, '/api/proveedores'),
  crearProveedor: (token, proveedor) =>
    apiFetch(token, '/api/proveedores', { method: 'POST', body: proveedor }),
  actualizarProveedor: (token, id, proveedor) =>
    apiFetch(token, `/api/proveedores/${id}`, { method: 'PUT', body: proveedor }),

  // ---- Productos ----
  buscarProductos: (token, nombre) =>
    apiFetch(token, `/api/productos${nombre ? `?nombre=${encodeURIComponent(nombre)}` : ''}`),
  crearProducto: (token, producto) =>
    apiFetch(token, '/api/productos', { method: 'POST', body: producto }),

  // ---- Cotizaciones ----
  listarCotizaciones: (token, { estado } = {}) =>
    apiFetch(token, `/api/cotizaciones${estado && estado !== 'todas' ? `?estado=${estado}` : ''}`),
  obtenerCotizacion: (token, id) => apiFetch(token, `/api/cotizaciones/${id}`),
  crearCotizacion: (token, cotizacion) =>
    apiFetch(token, '/api/cotizaciones', { method: 'POST', body: cotizacion }),
  actualizarCotizacion: (token, id, cotizacion) =>
    apiFetch(token, `/api/cotizaciones/${id}`, { method: 'PUT', body: cotizacion }),
  cambiarEstadoCotizacion: (token, id, estado) =>
    apiFetch(token, `/api/cotizaciones/${id}/estado`, { method: 'PATCH', body: { estado } }),
  actualizarComentarioCotizacion: (token, id, comentario) =>
    apiFetch(token, `/api/cotizaciones/${id}/comentario`, { method: 'PATCH', body: { comentario } }),
  abrirPdf: (token, id) => abrirPdf(token, id),

  // ---- Operaciones ----
  listarOperaciones: (token, { estado } = {}) =>
    apiFetch(token, `/api/operaciones${estado ? `?estado=${encodeURIComponent(estado)}` : ''}`),
  obtenerOperacion: (token, id) => apiFetch(token, `/api/operaciones/${id}`),
  cambiarEstadoOperacion: (token, id, estado, fecha) =>
    apiFetch(token, `/api/operaciones/${id}/estado`, { method: 'PATCH', body: fecha ? { estado, fecha } : { estado } }),

  // ---- Documentos ----
  listarDocumentos: (token, operacionId) =>
    apiFetch(token, `/api/documentos?operacion_id=${operacionId}`),
  obtenerUrlDocumento: (token, id) => apiFetch(token, `/api/documentos/${id}/url`),
  eliminarDocumento: (token, id) => apiFetch(token, `/api/documentos/${id}`, { method: 'DELETE' }),
  subirDocumento: (token, { operacion_id, tipo_documento, notas, archivo }, _reintentado = false) =>
    subirDocumentoImpl(token, { operacion_id, tipo_documento, notas, archivo }, _reintentado),

  // ---- Dashboard ----
  obtenerDashboard: (token) => apiFetch(token, '/api/dashboard'),
};