begin;

drop policy if exists admin_menu_write on public.hapag_menu;
drop policy if exists staff_menu_write on public.hapag_menu;

create policy staff_menu_write on public.hapag_menu for all to authenticated
  using (exists (select 1 from public.hapag_roles
                 where user_id = (select auth.uid()) and role = 'staff'))
  with check (exists (select 1 from public.hapag_roles
                      where user_id = (select auth.uid()) and role = 'staff'));

commit;
