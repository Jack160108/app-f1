import { getOpenF1Provider } from "@/providers";
import type { LiveSession, LiveSnapshot } from "@/domain";

export const GET = async (
  _request: Request,
): Promise<Response> => {
  const provider = getOpenF1Provider();

  const headInit: RequestInit = {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  };

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let active = true;
      let session: LiveSession | null = null;

      try {
        session = await provider.getCurrentSession();
      } catch {
        controller.enqueue(
          encoder.encode(
            `event: error\ndata: {"error": "no_session"}\n\n`,
          ),
        );
        controller.close();
        return;
      }

      if (!session) {
        controller.enqueue(
          encoder.encode(
            `event: error\ndata: {"error": "no_session"}\n\n`,
          ),
        );
        controller.close();
        return;
      }

      const unsubscribe = provider.subscribe(
        session.sessionKey,
        (snapshot: LiveSnapshot) => {
          if (!active) {
            return;
          }
          const data = JSON.stringify({
            sessionKey: snapshot.sessionKey,
            meetingKey: snapshot.meetingKey,
            sessionName: snapshot.sessionName,
            sessionType: snapshot.sessionType,
            year: snapshot.year,
            positionCount: snapshot.positionCount,
            lastUpdate: snapshot.lastUpdate,
            positions: snapshot.positions.map((p) => ({
              driverId: p.driverId,
              position: p.position,
              timeGap: p.timeGap,
              fastestLap: p.fastestLap,
              interval: p.interval,
            })),
            weather: snapshot.weather,
            flags: snapshot.flags,
            messages: snapshot.messages,
          });
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
        },
      );

      const cleanup = async () => {
        active = false;
        unsubscribe();
        controller.close();
      };

      _request.signal.addEventListener("abort", cleanup);

      const keepAlive = setInterval(() => {
        if (!active) {
          clearInterval(keepAlive!);
          return;
        }
        controller.enqueue(encoder.encode(`event: keepalive\ndata: {}\n\n`));
      }, 15000);

      try {
        while (active) {
          await new Promise<void>((resolve) => setTimeout(resolve, 1000));
        }
      } catch {
        // stream closed
      } finally {
        clearInterval(keepAlive!);
        cleanup();
      }
    },
    async cancel() {
      // cleanup on stream cancellation
    },
  });

  return new Response(stream, {
    ...headInit,
  });
};