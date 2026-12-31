import type { Node, Edge } from "@xyflow/react";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface PathStep {
  id: string;
  label: string;
  description?: string;
  note?: string;
  cost?: number;
  currency?: "roubles" | "btc" | "usd";
  isCraft?: boolean;
  craftHours?: number;
  craftHoursMax?: number;
  isTimeGate?: boolean;
  timeGateHours?: number;
  timeGateHoursMax?: number;
  isContingency?: boolean;
}

export interface PathBreakdown {
  steps: PathStep[];
  totalCostRoubles: number;
  totalCostBTC: number;
  totalCostUSD: number;
  totalCraftHours: number;
  totalCraftHoursMax?: number;
  totalTimeGateHours: number;
  totalTimeGateHoursMax?: number;
}

type StorylineNode = Node<Record<string, unknown>, string>;
type StorylineNodeInput = Omit<StorylineNode, "position">;

export const STORYLINE_CHART = {
  version: "1.8.0",
  updated: "29 Dec 2026",
} as const;

export type CaseChoice = "keep" | "give";

export const STORYLINE_NODE_WIDTH = 220;
const NODE_GAP = 36;

function countLines(text: unknown, charsPerLine: number): number {
  if (typeof text !== "string" || !text) return 0;

  let lines = 1;
  let used = 0;
  for (const word of text.split(" ")) {
    if (used > 0 && used + 1 + word.length > charsPerLine) {
      lines += 1;
      used = word.length;
    } else {
      used += (used > 0 ? 1 : 0) + word.length;
    }
  }
  return lines;
}

/** Rendered height of a map card, close enough to stack cards without overlap. */
export function estimateNodeHeight(node: Pick<Node, "type" | "data">): number {
  const data = node.data as Record<string, unknown>;
  const text =
    countLines(data.label, 24) * 20 +
    countLines(data.description, 29) * 17 +
    countLines(data.note, 29) * 17;
  const hasBadge = Boolean(data.isCraft || data.isTimeGate);

  return (
    36 +
    text +
    (node.type === "ending" ? 130 : 0) +
    (node.type === "decision" ? 34 : 0) +
    (hasBadge ? 26 : 0) +
    (data.cost ? 22 : 0) +
    (data.isIrreversible ? 26 : 0)
  );
}

// Column x positions. Endings run left to right in the same order as the chart.
const COLUMN = {
  survivorSide: 0,
  survivor: 260,
  warning: 520,
  savior: 780,
  minorEvidence: 1040,
  debtor: 1300,
  fallenCaseBack: 1560,
  fallen: 1690,
  fallenNoCaseBack: 1820,
  keepCase: 520,
  start: 650,
  giveCase: 780,
  workTogether: 1300,
} as const;

function layoutStorylineNodes(nodes: StorylineNodeInput[]): StorylineNode[] {
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const positions = new Map<string, { x: number; y: number }>();

  /** Stacks cards downwards from `y` and returns where the next card would go. */
  const stack = (x: number, y: number, ids: string[]) => {
    let nextY = y;
    for (const id of ids) {
      const node = nodesById.get(id);
      if (!node) throw new Error(`Unknown storyline node: ${id}`);
      positions.set(id, { x, y: nextY });
      nextY += estimateNodeHeight(node) + NODE_GAP;
    }
    return nextY;
  };
  const yOf = (id: string) => positions.get(id)?.y ?? 0;

  // Shared opening
  const caseY = stack(COLUMN.start, 0, ["title", "recover"]);
  stack(COLUMN.keepCase, caseY, ["keep-self", "ticket-keep"]);
  const armoredY = stack(COLUMN.giveCase, caseY, [
    "give-prapor-0",
    "ticket-give",
    "prapor-comp",
    "lk-access",
    "talk-lk-0",
    "yellow-flare",
    "kill-15",
    "lk-case",
  ]);
  const kermanY = stack(COLUMN.start, armoredY, [
    "armored-hands",
    "open-case",
    "tg-48",
    "case-open",
  ]);

  // Survivor
  const paymentY = stack(COLUMN.survivor, kermanY, [
    "dont-work",
    "sl-shore",
    "sl-easy",
    "sl-key-fail",
  ]);
  stack(COLUMN.survivorSide, paymentY, ["sl-300"]);
  stack(COLUMN.survivor, paymentY, [
    "sl-500",
    "sl-tg",
    "sl-5",
    "sl-flash",
    "sl-kill-50",
    "sl-kill-4",
    "sl-48",
    "sl-note",
    "end-setup-survivor",
    "fail-survivor",
    "survivor-ending",
  ]);
  stack(COLUMN.survivorSide, yOf("sl-48"), ["i-am-speed", "kappa-late"]);
  stack(COLUMN.warning, yOf("sl-shore"), ["warn-btr"]);

  // Work together with Kerman, then the three endings behind it
  const branchY = stack(COLUMN.workTogether, kermanY, [
    "work-together",
    "wt-search",
    "wt-keycard",
    "tg-24",
    "wt-pay-mech",
    "wt-elekt",
    "wt-activate",
    "tg-50",
    "wt-shore",
  ]);
  stack(COLUMN.savior, branchY, [
    "hk-savior",
    "audio-note",
    "complete-all",
    "intel-3-savior",
    "tg-48b",
    "trusted",
    "fence-4",
    "kill-5-no-scav",
    "btr-04",
    "solar-savior",
    "build-72-savior",
    "final-craft-savior",
    "end-setup-savior",
    "fail-savior",
    "savior-ending",
  ]);
  stack(COLUMN.debtor, branchY, [
    "hk-debtor",
    "intel-3-debtor",
    "hand-2-major",
    "u-turn",
    "lk-access-debtor",
    "talk-lk",
    "topo",
    "tg-24b",
    "hash-drive",
    "kill-30",
    "amulet",
    "place",
    "lk-key",
    "end-setup-debtor",
    "fail-debtor",
    "debtor-ending",
  ]);
  stack(COLUMN.minorEvidence, yOf("audio-note"), [
    "minor-36",
    "little-triumphs",
  ]);

  const caseBackY = stack(COLUMN.fallen, branchY, [
    "nk-fallen",
    "enough",
    "talk-prapor",
  ]);
  stack(COLUMN.fallenCaseBack, caseBackY, ["case-back"]);
  const cargoY = stack(COLUMN.fallenNoCaseBack, caseBackY, [
    "no-case-back",
    "repair-40",
    "secure-cont",
    "military-50",
  ]);
  stack(COLUMN.fallen, cargoY, [
    "bio-case",
    "usd-1m",
    "will-blow",
    "tg-48c",
    "hash-usb",
    "solar-fallen",
    "build-72-fallen",
    "final-craft-fallen",
    "end-setup-fallen",
    "fail-fallen",
    "fallen-ending",
  ]);

  return nodes.map((node) => {
    const position = positions.get(node.id);
    if (!position) throw new Error(`Storyline node has no position: ${node.id}`);
    return { ...node, position };
  });
}

