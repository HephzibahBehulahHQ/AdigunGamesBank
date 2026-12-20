import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAccountStorageContext} from '../shared/account-storage.js';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const memory=()=>{const data=new Map();return{data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}};
test('captured native handles never revive through A/B/A and unknown legacy is quarantined',()=>{
 const storage=memory();storage.data.set('legacy','private bytes');const context=createAccountStorageContext({storage});
 const guest=context.createStore();assert.equal(guest.getItem('legacy'),null);assert.throws(()=>guest.setItem('save','guest bytes'));assert.equal(guest.getItem('save'),'guest bytes');
 context.transition(A);const a=context.createStore();assert.equal(a.getItem('save'),null);a.setItem('save','A bytes');
 context.transition(null);assert.equal(a.getItem('save'),null);assert.throws(()=>a.setItem('save','late A'));
 context.transition(B);const b=context.createStore();assert.equal(b.getItem('save'),null);b.setItem('save','B bytes');
 context.transition(A);assert.throws(()=>a.setItem('save','late A after A/B/A'));assert.equal(b.getItem('save'),null);assert.equal(context.createStore().getItem('save'),'A bytes');
 assert.equal(storage.data.get('legacy'),'private bytes');
});
test('denied browser writes retain same-owner memory without exposing it to another owner',()=>{
 const storage={getItem(){throw Error('denied')},setItem(){throw Error('quota')},removeItem(){throw Error('denied')}};
 const context=createAccountStorageContext({storage});context.transition(A);const a=context.createStore();assert.throws(()=>a.setItem('save','unsaved A'));assert.equal(a.getItem('save'),'unsaved A');
 context.transition(B);assert.equal(context.createStore().getItem('save'),null);context.transition(A);assert.equal(context.createStore().getItem('save'),'unsaved A');assert.throws(()=>a.setItem('save','stale'));
});
test('cloned or new document continuity never restores another guest draft',()=>{
 const storage=memory();const first=createAccountStorageContext({storage});const old=first.createStore();assert.throws(()=>old.setItem('save','private guest'));const cloned=createAccountStorageContext({storage});assert.equal(cloned.createStore().getItem('save'),null);cloned.transition(B);assert.equal(cloned.createStore().getItem('save'),null);
});

test('current same-owner tabs observe durable updates while failed local writes retain recovery',()=>{
 const storage=memory(),first=createAccountStorageContext({storage}),second=createAccountStorageContext({storage});first.transition(A);second.transition(A);const a=first.createStore(),b=second.createStore();a.setItem('save','first');assert.equal(b.getItem('save'),'first');a.setItem('save','updated');assert.equal(b.getItem('save'),'updated');
});

test('native gateway credentials remain volatile and isolated from browser saves and other owners',()=>{
 const storage=memory(),context=createAccountStorageContext({storage});context.transition(A);const session=context.createStore({sessionOnly:true});session.setItem('token','A credential');assert.equal(session.getItem('token'),'A credential');assert.equal(context.createStore().getItem('token'),null);assert.equal(storage.data.size,0);context.transition(B);assert.equal(session.getItem('token'),null);assert.equal(context.createStore({sessionOnly:true}).getItem('token'),null);
});

test('silent browser write rejection stays recoverable and never earns durable acknowledgement',()=>{
 const context=createAccountStorageContext({storage:{getItem:()=>null,setItem(){},removeItem(){}}});context.transition(A);const store=context.createStore();assert.throws(()=>store.setItem('save','unsaved'));assert.equal(store.getItem('save'),'unsaved');assert.equal(store.isDurable('save'),false);context.transition(B);assert.equal(context.createStore().getItem('save'),null);context.transition(A);assert.equal(context.createStore().getItem('save'),'unsaved');assert.equal(context.createStore().isDurable('save'),false);
});

test('temporary revalidation suspends reads/writes without restarting same-owner native state',()=>{
 const context=createAccountStorageContext({storage:memory()});context.transition(A);const store=context.createStore();store.setItem('save','A active state');const epoch=context.state().epoch;context.suspend();assert.equal(store.getItem('save'),null);assert.throws(()=>store.setItem('save','while suspended'));context.resume();assert.equal(context.state().epoch,epoch);assert.equal(store.getItem('save'),'A active state');context.transition(B);context.transition(A);assert.throws(()=>store.setItem('save','revived after B'));
});
