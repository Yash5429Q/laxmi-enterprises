-- Additive migration; does not modify existing business records.
begin;
create table if not exists public.laxmi_drive_connection (
 owner_id uuid primary key references public.laxmi_workspaces(owner_id) on delete cascade,
 encrypted_token text not null, auto_upload boolean not null default true,
 connection_id uuid not null default gen_random_uuid()
);
create table if not exists public.laxmi_drive_files (
 owner_id uuid not null references public.laxmi_workspaces(owner_id) on delete cascade,
 connection_id uuid not null, marker text not null, file_id text not null,
 uploaded boolean not null default false,
 primary key(owner_id,connection_id,marker)
);
alter table public.laxmi_drive_connection enable row level security;
alter table public.laxmi_drive_files enable row level security;
revoke all on public.laxmi_drive_connection,public.laxmi_drive_files from public,anon,authenticated;
grant select,insert,update,delete on public.laxmi_drive_connection,public.laxmi_drive_files to service_role;
commit;
