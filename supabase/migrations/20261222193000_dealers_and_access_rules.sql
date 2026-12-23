-- Dealers, the people who sign in, their leads, and who may see what.
--
-- Everything is in the "app" schema, which Supabase does not put on its public API.
-- The site always works as the role car_leads_app, which can only do what is
-- granted and allowed below. It says who is signed in by handing over the hash of
-- a session token, so a forgotten filter in the site's code shows nothing extra.
--
-- These rules do not protect against someone who has the site's database password:
-- the site can make sign-in links, so they could make one for themselves.

create schema app;

-- Roles belong to the whole server, so another database may have made it already.
do $$
begin
  if not exists (select from pg_catalog.pg_roles where rolname = 'car_leads_app') then
    create role car_leads_app;
  end if;
end
$$;

create table app.dealers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and length(name) between 1 and 100),
  -- A paused dealer gets no new leads. Its people can still sign in.
  paused boolean not null default false,
  created_at timestamptz not null default now()
);

create table app.dealer_zip_codes (
  dealer_id uuid not null references app.dealers,
  zip_code text not null check (zip_code ~ '^[0-9]{5}$'),
  primary key (dealer_id, zip_code)
);

create table app.dealer_languages (
  dealer_id uuid not null references app.dealers,
  language text not null check (language in ('en', 'es')),
  primary key (dealer_id, language)
);

-- Everyone who can sign in: dealer users, and Alvaro as admin.
create table app.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique
    check (email = lower(email) and email ~ '^[^\s@]+@[^\s@]+$' and length(email) <= 254),
  role text not null check (role in ('admin', 'dealer')),
  dealer_id uuid references app.dealers,
  created_at timestamptz not null default now(),
  check ((role = 'dealer') = (dealer_id is not null))
);

-- Ticket 4 adds the budget answers and the consent record, and the way to create a lead.
create table app.leads (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references app.dealers,
  language text not null check (language in ('en', 'es')),
  status text not null default 'new' check (status in ('new', 'reached', 'came_in', 'sold')),
  name text not null,
  mobile text,
  email text,
  zip_code text not null check (zip_code ~ '^[0-9]{5}$'),
  created_at timestamptz not null default now(),
  check (mobile is not null or email is not null)
);

create index on app.leads (dealer_id, created_at desc);

-- Only hashes are stored, so reading these tables is not enough to sign in.
create table app.sign_in_links (
  token_hash text primary key,
  user_id uuid not null references app.users,
  expires_at timestamptz not null
);

create index on app.sign_in_links (user_id);

create table app.sessions (
  token_hash text primary key,
  user_id uuid not null references app.users,
  expires_at timestamptz not null
);

create index on app.sessions (user_id);

-- Signing in. These run with the owner's rights, because car_leads_app cannot
-- touch users' links and sessions itself.

/* Saves a new link and returns the email to send it to: the saved one, because
   lower() can turn a look-alike address into it. Null if nobody has this email, or
   if they already have five links that still work. */
create function app.create_sign_in_link(typed_email text, link_hash text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  found_user_id uuid;
  found_email text;
begin
  -- The lock makes requests for the same person wait for each other.
  select id, email into found_user_id, found_email from app.users
    where email = lower(btrim(typed_email)) for update;
  if not found then
    return null;
  end if;

  delete from app.sign_in_links where user_id = found_user_id and expires_at <= now();
  if (select count(*) from app.sign_in_links where user_id = found_user_id) >= 5 then
    return null;
  end if;

  insert into app.sign_in_links values (link_hash, found_user_id, now() + interval '15 minutes');
  return found_email;
end
$$;

/* Swaps a link for a session. The link is deleted, so it works only once. */
create function app.use_sign_in_link(link_hash text, session_hash text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  found_user_id uuid;
begin
  delete from app.sign_in_links where token_hash = link_hash and expires_at > now()
    returning user_id into found_user_id;
  if not found then
    return false;
  end if;

  delete from app.sessions where user_id = found_user_id and expires_at <= now();
  insert into app.sessions values (session_hash, found_user_id, now() + interval '30 days');
  return true;
end
$$;

create function app.sign_out() returns void
language sql security definer set search_path = ''
as $$
  delete from app.sessions where token_hash = current_setting('app.session_hash', true)
$$;

/* The person whose session this is, or no row. */
create function app.signed_in_user() returns table (email text, role text, dealer_id uuid)
language sql stable security definer set search_path = ''
as $$
  select users.email, users.role, users.dealer_id
  from app.sessions join app.users on users.id = sessions.user_id
  where sessions.token_hash = current_setting('app.session_hash', true)
    and sessions.expires_at > now()
$$;

create function app.is_admin() returns boolean
language sql stable set search_path = ''
as $$
  select exists (select from app.signed_in_user() where role = 'admin')
$$;

create function app.signed_in_dealer_id() returns uuid
language sql stable set search_path = ''
as $$
  select dealer_id from app.signed_in_user()
$$;

-- What the site may do at all.
revoke all on all functions in schema app from public;
grant usage on schema app to car_leads_app;
grant execute on all functions in schema app to car_leads_app;
grant select, insert on
  app.dealers, app.dealer_zip_codes, app.dealer_languages, app.users to car_leads_app;
grant update (paused) on app.dealers to car_leads_app;
grant select, update (status) on app.leads to car_leads_app;

-- Which rows. A table with no rule here shows nothing.
alter table app.dealers enable row level security;
alter table app.dealer_zip_codes enable row level security;
alter table app.dealer_languages enable row level security;
alter table app.users enable row level security;
alter table app.leads enable row level security;
alter table app.sign_in_links enable row level security;
alter table app.sessions enable row level security;

create policy "admin manages dealers" on app.dealers to car_leads_app
  using ((select app.is_admin())) with check ((select app.is_admin()));
create policy "admin manages ZIP codes" on app.dealer_zip_codes to car_leads_app
  using ((select app.is_admin())) with check ((select app.is_admin()));
create policy "admin manages languages" on app.dealer_languages to car_leads_app
  using ((select app.is_admin())) with check ((select app.is_admin()));
create policy "admin sees users" on app.users for select to car_leads_app
  using ((select app.is_admin()));
create policy "admin adds dealer users" on app.users for insert to car_leads_app
  with check ((select app.is_admin()) and role = 'dealer');

create policy "dealer sees itself" on app.dealers for select to car_leads_app
  using (id = (select app.signed_in_dealer_id()));
create policy "dealer sees its ZIP codes" on app.dealer_zip_codes for select to car_leads_app
  using (dealer_id = (select app.signed_in_dealer_id()));
create policy "dealer sees its languages" on app.dealer_languages for select to car_leads_app
  using (dealer_id = (select app.signed_in_dealer_id()));
create policy "dealer sees its leads" on app.leads for select to car_leads_app
  using (dealer_id = (select app.signed_in_dealer_id()));
create policy "dealer changes its leads" on app.leads for update to car_leads_app
  using (dealer_id = (select app.signed_in_dealer_id()))
  with check (dealer_id = (select app.signed_in_dealer_id()));
