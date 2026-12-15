import { ApolloServer } from "@apollo/server";
import { describe, expect, it, vi } from "vitest";
import { versionHeaderPlugin } from "./versionHeaderPlugin";

vi.mock("../utils/env", () => ({ browserEnv: { version: "test-version" } }));

describe("versionHeaderPlugin", () => {
  it("sets x-server-version to the running build version", async () => {
    const server = new ApolloServer({
      typeDefs: "type Query { ok: Boolean }",
      plugins: [versionHeaderPlugin],
    });

    const result = await server.executeOperation({ query: "{ ok }" });

    expect(result.http.headers.get("x-server-version")).toBe("test-version");
  });
});
