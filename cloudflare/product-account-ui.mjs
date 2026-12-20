import {localizeAccount} from './account-i18n.mjs';
import {ready,nativeRealm,applyVerifiedState,conceal,clearOwner} from './private-native-bootstrap.mjs';
async function accountRequest(data) {
  const began = performance.now();
  const response = await fetch("/api/account", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  if (typeof result.remainingMs === "number") result.remainingMs = Math.max(0, result.remainingMs - (performance.now() - began));
  return result;
}

const errors = {
  "invalid-product-credentials": "Check your GamesBank email and password.",
  "invalid-or-expired-email-code": "That code is incorrect or expired.",
  "email-code-request-required": "Request a new email code to continue.",
  "product-account-not-authorized": "Try signing in or resetting your GamesBank password.",
  "wait-and-retry": "Too many requests. Wait a minute and try again.",
};

function pauseNativeWorkspace(workspace) {
  const pause = workspace.querySelector('#pause, #pause-trial');
  if (!pause || pause.disabled || pause.hidden || pause.getAttribute('aria-pressed') === 'true') return;
  const label = pause.getAttribute('aria-label') || pause.textContent.trim();
  // The four supported interface languages must pause a running game; translated Resume labels never restart a locked game.
  if (/^pause/i.test(label) || /\bpausieren$/i.test(label) || /dúró$/iu.test(label) || /^sinmi$/iu.test(label) || label === 'Ⅱ') pause.click();
}

function embeddedArena() {
  try { return parent !== window && parent.location.origin === location.origin && (parent.document.querySelector('#arena-game')?.contentWindow === window || parent.document.querySelector('#gamesbank-owner-native')?.contentWindow===window); }
  catch { return false; }
}

function mountEmbeddedAccess(workspace) {
  workspace.inert = true;
  workspace.style.visibility="hidden";
  for(const event of ['gamesbank:owner-suspended','gamesbank:owner-ended'])addEventListener(event,()=>{pauseNativeWorkspace(workspace);workspace.inert=true;workspace.style.visibility='hidden';});
  addEventListener('message', event => {
    if (event.source !== parent || event.origin !== location.origin || event.data?.type !== 'gamesbank:access') return;
    if (!event.data.allowed) pauseNativeWorkspace(workspace);
    workspace.inert = !event.data.allowed;
    workspace.style.visibility=event.data.allowed?"":"hidden";
  });
  parent.postMessage({ type: 'gamesbank:access-sync' }, location.origin);
}

export async function mountProductAccount() {
  await ready;
  const workspace = document.querySelector('#studio');
  if (!workspace) return;
  if(nativeRealm){mountEmbeddedAccess(workspace);return;}
  if (embeddedArena()) { mountEmbeddedAccess(workspace); return; }
  const standaloneGame = /^\/game\d+(?:\/(?:index\.html)?)?$/.test(location.pathname);
  const studioActive = () => standaloneGame || /^#studio(?:\?game=game(?:[1-9]|1\d|2[0-4]|26))?$/.test(location.hash);
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('adigungamesbank-account') : null;
  const accountButton = document.createElement("button");
  accountButton.type = "button";
  accountButton.className = "powerlab-account-launch";
  accountButton.setAttribute("aria-haspopup", "dialog");
  const accountMenu = document.querySelector("[data-account-menu]");
  if (accountMenu) {
    accountButton.setAttribute("aria-label", "Account");
    accountButton.title = "Account";
    accountMenu.append(accountButton);
  } else {
    accountButton.textContent = "Account";
    document.body.append(accountButton);
  }

  const dialog = document.createElement("dialog");
  dialog.className = "product-account";
  dialog.setAttribute("aria-labelledby", "product-account-title");
  dialog.innerHTML = `
    <h2 id="product-account-title">AdigunGamesBank account</h2>
    <p>Use your GamesBank account to continue. Browse the library free; entering the Studio starts one four-minute guest trial.</p>
    <form>
      <div data-credentials>
        <label>Action <select name="mode">
          <option value="sign-in">Sign in</option>
          <option value="register">Create account</option>
          <option value="reset-password">Reset password</option>
        </select></label>
        <label>Email <input name="email" type="email" autocomplete="email" required></label>
        <label data-password-label>Password <input name="password" type="password"
          autocomplete="current-password" minlength="12" maxlength="256" required></label>
      </div>
      <label data-code hidden>Email code <input name="code" inputmode="numeric"
        autocomplete="one-time-code" pattern="[0-9]{6,10}" disabled required></label>
      <button type="submit">Send email code</button>
      <button type="button" data-restart hidden>Start again</button>
    </form>
    <p role="status"></p>
    <div class="product-account-actions">
      <button type="button" data-guest>Start four-minute trial</button>
      <button type="button" data-close hidden>Continue</button>
      <a href="/#library" data-library>Back to game library</a>
      <button type="button" data-signout hidden>Sign out</button>
    </div>`;
  document.body.append(dialog);
  const translateAccount=localizeAccount(dialog,document,accountButton);

  const find = (selector) => dialog.querySelector(selector);
  const form = find("form");
  const { email, password, code, mode } = form.elements;
  const submit = find('[type="submit"]');
  const message = find('[role="status"]');
  const guest = find("[data-guest]");
  const close = find("[data-close]");
  const signout = find("[data-signout]");
  const restart = find("[data-restart]");
  let remoteRevokePending=document.cookie.split(";").some(value=>value.trim().startsWith("__Host-adigungamesbank-local-denial="));
  let openedByUser=false;
  let generation=0;
  let timer;
  let trialAvailable = true;
  let signedIn = false;
  let verifying = false;
  let deadline = 0;
  let wallDeadline = 0;
  let checkedAt = 0;
  const leaseActive = () => deadline > performance.now() && wallDeadline > Date.now();
  let refreshPending;
  const announce = (reason = 'changed') => {
    const notice={type:'access-changed',reason,nonce:crypto.randomUUID()};channel?.postMessage(notice);
    try{localStorage.setItem('adigungamesbank.account-event',JSON.stringify(notice));}catch{/* BroadcastChannel remains independent of storage quota. */}
  };
  function publishAccess() {
    const frame = document.querySelector('#arena-game');
    frame?.contentWindow?.postMessage({ type: 'gamesbank:access', allowed: !workspace.inert }, location.origin);
  }
  function setLocked(locked) {
    if (locked) {pauseNativeWorkspace(workspace);conceal();}
    workspace.inert = locked;
    workspace.style.visibility=locked?"hidden":"";
    publishAccess();
  }


  function setVerification(active) {
    verifying = active;
    find("[data-credentials]").hidden = active;
    find("[data-code]").hidden = !active;
    email.disabled = active;
    password.disabled = active;
    mode.disabled = active;
    code.disabled = !active;
    password.value = "";
    code.value = "";
    restart.hidden = !active;
    submit.textContent = active ? "Verify email code" : "Send email code";
    if (active) code.focus();
  }

  function showAccount() {
    translateAccount();
    form.hidden = signedIn;
    signout.hidden = !signedIn;
    guest.hidden = !studioActive() || !trialAvailable || !workspace.inert;
    close.hidden = studioActive() && workspace.inert;
    if (!dialog.open) dialog.showModal();
  }

  function updateAccess(result) {
    applyVerifiedState(result);
    const wasLocked = workspace.inert;
    clearTimeout(timer);
    const wasSignedIn = signedIn;
    signedIn = result.step === "signed-in";
    if(!signedIn&&result.pendingVerification&&!verifying){mode.value=result.pendingVerification.mode;setVerification(true);message.textContent="Enter the code already sent to your email. No new code was requested.";}
    if (signedIn) {message.textContent = "";remoteRevokePending=false;}
    if (typeof result.trialAvailable === "boolean") trialAvailable = result.trialAvailable;
    const remaining = Math.max(0, Number(result.remainingMs) || 0);
    deadline = performance.now() + remaining;
    wallDeadline = Date.now() + remaining;
    checkedAt = performance.now();
    setLocked(studioActive() && remaining <= 0);
    if (workspace.inert) {
      if (result.trialAvailable === false && !remoteRevokePending) message.textContent = wasSignedIn ? "Your session ended. Sign in to resume your workspace." : "Your guest trial ended. Sign in to resume your workspace.";
      if(remoteRevokePending&&!message.textContent)message.textContent="Signed out on this browser. Remote revocation could not be confirmed.";
      showAccount(); return;
    }
    if (dialog.open && wasLocked && !workspace.inert && !openedByUser) dialog.close();
    if(dialog.open)showAccount();
    if (remaining > 0) {
      if (!signedIn) trialAvailable = false;
      timer = setTimeout(() => {
        message.textContent = signedIn
          ? "Your session ended. Sign in to continue."
          : "Your guest trial ended. Sign in to continue.";
        signedIn = false;
        clearOwner();
        form.reset();setVerification(false);
        trialAvailable = false;
        setLocked(studioActive());
        if (studioActive()) showAccount();
        announce();
      }, remaining);
    }
  }

  async function run(button, operation) {
    const captured=generation;
    button.disabled = true;
    try {
      await operation(()=>captured===generation);
    } catch (error) {
      if(captured===generation)message.textContent = errors[error.message] || "Account service unavailable. Try again.";
    } finally {
      if(captured===generation)button.disabled = false;
    }
  }

  async function refreshAccess(force = false) {
    if (!force && leaseActive()) { setLocked(false); return; }
    if (!force && checkedAt && performance.now() - checkedAt < 30_000 && (!studioActive() || (!signedIn && !trialAvailable))) {
      setLocked(studioActive());
      if (studioActive()) showAccount();
      return;
    }
    if (refreshPending) return refreshPending;
    const captured=generation;
    refreshPending = (async () => {
      try {
        let result;
        const check = async () => {
          let state = await accountRequest({ step: 'status' });
          if (studioActive() && state.step === 'guest' && state.remainingMs <= 0 && state.trialAvailable) {
            state = await accountRequest({ step: 'guest', allowStart: true });
            announce();
          }
          return state;
        };
        // Web Locks serialises first issuance across same-origin tabs/frames.
        result = navigator.locks?.request
          ? await navigator.locks.request('adigungamesbank-guest-lease', check)
          : await check();
        if(captured!==generation)return;
        updateAccess(result);
      } catch {
        if(captured!==generation)return;
        message.textContent = 'Account service unavailable. Your workspace is preserved; try again.';
        setLocked(studioActive());
        if (studioActive()) showAccount();
      } finally { if(captured===generation)refreshPending = null; }
    })();
    return refreshPending;
  }
  setLocked(studioActive());
  document.querySelector('#arena-game')?.addEventListener('load', publishAccess);
  addEventListener('message', event => {
    if (event.origin === location.origin && event.source === document.querySelector('#arena-game')?.contentWindow && event.data?.type === 'gamesbank:access-sync') publishAccess();
  });
  addEventListener('hashchange', () => {
    if (studioActive()) setLocked(!leaseActive());
    else { setLocked(false); if (dialog.open) dialog.close(); return; }
    void refreshAccess();
  });
  addEventListener('pageshow', () => { void refreshAccess(true); });
  function revalidatePrivate(){generation++;refreshPending=null;setLocked(studioActive());void refreshAccess(true);}
  addEventListener('focus', () => { if (!dialog.open) revalidatePrivate(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (studioActive() && !leaseActive()) setLocked(true);
    revalidatePrivate();
  });
  function peerChanged(data) {
    if (data?.type !== 'access-changed') return;
    if (data.reason === 'signed-out') {clearOwner();deadline = 0;wallDeadline = 0;signedIn=false;form.reset();setVerification(false);}
    revalidatePrivate();
  }
  channel?.addEventListener('message',event=>peerChanged(event.data));
  addEventListener('storage',event=>{if(event.key!=='adigungamesbank.account-event')return;try{peerChanged(JSON.parse(event.newValue));}catch{}});
  addEventListener('pagehide', () => {generation++;refreshPending=null;conceal();deadline=0;wallDeadline=0;form.reset();setVerification(false);setLocked(studioActive());});
  mode.addEventListener("change", () => {
    password.autocomplete = mode.value === "sign-in" ? "current-password" : "new-password";
  });
  accountButton.addEventListener("click",()=>{openedByUser=true;showAccount();});
  dialog.addEventListener("close",()=>{openedByUser=false;});
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("cancel", (event) => {
    if (studioActive() && workspace.inert) event.preventDefault();
  });
  restart.addEventListener("click", () => {
    generation++;refreshPending=null;setVerification(false);message.textContent="";email.focus();
    void run(restart,async current=>{await accountRequest({step:"cancel"});if(current())message.textContent="";});
  });
  guest.addEventListener("click", () => run(guest, async () => {
    await refreshAccess(true);
    if (workspace.inert) message.textContent = "Your guest trial is unavailable. Sign in to continue.";
    announce();
  }));
  signout.addEventListener("click", () => {
    generation++;refreshPending=null;clearOwner();clearTimeout(timer);deadline=0;wallDeadline=0;signedIn=false;form.reset();setVerification(false);setLocked(studioActive());
    remoteRevokePending=true;message.textContent='Signed out on this browser. Remote revocation could not be confirmed.';
    document.cookie='__Host-adigungamesbank-local-denial='+crypto.randomUUID()+'; Path=/; Max-Age=28800; Secure; SameSite=Lax';
    announce('signed-out');showAccount();
    void run(signout,async current=>{
      try{const result=await accountRequest({step:'sign-out'});if(!current())return;
        remoteRevokePending=result.revocationConfirmed!==true;
        message.textContent=remoteRevokePending?'Signed out on this browser. Remote revocation could not be confirmed.':'Signed out.';
      }catch{if(!current())return;remoteRevokePending=true;message.textContent='Signed out on this browser. Remote revocation could not be confirmed.';}
      await refreshAccess(true);
    });
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    generation++;refreshPending=null;
    void run(submit, async current => {
      if (!verifying) {
        await accountRequest({ step: "begin", mode: mode.value, email: email.value, password: password.value });
        if(!current())return;
        setVerification(true);
        message.textContent = "Enter the code sent to your email.";
        return;
      }
      const result = await accountRequest({ step: "verify", code: code.value });
      if(!current())return;
      setVerification(false);
      mode.value = "sign-in";
      mode.dispatchEvent(new Event("change"));
      if (result.step === "signed-in") {
        message.textContent = "";
        updateAccess(result);
        if(dialog.open)dialog.close();
        announce();
      } else {
        message.textContent = result.step === "registered"
          ? "Account verified. Sign in with your password and a new email code."
          : "Password updated. Sign in with your new password and email code.";
      }
    });
  });
  void refreshAccess();
}

mountProductAccount();
