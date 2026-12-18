import { createClient } from '@supabase/supabase-js'

// La clave "publishable" es pública por diseño: el acceso real lo protege RLS en la base de datos.
const URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://bbfwwfligkkebgoxsqlt.supabase.co'
const CLAVE = import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_VjZ2pYadLEi5x4kh1nV31Q_h8s_hK3Q'

export const supabase = createClient(URL, CLAVE, {
  auth: { persistSession: true, autoRefreshToken: true },
})
