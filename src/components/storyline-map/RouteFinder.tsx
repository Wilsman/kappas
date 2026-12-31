import { useMemo, useState } from "react";
import { ChevronDown, Map as MapIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { GAME_MODE_LABELS, type GameMode } from "@/utils/gameMode";
import { formatHours, formatRange } from "./endingData";
import {
  PRICES_CHECKED,
  rankRoutes,
  type RouteGoal,
  type RouteOption,
  type RouteSetup,
} from "./routeComparison";
import {
  ROUTE_GOALS,
  formatCost,
  formatLineCost,
  formatTasks,
  formatTime,
} from "./routeGoals";
import type { CaseChoice } from "./storylineMapData";

const CASE_LABELS: Record<CaseChoice, string> = {
  keep: "Keep the case",
  give: "Give the case to Prapor",
};

function RouteRow({
  option,
  rank,
  isOpen,
  onToggle,
  onShowRoute,
}: {
  option: RouteOption;
  rank: number;
  isOpen: boolean;
  onToggle: () => void;
  onShowRoute: () => void;
}) {
  const detailsId = `route-${option.id}`;
  const stats = [
    { label: "Timers", value: formatTime(option) },
    { label: "Cost", value: formatCost(option.roubles) },
    { label: "Work", value: formatTasks(option) },
    { label: "Cash back", value: formatCost(option.cashReward) },
  ];

  return (
    <li className="border-t first:border-t-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={detailsId}
        className="flex w-full items-start gap-3 px-3 py-3 text-left hover:bg-muted/40 md:items-center"
      >
        <span className="w-4 flex-none text-sm tabular-nums text-muted-foreground">
          {rank}
        </span>
        <img
          src={option.ending.iconUrl}
          alt=""
          className="h-8 w-8 flex-none object-contain"
        />
        <span className="grid min-w-0 flex-1 gap-x-4 gap-y-2 md:grid-cols-[minmax(0,1.3fr)_minmax(0,2.7fr)] md:items-center">
          <span className="min-w-0">
            <span
              className="block text-sm font-semibold"
              style={{ color: option.ending.color }}
            >
              {option.ending.label}
            </span>
            <span className="block text-xs text-muted-foreground">
              {CASE_LABELS[option.caseChoice]}
            </span>
            {option.needsLightkeeper && (
              <span className="block text-xs text-amber-500">
                Needs Lightkeeper first
              </span>
            )}
          </span>
          <span className="grid grid-cols-2 gap-x-4 gap-y-1.5 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
            {stats.map((stat) => (
              <span key={stat.label} className="min-w-0">
                <span className="block text-xs text-muted-foreground">
                  {stat.label}
                </span>
                <span className="block text-sm font-medium tabular-nums">
                  {stat.value}
                </span>
              </span>
            ))}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "mt-1 h-4 w-4 flex-none text-muted-foreground transition-transform md:mt-0",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen && (
        <div id={detailsId} className="space-y-4 px-3 pb-4 md:pl-[5.25rem]">
          <div className="grid gap-4 text-xs md:grid-cols-3">
            <div>
              <h4 className="mb-1.5 font-medium">Big tasks</h4>
              <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
                {option.mainTasks.map((task) => (
                  <li key={task}>{task}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-1.5 font-medium">Timers</h4>
              <ul className="space-y-1 text-muted-foreground">
                {option.timers.map((timer, index) => (
                  <li
                    key={`${timer.label}-${index}`}
                    className="flex justify-between gap-3"
                  >
                    <span>{timer.label}</span>
                    <span className="flex-none tabular-nums">
                      {formatRange(timer.hours, timer.hoursMax, formatHours)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-1.5 font-medium">Costs</h4>
              <ul className="space-y-1 text-muted-foreground">
                {option.costs.map((line, index) => (
                  <li
                    key={`${line.label}-${index}`}
                    className="flex justify-between gap-3"
                  >
                    <span>{line.label}</span>
                    <span className="flex-none tabular-nums">
                      {formatLineCost(line.roubles)}
                    </span>
                  </li>
                ))}
                {option.unpricedItems.map((item) => (
                  <li key={item} className="flex justify-between gap-3">
                    <span>{item}</span>
                    <span className="flex-none">not priced</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <Button size="sm" onClick={onShowRoute} className="gap-2">
            <MapIcon className="h-4 w-4" />
            Show this route on the map
          </Button>
        </div>
      )}
    </li>
  );
}

interface RouteFinderProps {
  options: RouteOption[];
  setup: RouteSetup;
  gameMode: GameMode;
  onSetupChange: (setup: RouteSetup) => void;
  onShowRoute: (option: RouteOption) => void;
}

export function RouteFinder({
  options,
  setup,
  gameMode,
  onSetupChange,
  onShowRoute,
}: RouteFinderProps) {
  const [goalId, setGoalId] = useState<RouteGoal>("fastest");
  const [openRouteId, setOpenRouteId] = useState<string | null>(null);
  const goal = ROUTE_GOALS.find((entry) => entry.id === goalId)!;
  const ranked = useMemo(() => rankRoutes(options, goalId), [options, goalId]);

  return (
    <section
      aria-labelledby="route-finder-title"
      className="mb-8 rounded-xl border bg-card"
    >
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
          <h2 id="route-finder-title" className="text-lg font-semibold">
            Find your best route
          </h2>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <label className="flex cursor-pointer items-center gap-2">
              <Switch
                checked={setup.hasLightkeeper}
                onCheckedChange={(hasLightkeeper) =>
                  onSetupChange({ ...setup, hasLightkeeper })
                }
              />
              Lightkeeper unlocked
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <Switch
                checked={setup.hasHideoutBuilds}
                onCheckedChange={(hasHideoutBuilds) =>
                  onSetupChange({ ...setup, hasHideoutBuilds })
                }
              />
              Solar Power and Intel Center 3 built
            </label>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {ROUTE_GOALS.map((entry) => {
            const best = rankRoutes(options, entry.id)[0];
            const isActive = entry.id === goalId;
            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setGoalId(entry.id)}
                className={cn(
                  "rounded-lg border p-3 text-left transition-colors hover:bg-muted/40",
                  isActive && "border-primary bg-primary/10"
                )}
              >
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <entry.icon className="h-3.5 w-3.5" />
                  {entry.label}
                </span>
                <span
                  className="mt-1 block font-semibold"
                  style={{ color: best.ending.color }}
                >
                  {best.ending.label}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {CASE_LABELS[best.caseChoice]}
                </span>
                <span className="mt-1 block text-sm font-medium tabular-nums">
                  {entry.value(best)}
                </span>
                {best.needsLightkeeper && (
                  <span className="mt-1 block text-xs text-amber-500">
                    Needs Lightkeeper first
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">{goal.hint}</p>
      </div>

      <ol className="border-t">
        {ranked.map((option, index) => (
          <RouteRow
            key={option.id}
            option={option}
            rank={index + 1}
            isOpen={openRouteId === option.id}
            onToggle={() =>
              setOpenRouteId(openRouteId === option.id ? null : option.id)
            }
            onShowRoute={() => onShowRoute(option)}
          />
        ))}
      </ol>

      <p className="border-t p-4 text-xs leading-relaxed text-muted-foreground">
        Timers are added one after another and leave out raid time. Build Solar
        Power and Intel Center 3 early and their hours overlap with the rest.
        Costs use {gameMode === "pve" ? "PvE" : "PvP"} prices from tarkov.dev,
        checked {PRICES_CHECKED}
        {gameMode === "pvp-season" &&
          ` (${GAME_MODE_LABELS[gameMode]} prices may differ)`}
        . Bitcoins count at what a trader pays for them. Failed Terminal
        attempts and earlier hideout levels are not included.
      </p>
    </section>
  );
}
