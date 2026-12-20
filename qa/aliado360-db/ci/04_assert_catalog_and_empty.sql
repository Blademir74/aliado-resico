-- Ejecutar en el proyecto CI efímero, después de ROLLBACK de 03.
do $qa$
declare c record; table_count integer; policy_count integer;
begin
  if current_database() <> 'aliado_rc3_ci' then raise exception 'wrong DB'; end if;
  select count(*) into table_count from pg_class cl join pg_namespace n on n.oid=cl.relnamespace where n.nspname='aliado360_qa' and cl.relkind='r';
  if table_count<>3 then raise exception 'expected 3 new tables, got %', table_count; end if;
  if has_schema_privilege('anon','aliado360_qa','USAGE') then raise exception 'anon schema access'; end if;
  if has_schema_privilege('service_role','aliado360_qa','USAGE') then raise exception 'service_role schema access'; end if;
  for c in select cl.oid,cl.relname,cl.relrowsecurity,cl.relforcerowsecurity from pg_class cl join pg_namespace n on n.oid=cl.relnamespace where n.nspname='aliado360_qa' and cl.relkind='r' loop
   if not c.relrowsecurity or not c.relforcerowsecurity then raise exception 'RLS missing %',c.relname; end if;
   if has_table_privilege('anon',c.oid,'SELECT') or has_table_privilege('anon',c.oid,'INSERT') then raise exception 'anon table access %',c.relname; end if;
   if not has_table_privilege('authenticated',c.oid,'SELECT') then raise exception 'auth select missing %',c.relname; end if;
   if has_table_privilege('authenticated',c.oid,'DELETE') or has_table_privilege('authenticated',c.oid,'TRUNCATE') or has_table_privilege('authenticated',c.oid,'TRIGGER') then raise exception 'excessive auth table privilege %',c.relname; end if;
   if has_column_privilege('authenticated',c.oid,'owner_id','UPDATE') or has_column_privilege('authenticated',c.oid,'owner_id','INSERT') then raise exception 'client owner mutation %',c.relname; end if;
  end loop;
  select count(*) into policy_count from pg_policies where schemaname='aliado360_qa';
  if policy_count<>8 or exists(select 1 from pg_policies where schemaname='aliado360_qa' and roles<>'{authenticated}'::name[]) then raise exception 'unexpected policy set'; end if;
  if (select count(*) from auth.users)<>0 or (select count(*) from aliado360_qa.fiscal_periods)<>0 or (select count(*) from aliado360_qa.cfdi_metadata)<>0 or (select count(*) from aliado360_qa.period_checklist)<>0 then raise exception 'fixture rollback incomplete'; end if;
end $qa$;
select 'QA_CATALOG_AND_ZERO_PERSISTENT_ROWS_OK' as result;
