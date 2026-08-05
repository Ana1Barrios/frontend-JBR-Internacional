import { createClient } from '@supabase/supabase-js';

// Este cliente se usa ÚNICAMENTE para Supabase Auth (login/logout/sesión).
// Todos los datos (proveedores, productos, clientes, cotizaciones) se piden
// SIEMPRE al backend Express (jbr-api), nunca directo a Supabase desde acá.
// Por eso solo necesitamos la anon key (pública, segura para el frontend),
// nunca la service_role key (esa vive solo en el backend).
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);
