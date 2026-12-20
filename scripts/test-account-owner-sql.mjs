import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {PGlite}=await import(process.env.GAMESBANK_PGLITE_MODULE || '@electric-sql/pglite');
const db=new PGlite();
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const SA='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',SB='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
let assertions=0;
try {
 await db.exec(`create role anon; create role authenticated; create schema auth; create schema adigungamesbank_private;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean);
 create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
 create table adigungamesbank_private.product_accounts(user_id uuid primary key);
 create table adigungamesbank_private.verified_sessions(session_id uuid primary key,user_id uuid,expires_at timestamptz);
 alter table adigungamesbank_private.product_accounts enable row level security;
 alter table adigungamesbank_private.verified_sessions enable row level security;
 create function adigungamesbank_private.worker_is_authorized(worker_proof text) returns boolean language sql as $$select worker_proof='fixture-proof'$$;
 insert into auth.users values('${A}',now(),false),('${B}',now(),false);
 insert into auth.sessions values('${SA}','${A}',null),('${SB}','${B}',now()+interval '1 hour');
 insert into adigungamesbank_private.product_accounts values('${A}'),('${B}');
 insert into adigungamesbank_private.verified_sessions values('${SA}','${A}',now()+interval '1 hour'),('${SB}','${B}',now()+interval '1 hour');`);
 await db.exec(await readFile(new URL('../supabase/migrations/20261220151500_adigungamesbank_worker_owner.sql',import.meta.url),'utf8'));
 async function owner(proof,id,session,revoke=false){await db.exec('set role anon');try{return (await db.query('select public.adigungamesbank_worker_session_owner($1,$2,$3,$4) as owner',[proof,id,session,revoke])).rows[0].owner;}finally{await db.exec('reset role');}}
 async function expect(value,want){const result=await value;assert.equal(result?.userId??null,want);if(result){assert.ok(result.expiresAtMs>result.serverNowMs);assert.ok(result.expiresAtMs-result.serverNowMs<=3600000);}assertions++;}
 await expect(owner(null,A,SA),null); await expect(owner('wrong',A,SA),null);
 await expect(owner('fixture-proof',A,SA),A);await expect(owner('fixture-proof',B,SB),B);
 await expect(owner('fixture-proof',A,SB),null);
 await db.exec(`update auth.users set is_anonymous=true where id='${A}'`);await expect(owner('fixture-proof',A,SA),null);
 await db.exec(`update auth.users set is_anonymous=false,email_confirmed_at=null where id='${A}'`);await expect(owner('fixture-proof',A,SA),null);
 await db.exec(`update auth.users set email_confirmed_at=now() where id='${A}'; update auth.sessions set not_after=now()+interval '30 seconds' where id='${SA}'`);
 const shortened=await owner('fixture-proof',A,SA);assert.ok(shortened.expiresAtMs-shortened.serverNowMs<=30000);assertions++;

 await db.exec(`update auth.sessions set not_after=now()-interval '1 second' where id='${SA}'`);
 await expect(owner('fixture-proof',A,SA),null);
 await db.exec(`update auth.sessions set not_after=null where id='${SA}'; update adigungamesbank_private.verified_sessions set expires_at=now()-interval '1 second' where session_id='${SA}'`);
 await expect(owner('fixture-proof',A,SA),null);
 await db.exec(`update adigungamesbank_private.verified_sessions set expires_at=now()+interval '1 hour' where session_id='${SA}'`);
 await expect(owner('fixture-proof',A,SA,true),A);await expect(owner('fixture-proof',A,SA),null);await expect(owner('fixture-proof',B,SB),B);
 for (const role of ['anon','authenticated']) {await db.exec('set role '+role);try{await assert.rejects(db.query('select * from adigungamesbank_private.product_accounts'));await assert.rejects(db.query('select * from adigungamesbank_private.verified_sessions'));assertions+=2;}finally{await db.exec('reset role');}}
 await db.exec('set role authenticated');try {await assert.rejects(db.query('select public.adigungamesbank_worker_session_owner($1,$2,$3,false)',['fixture-proof',B,SB]));assertions++;}finally{await db.exec('reset role');}
 await db.exec(`delete from auth.sessions where id='${SB}'`);await expect(owner('fixture-proof',B,SB),null);
 console.log(JSON.stringify({status:'PASS',assertions,engine:'isolated PGlite/PostgreSQL',hostedQueries:0,providerChanges:0,limitation:'Controlled database fixtures; not real HTTP/mail two-account certification'}));
} finally {await db.close();}