// ============================================================================
// NODES - from @Callsign_Smokey's "Story Endings Flowchart" (see STORYLINE_CHART)
// The chart has no timers: waits and extra details come from the EFT Wiki page
// for The Ticket, craft and build times from tarkov.dev and the wiki's item
// pages. All of them were last checked on 31 Dec 2026.
// ============================================================================

export const initialNodes: StorylineNode[] = layoutStorylineNodes([
  // ==================== TITLE / VERSION ====================
  {
    id: "title",
    type: "story",
    data: {
      label: 'Finish the "Falling Skies" chapter',
      description: "Leads into The Ticket",
    },
  },

  // ==================== TOP: ARMORED CASE ====================
  {
    id: "recover",
    type: "story",
    data: {
      label: "Recover Armored Case from the crashed plane",
      description: "on Woods",
    },
  },

  // Initial case decision
  {
    id: "keep-self",
    type: "decision",
    data: {
      label: "Keep Case for yourself",
      description: "Point of no return",
      isIrreversible: true,
      caseChoice: "keep",
    },
  },
  {
    id: "give-prapor-0",
    type: "decision",
    data: {
      label: "Hand over Case to Prapor",
      description: "Point of no return",
      isIrreversible: true,
      caseChoice: "give",
    },
  },
  {
    id: "ticket-keep",
    type: "story",
    data: {
      label: 'Chapter "The Ticket" starts',
      description: "Needs Intelligence Center Level 1, then wait for Kerman to reach out",
      isTimeGate: true,
      timeGateHours: 2,
      timeGateHoursMax: 6,
      caseChoice: "keep",
    },
  },
  {
    id: "ticket-give",
    type: "story",
    data: {
      label: 'Chapter "The Ticket" starts',
      description: "Needs Intelligence Center Level 1, then wait for Kerman to reach out",
      isTimeGate: true,
      timeGateHours: 2,
      timeGateHoursMax: 6,
      caseChoice: "give",
    },
  },

  // Prapor path to get case back
  {
    id: "prapor-comp",
    type: "story",
    data: {
      label: "Find compromising material on Prapor",
      mainTask: "Find material on Prapor on Lighthouse",
      description: "on Lighthouse",
    },
  },
  {
    id: "lk-access",
    type: "craft",
    data: {
      label: "Gain Lightkeeper Access",
      mainTask: "Unlock Lightkeeper",
      isLightkeeperUnlock: true,
      description:
        "Whole To the Light questline, ending with a transmitter craft",
      isCraft: true,
      craftHours: 2,
    },
  },
  {
    id: "talk-lk-0",
    type: "story",
    data: {
      label: "Talk to Lightkeeper",
      description: "(Pay him 3x Terragroup Blue Folder)",
    },
  },
  {
    id: "yellow-flare",
    type: "story",
    data: {
      label: "Fire Yellow Flare in front of Ultra Mall",
      description: "(Interchange)",
    },
  },
  {
    id: "kill-15",
    type: "story",
    data: {
      label: "Kill 15 Targets without dying",
      mainTask: "Kill 15 targets in one Interchange raid",
      description: "(one raid on Interchange)",
    },
  },
  {
    id: "lk-case",
    type: "story",
    data: {
      label: "Collect Case from Lightkeeper",
      description: "(goes into Special Slot)",
    },
  },

  // Convergence: Armored Case in hands
  {
    id: "armored-hands",
    type: "story",
    data: {
      label: "Armored Case in your Hands",
      description: "Both paths converge here",
    },
  },
  {
    id: "open-case",
    type: "story",
    data: {
      label: "Open the Case",
      description: "Needs Mechanic Loyalty Level 2 and the Signal Jammer from Labs",
    },
  },
  {
    id: "tg-48",
    type: "craft",
    data: {
      label: "Craft at Workbench",
      description: "Craft to open the case",
      isCraft: true,
      craftHours: 25,
    },
  },
  {
    id: "case-open",
    type: "story",
    data: {
      label: "Case is open",
      description: "Ready to proceed",
    },
  },

  // ==================== SPLIT: Work with Kerman ====================
  {
    id: "dont-work",
    type: "decision",
    data: {
      label: "Don't work with Kerman",
      description: "Point of no return - Survivor path",
      isIrreversible: true,
    },
  },
  {
    id: "work-together",
    type: "decision",
    data: {
      label: "Work together with Kerman",
      description: "Point of no return - Multiple endings available",
      isIrreversible: true,
    },
  },

  // ==================== SURVIVOR PATH (Don't work with Kerman) ====================
  {
    id: "sl-shore",
    type: "story",
    data: {
      label: "Head to Shoreline Port Entrance",
      description: "(Intercom) swipe Keycard",
    },
  },
  {
    id: "sl-key-fail",
    type: "story",
    data: {
      label: "Keycard didn't work",
      description: "Ask Prapor for help",
    },
  },

  // Cost decision (parallel branches)
  {
    id: "sl-300",
    type: "story",
    data: {
      label: "Prapor wants 300 Million Roubles",
      description: "since you gave him the Case",
      cost: 300000000,
      currency: "roubles",
      caseChoice: "give",
    },
  },
  {
    id: "sl-500",
    type: "story",
    data: {
      label: "Prapor wants 500 Million Roubles",
      description: "since you kept the Case",
      cost: 500000000,
      currency: "roubles",
      caseChoice: "keep",
    },
  },

  // Main linear task chain for 500M path
  {
    id: "sl-tg",
    type: "story",
    data: {
      label: "Find 4 Terragroup report folders",
      mainTask: "Find 4 TerraGroup folders on Labs",
      description: "on Labs",
      note: "72 hour limit from here to the 4 PMC kills",
    },
  },
  {
    id: "sl-5",
    type: "craft",
    data: {
      label: "Craft at Intel Centre",
      description: "Process the data",
      isCraft: true,
      craftHours: 6,
    },
  },
  {
    id: "sl-flash",
    type: "story",
    data: {
      label: "Give Prapor the Flash Drive with Data",
      description: "Hand over the processed intel",
    },
  },
  {
    id: "sl-kill-50",
    type: "story",
    data: {
      label: "Kill any 50 targets",
      mainTask: "Kill 50 targets on Streets",
      description: "on Streets of Tarkov",
    },
  },
  {
    id: "sl-kill-4",
    type: "story",
    data: {
      label: "Kill 4 PMCs",
      mainTask: "Kill 4 PMCs in one raid and survive",
      description: "(single raid and survive)",
    },
  },
  {
    id: "i-am-speed",
    type: "achievement",
    data: {
      label: "I am Speed",
      description: "Achievement if done within 72 hours",
      isSideNote: true,
    },
  },
  {
    id: "kappa-late",
    type: "story",
    data: {
      label: "Hand in your Kappa Secure Container",
      description: "Only if you miss the 72 hour limit",
      isIrreversible: true,
      isSideNote: true,
    },
  },
  {
    id: "sl-48",
    type: "story",
    data: {
      label: "Report to Prapor",
      description: "Once all of his tasks are done",
    },
  },

  // Convergence point for both cost paths
  {
    id: "sl-note",
    type: "story",
    data: {
      label: "Prapor hands you a Note",
      description: "for the Soldiers at the Terminal",
    },
  },
  {
    id: "sl-easy",
    type: "achievement",
    data: {
      label: "Easy Way",
      description: "Achievement unlocked",
    },
  },

  // Survivor ending sequence
  {
    id: "end-setup-survivor",
    type: "story",
    data: {
      label: "Head to Shoreline (21:00 to 06:00)",
      description:
        "Intercom at Tower, use the call button with Prapor's Note. Approach Terminal (no weapon in hand). Start escape attempt",
      note: "Final extraction sequence",
    },
  },
  {
    id: "fail-survivor",
    type: "story",
    data: {
      isContingency: true,
      label: "If attempt fails:",
      description: "Buy a new Note for 6,256,000 roubles at Prapor (2 per reset)",
      cost: 6256000,
      currency: "roubles",
    },
  },
  {
    id: "survivor-ending",
    type: "ending",
    data: {
      label: "Survivor Ending",
      description: "You escaped Tarkov as a Survivor",
      endingType: "survivor",
    },
  },

  // ==================== WORK TOGETHER PATH ====================
  {
    id: "wt-search",
    type: "story",
    data: {
      label: "Search for Masterkeycard and RFID Device",
      mainTask: "Find the master keycard on Labs",
      description: "on Labs, needs a Black keycard with 2 uses",
    },
  },
  {
    id: "wt-keycard",
    type: "story",
    data: {
      label: "Keycard acquired, device not:",
      description: "Survive 30 minutes on Labs in total, then talk to Mechanic",
    },
  },
  {
    id: "tg-24",
    type: "craft",
    data: {
      label: "Wait for Mechanic",
      description: "Before he can help",
      isTimeGate: true,
      timeGateHours: 6,
      timeGateHoursMax: 12,
    },
  },
  {
    id: "wt-pay-mech",
    type: "story",
    data: {
      label: "Pay Mechanic 40 Bitcoins",
      description: "Payment for RFID device info",
      cost: 40,
      currency: "btc",
    },
  },
  {
    id: "wt-elekt",
    type: "story",
    data: {
      label: "Go with Mechanic's keys to Elektronik apartment",
      description: "and get RFID Device",
    },
  },
  {
    id: "wt-activate",
    type: "story",
    data: {
      label: "Activate RFID Card from Armored Case",
      description: "Prepare the card",
    },
  },
  {
    id: "tg-50",
    type: "craft",
    data: {
      label: "Craft at Intel Centre",
      description: "Process the RFID card",
      isCraft: true,
      craftHours: 23.5,
    },
  },
  {
    id: "wt-shore",
    type: "story",
    data: {
      label: "Head to Shoreline",
      description: "Port Entrance (Intercom) swipe Keycard",
    },
  },

  // ==================== POST-SWIPE: 3 branches ====================
  {
    id: "hk-savior",
    type: "decision",
    data: {
      label: "Help Kerman find Evidence on Terragroup",
      description: "Point of no return - Savior path",
      isIrreversible: true,
    },
  },
  {
    id: "nk-fallen",
    type: "decision",
    data: {
      label: "Do not help Kerman find Evidence on Terragroup",
      description: "Point of no return - Fallen path",
      isIrreversible: true,
    },
  },
  {
    id: "hk-debtor",
    type: "decision",
    data: {
      label: "Help Kerman find Evidence on Terragroup",
      description: "Point of no return - Debtor path (partial help)",
      isIrreversible: true,
    },
  },

  // ==================== SAVIOR PATH ====================
  {
    id: "audio-note",
    type: "story",
    data: {
      label: "Listen to every audiotape and read every note",
      description: "You find them across all chapters",
    },
  },
  {
    id: "complete-all",
    type: "story",
    data: {
      label: "Hand in 8 Major Evidence",
      mainTask: "Get 8 Major Evidence from the other chapters",
      description: "You need 8 of the 9 that exist, nearly all from other chapters",
      isIrreversible: true,
    },
  },
  {
    id: "intel-3-savior",
    type: "craft",
    data: {
      label: "Build Intelligence Center Level 3",
      description: "Hideout requirement (mandatory)",
      isCraft: true,
      isHideoutBuild: true,
      craftHours: 24,
    },
  },
  {
    id: "minor-36",
    type: "story",
    data: {
      label: "Hand in all 36 minor Evidence",
      description: "Optional, before you confirm the major Evidence with Kerman",
      isSideNote: true,
    },
  },
  {
    id: "little-triumphs",
    type: "achievement",
    data: {
      label: "Little Triumphs",
      description: "Optional achievement",
      isSideNote: true,
    },
  },
  {
    id: "tg-48b",
    type: "craft",
    data: {
      label: "Wait for Kerman's contact",
      description: "Before Fence reaches out",
      isTimeGate: true,
      timeGateHours: 12,
      timeGateHoursMax: 24,
    },
  },
  {
    id: "trusted",
    type: "story",
    data: {
      label: "Kerman's trusted contact reaches out (Fence)",
      description: "New contact established",
    },
  },
  {
    id: "fence-4",
    type: "story",
    data: {
      label: "Get 4.0 Fence reputation",
      mainTask: "Reach 4.0 Fence reputation",
      description: "Required reputation level",
    },
  },

  {
    id: "kill-5-no-scav",
    type: "story",
    data: {
      label: "Kill 5 PMCs in a raid without killing scavs",
      mainTask: "Kill 5 PMCs in a raid without killing scavs, on 2 maps",
      description: "Once on Shoreline and once on Interchange. Stay above 4.0 Fence",
    },
  },
  {
    id: "btr-04",
    type: "story",
    data: {
      label: "Raise BTR driver reputation to 0.4",
      mainTask: "Reach 0.4 BTR driver reputation",
      description: "Complete The Price of Independence, not Choose Your Friends Wisely",
    },
  },
  {
    id: "warn-btr",
    type: "story",
    data: {
      label: "Kerman stops helping you",
      description: "If you side with Skier and fail the BTR reputation, or miss any Major Evidence, you must take the Survivor path",
      isSideNote: true,
    },
  },
  {
    id: "solar-savior",
    type: "story",
    data: {
      label: "Build Solar Power",
      description: "Hideout requirement (mandatory)",
    },
  },
  {
    id: "build-72-savior",
    type: "craft",
    data: {
      label: "Solar Power build time",
      description: "You can start it long before this step",
      isCraft: true,
      isHideoutBuild: true,
      craftHours: 72,
    },
  },
  {
    id: "final-craft-savior",
    type: "craft",
    data: {
      label: "Final craft for the Keycard",
      description: "Prepare escape keycard",
      isCraft: true,
      craftHours: 5.5,
    },
  },

  // Savior ending sequence
  {
    id: "end-setup-savior",
    type: "story",
    data: {
      label: "Head to Shoreline (21:00 to 06:00)",
      description:
        "Bring the Alpha-1 container from Kerman. Intercom at Tower, swipe Keycard. Approach Terminal (no weapon in hand). Start escape attempt",
      note: "Final extraction sequence",
    },
  },
  {
    id: "fail-savior",
    type: "story",
    data: {
      isContingency: true,
      label: "If attempt fails:",
      description: "Craft the Keycard again (5h 30m), needs a new Blank RFID Card",
      isCraft: true,
      craftHours: 5.5,
    },
  },
  {
    id: "savior-ending",
    type: "ending",
    data: {
      label: "Savior Ending",
      description: "You escaped Tarkov as a Savior",
      endingType: "savior",
    },
  },

  // ==================== FALLEN PATH ====================
  {
    id: "enough",
    type: "achievement",
    data: {
      label: "Enough of your Games!",
      description: "Achievement unlocked",
    },
  },
  {
    id: "talk-prapor",
    type: "story",
    data: {
      label: "Talk to Prapor",
      description: "Discuss next steps",
    },
  },

  // Conditional branches based on earlier case decision
  {
    id: "case-back",
    type: "story",
    data: {
      label: "If you handed the case to Prapor earlier",
      description: "and got it back from Lightkeeper",
      note: "Shorter path",
      caseChoice: "give",
    },
  },
  {
    id: "no-case-back",
    type: "story",
    data: {
      label: "If you did not hand the case to Prapor earlier",
      description: "Longer path required",
      caseChoice: "keep",
    },
  },

  // No case back path requirements
  {
    id: "repair-40",
    type: "story",
    data: {
      label: "Hand over 40 Repair Kits",
      mainTask: "Hand in 40 full repair kits",
      description: "(100% durability, non-FIR)",
    },
  },
  {
    id: "secure-cont",
    type: "story",
    data: {
      label: "Hand over a Secure Container",
      mainTask: "Give up a Kappa, Theta or Epsilon container",
      description: "Kappa, Theta or Epsilon",
    },
  },
  {
    id: "military-50",
    type: "story",
    data: {
      label: "Hand over 50 Military Components",
      mainTask: "Hand in 50 military electronics",
      description: "(Virtex/COFDM/etc, non-FIR)",
    },
  },

  // Convergence for Fallen path
  {
    id: "bio-case",
    type: "story",
    data: {
      label: 'Get the "Case with dangerous Cargo"',
      mainTask: "Get the dangerous cargo case on Reserve",
      description: "In room RB-PKPTS on Reserve. Hand it over to Prapor",
    },
  },
  {
    id: "usd-1m",
    type: "story",
    data: {
      label: "Hand over 1 Million USD",
      description: "Payment to Prapor",
      cost: 1000000,
      currency: "usd",
    },
  },
  {
    id: "will-blow",
    type: "achievement",
    data: {
      label: "Will it Blow?",
      description: "Achievement unlocked",
    },
  },
  {
    id: "tg-48c",
    type: "craft",
    data: {
      label: "Wait for Prapor",
      description: "Before he hands you the USB stick",
      isTimeGate: true,
      timeGateHours: 18,
      timeGateHoursMax: 24,
    },
  },
  {
    id: "hash-usb",
    type: "story",
    data: {
      label: "Prapor gives you a USB stick with his Hash Code",
      description: "Key item received",
    },
  },
  {
    id: "solar-fallen",
    type: "story",
    data: {
      label: "Build Solar Power",
      description: "Hideout requirement (mandatory)",
    },
  },
  {
    id: "build-72-fallen",
    type: "craft",
    data: {
      label: "Solar Power build time",
      description: "You can start it long before this step",
      isCraft: true,
      isHideoutBuild: true,
      craftHours: 72,
    },
  },
  {
    id: "final-craft-fallen",
    type: "craft",
    data: {
      label: "Final craft for the Keycard",
      description: "Prepare escape keycard",
      isCraft: true,
      craftHours: 5.5,
    },
  },

  // Fallen ending sequence
  {
    id: "end-setup-fallen",
    type: "story",
    data: {
      label: "Head to Shoreline (21:00 to 06:00)",
      description:
        "Intercom at Tower, swipe Keycard. Approach Terminal (no weapon in hand). Start escape attempt",
      note: "Final extraction sequence",
    },
  },
  {
    id: "fail-fallen",
    type: "story",
    data: {
      isContingency: true,
      label: "If attempt fails:",
      description: "Craft the Keycard again (5h 30m), needs a new Blank RFID Card",
      isCraft: true,
      craftHours: 5.5,
    },
  },
  {
    id: "fallen-ending",
    type: "ending",
    data: {
      label: "Fallen Ending",
      description: "You escaped Tarkov, but at what cost?",
      endingType: "fallen",
    },
  },

  // ==================== DEBTOR PATH ====================
  {
    id: "intel-3-debtor",
    type: "craft",
    data: {
      label: "Build Intelligence Center Level 3",
      description: "Hideout requirement (mandatory)",
      isCraft: true,
      isHideoutBuild: true,
      craftHours: 24,
    },
  },
  {
    id: "hand-2-major",
    type: "story",
    data: {
      label: "Hand 2 Major Evidence in to Kerman",
      mainTask: "Get 2 Major Evidence",
      description: "then stop working with him",
      isIrreversible: true,
    },
  },
  {
    id: "u-turn",
    type: "achievement",
    data: {
      label: "U Turn",
      description: "Achievement unlocked",
    },
  },
  {
    // Refusing Kerman unlocks the last quest of the To the Light questline.
    // Players who gave the case away have already finished it by now.
    id: "lk-access-debtor",
    type: "craft",
    data: {
      label: "Gain Lightkeeper Access",
      mainTask: "Finish Getting Acquainted to reach Lightkeeper",
      isLightkeeperUnlock: true,
      description:
        "Refusing Kerman unlocks To the Light - Getting Acquainted. It ends with a transmitter craft",
      isCraft: true,
      craftHours: 2,
      caseChoice: "keep",
    },
  },
  {
    id: "talk-lk",
    type: "story",
    data: {
      label: "Talk to Lightkeeper",
      description: "Switch allegiance",
    },
  },
  {
    id: "topo",
    type: "story",
    data: {
      label: "Find topographic reconnaissance (5 total)",
      mainTask: "Find 5 sets of maps on 5 locations",
      description: "Lighthouse, Woods, Customs, Ground Zero and Factory",
    },
  },
  {
    id: "tg-24b",
    type: "craft",
    data: {
      label: "Craft at Intel Centre",
      description: "Process the maps",
      isCraft: true,
      craftHours: 6,
    },
  },
  {
    id: "hash-drive",
    type: "story",
    data: {
      label: "Bring a special flash drive with material",
      description: "to Lightkeeper",
    },
  },
  {
    id: "kill-30",
    type: "story",
    data: {
      label: "Kill 30 PMCs on Woods",
      mainTask: "Kill 30 PMCs on Woods and hand in 100 dogtags",
      description: "and hand over 100 PMC dogtags",
    },
  },
  {
    id: "amulet",
    type: "story",
    data: {
      label: "Find Cultist Amulet in each Marked Room",
      mainTask: "Get 6 amulets from marked rooms",
      description: "6 in total: Customs (1), Streets (2), Reserve (3)",
    },
  },
  {
    id: "place",
    type: "story",
    data: {
      label: "Place all amulets at the Lighthouse Island Stash Key",
      description: "on Lightkeeper Island",
    },
  },
  {
    id: "lk-key",
    type: "story",
    data: {
      label: "Lightkeeper hands you a Keycard for Terminal",
      description: "Given immediately after planting the amulets",
    },
  },

  // Debtor ending sequence
  {
    id: "end-setup-debtor",
    type: "story",
    data: {
      label: "Head to Shoreline (21:00 to 06:00)",
      description:
        "Intercom at Tower, swipe Keycard. Approach Terminal (no weapon in hand). Start escape attempt",
      note: "Final extraction sequence",
    },
  },
  {
    id: "fail-debtor",
    type: "story",
    data: {
      isContingency: true,
      label: "If attempt fails:",
      description: "Barter a new keycard from Lightkeeper for 1 Blue Folder",
    },
  },
  {
    id: "debtor-ending",
    type: "ending",
    data: {
      label: "Debtor Ending",
      description: "You escaped Tarkov through Lightkeeper's debt",
      endingType: "debtor",
    },
  },
]);

