import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAccountSessionCoordinator} from '../cloudflare/account-session.mjs';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const memory=()=>{const data=new Map();return{data,getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)}};
function browser(){const cookies=new Map();let queue=Promise.resolve();const locks={request(_name,fn){const result=queue.then(fn);queue=result.catch(()=>{});return result;}};return{cookies,locks,readCookies:()=>[...cookies].map(([key,value])=>key+'='+value).join('; '),writeCookie(value){const pair=value.split(';')[0],at=pair.indexOf('='),key=pair.slice(0,at);if(value.includes('Max-Age=0;'))cookies.delete(key);else cookies.set(key,pair.slice(at+1));}};}
const result=(owner,intent)=>({step:'signed-in',userId:owner,intent,accountGeneration:crypto.randomUUID(),noticeGeneration:crypto.randomUUID(),remainingMs:600000});
test('only explicit tab selector restores; old responses/notices cannot replace newer account epoch',async()=>{
 const shared=browser(),storeA=memory(),storeB=memory(),a=createAccountSessionCoordinator({...shared,storage:storeA}),b=createAccountSessionCoordinator({...shared,storage:storeB});
 const pendingA=await a.begin(),verifiedA=result(A,pendingA.pending.id);await a.select(verifiedA,pendingA.pending.id);
 assert.equal(a.state().selected.generation,verifiedA.accountGeneration);assert.equal(b.state().selected,null);
 const pendingB=await b.begin(),verifiedB=result(B,pendingB.pending.id);await b.select(verifiedB,pendingB.pending.id);const epochB=b.epoch();assert.throws(()=>a.state(),/account-changed/);
 const staleLogout=await a.logout(verifiedA.accountGeneration);assert.equal(staleLogout.changed,false);assert.equal(b.epoch(),epochB);assert.equal(b.state().selected.generation,verifiedB.accountGeneration);assert.equal(a.denied(verifiedA.accountGeneration),true);assert.equal(b.denied(verifiedB.accountGeneration),false);
 const oldNotice={coordination:epochB};const pendingA2=await a.begin(),verifiedA2=result(A,pendingA2.pending.id);await a.select(verifiedA2,pendingA2.pending.id);assert.equal(a.noticeCurrent(oldNotice),false);assert.throws(()=>b.state(),/account-changed/);
 const cloned=memory();cloned.data=new Map(storeB.data);for(const[key,value]of storeB.data)cloned.setItem(key,value);assert.throws(()=>createAccountSessionCoordinator({...shared,storage:cloned}).state(),/account-changed/);
});
test('concurrent late verification loses selection after another account commit',async()=>{
 const shared=browser(),a=createAccountSessionCoordinator({...shared,storage:memory()}),b=createAccountSessionCoordinator({...shared,storage:memory()});
 const pa=await a.begin(),pb=await b.begin(),rb=result(B,pb.pending.id);await b.select(rb,pb.pending.id);const current=b.epoch();await assert.rejects(a.select(result(A,pa.pending.id),pa.pending.id),/account-changed/);assert.equal(b.epoch(),current);assert.equal(b.state().selected.generation,rb.accountGeneration);
});
test('denied/silent storage and unavailable coordination never fall back to another sealed session',async()=>{
 const shared=browser();for(const storage of [{getItem(){throw Error('denied')},setItem(){throw Error('denied')},removeItem(){}},{getItem:()=>null,setItem(){},removeItem(){}}]){const account=createAccountSessionCoordinator({...shared,storage});assert.throws(()=>account.state(),/browser-account-storage-unavailable/);await assert.rejects(account.begin(),/browser-account-storage-unavailable/);}
 await assert.rejects(createAccountSessionCoordinator({...shared,storage:memory(),locks:{}}).begin(),/browser-account-coordination-unavailable/);
 await assert.rejects(createAccountSessionCoordinator({...shared,storage:memory(),writeCookie(){}}).begin(),/browser-account-storage-unavailable/);
});

test('late revocation acknowledgement cannot clear a newer logout warning',async()=>{
 const shared=browser(),account=createAccountSessionCoordinator({...shared,storage:memory()});
 const pa=await account.begin(),ra=result(A,pa.pending.id);await account.select(ra,pa.pending.id);const first=await account.logout(ra.accountGeneration);assert.equal(account.state().revocationPending,true);
 const pb=await account.begin(),rb=result(B,pb.pending.id);await account.select(rb,pb.pending.id);const second=await account.logout(rb.accountGeneration);await account.confirmRevocation(first.operation);assert.equal(account.state().revocationPending,true);await account.confirmRevocation(second.operation);assert.equal(account.state().revocationPending,false);
});
test('logout denial is written independently of blocked selector storage and prevents later restoration',async()=>{
 const shared=browser(),storage=memory(),account=createAccountSessionCoordinator({...shared,storage});const pending=await account.begin(),verified=result(A,pending.pending.id);await account.select(verified,pending.pending.id);account.denyOnly(verified.accountGeneration);
 const original=storage.getItem;storage.getItem=()=>{throw Error('denied');};assert.throws(()=>account.state(),/browser-account-storage-unavailable/);storage.getItem=original;assert.throws(()=>account.state(),/account-changed/);
});
