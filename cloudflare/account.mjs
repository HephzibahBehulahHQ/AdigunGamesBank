const challengePrefix="__Host-adigungamesbank-account-";
const sessionPrefix="__Host-adigungamesbank-session-";
const denialPrefix="__Host-adigungamesbank-denied-";
const browserCookieBudget=8;
const guestCookieName = "__Host-adigungamesbank-trial";
const sessionAge = 8 * 60 * 60;
const guestDuration = 240_000;
const guestCookieAge = 365 * 24 * 60 * 60;
const challengeTime = 10 * 60_000;
const textEncoder = new TextEncoder();

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/account")
      return reply(404, { error: "not-found" });
    const origin = request.headers.get("Origin");
    if (origin !== url.origin) return reply(403, { error: "origin-required" });
    if (request.method !== "POST")
      return reply(405, { error: "method-not-allowed" });
    return handleRequest(request, env, origin);
  },
};

async function handleRequest(request, env, origin) {
  if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_PUBLISHABLE_KEY ||
    !env.ACCOUNT_SECRET ||
    !env.ACCOUNT_RPC_PROOF ||
    !env.ACCOUNT_LIMITER
  ) {
    return reply(503, { error: "account-unavailable" });
  }
  try {
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (!request.headers.get("Content-Type")?.startsWith("application/json"))
      return reply(415, { error: "json-required" });
    const body = await request.json().catch(() => null);
    const bucket = body?.step === "guest" ? "guest:" : "ip:";
    if (!(await env.ACCOUNT_LIMITER.limit({ key: bucket + ip })).success)
      return reply(429, { error: "wait-and-retry" });
    if (body?.step === "guest") return await guestTrial(body, request, env);
    if (body?.step === "status") return await accountStatus(body,request,env);
    if (body?.step === "cancel") return uuid(body.intent)?reply(200,{step:"cancelled"},cookie("",0,challengePrefix+body.intent)):reply(400,{error:"invalid-request"});
    if (["sign-out","retire-session"].includes(body?.step))
      return await signOut(body,request, env);
    if (body?.step === "begin") {
      return await begin(body, env, origin, request);
    }
    if (body?.step === "verify")
      return await verify(body, request, env, origin);
    return reply(400, { error: "invalid-request" });
  } catch {
    return reply(503, { error: "account-unavailable" });
  }
}

function readCookie(request, name) {
  return request.headers
    .get("Cookie")
    ?.split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(name + "="))
    ?.slice(name.length + 1);
}

async function guestTrial(body, request, env) {
  const selected=uuid(body.generation)?body.generation:null;
  const session=selected?await open(env,readCookie(request,sessionPrefix+selected)):null;
  if (selected&&!readCookie(request,denialPrefix+selected)&&session?.kind==="session"&&session.accountGeneration===selected&&uuid(session.noticeGeneration)&&session.expiresAt>Date.now()) {
    const owner = await sessionOwner(env, session);
    if (owner) return reply(200, { step: "signed-in", userId: owner.userId, accountGeneration:selected,noticeGeneration:session.noticeGeneration, remainingMs: Math.max(0,Math.min(session.expiresAt-Date.now(),owner.expiresAtMs-owner.serverNowMs)) });
  }
  const saved = readCookie(request, guestCookieName);
  const trial = saved ? await open(env, saved) : null;
  const now = Date.now();
  if (trial?.kind === "guest" && Number.isSafeInteger(trial.expiresAt)) {
    return reply(200, {
      step: "guest",
      remainingMs: Math.max(0, trial.expiresAt - now),
      trialAvailable: false,
    });
  }
  if (saved || body.allowStart !== true)
    return reply(200, { step: "guest", remainingMs: 0, trialAvailable: !saved });
  const value = await seal(env, {
    kind: "guest",
    expiresAt: now + guestDuration,
  });
  return reply(
    200,
    { step: "guest", remainingMs: guestDuration },
    cookie(value, guestCookieAge, guestCookieName),
  );
}

