import { forwardRef } from "react";
import type {
  KordBreachModifier,
  KordBreachSeason,
} from "@/data/kordBreachModifiers";
import { cn } from "@/lib/utils";
import {
  getKordBreachIconSlug,
  tokenizeKordBreachEffect,
  type KordBreachBalance,
  type KordBreachStatus,
} from "@/utils/kordBreach";

// Fixed export width; the image is rendered at 2x for crisp text.
export const KORD_BREACH_CARD_WIDTH = 1200;
export const KORD_BREACH_CARD_BACKGROUND = "#0a0c0f";

const FONT_STACK =
  '"Bender", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

function formatPoints(points: number) {
  if (points > 0) return `+${points}`;
  if (points < 0) return `−${Math.abs(points)}`;
  return "0";
}

function CardEffect({ effect }: { effect: string }) {
  return (
    <>
      {tokenizeKordBreachEffect(effect).map((segment, index) =>
        segment.emphasized ? (
          <span
            key={`${segment.text}-${index}`}
            className="font-bold text-white"
          >
            {segment.text}
          </span>
        ) : (
          <span key={`${segment.text}-${index}`}>{segment.text}</span>
        ),
      )}
    </>
  );
}

function CardModifierRow({ modifier }: { modifier: KordBreachModifier }) {
  const isPositive = modifier.category === "positive";

  return (
    <div
      className={cn(
        "relative flex items-start gap-4 border px-4 py-3",
        isPositive
          ? "border-kb-500/20 bg-[linear-gradient(100deg,rgb(var(--kb-tint-strong)_/_0.32)_0%,rgb(var(--kb-tint-ink)_/_0.6)_45%,rgb(17_20_24_/_0.9)_100%)]"
          : "border-red-500/20 bg-[linear-gradient(100deg,rgb(107_38_38_/_0.34)_0%,rgb(30_20_22_/_0.6)_45%,rgb(17_20_24_/_0.9)_100%)]",
      )}
    >
      <span
        className={cn(
          "absolute inset-y-0 left-0 w-[3px]",
          isPositive ? "bg-kb-400" : "bg-red-400",
        )}
      />
      <span
        className={cn(
          "flex h-12 w-12 shrink-0 items-center justify-center border-r pr-3",
          isPositive ? "border-kb-500/20" : "border-red-500/20",
        )}
      >
        <img
          src={`/kord-breach/icons/${getKordBreachIconSlug(modifier.id)}.png`}
          alt=""
          width={44}
          height={44}
          className="h-11 w-11 object-contain"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-[15px] font-bold uppercase tracking-[0.08em] text-white">
            {modifier.name}
          </span>
          <span
            className={cn(
              "shrink-0 text-lg font-black tabular-nums",
              isPositive ? "text-kb-300" : "text-red-300",
            )}
          >
            {formatPoints(modifier.points)}
          </span>
        </span>
        <span className="mt-1 block space-y-0.5">
          {modifier.effects.map((effect) => (
            <span
              key={effect}
              className="block text-[12px] leading-snug text-[#9aa3ad]"
            >
              <CardEffect effect={effect} />
            </span>
          ))}
        </span>
      </span>
    </div>
  );
}

function CardColumn({
  title,
  label,
  total,
  modifiers,
  tone,
}: {
  title: string;
  label: string;
  total: number;
  modifiers: readonly KordBreachModifier[];
  tone: "positive" | "negative";
}) {
  const isPositive = tone === "positive";

  return (
    <section className="flex min-w-0 flex-col">
      <div
        className={cn(
          "mb-3 flex items-center justify-between border-y px-4 py-2.5",
          isPositive
            ? "border-kb-500/25 bg-[linear-gradient(90deg,rgb(var(--kb-tint-deep)_/_0.6)_0%,rgb(var(--kb-tint-deep)_/_0.15)_100%)]"
            : "border-red-500/25 bg-[linear-gradient(90deg,rgb(69_29_31_/_0.62)_0%,rgb(69_29_31_/_0.15)_100%)]",
        )}
      >
        <span className="flex items-baseline gap-3">
          <span className="text-xl font-black uppercase tracking-[0.14em] text-white">
            {title}
          </span>
          <span
            className={cn(
              "text-[11px] font-bold uppercase tracking-[0.2em]",
              isPositive ? "text-kb-400" : "text-red-400",
            )}
          >
            {label}
          </span>
        </span>
        <span
          className={cn(
            "text-2xl font-black tabular-nums",
            isPositive ? "text-kb-300" : "text-red-300",
          )}
        >
          {isPositive ? formatPoints(-total) : formatPoints(total)}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {modifiers.length > 0 ? (
          modifiers.map((modifier) => (
            <CardModifierRow key={modifier.id} modifier={modifier} />
          ))
        ) : (
          <div className="border border-dashed border-white/10 px-4 py-6 text-center text-xs uppercase tracking-[0.2em] text-[#6b7480]">
            None selected
          </div>
        )}
      </div>
    </section>
  );
}

export const KordBreachBuildCard = forwardRef<
  HTMLDivElement,
  {
    season: KordBreachSeason;
    modifiers: readonly KordBreachModifier[];
    balance: KordBreachBalance;
    status: KordBreachStatus;
    displayUrl: string;
  }
