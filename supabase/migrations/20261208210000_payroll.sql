-- Stage 5: employees, the weekly timesheet and payments to employees.

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default public.current_company_id() references public.companies (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  -- Null until the rate is agreed; paid days cannot be confirmed without it.
  daily_rate_minor bigint check (daily_rate_minor between 1 and 999999999999),
  phone text check (char_length(phone) <= 40),
  notes text check (char_length(notes) <= 2000),
  -- What the company owed the employee at the start of tracking. A negative amount is an advance.
  opening_balance_minor bigint not null default 0 check (opening_balance_minor between -999999999999 and 999999999999),
  opening_balance_note text check (char_length(opening_balance_note) <= 500),
  archived_at timestamptz,
  created_by uuid not null default auth.uid() references public.profiles (id),
  updated_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index employees_company_idx on public.employees (company_id);

create table public.timesheet_days (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default public.current_company_id() references public.companies (id) on delete cascade,
  employee_id uuid not null references public.employees (id),
  work_date date not null,
  status text not null check (status in ('worked', 'available', 'sick', 'leave', 'day_off', 'other')),
  -- Pay for the day without the bonus. Frozen at confirmation, so a later rate change leaves it as it was.
  amount_minor bigint check (amount_minor between 0 and 999999999999),
  bonus_minor bigint not null default 0 check (bonus_minor between 0 and 999999999999),
  note text check (char_length(note) <= 500),
  is_confirmed boolean not null default false,
  confirmed_at timestamptz,
  confirmed_by uuid references public.profiles (id),
  created_by uuid not null default auth.uid() references public.profiles (id),
  updated_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id, work_date),
  check (not is_confirmed or amount_minor is not null)
);

create index timesheet_days_company_date_idx on public.timesheet_days (company_id, work_date);

alter table public.payments
  add constraint payments_employee_id_fkey foreign key (employee_id) references public.employees (id);
create index payments_employee_idx on public.payments (employee_id);

create function public.employees_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name = btrim(new.name);
  new.phone = public.clean_text(new.phone);
  new.notes = public.clean_text(new.notes);
  new.opening_balance_note = public.clean_text(new.opening_balance_note);

  if exists (
    select 1 from public.employees
    where company_id = new.company_id and lower(name) = lower(new.name) and id <> new.id
  ) then
    raise exception 'employee_exists';
  end if;
  return new;
end;
$$;

create function public.timesheet_days_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_rate bigint;
  v_was_confirmed boolean := false;
begin
  if tg_op = 'UPDATE' then
    v_was_confirmed := old.is_confirmed;
  end if;
  new.note = public.clean_text(new.note);

  select daily_rate_minor into v_rate
  from public.employees
  where id = new.employee_id and company_id = new.company_id;
  if not found then
    raise exception 'employee_not_found';
  end if;

  if new.status in ('sick', 'leave', 'day_off') then
    new.amount_minor = 0;
  elsif new.status in ('worked', 'available') then
    if not new.is_confirmed then
      -- The rate is taken at confirmation, not when the day is first marked.
      new.amount_minor = null;
    elsif v_was_confirmed and old.status in ('worked', 'available') then
      -- Already frozen: only reopening the day takes the current rate again.
      new.amount_minor = old.amount_minor;
    else
      if v_rate is null then
        raise exception 'daily_rate_required';
      end if;
      new.amount_minor = v_rate;
    end if;
  elsif new.is_confirmed then
    -- "Other" is a hand-entered amount that needs a word of explanation.
    if new.amount_minor is null then
      raise exception 'timesheet_amount_required';
    end if;
    if new.note is null then
      raise exception 'timesheet_note_required';
    end if;
  end if;

  if new.is_confirmed and not v_was_confirmed then
    if new.work_date > public.company_today(new.company_id) then
      raise exception 'date_in_future';
    end if;
    new.confirmed_at = now();
    new.confirmed_by = (select auth.uid());
  elsif not new.is_confirmed then
    new.confirmed_at = null;
    new.confirmed_by = null;
  end if;
  return new;
end;
$$;

-- Confirms the week as it is shown: days already marked, plus "worked" for Monday to Saturday
-- of every active employee where nothing was marked. Future days are left alone. Returns the number of days confirmed.
create function public.confirm_timesheet_week(p_week_start date)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_company_id uuid := public.current_company_id();
  v_today date;
  v_updated integer;
  v_inserted integer;
