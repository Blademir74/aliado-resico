# Vercel: restauración controlada de Aliado RESICO 360 — RC7 (22/12/2026)

## Identidad y límites

- Repositorio: `Blademir74/aliado-resico`; rama de trabajo `qa/aliado360-rc5`, PR #4 draft. La rama `main` no contiene la raíz QA: NO desplegar main ni fusionar para resolver una configuración.
- Equipo observado: Blademir's projects. Único proyecto accesible al conector: chilpancingo (otro producto). La consulta de aliado-resico y aliado-resico.vercel.app devolvió 404; creación del proyecto enlazado devolvió 403. No modificar Chilpancingo ni reclamar un dominio sin comprobar propiedad.
- Plan Hobby observado: solo personal/no comercial según https://vercel.com/legal/terms. Para operación comercial es necesario un plan habilitado. No autorizar contratación/cambio de plan automáticamente.
- Supabase de pruebas existente, sin cambios en tablas ni datos en RC7. No agregar claves de servicio ni datos de clientes.

## 1. Observar / Igualar

En Dashboard https://vercel.com/dashboard, elegir el equipo propietario de Aliado. Localizar el proyecto anterior por nombre y dominio. Si existe, verificar identidad y propietario; reutilizarlo. Si no existe, crear **Aliado RESICO** como proyecto independiente con el usuario propietario; si el nombre/dominio ya está usado en otro equipo, no transferirlo sin autorización.

Conectar GitHub desde Settings → Git → Connect Git Repository (o crear el proyecto mediante importación controlada). Si la integración GitHub pide acceso, autorizar exclusivamente el repositorio necesario. El repositorio es público: ningún secreto, certificado ni fichero de cliente deberá almacenarse ahí. Antes de cualquier desplegar, confirmar protección **All Deployments** con Vercel Authentication. La primera compilación de un proyecto puede dirigirse a Production aunque se solicite Preview; mantener la protección vigente y **sin variables de producción ni tráfico de clientes**.

Configuración de proyecto:

| Opción | Valor |
|---|---|
| Repository | Blademir74/aliado-resico |
| Root Directory | qa/aliado360 |
| Framework Preset | Other |
| Node.js | 24.x |
| Install Command | npm --version |
| Build Command | npm run build |
| Output Directory | dist |
| Deployment Protection | All Deployments / Vercel Authentication |
| Production Branch | main (no fusionar ni desplegar hasta aprobación) |
| Rama de candidato | qa/aliado360-rc5, verificar SHA exacto aprobado en CI |

Si la creación automatizada exige un primer build sobre main, no forzar la fusión; crear/proteger el proyecto primero y desplegar la rama candidata explícitamente desde Deployments → Create Deployment, con el SHA acreditado. Verificar que el primer despliegue, aun etiquetado Production, quede protegido. No asignar dominio comercial.

## 2. Mejorar / Acreditar

Desde Settings → Environment Variables, configurar solo en Preview la URL del sandbox `SUPABASE_URL` y una clave **publishable** de ese mismo proyecto `SUPABASE_PUBLISHABLE_KEY`. Introducir el valor directamente en Vercel, no en chat, Git, archivos públicos, ni logs. No utilizar `service_role`, claves `sb_secret_`, contraseña de BD, e.firma o PAC. Si se necesita comprobar un primer artefacto sin backend, esperar que la configuración devuelva 503. Nunca configurar variables de Production para el primer despliegue.

Después de obtener URL única del despliegue, verificar versión + commit en `/api/health`. `/api/health?check=config`: 200 indica que el formato de configuración y destino esperado son correctos; 503 indica no configurado. Ninguno comprueba conectividad a Supabase, esquema ni sesión.

Desde una copia acreditada del repositorio y cwd qa/aliado360:

```bash
npm run check
npm test
npm run build
node scripts/http-test.mjs
# ALIADO_EXPECTED_COMMIT: SHA exacto del deploy (variable de entorno no secreta)
# VERCEL_AUTOMATION_BYPASS_SECRET: opcional, crear/inyectar en entorno protegido
# y nunca pegarlo en chat, comando, salida ni repositorio.
npm run smoke -- https://URL-UNICA-DEL-DESPLIEGUE.vercel.app --expect-unconfigured
# Una vez configurado Preview y redesplegado el mismo commit:
npm run smoke -- https://URL-UNICA-DEL-DESPLIEGUE.vercel.app
```

El smoke rechaza redirecciones, host ajeno, pantalla 401 de protección confundida con 401 JSON de la API, cambios de bytes, discrepancia de SHA/versión, encabezados inseguros, y archivos privados publicados. No almacena ni solicita datos reales; solo pruebas negativas, sin escrituras. El bypass opcional solo se envía al origen Vercel indicado; usar únicamente URL única acreditada, no una URL recibida de terceros. Si no se puede usar bypass, ejecutar desde la sesión autorizada por otro método; no quitar protección para pasar tests.

## 3. Autorizar / Aprender

Mantener PR draft; no publicar en dominio comercial. Gate siguiente:
- Acreditar dos JWT reales de cuentas de prueba, persistencia y aislamiento cruzado, logout/expiración y recuperación. La revisión de RLS simulada no los sustituye.
- Restore/rollback, observabilidad, política de privacidad, matriz completa de 19 controles, revisión fiscal profesional de reglas de 2026 y 2027.
- Plan comercial habilitado; plan de costos, límites de uso, soporte y contingencias. Solicitar autorización específica de promoción al superar los requisitos.
- Guardar ID de proyecto, commit, resultados de smoke sin secretos, fecha de despliegue y responsable. Si falla, preservar el deployment anterior; no fusionar para ocultar un error.

Fuentes operativas: https://vercel.com/docs/git ; https://vercel.com/docs/deployments ; https://vercel.com/docs/deployment-protection ; https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication
