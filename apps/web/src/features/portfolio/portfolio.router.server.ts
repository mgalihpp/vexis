import { z } from "zod";
import { WalletAddress } from "@/lib/address";
import { publicProcedure, router, viewerProcedure } from "@/trpc/init.server";
import { mergeBalances } from "./balances";
import { loadBalances } from "./balances.server";
import { hawkfiAccounts } from "./hawkfi.server";
import { loadActivity, loadPortfolio, loadTransactions } from "./meteora.server";
import { hawkfiFound, mergePortfolios, mergeTransactions } from "./portfolio";
import { loadPrices } from "./prices.server";

const Wallet = z.object({ wallet: WalletAddress, hawkfi: z.boolean().default(true) });

async function perAccount<T>({ wallet, hawkfi }: z.infer<typeof Wallet>, load: (address: string) => Promise<T>) {
  const loadHawkfi = async () => {
    const lookup = await hawkfiAccounts(wallet);
    return { lookup, others: await Promise.all((hawkfi ? hawkfiFound(lookup) : []).map(load)) };
  };
  const [main, { lookup, others }] = await Promise.all([load(wallet), loadHawkfi()]);
  return { main, others, lookup };
}

export const portfolioRouter = router({
  get: viewerProcedure.input(Wallet).query(async ({ input }) => {
    const { main, others, lookup } = await perAccount(input, loadPortfolio);
    return mergePortfolios(main, others, lookup);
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