begin
  if v_company_id is null then
    raise exception 'not_authenticated';
  end if;
  if extract(isodow from p_week_start) <> 1 then
    raise exception 'invalid_week';
  end if;
  v_today := public.company_today(v_company_id);

  update public.timesheet_days
  set is_confirmed = true
  where company_id = v_company_id
    and not is_confirmed
    and work_date between p_week_start and least(p_week_start + 6, v_today);
  get diagnostics v_updated = row_count;

  insert into public.timesheet_days (employee_id, work_date, status, is_confirmed)
  select employees.id, days.work_date::date, 'worked', true
  from public.employees
  cross join generate_series(p_week_start, least(p_week_start + 5, v_today), interval '1 day') as days (work_date)
  where employees.company_id = v_company_id
    and employees.archived_at is null
    and not exists (
      select 1 from public.timesheet_days
      where timesheet_days.employee_id = employees.id and timesheet_days.work_date = days.work_date::date
    );
  get diagnostics v_inserted = row_count;

  return v_updated + v_inserted;
end;
$$;

create or replace function public.payments_validate()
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
  if new.employee_id is not null
    and not exists (select 1 from public.employees where id = new.employee_id and company_id = new.company_id) then
    raise exception 'employee_not_found';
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
    );
$$;

create trigger employees_validate before insert or update on public.employees
  for each row execute function public.employees_validate();
create trigger employees_set_updated_at before update on public.employees
  for each row execute function public.set_updated_at();
create trigger employees_set_updated_by before update on public.employees
  for each row execute function public.set_updated_by();

create trigger timesheet_days_validate before insert or update on public.timesheet_days
  for each row execute function public.timesheet_days_validate();
create trigger timesheet_days_set_updated_at before update on public.timesheet_days
  for each row execute function public.set_updated_at();
create trigger timesheet_days_set_updated_by before update on public.timesheet_days
  for each row execute function public.set_updated_by();

-- What the company owes each employee: opening debt plus confirmed days minus payments. Negative is an advance.
-- Days and payments before the start of tracking stay out: the opening amount already contains them.
create view public.employee_balances
with (security_invoker = true)
as
select
  employees.id as employee_id,
  employees.company_id,
  employees.opening_balance_minor,
  days.accrued_minor,
  money.paid_minor,
  employees.opening_balance_minor + days.accrued_minor - money.paid_minor as balance_minor
from public.employees
join public.companies on companies.id = employees.company_id
cross join lateral (
  select coalesce(sum(timesheet_days.amount_minor + timesheet_days.bonus_minor), 0)::bigint as accrued_minor
  from public.timesheet_days
  where timesheet_days.employee_id = employees.id
    and timesheet_days.is_confirmed
    and (companies.tracking_start_on is null or timesheet_days.work_date >= companies.tracking_start_on)
) as days
cross join lateral (
  select coalesce(sum(
    case payments.direction when 'out' then payments.amount_minor else -payments.amount_minor end
  ), 0)::bigint as paid_minor
  from public.payments
  where payments.employee_id = employees.id
    and not payments.needs_review
    and (companies.tracking_start_on is null or payments.payment_date >= companies.tracking_start_on)
) as money;

alter table public.employees enable row level security;
alter table public.timesheet_days enable row level security;

create policy employees_select on public.employees for select to authenticated
  using (company_id = (select public.current_company_id()));
create policy employees_insert on public.employees for insert to authenticated
  with check (company_id = (select public.current_company_id()));
create policy employees_update on public.employees for update to authenticated
  using (company_id = (select public.current_company_id()))
  with check (company_id = (select public.current_company_id()));

create policy timesheet_days_select on public.timesheet_days for select to authenticated
  using (company_id = (select public.current_company_id()));
create policy timesheet_days_insert on public.timesheet_days for insert to authenticated
  with check (company_id = (select public.current_company_id()));
create policy timesheet_days_update on public.timesheet_days for update to authenticated
  using (company_id = (select public.current_company_id()))
  with check (company_id = (select public.current_company_id()));
create policy timesheet_days_delete on public.timesheet_days for delete to authenticated
  using (company_id = (select public.current_company_id()));

-- Employees are archived, never deleted. The employee and the date of a timesheet day do not change after creation.
revoke all on public.employees, public.timesheet_days, public.employee_balances from anon, authenticated;
grant select on public.employees, public.timesheet_days, public.employee_balances to authenticated;
grant insert (name, daily_rate_minor, phone, notes, opening_balance_minor, opening_balance_note, archived_at),
  update (name, daily_rate_minor, phone, notes, opening_balance_minor, opening_balance_note, archived_at)
  on public.employees to authenticated;
grant insert (employee_id, work_date, status, amount_minor, bonus_minor, note, is_confirmed),
  update (status, amount_minor, bonus_minor, note, is_confirmed)
  on public.timesheet_days to authenticated;
grant delete on public.timesheet_days to authenticated;
grant insert (employee_id), update (employee_id) on public.payments to authenticated;
grant all on public.employees, public.timesheet_days, public.employee_balances to service_role;

revoke execute on function
  public.employees_validate(),
  public.timesheet_days_validate(),
  public.confirm_timesheet_week(date)
from public, anon, authenticated;

grant execute on function public.confirm_timesheet_week(date) to authenticated;
