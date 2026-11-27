import { CAREER_SIMULATORS } from "@/data/simulators/career";
import { MONEY_SIMULATORS } from "@/data/simulators/money";
import { BUSINESS_SIMULATORS } from "@/data/simulators/business";

export const ALL_SIMULATORS = [
  ...CAREER_SIMULATORS,
  ...MONEY_SIMULATORS,
  ...BUSINESS_SIMULATORS,
];

export const SIMULATOR_BY_ID = Object.fromEntries(ALL_SIMULATORS.map((s) => [s.id, s]));

export function getSimulatorById(id) {
  return SIMULATOR_BY_ID[id] || null;
}

export function getSimulatorByCategoryAndSlug(category, slug) {
  return ALL_SIMULATORS.find((s) => s.category === category && s.slug === slug) || null;
}

export function getSimulatorsByCategory(category) {
  return ALL_SIMULATORS.filter((s) => s.category === category);
}

export function getFeaturedSimulators() {
  return ALL_SIMULATORS.filter((s) => s.featured);
}

export function getPopularSimulators() {
  return ALL_SIMULATORS.filter((s) => s.popular);
}

export function getSimulatorUrl(simulator) {
  return `/${simulator.category}/${simulator.slug}`;
}
