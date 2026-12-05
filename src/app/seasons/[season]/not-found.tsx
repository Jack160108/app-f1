import Link from "next/link";

import { StatePanel } from "@/components/ui/state-panel";

export default function SeasonNotFound() {
  return (
    <StatePanel
      eyebrow="404"
      title="Stagione non trovata"
      description="La stagione richiesta non esiste oppure non ha gare in calendario."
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
