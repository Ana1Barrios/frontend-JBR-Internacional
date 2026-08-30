import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import MetricasPanel from '../components/MetricasPanel.jsx';

const FILTROS = [
  { valor: '', label: 'Todas' },
  { valor: 'en fabrica', label: 'En fábrica' },
  { valor: 'en transito', label: 'En tránsito' },
  { valor: 'en aduana', label: 'En aduana' },
  { valor: 'entregado', label: 'Entregado' },
];

const BADGE_POR_ESTADO = {
  'en fabrica': 'badge-en-fabrica',
  'en transito': 'badge-en-transito',
  'en aduana': 'badge-en-aduana',
  entregado: 'badge-entregado',
};

export default function Operaciones({ onVerDetalle, recargarTrigger }) {
  const { token } = useAuth();
  const [operaciones, setOperaciones] = useState([]);
  const [filtro, setFiltro] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setError('');

    api
      .listarOperaciones(token, { estado: filtro })
      .then((data) => {
        if (!cancelado) setOperaciones(data);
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

  return (
    <div>
      <MetricasPanel />

      <div className="panel">
        <div className="panel-title">
          <span>Operaciones</span>
        </div>

        <div className="flex gap-2 mb-4 flex-wrap">
          {FILTROS.map((f) => (
            <button
              key={f.valor}
              onClick={() => setFiltro(f.valor)}
              className={`px-3.5 py-1.5 rounded-full text-[13px] border ${
                filtro === f.valor
                  ? 'bg-jbr-teal text-white border-jbr-teal'
                  : 'bg-white text-jbr-text border-jbr-border'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {error && <div className="text-jbr-rejected text-[13px] mb-3">{error}</div>}
        {cargando && <div className="text-jbr-mute text-[13px]">Cargando...</div>}

        {!cargando && operaciones.length === 0 && (
          <div className="text-jbr-mute text-[13px] py-6 text-center">
            No hay operaciones {filtro ? `en estado "${filtro}"` : 'todavía'}.
          </div>
        )}

        {!cargando && operaciones.length > 0 && (
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-jbr-mute uppercase text-[11px]">
                <th className="py-2 pr-3">Cliente</th>
                <th className="py-2 pr-3">Tipo</th>
                <th className="py-2 pr-3">Cotización</th>
                <th className="py-2 pr-3">Inicio</th>
                <th className="py-2 pr-3">Cierre</th>
                <th className="py-2 pr-3">Estado</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {operaciones.map((op) => (
                <tr key={op.id} className="border-t border-jbr-border">
                  <td className="py-2.5 pr-3">{op.cliente?.nombre || '—'}</td>
                  <td className="py-2.5 pr-3 capitalize">{op.tipo}</td>
                  <td className="py-2.5 pr-3">{op.cotizacion?.numero ? `#${op.cotizacion.numero}` : '—'}</td>
                  <td className="py-2.5 pr-3">{op.fecha_inicio}</td>
                  <td className="py-2.5 pr-3">{op.fecha_cierre || '—'}</td>
                  <td className="py-2.5 pr-3">
                    <span className={`badge ${BADGE_POR_ESTADO[op.estado] || ''}`}>{op.estado}</span>
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      onClick={() => onVerDetalle(op.id)}
                      className="px-3 py-1.5 rounded-md border border-jbr-border text-jbr-teal text-[12px] hover:bg-jbr-bg"
                    >
                      Ver ficha
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
