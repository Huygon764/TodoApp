import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNow, useStay } from "@/hooks/useStay";
import {
  STAY_LEVELS,
  STAY_LEVEL_MAX,
  STAY_LEVEL_MIN,
  STAY_LEVEL_STEP,
  formatClock,
  formatHm,
  formatLevel,
  formatShortHm,
  stayOutMs,
  stayRemainingMs,
  stayStayedMs,
  stayShare,
  weekColumns,
  weekReached,
} from "@/lib/stayClock";
import { TimerRing, type LabelTone, type RingColor } from "@/components/stay/TimerRing";
import type { StayLevel } from "@/types/stay";

export function StayTab() {
  const { t } = useTranslation();
  const stay = useStay();
  const [picking, setPicking] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [draft, setDraft] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  const day = stay.state?.today ?? null;
  // Ticks while running, and while paused as Out so the out time counts up.
  const ticking =
    day?.status === "running" || (day?.status === "paused" && day.pausedAs === "out");
  const now = useNow(stay.offsetMs, ticking);

  // The Escape / Out choice belongs to a running day. If the day leaves
  // running (another device paused it), drop the choice so a later resume
  // does not bring it back.
  const status = day?.status;
  useEffect(() => {
    if (status !== "running") setPicking(false);
    if (status === "done") setCustomOpen(false);
  }, [status]);

  if (!day || !stay.state) {
    return <div className="h-80" aria-busy="true" />;
  }

  const { level } = day;
  const stayed = stayStayedMs(day, now);
  const remaining = stayRemainingMs(day, now);
  const out = stayOutMs(day, now);

  const color: RingColor = status === "paused" ? "pause" : status === "done" ? "done" : "accent";
  const escaped = status === "paused" && day.pausedAs === "escape";
  const label =
    status === "idle"
      ? t("stay.ofLevel", { level: formatLevel(level) })
      : status === "running"
        ? t("stay.staying")
        : status === "done"
          ? t("stay.stayed", { level: formatLevel(level) })
          : escaped
            ? t("stay.escaped")
            : t("stay.out");
  const tone: LabelTone =
    status === "done" ? "done" : escaped ? "escape" : status === "paused" ? "pause" : "default";

  const cols = weekColumns(stay.state.week, now);
  const reached = weekReached(cols);
  const weekdays = t("stay.weekdays", { returnObjects: true }) as string[];
  const weekdaysLong = t("stay.weekdaysLong", { returnObjects: true }) as string[];
  const todayCol = cols.find((c) => c.isToday);
  const sel = cols.find((c) => c.index === selected) ?? todayCol ?? cols[0]!;
  const dayName = (c: (typeof cols)[number]) =>
    c.isToday ? t("stay.today") : (weekdaysLong[c.index] ?? "");
  // The selected day's line, e.g. "Tue · 6h12 of 8h · 3 escapes · closed".
  const detail: { text: string; className?: string }[] = !sel.started
    ? [{ text: t("stay.dayNotStarted") }]
    : [
        {
          text: t("stay.dayOf", {
            stayed: formatShortHm(sel.stayedMs),
            level: formatLevel(sel.level ?? level),
          }),
        },
        ...(sel.escapes > 0
          ? [{ text: t("stay.dayEscapes", { count: sel.escapes }), className: "text-escape" }]
          : []),
        ...(sel.reached
          ? [{ text: t("stay.dayReached"), className: "text-done" }]
          : sel.closed
            ? [{ text: t("stay.dayClosed") }]
            : []),
      ];

  const choose = (reason: "escape" | "out") => {
    setPicking(false);
    stay.pause.mutate(reason);
  };
  const changeLevel = (l: StayLevel) => {
    setCustomOpen(false);
    if (l !== level) stay.setLevel.mutate(l);
  };
  const isPreset = STAY_LEVELS.includes(level);
  // After Start the level can only go down.
  const draftMax = status === "idle" ? STAY_LEVEL_MAX : level;
  const toggleCustom = () => {
    setDraft(level);
    setCustomOpen((open) => !open);
  };
  const stepDraft = (dir: 1 | -1) =>
    setDraft((d) => Math.min(draftMax, Math.max(STAY_LEVEL_MIN, d + dir * STAY_LEVEL_STEP)));
  const stepClass =
    "w-[34px] h-[34px] rounded-lg bg-bg-surface border border-border-default text-base text-text-secondary disabled:text-text-faint disabled:cursor-not-allowed";

  return (
    <div className="text-sm font-medium">
      <div className="flex bg-bg-surface border border-border-subtle rounded-[10px] p-[3px]">
        {STAY_LEVELS.map((l) => {
          const disabled = stay.busy || status === "done" || (status !== "idle" && l > level);
          return (
            <button
              key={l}
              type="button"
              disabled={disabled}
              aria-pressed={l === level && !customOpen}
              onClick={() => changeLevel(l)}
              className={`flex-1 py-[7px] rounded-[7px] text-[13px] transition-colors disabled:cursor-not-allowed ${
                l === level && !customOpen
                  ? "bg-bg-elevated text-white disabled:text-text-faint"
                  : "text-text-tertiary hover:text-text-secondary disabled:text-text-faint disabled:hover:text-text-faint"
              }`}
            >
              {l}h
            </button>
          );
        })}
        <button
          type="button"
          disabled={stay.busy || status === "done" || (status !== "idle" && level <= STAY_LEVEL_MIN)}
          aria-pressed={!isPreset || customOpen}
          onClick={toggleCustom}
          className={`flex-1 py-[7px] rounded-[7px] text-[13px] transition-colors disabled:cursor-not-allowed ${
            !isPreset || customOpen
              ? "bg-bg-elevated text-white disabled:text-text-faint"
              : "text-text-tertiary hover:text-text-secondary disabled:text-text-faint disabled:hover:text-text-faint"
          }`}
        >
          {isPreset ? t("stay.custom") : formatLevel(level)}
        </button>
      </div>
      {customOpen && status !== "done" && (
        <div className="flex items-center justify-center gap-2 mt-2.5">
          <button
            type="button"
            aria-label={t("stay.lessLevel")}
            disabled={draft <= STAY_LEVEL_MIN}
            onClick={() => stepDraft(-1)}
            className={stepClass}
          >
            −
          </button>
          <span className="min-w-16 text-center font-semibold text-white tabular-nums">
            {formatLevel(draft)}
          </span>
          <button
            type="button"
            aria-label={t("stay.moreLevel")}
            disabled={draft >= draftMax}
            onClick={() => stepDraft(1)}
            className={stepClass}
          >
            +
          </button>
          <button
            type="button"
            disabled={stay.busy}
            onClick={() => changeLevel(draft)}
            className="rounded-lg bg-bg-elevated border border-border-default text-text-secondary px-3.5 py-1.5 text-xs"
          >
            {t("stay.set")}
          </button>
        </div>
      )}
      <p className="text-xs text-text-muted text-center mt-2 min-h-[17px]">
        {isPreset ? t(`stay.levelHint.${level}`) : ""}
      </p>

      <TimerRing
        fraction={stayShare(day, now)}
        color={color}
        time={formatClock(remaining)}
        label={label}
        labelTone={tone}
        dim={status === "idle"}
      />

      <div className="flex justify-center gap-5 text-[13px] text-text-muted tabular-nums">
        <span>
          <b className="font-semibold text-text-secondary">{formatHm(stayed)}</b>{" "}
          {t("stay.metaStayed")}
        </span>
        <span>
          <b className="font-semibold text-escape">{day.escapes}</b>{" "}
          {t("stay.metaEscapes", { count: day.escapes })}
        </span>
        <span>
          <b className="font-semibold text-text-secondary">{formatHm(out)}</b>{" "}
          {t("stay.metaOut")}
        </span>
      </div>

      {picking && status === "running" ? (
        <div className="mt-[18px] grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => choose("escape")}
            disabled={stay.busy}
            className="text-left rounded-xl bg-bg-surface border border-escape/35 px-3.5 py-3 hover:bg-bg-elevated transition-colors"
          >
            <b className="block font-semibold text-escape">{t("stay.escape")}</b>
            <span className="text-xs text-text-muted">{t("stay.escapeHint")}</span>
          </button>
          <button
            type="button"
            onClick={() => choose("out")}
            disabled={stay.busy}
            className="text-left rounded-xl bg-bg-surface border border-border-default px-3.5 py-3 hover:bg-bg-elevated transition-colors"
          >
            <b className="block font-semibold text-white">{t("stay.outChoice")}</b>
            <span className="text-xs text-text-muted">{t("stay.outHint")}</span>
          </button>
          <button
            type="button"
            onClick={() => setPicking(false)}
            className="col-span-2 text-xs text-text-muted py-1 hover:text-text-secondary transition-colors"
          >
            {t("stay.keepStaying")}
          </button>
        </div>
      ) : status === "idle" ? (
        <button
          type="button"
          disabled={stay.busy}
          onClick={() => stay.start.mutate()}
          className="w-full mt-[18px] rounded-xl bg-accent-primary hover:bg-accent-hover text-white font-semibold py-3 transition-colors disabled:opacity-50"
        >
          {t("stay.start")}
        </button>
      ) : status === "running" ? (
        <button
          type="button"
          onClick={() => setPicking(true)}
          className="w-full mt-[18px] rounded-xl border border-border-strong text-text-secondary font-semibold py-3 hover:bg-border-subtle transition-colors"
        >
          {t("stay.pause")}
        </button>
      ) : status === "paused" ? (
        <button
          type="button"
          disabled={stay.busy}
          onClick={() => stay.resume.mutate()}
          className="w-full mt-[18px] rounded-xl bg-accent-primary hover:bg-accent-hover text-white font-semibold py-3 transition-colors disabled:opacity-50"
        >
          {t("stay.resume")}
        </button>
      ) : null}

      <div className="mt-[22px] pt-[18px] border-t border-border-subtle">
        <div className="flex justify-between text-xs text-text-muted mb-2.5">
          <b className="font-semibold text-[13px] text-text-secondary">{t("stay.thisWeek")}</b>
          <span>{t("stay.reached", { n: reached })}</span>
        </div>
        <div className="grid grid-cols-7 gap-2 h-[104px]">
          {cols.map((c) => (
            <button
              key={c.index}
              type="button"
              aria-pressed={c === sel}
              onClick={() => setSelected(c.index)}
              onMouseEnter={() => setSelected(c.index)}
              className="flex flex-col items-center gap-1"
            >
              <em className="not-italic text-[11px] text-escape min-h-[15px] tabular-nums">
                {c.escapes > 0 ? c.escapes : ""}
              </em>
              <div
                className={`w-full max-w-[26px] flex-1 flex items-end bg-bg-surface rounded-md overflow-hidden ${
                  c === sel ? "outline outline-1 outline-border-strong outline-offset-2" : ""
                }`}
              >
                <i
                  className={`block w-full ${c.reached ? "bg-done" : "bg-accent-primary opacity-50"}`}
                  style={{ height: `${Math.round(c.share * 100)}%` }}
                />
              </div>
              <span
                className={`text-[11px] min-h-[15px] tabular-nums ${c.reached ? "text-done" : "text-text-tertiary"}`}
              >
                {c.started ? formatShortHm(c.stayedMs) : ""}
              </span>
              <small
                className={`text-[11px] whitespace-nowrap ${
                  c === sel ? "text-white" : c.isToday ? "text-text-secondary" : "text-text-muted"
                }`}
              >
                {c.isToday ? t("stay.today") : (weekdays[c.index] ?? "")}
              </small>
            </button>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-text-tertiary tabular-nums min-h-[17px]">
          <b className="font-semibold text-white">{dayName(sel)}</b>
          {detail.map((part) => (
            <span key={part.text} className={part.className}>
              {" · "}
              {part.text}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
