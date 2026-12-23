import { randomUUID } from "node:crypto";
import type { Pool } from "pg";

const ZIP_CODE = "92553";

/** A made-up dealer with one person and one lead. `owner` is not held back by the access rules. */
export async function makeDealer(owner: Pool, name = "Test dealer", person = "person") {
  const email = `${person}-${randomUUID()}@example.com`;
  const { rows } = await owner.query<{ dealerId: string; leadId: string }>(
    `with dealer as (insert into app.dealers (name) values ($3) returning id),
       zip as (insert into app.dealer_zip_codes select id, $2 from dealer),
       spoken as (insert into app.dealer_languages select id, 'en' from dealer),
       person as (insert into app.users (email, role, dealer_id) select $1, 'dealer', id from dealer),
       lead as (insert into app.leads (dealer_id, language, name, mobile, zip_code)
                select id, 'en', 'Test Shopper', '951-555-0100', $2 from dealer returning id)
     select dealer.id as "dealerId", lead.id as "leadId" from dealer, lead`,
    [email, ZIP_CODE, name],
  );
  return { email, ...rows[0] };
}

export async function makeAdmin(owner: Pool) {
  const email = `${randomUUID()}@example.com`;
  await owner.query("insert into app.users (email, role) values ($1, 'admin')", [email]);
  return { email };
}
