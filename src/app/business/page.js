import { CategoryLandingView } from "@/components/shared/CategoryLandingView";

export const metadata = {
  title: "Business Decision Simulators",
  description:
    "Evaluate launching a business vs staying employed, pricing elasticity, break-even volume, hiring vs outsourcing, marketing ROI, and side hustle growth.",
  alternates: {
    canonical: "/business",
  },
};

export default function BusinessCategoryPage() {
  return <CategoryLandingView categoryId="business" />;
}
