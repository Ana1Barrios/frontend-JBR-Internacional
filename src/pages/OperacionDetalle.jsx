import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import Toast from '../components/Toast.jsx';

const ETAPAS = ['en fabrica', 'en transito', 'en aduana', 'entregado'];
const LABEL_ETAPA = {
  'en fabrica': 'En fábrica',
  'en transito': 'En tránsito',
  'en aduana': 'En aduana',
  entregado: 'Entregado',
};

const TIPOS_DOCUMENTO = [
  'cotización',
  'factura comercial',
  'lista de empaque',
  'certificado de origen',
  'BL',
  'licencia previa',
  'factura de venta local',
  'factura a nombre de JBR',
  'comprobante de pago internacional',
  'otros documentos',
];

function formatoUsd(n) {
  return new Intl.NumberFormat('es-PY', { style: 'currency', currency: 'USD' }).format(n || 0);
}

// Las columnas de fecha son tipo "date" (YYYY-MM-DD) — se formatea con
// split, sin pasar por Date(), para no arriesgar corrimientos de huso horario.
function formatoFecha(fechaISO) {
  if (!fechaISO) return null;
  const [anio, mes, dia] = fechaISO.split('-');
  return `${dia}/${mes}/${anio}`;
}

function fechaHoyInput() {
  return new Date().toISOString().slice(0, 10);
}

