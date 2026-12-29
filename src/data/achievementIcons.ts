// Icons assets.tarkov.dev doesn't host yet, taken from the game's Steam
// achievements and bundled as public/achievements/<id>.webp.
const LOCAL_ACHIEVEMENT_ICON_IDS = new Set([
  "6afff81825e7cd0e1237ebb9", // May Atom’s Light Shine
  "6afff81825e7cd0e1237ed5a", // Expedition
  "6afff81825e7cd0e1237ed90", // Clear Mind
  "6afff81825e7cd0e1237ed97", // I Am the Danger
  "6afff81825e7cd0e1237ed9d", // You Think Darkness is Your Ally?
  "6afff81825e7cd0e1237eda1", // ...You're Locked in Here with Me!
  "6b1575494ee02bd85f35cd86", // Speedrun
  "6b1575494ee02bd85f35cd88", // True Hardcore
  "6b1575494ee02bd85f35cd8a", // I Will Survive
  "6b1575494ee02bd85f35cd8c", // Rise from the Bottom
  "6b1575494ee02bd85f35cd8e", // I Like Your Funny Words
  "6b1575494ee02bd85f35cd90", // Arena Champion
  "6b1575494ee02bd85f35cd92", // Finders Keepers
  "6b1575494ee02bd85f35cd94", // Keymaster
  "6b1575494ee02bd85f35cd96", // Hunter of Justice
  "6b1575494ee02bd85f35cd98", // Predator
  "6b1575494ee02bd85f35cd9a", // Lone Wolf
  "6b1575494ee02bd85f35cd9c", // Injured Hands
  "6b1575494ee02bd85f35cd9e", // A Season's Journey
  "6b1575494ee02bd85f35cda0", // I Feel Quite Hungry
  "6b1575494ee02bd85f35cda2", // Fit for Duty
  "6b1575494ee02bd85f35cda4", // Easy Start
  "6b1575494ee02bd85f35cda6", // Resourceful
  "6b1575494ee02bd85f35cda8", // Sniper School Dropout
  "6b1575494ee02bd85f35cdaa", // Against All Odds
  "6b1c23cb341daf1f62100fa1", // Peace Market
  "6b1c23cb341daf1f62100fa4", // Benefit of the Doubt
  "6b1c23cb341daf1f62100fa8", // Vaulting Ambition
  "6b28f37b33c630ea93087860", // New Year Standard (from pmcindex.online, not on Steam)
]);

export const getLocalAchievementIcon = (id: string): string | undefined =>
  LOCAL_ACHIEVEMENT_ICON_IDS.has(id) ? `/achievements/${id}.webp` : undefined;
