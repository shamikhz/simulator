import { ALL_SIMULATORS, getSimulatorUrl } from "@/data/simulators";
import { CATEGORIES } from "@/data/categories";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://whatiflab.app";

export default function sitemap() {
  const now = new Date();
  const staticRoutes = [
    "",
    "/explore",
    "/compare",
    "/saved",
    "/about",
    "/how-it-works",
    "/privacy",
    "/terms",
  ].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: path === "" ? 1.0 : 0.8,
  }));

  const categoryRoutes = CATEGORIES.map((cat) => ({
    url: `${SITE_URL}/${cat.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const simulatorRoutes = ALL_SIMULATORS.map((sim) => ({
    url: `${SITE_URL}${getSimulatorUrl(sim)}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.85,
  }));

  return [...staticRoutes, ...categoryRoutes, ...simulatorRoutes];
}
