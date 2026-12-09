-- Run once in Supabase SQL Editor as project owner. Then provision your admin UUID below.
begin;
create table if not exists public.laxmi_workspaces (
 owner_id uuid primary key references auth.users(id) on delete restrict,
 revision integer not null default 0 check (revision >= 0),
 data jsonb,
 updated_at timestamptz not null default now(),
 check (data is null or jsonb_typeof(data) = 'object')
);
alter table public.laxmi_workspaces enable row level security;
revoke all on public.laxmi_workspaces from public, anon, authenticated;
grant select on public.laxmi_workspaces to authenticated;
drop policy if exists laxmi_owner_read on public.laxmi_workspaces;
create policy laxmi_owner_read on public.laxmi_workspaces for select to authenticated using ((select auth.uid()) = owner_id);
-- Owner-only atomic compare-and-swap. No direct browser insert/update/delete grants.
create or replace function public.laxmi_commit(expected_revision integer, next_data jsonb)
returns table(revision integer, data jsonb)
language plpgsql security definer set search_path = '' as $$
declare caller uuid := auth.uid(); k text;
begin
 if caller is null then raise exception 'Authentication required'; end if;
 if next_data is null or jsonb_typeof(next_data) is distinct from 'object' or pg_column_size(next_data)>5000000 then raise exception 'Invalid or oversized workspace'; end if;
 foreach k in array array['products','bills','customers','suppliers','purchases','returns','expenses'] loop
  if jsonb_typeof(next_data->k) is distinct from 'array' then raise exception 'Invalid workspace field: %',k; end if;
 end loop;
 if jsonb_typeof(next_data->'settings') is distinct from 'object' then raise exception 'Invalid settings'; end if;
 return query update public.laxmi_workspaces as w set data=next_data, revision=w.revision+1, updated_at=now()
 where w.owner_id=caller and w.revision=expected_revision returning w.revision,w.data;
end;
$$;
revoke all on function public.laxmi_commit(integer,jsonb) from public,anon,authenticated;
grant execute on function public.laxmi_commit(integer,jsonb) to authenticated;
-- Realtime is optional; five-second polling also runs while the workspace is idle.
do $$ begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='laxmi_workspaces') then
  alter publication supabase_realtime add table public.laxmi_workspaces;
 end if;
end $$;
commit;
-- Run separately after creating the administrator in Authentication > Users.
-- Replace the placeholder with the actual user UUID (NOT email or API key).
-- insert into public.laxmi_workspaces(owner_id) values ('YOUR-ADMIN-USER-UUID') on conflict (owner_id) do nothing;
