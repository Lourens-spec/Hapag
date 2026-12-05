-- Create three distinct users in Supabase Authentication first.
-- Replace the three example emails below with those users' addresses.
begin;

alter table public.hapag_roles drop constraint if exists hapag_roles_role_check;
alter table public.hapag_roles add constraint hapag_roles_role_check
  check (role in ('admin', 'staff', 'customer'));

do $$
declare
  admin_email text := 'admin@example.com';
  staff_email text := 'staff@example.com';
  customer_email text := 'customer@example.com';
  assigned_count integer;
begin
  insert into public.hapag_roles (user_id, role)
  select u.id, accounts.role
  from (values (admin_email, 'admin'), (staff_email, 'staff'),
               (customer_email, 'customer')) as accounts(email, role)
  join auth.users u on lower(u.email) = lower(accounts.email)
  on conflict (user_id) do update set role = excluded.role;

  get diagnostics assigned_count = row_count;
  if assigned_count <> 3 then
    raise exception 'Create all three users in Authentication and check their addresses.';
  end if;
end;
$$;

commit;
