import {
  DEFAULT_KORD_BREACH_SEASON_ID,
  KORD_BREACH_PERSONAL_MODIFIERS,
  KORD_BREACH_SEASONS,
  getSeasonPerksPath,
  type KordBreachModifier,
  type KordBreachSeasonId,
} from "@/data/kordBreachModifiers";

// Season 1 keeps its original keys so existing saved builds survive.
export const KORD_BREACH_STORAGE_KEY = "kord-breach-build:v1";
export const KORD_BREACH_LAYOUT_STORAGE_KEY = "kord-breach-layout:v1";
export const KORD_BREACH_RANDOM_BLACKLIST_STORAGE_KEY =
  "kord-breach-random-blacklist:v1";
export const KORD_BREACH_SEASON_STORAGE_KEY = "kord-breach-season:v1";
const KORD_BREACH_STORAGE_VERSION = 1;

export interface KordBreachSeasonStorageKeys {
  selection: string;
  randomBlacklist: string;
  savedBuilds: string;
}

export function getKordBreachSeasonStorageKeys(
  seasonId: KordBreachSeasonId,
): KordBreachSeasonStorageKeys {
  if (seasonId === "season-1") {
    return {
      selection: KORD_BREACH_STORAGE_KEY,
      randomBlacklist: KORD_BREACH_RANDOM_BLACKLIST_STORAGE_KEY,
      savedBuilds: `kord-breach-saved-builds:${seasonId}:v1`,
    };
  }
  return {
    selection: `kord-breach-build:${seasonId}:v1`,
    randomBlacklist: `kord-breach-random-blacklist:${seasonId}:v1`,
    savedBuilds: `kord-breach-saved-builds:${seasonId}:v1`,
  };
}

export function parseStoredKordBreachSeason(
  raw: string | null,
): KordBreachSeasonId {
  return (
    KORD_BREACH_SEASONS.find((season) => season.id === raw)?.id ??
    DEFAULT_KORD_BREACH_SEASON_ID
  );
}

const KORD_BREACH_ICON_SLUG_OVERRIDES: Readonly<Record<string, string>> = {
  "no-fir-for-hideout": "no-fir-hideout",
  "the-tarkov-shooter": "tarkov-shooter",
  "chronic-fatigue-syndrome": "chronic-fatigue",
};

export function getKordBreachIconSlug(modifierId: string): string {
  return KORD_BREACH_ICON_SLUG_OVERRIDES[modifierId] ?? modifierId;
}

export type KordBreachLayout = "detailed" | "compact";

export interface KordBreachEffectSegment {
  text: string;
  emphasized: boolean;
}

export type KordBreachBalanceStatus =
  | "empty"
  | "balanced"
  | "surplus"
  | "deficit";

export interface KordBreachBalance {
  balance: number;
  pointsSpent: number;
  pointsGained: number;
  positiveCount: number;
  negativeCount: number;
  selectedCount: number;
}

export interface KordBreachStatus {
  kind: KordBreachBalanceStatus;
  title: string;
  detail: string;
}

export function parseStoredKordBreachLayout(
  raw: string | null,
): KordBreachLayout {
  return raw === "detailed" ? "detailed" : "compact";
}

export function tokenizeKordBreachEffect(
  effect: string,
): KordBreachEffectSegment[] {
  const valuePattern =
    /(level\s+\d+(?![\d%])|\([+-]?\d+\)|[+-]?\d+(?:\.\d+)?%(?:\s+(?:slower|faster|less|more|cheaper))?|\d+\s+(?:seconds?|kg|points|days)\b|[+-]?\d+(?:\.\d+)?)/gi;
  const segments: KordBreachEffectSegment[] = [];
  let cursor = 0;

  for (const match of effect.matchAll(valuePattern)) {
    const index = match.index ?? cursor;
    if (index > cursor) {
      segments.push({
        text: effect.slice(cursor, index),
        emphasized: false,
      });
    }
    segments.push({ text: match[0], emphasized: true });
    cursor = index + match[0].length;
  }

  if (cursor < effect.length) {
    segments.push({ text: effect.slice(cursor), emphasized: false });
  }

  return segments.length > 0
    ? segments
    : [{ text: effect, emphasized: false }];
}

