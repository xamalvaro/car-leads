import { spawn } from "node:child_process";
import { once } from "node:events";
import { copyFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { localDatabaseSettings } from "./addresses.mts";
import { addMadeUpData } from "./seed.mts";

const FIREBASE = createRequire(import.meta.url).resolve("firebase-tools/lib/bin/firebase.js");
const RULES = join(import.meta.dirname, "../firestore.rules");

/** Starts an empty Firestore that lives only on this computer, then adds made-up data. */
export async function startLocalDatabase(port: number) {
  const { FIRESTORE_EMULATOR_HOST: host, GCLOUD_PROJECT: project } = localDatabaseSettings(port);
  // Firebase writes its logs where it runs, so it gets a folder of its own.
  const folder = await mkdtemp(join(tmpdir(), "car-leads-database-"));
  await copyFile(RULES, join(folder, "firestore.rules"));
  await writeFile(
    join(folder, "firebase.json"),
    JSON.stringify({
      firestore: { rules: "firestore.rules" },
      emulators: { firestore: { host: "127.0.0.1", port }, ui: { enabled: false } },
    }),
  );

  const messages: string[] = [];
  const firebase = spawn(
    process.execPath,
    [FIREBASE, "emulators:start", "--only", "firestore", "--project", project],
    // Its own group, so that Ctrl+C reaches it once, from stop().
    { cwd: folder, detached: true, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
  );
  const ended = once(firebase, "exit");
  firebase.stdout.on("data", (data) => messages.push(String(data)));
  firebase.stderr.on("data", (data) => messages.push(String(data)));

  async function stop() {
    if (firebase.exitCode === null) firebase.kill("SIGINT");
    await ended;
    await rm(folder, { recursive: true, force: true });
  }

  try {
    while (!(await answers(host))) {
      if (firebase.exitCode !== null) throw new Error("Firebase stopped");
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    await addMadeUpData(host, project);
  } catch (error) {
    await stop();
    throw new Error(`The local database did not start.\n${messages.join("")}`, { cause: error });
  }
  return { stop };
}

async function answers(host: string) {
  try {
    return (await fetch(`http://${host}/`)).ok;
  } catch {
    return false;
  }
}
