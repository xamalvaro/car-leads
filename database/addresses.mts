// Only this computer can reach the database, and it holds only made-up data.
export const PASSWORD = "local";

/** Each use has its own port, so tests can run while you work. */
export const PORTS = { development: 54329, databaseTests: 54330, browserTests: 54331 };

/** The address the site uses. The access rules apply to it. */
export function siteAddress(port: number) {
  return `postgres://car_leads_app:${PASSWORD}@localhost:${port}/postgres`;
}

/** The owner's address, for setting things up. The access rules do not apply to it. */
export function ownerAddress(port: number) {
  return `postgres://postgres:${PASSWORD}@localhost:${port}/postgres`;
}
