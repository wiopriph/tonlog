-- Stage 4: manual payments, the start of tracking, opening balances and debts.

alter table public.companies
  add column tracking_start_on date,
  -- Null means the owner could not name the amount: the balance is shown as "not set", never as zero.
  add column opening_cash_minor bigint check (opening_cash_minor between -999999999999 and 999999999999),
  add column opening_cash_note text check (char_length(opening_cash_note) <= 500);

-- Debts as of the start of tracking. A negative amount is an advance.
alter table public.contacts
  add column opening_receivable_minor bigint not null default 0
    check (opening_receivable_minor between -999999999999 and 999999999999),
  add column opening_payable_minor bigint not null default 0
    check (opening_payable_minor between -999999999999 and 999999999999),
  add column opening_note text check (char_length(opening_note) <= 500);

create function public.companies_validate_start()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.opening_cash_note = public.clean_text(new.opening_cash_note);

  if new.opening_cash_minor is not null and new.tracking_start_on is null then
    raise exception 'start_date_required';
  end if;
  if new.tracking_start_on > (now() at time zone new.time_zone)::date then
    raise exception 'date_in_future';
  end if;
  -- Payments entered by hand never precede the start, so the start cannot move past them.
  if exists (
    select 1 from public.payments
    where company_id = new.id and not is_auto and payment_date < new.tracking_start_on
  ) then
    raise exception 'start_after_payments';
  end if;
  return new;
end;
$$;

create or replace function public.contacts_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name = btrim(new.name);
  new.contact_name = public.clean_text(new.contact_name);
  new.phone = public.clean_text(new.phone);
  new.notes = public.clean_text(new.notes);
  new.opening_note = public.clean_text(new.opening_note);

  -- One card per name, so a shop typed again in an expense form is not duplicated.
  if exists (
    select 1 from public.contacts
    where company_id = new.company_id and lower(name) = lower(new.name) and id <> new.id
  ) then
    raise exception 'contact_exists';
  end if;
  return new;
end;
$$;

create or replace function public.expenses_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_repair_equipment_id uuid;
begin
  new.description = btrim(new.description);
  new.source_text = public.clean_text(new.source_text);
  new.notes = public.clean_text(new.notes);

  if new.repair_id is not null then
    select equipment_id into v_repair_equipment_id
    from public.repairs
    where id = new.repair_id and company_id = new.company_id;
    if not found then
      raise exception 'repair_not_found';
    end if;
    new.equipment_id = v_repair_equipment_id;
  end if;
  if new.equipment_id is not null
    and not exists (select 1 from public.equipment where id = new.equipment_id and company_id = new.company_id) then
    raise exception 'equipment_not_found';
  end if;
  if new.contact_id is not null
    and not exists (select 1 from public.contacts where id = new.contact_id and company_id = new.company_id) then
    raise exception 'contact_not_found';
  end if;

  if new.expense_date > public.company_today(new.company_id) then
    raise exception 'date_in_future';
  end if;

  if new.category <> 'fuel' then
    new.fuel_liters = null;
  end if;
  if not new.needs_review then
    if new.amount_minor is null then
      raise exception 'expense_amount_required';
    end if;
    if new.category = 'fuel' and new.fuel_liters is null then
      raise exception 'fuel_liters_required';
    end if;
  end if;

  -- Without a contact there is nobody to owe the money to.
  if not new.is_paid_now and new.contact_id is null then
    raise exception 'contact_required_for_unpaid';
  end if;

  -- Payments entered for this purchase belong to its contact and stand in for "paid at once".
  if tg_op = 'UPDATE'
    and (new.is_paid_now or new.contact_id is distinct from old.contact_id)
    and exists (select 1 from public.payments where expense_id = new.id and not is_auto) then
    raise exception 'expense_has_payments';
  end if;
  return new;
end;
$$;

create function public.payments_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_start date;
  v_expense public.expenses%rowtype;
begin
  -- An automatic payment mirrors its expense, which is already checked.
  if new.is_auto then
    return new;
  end if;

  new.description = public.clean_text(new.description);
  new.reference = public.clean_text(new.reference);

  -- Every payment has one party: partners do not put in or take out company money.
  if num_nonnulls(new.contact_id, new.employee_id) <> 1 then
    raise exception 'payment_party_required';
  end if;
  if new.contact_id is not null
    and not exists (select 1 from public.contacts where id = new.contact_id and company_id = new.company_id) then
    raise exception 'contact_not_found';
  end if;

  if new.payment_date > public.company_today(new.company_id) then
    raise exception 'date_in_future';
  end if;
  select tracking_start_on into v_start from public.companies where id = new.company_id;
  if new.payment_date < v_start then
    raise exception 'payment_before_start';
  end if;

  if new.expense_id is not null then
    select * into v_expense from public.expenses where id = new.expense_id and company_id = new.company_id;
    if not found then
      raise exception 'expense_not_found';
    end if;
    if v_expense.is_paid_now then
      raise exception 'expense_already_paid';
    end if;
    if new.direction <> 'out' or new.contact_id is distinct from v_expense.contact_id then
      raise exception 'payment_expense_mismatch';
    end if;
  end if;
  return new;
