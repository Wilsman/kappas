import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_KORD_BREACH_SEASON_ID,
  findKordBreachSeasonBySlug,
  getKordBreachSeason,
  getSeasonPerksPath,
  KORD_BREACH_ALL_MODIFIERS,
  KORD_BREACH_GLOBAL_MODIFIERS,
  KORD_BREACH_NEGATIVE_MODIFIERS,
  KORD_BREACH_PERSONAL_MODIFIERS,
  KORD_BREACH_POSITIVE_MODIFIERS,
  KORD_BREACH_SEASONS,
  UNTAR_CONTROL_ALL_MODIFIERS,
  UNTAR_CONTROL_GLOBAL_MODIFIERS,
  UNTAR_CONTROL_NEGATIVE_MODIFIERS,
  UNTAR_CONTROL_PERSONAL_MODIFIERS,
  UNTAR_CONTROL_POSITIVE_MODIFIERS,
} from "@/data/kordBreachModifiers";
import {
  KORD_BREACH_RANDOM_BLACKLIST_STORAGE_KEY,
  KORD_BREACH_STORAGE_KEY,
  calculateKordBreachBalance,
  createRandomKordBreachBuild,
  findExactKordBreachSuggestions,
  findKordBreachConflicts,
  formatKordBreachBuildSummary,
  getKordBreachIconSlug,
  getKordBreachSeasonStorageKeys,
  getKordBreachSelectedModifiers,
  getKordBreachSharePath,
  getKordBreachStatus,
  parseKordBreachSavedBuilds,
  parseKordBreachSharedBuild,
  parseStoredKordBreachLayout,
  parseStoredKordBreachRandomBlacklist,
  parseStoredKordBreachSeason,
  parseStoredKordBreachSelection,
  serializeKordBreachRandomBlacklist,
  serializeKordBreachSavedBuilds,
  serializeKordBreachSelection,
  tokenizeKordBreachEffect,
  upsertKordBreachSavedBuild,
} from "@/utils/kordBreach";

const findUntar = (id: string) =>
  UNTAR_CONTROL_PERSONAL_MODIFIERS.find((modifier) => modifier.id === id);

