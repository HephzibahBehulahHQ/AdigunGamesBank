import {localizeAccount} from './account-i18n.mjs';
import {ready,nativeRealm,applyVerifiedState,conceal,clearOwner} from './private-native-bootstrap.mjs';
import {createAccountSessionCoordinator,accountUuid} from './account-session.mjs';
const accountSession=createAccountSessionCoordinator();
const pendingTransports=new Set();
function abortAccountRequests(){for(const controller of pendingTransports)controller.abort();pendingTransports.clear();}
async function transport(data){
  const controller=['sign-out','retire-session','cancel'].includes(data.step)?null:new AbortController();if(controller)pendingTransports.add(controller);
  try{const response=await fetch('/api/account',{cache:'no-store',method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:controller?.signal});
    const result=await response.json();if(!response.ok)throw Error(result.error||'account-unavailable');return result;
  }finally{if(controller)pendingTransports.delete(controller);}
}
function retire(generation,owner){return accountUuid(generation)?transport({step:'retire-session',generation,expectedOwnerId:owner}).then(result=>result.revocationConfirmed===true).catch(()=>false):Promise.resolve(false);}
function retirePlan(value,owner){void retire(value.generation,owner).then(confirmed=>{if(confirmed&&value.operation)void accountSession.confirmRevocation(value.operation).catch(()=>{});});}
function cancelEnvelope(intent){if(accountUuid(intent))void transport({step:'cancel',intent}).catch(()=>{});}
async function accountRequest(data,options={}){
 const current=options.isCurrent||(()=>true),began=performance.now();let intent,before;
 if(!current())throw Error('account-changed');
 if(data.step==='begin'){
  const plan=await accountSession.begin(current);intent=plan.pending.id;data={...data,intent};options.onPrepared?.(plan.pending.coordination);
  if(plan.cancel)cancelEnvelope(plan.cancel);if(plan.retire){clearOwner();options.onRetire?.();retire(plan.retire);}
 }else if(data.step==='verify'){
  intent=accountSession.state().pending?.id;if(!intent)throw Error('email-code-request-required');data={...data,intent};
 }else if(data.step==='status'||data.step==='guest'){
  await accountSession.ensure();before=accountSession.state();data={...data,generation:before.selected?.generation,intent:before.pending?.id};
 }
 let result;
 try{result=await transport(data);}catch(error){if(data.step==='begin'){void accountSession.cancel(intent).catch(()=>{});cancelEnvelope(intent);}throw error;}
 if(data.step==='begin'){
  if(!current()||result.intent!==intent||!accountSession.isPending(intent)){cancelEnvelope(intent);throw Error('account-changed');}
 }else if(data.step==='verify'){
  try{
   if(!current()||!accountSession.isPending(intent))throw Error('account-changed');
   if(result.step==='signed-in'){
    await accountSession.select(result,intent,current);
    let confirmed;try{confirmed=await transport({step:'status',generation:result.accountGeneration});}catch{const pending=Error('account-session-confirmation-pending');pending.keepSession=true;throw pending;}
    if(!current()||!accountSession.selectedCurrent(result.accountGeneration))throw Error('account-changed');
    if(confirmed.step!=='signed-in'||confirmed.userId!==result.userId||confirmed.accountGeneration!==result.accountGeneration||!(confirmed.remainingMs>0)){await accountSession.invalidate();throw Error('account-session-confirmation-failed');}
    result={...confirmed,intent};
   }else await accountSession.finish(result,intent,current);
  }catch(error){if(result.step==='signed-in'&&!error.keepSession)retire(result.accountGeneration,result.userId);throw error;}
 }else if(before){
  const after=accountSession.state();
  if(before.selected?.generation!==after.selected?.generation||before.pending?.id!==after.pending?.id||((before.selected||before.pending||after.selected||after.pending)&&before.coordination!==after.coordination))throw Error('account-changed');
  if(result.step==='signed-in'&&(!after.selected||result.accountGeneration!==after.selected.generation||!accountUuid(result.noticeGeneration)))throw Error('account-changed');
  if(before.selected&&result.step!=='signed-in'){clearOwner();const retired=await accountSession.invalidate();retirePlan(retired);cancelEnvelope(retired.cancel);}
 }
 if(before)result.localRevocationUnconfirmed=before.revocationPending;
 if(typeof result.remainingMs==='number')result.remainingMs=Math.max(0,result.remainingMs-(performance.now()-began));
 if(result.step==='signed-in'&&result.remainingMs<=0){clearOwner();const retired=await accountSession.invalidate();retirePlan(retired);return{step:'guest',remainingMs:0,trialAvailable:false};}
 return result;
}

