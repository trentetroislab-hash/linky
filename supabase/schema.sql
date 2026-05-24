-- ============================================================
-- LINKY — Supabase Schema
-- ============================================================

-- Extensions
create extension if not exists "uuid-ossp";

-- ============================================================
-- USERS
-- ============================================================
create table if not exists users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  phone text,
  name text,
  username text unique,
  avatar_url text,
  role text not null default 'guest' check (role in ('guest', 'promoteur', 'orga', 'admin')),
  created_at timestamptz default now()
);

-- Auto-create user profile on sign up
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email, phone, role)
  values (
    new.id,
    new.email,
    new.phone,
    'guest'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- ============================================================
-- ORGANISATIONS
-- ============================================================
create table if not exists orgas (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text unique not null,
  logo_url text,
  description text,
  owner_id uuid references users(id) on delete cascade,
  created_at timestamptz default now()
);

-- ============================================================
-- EVENTS
-- ============================================================
create table if not exists events (
  id uuid primary key default uuid_generate_v4(),
  orga_id uuid references orgas(id) on delete cascade,
  name text not null,
  slug text,
  date timestamptz not null,
  end_date timestamptz,
  venue text not null,
  city text,
  address text,
  capacity_total int,
  capacity_tickets int,
  capacity_guestlist int,
  flyer_url text,
  description text,
  genre text[] default '{}',
  format text default 'night' check (format in ('day', 'night', 'outside', 'afterwork', 'community', 'party')),
  status text default 'draft' check (status in ('draft', 'published', 'sold_out', 'past')),
  artists text[] default '{}',
  created_at timestamptz default now()
);

create index if not exists events_orga_id_idx on events(orga_id);
create index if not exists events_status_idx on events(status);
create index if not exists events_date_idx on events(date);

-- ============================================================
-- TICKET PHASES
-- ============================================================
create table if not exists ticket_phases (
  id uuid primary key default uuid_generate_v4(),
  event_id uuid references events(id) on delete cascade,
  name text not null,
  price numeric(10,2) not null default 0,
  capacity int,
  sold_count int default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  status text default 'active' check (status in ('upcoming', 'active', 'sold_out', 'closed')),
  created_at timestamptz default now()
);

-- ============================================================
-- TICKETS
-- ============================================================
create table if not exists tickets (
  id uuid primary key default uuid_generate_v4(),
  event_id uuid references events(id) on delete cascade,
  phase_id uuid references ticket_phases(id),
  buyer_id uuid references users(id),
  qr_code text unique not null,
  status text default 'valid' check (status in ('valid', 'used', 'transferred', 'refunded')),
  transferred_to uuid references users(id),
  stripe_payment_id text,
  created_at timestamptz default now()
);

create index if not exists tickets_buyer_id_idx on tickets(buyer_id);
create index if not exists tickets_event_id_idx on tickets(event_id);
create index if not exists tickets_qr_code_idx on tickets(qr_code);

-- ============================================================
-- PROMOTEURS
-- ============================================================
create table if not exists promoteurs (
  id uuid primary key default uuid_generate_v4(),
  orga_id uuid references orgas(id) on delete cascade,
  user_id uuid references users(id) on delete cascade,
  score int default 0,
  total_guests_placed int default 0,
  total_events int default 0,
  created_at timestamptz default now(),
  unique(orga_id, user_id)
);

-- ============================================================
-- MISSIONS
-- ============================================================
create table if not exists missions (
  id uuid primary key default uuid_generate_v4(),
  event_id uuid references events(id) on delete cascade,
  promoteur_id uuid references promoteurs(id) on delete cascade,
  quota_gratos int default 0,
  quota_reduit int default 0,
  deal_description text,
  deal_amount_per_head numeric(10,2),
  status text default 'pending' check (status in ('pending', 'accepted', 'declined', 'completed')),
  created_at timestamptz default now()
);

-- ============================================================
-- GUESTLIST ENTRIES
-- ============================================================
create table if not exists guestlist_entries (
  id uuid primary key default uuid_generate_v4(),
  mission_id uuid references missions(id) on delete cascade,
  event_id uuid references events(id) on delete cascade,
  guest_name text not null,
  guest_phone text,
  guest_instagram text,
  type text default 'gars' check (type in ('fille', 'gars', 'vip', 'table')),
  qr_code text unique not null,
  status text default 'registered' check (status in ('registered', 'checked_in')),
  checked_in_at timestamptz,
  created_at timestamptz default now()
);

create index if not exists guestlist_event_id_idx on guestlist_entries(event_id);
create index if not exists guestlist_qr_code_idx on guestlist_entries(qr_code);

-- ============================================================
-- PROMOTEUR CONTACTS (CRM)
-- ============================================================
create table if not exists promoteur_contacts (
  id uuid primary key default uuid_generate_v4(),
  promoteur_id uuid references promoteurs(id) on delete cascade,
  name text not null,
  phone text,
  instagram text,
  type text default 'gars' check (type in ('fille', 'gars', 'vip', 'table')),
  total_events int default 0,
  attended_events int default 0,
  reliability_score int default 0,
  archived boolean default false,
  created_at timestamptz default now()
);

-- ============================================================
-- TRACKING LINKS
-- ============================================================
create table if not exists tracking_links (
  id uuid primary key default uuid_generate_v4(),
  event_id uuid references events(id) on delete cascade,
  channel text check (channel in ('instagram_bio', 'instagram_story', 'tiktok', 'whatsapp', 'other')),
  slug text unique not null,
  clicks int default 0,
  conversions int default 0,
  created_at timestamptz default now()
);

-- ============================================================
-- ORGA AUDIENCE
-- ============================================================
create table if not exists orga_audience (
  id uuid primary key default uuid_generate_v4(),
  orga_id uuid references orgas(id) on delete cascade,
  user_id uuid references users(id),
  email text,
  phone text,
  events_attended int default 1,
  first_seen_at timestamptz default now(),
  last_seen_at timestamptz default now()
);

-- ============================================================
-- ORGA FOLLOWS
-- ============================================================
create table if not exists orga_follows (
  id uuid primary key default uuid_generate_v4(),
  orga_id uuid references orgas(id) on delete cascade,
  user_id uuid references users(id) on delete cascade,
  created_at timestamptz default now(),
  unique(orga_id, user_id)
);

-- ============================================================
-- WAITLIST
-- ============================================================
create table if not exists waitlist (
  id uuid primary key default uuid_generate_v4(),
  event_id uuid references events(id) on delete cascade,
  user_id uuid references users(id),
  email text,
  phone text,
  position int default 999,
  created_at timestamptz default now()
);

-- ============================================================
-- RLS POLICIES
-- ============================================================

-- Enable RLS
alter table users enable row level security;
alter table orgas enable row level security;
alter table events enable row level security;
alter table ticket_phases enable row level security;
alter table tickets enable row level security;
alter table promoteurs enable row level security;
alter table missions enable row level security;
alter table guestlist_entries enable row level security;
alter table promoteur_contacts enable row level security;
alter table orga_audience enable row level security;
alter table orga_follows enable row level security;
alter table waitlist enable row level security;

-- Users: can read/update their own
create policy "users_own" on users for all using (auth.uid() = id);

-- Events: public read for published
create policy "events_public_read" on events for select using (status in ('published', 'sold_out'));
create policy "events_orga_all" on events for all using (
  orga_id in (select id from orgas where owner_id = auth.uid())
);

-- Ticket phases: public read
create policy "phases_public_read" on ticket_phases for select using (true);
create policy "phases_orga_write" on ticket_phases for all using (
  event_id in (select id from events where orga_id in (select id from orgas where owner_id = auth.uid()))
);

-- Tickets: own tickets
create policy "tickets_own" on tickets for select using (buyer_id = auth.uid());
create policy "tickets_orga_read" on tickets for select using (
  event_id in (select id from events where orga_id in (select id from orgas where owner_id = auth.uid()))
);
create policy "tickets_insert" on tickets for insert with check (auth.uid() is not null);
create policy "tickets_update" on tickets for update using (
  buyer_id = auth.uid() or
  event_id in (select id from events where orga_id in (select id from orgas where owner_id = auth.uid()))
);

-- Orgas: public read, owner all
create policy "orgas_public_read" on orgas for select using (true);
create policy "orgas_owner_write" on orgas for all using (owner_id = auth.uid());

-- Promoteurs
create policy "promoteurs_orga_read" on promoteurs for select using (
  orga_id in (select id from orgas where owner_id = auth.uid())
  or user_id = auth.uid()
);
create policy "promoteurs_orga_write" on promoteurs for all using (
  orga_id in (select id from orgas where owner_id = auth.uid())
);

-- Missions
create policy "missions_access" on missions for all using (
  promoteur_id in (select id from promoteurs where user_id = auth.uid())
  or event_id in (select id from events where orga_id in (select id from orgas where owner_id = auth.uid()))
);

-- Guestlist
create policy "guestlist_access" on guestlist_entries for all using (
  event_id in (select id from events where orga_id in (select id from orgas where owner_id = auth.uid()))
  or mission_id in (select id from missions where promoteur_id in (select id from promoteurs where user_id = auth.uid()))
);

-- Promoteur contacts
create policy "contacts_own" on promoteur_contacts for all using (
  promoteur_id in (select id from promoteurs where user_id = auth.uid())
);

-- Audience: orga only
create policy "audience_orga" on orga_audience for all using (
  orga_id in (select id from orgas where owner_id = auth.uid())
);

-- Follows: own
create policy "follows_own" on orga_follows for all using (user_id = auth.uid());
create policy "follows_read" on orga_follows for select using (true);

-- Waitlist: own
create policy "waitlist_own" on waitlist for all using (user_id = auth.uid() or auth.uid() is not null);
