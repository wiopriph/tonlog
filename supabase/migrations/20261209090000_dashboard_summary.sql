-- Stage 7: debts on a date and the summary of the home page. Nothing is stored: every number is counted from the records.

-- Debts of contacts as they stood at the end of the given day. A negative receivable or payable is an advance.
-- Charges, payments and purchases before the start of tracking stay out: the opening amounts already contain them.
create function public.contact_balances_on(p_on date)
returns table (
  contact_id uuid,
  company_id uuid,
  opening_receivable_minor bigint,
  charged_minor bigint,
  received_minor bigint,
  receivable_minor bigint,
  opening_payable_minor bigint,
  purchased_minor bigint,
  paid_minor bigint,
  payable_minor bigint
)
language sql
stable
set search_path = ''
as $$
  select
    contacts.id,
    contacts.company_id,
    contacts.opening_receivable_minor,
    billed.charged_minor,
    money.received_minor,
    contacts.opening_receivable_minor + billed.charged_minor - money.received_minor,
    contacts.opening_payable_minor,
    purchases.purchased_minor,
    money.paid_minor,
    contacts.opening_payable_minor + purchases.purchased_minor - money.paid_minor
  from public.contacts
  join public.companies on companies.id = contacts.company_id
  cross join lateral (
    select coalesce(sum(charges.amount_minor), 0)::bigint as charged_minor
    from public.charges
    where charges.contact_id = contacts.id
      and not charges.needs_review
      and charges.charge_date <= p_on
      and (companies.tracking_start_on is null or charges.charge_date >= companies.tracking_start_on)
  ) as billed
  cross join lateral (
    select
      coalesce(sum(payments.amount_minor) filter (where payments.direction = 'in'), 0)::bigint as received_minor,
      coalesce(sum(payments.amount_minor) filter (where payments.direction = 'out'), 0)::bigint as paid_minor
    from public.payments
    where payments.contact_id = contacts.id
      and not payments.needs_review
      and payments.payment_date <= p_on
      and (companies.tracking_start_on is null or payments.payment_date >= companies.tracking_start_on)
  ) as money
  cross join lateral (
    select coalesce(sum(expenses.amount_minor), 0)::bigint as purchased_minor
    from public.expenses
    where expenses.contact_id = contacts.id
      and not expenses.needs_review
      and expenses.expense_date <= p_on
      and (companies.tracking_start_on is null or expenses.expense_date >= companies.tracking_start_on)
  ) as purchases;
$$;

-- What the company owed each employee at the end of the given day. Negative is an advance.
create function public.employee_balances_on(p_on date)
returns table (
  employee_id uuid,
  company_id uuid,
  opening_balance_minor bigint,
  accrued_minor bigint,
  paid_minor bigint,
  balance_minor bigint
)
language sql
stable
set search_path = ''
as $$
  select
    employees.id,
    employees.company_id,
    employees.opening_balance_minor,
    days.accrued_minor,
    money.paid_minor,
    employees.opening_balance_minor + days.accrued_minor - money.paid_minor
  from public.employees
  join public.companies on companies.id = employees.company_id
  cross join lateral (
    select coalesce(sum(timesheet_days.amount_minor + timesheet_days.bonus_minor), 0)::bigint as accrued_minor
    from public.timesheet_days
    where timesheet_days.employee_id = employees.id
      and timesheet_days.is_confirmed
      and timesheet_days.work_date <= p_on
      and (companies.tracking_start_on is null or timesheet_days.work_date >= companies.tracking_start_on)
  ) as days
  cross join lateral (
    select coalesce(sum(
      case payments.direction when 'out' then payments.amount_minor else -payments.amount_minor end
    ), 0)::bigint as paid_minor
    from public.payments
    where payments.employee_id = employees.id
      and not payments.needs_review
      and payments.payment_date <= p_on
      and (companies.tracking_start_on is null or payments.payment_date >= companies.tracking_start_on)
  ) as money;
$$;

-- Today's debts are the same formula with no date limit, so the two can never disagree.
create or replace view public.contact_balances
with (security_invoker = true)
as
select * from public.contact_balances_on('infinity'::date);

create or replace view public.employee_balances
with (security_invoker = true)
as
select * from public.employee_balances_on('infinity'::date);

-- Everything the home page shows for a period. Records to clarify and unconfirmed timesheet days stay out of the sums.
-- Money and debts are taken at the end of the period, or today while the period is still going.
create function public.dashboard_summary(p_from date, p_to date)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_company public.companies%rowtype;
  v_today date;
  v_as_of date;
  v_is_tracked boolean;
  v_result jsonb;
  v_money jsonb;
  v_debts jsonb;
  v_machines jsonb;
  v_tasks jsonb;