// ============================================================================
// EDGES
// ============================================================================

const EDGE_COLOR = {
  shared: "#94a3b8",
  keepCase: "#3b82f6",
  giveCase: "#f97316",
  survivor: "#22c55e",
  savior: "#f59e0b",
  debtor: "#a78bfa",
  fallen: "#ef4444",
  optional: "#ec4899",
} as const;

/** Connects each node to the next one in the list. */
function chain(color: string, ids: string[], dashed = false): Edge[] {
  return ids.slice(1).map((target, index) => ({
    id: `e-${ids[index]}-${target}`,
    source: ids[index],
    target,
    style: {
      stroke: color,
      ...(dashed ? { strokeDasharray: "5,5" } : {}),
    },
  }));
}

export const initialEdges: Edge[] = [
  // Opening: keep the case, or give it away and win it back
  ...chain(EDGE_COLOR.shared, ["title", "recover"]),
  ...chain(EDGE_COLOR.keepCase, [
    "recover",
    "keep-self",
    "ticket-keep",
    "armored-hands",
  ]),
  ...chain(EDGE_COLOR.giveCase, [
    "recover",
    "give-prapor-0",
    "ticket-give",
    "prapor-comp",
    "lk-access",
    "talk-lk-0",
    "yellow-flare",
    "kill-15",
    "lk-case",
    "armored-hands",
  ]),
  ...chain(EDGE_COLOR.shared, [
    "armored-hands",
    "open-case",
    "tg-48",
    "case-open",
  ]),

  // Survivor
  ...chain(EDGE_COLOR.survivor, [
    "case-open",
    "dont-work",
    "sl-shore",
    "sl-easy",
    "sl-key-fail",
    "sl-500",
    "sl-tg",
    "sl-5",
    "sl-flash",
    "sl-kill-50",
    "sl-kill-4",
    "sl-48",
    "sl-note",
    "end-setup-survivor",
    "fail-survivor",
    "survivor-ending",
  ]),
  ...chain(EDGE_COLOR.survivor, ["sl-key-fail", "sl-300", "sl-note"]),
  ...chain(EDGE_COLOR.optional, ["sl-kill-4", "i-am-speed"], true),
  ...chain(EDGE_COLOR.fallen, ["sl-kill-4", "kappa-late"], true),

  // Work together with Kerman
  ...chain(EDGE_COLOR.shared, [
    "case-open",
    "work-together",
    "wt-search",
    "wt-keycard",
    "tg-24",
    "wt-pay-mech",
    "wt-elekt",
    "wt-activate",
    "tg-50",
    "wt-shore",
  ]),

  // Savior
  ...chain(EDGE_COLOR.savior, [
    "wt-shore",
    "hk-savior",
    "audio-note",
    "complete-all",
    "intel-3-savior",
    "tg-48b",
    "trusted",
    "fence-4",
    "kill-5-no-scav",
    "btr-04",
    "solar-savior",
    "build-72-savior",
    "final-craft-savior",
    "end-setup-savior",
    "fail-savior",
    "savior-ending",
  ]),
  ...chain(EDGE_COLOR.optional, ["hk-savior", "minor-36"], true),
  ...chain(EDGE_COLOR.optional, ["hk-debtor", "minor-36"], true),
  ...chain(EDGE_COLOR.optional, ["minor-36", "little-triumphs"], true),

  // Failing Savior drops you onto the Survivor path
  ...chain(EDGE_COLOR.fallen, ["complete-all", "warn-btr"], true),
  ...chain(EDGE_COLOR.fallen, ["btr-04", "warn-btr"], true),
  ...chain(EDGE_COLOR.fallen, ["warn-btr", "sl-key-fail"], true),

  // Debtor
  ...chain(EDGE_COLOR.debtor, [
    "wt-shore",
    "hk-debtor",
    "intel-3-debtor",
    "hand-2-major",
    "u-turn",
    "lk-access-debtor",
    "talk-lk",
    "topo",
    "tg-24b",
    "hash-drive",
    "kill-30",
    "amulet",
    "place",
    "lk-key",
    "end-setup-debtor",
    "fail-debtor",
    "debtor-ending",
  ]),
  // Lightkeeper is already unlocked if you had to win the case back
  ...chain(EDGE_COLOR.debtor, ["u-turn", "talk-lk"]).map((edge) => ({
    ...edge,
    data: { caseChoice: "give" },
  })),

  // Fallen
  ...chain(EDGE_COLOR.fallen, [
    "wt-shore",
    "nk-fallen",
    "enough",
    "talk-prapor",
    "no-case-back",
    "repair-40",
    "secure-cont",
    "military-50",
    "bio-case",
    "usd-1m",
    "will-blow",
    "tg-48c",
    "hash-usb",
    "solar-fallen",
    "build-72-fallen",
    "final-craft-fallen",
    "end-setup-fallen",
    "fail-fallen",
    "fallen-ending",
  ]),
  ...chain(EDGE_COLOR.fallen, ["talk-prapor", "case-back", "bio-case"]),
];

