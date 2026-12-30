import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import axios from "axios";
import { sendMessage } from "./lark.js";

const REPORT = "header\nBuild\nREPORTER = tester\nFARM = f1\nURL = https://x/?a=1&b=2";

beforeEach(() => {
  process.env.LARK_WEBHOOK_URL = "http://lark.test";
  delete process.env.tester;
  mock.method(console, "log", () => {});
  mock.method(console, "warn", () => {});
});
afterEach(() => mock.restoreAll());

function mockPost(data = { code: 0 }) {
  return mock.method(axios, "post", async () => ({ data }));
}

test("keeps everything after the first = in a value", async () => {
  const post = mockPost();
  await sendMessage({ text: REPORT });
  const { elements } = post.mock.calls[0].arguments[1].card.body;
  assert.match(elements.at(-1).text.content, /URL = \*\*https:\/\/x\/\?a=1&b=2\*\*/);
});

test("rejects when Lark answers HTTP 200 with an error code", async () => {
  mockPost({ code: 19001, msg: "param invalid" });
  await assert.rejects(sendMessage({ text: REPORT }), /19001: param invalid/);
});

test("single-line error code message has a clean title", async () => {
  const post = mockPost();
  await sendMessage({ text: "New Error Code Found" });
  assert.equal(post.mock.calls[0].arguments[1].card.header.title.content, "New Error Code Found");
});

test("waits for the direct message even when the card fails", async () => {
  process.env.tester = "tester@example.com";
  mock.method(globalThis, "fetch", async () => Response.json({ code: 0, tenant_access_token: "t", expire: 7200 }));
  let delivered = false;
  mock.method(axios, "post", async (url) => {
    if (url === "http://lark.test") throw new Error("card failed");
    await new Promise((resolve) => setTimeout(resolve, 20));
    delivered = true;
    return { data: { code: 0 } };
  });
  await assert.rejects(sendMessage({ text: REPORT }), /card failed/);
  assert.equal(delivered, true);
});
