import {
  STORYLINE_QUESTS,
  type StorylineObjective,
  type StorylineQuest,
} from "@/data/storylineQuests";

export type LightkeeperPath = "batya" | "ticket" | "quests";

export interface LightkeeperStepChoice {
  id: string;
  label: string;
  note?: string;
  wikiUrl?: string;
}

export interface LightkeeperStep {
  id: string;
  label: string;
  taskIds?: string[];
  objectiveId?: string;
  mapNodeId?: string;
  choices?: LightkeeperStepChoice[];
  completionChoiceIds?: string[];
  isOptional?: boolean;
  chapter?: string;
  chapterDescription?: string;
  itemRequirement?: StorylineObjective["itemRequirement"];
  wikiUrl?: string;
}

export interface LightkeeperRouteProgress {
  id: LightkeeperPath;
  label: string;
  completed: number;
  total: number;
  isComplete: boolean;
  steps: Array<LightkeeperStep & { isComplete: boolean }>;
}

export interface LightkeeperQuest {
  id: string;
  name: string;
  trader: "Mechanic" | "Peacekeeper";
  /** Quests that must be complete before this one can be finished. */
  requires: string[];
  /** Shown when the loaded task data does not include the quest yet. */
  summary: string;
  wikiUrl: string;
}

export const LIGHTKEEPER_STAGE_TWO_TASKS: LightkeeperQuest[] = [
  {
    id: "6a880acc9216d0f5aa078305",
    name: "Trust but Verify",
    trader: "Mechanic",
    requires: [],
    summary:
      "Stash the hard drive with false data in the server room near the weapon testing area in The Lab, then leave through the Ventilation Shaft in the same raid.",
    wikiUrl:
      "https://escapefromtarkov.fandom.com/wiki/To_the_Light_-_Trust_but_Verify",
  },
  {
    id: "6a880f5d9438980c42076efe",
    name: "False Call",
    trader: "Mechanic",
    requires: ["6a880acc9216d0f5aa078305"],
    summary:
      "In one Customs raid between 21:00 and 06:00, eliminate 5 Scavs and 1 PMC, hide a Wi-Fi camera and fire a yellow flare at the Shoreline transit.",
    wikiUrl:
      "https://escapefromtarkov.fandom.com/wiki/To_the_Light_-_False_Call",
  },
  {
    id: "6a88270efbd24b6243010e6d",
    name: "Someone Called?",
    trader: "Mechanic",
    requires: ["6a880f5d9438980c42076efe"],
    summary:
      "Return to your Hideout.",
    wikiUrl:
      "https://escapefromtarkov.fandom.com/wiki/To_the_Light_-_Someone_Called%3F",
  },
  {
    id: "6a8814d20d25ca7b2908e13e",
    name: "Clip Their Wings",
    trader: "Mechanic",
    requires: ["6a88270efbd24b6243010e6d"],
    summary:
      "Place signal jammers on Woods: two on the map, one at the Customs transit and one at the Shoreline transit.",
    wikiUrl:
      "https://escapefromtarkov.fandom.com/wiki/To_the_Light_-_Clip_Their_Wings",
  },
  {
    id: "6a884d69d35a46046d0e808a",
    name: "Fallen Bird",
    trader: "Mechanic",
    requires: ["6a8814d20d25ca7b2908e13e"],
    summary:
      "Return to your Hideout.",
    wikiUrl:
      "https://escapefromtarkov.fandom.com/wiki/To_the_Light_-_Fallen_Bird",
  },
  {
    id: "6a8819620d25ca7b2908e14d",
    name: "Dangerous Ambitions",
    trader: "Mechanic",
    requires: ["6a884d69d35a46046d0e808a"],
    summary:
      "Hand over Lightkeeper's Amulet to Peacekeeper through Bite the Dust.",
    wikiUrl:
      "https://escapefromtarkov.fandom.com/wiki/To_the_Light_-_Dangerous_Ambitions",
  },
  {
    id: "6a881bcf20dba6e9d70597a3",
    name: "Bite the Dust",
    trader: "Peacekeeper",
    requires: ["6a884d69d35a46046d0e808a"],
    summary:
      "Peacekeeper's quest, open while Dangerous Ambitions is active. Handing over the amulet completes both.",
    wikiUrl:
      "https://escapefromtarkov.fandom.com/wiki/To_the_Light_-_Bite_the_Dust",
  },
  {
    id: "6a8820cb1f2b560baf0408a1",
    name: "A Time to Throw Stones",
    trader: "Mechanic",
    requires: ["6a8819620d25ca7b2908e14d"],
    summary:
      "Eliminate 2 PMCs in one raid on The Lab.",
    wikiUrl:
      "https://escapefromtarkov.fandom.com/wiki/To_the_Light_-_A_Time_to_Throw_Stones",
  },
  {
    id: "6a8852bc184783d23e047902",
    name: "A Time to Gather Stones",
    trader: "Mechanic",
    requires: ["6a8820cb1f2b560baf0408a1"],
    summary:
      "Hand over 2 found in raid PMC dogtags of level 30 or higher.",
    wikiUrl:
      "https://escapefromtarkov.fandom.com/wiki/To_the_Light_-_A_Time_to_Gather_Stones",
  },
  {
    id: "6a88255e8636c03a2d09ba37",
    name: "The Other Side",
    trader: "Mechanic",
    requires: ["6a8852bc184783d23e047902"],
    summary:
      "Stash Blue Folders in a marked room on Reserve, Streets of Tarkov and Customs.",
    wikiUrl:
      "https://escapefromtarkov.fandom.com/wiki/To_the_Light_-_The_Other_Side",
  },
  {
    id: "625d700cc48e6c62a440fab5",
    name: "Getting Acquainted",
    trader: "Mechanic",
    requires: ["6a88255e8636c03a2d09ba37"],
    summary:
      "Find the V3 flash drive on Lighthouse, reflash the transmitter at Intelligence Center level 2 (2 hour craft), hand it over, then visit the Lighthouse building.",
    wikiUrl:
      "https://escapefromtarkov.fandom.com/wiki/To_the_Light_-_Getting_Acquainted",
  },
];

