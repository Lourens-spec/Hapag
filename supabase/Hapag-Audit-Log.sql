begin;

alter table public.hapag_audit add column if not exists item_name text;

create or replace function public.hapag_log_menu_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.hapag_audit(actor_id, action, item_id, item_name)
  values (auth.uid(), 'menu.' || lower(tg_op),
          case when tg_op = 'DELETE' then old.id else new.id end,
          case when tg_op = 'DELETE' then old.name else new.name end);
  return null;
end;
$$;

create or replace function public.hapag_admin_audit()
returns table (happened_at timestamptz, actor text, action text, item text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.hapag_roles r
                 where r.user_id = auth.uid() and r.role = 'admin') then
    raise exception 'Only Hapag admins can view the audit log.' using errcode = '42501';
  end if;

  return query
    select activity.event_time, activity.event_actor, activity.event_action, activity.event_item
    from (
      select a.happened_at as event_time,
        case when a.actor_id is null then 'Database' else coalesce(initcap(r.role), 'Former account') end as event_actor,
        a.action as event_action,
        coalesce(a.item_name, '#' || a.item_id::text) as event_item
      from public.hapag_audit a
      left join public.hapag_roles r on r.user_id = a.actor_id

      union all

      select l.created_at,
        initcap(r.role),
        l.payload->>'action', null::text
      from auth.audit_log_entries l
      join public.hapag_roles r on r.user_id::text = l.payload->>'actor_id'
      where l.payload->>'action' in ('login', 'logout')
    ) activity
    order by activity.event_time desc
    limit 100;
end;
$$;
revoke all on function public.hapag_admin_audit() from public, anon, authenticated;
grant execute on function public.hapag_admin_audit() to authenticated;
commit;