// ============================================================================
// ROUTES
// ============================================================================

export interface StorylineRoute {
  nodes: StorylineNode[];
  caseChoice: CaseChoice;
}

/**
 * Shortest path from the start to a node, for one answer to "keep the case or
 * give it to Prapor?". Steps that belong to the other answer are never used.
 */
function findPath(targetId: string, caseChoice: CaseChoice): StorylineNode[] {
  const allowed = new Map(
    initialNodes
      .filter(
        ({ data }) => !data.caseChoice || data.caseChoice === caseChoice
      )
      .map((node) => [node.id, node])
  );
  const queue: string[][] = [["title"]];
  const visited = new Set(["title"]);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const current = path[path.length - 1];
    if (current === targetId) return path.map((id) => allowed.get(id)!);

    for (const edge of initialEdges) {
      if (edge.source !== current) continue;
      if (edge.data?.caseChoice && edge.data.caseChoice !== caseChoice) continue;
      if (visited.has(edge.target) || !allowed.has(edge.target)) continue;
      visited.add(edge.target);
      queue.push([...path, edge.target]);
    }
  }

  return [];
}

/**
 * Route to a node. Falls back to the other case choice when the node only
 * exists on that side, so check the returned `caseChoice`.
 */
export function getRoute(
  targetId: string,
  preferredChoice: CaseChoice = "keep"
): StorylineRoute | null {
  const otherChoice = preferredChoice === "keep" ? "give" : "keep";

  for (const caseChoice of [preferredChoice, otherChoice] as const) {
    const nodes = findPath(targetId, caseChoice);
    if (nodes.length > 0) return { nodes, caseChoice };
  }

  return null;
}

