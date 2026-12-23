-- CI only: abridged schema, exact observed trigger bodies (no data).
do $$ begin if current_database()<>'aliado_rc5_ci' then raise exception 'CI ONLY'; end if; end $$;
insert into auth.users(id) values('cccccccc-cccc-4ccc-8ccc-cccccccccccc');
create table public.audit_log(id uuid primary key default gen_random_uuid(),user_id uuid references auth.users(id),table_name text not null,record_id text not null,action text not null,old_data jsonb,new_data jsonb,performed_by text default current_user,performed_at timestamptz default now());
create table public.conversations(id text primary key,user_id uuid not null references auth.users(id),message_text text not null,intent text not null);
create table public.documents(id text primary key);
create table public.fiscal_metrics(id text primary key,updated_at timestamptz);
create table public.diagnostic_results(id text primary key);
create table public.efos_watchlist(id text primary key);
create table public.fiscal_metrics_backup_20260720(id text primary key);
create table public.isr_rates_resico(id text primary key);
create table public.retention_matrix(id text primary key);
create table public.user_profiles(id text primary key);
alter table public.audit_log enable row level security; grant all on public.audit_log to anon,authenticated,service_role;
alter table public.conversations enable row level security; grant all on public.conversations to anon,authenticated,service_role;
alter table public.diagnostic_results enable row level security; grant all on public.diagnostic_results to anon,authenticated,service_role;
alter table public.documents enable row level security; grant all on public.documents to anon,authenticated,service_role;
alter table public.efos_watchlist enable row level security; grant all on public.efos_watchlist to anon,authenticated,service_role;
alter table public.fiscal_metrics enable row level security; grant all on public.fiscal_metrics to anon,authenticated,service_role;
alter table public.fiscal_metrics_backup_20260720 enable row level security; grant all on public.fiscal_metrics_backup_20260720 to anon,authenticated,service_role;
alter table public.isr_rates_resico enable row level security; grant all on public.isr_rates_resico to anon,authenticated,service_role;
alter table public.retention_matrix enable row level security; grant all on public.retention_matrix to anon,authenticated,service_role;
alter table public.user_profiles enable row level security; grant all on public.user_profiles to anon,authenticated,service_role;
create policy own_conversations on public.conversations for all to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
create policy efos_read on public.efos_watchlist for select to authenticated using(true);
CREATE OR REPLACE FUNCTION public.apply_resico_risk_level()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  new.cumulative_income := coalesce(new.cumulative_income, 0);
  new.annual_limit := coalesce(new.annual_limit, 3500000);

  new.risk_level := case
    when new.cumulative_income >= new.annual_limit * 0.94 then 'EXPULSION'
    when new.cumulative_income >= new.annual_limit * 0.90 then 'RIESGO_ALTO'
    when new.cumulative_income >= new.annual_limit * 0.80 then 'PREVENTIVO'
    else 'SEGURO'
  end;

  return new;
end;
$function$;
grant execute on function public.apply_resico_risk_level() to anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.fn_audit_fiscal_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  IF TG_TABLE_NAME = 'fiscal_metrics' THEN
    INSERT INTO public.audit_log (table_name, record_id, action, old_data, new_data, performed_by, performed_at, fiscal_context)
    VALUES (
      TG_TABLE_NAME, NEW.id::TEXT, TG_OP,
      CASE WHEN TG_OP IN ('UPDATE','DELETE') THEN to_jsonb(OLD) END,
      CASE WHEN TG_OP IN ('INSERT','UPDATE') THEN to_jsonb(NEW) END,
      auth.uid()::TEXT, NOW(),
      jsonb_build_object('income_ytd', NEW.income_ytd, 'alert_level', NEW.alert_level, 'fiscal_reference', 'CFF Art. 17-K, 86-C | LISR Art. 113-E')
    );
  END IF;
  RETURN NULL;
END;
$function$;
grant execute on function public.fn_audit_fiscal_change() to anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.fn_audit_trigger()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    IF TG_OP = 'DELETE' THEN
        INSERT INTO public.audit_log (user_id, table_name, record_id, action, old_data)
        VALUES (auth.uid(), TG_TABLE_NAME, OLD.id::TEXT, 'DELETE', to_jsonb(OLD));
        RETURN OLD;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO public.audit_log (user_id, table_name, record_id, action, old_data, new_data)
        VALUES (auth.uid(), TG_TABLE_NAME, NEW.id::TEXT, 'UPDATE', to_jsonb(OLD), to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'INSERT' THEN
        INSERT INTO public.audit_log (user_id, table_name, record_id, action, new_data)
        VALUES (auth.uid(), TG_TABLE_NAME, NEW.id::TEXT, 'INSERT', to_jsonb(NEW));
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$function$;
grant execute on function public.fn_audit_trigger() to anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.fn_documents_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;
grant execute on function public.fn_documents_updated_at() to anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.fn_fiscal_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;
grant execute on function public.fn_fiscal_updated_at() to anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.fn_set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;
grant execute on function public.fn_set_updated_at() to anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.fn_set_user_id()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN NEW.user_id := auth.uid(); RETURN NEW; END;
$function$;
grant execute on function public.fn_set_user_id() to anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.fn_update_timestamp()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;
grant execute on function public.fn_update_timestamp() to anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;
grant execute on function public.set_updated_at() to anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.set_user_id()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  NEW.user_id := auth.uid();
  RETURN NEW;
END;
$function$;
grant execute on function public.set_user_id() to anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;
grant execute on function public.update_updated_at_column() to anon,authenticated,service_role;
create trigger trg_audit_conversations after insert or update or delete on public.conversations for each row execute function public.fn_audit_trigger();
create trigger trg_audit_documents after insert or update or delete on public.documents for each row execute function public.fn_audit_trigger();
create trigger trg_audit_fiscal_metrics after insert or update or delete on public.fiscal_metrics for each row execute function public.fn_audit_trigger();
create trigger trg_fiscal_updated before update on public.fiscal_metrics for each row execute function public.fn_fiscal_updated_at();
