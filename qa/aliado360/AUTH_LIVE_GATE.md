# Puerta de aceptación Auth A/B — RC8 (22/dic/2026)

**Estado: NO GO para producción.** La persistencia y aislamiento SQL se verificaron sobre el sandbox real; faltan las dos sesiones Auth reales y el control de revocación inmediata. No se modificó el backend, el frontend, las políticas existentes ni la configuración de producción en esta entrega.

## Observar

- Proyecto Supabase sandbox autorizado: `muwhpvdillphgkuwsaec`, estado ACTIVE_HEALTHY. 11 tablas públicas con RLS, 0 buckets públicos. La cuenta preexistente no se alteró.
- `public.resico_monthly_closures`: RLS ENABLE + FORCE; tres políticas autenticadas de propietario no anónimo; anon sin SELECT/INSERT/UPDATE; authenticated sin DELETE, sin INSERT/UPDATE de user_id ni UPDATE de revision; service_role sin SELECT. La propiedad y revisión se controlan independientemente del BFF.
- Se ejecutó `db/02_rls_rollback.sql` en la BD real con identidades JWT **simuladas**, no emitidas por Auth. Verificaciones positivas, negativas y transacción revertida. Recuento posterior: cero cierres; cero filas sintéticas; una cuenta preexistente.
- Preview RC8 tuvo salud `alive` pero `?check=config` devolvió 503 unconfigured. El conector administrativo Vercel responde 404/403. El propietario debe configurar las dos variables Preview y la protección.
- Security Advisor Supabase detectó protección de contraseñas filtradas deshabilitada. Activarla cuando el plan lo permita, verificar política de longitud, confirmación de correo y límites Auth; si el plan no ofrece el control, documentar alternativa y aceptación de riesgo antes de producción.
- El cierre de sesión local elimina la cookie y llama Auth logout. Un JWT ya emitido puede seguir siendo aceptado hasta expirar: no confundir logout de sesión con revocación inmediata del access token. Fuente: https://supabase.com/docs/guides/auth/sessions (sección session lifetime / sesiones sensibles). Es un bloqueo explícito de esta prueba si ocurre.

## Igualar

Rama `qa/aliado360-rc5`, raíz `qa/aliado360`, Node 24, versión RC8. Únicamente Preview protegido, dominio único e inmutable del despliegue y SHA completo visible en su ficha. No usar dominio comercial, dominio de rama, main, ni proyecto Chilpancingo.

1. Dashboard Vercel > proyecto **aliadoresico** > Settings > Environment Variables. Añadir a **Preview**, sin Production: SUPABASE_URL = https://muwhpvdillphgkuwsaec.supabase.co y SUPABASE_PUBLISHABLE_KEY = clave publishable (`sb_publishable_…`), no service_role ni sb_secret. Redeploy Preview. Proteger al menos el Preview; no hacer públicos los datos. Health config debe devolver configured con el SHA exacto.
2. En Supabase > Authentication > Users > Add user > Create new user, crear exactamente `qa-a-20261222@example.com` y `qa-b-20261222@example.com`, con contraseñas distintas de al menos 12 caracteres aleatorios, cada cuenta confirmada manualmente, sin enviar invitaciones (direcciones reservadas para pruebas). No insertar filas directamente en auth.users. El usuario propietario conserva las contraseñas.
3. Vercel > Deployment Protection > Protection Bypass for Automation: generar secreto temporal específico de esta prueba; concede acceso a despliegues protegidos del proyecto y debe revocarse al terminar. No usar enlace compartido ni desactivar la protección. Referencia: https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-for-automation
4. Periodos exclusivos de fixtures: diciembre 2026 y comprobación vacía noviembre 2026. Si una cuenta tiene captura, el verificador se detiene sin sobrescribirla. No se ensayan credenciales de terceros.

## Mejorar y acreditar

Desde el clon del propietario, actualizar la rama candidata sin forzar cambios:

```powershell
git switch qa/aliado360-rc5
git pull --ff-only
cd qa\aliado360
node --version
npm test
```

En PowerShell, sustituir los dos marcadores por la URL única y SHA **del mismo despliegue Ready** (no por el SHA de otro deploy). Abrir el script y revisar antes de ejecutar:

```powershell
powershell -NoProfile -File .\scripts\auth-live-qa.ps1 -PreviewUrl "https://aliadoresico-IDENTIFICADOR-blademirs-projects.vercel.app/" -Commit "SHA_COMPLETO_DEL_DEPLOY"
```

Introduce clave publicable, secreto temporal y contraseñas en los cuatro prompts locales ocultos. No enviar ninguno por chat, capturas, argumentos de comandos, .env, archivos de registro ni Git. No enviar cookies o tokens. El wrapper convierte SecureString solo en memoria y pasa datos por stdin; la máquina del propietario debe ser confiable. El script solo usa dos destinos previamente verificados, sin redirecciones, timeouts, sin service role. La salida contiene únicamente controles y JSON redactado `AUTH_LIVE_QA=` (compartir ese resultado y código de salida).

