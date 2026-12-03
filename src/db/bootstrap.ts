import { runSeed } from './seed';

type GlobalInit = typeof globalThis & {
  __haatbazarInitPromise?: Promise<void>;
};

export async function ensureDbReady(): Promise<void> {
  const g = globalThis as GlobalInit;
  if (!g.__haatbazarInitPromise) {
    g.__haatbazarInitPromise = runSeed().catch((err) => {
      g.__haatbazarInitPromise = undefined;
      throw err;
    });
  }
  await g.__haatbazarInitPromise;
}
