# Aliado RESICO 360 — puerta de lanzamiento
Fecha: 2026-12-30. Base inmutable: 46930b8674441dc986421282a208e02670f592ba, versión 7.8.0-qa.8. **NO GO comercial**. Este es un resumen reproducible sin datos privados ni detalles de seguridad sensibles.

| Evidencia | Resultado | Alcance |
|---|---|---|
| Dominio oficial, página y salud | PASS | Lectura externa; no implica conexión con proveedores |
| Artefactos estáticos | PASS, 10/10 SHA256 | Correspondencia con manifiesto, no ausencia de malware |
| Check y build | PASS | QA local |
| Tests | PASS, 68/68 | Unitarios y simulados, no JWT vivo |
| Smoke loopback | PASS, 146 controles | Configuración ausente esperada en localhost |
| Carga loopback | PASS, 400/400, 100 clientes, p95 282ms | GET sintéticos, sin DB/IA |
| Latencia pública | FAIL frente al objetivo | 16 GET secuenciales, mediana 2818ms, no representa a todos los usuarios |
| Configuración, autenticación real, persistencia y aislamiento A/B | FAIL / sin acreditación completa | Requiere Preview protegido y cuentas sintéticas |
| Proveedores y módulos completos | FAIL / pendiente | No contratar ni operar proveedores sin validar |
| Consola app con sesión real | FAIL / pendiente | La inspección sin sesión no certifica el flujo íntegro |

## Operación
1. Ejecutar scripts según RUNBOOK en QA. La prueba viva necesita SHA exacto y URL única del Preview.
2. Acreditar la matriz de 19 controles, incluyendo historial de secretos, acceso por propietario, protección de sesiones, validación y evidencia de proveedores. Escanear historial completo con resultados redactados; rotar antes de cualquier reescritura coordinada.
3. Acreditar las siete áreas de producto con fixtures sintéticos, pruebas de límites por ejercicio fiscal y revisión de contador. Diferenciar cálculos estimados de declaraciones presentadas; una factura no equivale automáticamente a cobro.
4. Aplicar cambios reversibles solo en QA primero. No promover main ni esta rama hasta acreditar las puertas. Probar restore, monitoreo, privacidad, alta/recuperación y plan de hosting comercial.
5. Después de autorización documentada, piloto progresivo 10 → 25 → 100 clientes; registrar incidentes y criterio de reversión.

La prueba pública no envía credenciales ni mutaciones. Los resultados no equivalen a certificación bancaria ni autorización fiscal del SAT. El reporte detallado se entrega al propietario por canal privado.
