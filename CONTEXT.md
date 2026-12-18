# Pruebas físicas — contexto del dominio

## Términos
- **Convocatoria**: una edición de pruebas (varias al año). Contiene sus propias pruebas y participantes. Se puede crear nueva; todos los dispositivos la ven.
- **Prueba**: ejercicio medible dentro de una convocatoria. Tipo de marca: *repeticiones* o *tiempo*; y si gana el valor *mayor* o *menor*. Pruebas actuales (por defecto al crear convocatoria): Abdominales, Flexiones (repeticiones) · CVA, 6k (tiempo). Pueden cambiar este año.
- **Dorsal**: número del participante, asignado de antemano fuera de la app. ~150. **No hay lista de participantes en la app**: un dorsal existe en una convocatoria cuando tiene alguna marca. **No se guardan nombres ni datos personales.**
- **Marca**: resultado de un dorsal en una prueba. Una por dorsal y prueba (registrar de nuevo la sustituye, con aviso). Tiempo se guarda en segundos.
- **Evaluador**: quien registra marcas desde una tablet.

## Decisiones
- PWA (React + Vite + TS), instalable y offline. Se distribuye como PWA (no APK): Chrome → «Instalar». Datos locales en IndexedDB (Dexie) y sincronizados con Supabase.
- Todo el acceso a datos pasa por `app/src/datos/repositorio.ts`: escribe en local y anota el cambio en la cola `cola`; `app/src/datos/sync.ts` sube la cola (upsert) y baja los cambios del servidor (cursor `actualizada_en`) cada 10 s, al reconectar y al volver a la app. Los borrados viajan como `borrada: true`.
- Supabase: proyecto `pruebas-fisicas` (ref `bbfwwfligkkebgoxsqlt`, eu-west-3). Tablas `convocatorias`, `pruebas`, `marcas` con RLS: solo entra un usuario con `app_metadata.evaluador = 'true'` (no hay altas públicas útiles).
- Conflicto en la misma marca (varias tablets, mismo dorsal y prueba): gana la `registrada_en` más reciente (lo impone también un trigger en la base de datos); la tablet que pierde muestra un aviso.
- Acceso: **un único usuario y contraseña compartido** por todos los evaluadores (Supabase Auth). La contraseña no está en el repo. Tests de navegador: `E2E_USER=… E2E_PASS=… pnpm e2e` (usan la nube real y borran lo que crean).
- Registro: una pantalla por prueba, teclado numérico grande: dorsal → marca → guardar. Tiempos en formato `12,4` · `24:30` · `1:02:03`.
- Sin importación de dorsales (decidido 2026-12-05): en cada prueba se teclea dorsal + marca. Riesgo asumido: un dorsal mal tecleado no se detecta; se mitiga mostrando el dorsal en grande y avisando si ya tenía marca.
- Descargas Excel: total (hoja «Total» + una hoja por prueba) y por prueba. Tiempos como hora de Excel (`[h]:mm:ss.00`). Formato provisional hasta recibir la plantilla.

## Pendiente
- Publicar la PWA en un hosting con HTTPS y guía de instalación (con QR) para los evaluadores.
- Adaptar la exportación a la plantilla oficial (aplazado hasta tenerla).
- Confirmar pruebas definitivas de este año; ¿editar pruebas desde la app?
- Cronómetro integrado para pruebas de tiempo (opcional).
