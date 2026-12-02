-- FixFlow Supabase schema (idempotent)
create extension if not exists "uuid-ossp";

do $$ begin
  if not exists (select 1 from pg_type where typname = 'ticket_status') then
    create type ticket_status as enum ('pending', 'in_progress', 'resolved');
  end if;
  if not exists (select 1 from pg_type where typname = 'ticket_priority') then
    create type ticket_priority as enum ('low', 'medium', 'high', 'urgent');
  end if;
end $$;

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

-- Create a profile automatically after a Supabase Auth signup.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public
as $$ begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)), 'reporter')
  on conflict (id) do nothing;
  return new;
end; $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'on_auth_user_created') then
    create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
  end if;
end $$;

create index if not exists tickets_status_idx on public.tickets(status);
create index if not exists tickets_created_at_idx on public.tickets(created_at desc);
alter table public.profiles enable row level security;
alter table public.tickets enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='tickets' and policyname='Authenticated users can view tickets') then
    create policy "Authenticated users can view tickets" on public.tickets for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='tickets' and policyname='Users can create tickets') then
    create policy "Users can create tickets" on public.tickets for insert to authenticated with check (reporter_id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='tickets' and policyname='Technicians and admins can update tickets') then
    create policy "Technicians and admins can update tickets" on public.tickets for update to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('technician','admin')));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='profiles' and policyname='Users can view profiles') then
    create policy "Users can view profiles" on public.profiles for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='profiles' and policyname='Users can update own profile') then
    create policy "Users can update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='profiles' and policyname='Admins can manage profiles') then
    create policy "Admins can manage profiles" on public.profiles for update to authenticated using (exists (select 1 from public.profiles me where me.id = auth.uid() and me.role = 'admin')) with check (true);
  end if;
end $$;

create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'tickets_updated_at') then
    create trigger tickets_updated_at before update on public.tickets for each row execute procedure public.set_updated_at();
  end if;
end $$;
