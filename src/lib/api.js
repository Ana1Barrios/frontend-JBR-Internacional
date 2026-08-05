import { supabase } from './supabaseClient.js';

const API_URL = import.meta.env.VITE_API_URL;

// Evita renovaciones concurrentes: si varias llamadas pegan un 401 al mismo
// tiempo (posible ahora que Cotizador e Historial quedan montados juntos),
// todas comparten la MISMA promesa de refreshSession() en vez de disparar
// una renovación cada una — eso es lo que puede terminar invalidando la
// sesión entera si Supabase detecta refrescos concurrentes.
let refrescoEnCurso = null;
function refrescarSesion() {
  if (!refrescoEnCurso) {
    refrescoEnCurso = supabase.auth.refreshSession().finally(() => {
      refrescoEnCurso = null;
    });
  }
  return refrescoEnCurso;
}

/**
 * apiFetch: único punto de contacto con el backend Express para respuestas
 * en JSON (todo excepto el PDF, que se maneja aparte en abrirPdf()).
 */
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
    // Log del error real del backend, para diagnosticar por consola aunque
    // la UI termine mostrando el mensaje genérico de sesión vencida.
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

/**
 * abrirPdf: descarga el PDF como blob (NO como JSON) y lo abre en una
 * pestaña nueva. Comparte la misma lógica de reintento por token vencido.
 */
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
    // Error real del backend (404 "no encontrada", 500, etc.) SÍ viene en JSON.
    const data = await res.json().catch(() => null);
    throw new Error(data?.error || `Error ${res.status} al generar el PDF`);
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
  // No revocamos el object URL enseguida: la pestaña nueva lo sigue usando.
}

export const api = {
  // ---- Clientes ----
  buscarClientes: (token, nombre) =>
    apiFetch(token, `/api/clientes${nombre ? `?nombre=${encodeURIComponent(nombre)}` : ''}`),
  crearCliente: (token, cliente) =>
    apiFetch(token, '/api/clientes', { method: 'POST', body: cliente }),
  actualizarCliente: (token, id, cliente) =>
    apiFetch(token, `/api/clientes/${id}`, { method: 'PUT', body: cliente }),

  // ---- Proveedores ----
  buscarProveedores: (token, nombre) =>
    apiFetch(token, `/api/proveedores${nombre ? `?nombre=${encodeURIComponent(nombre)}` : ''}`),
  crearProveedor: (token, proveedor) =>
    apiFetch(token, '/api/proveedores', { method: 'POST', body: proveedor }),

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
  abrirPdf: (token, id) => abrirPdf(token, id),
};