import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import Toast from '../components/Toast.jsx';

const PROVEEDOR_VACIO = {
  nombre: '',
  contacto: '',
  pais: '',
  notas: '',
};

export default function Proveedores() {
  const { token } = useAuth();
  const [proveedores, setProveedores] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [buscar, setBuscar] = useState('');
  const [toast, setToast] = useState({ mensaje: '', tipo: 'ok' });

  // null = formulario cerrado, 'nuevo' = creando, o el id del proveedor en edición
  const [modoFormulario, setModoFormulario] = useState(null);
  const [form, setForm] = useState(PROVEEDOR_VACIO);
  const [guardando, setGuardando] = useState(false);

  function cargar() {
    setCargando(true);
    api
      .listarProveedores(token)
      .then(setProveedores)
      .catch((err) => setToast({ mensaje: err.message, tipo: 'error' }))
      .finally(() => setCargando(false));
  }

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const texto = buscar.trim().toLowerCase();
  const filtrados = proveedores.filter((p) => !texto || (p.nombre || '').toLowerCase().includes(texto));

  function abrirNuevo() {
    setForm(PROVEEDOR_VACIO);
    setModoFormulario('nuevo');
    setToast({ mensaje: '', tipo: 'ok' });
  }

  function abrirEdicion(proveedor) {
    setForm({
      nombre: proveedor.nombre || '',
      contacto: proveedor.contacto || '',
      pais: proveedor.pais || '',
      notas: proveedor.notas || '',
    });
    setModoFormulario(proveedor.id);
    setToast({ mensaje: '', tipo: 'ok' });
  }

  function cerrarFormulario() {
    setModoFormulario(null);
    setForm(PROVEEDOR_VACIO);
  }

  function actualizarCampo(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  async function guardar() {
    if (!form.nombre.trim()) {
      setToast({ mensaje: 'El nombre es obligatorio.', tipo: 'error' });
      return;
    }
    if (!form.contacto.trim()) {
      setToast({ mensaje: 'El contacto es obligatorio.', tipo: 'error' });
      return;
    }

    setGuardando(true);
    try {
      if (modoFormulario === 'nuevo') {
        await api.crearProveedor(token, form);
        setToast({ mensaje: 'Proveedor creado correctamente.', tipo: 'ok' });
      } else {
        await api.actualizarProveedor(token, modoFormulario, form);
        setToast({ mensaje: 'Proveedor actualizado correctamente.', tipo: 'ok' });
      }
      cerrarFormulario();
      cargar();
    } catch (err) {
      setToast({ mensaje: err.message, tipo: 'error' });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div>
      <div className="panel">
        <div className="panel-title">
          <span>Proveedores</span>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <input
            type="text"
            placeholder="Buscar por nombre..."
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            className="border border-jbr-border rounded-md px-3 py-1.5 text-[13px] min-w-[240px]"
          />
          <button
            onClick={abrirNuevo}
            className="ml-auto px-3.5 py-1.5 rounded-md bg-jbr-teal text-white text-[13px] font-semibold"
          >
            + Nuevo proveedor
          </button>
        </div>

        {cargando && <div className="text-jbr-mute text-[13px]">Cargando...</div>}

        {!cargando && filtrados.length === 0 && (
          <div className="text-jbr-mute text-[13px] py-6 text-center">
            No hay proveedores {texto ? `que coincidan con "${buscar}"` : 'registrados todavía'}.
          </div>
        )}

        {!cargando && filtrados.length > 0 && (
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-jbr-mute uppercase text-[11px]">
                <th className="py-2 pr-3">Nombre</th>
                <th className="py-2 pr-3">Contacto</th>
                <th className="py-2 pr-3">País</th>
                <th className="py-2 pr-3">Notas</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((p) => (
                <tr key={p.id} className="border-t border-jbr-border">
                  <td className="py-2.5 pr-3">{p.nombre}</td>
                  <td className="py-2.5 pr-3">{p.contacto || '—'}</td>
                  <td className="py-2.5 pr-3">{p.pais || '—'}</td>
                  <td className="py-2.5 pr-3 max-w-[220px] truncate text-jbr-mute" title={p.notas || ''}>
                    {p.notas || '—'}
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      onClick={() => abrirEdicion(p)}
                      className="px-3 py-1.5 rounded-md border border-jbr-border text-jbr-teal text-[12px] hover:bg-jbr-bg"
                    >
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modoFormulario && (
        <div className="panel">
          <div className="panel-title">
            <span>{modoFormulario === 'nuevo' ? 'Nuevo proveedor' : 'Editar proveedor'}</span>
          </div>

          <div className="field-row">
            <div className="field">
              <label>Nombre</label>
              <input type="text" value={form.nombre} onChange={(e) => actualizarCampo('nombre', e.target.value)} />
            </div>
            <div className="field">
              <label>Contacto</label>
              <input type="text" value={form.contacto} onChange={(e) => actualizarCampo('contacto', e.target.value)} placeholder="Persona de contacto / teléfono / email" />
            </div>
          </div>

          <div className="field mb-3">
            <label>País</label>
            <input type="text" value={form.pais} onChange={(e) => actualizarCampo('pais', e.target.value)} />
          </div>

          <div className="field mb-4">
            <label>Notas</label>
            <textarea rows={3} value={form.notas} onChange={(e) => actualizarCampo('notas', e.target.value)} />
          </div>

          <div className="flex gap-2">
            <button
              onClick={guardar}
              disabled={guardando}
              className="px-4 py-2 rounded-md bg-jbr-teal text-white text-[13px] font-semibold disabled:opacity-50"
            >
              {guardando ? 'Guardando...' : modoFormulario === 'nuevo' ? 'Crear proveedor' : 'Guardar cambios'}
            </button>
            <button
              onClick={cerrarFormulario}
              className="px-4 py-2 rounded-md border border-jbr-border text-jbr-text text-[13px]"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <Toast mensaje={toast.mensaje} tipo={toast.tipo} />
    </div>
  );
}