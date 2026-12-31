import {
  Banknote,
  ListChecks,
  Timer,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { formatHours, formatRange } from "./endingData";
import type { RouteGoal, RouteOption } from "./routeComparison";

export function formatCost(roubles: number): string {
  if (roubles === 0) return "None";
  const millions = roubles / 1_000_000;
  return `${Number(millions.toFixed(millions >= 100 ? 0 : 1))}M ₽`;
}

export function formatLineCost(roubles: number): string {
  return roubles >= 1_000_000
    ? formatCost(roubles)
    : `${Math.round(roubles / 1000)}K ₽`;
}

export const formatTime = (option: RouteOption) =>
  formatRange(option.hours, option.hoursMax, formatHours);
export const formatTasks = ({ mainTasks }: RouteOption) =>
  `${mainTasks.length} big ${mainTasks.length === 1 ? "task" : "tasks"}`;

export const ROUTE_GOALS: {
  id: RouteGoal;
  label: string;
  icon: LucideIcon;
  hint: string;
  value: (option: RouteOption) => string;
}[] = [
  {
    id: "fastest",
    label: "Fastest",
    icon: Timer,
    hint: "Ranked by crafts, builds and waits. Routes that still need Lightkeeper come last, because unlocking him is a long questline with no timer to count.",
    value: formatTime,
  },
  {
    id: "cheapest",
    label: "Cheapest",
    icon: Wallet,
    hint: "Ranked by everything you pay or hand in, valued in roubles.",
    value: (option) => `About ${formatCost(option.roubles)}`,
  },
  {
    id: "fewestTasks",
    label: "Fewest tasks",
    icon: ListChecks,
    hint: "Ranked by the number of big tasks. They are not all equally hard, so open a route to see the list.",
    value: formatTasks,
  },
  {
    id: "cashReward",
    label: "Most cash back",
    icon: Banknote,
    hint: "Ranked by the cash you get for finishing. Item rewards are on the ending cards below.",
    value: (option) => `About ${formatCost(option.cashReward)}`,
  },
];
