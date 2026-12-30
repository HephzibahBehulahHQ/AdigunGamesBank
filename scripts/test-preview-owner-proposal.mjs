// Isolated controlled PostgreSQL roles, never a hosted/provisioning action.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {PGlite}=await import(process.env.GAMESBANK_PGLITE_MODULE||'@electric-sql/pglite'),db=new PGlite();
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',SA='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',SB='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';let checks=0;
try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema adigungamesbank_preview_private;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean);create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
 create table adigungamesbank_preview_private.product_accounts(user_id uuid primary key);create table adigungamesbank_preview_private.verified_sessions(session_id uuid primary key,user_id uuid,expires_at timestamptz);
 alter table adigungamesbank_preview_private.product_accounts enable row level security;alter table adigungamesbank_preview_private.verified_sessions enable row level security;
 create function adigungamesbank_preview_private.worker_is_authorized(worker_proof text) returns boolean language sql as $$select worker_proof='controlled-preview-proof'$$;
 insert into auth.users values('${A}',clock_timestamp(),false),('${B}',clock_timestamp(),false);insert into auth.sessions values('${SA}','${A}',null),('${SB}','${B}',clock_timestamp()+interval '1 hour');
 insert into adigungamesbank_preview_private.product_accounts values('${A}'),('${B}');insert into adigungamesbank_preview_private.verified_sessions values('${SA}','${A}',clock_timestamp()+interval '1 hour'),('${SB}','${B}',clock_timestamp()+interval '1 hour');`);
 await db.exec(await readFile(new URL('../docs/proposals/private-native-preview-owner-gateway.sql',import.meta.url),'utf8'));
 async function owner(proof,id,session,revoke=false){await db.exec('set role anon');try{return(await db.query('select public.adigungamesbank_preview_worker_session_owner($1,$2,$3,$4) value',[proof,id,session,revoke])).rows[0].value;}finally{await db.exec('reset role');}}
 async function expect(proof,id,session,want,revoke=false){const value=await owner(proof,id,session,revoke);assert.equal(value?.userId??null,want);if(value)assert.ok(value.expiresAtMs>value.serverNowMs);checks++;}
 await expect(null,A,SA,null);await expect('wrong',A,SA,null);await expect('controlled-preview-proof',A,SA,A);await expect('controlled-preview-proof',B,SB,B);await expect('controlled-preview-proof',A,SB,null);
 await db.exec(`update auth.users set email_confirmed_at=null where id='${A}'`);await expect('controlled-preview-proof',A,SA,null);
 await db.exec(`update auth.users set email_confirmed_at=clock_timestamp(),is_anonymous=true where id='${A}'`);await expect('controlled-preview-proof',A,SA,null);
 await db.exec(`update auth.users set is_anonymous=false where id='${A}';update auth.sessions set not_after=clock_timestamp()-interval '1 second' where id='${SA}'`);await expect('controlled-preview-proof',A,SA,null);
 await db.exec(`update auth.sessions set not_after=null where id='${SA}';update adigungamesbank_preview_private.verified_sessions set expires_at=clock_timestamp()-interval '1 second' where session_id='${SA}'`);await expect('controlled-preview-proof',A,SA,null);
 await db.exec(`update adigungamesbank_preview_private.verified_sessions set expires_at='infinity'::timestamptz where session_id='${SA}'`);await expect('controlled-preview-proof',A,SA,null);
 await db.exec(`update adigungamesbank_preview_private.verified_sessions set expires_at=null where session_id='${SA}'`);await expect('controlled-preview-proof',A,SA,null);
 await db.exec(`update adigungamesbank_preview_private.verified_sessions set expires_at=clock_timestamp()+interval '1 hour' where session_id='${SA}'`);await expect('wrong',A,SA,null,true);await expect('controlled-preview-proof',A,SA,A);await expect('controlled-preview-proof',A,SA,A,true);await expect('controlled-preview-proof',A,SA,null);await expect('controlled-preview-proof',B,SB,B);
 for(const role of ['anon','authenticated']){await db.exec('set role '+role);try{for(const table of ['product_accounts','verified_sessions']){await assert.rejects(db.query('select * from adigungamesbank_preview_private.'+table));checks++;}if(role==='authenticated'){await assert.rejects(db.query('select public.adigungamesbank_preview_worker_session_owner($1,$2,$3,false)',['controlled-preview-proof',B,SB]));checks++;}}finally{await db.exec('reset role');}}
 await db.exec(`delete from auth.sessions where id='${SB}'`);await expect('controlled-preview-proof',B,SB,null);
 console.log(JSON.stringify({status:'PASS',checks,engine:'isolated PGlite/PostgreSQL',hostedQueries:0,changes:0,limitation:'controlled roles/state; not hosted/provider acceptance'}));
}finally{await db.close();}
