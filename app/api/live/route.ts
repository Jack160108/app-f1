import type { LiveProvider } from "@/providers/types";
import { getOpenF1Provider } from "@/providers";

export async function GET() {
  const provider = getOpenF1Provider() as LiveProvider;
  const session = await provider.getCurrentSession();

  if (!session) {
    return new Response(
      JSON.stringify({ error: { code: "session_not_found", message: "Nessuna sessione attiva" } }),
      {
        status: 404,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  return new Response(
    JSON.stringify({ session }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store, max-age=10",
      },
    },
  );
}