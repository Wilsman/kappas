export type KordBreachModifierCategory = "global" | "positive" | "negative";

export interface KordBreachModifier {
  id: string;
  name: string;
  category: KordBreachModifierCategory;
  points: number;
  effects: readonly string[];
  /** Ids that cannot be picked together with this one; list it on both sides. */
  conflictsWith?: readonly string[];
}

export const KORD_BREACH_GLOBAL_MODIFIERS = [
  {
    id: "no-insurance",
    name: "No Insurance",
    category: "global",
    points: 0,
    effects: ["Cannot insure items before raid"],
  },
  {
    id: "black-division",
    name: "Black Division",
    category: "global",
    points: 0,
    effects: [
      "Black Division operatives can be encountered on specific locations",
    ],
  },
  {
    id: "no-fir-for-hideout",
    name: "No FiR for Hideout",
    category: "global",
    points: 0,
    effects: ["Hideout zones don't require the Found in Raid status"],
  },
  {
    id: "armor-shortage",
    name: "Armor Shortage",
    category: "global",
    points: 0,
    effects: ["Traders across Tarkov are experiencing an armor shortage"],
  },
  {
    id: "handyman",
    name: "Handyman",
    category: "global",
    points: 0,
    effects: [
      "Item crafting time is reduced by 50%",
      "Crafting skill starts at level 51",
    ],
  },
  {
    id: "seasoned-pmcs",
    name: "Seasoned PMCs",
    category: "global",
    points: 0,
    effects: ["Your character gains 25% more experience"],
  },
] as const satisfies readonly KordBreachModifier[];

export const KORD_BREACH_POSITIVE_MODIFIERS = [
  {
    id: "marathon-runner",
    name: "Marathon Runner",
    category: "positive",
    points: -3,
    effects: ["Arm and leg stamina is consumed 20% slower"],
    conflictsWith: ["exhaustion", "sprinter"],
  },
  {
    id: "bushborne",
    name: "Bushborne",
    category: "positive",
    points: -5,
    effects: [
      "Walking in vegetation generates 75% less noise and movement slowdown",
    ],
  },
  {
    id: "juice-time",
    name: "Juice Time",
    category: "positive",
    points: -2,
    effects: [
      "Consuming a juice drink grants the Painkiller effect for 60 seconds",
    ],
  },
  {
    id: "street-tax",
    name: "Street Tax",
    category: "positive",
    points: -1,
    effects: ["Once per week, some Scavs pay you protection money"],
  },
  {
    id: "the-tarkov-shooter",
    name: "The Tarkov Shooter",
    category: "positive",
    points: -2,
    effects: [
      "Bolt-action Rifles skill leveling speed is increased by 100%",
      "Bolt-action Rifles skill starts at level 25",
    ],
    conflictsWith: ["average"],
  },
  {
    id: "diet",
    name: "Diet",
    category: "positive",
    points: -2,
    effects: ["All provisions consume 50% less resource"],
  },
  {
    id: "thrombophilia",
    name: "Thrombophilia",
    category: "positive",
    points: -2,
    effects: ["Bleeding chance is decreased by 25%"],
    conflictsWith: ["hemophilia"],
  },
  {
    id: "hypodipsia",
    name: "Hypodipsia",
    category: "positive",
    points: -2,
    effects: ["Hydration is consumed 20% slower"],
    conflictsWith: ["polydipsia"],
  },
  {
    id: "polyphagia",
    name: "Polyphagia",
    category: "positive",
    points: -2,
    effects: ["Energy is consumed 20% slower"],
    conflictsWith: ["chronic-fatigue-syndrome", "youth"],
  },
  {
    id: "sturdy-bones",
    name: "Sturdy Bones",
    category: "positive",
    points: -3,
    effects: [
      "Limb fracture chance is decreased by 25%",
      "Falling from heights deals 20% less damage",
    ],
    conflictsWith: ["osteoporosis"],
  },
  {
    id: "average",
    name: "Average",
    category: "positive",
    points: -12,
    effects: [
      "All character skills are set to level 25 but cannot be leveled further (Excluding Crafting skill)",
    ],
    conflictsWith: ["hercules", "incompetent", "prodigy", "the-tarkov-shooter"],
  },
  {
    id: "kappa-protocol",
    name: "Kappa Protocol",
    category: "positive",
    points: -12,
    effects: ["Immediately receive Secure container Kappa"],
  },
  {
    id: "prodigy",
    name: "Prodigy",
    category: "positive",
    points: -5,
    effects: ["Skill experience gain is increased by 30%"],
    conflictsWith: ["average", "incompetent"],
  },
  {
    id: "lucky",
    name: "Lucky",
    category: "positive",
    points: -1,
    effects: ["Audentes fortuna iuvat!"],
    conflictsWith: ["unlucky"],
  },
  {
    id: "safecracker",
    name: "Safecracker",
    category: "positive",
    points: -5,
    effects: [
      "Mechanical keys have a 25% chance not to lose durability when used",
    ],
  },
  {
    id: "sailors-nostalgia",
    name: "Sailor's Nostalgia",
    category: "positive",
    points: -2,
    effects: [
      "Consuming canned fish grants the Health Regeneration (+2) effect for 30 seconds",
    ],
  },
  {
    id: "youth",
    name: "Youth",
    category: "positive",
    points: -5,
    effects: [
      "Energy is consumed 20% slower",
      "Arm and leg stamina is increased by 10",
    ],
    conflictsWith: ["chronic-fatigue-syndrome", "exhaustion", "polyphagia"],
  },
  {
    id: "hercules",
    name: "Hercules",
    category: "positive",
    points: -5,
    effects: ["Strength and Endurance skills start at level 15"],
    conflictsWith: ["average"],
  },
  {
    id: "sprinter",
    name: "Sprinter",
    category: "positive",
    points: -3,
    effects: ["Running speed is increased by 5%"],
    conflictsWith: ["marathon-runner", "third-leg"],
  },
] as const satisfies readonly KordBreachModifier[];

