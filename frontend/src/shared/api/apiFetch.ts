/**
 * The one HTTP function of the app; every generated Orval call goes through it (orval.config.ts → mutator).
 * - Sends the BFF session cookie (`credentials: "include"`); the browser never holds tokens.
 * - Adds the CSRF header to write requests: the BFF compares `X-XSRF-TOKEN` with the `XSRF-TOKEN` cookie.
 * - Returns the parsed body, or throws `ApiError` with the RFC 9457 Problem Details of the backend.
 * Example: `const ping = await apiFetch<PingResponse>("/api/v1/ping", { method: "GET" })`.
 */
export async function apiFetch<T>(url: string, options: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: withXsrfHeader(options),
  });
  if (!response.ok) {
    throw new ApiError(response.status, await readProblem(response));
  }
  return readBody<T>(response);
}

/** RFC 9457 Problem Details, as the backend's handlers send them. */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
}

/** A non-2xx response. `problem` is undefined when the body is not Problem Details JSON. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly problem: ProblemDetail | undefined,
  ) {
    super(problem?.detail ?? problem?.title ?? `HTTP ${String(status)}`);
    this.name = "ApiError";
  }
}

const XSRF_COOKIE = "XSRF-TOKEN";
const XSRF_HEADER = "X-XSRF-TOKEN";
const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function withXsrfHeader(options: RequestInit): Headers {
  const headers = new Headers(options.headers);
  const method = (options.method ?? "GET").toUpperCase();
  const token = readCookie(XSRF_COOKIE);
  if (WRITE_METHODS.has(method) && token !== undefined) {
    headers.set(XSRF_HEADER, token);
  }
  return headers;
}

function readCookie(name: string): string | undefined {
  const prefix = `${name}=`;
  const entry = document.cookie.split("; ").find((cookie) => cookie.startsWith(prefix));
  return entry === undefined ? undefined : decodeURIComponent(entry.slice(prefix.length));
}

async function readBody<T>(response: Response): Promise<T> {
  const text = await response.text();
  if (text === "") {
    return undefined as T;
  }
  const isJson = response.headers.get("Content-Type")?.includes("json") ?? false;
  return (isJson ? JSON.parse(text) : text) as T;
}

async function readProblem(response: Response): Promise<ProblemDetail | undefined> {
  const isJson = response.headers.get("Content-Type")?.includes("json") ?? false;
  if (!isJson) {
    return undefined;
  }
  return (await response.json()) as ProblemDetail;
}
