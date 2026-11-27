import { CategoryLandingView } from "@/components/shared/CategoryLandingView";

export const metadata = {
  title: "Career Decision Simulators",
  description:
    "Compare job vs freelancing, job switch offers, planned career breaks, skill ROI, salary growth, and part-time trade-offs.",
  alternates: {
    canonical: "/career",
  },
};

export default function CareerCategoryPage() {
  return <CategoryLandingView categoryId="career" />;
}
