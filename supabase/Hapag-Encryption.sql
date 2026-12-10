begin;

alter table public.hapag_orders add column if not exists items_enc bytea;
alter table public.hapag_orders alter column items drop not null;

create or replace function public.hapag_orders_key() returns text
language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets
  where name = 'hapag_orders_key';
$$;
revoke all on function public.hapag_orders_key() from public, anon, authenticated;

update public.hapag_orders
set items_enc = extensions.pgp_sym_encrypt(items::text, public.hapag_orders_key(), 'cipher-algo=aes256'),
    items = null
where items is not null and items_enc is null
  and public.hapag_orders_key() is not null;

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
  insert into public.hapag_orders (ordered_by, items_enc, total_cents)
    values (auth.uid(),
            extensions.pgp_sym_encrypt(order_items::text, public.hapag_orders_key(), 'cipher-algo=aes256'),
            total)
    returning id into order_id;
  return order_id;
end;
$$;
revoke all on function public.hapag_place_order(jsonb) from public, anon, authenticated;
grant execute on function public.hapag_place_order(jsonb) to authenticated;

create or replace function public.hapag_read_orders()
returns table (id bigint, created_at timestamptz, ordered_by uuid, items jsonb, total_cents bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.hapag_roles r
                 where r.user_id = auth.uid() and r.role in ('staff', 'admin')) then
    raise exception 'Only staff and admin can view orders.' using errcode = '42501';
  end if;
  return query
    select o.id, o.created_at, o.ordered_by,
           extensions.pgp_sym_decrypt(o.items_enc, public.hapag_orders_key())::jsonb,
           o.total_cents
    from public.hapag_orders o
    order by o.created_at desc;
end;
$$;
revoke all on function public.hapag_read_orders() from public, anon, authenticated;
grant execute on function public.hapag_read_orders() to authenticated;

revoke select on public.hapag_orders from authenticated;

commit;