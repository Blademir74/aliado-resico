-- CI only, after legacy stub/hardening. Claims are doubles, not real signed JWTs.
do $$ begin if current_database()<>'aliado_rc5_ci' then raise exception 'CI ONLY'; end if; end $$;
create table auth.sessions(id uuid primary key,user_id uuid not null references auth.users(id),not_after timestamptz);
alter table public.documents add column user_id uuid;
alter table public.diagnostic_results add column user_id uuid;
alter table public.user_profiles add column user_id uuid;
alter table public.fiscal_metrics add column user_id uuid;
create schema storage;
grant usage on schema storage to authenticated;
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text not null,name text not null);
alter table storage.objects enable row level security;
grant select,insert,update,delete on storage.objects to authenticated;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name,'/') $$;
create policy own_storage on storage.objects for all to authenticated using((storage.foldername(name))[1]=auth.uid()::text) with check((storage.foldername(name))[1]=auth.uid()::text);
insert into auth.users(id) values('dddddddd-dddd-4ddd-8ddd-dddddddddddd');
insert into auth.sessions values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','cccccccc-cccc-4ccc-8ccc-cccccccccccc',null),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','dddddddd-dddd-4ddd-8ddd-dddddddddddd',null);