async function accountStatus(body,request,env){
  const response=await guestTrial({allowStart:false,generation:body.generation},request,env);
  const state=await response.json();
  const challenge=uuid(body.intent)?await open(env,readCookie(request,challengePrefix+body.intent)):null;
  if(state.step!=='signed-in'&&challenge?.intent===body.intent&&challenge?.origin===new URL(request.url).origin&&['register','sign-in','reset-password'].includes(challenge.mode)&&Number.isSafeInteger(challenge.expiresAt)&&challenge.expiresAt>Date.now()){
    state.pendingVerification={mode:challenge.mode,intent:challenge.intent,remainingMs:challenge.expiresAt-Date.now()};
  }
  return reply(response.status,state,response.headers.getSetCookie());
}

async function begin(body, env, origin, request) {
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const {mode,password,intent}=body;
  if(!uuid(intent))return reply(400,{error:"invalid-request"});
  if((cookieCount(request,challengePrefix)>=browserCookieBudget&&!readCookie(request,challengePrefix+intent))||(mode==="sign-in"&&cookieCount(request,sessionPrefix)>=browserCookieBudget))return reply(409,{error:"browser-account-limit"});
  if (
    !["register", "sign-in", "reset-password"].includes(mode) ||
    email.length > 254 || textEncoder.encode(email).length>254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 256
  ) {
    return reply(400, { error: "invalid-email-or-password" });
  }

  if (
    !(
      await env.ACCOUNT_LIMITER.limit({
        key: "email:" + (await mac(env, "limit", email)),
      })
    ).success
  ) {
    return reply(429, { error: "wait-and-retry" });
  }

  const passwordProof = await mac(
    env,
    "product-password",
    JSON.stringify([email, password]),
  );
  if (mode === "sign-in") {
    const accepted = await rpc(env, "adigungamesbank_check_product_password", {
      email_address: email,
      password_proof: passwordProof,
    });
    if (!accepted) return reply(401, { error: "invalid-product-credentials" });
  }
  const otpPath = new URL("/auth/v1/otp", env.SUPABASE_URL);
  otpPath.searchParams.set("redirect_to", origin);
  const sent = await provider(env, otpPath.pathname + otpPath.search, {
    email,
    create_user: mode === "register",
  });
  if (sent.status === 429) return reply(429, { error: "wait-and-retry" });
  if (!sent.ok) {
    const detail = await sent.json().catch(() => null);
    const code = detail?.error_code ?? detail?.code;
    if (
      mode !== "reset-password" ||
      !["otp_disabled", "user_not_found"].includes(code)
    ) {
      return reply(503, { error: "email-code-unavailable" });
    }
  }

  const challenge = await seal(env, {
    mode,
    email,
    passwordProof,
    intent,
    origin,
    expiresAt: Date.now() + challengeTime,
  });
  return reply(
    200,
    {step:"verify",intent},
    cookie(challenge,challengeTime/1000,challengePrefix+intent),
  );
}

