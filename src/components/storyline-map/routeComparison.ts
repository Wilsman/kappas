import type { GameMode } from "@/utils/gameMode";
import {
  getPathBreakdown,
  getRoute,
  getRouteSteps,
  type CaseChoice,
} from "./storylineMapData";
import { endingInfos } from "./endingData";
import type { EndingInfo } from "./endingData";

// ============================================================================
// PRICES
// ============================================================================

/**
 * A dated snapshot, because the live tarkov.dev item list is a 17 MB download.
 * The fixed payments (40 BTC, 1M USD, 300M/500M roubles) are far bigger than
 * any item here, so price swings hardly ever change which route wins.
 */
export const PRICES_CHECKED = "31 Dec 2026";

// Flea market 24 hour average, unless noted. `noFlea` items use the best price a
// trader pays for them: you can't buy them, so that is what you give up.
const PRICES = {
  bitcoin: { name: "Physical Bitcoin", pvp: 288771, pve: 288771 }, // noFlea
  usd: { name: "US dollars", pvp: 178, pve: 178 }, // sold by traders
  eur: { name: "euros", pvp: 186, pve: 186 }, // sold by traders
  toolset: { name: "Toolset", pvp: 82906, pve: 131837 },
  labsCard: { name: "Labs access keycard", pvp: 79729, pve: 94883 },
  blankRfid: { name: "Blank RFID keycard", pvp: 355804, pve: 353018 },
  blueFolders: { name: "TerraGroup Blue Folders", pvp: 481878, pve: 1026838 },
  ssd: { name: "SSD drive", pvp: 55634, pve: 45865 },
  flashDrive: { name: "Military flash drive", pvp: 49559, pve: 87101 },
  cargoKey: { name: "RB-PKPTS key", pvp: 177799, pve: 300379 },
  repairKit: { name: "Weapon repair kit", pvp: 62243, pve: 92343 },
  // Cheapest item Prapor accepts: Military cable in PvP, circuit board in PvE
  electronics: { name: "military electronics", pvp: 28508, pve: 32133 },
  militaryCable: { name: "Military cable", pvp: 28508, pve: 37153 },
  phasedArray: { name: "Phased array element", pvp: 85637, pve: 90942 },
  powerFilter: { name: "Military power filter", pvp: 118577, pve: 213904 },
  workingLcd: { name: "Working LCD", pvp: 39048, pve: 69347 },
  converter: { name: "Advanced current converter", pvp: 132000, pve: 132000 }, // noFlea
  cofdm: { name: "Military COFDM transmitter", pvp: 72645, pve: 79822 },
  vpx: { name: "VPX Flash Storage Module", pvp: 77610, pve: 93065 },
  magneticTape: { name: "Secure magnetic tape", pvp: 84422, pve: 124145 },
  gpsAmplifier: { name: "Far-forward GPS amplifier", pvp: 52800, pve: 52800 }, // noFlea
} as const;

type PricedItem = keyof typeof PRICES;
type ItemList = [item: PricedItem, count: number][];

const SOLAR_POWER_ITEMS: ItemList = [
  ["eur", 25000],
  ["militaryCable", 10],
  ["phasedArray", 6],
  ["powerFilter", 10],
  ["workingLcd", 3],
  ["converter", 1],
];
const INTEL_CENTER_3_ITEMS: ItemList = [
  ["militaryCable", 8],
  ["cofdm", 2],
  ["gpsAmplifier", 1],
  ["vpx", 2],
  ["flashDrive", 8],
  ["magneticTape", 2],
];

/** Items each step uses up. Steps with a `cost` in the map data are added too. */
const STEP_ITEMS: Record<string, ItemList> = {
  "tg-48": [["toolset", 1]],
  "talk-lk-0": [["blueFolders", 3]],
  "sl-5": [["ssd", 1]],
  "wt-search": [["labsCard", 1]],
  "tg-50": [["blankRfid", 1]],
  "intel-3-savior": INTEL_CENTER_3_ITEMS,
  "intel-3-debtor": INTEL_CENTER_3_ITEMS,
  "build-72-savior": SOLAR_POWER_ITEMS,
  "build-72-fallen": SOLAR_POWER_ITEMS,
  "final-craft-savior": [["blankRfid", 1]],
  "final-craft-fallen": [["blankRfid", 1]],
  "repair-40": [["repairKit", 40]],
  "military-50": [["electronics", 50]],
  "bio-case": [["cargoKey", 1]],
  "tg-24b": [["flashDrive", 1]],
};

/** Hideout builds show as one line instead of every material. */
const BUILD_LABELS: Record<string, string> = {
  "intel-3-savior": "Intelligence Center 3 materials",
  "intel-3-debtor": "Intelligence Center 3 materials",
  "build-72-savior": "Solar Power materials",
  "build-72-fallen": "Solar Power materials",
};

/** Things a route needs that have no market price. */
const UNPRICED_ITEMS: Record<string, string> = {
  "wt-search": "Labs Black keycard with 2 uses left",
  "secure-cont": "Kappa, Theta or Epsilon container",
  "kill-30": "100 PMC dogtags",
};

const CASH_REWARDS: Record<
  string,
  { currency: "usd" | "eur" | "roubles"; pvp: number; pve: number }
> = {
  savior: { currency: "usd", pvp: 200000, pve: 40000 },
  debtor: { currency: "eur", pvp: 120000, pve: 30000 },
  fallen: { currency: "roubles", pvp: 10000000, pve: 3000000 },
};

// ============================================================================
// ROUTE OPTIONS
// ============================================================================

export interface RouteSetup {
  /** Solar Power 1 and Intelligence Center 3 are already built. */
  hasHideoutBuilds: boolean;
  hasLightkeeper: boolean;
}

