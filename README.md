# jbr-frontend

Frontend en React (Vite) + Tailwind para el Cotizador de JBR Internacional.
Habla siempre con el backend Express (`jbr-api`) — nunca directo con Supabase,
excepto el login, que usa Supabase Auth.

## Setup (PowerShell)

```powershell
cd jbr-frontend
npm install
Copy-Item .env.example .env
notepad .env   # completar VITE_API_URL y VITE_SUPABASE_ANON_KEY
npm run dev
```

Con el backend (`jbr-api`) corriendo en otra terminal (`npm run dev` ahí también,
puerto 3000 por defecto), abrí http://localhost:5173.

## Variables de entorno

| Variable | De dónde sale |
|---|---|
| `VITE_API_URL` | URL de tu backend Express (`http://localhost:3000` en local) |
| `VITE_SUPABASE_URL` | La misma que ya usás en `probar-api.ps1` |
| `VITE_SUPABASE_ANON_KEY` | La `anon key` del proyecto Supabase (pública, **no** la `service_role`) |

## Estructura

```
src/
  lib/
    supabaseClient.js   # SOLO para Auth (login/logout)
    api.js               # único punto de contacto con jbr-api
  context/
    AuthContext.jsx       # sesión + JWT
  components/
    ComboBox.jsx           # "buscar o crear" reutilizable (cliente y producto)
    Logo.jsx
    Toast.jsx
  pages/
    Login.jsx
    Cotizador.jsx           # nueva cotización, cálculo en vivo, guardar/confirmar
    Historial.jsx            # listado filtrable por estado + búsqueda por cliente
  utils/
    calculos.js              # mismas fórmulas que el backend (preview en vivo)
    formato.js
```

## Notas

- El botón **Exportar PDF** llama al endpoint real (`GET /cotizaciones/:id/pdf`),
  que hoy devuelve `501` — el mensaje de error se muestra tal cual hasta que
  se implemente la Etapa 8.
- **Guardar** con "cliente nuevo" hace la llamada encadenada: primero
  `POST /clientes`, y con el `id` que devuelve recién crea la cotización
  (`POST /cotizaciones`). Con cliente existente salta directo al segundo paso.
- El combobox de **Producto** no permite alta rápida (`allowCreate={false}`),
  a propósito: crear un producto real requiere `proveedor_id` (FK), que todavía
  no tiene su propio flujo de "buscar o crear" en el frontend.
