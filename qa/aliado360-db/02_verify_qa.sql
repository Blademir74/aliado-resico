-- Revisión de catálogo, solo lectura; no retorna datos de usuarios.
select n.nspname as schema_name,c.relname as table_name,
  c.relrowsecurity as rls,c.relforcerowsecurity as force_rls,
  has_table_privilege('anon',c.oid,'SELECT') as anon_select,
  has_table_privilege('authenticated',c.oid,'TRUNCATE') as auth_truncate,
  has_table_privilege('authenticated',c.oid,'DELETE') as auth_delete,
  has_column_privilege('authenticated',c.oid,'owner_id','UPDATE') as auth_change_owner
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='aliado360_qa' and c.relkind='r' order by c.relname;

select schemaname,tablename,policyname,cmd,roles
from pg_policies where schemaname='aliado360_qa' order by tablename,policyname;
