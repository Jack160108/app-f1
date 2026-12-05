import Link from "next/link";

import { StatePanel } from "@/components/ui/state-panel";

export default function RaceNotFound() {
  return (
    <StatePanel
      eyebrow="404"
      title="Gara non trovata"
      description="La gara richiesta non esiste nel calendario di questa stagione."
      action={
        <Link
          href="/"
          className="bg-accent text-accent-contrast hover:bg-accent-strong focus-visible:outline-accent rounded-full px-5 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Vai al calendario
        </Link>
      }
    />
  );
}
