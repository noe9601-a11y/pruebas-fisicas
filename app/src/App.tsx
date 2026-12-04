import { HashRouter, Route, Routes } from 'react-router-dom'
import Convocatorias from './pantallas/Convocatorias'
import DetalleConvocatoria from './pantallas/DetalleConvocatoria'
import Registro from './pantallas/Registro'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Convocatorias />} />
        <Route path="/c/:convocatoriaId" element={<DetalleConvocatoria />} />
        <Route path="/c/:convocatoriaId/p/:pruebaId" element={<Registro />} />
      </Routes>
    </HashRouter>
  )
}
