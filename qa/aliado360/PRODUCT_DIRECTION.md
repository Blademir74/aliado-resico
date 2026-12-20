# Aliado RESICO 360 — decisiones de producto y puerta comercial
Fecha: 19/12/2026, México. Estado: candidato QA; no servicio de cumplimiento autorizado.

## Observar
El problema recurrente es preparar un cierre mensual a partir de cobros y evidencia verificable, no solo timbrar. La Presidencia reportó 4,178,276 personas y micronegocios en RESICO en 2026 (dato de referencia, no clientes adquiribles). Fuente: https://www.gob.mx/presidencia/prensa/facilidades-beneficios-y-simplificacion-de-tramites-para-micro-y-pequenas-empresas-fortalecen-el-bienestar-presidenta-claudia-sheinbaum

Comparables anunciados, 19/12/2026: Kern Lite 149 MXN + IVA por mes, 10 timbres; Contarito RESICO 299 MXN por mes; hola Fer RESICO 599 MXN por RFC al mes. Alcances no equivalentes. Kern además oferta gestión de despachos; no reclamar exclusiva.
- https://www.pimanagement.com.mx/kern-lite
- https://contarito.com.mx/
- https://www.holafer.com.mx/

## Igualar
La primera versión comercial debe resolver un ciclo mensual real de una PF ordinaria con revisión de contador; las ventajas deben medirse en piloto. Personas morales, AGAPES, excepciones, IVA y cambios de régimen requieren reglas específicas. Un solo proyecto Supabase y una sola identidad de producto; no duplicar datos ni sustituir sin reconciliación el patrimonio de datos anterior.

## Mejorar
- Prioridad P0: unificar la lógica de cálculo de los ejercicios 2026/2027. Cierre mensual como flujo de producto.
- P0: identidad, permisos por contribuyente y por despacho, migrations aditivas compatibles con tablas reales; respaldar, comprobar conteos antes/después y verificar RLS con dos usuarios de prueba. Código debe ser reversible; no ejecutar transformaciones destructivas.
- P0: importación de XML y conciliación documentada de PUE, PPD, REP, notas de crédito, cancelaciones y discrepancias, IVA separado del ISR. Estado desconocido por defecto.
- P0: piloto cerrado PF con flujo completo, errores comprensibles, accesibilidad y exportación que el contador pueda revisar.
- P1: cuentas multi-RFC para despachos, invitaciones/revocación, tablero de cartera, vencimientos y colaboración. No compartir cuentas ni certificados.
- P1: descarga SAT, OCR y facturación real solo si se completa integración, seguridad, verificación de estado, acuerdos/proveedor y cuotas.
- P2: WhatsApp con consentimiento, notificaciones no sensibles, control de frecuencia, escalamiento a humano; IA no sustituye reglas versionadas.
- Decisión de alcance: piloto PF primero, no vender todo como listo desde la primera fecha. El producto conserva roadmap PM y otros módulos.

## Acreditar
Medir en 10 despachos y 50 contribuyentes sintéticos o participantes consentidos (objetivo de piloto, no resultados): completitud de cierre, errores de cálculo contra papel de trabajo profesional, tiempo mediano de tareas, consultas de soporte, retención mensual, costo por RFC. Requisito: cero diferencias fiscales inexplicadas en casos de aceptación, cero cruce de titulares, prueba de restauración, estado SAT visible como no consultado si no hay evidencia, observabilidad y políticas de datos. Informar alcance real.

## Autorizar
No iniciar venta ni cobrar hoy. Hipótesis de precio mensual para validar: esencial gratuito, personal $149, pro $299, despacho desde $799 (alcance y cupos por definir). Mostrar IVA y costo total antes de pago; presupuestar OCR, PAC, almacenamiento y soporte. No prometer ahorro de 15–20 h ni errores reducidos 4.1% sin medición, ni afirmar afiliación SAT. La publicidad puede crearse cuando el piloto inicial y alcance comercial sean acreditados; antes, solo página de lista de espera/piloto con transparencia si el dueño decide. Verificar marca, aviso de privacidad, términos, soporte, precios y cancelación. No despliegue sin puertas de seguridad y funcionalidad acordadas.

## Aprender
Registrar versiones fiscales, fuentes y pruebas. Reforma DOF 13/11/2026 vigente 01/01/2027: https://sidof.segob.gob.mx/notas/docFuente/5803758. La tabla mensual ordinaria conserva las tasas y amplía último rango de 3.5 a 5 MDP; otras reglas operativas se revisarán por vigencia. No confundir cálculo orientativo con dictamen ni declarar sin revisar.
