import type { LiveProvider } from "@/providers/types";
import { getOpenF1Provider } from "@/providers";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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

  const stream = new ReadableStream<string>({
    async start(controller) {
      let inactiveCount = 0;
      const maxInactive = 3;

      try {
        while (true) {
          const session = await provider.getCurrentSession();

          if (!session) {
            controller.close();
            return;
          }

          const event = {
            type: "update",
            session,
          };

          controller.enqueue(`data: ${JSON.stringify(event)}\n\n`);
          inactiveCount = 0;

          await delay(3_000);
        }
      } catch (error) {
        console.error("SSE stream error:", error);
        controller.close();
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}