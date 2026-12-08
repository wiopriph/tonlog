-- Stage 6: orders, charges to clients and the order link on work, payments and expenses.

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default public.current_company_id() references public.companies (id) on delete cascade,
  contact_id uuid not null references public.contacts (id),
  -- Left empty, the title is built from the client and the place.
  title text not null check (char_length(title) between 1 and 160),
  place text check (char_length(place) <= 120),
  pricing_method text not null default 'hourly' check (pricing_method in ('hourly', 'daily', 'weekly', 'per_trip', 'fixed')),
  -- Price of one unit; for a fixed order the agreed total. Null until the price is agreed.
  unit_price_minor bigint check (unit_price_minor between 1 and 999999999999),
  -- Hourly orders: the net minutes of a day are rounded up to this step. Zero means no rounding.
  rounding_step_minutes integer not null default 30 check (rounding_step_minutes in (0, 15, 30, 60)),
  terms_text text check (char_length(terms_text) <= 4000),
  starts_on date,
  ends_on date,
  status text not null default 'active' check (status in ('active', 'completed')),
  created_by uuid not null default auth.uid() references public.profiles (id),
  updated_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_company_idx on public.orders (company_id);
create index orders_contact_idx on public.orders (contact_id);

create table public.charges (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  -- Copied from the order, so debts by contact need no join.
  contact_id uuid not null references public.contacts (id),
  order_id uuid not null references public.orders (id),
  equipment_id uuid references public.equipment (id),
  period_from date not null,
  period_to date not null,
  -- The day the amount enters revenue and the debt.
  charge_date date not null,
  pricing_method text not null check (pricing_method in ('hourly', 'daily', 'weekly', 'per_trip', 'fixed')),
  quantity numeric(12, 3) not null check (quantity > 0),
  unit_price_minor bigint check (unit_price_minor between 1 and 999999999999),
  -- What the formula gives for the linked work; amount_minor is what the client owes.
  calculated_amount_minor bigint not null default 0 check (calculated_amount_minor between 0 and 999999999999),
  amount_minor bigint not null check (amount_minor between 1 and 999999999999),
  reason text check (char_length(reason) <= 500),
  description text check (char_length(description) <= 500),
  needs_review boolean not null default false,
  created_by uuid not null default auth.uid() references public.profiles (id),
  updated_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (period_from <= period_to),
  check (equipment_id is not null or pricing_method = 'fixed')
);

create index charges_company_date_idx on public.charges (company_id, charge_date);
create index charges_order_idx on public.charges (order_id);
create index charges_contact_idx on public.charges (contact_id);

alter table public.work_entries
  add constraint work_entries_order_id_fkey foreign key (order_id) references public.orders (id) on delete set null,
  -- Deleting a charge frees its work entries.
  add constraint work_entries_charge_id_fkey foreign key (charge_id) references public.charges (id) on delete set null;
create index work_entries_order_idx on public.work_entries (order_id);
create index work_entries_charge_idx on public.work_entries (charge_id);

alter table public.expenses
  add constraint expenses_order_id_fkey foreign key (order_id) references public.orders (id) on delete set null;
create index expenses_order_idx on public.expenses (order_id);

alter table public.payments
  add constraint payments_order_id_fkey foreign key (order_id) references public.orders (id);
create index payments_order_idx on public.payments (order_id);

create function public.orders_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_contact_name text;
begin
  new.place = public.clean_text(new.place);
  new.terms_text = public.clean_text(new.terms_text);

  select name into v_contact_name from public.contacts where id = new.contact_id and company_id = new.company_id;
  if not found then
    raise exception 'contact_not_found';
  end if;
  new.title = left(coalesce(public.clean_text(new.title), concat_ws(', ', v_contact_name, new.place)), 160);

  if new.ends_on < new.starts_on then
    raise exception 'invalid_order_dates';
  end if;

  -- Charges and payments carry the client of the order, so the client stays once they exist.
  if tg_op = 'UPDATE' and new.contact_id <> old.contact_id and (
    exists (select 1 from public.charges where order_id = new.id)
    or exists (select 1 from public.payments where order_id = new.id)
  ) then
    raise exception 'order_in_use';
  end if;
  return new;
