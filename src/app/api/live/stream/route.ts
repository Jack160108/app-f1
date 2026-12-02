import type { LiveSnapshot } from "@/domain";
import { connection } from "next/server";

import { getLiveProvider } from "@/providers";

export async function GET(request: Request): Promise<Response> {
  await connection();

  const provider = getLiveProvider();
  const session = await provider.getCurrentSession().catch(() => null);
  const encoder = new TextEncoder();

  let cleanup = (): void => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;

      const send = (event: string, payload: unknown): void => {
        if (closed) {
          return;
        }
        try {
          controller.enqueue(
            encoder.encode(
              `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`,
            ),
          );
        } catch {
          closed = true;
        }
      };

      if (!session) {
        send("error", { error: "no_session" });
        closed = true;
        controller.close();
        return;
      }

      send("session", session);

      const unsubscribe = provider.subscribe(
        session.sessionKey,
        (snapshot: LiveSnapshot) => send("snapshot", snapshot),
      );

      const keepAlive = setInterval(() => send("keepalive", {}), 15_000);

      cleanup = (): void => {
        if (closed) {
          return;
        }
        closed = true;
        clearInterval(keepAlive);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // stream already closed
        }
      };

      request.signal.addEventListener("abort", cleanup);
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
