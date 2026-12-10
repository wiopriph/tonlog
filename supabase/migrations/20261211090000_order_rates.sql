-- Rates by machine: in one order an excavator can be paid by the hour and a truck by the trip.
-- A machine without its own row is charged by the method and rate of the order.

create table public.order_rates (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default public.current_company_id() references public.companies (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  equipment_id uuid not null references public.equipment (id),
  -- A fixed price belongs to the whole order, not to one machine.
  pricing_method text not null check (pricing_method in ('hourly', 'daily', 'weekly', 'per_trip')),
  -- Null until the price is agreed.
  unit_price_minor bigint check (unit_price_minor between 1 and 999999999999),
  created_at timestamptz not null default now(),
  unique (order_id, equipment_id)
);

create index order_rates_company_idx on public.order_rates (company_id);
create index order_rates_equipment_idx on public.order_rates (equipment_id);

create function public.order_rates_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.orders where id = new.order_id and company_id = new.company_id) then
    raise exception 'order_not_found';
  end if;
  if not exists (select 1 from public.equipment where id = new.equipment_id and company_id = new.company_id) then
    raise exception 'equipment_not_found';
  end if;
  return new;
end;
$$;

create trigger order_rates_validate before insert on public.order_rates
  for each row execute function public.order_rates_validate();

-- Replaces the rates of an order in one transaction. Each item: equipment_id, pricing_method, unit_price_minor.
-- Runs with the rights of the caller, so the row policies apply.
create function public.set_order_rates(p_order_id uuid, p_rates jsonb)
returns setof public.order_rates
language plpgsql
set search_path = ''
as $$
begin
  if jsonb_typeof(p_rates) is distinct from 'array' or jsonb_array_length(p_rates) > 50 then
    raise exception 'invalid_order_rates';
  end if;
  if (
    select count(distinct value ->> 'equipment_id') <> count(*) from jsonb_array_elements(p_rates)
  ) then
    raise exception 'invalid_order_rates';
  end if;
  if not exists (select 1 from public.orders where id = p_order_id) then
    raise exception 'order_not_found';
  end if;

  delete from public.order_rates where order_id = p_order_id;

  return query
  insert into public.order_rates (order_id, equipment_id, pricing_method, unit_price_minor)
  select
    p_order_id,
    (value ->> 'equipment_id')::uuid,
    value ->> 'pricing_method',
    (value ->> 'unit_price_minor')::bigint
  from jsonb_array_elements(p_rates)
  returning *;
end;
$$;

-- The currency stays once any amount is entered; a machine rate is an amount too.
create or replace function public.company_has_amounts(p_company_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from public.expenses where company_id = p_company_id)
    or exists (select 1 from public.payments where company_id = p_company_id)
    or exists (select 1 from public.companies where id = p_company_id and opening_cash_minor is not null)
    or exists (
      select 1 from public.contacts
      where company_id = p_company_id and (opening_receivable_minor <> 0 or opening_payable_minor <> 0)
    )
    or exists (
      select 1 from public.employees
      where company_id = p_company_id and (daily_rate_minor is not null or opening_balance_minor <> 0)
    )
    or exists (select 1 from public.orders where company_id = p_company_id and unit_price_minor is not null)
    or exists (select 1 from public.order_rates where company_id = p_company_id and unit_price_minor is not null)
    or exists (select 1 from public.charges where company_id = p_company_id);
$$;

alter table public.order_rates enable row level security;

create policy order_rates_select on public.order_rates for select to authenticated
  using (company_id = (select public.current_company_id()));
create policy order_rates_insert on public.order_rates for insert to authenticated
  with check (company_id = (select public.current_company_id()));
create policy order_rates_delete on public.order_rates for delete to authenticated
  using (company_id = (select public.current_company_id()));

revoke all on public.order_rates from anon, authenticated;
grant select, delete on public.order_rates to authenticated;
grant insert (order_id, equipment_id, pricing_method, unit_price_minor) on public.order_rates to authenticated;
grant all on public.order_rates to service_role;

revoke execute on function
  public.order_rates_validate(),
  public.set_order_rates(uuid, jsonb)
from public, anon, authenticated;

grant execute on function public.set_order_rates(uuid, jsonb) to authenticated;
