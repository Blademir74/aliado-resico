-- Sandbox first. Additive migration; do not alter existing rows or grant DELETE.
-- No private user/session data is returned by this API.
create schema aliado_security;
revoke all on schema aliado_security from public, anon, authenticated;
grant usage on schema aliado_security to authenticated;
create function aliado_security.active_session() returns boolean
language sql stable security definer set search_path = pg_catalog
as $$
 select coalesce((select auth.jwt()->>'is_anonymous'),'true') = 'false'
  and exists (
   select 1 from auth.sessions s
   where s.user_id = (select auth.uid())
   and s.id = case when (select auth.jwt()->>'session_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then (select (auth.jwt()->>'session_id')::uuid) else null end
   and (s.not_after is null or s.not_after > now())
  )
$$;
revoke all on function aliado_security.active_session() from public,anon,authenticated,service_role;
grant execute on function aliado_security.active_session() to authenticated;
-- Public wrapper is invoker only; underlying definer is in a non-exposed schema.
create function public.aliado_session_active() returns boolean
language sql stable security invoker set search_path = pg_catalog
as $$ select aliado_security.active_session() $$;
revoke all on function public.aliado_session_active() from public,anon,authenticated,service_role;
grant execute on function public.aliado_session_active() to authenticated;

-- Restrictive policies are ANDed with existing permissive policies.
-- Preserve all owner grants and old policies; don't introduce a new access path.
do $$
declare t text;
begin
 foreach t in array array['conversations','documents','diagnostic_results','fiscal_metrics','user_profiles','resico_monthly_closures'] loop
   execute format('create policy aliado_active_owner_guard on public.%I as restrictive for all to authenticated using (user_id = (select auth.uid()) and (select aliado_security.active_session())) with check (user_id = (select auth.uid()) and (select aliado_security.active_session()))',t);
 end loop;
end
$$;
create policy aliado_active_storage_guard on storage.objects as restrictive for all to authenticated
using (bucket_id <> 'carpeta-fiscal' or ((storage.foldername(name))[1] = (select auth.uid())::text and (select aliado_security.active_session())))
with check (bucket_id <> 'carpeta-fiscal' or ((storage.foldername(name))[1] = (select auth.uid())::text and (select aliado_security.active_session())));

-- One latest declared snapshot per owner, no fabricated historical year/profile.
alter table public.fiscal_metrics add column fiscal_year integer;
alter table public.fiscal_metrics add column fiscal_person text;
alter table public.fiscal_metrics add constraint aliado_metrics_period_person check (
 (fiscal_year is null and fiscal_person is null)
 or (fiscal_year is not null and fiscal_person is not null and fiscal_year in (2026,2027) and fiscal_person in ('PF','PM'))
);
-- Fiscal catalog access is authenticated; legacy grants for other catalogs aren't needed by anon.
revoke select on public.efos_watchlist, public.retention_matrix from anon;
