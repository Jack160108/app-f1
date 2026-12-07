export type ApiErrorCode =
  | "invalid_season"
  | "invalid_round"
  | "invalid_query"
  | "season_not_found"
  | "race_not_found"
  | "upstream_auth_required"
  | "upstream_error";

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;

  constructor(status: number, code: ApiErrorCode, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}

const ERROR_CACHE_CONTROL = "no-store";

export function apiErrorResponse(error: unknown): Response {
  const apiError =
    error instanceof ApiError
      ? error
      : new ApiError(
          502,
          "upstream_error",
          "Unable to load data from the upstream provider",
        );

  return Response.json(
    {
      error: {
        code: apiError.code,
        message: apiError.message,
      },
    } satisfies ApiErrorBody,
    {
      status: apiError.status,
      headers: { "Cache-Control": ERROR_CACHE_CONTROL },
    },
  );
}