export function sanitizeKordBreachModifierIds(
  value: unknown,
  modifiers: readonly KordBreachModifier[] = KORD_BREACH_PERSONAL_MODIFIERS,
): string[] {
  if (!Array.isArray(value)) return [];

  const knownIds = new Set(modifiers.map((modifier) => modifier.id));
  return Array.from(
    new Set(
      value.filter(
        (id): id is string => typeof id === "string" && knownIds.has(id),
      ),
    ),
  );
}

/** Returns the already-picked modifiers that rule this one out. */
export function findKordBreachConflicts(
  modifier: KordBreachModifier,
  picked: readonly KordBreachModifier[],
): KordBreachModifier[] {
  return picked.filter((other) => modifier.conflictsWith?.includes(other.id));
}

function hasKordBreachConflict(
  modifier: KordBreachModifier,
  picked: readonly KordBreachModifier[],
): boolean {
  return findKordBreachConflicts(modifier, picked).length > 0;
}

/** Known ids only; when two picks conflict, the first one is kept. */
function resolveKordBreachSelection(
  value: unknown,
  modifiers: readonly KordBreachModifier[],
): string[] {
  const kept: KordBreachModifier[] = [];
  for (const id of sanitizeKordBreachModifierIds(value, modifiers)) {
    const modifier = modifiers.find((candidate) => candidate.id === id);
    if (modifier && !hasKordBreachConflict(modifier, kept)) {
      kept.push(modifier);
    }
  }
  return kept.map((modifier) => modifier.id);
}

export function parseStoredKordBreachSelection(
  raw: string | null,
  modifiers: readonly KordBreachModifier[] = KORD_BREACH_PERSONAL_MODIFIERS,
): string[] {
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw) as {
      version?: unknown;
      selectedIds?: unknown;
    };
    if (parsed?.version !== KORD_BREACH_STORAGE_VERSION) return [];
    return resolveKordBreachSelection(parsed.selectedIds, modifiers);
  } catch {
    return [];
  }
}

export function serializeKordBreachSelection(
  selectedIds: Iterable<string>,
  modifiers: readonly KordBreachModifier[] = KORD_BREACH_PERSONAL_MODIFIERS,
): string {
  return JSON.stringify({
    version: KORD_BREACH_STORAGE_VERSION,
    selectedIds: sanitizeKordBreachModifierIds(
      Array.from(selectedIds),
      modifiers,
    ),
  });
}

const KORD_BREACH_SHARE_PARAM = "build";

/** Path that opens the read-only view of a build. Ids are URL-safe slugs. */
export function getKordBreachSharePath(
  seasonId: KordBreachSeasonId,
  selectedIds: Iterable<string>,
): string {
  return `${getSeasonPerksPath(seasonId)}?${KORD_BREACH_SHARE_PARAM}=${Array.from(selectedIds).join(".")}`;
}

export function parseKordBreachSharedBuild(
  search: string,
  modifiers: readonly KordBreachModifier[] = KORD_BREACH_PERSONAL_MODIFIERS,
): string[] {
  const raw = new URLSearchParams(search).get(KORD_BREACH_SHARE_PARAM);
  return resolveKordBreachSelection(raw?.split("."), modifiers);
}

export interface KordBreachSavedBuild {
  name: string;
  selectedIds: string[];
}

export function parseKordBreachSavedBuilds(
  raw: string | null,
  modifiers: readonly KordBreachModifier[] = KORD_BREACH_PERSONAL_MODIFIERS,
): KordBreachSavedBuild[] {
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw) as { version?: unknown; builds?: unknown };
    if (
      parsed?.version !== KORD_BREACH_STORAGE_VERSION ||
      !Array.isArray(parsed.builds)
    ) {
      return [];
    }
    return parsed.builds.flatMap((build: Partial<KordBreachSavedBuild>) =>
      typeof build?.name === "string"
        ? [
            {
              name: build.name,
              selectedIds: resolveKordBreachSelection(
                build.selectedIds,
                modifiers,
              ),
            },
          ]
        : [],
    );
  } catch {
    return [];
  }
}

export function serializeKordBreachSavedBuilds(
  builds: readonly KordBreachSavedBuild[],
): string {
  return JSON.stringify({ version: KORD_BREACH_STORAGE_VERSION, builds });
}

