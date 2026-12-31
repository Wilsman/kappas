import { useState } from "react";
import {
  Coins,
  Bitcoin,
  Gift,
  ChevronRight,
  Wrench,
  Map,
  Hourglass,
  ListChecks,
  Info,
  GitBranch,
  Ticket,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  endingInfos,
  formatRange,
  formatRoubles,
  formatUSD,
  formatHours,
} from "./endingData";
import type { EndingInfo } from "./endingData";
import { RouteFinder } from "./RouteFinder";
import type { RouteOption, RouteSetup } from "./routeComparison";
import type { GameMode } from "@/utils/gameMode";

interface EndingSelectorProps {
  gameMode: GameMode;
  routeOptions: RouteOption[];
  routeSetup: RouteSetup;
  onRouteSetupChange: (setup: RouteSetup) => void;
  onShowRoute: (option: RouteOption) => void;
  onSelectEnding: (endingId: string) => void;
  onViewFullMap: () => void;
}

function EndingCard({
  ending,
  onSelect,
  onShowRewards,
}: {
  ending: EndingInfo;
  onSelect: () => void;
  onShowRewards: () => void;
}) {
  const guidanceClassName =
    ending.guidanceTone === "avoid"
      ? "border-red-500/30 bg-red-500/10 text-red-200"
      : ending.guidanceTone === "recommended"
        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-100"
        : ending.guidanceTone === "warning"
          ? "border-amber-500/30 bg-amber-500/10 text-amber-100"
          : "border-violet-500/30 bg-violet-500/10 text-violet-100";

  return (
    <button
      onClick={onSelect}
      className="group relative flex flex-col rounded-xl border-2 bg-card p-4 shadow-lg transition-all hover:scale-[1.02] hover:shadow-xl text-left w-full"
      style={{
        borderColor: ending.color,
        boxShadow: `0 4px 20px ${ending.color}20`,
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <img
            src={ending.iconUrl}
            alt={ending.label}
            className="w-12 h-12 object-contain"
          />
          <div>
            <h3 className="font-bold text-lg" style={{ color: ending.color }}>
              {ending.label}
            </h3>
            <p className="text-xs text-muted-foreground">{ending.tagline}</p>
          </div>
        </div>
        <ChevronRight
          className="h-5 w-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ color: ending.color }}
        />
      </div>

      {/* Description */}
      <p className="text-sm text-muted-foreground mb-4">{ending.description}</p>

      {/* Main Route */}
      <div
        className="mb-4 rounded-md border bg-muted/30 px-3 py-3"
        style={{ borderColor: `${ending.color}66` }}
      >
        <div className="mb-3 flex items-start gap-2">
          <GitBranch
            className="h-4 w-4 mt-0.5 flex-shrink-0"
            style={{ color: ending.color }}
          />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Main route
            </p>
            <p className="text-xs text-muted-foreground/90">
              {ending.routeNote}
            </p>
          </div>
        </div>

        <ol className="space-y-2">
          {ending.mainRoute.map((step, index) => {
            const isFinalStep = index === ending.mainRoute.length - 1;

            return (
              <li key={step} className="relative flex gap-2">
                {!isFinalStep && (
                  <span
                    className="absolute left-2.5 top-6 h-[calc(100%-0.25rem)] w-px opacity-60"
                    style={{ backgroundColor: ending.color }}
                  />
                )}
                <span
                  className="z-10 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-background"
                  style={{ backgroundColor: ending.color }}
                >
                  {index + 1}
                </span>
                <span
                  className={`min-w-0 flex-1 rounded px-2 py-1 text-xs leading-snug ${
                    isFinalStep
                      ? "bg-background/80 font-semibold text-foreground"
                      : "bg-background/40 font-medium text-foreground/90"
                  }`}
                >
                  {step}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        {ending.stats.max.craftHours > 0 && (
          <div className="flex items-center gap-2 rounded-md bg-muted/50 px-2 py-1.5">
            <Wrench className="h-4 w-4 text-cyan-500" />
            <div>
              <p className="text-[10px] text-muted-foreground">Crafts and builds</p>
              <p className="text-sm font-semibold">
                {formatRange(
                  ending.stats.min.craftHours,
                  ending.stats.max.craftHours,
                  formatHours
                )}
              </p>
            </div>
          </div>
        )}
        {ending.stats.max.timeGateHours > 0 && (
          <div className="flex items-center gap-2 rounded-md bg-muted/50 px-2 py-1.5">
            <Hourglass className="h-4 w-4 text-rose-500" />
            <div>
              <p className="text-[10px] text-muted-foreground">Time Gates</p>
              <p className="text-sm font-semibold">
                {formatRange(
                  ending.stats.min.timeGateHours,
                  ending.stats.max.timeGateHours,
                  formatHours
                )}
              </p>
            </div>
          </div>
        )}
        {ending.stats.max.roubles > 0 && (
          <div className="flex items-center gap-2 rounded-md bg-muted/50 px-2 py-1.5">
            <Coins className="h-4 w-4 text-yellow-500" />
            <div>
              <p className="text-[10px] text-muted-foreground">Roubles</p>
              <p className="text-sm font-semibold">
                {formatRange(
                  ending.stats.min.roubles,
                  ending.stats.max.roubles,
                  formatRoubles
                )}
              </p>
            </div>
          </div>
        )}
        {ending.stats.max.btc > 0 && (
          <div className="flex items-center gap-2 rounded-md bg-muted/50 px-2 py-1.5">
            <Bitcoin className="h-4 w-4 text-orange-500" />
            <div>
              <p className="text-[10px] text-muted-foreground">Bitcoin</p>
              <p className="text-sm font-semibold">{ending.stats.max.btc} BTC</p>
            </div>
          </div>
        )}
        {ending.stats.max.usd > 0 && (
          <div className="flex items-center gap-2 rounded-md bg-muted/50 px-2 py-1.5">
            <Coins className="h-4 w-4 text-emerald-500" />
            <div>
              <p className="text-[10px] text-muted-foreground">USD</p>
              <p className="text-sm font-semibold">
                {formatRange(
                  ending.stats.min.usd,
                  ending.stats.max.usd,
                  formatUSD
                )}
              </p>
            </div>
          </div>
        )}
        <div className="flex items-center gap-2 rounded-md bg-muted/50 px-2 py-1.5">
          <ListChecks className="h-4 w-4 text-blue-500" />
          <div>
            <p className="text-[10px] text-muted-foreground">Steps</p>
            <p className="text-sm font-semibold">{formatRange(ending.stats.min.steps, ending.stats.max.steps, String)}</p>
          </div>
        </div>
      </div>

      {/* Requirements */}
      <div className="border-t pt-3">
        <div className="flex items-center gap-1.5 mb-2">
          <ListChecks className="h-3.5 w-3.5 text-blue-500" />
          <span className="text-xs font-medium text-muted-foreground">
            Requirements / costs
          </span>
        </div>
        <ul className="space-y-1">
          {ending.requirementHighlights.map((requirement) => (
            <li
              key={requirement}
              className="flex gap-2 text-xs text-muted-foreground/90"
            >
              <span className="mt-1 h-1 w-1 flex-shrink-0 rounded-full bg-muted-foreground/50" />
              <span>{requirement}</span>
            </li>
          ))}
        </ul>
      </div>

      {ending.terminalAccessCost && (
        <div className="mt-3 flex gap-2 rounded-md bg-muted/40 px-3 py-2">
          <Ticket className="h-3.5 w-3.5 mt-0.5 flex-shrink-0 text-rose-500" />
          <div>
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Terminal Access Costs
            </p>
            <p className="text-xs text-muted-foreground/90">
              {ending.terminalAccessCost}
            </p>
          </div>
        </div>
      )}

      <div
        className={`mt-3 rounded-md border px-3 py-2 text-xs leading-relaxed ${guidanceClassName}`}
      >
        <span className="font-medium">What this means: </span>
        {ending.playerGuidance}
      </div>

      {/* Rewards Preview */}
      <div className="border-t pt-3 mt-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Gift className="h-3.5 w-3.5 text-purple-500" />
            <span className="text-xs font-medium text-muted-foreground">
              Rewards
            </span>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onShowRewards();
            }}
            className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors rounded-full bg-muted/50 hover:bg-muted px-2 py-0.5"
            title="View all rewards"
          >
            <Info className="h-3 w-3" />
            <span>View all</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ending.rewards.slice(0, 3).map((reward) => (
            <span
              key={reward.name}
              className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px]"
              title={reward.description}
            >
              {reward.icon && <span>{reward.icon}</span>}
              {reward.name}
            </span>
          ))}
          {ending.rewards.length > 3 && (
            <span className="text-[10px] text-muted-foreground">
              +{ending.rewards.length - 3} more
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

export function EndingSelector({
  gameMode,
  routeOptions,
  routeSetup,
  onRouteSetupChange,
  onShowRoute,
  onSelectEnding,
  onViewFullMap,
}: EndingSelectorProps) {
  const [rewardsDialogEnding, setRewardsDialogEnding] =
    useState<EndingInfo | null>(null);

  return (
    <>
      {/* Rewards Dialog */}
      <Dialog
        open={!!rewardsDialogEnding}
        onOpenChange={(open) => !open && setRewardsDialogEnding(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {rewardsDialogEnding && (
                <>
                  <img
                    src={rewardsDialogEnding.iconUrl}
                    alt={rewardsDialogEnding.label}
                    className="w-8 h-8 object-contain"
                  />
                  <span style={{ color: rewardsDialogEnding.color }}>
                    {rewardsDialogEnding.label} Rewards
                  </span>
                </>
              )}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Detailed list of rewards for the {rewardsDialogEnding?.label}{" "}
              ending.
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh] pr-4">
            <div className="space-y-2">
              {rewardsDialogEnding?.rewards.map((reward) => (
                <div
                  key={reward.name}
                  className="flex items-center gap-3 rounded-lg bg-muted/50 p-2"
                >
                  {reward.icon && (
                    <span className="text-lg">{reward.icon}</span>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {reward.name}
                    </p>
                    {reward.description && (
                      <p className="text-xs text-muted-foreground">
                        {reward.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
          {rewardsDialogEnding?.id === "savior" && (
            <p className="text-xs text-muted-foreground text-center border-t pt-3">
              All items are Found in Raid (FIR)
            </p>
          )}
        </DialogContent>
      </Dialog>

      <div className="h-full w-full overflow-auto bg-background p-6">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">Choose Your Ending</h1>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Each ending has different requirements, costs, and rewards. Select
              one to see the detailed path, or view the full map to explore all
              options.
            </p>
            <Button onClick={onViewFullMap} className="mt-4 gap-2">
              <Map className="h-4 w-4" />
              View Full Storyline Map
            </Button>
          </div>

          <RouteFinder
            options={routeOptions}
            setup={routeSetup}
            gameMode={gameMode}
            onSetupChange={onRouteSetupChange}
            onShowRoute={onShowRoute}
          />

          {/* Ending Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {endingInfos.map((ending) => (
              <EndingCard
                key={ending.id}
                ending={ending}
                onSelect={() => onSelectEnding(ending.id)}
                onShowRewards={() => setRewardsDialogEnding(ending)}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