end;
$$;

create function public.orders_before_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- A removed company takes its orders with it.
  if not exists (select 1 from public.companies where id = old.company_id) then
    return old;
  end if;
  if exists (select 1 from public.charges where order_id = old.id)
    or exists (select 1 from public.payments where order_id = old.id) then
    raise exception 'order_in_use';
  end if;
  return old;
end;
$$;

-- The order of a work entry, and the lock on entries that are already charged.
create function public.work_entries_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.charge_id is not null and exists (select 1 from public.companies where id = old.company_id) then
      raise exception 'work_entry_charged';
    end if;
    return old;
  end if;

  if new.order_id is not null and (tg_op = 'INSERT' or new.order_id is distinct from old.order_id)
    and not exists (select 1 from public.orders where id = new.order_id and company_id = new.company_id) then
    raise exception 'order_not_found';
  end if;

  -- What the charge was counted from stays as it is until the entry is taken out of the charge.
  if tg_op = 'UPDATE' and old.charge_id is not null and new.charge_id is not distinct from old.charge_id and (
    new.equipment_id <> old.equipment_id
    or new.work_date <> old.work_date
    or new.kind <> old.kind
    or new.intervals <> old.intervals
    or new.manual_minutes is distinct from old.manual_minutes
    or new.trip_count is distinct from old.trip_count
    or new.order_id is distinct from old.order_id
    or new.needs_review <> old.needs_review
  ) then
    raise exception 'work_entry_charged';
  end if;
  return new;
end;
$$;

create function public.expenses_validate_order()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.order_id is not null
    and not exists (select 1 from public.orders where id = new.order_id and company_id = new.company_id) then
    raise exception 'order_not_found';
  end if;
  return new;
end;
$$;

-- An order is paid by its own client: only a receipt from that contact can name it.
create function public.payments_validate_order()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_contact_id uuid;
begin
  if new.order_id is null then
    return new;
  end if;
  select contact_id into v_contact_id from public.orders where id = new.order_id and company_id = new.company_id;
  if not found then
    raise exception 'order_not_found';
  end if;
  if new.is_auto or new.direction <> 'in' or new.contact_id is distinct from v_contact_id then
    raise exception 'payment_order_mismatch';
  end if;
  return new;
end;
$$;

-- Quantity and amount that the pricing method gives for the work linked to a charge.
-- The amount comes from the exact fraction, not from the rounded quantity: 2 days of a 12 000 week are 4 000.
create function public.charge_calculation(
  p_charge_id uuid,
  p_method text,
  p_unit_price_minor bigint,
  p_rounding_step integer,
  out quantity numeric,
  out amount_minor bigint
)
language plpgsql
stable
set search_path = ''
as $$
declare
  v_minutes bigint;
  v_dates bigint;
  v_trips bigint;
begin
  select
    coalesce(sum(day_minutes), 0),
    count(*),
    coalesce(sum(day_trips), 0)
  into v_minutes, v_dates, v_trips
  from (
    select
      case
        when p_rounding_step > 0 then ceil(coalesce(sum(net_minutes), 0)::numeric / p_rounding_step) * p_rounding_step
        else coalesce(sum(net_minutes), 0)
      end as day_minutes,
      coalesce(sum(trip_count), 0) as day_trips
    from public.work_entries
    where charge_id = p_charge_id
    group by work_date
  ) as days;

  if p_method = 'hourly' then
    quantity := round(v_minutes / 60.0, 3);
    amount_minor := round(v_minutes * p_unit_price_minor / 60.0);
  elsif p_method = 'daily' then
    quantity := v_dates;
    amount_minor := v_dates * p_unit_price_minor;
  elsif p_method = 'weekly' then
    quantity := round(v_dates / 6.0, 3);
    amount_minor := round(v_dates * p_unit_price_minor / 6.0);
  elsif p_method = 'per_trip' then
    quantity := v_trips;
    amount_minor := v_trips * p_unit_price_minor;
  else
    quantity := 1;
    amount_minor := null;
  end if;
