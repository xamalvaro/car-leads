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

insert into app.leads
  (dealer_id, status, language, name, mobile, email, zip_code, created_at) values
  ('00000000-0000-4000-8000-00000000000a', 'new', 'es', 'Test Shopper One', '951-555-0101', null, '92553', now() - interval '1 hour'),
  ('00000000-0000-4000-8000-00000000000a', 'new', 'en', 'Test Shopper Two', '951-555-0102', null, '92557', now() - interval '3 hours'),
  ('00000000-0000-4000-8000-00000000000a', 'new', 'es', 'Test Shopper Three', null, 'three@example.com', '92551', now() - interval '1 day'),
  ('00000000-0000-4000-8000-00000000000a', 'reached', 'en', 'Test Shopper Four', '951-555-0104', null, '92553', now() - interval '29 hours'),
  ('00000000-0000-4000-8000-00000000000a', 'reached', 'es', 'Test Shopper Five', '951-555-0105', null, '92557', now() - interval '3 days'),
  ('00000000-0000-4000-8000-00000000000a', 'came_in', 'en', 'Test Shopper Six', '951-555-0106', 'six@example.com', '92553', now() - interval '4 days'),
  ('00000000-0000-4000-8000-00000000000a', 'came_in', 'en', 'Test Shopper Seven', null, 'seven@example.com', '92551', now() - interval '5 days'),
  ('00000000-0000-4000-8000-00000000000a', 'sold', 'es', 'Test Shopper Eight', '951-555-0108', null, '92553', now() - interval '7 days'),
  ('00000000-0000-4000-8000-00000000000b', 'new', 'en', 'Test Shopper Nine', '951-555-0109', null, '92555', now() - interval '2 hours');
