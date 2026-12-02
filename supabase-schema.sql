-- FixFlow Supabase schema
create extension if not exists "uuid-ossp";

create type ticket_status as enum ('pending', 'in_progress', 'resolved');
create type ticket_priority as enum ('low', 'medium', 'high', 'urgent');

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'reporter' check (role in ('reporter', 'technician', 'admin')),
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
  reporter_id uuid not null references public.profiles(id),
  assignee_id uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists tickets_status_idx on public.tickets(status);
create index if not exists tickets_created_at_idx on public.tickets(created_at desc);
alter table public.profiles enable row level security;
alter table public.tickets enable row level security;
create policy "Authenticated users can view tickets" on public.tickets for select to authenticated using (true);
create policy "Users can create tickets" on public.tickets for insert to authenticated with check (reporter_id = auth.uid());
create policy "Technicians and admins can update tickets" on public.tickets for update to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('technician','admin')));
create policy "Users can view profiles" on public.profiles for select to authenticated using (true);

create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists tickets_updated_at on public.tickets;
create trigger tickets_updated_at before update on public.tickets for each row execute procedure public.set_updated_at();