Pruebas: protección del Preview antes de incluir el bypass; SHA, salud y configuración; API anónima 401; JWT inválido 401; origen ajeno 403; login A/B 200, cookie Secure/HttpOnly/SameSite=Strict, Path=/, sin Domain, duración <=30 min; dos identidades Auth distintas verificadas con /auth/v1/user; carga vacía; A guarda 31,000.00 y B no lo ve; B no lee ni altera A incluso por Data API directa (RLS); propietario inyectado rechazado; B guarda 42,000.00, A no accede; A actualiza 32,000.00 y revisión obsoleta 409; B permanece con 42,000.00; logout ambos, cookie borrada y JWT anterior bloqueado en BFF **y** Data API. Si hay replay activo o resultados inciertos, NO GO. No ensayos de fuerza bruta; solo dos cuentas sintéticas.

Pruebas locales del verificador: 5/5 con proveedor simulado (flujo positivo, replay detectado, destino/clave inválidos, SHA/protección incorrectos, no sobrescritura). Suite local 65/65. Esto acredita el instrumento, no las cuentas reales.

## Autorizar

- Solo `QA_AUTH_PERSISTENCIA_A_B_OK` con todas las comprobaciones reales y revisión independiente de las filas permite cerrar la puerta Auth A/B. Cualquier otro estado bloquea.
- La prueba guarda hasta dos cierres sintéticos. **No repetir** sin verificar estado. Borrar exclusivamente las filas creadas de diciembre y posibles intentos alternos de noviembre de esas dos cuentas, mediante limpieza administrativa revisada por el arquitecto tras recibir la salida; nunca borrar registros de otros usuarios. Revocar solo el bypass temporal y desactivar/eliminar ambas cuentas sintéticas mediante Auth Admin/Dashboard al concluir, sin afectar cuenta preexistente. Una respuesta perdida puede haber escrito una fila: verificar incluso si fixtureWrites=0.
- Si el token anterior sigue vigente, implementar y acreditar control de sesión activa con `session_id` en Supabase, tanto BFF como políticas de las tablas accesibles por Data API, con migración reversible y regresión; no solo reducir TTL. No se promueve una versión que detecta pero no resuelve ese riesgo.
- No es certificado bancario ni autorización de producción. Completar restore, pruebas de carga/abuso, módulos/documentos, revisión privacidad/fiscal, y controles restantes antes de clientes reales.

## Registro de los 19 controles (alcance actual)

| # | Control | Estado a 22/dic/2026 |
|---|---|---|
|01|Claves servidor/env|Parcial: configuración servidor y escaneo bundle; falta verificar Preview configurado y auditoría logs.|
|02|Secretos Git|Pendiente: escanear refs/historial completo, revocar/rotar cualquier hallazgo antes de reescribir coordinadamente.|
|03|Clave publicable acotada|Parcial: catálogo de permisos real en cierres; faltan pruebas con token real y todas las otras tablas.|
|04|RLS|Acreditado en tabla cierres por catálogo y SQL A/B rollback; restante: políticas de todas tablas/storage y JWT real.|
|05|AES-256/TLS 1.3|Pendiente: evidencias del proveedor y negociación real en todos los enlaces. No inferir por usar HTTPS.|
|06|JWT/401|Parcial: pruebas negativas CI/local, falta A/B real y revocación.|
|07|Propiedad user_id|Acreditado SQL en cierres; falta extremo a extremo A/B y otros recursos.|
|08|Mass assignment|Parcial: esquema exacto BFF y privilegios de columnas SQL; falta prueba remota.|
|09|Cookies seguras|Parcial: atributos y test local; falta verificar Set-Cookie real y logout/replay.|
|10|Hash contraseñas|Delegado a Auth; pendiente evidencia de proveedor y configuración; no extraer hashes.|
|11|Rate limiting|Parcial: BFF trata 429; falta ventana y medición controlada del límite efectivo.|
|12|Turnstile|Pendiente: integrar y probar servidor, accesibilidad y configuración.|
|13|Parametrización|Parcial: Data API tipada/filtros URLSearchParams, sin concatenación SQL de inputs; revisar alcance restante.|
|14|Validación Zod|Parcial: esquemas manuales estrictos y tests; no afirmar que Zod está instalado. Acreditar equivalencia o migrar.|
|15|XSS|Parcial: CSP, DOM seguro y regresiones; pendiente revisión de superficies completas.|
|16|Subidas/MIME magic|Parcial: conciliación XML local con restricciones; OCR/storage de documentos no acreditados ni habilitados para clientes.|
|17|Clean code/repositorio|Parcial: build allowlist y código QA separado; falta auditar historial y activos legacy.|
|18|CSP/HSTS|Parcial: configuración y smoke local; verificar headers en el deploy exacto.|
|19|HTTPS CDN|Parcial: HTTPS Preview observado; falta prueba redirect/rechazo HTTP y dominio producción.|

## Aprender

El resultado QA distingue tres fronteras: autenticación real (Auth), persistencia por propietario (BFF y RLS), revocación al cierre (BFF y Data API). Una respuesta 200, una cookie o tres políticas no prueban por sí solas las tres fronteras. El artefacto reproducible se incorpora a la caja de herramientas y se repite ante cambios de Auth, RLS o configuración. No adjudicar controles pendientes como aprobados.
