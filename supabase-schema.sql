-- FixFlow production schema. Safe to run repeatedly in Supabase SQL Editor.
create extension if not exists "uuid-ossp";

do $$ begin
  if not exists (select 1 from pg_type where typname='ticket_status') then
    create type ticket_status as enum ('pending','in_progress','resolved');
  end if;
  if not exists (select 1 from pg_type where typname='ticket_priority') then
    create type ticket_priority as enum ('low','medium','high','urgent');
  end if;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'reporter' check (role in ('reporter','technician','admin')),
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.tickets (
  id uuid primary key default uuid_generate_v4(),
  ticket_no bigint generated always as identity,
  title text not null,
  description text,
  location text not null,
  priority ticket_priority not null default 'medium',
  status ticket_status not null default 'pending',
  reporter_id uuid references public.profiles(id),
  assignee_id uuid references public.profiles(id),
  reporter_name text,
  contact_phone text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

alter table public.tickets add column if not exists reporter_name text;
alter table public.tickets add column if not exists contact_phone text;
alter table public.tickets add column if not exists address text;
alter table public.tickets alter column reporter_id drop not null;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path=public
as $$ begin
  insert into public.profiles(id,full_name,role)
  values(new.id,coalesce(new.raw_user_meta_data->>'full_name',split_part(new.email,'@',1)),'reporter')
  on conflict(id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at=now(); return new; end; $$;
drop trigger if exists tickets_updated_at on public.tickets;
create trigger tickets_updated_at before update on public.tickets
for each row execute procedure public.set_updated_at();

create index if not exists tickets_status_idx on public.tickets(status);
create index if not exists tickets_created_at_idx on public.tickets(created_at desc);

alter table public.profiles enable row level security;
alter table public.tickets enable row level security;

drop policy if exists "Users can create tickets" on public.tickets;
drop policy if exists "Anyone can create tickets" on public.tickets;
create policy "Anyone can create tickets" on public.tickets
for insert to anon, authenticated with check (true);

drop policy if exists "Authenticated users can view tickets" on public.tickets;
create policy "Authenticated users can view tickets" on public.tickets
for select to authenticated using (true);

drop policy if exists "Technicians and admins can update tickets" on public.tickets;
create policy "Technicians and admins can update tickets" on public.tickets
for update to authenticated
using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('technician','admin')))
with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('technician','admin')));

drop policy if exists "Users can view profiles" on public.profiles;
create policy "Users can view profiles" on public.profiles
for select to authenticated using (true);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
for update to authenticated using (id=auth.uid()) with check (id=auth.uid());

drop policy if exists "Admins can manage profiles" on public.profiles;
create policy "Admins can manage profiles" on public.profiles
for update to authenticated
using (exists(select 1 from public.profiles me where me.id=auth.uid() and me.role='admin'))
with check (true);