async function verify(body, request, env, origin) {
  if(!uuid(body.intent))return reply(400,{error:"email-code-request-required"});
  const saved=readCookie(request,challengePrefix+body.intent);
  const challenge = await open(env, saved);
  if (
    !challenge ||
    challenge.origin !== origin ||
    challenge.intent!==body.intent ||
    challenge.expiresAt <= Date.now()
  )
    return reply(400, { error: "email-code-request-required" });
  if (typeof body.code !== "string" || !/^\d{6,10}$/.test(body.code))
    return reply(400, { error: "invalid-email-code" });
  if(challenge.mode==="sign-in"&&cookieCount(request,sessionPrefix)>=browserCookieBudget)return reply(409,{error:"browser-account-limit"});
  const checked = await provider(env, "/auth/v1/verify", {
    email: challenge.email,
    token: body.code,
    type: "email",
  });
  if (checked.status === 429) return reply(429, { error: "wait-and-retry" });
  if (checked.status >= 500)
    return reply(503, { error: "account-unavailable" });
  if (!checked.ok)
    return reply(401, { error: "invalid-or-expired-email-code" });
  const session = await checked.json();
  if (
    !session?.access_token ||
    !session.refresh_token ||
    !session.user?.email_confirmed_at ||
    session.user.is_anonymous ||
    session.user.email?.toLowerCase() !== challenge.email
  ) {
    return reply(503, { error: "account-unavailable" });
  }

  const registration = challenge.mode === "register";
  const recovery = challenge.mode === "reset-password";
  const operation = registration
    ? "adigungamesbank_activate_product_account"
    : recovery
      ? "adigungamesbank_reset_product_password"
      : "adigungamesbank_verify_product_session";
  const accepted = await rpc(
    env,
    operation,
    {
      email_address: challenge.email,
      password_proof: challenge.passwordProof,
    },
    session.access_token,
  );
  const cleared=cookie("",0,challengePrefix+body.intent);
  if (!accepted)
    return reply(
      registration ? 409 : 401,
      { error: "product-account-not-authorized" },
      cleared,
    );
  if (registration) return reply(200, {step:"registered",intent:body.intent}, cleared);
  if (recovery) return reply(200, {step:"password-reset",intent:body.intent}, cleared);
  const identity = providerIdentity(session);
  const owned = identity ? await sessionOwner(env, identity) : null;
  if (!identity || !owned)
    return reply(503, { error: "account-unavailable" }, cleared);
  const remainingMs=Math.min(sessionAge*1000,identity.providerExpiresAt-Date.now(),owned.expiresAtMs-owned.serverNowMs);
  if (remainingMs<=0) return reply(401,{error:"product-account-not-authorized"},cleared);
  const cookieAge=Math.max(1,Math.floor(remainingMs/1000));
  const accountGeneration=crypto.randomUUID(),noticeGeneration=crypto.randomUUID();
  const sessionValue = await seal(env, {
    kind:"session",...identity,accountGeneration,noticeGeneration,
    expiresAt: Date.now() + remainingMs,
  });
  if (textEncoder.encode(cookie(sessionValue,cookieAge,sessionPrefix+accountGeneration)).length > 4096)
    return reply(503, { error: "account-unavailable" }, cleared);
  return reply(200, { step: "signed-in", userId:identity.userId,accountGeneration,noticeGeneration,intent:body.intent,remainingMs }, [
    cleared,
    cookie(sessionValue,cookieAge,sessionPrefix+accountGeneration),
  ]);
}

