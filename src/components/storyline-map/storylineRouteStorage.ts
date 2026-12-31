import type { RouteSetup } from "./routeComparison";
import { initialNodes, type CaseChoice } from "./storylineMapData";

const STORAGE_KEY = "taskTracker_storylineRoute";
const SETUP_STORAGE_KEY = "taskTracker_storylineRouteSetup";

export interface SavedStorylineRoute {
  targetId: string | null;
  /** Null until the player picks one, so it can follow their progress. */
  caseChoice: CaseChoice | null;
}

export function loadStorylineRoute(): SavedStorylineRoute {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return {
      targetId: initialNodes.some((node) => node.id === saved.targetId)
        ? saved.targetId
        : null,
      caseChoice:
        saved.caseChoice === "keep" || saved.caseChoice === "give"
          ? saved.caseChoice
          : null,
    };
  } catch {
    return { targetId: null, caseChoice: null };
  }
}

export function saveStorylineRoute(route: SavedStorylineRoute): void {
  save(STORAGE_KEY, route);
}

export function loadRouteSetup(): RouteSetup {
  try {
    const saved = JSON.parse(localStorage.getItem(SETUP_STORAGE_KEY) ?? "{}");
    return {
      hasHideoutBuilds: saved.hasHideoutBuilds === true,
      hasLightkeeper: saved.hasLightkeeper === true,
    };
  } catch {
    return { hasHideoutBuilds: false, hasLightkeeper: false };
  }
}

export function saveRouteSetup(setup: RouteSetup): void {
  save(SETUP_STORAGE_KEY, setup);
}

function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked; the choice still works for this visit
  }
}
