# Aliado RESICO 360™ — RC2 QA | 7.2.0-qa.2

**Estado: QA local, NO GO producción.** Aplicación estática, sin acceso a Supabase, SAT, Gemini, PAC ni WhatsApp. No contiene credenciales ni archivos fiscales. La sesión vive exclusivamente en memoria del navegador. Usa únicamente información de ejemplo.

## Observar
- Base local: RC1-QA, con reglas deterministas y exportación XLSX. Se reutilizaron esos componentes y se corrigió la validación de fechas del XML.
- GitHub: Blademir74/aliado-resico, rama principal preservada. La interfaz histórica permanece sin alteración.
- Vercel: el dominio público responde con la interfaz histórica. El ámbito administrativo conectado no devuelve el proyecto ni su despliegue. No se cambia dominio ni se publica.
- Supabase: usuario confirma Sandbox sin datos reales. No se ha acreditado el acceso, RLS, estructura ni Auth. No almacenar URL/llaves en código público.

## Igualar
- Directorio autónomo; Node.js 24, cero paquetes externos, cero cuota de proveedores.
- Requisitos: Node 24 y navegador actual; para pruebas visuales usar entorno separado y navegador funcional.
- Ejecutar en este directorio:
  ```sh
  npm run check
  npm test
  npm run build
  npm run qa
  ```
  Abrir http://127.0.0.1:4173. No abrir index.html directamente desde disco (los módulos usan HTTP).
- Vercel: importar *solo* este directorio como Root Directory; output dist; configuración incluida. Revisar equipo, proyecto, branch y target. Nunca vincular al proyecto Chilpancingo.
- No instalar ni usar credenciales reales en el entorno estático. La demo no necesita autenticar usuarios.

## Mejorar
- Diseño original en español: interfaz clara con contraste navy, verde y dorado, navegación responsiva, foco visible, estados honestos.
- Inicio orientado a tareas, Búnker con 2026/2027 e identificación de puntos de revisión, XML local y XLSX seguro, simulador de retenciones de 2026, carpeta de preparación, Radar CFF manual y consulta de formato RFC, orientación determinista y cuatro planes hipotéticos.
- No se mezclan datos de prueba con datos oficiales. No se infiere cobro desde el total de XML, ni se declara vigencia por una carga de archivo.
- Dependencias externas: cero. Se puede evaluar Supabase JS (MIT) y bibliotecas open source en fase de integración, verificando licencia, SBOM y CVE; no se incorporaron dependencias nuevas.
- Precio comercial de prueba antes de IVA: Gratis, Personal 149, Pro 299, Despacho 799 MXN/mes. Sin pago ni suscripción.
- Retenciones: simulación acotada a PF RESICO → PM y casos explícitos; no declaración ni PAC. LISR 113-E, 113-J y 206; LIVA 1-A; RIVA 3; RMF 2026. Referencia de umbrales 2027: decreto DOF 13/11/2026, código 5803758 (revalidar vigencia antes del piloto). Revisión fiscal profesional requerida.

## Acreditar
- npm run check: sintaxis JS, lista de artefactos, ausencia estática de llamadas de red/persistencia/patrones de secretos, política CSP restrictiva.
- npm test: 14 pruebas unitarias, incluidas cuatro combinaciones tipo/ejercicio, escenarios de retención, negatividad, XML mediante DOM stub y XLSX texto.
- npm run build: 6 archivos allowlist y manifest.json con SHA256.
- HTTP local: ejecutar node scripts/http-test.mjs después de npm run build; valida los seis recursos, headers, 404 de rutas no publicadas y 405 a POST. El modo QA no tiene endpoints con datos.
- E2E navegador: no acreditado hasta ejecutar navegador real (la máquina de trabajo no contiene binario operativo). El archivo test/browser-qa.py contiene las pruebas automatizadas para escritorio y móvil. El pipeline remoto intenta ejecutarlas con Playwright 1.62.0 (dependencia de QA, no incluida en el frontend). El estado final se verifica en GitHub Actions.
- No afirmar seguridad bancaria, cumplimiento total ni motor fiscal certificado.

