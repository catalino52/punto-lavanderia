import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

// Configurar las credenciales propias del backend en variables de entorno (.env):
// - VITE_SUPABASE_URL
// - VITE_SUPABASE_ANON_KEY
// Nota: la URL de inicio de sesión de AWS (credentials.signin.aws) no es un endpoint de API/BD.
// Si no están definidas, se usa un placeholder local para que la interfaz y el Modo Demo carguen sin error.
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://tu-proyecto.invalid';
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'configurar-clave-publica';

export const isBackendConfigured = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
);

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  }
});
