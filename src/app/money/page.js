import { CategoryLandingView } from "@/components/shared/CategoryLandingView";

export const metadata = {
  title: "Money Decision Simulators",
  description:
    "Model save vs spend, Avalanche vs Snowball debt payoff, emergency fund runway, rent vs buy, monthly budgets, and early loan repayment.",
  alternates: {
    canonical: "/money",
  },
};

export default function MoneyCategoryPage() {
  return <CategoryLandingView categoryId="money" />;
}
