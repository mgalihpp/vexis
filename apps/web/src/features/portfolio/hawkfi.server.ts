import { Connection, PublicKey } from "@solana/web3.js";
import bs58 from "bs58";

// HawkFi keeps a wallet's automated DLMM positions in a program account of its own, which Meteora's data API reads
// like any wallet. The layout (size, Anchor discriminator, owner at byte 8) was read off live accounts, not documented.
const PROGRAM = new PublicKey("FqGg2Y1FNxMiGd51Q6UETixQWkF5fB92MysbYogRJb3P");
const ACCOUNT_SIZE = 752;
const DISCRIMINATOR = bs58.encode(Buffer.from("9011f207136bad76", "hex"));
const OWNER_OFFSET = 8;

const RPC = process.env.SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com";
const connection = new Connection(RPC);
const TIMEOUT_MS = 8000;
// The account never moves once made, so only a wallet that has none yet can change answer.
const FOUND_MS = 6 * 3_600_000;
const NONE_MS = 10 * 60_000;
const FAILED_MS = 60_000;

const cache = new Map<string, { until: number; value: Promise<string[] | null> }>();

async function lookup(wallet: string): Promise<string[] | null> {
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
    return found.map((a) => a.pubkey.toBase58()).sort();
  } catch (err) {
    console.error(`HawkFi lookup failed for ${wallet}: ${err instanceof Error ? err.message : String(err)}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** The wallet's HawkFi accounts; null when the lookup failed, so the page can say it is showing the wallet alone. */
export function hawkfiAccounts(wallet: string): Promise<string[] | null> {
  const hit = cache.get(wallet);
  if (hit && Date.now() < hit.until) return hit.value;
  const value = lookup(wallet);
  const entry = { until: Date.now() + FAILED_MS, value };
  cache.set(wallet, entry);
  void value.then((found) => {
    entry.until = Date.now() + (found === null ? FAILED_MS : found.length > 0 ? FOUND_MS : NONE_MS);
  });
  return value;
}
