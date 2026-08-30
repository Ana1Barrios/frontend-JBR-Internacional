import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { formatoUSD } from '../utils/formato.js';

const FILTROS = [
  { valor: 'todas', label: 'Todas' },
  { valor: 'pendiente', label: 'Pendientes' },
  { valor: 'confirmada', label: 'Confirmadas' },
  { valor: 'rechazada', label: 'Rechazadas' },
];

export default function Historial({ recargarTrigger = 0, onEditar }) {
  const { token } = useAuth();
  const [cotizaciones, setCotizaciones] = useState([]);
  const [filtro, setFiltro] = useState('todas');
  const [buscar, setBuscar] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensajeAccion, setMensajeAccion] = useState('');
  const [cambiandoEstadoId, setCambiandoEstadoId] = useState(null);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setError('');

    api
      .listarCotizaciones(token, { estado: filtro })
      .then((data) => {
        if (!cancelado) setCotizaciones(data);
      })
      .catch((err) => {
        if (!cancelado) setError(err.message);
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [token, filtro, recargarTrigger]);

  const texto = buscar.trim().toLowerCase();
  const filtradas = cotizaciones.filter((c) => {
    if (!texto) return true;
    const enCliente = (c.cliente?.nombre || '').toLowerCase().includes(texto);
    const enProducto = (c.producto?.nombre || '').toLowerCase().includes(texto);
    return enCliente || enProducto;
  });

  function verDetalle(id) {
    api
      .obtenerCotizacion(token, id)
      .then((detalle) => {
        setMensajeAccion(
          `Cotización #${detalle.numero} — ${detalle.cliente?.nombre}: margen ${Number(detalle.margen_pct).toFixed(1)}%, ` +
            `precio de venta ${formatoUSD(detalle.precio_venta)}, utilidad ${formatoUSD(detalle.utilidad)}.`
        );
      })
      .catch((err) => setMensajeAccion('Error al pedir el detalle: ' + err.message));
  }

  function exportarPdf(id) {
    api.abrirPdf(token, id).catch((err) => setMensajeAccion('Error al generar el PDF: ' + err.message));
  }

  async function cambiarEstado(id, nuevoEstado) {
    setCambiandoEstadoId(id);
    setMensajeAccion('');
    try {
      await api.cambiarEstadoCotizacion(token, id, nuevoEstado);
      setCotizaciones((prev) =>
        prev.map((c) => (c.id === id ? { ...c, estado: nuevoEstado } : c))
      );
      setMensajeAccion(`✅ Cotización actualizada a "${nuevoEstado}".`);
    } catch (err) {
      setMensajeAccion('Error al cambiar estado: ' + err.message);
    } finally {
      setCambiandoEstadoId(null);
    }
  }

  return (
    <div>
      <div className="panel">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {FILTROS.map((f) => (
            <button
              key={f.valor}
              onClick={() => setFiltro(f.valor)}
              className={`px-3.5 py-1.5 rounded-full text-[12px] border ${
                filtro === f.valor ? 'bg-jbr-teal text-white border-jbr-teal' : 'bg-white border-jbr-border text-jbr-text'
              }`}
            >
              {f.label}
            </button>
          ))}
          <input
            type="text"
            placeholder="Buscar por cliente o producto ..."
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            className="ml-auto border border-jbr-border rounded-md px-3 py-1.5 text-[13px] min-w-[220px]"
          />
        </div>

        {mensajeAccion && <div className="mb-3 text-[13px] bg-[#eaf1f6] text-jbr-teal border border-[#cfe0ea] rounded-md px-3 py-2">{mensajeAccion}</div>}
        {error && <div className="mb-3 text-[13px] bg-jbr-rejected-bg text-jbr-rejected border border-[#f0c6c6] rounded-md px-3 py-2">{error}</div>}

        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr>
              {['Nro.', 'Cliente', 'Producto', 'Fecha', 'Precio venta', 'Estado', ''].map((h) => (
                <th key={h} className="text-left text-[11px] uppercase text-jbr-mute border-b border-jbr-border pb-2">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cargando && (
              <tr>
                <td colSpan={7} className="text-center text-jbr-mute py-5">
                  Cargando...
                </td>
              </tr>
            )}
            {!cargando && filtradas.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center text-jbr-mute py-5">
                  No hay cotizaciones que coincidan con este filtro.
                </td>
              </tr>
            )}
            {!cargando &&
              filtradas.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 border-b border-[#f0f2f3]">#{c.numero}</td>
                  <td className="py-3 border-b border-[#f0f2f3]">{c.cliente?.nombre}</td>
                  <td className="py-3 border-b border-[#f0f2f3]">{c.producto?.nombre}</td>
                  <td className="py-3 border-b border-[#f0f2f3]">{c.fecha}</td>
                  <td className="py-3 border-b border-[#f0f2f3]">{formatoUSD(c.precio_venta)}</td>
                  <td className="py-3 border-b border-[#f0f2f3]">
                    <span className={`badge badge-${c.estado}`}>{c.estado}</span>
                  </td>
                  <td className="py-3 border-b border-[#f0f2f3] whitespace-nowrap">
                    {c.estado === 'pendiente' && (
                      <>
                        <button
                          title="Editar"
                          onClick={() => onEditar?.(c.id)}
                          className="mr-1.5 text-[11px] px-2 py-1 rounded border border-jbr-teal text-jbr-teal disabled:opacity-50"
                        >
                          Editar
                        </button>
                        <button
                          title="Confirmar"
                          disabled={cambiandoEstadoId === c.id}
                          onClick={() => cambiarEstado(c.id, 'confirmada')}
                          className="mr-1.5 text-[11px] px-2 py-1 rounded border border-jbr-ok text-jbr-ok disabled:opacity-50"
                        >
                          Confirmar
                        </button>
                        <button
                          title="Rechazar"
                          disabled={cambiandoEstadoId === c.id}
                          onClick={() => cambiarEstado(c.id, 'rechazada')}
                          className="mr-1.5 text-[11px] px-2 py-1 rounded border border-jbr-rejected text-jbr-rejected disabled:opacity-50"
                        >
                          Rechazar
                        </button>
                      </>
                    )}
                    <button title="Ver detalle" onClick={() => verDetalle(c.id)} className="mr-1.5 opacity-70">
                      👁
                    </button>
                    <button title="Exportar PDF" onClick={() => exportarPdf(c.id)} className="opacity-70">
                      📄
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
