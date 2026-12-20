-- CI efímera únicamente. NO ejecutar en Supabase ni en una instalación existente.
do $ci$
begin
 if current_database() <> 'aliado_rc3_ci' then raise exception 'WRONG DATABASE: CI only'; end if;
 if exists(select 1 from pg_namespace where nspname in ('auth','aliado360_qa')) then raise exception 'Database not fresh'; end if;
end $ci$;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key);
-- Dobles explícitos para probar semántica SQL; no son Supabase Auth ni validan tokens.
create function auth.jwt() returns jsonb language sql stable set search_path=pg_catalog as
$stub$ select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb) $stub$;
create function auth.uid() returns uuid language sql stable set search_path=pg_catalog as
$stub$ select coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),auth.jwt()->>'sub')::uuid $stub$;
revoke all on schema auth from public;
revoke all on all functions in schema auth from public;
grant usage on schema auth to authenticated,anon;
grant execute on function auth.uid(),auth.jwt() to authenticated,anon;
