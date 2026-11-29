import { describe, expect, it } from "vitest";
import { createQueryClient } from "../../src/app/queryClient";

describe("createQueryClient", () => {
  it("createQueryClient_defaults_retriesQueriesOnce", () => {
    const client = createQueryClient();

    expect(client.getDefaultOptions().queries?.retry).toBe(1);
  });

  it("createQueryClient_defaults_doesNotRetryMutations", () => {
    const client = createQueryClient();

    expect(client.getDefaultOptions().mutations?.retry).toBe(0);
  });
});