export const KORD_BREACH_NEGATIVE_MODIFIERS = [
  {
    id: "hemophilia",
    name: "Hemophilia",
    category: "negative",
    points: 2,
    effects: ["Bleeding chance is increased by 25%"],
    conflictsWith: ["thrombophilia"],
  },
  {
    id: "osteoporosis",
    name: "Osteoporosis",
    category: "negative",
    points: 3,
    effects: [
      "Limb fracture chance is increased by 25%",
      "Falling from heights deals 20% more damage",
    ],
    conflictsWith: ["sturdy-bones"],
  },
  {
    id: "well-that-hurt",
    name: "Well That Hurt!",
    category: "negative",
    points: 2,
    effects: ["All medkit uses consume 25% more resource"],
  },
  {
    id: "incompetent",
    name: "Incompetent",
    category: "negative",
    points: 10,
    effects: [
      "All character skills are leveled 25% slower (Excluding Bolt-action Rifles)",
      "All character skills can only be increased up to level 30 (Excluding Crafting)",
    ],
    conflictsWith: ["average", "prodigy"],
  },
  {
    id: "polydipsia",
    name: "Polydipsia",
    category: "negative",
    points: 2,
    effects: ["Hydration is consumed 15% faster"],
    conflictsWith: ["hypodipsia"],
  },
  {
    id: "chronic-fatigue-syndrome",
    name: "Chronic Fatigue Syndrome",
    category: "negative",
    points: 2,
    effects: ["Energy is consumed 20% faster"],
    conflictsWith: ["polyphagia", "youth"],
  },
  {
    id: "personality-vacuum",
    name: "Personality Vacuum",
    category: "negative",
    points: 2,
    effects: [
      "Charisma skill cannot be increased",
      "All trader items cost 20% more",
    ],
    conflictsWith: ["third-leg"],
  },
  {
    id: "dr-jekyll",
    name: "Dr. Jekyll",
    category: "negative",
    points: 1,
    effects: [
      "After gaining the Fresh Wound status, it cannot be removed until the end of the raid",
    ],
  },
  {
    id: "allergic",
    name: "Allergic",
    category: "negative",
    points: 3,
    effects: [
      "Become allergic to 3 random items from the Provisions or Medication category",
    ],
  },
  {
    id: "broken-secure-container",
    name: "Broken Secure Container",
    category: "negative",
    points: 6,
    effects: [
      "Secure container can only be filled with cash, keys, dogtags, special equipment, certain containers and Battle Pass documents",
    ],
  },
  {
    id: "no-flea-market",
    name: "No Flea Market",
    category: "negative",
    points: 10,
    effects: ["Trading with players on the Flea Market is disabled"],
  },
  {
    id: "third-leg",
    name: "Third Leg",
    category: "negative",
    points: 1,
    effects: [
      "Movement speed is decreased by 1%",
      "Buying items at Therapist is 5% cheaper",
    ],
    conflictsWith: ["personality-vacuum", "sprinter"],
  },
  {
    id: "unlucky",
    name: "Unlucky",
    category: "negative",
    points: 1,
    effects: ["Your bad luck can sometimes have dire consequences"],
    conflictsWith: ["lucky"],
  },
  {
    id: "exhaustion",
    name: "Exhaustion",
    category: "negative",
    points: 5,
    effects: [
      "Arm and leg stamina recovers 20% slower",
      "Arm and leg stamina is reduced by 10",
    ],
    conflictsWith: ["marathon-runner", "youth"],
  },
  {
    id: "underdog",
    name: "Underdog",
    category: "negative",
    points: 4,
    effects: [
      "You started the season later than everyone else, but it's too early to count you out",
      "Grants +4 additional Modifier Points",
    ],
  },
] as const satisfies readonly KordBreachModifier[];

