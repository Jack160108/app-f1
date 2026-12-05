import Link from "next/link";

import { StatePanel } from "@/components/ui/state-panel";

export default function NotFound() {
  return (
    <StatePanel
      eyebrow="404"
      title="Pagina non trovata"
      description="La pagina che cerchi non esiste o è stata spostata."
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
