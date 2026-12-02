import { connection } from "next/server";

import { getLiveProvider } from "@/providers";

export const GET = async (): Promise<Response> => {
  await connection();

  const provider = getLiveProvider();

  let session = null;
  try {
    session = await provider.getCurrentSession();
  } catch {
    session = null;
  }

  return new Response(
    JSON.stringify({
      session,
      isLive: session?.isLive ?? false,
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store, max-age=0",
      },
    },
  );
};
