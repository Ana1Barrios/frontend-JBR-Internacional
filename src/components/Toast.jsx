export default function Toast({ mensaje, tipo = 'ok' }) {
  if (!mensaje) return null;

  const estilos =
    tipo === 'info'
      ? 'bg-[#eaf1f6] text-jbr-teal border-[#cfe0ea]'
      : tipo === 'error'
      ? 'bg-jbr-rejected-bg text-jbr-rejected border-[#f0c6c6]'
      : 'bg-jbr-ok-bg text-[#1d5c3c] border-[#bfe3cd]';

  return <div className={`mt-3.5 px-3.5 py-2.5 rounded-md text-[13px] border ${estilos}`}>{mensaje}</div>;
}
