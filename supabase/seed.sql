-- Local development only. Applied by `supabase db reset`; never run against production.
-- Demo owner with a ready company: sign in with demo@tonlog.test / tonlog-demo-2026
do $$
declare
  v_email constant text := 'demo@tonlog.test';
  v_password constant text := 'tonlog-demo-2026';
  v_user_id uuid := gen_random_uuid();
  v_company_id uuid;
  v_machine_id uuid;
  v_shop_id uuid;
  v_mechanic_id uuid;
  v_repair_id uuid;
  v_client_id uuid;
  v_mechanic_expense_id uuid;
  v_operator_id uuid;
  v_driver_id uuid;
  v_order_id uuid;
  v_charge_id uuid := gen_random_uuid();
  v_this_monday constant date := date_trunc('week', current_date)::date;
  v_last_monday constant date := date_trunc('week', current_date)::date - 7;
begin
  if exists (select 1 from auth.users where email = v_email) then
    return;
  end if;

  -- Auth expects empty strings, not nulls, in the token columns.
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  )
  values (
    '00000000-0000-0000-0000-000000000000', v_user_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(v_password, extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}', '{"display_name": "Demo Owner"}', now(), now(),
    '', '', '', ''
  );

  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), v_user_id, v_user_id::text, 'email',
    jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true),
    now(), now(), now()
  );

  insert into public.companies (name, currency_code, currency_minor_unit, time_zone, created_by)
  values ('Superman Demo', 'THB', 2, 'Asia/Bangkok', v_user_id)
  returning id into v_company_id;

  insert into public.company_members (company_id, user_id, role, status, created_by)
  values (v_company_id, v_user_id, 'owner', 'active', v_user_id);

  insert into public.equipment (company_id, name, type, is_external, aliases, model, created_by, updated_by)
  values
    (v_company_id, 'PC 70', 'excavator', false, array['พีซี 70', 'โกเบ'], 'PC 70', v_user_id, v_user_id),
    (v_company_id, 'Kubota', 'tractor', false, array['คูโบต้า'], null, v_user_id, v_user_id),
    (v_company_id, 'หกล้อฟินิกซ์', 'truck', false, array['หกล้อ', 'Phoenix'], null, v_user_id, v_user_id),
    (v_company_id, 'หกล้อเช่า', 'truck', true, array['หกล้อ'], null, v_user_id, v_user_id);

  select id into v_machine_id from public.equipment where company_id = v_company_id and name = 'PC 70';

  insert into public.contacts (company_id, name, phone, created_by, updated_by)
  values (v_company_id, 'Samui Parts', '077 000 000', v_user_id, v_user_id)
  returning id into v_shop_id;
  insert into public.contacts (company_id, name, contact_name, created_by, updated_by)
  values (v_company_id, 'ช่างเอก', 'Ek', v_user_id, v_user_id)
  returning id into v_mechanic_id;

  insert into public.repairs (company_id, equipment_id, title, started_on, completed_on, created_by, updated_by)
  values (v_company_id, v_machine_id, 'Hydraulic hose replacement', current_date - 5, current_date - 3, v_user_id, v_user_id)
  returning id into v_repair_id;

  insert into public.expenses (
    company_id, expense_date, description, amount_minor, category, equipment_id, repair_id, contact_id, fuel_liters,
    is_paid_now, created_by, updated_by
  )
  values
    (v_company_id, current_date - 5, 'Hydraulic hose PC 70', 250000, 'parts', v_machine_id, v_repair_id, v_shop_id, null, true, v_user_id, v_user_id),
    (v_company_id, current_date - 4, 'Hose fittings', 20000, 'parts', v_machine_id, v_repair_id, v_shop_id, null, true, v_user_id, v_user_id),
    (v_company_id, current_date - 3, 'Mechanic work', 100000, 'repair_service', v_machine_id, v_repair_id, v_mechanic_id, null, false, v_user_id, v_user_id),
    (v_company_id, current_date - 2, 'Diesel, shared stock', 300000, 'fuel', null, null, null, 100, true, v_user_id, v_user_id),
    (v_company_id, current_date - 1, 'Diesel PC 70', 160000, 'fuel', v_machine_id, null, null, 50, true, v_user_id, v_user_id);

  -- Money: tracking started a month ago with 40 000 in hand; a client pays an old debt in parts.
  update public.companies set tracking_start_on = current_date - 30, opening_cash_minor = 4000000 where id = v_company_id;

  insert into public.contacts (company_id, name, opening_receivable_minor, opening_note, created_by, updated_by)
  values (v_company_id, 'Villa Lamai', 5000000, 'Site clearing before the start', v_user_id, v_user_id)
  returning id into v_client_id;

  select id into v_mechanic_expense_id from public.expenses where company_id = v_company_id and description = 'Mechanic work';

  insert into public.payments (
    company_id, payment_date, direction, amount_minor, contact_id, expense_id, description, created_by, updated_by
  )
  values
    (v_company_id, current_date - 6, 'in', 2000000, v_client_id, null, 'First part', v_user_id, v_user_id),
    (v_company_id, current_date - 2, 'out', 40000, v_mechanic_id, v_mechanic_expense_id, null, v_user_id, v_user_id);

  -- Salary: last week is confirmed, the operator got a part of it, the driver has an old debt.
  insert into public.employees (company_id, name, daily_rate_minor, created_by, updated_by)
  values (v_company_id, 'Somchai', 100000, v_user_id, v_user_id)
  returning id into v_operator_id;

  insert into public.employees (company_id, name, daily_rate_minor, opening_balance_minor, opening_balance_note, created_by, updated_by)
  values (v_company_id, 'Nok', 80000, 300000, 'Salary owed before the start', v_user_id, v_user_id)
  returning id into v_driver_id;

  insert into public.timesheet_days (company_id, employee_id, work_date, status, bonus_minor, note, is_confirmed, created_by, updated_by)
  select
    v_company_id, employees.id, v_last_monday + day_offset,
    case when employees.id = v_driver_id and day_offset = 2 then 'sick' else 'worked' end,
    case when employees.id = v_operator_id and day_offset = 5 then 60000 else 0 end,
    case when employees.id = v_operator_id and day_offset = 5 then 'Long day at the villa' end,
    true, v_user_id, v_user_id
  from public.employees
  cross join generate_series(0, 5) as day_offset
  where employees.company_id = v_company_id;

  insert into public.payments (company_id, payment_date, direction, amount_minor, employee_id, description, created_by, updated_by)
  values (v_company_id, current_date - 1, 'out', 400000, v_operator_id, 'Salary, part', v_user_id, v_user_id);

  -- Orders: last week's work at the villa is charged (11 h at 1 000) and partly paid; this week's work waits for a charge.
  insert into public.orders (company_id, contact_id, place, pricing_method, unit_price_minor, terms_text, created_by, updated_by)
  values (v_company_id, v_client_id, 'Lamai', 'hourly', 100000, 'Delivery is included. Two hours minimum per call-out.', v_user_id, v_user_id)
  returning id into v_order_id;

  insert into public.charges (
    id, company_id, contact_id, order_id, equipment_id, period_from, period_to, charge_date, pricing_method,
    quantity, unit_price_minor, calculated_amount_minor, amount_minor, created_by, updated_by
  )
  values (
    v_charge_id, v_company_id, v_client_id, v_order_id, v_machine_id, v_last_monday, v_last_monday + 6, v_last_monday + 6, 'hourly',
    11, 100000, 1100000, 1100000, v_user_id, v_user_id
  );

  insert into public.work_entries (
    company_id, equipment_id, work_date, kind, intervals, manual_minutes, place, order_id, charge_id, created_by, updated_by
  )
  values
    (v_company_id, v_machine_id, v_last_monday, 'time', '[{"start": "08:00", "end": "12:00"}]', null, 'Lamai', v_order_id, v_charge_id, v_user_id, v_user_id),
    (v_company_id, v_machine_id, v_last_monday + 1, 'time', '[{"start": "08:00", "end": "11:40"}]', null, 'Lamai', v_order_id, v_charge_id, v_user_id, v_user_id),
    (v_company_id, v_machine_id, v_last_monday + 2, 'time', '[]', 180, 'Lamai', v_order_id, v_charge_id, v_user_id, v_user_id),
    (v_company_id, v_machine_id, v_this_monday, 'time', '[{"start": "08:00", "end": "10:30"}]', null, 'Lamai', v_order_id, null, v_user_id, v_user_id);

  insert into public.payments (company_id, payment_date, direction, amount_minor, contact_id, order_id, description, created_by, updated_by)
  values (v_company_id, v_last_monday + 6, 'in', 500000, v_client_id, v_order_id, 'For last week, part', v_user_id, v_user_id);
end;
$$;