describe("UNTAR Control (Season 2) modifier data", () => {
  it("contains the announced global and personal modifier counts", () => {
    expect(UNTAR_CONTROL_GLOBAL_MODIFIERS).toHaveLength(6);
    expect(UNTAR_CONTROL_POSITIVE_MODIFIERS).toHaveLength(31);
    expect(UNTAR_CONTROL_NEGATIVE_MODIFIERS).toHaveLength(25);
    expect(UNTAR_CONTROL_ALL_MODIFIERS).toHaveLength(62);
  });

  it("uses unique ids and correctly signed personal values", () => {
    const ids = UNTAR_CONTROL_ALL_MODIFIERS.map((modifier) => modifier.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(
      UNTAR_CONTROL_POSITIVE_MODIFIERS.every((modifier) => modifier.points < 0),
    ).toBe(true);
    expect(
      UNTAR_CONTROL_NEGATIVE_MODIFIERS.every((modifier) => modifier.points > 0),
    ).toBe(true);
    expect(
      UNTAR_CONTROL_GLOBAL_MODIFIERS.every((modifier) => modifier.points === 0),
    ).toBe(true);
  });

  it("matches the announced headline values", () => {
    expect(findUntar("kappa-protocol")?.points).toBe(-8);
    expect(findUntar("average")?.points).toBe(-8);
    expect(findUntar("no-flea-market")?.points).toBe(8);
    expect(findUntar("incompetent")?.points).toBe(8);
    expect(findUntar("no-love-from-fence")).toMatchObject({
      points: 2,
      effects: ["Start with Fence reputation at -7.0"],
    });
    expect(findUntar("heavyweight")).toMatchObject({
      points: -2,
      effects: [
        "Movement speed is reduced by 5%",
        "Maximum carry weight is increased by 30 kg (Overweight threshold increased by 5 kg)",
      ],
    });
  });

  it("uses the rebalanced values", () => {
    const points = Object.fromEntries(
      UNTAR_CONTROL_PERSONAL_MODIFIERS.map(({ id, points }) => [id, points]),
    );
    expect(points).toMatchObject({
      "cold-blooded": -2,
      prodigy: -3,
      "peacekeepers-insurance": -3,
      extrovert: 1,
      deadline: 3,
      exhaustion: 4,
      "personality-vacuum": 5,
    });
    expect(findUntar("safecracker")?.effects[0]).toContain("40% chance");
  });

  it("never combines Heavyweight with Sprinter", () => {
    const modifiers = UNTAR_CONTROL_PERSONAL_MODIFIERS;
    const pair = ["heavyweight", "sprinter"];
    const hasPair = (build: readonly { id: string }[]) =>
      pair.every((id) => build.some((modifier) => modifier.id === id));

    for (const order of [pair, [...pair].reverse()]) {
      const stored = serializeKordBreachSelection(order, modifiers);
      expect(parseStoredKordBreachSelection(stored, modifiers)).toEqual([
        order[0],
      ]);
    }

    // Only the pair (-2, -4) could spend these 6 points.
    const pool = modifiers.filter(({ id }) =>
      [...pair, "no-love-from-fence", "exhaustion"].includes(id),
    );
    const granted = ["no-love-from-fence", "exhaustion"];
    expect(findExactKordBreachSuggestions(granted, 3, pool)).toEqual([]);
    expect(
      findExactKordBreachSuggestions(["heavyweight", ...granted], 3, pool),
    ).toEqual([]);

    for (let run = 0; run < 100; run += 1) {
      expect(
        hasPair(createRandomKordBreachBuild([], Math.random, pool)),
      ).toBe(false);
    }
  });

  it("has an icon file for every modifier in every season", () => {
    const iconDir = path.resolve(process.cwd(), "public/kord-breach/icons");
    const missing = KORD_BREACH_SEASONS.flatMap((season) => [
      ...season.globalModifiers,
      ...season.personalModifiers,
    ])
      .map((modifier) => getKordBreachIconSlug(modifier.id))
      .filter((slug) => !existsSync(path.join(iconDir, `${slug}.png`)));
    expect(missing).toEqual([]);
  });

  it("ships the logo file for every season that names one", () => {
    const publicDir = path.resolve(__dirname, "../../../public");
    const missing = KORD_BREACH_SEASONS.flatMap((season) =>
      "logoUrl" in season ? [season.logoUrl] : [],
    ).filter((url) => !existsSync(path.join(publicDir, url)));
    expect(missing).toEqual([]);
    expect(
      KORD_BREACH_SEASONS.find((season) => season.id === "season-2"),
    ).toHaveProperty("logoUrl");
  });
});

describe.each([
  ["season-1", 17],
  ["season-2", 47],
] as const)("%s incompatible pairs", (seasonId, pairCount) => {
  const modifiers = getKordBreachSeason(seasonId).personalModifiers;
  const hasConflict = (build: typeof modifiers) =>
    build.some((modifier) => findKordBreachConflicts(modifier, build).length);

  it("lists every pair on both sides", () => {
    const listed = modifiers.flatMap((modifier) =>
      (modifier.conflictsWith ?? []).map((id) => [modifier.id, id]),
    );
    expect(listed).toHaveLength(pairCount * 2);
    expect(new Set(listed.map((pair) => pair.join("|"))).size).toBe(
      pairCount * 2,
    );
    for (const [id, otherId] of listed) {
      expect(otherId).not.toBe(id);
      expect(
        modifiers.find((modifier) => modifier.id === otherId)?.conflictsWith,
      ).toContain(id);
    }
  });

  it("never suggests a conflicting combination", () => {
    for (const modifier of modifiers) {
      for (const match of findExactKordBreachSuggestions(
        [modifier.id],
        3,
        modifiers,
      )) {
        expect(hasConflict([modifier, ...match])).toBe(false);
      }
    }
  });

  it("only rolls balanced random builds without conflicts", () => {
    for (let run = 0; run < 100; run += 1) {
      const build = createRandomKordBreachBuild([], Math.random, modifiers);
      expect(build.length).toBeGreaterThan(0);
      expect(calculateKordBreachBalance(build).balance).toBe(0);
      expect(hasConflict(build)).toBe(false);
    }
  });
});

describe("Kord Breach seasons", () => {
  it("defaults to Season 2 and restores a stored season", () => {
    expect(DEFAULT_KORD_BREACH_SEASON_ID).toBe("season-2");
    expect(parseStoredKordBreachSeason(null)).toBe("season-2");
    expect(parseStoredKordBreachSeason("season-9")).toBe("season-2");
    expect(parseStoredKordBreachSeason("season-1")).toBe("season-1");
  });

  it("maps seasons to /Season-Perks URLs and back", () => {
    expect(getSeasonPerksPath("season-2")).toBe("/Season-Perks/UNTAR-Control");
    expect(getSeasonPerksPath("season-1")).toBe("/Season-Perks/Kord-Breach");
    expect(findKordBreachSeasonBySlug("untar-control")).toBe("season-2");
    expect(findKordBreachSeasonBySlug("Kord-Breach")).toBe("season-1");
    expect(findKordBreachSeasonBySlug("season-3")).toBeUndefined();
    expect(findKordBreachSeasonBySlug(undefined)).toBeUndefined();
  });

  it("keeps Season 1 on its original storage keys", () => {
    expect(getKordBreachSeasonStorageKeys("season-1")).toEqual({
      selection: KORD_BREACH_STORAGE_KEY,
      randomBlacklist: KORD_BREACH_RANDOM_BLACKLIST_STORAGE_KEY,
      savedBuilds: "kord-breach-saved-builds:season-1:v1",
    });
    const season2 = getKordBreachSeasonStorageKeys("season-2");
    expect(season2.selection).not.toBe(KORD_BREACH_STORAGE_KEY);
    expect(season2.randomBlacklist).not.toBe(
      KORD_BREACH_RANDOM_BLACKLIST_STORAGE_KEY,
    );
  });

  it("round-trips Season 2-only ids and rejects them for Season 1", () => {
    const ids = ["lockpicker", "deadline", "juice-time"];
    const stored = serializeKordBreachSelection(
      ids,
      UNTAR_CONTROL_PERSONAL_MODIFIERS,
    );

    expect(
      parseStoredKordBreachSelection(stored, UNTAR_CONTROL_PERSONAL_MODIFIERS),
    ).toEqual(ids);
    expect(parseStoredKordBreachSelection(stored)).toEqual(["juice-time"]);
  });

  it("uses Season 2 point values for balance and suggestions", () => {
    const selected = getKordBreachSelectedModifiers(
      ["kappa-protocol", "no-flea-market"],
      UNTAR_CONTROL_PERSONAL_MODIFIERS,
    );
    expect(calculateKordBreachBalance(selected).balance).toBe(0);

    const suggestions = findExactKordBreachSuggestions(
      ["lockpicker"],
      3,
      UNTAR_CONTROL_PERSONAL_MODIFIERS,
    );
    expect(suggestions.length).toBeGreaterThan(0);
    expect(
      suggestions.every(
        (match) =>
          calculateKordBreachBalance([findUntar("lockpicker")!, ...match])
            .balance === 0,
      ),
    ).toBe(true);
  });

  it("builds a balanced random Season 2 build", () => {
    const build = createRandomKordBreachBuild(
      [],
      () => 0.42,
      UNTAR_CONTROL_PERSONAL_MODIFIERS,
    );
    expect(build.length).toBeGreaterThan(0);
    expect(calculateKordBreachBalance(build).balance).toBe(0);
  });

  it("labels the copied build with the season", () => {
    const summary = formatKordBreachBuildSummary(
      getKordBreachSelectedModifiers(
        ["lockpicker", "unlucky"],
        UNTAR_CONTROL_PERSONAL_MODIFIERS,
      ),
      "https://example.com/Kord-Breach",
      "UNTAR Control Season 2",
    );
    expect(summary).toMatch(/^UNTAR Control Season 2 build/);
    expect(summary).toContain("Lockpicker (-1)");
  });
});

describe("Kord Breach modifier data", () => {
  it("contains the announced global and personal modifier counts", () => {
    expect(KORD_BREACH_GLOBAL_MODIFIERS).toHaveLength(6);
    expect(KORD_BREACH_POSITIVE_MODIFIERS).toHaveLength(19);
    expect(KORD_BREACH_NEGATIVE_MODIFIERS).toHaveLength(15);
    expect(KORD_BREACH_ALL_MODIFIERS).toHaveLength(40);
  });

  it("uses unique ids and correctly signed personal values", () => {
    const ids = KORD_BREACH_ALL_MODIFIERS.map((modifier) => modifier.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(
      KORD_BREACH_POSITIVE_MODIFIERS.every(
        (modifier) => modifier.points < 0,
      ),
    ).toBe(true);
    expect(
      KORD_BREACH_NEGATIVE_MODIFIERS.every(
        (modifier) => modifier.points > 0,
      ),
    ).toBe(true);
  });

  it("matches the official Kord Breach headline values", () => {
    expect(
      KORD_BREACH_PERSONAL_MODIFIERS.find(
        (modifier) => modifier.id === "kappa-protocol",
      )?.points,
    ).toBe(-12);
    expect(
      KORD_BREACH_PERSONAL_MODIFIERS.find(
        (modifier) => modifier.id === "no-flea-market",
      )?.points,
    ).toBe(10);
    expect(
      KORD_BREACH_PERSONAL_MODIFIERS.find(
        (modifier) => modifier.id === "prodigy",
      ),
    ).toMatchObject({
      points: -5,
      effects: ["Skill experience gain is increased by 30%"],
    });
    expect(
      KORD_BREACH_PERSONAL_MODIFIERS.find(
        (modifier) => modifier.id === "unlucky",
      ),
    ).toMatchObject({
      points: 1,
      effects: ["Your bad luck can sometimes have dire consequences"],
    });
    expect(
      KORD_BREACH_PERSONAL_MODIFIERS.find(
        (modifier) => modifier.id === "exhaustion",
      ),
    ).toMatchObject({
      points: 5,
      effects: [
        "Arm and leg stamina recovers 20% slower",
        "Arm and leg stamina is reduced by 10",
      ],
    });
  });
});

describe("Kord Breach balance", () => {
  it("distinguishes empty, balanced, surplus, and deficit builds", () => {
    const empty = calculateKordBreachBalance([]);
    expect(getKordBreachStatus(empty).kind).toBe("empty");
    expect(getKordBreachStatus(empty).title).toBe("Acceptable");

    const balanced = calculateKordBreachBalance(
      getKordBreachSelectedModifiers(["street-tax", "third-leg"]),
    );
    expect(balanced.balance).toBe(0);
    expect(getKordBreachStatus(balanced).kind).toBe("balanced");

    const surplus = calculateKordBreachBalance(
      getKordBreachSelectedModifiers(["third-leg"]),
    );
    expect(surplus.balance).toBe(1);
    expect(getKordBreachStatus(surplus).kind).toBe("surplus");
    expect(getKordBreachStatus(surplus).title).toBe("Acceptable");

    const deficit = calculateKordBreachBalance(
      getKordBreachSelectedModifiers(["kappa-protocol"]),
    );
    expect(deficit.balance).toBe(-12);
    expect(getKordBreachStatus(deficit).kind).toBe("deficit");
    expect(getKordBreachStatus(deficit).title).toBe("Not acceptable");
  });
});

describe("Kord Breach exact-match suggestions", () => {
  it("suggests the fewest deterministic negative additions", () => {
    const suggestions = findExactKordBreachSuggestions(["juice-time"]);
    expect(suggestions.map((match) => match.map((item) => item.name))).toEqual([
      ["Chronic Fatigue Syndrome"],
      ["Hemophilia"],
      ["Personality Vacuum"],
    ]);
  });

  it("suggests positive additions when points remain", () => {
    const suggestions = findExactKordBreachSuggestions(["hemophilia"]);
    expect(suggestions.map((match) => match.map((item) => item.name))).toEqual([
      ["Diet"],
      ["Hypodipsia"],
      ["Juice Time"],
    ]);
  });

  it("never suggests an already selected modifier", () => {
    const suggestions = findExactKordBreachSuggestions([
      "hemophilia",
      "juice-time",
    ]);
    expect(suggestions).toEqual([]);
  });

  it("returns no add-only match when the remaining side cannot cover the gap", () => {
    const allPositiveIds = KORD_BREACH_POSITIVE_MODIFIERS.map(
      (modifier) => modifier.id,
    );
    expect(findExactKordBreachSuggestions(allPositiveIds)).toEqual([]);
  });
});

describe("Kord Breach random builds", () => {
  it("creates a non-empty build that finishes exactly on zero", () => {
    const build = createRandomKordBreachBuild([], () => 0.42);

    expect(build.length).toBeGreaterThan(0);
    expect(build.some((modifier) => modifier.category === "positive")).toBe(
      true,
    );
    expect(build.some((modifier) => modifier.category === "negative")).toBe(
      true,
    );
    expect(calculateKordBreachBalance(build).balance).toBe(0);
  });

  it("honors exclusions when producing a random build", () => {
    const allowedIds = new Set(["juice-time", "hemophilia"]);
    const blacklistedIds = KORD_BREACH_PERSONAL_MODIFIERS.filter(
      (modifier) => !allowedIds.has(modifier.id),
    ).map((modifier) => modifier.id);
    const build = createRandomKordBreachBuild(blacklistedIds, () => 0.5);

    expect(build.map((modifier) => modifier.id).sort()).toEqual([
      "hemophilia",
      "juice-time",
    ]);
  });

  it("returns no build when exclusions remove every possible match", () => {
    const allNegativeIds = KORD_BREACH_NEGATIVE_MODIFIERS.map(
      (modifier) => modifier.id,
    );

    expect(createRandomKordBreachBuild(allNegativeIds, () => 0.5)).toEqual([]);
  });
});

describe("Kord Breach saved builds", () => {
  it("round-trips valid ids and removes duplicates or unknown ids", () => {
    const stored = serializeKordBreachSelection([
      "juice-time",
      "unknown",
      "juice-time",
      "hemophilia",
    ]);
    expect(parseStoredKordBreachSelection(stored)).toEqual([
      "juice-time",
      "hemophilia",
    ]);
  });

  it("safely ignores malformed or obsolete stored state", () => {
    expect(parseStoredKordBreachSelection("not-json")).toEqual([]);
    expect(
      parseStoredKordBreachSelection(
        JSON.stringify({ version: 0, selectedIds: ["juice-time"] }),
      ),
    ).toEqual([]);
  });
});

describe("Kord Breach shared builds", () => {
  const modifiers = UNTAR_CONTROL_PERSONAL_MODIFIERS;
  const searchOf = (path: string) => path.slice(path.indexOf("?"));

  it("round-trips every perk id through the link unescaped", () => {
    for (const { id } of modifiers) {
      const path = getKordBreachSharePath("season-2", [id, "schizo"]);
      expect(encodeURI(path)).toBe(path);
      expect(parseKordBreachSharedBuild(searchOf(path), modifiers)).toEqual(
        id === "schizo" ? [id] : [id, "schizo"],
      );
    }
  });

  it("drops unknown and conflicting ids and ignores other queries", () => {
    expect(
      parseKordBreachSharedBuild(
        "?build=heavyweight.nope.sprinter.schizo",
        modifiers,
      ),
    ).toEqual(["heavyweight", "schizo"]);
    expect(parseKordBreachSharedBuild("", modifiers)).toEqual([]);
    expect(parseKordBreachSharedBuild("?build=", modifiers)).toEqual([]);
    expect(parseKordBreachSharedBuild("?search=schizo", modifiers)).toEqual([]);
  });
});

describe("Kord Breach named builds", () => {
  it("round-trips builds and replaces one with the same name", () => {
    const first = { name: "Rat", selectedIds: ["juice-time"] };
    const second = { name: "Chad", selectedIds: ["hemophilia"] };
    const replacement = { name: "rat", selectedIds: ["hemophilia"] };
    const builds = [first, second, replacement].reduce(
      upsertKordBreachSavedBuild,
      [] as (typeof first)[],
    );

    expect(builds).toEqual([replacement, second]);
    expect(
      parseKordBreachSavedBuilds(serializeKordBreachSavedBuilds(builds)),
    ).toEqual(builds);
  });

  it("ignores malformed storage", () => {
    expect(parseKordBreachSavedBuilds(null)).toEqual([]);
    expect(parseKordBreachSavedBuilds("not-json")).toEqual([]);
    expect(
      parseKordBreachSavedBuilds(
        JSON.stringify({ version: 1, builds: [null, { name: 3 }] }),
      ),
    ).toEqual([]);
  });
});

describe("Kord Breach saved layout", () => {
  it("restores supported layouts and defaults unknown values to compact", () => {
    expect(parseStoredKordBreachLayout("detailed")).toBe("detailed");
    expect(parseStoredKordBreachLayout("compact")).toBe("compact");
    expect(parseStoredKordBreachLayout("dense")).toBe("compact");
    expect(parseStoredKordBreachLayout(null)).toBe("compact");
  });
});

describe("Kord Breach saved randomizer exclusions", () => {
  it("round-trips valid exclusion ids and rejects malformed state", () => {
    const stored = serializeKordBreachRandomBlacklist([
      "kappa-protocol",
      "unknown",
      "kappa-protocol",
      "no-flea-market",
    ]);

    expect(parseStoredKordBreachRandomBlacklist(stored)).toEqual([
      "kappa-protocol",
      "no-flea-market",
    ]);
    expect(parseStoredKordBreachRandomBlacklist("not-json")).toEqual([]);
  });
});

describe("Kord Breach effect emphasis", () => {
  it("marks important values and qualifiers for emphasis", () => {
    const segments = tokenizeKordBreachEffect(
      "Skills start at level 15, consume 20% more, level 25% slower, and recover 15% slower for 60 seconds.",
    );

    expect(
      segments
        .filter((segment) => segment.emphasized)
        .map((segment) => segment.text),
    ).toEqual([
      "level 15",
      "20% more",
      "25% slower",
      "15% slower",
      "60 seconds",
    ]);
  });

  it("emphasizes signed decimals and Season 2 units", () => {
    const emphasized = (effect: string) =>
      tokenizeKordBreachEffect(effect)
        .filter((segment) => segment.emphasized)
        .map((segment) => segment.text);

    expect(emphasized("Start with Fence reputation at -7.0")).toEqual([
      "-7.0",
    ]);
    expect(
      emphasized(
        "Maximum carry weight is increased by 30 kg (Overweight threshold increased by 5 kg)",
      ),
    ).toEqual(["30 kg", "5 kg"]);
    expect(
      emphasized("Arm and leg stamina is increased by 25 points"),
    ).toEqual(["25 points"]);
    expect(emphasized("You must reach any ending within 30 days.")).toEqual([
      "30 days",
    ]);
    expect(emphasized("Start with the Bolt-action Rifles skill at level 51")).toEqual([
      "level 51",
    ]);
  });

  it("preserves effects without numeric values", () => {
    expect(tokenizeKordBreachEffect("Trading is disabled.")).toEqual([
      { text: "Trading is disabled.", emphasized: false },
    ]);
  });
});

describe("Kord Breach copied build", () => {
  it("formats a categorized, shareable summary", () => {
    const modifiers = getKordBreachSelectedModifiers([
      "juice-time",
      "hemophilia",
    ]);
    const summary = formatKordBreachBuildSummary(
      modifiers,
      "https://example.com/Kord-Breach",
    );

    expect(summary).toContain("0 points");
    expect(summary).toContain("Juice Time (-2)");
    expect(summary).toContain("Hemophilia (+2)");
    expect(summary).toContain("https://example.com/Kord-Breach");
  });
});
