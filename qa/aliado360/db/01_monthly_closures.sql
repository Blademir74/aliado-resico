-- RC5: new period entity in the existing project. No old tables, users or policies modified.
-- Do not run twice; fail if an object already exists.
create table public.resico_monthly_closures (
 user_id uuid not null default auth.uid() references auth.users(id) on delete restrict deferrable initially immediate,
 period_start date not null,
 pue_cents bigint not null,
 ppd_cents bigint not null,
 prior_cents bigint not null,
 retained_cents bigint not null,
 sat_cents bigint,
 ordinary boolean not null,
 reconciled boolean not null,
 revision integer not null default 1 check(revision > 0),
 updated_at timestamptz not null default now(),
 primary key(user_id,period_start),
 constraint resico_close_month check(extract(day from period_start)=1 and period_start between date '2026-01-01' and date '2027-12-01'),
 constraint resico_close_amounts check(
   pue_cents between 0 and case when period_start<date '2027-01-01' then 350000000 else 500000000 end
   and ppd_cents between 0 and case when period_start<date '2027-01-01' then 350000000 else 500000000 end
   and prior_cents between 0 and case when period_start<date '2027-01-01' then 350000000 else 500000000 end
   and retained_cents between 0 and case when period_start<date '2027-01-01' then 350000000 else 500000000 end
   and (sat_cents is null or sat_cents between 0 and case when period_start<date '2027-01-01' then 350000000 else 500000000 end)
   and (extract(month from period_start)<>1 or prior_cents=0)
 )
);
comment on table public.resico_monthly_closures is 'Captura autodeclarada por periodo. No declaración, CFDI verificado ni acreditación SAT. user_id identifica titular único durante piloto.';
alter table public.resico_monthly_closures enable row level security;
alter table public.resico_monthly_closures force row level security;
revoke all on public.resico_monthly_closures from public,anon,authenticated,service_role;
grant select on public.resico_monthly_closures to authenticated;
grant insert(period_start,pue_cents,ppd_cents,prior_cents,retained_cents,sat_cents,ordinary,reconciled) on public.resico_monthly_closures to authenticated;
grant update(pue_cents,ppd_cents,prior_cents,retained_cents,sat_cents,ordinary,reconciled) on public.resico_monthly_closures to authenticated;
create policy rc5_owner_select on public.resico_monthly_closures for select to authenticated
using(user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
create policy rc5_owner_insert on public.resico_monthly_closures for insert to authenticated
with check(user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
create policy rc5_owner_update on public.resico_monthly_closures for update to authenticated
using(user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false')
with check(user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
create function public.rc5_closure_revision() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 new.revision:=old.revision+1;
 new.updated_at:=pg_catalog.now();
 return new;
end
$$;
revoke all on function public.rc5_closure_revision() from public,anon,authenticated,service_role;
create trigger rc5_closure_revision before update on public.resico_monthly_closures for each row execute function public.rc5_closure_revision();
