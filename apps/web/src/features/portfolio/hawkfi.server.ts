import { Connection, PublicKey } from "@solana/web3.js";
import bs58 from "bs58";
import type { HawkfiLookup } from "./portfolio";

// HawkFi keeps a wallet's automated DLMM positions in a program account of its own, which Meteora's data API reads
// like any wallet. The layout (size, Anchor discriminator, owner at byte 8) was read off live accounts, not documented.
const PROGRAM = new PublicKey("FqGg2Y1FNxMiGd51Q6UETixQWkF5fB92MysbYogRJb3P");
const ACCOUNT_SIZE = 752;
const DISCRIMINATOR = bs58.encode(Buffer.from("9011f207136bad76", "hex"));
const OWNER_OFFSET = 8;

const RPC = process.env.SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com";
const connection = new Connection(RPC);
const TIMEOUT_MS = 8000;
const LOOKUP_MS = 10 * 60_000;
const FAILED_MS = 60_000;

const cache = new Map<string, { until: number; value: Promise<HawkfiLookup> }>();

async function lookup(wallet: string): Promise<HawkfiLookup> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const found = await Promise.race([
      connection.getProgramAccounts(PROGRAM, {
        dataSlice: { offset: 0, length: 0 },
        filters: [
          { dataSize: ACCOUNT_SIZE },
          { memcmp: { offset: 0, bytes: DISCRIMINATOR } },
          { memcmp: { offset: OWNER_OFFSET, bytes: wallet } },
        ],
      }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timed out")), TIMEOUT_MS);
      }),
    ]);
    return { status: "found", accounts: found.map((a) => a.pubkey.toBase58()).sort() };
  } catch (err) {
    console.error(`HawkFi lookup failed for ${wallet}: ${err instanceof Error ? err.message : String(err)}`);
    return { status: "failed" };
  } finally {
    clearTimeout(timer);
  }
}

export function hawkfiAccounts(wallet: string): Promise<HawkfiLookup> {
  const hit = cache.get(wallet);
  if (hit && Date.now() < hit.until) return hit.value;
  const value = lookup(wallet);
  const entry = { until: Date.now() + FAILED_MS, value };
  cache.set(wallet, entry);
  void value.then((lookup) => {
    entry.until = Date.now() + (lookup.status === "found" ? LOOKUP_MS : FAILED_MS);
  });
  return value;
}
