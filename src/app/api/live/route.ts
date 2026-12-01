import { getOpenF1Provider } from "@/providers";

export const GET = async (): Promise<Response> => {
  const provider = getOpenF1Provider();
  const session = await provider.getCurrentSession();

  if (!session) {
    return new Response(
      JSON.stringify({ session: null, isLive: false }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store, max-age=0",
        },
      },
    );
  }

  return new Response(
    JSON.stringify({ session, isLive: true }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store, max-age=0",
      },
    },
  );
};