end;
$$;

-- Creates or changes charges in one transaction and links the chosen work entries to them.
-- Each item: id (optional, chosen by the client so a repeated save changes the same charge), order_id, equipment_id,
-- period_from, period_to, charge_date, pricing_method, quantity, unit_price_minor, amount_minor, reason, description,
-- needs_review, work_entry_ids. Security definer because clients cannot write charges or work_entries.charge_id directly.
create function public.save_charges(p_items jsonb)
returns setof public.charges
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_company_id uuid := (select public.current_company_id());
  v_item jsonb;
  v_id uuid;
  v_existing public.charges%rowtype;
  v_order public.orders%rowtype;
  v_charge public.charges%rowtype;
  v_method text;
  v_equipment_id uuid;
  v_period_from date;
  v_period_to date;
  v_quantity numeric;
  v_unit_price bigint;
  v_amount bigint;
  v_reason text;
  v_entry_ids uuid[];
  v_linked integer;
  v_calculated record;
begin
  if v_company_id is null then
    raise exception 'not_authenticated';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 100 then
    raise exception 'invalid_charge';
  end if;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_id := coalesce((v_item ->> 'id')::uuid, gen_random_uuid());
    select * into v_existing from public.charges where id = v_id;
    if found and v_existing.company_id <> v_company_id then
      raise exception 'charge_not_found';
    end if;

    -- A charge stays with its order.
    select * into v_order from public.orders
    where id = coalesce(v_existing.order_id, (v_item ->> 'order_id')::uuid) and company_id = v_company_id;
    if not found then
      raise exception 'order_not_found';
    end if;

    v_method := coalesce(v_item ->> 'pricing_method', v_order.pricing_method);
    if v_method not in ('hourly', 'daily', 'weekly', 'per_trip', 'fixed') then
      raise exception 'invalid_charge';
    end if;

    v_equipment_id := (v_item ->> 'equipment_id')::uuid;
    if v_equipment_id is not null
      and not exists (select 1 from public.equipment where id = v_equipment_id and company_id = v_company_id) then
      raise exception 'equipment_not_found';
    end if;
    if v_equipment_id is null and v_method <> 'fixed' then
      raise exception 'charge_equipment_required';
    end if;

    v_period_from := (v_item ->> 'period_from')::date;
    v_period_to := (v_item ->> 'period_to')::date;
    if v_period_from is null or v_period_to is null or v_period_from > v_period_to then
      raise exception 'invalid_charge_period';
    end if;

    v_unit_price := (v_item ->> 'unit_price_minor')::bigint;
    if v_method <> 'fixed' and coalesce(v_unit_price, 0) <= 0 then
      raise exception 'charge_rate_required';
    end if;
    v_quantity := case when v_method = 'fixed' then 1 else round((v_item ->> 'quantity')::numeric, 3) end;
    if coalesce(v_quantity, 0) <= 0 then
      raise exception 'charge_quantity_required';
    end if;
    v_amount := (v_item ->> 'amount_minor')::bigint;
    if coalesce(v_amount, 0) <= 0 then
      raise exception 'charge_amount_required';
    end if;
    v_reason := public.clean_text(v_item ->> 'reason');

    insert into public.charges (
      id, company_id, contact_id, order_id, equipment_id, period_from, period_to, charge_date, pricing_method,
      quantity, unit_price_minor, amount_minor, reason, description, needs_review
    )
    values (
      v_id, v_company_id, v_order.contact_id, v_order.id, v_equipment_id, v_period_from, v_period_to,
      coalesce((v_item ->> 'charge_date')::date, v_period_to), v_method,
      v_quantity, v_unit_price, v_amount, v_reason, public.clean_text(v_item ->> 'description'),
      coalesce((v_item ->> 'needs_review')::boolean, false)
    )
    on conflict (id) do update set
      equipment_id = excluded.equipment_id,
      period_from = excluded.period_from,
      period_to = excluded.period_to,
      charge_date = excluded.charge_date,
      pricing_method = excluded.pricing_method,
      quantity = excluded.quantity,
      unit_price_minor = excluded.unit_price_minor,
      amount_minor = excluded.amount_minor,
      reason = excluded.reason,
      description = excluded.description,
      needs_review = excluded.needs_review;

    select coalesce(array_agg(distinct entry_id::uuid), '{}') into v_entry_ids
    from jsonb_array_elements_text(coalesce(v_item -> 'work_entry_ids', '[]'::jsonb)) as entry_id;

    update public.work_entries set charge_id = null
    where charge_id = v_id and id <> all (v_entry_ids);

    -- One entry belongs to one charge at most; an entry without an order takes the order of the charge.
    update public.work_entries set charge_id = v_id, order_id = v_order.id
    where id = any (v_entry_ids)
      and company_id = v_company_id
      and equipment_id = v_equipment_id
      and not needs_review
      and (charge_id is null or charge_id = v_id)
      and (order_id is null or order_id = v_order.id)
      and work_date between v_period_from and v_period_to
      and (v_method <> 'hourly' or kind = 'time')
      and (v_method <> 'per_trip' or kind = 'trips');
    get diagnostics v_linked = row_count;
    if v_linked <> cardinality(v_entry_ids) then
      raise exception 'work_entry_not_chargeable';
    end if;

    select * into v_calculated
    from public.charge_calculation(v_id, v_method, v_unit_price, v_order.rounding_step_minutes);

    -- A fixed amount is typed by hand; for the rest a hand-made quantity or amount needs a word why.
    if v_method <> 'fixed' and v_reason is null
      and (v_quantity <> v_calculated.quantity or v_amount <> v_calculated.amount_minor) then
      raise exception 'charge_reason_required';
    end if;

    update public.charges
    set calculated_amount_minor = coalesce(v_calculated.amount_minor, v_amount)
    where id = v_id
    returning * into v_charge;
    return next v_charge;
  end loop;
