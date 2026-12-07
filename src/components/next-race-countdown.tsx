"use client";

import { useEffect, useState } from "react";

import { createTranslator, type Locale } from "@/lib/i18n";
import { splitCountdown, type CountdownParts } from "@/lib/schedule";

interface NextRaceCountdownProps {
  targetIso: string;
  initialNowIso: string;
  locale: Locale;
}

function pad(value: number): string {
  return value.toString().padStart(2, "0");
}

function formatRemaining(parts: CountdownParts, dayShort: string): string {
  const clock = `${pad(parts.hours)}:${pad(parts.minutes)}:${pad(parts.seconds)}`;
  return parts.days > 0 ? `${parts.days}${dayShort} ${clock}` : clock;
}

export function NextRaceCountdown({
  targetIso,
  initialNowIso,
  locale,
}: NextRaceCountdownProps) {
  const t = createTranslator(locale);
  const target = new Date(targetIso).getTime();
  const [now, setNow] = useState(() => new Date(initialNowIso).getTime());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const remaining = target - now;
  const content =
    Number.isNaN(target) || remaining <= 0
      ? t("nextRace.inProgress")
      : formatRemaining(splitCountdown(remaining), t("nextRace.dayShort"));

  return (
    <span
      role="timer"
      aria-live="off"
      className="font-display text-ink block text-2xl font-bold tabular-nums sm:text-3xl"
    >
      {content}
    </span>
  );
}