export const KORD_BREACH_PERSONAL_MODIFIERS = [
  ...KORD_BREACH_POSITIVE_MODIFIERS,
  ...KORD_BREACH_NEGATIVE_MODIFIERS,
] as const satisfies readonly KordBreachModifier[];

export const KORD_BREACH_ALL_MODIFIERS = [
  ...KORD_BREACH_GLOBAL_MODIFIERS,
  ...KORD_BREACH_PERSONAL_MODIFIERS,
] as const satisfies readonly KordBreachModifier[];

// Season 2 (UNTAR Control), live values as of patch 1.4.0.0.
export const UNTAR_CONTROL_GLOBAL_MODIFIERS = [
  {
    id: "untar-control",
    name: "UNTAR Control",
    category: "global",
    points: 0,
    effects: [
      "UN troops appear throughout Tarkov. They're hostile to all Scavs, as well as to PMCs who break the rules",
      "UN troops control various areas across locations, store supplies in caches, and deliver supplies by airdrop",
    ],
  },
  {
    id: "tough-times",
    name: "Tough Times",
    category: "global",
    points: 0,
    effects: [
      "Access to extracts from locations is limited",
      "At the start of the season, player Scav cooldown is significantly increased",
    ],
  },
  {
    id: "peace-market",
    name: "Peace Market",
    category: "global",
    points: 0,
    effects: [
      "Flea Market is closed at the start of the season. It opens once players complete a shared global task: gathering fuel for Peacekeeper",
      "The more fuel players gather in total, the better the trading conditions",
      "All Flea Market transactions are in euros",
      "Level-based item restrictions are disabled, and more item types can be listed",
    ],
  },
  {
    id: "no-insurance",
    name: "No Insurance",
    category: "global",
    points: 0,
    effects: [
      "Gear cannot be insured through traders",
      "The only exception is the Peacekeeper's Insurance personal modifier",
    ],
  },
  {
    id: "supply-shortage",
    name: "Supply Shortage",
    category: "global",
    points: 0,
    effects: [
      "Tarkov is experiencing shortages of food, medical supplies, large backpacks, and explosives",
      "Valuable items in these categories are no longer available from most traders. Peacekeeper sells some of them",
    ],
  },
  {
    id: "smart-pmcs",
    name: "Smart PMCs",
    category: "global",
    points: 0,
    effects: [
      "Skill progression speed is increased by 25%",
      "Stacks with any personal modifier that affects skill leveling speed",
    ],
  },
] as const satisfies readonly KordBreachModifier[];

