-- Bangalore Snehita - initial schema
-- PostgreSQL 15+ with PostGIS. Apply with `supabase db push` or `supabase migration up`.

create extension if not exists postgis;
create extension if not exists pg_trgm;
create extension if not exists "uuid-ossp";

-- ---------------------------------------------------------------- enums
create type verification_status as enum ('draft','review','verified','published','needs_refresh','expired');
create type provenance as enum ('live','verified','community','estimated','historical','demo','unavailable');
create type app_role as enum ('user','contributor','moderator','editor','admin');
create type report_status as enum ('open','reviewing','resolved','dismissed');

-- ---------------------------------------------------------------- helpers
create or replace function immutable_array_to_string(text[]) returns text
language sql immutable parallel safe as $$ select array_to_string($1, ' ') $$;
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------------------------------------------------------------- users
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  home_neighbourhood_id uuid,
  is_age_verified_21 boolean not null default false,
  location_sharing boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table user_preferences (
  user_id uuid primary key references profiles(id) on delete cascade,
  diet text not null default 'no_preference' check (diet in ('veg','non_veg','vegan','eggetarian','no_preference')),
  budget text not null default 'moderate' check (budget in ('budget','moderate','premium')),
  favourite_neighbourhoods text[] not null default '{}',
  cuisines text[] not null default '{}',
  nightlife text[] not null default '{}',
  music text[] not null default '{}',
  fitness text[] not null default '{}',
  travel_modes text[] not null default '{metro,cab}',
  languages text[] not null default '{English}',
  drinks_alcohol boolean not null default false,
  personalize_with_history boolean not null default false,
  notification_settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table admin_users (
  user_id uuid primary key references profiles(id) on delete cascade,
  role app_role not null default 'editor',
  granted_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- reference
create table content_sources (
  id uuid primary key default uuid_generate_v4(),
  label text not null,
  url text,
  kind text not null check (kind in ('official','provider','community','editorial','demo')),
  license_notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table neighbourhoods (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  name text not null,
  name_kn text,
  tagline text,
  description text,
  vibes text[] not null default '{}',
  metro_stations text[] not null default '{}',
  centroid geography(point, 4326) not null,
  lat double precision generated always as (st_y(centroid::geometry)) stored,
  lng double precision generated always as (st_x(centroid::geometry)) stored,
  boundary geography(multipolygon, 4326),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table profiles add constraint profiles_home_nb_fk foreign key (home_neighbourhood_id) references neighbourhoods(id) on delete set null;

create table business_categories (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  name text not null,
  emoji text,
  description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- businesses
create table businesses (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  name text not null,
  neighbourhood_id uuid not null references neighbourhoods(id),
  address text not null,
  location geography(point, 4326) not null,
  lat double precision generated always as (st_y(location::geometry)) stored,
  lng double precision generated always as (st_x(location::geometry)) stored,
  phone text,
  website text,
  price_level smallint not null check (price_level between 1 and 4),
  approx_cost_for_two int,
  cuisines text[] not null default '{}',
  ambience text[] not null default '{}',
  diet_veg boolean not null default true,
  diet_non_veg boolean not null default true,
  diet_vegan_options boolean not null default false,
  serves_alcohol boolean not null default false,
  short_description text not null,
  why_visit text not null,
  signature_experiences text[] not null default '{}',
  best_time_to_visit text,
  crowd_insights text,
  parking text,
  metro_station text,
  metro_note text,
  hours_verified boolean not null default false,
  rating_value numeric(2,1),
  rating_count int,
  rating_source text,
  rating_retrieved_at timestamptz,
  external_place_id text,           -- e.g. Google Places ID (store IDs, not copied content)
  status verification_status not null default 'draft',
  last_verified_at timestamptz,
  is_demo boolean not null default false,
  accent text,
  search tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(name,'')), 'A') ||
    setweight(to_tsvector('simple', immutable_array_to_string(cuisines)), 'B') ||
    setweight(to_tsvector('english', coalesce(short_description,'')), 'C')
  ) stored,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rating_needs_source check (rating_value is null or rating_source is not null)
);
create index businesses_location_gix on businesses using gist (location);
create index businesses_nb_idx on businesses (neighbourhood_id);
create index businesses_status_idx on businesses (status);
create index businesses_search_idx on businesses using gin (search);
create index businesses_name_trgm on businesses using gin (name gin_trgm_ops);

create table business_category_links (
  business_id uuid not null references businesses(id) on delete cascade,
  category_id uuid not null references business_categories(id) on delete cascade,
  primary key (business_id, category_id)
);
create index bcl_category_idx on business_category_links (category_id);

create table business_sources (
  business_id uuid not null references businesses(id) on delete cascade,
  source_id uuid not null references content_sources(id) on delete cascade,
  retrieved_at timestamptz,
  primary key (business_id, source_id)
);

create table business_hours (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  day smallint not null check (day between 0 and 6),
  open_time time not null,
  close_time time not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index business_hours_biz_idx on business_hours (business_id, day);

create table menus (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  name text not null default 'Main menu',
  source_id uuid references content_sources(id),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index menus_biz_idx on menus (business_id);

create table menu_items (
  id uuid primary key default uuid_generate_v4(),
  menu_id uuid not null references menus(id) on delete cascade,
  name text not null,
  section text not null,
  description text,
  price_inr int,
  is_veg boolean,
  is_vegan boolean,
  is_alcoholic boolean not null default false,
  is_signature boolean not null default false,
  taste_tags text[] not null default '{}',
  beer_profiles text[] not null default '{}' check (beer_profiles <@ array['light','crisp','fruity','hoppy','bitter','malty','strong','seasonal']),
  good_for text[] not null default '{}',
  verified boolean not null default false,
  available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index menu_items_menu_idx on menu_items (menu_id);
create index menu_items_name_trgm on menu_items using gin (name gin_trgm_ops);

create table signature_recommendations (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  menu_item_id uuid references menu_items(id) on delete set null,
  audience text not null,           -- first_timer, budget, light_drinker, ...
  reason text not null,
  provenance provenance not null default 'verified',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sigrec_biz_idx on signature_recommendations (business_id);

create table business_insider_tips (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  kind text not null check (kind in ('timing','parking','order','seating','general','access')),
  body text not null check (length(body) between 5 and 600),
  provenance provenance not null default 'community',
  status verification_status not null default 'review',
  upvotes int not null default 0,
  author_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tips_biz_idx on business_insider_tips (business_id, status);

-- ---------------------------------------------------------------- events (Phase 2)
create table event_categories (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table events (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  description text,
  category_id uuid references event_categories(id),
  venue_name text not null,
  business_id uuid references businesses(id) on delete set null,
  location geography(point, 4326),
  starts_at timestamptz not null,
  ends_at timestamptz,
  price_min_inr int,
  price_max_inr int,
  is_free boolean not null default false,
  booking_url text,
  source_id uuid not null references content_sources(id),   -- no source, no event
  status verification_status not null default 'review',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index events_time_idx on events (starts_at);
create index events_location_gix on events using gist (location);

-- ---------------------------------------------------------------- snapshots
create table traffic_snapshots (
  id bigint generated always as identity primary key,
  origin geography(point, 4326) not null,
  destination geography(point, 4326) not null,
  origin_label text,
  destination_label text,
  departure_time timestamptz not null,
  duration_s int,
  static_duration_s int,
  distance_m int,
  provider text not null,
  provenance provenance not null,
  raw jsonb,
  captured_at timestamptz not null default now()
);
create index traffic_snapshots_time_idx on traffic_snapshots (captured_at desc);

create table weather_snapshots (
  id bigint generated always as identity primary key,
  neighbourhood_id uuid references neighbourhoods(id),
  temp_c numeric(4,1),
  condition text,
  is_raining boolean,
  precipitation_probability int,
  provider text not null,
  captured_at timestamptz not null default now()
);
create index weather_snapshots_time_idx on weather_snapshots (captured_at desc);

-- ---------------------------------------------------------------- community (Phase 3)
create table community_posts (
  id uuid primary key default uuid_generate_v4(),
  author_id uuid not null references profiles(id) on delete cascade,
  neighbourhood_id uuid references neighbourhoods(id),
  business_id uuid references businesses(id) on delete set null,
  kind text not null default 'discussion' check (kind in ('discussion','question','tip','poll')),
  title text not null check (length(title) between 3 and 200),
  body text check (length(body) <= 5000),
  upvotes int not null default 0,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index community_posts_nb_idx on community_posts (neighbourhood_id, created_at desc);

create table community_comments (
  id uuid primary key default uuid_generate_v4(),
  post_id uuid not null references community_posts(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  body text not null check (length(body) between 1 and 2000),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index community_comments_post_idx on community_comments (post_id, created_at);

create table community_reviews (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text check (length(body) <= 3000),
  visited_on date,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, author_id)
);

-- ---------------------------------------------------------------- personal
create table saved_places (
  user_id uuid not null references profiles(id) on delete cascade,
  business_id uuid not null references businesses(id) on delete cascade,
  collection text not null default 'Saved',
  note text,
  created_at timestamptz not null default now(),
  primary key (user_id, business_id)
);

create table itineraries (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  summary text,
  starts_at timestamptz,
  budget_inr int,
  party_size int,
  is_public boolean not null default false,
  share_token text unique default encode(gen_random_bytes(9), 'base64'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index itineraries_user_idx on itineraries (user_id, created_at desc);

create table itinerary_stops (
  id uuid primary key default uuid_generate_v4(),
  itinerary_id uuid not null references itineraries(id) on delete cascade,
  position int not null,
  business_id uuid references businesses(id) on delete set null,
  title text not null,
  notes text,
  duration_mins int,
  travel_mins_from_prev int,
  approx_cost_inr int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (itinerary_id, position)
);

create table notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  category text not null check (category in ('traffic','rain','events','nearby','saved_place','weekend','itinerary','system')),
  title text not null,
  body text,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications (user_id, created_at desc);

-- ---------------------------------------------------------------- trust & moderation
create table data_verification_logs (
  id bigint generated always as identity primary key,
  entity_type text not null,
  entity_id uuid not null,
  from_status verification_status,
  to_status verification_status not null,
  note text,
  actor_id uuid references profiles(id),
  created_at timestamptz not null default now()
);
create index dvl_entity_idx on data_verification_logs (entity_type, entity_id, created_at desc);

create table reports (
  id uuid primary key default uuid_generate_v4(),
  reporter_id uuid references profiles(id) on delete set null,
  entity_type text not null check (entity_type in ('business','tip','post','comment','review','event','menu_item')),
  entity_id uuid not null,
  reason text not null check (reason in ('outdated','incorrect','spam','abusive','closed','other')),
  details text check (length(details) <= 1000),
  status report_status not null default 'open',
  resolved_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reports_status_idx on reports (status, created_at desc);

create table audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references profiles(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  diff jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_time_idx on audit_logs (created_at desc);

-- ---------------------------------------------------------------- updated_at triggers
do $$
declare t text;
begin
  for t in select unnest(array['profiles','user_preferences','content_sources','neighbourhoods','business_categories','businesses','business_hours','menus','menu_items','signature_recommendations','business_insider_tips','event_categories','events','community_posts','community_comments','community_reviews','itineraries','itinerary_stops','reports'])
  loop
    execute format('create trigger %I_updated_at before update on %I for each row execute function set_updated_at()', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------- new user bootstrap
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  insert into user_preferences (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- ---------------------------------------------------------------- geo search RPC
create or replace function nearby_businesses(lat double precision, lng double precision, radius_m int default 3000, max_results int default 30)
returns table (id uuid, slug text, name text, distance_m double precision)
language sql stable as $$
  select b.id, b.slug, b.name, st_distance(b.location, st_makepoint(lng, lat)::geography) as distance_m
  from businesses b
  where (b.status = 'published' or b.is_demo)
    and st_dwithin(b.location, st_makepoint(lng, lat)::geography, radius_m)
  order by distance_m
  limit max_results;
$$;
