import test from "node:test";
import assert from "node:assert/strict";
import {secureApi,mountChat} from "../src/views/session.mjs";

test("default API stays on this origin and chat is optional", async () => {
  delete process.env.VUE_APP_API_BASE;
  delete process.env.VUE_APP_COZE_BOT_ID;
  globalThis.window={location:{href:"https://app.example/path/"}};
  assert.equal(secureApi("/api/models"), "https://app.example/api/models");
  await mountChat();
  delete globalThis.window;
});
