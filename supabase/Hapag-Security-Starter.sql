-- Run once in a new Hapag Supabase project.
begin;
create table public.hapag_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'staff'))
);
create table public.hapag_audit (
  id bigint generated always as identity primary key,
  happened_at timestamptz not null default now(),
  actor_id uuid,
  action text not null,
  item_id bigint
);
create table public.hapag_menu (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(btrim(name)) between 1 and 80),
  price_cents integer not null check (price_cents >= 0),
  portions integer not null check (portions >= 0)
);
alter table public.hapag_roles enable row level security;
alter table public.hapag_audit enable row level security;
alter table public.hapag_menu enable row level security;
revoke all on public.hapag_roles, public.hapag_audit, public.hapag_menu
  from public, anon, authenticated;
grant select on public.hapag_roles, public.hapag_audit, public.hapag_menu to authenticated;
grant insert, update, delete on public.hapag_menu to authenticated;

create policy own_role on public.hapag_roles for select to authenticated
  using (user_id = (select auth.uid()));
create policy staff_menu_read on public.hapag_menu for select to authenticated
  using (exists (select 1 from public.hapag_roles where user_id = (select auth.uid())));
create policy staff_menu_write on public.hapag_menu for all to authenticated
  using (exists (select 1 from public.hapag_roles
                 where user_id = (select auth.uid()) and role = 'staff'))
  with check (exists (select 1 from public.hapag_roles
                      where user_id = (select auth.uid()) and role = 'staff'));
create policy admin_audit_read on public.hapag_audit for select to authenticated
  using (exists (select 1 from public.hapag_roles
                 where user_id = (select auth.uid()) and role = 'admin'));

create function public.hapag_log_menu_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.hapag_audit(actor_id, action, item_id)
  values (auth.uid(), 'menu.' || lower(tg_op),
          case when tg_op = 'DELETE' then old.id else new.id end);
  return null;
end;
$$;
revoke all on function public.hapag_log_menu_change() from public, anon, authenticated;
create trigger hapag_menu_audit after insert or update or delete on public.hapag_menu
  for each row execute function public.hapag_log_menu_change();
commit;

-- After creating both test users in Authentication, replace the sample UUIDs.
-- insert into public.hapag_roles (user_id, role) values
--   ('11111111-1111-1111-1111-111111111111', 'admin'),
--   ('22222222-2222-2222-2222-222222222222', 'staff');
