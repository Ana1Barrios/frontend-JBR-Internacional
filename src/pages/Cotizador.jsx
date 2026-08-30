import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { calcularTotales } from '../utils/calculos.js';
import { formatoUSD, fechaHoy } from '../utils/formato.js';
import ComboBox from '../components/ComboBox.jsx';
import Toast from '../components/Toast.jsx';

const RUBROS_SUGERIDOS = [
  'Flete internacional',
  'Despacho aduanero',
  'Comisión bancaria',
  'Seguro',
  'Control de calidad',
  'Servicio técnico',
  'Flete local',
  'Gastos administrativos',
];

const COSTOS_INICIALES = () => [
  { tipo_costo: 'Flete internacional', monto: '' },
  { tipo_costo: 'Despacho aduanero', monto: '' },
];

// Evita que se tipeen negativos en campos de costo/monto. Deja pasar
// vacío (para poder borrar y volver a escribir) y cualquier número >= 0.
function esPositivoOVacio(valor) {
  return valor === '' || Number(valor) >= 0;
}

export default function Cotizador({ onGuardada, irAlHistorial, idParaEditar, alTerminarDeCargar }) {
  const { token } = useAuth();

  const [cliente, setCliente] = useState(null);
  const [clienteTelefono, setClienteTelefono] = useState('');
  const [clienteEmail, setClienteEmail] = useState('');

  const [producto, setProducto] = useState(null);
  const [productoPartida, setProductoPartida] = useState(''); // solo aplica si producto es nuevo
  const [nombrePdf, setNombrePdf] = useState(''); // nombre a mostrar en el PDF, editable

  const [proveedor, setProveedor] = useState(null); // dato de la COTIZACIÓN, no del producto
  const [proveedorContacto, setProveedorContacto] = useState(''); // solo aplica si proveedor es nuevo

  const [fecha, setFecha] = useState(fechaHoy());
  const [cantidad, setCantidad] = useState('');
  const [costoUnitario, setCostoUnitario] = useState('');
  const [costoDetalle, setCostoDetalle] = useState(COSTOS_INICIALES());

  const [margenSel, setMargenSel] = useState(30);
  const [margenLibre, setMargenLibre] = useState('');
  const margenEsLibre = margenSel === 'libre';

  const [incluye, setIncluye] = useState('');
  const [noIncluye, setNoIncluye] = useState('');
  const [formaPago, setFormaPago] = useState('');
  const [comentario, setComentario] = useState('');

  const [cotizacionGuardadaId, setCotizacionGuardadaId] = useState(null);
  const [toast, setToast] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [resetCount, setResetCount] = useState(0);

  // Hidrata teléfono/email al elegir cliente existente; los deja editables siempre
  useEffect(() => {
    if (cliente && !cliente.nuevo) {
      setClienteTelefono(cliente.telefono || '');
      setClienteEmail(cliente.correo_electronico || '');
    } else if (!cliente) {
      setClienteTelefono('');
      setClienteEmail('');
    }
  }, [cliente]);

  // La partida arancelaria solo tiene sentido si el producto es nuevo
  useEffect(() => {
    if (!producto?.nuevo) setProductoPartida('');
  }, [producto]);

  // El contacto del proveedor solo tiene sentido si el proveedor es nuevo
  useEffect(() => {
    if (!proveedor?.nuevo) setProveedorContacto('');
  }, [proveedor]);

  function seleccionarProducto(item) {
    setProducto(item);
    setNombrePdf(item?.nombre || ''); // default = nombre guardado; el usuario lo puede editar después
  }

  // ---------------------------------------------------------------
  // Cargar una cotización pendiente para editarla (viene del Historial)
  // ---------------------------------------------------------------
  useEffect(() => {
    if (!idParaEditar) return;
    let cancelado = false;

    (async () => {
      try {
        const data = await api.obtenerCotizacion(token, idParaEditar);
        if (cancelado) return;

        setCliente(data.cliente ? { ...data.cliente, nuevo: false } : null);
        setClienteTelefono(data.cliente?.telefono || '');
        setClienteEmail(data.cliente?.correo_electronico || '');

        setProducto(data.producto ? { ...data.producto, nuevo: false } : null);
        setProductoPartida('');
        setNombrePdf(data.nombre_producto_pdf || data.producto?.nombre || '');

        setProveedor(data.proveedor ? { ...data.proveedor, nuevo: false } : null);
        setProveedorContacto('');

        setFecha(data.fecha || fechaHoy());
        setCantidad(String(data.cantidad ?? ''));
        setCostoUnitario(String(data.costo_unitario ?? ''));
        setCostoDetalle(
          (data.costo_detalle || []).map((c) => ({ tipo_costo: c.tipo_costo, monto: String(c.monto) }))
        );

        const margenRedondeado = Math.round(Number(data.margen_pct));
        const esMargenFijo =
          [10, 20, 30].includes(margenRedondeado) &&
          Math.abs(Number(data.margen_pct) - margenRedondeado) < 0.01;
        if (esMargenFijo) {
          setMargenSel(margenRedondeado);
          setMargenLibre('');
        } else {
          setMargenSel('libre');
          setMargenLibre(String(data.utilidad ?? ''));
        }

        setIncluye(data.incluye || '');
        setNoIncluye(data.no_incluye || '');
        setFormaPago(data.forma_pago || '');
        setComentario(data.comentario || '');

        setCotizacionGuardadaId(data.id);
        setResetCount((n) => n + 1); // fuerza que los combobox se remonten ya con estos valores
        setToast({ tipo: 'info', mensaje: `Editando la cotización #${data.numero}. "Guardar cambios" actualiza esta misma cotización.` });
      } catch (err) {
        setToast({ tipo: 'error', mensaje: 'No se pudo cargar la cotización: ' + err.message });
      } finally {
        alTerminarDeCargar?.();
      }
    })();

    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idParaEditar]);

  const totales = calcularTotales({
    cantidad,
    costoUnitario,
    costoDetalle,
    margenPct: margenEsLibre ? undefined : margenSel,
    montoLibre: margenEsLibre ? margenLibre : undefined,
  });

  function actualizarCosto(i, campo, valor) {
    if (campo === 'monto' && !esPositivoOVacio(valor)) return;
    setCostoDetalle((prev) => prev.map((c, idx) => (idx === i ? { ...c, [campo]: valor } : c)));
  }

  function agregarCosto() {
    setCostoDetalle((prev) => [...prev, { tipo_costo: '', monto: '' }]);
  }

  function quitarCosto(i) {
    setCostoDetalle((prev) => prev.filter((_, idx) => idx !== i));
  }

  function limpiarFormulario() {
    setCliente(null);
    setClienteTelefono('');
    setClienteEmail('');
    setProducto(null);
    setProductoPartida('');
    setNombrePdf('');
    setProveedor(null);
    setProveedorContacto('');
    setFecha(fechaHoy());
    setCantidad('');
    setCostoUnitario('');
    setCostoDetalle(COSTOS_INICIALES());
    setMargenSel(30);
    setMargenLibre('');
    setIncluye('');
    setNoIncluye('');
    setFormaPago('');
    setComentario('');
    setCotizacionGuardadaId(null);
    setToast(null);
    setResetCount((n) => n + 1);
  }

  function validar() {
    if (!cliente) return 'Elegí un cliente existente o escribí uno nuevo.';
    if (!producto) return 'Elegí un producto existente o escribí uno nuevo.';
    if (producto.nuevo && !productoPartida.trim()) return 'El producto es nuevo: falta la partida arancelaria.';
    if (!proveedor) return 'Elegí un proveedor existente o escribí uno nuevo.';
    if (proveedor.nuevo && !proveedorContacto.trim()) return 'El proveedor es nuevo: falta la persona de contacto.';
    if (!cantidad || !costoUnitario) return 'Cantidad y costo unitario son obligatorios.';
    return null;
  }

  async function guardar() {
    const errorValidacion = validar();
    if (errorValidacion) {
      setToast({ tipo: 'error', mensaje: errorValidacion });
      return;
    }

    setGuardando(true);
    setToast(null);
    try {
      // 1) Cliente
      let clienteId = cliente.id;
      if (cliente.nuevo) {
        const nuevoCliente = await api.crearCliente(token, {
          nombre: cliente.nombre,
          telefono: clienteTelefono || null,
          correo_electronico: clienteEmail || null,
        });
        clienteId = nuevoCliente.id;
      } else {
        // Cliente existente: el teléfono/email pueden haberse editado en
        // el formulario — se actualizan también en el catálogo de clientes.
        await api.actualizarCliente(token, clienteId, {
          telefono: clienteTelefono || null,
          correo_electronico: clienteEmail || null,
        });
      }

      // 2) Proveedor (ahora es un dato de la cotización, no del producto)
      let proveedorId = proveedor.id;
      if (proveedor.nuevo) {
        const nuevoProveedor = await api.crearProveedor(token, {
          nombre: proveedor.nombre,
          contacto: proveedorContacto.trim(),
        });
        proveedorId = nuevoProveedor.id;
      }

      // 3) Producto (ya no lleva proveedor_id — puede repetirse nombre con
      // distinta partida arancelaria, son productos distintos)
      let productoId = producto.id;
      if (producto.nuevo) {
        const nuevoProducto = await api.crearProducto(token, {
          nombre: producto.nombre,
          partida_arancelaria: productoPartida.trim(),
        });
        productoId = nuevoProducto.id;
      }

      const payload = {
        producto_id: productoId,
        cliente_id: clienteId,
        proveedor_id: proveedorId,
        cantidad: Number(cantidad),
        costo_unitario: Number(costoUnitario),
        fecha,
        margen_pct: totales.margenPctEfectivo,
        costo_detalle: costoDetalle
          .filter((c) => c.tipo_costo && c.monto !== '')
          .map((c) => ({ tipo_costo: c.tipo_costo, monto: Number(c.monto) })),
        incluye,
        no_incluye: noIncluye,
        forma_pago: formaPago,
        comentario: comentario || null,
        nombre_producto_pdf: nombrePdf || null,
      };

      // 4) Cotización: si ya tiene id (fue guardada antes o se está editando
      // desde el Historial), se actualiza (PUT); si no, se crea (POST).
      if (cotizacionGuardadaId) {
        const actualizada = await api.actualizarCotizacion(token, cotizacionGuardadaId, payload);
        setToast({ tipo: 'ok', mensaje: `✅ Cotización #${actualizada.numero} actualizada.` });
      } else {
        const creada = await api.crearCotizacion(token, payload);
        setCotizacionGuardadaId(creada.id);
        setToast({ tipo: 'ok', mensaje: `✅ Cotización #${creada.numero} guardada como "pendiente".` });
      }
      onGuardada?.();
    } catch (err) {
      setToast({ tipo: 'error', mensaje: err.message });
    } finally {
      setGuardando(false);
    }
  }

  async function exportarPdf() {
    if (!cotizacionGuardadaId) {
      setToast({ tipo: 'error', mensaje: 'Primero guardá la cotización.' });
      return;
    }
    try {
      await api.abrirPdf(token, cotizacionGuardadaId);
    } catch (err) {
      setToast({ tipo: 'error', mensaje: err.message });
    }
  }

  return (
    <div>
      <div className="grid grid-cols-[1.6fr_1fr] gap-5 items-start">
        {/* Columna izquierda: formulario */}
        <div>
          <div className="panel">
            <h2 className="panel-title">
              <span>Datos generales</span>
              <button type="button" onClick={limpiarFormulario} className="normal-case font-normal text-jbr-teal underline">
                Limpiar campos
              </button>
            </h2>

            <div className="field-row">
              <ComboBox
                key={`cliente-${resetCount}`}
                label="Cliente"
                placeholder="Buscar cliente por nombre..."
                entidad="cliente"
                allowCreate
                selected={cliente}
                onSelect={setCliente}
                search={(texto) => api.buscarClientes(token, texto)}
              />
              <ComboBox
                key={`producto-${resetCount}`}
                label="Producto"
                placeholder="Buscar producto por nombre..."
                entidad="producto"
                allowCreate
                permitirDuplicados
                selected={producto}
                onSelect={seleccionarProducto}
                search={(texto) => api.buscarProductos(token, texto)}
                renderMeta={(op) => (op.partida_arancelaria ? `Partida: ${op.partida_arancelaria}` : null)}
              />
            </div>

            <div className="field-row">
              <div className="field">
                <label>Teléfono del cliente</label>
                <input type="text" value={clienteTelefono} onChange={(e) => setClienteTelefono(e.target.value)} placeholder="0981 234 567" />
              </div>
              <div className="field">
                <label>Correo electrónico del cliente</label>
                <input type="email" value={clienteEmail} onChange={(e) => setClienteEmail(e.target.value)} placeholder="cliente@correo.com" />
              </div>
            </div>

            <div className="field-row">
              <ComboBox
                key={`proveedor-${resetCount}`}
                label="Proveedor de esta cotización"
                placeholder="Buscar proveedor por nombre..."
                entidad="proveedor"
                allowCreate
                selected={proveedor}
                onSelect={setProveedor}
                search={(texto) => api.buscarProveedores(token, texto)}
              />
              <div className="field">
                <label>Nombre del producto en el PDF</label>
                <input
                  type="text"
                  value={nombrePdf}
                  onChange={(e) => setNombrePdf(e.target.value)}
                  placeholder="(default: nombre del producto)"
                />
              </div>
            </div>

            {(producto?.nuevo || proveedor?.nuevo) && (
              <div className="border border-dashed border-jbr-border rounded-md p-3 mb-3 bg-[#fafbfc]">
                {producto?.nuevo && (
                  <div className="field-row mb-0">
                    <div className="field">
                      <label>Partida arancelaria del producto nuevo</label>
                      <input
                        type="text"
                        value={productoPartida}
                        onChange={(e) => setProductoPartida(e.target.value)}
                        placeholder="0000.00.00"
                      />
                    </div>
                    <div />
                  </div>
                )}
                {proveedor?.nuevo && (
                  <div className="field-row mt-3 mb-0">
                    <div className="field">
                      <label>Contacto del proveedor nuevo</label>
                      <input
                        type="text"
                        value={proveedorContacto}
                        onChange={(e) => setProveedorContacto(e.target.value)}
                        placeholder="Persona de contacto"
                      />
                    </div>
                    <div />
                  </div>
                )}
              </div>
            )}

            <div className="field-row">
              <div className="field">
                <label>Fecha de cotización</label>
                <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
              </div>
              <div />
            </div>

            <div className="field-row">
              <div className="field">
                <label>Cantidad</label>
                <input
                  type="number"
                  min="0"
                  value={cantidad}
                  onChange={(e) => esPositivoOVacio(e.target.value) && setCantidad(e.target.value)}
                  placeholder="0"
                />
              </div>
              <div className="field">
                <label>Costo unitario (USD)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={costoUnitario}
                  onChange={(e) => esPositivoOVacio(e.target.value) && setCostoUnitario(e.target.value)}
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>

          <div className="panel">
            <h2 className="panel-title">
              <span>Desglose de costos</span>
              <span className="normal-case font-normal">Mercadería: {formatoUSD(totales.costoMercaderia)}</span>
            </h2>

            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr>
                  <th className="text-left text-[11px] uppercase text-jbr-mute border-b border-jbr-border pb-1.5">Rubro</th>
                  <th className="text-left text-[11px] uppercase text-jbr-mute border-b border-jbr-border pb-1.5 w-32">Monto (USD)</th>
                  <th className="w-8 border-b border-jbr-border"></th>
                </tr>
              </thead>
              <tbody>
                {costoDetalle.map((c, i) => (
                  <tr key={i}>
                    <td className="py-1.5 pr-1">
                      <input
                        list="rubros-sugeridos"
                        value={c.tipo_costo}
                        onChange={(e) => actualizarCosto(i, 'tipo_costo', e.target.value)}
                        placeholder="Escribí o elegí un rubro..."
                        className="w-full border border-jbr-border rounded px-2 py-1.5 text-[13px]"
                      />
                    </td>
                    <td className="py-1.5 pr-1">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={c.monto}
                        onChange={(e) => actualizarCosto(i, 'monto', e.target.value)}
                        className="w-full border border-jbr-border rounded px-2 py-1.5 text-[13px]"
                      />
                    </td>
                    <td className="text-center">
                      <button type="button" onClick={() => quitarCosto(i)} className="text-jbr-rejected text-[15px]">
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <datalist id="rubros-sugeridos">
              {RUBROS_SUGERIDOS.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>

            <button type="button" onClick={agregarCosto} className="mt-2.5 border border-dashed border-jbr-teal-light text-jbr-teal px-3 py-1.5 rounded text-xs">
              + Agregar rubro
            </button>
          </div>

          <div className="panel">
            <h2 className="panel-title">Condiciones de la cotización</h2>
            <div className="field mb-3">
              <label>Incluye</label>
              <textarea rows={2} value={incluye} onChange={(e) => setIncluye(e.target.value)} />
            </div>
            <div className="field mb-3">
              <label>No incluye</label>
              <textarea rows={2} value={noIncluye} onChange={(e) => setNoIncluye(e.target.value)} />
            </div>
            <div className="field">
              <label>Forma de pago</label>
              <textarea rows={2} value={formaPago} onChange={(e) => setFormaPago(e.target.value)} />
            </div>
            <div className="field">
              <label>Comentario (uso interno — no aparece en el PDF)</label>
              <textarea rows={2} value={comentario} onChange={(e) => setComentario(e.target.value)} />
            </div>
          </div>
        </div>

        {/* Columna derecha: margen y totales */}
        <div>
          <div className="panel">
            <h2 className="panel-title">Margen de ganancia</h2>
            <div className="flex gap-2 flex-wrap mb-3">
              {[10, 20, 30].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMargenSel(m)}
                  className={`flex-1 min-w-[60px] py-2 px-1.5 border rounded-md text-[13px] ${
                    margenSel === m ? 'bg-jbr-teal text-white border-jbr-teal' : 'bg-white border-jbr-border'
                  }`}
                >
                  {m}%
                </button>
              ))}
              <button
                type="button"
                onClick={() => setMargenSel('libre')}
                className={`flex-1 min-w-[60px] py-2 px-1.5 border rounded-md text-[13px] ${
                  margenEsLibre ? 'bg-jbr-teal text-white border-jbr-teal' : 'bg-white border-jbr-border'
                }`}
              >
                Otro
              </button>
            </div>
            {margenEsLibre && (
              <div className="field">
                <label>Ganancia deseada (USD)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={margenLibre}
                  onChange={(e) => esPositivoOVacio(e.target.value) && setMargenLibre(e.target.value)}
                  autoFocus
                />
                <div className="text-[11px] text-jbr-mute mt-1">
                  Equivale a un {totales.margenPctEfectivo.toFixed(1)}% de margen sobre el costo total.
                </div>
              </div>
            )}
          </div>

          <div className="panel">
            <h2 className="panel-title">Totales</h2>
            <div className="flex flex-col gap-2.5">
              <div className="flex justify-between text-[13px] text-jbr-mute">
                <span>Costo mercadería</span>
                <span>{formatoUSD(totales.costoMercaderia)}</span>
              </div>
              <div className="flex justify-between text-[13px] text-jbr-mute">
                <span>Costo total</span>
                <span>{formatoUSD(totales.costoTotal)}</span>
              </div>
              <div className="flex justify-between text-jbr-ok font-semibold text-[13px]">
                <span>Utilidad</span>
                <span>{formatoUSD(totales.utilidad)}</span>
              </div>
              <div className="flex justify-between text-2xl text-jbr-teal font-bold border-t border-jbr-border pt-2.5 mt-1">
                <span>Precio venta</span>
                <span>{formatoUSD(totales.precioVenta)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={guardar}
              disabled={guardando}
              className="bg-jbr-teal text-white text-sm font-medium py-2.5 rounded-md disabled:opacity-60"
            >
              {guardando ? 'Guardando...' : cotizacionGuardadaId ? 'Guardar cambios' : 'Guardar (pendiente)'}
            </button>
            <button
              type="button"
              onClick={exportarPdf}
              className="bg-white border border-jbr-border text-jbr-text text-sm font-medium py-2.5 rounded-md"
            >
              Exportar PDF
            </button>
            {cotizacionGuardadaId && (
              <button type="button" onClick={irAlHistorial} className="text-[12px] text-jbr-teal underline mt-1">
                Ver en el historial →
              </button>
            )}
          </div>

          <Toast mensaje={toast?.mensaje} tipo={toast?.tipo} />
        </div>
      </div>
    </div>
  );
}
