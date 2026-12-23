import { afterAll, expect, it, vi } from "vitest";
import { ownerAddress, PORTS } from "../../database/addresses.mts";
import { owner } from "./people";

afterAll(() => owner.end());

it("keeps the access rules on when DATABASE_URL is the owner's by mistake", async () => {
  vi.stubEnv("DATABASE_URL", ownerAddress(PORTS.databaseTests));
  vi.resetModules();
  const { listLeads } = await import("@/leads/leads");
  expect((await owner.query("select from app.leads")).rowCount).toBeGreaterThan(0);
  expect(await listLeads("made-up")).toEqual([]);
});
