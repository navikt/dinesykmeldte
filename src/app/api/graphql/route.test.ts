import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({ oboToken: vi.fn() }));

vi.mock("@navikt/oasis", () => ({
  getToken: () => "synthetic-token",
  validateToken: async () => ({ ok: true }),
  parseIdportenToken: () => ({ ok: true, pid: "synthetic-pid" }),
  requestOboToken: mocks.oboToken,
}));
vi.mock("../../../utils/env", () => ({
  isLocalOrDemo: false,
  browserEnv: { version: "test-version" },
  getServerEnv: () => ({
    DINE_SYKMELDTE_BACKEND_SCOPE: "test-scope",
    DINE_SYKMELDTE_BACKEND_URL: "https://backend.invalid",
  }),
}));

const postMineSykmeldte = () =>
  POST(
    new Request("http://localhost/api/graphql", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        query: "query { mineSykmeldte { narmestelederId } }",
      }),
    }),
    { params: Promise.resolve({}) },
  );

// Runs the route through @as-integrations/next, which the integration
// declares for @apollo/server 5 only.
describe("POST /api/graphql through the Next handler", () => {
  beforeEach(() => {
    mocks.oboToken.mockResolvedValue({ ok: true, token: "obo-token" });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("returns resolver data", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([])));

    const response = await postMineSykmeldte();

    expect(response.status).toBe(200);
    expect(response.headers.get("x-server-version")).toBe("test-version");
    expect(await response.json()).toEqual({ data: { mineSykmeldte: [] } });
  });

  it("serializes backend failures without upstream details", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(new Response("upstream detail", { status: 503 })),
    );

    const response = await postMineSykmeldte();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]).toMatchObject({
      message: "Backend request failed",
      path: ["mineSykmeldte"],
      extensions: { code: "INTERNAL_SERVER_ERROR", serverLogged: true },
    });
    expect(JSON.stringify(body)).not.toContain("upstream detail");
  });
});
