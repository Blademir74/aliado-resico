do $$
declare c record;
begin
 select cl.oid,cl.relrowsecurity,cl.relforcerowsecurity into strict c from pg_class cl join pg_namespace n on n.oid=cl.relnamespace where n.nspname='public' and cl.relname='resico_monthly_closures';
 if not c.relrowsecurity or not c.relforcerowsecurity or has_table_privilege('anon',c.oid,'SELECT') or has_table_privilege('authenticated',c.oid,'DELETE') or has_table_privilege('authenticated',c.oid,'TRUNCATE') or has_column_privilege('authenticated',c.oid,'user_id','INSERT') or has_column_privilege('authenticated',c.oid,'revision','UPDATE') then raise exception 'unsafe grants';end if;
 if (select count(*) from public.resico_monthly_closures)<>0 or (select count(*) from auth.users)<>0 then raise exception 'rollback failed';end if;
 if (select count(*) from pg_policies where schemaname='public' and tablename='resico_monthly_closures')<>3 then raise exception 'policies';end if;
end $$;
select 'RC5_ZERO_ROWS_AND_GRANTS_OK' as result;
