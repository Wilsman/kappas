import { useState, type FormEvent } from "react";
import { Link2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { KordBreachSeason } from "@/data/kordBreachModifiers";
import {
  calculateKordBreachBalance,
  getKordBreachSeasonStorageKeys,
  getKordBreachSelectedModifiers,
  parseKordBreachSavedBuilds,
  serializeKordBreachSavedBuilds,
  upsertKordBreachSavedBuild,
  type KordBreachSavedBuild,
} from "@/utils/kordBreach";

/** "Save build" button plus the dialog listing this season's saved builds. */
export function KordBreachSavedBuilds({
  season,
  selectedIds,
  onLoad,
  onShare,
}: {
  season: KordBreachSeason;
  selectedIds: Set<string>;
  onLoad: (build: KordBreachSavedBuild) => void;
  onShare: (selectedIds: readonly string[]) => void;
}) {
  const storageKey = getKordBreachSeasonStorageKeys(season.id).savedBuilds;
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [builds, setBuilds] = useState<KordBreachSavedBuild[]>([]);

  const readBuilds = () => {
    try {
      return parseKordBreachSavedBuilds(
        window.localStorage.getItem(storageKey),
        season.personalModifiers,
      );
    } catch {
      return [];
    }
  };

  const writeBuilds = (next: KordBreachSavedBuild[]) => {
    try {
      window.localStorage.setItem(
        storageKey,
        serializeKordBreachSavedBuilds(next),
      );
    } catch {
      toast.error("This browser would not save the build");
      return false;
    }
    setBuilds(next);
    return true;
  };

  const handleOpenChange = (open: boolean) => {
    // Re-read on open so builds saved in another tab are not overwritten.
    if (open) {
      const stored = readBuilds();
      setBuilds(stored);
      setName(`Build ${stored.length + 1}`);
    }
    setIsOpen(open);
  };

  const trimmedName = name.trim();
  const replacesExisting = builds.some(
    (build) => build.name.toLowerCase() === trimmedName.toLowerCase(),
  );

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    if (!trimmedName || selectedIds.size === 0) return;
    const saved = writeBuilds(
      upsertKordBreachSavedBuild(readBuilds(), {
        name: trimmedName,
        selectedIds: Array.from(selectedIds),
      }),
    );
    if (!saved) return;
    toast.success(`Saved "${trimmedName}"`);
    setIsOpen(false);
  };

  const handleDelete = (build: KordBreachSavedBuild) => {
    const removed = writeBuilds(
      readBuilds().filter((other) => other.name !== build.name),
    );
    if (!removed) return;
    toast.success(`Deleted "${build.name}"`, {
      action: {
        label: "Undo",
        onClick: () =>
          writeBuilds(upsertKordBreachSavedBuild(readBuilds(), build)),
      },
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          type="button"
          title="Save this build in your browser, or load one you saved"
          className="inline-flex h-9 items-center gap-2 border border-border bg-background/50 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-foreground transition-colors hover:border-muted-foreground/30 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          Save build
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Saved builds</DialogTitle>
          <DialogDescription>
            {season.titleParts.join(" ")} builds, kept in this browser.
          </DialogDescription>
        </DialogHeader>

        {selectedIds.size > 0 ? (
          <form onSubmit={handleSave} className="flex gap-2">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              onFocus={(event) => event.target.select()}
              maxLength={40}
              aria-label="Build name"
              className="h-9 min-w-0 flex-1 border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70"
            />
            <button
              type="submit"
              disabled={!trimmedName}
              className="h-9 shrink-0 border border-emerald-500/45 bg-emerald-500/10 px-4 text-xs font-bold text-emerald-300 transition-colors hover:bg-emerald-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70 disabled:opacity-40"
            >
              {replacesExisting ? "Replace" : "Save"}
            </button>
          </form>
        ) : (
          <p className="text-sm text-muted-foreground">
            Pick some perks first to save a new build.
          </p>
        )}

        {builds.length > 0 && (
          <ul className="max-h-80 divide-y divide-border overflow-y-auto border border-border">
            {builds.map((build) => {
              const { balance, selectedCount } = calculateKordBreachBalance(
                getKordBreachSelectedModifiers(
                  build.selectedIds,
                  season.personalModifiers,
                ),
              );
              return (
                <li key={build.name} className="flex items-center gap-1 pr-1">
                  <button
                    type="button"
                    onClick={() => {
                      onLoad(build);
                      setIsOpen(false);
                    }}
                    className="min-w-0 flex-1 px-3 py-2 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500/70"
                  >
                    <span className="block truncate text-sm font-semibold">
                      {build.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {selectedCount} perks, {balance > 0 ? "+" : ""}
                      {balance} points. Click to load
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onShare(build.selectedIds)}
                    aria-label={`Copy share link for ${build.name}`}
                    title="Copy share link"
                    className="p-2 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70"
                  >
                    <Link2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(build)}
                    aria-label={`Delete ${build.name}`}
                    title="Delete"
                    className="p-2 text-muted-foreground transition-colors hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