export const UNTAR_CONTROL_POSITIVE_MODIFIERS = [
  {
    id: "lockpicker",
    name: "Lockpicker",
    category: "positive",
    points: -1,
    effects: [
      "Unlock the ability to pick padlocks on doors and containers using a multitool",
    ],
  },
  {
    id: "introvert",
    name: "Introvert",
    category: "positive",
    points: -1,
    effects: ["Skill progression speed is increased by 30% when playing solo"],
    conflictsWith: ["average", "extrovert", "incompetent", "prodigy"],
  },
  {
    id: "tap-rack-roll",
    name: "Tap, Rack, Roll",
    category: "positive",
    points: -1,
    effects: [
      "Start with the Troubleshooting skill at level 40",
      "Malfunction clearing no longer requires inspection",
    ],
    conflictsWith: ["average", "zero-to-hero"],
  },
  {
    id: "enhanced-secure-container",
    name: "Enhanced Secure Container",
    category: "positive",
    points: -2,
    effects: [
      "Start with Secure Container Epsilon X with the ability to retain the FiR status of items inside even after death",
    ],
    conflictsWith: ["kappa-protocol", "zero-to-hero"],
  },
  {
    id: "fast-crafting",
    name: "Fast Crafting",
    category: "positive",
    points: -2,
    effects: [
      "Start with the Crafting skill at level 40",
      "This skill's progression speed is increased by 100%",
    ],
    conflictsWith: [
      "advanced-hideout",
      "average",
      "refs-builders",
      "zero-to-hero",
    ],
  },
  {
    id: "refs-builders",
    name: "Ref's Builders",
    category: "positive",
    points: -2,
    effects: ["Build Hideout zones with GP coins and Lega Medals"],
    conflictsWith: ["advanced-hideout", "fast-crafting"],
  },
  {
    id: "kleptomaniac",
    name: "Kleptomaniac",
    category: "positive",
    points: -2,
    effects: [
      "Start with the Search skill at level 40",
      "This skill's progression speed is increased by 100%",
    ],
    conflictsWith: ["average", "zero-to-hero"],
  },
  {
    id: "friends-extract",
    name: "Friend's Extract",
    category: "positive",
    points: -2,
    effects: [
      "One additional Scav extract is available in every PMC raid (if the location has them)",
    ],
  },
  {
    id: "heavyweight",
    name: "Heavyweight",
    category: "positive",
    points: -2,
    effects: [
      "Movement speed is reduced by 5%",
      "Maximum carry weight is increased by 30 kg (Overweight threshold increased by 5 kg)",
    ],
    conflictsWith: ["sprinter", "third-leg"],
  },
  {
    id: "cold-blooded",
    name: "Cold-Blooded",
    category: "positive",
    points: -2,
    effects: [
      "Your in-raid body temperature is lower, making you significantly harder to see with thermal optics",
    ],
  },
  {
    id: "advanced-hideout",
    name: "Advanced Hideout",
    category: "positive",
    points: -4,
    effects: [
      "Start with pre-built Hideout zones: Bitcoin Farm, Gym, Scav Case, and more",
    ],
    conflictsWith: ["fast-crafting", "refs-builders"],
  },
  {
    id: "peacekeepers-insurance",
    name: "Peacekeeper's Insurance",
    category: "positive",
    points: -3,
    effects: ["Peacekeeper provides gear insurance service for Euros"],
  },
  {
    id: "marathon-runner",
    name: "Marathon Runner",
    category: "positive",
    points: -5,
    effects: ["Arm and leg stamina is consumed 25% slower"],
    conflictsWith: ["exhaustion", "sprinter"],
  },
  {
    id: "safecracker",
    name: "Safecracker",
    category: "positive",
    points: -4,
    effects: [
      "Mechanical keys and keycards have a 40% chance not to lose durability when used",
    ],
  },
  {
    id: "bushborne",
    name: "Bushborne",
    category: "positive",
    points: -4,
    effects: [
      "Walking in vegetation generates 75% less noise and doesn't inflict movement slowdown",
    ],
  },
  {
    id: "juice-time",
    name: "Juice Time",
    category: "positive",
    points: -1,
    effects: [
      "Consuming a juice drink grants the Painkiller effect for 240 seconds",
    ],
  },
  {
    id: "sailors-nostalgia",
    name: "Sailor's Nostalgia",
    category: "positive",
    points: -2,
    effects: [
      "Consuming canned fish grants the Health Regeneration (+1) effect for 600 seconds",
    ],
  },
  {
    id: "youth",
    name: "Youth",
    category: "positive",
    points: -6,
    effects: [
      "Energy is consumed 20% slower",
      "Arm and leg stamina is increased by 25 points",
    ],
    conflictsWith: ["chronic-fatigue-syndrome", "exhaustion", "polyphagia"],
  },
  {
    id: "street-tax",
    name: "Street Tax",
    category: "positive",
    points: -2,
    effects: ["Once per week, some Scavs pay you for protection"],
    conflictsWith: ["no-love-from-fence", "zero-to-hero"],
  },
  {
    id: "the-tarkov-shooter",
    name: "The Tarkov Shooter",
    category: "positive",
    points: -2,
    effects: ["Start with the Bolt-action Rifles skill at level 51"],
    conflictsWith: ["average", "zero-to-hero"],
  },
  {
    id: "diet",
    name: "Diet",
    category: "positive",
    points: -1,
    effects: ["All provisions consume 50% less resource"],
  },
  {
    id: "hercules",
    name: "Hercules",
    category: "positive",
    points: -6,
    effects: ["Start with the Strength and Endurance skills at level 20"],
    conflictsWith: ["average", "zero-to-hero"],
  },
  {
    id: "sprinter",
    name: "Sprinter",
    category: "positive",
    points: -4,
    effects: ["Running speed is increased by 15%"],
    conflictsWith: ["heavyweight", "marathon-runner", "third-leg"],
  },
  {
    id: "thrombophilia",
    name: "Thrombophilia",
    category: "positive",
    points: -6,
    effects: ["Bleeding chance is decreased by 100%"],
    conflictsWith: ["coagulopathy", "dr-jekyll", "hemophilia"],
  },
  {
    id: "prodigy",
    name: "Prodigy",
    category: "positive",
    points: -3,
    effects: ["Skill progression speed is increased by 20%"],
    conflictsWith: ["average", "extrovert", "incompetent", "introvert"],
  },
  {
    id: "hypodipsia",
    name: "Hypodipsia",
    category: "positive",
    points: -2,
    effects: ["Hydration is consumed 50% slower"],
    conflictsWith: ["polydipsia"],
  },
  {
    id: "polyphagia",
    name: "Polyphagia",
    category: "positive",
    points: -2,
    effects: ["Energy is consumed 45% slower"],
    conflictsWith: ["chronic-fatigue-syndrome", "youth"],
  },
  {
    id: "sturdy-bones",
    name: "Sturdy Bones",
    category: "positive",
    points: -2,
    effects: [
      "Limb fracture chance is decreased by 50%",
      "Falling from heights deals 30% less damage",
    ],
    conflictsWith: ["osteoporosis"],
  },
  {
    id: "average",
    name: "Average",
    category: "positive",
    points: -8,
    effects: [
      "All character skills are set to level 30 but cannot be leveled further",
    ],
    conflictsWith: [
      "extrovert",
      "fast-crafting",
      "hercules",
      "incompetent",
      "introvert",
      "kleptomaniac",
      "prodigy",
      "tap-rack-roll",
      "the-tarkov-shooter",
      "zero-to-hero",
    ],
  },
  {
    id: "kappa-protocol",
    name: "Kappa Protocol",
    category: "positive",
    points: -8,
    effects: ["Start with Secure container Kappa"],
    conflictsWith: ["enhanced-secure-container", "zero-to-hero"],
  },
  {
    id: "lucky",
    name: "Lucky",
    category: "positive",
    points: -1,
    effects: ["Audentes fortuna iuvat!"],
    conflictsWith: ["unlucky"],
  },
] as const satisfies readonly KordBreachModifier[];

