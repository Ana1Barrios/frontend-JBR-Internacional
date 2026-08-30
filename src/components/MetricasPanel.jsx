import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

const NOMBRES_MES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function formatoUsd(n) {
  return new Intl.NumberFormat('es-PY', { style: 'currency', currency: 'USD' }).format(n || 0);
}

export default function MetricasPanel() {
  const { token } = useAuth();
  const [abierto, setAbierto] = useState(false);
  const [metricas, setMetricas] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [anioSeleccionado, setAnioSeleccionado] = useState(new Date().getFullYear());

  useEffect(() => {
    if (!abierto || metricas) return; // carga perezosa: solo al abrir, y una vez

    setCargando(true);
    setError('');
    api
      .obtenerDashboard(token)
      .then(setMetricas)
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, [abierto, metricas, token]);

  // Años disponibles: los que tengan datos + el año actual siempre presente,
  // aunque todavía no haya operaciones entregadas en él.
  const aniosDisponibles = useMemo(() => {
    const anioActual = new Date().getFullYear();
    const anios = new Set([anioActual]);
    (metricas?.ganancias_por_mes || []).forEach((m) => anios.add(m.anio));
    return Array.from(anios).sort((a, b) => b - a); // más reciente primero
  }, [metricas]);

  const mesesDelAnio = useMemo(() => {
    if (!metricas) return [];
    return metricas.ganancias_por_mes
      .filter((m) => m.anio === anioSeleccionado)
      .sort((a, b) => a.mes - b.mes);
  }, [metricas, anioSeleccionado]);

  const totalDelAnio = useMemo(
    () => mesesDelAnio.reduce((acc, m) => acc + Number(m.total_utilidad || 0), 0),
    [mesesDelAnio]
  );

  return (
    <div className="panel">
      <button
        onClick={() => setAbierto((v) => !v)}
        className="w-full flex items-center justify-between text-left"
      >
        <span className="panel-title mb-0">
          <span>Métricas</span>
        </span>
        <span className="text-jbr-mute text-[13px]">{abierto ? '▲ Ocultar' : '▼ Ver métricas'}</span>
      </button>

      {abierto && (
        <div className="mt-4">
          {cargando && <div className="text-jbr-mute text-[13px]">Cargando métricas...</div>}
          {error && <div className="text-jbr-rejected text-[13px]">{error}</div>}

          {metricas && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
                <div className="border border-jbr-border rounded-md p-3.5">
                  <div className="text-[11px] uppercase text-jbr-mute mb-1">Ganancia acumulada</div>
                  <div className="text-[18px] font-semibold text-jbr-ok">
                    {formatoUsd(metricas.ganancia_total_acumulada)}
                  </div>
                </div>
                <div className="border border-jbr-border rounded-md p-3.5">
                  <div className="text-[11px] uppercase text-jbr-mute mb-1">Operaciones totales</div>
                  <div className="text-[18px] font-semibold text-jbr-teal">{metricas.operaciones.total}</div>
                </div>
                <div className="border border-jbr-border rounded-md p-3.5">
                  <div className="text-[11px] uppercase text-jbr-mute mb-1">Entregadas</div>
                  <div className="text-[18px] font-semibold text-jbr-ok">{metricas.operaciones.entregado}</div>
                </div>
                <div className="border border-jbr-border rounded-md p-3.5">
                  <div className="text-[11px] uppercase text-jbr-mute mb-1">Mercadería movida</div>
                  <div className="text-[18px] font-semibold text-jbr-teal">{metricas.mercaderia_movida} u.</div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
                <div className="flex items-center justify-between border border-jbr-border rounded-md px-3 py-2">
                  <span className="text-[12px] text-jbr-mute">En fábrica</span>
                  <span className="badge badge-en-fabrica">{metricas.operaciones.en_fabrica}</span>
                </div>
                <div className="flex items-center justify-between border border-jbr-border rounded-md px-3 py-2">
                  <span className="text-[12px] text-jbr-mute">En tránsito</span>
                  <span className="badge badge-en-transito">{metricas.operaciones.en_transito}</span>
                </div>
                <div className="flex items-center justify-between border border-jbr-border rounded-md px-3 py-2">
                  <span className="text-[12px] text-jbr-mute">En aduana</span>
                  <span className="badge badge-en-aduana">{metricas.operaciones.en_aduana}</span>
                </div>
                <div className="flex items-center justify-between border border-jbr-border rounded-md px-3 py-2">
                  <span className="text-[12px] text-jbr-mute">Entregado</span>
                  <span className="badge badge-entregado">{metricas.operaciones.entregado}</span>
                </div>
              </div>

              <div className="flex items-center justify-between mb-2">
                <div className="text-[11px] uppercase text-jbr-mute">Ganancias por mes</div>
                <div className="flex gap-1.5">
                  {aniosDisponibles.map((anio) => (
                    <button
                      key={anio}
                      onClick={() => setAnioSeleccionado(anio)}
                      className={`px-3 py-1 rounded-full text-[12px] border ${
                        anioSeleccionado === anio
                          ? 'bg-jbr-teal text-white border-jbr-teal'
                          : 'bg-white text-jbr-text border-jbr-border'
                      }`}
                    >
                      {anio}
                    </button>
                  ))}
                </div>
              </div>

              {mesesDelAnio.length === 0 ? (
                <div className="text-jbr-mute text-[13px] mb-4">
                  No hay operaciones entregadas con ganancia registrada en {anioSeleccionado}.
                </div>
              ) : (
                <table className="w-full text-[13px] mb-2">
                  <thead>
                    <tr className="text-left text-jbr-mute uppercase text-[11px]">
                      <th className="py-2 pr-3">Mes</th>
                      <th className="py-2 pr-3">Utilidad</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mesesDelAnio.map((m) => (
                      <tr key={`${m.anio}-${m.mes}`} className="border-t border-jbr-border">
                        <td className="py-2 pr-3">{NOMBRES_MES[m.mes - 1]}</td>
                        <td className="py-2 pr-3 font-semibold text-jbr-ok">{formatoUsd(m.total_utilidad)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <div className="flex items-center justify-between border-t-2 border-jbr-teal pt-3 mt-1">
                <span className="text-[13px] font-semibold text-jbr-text">Ganancia total {anioSeleccionado}</span>
                <span className="text-[16px] font-bold text-jbr-ok">{formatoUsd(totalDelAnio)}</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}