const errors = {
  "account-session-confirmation-pending":"Your code was verified. Select Start again to check the session without sending another code.",
  "account-session-confirmation-failed":"The sign-in could not be confirmed. Check site cookies, then sign in again.",
  "account-changed":"The account changed in another tab. Sign in again.",
  "browser-account-storage-unavailable":"Browser account storage is unavailable. Enable site storage to sign in.",
  "browser-account-state-invalid":"Stored login metadata cannot be restored. Start again to sign in.",
  "browser-account-coordination-unavailable":"This browser cannot coordinate private account changes. Use a current browser.",
  "browser-account-limit":"This browser has reached the account limit. Sign out other GamesBank tabs and try again.",
  "invalid-product-credentials": "Check your GamesBank email and password.",
  "invalid-or-expired-email-code": "That code is incorrect or expired.",
  "email-code-request-required": "Request a new email code to continue.",
  "product-account-not-authorized": "Try signing in or resetting your GamesBank password.",
  "wait-and-retry": "Too many requests. Wait a minute and try again.",
};

function pauseNativeWorkspace(workspace) {
  const pause = workspace.querySelector('#pause, #pause-trial, #pause-ride');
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
  const privateAccountHost=globalThis.GamesBankPrivateAccountUI;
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
    <button type="button" data-dismiss>Close</button>
    <h2 id="product-account-title">AdigunGamesBank account</h2>
    <p>Use your GamesBank account to continue. Browse the library free; entering the Studio starts one four-minute guest trial.</p>
    <form>
      <div data-credentials>
        <label hidden>Action <select name="mode">
          <option value="sign-in">Sign in</option>
          <option value="register">Create account</option>
          <option value="reset-password">Reset password</option>
        </select></label>
        <label>Email <input name="email" type="email" autocomplete="email" required></label>
        <label data-password-label>Password <input name="password" type="password"
          autocomplete="current-password" minlength="12" maxlength="256" required></label>
        <button type="button" data-password-toggle aria-pressed="false">Show password</button>
      </div>
      <label data-code hidden>Email code <input name="code" inputmode="numeric"
        autocomplete="one-time-code" pattern="[0-9]{6,10}" disabled required></label>
      <button type="submit">Sign in</button>
      <nav data-account-modes aria-label="Account options"><button type="button" data-mode="register">Create account</button><button type="button" data-mode="reset-password">Forgot password?</button><button type="button" data-mode="sign-in" hidden>Back to sign in</button></nav>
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
  let remoteRevokePending=false;
  let verifiedMeta=null;
  let identityChangedNotice=false;
  let lastCoordination=accountSession.epoch();
  let openedByUser=false;
  let generation=0;
  const actionOwners=new WeakMap(),activeActions=new Set();
  let deferredForeground=false;
  const currentActions=()=>[...activeActions].some(action=>action.generation===generation);
  function refreshActionControls(){for(const button of [submit,signout,restart,guest]){const owner=actionOwners.get(button);if(owner&&owner.generation!==generation){actionOwners.delete(button);button.disabled=false;}}}
  let timer;
  let trialAvailable = true;
  let signedIn = false;
  let verifying = false;
  let deadline = 0;
  let wallDeadline = 0;
  let checkedAt = 0;
  const leaseActive = () => deadline > performance.now() && wallDeadline > Date.now();
  let refreshPending;
  const announce = (reason='changed',subject=verifiedMeta,coordination=accountSession.epoch()) => {
    const notice={type:'access-changed',reason,nonce:crypto.randomUUID(),coordination,ownerId:subject?.userId,noticeGeneration:subject?.noticeGeneration};channel?.postMessage(notice);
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
    refreshActionControls();
    verifying = active;
    find("[data-credentials]").hidden = active;
    find("[data-code]").hidden = !active;
    email.disabled = active;
    password.disabled = active;
    mode.disabled = active;
    code.disabled = !active;
    password.value = "";
    password.type = "password";find("[data-password-toggle]").setAttribute("aria-pressed","false");find("[data-password-toggle]").textContent="Show password";
    code.value = "";
    restart.hidden = !active;
    find("[data-account-modes]").hidden=active;
    updateMode();
    if (active) code.focus();
  }

  function showAccount() {
    refreshActionControls();
    translateAccount();
    form.hidden = signedIn;
    signout.hidden = !signedIn;
    guest.hidden = !studioActive() || !trialAvailable || !workspace.inert;
    close.hidden = studioActive() && workspace.inert;
    if (!dialog.open) dialog.showModal();
  }

  function updateAccess(result) {
    deferredForeground=false;
    refreshActionControls();
    if(result.step==='signed-in'&&!accountSession.selectedCurrent(result.accountGeneration))throw Error('account-changed');
    const coordination=accountSession.epoch();if(lastCoordination&&coordination!==lastCoordination)clearOwner();lastCoordination=coordination;
    applyVerifiedState(result);
    const wasLocked = workspace.inert;
    clearTimeout(timer);
    const wasSignedIn = signedIn;
    signedIn = result.step === "signed-in";
    if(!signedIn&&result.localRevocationUnconfirmed)remoteRevokePending=true;
    verifiedMeta=signedIn?{userId:result.userId,generation:result.accountGeneration,noticeGeneration:result.noticeGeneration}:null;
    if(!signedIn&&result.pendingVerification&&!verifying){mode.value=result.pendingVerification.mode;setVerification(true);message.textContent="Enter the code already sent to your email. No new code was requested.";}
    if (signedIn) {message.textContent="";remoteRevokePending=false;identityChangedNotice=false;}
    if (typeof result.trialAvailable === "boolean") trialAvailable = result.trialAvailable;
    const remaining = Math.max(0, Number(result.remainingMs) || 0);
    deadline = performance.now() + remaining;
    wallDeadline = Date.now() + remaining;
    checkedAt = performance.now();
    setLocked(studioActive() && remaining <= 0);
    if (workspace.inert) {
      if (result.trialAvailable === false && !remoteRevokePending && !verifying && !identityChangedNotice) message.textContent = wasSignedIn ? "Your session ended. Sign in to resume your workspace." : "Your guest trial ended. Sign in to resume your workspace.";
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
    const captured=generation,action={generation,token:Symbol()};activeActions.add(action);actionOwners.set(button,action);
    button.disabled = true;
    try {
      await operation(()=>captured===generation);
    } catch (error) {
      if(captured===generation){email.disabled=password.disabled=mode.disabled=verifying;code.disabled=!verifying;if(error.message.startsWith("account-session-confirmation-")){clearOwner();signedIn=false;verifiedMeta=null;form.reset();setVerification(false);setLocked(studioActive());restart.hidden=false;}if(error.message==="account-changed"){identityChangedNotice=true;clearOwner();signedIn=false;verifiedMeta=null;form.reset();setVerification(false);setLocked(studioActive());showAccount();}if(error.message==="browser-account-state-invalid")restart.hidden=false;message.textContent=errors[error.message]||"Account service unavailable. Try again.";}
    } finally {
      activeActions.delete(action);if(actionOwners.get(button)===action){actionOwners.delete(button);button.disabled=false;}
      if(deferredForeground&&!currentActions()){deferredForeground=false;void refreshAccess(true);}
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
      } catch(error) {
        if(captured!==generation)return;
        if(error.message==='account-changed'){identityChangedNotice=true;clearOwner();signedIn=false;verifiedMeta=null;form.reset();setVerification(false);void accountSession.invalidate().then(value=>{retirePlan(value);cancelEnvelope(value.cancel);}).catch(()=>{});}
        message.textContent = errors[error.message] || 'Account service unavailable. Your workspace is preserved; try again.';
        restart.hidden=false;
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
  addEventListener('pageshow',revalidatePrivate);
  function revalidatePrivate(){if(typeof privateAccountHost?.install==='function')conceal();setLocked(studioActive());if(currentActions()&&dialog.open){deferredForeground=true;return;}if(!refreshPending)void refreshAccess(true);}
  addEventListener('focus', () => { if (!dialog.open) revalidatePrivate(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (studioActive() && !leaseActive()) setLocked(true);
    revalidatePrivate();
  });
  function peerChanged(data){
    if(data?.type!=='access-changed'||!accountSession.noticeCurrent(data))return;
    let mustLock=false;
    try{const local=accountSession.state();mustLock=(!local.selected&&!local.pending&&lastCoordination!==data.coordination)||data.reason==='signed-out'&&accountUuid(data.noticeGeneration)&&data.noticeGeneration===verifiedMeta?.noticeGeneration;}catch(error){mustLock=error.message==='account-changed'||error.message==='browser-account-storage-unavailable';}
    if(!mustLock)return;
    generation++;abortAccountRequests();refreshPending=null;identityChangedNotice=true;clearOwner();deadline=0;wallDeadline=0;signedIn=false;verifiedMeta=null;form.reset();setVerification(false);setLocked(studioActive());message.textContent=errors['account-changed'];showAccount();
    void accountSession.invalidate().then(value=>{retirePlan(value);cancelEnvelope(value.cancel);return refreshAccess(true);}).catch(()=>{message.textContent=errors['browser-account-storage-unavailable'];});
  }
  channel?.addEventListener('message',event=>peerChanged(event.data));
  addEventListener('storage',event=>{if(event.key!=='adigungamesbank.account-event')return;try{peerChanged(JSON.parse(event.newValue));}catch{}});
  addEventListener('pagehide', () => {generation++;abortAccountRequests();refreshPending=null;conceal();deadline=0;wallDeadline=0;form.reset();setVerification(false);setLocked(studioActive());});
  function updateMode(){
    password.autocomplete=mode.value==="sign-in"?"current-password":"new-password";
    submit.textContent=verifying?"Verify email code":mode.value==="register"?"Create account":mode.value==="reset-password"?"Reset password":"Sign in";
    for(const button of dialog.querySelectorAll("[data-mode]"))button.hidden=mode.value==="sign-in"?button.dataset.mode==="sign-in":button.dataset.mode!=="sign-in";
  }
  mode.addEventListener("change",updateMode);
  for(const button of dialog.querySelectorAll("[data-mode]"))button.addEventListener("click",()=>{if(currentActions())return;mode.value=button.dataset.mode;password.value="";updateMode();email.focus();});
  accountButton.addEventListener("click",()=>{openedByUser=true;showAccount();});
  dialog.addEventListener("close",()=>{openedByUser=false;});
  close.addEventListener("click", () => dialog.close());
  find("[data-dismiss]").addEventListener("click",()=>dialog.close());
  find("[data-password-toggle]").addEventListener("click",()=>{const visible=password.type==="password";password.type=visible?"text":"password";find("[data-password-toggle]").setAttribute("aria-pressed",String(visible));find("[data-password-toggle]").textContent=visible?"Hide password":"Show password";});

  restart.addEventListener('click',()=>{
    generation++;abortAccountRequests();refreshPending=null;setVerification(false);message.textContent='';email.focus();
    void run(restart,async current=>{let intent;try{intent=await accountSession.cancel(accountSession.pendingTarget());}catch(error){if(error.message!=='browser-account-state-invalid')throw error;await accountSession.reset(current);}cancelEnvelope(intent);if(current()){restart.hidden=true;message.textContent='';await refreshAccess(true);}});
  });
  guest.addEventListener("click", () => run(guest, async () => {
    await refreshAccess(true);
    if (workspace.inert) message.textContent = "Your guest trial is unavailable. Sign in to continue.";
    announce();
  }));
  signout.addEventListener('click',()=>{
    const subject=verifiedMeta;generation++;abortAccountRequests();refreshPending=null;clearOwner();clearTimeout(timer);deadline=0;wallDeadline=0;signedIn=false;verifiedMeta=null;form.reset();setVerification(false);setLocked(studioActive());
    remoteRevokePending=true;message.textContent='Signed out on this browser. Remote revocation could not be confirmed.';showAccount();
    try{accountSession.denyOnly(subject?.generation);}catch{}
    void run(signout,async current=>{
      let target=subject?.generation,operation;
      try{const plan=await accountSession.logout(target);target=plan.generation;operation=plan.operation;if(plan.changed)announce('signed-out',subject,plan.coordination);}catch{announce('signed-out',subject);if(target)retire(target,subject?.userId);if(current())message.textContent=errors['browser-account-storage-unavailable'];return;}
      if(!target){remoteRevokePending=false;if(current())message.textContent='Signed out.';return;}
      try{const result=await accountRequest({step:'sign-out',generation:target,expectedOwnerId:subject?.userId});if(!current())return;remoteRevokePending=result.revocationConfirmed!==true;if(!remoteRevokePending&&operation)await accountSession.confirmRevocation(operation);message.textContent=remoteRevokePending?'Signed out on this browser. Remote revocation could not be confirmed.':'Signed out.';}catch{if(!current())return;remoteRevokePending=true;message.textContent='Signed out on this browser. Remote revocation could not be confirmed.';}
      await refreshAccess(true);
    });
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    generation++;abortAccountRequests();refreshPending=null;
    void run(submit, async current => {
      if (!verifying) {
        email.disabled=password.disabled=mode.disabled=true;
        await accountRequest({step:"begin",mode:mode.value,email:email.value,password:password.value},{isCurrent:current,onPrepared:coordination=>{if(lastCoordination&&lastCoordination!==coordination){clearOwner();setLocked(studioActive());}lastCoordination=coordination;},onRetire:()=>{signedIn=false;verifiedMeta=null;setLocked(studioActive());}});
        if(!current())return;
        identityChangedNotice=false;
        setVerification(true);
        message.textContent = "Enter the code sent to your email.";
        return;
      }
      const submittedCode=code.value;code.disabled=true;
      const result = await accountRequest({step:"verify",code:submittedCode},{isCurrent:current});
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
  if(typeof privateAccountHost?.install==='function')privateAccountHost.install(Object.freeze({
    trigger:accountButton,
    openingIdentity(){return signedIn&&verifiedMeta?{userId:verifiedMeta.userId,accountGeneration:verifiedMeta.generation}:null;},
    identity(){const state=globalThis.GamesBankOwnership.authority();if(refreshPending||!signedIn||!verifiedMeta||!leaseActive()||state.step!=='signed-in'||state.userId!==verifiedMeta.userId||state.accountGeneration!==verifiedMeta.generation)return{step:signedIn?'pending':'signed-out',remainingMs:0};return{...state,remainingMs:Math.max(0,Math.min(state.remainingMs,deadline-performance.now(),wallDeadline-Date.now()))};},
    subscribeInvalidation:globalThis.GamesBankOwnership.subscribeInvalidation,
    async prepareOpen(expected){
      const captured=generation;
      if(!signedIn||verifiedMeta?.userId!==expected?.userId||verifiedMeta?.generation!==expected?.accountGeneration)throw Error('account-authority-ended');
      conceal();setLocked(studioActive());
      await refreshAccess(true);
      const verified=globalThis.GamesBankOwnership.authority();
      if(verified.step!=='signed-in'||!(verified.remainingMs>0)||verified.userId!==expected.userId||verified.accountGeneration!==expected.accountGeneration||captured!==generation||!signedIn||!leaseActive()||verifiedMeta?.userId!==expected.userId||verifiedMeta?.generation!==expected.accountGeneration||document.visibilityState!=='visible')throw Error('account-authority-ended');
    },
    signOut(){signout.click();},
    onUnauthorized(){signout.click();}
  }));
  void refreshAccess();
}

mountProductAccount();