export const GETTING_ACQUAINTED_ID = "625d700cc48e6c62a440fab5";
export const LIGHTKEEPER_REQUIRED_LEVEL = 27;
export const LIGHTKEEPER_LOYALTY_TRADERS = [
  "Therapist",
  "Skier",
  "Peacekeeper",
  "Mechanic",
  "Ragman",
  "Jaeger",
] as const;
/** Tour objective "Use the intercom to contact the port garrison". */
export const TOUR_TERMINAL_OBJECTIVE_ID = "68de73eb5084448b61a168df";

const batyaQuest = STORYLINE_QUESTS.find((quest) => quest.id === "batya");
const tourQuest = STORYLINE_QUESTS.find((quest) => quest.id === "tour");
const fallingSkiesQuest = STORYLINE_QUESTS.find(
  (quest) => quest.id === "falling-skies",
);

// The Storyline checklist now persists upstream Tarkov.dev objective IDs.
// Keep the curated Lightkeeper route labels and guide links, but bind each
// milestone to the corresponding live objective identifier.
const STORYLINE_API_OBJECTIVE_IDS: Record<string, string> = {
  "tour-main-1": "6895bc04162304804bdc056e",
  "tour-main-2": "68c81d6e82b7593afaa638e0",
  "tour-main-3": "68c6a8ea578cb34230742497",
  "tour-main-4": "6895c24ec097ed522295a05d",
  "tour-opt-1": "68ccffb395ec3bc6eddfc3e3",
  "tour-main-5": "68c15e129c0090b717977bd4",
  "tour-main-6": "69bd6bcb78ea678bd3d84907",
  "tour-main-7": "68cc123af7f4373ce2365213",
  "tour-main-8": "68c2c0907a45d1fc06b150a2",
  "tour-main-9": "69bd7ff06c31a244742b1775",
  "tour-opt-2": "68cd000e66cfbf075021bbb4",
  "tour-main-10": "6895c4a6b9a96237b73e15a1",
  "tour-main-11": "68c41dde2ddd4581cfc7531c",
  "falling-skies-main-2": "68f3e4d558b556716299f8de",
  "falling-skies-main-3": "68c01c6c954650cf2b48bbea",
  "falling-skies-opt-1": "68b83ecbe7204965a7265865",
  "falling-skies-main-5": "678f6eae2ed26c2110cb9909",
  "falling-skies-main-6": "678f6ec00199b227bbf61473",
  "falling-skies-main-7": "68bdb2dca55fc9decb4551a2",
  "falling-skies-main-8": "678fa00a09dd512f7d493bd0",
  "falling-skies-main-9": "678fa01c06932e11d6741b80",
  "falling-skies-main-10": "68d5be85d12284307b081760",
  "falling-skies-main-11": "678fa38cc5377951addd369f",
  "falling-skies-main-12": "678fa3bd675748f2b6d98c7e",
  "falling-skies-main-13": "678fa3a6a65842dba9d420f8",
  "falling-skies-main-14": "68bdb3b00deb8afba70216bf",
  "falling-skies-main-15": "69017129b491f9fe2c6d2d8f",
  "falling-skies-main-16": "679cde277d312130eefb88e7",
  "falling-skies-main-17": "68cc07e96a6359b02109da1a",
  "falling-skies-main-18": "679cdee4ce3a208fee0ad65a",
  "falling-skies-opt-2": "68fbbc8ea9ece72415bf5223",
  "falling-skies-main-19": "679cdee4ce3a208fee0ad65b",
  "falling-skies-main-20": "690177dcaaed5ef80cdcd1ef",
  "batya-main-1": "68dea804e88b45b0ecefa10d",
  "batya-main-2": "68d97067104f263eefaff823",
  "batya-main-3": "68cd75f985759834cdb8077e",
  "batya-main-4": "68dbe472fc1cbb19989a792e",
  "batya-main-5": "68cd76423e506353c08a0b71",
  "batya-main-6": "68f9eed31dbc7a9f81001a49",
  "batya-main-7": "68f9ef8a1dbc7a9f81001a94",
  "batya-main-8": "68f9ef8a1dbc7a9f81001a92",
  "batya-main-9": "68f9eed31dbc7a9f81001a43",
  "batya-main-10": "68f9ef8a1dbc7a9f81001a98",
  "batya-main-11": "68cd423a99a8769285aa4a30",
  "batya-main-12": "6915bb41efc107ce960110e5",
  "batya-main-13": "6915bb41efc107ce960110de",
  "batya-main-14": "6915bb41efc107ce960110e3",
  "batya-main-15": "6915bb52dff93d50490eaf58",
  "batya-main-16": "6915bb52dff93d50490eaf5b",
  "batya-main-17": "68cd71414bff4d23910fa1f7",
  "batya-main-18": "68dbcd695ac7893559edefe7",
  "batya-main-19": "68dbcd420aca9f0b68a4141a",
  "batya-main-20": "68f81b2cf92d7f60dac72678",
  "batya-main-21": "68cd75b551a1ee3476a9605c",
  "batya-main-22": "68d52f63e94e3689328fc3b0",
};

