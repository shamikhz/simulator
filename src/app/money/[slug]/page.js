import { notFound } from "next/navigation";
import { getSimulatorByCategoryAndSlug, getSimulatorsByCategory } from "@/data/simulators";
import { SimulatorPageShell, buildSimulatorMetadata } from "@/components/simulator/SimulatorPageShell";

export function generateStaticParams() {
  return getSimulatorsByCategory("money").map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return buildSimulatorMetadata("money", slug);
}

export default async function MoneySimulatorPage({ params }) {
  const { slug } = await params;
  const simulator = getSimulatorByCategoryAndSlug("money", slug);
  if (!simulator) notFound();
  return <SimulatorPageShell simulator={simulator} />;
}
