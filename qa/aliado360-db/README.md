# Aliado RESICO 360 | RC3: contrato de datos QA

Candidatura aditiva, aislada de las tablas de aplicación histórica. No usar en producción.
No hay datos personales, secretos, keys, URLs de proyecto ni detalles de auditoría privada en esta carpeta.

## Metodología

- **Observar:** inventario, conteo exacto, permisos, políticas, funciones, almacenamiento e índices.
- **Igualar:** esquema dedicado `aliado360_qa` exclusivamente bajo autorización del propietario. No se añade a la configuración de exposición de Data API. No se alteran las tablas de `public`, cuentas de `auth` ni archivos `storage`.
- **Mejorar:** tres tablas de periodos, metadatos de CFDI y tareas de revisión. Propiedad por identidad autenticada, FK compuesta por titular/periodo, unicidad por titular/UUID, mínimo privilegio, ninguna llave privada o documento real almacenados. Los importes de periodos son acumulados declarados en centavos, no son una validación SAT ni se suman entre meses.
- **Acreditar:** ejecutar `02_verify_qa.sql` después de la creación; ejecutar `03_test_rls_rollback.sql` únicamente como administrador de QA en una sola sesión. El test no crea usuarios y difiere la FK de propietario dentro de una transacción que termina en ROLLBACK. Conserva los resultados del catálogo y el indicador de prueba; confirmar conteos cero después del rollback. Las pruebas de roles/claims SQL no son pruebas de JWT criptográfico ni del API.
- **Autorizar:** no ejecutar 01 ni exponer el esquema hasta tener autorización concreta y comprobación del destino. Posteriormente, revisar Auth, REST, políticas, contadores, cifrado, sesión y 19 medidas. El código legado permanece intacto. Los accesos de despacho se diseñarán mediante invitaciones y roles por contribuyente, sin delegación amplia.
- **Aprender:** revisar resultados, documentar desviaciones y versionar el contrato. No registrar datos fiscales reales en Git o CI.

## Uso y reversibilidad
`01_schema_qa_candidate.sql` es candidata, no migración instalada. La creación debe fallar si el esquema ya existe: no sustituye ni borra objetos.
No habilita el esquema para Data API; primero validar catálogo y permisos, después preparar integración separada.
Para retirada, confirmar que todas las tablas están vacías y obtener autorización del propietario antes de eliminar el esquema nuevo. No contiene rollback destructivo automático.

## Referencias
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/api/securing-your-api
- https://www.postgresql.org/docs/current/ddl-rowsecurity.html

## Igualación CI (remota, aislada del proyecto del usuario)
El pipeline `.github/workflows/aliado-rc3-db-qa.yml` crea una instancia efímera PostgreSQL 17.6 y ejecuta los scripts con dobles de auth.uid/auth.jwt (sin credenciales ni conexiones a Supabase). El contenido de `ci/00_auth_stub.sql` nunca se ejecuta sobre Supabase. La prueba acredita semántica de PostgreSQL, integridad de propietario y rollback, no JWT reales ni autorización de Data API. No hay esquema publicado.