export interface RouteCostLine {
  label: string;
  roubles: number;
}

export interface RouteOption {
  id: string;
  ending: EndingInfo;
  caseChoice: CaseChoice;
  /** Crafts, builds and waits one after another, without any raid time. */
  hours: number;
  hoursMax: number;
  timers: { label: string; hours: number; hoursMax: number }[];
  roubles: number;
  costs: RouteCostLine[];
  unpricedItems: string[];
  mainTasks: string[];
  /** The route needs the whole Lightkeeper questline, not yet finished. */
  needsLightkeeper: boolean;
  cashReward: number;
}

export type RouteGoal = "fastest" | "cheapest" | "fewestTasks" | "cashReward";

function getStepCosts(
  step: { id: string; data: Record<string, unknown> },
  market: "pvp" | "pve"
): RouteCostLine[] {
  const lines = (STEP_ITEMS[step.id] ?? []).map(([item, count]) => ({
    label:
      count === 1
        ? PRICES[item].name
        : `${count.toLocaleString("en-US")}x ${PRICES[item].name}`,
    roubles: PRICES[item][market] * count,
  }));

  if (BUILD_LABELS[step.id]) {
    const roubles = lines.reduce((sum, line) => sum + line.roubles, 0);
    return [{ label: BUILD_LABELS[step.id], roubles }];
  }

  const amount = step.data.cost as number | undefined;
  if (!amount) return lines;
  if (step.data.currency === "btc") {
    lines.push({
      label: `${amount}x ${PRICES.bitcoin.name}`,
      roubles: amount * PRICES.bitcoin[market],
    });
  } else if (step.data.currency === "usd") {
    lines.push({
      label: `${amount.toLocaleString("en-US")} ${PRICES.usd.name}`,
      roubles: amount * PRICES.usd[market],
    });
  } else {
    lines.push({ label: "Payment to Prapor", roubles: amount });
  }
  return lines;
}

function getCashReward(endingId: string, market: "pvp" | "pve"): number {
  const reward = CASH_REWARDS[endingId];
  if (!reward) return 0;
  const rate =
    reward.currency === "roubles" ? 1 : PRICES[reward.currency][market];
  return reward[market] * rate;
}

/** Every ending with both armored case choices: eight routes. */
export function getRouteOptions(
  setup: RouteSetup,
  gameMode: GameMode = "regular"
): RouteOption[] {
  // Seasonal has no prices of its own here; its market works like PvP
  const market = gameMode === "pve" ? "pve" : "pvp";

  return endingInfos.flatMap((ending) =>
    (["keep", "give"] as const).flatMap((caseChoice) => {
      const route = getRoute(ending.endingNodeIds[0], caseChoice);
      if (!route || route.caseChoice !== caseChoice) return [];

      const steps = getRouteSteps(route);
      const remaining = steps.filter(
        ({ data }) =>
          !(setup.hasHideoutBuilds && data.isHideoutBuild) &&
          !(setup.hasLightkeeper && data.isLightkeeperUnlock)
      );
      const totals = getPathBreakdown(remaining);
      const costs = remaining.flatMap((step) => getStepCosts(step, market));

      return {
        id: `${ending.id}-${caseChoice}`,
        ending,
        caseChoice,
        hours: totals.totalCraftHours + totals.totalTimeGateHours,
        hoursMax:
          (totals.totalCraftHoursMax ?? totals.totalCraftHours) +
          (totals.totalTimeGateHoursMax ?? totals.totalTimeGateHours),
        timers: totals.steps
          .filter((step) => step.craftHours || step.timeGateHours)
          .map((step) => ({
            label: step.label,
            hours: step.craftHours || step.timeGateHours || 0,
            hoursMax: step.craftHoursMax || step.timeGateHoursMax || 0,
          })),
        roubles: costs.reduce((sum, line) => sum + line.roubles, 0),
        costs,
        unpricedItems: remaining.flatMap((step) =>
          UNPRICED_ITEMS[step.id] ? [UNPRICED_ITEMS[step.id]] : []
        ),
        mainTasks: [
          ...new Set(
            remaining.flatMap(({ data }) =>
              typeof data.mainTask === "string" ? [data.mainTask] : []
            )
          ),
        ],
        needsLightkeeper: remaining.some((step) => step.id === "lk-access"),
        cashReward: getCashReward(ending.id, market),
      };
    })
  );
}

/** Lower is better. Later numbers only matter when the earlier ones tie. */
const RANKINGS: Record<RouteGoal, (option: RouteOption) => number[]> = {
  // Unlocking Lightkeeper is a long questline with no timer to count, so a
  // route that still needs it can't be called the fastest
  fastest: (o) => [
    Number(o.needsLightkeeper),
    o.hours,
    o.mainTasks.length,
    o.roubles,
  ],
  cheapest: (o) => [o.roubles, o.mainTasks.length, o.hours],
  fewestTasks: (o) => [
    o.mainTasks.length,
    Number(o.needsLightkeeper),
    o.hours,
    o.roubles,
  ],
  cashReward: (o) => [
    -o.cashReward,
    Number(o.needsLightkeeper),
    o.roubles,
    o.mainTasks.length,
  ],
};

/** Best route for the goal first. */
export function rankRoutes(
  options: RouteOption[],
  goal: RouteGoal
): RouteOption[] {
  const score = RANKINGS[goal];

  return [...options].sort((left, right) => {
    const leftScore = score(left);
    const rightScore = score(right);
    const index = leftScore.findIndex((value, i) => value !== rightScore[i]);
    return index === -1 ? 0 : leftScore[index] - rightScore[index];
  });
}