/** Adds a build, replacing any with the same name (ignoring case). */
export function upsertKordBreachSavedBuild(
  builds: readonly KordBreachSavedBuild[],
  build: KordBreachSavedBuild,
): KordBreachSavedBuild[] {
  const name = build.name.toLowerCase();
  const index = builds.findIndex((other) => other.name.toLowerCase() === name);
  if (index === -1) return [...builds, build];
  return builds.map((other, position) => (position === index ? build : other));
}

export function parseStoredKordBreachRandomBlacklist(
  raw: string | null,
  modifiers: readonly KordBreachModifier[] = KORD_BREACH_PERSONAL_MODIFIERS,
): string[] {
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw) as {
      version?: unknown;
      blacklistedIds?: unknown;
    };
    if (parsed?.version !== KORD_BREACH_STORAGE_VERSION) return [];
    return sanitizeKordBreachModifierIds(parsed.blacklistedIds, modifiers);
  } catch {
    return [];
  }
}

export function serializeKordBreachRandomBlacklist(
  blacklistedIds: Iterable<string>,
  modifiers: readonly KordBreachModifier[] = KORD_BREACH_PERSONAL_MODIFIERS,
): string {
  return JSON.stringify({
    version: KORD_BREACH_STORAGE_VERSION,
    blacklistedIds: sanitizeKordBreachModifierIds(
      Array.from(blacklistedIds),
      modifiers,
    ),
  });
}

export function getKordBreachSelectedModifiers(
  selectedIds: Iterable<string>,
  modifiers: readonly KordBreachModifier[] = KORD_BREACH_PERSONAL_MODIFIERS,
): KordBreachModifier[] {
  const ids = new Set(selectedIds);
  return modifiers.filter((modifier) =>
    ids.has(modifier.id),
  );
}

export function calculateKordBreachBalance(
  modifiers: readonly KordBreachModifier[],
): KordBreachBalance {
  return modifiers.reduce<KordBreachBalance>(
    (total, modifier) => {
      if (modifier.category === "positive") {
        total.pointsSpent += Math.abs(modifier.points);
        total.positiveCount += 1;
      } else if (modifier.category === "negative") {
        total.pointsGained += modifier.points;
        total.negativeCount += 1;
      }
      total.balance += modifier.points;
      total.selectedCount += 1;
      return total;
    },
    {
      balance: 0,
      pointsSpent: 0,
      pointsGained: 0,
      positiveCount: 0,
      negativeCount: 0,
      selectedCount: 0,
    },
  );
}

const RANDOM_BUILD_ATTEMPTS = 25;

function shuffleKordBreachItems<T>(
  items: readonly T[],
  random: () => number,
): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomValue = Math.min(Math.max(random(), 0), 0.999999999);
    const swapIndex = Math.floor(randomValue * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }
  return shuffled;
}

function buildRandomKordBreachSubsetsByTotal(
  modifiers: readonly KordBreachModifier[],
  random: () => number,
) {
  const subsetsByTotal = new Map<number, KordBreachModifier[]>([[0, []]]);

  for (const modifier of shuffleKordBreachItems(modifiers, random)) {
    const existingSubsets = Array.from(subsetsByTotal.entries());
    const value = Math.abs(modifier.points);

    for (const [total, subset] of existingSubsets) {
      if (hasKordBreachConflict(modifier, subset)) continue;
      const nextTotal = total + value;
      if (!subsetsByTotal.has(nextTotal) || random() < 0.35) {
        subsetsByTotal.set(nextTotal, [...subset, modifier]);
      }
    }
  }

  return subsetsByTotal;
}

export function createRandomKordBreachBuild(
  blacklistedIds: Iterable<string> = [],
  random: () => number = Math.random,
  modifiers: readonly KordBreachModifier[] = KORD_BREACH_PERSONAL_MODIFIERS,
): KordBreachModifier[] {
  const blacklisted = new Set(blacklistedIds);
  const available = modifiers.filter(
    (modifier) => !blacklisted.has(modifier.id),
  );
  const positives = available.filter(
    (modifier) => modifier.category === "positive",
  );
  const negatives = available.filter(
    (modifier) => modifier.category === "negative",
  );

  // Each attempt samples one positive side per total, so conflicts can rule out
  // every sampled side even when a balanced build exists. Resample a few times.
  for (let attempt = 0; attempt < RANDOM_BUILD_ATTEMPTS; attempt += 1) {
    const positiveSides = shuffleKordBreachItems(
      Array.from(
        buildRandomKordBreachSubsetsByTotal(positives, random),
      ).filter(([total]) => total > 0),
      random,
    );
    for (const [total, positiveSide] of positiveSides) {
      const negativeSide = buildRandomKordBreachSubsetsByTotal(
        negatives.filter(
          (modifier) => !hasKordBreachConflict(modifier, positiveSide),
        ),
        random,
      ).get(total);
      if (negativeSide) return [...positiveSide, ...negativeSide];
    }
  }

  return [];
}

