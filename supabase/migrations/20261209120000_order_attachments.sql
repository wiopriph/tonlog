-- Files of an order: the offer given to the client, the final receipt, photos of the site.

alter table public.attachments
  add column order_id uuid references public.orders (id) on delete cascade;

alter table public.attachments drop constraint attachments_check;
alter table public.attachments
  add constraint attachments_check check (num_nonnulls(expense_id, repair_id, order_id) = 1);

create index attachments_order_idx on public.attachments (order_id);

create or replace function public.attachments_validate()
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
  if new.order_id is not null
    and not exists (select 1 from public.orders where id = new.order_id and company_id = new.company_id) then
    raise exception 'order_not_found';
  end if;

  -- Storage policies open only the folder named after the company.
  if new.storage_path not like new.company_id::text || '/%' then
    raise exception 'invalid_attachment';
  end if;

  select count(*) into v_count
  from public.attachments
  where (new.expense_id is not null and expense_id = new.expense_id)
     or (new.repair_id is not null and repair_id = new.repair_id)
     or (new.order_id is not null and order_id = new.order_id);
  if v_count >= 10 then
    raise exception 'too_many_attachments';
  end if;
  return new;
end;
$$;

grant insert (order_id) on public.attachments to authenticated;

revoke execute on function public.attachments_validate() from public, anon, authenticated;