const getApiStorylineObjectiveId = (legacyId: string): string =>
  STORYLINE_API_OBJECTIVE_IDS[legacyId] ?? legacyId;

const BATYA_WIKI_URL =
  "https://escapefromtarkov.fandom.com/wiki/Batya";

export const LIGHTKEEPER_BATYA_START_LOCATIONS: LightkeeperStepChoice[] = [
  {
    id: "batya-start-customs",
    label:
      'Mattress below the "жопа" writing on the second floor of the Scav base on Customs',
  },
  {
    id: "batya-start-reserve",
    label: "Radome on top of the white queen radar station building on Reserve",
  },
  {
    id: "batya-start-shoreline",
    label: "Bunker north of the health resort on Shoreline",
  },
  {
    id: "batya-start-woods",
    label: "Mattresses on top of the big rock at the USEC camp on Woods",
  },
];

const BATYA_GUIDE_ANCHORS: Record<number, string> = {
  1: "Locate_the_traces_of_the_BEAR_special_squad",
  2: "Learn_more_about_the_Bogatyr_squad_from_the_traders",
  3: "Locate_the_Ryabina_outpost",
  4: "Find_more_information_about_the_Bogatyr_squad",
  5: "Locate_the_Carousel_outpost",
  6: "Locate_the_Carousel_outpost",
  7: "Find_more_information_about_the_Bogatyr_squad",
  8: "Locate_the_Carousel_outpost",
  9: "Locate_the_Gnezdo_outpost",
  10: "Locate_the_Gnezdo_outpost",
  11: "Locate_the_Gnezdo_outpost",
  12: "Search_the_Gnezdo_outpost",
  13: "Search_the_Gnezdo_outpost",
  14: "Locate_the_ambush_spot",
  15: "Search_the_Gnezdo_outpost",
  16: "Obtain_more_information_about_the_Bogatyr_squad",
  17: "Locate_the_ambush_spot",
  18: "Obtain_more_information_about_the_Bogatyr_squad",
  19: "Locate_the_ambush_spot",
  20: "Retrieve_more_information_about_the_ambush_from_Moreman's_phone",
  21: "Obtain_Intelligence_Center_level_3",
  22: "Contact_the_Bogatyr_squad",
};