end;
$$;

-- True once the company has any amount in its currency. Runs with the caller's rights: other companies read as false.
create function public.company_has_amounts(p_company_id uuid)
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
    );
$$;

create or replace function public.companies_lock_currency()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.company_has_amounts(new.id) then
    raise exception 'currency_locked';
  end if;
  return new;
end;
$$;

create trigger companies_validate_start
  before update of tracking_start_on, opening_cash_minor, opening_cash_note on public.companies
  for each row execute function public.companies_validate_start();

create trigger payments_validate before insert or update on public.payments
  for each row execute function public.payments_validate();
create trigger payments_set_updated_by before update on public.payments
  for each row execute function public.set_updated_by();

-- Both sides of the settlements with a contact; they are never netted against each other.
-- Records before the start of tracking stay out: the opening amounts already contain them.
-- Charges join the receivable side in stage 6.
create view public.contact_balances
with (security_invoker = true)
as
select
  contacts.id as contact_id,
  contacts.company_id,
  contacts.opening_receivable_minor,
  money.received_minor,
  contacts.opening_receivable_minor - money.received_minor as receivable_minor,
  contacts.opening_payable_minor,
  purchases.purchased_minor,
  money.paid_minor,
  contacts.opening_payable_minor + purchases.purchased_minor - money.paid_minor as payable_minor
from public.contacts
join public.companies on companies.id = contacts.company_id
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

-- Company money: the opening amount plus counted payments. The app adds the columns up:
-- balance at the period start = opening_cash_minor + before_minor, balance today = opening_cash_minor + total_minor.
create function public.money_summary(p_from date, p_to date)
returns table (
  tracking_start_on date,
  opening_cash_minor bigint,
  before_minor bigint,
  in_minor bigint,
  out_minor bigint,
  total_minor bigint
)
language sql
stable
set search_path = ''
as $$
  select
    companies.tracking_start_on,
    companies.opening_cash_minor,
    coalesce(sum(signed.amount_minor) filter (where signed.payment_date < p_from), 0)::bigint,
    coalesce(sum(signed.amount_minor) filter (
      where signed.amount_minor > 0 and signed.payment_date between p_from and p_to
    ), 0)::bigint,
    coalesce(-sum(signed.amount_minor) filter (
      where signed.amount_minor < 0 and signed.payment_date between p_from and p_to
    ), 0)::bigint,
    coalesce(sum(signed.amount_minor), 0)::bigint
  from public.companies
  left join lateral (
    select
      payments.payment_date,
      case payments.direction when 'in' then payments.amount_minor else -payments.amount_minor end as amount_minor
    from public.payments
    where payments.company_id = companies.id
      and not payments.needs_review
      and (companies.tracking_start_on is null or payments.payment_date >= companies.tracking_start_on)
  ) as signed on true
  where companies.id = public.current_company_id()
  group by companies.id;
$$;

-- Automatic payments are changed only through their expense.
create policy payments_insert on public.payments for insert to authenticated
  with check (company_id = (select public.current_company_id()) and not is_auto);
create policy payments_update on public.payments for update to authenticated
  using (company_id = (select public.current_company_id()) and not is_auto)
  with check (company_id = (select public.current_company_id()) and not is_auto);
create policy payments_delete on public.payments for delete to authenticated
  using (company_id = (select public.current_company_id()) and not is_auto);

-- The payment id comes from the client, so a repeated save returns the same payment instead of a second one.
-- employee_id and order_id open for writing in stages 5 and 6.
grant insert (id, payment_date, direction, amount_minor, contact_id, expense_id, description, reference, needs_review),
  update (payment_date, direction, amount_minor, contact_id, expense_id, description, reference, needs_review)
  on public.payments to authenticated;
grant delete on public.payments to authenticated;
grant insert (opening_receivable_minor, opening_payable_minor, opening_note),
  update (opening_receivable_minor, opening_payable_minor, opening_note)
  on public.contacts to authenticated;
-- The companies update policy lets only the owner through.
grant update (tracking_start_on, opening_cash_minor, opening_cash_note) on public.companies to authenticated;

revoke all on public.contact_balances from anon, authenticated;
grant select on public.contact_balances to authenticated;
grant all on public.contact_balances to service_role;

revoke execute on function
  public.companies_validate_start(),
  public.payments_validate(),
  public.company_has_amounts(uuid),
  public.money_summary(date, date)
from public, anon, authenticated;

grant execute on function
  public.company_has_amounts(uuid),
  public.money_summary(date, date)
to authenticated;
