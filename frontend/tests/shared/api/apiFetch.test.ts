import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { ApiError, apiFetch } from "../../../src/shared/api/apiFetch";
import { apiServer } from "../../setup";

const XSRF_COOKIE = "XSRF-TOKEN";

function setXsrfCookie(value: string) {
  document.cookie = `${XSRF_COOKIE}=${encodeURIComponent(value)}; path=/`;
}

/** Answers every request to the URL and remembers the last request. */
function recordRequestsTo(url: string, response: Response = HttpResponse.json({})) {
  const recorded: { request?: Request } = {};
  apiServer.use(
    http.all(url, ({ request }) => {
      recorded.request = request;
      return response;
    }),
  );
  return recorded;
}

describe("apiFetch", () => {
  afterEach(() => {
    document.cookie = `${XSRF_COOKIE}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  });

  it("apiFetch_postWithCookie_addsXsrfHeader", async () => {
    setXsrfCookie("token 123");
    const recorded = recordRequestsTo("/api/v1/things");

    await apiFetch("/api/v1/things", { method: "POST" });

    expect(recorded.request?.headers.get("X-XSRF-TOKEN")).toBe("token 123");
  });

  it("apiFetch_getWithCookie_omitsXsrfHeader", async () => {
    setXsrfCookie("token 123");
    const recorded = recordRequestsTo("/api/v1/things");

    await apiFetch("/api/v1/things", { method: "GET" });

    expect(recorded.request?.headers.has("X-XSRF-TOKEN")).toBe(false);
  });

  it("apiFetch_postWithoutCookie_omitsXsrfHeader", async () => {
    const recorded = recordRequestsTo("/api/v1/things");

    await apiFetch("/api/v1/things", { method: "POST" });

    expect(recorded.request?.headers.has("X-XSRF-TOKEN")).toBe(false);
  });

  it("apiFetch_anyRequest_includesCredentials", async () => {
    const recorded = recordRequestsTo("/api/v1/things");

    await apiFetch("/api/v1/things", {});

    expect(recorded.request?.credentials).toBe("include");
  });

  it("apiFetch_jsonResponse_returnsParsedBody", async () => {
    recordRequestsTo("/api/v1/ping", HttpResponse.json({ status: "ok" }));

    await expect(apiFetch("/api/v1/ping", {})).resolves.toEqual({ status: "ok" });
  });

  it("apiFetch_noContent_returnsUndefined", async () => {
    recordRequestsTo("/api/v1/things", new HttpResponse(null, { status: 204 }));

    await expect(apiFetch("/api/v1/things", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("apiFetch_problemResponse_throwsApiErrorWithProblem", async () => {
    const problem = { title: "Not Found", status: 404, detail: "No course 7" };
    recordRequestsTo(
      "/api/v1/courses/7",
      HttpResponse.json(problem, {
        status: 404,
        headers: { "Content-Type": "application/problem+json" },
      }),
    );

    const error: unknown = await apiFetch("/api/v1/courses/7", {}).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, problem: { detail: "No course 7" } });
  });
});
