import { ownDealerOnly } from "@/database/access";
import { stockOf } from "@/database/collections";
import type { Car } from "./car";

export type Stock = { cars: Car[]; updatedAt: Date };

/** The cars the signed-in dealer has for sale. Null if we have no list of them. */
export async function ownStock(session: string): Promise<Stock | null> {
  const stock = (await stockOf(await ownDealerOnly(session)).get()).data();
  return stock ? { cars: stock.cars, updatedAt: stock.updatedAt.toDate() } : null;
}
