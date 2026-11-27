import { notFound } from "next/navigation";
import { getSimulatorByCategoryAndSlug, getSimulatorsByCategory } from "@/data/simulators";
import { SimulatorPageShell, buildSimulatorMetadata } from "@/components/simulator/SimulatorPageShell";

export function generateStaticParams() {
  return getSimulatorsByCategory("career").map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return buildSimulatorMetadata("career", slug);
}

export default async function CareerSimulatorPage({ params }) {
  const { slug } = await params;
  const simulator = getSimulatorByCategoryAndSlug("career", slug);
  if (!simulator) notFound();
  return <SimulatorPageShell simulator={simulator} />;
}
