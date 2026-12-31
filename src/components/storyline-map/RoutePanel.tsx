import { useEffect, useRef, type ReactNode } from "react";
import type { Node } from "@xyflow/react";
import {
  ArrowLeft,
  Bitcoin,
  Clock,
  Coins,
  LocateFixed,
  Map as MapIcon,
  Scale,
  Wrench,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { endingInfos, formatRoubles, formatUSD } from "./endingData";
import { ROUTE_GOALS } from "./routeGoals";
import { rankRoutes, type RouteOption } from "./routeComparison";
import {
  STORYLINE_CHART,
  getPathBreakdown,
  getRoute,
  getRouteSideNotes,
  getRouteSteps,
  type CaseChoice,
  type StorylineRoute,
} from "./storylineMapData";
import { formatDurationRange } from "./timing";

interface RoutePanelProps {
  route: StorylineRoute | null;
  targetId: string | null;
  caseChoice: CaseChoice;
  nextStepId: string | null;
  focusedNodeId: string | null;
  completedNodes: Set<string>;
  routeOptions: RouteOption[];
  onSelectTarget: (nodeId: string | null, caseChoice?: CaseChoice) => void;
  onSelectCaseChoice: (choice: CaseChoice) => void;
  onFocusNode: (nodeId: string) => void;
  onToggleNode: (nodeId: string) => void;
  onBack?: () => void;
  onCompareEndings?: () => void;
  onOpenEnding?: (endingId: string) => void;
  footer?: ReactNode;
}

const CASE_CHOICES: { id: CaseChoice; label: string }[] = [
  { id: "keep", label: "Keep it" },
  { id: "give", label: "Give to Prapor" },
];

const LEGEND = [
  { label: "Decision", className: "bg-yellow-500" },
  { label: "Craft", className: "bg-cyan-400" },
  { label: "Wait", className: "bg-rose-400" },
  { label: "Achievement", className: "bg-amber-600" },
  { label: "Completed", className: "bg-green-500" },
  { label: "Dashed line: optional or warning", className: "bg-pink-500" },
];

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-xs font-medium text-muted-foreground">{children}</h2>
  );
}

function StepRow({
  node,
  isNext,
  isFocused,
  isCompleted,
  onFocusNode,
  onToggleNode,
}: {
  node: Node;
  isNext: boolean;
  isFocused: boolean;
  isCompleted: boolean;
  onFocusNode: (nodeId: string) => void;
  onToggleNode: (nodeId: string) => void;
}) {
  const data = node.data as Record<string, unknown>;
  const label = data.label as string;
  const duration = formatDurationRange(
    (data.craftHours ?? data.timeGateHours) as number | undefined,
    (data.craftHoursMax ?? data.timeGateHoursMax) as number | undefined
  );
  const rowRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (isFocused) rowRef.current?.scrollIntoView({ block: "nearest" });
  }, [isFocused]);

  return (
    <li
      ref={rowRef}
      className={cn(
        "flex items-start gap-2.5 rounded-md px-2 py-1.5",
        isNext && "bg-amber-500/10",
        isFocused && "ring-1 ring-inset ring-primary"
      )}
    >
      {data.isContingency ? (
        <span className="w-4 flex-none" />
      ) : (
        <Checkbox
          checked={isCompleted}
          onCheckedChange={() => onToggleNode(node.id)}
          aria-label={`Mark "${label}" complete`}
          className="mt-0.5"
        />
      )}
      <button
        type="button"
        onClick={() => onFocusNode(node.id)}
        className="min-w-0 flex-1 text-left hover:text-primary"
        title="Show on map"
      >
        {isNext && (
          <span className="block text-[11px] font-semibold text-amber-500">
            Next step
          </span>
        )}
        <span
          className={cn(
            "block text-sm leading-snug",
            node.type === "decision" && "font-semibold text-yellow-500",
            isCompleted && "text-muted-foreground line-through"
          )}
        >
          {label}
        </span>
        {typeof data.description === "string" && node.type !== "ending" && (
          <span className="block text-xs text-muted-foreground">
            {data.description}
          </span>
        )}
        {duration && !data.isContingency && (
          <span
            className={cn(
              "mt-0.5 inline-flex items-center gap-1 text-xs",
              data.isCraft ? "text-cyan-500" : "text-rose-500"
            )}
          >
            {data.isCraft ? (
              <Wrench className="h-3 w-3" />
            ) : (
              <Clock className="h-3 w-3" />
            )}
            {duration}
          </span>
        )}
      </button>
    </li>
  );
}