/** Optional steps, achievements and warnings that branch off a route. */
export function getRouteSideNotes(route: StorylineRoute): StorylineNode[] {
  const reachedIds = new Set(route.nodes.map((node) => node.id));

  return initialNodes.filter((node) => {
    if (!node.data.isSideNote || reachedIds.has(node.id)) return false;
    const isReached = initialEdges.some(
      (edge) => edge.target === node.id && reachedIds.has(edge.source)
    );
    if (isReached) reachedIds.add(node.id);
    return isReached;
  });
}

/** Steps you actually do, leaving out "if the attempt fails" advice. */
export function getRouteSteps(route: StorylineRoute): StorylineNode[] {
  return route.nodes.filter((node) => !node.data.isContingency);
}

/**
 * The step to do next: the first one after the furthest completed step, so
 * players joining mid-story don't have to tick off everything before it.
 */
export function getNextStepId(
  route: StorylineRoute,
  completedNodes: Set<string>
): string | null {
  const steps = getRouteSteps(route);
  const furthest = steps.map((s) => completedNodes.has(s.id)).lastIndexOf(true);
  const next =
    steps[furthest + 1] ?? steps.find((step) => !completedNodes.has(step.id));

  return next?.id ?? null;
}

/**
 * Calculate path breakdown with costs, crafts, and time gates
 */
