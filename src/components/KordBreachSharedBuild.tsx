import { useEffect } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Check, Link2 } from "lucide-react";
import type {
  KordBreachModifier,
  KordBreachSeason,
} from "@/data/kordBreachModifiers";
import { cn } from "@/lib/utils";
import {
  calculateKordBreachBalance,
  getKordBreachIconSlug,
  getKordBreachStatus,
  tokenizeKordBreachEffect,
} from "@/utils/kordBreach";

// Above this many perks a side splits into two columns to stay on one screen.
const SINGLE_COLUMN_LIMIT = 8;

function formatPoints(points: number) {
  return `${points > 0 ? "+" : ""}${points}`;
}

function SharedModifier({ modifier }: { modifier: KordBreachModifier }) {
  const isPositive = modifier.category === "positive";

  return (
    <li
      className={cn(
        "flex items-center gap-3 border border-l-[3px] bg-card/80 px-3 py-2",
        isPositive
          ? "border-kb-500/20 border-l-kb-400"
          : "border-red-500/20 border-l-red-400",
      )}
    >
      <img
        src={`/kord-breach/icons/${getKordBreachIconSlug(modifier.id)}.png`}
        alt=""
        className="h-9 w-9 shrink-0 object-contain"
      />
      <div className="min-w-0 flex-1">
        <h3 className="text-[13px] font-bold uppercase tracking-[0.05em] text-foreground">
          {modifier.name}
        </h3>
        <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
          {modifier.effects.map((effect, effectIndex) => (
            <span key={effect}>
              {effectIndex > 0 && " · "}
              {tokenizeKordBreachEffect(effect).map((segment, index) =>
                segment.emphasized ? (
                  <strong key={index} className="font-bold text-foreground">
                    {segment.text}
                  </strong>
                ) : (
                  <span key={index}>{segment.text}</span>
                ),
              )}
            </span>
          ))}
        </p>
      </div>
      <span
        className={cn(
          "shrink-0 font-mono text-base font-bold tabular-nums",
          isPositive ? "text-kb-300" : "text-red-300",
        )}
      >
        {formatPoints(modifier.points)}
      </span>
    </li>
  );
}

function SharedColumn({
  title,
  total,
  modifiers,
  isPositive,
}: {
  title: string;
  total: number;
  modifiers: readonly KordBreachModifier[];
  isPositive: boolean;
}) {
  return (
    <section>
      <div
        className={cn(
          "mb-2 flex items-baseline justify-between border-b pb-1.5",
          isPositive ? "border-kb-500/30" : "border-red-500/30",
        )}
      >
        <h2 className="text-base font-black uppercase tracking-[0.1em]">
          {title}{" "}
          <span className="font-mono text-xs font-bold text-muted-foreground">
            {modifiers.length}
          </span>
        </h2>
        <span
          className={cn(
            "font-mono text-lg font-black tabular-nums",
            isPositive ? "text-kb-300" : "text-red-300",
          )}
        >
          {formatPoints(total)}
        </span>
      </div>
      {modifiers.length > 0 ? (
        <ul
          className={cn(
            "grid gap-1.5",
            modifiers.length > SINGLE_COLUMN_LIMIT && "xl:grid-cols-2",
          )}
        >
          {modifiers.map((modifier) => (
            <SharedModifier key={modifier.id} modifier={modifier} />
          ))}
        </ul>
      ) : (
        <p className="py-4 text-sm text-muted-foreground">None picked</p>
      )}
    </section>
  );
}

/** Full-page, read-only view of a build opened from a share link. */
export function KordBreachSharedBuild({
  season,
  modifiers,
  onCopyLink,
  onUseBuild,
  onOpenPlanner,
}: {
  season: KordBreachSeason;
  modifiers: readonly KordBreachModifier[];
  onCopyLink: () => void;
  onUseBuild: () => void;
  onOpenPlanner: () => void;
}) {
  const balance = calculateKordBreachBalance(modifiers);
  const isDeficit = getKordBreachStatus(balance).kind === "deficit";
  const buttonClass =
    "inline-flex h-9 items-center gap-2 border px-3 text-[11px] font-bold uppercase tracking-[0.1em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb-500/70";

  // The view covers the app, so keep the page behind it from scrolling.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return createPortal(
    <main
      data-kord-accent={season.accent}
      className="fixed inset-0 z-50 overflow-y-auto bg-background text-foreground"
    >
      <div className="mx-auto w-full max-w-[1760px] px-4 py-5 sm:px-8">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-b border-border pb-4">
          <div className={cn(season.logoUrl && "flex items-center gap-4")}>
            {season.logoUrl && (
              <h1>
                <img
                  src={season.logoUrl}
                  alt={season.titleParts.join(" ")}
                  width={478}
                  height={176}
                  className="h-16 w-auto"
                />
              </h1>
            )}
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
              {season.logoUrl
                ? "Perk build"
                : `Season ${season.number} perk build`}
            </p>
            {!season.logoUrl && (
              <h1 className="mt-1 text-2xl font-black uppercase tracking-[0.06em] sm:text-3xl">
                {season.titleParts.join(" ")}
              </h1>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <p className="flex items-center gap-3">
              <span
                className={cn(
                  "font-mono text-3xl font-black tabular-nums",
                  isDeficit ? "text-red-400" : "text-emerald-400",
                )}
              >
                {formatPoints(balance.balance)}
              </span>
              <span className="text-xs leading-snug text-muted-foreground">
                points
                <br />
                {isDeficit ? "Below the 0 minimum" : "Valid build"}
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onCopyLink}
                className={cn(buttonClass, "border-border hover:bg-muted/50")}
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                Copy link
              </button>
              <button
                type="button"
                onClick={onUseBuild}
                className={cn(buttonClass, "border-border hover:bg-muted/50")}
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Use this build
              </button>
              <button
                type="button"
                onClick={onOpenPlanner}
                className={cn(
                  buttonClass,
                  "border-kb-500/45 bg-kb-500/10 text-kb-300 hover:bg-kb-500/20",
                )}
              >
                Open planner
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
          <SharedColumn
            title="Positive"
            total={-balance.pointsSpent}
            modifiers={modifiers.filter(
              (modifier) => modifier.category === "positive",
            )}
            isPositive
          />
          <SharedColumn
            title="Negative"
            total={balance.pointsGained}
            modifiers={modifiers.filter(
              (modifier) => modifier.category === "negative",
            )}
            isPositive={false}
          />
        </div>
      </div>
    </main>,
    document.body,
  );
}