export const UNTAR_CONTROL_NEGATIVE_MODIFIERS = [
  {
    id: "extrovert",
    name: "Extrovert",
    category: "negative",
    points: 1,
    effects: ["Skill progression speed is decreased by 30% when playing solo"],
    conflictsWith: ["average", "incompetent", "introvert", "prodigy"],
  },
  {
    id: "schizo",
    name: "Schizo",
    category: "negative",
    points: 2,
    effects: ["Your character occasionally hears phantom sounds"],
  },
  {
    id: "no-repairs",
    name: "No Repairs",
    category: "negative",
    points: 2,
    effects: ["Items cannot be repaired through traders"],
  },
  {
    id: "loose-tongue",
    name: "Loose Tongue",
    category: "negative",
    points: 2,
    effects: [
      "Your character occasionally does a voice line after performing any action",
    ],
  },
  {
    id: "three-fingered",
    name: "Three-Fingered",
    category: "negative",
    points: 2,
    effects: ["15% chance of dropping a magazine when reloading"],
  },
  {
    id: "no-love-from-fence",
    name: "No Love From Fence",
    category: "negative",
    points: 2,
    effects: ["Start with Fence reputation at -7.0"],
    conflictsWith: ["no-scav-runs", "street-tax"],
  },
  {
    id: "zero-to-hero",
    name: "Zero to Hero",
    category: "negative",
    points: 2,
    effects: ["Start with a completely empty character, no bonus items"],
    conflictsWith: [
      "average",
      "enhanced-secure-container",
      "fast-crafting",
      "hercules",
      "kappa-protocol",
      "kleptomaniac",
      "street-tax",
      "tap-rack-roll",
      "the-tarkov-shooter",
    ],
  },
  {
    id: "shaky-aim",
    name: "Shaky Aim",
    category: "negative",
    points: 3,
    effects: [
      "Aiming for more than 3 seconds causes hand tremors, pain, and tunnel vision",
    ],
  },
  {
    id: "no-scav-runs",
    name: "No Scav Runs",
    category: "negative",
    points: 3,
    effects: ["Unable to play as a Scav"],
    conflictsWith: ["no-love-from-fence"],
  },
  {
    id: "deadline",
    name: "Deadline",
    category: "negative",
    points: 3,
    effects: [
      "You must reach any ending within 30 days. Failure to meet the deadline results in a wipe for the seasonal character",
    ],
  },
  {
    id: "coagulopathy",
    name: "Coagulopathy",
    category: "negative",
    points: 3,
    effects: ["Any bleeding immediately becomes a Heavy Bleeding"],
    conflictsWith: ["hemophilia", "thrombophilia"],
  },
  {
    id: "hemophilia",
    name: "Hemophilia",
    category: "negative",
    points: 2,
    effects: ["Bleeding chance is increased by 70%"],
    conflictsWith: ["coagulopathy", "thrombophilia"],
  },
  {
    id: "osteoporosis",
    name: "Osteoporosis",
    category: "negative",
    points: 2,
    effects: [
      "Limb fracture chance is increased by 50%",
      "Falling from heights deals 50% more damage",
    ],
    conflictsWith: ["sturdy-bones"],
  },
  {
    id: "exhaustion",
    name: "Exhaustion",
    category: "negative",
    points: 4,
    effects: ["Arm and leg stamina is reduced by 20 points"],
    conflictsWith: ["marathon-runner", "youth"],
  },
  {
    id: "well-that-hurt",
    name: "Well That Hurt!",
    category: "negative",
    points: 1,
    effects: ["All medkit uses consume 33% more resource"],
  },
  {
    id: "incompetent",
    name: "Incompetent",
    category: "negative",
    points: 8,
    effects: ["Skill progression speed is decreased by 100%"],
    conflictsWith: ["average", "extrovert", "introvert", "prodigy"],
  },
  {
    id: "polydipsia",
    name: "Polydipsia",
    category: "negative",
    points: 1,
    effects: ["Hydration is consumed 25% faster"],
    conflictsWith: ["hypodipsia"],
  },
  {
    id: "chronic-fatigue-syndrome",
    name: "Chronic Fatigue Syndrome",
    category: "negative",
    points: 1,
    effects: ["Energy is consumed 20% faster"],
    conflictsWith: ["polyphagia", "youth"],
  },
  {
    id: "personality-vacuum",
    name: "Personality Vacuum",
    category: "negative",
    points: 5,
    effects: [
      "Charisma skill cannot be increased",
      "All trader items and services cost 50% more",
    ],
    conflictsWith: ["third-leg"],
  },
  {
    id: "dr-jekyll",
    name: "Dr. Jekyll",
    category: "negative",
    points: 2,
    effects: [
      "After gaining the Fresh Wound status, it cannot be removed until the end of the raid",
    ],
    conflictsWith: ["thrombophilia"],
  },
  {
    id: "allergic",
    name: "Allergic",
    category: "negative",
    points: 2,
    effects: [
      "Become allergic to 4 random items from the Provisions or Medication category",
    ],
  },
  {
    id: "broken-secure-container",
    name: "Broken Secure Container",
    category: "negative",
    points: 6,
    effects: [
      "Secure container can only be filled with cash, keys, dogtags, stimulants, special equipment, certain containers, and Battle Pass documents",
    ],
  },
  {
    id: "no-flea-market",
    name: "No Flea Market",
    category: "negative",
    points: 8,
    effects: ["Trading with players on the Flea Market is disabled"],
  },
  {
    id: "third-leg",
    name: "Third Leg",
    category: "negative",
    points: 1,
    effects: [
      "Movement speed is decreased by 2%",
      "Buying items at Therapist is 5% cheaper",
    ],
    conflictsWith: ["heavyweight", "personality-vacuum", "sprinter"],
  },
  {
    id: "unlucky",
    name: "Unlucky",
    category: "negative",
    points: 1,
    effects: ["Your bad luck can sometimes have dire consequences"],
    conflictsWith: ["lucky"],
  },
] as const satisfies readonly KordBreachModifier[];

