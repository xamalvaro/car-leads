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