const batyaObjectiveSteps: LightkeeperStep[] =
  batyaQuest?.objectives
    ?.filter(
      (objective) =>
        objective.type === "main" &&
        Number(objective.id.replace("batya-main-", "")) <= 22,
    )
    .map((objective) => ({
      id: getApiStorylineObjectiveId(objective.id),
      objectiveId: getApiStorylineObjectiveId(objective.id),
      label: objective.description,
      wikiUrl: `${BATYA_WIKI_URL}#${
        BATYA_GUIDE_ANCHORS[
          Number(objective.id.replace("batya-main-", ""))
        ] ?? "Objectives"
      }`,
    })) ?? [];

export const LIGHTKEEPER_BATYA_STEPS: LightkeeperStep[] = [
  ...batyaObjectiveSteps,
];

const TOUR_WIKI_URL = "https://escapefromtarkov.fandom.com/wiki/Tour";
const FALLING_SKIES_WIKI_URL =
  "https://escapefromtarkov.fandom.com/wiki/Falling_Skies";

function createStorylineStep(
  quest: StorylineQuest | undefined,
  objectiveId: string,
  wikiUrl: string,
  options: Partial<LightkeeperStep> = {},
): LightkeeperStep {
  const objective = quest?.objectives?.find(
    (candidate) => candidate.id === objectiveId,
  );
  return {
    id: getApiStorylineObjectiveId(objectiveId),
    objectiveId: getApiStorylineObjectiveId(objectiveId),
    label: options.label ?? objective?.description ?? objectiveId,
    itemRequirement: objective?.itemRequirement,
    wikiUrl,
    ...options,
  };
}

