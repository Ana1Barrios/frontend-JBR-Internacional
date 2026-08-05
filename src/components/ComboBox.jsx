import { useEffect, useRef, useState } from 'react';

/**
 * Combobox genérico "buscar o crear" — mismo patrón para Cliente, Producto y Proveedor.
 *
 * - Escribís, dispara `search(texto)` con debounce (350ms) contra el backend.
 * - Si hay coincidencias, se listan.
 * - Si `allowCreate` está activo y no hay coincidencia exacta, aparece
 *   "+ Crear ... como nuevo {entidad}".
 * - Al seleccionar (existente o nuevo), se llama a `onSelect(item)`.
 *   `item.nuevo === true` cuando es alta rápida; en ese caso `item.id` es null.
 * - `renderMeta(item)`: opcional, devuelve el texto secundario que se muestra
 *   debajo de cada opción (por defecto tel/correo si el item los tiene).
 * - `permitirDuplicados`: si es true, el "+ Crear nuevo" se muestra igual
 *   aunque ya exista una opción con el mismo nombre (caso: productos con el
 *   mismo nombre pero distinta partida arancelaria).
 */
export default function ComboBox({
  label,
  placeholder,
  entidad,
  search,
  allowCreate = false,
  permitirDuplicados = false,
  renderMeta,
  selected,
  onSelect,
}) {
  const [texto, setTexto] = useState(selected?.nombre || '');
  const [opciones, setOpciones] = useState([]);
  const [abierto, setAbierto] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState('');
  const wrapRef = useRef(null);
  const debounceRef = useRef(null);

  // Nota: a propósito NO hay un useEffect sincronizando `texto` con `selected`
  // en cada cambio — eso pisaba lo que el usuario estaba tipeando apenas
  // tocaba una letra. `texto` se actualiza explícitamente en elegir()/
  // crearNuevo()/cambiar(), que son los únicos momentos en que debe cambiar
  // por fuera de lo que el usuario tipea. Para resetear el campo desde
  // afuera (ej. "Limpiar campos"), el padre usa la prop `key` para remontar.

  useEffect(() => {
    function clickAfuera(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setAbierto(false);
    }
    document.addEventListener('click', clickAfuera);
    return () => document.removeEventListener('click', clickAfuera);
  }, []);

  async function ejecutarBusqueda(query) {
    setBuscando(true);
    setErrorBusqueda('');
    try {
      const resultados = await search(query);
      setOpciones(resultados || []);
    } catch (err) {
      setOpciones([]);
      setErrorBusqueda(err.message || 'Error al buscar');
    } finally {
      setBuscando(false);
    }
  }

  function handleInput(e) {
    const val = e.target.value;
    setTexto(val);
    if (selected) onSelect(null); // al tipear se pierde la selección previa
    setAbierto(true);

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => ejecutarBusqueda(val), 350);
  }

  function handleFocus() {
    setAbierto(true);
    if (opciones.length === 0 && !texto) ejecutarBusqueda('');
  }

  function elegir(item) {
    onSelect({ ...item, nuevo: false });
    setTexto(item.nombre);
    setAbierto(false);
  }

  function crearNuevo() {
    onSelect({ id: null, nombre: texto.trim(), nuevo: true });
    setAbierto(false);
  }

  function cambiar() {
    onSelect(null);
    setTexto('');
  }

  function metaDe(op) {
    if (renderMeta) return renderMeta(op);
    if (op.telefono !== undefined || op.correo !== undefined) {
      return `${op.telefono || 'sin teléfono'} · ${op.correo_electronico || op.correo || 'sin correo'}`;
    }
    return null;
  }

  const hayExacto = opciones.some((o) => o.nombre.toLowerCase() === texto.trim().toLowerCase());
  const mostrarCrear = allowCreate && texto.trim() && (permitirDuplicados || !hayExacto);

  return (
    <div className="field relative" ref={wrapRef}>
      <label>{label}</label>
      <div className="relative">
        <input
          type="text"
          placeholder={placeholder}
          value={texto}
          onChange={handleInput}
          onFocus={handleFocus}
          autoComplete="off"
        />
        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] opacity-50">🔍</span>
      </div>

      {abierto && (
        <div className="absolute z-20 top-full mt-1 left-0 right-0 bg-white border border-jbr-border rounded-md shadow-lg max-h-56 overflow-y-auto">
          {buscando && <div className="px-3 py-2 text-[13px] opacity-60">Buscando...</div>}
          {!buscando && errorBusqueda && (
            <div className="px-3 py-2 text-[13px] text-jbr-rejected">
              Error al buscar: {errorBusqueda}
            </div>
          )}
          {!buscando && !errorBusqueda && opciones.length === 0 && (
            <div className="px-3 py-2 text-[13px] opacity-60">Sin resultados</div>
          )}
          {!buscando &&
            opciones.map((op) => (
              <div
                key={op.id}
                className="px-3 py-2.5 text-[13px] cursor-pointer border-b border-[#f0f2f3] last:border-0 hover:bg-[#f2f6f8]"
                onClick={() => elegir(op)}
              >
                {op.nombre}
                {metaDe(op) && <div className="text-jbr-mute text-[11px] mt-0.5">{metaDe(op)}</div>}
              </div>
            ))}
          {!buscando && mostrarCrear && (
            <div
              className="px-3 py-2.5 text-[13px] cursor-pointer text-jbr-teal font-semibold hover:bg-[#f2f6f8]"
              onClick={crearNuevo}
            >
              + Crear "{texto.trim()}" como nuevo {entidad}
            </div>
          )}
        </div>
      )}

      {selected && (
        <div className="inline-flex items-center gap-1.5 mt-1 text-[11px] text-jbr-mute">
          <span className={`px-2 py-0.5 rounded-full font-semibold ${selected.nuevo ? 'bg-jbr-pending-bg text-jbr-pending' : 'bg-jbr-ok-bg text-jbr-ok'}`}>
            {selected.nuevo ? 'Nuevo' : 'Existente'}
          </span>
          {selected.nuevo ? 'se creará al guardar' : selected.nombre}
          <button type="button" className="text-jbr-teal underline" onClick={cambiar}>
            cambiar
          </button>
        </div>
      )}
    </div>
  );
}
