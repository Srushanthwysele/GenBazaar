import assert from "node:assert/strict";
import test from "node:test";
import { apiRequest } from "./api.js";

test("server errors keep their HTTP status and can be retried", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ message: "Internal server error" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });

  try {
    await assert.rejects(apiRequest("/shopping-groups"), (error) => {
      assert.equal(error.status, 503);
      assert.equal(error.code, "API_UNAVAILABLE");
      assert.equal(error.retryable, true);
      assert.match(error.message, /HTTP 503/);
      return true;
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("surfaces the safe database-unavailable message from the backend", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify({
      statusCode: 503,
      code: "DATABASE_UNAVAILABLE",
      message: "The database is temporarily unavailable. Please retry.",
    }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });

  try {
    await assert.rejects(apiRequest("/auth/login", { method: "POST", body: {} }), (error) => {
      assert.equal(error.status, 503);
      assert.equal(error.code, "API_UNAVAILABLE");
      assert.equal(error.retryable, true);
      assert.equal(error.message, "The database is temporarily unavailable. Please retry.");
      return true;
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("coalesces concurrent identical GET requests", async () => {
  const originalFetch = globalThis.fetch;
  let requestCount = 0;
  let resolveResponse;
  const response = new Promise((resolve) => {
    resolveResponse = resolve;
  });
  globalThis.fetch = async () => {
    requestCount += 1;
    return response;
  };

  try {
    const first = apiRequest("/shopping-groups");
    const second = apiRequest("/shopping-groups");
    assert.equal(requestCount, 1);
    resolveResponse(new Response("[]", {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }));
    const results = await Promise.all([first, second]);
    assert.deepEqual(results, [[], []]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
