-- Stage 3: contacts, expenses, repairs and attachments.
-- The payments table arrives here with stage 4 columns, because "paid at once" expenses already create payments.

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default public.current_company_id() references public.companies (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  contact_name text check (char_length(contact_name) <= 120),
  phone text check (char_length(phone) <= 40),
  notes text check (char_length(notes) <= 2000),
  archived_at timestamptz,
  created_by uuid not null default auth.uid() references public.profiles (id),
  updated_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index contacts_company_name_idx on public.contacts (company_id, lower(name));

create table public.repairs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default public.current_company_id() references public.companies (id) on delete cascade,
  equipment_id uuid not null references public.equipment (id),
  title text not null check (char_length(title) between 1 and 120),
  started_on date not null,
  completed_on date,
  description text check (char_length(description) <= 2000),
  created_by uuid not null default auth.uid() references public.profiles (id),
  updated_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index repairs_company_idx on public.repairs (company_id);
create index repairs_equipment_idx on public.repairs (equipment_id);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default public.current_company_id() references public.companies (id) on delete cascade,
  expense_date date not null,
  description text not null check (char_length(description) between 1 and 200),
  -- Null only while the expense is marked for review.
  amount_minor bigint check (amount_minor between 1 and 999999999999),
  -- Category codes live in the app, so new ones need no migration.
  category text not null check (category ~ '^[a-z_]{1,40}$'),
  equipment_id uuid references public.equipment (id),
  repair_id uuid references public.repairs (id) on delete set null,
  contact_id uuid references public.contacts (id),
  -- The foreign key arrives with orders in stage 6.
  order_id uuid,
  fuel_liters numeric(12, 3) check (fuel_liters > 0),
  -- True keeps an automatic payment in public.payments; false means the company owes the contact.
  is_paid_now boolean not null default true,
  needs_review boolean not null default false,
  source_text text check (char_length(source_text) <= 4000),
  notes text check (char_length(notes) <= 2000),
  created_by uuid not null default auth.uid() references public.profiles (id),
  updated_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index expenses_company_date_idx on public.expenses (company_id, expense_date);
create index expenses_equipment_date_idx on public.expenses (equipment_id, expense_date);
create index expenses_repair_idx on public.expenses (repair_id);
create index expenses_contact_idx on public.expenses (contact_id);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default public.current_company_id() references public.companies (id) on delete cascade,
  expense_id uuid references public.expenses (id) on delete cascade,
  repair_id uuid references public.repairs (id) on delete cascade,
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 200),
  content_type text not null check (content_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  check (num_nonnulls(expense_id, repair_id) = 1)
);

create index attachments_expense_idx on public.attachments (expense_id);
create index attachments_repair_idx on public.attachments (repair_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default public.current_company_id() references public.companies (id) on delete cascade,
  payment_date date not null,
  direction text not null check (direction in ('in', 'out')),
  amount_minor bigint not null check (amount_minor between 1 and 999999999999),
  contact_id uuid references public.contacts (id),
  -- Foreign keys arrive with employees in stage 5 and orders in stage 6.
  employee_id uuid,
  order_id uuid,
  expense_id uuid references public.expenses (id),
  -- Created and kept in sync by its expense; never edited on its own.
  is_auto boolean not null default false,
  description text check (char_length(description) <= 500),
  reference text check (char_length(reference) <= 120),
  needs_review boolean not null default false,
  created_by uuid not null default auth.uid() references public.profiles (id),
  updated_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not is_auto or expense_id is not null)
);

create index payments_company_date_idx on public.payments (company_id, payment_date);
create index payments_expense_idx on public.payments (expense_id);
create unique index payments_auto_expense_idx on public.payments (expense_id) where is_auto;

create function public.company_today(p_company_id uuid)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select (now() at time zone time_zone)::date from public.companies where id = p_company_id;
$$;

create function public.contacts_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name = btrim(new.name);
  new.contact_name = public.clean_text(new.contact_name);
  new.phone = public.clean_text(new.phone);
  new.notes = public.clean_text(new.notes);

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

create function public.repairs_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.title = btrim(new.title);
  new.description = public.clean_text(new.description);

  if not exists (select 1 from public.equipment where id = new.equipment_id and company_id = new.company_id) then
    raise exception 'equipment_not_found';
  end if;
  if new.completed_on < new.started_on then
    raise exception 'invalid_repair_dates';
  end if;
  if greatest(new.started_on, new.completed_on) > public.company_today(new.company_id) then
    raise exception 'date_in_future';
  end if;
  return new;
