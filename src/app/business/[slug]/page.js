import { notFound } from "next/navigation";
import { getSimulatorByCategoryAndSlug, getSimulatorsByCategory } from "@/data/simulators";
import { SimulatorPageShell, buildSimulatorMetadata } from "@/components/simulator/SimulatorPageShell";

export function generateStaticParams() {
  return getSimulatorsByCategory("business").map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return buildSimulatorMetadata("business", slug);
}

export default async function BusinessSimulatorPage({ params }) {
  const { slug } = await params;
  const simulator = getSimulatorByCategoryAndSlug("business", slug);
  if (!simulator) notFound();
  return <SimulatorPageShell simulator={simulator} />;
}