export const UNTAR_CONTROL_PERSONAL_MODIFIERS = [
  ...UNTAR_CONTROL_POSITIVE_MODIFIERS,
  ...UNTAR_CONTROL_NEGATIVE_MODIFIERS,
] as const satisfies readonly KordBreachModifier[];

export const UNTAR_CONTROL_ALL_MODIFIERS = [
  ...UNTAR_CONTROL_GLOBAL_MODIFIERS,
  ...UNTAR_CONTROL_PERSONAL_MODIFIERS,
] as const satisfies readonly KordBreachModifier[];

export type KordBreachSeasonId = "season-1" | "season-2";

export interface KordBreachSeason {
  id: KordBreachSeasonId;
  number: number;
  /** URL segment under /Season-Perks/. */
  slug: string;
  /** Two-word title, rendered with the first word boxed in the header. */
  titleParts: readonly [string, string];
  /** Accent palette; maps to the --kb-* CSS vars in index.css. */
  accent: "lime" | "un-blue";
  /** Official season logo (transparent PNG, drawn for dark backgrounds). */
  logoUrl?: string;
  /** Link to the official modifier post, when one is known. */
  announcementUrl?: string;
  /** True while the developers say values may change before launch. */
  preliminary: boolean;
  globalModifiers: readonly KordBreachModifier[];
  positiveModifiers: readonly KordBreachModifier[];
  negativeModifiers: readonly KordBreachModifier[];
  personalModifiers: readonly KordBreachModifier[];
}

