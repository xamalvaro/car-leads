-- What a shopper's request adds to a lead, the consent record that goes with it,
-- and the only way to create the two: app.create_lead.

-- No default on what is required: there are no real leads yet to fill in.
alter table app.leads
  add column car_use text not null check (car_use in ('family', 'work', 'school', 'errands')),
  -- Whole dollars from the shopper. Null means they were not sure.
  add column total integer not null check (total between 1 and 99999),
  add column insurance integer check (insurance between 0 and 99999),
  add column gas integer check (gas between 0 and 99999),
  add column down_payment integer check (down_payment between 0 and 99999),
  add column timing text not null check (timing in ('thisWeek', 'thisMonth', 'justLooking')),
  add column contact_method text not null check (contact_method in ('call', 'text', 'email')),
  -- The shopper typed the code we texted to it.
  add column mobile_confirmed boolean not null default false,
  add column wanted_car text check (length(wanted_car) between 1 and 200),
  add column request text not null check (request in ('call', 'visit')),
  add column visit_day date,
  add column visit_time text check (visit_time in ('morning', 'afternoon', 'evening')),
  -- These three are null when the shopper skipped the question.
  add column call_time text check (call_time in ('morning', 'afternoon', 'evening')),
  add column trade_in text check (trade_in in ('paidOff', 'stillPaying', 'none')),
  add column payment text check (payment in ('cash', 'dealerFinancing', 'ownBank', 'notSure')),
  -- Null unless the income questions are switched on and the shopper answered.
  add column income_range text
    check (income_range in ('under2000', 'from2000', 'from3000', 'from4000', 'from6000')),
  add column income_source text check (income_source in ('job', 'ownBusiness', 'other')),
  add column income_time text
    check (income_time in ('under6months', 'from6months', 'from2years')),
  -- Where the shopper came from, as written in the ad's link.
  add column ad_source text check (length(ad_source) <= 100),
  add column ad_campaign text check (length(ad_campaign) <= 100),
  add column ad_content text check (length(ad_content) <= 100),
  -- This dealer already had a lead with the same mobile number.
  add column duplicate_mobile boolean not null default false,
  add check (length(name) between 1 and 100),
  add check (mobile ~ '^[2-9][0-9]{2}-[0-9]{3}-[0-9]{4}$'),
  add check (mobile is not null or not mobile_confirmed),
  add check (length(email) <= 254),
  add check (case contact_method when 'email' then email is not null else mobile is not null end),
  add check (request = 'call' or call_time is null),
  add check (income_source is not null or income_time is null),
  add check (request <> 'call' or mobile is not null),
  add check ((request = 'visit') = (visit_day is not null)),
  add check ((request = 'visit') = (visit_time is not null));

create index on app.leads (dealer_id, mobile);

-- Proof of what the shopper agreed to. Keep each one for five years. The site
-- cannot read or change these: only app.create_lead writes them.
create table app.consent_records (
  lead_id uuid primary key references app.leads deferrable initially deferred,
  -- Exactly as it was on the shopper's screen.
  wording text not null,
  language text not null check (language in ('en', 'es')),
  -- Who got the request. The wording itself only says "a dealership near me".
  dealer_name text not null,
  form_version text not null check (form_version <> ''),
  agreed_at timestamptz not null default now()
);

-- No lead without a consent record. Checked when the work is saved, for everyone,
-- the owner included.
alter table app.leads add constraint leads_have_consent
  foreign key (id) references app.consent_records (lead_id) deferrable initially deferred;

-- Recent requests, to hold back spam. Names nobody: the site only hands over hashes.
create table app.attempts (
  who_hash text not null,
  made_at timestamptz not null default now()
);

create index on app.attempts (who_hash, made_at);

alter table app.consent_records enable row level security;
alter table app.attempts enable row level security;

/* Counts one more attempt, and says whether it is within the limit. */
create function app.allow_attempt(who text, most integer, period interval) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  -- Attempts by the same person wait for each other, so none is missed.
  perform pg_advisory_xact_lock(hashtextextended(who, 0));
  delete from app.attempts where made_at < now() - interval '1 day';
  if (select count(*) from app.attempts
      where who_hash = who and made_at > now() - period) >= most then
    return false;
  end if;
  insert into app.attempts (who_hash) values (who);
  return true;
end
$$;

/* The dealers a shopper can be matched with, the one waiting longest for a lead first. */
create function app.match_dealers(shopper_zip_code text, shopper_language text)
returns table (id uuid, name text)
language sql stable security definer set search_path = ''
as $$
  select dealers.id, dealers.name
  from app.dealers
    join app.dealer_zip_codes on dealer_zip_codes.dealer_id = dealers.id
    join app.dealer_languages on dealer_languages.dealer_id = dealers.id
  where not dealers.paused
    and dealer_zip_codes.zip_code = shopper_zip_code
    and dealer_languages.language = shopper_language
  order by
    coalesce(
      (select max(created_at) from app.leads where dealer_id = dealers.id),
      dealers.created_at
    ),
    dealers.id
$$;

/* The names on the public list of dealerships. Paused dealers get no leads, so they are left out. */
create function app.dealer_names()
returns table (name text)
language sql stable security definer set search_path = ''
as $$
  select distinct on (lower(name)) name from app.dealers where not paused order by lower(name)
$$;

/* Saves a lead together with its consent record. False if this dealer is not a match
   for the shopper, which also stops anyone who skips the form. */
create function app.create_lead(new_lead jsonb, consent_wording text, form_version text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  lead app.leads := jsonb_populate_record(null::app.leads, new_lead);
  matched_name text;
begin
  select name into matched_name from app.match_dealers(lead.zip_code, lead.language)
    where id = lead.dealer_id;
  if not found then
    return false;
  end if;

  -- Requests to one dealer wait for each other, so two with the same number are noticed.
  perform pg_advisory_xact_lock(hashtextextended(lead.dealer_id::text, 0));

  -- These are never for the caller to say.
  lead.id := gen_random_uuid();
  lead.status := 'new';
  lead.created_at := now();
  lead.duplicate_mobile := exists (
    select from app.leads where dealer_id = lead.dealer_id and mobile = lead.mobile
  );

  insert into app.leads values (lead.*);
  insert into app.consent_records (lead_id, wording, language, dealer_name, form_version)
    values (lead.id, consent_wording, lead.language, matched_name, form_version);
  return true;
end
$$;

revoke all on function app.allow_attempt, app.match_dealers, app.dealer_names, app.create_lead from public;
grant execute on function app.allow_attempt, app.match_dealers, app.dealer_names, app.create_lead to car_leads_app;
