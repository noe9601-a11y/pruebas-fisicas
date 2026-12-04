# Pruebas físicas — contexto del dominio

## Términos
- **Convocatoria**: una edición de pruebas (varias al año). Contiene sus propias pruebas y participantes. Se puede crear nueva; todos los dispositivos la ven.
- **Prueba**: ejercicio medible dentro de una convocatoria. Tipo de marca: *repeticiones* o *tiempo*; y si gana el valor *mayor* o *menor*. Pruebas actuales (por defecto al crear convocatoria): Abdominales, Flexiones (repeticiones) · CVA, 6k (tiempo). Pueden cambiar este año.
- **Participante**: solo un **dorsal**, único dentro de la convocatoria. ~150. Se importa desde Excel. **No se guardan nombres ni datos personales.**
- **Marca**: resultado de un dorsal en una prueba. Una por dorsal y prueba (registrar de nuevo la sustituye, con aviso). Tiempo se guarda en segundos.
- **Evaluador**: quien registra marcas desde una tablet.

## Decisiones
- PWA (React + Vite + TS), instalable y offline. Datos locales en IndexedDB (Dexie); sincronización con Supabase pendiente.
- Todo el acceso a datos pasa por `app/src/datos/repositorio.ts` (punto donde entrará Supabase).
- Acceso: **un único usuario y contraseña compartido** por todos los evaluadores.
- Registro: una pantalla por prueba, teclado numérico grande: dorsal → marca → guardar. Tiempos en formato `12,4` · `24:30` · `1:02:03`.
- Importación de dorsales: Excel con columna «Dorsal» (o primera columna numérica).

## Pendiente
- Supabase: proyecto, tablas, login compartido, sincronización offline.
- Exportación a Excel con la plantilla oficial (aplazado hasta tener la plantilla).
- Confirmar pruebas definitivas de este año; ¿editar pruebas desde la app?
- Cronómetro integrado para pruebas de tiempo (opcional).
