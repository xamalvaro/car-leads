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

insert into app.leads (dealer_id, language, name, mobile, email, zip_code) values
  ('00000000-0000-4000-8000-00000000000a', 'en', 'Test Shopper One', '951-555-0101', null, '92553'),
  ('00000000-0000-4000-8000-00000000000a', 'es', 'Test Shopper Two', null, 'two@example.com', '92557'),
  ('00000000-0000-4000-8000-00000000000b', 'en', 'Test Shopper Three', '951-555-0103', null, '92555');
