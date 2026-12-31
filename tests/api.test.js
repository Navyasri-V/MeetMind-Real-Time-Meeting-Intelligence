import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/summarize.js";

async function call(body, method = "POST") {
  const res = { status(c) { this.code = c; return this; }, json(d) { this.data = d; return this; } };
  await handler({ method, body }, res);
  return res;
}

test("rejects bad requests and returns a summary", async t => {
  delete process.env.ANTHROPIC_API_KEY;
  assert.equal((await call({})).code, 503);
  process.env.ANTHROPIC_API_KEY = "test-key";
  process.env.ACCESS_CODE = "secret";
  assert.equal((await call({}, "GET")).code, 405);
  assert.equal((await call({ accessCode: "no", transcript: "hi" })).code, 401);
  assert.equal((await call({ accessCode: "secret", transcript: " " })).code, 400);
  assert.equal((await call({ accessCode: "secret", transcript: "x".repeat(60001) })).code, 413);
  t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ content: [{ type: "text", text: "Summary ok" }] })));
  const ok = await call({ accessCode: "secret", transcript: "A: hello" });
  assert.equal(ok.data.summary, "Summary ok");
});
