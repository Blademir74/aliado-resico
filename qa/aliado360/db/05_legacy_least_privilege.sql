-- Hardening incremental. No datos, no tablas, no usuarios ni políticas modificados.
-- Ejecutar una sola vez, después de la acreditación del pipeline.
do $hardening$
begin
 perform set_config('lock_timeout','3s',true);
 perform set_config('statement_timeout','20s',true);
 if (select count(*) from pg_proc p join pg_namespace n on p.pronamespace=n.oid where n.nspname='public' and p.proname in ('apply_resico_risk_level','fn_audit_fiscal_change','fn_audit_trigger','fn_documents_updated_at','fn_fiscal_updated_at','fn_set_updated_at','fn_set_user_id','fn_update_timestamp','set_updated_at','set_user_id','update_updated_at_column') and p.pronargs=0 and p.prorettype='trigger'::regtype and p.proconfig is null)<>11 then raise exception 'legacy function baseline changed'; end if;
 if (select count(*) from pg_class c join pg_namespace n on c.relnamespace=n.oid where n.nspname='public' and c.relkind='r' and c.relrowsecurity and c.relname in ('audit_log','conversations','diagnostic_results','documents','efos_watchlist','fiscal_metrics','fiscal_metrics_backup_20260720','isr_rates_resico','retention_matrix','user_profiles'))<>10 then raise exception 'legacy table baseline changed'; end if;
alter function public.apply_resico_risk_level() set search_path = pg_catalog;
alter function public.fn_audit_fiscal_change() set search_path = pg_catalog;
alter function public.fn_audit_trigger() set search_path = pg_catalog;
alter function public.fn_documents_updated_at() set search_path = pg_catalog;
alter function public.fn_fiscal_updated_at() set search_path = pg_catalog;
alter function public.fn_set_updated_at() set search_path = pg_catalog;
alter function public.fn_set_user_id() set search_path = pg_catalog;
alter function public.fn_update_timestamp() set search_path = pg_catalog;
alter function public.set_updated_at() set search_path = pg_catalog;
alter function public.set_user_id() set search_path = pg_catalog;
alter function public.update_updated_at_column() set search_path = pg_catalog;
revoke execute on function public.fn_audit_fiscal_change() from public, anon, authenticated;
revoke execute on function public.fn_audit_trigger() from public, anon, authenticated;
revoke execute on function public.fn_set_user_id() from public, anon, authenticated;
revoke execute on function public.set_user_id() from public, anon, authenticated;
-- RLS no aplica a TRUNCATE; clientes no necesitan DDL ni referencias.
revoke truncate, trigger, references on table public.audit_log, public.conversations, public.diagnostic_results, public.documents, public.efos_watchlist, public.fiscal_metrics, public.fiscal_metrics_backup_20260720, public.isr_rates_resico, public.retention_matrix, public.user_profiles from public,anon,authenticated;
-- Auditoría y copia histórica: solo administración. Ya tenían acceso de cliente denegado por RLS.
revoke all on table public.audit_log,public.fiscal_metrics_backup_20260720 from public,anon,authenticated;
-- Catálogos de referencia: conservar SELECT si existe, nunca permitir mutación desde cliente.
revoke insert, update, delete on table public.efos_watchlist,public.isr_rates_resico,public.retention_matrix from public,anon,authenticated;
end $hardening$;
