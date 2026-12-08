-- Local development only. Applied by `supabase db reset`; never run against production.
-- Demo owner with a ready company: sign in with demo@tonlog.test / tonlog-demo-2026
do $$
declare
  v_email constant text := 'demo@tonlog.test';
  v_password constant text := 'tonlog-demo-2026';
  v_user_id uuid := gen_random_uuid();
  v_company_id uuid;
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
end;
$$;