const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
function providerIdentity(session) {
  try {
    const payload = JSON.parse(atob(session.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
    if (!uuid(session.user?.id) || payload.sub !== session.user.id || !uuid(payload.session_id) || !Number.isSafeInteger(payload.exp) || payload.exp*1000<=Date.now()) return null;
    return {userId:session.user.id, providerSessionId:payload.session_id,providerExpiresAt:payload.exp*1000};
  } catch { return null; }
}
async function sessionOwner(env, session, revoke = false) {
  if (!uuid(session?.userId) || !uuid(session?.providerSessionId)) return null;
  const prefix=env.PRODUCT_ACCOUNT_PREFIX ?? 'adigungamesbank';
  if (!['adigungamesbank','adigungamesbank_preview'].includes(prefix)) throw Error('Invalid account namespace');
  const response=await provider(env,'/rest/v1/rpc/'+prefix+'_worker_session_owner',{
    worker_proof:env.ACCOUNT_RPC_PROOF,owner_id:session.userId,provider_session_id:session.providerSessionId,revoke_session:revoke
  },undefined,'public');
  if (!response.ok) throw Error('Account authorization unavailable');
  const owner=await response.json();
  if (owner!==null && (owner.userId!==session.userId || !Number.isSafeInteger(owner.serverNowMs) || !Number.isSafeInteger(owner.expiresAtMs) || owner.expiresAtMs<=owner.serverNowMs)) throw Error('Invalid owner result');
  return owner;
}
function cookieCount(request,prefix){
  const names=new Set((request.headers.get('Cookie')||'').split(';').map(value=>value.trim().split('=')[0]).filter(name=>name.startsWith(prefix)&&uuid(name.slice(prefix.length))));
  return names.size;
}
async function signOut(body,request,env) {
  if(!uuid(body.generation))return reply(409,{error:'account-changed'});
  const name=sessionPrefix+body.generation;
  const session=await open(env,readCookie(request,name));
  if(session?.kind==='session'&&(session.accountGeneration!==body.generation||(body.expectedOwnerId&&body.expectedOwnerId!==session.userId)))return reply(409,{error:'account-changed'});
  let confirmed=true;
  try{if(session?.kind==='session')await sessionOwner(env,session,true);}catch{confirmed=false;}
  // Only this generation is expired. A late response cannot clear a newer login/challenge.
  const expired=[cookie('',0,name)];if(confirmed)expired.push(cookie('',0,denialPrefix+body.generation));
  return reply(200,{step:'signed-out',generation:body.generation,revocationConfirmed:confirmed},expired);
}

function provider(env, path, data, token, schema) {
  const headers = {
    apikey: env.SUPABASE_PUBLISHABLE_KEY,
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = "Bearer " + token;
  if (schema) headers["Content-Profile"] = schema;
  return fetch(new URL(path, env.SUPABASE_URL), {
    method: "POST",
    headers,
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10_000),
  });
}

async function rpc(env, name, data, token) {
  const prefix = env.PRODUCT_ACCOUNT_PREFIX ?? "adigungamesbank";
  if (!["adigungamesbank", "adigungamesbank_preview"].includes(prefix))
    throw new Error("Invalid account namespace");
  const response = await provider(
    env,
    "/rest/v1/rpc/" + name.replace(/^adigungamesbank/, prefix),
    { ...data, worker_proof: env.ACCOUNT_RPC_PROOF },
    token,
    "public",
  );
  if (!response.ok) throw new Error("Account authorization unavailable");
  const allowed = await response.json();
  if (typeof allowed !== "boolean")
    throw new Error("Invalid account authorization result");
  return allowed;
}

function reply(status, payload, setCookie) {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  for (const value of [setCookie].flat().filter(Boolean))
    headers.append("Set-Cookie", value);
  return Response.json(payload, { status, headers });
}

function cookie(value, expires, name) {
  if(!name)throw Error("Cookie name required");
  return `${name}=${value}; Path=/; Max-Age=${expires}; Secure; HttpOnly; SameSite=Lax`;
}

function hex(bytes) {
  return Array.from(new Uint8Array(bytes), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function unhex(string) {
  return Uint8Array.from(string.match(/../g), (byte) => parseInt(byte, 16));
}

async function mac(env, purpose, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode("adigungamesbank:" + purpose + ":" + env.ACCOUNT_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(await crypto.subtle.sign("HMAC", key, textEncoder.encode(value)));
}

async function sealKey(env) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    textEncoder.encode("adigungamesbank:challenge:" + env.ACCOUNT_SECRET),
  );
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

async function seal(env, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await sealKey(env),
    textEncoder.encode(JSON.stringify(data)),
  );
  return hex(iv) + "." + hex(ciphertext);
}

async function open(env, value) {
  if (!value || !/^[0-9a-f]{24}\.(?:[0-9a-f]{2}){17,1024}$/.test(value))
    return null;
  try {
    const [iv, ciphertext] = value.split(".");
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: unhex(iv) },
      await sealKey(env),
      unhex(ciphertext),
    );
    return JSON.parse(new TextDecoder().decode(plaintext));
  } catch {
    return null;
  }
}

// Server-only consumer of the existing selected, sealed generation protocol.
// This grants no browser authority and is unused by the current public router.
export async function resolvePrivateAccountAuthority(request,env,generation){
  const began=Date.now();
  if(!uuid(generation)||readCookie(request,denialPrefix+generation))return null;
  const session=await open(env,readCookie(request,sessionPrefix+generation));
  if(session?.kind!=='session'||session.accountGeneration!==generation||!uuid(session.noticeGeneration)||!(session.expiresAt>Date.now()))return null;
  const owner=await sessionOwner(env,session);if(!owner)return null;
  const remainingMs=Math.floor(Math.min(session.expiresAt-Date.now(),owner.expiresAtMs-owner.serverNowMs-(Date.now()-began)));
  if(!(remainingMs>0))return null;
  return Object.freeze({userId:owner.userId,providerSessionId:session.providerSessionId,accountGeneration:generation,expiresAtMs:Date.now()+remainingMs});
}