end;
$$;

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
    or exists (select 1 from public.charges where company_id = p_company_id);
$$;

create trigger orders_validate before insert or update on public.orders
  for each row execute function public.orders_validate();
create trigger orders_before_delete before delete on public.orders
  for each row execute function public.orders_before_delete();
create trigger orders_set_updated_at before update on public.orders
  for each row execute function public.set_updated_at();
create trigger orders_set_updated_by before update on public.orders
  for each row execute function public.set_updated_by();

create trigger charges_set_updated_at before update on public.charges
  for each row execute function public.set_updated_at();
create trigger charges_set_updated_by before update on public.charges
  for each row execute function public.set_updated_by();

create trigger work_entries_guard before insert or update or delete on public.work_entries
  for each row execute function public.work_entries_guard();
create trigger expenses_validate_order before insert or update of order_id on public.expenses
  for each row execute function public.expenses_validate_order();
create trigger payments_validate_order before insert or update on public.payments
  for each row execute function public.payments_validate_order();

-- Both sides of the account with each contact, now with charges on the "owes us" side.
-- Records before the start of tracking stay out: the opening amounts already contain them.
drop view public.contact_balances;
create view public.contact_balances
with (security_invoker = true)
as
select
  contacts.id as contact_id,
  contacts.company_id,
  contacts.opening_receivable_minor,
  billed.charged_minor,
  money.received_minor,
  contacts.opening_receivable_minor + billed.charged_minor - money.received_minor as receivable_minor,
  contacts.opening_payable_minor,
  purchases.purchased_minor,
  money.paid_minor,
  contacts.opening_payable_minor + purchases.purchased_minor - money.paid_minor as payable_minor
