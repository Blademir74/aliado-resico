# Aliado RESICO 360 — RC11, gate comercial
Fecha: 30/12/2026 · versión 7.11.0-qa.11 · estado NO GO hasta acreditar destino y controles pendientes.

## Reproducir localmente
Node 24; desde qa/aliado360:
```
npm ci --ignore-scripts --no-audit --no-fund
npm run check
npm test
npm run build
node scripts/http-test.mjs
```
La prueba de estrés es exclusivamente loopback y no usa DB/IA. La CI de PostgreSQL es sintética, no sustituye Supabase Auth. La migración 09 ya fue aplicada en el sandbox autorizado: no ejecutar por duplicado ni ejecutar el stub CI en Supabase. Consultar ledger.

## Preview inmutable
1. En Vercel proyecto aliadoresico, raíz qa/aliado360, Node 24 y variables Preview `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` moderna. No usar service_role, JWT anon legado ni compartir secretos.
2. Proteger Preview con acceso autorizado o bypass temporal; no publicar credenciales. Verificar SHA completo del commit y dominio único. `/api/health?check=config` debe responder configured; requiere mismo SHA, versión y artefactos, no es prueba upstream.
3. Ejecutar smoke conforme a DEPLOYMENT.md con SHA/URL y repetir pruebas Auth de cuentas de prueba. En RC11 el smoke comprueba 401 de POST anónimo de los tres BFF. No desactivar RLS ni protección Vercel.
4. Confirmar acceso A/B activo, persistencia, logout, replay, carga/descarga privada, consola y latencia extremo a extremo; limpiar fixtures y revocar bypass temporal.

## Dependencias externas que bloquean salida
- Rotar credenciales históricas potencialmente expuestas con su proveedor; escanear todas las refs después de remediación. No reescribir historia sin coordinar colaboradores, clones y ramas. El repositorio tiene dependencias legacy rastreadas; limpiar sin cambiar la app antigua por accidente.
- Turnstile: habilitar CAPTCHA real en Supabase Auth, configurar `REQUIRE_TURNSTILE=true` y `TURNSTILE_SITE_KEY` en Preview; probar desafío ausente, inválido, válido y uso repetido. Prevenir 5 fallos/min/IP mediante control durable WAF/identidad y prueba acotada.
- Gemini: elegir modelo soportado por cuenta y región, rotar credencial, configurar `GEMINI_API_KEY`, `GEMINI_MODEL`, `ENABLE_QA_AI=true` en Preview. No utilizar expedientes reales. Medir latencia y precisión por campo contra corpus etiquetado; no prometer 97% sin prueba. La integración no se activa en producción aún.
- EFOS: importar listado completo oficial y versionar fecha y checksum; distinguir presunto, definitivo, desvirtuado y sentencia favorable. No declarar libre de riesgo por ausencia de coincidencia; no sustituir materialidad.
- PAC: seleccionar PAC autorizado e integrar sandbox, cancelación/acuse, validación CFDI 4.0 y privacidad. Actualmente cálculo orientativo, sin timbrado.
- SAT: importación XML manual y conciliación/Excel activos; no descarga automática, ni PDF masivo oficial; no custodiar e.firma ni contraseña sin arquitectura de bóveda separada y auditoría.
- Fiscal: 2026 PF/PM $3.5M/$35M; 2027 $5M/$50M según DOF 13/11/2026. El 94% es alerta crítica, no expulsión. Retenciones dependientes del supuesto. Buzón según SAT, actualizar reglas y revisión de contador antes del ejercicio. PM, ingresos mixtos, AGAPES y excepciones no son cálculo fiscal integral certificado.
- Operación: verificación de restore, privacidad/consentimiento, alta/recuperación, monitoreo, soporte y plan Vercel apto para actividad comercial. Aprobar oleadas 10 → 25 → 100 por evidencia, sin apertura antes de resolver P0.

## Decisión
El piloto sigue bloqueado. No se sustituye un fallo por un check marcado a mano. Solo después de los gates se abre promoción con revisión del responsable fiscal y técnico.
