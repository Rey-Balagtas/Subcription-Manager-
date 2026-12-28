create table public.trackers (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  revision uuid not null default gen_random_uuid(),
  currency text not null default 'PHP' check (currency ~ '^[A-Z]{3}$'),
  items jsonb not null default '[]' check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 1000 and octet_length(items::text) <= 500000),
  email_enabled boolean not null default true
);
alter table public.trackers enable row level security;
revoke all on public.trackers from public, anon, authenticated;
grant select, insert, update on public.trackers to authenticated;
create policy own_tracker on public.trackers for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.renewal_mail (
  user_id uuid references auth.users(id) on delete cascade,
  due date not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, due)
);
alter table public.renewal_mail enable row level security;
revoke all on public.renewal_mail from public, anon, authenticated;
grant select,insert on public.renewal_mail to service_role;

-- Only the scheduled server function may read verified delivery addresses.
create function public.reminder_accounts(target_date date, after_id uuid default null)
returns table(user_id uuid, email text, currency text, items jsonb)
language sql stable security definer set search_path = '' as $$
  select t.user_id, u.email::text, t.currency, t.items
  from public.trackers t join auth.users u on u.id=t.user_id
  where t.email_enabled and u.email_confirmed_at is not null
    and u.email is not null and u.deleted_at is null
    and (u.banned_until is null or u.banned_until < now())
    and (after_id is null or t.user_id > after_id)
    and not exists (select 1 from public.renewal_mail m where m.user_id=t.user_id and m.due=target_date)
  order by t.user_id limit 100
$$;
revoke all on function public.reminder_accounts(date,uuid) from public, anon, authenticated;
grant execute on function public.reminder_accounts(date,uuid) to service_role;