from public.contacts
join public.companies on companies.id = contacts.company_id
cross join lateral (
  select coalesce(sum(charges.amount_minor), 0)::bigint as charged_minor
  from public.charges
  where charges.contact_id = contacts.id
    and not charges.needs_review
    and (companies.tracking_start_on is null or charges.charge_date >= companies.tracking_start_on)
) as billed
cross join lateral (
  select
    coalesce(sum(payments.amount_minor) filter (where payments.direction = 'in'), 0)::bigint as received_minor,
    coalesce(sum(payments.amount_minor) filter (where payments.direction = 'out'), 0)::bigint as paid_minor
  from public.payments
  where payments.contact_id = contacts.id
    and not payments.needs_review
    and (companies.tracking_start_on is null or payments.payment_date >= companies.tracking_start_on)
) as money
cross join lateral (
  select coalesce(sum(expenses.amount_minor), 0)::bigint as purchased_minor
  from public.expenses
  where expenses.contact_id = contacts.id
    and not expenses.needs_review
    and (companies.tracking_start_on is null or expenses.expense_date >= companies.tracking_start_on)
) as purchases;

-- Debt by order: charges minus receipts that name the order. A receipt without an order counts for the contact only.
-- Work of a fixed price order stops counting as uncharged once the agreed total is charged in full.
create view public.order_balances
with (security_invoker = true)
as
select
  orders.id as order_id,
  orders.company_id,
  orders.contact_id,
  billed.charged_minor,
  money.received_minor,
  billed.charged_minor - money.received_minor as balance_minor,
  work.uncharged_count
from public.orders
join public.companies on companies.id = orders.company_id
cross join lateral (
  select coalesce(sum(charges.amount_minor), 0)::bigint as charged_minor
  from public.charges
  where charges.order_id = orders.id
    and not charges.needs_review
    and (companies.tracking_start_on is null or charges.charge_date >= companies.tracking_start_on)
) as billed
cross join lateral (
  select coalesce(sum(payments.amount_minor), 0)::bigint as received_minor
  from public.payments
  where payments.order_id = orders.id
    and not payments.needs_review
    and (companies.tracking_start_on is null or payments.payment_date >= companies.tracking_start_on)
) as money
cross join lateral (
  select count(*)::integer as uncharged_count
  from public.work_entries
  where work_entries.order_id = orders.id
    and work_entries.charge_id is null
    and not work_entries.needs_review
    and not (
      orders.pricing_method = 'fixed'
      and orders.unit_price_minor is not null
      and billed.charged_minor >= orders.unit_price_minor
    )
) as work;

alter table public.orders enable row level security;
alter table public.charges enable row level security;

create policy orders_select on public.orders for select to authenticated
  using (company_id = (select public.current_company_id()));
create policy orders_insert on public.orders for insert to authenticated
  with check (company_id = (select public.current_company_id()));
create policy orders_update on public.orders for update to authenticated
  using (company_id = (select public.current_company_id()))
  with check (company_id = (select public.current_company_id()));
create policy orders_delete on public.orders for delete to authenticated
  using (company_id = (select public.current_company_id()));

-- Charges are written through save_charges only; deleting one frees its work entries.
create policy charges_select on public.charges for select to authenticated
  using (company_id = (select public.current_company_id()));
create policy charges_delete on public.charges for delete to authenticated
  using (company_id = (select public.current_company_id()));

revoke all on public.orders, public.charges, public.contact_balances, public.order_balances from anon, authenticated;
grant select on public.orders, public.charges, public.contact_balances, public.order_balances to authenticated;
grant insert (contact_id, title, place, pricing_method, unit_price_minor, rounding_step_minutes, terms_text, starts_on, ends_on, status),
  update (contact_id, title, place, pricing_method, unit_price_minor, rounding_step_minutes, terms_text, starts_on, ends_on, status)
  on public.orders to authenticated;
grant delete on public.orders, public.charges to authenticated;
grant insert (order_id), update (order_id) on public.work_entries, public.expenses, public.payments to authenticated;
grant all on public.orders, public.charges, public.contact_balances, public.order_balances to service_role;

revoke execute on function
  public.orders_validate(),
  public.orders_before_delete(),
  public.work_entries_guard(),
  public.expenses_validate_order(),
  public.payments_validate_order(),
  public.charge_calculation(uuid, text, bigint, integer),
  public.save_charges(jsonb)
from public, anon, authenticated;

grant execute on function public.save_charges(jsonb) to authenticated;
