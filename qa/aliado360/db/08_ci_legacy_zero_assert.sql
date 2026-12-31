-- CI only: ensure synthetic legacy rows rolled back.
do $ci_zero$
begin
 if current_database()<>'aliado_rc5_ci' then raise exception 'CI ONLY'; end if;
 if (select count(*) from public.conversations)<>0 or (select count(*) from public.audit_log)<>0 then raise exception 'fixture residue'; end if;
end $ci_zero$;
select 'LEGACY_ZERO_FIXTURES_OK' as result;