end;
$$;

-- Expenses of a repair always belong to the machine of that repair.
create function public.repairs_sync_expenses()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.expenses set equipment_id = new.equipment_id where repair_id = new.id;
  return null;
end;
$$;

create function public.expenses_validate()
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
  return new;
end;
$$;

-- Keeps the automatic payment equal to its expense. Security definer: clients cannot write payments in this stage.
create function public.expenses_sync_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_paid_now and new.amount_minor is not null then
    insert into public.payments (
      company_id, payment_date, direction, amount_minor, contact_id, expense_id, is_auto, needs_review, created_by, updated_by
    )
    values (
      new.company_id, new.expense_date, 'out', new.amount_minor, new.contact_id, new.id, true, new.needs_review,
      new.created_by, new.updated_by
    )
    on conflict (expense_id) where is_auto do update set
      payment_date = excluded.payment_date,
      amount_minor = excluded.amount_minor,
      contact_id = excluded.contact_id,
      needs_review = excluded.needs_review,
      updated_by = excluded.updated_by;
  else
    delete from public.payments where expense_id = new.id and is_auto;
  end if;
  return null;
end;
$$;

create function public.expenses_before_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.payments where expense_id = old.id and not is_auto) then
    raise exception 'expense_has_payments';
  end if;
  delete from public.payments where expense_id = old.id and is_auto;
  return old;
end;
$$;

create function public.attachments_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_count integer;
begin
  new.file_name = btrim(new.file_name);

  if new.expense_id is not null
    and not exists (select 1 from public.expenses where id = new.expense_id and company_id = new.company_id) then
    raise exception 'expense_not_found';
  end if;
  if new.repair_id is not null
    and not exists (select 1 from public.repairs where id = new.repair_id and company_id = new.company_id) then
    raise exception 'repair_not_found';
  end if;

  -- Storage policies open only the folder named after the company.
  if new.storage_path not like new.company_id::text || '/%' then
    raise exception 'invalid_attachment';
  end if;

  select count(*) into v_count
  from public.attachments
  where (new.expense_id is not null and expense_id = new.expense_id)
     or (new.repair_id is not null and repair_id = new.repair_id);
  if v_count >= 10 then
    raise exception 'too_many_attachments';
  end if;
  return new;
end;
$$;

-- The currency is fixed once the company has any record with an amount.
create function public.companies_lock_currency()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.expenses where company_id = new.id)
    or exists (select 1 from public.payments where company_id = new.id) then
    raise exception 'currency_locked';
  end if;
  return new;
end;
$$;

create trigger contacts_validate before insert or update on public.contacts
  for each row execute function public.contacts_validate();
create trigger contacts_set_updated_at before update on public.contacts
  for each row execute function public.set_updated_at();
create trigger contacts_set_updated_by before update on public.contacts
  for each row execute function public.set_updated_by();

create trigger repairs_validate before insert or update on public.repairs
  for each row execute function public.repairs_validate();
create trigger repairs_set_updated_at before update on public.repairs
  for each row execute function public.set_updated_at();
create trigger repairs_set_updated_by before update on public.repairs
  for each row execute function public.set_updated_by();
create trigger repairs_sync_expenses after update of equipment_id on public.repairs
  for each row when (old.equipment_id is distinct from new.equipment_id) execute function public.repairs_sync_expenses();

create trigger expenses_validate before insert or update on public.expenses
  for each row execute function public.expenses_validate();
create trigger expenses_set_updated_at before update on public.expenses
  for each row execute function public.set_updated_at();
create trigger expenses_set_updated_by before update on public.expenses
  for each row execute function public.set_updated_by();
create trigger expenses_sync_payment after insert or update on public.expenses
  for each row execute function public.expenses_sync_payment();
create trigger expenses_before_delete before delete on public.expenses
  for each row execute function public.expenses_before_delete();

create trigger attachments_validate before insert on public.attachments
  for each row execute function public.attachments_validate();

create trigger payments_set_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

