begin;

insert into public.hapag_menu (name, price_cents, portions) values
  ('Chicken Adobo', 7500, 12), ('Pork Sinigang', 9500, 7),
  ('Pancit Bihon', 5500, 4), ('Steamed Rice', 1500, 24)
on conflict (name) do nothing;

create table if not exists public.hapag_orders (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  ordered_by uuid not null,
  items jsonb not null,
  total_cents bigint not null
);

alter table public.hapag_orders enable row level security;
revoke all on public.hapag_orders from public, anon, authenticated;
grant select on public.hapag_orders to authenticated;
drop policy if exists staff_read_orders on public.hapag_orders;
create policy staff_read_orders on public.hapag_orders for select to authenticated
  using (exists (select 1 from public.hapag_roles
    where user_id = (select auth.uid()) and role in ('staff', 'admin')));

create or replace function public.hapag_place_order(cart jsonb) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  line record;
  dish public.hapag_menu%rowtype;
  quantity integer;
  order_items jsonb := '[]';
  total bigint := 0;
  order_id bigint;
begin
  if not exists (select 1 from public.hapag_roles
    where user_id = auth.uid() and role in ('customer', 'admin')) then
    raise exception 'This account cannot place orders.';
  end if;
  if cart is null or jsonb_typeof(cart) <> 'object' or cart = '{}'::jsonb then
    raise exception 'Add a dish before placing an order.';
  end if;
  -- Process dishes in the same order so concurrent orders lock rows consistently.
  for line in select key, value from jsonb_each_text(cart) order by key loop
    if line.key !~ '^[1-9][0-9]{0,17}$' or line.value is null
       or line.value !~ '^[1-9][0-9]{0,4}$' then
      raise exception 'An order quantity or dish is invalid.';
    end if;
    quantity := line.value::integer;
    update public.hapag_menu set portions = portions - quantity
      where id = line.key::bigint and portions >= quantity
      returning * into dish;
    if not found then
      raise exception 'A dish has insufficient portions. Refresh the menu and try again.';
    end if;
    order_items := order_items || jsonb_build_array(jsonb_build_object(
      'id', dish.id, 'name', dish.name, 'price', dish.price_cents, 'quantity', quantity
    ));
    total := total + dish.price_cents::bigint * quantity;
  end loop;
  insert into public.hapag_orders (ordered_by, items, total_cents)
    values (auth.uid(), order_items, total) returning id into order_id;
  return order_id;
end;
$$;
revoke all on function public.hapag_place_order(jsonb) from public, anon, authenticated;
grant execute on function public.hapag_place_order(jsonb) to authenticated;
commit;
