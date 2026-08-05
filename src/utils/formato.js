export function formatoUSD(n) {
  const numero = Number(n) || 0;
  return '$ ' + numero.toLocaleString('es-PY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fechaHoy() {
  return new Date().toISOString().slice(0, 10);
}