## Autorizar (bloqueo)
NO fusionar ni desplegar al dominio histórico. Para promoción: autorizar el equipo de Vercel propietario, verificar Sandbox separado, integrar BFF y Auth con JWT verificado, RLS A/B y almacenamiento privado, gestión de sesiones, OTP/Turnstile, rate limiting, monitorización, pruebas de carga, accesibilidad, recuperación y dictamen fiscal. Aplicar la lista de 19 controles de RC1, con evidencia por control; una demo estática no acredita seguridad de la futura aplicación multitenant.
En Supabase: propietario configura credenciales de prueba en Secret Manager/Environment Variables según permisos; no pegar keys en chat, ni llevar service_role al cliente. Ejecutar inicialmente consultas de esquema *solo lectura*. No ejecutar migraciones sin backup y aprobación.
El propietario del producto aprueba los cambios antes de fusionar; contador valida reglas; responsable de seguridad aprueba controles; staging valida E2E antes de promover.

## Aprender
- Revisión visual de evidencias CI: el elemento progress vertical desbordaba la gráfica. Se sustituyó por barras acotadas con alturas estáticas y se añadió comprobación real de geometría en escritorio y móvil.
- Primer pipeline remoto: Node descubría scripts/http-test.mjs antes del build. Corrección: limitar npm test a test/*.test.js y ejecutar el HTTP smoke test después de compilar. Reproducción limpia local exit 0.
- Sesiones de prueba: 30–50 PF y 5 contadores, en entorno privado, sin datos reales al comienzo.
- Medir tiempo a primer valor, porcentaje que importa y exporta, revisiones completadas, errores de cálculo frente a casos dorados, retención, CAC/margen y disposición de pago.
- Registrar observaciones con reproducción, cambio mínimo, prueba y evidencia. No prometer porcentajes de ahorro sin medición.
- Reversibilidad: la candidatura vive en qa/aliado360; eliminar o revertir la rama/PR si no se autoriza, sin tocar main o dominio existente.

## RC4 — Cierre mensual
- **Observar:** la facturación y descarga XML son necesarias, no equivalen a ingreso cobrado. LISR art. 113-E (tabla mensual) y 113-J, RMF 2026 regla 3.13.7. Fuente: https://www.diputados.gob.mx/LeyesBiblio/pdf/LISR.pdf ; https://www.sat.gob.mx/minisitio/NormatividadRMFyRGCE/documentos2026/rmf/rmf/RMF_2026-DOF-28122025.pdf ; https://www.sat.gob.mx/portal/public/tramites/complemento-recepcion-de-pagos
- **Igualar:** datos sintéticos; misma suite RC2 y rama base RC3; sin nueva base ni migración del proyecto existente.
- **Mejorar:** hoja de cierre PF ordinaria con reglas por ejercicio 2026/2027, cobros PUE y PPD con REP reconciliados por el usuario, acumulados previos, ISR retenido, contraste manual SAT, tasa única sobre base completa y aritmética en centavos. Caso sintético: PUE 30,000 + PPD 20,000; tasa 1.1%; causado 550; retenido 250; neto orientativo 300. No calcula IVA, régimen mixto, AGAPES, PM ni otros ejercicios. El caso ficticio no prueba conformidad del SAT.
- **Acreditar:** npm run check, npm test, npm run build, node scripts/http-test.mjs, git diff --exit-code -- manifest.json, navegador escritorio/móvil. El cierre bloquea supuestos no conciliados y exceder el límite; el contraste faltante o diferencia nunca indica cumplimiento.
- **Autorizar:** mantener QA y sin datos personales hasta integrar Auth y API real, revisar políticas y efectuar pruebas en entorno autorizado. Las tablas RC3 no se instalaron; la arquitectura de datos definitiva deberá reutilizar y evolucionar las tablas reales compatibles del proyecto, con migraciones aditivas y pruebas de regresión, no crear una segunda instalación de producción.
- **Aprender:** guardar fuentes, fecha de vigencia y versión de reglas. Validar actualización anual; La tabla 2027 se contrastó con el decreto DOF 13/11/2026 vigente desde 01/01/2027: https://sidof.segob.gob.mx/notas/docFuente/5803758. El 2027 conserva primeros cuatro rangos y eleva el último hasta $5,000,000, 2.5%; reglas operativas 2027 y visto bueno fiscal pendientes. Validación humana del cierre, IVA y excepciones.

## RC5 — Persistencia y autenticación en la infraestructura única
- Contrato de datos: `db/01_monthly_closures.sql` crea únicamente public.resico_monthly_closures; dimensión usuario/mes, propiedad derivada del JWT, RLS forzado, permisos de columnas, revision automática, sin sobrescribir registros históricos. No contiene certificados, contraseñas, RFC ni resultado fiscal calculado.
- API mismo origen `api/rc5.js`: sin clave service_role; variables SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY (proyecto existente), validación Auth /user, cookie HttpOnly Secure SameSite Strict por máximo 30 minutos, no refresh persistido, controles de origen, inputs, límite de cuerpo y conflictos 409, sin PII en respuestas. No registro público todavía. El logout limpia la cookie y solicita revocación, token emitido puede durar hasta su expiración.
- QA: fixtures HTTP, navegador con API simulada y PostgreSQL efímero con claims simulados; después migración aditiva únicamente si tests aprobados, inspección de catálogo y rollback de fixtures en Supabase. Ninguno de esos tests sustituye una prueba real con JWT de 2 cuentas identificadas.
- Promoción: Vercel debe tener acceso al proyecto correcto, configurar variables de preview sin clave elevada y verificar endpoint/artifact. Bloquear producción hasta comprobar 401/403, persistencia y recuperación con JWT real de dos usuarios, seguridad y restauración. El frontend está marcado piloto.

## RC5-H1 — Hardening antes de publicación (21/12/2026)
- Observar: 11 trigger functions sin search_path fijo, 4 SECURITY DEFINER ejecutables por roles cliente, 10 tablas históricas con grant TRUNCATE al rol authenticated, 4 de ellas también a anon. El control RLS no substituye los grants de DDL. Los catálogos EFOS/ISR/retenciones solo requieren lectura; audit_log y copia histórica ya carecen de acceso válido de clientes por RLS.
- Igualar: 00b_ci_legacy_stub.sql replica el subconjunto de esquema y funciones observado; 07 verifica CRUD de una conversación QA y tres eventos de auditoría en una transacción que se revierte. Solo CI y sandbox con una cuenta de prueba; no correr el stub ni fixture contra clientes.
- Mejorar: 05 fija search_path a pg_catalog, revoca EXECUTE cliente de 4 SECURITY DEFINER exclusivas de disparadores, elimina TRUNCATE/TRIGGER/REFERENCES, protege audit_log/backup y restringe las escrituras de catálogos. Conserva políticas y definiciones de triggers y service_role. No borrar usuarios, datos ni tablas; no corregir reglas fiscales históricas sin validación.
- Acreditar: 06 verifica catálogo y ausencia de grants peligrosos; 07 prueba el disparador con rol autenticado y rollback; verificar conteos del sandbox antes/después, linter y ledger de migraciones.
- Autorizar: previo a publicar, resolver el acceso al Vercel correcto, JWT real, recuperación, protección de contraseña filtrada, fiscal y pruebas de restore. No confundir este hardening con autorización de venta.
- Aprender: permisos SQL de rol y RLS son capas complementarias. Nunca probar TRUNCATE ejecutándolo; inspeccionar catálogo. La prueba de auditoría no expone el ID de la cuenta de prueba ni conserva datos sintéticos.
- Incidencia CI H1: la primera ejecución pasó el mínimo privilegio y regresión antes/después, pero el envoltorio del workflow redujo el delimitador SQL de dos signos a uno. Se extrajo el último control a un archivo SQL independiente para eliminar esa interpolación. No se aplicó ninguna migración en el sandbox durante el fallo.


## RC6 — Conciliación CFDI/REP local (22/12/2026)
- **Observar:** distinguir fecha de emisión y cobro efectivo (LISR art. 113-E); SAT Complemento de pagos 2.0 / Anexo 20: FechaPago, IdDocumento, NumParcialidad, ImpSaldoAnt, ImpPagado e ImpSaldoInsoluto. Referencias: https://www.sat.gob.mx/consultas/92764/comprobante-de-recepcion-de-pagos y LISR art. 113-E.
- **Igualar:** fixtures sintéticos, sin datos reales, factura PPD del mes anterior, REP emitido en mes posterior, fecha de pago en mes revisado. Probar PUE, notas, XML malformado, RFC ajeno, duplicados, conflicto y saldo incompleto.
- **Mejorar:** importar únicamente en memoria del navegador, 100 XML de hasta 1 MiB y 2,000 relaciones; verificar namespaces CFDI 4.0/Pagos 2.0, UUID, RFC y fecha; deduplicar por UUID y SHA256 del texto XML decodificado, no de bytes originales ni firma. Conciliar por UUID, monto de grupo, moneda MXN con equivalencia 1, parcialidades consecutivas a partir de 1 y fechas/saldos. Importar documentos de distintos meses y seleccionar periodo de pago. No sumar PUE, recibidos, conflictos ni ajustes pendientes. Si hay XML rechazados no mostrar subtotal; conflictos bloquean subtotal. Excel tres hojas sin fórmulas: CFDI por revisar, Conciliación REP, Control y alcance.
- **Acreditar:** local 55/55 tests, check, build 9 hashes, 52/52 verificaciones HTTP. Chromium local no disponible (ejecutable real ausente); nueva E2E en GitHub Actions con prueba de ejemplo, importación real de fixtures, exportación OOXML, caso DTD/fecha inválida/duplicados y conflicto, escritorio+móvil. Acreditar estado del workflow del SHA exacto. El manifiesto se reproduce en build.
- **Autorizar:** candidato QA, no producción. Sin cambios DB, credenciales, SAT, PAC ni cuotas IA. No agregar automáticamente al cierre: calcular base sin IVA requiere desgloses/retenciones, evidencia de cobro real, vigencia SAT y revisión humana. No inferir pago real PUE ni acreditar XML como genuino. No admitir documentos reales hasta verificar despliegue, dos JWT reales, restore, políticas/privacidad.
- **Aprender:** una factura no es un cobro. Separar los tres niveles de evidencia: documento, conciliación y validación fiscal/bancaria. Alcance conservador: no es verificación XSD/certificado SAT, no cubre moneda extranjera, cancelaciones, descuentos/anticipos/ajustes complejos ni conciliación bancaria; incluirlos como pendientes, nunca aplicar aproximación automática. Si hay relaciones fuera del lote, importar toda la cadena o revisar manualmente. El SHA del build verifica integridad, no ausencia de malware.


## RC7 — Puerta verificable de despliegue (22/12/2026)
- **Observar:** equipo Vercel único, plan Hobby, proyecto `chilpancingo` independiente sin conexión Git; proyecto/dominio Aliado retornan 404 en equipo; GitHub `Blademir74/aliado-resico` accesible, repo público y default main sin raíz QA. Creación del proyecto Aliado con Git, raíz y protección All Deployments devuelve 403 de permisos. Sin recursos de Vercel modificados.
- **Igualar:** servidor loopback aplica headers de Vercel también a las funciones. Simula backend no configurado y verifica que la ausencia de secrets no permite autenticación ni se confunde con salud del proceso.
- **Mejorar:** `/api/health` liveness y `?check=config` revisión de configuración local, versión del package y SHA de commit Vercel si existe, sin upstream ni secretos. Prueba de aceptación `npm run smoke` compara nueve SHA256 de bytes servidos, commit, headers, 401 reales de la aplicación, rechazo de origen, método y archivos privados. URL raíz HTTPS *.vercel.app; localhost exclusivo con --local. No seguir redirects, usar timeouts. El bypass opcional solo en el despliegue verificado. Instrucciones en DEPLOYMENT.md.
- **Acreditar:** 60 unitarias, 53 verificaciones HTTP, 137 controles smoke en loopback, 9 hashes. CI deberá verificar mismo commit, navegador y DB. Smoke remoto pendiente: una prueba local no certifica Vercel, Auth positiva ni disponibilidad de Supabase.
- **Autorizar:** proteger All Deployments antes del primer build (Vercel puede clasificarlo Production); no asignar dominio comercial, no modificar Chilpancingo, no fusionar main ni contratar plan automáticamente. Hobby solo personal/no comercial. Continuar con Dashboard del propietario o permisos específicos del equipo, crear/reutilizar proyecto correcto, instalar variables Preview únicamente, probar JWT real de dos cuentas, restore, seguridad y fiscal.
- **Aprender:** distinguir liveness, validación de configuración, disponibilidad de proveedores y prueba funcional extremo a extremo; el smoke no revela información interna ni escribe datos. No aceptar un 401 de la capa Vercel como autenticación de la API. El SHA verifica correspondencia de artefacto, no ausencia de código malicioso.


## RC8 — marca, gráficos y ruta de activación (22/12/2026)
- Observar: el Preview `aliadoresico-lxr8rtsx3-blademirs-projects.vercel.app` respondió salud `alive`, 7.7.0-qa.7, SHA `389bbd1a6beb22f387d3e66b29be983147e442cf`; comprobada la vista Inicio. El conector administrativo todavía devuelve 404. No se acreditó la protección Vercel ni la configuración de backend. El proyecto propietario es `aliadoresico`; no tocar Chilpancingo.
- Igualar: copia RC7, rama candidata `qa/aliado360-rc5`, raíz `qa/aliado360`, Node 24. No fusionar main.
- Mejorar: marca original circular con barras (SVG estático local, favicon), iconos de navegación y métricas, anillo fiel al porcentaje con saturación visual a 100% y etiqueta explícita, gráfica de barras con eje y valores de ejemplo, flujo de primer cierre, CTA de prueba local en planes. Diferenciar importes ficticios, funciones futuras y disponibles. No se añaden dependencias, datos reales, telemetría, servicios externos ni cambios fiscales/backend.
- Acreditar: verificar check, tests, build y smoke HTTP; ejecutar E2E en 1440 y 390 px, comprobar imagen, porcentaje, estados y barras, revisar capturas. Si no arranca Chromium local, recurrir a CI y no afirmar acreditación visual hasta ver su resultado.
- Autorizar: Preview RC8 solamente; sin aprobación de producción. Configurar protección del despliegue, autenticar dos perfiles sintéticos, acreditar aislamiento y restauración, revisión fiscal y privacidad; plan de Vercel apto para actividad comercial.
- Aprender: ver `RC8_PILOTO_100.md`; la versión de marca no equivale a un producto fiscal certificado ni a captar 100 clientes. Evaluar tasa de activación, conversión y tiempo real de cierre con cohortes consentidas; cualquier claim se medirá antes de publicarlo.

## RC8-AUTH — puerta de dos cuentas reales (22/12/2026)
- Observar: sandbox existente activo, 11 tablas públicas RLS, 0 buckets públicos; alerta de protección de contraseñas filtradas deshabilitada. Cierres RLS+FORCE, privilegios mínimos, tres políticas de propietario. SQL A/B rollback en BD real verificado, cero cierres posteriores; cuenta preexistente intacta. JWT de SQL son claims simulados, no Auth.
- Igualar: Preview protegido, SHA inmutable y variables solo Preview; dos cuentas synthetic example.com creadas por propietario en Auth.
- Mejorar: `scripts/auth-live-qa.mjs` y wrapper PowerShell con entrada enmascarada, destinos fijados, no redirecciones ni secreto en logs; sin cambios runtime ni de DB.
- Acreditar: 65/65 pruebas locales, 5 controles del propio verificador, incluyendo rechazo por replay. Pendiente ejecución viva con dos JWT reales. Ver `AUTH_LIVE_GATE.md` para instrucciones, evidencia, matriz de 19 puntos y limpieza específica.
- Autorizar: NO GO producción hasta evidencia A/B, revocación del JWT en BFF y Data API, restore, seguridad y controles comerciales. No promover por una prueba simulada. No tocar main ni Chilpancingo.
- Aprender: la cookie borrada y logout upstream no garantizan revocación del access token; probar repetición del token y dar prioridad al guard de sesión activa si el proveedor conserva JWT hasta expiración. 

## Auditoría final de lanzamiento — 30/12/2026
- **Observar:** dominio canónico `https://aliadoresico.vercel.app/`, candidato servido RC8 (SHA 46930b8674441dc986421282a208e02670f592ba). Los diez artefactos estáticos coinciden con SHA256. Salud de proceso y disponibilidad de configuración son controles separados. No fusionar ni desplegar la rama legacy.
- **Igualar:** `npm run check`, `npm test`, `npm run build`, `npm run qa` en loopback, `node scripts/release-audit.mjs --local http://127.0.0.1:4173/` (usar el puerto que indique el servidor), `npm run smoke -- http://127.0.0.1:4173/ --local --expect-unconfigured`. La carga local comprende 100 clientes sintéticos, cuatro GET por cliente, cero escrituras o proveedores. No repetir esta carga contra el dominio público.
- **Mejorar:** reforzar .gitignore para material criptográfico, validar formato de clave publicable antes de pedir contraseñas, restringir destinos del smoke y el bypass al Preview único, añadir auditoría pública de solo lectura y carga loopback. Sin modificaciones al runtime, base o dominio.
- **Acreditar:** `node scripts/release-audit.mjs --public SHA_COMPLETO` (dominio fijo, sin credenciales, 16 GET secuenciales, sin redirects; verifica hashes, estado, headers, latencia individual). Un 405 en ruta POST-only no acredita autorización del POST. La aprobación de esta prueba no equivale a aprobación comercial. Ver GO_LIVE_AUDIT_2026-12-30.md.
- **Autorizar:** NO GO hasta JWT real A/B bajo Preview protegido, persistencia, reintento de token, aislamiento de tablas/Storage, revisión fiscal versionada, altas/recuperación/antibot/rate limiting, restauración y revisión de privacidad. No se promueve la rama de auditoría. No compartir claves, contraseñas, bypass ni evidencias con datos personales.
- **Aprender:** estado 200 de una página y checksum idéntico no son certificación integral; verificar las cuatro capas (artefacto, runtime, proveedor, operación de usuario) y diferenciar latencia local y de red. Un diagnóstico de seguridad no demuestra seguridad absoluta. Conservar solo métricas agregadas en el repositorio público.

## RC11 — Aislamiento real, persistencia, BFF y puertas de salida (30/12/2026)
- **Observar:** rama `qa/aliado360-auditoria-final`; 11/11 tablas públicas con RLS, 0 buckets públicos. El conector Vercel no tiene permisos sobre el proyecto objetivo; no confundir variables declaradas por el operador con configuración comprobada del Preview. El ensayo A/B directo inicial detectó replay tras logout.
- **Igualar:** Supabase Sandbox único autorizado, dos cuentas sintéticas nuevas y dos cuentas previas intactas. BFF real reproducido en loopback con clave publishable, Chromium real; sin tocar dominio comercial, sin datos de clientes ni cuotas IA. Prueba aislada de carga GET.
- **Mejorar:** migración aditiva `09_active_session_and_metrics.sql` aplicada al sandbox: políticas restrictivas de propietario y sesión activa en seis tablas y Storage, wrapper RPC sin datos privados, dos atributos fiscales opcionales, sin reescritura de filas existentes. Rollback de guard en 10, no ejecutar automáticamente. BFF de métricas persiste únicamente acumulado declarado y ejercicio/perfil; cierre mensual conserva dimensión por periodo. No se escribe `income_ytd` (en el esquema actual no es generada; no depender de su implementación legacy). Proxies validan JWT vía SDK y sesión activa; cookie HttpOnly/Secure/Strict y Bearer explícito mutuamente excluyentes; owner derivado del usuario verificado. Documentos sintéticos PDF/XML/JPEG/PNG hasta 3 MiB, ruta privada owner/año/mes, sin render activo ni llaves/certificados. IA en Preview solo con habilitación explícita, consentimiento y modelo configurado; no proveedor real probado. Turnstile opcional, exige configuración nativa de Supabase Auth y prueba real antes de venta.
- **Acreditar:** 77/77 unitarias; 58 HTTP y 161 smoke local; 10/10 hashes. Data API/Storage real 17/17, BFF real 19/19 y Chromium real A/B, archivo privado y re-login; cero pageerror, un 401 de consola esperado. Desktop/móvil mock PASS. Carga 100 clientes sintéticos, 400/400 GET en menos de 2.3s, p95 502ms, máximo 534ms loopback. Cuatro cierres sintéticos y archivo retirados; dos métricas de prueba conservadas, sesiones de las dos cuentas revocadas; no se borra auditoría. La firma SHA256 de 40 políticas RLS (public y storage.objects) es `c6446ab4cc8579a7cf968e3087a3625781c2211f1b5949cb115b06d6b91ba8f7`, serialización ordenada por esquema, tabla, política; concat_ws('|', esquema, tabla, nombre, permissive, roles::text, cmd, coalesce(qual,''), coalesce(with_check,'')) separado por LF.
- **Autorizar:** NO GO hasta Preview protegido con mismo SHA y config 200 real, nueva prueba A/B en Vercel, secretos rotados y repo limpio/gate, protección Auth/rate limit 5 fallos/min por IP comprobada, fuente EFOS completa, PAC prueba, OCR real con evaluación, conexión SAT, restore/privacidad, revisión fiscal y capacidad comercial. No fusionar main ni promover; no desactivar protecciones para alcanzar 100 clientes. HSTS incluye directiva preload; no implica pertenecer a la lista real de precarga.
- **Aprender:** Gitleaks v8.30.1 verificado por SHA256 y escaneo de 215 commits/14 refs: coincidencias históricas confirmadas requieren rotación y remediación coordinada; no guardar reporte sensible en Git. El workflow `secrets` redacta y bloquea ante cualquier coincidencia, no ignora hallazgos. No aceptar una respuesta 200 de salud como prueba de conexión; rechazar replay también en Data API/Storage, no solo la interfaz. Ver `RC11_GATE.md`.

### Firma de artefactos RC11
- `index.html`: `17d0cc0167958099c0e41dc1b29550633ad791a2f23733e46303eb93491ad0bf`
- `styles.css`: `a3e503a940aba9b7dd9eea89d43b89661f7528d84620e5807b7e30bafb4303db`
- `app.js`: `3f1c9b3d54c7edea48416c2dd98f7a9bea656dba3003759748b36c4d15551575`
- `fiscal-core.js`: `3b2cca0bc56e609ec2069f3744d9c89648270e4d1a94b12383df04438adfa238`
- `rules.js`: `56c7f23b2d60e326741c103d260d83ea97c43f8addf8d4b720da86b1ec50eb1a`
- `cfdi.js`: `012e1b4f256af6b453971e6b2c9fca3b9a5c17f7681baa555125704f9337f98a`
- `closing.js`: `e703b1327ecead7dc8cec1f9518c3f60b0a7103b688645ba0d9689a57ccc0177`
- `account.js`: `51bf57c2188af88192b1fcff3f21ef068d2e68508c5a9e0a2f620cf6f9376d63`
- `reconcile.js`: `bc9b8ad13503e397834e76493ac47d5663627abd57b52822e5db3ae48736c7dc`
- `marca.svg`: `1cce14445ca8e04234ec2f8a2a6fcfa945b6818609868d933958b1f925d241ad`
- `manifest.json`: `3817cf78d59ea9d989220bd40fd94f22ed778e3983aa010b61e44585b02e08c4`
- `vercel.json`: `56d3373c21407c4afc0c76d23d559808fec310173c47fbffd87a467b3a883f26`
- `package-lock.json`: `d79db87de18a0f94eb119eb5b0450c6cf23ba5f0ec36201918b1c3f1f4536063`
- `db/09_active_session_and_metrics.sql`: `2996fde2cce26480c36adcda35e5d4d7d22a7b341b575b8ed834f968de19ad55`
