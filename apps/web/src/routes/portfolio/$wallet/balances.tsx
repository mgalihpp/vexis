import { createFileRoute } from "@tanstack/react-router";
import { Balances } from "@/features/portfolio/components/balances";
import { balancesQuery } from "@/features/portfolio/portfolio.queries";
import { usePortfolioView } from "@/features/portfolio/use-portfolio-view";

export const Route = createFileRoute("/portfolio/$wallet/balances")({
  // A wallet with thousands of tokens needs one token search per hundred, so the tab opens before they finish
  // and the result streams in.
  loaderDeps: ({ search }) => ({ hawkfi: search.hawkfi }),
  loader: ({ params, context, deps }) => {
    void context.queryClient.prefetchQuery(balancesQuery({ wallet: params.wallet, hawkfi: deps.hawkfi }));
  },
  component: BalancesTab,
});

function BalancesTab() {
  const { wallet } = Route.useParams();
  const { hawkfi } = Route.useSearch();
  const { portfolio, currency } = usePortfolioView();
  return <Balances view={{ wallet, hawkfi }} solPrice={portfolio.solPrice} currency={currency} />;
}
