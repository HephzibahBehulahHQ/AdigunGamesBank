// Isolated database fixture only; never connects to or provisions hosted Supabase.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {PGlite}=await import(process.env.GAMESBANK_PGLITE_MODULE||'@electric-sql/pglite');
const preview=process.env.GAMESBANK_PROPOSAL_PREVIEW==='true';
const schema=preview?'adigungamesbank_preview_private':'adigungamesbank_private';
const engine=new PGlite();
// Only fixture query identifiers are scoped here; the selected proposal file is
// executed unchanged, so both concrete product namespaces are independently checked.
const scope=sql=>sql.replaceAll('adigungamesbank_private',schema);
const db={exec:sql=>engine.exec(scope(sql)),query:(sql,values)=>engine.query(scope(sql),values),close:()=>engine.close()};let assertions=0;
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const slot='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',operation='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const native={'adigun-city-contract':'2','adigun-city-best-times':'[null, 12.5]','adigun-city-workshop-service':'{ "powered": true, "panel": {"mask":5,"step":2,"tripped":false} }'};
async function denied(query,values=[]){await assert.rejects(db.query(query,values));assertions++;}
try{
 await db.exec(`create role anon;create role authenticated;create schema adigungamesbank_private;
 create table adigungamesbank_private.product_accounts(user_id uuid primary key);
 grant usage on schema adigungamesbank_private to anon,authenticated;
 insert into adigungamesbank_private.product_accounts values('${A}'),('${B}');`);
 await db.exec(await readFile(new URL(preview?'../docs/proposals/private-native-progress-preview.sql':'../docs/proposals/private-native-progress.sql',import.meta.url),'utf8'));
 const rls=await db.query("select relname,relrowsecurity from pg_catalog.pg_class where relnamespace='adigungamesbank_private'::regnamespace and relname in ('profiles','native_save_slots','native_mutation_receipts')");assert.equal(rls.rows.length,3);assert.ok(rls.rows.every(row=>row.relrowsecurity));assertions++;
 await db.query('insert into adigungamesbank_private.profiles(user_id,display_name) values($1,$2)',[A,'Ọ̀nà Ìlú']);assertions++;
 await denied('insert into adigungamesbank_private.profiles(user_id,display_name) values($1,$2)',[B,'   ']);
 await denied('insert into adigungamesbank_private.profiles(user_id,display_name) values($1,$2)',[B,'x'.repeat(81)]);
 await db.query('insert into adigungamesbank_private.native_save_slots(id,user_id,game_id,codec_id,name,native_state) values($1,$2,$3,$4,$5,$6)',[slot,A,'game26','adigun-city-native-v1','Ọ̀nà Ìlú — Ìrìn',JSON.stringify(native)]);assertions++;
 const roundtrip=await db.query('select name,native_state,revision from adigungamesbank_private.native_save_slots where id=$1',[slot]);assert.equal(roundtrip.rows[0].name,'Ọ̀nà Ìlú — Ìrìn');assert.deepEqual(roundtrip.rows[0].native_state,native);assert.equal(Number(roundtrip.rows[0].revision),1);assertions++;
 for(const state of [{unknown:'retained elsewhere'},{'adigun-city-contract':3},{'adigun-city-roam':'x'.repeat(262145)},[]])await denied('update adigungamesbank_private.native_save_slots set native_state=$1 where id=$2',[JSON.stringify(state),slot]);
 await denied("update adigungamesbank_private.native_save_slots set game_id='game15' where id=$1",[slot]);
 await denied("update adigungamesbank_private.native_save_slots set codec_id='invented' where id=$1",[slot]);
 await denied('update adigungamesbank_private.native_save_slots set name=$1 where id=$2',['\n',slot]);
 await denied('update adigungamesbank_private.native_save_slots set name=$1 where id=$2',['x'.repeat(121),slot]);
 await denied('update adigungamesbank_private.native_save_slots set revision=0 where id=$1',[slot]);
 await denied('update adigungamesbank_private.native_save_slots set user_id=$1 where id=$2',['33333333-3333-4333-8333-333333333333',slot]);
 await db.query("insert into adigungamesbank_private.native_mutation_receipts(user_id,operation_id,operation_kind,target_id,request_fingerprint,result_revision) values($1,$2,'slot-create',$3,$4,1)",[A,operation,slot,new Uint8Array(32)]);assertions++;
 await denied("insert into adigungamesbank_private.native_mutation_receipts(user_id,operation_id,operation_kind,target_id,request_fingerprint) values($1,$2,'slot-create',$3,$4)",[A,operation,slot,new Uint8Array(32)]);
 for(const role of ['anon','authenticated']){await db.exec('set role '+role);try{
  for(const table of ['profiles','native_save_slots','native_mutation_receipts']){await denied('select * from adigungamesbank_private.'+table);await denied('delete from adigungamesbank_private.'+table);}
  await denied('insert into adigungamesbank_private.profiles(user_id,display_name) values($1,$2)',[B,'another owner']);
  await denied('select adigungamesbank_private.proposed_city_state_shape($1)',[JSON.stringify(native)]);
 }finally{await db.exec('reset role');}}
 assert.deepEqual((await db.query('select native_state from adigungamesbank_private.native_save_slots where id=$1',[slot])).rows[0].native_state,native);assertions++;
 console.log(JSON.stringify({status:'PASS',schema,assertions,engine:'isolated PGlite/PostgreSQL',hostedQueries:0,provisioning:0,scope:'Proposed table constraints/role denials/native string preservation only; callable ownership RPC, native importer and hosted two-account privacy NOT CERTIFIED'}));
}finally{await db.close();}
