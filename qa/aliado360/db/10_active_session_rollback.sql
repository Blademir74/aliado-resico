-- Operator rollback of access guard only, after explicitly approving incident response.
-- New metric metadata retained: dropping it could destroy user input. No data deletes.
drop policy if exists aliado_active_storage_guard on storage.objects;
do $$
declare t text;
begin
 foreach t in array array['conversations','documents','diagnostic_results','fiscal_metrics','user_profiles','resico_monthly_closures'] loop
   execute format('drop policy if exists aliado_active_owner_guard on public.%I',t);
 end loop;
end
$$;
drop function if exists public.aliado_session_active();
drop function if exists aliado_security.active_session();
drop schema if exists aliado_security;
-- Do not restore anonymous catalog grants automatically; review the intended access.
