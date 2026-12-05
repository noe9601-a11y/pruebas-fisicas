# Pruebas físicas — contexto del dominio

## Términos
- **Convocatoria**: una edición de pruebas (varias al año). Contiene sus propias pruebas y participantes. Se puede crear nueva; todos los dispositivos la ven.
- **Prueba**: ejercicio medible dentro de una convocatoria. Tipo de marca: *repeticiones* o *tiempo*; y si gana el valor *mayor* o *menor*. Pruebas actuales (por defecto al crear convocatoria): Abdominales, Flexiones (repeticiones) · CVA, 6k (tiempo). Pueden cambiar este año.
- **Dorsal**: número del participante, asignado de antemano fuera de la app. ~150. **No hay lista de participantes en la app**: un dorsal existe en una convocatoria cuando tiene alguna marca. **No se guardan nombres ni datos personales.**
- **Marca**: resultado de un dorsal en una prueba. Una por dorsal y prueba (registrar de nuevo la sustituye, con aviso). Tiempo se guarda en segundos.
- **Evaluador**: quien registra marcas desde una tablet.

## Decisiones
- PWA (React + Vite + TS), instalable y offline. Datos locales en IndexedDB (Dexie); sincronización con Supabase pendiente.
- Todo el acceso a datos pasa por `app/src/datos/repositorio.ts` (punto donde entrará Supabase).
- Acceso: **un único usuario y contraseña compartido** por todos los evaluadores.
- Registro: una pantalla por prueba, teclado numérico grande: dorsal → marca → guardar. Tiempos en formato `12,4` · `24:30` · `1:02:03`.
- Sin importación de dorsales (decidido 2026-12-05): en cada prueba se teclea dorsal + marca. Riesgo asumido: un dorsal mal tecleado no se detecta; se mitiga mostrando el dorsal en grande y avisando si ya tenía marca.
- Descargas Excel: total (hoja «Total» + una hoja por prueba) y por prueba. Tiempos como hora de Excel (`[h]:mm:ss.00`). Formato provisional hasta recibir la plantilla.

## Pendiente
- Supabase: proyecto, tablas, login compartido, sincronización offline.
- Adaptar la exportación a la plantilla oficial (aplazado hasta tenerla).
- Confirmar pruebas definitivas de este año; ¿editar pruebas desde la app?
- Cronómetro integrado para pruebas de tiempo (opcional).
