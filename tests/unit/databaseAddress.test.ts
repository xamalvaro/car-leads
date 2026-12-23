import { expect, it } from "vitest";
import { checkedDatabaseAddress } from "@/database/settings";

it.each([
  "postgres://car_leads_app:x@localhost:54329/postgres",
  "postgres://car_leads_app:x@database.example.com/postgres?sslmode=verify-full",
])("accepts %s", (address) => {
  expect(checkedDatabaseAddress(address)).toBe(address);
});

it.each([
  "postgres://car_leads_app:x@database.example.com/postgres",
  "postgres://car_leads_app:x@database.example.com/postgres?sslmode=no-verify",
])("refuses %s, which would not be private", (address) => {
  expect(() => checkedDatabaseAddress(address)).toThrow("sslmode=verify-full");
});
