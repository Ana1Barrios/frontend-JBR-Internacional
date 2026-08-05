// Mismas fórmulas que src/utils/calculos.js del backend (jbr-api).
// Esto es solo para mostrar un preview en vivo mientras se carga el
// formulario. El backend SIEMPRE recalcula todo al guardar — el
// frontend nunca manda totales, solo los insumos (cantidad, costo
// unitario, costo_detalle, margen_pct).

function redondear(n) {
  return Math.round(n * 100) / 100;
}

export function calcularTotales({ cantidad, costoUnitario, costoDetalle, margenPct, montoLibre }) {
  const costoMercaderia = redondear(Number(cantidad) * Number(costoUnitario));

  const sumaCostos = (costoDetalle || []).reduce((acc, item) => acc + (Number(item.monto) || 0), 0);

  const costoTotal = redondear(costoMercaderia + sumaCostos);

  let precioVenta, utilidad, margenPctEfectivo;

  if (montoLibre !== undefined && montoLibre !== null) {
    // Margen libre: el usuario define la GANANCIA en USD directamente,
    // y el sistema calcula a qué porcentaje equivale (no al revés).
    utilidad = redondear(Number(montoLibre) || 0);
    precioVenta = redondear(costoTotal + utilidad);
    margenPctEfectivo = costoTotal > 0 ? (utilidad / costoTotal) * 100 : 0;
  } else {
    margenPctEfectivo = Number(margenPct) || 0;
    precioVenta = redondear(costoTotal + (margenPctEfectivo / 100) * costoTotal);
    utilidad = redondear(precioVenta - costoTotal);
  }

  return { costoMercaderia, costoTotal, precioVenta, utilidad, margenPctEfectivo };
}
