import {
  getNextStepId,
  getPathBreakdown,
  getRoute,
  getRouteSideNotes,
  initialEdges,
  initialNodes,
} from "../storylineMapData";

const getNodeData = (id: string) => {
  const node = initialNodes.find((entry) => entry.id === id);

  if (!node) {
    throw new Error(`Node not found: ${id}`);
  }

  return node.data as Record<string, unknown>;
};

describe("storyline map patch sync", () => {
  it("uses the craft and build times checked on 31 Dec 2026", () => {
    expect(getNodeData("tg-48").craftHours).toBe(25);
    expect(getNodeData("sl-5").craftHours).toBe(6);
    expect(getNodeData("tg-50").craftHours).toBe(23.5);
    expect(getNodeData("build-72-savior").craftHours).toBe(72);
    expect(getNodeData("intel-3-savior").craftHours).toBe(24);
    expect(getNodeData("intel-3-debtor").craftHours).toBe(24);
    expect(getNodeData("final-craft-savior").craftHours).toBe(5.5);
    expect(getNodeData("fail-savior").craftHours).toBe(5.5);
    expect(getNodeData("build-72-fallen").craftHours).toBe(72);
    expect(getNodeData("final-craft-fallen").craftHours).toBe(5.5);
    expect(getNodeData("fail-fallen").craftHours).toBe(5.5);
    expect(getNodeData("tg-24b").craftHours).toBe(6);
  });

  it("stores ranged waits for the patched decision-map timers", () => {
    const mechanicWait = getNodeData("tg-24");
    const trustedContactWait = getNodeData("tg-48b");

    expect(mechanicWait.timeGateHours).toBe(6);
    expect(mechanicWait.timeGateHoursMax).toBe(12);
    expect(trustedContactWait.timeGateHours).toBe(12);
    expect(trustedContactWait.timeGateHoursMax).toBe(24);
  });

  it("aggregates ranged waits as min-max totals in the path breakdown", () => {
    const breakdown = getPathBreakdown(
      initialNodes.filter((node) => node.id === "tg-24" || node.id === "tg-48b")
    );

    expect(breakdown.totalTimeGateHours).toBe(18);
    expect(breakdown.totalTimeGateHoursMax).toBe(36);
    expect(breakdown.totalCraftHours).toBe(0);
  });
});

const routeIds = (targetId: string, choice: "keep" | "give") =>
  getRoute(targetId, choice)?.nodes.map((node) => node.id) ?? [];

describe("storyline chart v1.8.0", () => {
  it("only connects nodes that exist", () => {
    const ids = new Set(initialNodes.map((node) => node.id));

    expect(ids.size).toBe(initialNodes.length);
    for (const edge of initialEdges) {
      expect(ids.has(edge.source), edge.source).toBe(true);
      expect(ids.has(edge.target), edge.target).toBe(true);
    }
  });

  it("earns Easy Way at the Port, before asking Prapor for help", () => {
    const ids = routeIds("survivor-ending", "keep");
    const start = ids.indexOf("sl-shore");

    expect(ids.slice(start, start + 3)).toEqual([
      "sl-shore",
      "sl-easy",
      "sl-key-fail",
    ]);
  });

  it("requires Intelligence Center 3 for both of Kerman's endings", () => {
    expect(routeIds("savior-ending", "keep")).toContain("intel-3-savior");
    expect(routeIds("debtor-ending", "keep")).toContain("intel-3-debtor");
    expect(routeIds("debtor-ending", "keep")).toContain("lk-access-debtor");
  });

  it("sends a failed Savior run back to asking Prapor for help", () => {
    const targets = initialEdges
      .filter((edge) => edge.source === "warn-btr")
      .map((edge) => edge.target);

    expect(targets).toEqual(["sl-key-fail"]);
  });

  it("lists the 72 hour achievement and penalty beside the Survivor route", () => {
    const route = getRoute("survivor-ending", "keep")!;

    expect(getRouteSideNotes(route).map((node) => node.id)).toEqual([
      "i-am-speed",
      "kappa-late",
    ]);
  });
});

describe("storyline routes", () => {
  it("never mixes the two armored case choices", () => {
    const keepSurvivor = routeIds("survivor-ending", "keep");
    const giveSurvivor = routeIds("survivor-ending", "give");

    expect(keepSurvivor).toContain("sl-500");
    expect(keepSurvivor).not.toContain("sl-300");
    expect(giveSurvivor).toContain("lk-case");
    expect(giveSurvivor).toContain("sl-300");
    expect(giveSurvivor).not.toContain("sl-500");
    expect(routeIds("fallen-ending", "keep")).toContain("military-50");
    expect(routeIds("fallen-ending", "give")).toContain("case-back");
  });

  it("switches choice when a step only exists on the other side", () => {
    expect(getRoute("sl-300", "keep")?.caseChoice).toBe("give");
    expect(getRoute("missing", "keep")).toBeNull();
  });

  it("leaves failed attempt costs out of the route price", () => {
    const route = getRoute("survivor-ending", "give")!;

    expect(getPathBreakdown(route.nodes).totalCostRoubles).toBe(300000000);
  });

  it("points to the step after the furthest completed one", () => {
    const route = getRoute("savior-ending", "keep")!;

    expect(getNextStepId(route, new Set())).toBe("title");
    expect(getNextStepId(route, new Set(["case-open"]))).toBe("work-together");
    // Finished the last step but skipped earlier ones: go back to the gap
    expect(getNextStepId(route, new Set(["title", "savior-ending"]))).toBe(
      "recover"
    );
    expect(
      getNextStepId(route, new Set(route.nodes.map((node) => node.id)))
    ).toBeNull();
  });
});
