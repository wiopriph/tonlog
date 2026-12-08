-- Stage 1: profiles, companies, memberships and access rules.

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  -- null means "not chosen": the interface falls back to the browser language.
  ui_locale text check (ui_locale ~ '^[a-z]{2}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  currency_minor_unit smallint not null check (currency_minor_unit between 0 and 3),
  time_zone text not null,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.company_members (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'manager')),
  status text not null check (status in ('invited', 'active', 'revoked')),
  invited_email text,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, user_id)
);

-- A user belongs to at most one company; a company has exactly one owner.
create unique index company_members_one_company_per_user
  on public.company_members (user_id) where status <> 'revoked';
create unique index company_members_one_owner
  on public.company_members (company_id) where role = 'owner';

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger companies_set_updated_at before update on public.companies
  for each row execute function public.set_updated_at();
create trigger company_members_set_updated_at before update on public.company_members
  for each row execute function public.set_updated_at();

create function public.companies_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name = btrim(new.name);
  begin
    perform now() at time zone new.time_zone;
  exception when others then
    raise exception 'invalid_time_zone';
  end;
  return new;
end;
$$;

create trigger companies_validate before insert or update on public.companies
  for each row execute function public.companies_validate();

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ), 80)
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Security definer helpers keep RLS policies from recursing into company_members.
create function public.current_company_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select company_id
  from public.company_members
  where user_id = (select auth.uid()) and status = 'active';
$$;

create function public.is_company_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.company_members
    where user_id = (select auth.uid()) and status = 'active' and role = 'owner'
  );
$$;

create function public.create_company(
  p_name text,
  p_currency_code text,
  p_currency_minor_unit smallint,
  p_time_zone text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_company_id uuid;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;
  if not exists (select 1 from auth.users where id = v_user_id and email_confirmed_at is not null) then
    raise exception 'email_not_confirmed';
  end if;
  if exists (select 1 from public.company_members where user_id = v_user_id and status <> 'revoked') then
    raise exception 'already_has_company';
  end if;

  insert into public.companies (name, currency_code, currency_minor_unit, time_zone, created_by)
  values (p_name, p_currency_code, p_currency_minor_unit, p_time_zone, v_user_id)
  returning id into v_company_id;

  insert into public.company_members (company_id, user_id, role, status, created_by)
  values (v_company_id, v_user_id, 'owner', 'active', v_user_id);

  return v_company_id;
exception when unique_violation then
  raise exception 'already_has_company';
end;
$$;

create function public.accept_invitation()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if not exists (select 1 from auth.users where id = v_user_id and email_confirmed_at is not null) then
    return false;
  end if;

  update public.company_members
  set status = 'active'
  where user_id = v_user_id and status = 'invited';

  return found;
end;
$$;

-- Returns 'added' when an existing user joined right away,
-- 'needs_invite' when the server still has to send an invitation email.
create function public.invite_member(p_email text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := (select auth.uid());
  v_email text := lower(btrim(p_email));
  v_company_id uuid;
  v_target_id uuid;
  v_is_confirmed boolean;
  v_membership public.company_members;
begin
  select company_id into v_company_id
  from public.company_members
  where user_id = v_owner_id and status = 'active' and role = 'owner';
  if v_company_id is null then
    raise exception 'not_owner';
  end if;
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or char_length(v_email) > 254 then
    raise exception 'invalid_email';
  end if;

  select id, email_confirmed_at is not null into v_target_id, v_is_confirmed
  from auth.users
  where lower(email) = v_email;
  if v_target_id is null then
    return 'needs_invite';
  end if;
  if v_target_id = v_owner_id then
    raise exception 'cannot_invite_self';
  end if;

  select * into v_membership
  from public.company_members
  where user_id = v_target_id and status <> 'revoked';
  if found then
    if v_membership.company_id <> v_company_id then
      raise exception 'user_has_company';
    end if;
    if v_membership.status = 'active' then
      raise exception 'already_member';
    end if;
  end if;

  if not v_is_confirmed then
    return 'needs_invite';
  end if;

  insert into public.company_members (company_id, user_id, role, status, invited_email, created_by)
  values (v_company_id, v_target_id, 'manager', 'active', v_email, v_owner_id)
  on conflict (company_id, user_id)
  do update set status = 'active', invited_email = excluded.invited_email;

  return 'added';
end;
$$;

-- Called by the server with the secret key after Supabase Auth has sent the invitation.
create function public.attach_invited_member(p_owner_id uuid, p_user_id uuid, p_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_company_id uuid;
begin
  select company_id into v_company_id
  from public.company_members
  where user_id = p_owner_id and status = 'active' and role = 'owner';
  if v_company_id is null then
    raise exception 'not_owner';
  end if;

  insert into public.company_members (company_id, user_id, role, status, invited_email, created_by)
  values (v_company_id, p_user_id, 'manager', 'invited', lower(btrim(p_email)), p_owner_id)
  on conflict (company_id, user_id)
  do update set status = 'invited', invited_email = excluded.invited_email
  where public.company_members.status <> 'active';
exception when unique_violation then
  raise exception 'user_has_company';
end;
$$;

create function public.revoke_member(p_member_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_company_id uuid;
begin
  select company_id into v_company_id
  from public.company_members
  where user_id = (select auth.uid()) and status = 'active' and role = 'owner';
  if v_company_id is null then
    raise exception 'not_owner';
  end if;

  update public.company_members
  set status = 'revoked'
  where id = p_member_id and company_id = v_company_id and role <> 'owner' and status <> 'revoked';
  if not found then
    raise exception 'member_not_found';
  end if;
end;
$$;

alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.company_members enable row level security;

create policy profiles_select on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1
      from public.company_members
      where company_members.user_id = profiles.id
        and company_members.company_id = (select public.current_company_id())
    )
  );
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy companies_select on public.companies for select to authenticated
  using (id = (select public.current_company_id()));
create policy companies_update on public.companies for update to authenticated
  using (id = (select public.current_company_id()) and (select public.is_company_owner()))
  with check (id = (select public.current_company_id()) and (select public.is_company_owner()));

create policy company_members_select on public.company_members for select to authenticated
  using (
    user_id = (select auth.uid())
    or company_id = (select public.current_company_id())
  );

-- Explicit grants: only the columns a user may edit are writable, the rest goes through functions.
revoke all on public.profiles, public.companies, public.company_members from anon, authenticated;
grant select on public.profiles, public.companies, public.company_members to authenticated;
grant update (display_name, ui_locale) on public.profiles to authenticated;
grant update (name, currency_code, currency_minor_unit, time_zone) on public.companies to authenticated;
grant all on public.profiles, public.companies, public.company_members to service_role;

revoke execute on function
  public.set_updated_at(),
  public.companies_validate(),
  public.handle_new_user(),
  public.current_company_id(),
  public.is_company_owner(),
  public.create_company(text, text, smallint, text),
  public.accept_invitation(),
  public.invite_member(text),
  public.attach_invited_member(uuid, uuid, text),
  public.revoke_member(uuid)
from public, anon, authenticated;

grant execute on function
  public.current_company_id(),
  public.is_company_owner(),
  public.create_company(text, text, smallint, text),
  public.accept_invitation(),
  public.invite_member(text),
  public.revoke_member(uuid)
to authenticated;

grant execute on function public.attach_invited_member(uuid, uuid, text) to service_role;
