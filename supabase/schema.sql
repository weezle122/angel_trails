
-- Create a table for public profiles (optional, but good practice)
create table public.profiles (
  id uuid not null references auth.users on delete cascade,
  email text,
  full_name text,
  updated_at timestamp with time zone,

  primary key (id)
);

alter table public.profiles enable row level security;

create policy "Public profiles are viewable by everyone."
  on profiles for select
  using ( true );

create policy "Users can insert their own profile."
  on profiles for insert
  with check ( auth.uid() = id );

create policy "Users can update own profile."
  on profiles for update
  using ( auth.uid() = id );

-- Routines Mapping
create table public.routines (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null,
  owner_id uuid references public.profiles(id) not null,
  is_public boolean default false
);

alter table public.routines enable row level security;

create policy "Users can view their own routines"
  on routines for select
  using ( auth.uid() = owner_id or is_public = true );

create policy "Users can insert their own routines"
  on routines for insert
  with check ( auth.uid() = owner_id );

create policy "Users can update their own routines"
  on routines for update
  using ( auth.uid() = owner_id );

-- Performers (associated with a routine)
create table public.performers (
  id uuid default gen_random_uuid() primary key,
  routine_id uuid references public.routines(id) on delete cascade not null,
  name text not null,
  color text not null
);

alter table public.performers enable row level security;

create policy "Users can view performers of their routines"
  on public.performers for select
  using ( exists (select 1 from public.routines where id = performers.routine_id and (owner_id = auth.uid() or is_public = true)) );

create policy "Users can insert performers to their routines"
  on public.performers for insert
  with check ( exists (select 1 from public.routines where id = performers.routine_id and owner_id = auth.uid()) );

-- Keyframes / Timeline
-- Storing positions as JSONB for flexibility: { "performer_id": { "x": 100, "y": 100 } }
create table public.keyframes (
  id uuid default gen_random_uuid() primary key,
  routine_id uuid references public.routines(id) on delete cascade not null,
  count_number integer not null,
  positions jsonb not null,
  
  unique(routine_id, count_number)
);

alter table public.keyframes enable row level security;

create policy "Users can manage keyframes of their routines"
  on public.keyframes for all
  using ( exists (select 1 from public.routines where id = keyframes.routine_id and (owner_id = auth.uid() or is_public = true)) );

-- Trigger to handle new user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
