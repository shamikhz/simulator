"use client";

import { useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { getSimulatorById } from "@/data/simulators";
import { SimulatorWorkspace } from "@/components/simulator/SimulatorWorkspace";

const emptySubscribe = () => () => {};

export function SimulatorWorkspaceWithQuery({ simulatorId }) {
  const searchParams = useSearchParams();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const scenarioId = isClient ? searchParams?.get("scenario") || null : null;
  const simulator = getSimulatorById(simulatorId);
  if (!simulator) return null;

  return (
    <SimulatorWorkspace
      key={`${simulator.id}:${scenarioId || "default"}`}
      simulator={simulator}
      initialScenarioId={scenarioId}
    />
  );
}
