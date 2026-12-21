import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import worker from "../cloudflare/account.mjs";

const origin = "https://gamesbank-preview.example.test";
const env = {
  SUPABASE_URL: process.env.GAMESBANK_TEST_SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY: process.env.GAMESBANK_TEST_SUPABASE_KEY,
  ACCOUNT_SECRET: randomUUID(),
  ACCOUNT_RPC_PROOF: process.env.GAMESBANK_TEST_RPC_PROOF,
  ACCOUNT_LIMITER: { limit: async () => ({ success: true }) },
};
const mailpit = process.env.GAMESBANK_TEST_MAILPIT_URL;

function post(body, cookie = "") {
  return worker.fetch(new Request(origin + "/api/account", {
    method: "POST",
    headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }), env);
}

async function emailCode(email, seen) {
  for (let attempt = 0; attempt < 25; attempt++) {
    const inbox = await (await fetch(new URL("/api/v1/messages", mailpit))).json();
    const message = inbox.messages.find((entry) =>
      !seen.has(entry.ID) && entry.To.some((recipient) => recipient.Address === email));
    if (message) {
      seen.add(message.ID);
      const detail = await (await fetch(new URL("/api/v1/message/" + message.ID, mailpit))).json();
      if(!detail.HTML?.includes('<strong>')) {
        const format = (detail.HTML||'').includes('href=') ? 'link-only' : detail.HTML ? 'other-html' : 'no-html';
        throw Error('Disposable mail format: '+format);
      }
      const code = detail.HTML?.match(/<strong>\s*(\d{6,10})\s*<\/strong>/i)?.[1];
      assert.ok(code, "the delivered message must contain a numeric code");
      return code;
    }
    await delay(200);
  }
  assert.fail("no email arrived for the test address");
}

test("local Supabase delivers separate registration and password sign-in codes", {
  skip: !mailpit || !env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY || !env.ACCOUNT_RPC_PROOF,
  timeout: 60_000,
}, async () => {
  assert.ok(mailpit==="http://127.0.0.1:54324" && env.SUPABASE_URL==="http://127.0.0.1:54321","Only disposable loopback services are allowed");
  const email = "gamesbank-" + randomUUID() + "@example.com";
  let password = randomUUID();
  const seen = new Set();
  const owners = new Set();
  const cookies=new Map();
  function absorb(response){for(const header of response.headers.getSetCookie()){const pair=header.split(";",1)[0],split=pair.indexOf("=");if(split<0)continue;const name=pair.slice(0,split),value=pair.slice(split+1);if(value)cookies.set(name,value);else cookies.delete(name);}}
  const jar=()=>[...cookies].map(([name,value])=>name+"="+value).join("; ");
  for (const mode of ["register", "sign-in", "reset-password", "sign-in"]) {
    if (seen.size) await delay(1100);
    if (mode==="reset-password") password=randomUUID();
    const intent=randomUUID();
    const start = await post({ step: "begin", mode, email, password, intent },jar());
    const begun=await start.json();
    assert.equal(start.status,200);assert.equal(begun.step,"verify");assert.equal(begun.intent,intent);absorb(start);
    const code = await emailCode(email, seen);
    const pending=await post({step:"status",intent},jar());
    assert.equal((await pending.json()).pendingVerification.intent,intent);
    const finish = await post({ step: "verify", code, intent }, jar());
    const result = await finish.json();
    assert.equal(result.step, mode === "register" ? "registered" : mode === "reset-password" ? "password-reset" : "signed-in");
    absorb(finish);
    if (mode !== "sign-in") {
      assert.equal((await (await post({step:"status"},jar())).json()).step,"guest");
    } else {
      owners.add(result.userId);assert.ok(result.userId);assert.ok(result.accountGeneration);
      const restored=await post({step:"status",generation:result.accountGeneration},jar());
      const state=await restored.json();assert.equal(state.step,"signed-in");assert.equal(state.userId,result.userId);
      assert.equal((await (await post({step:"status"},jar())).json()).step,"guest");
      const logout=await post({step:"sign-out",generation:result.accountGeneration,expectedOwnerId:result.userId},jar());absorb(logout);assert.equal((await logout.json()).revocationConfirmed,true);
      assert.equal((await (await post({step:"status",generation:result.accountGeneration},jar())).json()).step,"guest");
    }
  }
  assert.equal(owners.size,1);
  assert.equal(seen.size,4);
});
