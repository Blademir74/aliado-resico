-- Solo administrar el QA autorizado. Transacción explícita; NO CREAR usuarios.
-- UUID sintéticos que no corresponden a usuarios persistentes: FK diferida y ROLLBACK.
-- Simula claims en SQL bajo roles; no acredita verificación criptográfica del JWT por el API.
begin;
set local lock_timeout = '3s';
set local statement_timeout = '20s';
set constraints all deferred;
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated","is_anonymous":false}',true);
do $qa$
begin
  if (select auth.uid()) is distinct from 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid then raise exception 'QA claims A misconfigured'; end if;
  insert into aliado360_qa.fiscal_periods(period_start,taxpayer_type,reported_collected_cents) values('2026-12-01','PF',100000);
  insert into aliado360_qa.cfdi_metadata(period_start,cfdi_uuid,direction,cfdi_type,payment_method,currency,total,issued_at)
    values('2026-12-01','11111111-1111-4111-8111-111111111111','Emitido','I','PUE','MXN',1000,'2026-12-01 12:00');
  insert into aliado360_qa.period_checklist(period_start,item_code,self_reported_done) values('2026-12-01','BUZON',false);
  update aliado360_qa.period_checklist set self_reported_done=true where period_start='2026-12-01' and item_code='BUZON';
  if (select count(*) from aliado360_qa.fiscal_periods) <>1 then raise exception 'A: own period read failed'; end if;
  if (select count(*) from aliado360_qa.cfdi_metadata) <>1 then raise exception 'A: own CFDI read failed'; end if;
  if (select count(*) from aliado360_qa.period_checklist where self_reported_done) <>1 then raise exception 'A: own checklist update failed'; end if;
  begin
    insert into aliado360_qa.fiscal_periods(owner_id,period_start,taxpayer_type) values('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','2026-11-01','PF');
    raise exception 'A: explicit foreign owner allowed';
  exception when insufficient_privilege then null; end;
  begin
    update aliado360_qa.fiscal_periods set owner_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    raise exception 'A: owner reassignment allowed';
  exception when insufficient_privilege then null; end;
  begin
    delete from aliado360_qa.fiscal_periods; raise exception 'A: delete allowed';
  exception when insufficient_privilege then null; end;
  begin
    insert into aliado360_qa.fiscal_periods(period_start,taxpayer_type,reported_collected_cents) values('2026-11-01','PF',-1);
    raise exception 'A: negative amount allowed';
  exception when check_violation then null; end;
  begin
    insert into aliado360_qa.cfdi_metadata(period_start,cfdi_uuid,direction,cfdi_type,payment_method,currency,total,issued_at)
     values('2026-12-01','11111111-1111-4111-8111-111111111111','Emitido','I','PUE','MXN',1000,'2026-12-01 12:00');
    raise exception 'A: duplicate CFDI allowed';
  exception when unique_violation then null; end;
  begin
    insert into aliado360_qa.cfdi_metadata(period_start,cfdi_uuid,direction,cfdi_type,payment_method,currency,total,issued_at)
     values('2026-12-01','22222222-2222-4222-8222-222222222222','Emitido','I','PUE','MXN',1000,'2026-11-30 12:00');
    raise exception 'A: CFDI outside period allowed';
  exception when check_violation then null; end;
end $qa$;

select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',true);
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","is_anonymous":false}',true);
do $qa$
declare n integer;
begin
  if (select auth.uid()) is distinct from 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid then raise exception 'QA claims B misconfigured'; end if;
  if (select count(*) from aliado360_qa.fiscal_periods)<>0 or (select count(*) from aliado360_qa.cfdi_metadata)<>0 or (select count(*) from aliado360_qa.period_checklist)<>0 then raise exception 'B: foreign read possible'; end if;
  update aliado360_qa.fiscal_periods set reported_collected_cents=999999 where period_start='2026-12-01'; get diagnostics n=row_count;
  if n<>0 then raise exception 'B: foreign update possible'; end if;
  begin
    insert into aliado360_qa.period_checklist(period_start,item_code,self_reported_done) values('2026-12-01','CFDI',true);
    raise exception 'B: foreign parent reference allowed';
  exception when foreign_key_violation then null; end;
  insert into aliado360_qa.fiscal_periods(period_start,taxpayer_type) values('2026-12-01','PM');
  if (select count(*) from aliado360_qa.fiscal_periods)<>1 then raise exception 'B: own period read failed'; end if;
end $qa$;

select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated","is_anonymous":true}',true);
do $qa$
begin
  if (select count(*) from aliado360_qa.fiscal_periods)<>0 then raise exception 'Anonymous auth session read allowed'; end if;
  begin
    insert into aliado360_qa.fiscal_periods(period_start,taxpayer_type) values('2027-01-01','PF');
    raise exception 'Anonymous auth session insert allowed';
  exception when insufficient_privilege then null; end;
end $qa$;
reset role;
set local role anon;
do $qa$
begin
  begin
    perform count(*) from aliado360_qa.fiscal_periods;
    raise exception 'Anonymous role read allowed';
  exception when insufficient_privilege then null; end;
end $qa$;
reset role;
select 'QA_RLS_TESTS_OK_ROLLBACK' as result;
rollback;
