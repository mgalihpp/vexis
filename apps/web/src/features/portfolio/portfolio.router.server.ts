import { z } from "zod";
import { WalletAddress } from "@/lib/address";
import { publicProcedure, router, viewerProcedure } from "@/trpc/init.server";
import { mergeBalances } from "./balances";
import { loadBalances } from "./balances.server";
import { hawkfiAccounts } from "./hawkfi.server";
import { loadActivity, loadPortfolio, loadTransactions } from "./meteora.server";
import { mergePortfolios, mergeTransactions } from "./portfolio";
import { loadPrices } from "./prices.server";

const Wallet = z.object({ wallet: WalletAddress, hawkfi: z.boolean().default(true) });

/** Loads the wallet and, when merged in, its HawkFi accounts; the wallet's own load does not wait on the lookup. */
async function perAccount<T>({ wallet, hawkfi }: z.infer<typeof Wallet>, load: (address: string) => Promise<T>) {
  const first = load(wallet);
  first.catch(() => {});
  const found = await hawkfiAccounts(wallet);
  const [main, others] = await Promise.all([first, Promise.all((hawkfi ? (found ?? []) : []).map(load))]);
  return { main, others, found };
}

export const portfolioRouter = router({
  get: viewerProcedure.input(Wallet).query(async ({ input }) => {
    const { main, others, found } = await perAccount(input, loadPortfolio);
    return mergePortfolios(main, others, found);
  }),
  activity: viewerProcedure
    .input(z.object({ position: WalletAddress }))
    .query(({ input }) => loadActivity(input.position)),
  transactions: viewerProcedure.input(Wallet).query(async ({ input }) => {
    const { main, others } = await perAccount(input, loadTransactions);
    return mergeTransactions([main, ...others]);
  }),
  balances: viewerProcedure.input(Wallet).query(async ({ input }) => {
    const { main, others } = await perAccount(input, loadBalances);
    return mergeBalances([main, ...others]);
  }),
  prices: publicProcedure.query(() => loadPrices()),
});
