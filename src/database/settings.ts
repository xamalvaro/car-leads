/** Refuses a database elsewhere unless the connection is private and to the right server. */
export function checkedDatabaseAddress(address: string): string {
  const { hostname, searchParams } = new URL(address);
  if (hostname !== "localhost" && searchParams.get("sslmode") !== "verify-full") {
    throw new Error("DATABASE_URL needs sslmode=verify-full, unless it is on this computer.");
  }
  return address;
}

/** Reads a setting the site cannot work without. The README lists them all. */
export function requiredSetting(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`The setting ${name} is missing. See "Settings" in README.md.`);
  return value;
}

/** Reads a switch. Off unless it says "on", so forgetting it is safe. */
export function isOn(name: string): boolean {
  return process.env[name] === "on";
}
