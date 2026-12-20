// Selectors/coordination are non-authorizing metadata. Auth requires the matching
// HttpOnly sealed envelope and a fresh server-side product/provider validation.
const selectedKey='adigungamesbank.account-selector.v1',pendingKey='adigungamesbank.account-intent.v1',revocationKey='adigungamesbank.account-revocation.v1';
const epochCookie='__Host-adigungamesbank-coordination',deniedPrefix='__Host-adigungamesbank-denied-';
export const accountUuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
export function createAccountSessionCoordinator(options={}){
 const nonce=options.nonce||(()=>crypto.randomUUID());
 const cookies=options.readCookies||(()=>document.cookie);
 const writeCookie=options.writeCookie||(value=>{document.cookie=value;});
 const locks=options.locks??globalThis.navigator?.locks;
 const storage=()=>options.storage??globalThis.sessionStorage;
 const fail=code=>{throw Error(code);};
 function cookie(name){return cookies().split(';').map(value=>value.trim()).find(value=>value.startsWith(name+'='))?.slice(name.length+1)??null;}
 function putCookie(name,value,age=28800){writeCookie(name+'='+value+'; Path=/; Max-Age='+age+'; Secure; SameSite=Lax');if(cookie(name)!==value)fail('browser-account-storage-unavailable');}
 function probe(){try{const id=nonce(),key='adigungamesbank.account-storage-check';storage().setItem(key,id);if(storage().getItem(key)!==id)throw Error();storage().removeItem(key);}catch{fail('browser-account-storage-unavailable');}}
 function read(key){let raw;try{raw=storage().getItem(key);}catch{fail('browser-account-storage-unavailable');}if(raw===null)return null;try{const value=JSON.parse(raw);if(value?.version!==1||!accountUuid(value.coordination)||!accountUuid(key===selectedKey?value.generation:value.id)||Object.keys(value).length!==3)throw Error();return value;}catch{fail('browser-account-state-invalid');}}
 function write(key,value){try{const raw=JSON.stringify(value);storage().setItem(key,raw);if(storage().getItem(key)!==raw)throw Error();}catch{fail('browser-account-storage-unavailable');}}
 function remove(key){try{storage().removeItem(key);if(storage().getItem(key)!==null)throw Error();}catch{fail('browser-account-storage-unavailable');}}
 const epoch=()=>{const value=cookie(epochCookie);return accountUuid(value)?value:null;};
 const denied=generation=>accountUuid(generation)&&cookie(deniedPrefix+generation)!==null;
 function deny(generation){if(accountUuid(generation))putCookie(deniedPrefix+generation,'1');}
 function probeCookie(){const key='__Host-adigungamesbank-cookie-check',id=nonce();putCookie(key,id,60);writeCookie(key+'=; Path=/; Max-Age=0; Secure; SameSite=Lax');}
 async function transaction(fn){if(!locks?.request)fail('browser-account-coordination-unavailable');return locks.request('adigungamesbank-account-state',()=>{probe();probeCookie();return fn();});}
 function revocation(){try{const raw=storage().getItem(revocationKey);if(raw===null)return null;const value=JSON.parse(raw);if(value?.version!==1||value.pending!==true||!accountUuid(value.operation)||Object.keys(value).length!==3)throw Error();return value;}catch{fail('browser-account-storage-unavailable');}}
 function state(){probe();const selected=read(selectedKey),pending=read(pendingKey),coordination=epoch();if(selected&&(selected.coordination!==coordination||denied(selected.generation)))fail('account-changed');if(pending&&pending.coordination!==coordination)fail('account-changed');return{selected,pending,coordination,revocationPending:!!revocation()};}
 async function begin(isCurrent=()=>true){return transaction(()=>{
  if(!isCurrent())fail("account-changed");
  const old=read(selectedKey),previous=read(pendingKey);let coordination=epoch();
  if(old){deny(old.generation);remove(selectedKey);if(old.coordination===coordination){coordination=nonce();putCookie(epochCookie,coordination);}}
  if(!coordination){coordination=nonce();putCookie(epochCookie,coordination);}
  const pending={version:1,id:nonce(),coordination};write(pendingKey,pending);return{pending,retire:old?.generation,cancel:previous?.id};
 });}
 function isPending(id){const current=state();return current.pending?.id===id;}
 async function select(result,id,isCurrent=()=>true){return transaction(()=>{
  if(!isCurrent())fail("account-changed");
  const pending=read(pendingKey);if(pending?.id!==id||pending.coordination!==epoch())fail('account-changed');
  if(result.intent!==id||!accountUuid(result.userId)||!accountUuid(result.accountGeneration)||!accountUuid(result.noticeGeneration))fail('account-unavailable');
  const coordination=nonce();putCookie(epochCookie,coordination);const record={version:1,generation:result.accountGeneration,coordination};write(selectedKey,record);remove(pendingKey);remove(revocationKey);return record;
 });}
 async function finish(result,id,isCurrent=()=>true){return transaction(()=>{
  if(!isCurrent())fail("account-changed");
  const pending=read(pendingKey);if(result.intent!==id||pending?.id!==id||pending.coordination!==epoch())fail('account-changed');remove(pendingKey);
  if(result.step==='password-reset')putCookie(epochCookie,nonce());return{coordination:epoch()};
 });}
 async function cancel(expected){return transaction(()=>{const pending=read(pendingKey);if(!accountUuid(expected)||pending?.id!==expected)return null;remove(pendingKey);return pending?.id;});}
 async function logout(generation){return transaction(()=>{
  const selected=read(selectedKey),pending=read(pendingKey),target=generation??selected?.generation;
  if(!accountUuid(target))return{generation:null,coordination:epoch(),changed:false};
  const operation=nonce();write(revocationKey,{version:1,pending:true,operation});let changed=false;deny(target);if(selected?.generation===target){remove(selectedKey);if(selected.coordination===epoch()){putCookie(epochCookie,nonce());changed=true;}}
  return{generation:target,coordination:epoch(),changed,operation};
 });}
 async function invalidate(){probe();const captured=read(selectedKey),challenge=read(pendingKey);return transaction(()=>{const selected=read(selectedKey),pending=read(pendingKey);let generation,intent,operation;if(selected&&selected.generation===captured?.generation){generation=selected.generation;operation=nonce();write(revocationKey,{version:1,pending:true,operation});deny(generation);remove(selectedKey);}if(pending&&pending.id===challenge?.id){intent=pending.id;remove(pendingKey);}return{generation,cancel:intent,coordination:epoch(),operation};});}
 function noticeCurrent(notice){const current=epoch();return accountUuid(notice?.coordination)&&notice.coordination===current;}
 function selectedCurrent(generation){try{const selected=state().selected;return selected?.generation===generation;}catch{return false;}}
 return Object.freeze({state,denyOnly:deny,confirmRevocation:operation=>transaction(()=>{if(revocation()?.operation===operation)remove(revocationKey);}),pendingTarget:()=>read(pendingKey)?.id,ensure:()=>transaction(()=>{let value=epoch();if(!value){value=nonce();putCookie(epochCookie,value);}return value;}),reset:(isCurrent=()=>true)=>transaction(()=>{if(!isCurrent())fail("account-changed");remove(selectedKey);remove(pendingKey);remove(revocationKey);}),begin,isPending,select,finish,cancel,logout,invalidate,noticeCurrent,selectedCurrent,epoch,denied});
}
