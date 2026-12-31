-- Aliado RESICO 360 RC3. Candidata aditiva de QA, no producción.
-- Precondición: autorización del dueño, proyecto QA confirmado, esquema inexistente.
-- No se modifica public, auth, storage ni configuración de exposición de la API.
-- No ejecutar en producción. No contiene datos fiscales reales.
create schema aliado360_qa;
revoke all on schema aliado360_qa from public, anon, authenticated, service_role;
grant usage on schema aliado360_qa to authenticated;

create table aliado360_qa.fiscal_periods (
  owner_id uuid not null default auth.uid(),
  period_start date not null,
  taxpayer_type text not null check (taxpayer_type in ('PF','PM')),
  reported_collected_cents bigint not null default 0
    check (reported_collected_cents between 0 and 100000000000000),
  created_at timestamptz not null default now(),
  primary key (owner_id, period_start),
  constraint fiscal_periods_owner_fk foreign key (owner_id)
    references auth.users(id) on delete restrict deferrable initially immediate,
  constraint fiscal_periods_month_start check (
    extract(day from period_start)=1 and period_start between date '2026-01-01' and date '2100-12-01'
  )
);
comment on column aliado360_qa.fiscal_periods.reported_collected_cents is
  'Monto acumulado declarado/capturado por el usuario en centavos MXN; no verificado por SAT. No sumar acumulados mensuales.';

create table aliado360_qa.cfdi_metadata (
  owner_id uuid not null default auth.uid(),
  period_start date not null,
  cfdi_uuid uuid not null,
  direction text not null check (direction in ('Emitido','Recibido')),
  cfdi_type text not null check (cfdi_type in ('I','E','P','N','T')),
  payment_method text not null check (payment_method in ('PUE','PPD','N/A')),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  total numeric(21,6) not null check (total >= 0 and total <= 999999999999999.999999),
  issued_at timestamp without time zone not null,
  created_at timestamptz not null default now(),
  primary key(owner_id,cfdi_uuid),
  foreign key(owner_id,period_start) references aliado360_qa.fiscal_periods(owner_id,period_start) on delete restrict,
  constraint cfdi_metadata_period_consistent check (
      issued_at >= period_start::timestamp
      and issued_at < (period_start + interval '1 month')::timestamp
  )
);
comment on table aliado360_qa.cfdi_metadata is
  'Metadatos importados, no validez SAT ni conciliación de cobro; sin XML, RFC, archivos ni e.firma.';
create index cfdi_metadata_owner_period_idx on aliado360_qa.cfdi_metadata(owner_id,period_start);

create table aliado360_qa.period_checklist (
  owner_id uuid not null default auth.uid(),
  period_start date not null,
  item_code text not null check (item_code in ('BUZON','EFIRMA','DATOS_FISCALES','CFDI','CONTADOR')),
  self_reported_done boolean not null default false,
  created_at timestamptz not null default now(),
  primary key(owner_id,period_start,item_code),
  foreign key(owner_id,period_start) references aliado360_qa.fiscal_periods(owner_id,period_start) on delete restrict
);
comment on column aliado360_qa.period_checklist.self_reported_done is
  'Autodeclaración. No prueba validación por el SAT ni auditoría fiscal.';

alter table aliado360_qa.fiscal_periods enable row level security;
alter table aliado360_qa.cfdi_metadata enable row level security;
alter table aliado360_qa.period_checklist enable row level security;
alter table aliado360_qa.fiscal_periods force row level security;
alter table aliado360_qa.cfdi_metadata force row level security;
alter table aliado360_qa.period_checklist force row level security;

revoke all on all tables in schema aliado360_qa from public, anon, authenticated, service_role;
-- Privilegios por columna. El cliente no puede enviar owner_id ni cambiar fechas/IDs.
grant select on aliado360_qa.fiscal_periods to authenticated;
grant insert(period_start,taxpayer_type,reported_collected_cents) on aliado360_qa.fiscal_periods to authenticated;
grant update(taxpayer_type,reported_collected_cents) on aliado360_qa.fiscal_periods to authenticated;
grant select on aliado360_qa.cfdi_metadata to authenticated;
grant insert(period_start,cfdi_uuid,direction,cfdi_type,payment_method,currency,total,issued_at) on aliado360_qa.cfdi_metadata to authenticated;
grant select on aliado360_qa.period_checklist to authenticated;
grant insert(period_start,item_code,self_reported_done) on aliado360_qa.period_checklist to authenticated;
grant update(self_reported_done) on aliado360_qa.period_checklist to authenticated;

-- Propiedad verificable, exclusivamente sesiones no anónimas del rol authenticated.
-- auth.uid() y auth.jwt() se evalúan por sentencia con subconsulta.
create policy fiscal_periods_select on aliado360_qa.fiscal_periods for select to authenticated
using (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
create policy fiscal_periods_insert on aliado360_qa.fiscal_periods for insert to authenticated
with check (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
create policy fiscal_periods_update on aliado360_qa.fiscal_periods for update to authenticated
using (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false')
with check (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
create policy cfdi_metadata_select on aliado360_qa.cfdi_metadata for select to authenticated
using (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
create policy cfdi_metadata_insert on aliado360_qa.cfdi_metadata for insert to authenticated
with check (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
create policy period_checklist_select on aliado360_qa.period_checklist for select to authenticated
using (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
create policy period_checklist_insert on aliado360_qa.period_checklist for insert to authenticated
with check (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
create policy period_checklist_update on aliado360_qa.period_checklist for update to authenticated
using (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false')
with check (owner_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
-- No DELETE, TRUNCATE, UPDATE de propietario, funciones SECURITY DEFINER, ni acceso anon.
-- No agregar esquema a la Data API sin una revisión y autorización específica.