function Stepper({ operacion, onCambiarEstado, cambiando }) {
  const indiceActual = ETAPAS.indexOf(operacion.estado);
  const [etapaEnEdicion, setEtapaEnEdicion] = useState(null);
  const [fechaEditable, setFechaEditable] = useState('');

  const fechaPorEtapa = {
    'en fabrica': operacion.fecha_inicio,
    'en transito': operacion.fecha_inicio_transito,
    'en aduana': operacion.fecha_inicio_aduana,
    entregado: operacion.fecha_cierre,
  };

  function abrirEdicionAvance(etapa) {
    setEtapaEnEdicion(etapa);
    setFechaEditable(fechaHoyInput());
  }

  function confirmarAvance() {
    onCambiarEstado(etapaEnEdicion, fechaEditable);
    setEtapaEnEdicion(null);
  }

  return (
    <div className="flex items-start mb-1">
      {ETAPAS.map((etapa, i) => {
        const completada = i < indiceActual;
        const esActual = i === indiceActual;
        const esSiguiente = i === indiceActual + 1;
        const esAnterior = i === indiceActual - 1;
        const fecha = fechaPorEtapa[etapa];
        const editandoEsta = etapaEnEdicion === etapa;

        return (
          <div key={etapa} className="flex items-start flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1.5 min-w-[100px]">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold border-2 ${
                  completada || esActual
                    ? 'bg-jbr-teal border-jbr-teal text-white'
                    : 'bg-white border-jbr-border text-jbr-mute'
                }`}
              >
                {i + 1}
              </div>
              <span className={`text-[11px] text-center ${esActual ? 'text-jbr-teal font-semibold' : 'text-jbr-mute'}`}>
                {LABEL_ETAPA[etapa]}
              </span>
              <span className="text-[10px] text-jbr-mute text-center min-h-[14px]">
                {fecha ? formatoFecha(fecha) : '—'}
              </span>

              {!editandoEsta && (
                <div className="flex gap-1 mt-1">
                  {esAnterior && (
                    <button
                      disabled={cambiando}
                      onClick={() => onCambiarEstado(etapa)}
                      className="px-2 py-1 rounded-md border border-jbr-border text-jbr-mute text-[11px] disabled:opacity-50"
                    >
                      ← Volver
                    </button>
                  )}
                  {esSiguiente && (
                    <button
                      disabled={cambiando}
                      onClick={() => abrirEdicionAvance(etapa)}
                      className="px-2.5 py-1 rounded-md bg-jbr-amber text-jbr-teal text-[11px] font-semibold disabled:opacity-50"
                    >
                      Avanzar →
                    </button>
                  )}
                </div>
              )}

              {editandoEsta && (
                <div className="flex flex-col items-center gap-1 mt-1 border border-jbr-border rounded-md p-1.5 bg-jbr-bg">
                  <input
                    type="date"
                    value={fechaEditable}
                    onChange={(e) => setFechaEditable(e.target.value)}
                    className="border border-jbr-border rounded px-1.5 py-1 text-[11px] w-[124px]"
                  />
                  <div className="flex gap-1">
                    <button
                      disabled={cambiando}
                      onClick={confirmarAvance}
                      className="px-2 py-1 rounded bg-jbr-teal text-white text-[10px] font-semibold disabled:opacity-50"
                    >
                      {cambiando ? '...' : 'Confirmar'}
                    </button>
                    <button
                      disabled={cambiando}
                      onClick={() => setEtapaEnEdicion(null)}
                      className="px-2 py-1 rounded border border-jbr-border text-jbr-mute text-[10px]"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
            {i < ETAPAS.length - 1 && (
              <div className={`h-[2px] flex-1 mx-2 mt-3.5 ${completada ? 'bg-jbr-teal' : 'bg-jbr-border'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function OperacionDetalle({ operacionId, onVolver }) {
  const { token } = useAuth();
  const [operacion, setOperacion] = useState(null);
  const [documentos, setDocumentos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [toast, setToast] = useState({ mensaje: '', tipo: 'ok' });

  const tipoRef = useRef(null);
  const notasRef = useRef(null);
  const archivoRef = useRef(null);

  function cargar() {
    setCargando(true);
    Promise.all([api.obtenerOperacion(token, operacionId), api.listarDocumentos(token, operacionId)])
      .then(([op, docs]) => {
        setOperacion(op);
        setDocumentos(docs);
      })
      .catch((err) => setToast({ mensaje: err.message, tipo: 'error' }))
      .finally(() => setCargando(false));
  }

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [operacionId]);

  async function cambiarEstado(estadoObjetivo, fechaPersonalizada) {
    setCambiandoEstado(true);
    try {
      await api.cambiarEstadoOperacion(token, operacionId, estadoObjetivo, fechaPersonalizada);
      setToast({ mensaje: `Operación movida a "${LABEL_ETAPA[estadoObjetivo]}"`, tipo: 'ok' });
      cargar();
    } catch (err) {
      setToast({ mensaje: err.message, tipo: 'error' });
    } finally {
      setCambiandoEstado(false);
    }
  }

  async function verDocumento(docId) {
    try {
      const { url } = await api.obtenerUrlDocumento(token, docId);
      window.open(url, '_blank');
    } catch (err) {
      setToast({ mensaje: err.message, tipo: 'error' });
    }
  }

  async function eliminarDocumento(docId) {
    if (!confirm('¿Eliminar este documento?')) return;
    try {
      await api.eliminarDocumento(token, docId);
      setToast({ mensaje: 'Documento eliminado', tipo: 'ok' });
      cargar();
    } catch (err) {
      setToast({ mensaje: err.message, tipo: 'error' });
    }
  }

  async function subirDocumento(e) {
    e.preventDefault();
    const archivo = archivoRef.current.files[0];
    if (!archivo) {
      setToast({ mensaje: 'Elegí un archivo primero', tipo: 'error' });
      return;
    }

    setSubiendo(true);
    try {
      await api.subirDocumento(token, {
        operacion_id: operacionId,
        tipo_documento: tipoRef.current.value,
        notas: notasRef.current.value,
        archivo,
      });
      setToast({ mensaje: 'Documento subido', tipo: 'ok' });
      notasRef.current.value = '';
      archivoRef.current.value = '';
      cargar();
    } catch (err) {
      setToast({ mensaje: err.message, tipo: 'error' });
    } finally {
      setSubiendo(false);
    }
  }

  if (cargando) return <div className="text-jbr-mute text-[13px]">Cargando ficha...</div>;
  if (!operacion) return null;

  const cot = operacion.cotizacion;

  return (
    <div>
      <button onClick={onVolver} className="text-[12px] text-jbr-teal underline mb-4">
        ← Volver a operaciones
      </button>

      <div className="panel">
        <div className="panel-title">
          <span>Ficha de operación</span>
          <span className={`badge badge-${operacion.estado.replace(/ /g, '-')}`}>{operacion.estado}</span>
        </div>

        <div className="field-row mb-5">
          <div className="field">
            <label>Cliente</label>
            <div className="text-[13px]">{operacion.cliente?.nombre || '—'}</div>
          </div>
          <div className="field">
            <label>Tipo</label>
            <div className="text-[13px] capitalize">{operacion.tipo}</div>
          </div>
          <div className="field">
            <label>Cotización</label>
            <div className="text-[13px]">{cot?.numero ? `#${cot.numero}` : '—'}</div>
          </div>
          <div className="field">
            <label>Fecha inicio</label>
            <div className="text-[13px]">{operacion.fecha_inicio}</div>
          </div>
        </div>

        <Stepper operacion={operacion} onCambiarEstado={cambiarEstado} cambiando={cambiandoEstado} />
      </div>

      {cot && (
        <div className="panel">
          <div className="panel-title">
            <span>Datos de la cotización</span>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="border border-jbr-border rounded-md p-3">
              <div className="text-[11px] uppercase text-jbr-mute mb-1">Precio de venta</div>
              <div className="text-[16px] font-semibold text-jbr-teal">{formatoUsd(cot.precio_venta)}</div>
            </div>
            <div className="border border-jbr-border rounded-md p-3">
              <div className="text-[11px] uppercase text-jbr-mute mb-1">Margen de ganancia</div>
              <div className="text-[16px] font-semibold text-jbr-teal">{cot.margen_pct}%</div>
            </div>
            <div className="border border-jbr-border rounded-md p-3">
              <div className="text-[11px] uppercase text-jbr-mute mb-1">Utilidad</div>
              <div className="text-[16px] font-semibold text-jbr-ok">{formatoUsd(cot.utilidad)}</div>
            </div>
          </div>

          <div className="field-row mb-3">
            <div className="field">
              <label>Producto</label>
              <div className="text-[13px]">{cot.producto?.nombre || '—'}</div>
            </div>
            <div className="field">
              <label>Partida arancelaria</label>
              <div className="text-[13px]">{cot.producto?.partida_arancelaria || '—'}</div>
            </div>
            <div className="field">
              <label>Cantidad</label>
              <div className="text-[13px]">{cot.cantidad}</div>
            </div>
          </div>

          <div className="field-row mb-3">
            <div className="field">
              <label>Proveedor</label>
              <div className="text-[13px]">{cot.proveedor?.nombre || '—'}</div>
            </div>
            <div className="field">
              <label>Contacto del proveedor</label>
              <div className="text-[13px]">{cot.proveedor?.contacto || '—'}</div>
            </div>
          </div>

          <div className="field-row mb-3">
            <div className="field">
              <label>Teléfono del cliente</label>
              <div className="text-[13px]">{operacion.cliente?.telefono || '—'}</div>
            </div>
            <div className="field">
              <label>Correo del cliente</label>
              <div className="text-[13px]">{operacion.cliente?.correo_electronico || '—'}</div>
            </div>
          </div>

          {cot.comentario && (
            <div className="field">
              <label>Comentario</label>
              <div className="text-[13px] whitespace-pre-wrap bg-jbr-bg rounded-md p-2.5 border border-jbr-border">
                {cot.comentario}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="panel">
        <div className="panel-title">
          <span>Documentos</span>
        </div>

        <table className="w-full text-[13px] mb-5">
          <thead>
            <tr className="text-left text-jbr-mute uppercase text-[11px]">
              <th className="py-2 pr-3">Tipo</th>
              <th className="py-2 pr-3">Notas</th>
              <th className="py-2 pr-3">Fecha</th>
              <th className="py-2"></th>
            </tr>
          </thead>
          <tbody>
            {cot && (
              <tr className="border-t border-jbr-border bg-jbr-bg">
                <td className="py-2.5 pr-3">Cotización</td>
                <td className="py-2.5 pr-3 text-jbr-mute">{`#${cot.numero}`}</td>
                <td className="py-2.5 pr-3">{cot.fecha}</td>
                <td className="py-2.5 text-right">
                  <button
                    onClick={() => api.abrirPdf(token, cot.id).catch((err) => setToast({ mensaje: err.message, tipo: 'error' }))}
                    className="text-jbr-teal text-[12px] underline"
                  >
                    Ver
                  </button>
                </td>
              </tr>
            )}

            {documentos.map((doc) => (
              <tr key={doc.id} className="border-t border-jbr-border">
                <td className="py-2.5 pr-3 capitalize">{doc.tipo_documento}</td>
                <td className="py-2.5 pr-3 text-jbr-mute">{doc.notas || '—'}</td>
                <td className="py-2.5 pr-3">{doc.fecha_carga}</td>
                <td className="py-2.5 text-right whitespace-nowrap">
                  <button onClick={() => verDocumento(doc.id)} className="text-jbr-teal text-[12px] underline mr-3">
                    Ver
                  </button>
                  <button onClick={() => eliminarDocumento(doc.id)} className="text-jbr-rejected text-[12px] underline">
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <form onSubmit={subirDocumento} className="border-t border-jbr-border pt-4">
          <div className="field-row">
            <div className="field">
              <label>Tipo de documento</label>
              <select ref={tipoRef} defaultValue={TIPOS_DOCUMENTO[0]}>
                {TIPOS_DOCUMENTO.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Notas (opcional)</label>
              <input ref={notasRef} type="text" placeholder="Ej: versión final firmada" />
            </div>
          </div>
          <div className="field mb-3">
            <label>Archivo</label>
            <input ref={archivoRef} type="file" />
          </div>
          <button
            type="submit"
            disabled={subiendo}
            className="px-4 py-2 rounded-md bg-jbr-teal text-white text-[13px] font-semibold disabled:opacity-50"
          >
            {subiendo ? 'Subiendo...' : 'Subir documento'}
          </button>
        </form>
      </div>

      <Toast mensaje={toast.mensaje} tipo={toast.tipo} />
    </div>
  );
}