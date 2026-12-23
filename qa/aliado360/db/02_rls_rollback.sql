-- On same connection; no test user or data persisted, simulated SQL claims (not JWT).
begin;
set local lock_timeout='3s';
set local statement_timeout='20s';
set constraints all deferred;
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated","is_anonymous":false}',true);
do $$
begin
 if (select auth.uid()) is distinct from 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid then raise exception 'claims A'; end if;
 insert into public.resico_monthly_closures(period_start,pue_cents,ppd_cents,prior_cents,retained_cents,ordinary,reconciled) values('2026-12-01',3000000,2000000,0,0,true,true);
 if (select count(*) from public.resico_monthly_closures where period_start='2026-12-01')<>1 then raise exception 'own read';end if;
 update public.resico_monthly_closures set pue_cents=3000001 where period_start='2026-12-01' and revision=1;
 if (select revision from public.resico_monthly_closures where period_start='2026-12-01')<>2 then raise exception 'revision';end if;
 begin
 insert into public.resico_monthly_closures(user_id,period_start,pue_cents,ppd_cents,prior_cents,retained_cents,ordinary,reconciled) values('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','2026-11-01',0,0,0,0,true,true);
 raise exception 'foreign insert'; exception when insufficient_privilege then null; end;
 begin
 update public.resico_monthly_closures set user_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
 raise exception 'foreign owner'; exception when insufficient_privilege then null; end;
 begin
 update public.resico_monthly_closures set revision=8;
 raise exception 'revision tampering'; exception when insufficient_privilege then null; end;
 begin
 delete from public.resico_monthly_closures;raise exception 'delete allowed'; exception when insufficient_privilege then null;end;
 begin
 update public.resico_monthly_closures set pue_cents=-1;raise exception 'negative allowed';exception when check_violation then null;end;
 begin
 insert into public.resico_monthly_closures(period_start,pue_cents,ppd_cents,prior_cents,retained_cents,ordinary,reconciled) values('2026-12-01',0,0,0,0,true,true);
 raise exception 'duplicate allowed';exception when unique_violation then null;end;
end $$;
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',true);
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","is_anonymous":false}',true);
do $$
declare n int;
begin
 if (select auth.uid()) is distinct from 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid then raise exception 'claims B'; end if;
 if (select count(*) from public.resico_monthly_closures)<>0 then raise exception 'cross read';end if;
 update public.resico_monthly_closures set pue_cents=0;get diagnostics n=row_count;if n<>0 then raise exception 'cross update';end if;
 insert into public.resico_monthly_closures(period_start,pue_cents,ppd_cents,prior_cents,retained_cents,ordinary,reconciled) values('2026-12-01',0,0,0,0,true,true);
 if (select count(*) from public.resico_monthly_closures)<>1 then raise exception 'B own read';end if;
end $$;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated","is_anonymous":true}',true);
do $$
begin
 if (select count(*) from public.resico_monthly_closures)<>0 then raise exception 'anonymous login';end if;
 begin
 insert into public.resico_monthly_closures(period_start,pue_cents,ppd_cents,prior_cents,retained_cents,ordinary,reconciled) values('2026-11-01',0,0,0,0,true,true);
 raise exception 'anonymous insert';exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role anon;
do $$ begin begin perform count(*) from public.resico_monthly_closures;raise exception 'anon access';exception when insufficient_privilege then null;end;end $$;
reset role;
select 'RC5_RLS_REVISION_ROLLBACK_OK' as result;
rollback;
