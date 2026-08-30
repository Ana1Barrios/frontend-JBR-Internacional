import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import Toast from '../components/Toast.jsx';

const CLIENTE_VACIO = {
  nombre: '',
  cedula_ruc: '',
  telefono: '',
  correo_electronico: '',
  direccion: '',
  ciudad: '',
  pais: '',
  comentarios: '',
};

export default function Clientes() {
  const { token } = useAuth();
  const [clientes, setClientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [buscar, setBuscar] = useState('');
  const [toast, setToast] = useState({ mensaje: '', tipo: 'ok' });

  // null = formulario cerrado, 'nuevo' = creando, o el id del cliente en edición
  const [modoFormulario, setModoFormulario] = useState(null);
  const [form, setForm] = useState(CLIENTE_VACIO);
  const [guardando, setGuardando] = useState(false);

  function cargar() {
    setCargando(true);
    api
      .listarClientes(token)
      .then(setClientes)
      .catch((err) => setToast({ mensaje: err.message, tipo: 'error' }))
      .finally(() => setCargando(false));
  }

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const texto = buscar.trim().toLowerCase();
  const filtrados = clientes.filter((c) => !texto || (c.nombre || '').toLowerCase().includes(texto));

  function abrirNuevo() {
    setForm(CLIENTE_VACIO);
    setModoFormulario('nuevo');
    setToast({ mensaje: '', tipo: 'ok' });
  }

  function abrirEdicion(cliente) {
    setForm({
      nombre: cliente.nombre || '',
      cedula_ruc: cliente.cedula_ruc || '',
      telefono: cliente.telefono || '',
      correo_electronico: cliente.correo_electronico || '',
      direccion: cliente.direccion || '',
      ciudad: cliente.ciudad || '',
      pais: cliente.pais || '',
      comentarios: cliente.comentarios || '',
    });
    setModoFormulario(cliente.id);
    setToast({ mensaje: '', tipo: 'ok' });
  }

  function cerrarFormulario() {
    setModoFormulario(null);
    setForm(CLIENTE_VACIO);
  }

  function actualizarCampo(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  async function guardar() {
    if (!form.nombre.trim()) {
      setToast({ mensaje: 'El nombre es obligatorio.', tipo: 'error' });
      return;
    }

    setGuardando(true);
    try {
      if (modoFormulario === 'nuevo') {
        await api.crearCliente(token, form);
        setToast({ mensaje: 'Cliente creado correctamente.', tipo: 'ok' });
      } else {
        await api.actualizarCliente(token, modoFormulario, form);
        setToast({ mensaje: 'Cliente actualizado correctamente.', tipo: 'ok' });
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
          <span>Clientes</span>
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
            + Nuevo cliente
          </button>
        </div>

        {cargando && <div className="text-jbr-mute text-[13px]">Cargando...</div>}

        {!cargando && filtrados.length === 0 && (
          <div className="text-jbr-mute text-[13px] py-6 text-center">
            No hay clientes {texto ? `que coincidan con "${buscar}"` : 'registrados todavía'}.
          </div>
        )}

        {!cargando && filtrados.length > 0 && (
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-jbr-mute uppercase text-[11px]">
                <th className="py-2 pr-3">Nombre</th>
                <th className="py-2 pr-3">Cédula/RUC</th>
                <th className="py-2 pr-3">Teléfono</th>
                <th className="py-2 pr-3">Correo</th>
                <th className="py-2 pr-3">Ciudad</th>
                <th className="py-2 pr-3">País</th>
                <th className="py-2 pr-3">Comentarios</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((c) => (
                <tr key={c.id} className="border-t border-jbr-border">
                  <td className="py-2.5 pr-3">{c.nombre}</td>
                  <td className="py-2.5 pr-3">{c.cedula_ruc || '—'}</td>
                  <td className="py-2.5 pr-3">{c.telefono || '—'}</td>
                  <td className="py-2.5 pr-3">{c.correo_electronico || '—'}</td>
                  <td className="py-2.5 pr-3">{c.ciudad || '—'}</td>
                  <td className="py-2.5 pr-3">{c.pais || '—'}</td>
                  <td className="py-2.5 pr-3 max-w-[180px] truncate text-jbr-mute" title={c.comentarios || ''}>
                    {c.comentarios || '—'}
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      onClick={() => abrirEdicion(c)}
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
            <span>{modoFormulario === 'nuevo' ? 'Nuevo cliente' : 'Editar cliente'}</span>
          </div>

          <div className="field-row">
            <div className="field">
              <label>Nombre</label>
              <input type="text" value={form.nombre} onChange={(e) => actualizarCampo('nombre', e.target.value)} />
            </div>
            <div className="field">
              <label>Cédula / RUC</label>
              <input type="text" value={form.cedula_ruc} onChange={(e) => actualizarCampo('cedula_ruc', e.target.value)} />
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label>Teléfono</label>
              <input type="text" value={form.telefono} onChange={(e) => actualizarCampo('telefono', e.target.value)} placeholder="0981 234 567" />
            </div>
            <div className="field">
              <label>Correo electrónico</label>
              <input type="email" value={form.correo_electronico} onChange={(e) => actualizarCampo('correo_electronico', e.target.value)} placeholder="cliente@correo.com" />
            </div>
          </div>

          <div className="field mb-3">
            <label>Dirección</label>
            <input type="text" value={form.direccion} onChange={(e) => actualizarCampo('direccion', e.target.value)} />
          </div>

          <div className="field-row">
            <div className="field">
              <label>Ciudad</label>
              <input type="text" value={form.ciudad} onChange={(e) => actualizarCampo('ciudad', e.target.value)} />
            </div>
            <div className="field">
              <label>País</label>
              <input type="text" value={form.pais} onChange={(e) => actualizarCampo('pais', e.target.value)} />
            </div>
          </div>

          <div className="field mb-4">
            <label>Comentarios</label>
            <textarea rows={3} value={form.comentarios} onChange={(e) => actualizarCampo('comentarios', e.target.value)} />
          </div>

          <div className="flex gap-2">
            <button
              onClick={guardar}
              disabled={guardando}
              className="px-4 py-2 rounded-md bg-jbr-teal text-white text-[13px] font-semibold disabled:opacity-50"
            >
              {guardando ? 'Guardando...' : modoFormulario === 'nuevo' ? 'Crear cliente' : 'Guardar cambios'}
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