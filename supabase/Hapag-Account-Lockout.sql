begin;

create table if not exists public.hapag_login_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  failures integer not null default 0,
  locked_until timestamptz
);

alter table public.hapag_login_attempts enable row level security;
revoke all on public.hapag_login_attempts from public, anon, authenticated;

-- Called only by the Edge Function. A row lock makes concurrent increments safe.
create or replace function public.hapag_login_attempt(login_email text, result text)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  account_id uuid;
  attempts public.hapag_login_attempts%rowtype;
begin
  select id into account_id from auth.users where lower(email) = lower(login_email);
  if account_id is null then return false; end if;

  insert into public.hapag_login_attempts(user_id) values (account_id)
  on conflict (user_id) do nothing;

  select * into attempts from public.hapag_login_attempts
  where user_id = account_id for update;

  if attempts.locked_until > now() then return true; end if;

  if attempts.locked_until is not null or result = 'success' then
    attempts.failures := 0;
  end if;

  if result = 'failure' then attempts.failures := attempts.failures + 1; end if;

  update public.hapag_login_attempts
  set failures = attempts.failures,
      locked_until = case when attempts.failures >= 5 then now() + interval '15 minutes' end
  where user_id = account_id;

  if result = 'failure' then
    insert into public.hapag_audit(actor_id, action, item_name)
    values (account_id, 'security.failed_login', login_email);
  end if;

  if result = 'failure' and attempts.failures = 5 then
    insert into public.hapag_audit(actor_id, action, item_name)
    values (account_id, 'security.lockout', login_email);
  end if;

  return attempts.failures >= 5;
end;
$$;

revoke all on function public.hapag_login_attempt(text, text)
  from public, anon, authenticated;
grant execute on function public.hapag_login_attempt(text, text) to service_role;

-- Register this as the Custom Access Token hook in Supabase Auth.
create or replace function public.hapag_block_locked_tokens(event jsonb)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if exists (select 1 from public.hapag_login_attempts
             where user_id = (event->>'user_id')::uuid and locked_until > now()) then
    return jsonb_build_object('error', jsonb_build_object(
      'http_code', 403, 'message', 'Account is temporarily locked.'
    ));
  end if;
  return jsonb_build_object('claims', event->'claims');
end;
$$;

revoke all on function public.hapag_block_locked_tokens(jsonb)
  from public, anon, authenticated;
grant execute on function public.hapag_block_locked_tokens(jsonb) to supabase_auth_admin;

commit;