create trigger companies_lock_currency before update of currency_code, currency_minor_unit on public.companies
  for each row
  when (old.currency_code is distinct from new.currency_code or old.currency_minor_unit is distinct from new.currency_minor_unit)
  execute function public.companies_lock_currency();

alter table public.contacts enable row level security;
alter table public.repairs enable row level security;
alter table public.expenses enable row level security;
alter table public.attachments enable row level security;
alter table public.payments enable row level security;

create policy contacts_select on public.contacts for select to authenticated
  using (company_id = (select public.current_company_id()));
create policy contacts_insert on public.contacts for insert to authenticated
  with check (company_id = (select public.current_company_id()));
create policy contacts_update on public.contacts for update to authenticated
  using (company_id = (select public.current_company_id()))
  with check (company_id = (select public.current_company_id()));

create policy repairs_select on public.repairs for select to authenticated
  using (company_id = (select public.current_company_id()));
create policy repairs_insert on public.repairs for insert to authenticated
  with check (company_id = (select public.current_company_id()));
create policy repairs_update on public.repairs for update to authenticated
  using (company_id = (select public.current_company_id()))
  with check (company_id = (select public.current_company_id()));
create policy repairs_delete on public.repairs for delete to authenticated
  using (company_id = (select public.current_company_id()));

create policy expenses_select on public.expenses for select to authenticated
  using (company_id = (select public.current_company_id()));
create policy expenses_insert on public.expenses for insert to authenticated
  with check (company_id = (select public.current_company_id()));
create policy expenses_update on public.expenses for update to authenticated
  using (company_id = (select public.current_company_id()))
  with check (company_id = (select public.current_company_id()));
create policy expenses_delete on public.expenses for delete to authenticated
  using (company_id = (select public.current_company_id()));

create policy attachments_select on public.attachments for select to authenticated
  using (company_id = (select public.current_company_id()));
create policy attachments_insert on public.attachments for insert to authenticated
  with check (company_id = (select public.current_company_id()));
create policy attachments_delete on public.attachments for delete to authenticated
  using (company_id = (select public.current_company_id()));

create policy payments_select on public.payments for select to authenticated
  using (company_id = (select public.current_company_id()));

-- Company and authors come from defaults and triggers. Contacts are archived, never deleted.
-- The expense id comes from the client, so a repeated save returns the same expense instead of a second one.
-- expenses.order_id and manual payments open for writing in stages 6 and 4.
revoke all on public.contacts, public.repairs, public.expenses, public.attachments, public.payments from anon, authenticated;
grant select on public.contacts, public.repairs, public.expenses, public.attachments, public.payments to authenticated;
grant insert (name, contact_name, phone, notes, archived_at),
  update (name, contact_name, phone, notes, archived_at)
  on public.contacts to authenticated;
grant insert (equipment_id, title, started_on, completed_on, description),
  update (equipment_id, title, started_on, completed_on, description)
  on public.repairs to authenticated;
grant insert (
    id, expense_date, description, amount_minor, category, equipment_id, repair_id, contact_id, fuel_liters,
    is_paid_now, needs_review, source_text, notes
  ),
  update (
    expense_date, description, amount_minor, category, equipment_id, repair_id, contact_id, fuel_liters,
    is_paid_now, needs_review, source_text, notes
  )
  on public.expenses to authenticated;
grant insert (expense_id, repair_id, storage_path, file_name, content_type, size_bytes) on public.attachments to authenticated;
grant delete on public.repairs, public.expenses, public.attachments to authenticated;
grant all on public.contacts, public.repairs, public.expenses, public.attachments, public.payments to service_role;

revoke execute on function
  public.company_today(uuid),
  public.contacts_validate(),
  public.repairs_validate(),
  public.repairs_sync_expenses(),
  public.expenses_validate(),
  public.expenses_sync_payment(),
  public.expenses_before_delete(),
  public.attachments_validate(),
  public.companies_lock_currency()
from public, anon, authenticated;

-- Called from validation triggers that run with the rights of the writing user.
grant execute on function public.company_today(uuid) to authenticated;

-- Private bucket for receipt and breakdown photos: {company_id}/{expense or repair id}/{file}.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('attachments', 'attachments', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

create policy attachments_objects_select on storage.objects for select to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select public.current_company_id())::text);
create policy attachments_objects_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select public.current_company_id())::text);
create policy attachments_objects_delete on storage.objects for delete to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select public.current_company_id())::text);
