export function jsonResponse(data: unknown, cacheControl: string): Response {
  return Response.json(data, {
    status: 200,
    headers: { "Cache-Control": cacheControl },
  });
}