>(function KordBreachBuildCard(
  { season, modifiers, balance, status, displayUrl },
  ref,
) {
  const positives = modifiers.filter(
    (modifier) => modifier.category === "positive",
  );
  const negatives = modifiers.filter(
    (modifier) => modifier.category === "negative",
  );
  const isAcceptable = status.kind !== "deficit";
  const seasonNumber = String(season.number).padStart(2, "0");

  return (
    <div
      ref={ref}
      data-kord-accent={season.accent}
      style={{
        width: KORD_BREACH_CARD_WIDTH,
        fontFamily: FONT_STACK,
        backgroundColor: KORD_BREACH_CARD_BACKGROUND,
      }}
      className="relative overflow-hidden text-white"
    >
      {/* Backdrop: faint tactical grid with an accent glow in the corner. */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgb(255 255 255 / 0.025) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.025) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
      <div
        className="pointer-events-none absolute -left-40 -top-48 h-[520px] w-[720px]"
        style={{
          background:
            "radial-gradient(closest-side, rgb(var(--kb-500) / 0.16), transparent)",
        }}
      />
      <div className="absolute inset-x-0 top-0 h-[3px] bg-[linear-gradient(90deg,rgb(var(--kb-400))_0%,rgb(var(--kb-400)_/_0.35)_40%,transparent_100%)]" />

      <div className="relative px-12 pb-10 pt-11">
        <header className="flex items-end justify-between gap-10 border-b border-white/10 pb-8">
          <div className="min-w-0">
            <p className="text-[13px] font-bold uppercase tracking-[0.42em] text-kb-400">
              {season.logoUrl
                ? "Tarkov · Personal build"
                : `Tarkov Season ${seasonNumber} · Personal build`}
            </p>
            {season.logoUrl ? (
              <img
                src={season.logoUrl}
                alt={season.titleParts.join(" ")}
                width={478}
                height={176}
                className="mt-4 h-[132px] w-auto"
              />
            ) : (
              <h1 className="mt-4 flex items-center text-[56px] font-black uppercase leading-none tracking-[0.08em]">
                <span className="rounded-[2px] bg-white px-3 py-1.5 text-[#0a0c0f]">
                  {season.titleParts[0]}
                </span>
                <span className="relative ml-4">
                  {season.titleParts[1]}
                  <span className="absolute -right-4 bottom-1 h-0 w-0 border-b-[14px] border-l-[14px] border-b-kb-400 border-l-transparent" />
                </span>
              </h1>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-5">
            <div className="text-right">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#8b949e]">
                Points balance
              </p>
              <p
                className={cn(
                  "mt-2 inline-flex border px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.18em]",
                  isAcceptable
                    ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                    : "border-red-400/40 bg-red-400/10 text-red-300",
                )}
              >
                {status.title}
              </p>
              <p className="mt-2 text-[12px] uppercase tracking-[0.14em] text-[#8b949e]">
                Cost{" "}
                <span className="font-bold text-kb-300">
                  {formatPoints(-balance.pointsSpent)}
                </span>
                <span className="mx-2 text-white/20">/</span>
                Grant{" "}
                <span className="font-bold text-red-300">
                  {formatPoints(balance.pointsGained)}
                </span>
              </p>
            </div>
            <div
              className={cn(
                "flex h-[104px] w-[104px] items-center justify-center border-2 bg-black/40",
                isAcceptable
                  ? "border-emerald-400/60 text-emerald-300 shadow-[0_0_40px_rgb(16_185_129_/_0.18)]"
                  : "border-red-400/60 text-red-300 shadow-[0_0_40px_rgb(239_68_68_/_0.18)]",
              )}
            >
              <span className="text-[44px] font-black tabular-nums leading-none">
                {formatPoints(balance.balance)}
              </span>
            </div>
          </div>
        </header>

        <main className="mt-8 grid grid-cols-2 gap-8">
          <CardColumn
            title="Positive"
            label="Cost points"
            total={balance.pointsSpent}
            modifiers={positives}
            tone="positive"
          />
          <CardColumn
            title="Negative"
            label="Grant points"
            total={balance.pointsGained}
            modifiers={negatives}
            tone="negative"
          />
        </main>

        {season.globalModifiers.length > 0 && (
          <section className="mt-8 border border-white/[0.07] bg-white/[0.02] px-5 py-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#8b949e]">
              Season modifiers &middot; apply to everyone
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {season.globalModifiers.map((modifier) => (
                <span
                  key={modifier.id}
                  className="inline-flex items-center gap-2 border border-white/10 bg-black/30 py-1 pl-1.5 pr-3 text-[11px] font-bold uppercase tracking-[0.1em] text-[#c9d1d9]"
                >
                  <img
                    src={`/kord-breach/icons/${getKordBreachIconSlug(modifier.id)}.png`}
                    alt=""
                    width={22}
                    height={22}
                    className="h-[22px] w-[22px] object-contain"
                  />
                  {modifier.name}
                </span>
              ))}
            </div>
          </section>
        )}

        <footer className="mt-8 flex items-center justify-between gap-6 border-t border-white/10 pt-5 text-[12px] uppercase tracking-[0.16em] text-[#6b7480]">
          <span className="flex items-center gap-3">
            <span className="h-2 w-2 bg-kb-400" />
            <span className="font-bold text-[#c9d1d9]">Season Perk Calc</span>
            <span className="normal-case tracking-[0.04em]">{displayUrl}</span>
          </span>
          <span>
            {season.preliminary
              ? "Announced values · may change before launch"
              : `${modifiers.length} modifier${modifiers.length === 1 ? "" : "s"}`}
          </span>
        </footer>
      </div>
    </div>
  );
});
