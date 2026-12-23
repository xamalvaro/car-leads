-- Made-up people and dealers, for the local database only.

insert into app.dealers (id, name) values
  ('00000000-0000-4000-8000-00000000000a', 'Sample Motors'),
  ('00000000-0000-4000-8000-00000000000b', 'Example Autos');

insert into app.dealer_zip_codes (dealer_id, zip_code) values
  ('00000000-0000-4000-8000-00000000000a', '92551'),
  ('00000000-0000-4000-8000-00000000000a', '92553'),
  ('00000000-0000-4000-8000-00000000000a', '92557'),
  ('00000000-0000-4000-8000-00000000000b', '92553'),
  ('00000000-0000-4000-8000-00000000000b', '92555');

insert into app.dealer_languages (dealer_id, language) values
  ('00000000-0000-4000-8000-00000000000a', 'en'),
  ('00000000-0000-4000-8000-00000000000a', 'es'),
  ('00000000-0000-4000-8000-00000000000b', 'en');

insert into app.users (email, role, dealer_id) values
  ('admin@example.com', 'admin', null),
  ('sample@example.com', 'dealer', '00000000-0000-4000-8000-00000000000a'),
  ('autos@example.com', 'dealer', '00000000-0000-4000-8000-00000000000b');

-- Each lead goes in with a consent record, because the database takes no lead without one.
with made_up (dealer_id, status, language, name, mobile, email, zip_code, created_at) as (values
  ('00000000-0000-4000-8000-00000000000a', 'new', 'es', 'Test Shopper One', '951-555-0101', null, '92553', now() - interval '1 hour'),
  ('00000000-0000-4000-8000-00000000000a', 'new', 'en', 'Test Shopper Two', '951-555-0102', null, '92557', now() - interval '3 hours'),
  ('00000000-0000-4000-8000-00000000000a', 'new', 'es', 'Test Shopper Three', null, 'three@example.com', '92551', now() - interval '1 day'),
  ('00000000-0000-4000-8000-00000000000a', 'reached', 'en', 'Test Shopper Four', '951-555-0104', null, '92553', now() - interval '29 hours'),
  ('00000000-0000-4000-8000-00000000000a', 'reached', 'es', 'Test Shopper Five', '951-555-0105', null, '92557', now() - interval '6 days'),
  ('00000000-0000-4000-8000-00000000000a', 'came_in', 'en', 'Test Shopper Six', '951-555-0106', 'six@example.com', '92553', now() - interval '8 days'),
  ('00000000-0000-4000-8000-00000000000a', 'reached', 'en', 'Test Shopper Seven', null, 'seven@example.com', '92551', now() - interval '9 days'),
  ('00000000-0000-4000-8000-00000000000a', 'sold', 'es', 'Test Shopper Eight', '951-555-0108', null, '92553', now() - interval '15 days'),
  ('00000000-0000-4000-8000-00000000000a', 'came_in', 'en', 'Test Shopper Ten', '951-555-0110', null, '92557', now() - interval '17 days'),
  ('00000000-0000-4000-8000-00000000000a', 'reached', 'es', 'Test Shopper Eleven', '951-555-0111', null, '92553', now() - interval '18 days'),
  ('00000000-0000-4000-8000-00000000000a', 'came_in', 'es', 'Test Shopper Twelve', null, 'twelve@example.com', '92551', now() - interval '24 days'),
  ('00000000-0000-4000-8000-00000000000a', 'sold', 'en', 'Test Shopper Thirteen', '951-555-0113', null, '92553', now() - interval '32 days'),
  ('00000000-0000-4000-8000-00000000000a', 'reached', 'en', 'Test Shopper Fourteen', '951-555-0114', null, '92557', now() - interval '33 days'),
  ('00000000-0000-4000-8000-00000000000a', 'sold', 'es', 'Test Shopper Fifteen', '951-555-0115', null, '92551', now() - interval '45 days'),
  ('00000000-0000-4000-8000-00000000000b', 'new', 'en', 'Test Shopper Nine', '951-555-0109', null, '92555', now() - interval '2 hours')
), saved as (
  insert into app.leads
    (dealer_id, status, language, name, mobile, email, zip_code, created_at,
     car_use, total, insurance, gas, down_payment, timing, contact_method, request,
     visit_day, visit_time)
  select dealer_id::uuid, status, language, name, mobile, email, zip_code, created_at,
    'family', 600, 150, null, 1000, 'thisMonth',
    case when mobile is null then 'email' else 'call' end,
    case when mobile is null then 'visit' else 'call' end,
    case when mobile is null then created_at::date + 2 end,
    case when mobile is null then 'morning' end
  from made_up
  returning id, dealer_id, language, created_at
)
insert into app.consent_records (lead_id, wording, language, dealer_name, form_version, agreed_at)
select saved.id, 'Made-up consent for ' || dealers.name, saved.language, dealers.name, 'made-up',
  saved.created_at
from saved join app.dealers on dealers.id = saved.dealer_id;