export const KORD_BREACH_SEASONS = [
  {
    id: "season-2",
    number: 2,
    slug: "UNTAR-Control",
    titleParts: ["UNTAR", "Control"],
    accent: "un-blue",
    logoUrl: "/kord-breach/logos/untar-control.png",
    preliminary: false,
    globalModifiers: UNTAR_CONTROL_GLOBAL_MODIFIERS,
    positiveModifiers: UNTAR_CONTROL_POSITIVE_MODIFIERS,
    negativeModifiers: UNTAR_CONTROL_NEGATIVE_MODIFIERS,
    personalModifiers: UNTAR_CONTROL_PERSONAL_MODIFIERS,
  },
  {
    id: "season-1",
    number: 1,
    slug: "Kord-Breach",
    titleParts: ["Kord", "Breach"],
    accent: "lime",
    announcementUrl:
      "https://x.com/nikgeneburn/status/2075177627598323906/photo/1",
    preliminary: false,
    globalModifiers: KORD_BREACH_GLOBAL_MODIFIERS,
    positiveModifiers: KORD_BREACH_POSITIVE_MODIFIERS,
    negativeModifiers: KORD_BREACH_NEGATIVE_MODIFIERS,
    personalModifiers: KORD_BREACH_PERSONAL_MODIFIERS,
  },
] as const satisfies readonly KordBreachSeason[];

export const DEFAULT_KORD_BREACH_SEASON_ID: KordBreachSeasonId = "season-2";

export function getKordBreachSeason(id: KordBreachSeasonId): KordBreachSeason {
  return (
    KORD_BREACH_SEASONS.find((season) => season.id === id) ??
    KORD_BREACH_SEASONS[0]
  );
}

export const SEASON_PERKS_BASE_PATH = "/Season-Perks";

export function getSeasonPerksPath(id: KordBreachSeasonId): string {
  return `${SEASON_PERKS_BASE_PATH}/${getKordBreachSeason(id).slug}`;
}

/** Matches a /Season-Perks/<slug> segment case-insensitively. */
export function findKordBreachSeasonBySlug(
  slug: string | undefined,
): KordBreachSeasonId | undefined {
  if (!slug) return undefined;
  const normalized = slug.toLowerCase();
  return KORD_BREACH_SEASONS.find(
    (season) => season.slug.toLowerCase() === normalized,
  )?.id;
}