begin
  select * into v_company from public.companies where id = public.current_company_id();
  if not found then
    raise exception 'not_authenticated';
  end if;
  v_today := public.company_today(v_company.id);
  v_as_of := least(p_to, v_today);
  -- Before the start of tracking the money and the debts of the company are not known.
  v_is_tracked := v_company.tracking_start_on is null or v_as_of >= v_company.tracking_start_on;

  select jsonb_build_object(
    'charged_minor', billed.total_minor,
    'charged_shared_minor', billed.shared_minor,
    'purchases_minor', bought.total_minor,
    'purchases_shared_minor', bought.shared_minor,
    'fuel_liters', bought.fuel_liters,
    'salary_minor', salary.total_minor
  )
  into v_result
  from (
    select
      coalesce(sum(amount_minor), 0)::bigint as total_minor,
      coalesce(sum(amount_minor) filter (where equipment_id is null), 0)::bigint as shared_minor
    from public.charges
    where company_id = v_company.id and not needs_review and charge_date between p_from and p_to
  ) as billed
  cross join (
    select
      coalesce(sum(amount_minor), 0)::bigint as total_minor,
      coalesce(sum(amount_minor) filter (where equipment_id is null), 0)::bigint as shared_minor,
      coalesce(sum(fuel_liters), 0) as fuel_liters
    from public.expenses
    where company_id = v_company.id and not needs_review and expense_date between p_from and p_to
  ) as bought
  cross join (
    -- Salary is an expense on the day it is earned; paying it out later adds nothing.
    select coalesce(sum(amount_minor + bonus_minor), 0)::bigint as total_minor
    from public.timesheet_days
    where company_id = v_company.id and is_confirmed and work_date between p_from and p_to
  ) as salary;

  select jsonb_build_object(
    'in_minor', coalesce(sum(amount_minor) filter (where direction = 'in' and payment_date >= p_from), 0)::bigint,
    'out_minor', coalesce(sum(amount_minor) filter (where direction = 'out' and payment_date >= p_from), 0)::bigint,
    'balance_minor', case when v_is_tracked then
      v_company.opening_cash_minor
        + coalesce(sum(case direction when 'in' then amount_minor else -amount_minor end), 0)::bigint
    end
  )
  into v_money
  from public.payments
  where company_id = v_company.id
    and not needs_review
    and payment_date <= v_as_of
    and (v_company.tracking_start_on is null or payment_date >= v_company.tracking_start_on);

  -- The two sides of one contact are never set off against each other.
  select jsonb_build_object(
    'receivable_minor', contacts.receivable_minor,
    'receivable_advances_minor', contacts.receivable_advances_minor,
    'payable_minor', contacts.payable_minor,
    'payable_advances_minor', contacts.payable_advances_minor,
    'staff_minor', staff.debt_minor,
    'staff_advances_minor', staff.advances_minor,
    'has_staff', staff.employee_count > 0
  )
  into v_debts
  from (
    select
      coalesce(sum(greatest(receivable_minor, 0)), 0)::bigint as receivable_minor,
      coalesce(sum(greatest(-receivable_minor, 0)), 0)::bigint as receivable_advances_minor,
      coalesce(sum(greatest(payable_minor, 0)), 0)::bigint as payable_minor,
      coalesce(sum(greatest(-payable_minor, 0)), 0)::bigint as payable_advances_minor
    from public.contact_balances_on(v_as_of) as balances
    where balances.company_id = v_company.id
  ) as contacts
  cross join (
    select
      coalesce(sum(greatest(balance_minor, 0)), 0)::bigint as debt_minor,
      coalesce(sum(greatest(-balance_minor, 0)), 0)::bigint as advances_minor,
      count(*) as employee_count
    from public.employee_balances_on(v_as_of) as balances
    where balances.company_id = v_company.id
  ) as staff;

  -- Active machines, plus archived ones that have records in the period.
  select coalesce(jsonb_agg(jsonb_build_object(
    'equipment_id', equipment.id,
    'name', equipment.name,
    'is_external', equipment.is_external,
    'is_archived', equipment.archived_at is not null,
    'work_days', work.work_days,
    'minutes', work.minutes,
    'trips', work.trips,
    'charged_minor', billed.charged_minor,
    'expenses_minor', bought.expenses_minor,
    'repairs_minor', bought.repairs_minor,
    'fuel_minor', bought.fuel_minor
  ) order by lower(equipment.name), equipment.id), '[]'::jsonb)
  into v_machines
  from public.equipment
  cross join lateral (
    select
      count(distinct work_date)::integer as work_days,
      coalesce(sum(net_minutes), 0)::integer as minutes,
      coalesce(sum(trip_count), 0)::integer as trips
    from public.work_entries
    where equipment_id = equipment.id and not needs_review and work_date between p_from and p_to
  ) as work
  cross join lateral (
    select coalesce(sum(amount_minor), 0)::bigint as charged_minor, count(*) as record_count
    from public.charges
    where equipment_id = equipment.id and not needs_review and charge_date between p_from and p_to
  ) as billed
  cross join lateral (
    select
      coalesce(sum(amount_minor), 0)::bigint as expenses_minor,
      coalesce(sum(amount_minor) filter (where repair_id is not null), 0)::bigint as repairs_minor,
      coalesce(sum(amount_minor) filter (where category = 'fuel'), 0)::bigint as fuel_minor,
      count(*) as record_count
    from public.expenses
    where equipment_id = equipment.id and not needs_review and expense_date between p_from and p_to
  ) as bought
  where equipment.company_id = v_company.id
    and (equipment.archived_at is null or work.work_days > 0 or billed.record_count > 0 or bought.record_count > 0);

  select jsonb_build_object(
    'review_work', review_work.record_count,
    'review_work_date', review_work.first_date,
    'review_expenses', (
      select count(*) from public.expenses where company_id = v_company.id and needs_review
    ),
    -- An expense to clarify is already counted, so its automatic payment is left out.
    'review_payments', (
      select count(*) from public.payments where company_id = v_company.id and needs_review and not is_auto
    ),
    'review_charges', (
      select count(*) from public.charges where company_id = v_company.id and needs_review
    ),
    'work_not_charged', uncharged.record_count,
    'work_not_charged_date', uncharged.first_date,
    'timesheet_unconfirmed', timesheet.day_count,
    'timesheet_date', timesheet.first_date,
    'is_start_missing', v_company.tracking_start_on is null,
    'is_cash_missing', v_company.opening_cash_minor is null
  )
  into v_tasks
  from (
    select count(*) as record_count, min(work_date) as first_date
    from public.work_entries
    where company_id = v_company.id and needs_review
  ) as review_work
  cross join (
    -- Work waiting for a charge for more than a week, or left in a completed order.
    -- Work of a fixed price order that is charged in full has nothing left to charge.
    select count(*) as record_count, min(work_entries.work_date) as first_date
    from public.work_entries
    left join public.orders on orders.id = work_entries.order_id
    left join public.order_balances on order_balances.order_id = orders.id
    where work_entries.company_id = v_company.id
      and work_entries.charge_id is null
      and not work_entries.needs_review
      and (v_company.tracking_start_on is null or work_entries.work_date >= v_company.tracking_start_on)
      and (work_entries.work_date < v_today - 7 or orders.status = 'completed')
      and not (
        orders.pricing_method is not distinct from 'fixed'
        and orders.unit_price_minor is not null
        and order_balances.charged_minor >= orders.unit_price_minor
      )
  ) as uncharged
  cross join (
    -- Past days of active employees: Monday to Saturday with no row, and any marked day left unconfirmed.
    -- Counting starts when the employee was added, or at the first marked day if it is earlier.
    select count(*) as day_count, min(days.work_date::date) as first_date
    from public.employees
    cross join lateral (
      select greatest(
        v_company.tracking_start_on,
        least(
          (employees.created_at at time zone v_company.time_zone)::date,
          (select min(work_date) from public.timesheet_days where employee_id = employees.id)
        )
      ) as first_day
    ) as span
    cross join lateral generate_series(span.first_day, v_today - 1, interval '1 day') as days (work_date)
    left join public.timesheet_days
      on timesheet_days.employee_id = employees.id and timesheet_days.work_date = days.work_date::date
    where employees.company_id = v_company.id
      and employees.archived_at is null
      and not coalesce(timesheet_days.is_confirmed, false)
      and (timesheet_days.id is not null or extract(isodow from days.work_date) <= 6)
  ) as timesheet;

  return v_result || jsonb_build_object(
    'as_of', v_as_of,
    'is_tracked', v_is_tracked,
    'tracking_start_on', v_company.tracking_start_on,
    'money', v_money,
    'debts', case when v_is_tracked then v_debts end,
    'machines', v_machines,
    'tasks', v_tasks
  );
end;
$$;

revoke execute on function
  public.contact_balances_on(date),
  public.employee_balances_on(date),
  public.dashboard_summary(date, date)
from public, anon, authenticated;

grant execute on function
  public.contact_balances_on(date),
  public.employee_balances_on(date),
  public.dashboard_summary(date, date)
to authenticated;