export const LIGHTKEEPER_TICKET_STEPS: LightkeeperStep[] = [
  createStorylineStep(tourQuest, "tour-main-1", `${TOUR_WIKI_URL}#Escape_Ground_Zero`, {
    chapter: "Tour",
    chapterDescription:
      "Progress through Tour until Mechanic can be asked about the downed plane.",
  }),
  createStorylineStep(
    tourQuest,
    "tour-main-2",
    `${TOUR_WIKI_URL}#Talk_to_Therapist`,
  ),
  createStorylineStep(
    tourQuest,
    "tour-main-3",
    `${TOUR_WIKI_URL}#Talk_to_Therapist`,
  ),
  createStorylineStep(
    tourQuest,
    "tour-main-4",
    `${TOUR_WIKI_URL}#Talk_to_Therapist`,
  ),
  createStorylineStep(
    tourQuest,
    "tour-opt-1",
    `${TOUR_WIKI_URL}#Talk_to_Therapist`,
    { isOptional: true },
  ),
  createStorylineStep(
    tourQuest,
    "tour-main-5",
    `${TOUR_WIKI_URL}#Ragman_-_Interchange`,
  ),
  createStorylineStep(
    tourQuest,
    "tour-main-6",
    `${TOUR_WIKI_URL}#Ragman_-_Interchange`,
  ),
  createStorylineStep(
    tourQuest,
    "tour-main-7",
    `${TOUR_WIKI_URL}#Ragman_-_Interchange`,
  ),
  createStorylineStep(
    tourQuest,
    "tour-main-8",
    `${TOUR_WIKI_URL}#Skier_-_Customs`,
  ),
  createStorylineStep(
    tourQuest,
    "tour-main-9",
    `${TOUR_WIKI_URL}#Skier_-_Customs`,
  ),
  createStorylineStep(
    tourQuest,
    "tour-opt-2",
    `${TOUR_WIKI_URL}#Skier_-_Customs`,
    { isOptional: true },
  ),
  createStorylineStep(
    tourQuest,
    "tour-main-10",
    `${TOUR_WIKI_URL}#Skier_-_Customs`,
  ),
  createStorylineStep(
    tourQuest,
    "tour-main-11",
    `${TOUR_WIKI_URL}#Mechanic_-_Factory`,
    { label: "Ask Mechanic about the downed plane" },
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-2",
    `${FALLING_SKIES_WIKI_URL}#Reach_Loyalty_Level_2_with_Prapor`,
    {
      chapter: "Falling Skies",
      chapterDescription:
        "Follow Prapor's investigation, then decide what to do with the armored case.",
    },
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-3",
    `${FALLING_SKIES_WIKI_URL}#Ask_the_traders_about_the_fallen_plane`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-opt-1",
    `${FALLING_SKIES_WIKI_URL}#(Optional)_Hand_over_2,000_USD_to_Therapist_to_learn_details_about_the_SUV`,
    { isOptional: true },
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-5",
    `${FALLING_SKIES_WIKI_URL}#Retrieve_the_flash_drive_from_one_of_the_G-Wagon_SUVs`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-6",
    `${FALLING_SKIES_WIKI_URL}#Speak_to_Prapor`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-7",
    `${FALLING_SKIES_WIKI_URL}#Wait_for_the_information_from_Prapor`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-8",
    `${FALLING_SKIES_WIKI_URL}#Retrieve_the_plane's_flight_recorder`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-9",
    `${FALLING_SKIES_WIKI_URL}#Leave_the_flight_recorder_in_the_specified_spot`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-10",
    `${FALLING_SKIES_WIKI_URL}#Visit_Prapor`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-12",
    `${FALLING_SKIES_WIKI_URL}#Visit_Prapor`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-13",
    `${FALLING_SKIES_WIKI_URL}#Visit_Prapor`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-11",
    `${FALLING_SKIES_WIKI_URL}#Visit_Prapor`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-14",
    `${FALLING_SKIES_WIKI_URL}#Wait_for_the_information_from_Prapor_2`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-15",
    `${FALLING_SKIES_WIKI_URL}#Hand_over_the_flight_crew's_transcript_and_Elektronik's_secure_flash_drive_to_Prapor`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-16",
    `${FALLING_SKIES_WIKI_URL}#Hand_over_the_flight_crew's_transcript_and_Elektronik's_secure_flash_drive_to_Prapor`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-17",
    `${FALLING_SKIES_WIKI_URL}#Wait_for_the_information_from_Prapor_3`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-main-18",
    `${FALLING_SKIES_WIKI_URL}#Retrieve_the_armored_case/Find_any_additional_clues`,
  ),
  createStorylineStep(
    fallingSkiesQuest,
    "falling-skies-opt-2",
    `${FALLING_SKIES_WIKI_URL}#Retrieve_the_armored_case/Find_any_additional_clues`,
    { isOptional: true },
  ),
  {
    id: "falling-skies-armored-case-decision",
    label: "Choose what to do with the armored case",
    completionChoiceIds: [
      getApiStorylineObjectiveId("falling-skies-main-19"),
    ],
    choices: [
      {
        id: getApiStorylineObjectiveId("falling-skies-main-20"),
        label: "Keep the armored case for yourself",
        note: "Continues the alternate storyline route.",
        wikiUrl: `${FALLING_SKIES_WIKI_URL}#Decision:_Keep_the_armored_case`,
      },
      {
        id: getApiStorylineObjectiveId("falling-skies-main-19"),
        label: "Hand over the armored case to Prapor",
        note: "Does not unlock Lightkeeper by itself.",
        wikiUrl: `${FALLING_SKIES_WIKI_URL}#Decision:_Hand_over_the_armored_case_directly_to_Prapor`,
      },
    ],
    wikiUrl: `${FALLING_SKIES_WIKI_URL}#Keep_the_armored_case_for_yourself_or_hand_it_over_to_Prapor`,
  },
];

