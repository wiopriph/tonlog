-- Stage 2: machines and work entries.

create table public.equipment (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default public.current_company_id() references public.companies (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  type text not null check (type in ('excavator', 'tractor', 'truck', 'crane', 'other')),
  is_external boolean not null default false,
  aliases text[] not null default '{}',
  brand text check (char_length(brand) <= 80),
  model text check (char_length(model) <= 80),
  plate_number text check (char_length(plate_number) <= 40),
  notes text check (char_length(notes) <= 2000),
  archived_at timestamptz,
  created_by uuid not null default auth.uid() references public.profiles (id),
  updated_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index equipment_company_idx on public.equipment (company_id);

create table public.work_entries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default public.current_company_id() references public.companies (id) on delete cascade,
  equipment_id uuid not null references public.equipment (id),
  work_date date not null,
  kind text not null check (kind in ('time', 'trips')),
  -- Array of {"start": "08:40", "end": "11:30"}: local time of work_date, no time zone.
  intervals jsonb not null default '[]',
  manual_minutes integer check (manual_minutes between 1 and 1440),
  -- Filled by work_entries_validate, never by the client.
  net_minutes integer,
  trip_count integer check (trip_count between 1 and 999),
  place text check (char_length(place) <= 120),
  description text check (char_length(description) <= 2000),
  source_text text check (char_length(source_text) <= 4000),
  needs_review boolean not null default false,
  -- Foreign keys for both arrive with orders and charges in stage 6.
  order_id uuid,
  charge_id uuid,
  created_by uuid not null default auth.uid() references public.profiles (id),
  updated_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index work_entries_company_date_idx on public.work_entries (company_id, work_date);
create index work_entries_equipment_date_idx on public.work_entries (equipment_id, work_date);

create function public.set_updated_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_by = coalesce((select auth.uid()), new.updated_by);
  return new;
end;
$$;

create function public.clean_text(p_value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(btrim(p_value), '');
$$;

create function public.equipment_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name = btrim(new.name);
  new.brand = public.clean_text(new.brand);
  new.model = public.clean_text(new.model);
  new.plate_number = public.clean_text(new.plate_number);
  new.notes = public.clean_text(new.notes);

  -- Trimmed, without blanks and case-insensitive duplicates, in the order they were typed.
  select coalesce(array_agg(alias order by alias_order), '{}')
  into new.aliases
  from (
    select distinct on (lower(btrim(alias))) btrim(alias) as alias, alias_order
    from unnest(new.aliases) with ordinality as listed (alias, alias_order)
    where btrim(alias) <> ''
    order by lower(btrim(alias)), alias_order
  ) as cleaned;

  if cardinality(new.aliases) > 20 or exists (select 1 from unnest(new.aliases) as alias where char_length(alias) > 60) then
    raise exception 'invalid_aliases';
  end if;
  return new;
end;
$$;

-- 'HH:MM' to minutes from midnight; '24:00' only as an interval end. Null when the text is not a time.
create function public.work_time_minutes(p_value text, p_is_end boolean)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when p_value ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then split_part(p_value, ':', 1)::integer * 60 + split_part(p_value, ':', 2)::integer
    when p_is_end and p_value = '24:00' then 1440
  end;
$$;

create function public.work_entries_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_today date;
  v_count integer;
  v_is_malformed boolean;
  v_has_open boolean;
  v_has_overlap boolean;
  v_minutes integer;
  v_intervals jsonb;
  v_other_minutes integer;
begin
  new.place = public.clean_text(new.place);
  new.description = public.clean_text(new.description);
  new.source_text = public.clean_text(new.source_text);

  if not exists (select 1 from public.equipment where id = new.equipment_id and company_id = new.company_id) then
    raise exception 'equipment_not_found';
  end if;

  select (now() at time zone time_zone)::date into v_today from public.companies where id = new.company_id;
  if new.work_date > v_today then
    raise exception 'work_date_in_future';
  end if;

  if jsonb_typeof(new.intervals) <> 'array' then
    raise exception 'invalid_intervals';
  end if;

  if new.kind = 'trips' then
    if jsonb_array_length(new.intervals) > 0 or new.manual_minutes is not null then
      raise exception 'invalid_work_entry';
    end if;
    if new.trip_count is null and not new.needs_review then
      raise exception 'incomplete_work_entry';
    end if;
    new.net_minutes = null;
    return new;
  end if;

  if new.trip_count is not null or (jsonb_array_length(new.intervals) > 0 and new.manual_minutes is not null) then
    raise exception 'invalid_work_entry';
  end if;

  -- An interval without an end is allowed only on an entry marked for review.
  with parsed as (
    select
      jsonb_typeof(item) = 'object' as is_object,
      public.work_time_minutes(item ->> 'start', false) as start_minute,
      public.work_time_minutes(item ->> 'end', true) as end_minute,
      coalesce(item ->> 'end', '') = '' as is_open
    from jsonb_array_elements(new.intervals) as item
  ),
  ordered as (
    select parsed.*, lag(end_minute) over (order by start_minute) as previous_end
    from parsed
  )
  select
    count(*),
    coalesce(bool_or(not is_object or start_minute is null or (not is_open and (end_minute is null or end_minute <= start_minute))), false),
    coalesce(bool_or(is_open), false),
    coalesce(bool_or(start_minute < previous_end), false),
    coalesce(sum(end_minute - start_minute) filter (where not is_open), 0),
    coalesce(jsonb_agg(
      jsonb_build_object('start', to_char(start_minute / 60, 'FM00') || ':' || to_char(start_minute % 60, 'FM00'))
      || case when is_open then '{"end": null}'::jsonb
         else jsonb_build_object('end', to_char(end_minute / 60, 'FM00') || ':' || to_char(end_minute % 60, 'FM00')) end
      order by start_minute
    ), '[]')
  into v_count, v_is_malformed, v_has_open, v_has_overlap, v_minutes, v_intervals
  from ordered;

  if v_is_malformed then
    raise exception 'invalid_intervals';
  end if;
  if v_has_overlap then
    raise exception 'intervals_overlap';
  end if;
  if not new.needs_review and (v_has_open or (v_count = 0 and new.manual_minutes is null)) then
    raise exception 'incomplete_work_entry';
  end if;

  new.intervals = v_intervals;
  new.net_minutes = coalesce(new.manual_minutes, nullif(v_minutes, 0));

  if not new.needs_review then
    select coalesce(sum(net_minutes), 0) into v_other_minutes
    from public.work_entries
    where equipment_id = new.equipment_id
      and work_date = new.work_date
      and not needs_review
      and id <> new.id;
    if v_other_minutes + new.net_minutes > 1440 then
      raise exception 'day_minutes_exceeded';
    end if;
  end if;

  return new;
end;
$$;

create trigger equipment_validate before insert or update on public.equipment
  for each row execute function public.equipment_validate();
create trigger equipment_set_updated_at before update on public.equipment
  for each row execute function public.set_updated_at();
create trigger equipment_set_updated_by before update on public.equipment
  for each row execute function public.set_updated_by();

create trigger work_entries_validate before insert or update on public.work_entries
  for each row execute function public.work_entries_validate();
create trigger work_entries_set_updated_at before update on public.work_entries
  for each row execute function public.set_updated_at();
create trigger work_entries_set_updated_by before update on public.work_entries
  for each row execute function public.set_updated_by();

-- Copies entries from the nearest earlier day with work to p_work_date.
-- With p_equipment_id only that machine is copied; machines that already have entries on the target date are skipped.
-- Security definer because it writes company_id and order_id, which clients cannot set directly.
create function public.repeat_previous_day(p_work_date date, p_equipment_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_company_id uuid := (select public.current_company_id());
  v_source_date date;
  v_copied integer;
begin
  if v_company_id is null then
    raise exception 'not_authenticated';
  end if;

  select max(work_entries.work_date) into v_source_date
  from public.work_entries
  join public.equipment on equipment.id = work_entries.equipment_id
  where work_entries.company_id = v_company_id
    and work_entries.work_date < p_work_date
    and equipment.archived_at is null
    and (p_equipment_id is null or work_entries.equipment_id = p_equipment_id);
  if v_source_date is null then
    return jsonb_build_object('copied', 0, 'source_date', null);
  end if;

  insert into public.work_entries (
    company_id, equipment_id, work_date, kind, intervals, manual_minutes, trip_count, place, order_id, needs_review
  )
  select
    source.company_id, source.equipment_id, p_work_date, source.kind, source.intervals, source.manual_minutes,
    source.trip_count, source.place, source.order_id, source.needs_review
  from public.work_entries as source
  join public.equipment on equipment.id = source.equipment_id
  where source.company_id = v_company_id
    and source.work_date = v_source_date
    and equipment.archived_at is null
    and (p_equipment_id is null or source.equipment_id = p_equipment_id)
    and not exists (
      select 1
      from public.work_entries as existing
      where existing.equipment_id = source.equipment_id and existing.work_date = p_work_date
    )
  order by source.created_at;
  get diagnostics v_copied = row_count;

  return jsonb_build_object('copied', v_copied, 'source_date', v_source_date);
end;
$$;

alter table public.equipment enable row level security;
alter table public.work_entries enable row level security;

create policy equipment_select on public.equipment for select to authenticated
  using (company_id = (select public.current_company_id()));
create policy equipment_insert on public.equipment for insert to authenticated
  with check (company_id = (select public.current_company_id()));
create policy equipment_update on public.equipment for update to authenticated
  using (company_id = (select public.current_company_id()))
  with check (company_id = (select public.current_company_id()));

create policy work_entries_select on public.work_entries for select to authenticated
  using (company_id = (select public.current_company_id()));
create policy work_entries_insert on public.work_entries for insert to authenticated
  with check (company_id = (select public.current_company_id()));
create policy work_entries_update on public.work_entries for update to authenticated
  using (company_id = (select public.current_company_id()))
  with check (company_id = (select public.current_company_id()));
create policy work_entries_delete on public.work_entries for delete to authenticated
  using (company_id = (select public.current_company_id()));

-- Company, authors and computed minutes come from defaults and triggers, so they are not writable.
-- Machines are archived, never deleted. order_id opens for writing in stage 6.
revoke all on public.equipment, public.work_entries from anon, authenticated;
grant select on public.equipment, public.work_entries to authenticated;
grant insert (name, type, is_external, aliases, brand, model, plate_number, notes, archived_at),
  update (name, type, is_external, aliases, brand, model, plate_number, notes, archived_at)
  on public.equipment to authenticated;
grant insert (equipment_id, work_date, kind, intervals, manual_minutes, trip_count, place, description, source_text, needs_review),
  update (equipment_id, work_date, kind, intervals, manual_minutes, trip_count, place, description, source_text, needs_review)
  on public.work_entries to authenticated;
grant delete on public.work_entries to authenticated;
grant all on public.equipment, public.work_entries to service_role;

revoke execute on function
  public.set_updated_by(),
  public.clean_text(text),
  public.equipment_validate(),
  public.work_time_minutes(text, boolean),
  public.work_entries_validate(),
  public.repeat_previous_day(date, uuid)
from public, anon, authenticated;

-- The two helpers are called from triggers that run with the rights of the writing user.
grant execute on function
  public.clean_text(text),
  public.work_time_minutes(text, boolean),
  public.repeat_previous_day(date, uuid)
to authenticated;
