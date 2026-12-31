-- CI only. Real sandbox A/B separately credited.
do $$ begin if current_database()<>'aliado_rc5_ci' then raise exception 'CI ONLY'; end if; end $$;
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","is_anonymous":false,"session_id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"}',true);
select set_config('request.jwt.claim.sub','cccccccc-cccc-4ccc-8ccc-cccccccccccc',true);
do $$ begin
 if not public.aliado_session_active() then raise exception 'active owner blocked'; end if;
end $$;
insert into public.conversations(id,user_id,message_text,intent) values('rc11-a','cccccccc-cccc-4ccc-8ccc-cccccccccccc','synthetic','qa');
insert into storage.objects(bucket_id,name) values('carpeta-fiscal','cccccccc-cccc-4ccc-8ccc-cccccccccccc/2027/01/fixture.png');
select set_config('request.jwt.claims','{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","is_anonymous":false,"session_id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"}',true);
select set_config('request.jwt.claim.sub','dddddddd-dddd-4ddd-8ddd-dddddddddddd',true);
do $$ begin
 if not public.aliado_session_active() then raise exception 'B active'; end if;
 if exists(select 1 from public.conversations where id='rc11-a') or exists(select 1 from storage.objects) then raise exception 'cross-owner data'; end if;
end $$;
reset role;
delete from auth.sessions where id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","is_anonymous":false,"session_id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"}',true);
select set_config('request.jwt.claim.sub','cccccccc-cccc-4ccc-8ccc-cccccccccccc',true);
do $$ begin
 if public.aliado_session_active() or exists(select 1 from public.conversations where id='rc11-a') or exists(select 1 from storage.objects) then raise exception 'revoked session replay'; end if;
end $$;
rollback;
select 'RC11_SESSION_GUARD_CI_PASS' as result;
