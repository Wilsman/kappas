import { describe, expect, it } from "vitest";
import {
  calculateLightkeeperProgress,
  LIGHTKEEPER_BATYA_STEPS,
  LIGHTKEEPER_SIDEQUEST_STEPS,
  LIGHTKEEPER_STAGE_TWO_TASKS,
  LIGHTKEEPER_TICKET_STEPS,
  normalizeLightkeeperPath,
  TOUR_TERMINAL_OBJECTIVE_ID,
} from "@/utils/lightkeeperProgress";

const emptyProgress = () => ({
  completedTasks: new Set<string>(),
  completedStorylineObjectives: new Set<string>(),
  completedStorylineMapNodes: new Set<string>(),
});

describe("calculateLightkeeperProgress", () => {
  it("requires level 27 and the Terminal objective, not the old routes", () => {
    const terminal = new Set([TOUR_TERMINAL_OBJECTIVE_ID]);
    const at = (playerLevel: number, objectives: Set<string>) =>
      calculateLightkeeperProgress({
        ...emptyProgress(),
        playerLevel,
        completedStorylineObjectives: objectives,
      }).stageOneReady;

    expect(at(26, terminal)).toBe(false);
    expect(at(27, new Set())).toBe(false);
    expect(at(27, terminal)).toBe(true);
    expect(
      calculateLightkeeperProgress({
        ...emptyProgress(),
        scavKarma: 6,
        completedStorylineMapNodes: new Set(["lk-access"]),
      }).stageOneReady,
    ).toBe(false);
  });

  it("starts Batya from the upstream locate-traces objective", () => {
    const firstObjective = LIGHTKEEPER_BATYA_STEPS[0].objectiveId!;
    const progress = calculateLightkeeperProgress({
      scavKarma: null,
      ...emptyProgress(),
      completedStorylineObjectives: new Set([firstObjective]),
    });

    expect(progress.routes.batya.steps[0].isComplete).toBe(true);
    expect(progress.routes.batya.completed).toBe(1);
  });

  it("links Batya checkpoints without adding redundant map links to start locations", () => {
    expect(LIGHTKEEPER_BATYA_STEPS).toHaveLength(22);
    expect(
      LIGHTKEEPER_BATYA_STEPS.every((step) => step.wikiUrl?.startsWith("https://")),
    ).toBe(true);
  });

  it("tracks Tour and Falling Skies while excluding optional objectives", () => {
    const completedStorylineObjectives = new Set(
      LIGHTKEEPER_TICKET_STEPS.flatMap((step) => {
        if (step.isOptional) return [];
        if (step.completionChoiceIds?.length) {
          return [step.completionChoiceIds[0]];
        }
        return [step.objectiveId ?? step.id];
      }),
    );
    const progress = calculateLightkeeperProgress({
      scavKarma: 2.2,
      ...emptyProgress(),
      completedStorylineObjectives,
    });

    expect(progress.routes.ticket.completed).toBe(28);
    expect(progress.routes.ticket.total).toBe(28);
    expect(progress.routes.ticket.isComplete).toBe(true);
  });

  it("requires handing over the armored case for the hidden Ticket route", () => {
    const completedStorylineObjectives = new Set(
      LIGHTKEEPER_TICKET_STEPS.flatMap((step) => {
        if (step.isOptional || step.completionChoiceIds?.length) return [];
        return [step.objectiveId ?? step.id];
      }),
    );
    const decision = LIGHTKEEPER_TICKET_STEPS.find(
      (step) => step.id === "falling-skies-armored-case-decision",
    )!;
    const keepCaseId = decision.choices![0].id;
    const handOverCaseId = decision.choices![1].id;
    completedStorylineObjectives.add(keepCaseId);

    const keepCase = calculateLightkeeperProgress({
      scavKarma: 1,
      ...emptyProgress(),
      completedStorylineObjectives,
    });
    expect(keepCase.routes.ticket.completed).toBe(27);
    expect(keepCase.routes.ticket.isComplete).toBe(false);

    completedStorylineObjectives.add(handOverCaseId);
    const handOverCase = calculateLightkeeperProgress({
      scavKarma: 1,
      ...emptyProgress(),
      completedStorylineObjectives,
    });
    expect(handOverCase.routes.ticket.completed).toBe(28);
    expect(handOverCase.routes.ticket.isComplete).toBe(true);
  });

  it("preserves imported legacy Ticket completion from the storyline map", () => {
    const progress = calculateLightkeeperProgress({
      scavKarma: 1,
      ...emptyProgress(),
      completedStorylineMapNodes: new Set(["lk-access"]),
    });

    expect(progress.routes.ticket.completed).toBe(28);
    expect(progress.routes.ticket.isComplete).toBe(true);
  });

  it("provides guide links and FIR counters for the Ticket journey", () => {
    expect(
      LIGHTKEEPER_TICKET_STEPS.every((step) =>
        step.wikiUrl?.startsWith("https://"),
      ),
    ).toBe(true);
    expect(
      LIGHTKEEPER_TICKET_STEPS.filter(
        (step) => step.itemRequirement?.foundInRaid,
      ),
    ).toHaveLength(5);
  });

  it("tracks partial progress across the selected route", () => {
    const completedStorylineObjectives = new Set(
      LIGHTKEEPER_BATYA_STEPS.slice(0, 14).flatMap((step) =>
        step.choices?.length
          ? [step.choices[0].id]
          : [step.objectiveId ?? step.id],
      ),
    );
    const progress = calculateLightkeeperProgress({
      scavKarma: 1,
      ...emptyProgress(),
      completedStorylineObjectives,
    });

    expect(progress.routes.batya.completed).toBe(14);
    expect(progress.routes.batya.total).toBe(22);
    expect(progress.routes.batya.steps[14].isComplete).toBe(false);
  });

  it("accepts any Chemical outcome in the sidequests route", () => {
    const completedTasks = new Set(
      LIGHTKEEPER_SIDEQUEST_STEPS.flatMap((step) =>
        step.id === "chemical-choice" ? [step.taskIds![1]] : [step.taskIds![0]],
      ),
    );
    const progress = calculateLightkeeperProgress({
      scavKarma: 1,
      ...emptyProgress(),
      completedTasks,
    });

    expect(progress.routes.quests.completed).toBe(13);
    expect(progress.routes.quests.label).toBe("Sidequests Route");
    expect(progress.routes.quests.isComplete).toBe(true);
  });

  const withTasks = (names: string[]) =>
    calculateLightkeeperProgress({
      ...emptyProgress(),
      completedTasks: new Set(
        LIGHTKEEPER_STAGE_TWO_TASKS.filter((task) =>
          names.includes(task.name),
        ).map((task) => task.id),
      ),
    });
  const currentNames = (progress: ReturnType<typeof withTasks>) =>
    LIGHTKEEPER_STAGE_TWO_TASKS.filter((task) =>
      progress.currentStageTwoTaskIds.includes(task.id),
    ).map((task) => task.name);
  const allNames = LIGHTKEEPER_STAGE_TWO_TASKS.map((task) => task.name);

  it("starts To the Light at Trust but Verify", () => {
    const progress = withTasks([]);
    expect(progress.stageTwoTotal).toBe(11);
    expect(currentNames(progress)).toEqual(["Trust but Verify"]);
  });

  it("treats the requirements as met once a quest is recorded", () => {
    const progress = withTasks(["Trust but Verify"]);
    expect(progress.stageOneReady).toBe(true);
    expect(currentNames(progress)).toEqual(["False Call"]);
  });

  it("opens Dangerous Ambitions and Bite the Dust together", () => {
    const done = allNames.slice(0, allNames.indexOf("Dangerous Ambitions"));
    expect(currentNames(withTasks(done))).toEqual([
      "Dangerous Ambitions",
      "Bite the Dust",
    ]);
    expect(
      currentNames(
        withTasks([...done, "Dangerous Ambitions", "Bite the Dust"]),
      ),
    ).toEqual(["A Time to Throw Stones"]);
  });

  it("only unlocks Lightkeeper at Getting Acquainted", () => {
    const beforeFinal = withTasks(allNames.slice(0, -1));
    expect(beforeFinal.lightkeeperUnlocked).toBe(false);
    expect(currentNames(beforeFinal)).toEqual(["Getting Acquainted"]);
    expect(withTasks(allNames).lightkeeperUnlocked).toBe(true);
  });

  it("unlocks through the Debtor shortcut without the earlier quests", () => {
    const progress = withTasks(["Getting Acquainted"]);
    expect(progress.lightkeeperUnlocked).toBe(true);
    expect(currentNames(progress)).toEqual([]);
  });
});

describe("normalizeLightkeeperPath", () => {
  it("keeps supported routes and defaults to Batya", () => {
    expect(normalizeLightkeeperPath("ticket")).toBe("ticket");
    expect(normalizeLightkeeperPath("quests")).toBe("quests");
    expect(normalizeLightkeeperPath("unknown")).toBe("batya");
  });
});
