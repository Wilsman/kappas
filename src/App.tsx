import {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
  lazy,
  Suspense,
} from "react";
import { NuqsAdapter } from "nuqs/adapters/react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { BaseToastViewport } from "@/components/ui/base-toast";
import { taskToastManager } from "@/utils/taskToastManager";
import { useIsMobile } from "./hooks/use-mobile";
import {
  RotateCcw,
  BarChart3,
  Search,
  Copy,
  ExternalLink,
  FolderInput,
} from "lucide-react";
import {
  Task,
  CollectorItemsData,
  Achievement,
  HideoutStation,
  Overlay,
  Prestige,
} from "./types";
import {
  QuestProgressPanel,
  type AchievementBreakdownRow,
  type PrestigeBadge,
} from "./components/QuestProgressPanel";
import { groupAchievementsByRarity } from "@/utils/achievementFilters";
import { ContentSkeleton } from "./components/ContentSkeleton";
import { AnnouncementBanner } from "./components/AnnouncementBanner";
import SEO from "./components/SEO";
import {
  taskStorage,
  migrateLegacyDataIfNeeded,
  migrateDefaultDbIfNeeded,
  ExportImportService,
  AutoBackupService,
  type UserPreferences,
} from "./utils/indexedDB";
import "./utils/debug"; // Registers window.debugTracker() for user support
import {
  ensureProfiles,
  getProfiles,
  getActiveProfileId,
  setActiveProfileId as setActiveProfileIdLS,
  createProfile,
  renameProfile,
  deleteProfile,
  updateProfileFaction,
  updateProfileEdition,
  updateProfileGameMode,
  getUniqueProfileName,
  type Profile,
} from "@/utils/profile";
import {
  DEFAULT_GAME_MODE,
  getInactiveGameModes,
  normalizeGameMode,
  type GameMode,
} from "@/utils/gameMode";
import {
  API_LANGUAGE_STORAGE_KEY,
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  normalizeLanguage,
  type LanguageCode,
} from "@/utils/language";
import {
  createPrestigeTaskFilter,
  EMPTY_PRESTIGE_STATE,
  evaluatePrestige,
  getNextPrestige,
  loadPrestigeState,
  PRESTIGE_UPDATED_EVENT,
  savePrestigeState,
  type PrestigeState,
  type PrestigeTrackerState,
} from "@/utils/prestige";
import { buildTaskDependencyMap, getAllDependencies } from "./utils/taskUtils";
import {
  buildTaskObjectiveFallbackKeys,
  buildTaskObjectiveKeys,
  isTaskObjectiveCompleted,
} from "@/utils/taskObjectives";
import {
  completeTaskOnly,
  completeTaskWithDependencies,
  uncompleteTask,
} from "@/utils/taskCompletion";
import { buildBackfilledTaskToastItems } from "@/utils/backfilledTasks";
import {
  applyEftLogImport,
  type EftLogImportScanSummary,
} from "@/utils/eftLogImport";
import {
  buildLogicalTaskIdGroups,
  createObjectiveEquivalentsMap,
  expandCompletedTaskObjectives,
  expandCompletedTasks,
  getEquivalentLegacyTaskObjectiveKeys,
  getEquivalentTaskIds,
  getEquivalentTaskObjectiveKeys,
} from "@/utils/taskProgressView";
import {
  normalizeKappaLl4Traders,
  type KappaLl4Trader,
} from "@/utils/kappaProgress";
import { getEditionDefaultHideoutLevelKeys } from "@/utils/hideoutProgress";
import {
  fetchCombinedData,
  fetchOverlay,
  resolveEditions,
  loadCombinedCache,
  isCombinedCacheFresh,
  getCombinedCacheDebugInfo,
  getTarkovJsonRequestBaseUrl,
  TARKOV_JSON_API_BASE_URL,
  OVERLAY_URL,
  buildEventTasksFromOverlay,
} from "./services/tarkovApi";
import { loadStorylineData } from "@/services/storylineApi";
import type { StorylineLoadResult } from "@/types/storyline";
import { getStorylineDisplayProgress } from "@/utils/storylinePresentation";
import {
  findKordBreachSeasonBySlug,
  getKordBreachSeason,
  getSeasonPerksPath,
  type KordBreachSeasonId,
} from "@/data/kordBreachModifiers";
import {
  KORD_BREACH_SEASON_STORAGE_KEY,
  parseKordBreachSharedBuild,
  parseStoredKordBreachSeason,
} from "@/utils/kordBreach";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const AUTO_COMPLETION_UNDO_TOAST_PREFIX = "automatic-previous-quest-completion";

// Helper to load data with retry logic for Chrome session restore scenarios
async function loadWithRetry<T>(
  loadFn: () => Promise<T>,
  retries = 3,
  delay = 100,
): Promise<T> {
  let lastError: Error | undefined;
  for (let i = 0; i < retries; i++) {
    try {
      return await loadFn();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (i < retries - 1) {
        await new Promise((r) => setTimeout(r, delay * (i + 1)));
      }
    }
  }
  throw lastError;
}

async function consumeStorylineResetNotice(
  profileId: string,
  preferences: Partial<UserPreferences>,
): Promise<void> {
  if (!preferences.storylineProgressResetNoticePending) return;
  toast.info("Storyline progress updated", {
    description:
      "The checklist now uses live Tarkov.dev objective IDs, so legacy checklist progress was reset. Decision Map progress was kept.",
    duration: 9000,
  });
  if (taskStorage.getProfileId() !== profileId) return;
  await taskStorage.saveUserPreferences({
    storylineProgressResetNoticePending: false,
  });
}
import { Button } from "./components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { TRADER_COLORS } from "./data/traders";
import { Sidebar as LegacySidebar } from "./components/Sidebar";
import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import {
  APP_ANNOUNCEMENTS,
  getVisibleAnnouncements,
} from "@/data/announcements";
// Lazily-loaded heavy views
const FlowView = lazy(() =>
  import("./components/FlowView").then((m) => ({ default: m.FlowView })),
);
const MindMap = lazy(() =>
  import("./components/MindMap").then((m) => ({ default: m.MindMap })),
);
const CheckListView = lazy(() =>
  import("./components/CheckListView").then((m) => ({
    default: m.CheckListView,
  })),
);
const TaskDeskView = lazy(() =>
  import("./components/TaskDeskView").then((m) => ({
    default: m.TaskDeskView,
  })),
);
const CollectorView = lazy(() =>
  import("./components/ItemTrackerView").then((m) => ({
    default: m.CollectorView,
  })),
);
const PrestigesView = lazy(() =>
  import("./components/PrestigesView").then((m) => ({
    default: m.PrestigesView,
  })),
);
const AchievementsView = lazy(() =>
  import("./components/AchievementsView").then((m) => ({
    default: m.AchievementsView,
  })),
);
const StorylineQuestsView = lazy(() =>
  import("./components/StorylineQuestsView").then((m) => ({
    default: m.StorylineQuestsView,
  })),
);
const HideoutRequirementsView = lazy(() =>
  import("./components/HideoutRequirementsView").then((m) => ({
    default: m.HideoutRequirementsView,
  })),
);
const TrackedItemsView = lazy(() =>
  import("./components/TrackedItemsView").then((m) => ({
    default: m.TrackedItemsView,
  })),
);
const StorylineContainer = lazy(() =>
  import("./components/storyline-map").then((m) => ({
    default: m.StorylineContainer,
  })),
);
const CurrentlyWorkingOnView = lazy(() =>
  import("./components/CurrentlyWorkingOnView").then((m) => ({
    default: m.CurrentlyWorkingOnView,
  })),
);
const KordBreachPlanner = lazy(() =>
  import("./components/KordBreachPlanner").then((m) => ({
    default: m.KordBreachPlanner,
  })),
);

function readStoredSeasonPerksSeason(): KordBreachSeasonId {
  try {
    return parseStoredKordBreachSeason(
      window.localStorage.getItem(KORD_BREACH_SEASON_STORAGE_KEY),
    );
  } catch {
    return parseStoredKordBreachSeason(null);
  }
}
const LightkeeperJourney = lazy(() =>
  import("./components/LightkeeperJourney").then((m) => ({
    default: m.LightkeeperJourney,
  })),
);
const KappaJourney = lazy(() =>
  import("./components/KappaJourney").then((m) => ({
    default: m.KappaJourney,
  })),
);
const IcebreakerUnlock = lazy(() =>
  import("./components/IcebreakerUnlock").then((m) => ({
    default: m.IcebreakerUnlock,
  })),
);
import { CommandMenu } from "./components/CommandMenu";
import { NotesWidget } from "./components/NotesWidget";
import { OnboardingModal } from "./components/OnboardingModal";
import { LazyLoadErrorBoundary } from "./components/LazyLoadErrorBoundary";
import { Textarea } from "@/components/ui/textarea";

const SUPPORT_DISCORD_URL = "https://discord.com/invite/3dFmr5qaJK";
const TARKOV_API_OUTAGE_MESSAGE =
  "tarkov.dev's API is currently returning Cloudflare 1102/503 errors. Some quest, achievement, and hideout data may be empty until their API recovers. If we have a cached copy, the app will keep using it.";
const ACTIVE_DATA_RETRY_COOLDOWN_MS = 1000 * 60 * 5;
const PREFETCH_RETRY_COOLDOWN_MS = 1000 * 60 * 30;

type RefreshErrorSource =
  | "manual-refresh"
  | "background-refresh"
  | "initial-fetch"
  | "initialization";

type RefreshErrorDialogState = {
  source: RefreshErrorSource;
  title: string;
  summary: string;
  errorMessage: string;
  reportText: string;
};

type RefreshErrorDialogDebugOptions = {
  source?: RefreshErrorSource;
  message?: string;
  details?: string;
  hasCachedData?: boolean;
};

function getRefreshErrorSourceLabel(source: RefreshErrorSource): string {
  switch (source) {
    case "manual-refresh":
      return "Manual refresh";
    case "background-refresh":
      return "Background refresh";
    case "initial-fetch":
      return "Initial data load";
    case "initialization":
      return "App initialization";
    default:
      return "Refresh";
  }
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  try {
    return JSON.stringify(error);
  } catch {
    return "Unknown error";
  }
}

function getErrorStack(error: unknown): string | null {
  if (!(error instanceof Error)) {
    return null;
  }
  return error.stack ?? null;
}

function getErrorName(error: unknown): string | null {
  return error instanceof Error ? error.name : null;
}

function getErrorCause(error: unknown): { name: string | null; message: string } | null {
  if (!(error instanceof Error) || !("cause" in error)) return null;

  const cause = error.cause;
  if (cause instanceof Error) {
    return {
      name: cause.name,
      message: cause.message,
    };
  }
  if (typeof cause === "string") {
    return {
      name: null,
      message: cause,
    };
  }
  if (cause === undefined || cause === null) return null;

  try {
    return {
      name: null,
      message: JSON.stringify(cause),
    };
  } catch {
    return {
      name: null,
      message: String(cause),
    };
  }
}

function classifyRefreshError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("tarkov json api request failed")) {
    return "tarkov-json-api-network-failure";
  }
  if (normalized.includes("failed to fetch")) {
    return "network-or-cors-fetch-failure";
  }
  if (normalized.includes("http error")) {
    return "upstream-http-error";
  }
  if (
    normalized.includes("cannot read properties") ||
    normalized.includes("undefined") ||
    normalized.includes("null")
  ) {
    return "client-data-shape-error";
  }
  return "unknown";
}

function isTarkovApiOutageError(message: string): boolean {
  const normalized = message.toLowerCase();
  return (
    normalized.includes("json.tarkov.dev") ||
    normalized.includes("tarkov json api request failed") ||
    normalized.includes("status: 503") ||
    normalized.includes("status 503")
  );
}

