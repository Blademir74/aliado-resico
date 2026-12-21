begin;
set local lock_timeout='3s';
set local statement_timeout='20s';
do $qa$ begin
 if (select count(*) from auth.users)<>1 then raise exception 'Expected single test account; stop'; end if;
 if exists(select 1 from public.conversations where id='aliado_security_qa_20261221') or exists(select 1 from public.audit_log where record_id='aliado_security_qa_20261221') then raise exception 'fixture collision'; end if;
end $qa$;
select set_config('request.jwt.claim.sub',(select id::text from auth.users limit 1),true);
select set_config('request.jwt.claims',(select jsonb_build_object('sub',id,'role','authenticated','is_anonymous',false)::text from auth.users limit 1),true);
set local role authenticated;
do $qa$ begin
 insert into public.conversations(id,user_id,message_text,intent) values ('aliado_security_qa_20261221',auth.uid(),'fixture QA no fiscal','qa_security_test');
 update public.conversations set message_text='fixture QA actualizada' where id='aliado_security_qa_20261221';
 if not exists(select 1 from public.conversations where id='aliado_security_qa_20261221' and message_text='fixture QA actualizada') then raise exception 'own update failed'; end if;
 delete from public.conversations where id='aliado_security_qa_20261221';
end $qa$;
reset role;
do $qa$ begin
 if exists(select 1 from public.conversations where id='aliado_security_qa_20261221') then raise exception 'fixture still exists'; end if;
 if (select count(*) from public.audit_log where record_id='aliado_security_qa_20261221' and table_name='conversations' and action in ('INSERT','UPDATE','DELETE'))<>3 then raise exception 'audit events not generated'; end if;
end $qa$;
select 'LEGACY_AUDIT_CRUD_ROLLBACK_OK' as result;
rollback;