export function getPathBreakdown(pathNodes: Node[]): PathBreakdown {
  let totalCostRoubles = 0;
  let totalCostBTC = 0;
  let totalCostUSD = 0;
  let totalCraftHours = 0;
  let totalCraftHoursMax = 0;
  let totalTimeGateHours = 0;
  let totalTimeGateHoursMax = 0;

  const steps: PathStep[] = pathNodes.map((node) => {
    const data = node.data as Record<string, unknown>;
    // "If the attempt fails" costs are not part of the route's price
    const isContingency = Boolean(data.isContingency);
    const cost = (data.cost as number) || 0;
    const currency = data.currency as PathStep["currency"] | undefined;
    const isCraft = data.isCraft as boolean;
    const craftHours = (data.craftHours as number) || 0;
    const craftHoursMax = (data.craftHoursMax as number) || craftHours;
    const isTimeGate = data.isTimeGate as boolean;
    const timeGateHours = (data.timeGateHours as number) || 0;
    const timeGateHoursMax =
      (data.timeGateHoursMax as number) || timeGateHours;

    if (cost > 0 && !isContingency) {
      // Use explicit currency when specified, otherwise detect from note
      if (currency === "usd") {
        totalCostUSD += cost;
      } else if (currency === "btc") {
        totalCostBTC += cost;
      } else if (currency === "roubles") {
        totalCostRoubles += cost;
      } else {
        // Detect currency from note field for backward compatibility
        const note = (data.note as string) || "";
        if (note.includes("BTC") || note.includes("Bitcoin")) {
          totalCostBTC += cost;
        } else if (note.includes("USD") || note.includes("$")) {
          totalCostUSD += cost;
        } else if (note.includes("M ₽") || note.includes("₽")) {
          totalCostRoubles += cost;
        } else if (cost < 100) {
          // Legacy heuristic: small amounts are likely BTC
          totalCostBTC += cost;
        } else {
          // Default to roubles for large amounts
          totalCostRoubles += cost;
        }
      }
    }

    if (isCraft && craftHours && !isContingency) {
      totalCraftHours += craftHours;
      totalCraftHoursMax += craftHoursMax;
    }

    if (isTimeGate && timeGateHours && !isContingency) {
      totalTimeGateHours += timeGateHours;
      totalTimeGateHoursMax += timeGateHoursMax;
    }

    return {
      id: node.id,
      label: data.label as string,
      description: data.description as string | undefined,
      note: data.note as string | undefined,
      cost,
      currency,
      isCraft,
      craftHours,
      craftHoursMax,
      isTimeGate,
      timeGateHours,
      timeGateHoursMax,
      isContingency,
    };
  });

  return {
    steps,
    totalCostRoubles,
    totalCostBTC,
    totalCostUSD,
    totalCraftHours,
    totalCraftHoursMax:
      totalCraftHoursMax > totalCraftHours ? totalCraftHoursMax : undefined,
    totalTimeGateHours,
    totalTimeGateHoursMax:
      totalTimeGateHoursMax > totalTimeGateHours
        ? totalTimeGateHoursMax
        : undefined,
  };
}
