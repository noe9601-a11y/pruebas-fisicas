import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { supabase } from './datos/supabase'
import { iniciarSincronizacion } from './datos/sync'
import BarraSync from './pantallas/BarraSync'
import Convocatorias from './pantallas/Convocatorias'
import DetalleConvocatoria from './pantallas/DetalleConvocatoria'
import Login from './pantallas/Login'
import Registro from './pantallas/Registro'

export default function App() {
  const [sesion, setSesion] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSesion(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (sesion) iniciarSincronizacion()
  }, [sesion])

  if (sesion === undefined) return <main className="pagina">Cargando…</main>
  if (!sesion) return <Login />

  return (
    <HashRouter>
      <BarraSync />
      <Routes>
        <Route path="/" element={<Convocatorias />} />
        <Route path="/c/:convocatoriaId" element={<DetalleConvocatoria />} />
        <Route path="/c/:convocatoriaId/p/:pruebaId" element={<Registro />} />
      </Routes>
    </HashRouter>
  )
}