export const LIGHTKEEPER_SIDEQUEST_STEPS: LightkeeperStep[] = [
  {
    id: "a-fuel-matter",
    label: "A Fuel Matter",
    taskIds: ["608974d01a66564e74191fc0"],
  },
  {
    id: "broadcast-part-2",
    label: "Broadcast - Part 2",
    taskIds: ["63913715f8e5dd32bf4e3aaa"],
  },
  {
    id: "cargo-x-part-4",
    label: "Cargo X - Part 4",
    taskIds: ["61958c366726521dd96828ec"],
  },
  {
    id: "chemical-choice",
    label: "Chemical - Part 4, Out of Curiosity, or Big Customer",
    taskIds: [
      "597a0f5686f774273b74f676",
      "597a160786f77477531d39d2",
      "597a171586f77405ba6887d3",
    ],
  },
  {
    id: "courtesy-visit",
    label: "Courtesy Visit",
    taskIds: ["5d25e48186f77443e625e386"],
  },
  {
    id: "database-part-2",
    label: "Database - Part 2",
    taskIds: ["5ae4493d86f7744b8e15aa8f"],
  },
  {
    id: "gunsmith-part-10",
    label: "Gunsmith - Part 10",
    taskIds: ["5ae327c886f7745c7b3f2f3f"],
  },
  {
    id: "house-arrest-part-1",
    label: "House Arrest - Part 1",
    taskIds: ["639135c3744e452011470807"],
  },
  {
    id: "lost-contact",
    label: "Lost Contact",
    taskIds: ["6179afd0bca27a099552e040"],
  },
  {
    id: "seaside-vacation",
    label: "Seaside Vacation",
    taskIds: ["6179ad56c760af5ad2053587"],
  },
  {
    id: "the-cult-part-2",
    label: "The Cult - Part 2",
    taskIds: ["5a27ba1c86f77461ea5a3c56"],
  },
  {
    id: "forest-cleaning",
    label: "The Huntsman Path - Forest Cleaning",
    taskIds: ["5d25e2cc86f77443e47ae019"],
  },
  {
    id: "the-punisher-part-4",
    label: "The Punisher - Part 4",
    taskIds: ["59ca264786f77445a80ed044"],
  },
];

function withCompletion(
  steps: LightkeeperStep[],
  isComplete: (step: LightkeeperStep) => boolean,
): LightkeeperRouteProgress["steps"] {
  return steps.map((step) => ({ ...step, isComplete: isComplete(step) }));
}

function buildRoute(
  id: LightkeeperPath,
  label: string,
  steps: LightkeeperRouteProgress["steps"],
): LightkeeperRouteProgress {
  const requiredSteps = steps.filter((step) => !step.isOptional);
  const completed = requiredSteps.filter((step) => step.isComplete).length;

  return {
    id,
    label,
    completed,
    total: requiredSteps.length,
    isComplete: requiredSteps.length > 0 && completed === requiredSteps.length,
    steps,
  };
}

