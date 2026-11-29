import { queryOptions } from "@tanstack/react-query";
import { isNetworkError, LIVE_MS } from "@/lib/query";
import { trpc } from "@/trpc/client";
import type { BalancesResult } from "./components/balances";

// While a background job fills the cache in, poll fast enough for the progress notice to move.
const POLL_MS = 2000;

export const pricesQuery = queryOptions({ queryKey: ["prices"], queryFn: () => trpc.portfolio.prices.query() });

/** `hawkfi` merges the wallet's HawkFi accounts into every tab. */
export interface WalletView {
  wallet: string;
  hawkfi: boolean;
}

export const portfolioQuery = ({ wallet, hawkfi }: WalletView) =>
  queryOptions({
    queryKey: ["portfolio", wallet, hawkfi],
    queryFn: () => trpc.portfolio.get.query({ wallet, hawkfi }),
    refetchInterval: (q) => (q.state.data?.closedProgress.running ? POLL_MS : LIVE_MS),
  });

export const transactionsQuery = ({ wallet, hawkfi }: WalletView) =>
  queryOptions({
    queryKey: ["transactions", wallet, hawkfi],
    queryFn: () => trpc.portfolio.transactions.query({ wallet, hawkfi }),
    refetchInterval: (q) => (q.state.data?.progress.running ? POLL_MS : LIVE_MS),
  });

// Settles a server failure into the result so it shows inside the table. A network failure still rejects, so
// Query retries it.
export const balancesQuery = ({ wallet, hawkfi }: WalletView) =>
  queryOptions({
    queryKey: ["balances", wallet, hawkfi],
    queryFn: (): Promise<BalancesResult> =>
      trpc.portfolio.balances.query({ wallet, hawkfi }).then(
        (balances) => ({ ok: true, balances }),
        (e: unknown) => {
          if (isNetworkError(e)) throw e;
          return { ok: false, message: e instanceof Error ? e.message : String(e) };
        },
      ),
  });
