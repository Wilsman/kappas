import {
  getRouteOptions,
  rankRoutes,
  type RouteGoal,
  type RouteSetup,
} from "../routeComparison";

const FRESH: RouteSetup = { hasHideoutBuilds: false, hasLightkeeper: false };
const READY: RouteSetup = { hasHideoutBuilds: true, hasLightkeeper: true };

const winner = (goal: RouteGoal, setup: RouteSetup) =>
  rankRoutes(getRouteOptions(setup), goal)[0].id;
const option = (id: string, setup = FRESH, mode?: "regular" | "pve") =>
  getRouteOptions(setup, mode).find((entry) => entry.id === id)!;

describe("route comparison", () => {
  it("covers every ending with both armored case choices", () => {
    expect(getRouteOptions(FRESH).map((entry) => entry.id)).toEqual([
      "survivor-keep",
      "survivor-give",
      "savior-keep",
      "savior-give",
      "fallen-keep",
      "fallen-give",
      "debtor-keep",
      "debtor-give",
    ]);
  });

  it("adds up crafts, builds and waits", () => {
    expect(option("survivor-keep")).toMatchObject({ hours: 33, hoursMax: 37 });
    expect(option("survivor-give")).toMatchObject({ hours: 29, hoursMax: 33 });
    // 25 + 23.5 + 24 + 72 + 5.5 of crafts and builds, 20-42 of waiting
    expect(option("savior-keep")).toMatchObject({ hours: 170, hoursMax: 192 });
    // 25 + 23.5 + 72 + 5.5, 26-42 of waiting
    expect(option("fallen-keep")).toMatchObject({ hours: 152, hoursMax: 168 });
    // 25 + 23.5 + 24 + 2 + 6, 8-18 of waiting
    expect(option("debtor-keep")).toMatchObject({ hours: 88.5, hoursMax: 98.5 });
    // The transmitter craft only happens once
    expect(option("debtor-give")).toMatchObject({ hours: 88.5, hoursMax: 98.5 });
  });

  it("drops the hideout builds and their items once they are built", () => {
    const before = option("savior-keep");
    const after = option("savior-keep", READY);

    expect(before.costs.some((line) => line.label.includes("Solar Power"))).toBe(
      true
    );

    expect(before.hours - after.hours).toBe(96);
    expect(after.roubles).toBeLessThan(before.roubles);
    expect(after.costs.some((line) => line.label.includes("Solar Power"))).toBe(false);
  });

  it("prices the fixed payments in roubles", () => {
    const total = (id: string) => option(id).roubles / 1_000_000;

    expect(total("survivor-keep")).toBeCloseTo(500.1, 1);
    expect(total("survivor-give")).toBeCloseTo(301.5, 1);
    expect(total("fallen-give")).toBeGreaterThan(178);
    expect(total("debtor-keep")).toBeLessThan(20);
    expect(total("savior-keep")).toBeLessThan(25);
  });

  it("sums the cost lines it shows", () => {
    for (const entry of getRouteOptions(FRESH, "pve")) {
      const sum = entry.costs.reduce((total, line) => total + line.roubles, 0);
      expect(sum, entry.id).toBe(entry.roubles);
    }
  });

  it("never calls a route the fastest while it still needs Lightkeeper", () => {
    expect(winner("fastest", FRESH)).toBe("survivor-keep");
    expect(winner("fastest", READY)).toBe("survivor-give");
  });

  it("lets Debtor skip the Lightkeeper questline when you keep the case", () => {
    const keep = option("debtor-keep");
    const ranked = rankRoutes(getRouteOptions(FRESH), "fastest");

    expect(keep.needsLightkeeper).toBe(false);
    expect(keep.mainTasks).toContain(
      "Finish Getting Acquainted to reach Lightkeeper"
    );
    expect(option("debtor-give").needsLightkeeper).toBe(true);
    expect(ranked[1].id).toBe("debtor-keep");
    expect(option("debtor-keep", READY).hours).toBe(62.5);
  });

  it("picks the cheapest, least work and best paid routes", () => {
    expect(winner("cheapest", FRESH)).toBe("debtor-keep");
    expect(winner("fewestTasks", FRESH)).toBe("survivor-keep");
    expect(winner("fewestTasks", READY)).toBe("survivor-give");
    expect(winner("cashReward", FRESH)).toBe("savior-keep");
  });

  it("counts Lightkeeper once, and not at all when he is unlocked", () => {
    const tasks = option("debtor-give").mainTasks;

    expect(tasks.filter((task) => task === "Unlock Lightkeeper")).toHaveLength(1);
    expect(option("debtor-give", READY).mainTasks).not.toContain(
      "Unlock Lightkeeper"
    );
  });

  it("uses PvE prices and rewards in PvE", () => {
    expect(option("savior-keep").cashReward).toBe(200000 * 178);
    expect(option("savior-keep", FRESH, "pve").cashReward).toBe(40000 * 178);
    expect(option("survivor-give", FRESH, "pve").roubles).toBeGreaterThan(
      option("survivor-give").roubles
    );
  });
});