export interface CalculateLightkeeperProgressInput {
  playerLevel?: number;
  scavKarma?: number | null;
  completedTasks: Set<string>;
  completedStorylineObjectives: Set<string>;
  completedStorylineMapNodes: Set<string>;
}

export interface LightkeeperProgress {
  levelComplete: boolean;
  terminalComplete: boolean;
  karmaComplete: boolean;
  routes: Record<LightkeeperPath, LightkeeperRouteProgress>;
  routeComplete: boolean;
  stageOneReady: boolean;
  stageOneReached: boolean;
  stageTwoCompleted: number;
  stageTwoTotal: number;
  /** Quests that can be worked on now; two at once for Bite the Dust. */
  currentStageTwoTaskIds: string[];
  lightkeeperUnlocked: boolean;
}

export function calculateLightkeeperProgress({
  playerLevel = 1,
  scavKarma,
  completedTasks,
  completedStorylineObjectives,
  completedStorylineMapNodes,
}: CalculateLightkeeperProgressInput): LightkeeperProgress {
  const legacyTicketComplete = completedStorylineMapNodes.has("lk-access");
  const routes = {
    batya: buildRoute(
      "batya",
      "Batya",
      withCompletion(LIGHTKEEPER_BATYA_STEPS, (step) => {
        if (step.choices?.length) {
          return step.choices.some((choice) =>
            completedStorylineObjectives.has(choice.id),
          );
        }
        return completedStorylineObjectives.has(step.objectiveId ?? step.id);
      }),
    ),
    ticket: buildRoute(
      "ticket",
      "The Ticket",
      withCompletion(LIGHTKEEPER_TICKET_STEPS, (step) => {
        if (legacyTicketComplete && !step.isOptional) {
          return true;
        }
        if (step.choices?.length) {
          const completionIds = step.completionChoiceIds ??
            step.choices.map((choice) => choice.id);
          return completionIds.some((choiceId) =>
            completedStorylineObjectives.has(choiceId),
          );
        }
        return (
          completedStorylineObjectives.has(step.objectiveId ?? step.id)
        );
      }),
    ),
    quests: buildRoute(
      "quests",
      "Sidequests Route",
      withCompletion(LIGHTKEEPER_SIDEQUEST_STEPS, (step) =>
        (step.taskIds ?? []).some((taskId) => completedTasks.has(taskId)),
      ),
    ),
  };
  const completedStageTwoTasks = LIGHTKEEPER_STAGE_TWO_TASKS.filter((task) =>
    completedTasks.has(task.id),
  );
  const stageOneReached = completedStageTwoTasks.length > 0;
  const karmaComplete = typeof scavKarma === "number" && scavKarma >= 2;
  const routeComplete = Object.values(routes).some((route) => route.isComplete);
  const levelComplete = playerLevel >= LIGHTKEEPER_REQUIRED_LEVEL;
  const terminalComplete = completedStorylineObjectives.has(
    TOUR_TERMINAL_OBJECTIVE_ID,
  );
  const stageOneReady = (levelComplete && terminalComplete) || stageOneReached;
  const lightkeeperUnlocked = completedTasks.has(GETTING_ACQUAINTED_ID);

  return {
    levelComplete,
    terminalComplete,
    karmaComplete,
    routes,
    routeComplete,
    stageOneReady,
    stageOneReached,
    stageTwoCompleted: completedStageTwoTasks.length,
    stageTwoTotal: LIGHTKEEPER_STAGE_TWO_TASKS.length,
    currentStageTwoTaskIds: lightkeeperUnlocked
      ? []
      : LIGHTKEEPER_STAGE_TWO_TASKS.filter(
          (task) =>
            !completedTasks.has(task.id) &&
            task.requires.every((id) => completedTasks.has(id)),
        ).map((task) => task.id),
    lightkeeperUnlocked,
  };
}

export function normalizeLightkeeperPath(
  value: string | null | undefined,
): LightkeeperPath {
  return value === "ticket" || value === "quests" ? value : "batya";
}