export function getKordBreachStatus(
  balance: KordBreachBalance,
): KordBreachStatus {
  if (balance.selectedCount === 0) {
    return {
      kind: "empty",
      title: "Acceptable",
      detail: "No personal modifiers selected. Your total is 0 points.",
    };
  }
  if (balance.balance === 0) {
    return {
      kind: "balanced",
      title: "Acceptable",
      detail: "Your selected modifiers meet the 0-point minimum.",
    };
  }
  if (balance.balance > 0) {
    return {
      kind: "surplus",
      title: "Acceptable",
      detail: `Your total is ${balance.balance} point${balance.balance === 1 ? "" : "s"} above the minimum.`,
    };
  }
  const missing = Math.abs(balance.balance);
  return {
    kind: "deficit",
    title: "Not acceptable",
    detail: `Grant ${missing} more point${missing === 1 ? "" : "s"} or remove cost modifiers before creating the character.`,
  };
}

export function findExactKordBreachSuggestions(
  selectedIds: Iterable<string>,
  limit = 3,
  modifiers: readonly KordBreachModifier[] = KORD_BREACH_PERSONAL_MODIFIERS,
): KordBreachModifier[][] {
  const selected = new Set(selectedIds);
  const selectedModifiers = modifiers.filter((modifier) =>
    selected.has(modifier.id),
  );
  const { balance } = calculateKordBreachBalance(selectedModifiers);
  if (balance === 0 || limit <= 0) return [];

  const neededCategory = balance < 0 ? "negative" : "positive";
  const target = Math.abs(balance);
  const candidates = modifiers
    .filter(
      (modifier) =>
        modifier.category === neededCategory &&
        !selected.has(modifier.id) &&
        !hasKordBreachConflict(modifier, selectedModifiers),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  const matches: KordBreachModifier[][] = [];

  function search(
    startIndex: number,
    remaining: number,
    current: KordBreachModifier[],
  ) {
    if (remaining === 0) {
      matches.push([...current]);
      return;
    }

    for (let index = startIndex; index < candidates.length; index += 1) {
      const candidate = candidates[index];
      const value = Math.abs(candidate.points);
      if (value > remaining) continue;
      if (hasKordBreachConflict(candidate, current)) continue;
      current.push(candidate);
      search(index + 1, remaining - value, current);
      current.pop();
    }
  }

  search(0, target, []);

  return matches
    .sort((a, b) => {
      if (a.length !== b.length) return a.length - b.length;
      return a
        .map((modifier) => modifier.name)
        .join("|")
        .localeCompare(b.map((modifier) => modifier.name).join("|"));
    })
    .slice(0, limit);
}

export function formatKordBreachBuildSummary(
  modifiers: readonly KordBreachModifier[],
  plannerUrl = "/Season-Perks/Kord-Breach",
  seasonLabel = "Kord Breach Season 1",
): string {
  const balance = calculateKordBreachBalance(modifiers);
  const positives = modifiers.filter(
    (modifier) => modifier.category === "positive",
  );
  const negatives = modifiers.filter(
    (modifier) => modifier.category === "negative",
  );
  const formatLine = (modifier: KordBreachModifier) =>
    `- ${modifier.name} (${modifier.points > 0 ? "+" : ""}${modifier.points})`;

  return [
    `${seasonLabel} build — ${balance.balance > 0 ? "+" : ""}${balance.balance} points`,
    "",
    "Positive modifiers",
    ...(positives.length > 0
      ? positives.map(formatLine)
      : ["- None selected"]),
    "",
    "Negative modifiers",
    ...(negatives.length > 0
      ? negatives.map(formatLine)
      : ["- None selected"]),
    "",
    `Planner: ${plannerUrl}`,
  ].join("\n");
}
