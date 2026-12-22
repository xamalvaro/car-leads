import { PORTS } from "./addresses.mts";
import { startLocalDatabase } from "./local.mts";

const port = Number(process.argv[2] ?? PORTS.development);
await startLocalDatabase(port);
console.log(`Local database ready on port ${port}, with made-up data. Press Ctrl+C to stop.`);