function buildApiRequestKey(gameMode: GameMode, language: LanguageCode): string {
  return `${gameMode}:${language}`;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy copy path */
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.style.top = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

declare global {
  interface Window {
    showRefreshErrorDialog?: (options?: RefreshErrorDialogDebugOptions) => void;
  }
}

function safeGetLanguage(key: string): LanguageCode {
  if (typeof window === "undefined") return DEFAULT_LANGUAGE;

  try {
    return normalizeLanguage(localStorage.getItem(key));
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

function safeSetLanguage(key: string, value: LanguageCode): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore unavailable storage */
  }
}

function App() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>("");
  const [activeProfileFaction, setActiveProfileFaction] = useState<
    "USEC" | "BEAR" | undefined
  >(undefined);
  const [activeProfileEdition, setActiveProfileEdition] = useState<
    string | undefined
  >(undefined);
  const [activeProfileGameMode, setActiveProfileGameMode] =
    useState<GameMode>(DEFAULT_GAME_MODE);
  const [apiLanguage, setApiLanguage] = useState<LanguageCode>(() =>
    safeGetLanguage(API_LANGUAGE_STORAGE_KEY),
  );
  const apiLanguageRef = useRef(apiLanguage);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [refreshErrorDialog, setRefreshErrorDialog] =
    useState<RefreshErrorDialogState | null>(null);
  const [dismissedAnnouncementIds, setDismissedAnnouncementIds] = useState<
    string[]
  >([]);

  useEffect(() => {
    const nextFaction = profiles.find((p) => p.id === activeProfileId)?.faction;
    setActiveProfileFaction(nextFaction);
  }, [activeProfileId, profiles]);
  useEffect(() => {
    const nextEdition = profiles.find((p) => p.id === activeProfileId)?.edition;
    setActiveProfileEdition(nextEdition);
  }, [activeProfileId, profiles]);
  useEffect(() => {
    const nextGameMode = profiles.find(
      (p) => p.id === activeProfileId,
    )?.gameMode;
    setActiveProfileGameMode(normalizeGameMode(nextGameMode));
  }, [activeProfileId, profiles]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [modeTasksByMode, setModeTasksByMode] = useState<
    Partial<Record<GameMode, Task[]>>
  >({});
  const [prestiges, setPrestiges] = useState<Prestige[]>([]);
  const [prestigeState, setPrestigeState] =
    useState<PrestigeState>(EMPTY_PRESTIGE_STATE);
  const prestigeStateRef = useRef(prestigeState);
  useEffect(() => {
    prestigeStateRef.current = prestigeState;
  }, [prestigeState]);
  const editions = useMemo(() => resolveEditions(overlay), [overlay]);
  const editionOptions = useMemo(
    () => Object.values(editions).sort((a, b) => a.value - b.value),
    [editions],
  );
  const tasks = useMemo(() => {
    let filtered = allTasks;
    if (activeProfileFaction) {
      filtered = filtered.filter(
        (t) =>
          !t.factionName ||
          t.factionName === "Any" ||
          t.factionName === activeProfileFaction,
      );
    }

    if (activeProfileEdition) {
      const currentEdition = editions[activeProfileEdition];
      if (currentEdition) {
        const excluded = new Set(currentEdition.excludedTaskIds ?? []);
        const exclusive = new Set(currentEdition.exclusiveTaskIds ?? []);
        const allExclusive = new Set(
          Object.values(editions).flatMap(
            (edition) => edition.exclusiveTaskIds ?? [],
          ),
        );
        filtered = filtered.filter((task) => {
          if (task.isEvent) return true;
          if (excluded.has(task.id)) return false;
          if (allExclusive.size > 0 && allExclusive.has(task.id)) {
            return exclusive.has(task.id);
          }
          return true;
        });
      }
    }

    if (prestiges.length > 0) {
      const isVisibleAtPrestige = createPrestigeTaskFilter(
        prestiges,
        prestigeState.currentLevel,
      );
      filtered = filtered.filter(isVisibleAtPrestige);
    }

    return filtered;
  }, [
    allTasks,
    activeProfileFaction,
    activeProfileEdition,
    editions,
    prestiges,
    prestigeState.currentLevel,
  ]);
  const [completedTasks, setCompletedTasks] = useState<Set<string>>(new Set());
  const traderImageByName = useMemo(() => {
    const map = new Map<string, string>();
    allTasks.forEach((task) => {
      if (task.trader?.name && task.trader.imageLink) {
        if (!map.has(task.trader.name)) {
          map.set(task.trader.name, task.trader.imageLink);
        }
      }
    });
    return map;
  }, [allTasks]);
  const eventTasks = useMemo(() => {
    if (!overlay) return [];
    return buildEventTasksFromOverlay(overlay).map((task) => ({
      ...task,
      trader: {
        ...task.trader,
        imageLink: traderImageByName.get(task.trader.name),
      },
    }));
  }, [overlay, traderImageByName]);
  const tasksWithEvents = useMemo(() => {
    const baseIds = new Set(tasks.map((task) => task.id));
    const uniqueEvents = eventTasks.filter((task) => !baseIds.has(task.id));
    return [...tasks, ...uniqueEvents];
  }, [tasks, eventTasks]);

  // Diagnostic: detect and log duplicate tasks
  useEffect(() => {
    const idCounts = new Map<string, { count: number; names: string[] }>();
    const nameCounts = new Map<string, { count: number; ids: string[] }>();

    tasksWithEvents.forEach((task) => {
      // Track by ID
      const existing = idCounts.get(task.id);
      if (existing) {
        existing.count++;
        existing.names.push(task.name);
      } else {
        idCounts.set(task.id, { count: 1, names: [task.name] });
      }

      // Track by name
      const existingName = nameCounts.get(task.name);
      if (existingName) {
        existingName.count++;
        existingName.ids.push(task.id);
      } else {
        nameCounts.set(task.name, { count: 1, ids: [task.id] });
      }
    });

    // Log duplicates by ID
    const dupById = Array.from(idCounts.entries()).filter(
      ([, v]) => v.count > 1,
    );
    if (dupById.length > 0) {
      console.warn("[Duplicate Detection] Tasks with duplicate IDs:", dupById);
    }

    // Same name with different IDs is expected (BEAR/USEC variants, branching quests), so keep this quiet.
    const dupByName = Array.from(nameCounts.entries()).filter(
      ([, v]) => v.count > 1,
    );
    if (dupByName.length > 0) {
      console.debug(
        "[Duplicate Detection] Tasks with duplicate names:",
        dupByName,
      );
    }
  }, [tasksWithEvents]);

  const baseTasks = useMemo(
    () => tasks.filter((task) => !task.isEvent),
    [tasks],
  );
  const [completedCollectorItems, setCompletedCollectorItems] = useState<
    Set<string>
  >(new Set());
  const [completedHideoutItems, setCompletedHideoutItems] = useState<
    Set<string>
  >(new Set());
  const [completedHideoutRequirements, setCompletedHideoutRequirements] =
    useState<Set<string>>(new Set());
  const [completedStorylineObjectives, setCompletedStorylineObjectives] =
    useState<Set<string>>(new Set());
  const [completedStorylineMapNodes, setCompletedStorylineMapNodes] = useState<
    Set<string>
  >(new Set());
  const [completedTaskObjectives, setCompletedTaskObjectives] = useState<
    Set<string>
  >(new Set());
  const completedTasksRef = useRef(completedTasks);
  const completedTaskObjectivesRef = useRef(completedTaskObjectives);
  const autoCompletionUndoToastCountRef = useRef(0);
  const [taskObjectiveItemProgress, setTaskObjectiveItemProgress] = useState<
    Record<string, number>
  >({});
  const logicalTaskIdsByTaskId = useMemo(
    () => buildLogicalTaskIdGroups(modeTasksByMode),
    [modeTasksByMode],
  );
  const knownTasksById = useMemo(() => {
    const map = new Map<string, Task>();
    Object.values(modeTasksByMode).forEach((modeTasks) => {
      modeTasks?.forEach((task) => map.set(task.id, task));
    });
    eventTasks.forEach((task) => map.set(task.id, task));
    return map;
  }, [eventTasks, modeTasksByMode]);
  const visibleCompletedTasks = useMemo(
    () => expandCompletedTasks(completedTasks, logicalTaskIdsByTaskId),
    [completedTasks, logicalTaskIdsByTaskId],
  );
  const objectiveEquivalentsByKey = useMemo(
    () =>
      createObjectiveEquivalentsMap(
        modeTasksByMode,
        knownTasksById,
        logicalTaskIdsByTaskId,
      ),
    [knownTasksById, logicalTaskIdsByTaskId, modeTasksByMode],
  );
  const visibleCompletedTaskObjectives = useMemo(
    () =>
      expandCompletedTaskObjectives(
        completedTaskObjectives,
        modeTasksByMode,
        knownTasksById,
        logicalTaskIdsByTaskId,
        objectiveEquivalentsByKey,
      ),
    [
      completedTaskObjectives,
      knownTasksById,
      logicalTaskIdsByTaskId,
      modeTasksByMode,
      objectiveEquivalentsByKey,
    ],
  );
  const [hideoutItemQuantities, setHideoutItemQuantities] = useState<
    Record<string, number>
  >({});
  // Show all traders by default (no hidden traders initially)
  const [hiddenTraders, setHiddenTraders] = useState<Set<string>>(new Set());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isGameModeLoading, setIsGameModeLoading] = useState(false);
  const [isSwitchingMode, setIsSwitchingMode] = useState(false);
  const hasInitializedRef = useRef(false);
  const initStartedRef = useRef(false);
  const lastLoadedGameModeRef = useRef<GameMode | null>(null);
  const lastLoadedLanguageRef = useRef<LanguageCode | null>(null);
  const gameModeRequestRef = useRef(0);
  const storylineRequestRef = useRef(0);
  const activeDataRetryAfterRef = useRef<Record<string, number>>({});
  const prefetchRetryAfterRef = useRef<Record<string, number>>({});
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [progressOpen, setProgressOpen] = useState(false);
  const [showKappa, setShowKappa] = useState(false);
  const [scavKarma, setScavKarma] = useState<number | null>(null);
  const [kappaLl4Traders, setKappaLl4Traders] = useState<
    Set<KappaLl4Trader>
  >(new Set());
  const kappaLl4TradersRef = useRef<Set<KappaLl4Trader>>(new Set());
  const [apiCollectorItems, setApiCollectorItems] =
    useState<CollectorItemsData | null>(null);
  const [storylineData, setStorylineData] =
    useState<StorylineLoadResult | null>(null);
  const [storylineLoading, setStorylineLoading] = useState(false);
  const [storylineError, setStorylineError] = useState<string | null>(null);

  const refreshStorylineData = useCallback(
    async (forceRefresh = false) => {
      if (!activeProfileId) return;
      const requestId = ++storylineRequestRef.current;
      setStorylineLoading(true);
      setStorylineError(null);
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        const result = await loadStorylineData(
          activeProfileGameMode,
          apiLanguage,
          { forceRefresh },
        );
        if (storylineRequestRef.current !== requestId) return;
        setStorylineData(result);
        setStorylineError(
          result.stale
            ? "The live Storyline feed could not be refreshed."
            : null,
        );
      } catch (error) {
        if (storylineRequestRef.current !== requestId) return;
        setStorylineData(null);
        setStorylineError(
          error instanceof Error ? error.message : String(error),
        );
      } finally {
        if (storylineRequestRef.current === requestId) {
          setStorylineLoading(false);
        }
      }
    },
    [activeProfileGameMode, activeProfileId, apiLanguage],
  );

  useEffect(() => {
    setStorylineData(null);
    void refreshStorylineData(false);
  }, [refreshStorylineData]);

  // Transform collector items data to match the expected structure (Patched by Overlay)
  const collectorItems = useMemo(() => {
    // Try API data first (which is already patched by the overlay in tarkovApi.ts)
    if (apiCollectorItems?.data?.task?.objectives) {
      return apiCollectorItems.data.task.objectives.flatMap((objective) =>
        (objective.items || [])
          .filter(
            (item) =>
              typeof item?.name === "string" && item.name.trim().length > 0,
          )
          .map((item) => ({
            name: item.name,
            order: 0,
            img: item.iconLink || "",
            id: item.id || item.name.toLowerCase().replace(/[^a-z0-9]/g, "-"),
          })),
      );
    }

    // Fallback to empty if API fails (could use a global constant if needed)
    return [];
  }, [apiCollectorItems]);

  const [viewMode, setViewMode] = useState<
    | "tree"
    | "grouped"
    | "desk"
    | "collector"
    | "tracked-items"
    | "flow"
    | "prestiges"
    | "achievements"
    | "storyline"
    | "storyline-map"
    | "hideout-requirements"
    | "current"
    | "kord-breach"
    | "lightkeeper"
    | "kappa"
    | "icebreaker"
  >("grouped");
  const [groupBy, setGroupBy] = useState<"trader" | "map">("trader");
  const [collectorGroupBy, setCollectorGroupBy] = useState<
    "collector" | "hideout-stations"
  >("collector");
  const [seasonPerksSeason, setSeasonPerksSeason] =
    useState<KordBreachSeasonId>(readStoredSeasonPerksSeason);
  const [selectedMap, setSelectedMap] = useState<string | null>(null);
  const [playerLevel, setPlayerLevel] = useState<number>(1);

  const handleSetPlayerLevel = useCallback(
    async (level: number) => {
      const safeLevel = Number.isFinite(level) ? Math.max(1, level) : 1;
      setPlayerLevel(safeLevel);
      const profileId = activeProfileId;
      taskStorage.setProfile(profileId);
      await taskStorage.init();
      await taskStorage.saveUserPreferences({ playerLevel: safeLevel });
    },
    [activeProfileId],
  );

  const handleSetScavKarma = useCallback(
    async (value: number | null) => {
      const nextValue =
        typeof value === "number" && Number.isFinite(value) ? value : null;
      setScavKarma(nextValue);
      taskStorage.setProfile(activeProfileId);
      await taskStorage.init();
      await taskStorage.saveUserPreferences({ scavKarma: nextValue });
    },
    [activeProfileId],
  );

  const handleToggleKappaLl4Trader = useCallback(
    async (trader: KappaLl4Trader) => {
      const next = new Set(kappaLl4TradersRef.current);
      if (next.has(trader)) next.delete(trader);
      else next.add(trader);
      kappaLl4TradersRef.current = next;
      setKappaLl4Traders(next);
      taskStorage.setProfile(activeProfileId);
      await taskStorage.init();
      await taskStorage.saveUserPreferences({
        kappaLl4Traders: Array.from(next),
      });
    },
    [activeProfileId],
  );

  useEffect(() => {
    kappaLl4TradersRef.current = kappaLl4Traders;
  }, [kappaLl4Traders]);

  const isMobile = useIsMobile();

  // Always use checklist on mobile
  useEffect(() => {
    if (isMobile) {
      setViewMode((currentView) =>
        currentView === "kord-breach" ||
        currentView === "lightkeeper" ||
        currentView === "kappa" ||
        currentView === "icebreaker" ||
        currentView === "storyline" ||
        currentView === "storyline-map"
          ? currentView
          : "grouped",
      );
    }
  }, [isMobile]);
  const [highlightedTask, setHighlightedTask] = useState<string | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [completedAchievements, setCompletedAchievements] = useState<
    Set<string>
  >(new Set());
  const [hideoutStations, setHideoutStations] = useState<HideoutStation[]>([]);
  const activeEdition = activeProfileEdition
    ? editions[activeProfileEdition]
    : undefined;
  const editionDefaultBuiltLevels = useMemo(
    () => getEditionDefaultHideoutLevelKeys(hideoutStations, activeEdition),
    [activeEdition, hideoutStations],
  );
  const buildRefreshErrorDialogState = useCallback(
    ({
      source,
      errorMessage,
      errorStack,
      errorName,
      errorCause,
      hasCachedData,
      details,
    }: {
      source: RefreshErrorSource;
      errorMessage: string;
      errorStack?: string | null;
      errorName?: string | null;
      errorCause?: { name: string | null; message: string } | null;
      hasCachedData: boolean;
      details?: string;
    }): RefreshErrorDialogState => {
      const tarkovJsonRequestBaseUrl = getTarkovJsonRequestBaseUrl();
      const cache = getCombinedCacheDebugInfo(
        activeProfileGameMode,
        apiLanguage,
      );
      const currentUrl =
        typeof window !== "undefined" ? new URL(window.location.href) : null;
      const report = {
        timestamp: new Date().toISOString(),
        source,
        sourceLabel: getRefreshErrorSourceLabel(source),
        message: errorMessage,
        stack: errorStack ?? null,
        hasCachedData,
        details: details ?? null,
        error: {
          name: errorName ?? null,
          category: classifyRefreshError(errorMessage),
          cause: errorCause ?? null,
        },
        api: {
          tarkovJsonApiRequestBaseUrl: tarkovJsonRequestBaseUrl,
          tarkovJsonApiUpstreamBaseUrl: TARKOV_JSON_API_BASE_URL,
          transport: tarkovJsonRequestBaseUrl.startsWith("/")
            ? "same-origin-dev-proxy"
            : "direct-json-api",
          overlayUrl: OVERLAY_URL,
        },
        build: {
          mode: import.meta.env.MODE,
          dev: import.meta.env.DEV,
          prod: import.meta.env.PROD,
          baseUrl: import.meta.env.BASE_URL,
        },
        runtime: {
          online:
            typeof navigator !== "undefined" ? navigator.onLine : null,
          visibilityState:
            typeof document !== "undefined" ? document.visibilityState : null,
          language:
            typeof navigator !== "undefined" ? navigator.language : null,
          languages:
            typeof navigator !== "undefined" ? navigator.languages : null,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          viewport:
            typeof window !== "undefined"
              ? {
                  width: window.innerWidth,
                  height: window.innerHeight,
                  devicePixelRatio: window.devicePixelRatio,
                }
              : null,
        },
        profileContext: {
          activeProfileId: activeProfileId || null,
          activeProfileGameMode,
          apiLanguage,
          activeProfileFaction: activeProfileFaction ?? null,
          activeProfileEdition: activeProfileEdition ?? null,
          profileCount: profiles.length,
        },
        cache,
        uiState: {
          viewMode,
          groupBy,
          collectorGroupBy,
          selectedMap,
          isLoading,
          isRefreshing,
          isGameModeLoading,
          isSwitchingMode,
          overlayLoaded: Boolean(overlay),
        },
        activeProfileId: activeProfileId || null,
        currentPath:
          typeof window !== "undefined" ? window.location.href : null,
        currentOrigin: currentUrl?.origin ?? null,
        currentPathname: currentUrl?.pathname ?? null,
        userAgent:
          typeof navigator !== "undefined" ? navigator.userAgent : null,
        dataSnapshot: {
          taskCount: allTasks.length,
          visibleTaskCount: tasks.length,
          taskWithEventsCount: tasksWithEvents.length,
          eventTaskCount: eventTasks.length,
          baseTaskCount: baseTasks.length,
          achievementCount: achievements.length,
          hideoutStationCount: hideoutStations.length,
          collectorObjectiveCount:
            apiCollectorItems?.data?.task?.objectives?.length ?? 0,
          completedTaskCount: completedTasksRef.current.size,
          completedTaskObjectiveCount: completedTaskObjectivesRef.current.size,
        },
      };

      return {
        source,
        title: "Data refresh issue",
        summary: isTarkovApiOutageError(errorMessage)
          ? TARKOV_API_OUTAGE_MESSAGE
          : hasCachedData
            ? "The latest Tarkov data could not be refreshed. Your cached data is still available, but it may be stale."
            : "The app could not load fresh Tarkov data, so some views may be empty until the API issue clears.",
        errorMessage,
        reportText: JSON.stringify(report, null, 2),
      };
    },
    [
      achievements.length,
      activeProfileId,
      allTasks.length,
      apiCollectorItems,
      apiLanguage,
      activeProfileEdition,
      activeProfileFaction,
      activeProfileGameMode,
      hideoutStations.length,
      profiles.length,
      tasks.length,
      tasksWithEvents.length,
      eventTasks.length,
      baseTasks.length,
      viewMode,
      groupBy,
      collectorGroupBy,
      selectedMap,
      isLoading,
      isRefreshing,
      isGameModeLoading,
      isSwitchingMode,
      overlay,
    ],
  );
  const reportRefreshError = useCallback(
    (source: RefreshErrorSource, error: unknown, hasCachedData: boolean) => {
      const errorMessage = getErrorMessage(error);
      const errorStack = getErrorStack(error);
      const errorName = getErrorName(error);
      const errorCause = getErrorCause(error);
      setRefreshErrorDialog(
        buildRefreshErrorDialogState({
          source,
          errorMessage,
          errorStack,
          errorName,
          errorCause,
          hasCachedData,
        }),
      );
    },
    [buildRefreshErrorDialogState],
  );
  const applyCombinedData = useCallback(
    (
      payload: {
        tasks: { data: { tasks: Task[] } };
        collectorItems: CollectorItemsData;
        achievements: { data: { achievements: Achievement[] } };
        hideoutStations: { data: { hideoutStations: HideoutStation[] } };
        prestiges?: { data: { prestiges: Prestige[] } };
        overlay?: Overlay;
      },
      gameMode: GameMode,
      language: LanguageCode,
    ) => {
      setAllTasks(payload.tasks.data.tasks);
      setPrestiges(payload.prestiges?.data.prestiges ?? []);
      setApiCollectorItems(payload.collectorItems);
      setAchievements(payload.achievements.data.achievements);
      setHideoutStations(payload.hideoutStations.data.hideoutStations);
      if (payload.overlay) setOverlay(payload.overlay);
      lastLoadedGameModeRef.current = gameMode;
      lastLoadedLanguageRef.current = language;
      setModeTasksByMode((prev) => ({
        ...prev,
        [gameMode]: payload.tasks.data.tasks,
      }));
    },
    [],
  );
  useEffect(() => {
    apiLanguageRef.current = apiLanguage;
    safeSetLanguage(API_LANGUAGE_STORAGE_KEY, apiLanguage);
  }, [apiLanguage]);
  const handleCopyRefreshErrorReport = useCallback(async () => {
    if (!refreshErrorDialog) return;
    const copied = await copyTextToClipboard(refreshErrorDialog.reportText);
    if (copied) {
      toast.success("Error report copied to clipboard");
      return;
    }
    toast.error("Failed to copy error report");
  }, [refreshErrorDialog]);
  useEffect(() => {
    if (typeof window === "undefined") return;

    window.showRefreshErrorDialog = (options = {}) => {
      setRefreshErrorDialog(
        buildRefreshErrorDialogState({
          source: options.source ?? "manual-refresh",
          errorMessage:
            options.message ??
            "Tarkov JSON API error: Manually triggered support dialog preview",
          errorStack: null,
          hasCachedData: options.hasCachedData ?? allTasks.length > 0,
          details:
            options.details ??
            "Manually opened from the browser console for support dialog verification.",
        }),
      );
    };

    return () => {
      delete window.showRefreshErrorDialog;
    };
  }, [allTasks.length, buildRefreshErrorDialogState]);
  const handleRefresh = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const data = await fetchCombinedData(activeProfileGameMode, apiLanguage);
      delete activeDataRetryAfterRef.current[
        buildApiRequestKey(activeProfileGameMode, apiLanguage)
      ];
      applyCombinedData(data, activeProfileGameMode, apiLanguage);
    } catch (err) {
      console.error("Manual refresh error", err);
      reportRefreshError("manual-refresh", err, allTasks.length > 0);
    } finally {
      setIsRefreshing(false);
    }
  }, [
    activeProfileGameMode,
    apiLanguage,
    allTasks.length,
    applyCombinedData,
    reportRefreshError,
  ]);
  const handleQuickImportGameLogs = useCallback(() => {
    window.dispatchEvent(new Event("eft-log-import:quick"));
  }, []);

  const handleDismissAnnouncement = useCallback(
    (announcementId: string) => {
      if (!activeProfileId) return;
      setDismissedAnnouncementIds((current) => {
        if (current.includes(announcementId)) return current;
        const next = [...current, announcementId];
        void (async () => {
          try {
            taskStorage.setProfile(activeProfileId);
            await taskStorage.saveUserPreferences({
              dismissedAnnouncementIds: next,
            });
          } catch (err) {
            console.error("Announcement dismissal save error", err);
          }
        })();
        return next;
      });
    },
    [activeProfileId],
  );

  const loadGameModeData = useCallback(
    async (
      gameMode: GameMode,
      language: LanguageCode = apiLanguageRef.current,
    ) => {
      const requestKey = buildApiRequestKey(gameMode, language);
      const retryAfter = activeDataRetryAfterRef.current[requestKey] ?? 0;
      if (Date.now() < retryAfter) {
        return;
      }

      const requestId = ++gameModeRequestRef.current;
      const cached = loadCombinedCache(gameMode, language);

      setIsGameModeLoading(true);
      setIsSwitchingMode(true);
      if (cached) {
        applyCombinedData(cached, gameMode, language);
      }
      // Don't clear tasks when switching modes - keep old data visible until new data arrives
      // This prevents skeleton flash during mode switch

      if (cached && isCombinedCacheFresh(gameMode, language)) {
        setIsGameModeLoading(false);
        setIsSwitchingMode(false);
        return;
      }

      try {
        const data = await fetchCombinedData(gameMode, language);
        if (gameModeRequestRef.current !== requestId) return;
        delete activeDataRetryAfterRef.current[requestKey];
        applyCombinedData(data, gameMode, language);
      } catch (err) {
        if (gameModeRequestRef.current !== requestId) return;
        activeDataRetryAfterRef.current[requestKey] =
          Date.now() + ACTIVE_DATA_RETRY_COOLDOWN_MS;
        console.error("Game mode data refresh error", err);
        if (!cached && gameMode === "pve") {
          toast.warning("PvE task data is unavailable", {
            description:
              "Falling back to PvP data for now. Please try PvE again later.",
          });
          setActiveProfileGameMode(DEFAULT_GAME_MODE);
        } else if (!cached) {
          reportRefreshError("background-refresh", err, false);
        }
      } finally {
        if (gameModeRequestRef.current === requestId) {
          setIsGameModeLoading(false);
          setIsSwitchingMode(false);
        }
      }
    },
    [applyCombinedData, reportRefreshError],
  );

  // Working on items (currently working towards)
  const [workingOnTasks, setWorkingOnTasks] = useState<Set<string>>(new Set());
  const [workingOnStorylineObjectives, setWorkingOnStorylineObjectives] =
    useState<Set<string>>(new Set());
  const [workingOnCollectorItems, setWorkingOnCollectorItems] = useState<
    Set<string>
  >(new Set());
  const [workingOnHideoutStations, setWorkingOnHideoutStations] = useState<
    Set<string>
  >(new Set());
  const ignoredTasksStorageKey = `ignoredTasks:${activeProfileId}`;
  const [ignoredTasks, setIgnoredTasks] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(ignoredTasksStorageKey);
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(ignoredTasksStorageKey);
      setIgnoredTasks(saved ? new Set(JSON.parse(saved)) : new Set());
    } catch {
      setIgnoredTasks(new Set());
    }
  }, [ignoredTasksStorageKey]);

  // Storyline view state for URL synchronization
  const [storylineView, setStorylineView] = useState<
    "selector" | "ending" | "fullMap"
  >("selector");
  const [selectedEndingId, setSelectedEndingId] = useState<string | null>(null);
  const [isRouteInitialized, setIsRouteInitialized] = useState(false);
  const skipNextPathSyncRef = useRef(false);

  // Lightweight client-side routing for deep links like /Items/CollectorItems?search=...
  function normalizePath(pathname: string) {
    return pathname.replace(/\/+$/, "");
  }
  const buildPath = useCallback(
    (
      nextView: typeof viewMode,
      nextCollectorGroupBy: typeof collectorGroupBy,
      nextStorylineView: "selector" | "ending" | "fullMap",
      nextEndingId: string | null,
      nextSeasonPerksSeason: KordBreachSeasonId,
    ) => {
      if (nextView === "grouped") {
        return "/";
      }
      if (nextView === "desk") {
        return "/Quests/Kanban";
      }
      if (nextView === "tracked-items") {
        return "/Items/TrackedItems";
      }
      if (nextView === "collector") {
        return nextCollectorGroupBy === "hideout-stations"
          ? "/Items/HideoutStations"
          : "/Items/CollectorItems";
      }
      if (nextView === "hideout-requirements") {
        return "/Items/HideoutRequirements";
      }
      if (nextView === "prestiges") {
        return "/Prestiges";
      }
      if (nextView === "achievements") {
        return "/Achievements";
      }
      if (nextView === "storyline") {
        return "/Storyline";
      }
      if (nextView === "storyline-map") {
        if (nextStorylineView === "selector") {
          return "/Storyline/Choose-Ending";
        }
        if (nextStorylineView === "ending" && nextEndingId) {
          return `/Storyline/Ending/${nextEndingId}`;
        }
        if (nextStorylineView === "fullMap") {
          return "/Storyline/Full-Map";
        }
        return "/Storyline/Choose-Ending";
      }
      if (nextView === "flow") {
        return "/Quests/Flow";
      }
      if (nextView === "tree") {
        return "/Quests/Tree";
      }
      if (nextView === "current") {
        return "/Current";
      }
      if (nextView === "kord-breach") {
        return getSeasonPerksPath(nextSeasonPerksSeason);
      }
      if (nextView === "lightkeeper") {
        return "/Lightkeeper";
      }
      if (nextView === "kappa") {
        return "/Kappa";
      }
      if (nextView === "icebreaker") {
        return "/Icebreaker";
      }
      return "/";
    },
    [],
  );
  function parsePath(pathname: string) {
    const parts = normalizePath(pathname)
      .split("/")
      .filter(Boolean)
      .map((p) => p.toLowerCase());
    // Defaults
    let nextView: typeof viewMode = "grouped";
    let nextCollectorGroupBy: typeof collectorGroupBy | undefined;
    let nextSeasonPerksSeason: KordBreachSeasonId | undefined;
    let nextStorylineView: "selector" | "ending" | "fullMap" | undefined;
    let nextEndingId: string | undefined;

    if (parts.length === 0) {
      // root -> default to Quests Checklist
      nextView = "grouped";
    } else if (parts[0] === "quests") {
      if (parts[1] === "desk" || parts[1] === "kanban") {
        nextView = "desk";
      } else {
        // Both /Quests and /Quests/Checklist route to grouped checklist
        nextView = "grouped";
      }
    } else if (parts[0] === "items") {
      if (!parts[1] || parts[1] === "trackeditems") {
        nextView = "tracked-items";
      } else {
        nextView = "collector";
      }
      if (parts[1] === "collectoritems") nextCollectorGroupBy = "collector";
      else if (parts[1] === "hideoutstations")
        nextCollectorGroupBy = "hideout-stations";
      else if (parts[1] === "hideoutrequirements")
        nextView = "hideout-requirements";
    } else if (parts[0] === "prestiges") {
      nextView = "prestiges";
    } else if (parts[0] === "achievements") {
      nextView = "achievements";
    } else if (parts[0] === "storyline") {
      if (parts[1] === "choose-ending" || parts[1] === "map") {
        nextView = "storyline-map";
        nextStorylineView = "selector";
      } else if (parts[1] === "ending" && parts[2]) {
        nextView = "storyline-map";
        nextStorylineView = "ending";
        nextEndingId = parts[2];
      } else if (parts[1] === "full-map") {
        nextView = "storyline-map";
        nextStorylineView = "fullMap";
      } else {
        nextView = "storyline";
      }
    } else if (parts[0] === "current") {
      nextView = "current";
    } else if (parts[0] === "season-perks") {
      nextView = "kord-breach";
      nextSeasonPerksSeason = findKordBreachSeasonBySlug(parts[1]);
    } else if (parts[0] === "kord-breach") {
      // Legacy route: links shared before Season 2 were Season 1 builds.
      nextView = "kord-breach";
      nextSeasonPerksSeason = "season-1";
    } else if (parts[0] === "lightkeeper") {
      nextView = "lightkeeper";
    } else if (parts[0] === "kappa") {
      nextView = "kappa";
    } else if (parts[0] === "icebreaker") {
      nextView = "icebreaker";
    }

    return {
      nextView,
      nextCollectorGroupBy,
      nextStorylineView,
      nextEndingId,
      nextSeasonPerksSeason,
    };
  }
  // Centralized path builder for lightweight client-side routing.

  // On initial load + popstate: sync state from URL path
  useEffect(() => {
    const applyFromLocation = () => {
      skipNextPathSyncRef.current = true;
      const legacyParams = new URLSearchParams(window.location.search);
      if (legacyParams.get("taskFilter") === "lightkeeper") {
        window.history.replaceState(null, "", "/Lightkeeper?path=quests");
      }
      const { pathname } = window.location;
      const {
        nextView,
        nextCollectorGroupBy,
        nextStorylineView,
        nextEndingId,
        nextSeasonPerksSeason,
      } = parsePath(pathname);
      setViewMode(nextView);
      if (nextCollectorGroupBy) setCollectorGroupBy(nextCollectorGroupBy);
      if (nextView === "kord-breach") {
        // Bare /Season-Perks and legacy /Kord-Breach resolve to a season URL.
        const season = nextSeasonPerksSeason ?? readStoredSeasonPerksSeason();
        setSeasonPerksSeason(season);
        const canonicalPath = getSeasonPerksPath(season);
        if (normalizePath(pathname) !== canonicalPath) {
          window.history.replaceState(
            null,
            "",
            `${canonicalPath}${window.location.search}`,
          );
        }
      }
      if (nextView === "storyline-map" && nextStorylineView) {
        setStorylineView(nextStorylineView);
        setSelectedEndingId(nextEndingId || null);
      } else {
        setStorylineView("selector");
        setSelectedEndingId(null);
      }
    };
    applyFromLocation();
    // Normalize legacy checklist routes to root (default view), preserving query
    const { pathname: initialPathname, search: initialSearch } =
      window.location;
    if (/^\/(quests\/(checklist)?)\/?$/i.test(initialPathname)) {
      window.history.replaceState(null, "", `/${initialSearch}`);
    }
    setIsRouteInitialized(true);
    const onPop = () => applyFromLocation();
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When state changes via UI, update the path (preserving existing query string like ?search=...)
  useEffect(() => {
    if (!isRouteInitialized) return;
    if (skipNextPathSyncRef.current) {
      skipNextPathSyncRef.current = false;
      return;
    }

    const nextPath = buildPath(
      viewMode,
      collectorGroupBy,
      storylineView,
      selectedEndingId,
      seasonPerksSeason,
    );
    const current = normalizePath(window.location.pathname);
    if (normalizePath(nextPath) !== current) {
      // Clear query string (e.g., ?search=...) when navigating to a new view/tab
      window.history.pushState(null, "", nextPath);
    }
  }, [
    isRouteInitialized,
    buildPath,
    viewMode,
    groupBy,
    collectorGroupBy,
    storylineView,
    selectedEndingId,
    seasonPerksSeason,
  ]);

  const handleOpenStorylineMap = useCallback(() => {
    setStorylineView("fullMap");
    setSelectedEndingId(null);
    setViewMode("storyline-map");
  }, []);

  const handleOpenStorylineEndings = useCallback(() => {
    setStorylineView("selector");
    setSelectedEndingId(null);
    setViewMode("storyline-map");
  }, []);

  const usesViewportCanvas = viewMode === "storyline-map";
  const usesViewportFrame =
    usesViewportCanvas ||
    viewMode === "lightkeeper" ||
    viewMode === "kappa" ||
    viewMode === "icebreaker";
  const isKordBreachView = viewMode === "kord-breach";
  const isLightkeeperView = viewMode === "lightkeeper";
  const isKappaView = viewMode === "kappa";
  const isIcebreakerView = viewMode === "icebreaker";
  const isFullWidthView =
    isKordBreachView ||
    isLightkeeperView ||
    isKappaView ||
    isIcebreakerView;

  // Note: preserve query params (e.g., ?tasksSearch=...) to enable deep links
  // When navigating between views we already replace the path without query above.

  const handleToggleAchievement = useCallback(
    async (id: string) => {
      if (!activeProfileId) return;
      const next = new Set(completedAchievements);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      setCompletedAchievements(next);
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        await taskStorage.saveCompletedAchievements(next);
      } catch (err) {
        console.error("Save achievements error", err);
      }
    },
    [completedAchievements, activeProfileId],
  );

  const handleToggleStorylineObjective = useCallback(
    async (id: string, relatedObjectiveIds: string[] = [id]) => {
      if (!activeProfileId) return;
      const next = new Set(completedStorylineObjectives);
      const objectiveIds = relatedObjectiveIds.length
        ? relatedObjectiveIds
        : [id];
      const allCompleted = objectiveIds.every((objectiveId) =>
        next.has(objectiveId),
      );
      objectiveIds.forEach((objectiveId) => {
        if (allCompleted) next.delete(objectiveId);
        else next.add(objectiveId);
      });
      setCompletedStorylineObjectives(next);
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        await taskStorage.saveCompletedStorylineObjectives(next);
      } catch (err) {
        console.error("Save storyline objectives error", err);
      }
    },
    [completedStorylineObjectives, activeProfileId],
  );

  const handleSetCompletedStorylineObjectives = useCallback(
    async (objectives: Set<string>) => {
      if (!activeProfileId) return;
      setCompletedStorylineObjectives(objectives);
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        await taskStorage.saveCompletedStorylineObjectives(objectives);
      } catch (err) {
        console.error("Save storyline objectives error", err);
      }
    },
    [activeProfileId],
  );

  const handleToggleStorylineMapNode = useCallback(
    async (id: string) => {
      if (!activeProfileId) return;
      const next = new Set(completedStorylineMapNodes);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      setCompletedStorylineMapNodes(next);
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        await taskStorage.saveCompletedStorylineMapNodes(next);
      } catch (err) {
        console.error("Save storyline map nodes error", err);
      }
    },
    [completedStorylineMapNodes, activeProfileId],
  );

  const totalQuests = baseTasks.length;
  const completedQuests = baseTasks.filter((task) =>
    visibleCompletedTasks.has(task.id),
  ).length;

  // Calculate API-backed Storyline progress using visible objective groups.
  const { totalStorylineObjectives, completedStorylineCount } = useMemo(() => {
    const progress = getStorylineDisplayProgress(
      storylineData?.chapters ?? [],
      completedStorylineObjectives,
    );
    return {
      totalStorylineObjectives: progress.total,
      completedStorylineCount: progress.completed,
    };
  }, [completedStorylineObjectives, storylineData]);

  // Build progress data for QuestProgressPanel
  const traderProgress = useMemo(() => {
    type TP = { completed: number; total: number; imageLink?: string };
    const map = Object.fromEntries(
      Object.keys(TRADER_COLORS).map((name) => [
        name,
        { completed: 0, total: 0, imageLink: undefined } as TP,
      ]),
    ) as Record<keyof typeof TRADER_COLORS, TP>;

    baseTasks.forEach(({ trader: { name, imageLink }, id }) => {
      if (map[name]) {
        map[name].total++;
        if (visibleCompletedTasks.has(id)) {
          map[name].completed++;
        }
        // Store the imageLink from the first task we encounter for this trader
        if (!map[name].imageLink && imageLink) {
          map[name].imageLink = imageLink;
        }
      }
    });

    return Object.entries(map).map(
      ([name, { completed, total, imageLink }]) => ({
        id: name.toLowerCase().replace(/\s+/g, "-"),
        name,
        completed,
        total,
        color: TRADER_COLORS[name as keyof typeof TRADER_COLORS] || "#6b7280",
        imageLink,
      }),
    );
  }, [baseTasks, visibleCompletedTasks]);

  // Derived lists for sidebar
  const traderList = useMemo(() => Object.keys(TRADER_COLORS), []);

  // Profile actions
  const handleSwitchProfile = useCallback(
    async (id: string) => {
      if (!id || id === activeProfileId) return;
      setActiveProfileIdLS(id);
      setActiveProfileId(id);
      const profile = getProfiles().find((p) => p.id === id);
      setActiveProfileFaction(profile?.faction);
      setActiveProfileEdition(profile?.edition);
      setActiveProfileGameMode(normalizeGameMode(profile?.gameMode));
      try {
        try {
          (document.activeElement as HTMLElement | null)?.blur?.();
        } catch {
          /* ignore blur errors */
        }
        taskStorage.setProfile(id);
        await taskStorage.init();

        // Load all data with retry logic for reliability
        const loadResults = await Promise.allSettled([
          loadWithRetry(() => taskStorage.loadCompletedTasks()),
          loadWithRetry(() => taskStorage.loadCompletedCollectorItems()),
          loadWithRetry(() => taskStorage.loadCompletedHideoutItems()),
          loadWithRetry(() => taskStorage.loadCompletedHideoutRequirements()),
          loadWithRetry(() => taskStorage.loadCompletedAchievements()),
          loadWithRetry(() => taskStorage.loadCompletedStorylineObjectives()),
          loadWithRetry(() => taskStorage.loadCompletedStorylineMapNodes()),
          loadWithRetry(() => taskStorage.loadCompletedTaskObjectives()),
          loadWithRetry(() => taskStorage.loadTaskObjectiveItemProgress()),
          loadWithRetry(() => taskStorage.loadHideoutItemQuantities()),
          loadWithRetry(() => taskStorage.loadWorkingOnItems()),
        ]);

        const [
          savedTasksResult,
          savedCollectorItemsResult,
          savedHideoutItemsResult,
          savedHideoutRequirementsResult,
          savedAchievementsResult,
          savedStorylineObjectivesResult,
          savedStorylineMapNodesResult,
          savedTaskObjectivesResult,
          savedTaskObjectiveItemProgressResult,
          savedHideoutItemQuantitiesResult,
          savedWorkingOnItemsResult,
        ] = loadResults;

        const savedTasks =
          savedTasksResult.status === "fulfilled"
            ? savedTasksResult.value
            : new Set<string>();
        const savedCollectorItems =
          savedCollectorItemsResult.status === "fulfilled"
            ? savedCollectorItemsResult.value
            : new Set<string>();
        const savedHideoutItems =
          savedHideoutItemsResult.status === "fulfilled"
            ? savedHideoutItemsResult.value
            : new Set<string>();
        const savedHideoutRequirements =
          savedHideoutRequirementsResult.status === "fulfilled"
            ? savedHideoutRequirementsResult.value
            : new Set<string>();
        const savedAchievements =
          savedAchievementsResult.status === "fulfilled"
            ? savedAchievementsResult.value
            : new Set<string>();
        const savedStorylineObjectives =
          savedStorylineObjectivesResult.status === "fulfilled"
            ? savedStorylineObjectivesResult.value
            : new Set<string>();
        const savedStorylineMapNodes =
          savedStorylineMapNodesResult.status === "fulfilled"
            ? savedStorylineMapNodesResult.value
            : new Set<string>();
        const savedTaskObjectives =
          savedTaskObjectivesResult.status === "fulfilled"
            ? savedTaskObjectivesResult.value
            : new Set<string>();
        const savedTaskObjectiveItemProgress =
          savedTaskObjectiveItemProgressResult.status === "fulfilled"
            ? savedTaskObjectiveItemProgressResult.value
            : {};
        const savedHideoutItemQuantities =
          savedHideoutItemQuantitiesResult.status === "fulfilled"
            ? savedHideoutItemQuantitiesResult.value
            : {};
        const savedWorkingOnItems =
          savedWorkingOnItemsResult.status === "fulfilled"
            ? savedWorkingOnItemsResult.value
            : {
                tasks: new Set<string>(),
                storylineObjectives: new Set<string>(),
                collectorItems: new Set<string>(),
                hideoutStations: new Set<string>(),
              };

        setCompletedTasks(savedTasks);
        setCompletedCollectorItems(savedCollectorItems);
        setCompletedHideoutItems(savedHideoutItems);
        setCompletedHideoutRequirements(savedHideoutRequirements);
        setCompletedAchievements(savedAchievements);
        setCompletedStorylineObjectives(savedStorylineObjectives);
        setCompletedStorylineMapNodes(savedStorylineMapNodes);
        setCompletedTaskObjectives(savedTaskObjectives);
        setTaskObjectiveItemProgress(savedTaskObjectiveItemProgress);
        setHideoutItemQuantities(savedHideoutItemQuantities);
        setWorkingOnTasks(savedWorkingOnItems.tasks);
        setWorkingOnStorylineObjectives(
          savedWorkingOnItems.storylineObjectives,
        );
        setWorkingOnCollectorItems(savedWorkingOnItems.collectorItems);
        setWorkingOnHideoutStations(savedWorkingOnItems.hideoutStations);
        // Load player level from user preferences
        const savedPrefs = await taskStorage.loadUserPreferences();
        await consumeStorylineResetNotice(id, savedPrefs);
        setDismissedAnnouncementIds(savedPrefs.dismissedAnnouncementIds ?? []);
        setScavKarma(
          typeof savedPrefs.scavKarma === "number"
            ? savedPrefs.scavKarma
            : null,
        );
        setKappaLl4Traders(
          new Set(normalizeKappaLl4Traders(savedPrefs.kappaLl4Traders)),
        );
        const loadedLevel = Number(savedPrefs.playerLevel);
        if (Number.isFinite(loadedLevel)) {
          setPlayerLevel(Math.max(1, loadedLevel));
        } else {
          setPlayerLevel(1);
        }
        // Notify components like NotesWidget to update their per-profile state
        window.dispatchEvent(new Event("taskTracker:profileChanged"));
      } catch (e) {
        console.error("Switch profile error", e);
      }
    },
    [activeProfileId],
  );

  const handleUpdateFaction = useCallback(
    (id: string, faction: "USEC" | "BEAR") => {
      updateProfileFaction(id, faction);
      setProfiles(getProfiles());
      if (id === activeProfileId) {
        setActiveProfileFaction(faction);
      }
    },
    [activeProfileId],
  );

  const handleUpdateEdition = useCallback(
    (id: string, edition: string) => {
      updateProfileEdition(id, edition);
      setProfiles(getProfiles());
      if (id === activeProfileId) {
        setActiveProfileEdition(edition);
      }
    },
    [activeProfileId],
  );

  const handleUpdateGameMode = useCallback(
    (id: string, gameMode: GameMode) => {
      const normalizedGameMode = normalizeGameMode(gameMode);
      updateProfileGameMode(id, normalizedGameMode);
      setProfiles(getProfiles());
      if (id === activeProfileId) {
        setActiveProfileGameMode(normalizedGameMode);
      }
    },
    [activeProfileId],
  );

  const handleCreateProfile = useCallback(
    async (name?: string) => {
      const p = createProfile(name || "New Character");
      setProfiles(getProfiles());
      await handleSwitchProfile(p.id);
    },
    [handleSwitchProfile],
  );

  const handleRenameProfile = useCallback((id: string, name: string) => {
    renameProfile(id, name);
    setProfiles(getProfiles());
  }, []);

  const handleDeleteProfile = useCallback(
    async (id: string) => {
      const wasActive = id === activeProfileId;
      deleteProfile(id);
      const updated = getProfiles();
      setProfiles(updated);
      const nextActive = wasActive ? getActiveProfileId() : activeProfileId;
      if (wasActive) await handleSwitchProfile(nextActive);
    },
    [activeProfileId, handleSwitchProfile],
  );
  const mapList = useMemo(() => {
    const set = new Set<string>();
    tasksWithEvents.forEach((t) => {
      if (t.map?.name) set.add(t.map.name);
      t.maps?.forEach((map) => {
        if (map.name) set.add(map.name);
      });
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [tasksWithEvents]);

  // Calculate Kappa task totals
  const { totalKappaTasks, completedKappaTasks } = useMemo(() => {
    const kappaTasks = baseTasks.filter((task) => task.kappaRequired);

    return {
      totalKappaTasks: kappaTasks.length,
      completedKappaTasks: kappaTasks.filter((task) =>
        visibleCompletedTasks.has(task.id),
      ).length,
    };
  }, [baseTasks, visibleCompletedTasks]);

  useEffect(() => {
    if (initStartedRef.current) return;
    initStartedRef.current = true;

    const init = async () => {
      let resolvedInitialGameMode = DEFAULT_GAME_MODE;
      let resolvedInitialLanguage = apiLanguageRef.current;

      try {
        let overlayLoaded = false;

        // Request persistent storage to prevent browser from clearing IndexedDB
        if (navigator.storage && navigator.storage.persist) {
          const isPersisted = await navigator.storage.persisted();
          if (!isPersisted) {
            await navigator.storage.persist();
          }
        }

        const ensured = ensureProfiles();
        setProfiles(ensured.profiles);
        setActiveProfileId(ensured.activeId);
        const initialGameMode = normalizeGameMode(
          ensured.profiles.find((profile) => profile.id === ensured.activeId)
            ?.gameMode,
        );
        const initialLanguage = apiLanguageRef.current;
        resolvedInitialGameMode = initialGameMode;
        resolvedInitialLanguage = initialLanguage;
        setActiveProfileGameMode(initialGameMode);

        await AutoBackupService.createBackup(
          ensured.profiles,
          ensured.activeId,
          "startup-safety",
        );

        // One-time migrate legacy single-DB data into the first profile
        await migrateLegacyDataIfNeeded(ensured.activeId);

        // Migrate any data from "default" database (edge case from race conditions)
        await migrateDefaultDbIfNeeded(ensured.activeId);

        // Migrate legacy unscoped UI prefs to active profile if present
        try {
          const lvl = localStorage.getItem("taskTracker_playerLevel");
          const lvlScoped = localStorage.getItem(
            `taskTracker_playerLevel::${ensured.activeId}`,
          );
          if (lvl && !lvlScoped)
            localStorage.setItem(
              `taskTracker_playerLevel::${ensured.activeId}`,
              lvl,
            );
        } catch {
          /* ignore legacy migration errors */
        }
        try {
          const en = localStorage.getItem("taskTracker_enableLevelFilter");
          const enScoped = localStorage.getItem(
            `taskTracker_enableLevelFilter::${ensured.activeId}`,
          );
          if (en && !enScoped)
            localStorage.setItem(
              `taskTracker_enableLevelFilter::${ensured.activeId}`,
              en,
            );
        } catch {
          /* ignore legacy migration errors */
        }
        try {
          const sc = localStorage.getItem("taskTracker_showCompleted");
          const scScoped = localStorage.getItem(
            `taskTracker_showCompleted::${ensured.activeId}`,
          );
          if (sc && !scScoped)
            localStorage.setItem(
              `taskTracker_showCompleted::${ensured.activeId}`,
              sc,
            );
        } catch {
          /* ignore legacy migration errors */
        }

        taskStorage.setProfile(ensured.activeId);
        await taskStorage.init();

        // Load all data with retry logic for Chrome session restore scenarios
        // This ensures that if IndexedDB isn't immediately ready, we retry
        const loadResults = await Promise.allSettled([
          loadWithRetry(() => taskStorage.loadCompletedTasks(), 3, 100),
          loadWithRetry(
            () => taskStorage.loadCompletedCollectorItems(),
            3,
            100,
          ),
          loadWithRetry(() => taskStorage.loadCompletedHideoutItems(), 3, 100),
          loadWithRetry(
            () => taskStorage.loadCompletedHideoutRequirements(),
            3,
            100,
          ),
          loadWithRetry(() => taskStorage.loadCompletedAchievements(), 3, 100),
          loadWithRetry(
            () => taskStorage.loadCompletedStorylineObjectives(),
            3,
            100,
          ),
          loadWithRetry(
            () => taskStorage.loadCompletedStorylineMapNodes(),
            3,
            100,
          ),
          loadWithRetry(
            () => taskStorage.loadCompletedTaskObjectives(),
            3,
            100,
          ),
          loadWithRetry(
            () => taskStorage.loadTaskObjectiveItemProgress(),
            3,
            100,
          ),
          loadWithRetry(() => taskStorage.loadHideoutItemQuantities(), 3, 100),
          loadWithRetry(() => taskStorage.loadWorkingOnItems(), 3, 100),
        ]);

        // Extract results with error logging
        const [
          savedTasksResult,
          savedCollectorItemsResult,
          savedHideoutItemsResult,
          savedHideoutRequirementsResult,
          savedAchievementsResult,
          savedStorylineObjectivesResult,
          savedStorylineMapNodesResult,
          savedTaskObjectivesResult,
          savedTaskObjectiveItemProgressResult,
          savedHideoutItemQuantitiesResult,
          savedWorkingOnItemsResult,
        ] = loadResults;

        const savedTasks =
          savedTasksResult.status === "fulfilled"
            ? savedTasksResult.value
            : new Set<string>();
        if (savedTasksResult.status === "rejected") {
          console.error(
            "[Init] Failed to load completed tasks:",
            savedTasksResult.reason,
          );
        }

        const savedCollectorItems =
          savedCollectorItemsResult.status === "fulfilled"
            ? savedCollectorItemsResult.value
            : new Set<string>();
        if (savedCollectorItemsResult.status === "rejected") {
          console.error(
            "[Init] Failed to load collector items:",
            savedCollectorItemsResult.reason,
          );
        }

        const savedHideoutItems =
          savedHideoutItemsResult.status === "fulfilled"
            ? savedHideoutItemsResult.value
            : new Set<string>();
        if (savedHideoutItemsResult.status === "rejected") {
          console.error(
            "[Init] Failed to load hideout items:",
            savedHideoutItemsResult.reason,
          );
        }

        const savedHideoutRequirements =
          savedHideoutRequirementsResult.status === "fulfilled"
            ? savedHideoutRequirementsResult.value
            : new Set<string>();
        if (savedHideoutRequirementsResult.status === "rejected") {
          console.error(
            "[Init] Failed to load completed hideout requirements:",
            savedHideoutRequirementsResult.reason,
          );
        }

        const savedAchievements =
          savedAchievementsResult.status === "fulfilled"
            ? savedAchievementsResult.value
            : new Set<string>();
        if (savedAchievementsResult.status === "rejected") {
          console.error(
            "[Init] Failed to load achievements:",
            savedAchievementsResult.reason,
          );
        }

        const savedStorylineObjectives =
          savedStorylineObjectivesResult.status === "fulfilled"
            ? savedStorylineObjectivesResult.value
            : new Set<string>();
        if (savedStorylineObjectivesResult.status === "rejected") {
          console.error(
            "[Init] Failed to load storyline objectives:",
            savedStorylineObjectivesResult.reason,
          );
        }

        const savedStorylineMapNodes =
          savedStorylineMapNodesResult.status === "fulfilled"
            ? savedStorylineMapNodesResult.value
            : new Set<string>();
        if (savedStorylineMapNodesResult.status === "rejected") {
          console.error(
            "[Init] Failed to load storyline map nodes:",
            savedStorylineMapNodesResult.reason,
          );
        }

        const savedTaskObjectives =
          savedTaskObjectivesResult.status === "fulfilled"
            ? savedTaskObjectivesResult.value
            : new Set<string>();
        if (savedTaskObjectivesResult.status === "rejected") {
          console.error(
            "[Init] Failed to load task objectives:",
            savedTaskObjectivesResult.reason,
          );
        }

        const savedTaskObjectiveItemProgress =
          savedTaskObjectiveItemProgressResult.status === "fulfilled"
            ? savedTaskObjectiveItemProgressResult.value
            : {};
        if (savedTaskObjectiveItemProgressResult.status === "rejected") {
          console.error(
            "[Init] Failed to load task objective item progress:",
            savedTaskObjectiveItemProgressResult.reason,
          );
        }

        const savedHideoutItemQuantities =
          savedHideoutItemQuantitiesResult.status === "fulfilled"
            ? savedHideoutItemQuantitiesResult.value
            : {};
        if (savedHideoutItemQuantitiesResult.status === "rejected") {
          console.error(
            "[Init] Failed to load hideout item quantities:",
            savedHideoutItemQuantitiesResult.reason,
          );
        }

        const savedWorkingOnItems =
          savedWorkingOnItemsResult.status === "fulfilled"
            ? savedWorkingOnItemsResult.value
            : {
                tasks: new Set<string>(),
                storylineObjectives: new Set<string>(),
                collectorItems: new Set<string>(),
                hideoutStations: new Set<string>(),
              };
        if (savedWorkingOnItemsResult.status === "rejected") {
          console.error(
            "[Init] Failed to load working on items:",
            savedWorkingOnItemsResult.reason,
          );
        }

        setCompletedTasks(savedTasks);
        setCompletedCollectorItems(savedCollectorItems);
        setCompletedHideoutItems(savedHideoutItems);
        setCompletedHideoutRequirements(savedHideoutRequirements);
        setCompletedAchievements(savedAchievements);
        setCompletedStorylineObjectives(savedStorylineObjectives);
        setCompletedStorylineMapNodes(savedStorylineMapNodes);
        setCompletedTaskObjectives(savedTaskObjectives);
        setTaskObjectiveItemProgress(savedTaskObjectiveItemProgress);
        setHideoutItemQuantities(savedHideoutItemQuantities);
        setWorkingOnTasks(savedWorkingOnItems.tasks);
        setWorkingOnStorylineObjectives(
          savedWorkingOnItems.storylineObjectives,
        );
        setWorkingOnCollectorItems(savedWorkingOnItems.collectorItems);
        setWorkingOnHideoutStations(savedWorkingOnItems.hideoutStations);

        console.log("[Init] Data loaded successfully:", {
          tasks: savedTasks.size,
          collectorItems: savedCollectorItems.size,
          hideoutItems: savedHideoutItems.size,
          achievements: savedAchievements.size,
          storylineObjectives: savedStorylineObjectives.size,
          profileId: ensured.activeId,
        });
        // Load player level from user preferences (with migration from localStorage)
        const savedPrefs = await taskStorage.loadUserPreferences();
        await consumeStorylineResetNotice(ensured.activeId, savedPrefs);
        setDismissedAnnouncementIds(savedPrefs.dismissedAnnouncementIds ?? []);
        setScavKarma(
          typeof savedPrefs.scavKarma === "number"
            ? savedPrefs.scavKarma
            : null,
        );
        setKappaLl4Traders(
          new Set(normalizeKappaLl4Traders(savedPrefs.kappaLl4Traders)),
        );
        let loadedLevel = Number(savedPrefs.playerLevel);
        if (!Number.isFinite(loadedLevel)) {
          // Migrate from localStorage if exists
          try {
            const lsLevel = localStorage.getItem(
              `taskTracker_playerLevel::${ensured.activeId}`,
            );
            if (lsLevel) {
              loadedLevel = Number(lsLevel);
              if (Number.isFinite(loadedLevel)) {
                await taskStorage.saveUserPreferences({
                  playerLevel: Math.max(1, loadedLevel),
                });
                localStorage.removeItem(
                  `taskTracker_playerLevel::${ensured.activeId}`,
                );
              }
            }
          } catch {
            /* ignore migration errors */
          }
        }
        if (Number.isFinite(loadedLevel)) {
          setPlayerLevel(Math.max(1, loadedLevel));
        } else {
          setPlayerLevel(1);
        }

        // Load cached API data instantly if present
        const cached = loadCombinedCache(initialGameMode, initialLanguage);
        if (cached) {
          applyCombinedData(cached, initialGameMode, initialLanguage);
          setIsLoading(false);
        }

        const needsRefresh = !isCombinedCacheFresh(
          initialGameMode,
          initialLanguage,
        );
        if (needsRefresh) {
          // Refresh in background; if no cache, this awaits to ensure UI has data
          try {
            const data = await fetchCombinedData(
              initialGameMode,
              initialLanguage,
            );
            applyCombinedData(data, initialGameMode, initialLanguage);
            overlayLoaded = true;
          } catch (err) {
            console.error("API refresh error", err);
            activeDataRetryAfterRef.current[
              buildApiRequestKey(initialGameMode, initialLanguage)
            ] = Date.now() + ACTIVE_DATA_RETRY_COOLDOWN_MS;
            reportRefreshError("background-refresh", err, Boolean(cached));
            if (!cached) {
              // No cache and API failed → empty state
              setAllTasks([]);
              setApiCollectorItems(null);
              setAchievements([]);
            }
          } finally {
            if (!cached) setIsLoading(false);
          }
        } else if (!cached) {
          // Fresh cache was missing but TTL says fresh (edge) → fetch to populate and render
          try {
            const data = await fetchCombinedData(
              initialGameMode,
              initialLanguage,
            );
            applyCombinedData(data, initialGameMode, initialLanguage);
            overlayLoaded = true;
          } catch (err) {
            console.error("API fetch error", err);
            activeDataRetryAfterRef.current[
              buildApiRequestKey(initialGameMode, initialLanguage)
            ] = Date.now() + ACTIVE_DATA_RETRY_COOLDOWN_MS;
            reportRefreshError("initial-fetch", err, false);
            setAllTasks([]);
            setApiCollectorItems(null);
            setAchievements([]);
          } finally {
            setIsLoading(false);
          }
        }

        // If cache existed and was fresh, we're already rendered; nothing more to do.
        if (cached && !needsRefresh) {
          // noop
        }
        if (!overlayLoaded) {
          try {
            const overlayData = await fetchOverlay();
            setOverlay(overlayData);
          } catch (err) {
            console.warn("Overlay fetch error", err);
          }
        }
        // Ensure loading state is always cleared after initialization
        hasInitializedRef.current = true;
        setIsLoading(false);
      } catch (err) {
        console.error("Init error", err);
        reportRefreshError(
          "initialization",
          err,
          Boolean(
            loadCombinedCache(resolvedInitialGameMode, resolvedInitialLanguage),
          ),
        );
        // Ensure UI doesn't get stuck loading on init errors
        hasInitializedRef.current = true;
        setIsLoading(false);
      }
    };
    void init();
  }, [applyCombinedData, reportRefreshError]);

  useEffect(() => {
    if (!hasInitializedRef.current || !activeProfileId || isLoading) return;
    if (
      lastLoadedGameModeRef.current === activeProfileGameMode &&
      lastLoadedLanguageRef.current === apiLanguage
    ) {
      return;
    }
    void loadGameModeData(activeProfileGameMode, apiLanguage);
  }, [
    activeProfileGameMode,
    activeProfileId,
    apiLanguage,
    isLoading,
    loadGameModeData,
  ]);

  useEffect(() => {
    if (
      !hasInitializedRef.current ||
      !activeProfileId ||
      isLoading ||
      isGameModeLoading
    ) {
      return;
    }

    let cancelled = false;
    getInactiveGameModes(activeProfileGameMode).forEach((inactiveGameMode) => {
      const cached = loadCombinedCache(inactiveGameMode, apiLanguage);
      if (cached) {
        setModeTasksByMode((prev) => ({
          ...prev,
          [inactiveGameMode]: cached.tasks.data.tasks,
        }));
      }
      if (isCombinedCacheFresh(inactiveGameMode, apiLanguage)) return;

      const requestKey = buildApiRequestKey(inactiveGameMode, apiLanguage);
      const retryAfter = prefetchRetryAfterRef.current[requestKey] ?? 0;
      if (Date.now() < retryAfter) return;

      void fetchCombinedData(inactiveGameMode, apiLanguage)
        .then((data) => {
          if (cancelled) return;
          delete prefetchRetryAfterRef.current[requestKey];
          setModeTasksByMode((prev) => ({
            ...prev,
            [inactiveGameMode]: data.tasks.data.tasks,
          }));
        })
        .catch((err) => {
          if (!cancelled) {
            prefetchRetryAfterRef.current[requestKey] =
              Date.now() + PREFETCH_RETRY_COOLDOWN_MS;
            console.warn("Inactive game mode prefetch error", err);
          }
        });
    });

    return () => {
      cancelled = true;
    };
  }, [
    activeProfileGameMode,
    activeProfileId,
    apiLanguage,
    isGameModeLoading,
    isLoading,
  ]);

  // Validate and cleanup orphaned working-on task IDs
  // This runs after tasks are loaded to detect any saved task IDs that no longer exist
  useEffect(() => {
    if (!activeProfileId || allTasks.length === 0 || workingOnTasks.size === 0)
      return;

    const taskIdSet = new Set(allTasks.map((t) => t.id));
    const orphanedIds: string[] = [];

    workingOnTasks.forEach((taskId) => {
      if (!taskIdSet.has(taskId)) {
        orphanedIds.push(taskId);
      }
    });

    if (orphanedIds.length > 0) {
      // Build debug info for user reports (shown when they click "Copy details")
      const debugInfo = {
        timestamp: new Date().toISOString(),
        orphanedTaskIds: orphanedIds,
        availableTaskCount: allTasks.length,
        workingOnCount: workingOnTasks.size,
        message:
          "These task IDs were marked as 'working on' but no longer exist in the task list.",
      };

      console.warn(
        `[WorkingOn] Cleaning up ${orphanedIds.length} orphaned task(s)`,
      );

      // Show toast notification with copy button
      toast.warning(
        `${orphanedIds.length} task${orphanedIds.length > 1 ? "s" : ""} removed from "Working On"`,
        {
          description:
            "Some tasks no longer exist (possibly ended events or data changes).",
          duration: 10000,
          action: {
            label: "Copy details",
            onClick: () => {
              navigator.clipboard
                .writeText(JSON.stringify(debugInfo, null, 2))
                .then(() => {
                  toast.success("Debug info copied to clipboard!");
                })
                .catch(() => {
                  toast.error("Failed to copy to clipboard");
                });
            },
          },
        },
      );

      // Auto-cleanup: remove orphaned IDs from working-on set
      const cleanedTasks = new Set(workingOnTasks);
      orphanedIds.forEach((id) => cleanedTasks.delete(id));
      setWorkingOnTasks(cleanedTasks);

      // Persist the cleaned state
      taskStorage.setProfile(activeProfileId);
      taskStorage.init().then(() => {
        taskStorage.saveWorkingOnItems({
          tasks: cleanedTasks,
          storylineObjectives: workingOnStorylineObjectives,
          collectorItems: workingOnCollectorItems,
          hideoutStations: workingOnHideoutStations,
        });
        console.info(
          `[WorkingOn] Cleaned up ${orphanedIds.length} orphaned task(s) from storage.`,
        );
      });
    }
  }, [
    activeProfileId,
    allTasks,
    workingOnTasks,
    workingOnStorylineObjectives,
    workingOnCollectorItems,
    workingOnHideoutStations,
  ]);

  // // Persist playerLevel to IndexedDB when it changes
  // useEffect(() => {
  //   if (!activeProfileId) return;
  //   taskStorage.saveUserPreferences({ playerLevel }).catch(() => {
  //     // ignore persistence errors
  //   });
  // }, [playerLevel, activeProfileId]);

  // Per-profile prestige state (current prestige, manual roubles and skills)
  useEffect(() => {
    if (!activeProfileId) return;
    let cancelled = false;
    const refresh = async () => {
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        const state = await loadPrestigeState(activeProfileGameMode);
        if (cancelled) return;
        prestigeStateRef.current = state;
        setPrestigeState(state);
      } catch (e) {
        console.error("Prestige state load error", e);
        if (!cancelled) setPrestigeState(EMPTY_PRESTIGE_STATE);
      }
    };

    void refresh();
    const handler = () => void refresh();
    window.addEventListener(PRESTIGE_UPDATED_EVENT, handler);
    return () => {
      cancelled = true;
      window.removeEventListener(PRESTIGE_UPDATED_EVENT, handler);
    };
  }, [activeProfileId, activeProfileGameMode]);

  const handleUpdatePrestigeState = useCallback(
    async (update: Partial<PrestigeState>) => {
      const next = { ...prestigeStateRef.current, ...update };
      prestigeStateRef.current = next;
      setPrestigeState(next);
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        await savePrestigeState(next, activeProfileGameMode);
      } catch (e) {
        console.error("Prestige state save error", e);
      }
    },
    [activeProfileId, activeProfileGameMode],
  );

  const allTasksById = useMemo(
    () => new Map(allTasks.map((task) => [task.id, task])),
    [allTasks],
  );

  const prestigeTrackerState = useMemo<PrestigeTrackerState>(
    () => ({
      playerLevel,
      completedTasks: visibleCompletedTasks,
      completedTaskObjectives: visibleCompletedTaskObjectives,
      tasksById: allTasksById,
      hideoutStations,
      hideout: {
        completedItems: completedHideoutItems,
        itemQuantities: hideoutItemQuantities,
        completedRequirements: completedHideoutRequirements,
        editionDefaultBuiltLevels,
      },
      manual: prestigeState,
    }),
    [
      allTasksById,
      completedHideoutItems,
      completedHideoutRequirements,
      editionDefaultBuiltLevels,
      hideoutItemQuantities,
      hideoutStations,
      playerLevel,
      prestigeState,
      visibleCompletedTaskObjectives,
      visibleCompletedTasks,
    ],
  );

  const nextPrestigeProgress = useMemo(() => {
    const next = getNextPrestige(prestiges, prestigeState.currentLevel);
    return next ? evaluatePrestige(next, prestigeTrackerState) : null;
  }, [prestigeState.currentLevel, prestigeTrackerState, prestiges]);

  // Per-rarity rows for the right rail, only on the Achievements page.
  const achievementBreakdown = useMemo<AchievementBreakdownRow[] | undefined>(() => {
    if (viewMode !== "achievements") return undefined;
    return groupAchievementsByRarity(achievements).map(({ key, label, items }) => ({
      key,
      label,
      total: items.length,
      completed: items.filter((a) => completedAchievements.has(a.id)).length,
    }));
  }, [viewMode, achievements, completedAchievements]);

  const prestigeBadges = useMemo(() => {
    const toBadge = (prestige?: Prestige | null): PrestigeBadge | null =>
      prestige
        ? {
            name: prestige.name,
            level: prestige.prestigeLevel,
            imageLink: prestige.imageLink ?? prestige.iconLink,
          }
        : null;
    return {
      current: toBadge(
        prestiges.find(
          (prestige) => prestige.prestigeLevel === prestigeState.currentLevel,
        ),
      ),
      next: toBadge(nextPrestigeProgress?.prestige),
    };
  }, [nextPrestigeProgress, prestigeState.currentLevel, prestiges]);

  const handleOpenPrestiges = useCallback(() => {
    setViewMode("prestiges");
    setProgressOpen(false);
  }, []);

  const showAutoCompletionUndoToast = useCallback(
    (params: {
      clickedTaskId: string;
      clickedTaskName: string;
      autoCompletedTaskIds: string[];
      previousCompletedTasks: Set<string>;
      previousCompletedTaskObjectives: Set<string>;
    }) => {
      const toastId = `${AUTO_COMPLETION_UNDO_TOAST_PREFIX}-${Date.now()}-${autoCompletionUndoToastCountRef.current++}`;
      taskToastManager.add({
        id: toastId,
        title: `Backfilled previous quests for ${params.clickedTaskName}`,
        description: `${params.autoCompletedTaskIds.length} previous ${
          params.autoCompletedTaskIds.length === 1 ? "quest" : "quests"
        } completed automatically.`,
        data: {
          backfilledTasks: buildBackfilledTaskToastItems(
            params.autoCompletedTaskIds,
            knownTasksById,
          ),
        },
        actionProps: {
          children: "Undo",
          onClick: async () => {
            const nextTasks = new Set(completedTasksRef.current);
            const nextTaskObjectives = new Set(
              completedTaskObjectivesRef.current,
            );
            params.autoCompletedTaskIds.forEach((taskId) => {
              if (!params.previousCompletedTasks.has(taskId)) {
                nextTasks.delete(taskId);
              }
            });
            Array.from(nextTaskObjectives).forEach((objectiveKey) => {
              if (!params.previousCompletedTaskObjectives.has(objectiveKey)) {
                nextTaskObjectives.delete(objectiveKey);
              }
            });
            const undoState = completeTaskOnly({
              taskId: params.clickedTaskId,
              tasks: tasksWithEvents,
              knownTasksById,
              completedTasks: nextTasks,
              completedTaskObjectives: nextTaskObjectives,
              logicalTaskIdsByTaskId,
            });

            taskToastManager.close(toastId);
            completedTasksRef.current = undoState.completedTasks;
            completedTaskObjectivesRef.current =
              undoState.completedTaskObjectives;
            setCompletedTasks(undoState.completedTasks);
            setCompletedTaskObjectives(undoState.completedTaskObjectives);
            try {
              taskStorage.setProfile(activeProfileId);
              await taskStorage.init();
              await Promise.all([
                taskStorage.saveCompletedTasks(undoState.completedTasks),
                taskStorage.saveCompletedTaskObjectives(
                  undoState.completedTaskObjectives,
                ),
              ]);
            } catch (err) {
              console.error("Undo save error", err);
            }
          },
        },
      });
    },
    [activeProfileId, knownTasksById, logicalTaskIdsByTaskId, tasksWithEvents],
  );

  const handleToggleComplete = useCallback(
    async (taskId: string) => {
      if (!activeProfileId) return; // Don't save if profile not initialized
      const equivalentTaskIds = getEquivalentTaskIds(
        taskId,
        logicalTaskIdsByTaskId,
      );
      const previousCompletedTasks = new Set(completedTasks);
      const previousCompletedTaskObjectives = new Set(completedTaskObjectives);
      const completionParams = {
        taskId,
        tasks: tasksWithEvents,
        knownTasksById,
        completedTasks,
        completedTaskObjectives,
        logicalTaskIdsByTaskId,
      };
      let next: Set<string>;
      let nextTaskObjectives: Set<string>;
      let autoCompletedTaskIds: string[] = [];

      if (equivalentTaskIds.some((id) => completedTasks.has(id))) {
        const uncompleted = uncompleteTask(completionParams);
        next = uncompleted.completedTasks;
        nextTaskObjectives = uncompleted.completedTaskObjectives;
      } else {
        const completed = completeTaskWithDependencies(completionParams);
        next = completed.completedTasks;
        nextTaskObjectives = completed.completedTaskObjectives;
        autoCompletedTaskIds = completed.autoCompletedTaskIds;
      }
      setCompletedTasks(next);
      setCompletedTaskObjectives(nextTaskObjectives);
      completedTasksRef.current = next;
      completedTaskObjectivesRef.current = nextTaskObjectives;

      if (autoCompletedTaskIds.length > 0) {
        const taskName =
          knownTasksById.get(taskId)?.name ??
          tasksWithEvents.find((task) => task.id === taskId)?.name ??
          "selected quest";
        showAutoCompletionUndoToast({
          clickedTaskId: taskId,
          clickedTaskName: taskName,
          autoCompletedTaskIds,
          previousCompletedTasks,
          previousCompletedTaskObjectives,
        });
      }

      try {
        // Ensure taskStorage is using the correct profile before saving
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        await Promise.all([
          taskStorage.saveCompletedTasks(next),
          taskStorage.saveCompletedTaskObjectives(nextTaskObjectives),
        ]);
      } catch (err) {
        console.error("Save error", err);
      }
    },
    [
      activeProfileId,
      completedTaskObjectives,
      completedTasks,
      knownTasksById,
      logicalTaskIdsByTaskId,
      showAutoCompletionUndoToast,
      tasksWithEvents,
    ],
  );

  // Sidebar trader filter: multi-select toggle
  const handleToggleTraderVisibility = useCallback(
    (trader: string) => {
      const next = new Set(hiddenTraders);
      if (next.has(trader)) next.delete(trader);
      else next.add(trader);
      setHiddenTraders(next);
      setViewMode("grouped");
    },
    [hiddenTraders],
  );
  const handleClearTraderFilter = useCallback(() => {
    setHiddenTraders(new Set());
  }, []);
  const handleSelectMap = useCallback((map: string | null) => {
    setSelectedMap(map);
    setViewMode("grouped");
  }, []);

  // Focus mode derived state and setter for clearer UX
  const focusMode: "all" | "kappa" = showKappa ? "kappa" : "all";

  const handleSetFocus = useCallback(
    (mode: "all" | "kappa") => {
      if (mode === "kappa") {
        setShowKappa(true);
      } else {
        setShowKappa(false);
      }
    },
    [],
  );

  const handleToggleCollectorItem = useCallback(
    async (itemName: string) => {
      if (!activeProfileId) return;
      const next = new Set(completedCollectorItems);
      if (next.has(itemName)) {
        next.delete(itemName);
      } else {
        next.add(itemName);
      }
      setCompletedCollectorItems(next);
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        await taskStorage.saveCompletedCollectorItems(next);
      } catch (err) {
        console.error("Save collector items error", err);
      }
    },
    [completedCollectorItems, activeProfileId],
  );

  const handleToggleHideoutItem = useCallback(
    async (itemKey: string) => {
      if (!activeProfileId) return;
      const next = new Set(completedHideoutItems);
      if (next.has(itemKey)) {
        next.delete(itemKey);
      } else {
        next.add(itemKey);
      }
      setCompletedHideoutItems(next);
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        await taskStorage.saveCompletedHideoutItems(next);
      } catch (err) {
        console.error("Save hideout items error", err);
      }
    },
    [completedHideoutItems, activeProfileId],
  );

  const handleSetHideoutItems = useCallback(
    async (items: Set<string>) => {
      if (!activeProfileId) return;
      setCompletedHideoutItems(items);
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        await taskStorage.saveCompletedHideoutItems(items);
      } catch (err) {
        console.error("Save hideout items error", err);
      }
    },
    [activeProfileId],
  );

  const handleSetHideoutRequirements = useCallback(
    async (requirements: Set<string>) => {
      if (!activeProfileId) return;
      setCompletedHideoutRequirements(requirements);
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        await taskStorage.saveCompletedHideoutRequirements(requirements);
      } catch (err) {
        console.error("Save hideout requirements error", err);
      }
    },
    [activeProfileId],
  );

  const syncTaskCompletionFromObjectives = useCallback(
    (
      taskId: string,
      currentCompletedTasks: Set<string>,
      wasAllObjectivesCompleted: boolean,
      isAllObjectivesCompleted: boolean,
    ): { completedTasks: Set<string>; autoCompletedTaskIds: string[] } => {
      const task = tasksWithEvents.find((entry) => entry.id === taskId);
      if (!task || !task.objectives || task.objectives.length === 0) {
        return { completedTasks: currentCompletedTasks, autoCompletedTaskIds: [] };
      }

      const nextCompletedTasks = new Set(currentCompletedTasks);
      const autoCompletedTaskIds = new Set<string>();
      if (isAllObjectivesCompleted) {
        const depMap = buildTaskDependencyMap(tasksWithEvents);
        const deps = getAllDependencies(taskId, depMap);
        [taskId, ...deps].forEach((id) => {
          if (id !== taskId) {
            getEquivalentTaskIds(id, logicalTaskIdsByTaskId).forEach(
              (equivalentTaskId) => {
                if (!currentCompletedTasks.has(equivalentTaskId)) {
                  autoCompletedTaskIds.add(equivalentTaskId);
                }
              },
            );
          }
          getEquivalentTaskIds(id, logicalTaskIdsByTaskId).forEach(
            (equivalentTaskId) => nextCompletedTasks.add(equivalentTaskId),
          );
        });
      } else if (wasAllObjectivesCompleted) {
        getEquivalentTaskIds(taskId, logicalTaskIdsByTaskId).forEach((id) =>
          nextCompletedTasks.delete(id),
        );
      }

      return {
        completedTasks: nextCompletedTasks,
        autoCompletedTaskIds: Array.from(autoCompletedTaskIds),
      };
    },
    [logicalTaskIdsByTaskId, tasksWithEvents],
  );

  useEffect(() => {
    completedTasksRef.current = completedTasks;
  }, [completedTasks]);

  useEffect(() => {
    completedTaskObjectivesRef.current = completedTaskObjectives;
  }, [completedTaskObjectives]);

  const areAllTaskObjectivesCompleted = useCallback(
    (taskId: string, objectiveProgress: Set<string>): boolean => {
      const task = tasksWithEvents.find((entry) => entry.id === taskId);
      if (!task || !task.objectives || task.objectives.length === 0) {
        return false;
      }

      const objectiveKeys = buildTaskObjectiveKeys(task);
      return objectiveKeys.every((objectiveKey, index) =>
        task.objectives?.[index]?.optional ||
        isTaskObjectiveCompleted(
          objectiveProgress,
          objectiveKey,
          buildTaskObjectiveFallbackKeys(task, index, objectiveKey),
        ),
      );
    },
    [tasksWithEvents],
  );

  const handleToggleTaskObjective = useCallback(
    async (
      taskId: string,
      objectiveKey: string,
      legacyObjectiveKey?: string | string[],
      syncTaskCompletion = true,
    ) => {
      if (!activeProfileId) return;

      const next = new Set(completedTaskObjectives);
      const previousCompletedTasks = new Set(completedTasks);
      const previousCompletedTaskObjectives = new Set(completedTaskObjectives);
      const wasAllObjectivesCompleted = areAllTaskObjectivesCompleted(
        taskId,
        visibleCompletedTaskObjectives,
      );
      const equivalentObjectiveKeys = getEquivalentTaskObjectiveKeys(
        taskId,
        objectiveKey,
        knownTasksById,
        logicalTaskIdsByTaskId,
      );
      const equivalentLegacyObjectiveKeys =
        (Array.isArray(legacyObjectiveKey)
          ? legacyObjectiveKey
          : legacyObjectiveKey
            ? [legacyObjectiveKey]
            : []
        ).flatMap((key) =>
          getEquivalentLegacyTaskObjectiveKeys(
            taskId,
            key,
            logicalTaskIdsByTaskId,
          ),
        );
      const equivalentKeys = [
        ...equivalentObjectiveKeys,
        ...equivalentLegacyObjectiveKeys,
      ];
      const isAlreadyCompleted = equivalentKeys.some((key) =>
        visibleCompletedTaskObjectives.has(key),
      );
      if (isAlreadyCompleted) {
        equivalentKeys.forEach((key) => next.delete(key));
      } else {
        equivalentKeys.forEach((key) => next.add(key));
      }

      const nextVisibleTaskObjectives = expandCompletedTaskObjectives(
        next,
        modeTasksByMode,
        knownTasksById,
        logicalTaskIdsByTaskId,
        objectiveEquivalentsByKey,
      );
      const isAllObjectivesCompleted = areAllTaskObjectivesCompleted(
        taskId,
        nextVisibleTaskObjectives,
      );
      const completionSync = syncTaskCompletion
        ? syncTaskCompletionFromObjectives(
            taskId,
            completedTasks,
            wasAllObjectivesCompleted,
            isAllObjectivesCompleted,
          )
        : { completedTasks, autoCompletedTaskIds: [] };
      const nextCompletedTasks = completionSync.completedTasks;
      setCompletedTaskObjectives(next);
      setCompletedTasks(nextCompletedTasks);
      completedTasksRef.current = nextCompletedTasks;
      completedTaskObjectivesRef.current = next;
      if (completionSync.autoCompletedTaskIds.length > 0) {
        const taskName =
          knownTasksById.get(taskId)?.name ??
          tasksWithEvents.find((task) => task.id === taskId)?.name ??
          "selected quest";
        showAutoCompletionUndoToast({
          clickedTaskId: taskId,
          clickedTaskName: taskName,
          autoCompletedTaskIds: completionSync.autoCompletedTaskIds,
          previousCompletedTasks,
          previousCompletedTaskObjectives,
        });
      }
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        await Promise.all([
          taskStorage.saveCompletedTaskObjectives(next),
          taskStorage.saveCompletedTasks(nextCompletedTasks),
        ]);
      } catch (err) {
        console.error("Save task objectives error", err);
      }
    },
    [
      completedTaskObjectives,
      completedTasks,
      activeProfileId,
      areAllTaskObjectivesCompleted,
      knownTasksById,
      logicalTaskIdsByTaskId,
      modeTasksByMode,
      objectiveEquivalentsByKey,
      showAutoCompletionUndoToast,
      syncTaskCompletionFromObjectives,
      tasksWithEvents,
      visibleCompletedTaskObjectives,
    ],
  );

  const handleUpdateTaskObjectiveItemProgress = useCallback(
    (
      objectiveItemKey: string,
      count: number,
      legacyObjectiveItemKey?: string | string[],
    ) => {
      if (!activeProfileId) return;
      setTaskObjectiveItemProgress((prev) => {
        const next = { ...prev };
        if (count <= 0) {
          delete next[objectiveItemKey];
          const legacyKeys = Array.isArray(legacyObjectiveItemKey)
            ? legacyObjectiveItemKey
            : legacyObjectiveItemKey
              ? [legacyObjectiveItemKey]
              : [];
          legacyKeys.forEach((key) => {
            delete next[key];
          });
        } else {
          next[objectiveItemKey] = count;
          const legacyKeys = Array.isArray(legacyObjectiveItemKey)
            ? legacyObjectiveItemKey
            : legacyObjectiveItemKey
              ? [legacyObjectiveItemKey]
              : [];
          legacyKeys.forEach((key) => {
            next[key] = count;
          });
        }
        taskStorage.setProfile(activeProfileId);
        taskStorage
          .init()
          .then(() => taskStorage.saveTaskObjectiveItemProgress(next))
          .catch((err) => {
            console.error("Save task objective item progress error", err);
          });
        return next;
      });
    },
    [activeProfileId],
  );

  const handleUpdateHideoutItemQuantity = useCallback(
    (itemKey: string, count: number) => {
      if (!activeProfileId) return;
      setHideoutItemQuantities((prev) => {
        const next = { ...prev };
        if (count <= 0) delete next[itemKey];
        else next[itemKey] = count;
        taskStorage.setProfile(activeProfileId);
        taskStorage
          .init()
          .then(() => taskStorage.saveHideoutItemQuantities(next))
          .catch((err) => {
            console.error("Save hideout item quantities error", err);
          });
        return next;
      });
    },
    [activeProfileId],
  );

  const handleSetHideoutItemQuantities = useCallback(
    (quantities: Record<string, number>) => {
      if (!activeProfileId) return;
      setHideoutItemQuantities(quantities);
      taskStorage.setProfile(activeProfileId);
      taskStorage
        .init()
        .then(() => taskStorage.saveHideoutItemQuantities(quantities))
        .catch((err) => {
          console.error("Save hideout item quantities error", err);
        });
    },
    [activeProfileId],
  );

  // Working on toggle handlers
  const handleToggleWorkingOnTask = useCallback(
    async (taskId: string) => {
      if (!activeProfileId) return;
      const next = new Set(workingOnTasks);
      if (next.has(taskId)) {
        next.delete(taskId);
      } else {
        next.add(taskId);
      }
      setWorkingOnTasks(next);
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        await taskStorage.saveWorkingOnItems({
          tasks: next,
          storylineObjectives: workingOnStorylineObjectives,
          collectorItems: workingOnCollectorItems,
          hideoutStations: workingOnHideoutStations,
        });
      } catch (err) {
        console.error("Save working on items error", err);
      }
    },
    [
      workingOnTasks,
      workingOnStorylineObjectives,
      workingOnCollectorItems,
      workingOnHideoutStations,
      activeProfileId,
    ],
  );

  const handleToggleIgnoredTask = useCallback(
    async (taskId: string) => {
      const next = new Set(ignoredTasks);
      if (next.has(taskId)) {
        next.delete(taskId);
      } else {
        next.add(taskId);
      }
      setIgnoredTasks(next);
      try {
        localStorage.setItem(
          ignoredTasksStorageKey,
          JSON.stringify(Array.from(next)),
        );
      } catch (err) {
        console.error("Save ignored tasks error", err);
      }
    },
    [ignoredTasks, ignoredTasksStorageKey],
  );

  const handleToggleWorkingOnStorylineObjective = useCallback(
    async (
      objectiveId: string,
      relatedObjectiveIds: string[] = [objectiveId],
    ) => {
      if (!activeProfileId) return;
      const next = new Set(workingOnStorylineObjectives);
      const objectiveIds = relatedObjectiveIds.length
        ? relatedObjectiveIds
        : [objectiveId];
      const isWorkingOnGroup = objectiveIds.some((id) => next.has(id));
      if (isWorkingOnGroup) {
        objectiveIds.forEach((id) => next.delete(id));
      } else {
        next.add(objectiveId);
      }
      setWorkingOnStorylineObjectives(next);
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        await taskStorage.saveWorkingOnItems({
          tasks: workingOnTasks,
          storylineObjectives: next,
          collectorItems: workingOnCollectorItems,
          hideoutStations: workingOnHideoutStations,
        });
      } catch (err) {
        console.error("Save working on items error", err);
      }
    },
    [
      workingOnTasks,
      workingOnStorylineObjectives,
      workingOnCollectorItems,
      workingOnHideoutStations,
      activeProfileId,
    ],
  );

  const handleToggleWorkingOnHideoutStation = useCallback(
    async (stationKey: string) => {
      if (!activeProfileId) return;
      const next = new Set(workingOnHideoutStations);
      if (next.has(stationKey)) {
        next.delete(stationKey);
      } else {
        next.add(stationKey);
      }
      setWorkingOnHideoutStations(next);
      try {
        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();
        await taskStorage.saveWorkingOnItems({
          tasks: workingOnTasks,
          storylineObjectives: workingOnStorylineObjectives,
          collectorItems: workingOnCollectorItems,
          hideoutStations: next,
        });
      } catch (err) {
        console.error("Save working on items error", err);
      }
    },
    [
      workingOnTasks,
      workingOnStorylineObjectives,
      workingOnCollectorItems,
      workingOnHideoutStations,
      activeProfileId,
    ],
  );

  const handleResetProgress = useCallback(
    async (
      options?: import("@/components/SelectiveResetDialog").ResetOptions,
    ) => {
      if (!activeProfileId) return;

      // Determine which areas to reset (all if no options provided)
      const resetAll = !options;
      const resetStorylineQuests = resetAll || options.storylineQuests;
      const resetNormalTasks = resetAll || options.normalTasks;
      const resetHideoutItems = resetAll || options.hideoutItems;
      const resetCollectorItems = resetAll || options.collectorItems;
      const resetAchievements = resetAll || options.achievements;
      const resetPrestiges = resetAll || options.prestiges;
      const resetWorkingOnItems = resetAll || options.workingOnItems;
      const resetTrackedItems = resetAll || options.trackedItems;

      try {
        await AutoBackupService.createBackup(
          getProfiles(),
          activeProfileId,
          "before-reset",
          { force: true },
        );

        // Reset state for selected areas
        if (resetNormalTasks) setCompletedTasks(new Set());
        if (resetNormalTasks || resetTrackedItems)
          setTaskObjectiveItemProgress({});
        if (resetCollectorItems || resetTrackedItems)
          setCompletedCollectorItems(new Set());
        if (resetHideoutItems) {
          setCompletedHideoutItems(new Set());
          setCompletedHideoutRequirements(new Set());
        }
        if (resetHideoutItems || resetTrackedItems)
          setHideoutItemQuantities({});
        if (resetTrackedItems) setCompletedTaskObjectives(new Set());
        if (resetAchievements) setCompletedAchievements(new Set());
        if (resetStorylineQuests) {
          setCompletedStorylineObjectives(new Set());
          setCompletedStorylineMapNodes(new Set());
        }
        if (resetWorkingOnItems) {
          setWorkingOnTasks(new Set());
          setWorkingOnStorylineObjectives(new Set());
          setWorkingOnCollectorItems(new Set());
          setWorkingOnHideoutStations(new Set());
        }

        taskStorage.setProfile(activeProfileId);
        await taskStorage.init();

        // Save empty sets for selected areas
        if (resetNormalTasks) await taskStorage.saveCompletedTasks(new Set());
        if (resetNormalTasks || resetTrackedItems)
          await taskStorage.saveTaskObjectiveItemProgress({});
        if (resetCollectorItems || resetTrackedItems)
          await taskStorage.saveCompletedCollectorItems(new Set());
        if (resetHideoutItems) {
          await taskStorage.saveCompletedHideoutItems(new Set());
          await taskStorage.saveCompletedHideoutRequirements(new Set());
        }
        if (resetHideoutItems || resetTrackedItems)
          await taskStorage.saveHideoutItemQuantities({});
        if (resetTrackedItems)
          await taskStorage.saveCompletedTaskObjectives(new Set());
        if (resetAchievements)
          await taskStorage.saveCompletedAchievements(new Set());
        if (resetStorylineQuests) {
          await taskStorage.saveCompletedStorylineObjectives(new Set());
          await taskStorage.saveCompletedStorylineMapNodes(new Set());
        }
        if (resetWorkingOnItems) {
          await taskStorage.clearWorkingOnItems();
        }

        // Clear manual prestige inputs. A full reset wipes every mode; starting
        // a new prestige run only clears this mode and keeps the reached level.
        if (resetAll) {
          await taskStorage.clearAllPrestigeProgress();
          window.dispatchEvent(new Event(PRESTIGE_UPDATED_EVENT));
        } else if (resetPrestiges) {
          await savePrestigeState(
            {
              ...EMPTY_PRESTIGE_STATE,
              currentLevel: prestigeStateRef.current.currentLevel,
            },
            activeProfileGameMode,
          );
          window.dispatchEvent(new Event(PRESTIGE_UPDATED_EVENT));
        }

        // Reset player level filter state only if resetting all or normal tasks
        if (resetAll || resetNormalTasks) {
          setKappaLl4Traders(new Set());
          await taskStorage.saveUserPreferences({
            playerLevel: 1,
            enableLevelFilter: false,
            kappaLl4Traders: [],
            ...(resetAll
              ? { scavKarma: null, icebreakerProgress: [] }
              : {}),
          });
          if (resetAll) setScavKarma(null);
          window.dispatchEvent(new Event("taskTracker:reset"));
        }
      } catch (err) {
        console.error("Reset error", err);
      }
    },
    [activeProfileId, activeProfileGameMode],
  );

  const handleStartNewPrestige = useCallback(
    async (
      targetLevel: number,
      options: import("@/components/SelectiveResetDialog").ResetOptions,
    ) => {
      const maxLevel = Math.max(
        0,
        ...prestiges.map((prestige) => prestige.prestigeLevel),
      );
      const level = Math.min(Math.max(0, targetLevel), maxLevel);
      // Set the level first so a prestige reset keeps it.
      await handleUpdatePrestigeState({ currentLevel: level });
      if (Object.values(options).some(Boolean)) {
        await handleResetProgress(options);
      }
    },
    [handleResetProgress, handleUpdatePrestigeState, prestiges],
  );

  // Check if onboarding should be shown (only once)
  useEffect(() => {
    const onboardingShown = localStorage.getItem(
      "taskTracker_onboarding_shown",
    );
    // Someone opening a shared perk build should see the build, not the tour.
    const season = findKordBreachSeasonBySlug(
      window.location.pathname.split("/")[2],
    );
    const isSharedBuild =
      season !== undefined &&
      parseKordBreachSharedBuild(
        window.location.search,
        getKordBreachSeason(season).personalModifiers,
      ).length > 0;
    if (!onboardingShown && !isLoading && !isSharedBuild) {
      setShowOnboarding(true);
    }
  }, [isLoading]);

  const handleCloseOnboarding = useCallback(() => {
    setShowOnboarding(false);
    localStorage.setItem("taskTracker_onboarding_shown", "true");
  }, []);

  // Handler for when import completes - reload all data from IndexedDB
  const handleImportComplete = useCallback(async () => {
    try {
      // Load all data with explicit error handling for each type
      const loadResults = await Promise.allSettled([
        taskStorage.loadCompletedTasks(),
        taskStorage.loadCompletedCollectorItems(),
        taskStorage.loadCompletedHideoutItems(),
        taskStorage.loadCompletedHideoutRequirements(),
        taskStorage.loadCompletedAchievements(),
        taskStorage.loadCompletedStorylineObjectives(),
        taskStorage.loadCompletedStorylineMapNodes(),
        taskStorage.loadCompletedTaskObjectives(),
        taskStorage.loadTaskObjectiveItemProgress(),
        taskStorage.loadHideoutItemQuantities(),
      ]);

      const [
        savedTasksResult,
        savedCollectorItemsResult,
        savedHideoutItemsResult,
        savedHideoutRequirementsResult,
        savedAchievementsResult,
        savedStorylineObjectivesResult,
        savedStorylineMapNodesResult,
        savedTaskObjectivesResult,
        savedTaskObjectiveItemProgressResult,
        savedHideoutItemQuantitiesResult,
      ] = loadResults;

      const savedTasks =
        savedTasksResult.status === "fulfilled"
          ? savedTasksResult.value
          : new Set<string>();
      const savedCollectorItems =
        savedCollectorItemsResult.status === "fulfilled"
          ? savedCollectorItemsResult.value
          : new Set<string>();
      const savedHideoutItems =
        savedHideoutItemsResult.status === "fulfilled"
          ? savedHideoutItemsResult.value
          : new Set<string>();
      const savedHideoutRequirements =
        savedHideoutRequirementsResult.status === "fulfilled"
          ? savedHideoutRequirementsResult.value
          : new Set<string>();
      const savedAchievements =
        savedAchievementsResult.status === "fulfilled"
          ? savedAchievementsResult.value
          : new Set<string>();
      const savedStorylineObjectives =
        savedStorylineObjectivesResult.status === "fulfilled"
          ? savedStorylineObjectivesResult.value
          : new Set<string>();
      const savedStorylineMapNodes =
        savedStorylineMapNodesResult.status === "fulfilled"
          ? savedStorylineMapNodesResult.value
          : new Set<string>();
      const savedTaskObjectives =
        savedTaskObjectivesResult.status === "fulfilled"
          ? savedTaskObjectivesResult.value
          : new Set<string>();
      const savedTaskObjectiveItemProgress =
        savedTaskObjectiveItemProgressResult.status === "fulfilled"
          ? savedTaskObjectiveItemProgressResult.value
          : {};
      const savedHideoutItemQuantities =
        savedHideoutItemQuantitiesResult.status === "fulfilled"
          ? savedHideoutItemQuantitiesResult.value
          : {};

      setCompletedTasks(savedTasks);
      setCompletedCollectorItems(savedCollectorItems);
      setCompletedHideoutItems(savedHideoutItems);
      setCompletedHideoutRequirements(savedHideoutRequirements);
      setCompletedAchievements(savedAchievements);
      setCompletedStorylineObjectives(savedStorylineObjectives);
      setCompletedStorylineMapNodes(savedStorylineMapNodes);
      setCompletedTaskObjectives(savedTaskObjectives);
      setTaskObjectiveItemProgress(savedTaskObjectiveItemProgress);
      setHideoutItemQuantities(savedHideoutItemQuantities);
      const savedPrefs = await taskStorage.loadUserPreferences();
      await consumeStorylineResetNotice(activeProfileId, savedPrefs);
      setScavKarma(
        typeof savedPrefs.scavKarma === "number" ? savedPrefs.scavKarma : null,
      );
      setKappaLl4Traders(
        new Set(normalizeKappaLl4Traders(savedPrefs.kappaLl4Traders)),
      );
      // Notify components like NotesWidget and PrestigesView to refresh
      window.dispatchEvent(new Event("taskTracker:profileChanged"));
      window.dispatchEvent(new Event(PRESTIGE_UPDATED_EVENT));
    } catch (e) {
      console.error("Import reload error", e);
    }
  }, [activeProfileId]);

  const handleImportGameLogs = useCallback(
    async (
      summary: EftLogImportScanSummary,
      options?: { excludedAutoCompleteTaskIds?: string[] },
    ) => {
      if (!activeProfileId) return;

      const importResult = applyEftLogImport({
        matches: summary.matches,
        tasks: tasksWithEvents,
        knownTasksById,
        completedTasks,
        completedTaskObjectives,
        logicalTaskIdsByTaskId,
        excludedAutoCompleteTaskIds: options?.excludedAutoCompleteTaskIds,
      });

      if (importResult.importedTaskIds.length === 0) return;

      await AutoBackupService.createBackup(
        profiles,
        activeProfileId,
        "before-eft-log-import",
        { force: true },
      );

      taskStorage.setProfile(activeProfileId);
      await taskStorage.init();
      await Promise.all([
        taskStorage.saveCompletedTasks(importResult.completedTasks),
        taskStorage.saveCompletedTaskObjectives(
          importResult.completedTaskObjectives,
        ),
      ]);

      completedTasksRef.current = importResult.completedTasks;
      completedTaskObjectivesRef.current =
        importResult.completedTaskObjectives;
      setCompletedTasks(importResult.completedTasks);
      setCompletedTaskObjectives(importResult.completedTaskObjectives);
      await handleImportComplete();

      toast.success(
        `Imported ${importResult.importedTaskIds.length} quest ${
          importResult.importedTaskIds.length === 1 ? "completion" : "completions"
        } from EFT logs${
          importResult.autoCompletedTaskIds.length > 0
            ? ` and backfilled ${importResult.autoCompletedTaskIds.length} previous ${
                importResult.autoCompletedTaskIds.length === 1
                  ? "quest"
                  : "quests"
              }`
            : ""
        }.`,
      );
    },
    [
      activeProfileId,
      completedTaskObjectives,
      completedTasks,
      handleImportComplete,
      knownTasksById,
      logicalTaskIdsByTaskId,
      profiles,
      tasksWithEvents,
    ],
  );

  // Handler for importing data into a new profile
  const handleImportAsNewProfile = useCallback(
    async (name: string, data: import("@/utils/indexedDB").ExportData) => {
      await AutoBackupService.createBackup(
        getProfiles(),
        getActiveProfileId(),
        "before-import-new-profile",
        { force: true },
      );

      // Create the new profile
      const newProfile = createProfile(name);
      setProfiles(getProfiles());

      // Switch to the new profile
      setActiveProfileIdLS(newProfile.id);
      setActiveProfileId(newProfile.id);
      taskStorage.setProfile(newProfile.id);
      await taskStorage.init();

      // Import the data into the new profile
      await ExportImportService.importAllData(data);

      // Load the imported data into state with error handling
      const loadResults = await Promise.allSettled([
        taskStorage.loadCompletedTasks(),
        taskStorage.loadCompletedCollectorItems(),
        taskStorage.loadCompletedHideoutItems(),
        taskStorage.loadCompletedHideoutRequirements(),
        taskStorage.loadCompletedAchievements(),
        taskStorage.loadCompletedStorylineObjectives(),
        taskStorage.loadCompletedStorylineMapNodes(),
        taskStorage.loadCompletedTaskObjectives(),
        taskStorage.loadTaskObjectiveItemProgress(),
        taskStorage.loadHideoutItemQuantities(),
      ]);

      const [
        savedTasksResult,
        savedCollectorItemsResult,
        savedHideoutItemsResult,
        savedHideoutRequirementsResult,
        savedAchievementsResult,
        savedStorylineObjectivesResult,
        savedStorylineMapNodesResult,
        savedTaskObjectivesResult,
        savedTaskObjectiveItemProgressResult,
        savedHideoutItemQuantitiesResult,
      ] = loadResults;

      const savedTasks =
        savedTasksResult.status === "fulfilled"
          ? savedTasksResult.value
          : new Set<string>();
      const savedCollectorItems =
        savedCollectorItemsResult.status === "fulfilled"
          ? savedCollectorItemsResult.value
          : new Set<string>();
      const savedHideoutItems =
        savedHideoutItemsResult.status === "fulfilled"
          ? savedHideoutItemsResult.value
          : new Set<string>();
      const savedHideoutRequirements =
        savedHideoutRequirementsResult.status === "fulfilled"
          ? savedHideoutRequirementsResult.value
          : new Set<string>();
      const savedAchievements =
        savedAchievementsResult.status === "fulfilled"
          ? savedAchievementsResult.value
          : new Set<string>();
      const savedStorylineObjectives =
        savedStorylineObjectivesResult.status === "fulfilled"
          ? savedStorylineObjectivesResult.value
          : new Set<string>();
      const savedStorylineMapNodes =
        savedStorylineMapNodesResult.status === "fulfilled"
          ? savedStorylineMapNodesResult.value
          : new Set<string>();
      const savedTaskObjectives =
        savedTaskObjectivesResult.status === "fulfilled"
          ? savedTaskObjectivesResult.value
          : new Set<string>();
      const savedTaskObjectiveItemProgress =
        savedTaskObjectiveItemProgressResult.status === "fulfilled"
          ? savedTaskObjectiveItemProgressResult.value
          : {};
      const savedHideoutItemQuantities =
        savedHideoutItemQuantitiesResult.status === "fulfilled"
          ? savedHideoutItemQuantitiesResult.value
          : {};

      setCompletedTasks(savedTasks);
      setCompletedCollectorItems(savedCollectorItems);
      setCompletedHideoutItems(savedHideoutItems);
      setCompletedHideoutRequirements(savedHideoutRequirements);
      setCompletedAchievements(savedAchievements);
      setCompletedStorylineObjectives(savedStorylineObjectives);
      setCompletedStorylineMapNodes(savedStorylineMapNodes);
      setCompletedTaskObjectives(savedTaskObjectives);
      setTaskObjectiveItemProgress(savedTaskObjectiveItemProgress);
      setHideoutItemQuantities(savedHideoutItemQuantities);
      const savedPrefs = await taskStorage.loadUserPreferences();
      await consumeStorylineResetNotice(newProfile.id, savedPrefs);
      setScavKarma(
        typeof savedPrefs.scavKarma === "number" ? savedPrefs.scavKarma : null,
      );
      setKappaLl4Traders(
        new Set(normalizeKappaLl4Traders(savedPrefs.kappaLl4Traders)),
      );

      // Notify components to refresh
      window.dispatchEvent(new Event("taskTracker:profileChanged"));
      window.dispatchEvent(new Event(PRESTIGE_UPDATED_EVENT));
    },
    [],
  );

  // Handler for importing all profiles from a bundle
  const handleImportAllProfiles = useCallback(
    async (data: import("@/utils/indexedDB").AllProfilesExportData) => {
      await AutoBackupService.createBackup(
        getProfiles(),
        getActiveProfileId(),
        "before-import-all-profiles",
        { force: true },
      );

      // Import each profile as a new profile with unique names
      for (const profileData of data.profiles) {
        // Create a new profile with a unique name to avoid duplicates
        const uniqueName = getUniqueProfileName(profileData.name);
        const newProfile = createProfile(
          uniqueName,
          undefined,
          undefined,
          undefined,
          profileData.gameMode,
        );

        // Switch to the new profile's database
        taskStorage.setProfile(newProfile.id);
        await taskStorage.init();

        // Import the data
        await ExportImportService.importAllData(profileData.data);
      }

      // Refresh the profiles list
      const updatedProfiles = getProfiles();
      setProfiles(updatedProfiles);

      // Switch to the most recently created profile (last in the list)
      const lastProfile = updatedProfiles[updatedProfiles.length - 1];
      if (lastProfile) {
        const targetProfile = lastProfile;
        {
          setActiveProfileIdLS(targetProfile.id);
          setActiveProfileId(targetProfile.id);
          setActiveProfileGameMode(normalizeGameMode(targetProfile.gameMode));
          taskStorage.setProfile(targetProfile.id);
          await taskStorage.init();

          // Load the data into state
          const savedTasks = await taskStorage.loadCompletedTasks();
          const savedCollectorItems =
            await taskStorage.loadCompletedCollectorItems();
          const savedHideoutItems =
            await taskStorage.loadCompletedHideoutItems();
          const savedHideoutRequirements =
            await taskStorage.loadCompletedHideoutRequirements();
          const savedAchievements =
            await taskStorage.loadCompletedAchievements();
          const savedStorylineObjectives =
            await taskStorage.loadCompletedStorylineObjectives();
          const savedStorylineMapNodes =
            await taskStorage.loadCompletedStorylineMapNodes();
          const savedTaskObjectives =
            await taskStorage.loadCompletedTaskObjectives();
          const savedTaskObjectiveItemProgress =
            await taskStorage.loadTaskObjectiveItemProgress();
          const savedHideoutItemQuantities =
            await taskStorage.loadHideoutItemQuantities();
          setCompletedTasks(savedTasks);
          setCompletedCollectorItems(savedCollectorItems);
          setCompletedHideoutItems(savedHideoutItems);
          setCompletedHideoutRequirements(savedHideoutRequirements);
          setCompletedAchievements(savedAchievements);
          setCompletedStorylineObjectives(savedStorylineObjectives);
          setCompletedStorylineMapNodes(savedStorylineMapNodes);
          setCompletedTaskObjectives(savedTaskObjectives);
          setTaskObjectiveItemProgress(savedTaskObjectiveItemProgress);
          setHideoutItemQuantities(savedHideoutItemQuantities);
          const savedPrefs = await taskStorage.loadUserPreferences();
          await consumeStorylineResetNotice(targetProfile.id, savedPrefs);
          setScavKarma(
            typeof savedPrefs.scavKarma === "number"
              ? savedPrefs.scavKarma
              : null,
          );
          setKappaLl4Traders(
            new Set(normalizeKappaLl4Traders(savedPrefs.kappaLl4Traders)),
          );
        }
      }

      // Notify components to refresh
      window.dispatchEvent(new Event("taskTracker:profileChanged"));
      window.dispatchEvent(new Event(PRESTIGE_UPDATED_EVENT));
    },
    [],
  );

  const handleTaskClick = useCallback(
    (taskId: string) => {
      setHighlightedTask(taskId);
      setTimeout(() => setHighlightedTask(null), 2000);
      if (viewMode === "grouped") {
        document
          .getElementById(`task-${taskId}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    },
    [viewMode],
  );

  const handleOpenLightkeeperTask = useCallback(
    (taskId: string, taskName: string) => {
      setShowKappa(false);
      setViewMode("grouped");
      setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent("taskTracker:globalSearch", {
            detail: { term: taskName, scope: "tasks", taskId },
          }),
        );
        setHighlightedTask(taskId);
        setTimeout(() => setHighlightedTask(null), 2000);
      }, 100);
    },
    [],
  );

  // Derive which totals to display in the right Progress panel based on Focus mode
  const { displayTotalQuests, displayCompletedQuests } = useMemo(() => {
    if (focusMode === "kappa") {
      return {
        displayTotalQuests: totalKappaTasks,
        displayCompletedQuests: completedKappaTasks,
      };
    }
    return {
      displayTotalQuests: totalQuests,
      displayCompletedQuests: completedQuests,
    };
  }, [
    focusMode,
    totalQuests,
    completedQuests,
    totalKappaTasks,
    completedKappaTasks,
  ]);

  const progressTitle = useMemo(() => {
    if (focusMode === "kappa") return "Kappa Progress";
    return "Progress Overview";
  }, [focusMode]);
  const isTaskDataLoading =
    isLoading || (isGameModeLoading && allTasks.length === 0);
  const visibleAnnouncements = useMemo(
    () =>
      activeProfileId
        ? getVisibleAnnouncements(APP_ANNOUNCEMENTS, dismissedAnnouncementIds)
        : [],
    [activeProfileId, dismissedAnnouncementIds],
  );

  // Removed full-page loading screen - now showing skeleton layout instead

  return (
    <NuqsAdapter>
      {isKordBreachView ? (
        <SEO
          title={`${getKordBreachSeason(seasonPerksSeason).titleParts.join(" ")} Perk Calculator - Tarkov Season ${getKordBreachSeason(seasonPerksSeason).number} Modifiers`}
          description="Pick Escape from Tarkov UNTAR Control (Season 2) and Kord Breach (Season 1) positive and negative modifiers, compare their effects, and balance your seasonal build to exactly 0 points."
          canonical={`${window.location.origin}${getSeasonPerksPath(seasonPerksSeason)}`}
          imageAlt="Tarkov season perk calculator"
          keywords="Escape from Tarkov, UNTAR Control, Tarkov Season 2, Kord Breach, Tarkov Season 1, season modifiers, Tarkov perks, modifier planner, Kappa Protocol"
          schemaMarkup={{
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "Tarkov Season Perk Calculator",
            description:
              "An interactive Escape from Tarkov seasonal modifier balance planner for UNTAR Control (Season 2) and Kord Breach (Season 1).",
            url: `${window.location.origin}${getSeasonPerksPath(seasonPerksSeason)}`,
            applicationCategory: "GameApplication",
            operatingSystem: "Web Browser",
          }}
        />
      ) : isLightkeeperView ? (
        <SEO
          title="Lightkeeper Access Tracker - Escape from Tarkov"
          description="Track the requirements and every To the Light quest needed to unlock Lightkeeper, including the Debtor shortcut."
          canonical={`${window.location.origin}/Lightkeeper`}
          imageAlt="Lightkeeper access journey tracker"
          keywords="Escape from Tarkov, Lightkeeper, To the Light, Trust but Verify, Getting Acquainted, Mechanic tasks"
        />
      ) : isKappaView ? (
        <SEO
          title="Kappa Unlock Tracker - Escape from Tarkov"
          description="Track the new Collector unlock requirements, trader loyalty gates, Fence reputation, and the four required Escape from Tarkov quest chains."
          canonical={`${window.location.origin}/Kappa`}
          image="https://shared.fastly.steamstatic.com/community_assets/images/apps/3932890/2aea08313b894812ccb8baa231056ea70685cbf0.jpg"
          imageAlt="Dawn of a New Era achievement artwork"
          keywords="Escape from Tarkov, Kappa, Collector, Dawn of a New Era, Chemical Part 4, Shooter Born in Heaven"
        />
      ) : isIcebreakerView ? (
        <SEO
          title="Icebreaker Unlock - Escape from Tarkov"
          description="Follow the Boreas chapter, the marine repair kit transit from Shoreline or Lighthouse, and the BTR Driver quests that unlock Icebreaker."
          canonical={`${window.location.origin}/Icebreaker`}
          imageAlt="Icebreaker unlock route"
          keywords="Escape from Tarkov, Icebreaker, Boreas, Pay the Fare, Sudak-Tudak marine repair kit, Stick to It, BTR Driver, Shoreline transit, Lighthouse transit"
        />
      ) : (
        <SEO />
      )}
      <SidebarProvider>
        <AppSidebar
          viewMode={viewMode}
          onSetViewMode={setViewMode}
          isStorylineFullMap={storylineView === "fullMap"}
          onOpenStorylineMap={handleOpenStorylineMap}
          onOpenStorylineEndings={handleOpenStorylineEndings}
          onSetFocus={handleSetFocus}
          focusMode={focusMode}
          profiles={profiles}
          activeProfileId={activeProfileId}
          editions={editionOptions}
          activeEditionId={activeProfileEdition}
          activeGameMode={activeProfileGameMode}
          onSwitchProfile={handleSwitchProfile}
          onCreateProfile={handleCreateProfile}
          onRenameProfile={handleRenameProfile}
          onUpdateFaction={handleUpdateFaction}
          onUpdateEdition={handleUpdateEdition}
          onUpdateGameMode={handleUpdateGameMode}
          onDeleteProfile={handleDeleteProfile}
          onResetProfile={handleResetProgress}
          onImportComplete={handleImportComplete}
          onImportAsNewProfile={handleImportAsNewProfile}
          onImportAllProfiles={handleImportAllProfiles}
          tasks={tasksWithEvents}
          knownTasksById={knownTasksById}
          completedTasks={completedTasks}
          logicalTaskIdsByTaskId={logicalTaskIdsByTaskId}
          onImportGameLogs={handleImportGameLogs}
          traders={traderList}
          hiddenTraders={hiddenTraders}
          onToggleTraderVisibility={handleToggleTraderVisibility}
          onClearTraderFilter={handleClearTraderFilter}
          maps={mapList}
          selectedMap={selectedMap}
          onSelectMap={handleSelectMap}
          collectorGroupBy={collectorGroupBy}
          onSetCollectorGroupBy={setCollectorGroupBy}
          playerLevel={playerLevel}
          onSetPlayerLevel={handleSetPlayerLevel}
          side="left"
          isLoading={isLoading}
          isGameModeLoading={isGameModeLoading}
          isSwitchingMode={isSwitchingMode}
        />
        <SidebarInset className="min-h-0 overflow-hidden">
          <div
            className={cn(
              "bg-background text-foreground flex flex-col overflow-hidden",
              usesViewportFrame ? "h-[100dvh] min-h-0" : "min-h-[100dvh]",
            )}
          >
            {/* Header */}
            <header className="border-b bg-card/80 backdrop-blur supports-[backdrop-filter]:bg-card/60">
              <div className="px-2">
                <div
                  className={cn(
                    "flex flex-col gap-2 py-2 min-[988px]:items-center",
                    isFullWidthView
                      ? "min-[988px]:flex-row"
                      : "min-[988px]:grid min-[988px]:grid-cols-3",
                  )}
                >
                  {/* Left: title + mobile actions */}
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <SidebarTrigger className="-ml-1 min-[988px]:hidden" />
                      <h1 className="text-lg font-semibold truncate sm:text-xl min-[988px]:peer-data-[state=collapsed]:hidden">
                        {isKordBreachView
                          ? "Season Perk Calculator"
                          : isLightkeeperView
                            ? "Lightkeeper Access"
                            : isKappaView
                              ? "Kappa"
                              : isIcebreakerView
                                ? "Icebreaker Unlock"
                                : isMobile
                                  ? "EFT Tracker"
                                  : "Escape from Tarkov Task Tracker"}
                      </h1>
                      {isKordBreachView ? (
                        <span
                          data-kord-accent={
                            getKordBreachSeason(seasonPerksSeason).accent
                          }
                          className="inline-flex border border-kb-500/30 bg-kb-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-kb-400"
                        >
                          Season {getKordBreachSeason(seasonPerksSeason).number}
                        </span>
                      ) : (
                        <>
                          <span
                            className={cn(
                              "inline-flex text-[10px] px-2 py-0.5 rounded-full font-semibold border",
                              "bg-orange-600/10 text-orange-600 border-orange-600/20",
                            )}
                          >
                            BETA
                          </span>
                          <span className="hidden min-[988px]:inline-flex min-[988px]:peer-data-[state=collapsed]:hidden text-[10px] px-2 py-0.5 rounded-full bg-emerald-600/10 text-emerald-600 border border-emerald-600/20">
                            Live API
                          </span>
                        </>
                      )}
                    </div>

                    <div
                      className={cn(
                        "items-center gap-2 min-[988px]:hidden",
                        isFullWidthView ? "hidden" : "flex",
                      )}
                    >
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() =>
                          window.dispatchEvent(new Event("open-command-menu"))
                        }
                        aria-label="Search"
                      >
                        <Search className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setProgressOpen(true)}
                        aria-label="View progress"
                      >
                        <BarChart3 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={handleQuickImportGameLogs}
                        aria-label="Quick sync with EFT logs beta"
                      >
                        <FolderInput className="h-4 w-4" />
                      </Button>
                      <Select
                        value={apiLanguage}
                        onValueChange={(value) =>
                          setApiLanguage(normalizeLanguage(value))
                        }
                      >
                        <SelectTrigger
                          className="h-9 w-[76px] px-2 text-xs"
                          aria-label="API language"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent align="end">
                          {SUPPORTED_LANGUAGES.map((language) => (
                            <SelectItem
                              key={language.code}
                              value={language.code}
                            >
                              {language.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        aria-label="Refresh data"
                      >
                        <RotateCcw
                          className={cn(
                            "h-4 w-4",
                            isRefreshing && "animate-spin",
                          )}
                        />
                      </Button>
                    </div>
                  </div>

                  {/* Center: Focus segmented control */}
                  <div
                    className={cn(
                      "hidden items-center justify-center gap-2",
                      !isFullWidthView && "min-[988px]:flex",
                    )}
                  >
                    <span className="text-xs text-muted-foreground">Focus</span>
                    <div className="flex items-center gap-1 p-1 rounded-full border bg-muted/30">
                      <Button
                        variant={focusMode === "all" ? "default" : "ghost"}
                        size="sm"
                        className="rounded-full px-3"
                        onClick={() => handleSetFocus("all")}
                      >
                        All
                      </Button>
                      <Button
                        variant={focusMode === "kappa" ? "default" : "ghost"}
                        size="sm"
                        className={cn(
                          "rounded-full px-3",
                          focusMode === "kappa"
                            ? "bg-violet-600 text-white hover:bg-violet-600"
                            : "text-violet-600 hover:text-violet-700 border border-violet-500/30",
                        )}
                        onClick={() => handleSetFocus("kappa")}
                      >
                        <span
                          className={cn(
                            "mr-2 h-2 w-2 rounded-full",
                            focusMode === "kappa"
                              ? "bg-white"
                              : "bg-violet-500",
                          )}
                          aria-hidden
                        />
                        Kappa
                      </Button>
                    </div>
                  </div>

                  {/* Right: Search hint + Refresh */}
                  <div
                    className={cn(
                      "hidden items-center justify-end gap-3",
                      !isFullWidthView && "min-[988px]:flex",
                    )}
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      className="pl-2 pr-2.5 gap-2"
                      onClick={() =>
                        window.dispatchEvent(new Event("open-command-menu"))
                      }
                    >
                      <Search className="h-4 w-4" />
                      <span className="text-xs text-muted-foreground">
                        Search
                      </span>
                      <span className="ml-1 hidden lg:flex items-center gap-1 text-[10px] text-muted-foreground">
                        <span className="px-1.5 py-0.5 rounded border bg-background">
                          Ctrl
                        </span>
                        <span className="px-1.5 py-0.5 rounded border bg-background">
                          K
                        </span>
                      </span>
                    </Button>
                    <span className="h-4 w-px bg-border/60" />
                    <Select
                      value={apiLanguage}
                      onValueChange={(value) =>
                        setApiLanguage(normalizeLanguage(value))
                      }
                    >
                      <SelectTrigger
                        className="h-9 w-[130px] text-xs"
                        aria-label="API language"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent align="end">
                        {SUPPORTED_LANGUAGES.map((language) => (
                          <SelectItem key={language.code} value={language.code}>
                            {language.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="sm"
                      className="pl-2 pr-2.5 gap-2"
                      onClick={handleQuickImportGameLogs}
                      aria-label="Quick sync with EFT logs beta"
                    >
                      <FolderInput className="h-4 w-4" />
                      <span className="text-xs">Sync Logs (Beta)</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="pl-2 pr-2.5 gap-2"
                      onClick={handleRefresh}
                      disabled={isRefreshing}
                      aria-label="Refresh data"
                    >
                      <RotateCcw
                        className={cn(
                          "h-4 w-4",
                          isRefreshing && "animate-spin",
                        )}
                      />
                      <span className="text-xs">
                        {isRefreshing ? "Refreshing…" : "Refresh"}
                      </span>
                    </Button>
                  </div>
                </div>
              </div>
            </header>

            <AnnouncementBanner
              announcements={visibleAnnouncements}
              onDismiss={handleDismissAnnouncement}
            />

            {/* Main + Right Progress */}
            <div className="flex flex-1 min-h-0 overflow-hidden">
              {/* Main Content */}
              <main
                className={cn(
                  "flex-1 min-h-0 min-w-0 bg-background relative",
                  usesViewportCanvas && "flex flex-col",
                  viewMode === "grouped" ||
                    viewMode === "kord-breach" ||
                    viewMode === "lightkeeper" ||
                    viewMode === "kappa" ||
                    viewMode === "icebreaker" ||
                    viewMode === "tracked-items" ||
                    viewMode === "collector" ||
                    viewMode === "flow" ||
                    viewMode === "prestiges" ||
                    viewMode === "storyline" ||
                    viewMode === "current"
                    ? "overflow-y-auto"
                    : "overflow-hidden",
                )}
              >
                {/* Quests sub-tabs removed; view selection handled via sidebar */}
                {isTaskDataLoading && !isFullWidthView ? (
                  <ContentSkeleton />
                ) : (
                  <LazyLoadErrorBoundary>
                    <Suspense fallback={<ContentSkeleton />}>
                      {viewMode === "kord-breach" ? (
                        <KordBreachPlanner
                          seasonId={seasonPerksSeason}
                          onSeasonChange={setSeasonPerksSeason}
                        />
                      ) : viewMode === "icebreaker" ? (
                        <IcebreakerUnlock
                          activeProfileId={activeProfileId}
                          tasks={tasksWithEvents}
                          storylineChapters={storylineData?.chapters ?? []}
                          completedTasks={visibleCompletedTasks}
                          completedTaskObjectives={
                            visibleCompletedTaskObjectives
                          }
                          taskObjectiveItemProgress={taskObjectiveItemProgress}
                          onToggleTask={handleToggleComplete}
                          onToggleTaskObjective={handleToggleTaskObjective}
                          onUpdateTaskObjectiveItemProgress={
                            handleUpdateTaskObjectiveItemProgress
                          }
                        />
                      ) : viewMode === "lightkeeper" ? (
                        <LightkeeperJourney
                          tasks={tasksWithEvents}
                          achievements={achievements}
                          playerLevel={playerLevel}
                          scavKarma={scavKarma}
                          completedTasks={completedTasks}
                          completedTaskObjectives={
                            visibleCompletedTaskObjectives
                          }
                          taskObjectiveItemProgress={taskObjectiveItemProgress}
                          completedStorylineObjectives={
                            completedStorylineObjectives
                          }
                          completedStorylineMapNodes={
                            completedStorylineMapNodes
                          }
                          onScavKarmaChange={handleSetScavKarma}
                          onToggleTask={handleToggleComplete}
                          onToggleTaskObjective={handleToggleTaskObjective}
                          onUpdateTaskObjectiveItemProgress={
                            handleUpdateTaskObjectiveItemProgress
                          }
                          onToggleStorylineObjective={
                            handleToggleStorylineObjective
                          }
                          onToggleStorylineMapNode={
                            handleToggleStorylineMapNode
                          }
                          onOpenTask={handleOpenLightkeeperTask}
                          onOpenTicket={handleOpenStorylineMap}
                        />
                      ) : viewMode === "kappa" ? (
                        <KappaJourney
                          tasks={baseTasks}
                          achievements={achievements}
                          playerLevel={playerLevel}
                          fenceReputation={scavKarma}
                          ll4Traders={kappaLl4Traders}
                          completedTasks={visibleCompletedTasks}
                          completedTaskObjectives={
                            visibleCompletedTaskObjectives
                          }
                          taskObjectiveItemProgress={taskObjectiveItemProgress}
                          onPlayerLevelChange={handleSetPlayerLevel}
                          onFenceReputationChange={handleSetScavKarma}
                          onToggleLl4Trader={handleToggleKappaLl4Trader}
                          onToggleTask={handleToggleComplete}
                          onToggleTaskObjective={handleToggleTaskObjective}
                          onUpdateTaskObjectiveItemProgress={
                            handleUpdateTaskObjectiveItemProgress
                          }
                          onOpenTask={handleOpenLightkeeperTask}
                        />
                      ) : viewMode === "grouped" ? (
                        <CheckListView
                          key={`${activeProfileId}:${
                            activeProfileFaction ?? "none"
                          }`}
                          tasks={tasksWithEvents}
                          achievements={achievements}
                          completedTasks={visibleCompletedTasks}
                          hiddenTraders={hiddenTraders}
                          showKappa={showKappa}
                          onSetFocus={handleSetFocus}
                          onToggleComplete={handleToggleComplete}
                          onTaskClick={handleTaskClick}
                          mapFilter={selectedMap}
                          groupBy={groupBy}
                          onSetGroupBy={setGroupBy}
                          activeProfileId={activeProfileId}
                          playerLevel={playerLevel}
                          workingOnTasks={workingOnTasks}
                          onToggleWorkingOnTask={handleToggleWorkingOnTask}
                          completedTaskObjectives={
                            visibleCompletedTaskObjectives
                          }
                          onToggleTaskObjective={handleToggleTaskObjective}
                          taskObjectiveItemProgress={taskObjectiveItemProgress}
                          onUpdateTaskObjectiveItemProgress={
                            handleUpdateTaskObjectiveItemProgress
                          }
                        />
                      ) : viewMode === "desk" ? (
                        <TaskDeskView
                          key={`${activeProfileId}:${
                            activeProfileFaction ?? "none"
                          }:desk`}
                          tasks={tasksWithEvents}
                          achievements={achievements}
                          completedTasks={visibleCompletedTasks}
                          hiddenTraders={hiddenTraders}
                          focusMode={focusMode}
                          onSetFocus={handleSetFocus}
                          onToggleComplete={handleToggleComplete}
                          onTaskClick={handleTaskClick}
                          mapFilter={selectedMap}
                          groupBy={groupBy}
                          onSetGroupBy={setGroupBy}
                          activeProfileId={activeProfileId}
                          playerLevel={playerLevel}
                          workingOnTasks={workingOnTasks}
                          onToggleWorkingOnTask={handleToggleWorkingOnTask}
                          completedTaskObjectives={
                            visibleCompletedTaskObjectives
                          }
                          onToggleTaskObjective={handleToggleTaskObjective}
                          taskObjectiveItemProgress={taskObjectiveItemProgress}
                          onUpdateTaskObjectiveItemProgress={
                            handleUpdateTaskObjectiveItemProgress
                          }
                        />
                      ) : viewMode === "tracked-items" ? (
                        <TrackedItemsView
                          tasks={tasksWithEvents}
                          completedTasks={visibleCompletedTasks}
                          completedTaskObjectives={
                            visibleCompletedTaskObjectives
                          }
                          taskObjectiveItemProgress={taskObjectiveItemProgress}
                          onUpdateTaskObjectiveItemProgress={
                            handleUpdateTaskObjectiveItemProgress
                          }
                          hideoutStations={hideoutStations}
                          completedHideoutItems={completedHideoutItems}
                          hideoutItemQuantities={hideoutItemQuantities}
                          editionDefaultBuiltLevels={
                            editionDefaultBuiltLevels
                          }
                          onSetHideoutItems={handleSetHideoutItems}
                          onUpdateHideoutItemQuantity={
                            handleUpdateHideoutItemQuantity
                          }
                          playerLevel={playerLevel}
                        />
                      ) : viewMode === "collector" ? (
                        <CollectorView
                          collectorItems={collectorItems}
                          completedCollectorItems={completedCollectorItems}
                          onToggleCollectorItem={handleToggleCollectorItem}
                          completedHideoutItems={completedHideoutItems}
                          onSetHideoutItems={handleSetHideoutItems}
                          completedHideoutRequirements={
                            completedHideoutRequirements
                          }
                          onSetHideoutRequirements={
                            handleSetHideoutRequirements
                          }
                          groupBy={collectorGroupBy}
                          hideoutStations={hideoutStations}
                          workingOnHideoutStations={workingOnHideoutStations}
                          onToggleWorkingOnHideoutStation={
                            handleToggleWorkingOnHideoutStation
                          }
                          hideoutItemQuantities={hideoutItemQuantities}
                          onSetHideoutItemQuantities={
                            handleSetHideoutItemQuantities
                          }
                          onUpdateHideoutItemQuantity={
                            handleUpdateHideoutItemQuantity
                          }
                          editionDefaultBuiltLevels={
                            editionDefaultBuiltLevels
                          }
                          editionTitle={activeEdition?.title}
                        />
                      ) : viewMode === "prestiges" ? (
                        <PrestigesView
                          gameMode={activeProfileGameMode}
                          prestiges={prestiges}
                          prestigeState={prestigeState}
                          trackerState={prestigeTrackerState}
                          profileName={
                            profiles.find((p) => p.id === activeProfileId)
                              ?.name ?? "Profile"
                          }
                          achievements={achievements}
                          taskObjectiveItemProgress={taskObjectiveItemProgress}
                          onPlayerLevelChange={handleSetPlayerLevel}
                          onUpdatePrestigeState={handleUpdatePrestigeState}
                          onStartNewPrestige={handleStartNewPrestige}
                          onToggleTask={handleToggleComplete}
                          onToggleTaskObjective={handleToggleTaskObjective}
                          onUpdateTaskObjectiveItemProgress={
                            handleUpdateTaskObjectiveItemProgress
                          }
                          onOpenTask={handleOpenLightkeeperTask}
                          onOpenHideout={() =>
                            setViewMode("hideout-requirements")
                          }
                        />
                      ) : viewMode === "achievements" ? (
                        <AchievementsView
                          achievements={achievements}
                          activeGameMode={activeProfileGameMode}
                          completed={completedAchievements}
                          onToggle={handleToggleAchievement}
                        />
                      ) : viewMode === "storyline" ? (
                        <StorylineQuestsView
                          chapters={storylineData?.chapters ?? []}
                          isLoading={storylineLoading}
                          error={storylineError}
                          updatedAt={storylineData?.updatedAt ?? null}
                          source={storylineData?.source ?? null}
                          isStale={storylineData?.stale ?? false}
                          onRetry={() => void refreshStorylineData(true)}
                          completedObjectives={completedStorylineObjectives}
                          onToggleObjective={handleToggleStorylineObjective}
                          onSetCompletedObjectives={
                            handleSetCompletedStorylineObjectives
                          }
                          onNavigateToMap={handleOpenStorylineMap}
                          workingOnStorylineObjectives={
                            workingOnStorylineObjectives
                          }
                          onToggleWorkingOnStorylineObjective={
                            handleToggleWorkingOnStorylineObjective
                          }
                          taskObjectiveItemProgress={taskObjectiveItemProgress}
                          onUpdateTaskObjectiveItemProgress={
                            handleUpdateTaskObjectiveItemProgress
                          }
                        />
                      ) : viewMode === "storyline-map" ? (
                        <StorylineContainer
                          completedNodes={completedStorylineMapNodes}
                          onToggleNode={handleToggleStorylineMapNode}
                          onBack={() => setViewMode("storyline")}
                          viewMode={storylineView}
                          selectedEndingId={selectedEndingId}
                          gameMode={activeProfileGameMode}
                          onViewChange={(newView, endingId) => {
                            setStorylineView(newView);
                            setSelectedEndingId(endingId || null);
                          }}
                        />
                      ) : viewMode === "hideout-requirements" ? (
                        <HideoutRequirementsView
                          hideoutStations={hideoutStations}
                          completedHideoutItems={completedHideoutItems}
                          hideoutItemQuantities={hideoutItemQuantities}
                          editionDefaultBuiltLevels={
                            editionDefaultBuiltLevels
                          }
                          onSetHideoutItems={handleSetHideoutItems}
                          onUpdateHideoutItemQuantity={
                            handleUpdateHideoutItemQuantity
                          }
                          onNavigateToStation={(stationName) => {
                            setCollectorGroupBy("hideout-stations");
                            setViewMode("collector");
                            // Use setTimeout to ensure view switches before search
                            setTimeout(() => {
                              window.dispatchEvent(
                                new CustomEvent("taskTracker:globalSearch", {
                                  detail: { term: stationName, scope: "items" },
                                }),
                              );
                            }, 100);
                          }}
                        />
                      ) : viewMode === "current" ? (
                        <CurrentlyWorkingOnView
                          tasks={tasks}
                          storylineChapters={storylineData?.chapters ?? []}
                          workingOnTasks={workingOnTasks}
                          workingOnStorylineObjectives={
                            workingOnStorylineObjectives
                          }
                          workingOnHideoutStations={workingOnHideoutStations}
                          collectorItems={collectorItems}
                          hideoutStations={hideoutStations}
                          completedCollectorItems={completedCollectorItems}
                          completedTasks={visibleCompletedTasks}
                          completedStorylineObjectives={
                            completedStorylineObjectives
                          }
                          completedHideoutItems={completedHideoutItems}
                          ignoredTasks={ignoredTasks}
                          playerLevel={playerLevel}
                          onToggleWorkingOnTask={handleToggleWorkingOnTask}
                          onToggleWorkingOnStorylineObjective={
                            handleToggleWorkingOnStorylineObjective
                          }
                          onToggleCollectorItem={handleToggleCollectorItem}
                          onToggleWorkingOnHideoutStation={
                            handleToggleWorkingOnHideoutStation
                          }
                          onToggleTask={handleToggleComplete}
                          onToggleStorylineObjective={
                            handleToggleStorylineObjective
                          }
                          onToggleHideoutItem={handleToggleHideoutItem}
                          onToggleIgnoredTask={handleToggleIgnoredTask}
                          completedTaskObjectives={
                            visibleCompletedTaskObjectives
                          }
                          onToggleTaskObjective={handleToggleTaskObjective}
                          taskObjectiveItemProgress={taskObjectiveItemProgress}
                          onUpdateTaskObjectiveItemProgress={
                            handleUpdateTaskObjectiveItemProgress
                          }
                          hideoutItemQuantities={hideoutItemQuantities}
                          editionDefaultBuiltLevels={
                            editionDefaultBuiltLevels
                          }
                          onUpdateHideoutItemQuantity={
                            handleUpdateHideoutItemQuantity
                          }
                        />
                      ) : viewMode === "flow" ? (
                        <FlowView
                          tasks={tasks}
                          completedTasks={visibleCompletedTasks}
                          hiddenTraders={hiddenTraders}
                          showKappa={showKappa}
                          showLightkeeper={false}
                          onToggleComplete={handleToggleComplete}
                          highlightedTaskId={highlightedTask}
                        />
                      ) : (
                        <MindMap
                          tasks={tasks}
                          completedTasks={visibleCompletedTasks}
                          hiddenTraders={hiddenTraders}
                          showKappa={showKappa}
                          showLightkeeper={false}
                          onToggleComplete={handleToggleComplete}
                          highlightedTaskId={highlightedTask}
                        />
                      )}
                    </Suspense>
                  </LazyLoadErrorBoundary>
                )}
              </main>

              {/* Right Progress */}
              {!isFullWidthView && (
                <LegacySidebar
                position="right"
                header={
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    Progress
                  </div>
                }
                headerIcon={<BarChart3 className="h-4 w-4" />}
                defaultCollapsed={false}
                width="20rem"
                collapsedWidth="3rem"
                className="hidden shrink-0 min-[988px]:flex"
              >
                <div className="p-2 space-y-3">
                  <QuestProgressPanel
                    totalQuests={displayTotalQuests}
                    completedQuests={displayCompletedQuests}
                    traders={traderProgress}
                    totalCollectorItems={collectorItems.length}
                    completedCollectorItems={completedCollectorItems.size}
                    totalKappaTasks={totalKappaTasks}
                    completedKappaTasks={completedKappaTasks}
                    totalAchievements={achievements.length}
                    completedAchievements={completedAchievements.size}
                    achievementBreakdown={achievementBreakdown}
                    totalStorylineObjectives={totalStorylineObjectives}
                    completedStorylineObjectives={completedStorylineCount}
                    totalPrestigeSteps={nextPrestigeProgress?.total}
                    completedPrestigeSteps={nextPrestigeProgress?.completed}
                    prestigeLabel={nextPrestigeProgress?.prestige.name}
                    currentPrestige={prestigeBadges.current}
                    nextPrestige={prestigeBadges.next}
                    onOpenPrestiges={handleOpenPrestiges}
                    progressTitle={progressTitle}
                    isLoading={isLoading}
                  />
                </div>
                </LegacySidebar>
              )}
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
      <CommandMenu
        viewMode={viewMode}
        groupBy={groupBy}
        collectorGroupBy={collectorGroupBy}
        traders={traderList}
        hiddenTraders={hiddenTraders}
        maps={mapList}
        selectedMap={selectedMap}
        tasks={tasksWithEvents}
        achievements={achievements}
        collectorItems={collectorItems}
        hideoutStations={hideoutStations}
        completedTasks={visibleCompletedTasks}
        onSetViewMode={setViewMode}
        onOpenStorylineMap={handleOpenStorylineMap}
        onSetGroupBy={setGroupBy}
        onSetCollectorGroupBy={setCollectorGroupBy}
        onClearTraderFilter={handleClearTraderFilter}
        onToggleTraderVisibility={handleToggleTraderVisibility}
        onSelectMap={handleSelectMap}
      />
      <NotesWidget />
      <Sheet open={progressOpen} onOpenChange={setProgressOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[85vh] overflow-y-auto p-0"
        >
          <SheetHeader className="px-4 pt-4">
            <SheetTitle>Progress Overview</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-6 pt-3">
            <QuestProgressPanel
              totalQuests={displayTotalQuests}
              completedQuests={displayCompletedQuests}
              traders={traderProgress}
              totalCollectorItems={collectorItems.length}
              completedCollectorItems={completedCollectorItems.size}
              totalKappaTasks={totalKappaTasks}
              completedKappaTasks={completedKappaTasks}
              totalAchievements={achievements.length}
              completedAchievements={completedAchievements.size}
              achievementBreakdown={achievementBreakdown}
              totalStorylineObjectives={totalStorylineObjectives}
              completedStorylineObjectives={completedStorylineCount}
              totalPrestigeSteps={nextPrestigeProgress?.total}
              completedPrestigeSteps={nextPrestigeProgress?.completed}
              prestigeLabel={nextPrestigeProgress?.prestige.name}
              currentPrestige={prestigeBadges.current}
              nextPrestige={prestigeBadges.next}
              onOpenPrestiges={handleOpenPrestiges}
              progressTitle={progressTitle}
              isLoading={isLoading}
            />
          </div>
        </SheetContent>
      </Sheet>
      <OnboardingModal
        isOpen={showOnboarding}
        onClose={handleCloseOnboarding}
      />
      <Dialog
        open={refreshErrorDialog !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRefreshErrorDialog(null);
          }
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{refreshErrorDialog?.title}</DialogTitle>
            <DialogDescription>{refreshErrorDialog?.summary}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-gray-300 dark:text-gray-100">
              <span className="font-medium">
                {refreshErrorDialog
                  ? getRefreshErrorSourceLabel(refreshErrorDialog.source)
                  : "Refresh"}
                :
              </span>{" "}
              {refreshErrorDialog?.errorMessage ?? "Unknown error"}
            </div>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Copy this report and paste it into our Discord support channel
                so we can compare the exact API failure.
              </p>
              <Textarea
                readOnly
                value={refreshErrorDialog?.reportText ?? ""}
                className="min-h-[260px] font-mono text-xs"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={handleCopyRefreshErrorReport}
              disabled={!refreshErrorDialog}
            >
              <Copy className="h-4 w-4" />
              Copy error report
            </Button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRefreshErrorDialog(null)}
              >
                Close
              </Button>
              <Button asChild>
                <a href={SUPPORT_DISCORD_URL} target="_blank" rel="noreferrer">
                  Join Discord
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <BaseToastViewport />
      <Toaster position="bottom-right" richColors />
    </NuqsAdapter>
  );
}

export default App;