export function RoutePanel({
  route,
  targetId,
  caseChoice,
  nextStepId,
  focusedNodeId,
  completedNodes,
  routeOptions,
  onSelectTarget,
  onSelectCaseChoice,
  onFocusNode,
  onToggleNode,
  onBack,
  onCompareEndings,
  onOpenEnding,
  footer,
}: RoutePanelProps) {
  const activeEnding = endingInfos.find((ending) =>
    ending.endingNodeIds.includes(targetId ?? "")
  );
  const steps = route ? getRouteSteps(route) : [];
  const sideNotes = route ? getRouteSideNotes(route) : [];
  const completedCount = steps.filter((s) => completedNodes.has(s.id)).length;
  const totals = route ? getPathBreakdown(route.nodes) : null;
  const targetLabel = route?.nodes[route.nodes.length - 1].data.label as
    | string
    | undefined;

  const renderStep = (node: Node) => (
    <StepRow
      key={node.id}
      node={node}
      isNext={node.id === nextStepId}
      isFocused={node.id === focusedNodeId}
      isCompleted={completedNodes.has(node.id)}
      onFocusNode={onFocusNode}
      onToggleNode={onToggleNode}
    />
  );

  return (
    <aside className="flex max-h-[50%] w-full flex-none flex-col overflow-y-auto border-b bg-card md:max-h-none md:overflow-hidden md:w-80 md:border-b-0 md:border-r">
      <div className="flex-none space-y-3 border-b p-3">
        <div className="flex items-center gap-2">
          {onBack && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="h-8 w-8"
              aria-label="Back to quest objectives"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <MapIcon className="h-5 w-5 text-primary" />
          <h1 className="flex-1 text-base font-bold">Storyline map</h1>
          {onCompareEndings && (
            <Button
              variant="outline"
              size="sm"
              onClick={onCompareEndings}
              className="h-7 gap-1.5 px-2 text-xs"
            >
              <Scale className="h-3.5 w-3.5" />
              Compare
            </Button>
          )}
        </div>

        <div className="space-y-1.5">
          <SectionLabel>Show the route to</SectionLabel>
          <div className="grid grid-cols-2 gap-1.5">
            {endingInfos.map((ending) => {
              const isActive = ending.id === activeEnding?.id;
              return (
                <Button
                  key={ending.id}
                  variant="outline"
                  size="sm"
                  aria-pressed={isActive}
                  onClick={() =>
                    onSelectTarget(isActive ? null : ending.endingNodeIds[0])
                  }
                  className="h-9 justify-start gap-2 px-2"
                  style={
                    isActive
                      ? {
                          borderColor: ending.color,
                          backgroundColor: `${ending.color}26`,
                        }
                      : undefined
                  }
                >
                  <img
                    src={ending.iconUrl}
                    alt=""
                    className="h-6 w-6 object-contain"
                  />
                  {ending.label}
                </Button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <SectionLabel>What did you do with the armored case?</SectionLabel>
          <div className="grid grid-cols-2 gap-1.5">
            {CASE_CHOICES.map((choice) => {
              const isActive = (route?.caseChoice ?? caseChoice) === choice.id;
              // Some steps only exist after one of the two answers
              const isAvailable =
                !targetId ||
                getRoute(targetId, choice.id)?.caseChoice === choice.id;
              return (
                <Button
                  key={choice.id}
                  variant={isActive ? "secondary" : "outline"}
                  size="sm"
                  aria-pressed={isActive}
                  disabled={!isAvailable}
                  onClick={() => onSelectCaseChoice(choice.id)}
                  className={cn("h-8 text-xs", isActive && "ring-1 ring-ring")}
                >
                  {choice.label}
                </Button>
              );
            })}
          </div>
        </div>
      </div>

      {route && totals && (
        <div className="flex-none space-y-3 border-b p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2
                className="text-sm font-semibold"
                style={{ color: activeEnding?.color }}
              >
                {activeEnding ? targetLabel : `Route to: ${targetLabel}`}
              </h2>
              <p className="text-xs tabular-nums text-muted-foreground">
                {completedCount} of {steps.length} steps done
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 flex-none"
              onClick={() => onSelectTarget(null)}
              aria-label="Clear route"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium">
            {totals.totalCostRoubles > 0 && (
              <span className="inline-flex items-center gap-1 text-yellow-500">
                <Coins className="h-3.5 w-3.5" />
                {formatRoubles(totals.totalCostRoubles)}
              </span>
            )}
            {totals.totalCostBTC > 0 && (
              <span className="inline-flex items-center gap-1 text-orange-500">
                <Bitcoin className="h-3.5 w-3.5" />
                {totals.totalCostBTC} BTC
              </span>
            )}
            {totals.totalCostUSD > 0 && (
              <span className="inline-flex items-center gap-1 text-emerald-500">
                <Coins className="h-3.5 w-3.5" />
                {formatUSD(totals.totalCostUSD)}
              </span>
            )}
            {totals.totalCraftHours > 0 && (
              <span className="inline-flex items-center gap-1 text-cyan-500">
                <Wrench className="h-3.5 w-3.5" />
                {formatDurationRange(
                  totals.totalCraftHours,
                  totals.totalCraftHoursMax,
                  " crafting"
                )}
              </span>
            )}
            {totals.totalTimeGateHours > 0 && (
              <span className="inline-flex items-center gap-1 text-rose-500">
                <Clock className="h-3.5 w-3.5" />
                {formatDurationRange(
                  totals.totalTimeGateHours,
                  totals.totalTimeGateHoursMax,
                  " waiting"
                )}
              </span>
            )}
          </div>

          <div className="flex gap-1.5">
            {nextStepId && (
              <Button
                size="sm"
                className="h-8 flex-1 gap-1.5 text-xs"
                onClick={() => onFocusNode(nextStepId)}
              >
                <LocateFixed className="h-3.5 w-3.5" />
                Go to next step
              </Button>
            )}
            {activeEnding && onOpenEnding && (
              <Button
                size="sm"
                variant="outline"
                className="h-8 flex-1 text-xs"
                onClick={() => onOpenEnding(activeEnding.id)}
              >
                Ending rewards
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="flex-none p-3 md:min-h-0 md:flex-1 md:overflow-y-auto">
        {route ? (
          <div className="space-y-3">
            <ol className="-mx-2 space-y-0.5">{route.nodes.map(renderStep)}</ol>

            {sideNotes.length > 0 && (
              <div className="space-y-1 border-t pt-3">
                <SectionLabel>Optional steps and warnings</SectionLabel>
                <ul className="-mx-2 space-y-0.5">
                  {sideNotes.map(renderStep)}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4 text-sm">
            {routeOptions.length > 0 && (
              <div className="space-y-1.5">
                <SectionLabel>Or pick by what matters most</SectionLabel>
                <div className="space-y-1.5">
                  {ROUTE_GOALS.map((goal) => {
                    const best = rankRoutes(routeOptions, goal.id)[0];
                    return (
                      <Button
                        key={goal.id}
                        variant="outline"
                        onClick={() =>
                          onSelectTarget(
                            best.ending.endingNodeIds[0],
                            best.caseChoice
                          )
                        }
                        className="h-auto w-full justify-start gap-2.5 px-2.5 py-2 text-left"
                      >
                        <goal.icon className="h-4 w-4 flex-none text-muted-foreground" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs text-muted-foreground">
                            {goal.label}
                          </span>
                          <span
                            className="block text-sm font-semibold"
                            style={{ color: best.ending.color }}
                          >
                            {best.ending.label}
                          </span>
                        </span>
                        <span className="flex-none text-xs tabular-nums text-muted-foreground">
                          {goal.value(best)}
                        </span>
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}
            <p className="text-muted-foreground">
              Pick an ending to light up its route and get a step-by-step
              checklist. You can also click any card on the map to see how to
              reach it.
            </p>
            <ul className="space-y-1.5 text-xs">
              {LEGEND.map((item) => (
                <li key={item.label} className="flex items-center gap-2">
                  <span
                    className={cn("h-2.5 w-2.5 rounded-full", item.className)}
                  />
                  {item.label}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="flex-none space-y-2 border-t p-3">
        {footer}
        <p className="text-xs text-muted-foreground">
          Based on{" "}
          <a
            href="https://x.com/Callsign_Smokey"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary hover:underline"
          >
            @Callsign_Smokey
          </a>
          's flowchart v{STORYLINE_CHART.version} ({STORYLINE_CHART.updated}) and
          the{" "}
          <a
            href="https://escapefromtarkov.fandom.com/wiki/The_Ticket"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary hover:underline"
          >
            EFT Wiki
          </a>
          . Details may change.
        </p>
      </div>
    </aside>
  );
}
