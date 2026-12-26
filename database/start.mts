import { PORTS } from "./addresses.mts";
import { startLocalDatabase } from "./local.mts";

const port = Number(process.argv[2] ?? PORTS.development);
const { stop } = await startLocalDatabase(port);
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, async () => {
    await stop();
    process.exit();
  });
}
console.log(`Local database ready on port ${port}, with made-up data. Press Ctrl+C to stop.`);
