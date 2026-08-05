import { useState } from 'react';
import { useAuth } from './context/AuthContext.jsx';
import Logo from './components/Logo.jsx';
import Login from './pages/Login.jsx';
import Cotizador from './pages/Cotizador.jsx';
import Historial from './pages/Historial.jsx';

export default function App() {
  const { session, cargando, logout, usuario } = useAuth();
  const [pantalla, setPantalla] = useState('nueva');
  const [refrescarHistorial, setRefrescarHistorial] = useState(0);
  const [idParaEditar, setIdParaEditar] = useState(null);

  function editarCotizacion(id) {
    setIdParaEditar(id);
    setPantalla('nueva');
  }

  if (cargando) {
    return <div className="min-h-screen flex items-center justify-center text-jbr-mute text-sm">Cargando...</div>;
  }

  if (!session) return <Login />;

  return (
    <div className="min-h-screen">
      <header className="bg-jbr-teal text-white px-7 py-[18px] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Logo />
          <div>
            <h1 className="text-[16px] font-semibold m-0">Cotizador — JBR Internacional</h1>
            <div className="text-[12px] opacity-75 mt-0.5">{usuario?.email}</div>
          </div>
        </div>
        <button onClick={logout} className="text-[12px] text-white/80 hover:text-white underline">
          Cerrar sesión
        </button>
      </header>

      <nav className="flex gap-1 px-7 bg-jbr-teal-light">
        <button
          className={`px-[18px] py-3 text-[13px] border-b-[3px] ${
            pantalla === 'nueva' ? 'text-white border-jbr-amber font-semibold' : 'text-white/75 border-transparent'
          }`}
          onClick={() => setPantalla('nueva')}
        >
          Nueva cotización
        </button>
        <button
          className={`px-[18px] py-3 text-[13px] border-b-[3px] ${
            pantalla === 'historial' ? 'text-white border-jbr-amber font-semibold' : 'text-white/75 border-transparent'
          }`}
          onClick={() => setPantalla('historial')}
        >
          Historial
        </button>
      </nav>

      <main className="px-7 py-6 pb-16 max-w-[1180px] mx-auto">
        <div className={pantalla === 'nueva' ? '' : 'hidden'}>
          <Cotizador
            onGuardada={() => setRefrescarHistorial((n) => n + 1)}
            irAlHistorial={() => setPantalla('historial')}
            idParaEditar={idParaEditar}
            alTerminarDeCargar={() => setIdParaEditar(null)}
          />
        </div>
        <div className={pantalla === 'historial' ? '' : 'hidden'}>
          <Historial recargarTrigger={refrescarHistorial} onEditar={editarCotizacion} />
        </div>
      </main>
    </div>
  );
}
