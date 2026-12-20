import assert from "node:assert/strict";
import { test, mock } from "node:test";
import worker from "../cloudflare/account.mjs";

const origin = "https://preview.example.com";
const email = "reader@example.com";
const ownerId='11111111-1111-4111-8111-111111111111';
const sessionId='22222222-2222-4222-8222-222222222222';
const accessToken='header.'+Buffer.from(JSON.stringify({sub:ownerId,session_id:sessionId,exp:Math.floor(Date.now()/1000)+86400})).toString('base64url')+'.fixture';
const password = "A GamesBank-only password";
const env = {
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "test-key",
  ACCOUNT_SECRET: "test-encryption-key",
  ACCOUNT_RPC_PROOF: "test-rpc-proof",
  ACCOUNT_LIMITER: { limit: async () => ({ success: true }) },
};

function post(data, cookie = "", from = origin) {
  return worker.fetch(
    new Request(origin + "/api/account", {
      method: "POST",
      headers: {
        Origin: from,
        Cookie: cookie,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    }),
    env,
  );
}
const begin = (mode, value = password) =>
  post({step:"begin",mode,email,password:value,intent:crypto.randomUUID()});
const verify = (cookie, code = "123456") =>
  post({step:"verify",code,intent:challengeIntent(cookie)},cookie);
const challengeIntent=cookie=>cookie.split(';')[0].split('=')[0].replace('__Host-adigungamesbank-account-','');
const cookieFrom = (response) =>
  response.headers.get("Set-Cookie").split(";")[0];

test("product registration and every sign-in require email OTP before releasing a session", async () => {
  let account;
  let activeSession=true;
  let ownerDuration=28_800_000;
  let providerToken=accessToken;
  let sent = 0;
  const mocked = mock.method(globalThis, "fetch", async (url, init) => {
    const payload = JSON.parse(init.body);
    if (url.pathname === "/auth/v1/otp") {
      assert.equal(url.searchParams.get("redirect_to"), origin);
      assert.equal(payload.email, email);
      assert.equal(payload.create_user, !account);
      sent++;
      return Response.json({});
    }
    if (url.pathname === "/auth/v1/verify") {
      assert.equal(payload.email, email);
      if (payload.token !== "123456") return Response.json({}, { status: 403 });
      return Response.json({
        access_token: providerToken,
        refresh_token: "auth-refresh",
        user: { id: ownerId, email, email_confirmed_at: "2026-11-22" },
      });
    }
    assert.equal(init.headers["Content-Profile"], "public");
    assert.equal(payload.worker_proof, env.ACCOUNT_RPC_PROOF);
    if (url.pathname.endsWith('/adigungamesbank_worker_session_owner')) {
      assert.equal(init.headers.Authorization,undefined);
      assert.equal(payload.owner_id,ownerId); assert.equal(payload.provider_session_id,sessionId);
      const now=Date.now();
      const resolved=activeSession ? {userId:ownerId,serverNowMs:now,expiresAtMs:now+ownerDuration} : null;
      if(payload.revoke_session) activeSession=false;
      return Response.json(resolved);
    }
    assert.match(payload.password_proof, /^[a-f0-9]{64}$/);
    if (url.pathname.endsWith("/adigungamesbank_check_product_password")) {
      assert.equal(init.headers.Authorization, undefined);
      return Response.json(account === payload.password_proof);
    }
    assert.equal(init.headers.Authorization, "Bearer "+providerToken);
    if (url.pathname.endsWith("/adigungamesbank_activate_product_account")) {
      account = payload.password_proof;
      return Response.json(true);
    }
    if (url.pathname.endsWith("/adigungamesbank_reset_product_password")) {
      account = payload.password_proof;
      return Response.json(true);
    }
    assert.ok(url.pathname.endsWith("/adigungamesbank_verify_product_session"));
    return Response.json(account === payload.password_proof);
  });
  try {
    assert.equal(
      (await post({ step: "begin" }, "", "https://another-product.example.com"))
        .status,
      403,
    );
    assert.equal((await begin("sign-in")).status, 401);
    assert.equal(sent, 0);
    assert.equal((await verify("")).status, 400);

    const crossOrigin = await post(
      { step: "begin", mode: "register", email, password },
      "",
      "https://other.example.com",
    );
    assert.equal(crossOrigin.status, 403);
    const registration = await begin("register");
    assert.deepEqual(await registration.json(),{step:"verify",intent:challengeIntent(cookieFrom(registration))});
    assert.match(
      registration.headers.get("Set-Cookie"),
      /Secure; HttpOnly; SameSite=Lax/,
    );
    assert.equal(account, undefined);
    const challenge = cookieFrom(registration);
    const resumed=await (await post({step:'status',intent:challengeIntent(challenge)},challenge)).json();
    assert.equal(resumed.pendingVerification.mode,'register');
    assert.ok(resumed.pendingVerification.remainingMs>0&&resumed.pendingVerification.remainingMs<=600000);
    assert.ok(!JSON.stringify(resumed).includes(email));assert.ok(!JSON.stringify(resumed).includes(password));
    assert.equal(sent,1);
    assert.match((await post({step:'cancel',intent:challengeIntent(challenge)},challenge)).headers.get('Set-Cookie'),/Max-Age=0/);

    const tampered =
      challenge.slice(0, -1) + (challenge.endsWith("0") ? "1" : "0");
    assert.equal((await verify(tampered)).status, 400);
    assert.equal((await verify(challenge, "000000")).status, 401);
    const activated = await verify(challenge);
    assert.deepEqual(await activated.json(),{step:"registered",intent:challengeIntent(challenge)});
    assert.ok(account);

    assert.equal((await begin("sign-in", "An unrelated password")).status, 401);
    assert.equal(sent, 1);
    const login = await begin("sign-in");
    assert.deepEqual(await login.json(),{step:"verify",intent:challengeIntent(cookieFrom(login))});
    assert.equal(sent, 2);
    const signedIn = await verify(cookieFrom(login));
    assert.equal(signedIn.headers.get("Cache-Control"), "no-store");
    assert.match(signedIn.headers.get("Set-Cookie"), /Max-Age=0/);
    const signedState=await signedIn.json();
    assert.match(signedState.accountGeneration,/^[a-f0-9-]{36}$/);assert.match(signedState.noticeGeneration,/^[a-f0-9-]{36}$/);
    assert.deepEqual(signedState,{step:'signed-in',userId:ownerId,accountGeneration:signedState.accountGeneration,noticeGeneration:signedState.noticeGeneration,remainingMs:28_800_000});
    const sessionCookie=signedIn.headers.getSetCookie()[1].split(';')[0];
    assert.ok(sessionCookie.startsWith('__Host-adigungamesbank-session-'+signedState.accountGeneration+'='));
    const denial='__Host-adigungamesbank-denied-'+signedState.accountGeneration+'=1';
    assert.equal((await(await post({step:'status',generation:signedState.accountGeneration},sessionCookie+'; '+denial)).json()).step,'guest');
    assert.equal((await(await post({step:'status',generation:crypto.randomUUID()},sessionCookie)).json()).step,'guest');
    assert.equal((await(await post({step:'status'},sessionCookie)).json()).step,'guest');
    assert.ok(Buffer.byteLength(signedIn.headers.getSetCookie()[1])<=4096);
    assert.ok(!JSON.stringify(await(await post({step:'status',generation:signedState.accountGeneration},sessionCookie)).json()).includes(accessToken));
    assert.equal((await(await post({step:'status',generation:signedState.accountGeneration},sessionCookie)).json()).step,'signed-in');
    const fullSessions=Array.from({length:8},()=> '__Host-adigungamesbank-session-'+crypto.randomUUID()+'=fixture').join('; ');
    const beforeLimit=sent;
    assert.equal((await post({step:'begin',mode:'sign-in',email,password,intent:crypto.randomUUID()},fullSessions)).status,409);assert.equal(sent,beforeLimit);
    const fullChallenges=Array.from({length:8},()=> '__Host-adigungamesbank-account-'+crypto.randomUUID()+'=fixture').join('; ');
    assert.equal((await post({step:'begin',mode:'register',email,password,intent:crypto.randomUUID()},fullChallenges)).status,409);assert.equal(sent,beforeLimit);
    const logout=await post({step:'sign-out',generation:signedState.accountGeneration,expectedOwnerId:ownerId},sessionCookie);
    assert.ok(logout.headers.getSetCookie()[0].startsWith('__Host-adigungamesbank-session-'+signedState.accountGeneration+'=;'));
    assert.equal((await(await post({step:'status',generation:signedState.accountGeneration},sessionCookie)).json()).step,'guest');
    activeSession=true; ownerDuration=30_000;
    providerToken='header.'+Buffer.from(JSON.stringify({sub:ownerId,session_id:sessionId,exp:Math.floor(Date.now()/1000)+15})).toString('base64url')+'.fixture';
    const shortLogin=await begin('sign-in');
    const shortResponse=await verify(cookieFrom(shortLogin));
    const shortState=await shortResponse.json();
    assert.equal(shortState.userId,ownerId); assert.ok(shortState.remainingMs>0&&shortState.remainingMs<=15_000);
    const shortCookie=shortResponse.headers.getSetCookie()[1];
    assert.ok(Number(shortCookie.match(/Max-Age=(\d+)/)[1])<=15);
    providerToken=accessToken; ownerDuration=28_800_000;
    const replacement = "New product password 222";
    const recovery = await begin("reset-password", replacement);
    assert.deepEqual(await recovery.json(),{step:"verify",intent:challengeIntent(cookieFrom(recovery))});
    assert.equal((await verify(cookieFrom(recovery), "000000")).status, 401);
    assert.deepEqual(await (await verify(cookieFrom(recovery))).json(), {
      step:"password-reset",intent:challengeIntent(cookieFrom(recovery)),
    });
    assert.equal((await begin("sign-in")).status, 401);
    assert.equal((await begin("sign-in", replacement)).status, 200);
  } finally {
    mocked.mock.restore();
  }
});

test("guest cookies retain one immutable four-minute deadline without Supabase", async () => {
  let now = 1_800_000_000_000;
  const clock = mock.method(Date, "now", () => now);
  try {
    const opened = await post({ step: "guest", allowStart: true });
    assert.equal(opened.headers.get("Cache-Control"), "no-store");
    assert.match(
      opened.headers.get("Set-Cookie"),
      /^__Host-adigungamesbank-trial=.*; Secure; HttpOnly; SameSite=Lax$/,
    );
    assert.deepEqual(await opened.json(), {
      step: "guest",
      remainingMs: 240000,
    });
    const saved = cookieFrom(opened);
    now += 239999;
    const resumed = await post({ step: "guest", allowStart: true }, saved);
    assert.deepEqual(await resumed.json(), { step: "guest", remainingMs: 1, trialAvailable: false });
    assert.equal(resumed.headers.get("Set-Cookie"), null);
    now++;
    assert.deepEqual(
      await (await post({ step: "guest", allowStart: true }, saved)).json(),
      { step: "guest", remainingMs: 0, trialAvailable: false },
    );
    assert.deepEqual(
      await (await post({ step: "guest", allowStart: false })).json(),
      { step: "guest", remainingMs: 0, trialAvailable: true },
    );
    assert.deepEqual(
      await (
        await post(
          { step: "guest", allowStart: true },
          "__Host-adigungamesbank-trial=invalid",
        )
      ).json(),
      { step: "guest", remainingMs: 0, trialAvailable: false },
    );
  } finally {
    clock.mock.restore();
  }
});
