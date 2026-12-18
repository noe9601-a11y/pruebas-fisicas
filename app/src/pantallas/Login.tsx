import { useState, type FormEvent } from 'react'
import { supabase } from '../datos/supabase'

export default function Login() {
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  async function entrar(e: FormEvent) {
    e.preventDefault()
    setError('')
    setCargando(true)
    const { error } = await supabase.auth.signInWithPassword({ email: usuario.trim(), password: clave })
    setCargando(false)
    if (error) {
      setError(navigator.onLine ? 'Usuario o contraseña incorrectos.' : 'Sin conexión. La primera vez hace falta internet para entrar.')
    }
  }

  return (
    <main className="pagina">
      <header className="cabecera">
        <h1>Pruebas físicas</h1>
      </header>
      <section className="tarjeta">
        <h2>Acceso</h2>
        <form className="fila-form" onSubmit={entrar}>
          <input placeholder="Usuario" type="email" autoCapitalize="none" autoComplete="username" value={usuario} onChange={(e) => setUsuario(e.target.value)} />
          <input placeholder="Contraseña" type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} />
          <button className="primario" disabled={!usuario || !clave || cargando}>Entrar</button>
        </form>
        {error && <p role="alert">{error}</p>}
      </section>
    </main>
  )
}
