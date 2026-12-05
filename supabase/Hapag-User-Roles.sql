begin;
alter table public.hapag_roles drop constraint if exists hapag_roles_role_check;
alter table public.hapag_roles add constraint hapag_roles_role_check
  check (role in ('admin', 'staff', 'customer'));

create or replace function public.hapag_default_customer()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.hapag_roles (user_id, role) values (new.id, 'customer')
  on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.hapag_default_customer() from public, anon, authenticated;
drop trigger if exists hapag_default_customer on auth.users;
create trigger hapag_default_customer after insert on auth.users
  for each row execute function public.hapag_default_customer();

insert into public.hapag_roles (user_id, role)
select id, 'customer' from auth.users on conflict (user_id) do nothing;

create or replace function public.hapag_list_users()
returns table (user_id uuid, email text, role text, is_self boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.hapag_roles r
                 where r.user_id = auth.uid() and r.role = 'admin') then
    raise exception 'Only Admin can manage roles.' using errcode = '42501';
  end if;
  return query select u.id, u.email::text, r.role, u.id = auth.uid()
    from auth.users u join public.hapag_roles r on r.user_id = u.id
    order by u.email, u.id;
end;
$$;

create or replace function public.hapag_set_role(target_user uuid, new_role text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old_role text;
begin
  -- Prevent concurrent admins from demoting one another at the same time.
  lock table public.hapag_roles in share row exclusive mode;
  if not exists (select 1 from public.hapag_roles
                 where user_id = auth.uid() and role = 'admin') then
    raise exception 'Only Admin can manage roles.' using errcode = '42501';
  end if;
  if target_user = auth.uid() then raise exception 'You cannot change your own role.'; end if;
  if new_role is null or new_role not in ('staff', 'customer') then
    raise exception 'Choose a valid role.';
  end if;
  select role into old_role from public.hapag_roles where user_id = target_user;
  if not found then raise exception 'Account not found.'; end if;
  if old_role = 'admin' then raise exception 'Admin accounts cannot be changed here.'; end if;
  if old_role = new_role then return; end if;
  update public.hapag_roles set role = new_role where user_id = target_user;
  insert into public.hapag_audit (actor_id, action)
    values (auth.uid(), 'Changed role for account ' || target_user::text
      || ' from ' || old_role || ' to ' || new_role);
end;
$$;

revoke all on function public.hapag_list_users() from public, anon, authenticated;
revoke all on function public.hapag_set_role(uuid, text) from public, anon, authenticated;
grant execute on function public.hapag_list_users() to authenticated;
grant execute on function public.hapag_set_role(uuid, text) to authenticated;
commit;
