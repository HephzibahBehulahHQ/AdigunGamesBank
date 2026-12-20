import {execFileSync,spawnSync} from 'node:child_process';
import {randomBytes,createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

assert.equal(JSON.parse(readFileSync('supabase/config.json')).project_id,'gamesbank-mailpit-ci');
const info=execFileSync('supabase',['status','-o','env'],{encoding:'utf8'});
const key=info.match(/^(?:PUBLISHABLE_KEY|ANON_KEY)="?([^"\s]+)"?$/m)?.[1];
assert.ok(key,'Local public client key unavailable');
const proof=randomBytes(36).toString('hex');
const digest=createHash('sha256').update(proof).digest('hex');
execFileSync('docker',['exec','-i','supabase_db_gamesbank-mailpit-ci','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],{
  input:"insert into adigungamesbank_private.account_worker_key(proof_hash) values(decode('"+digest+"','hex')); notify pgrst,'reload schema';"
});
const result=spawnSync(process.execPath,['--test','--test-reporter=tap',fileURLToPath(new URL('../product-account-email.test.mjs',import.meta.url))],{
  env:{PATH:process.env.PATH,GAMESBANK_TEST_SUPABASE_URL:'http://127.0.0.1:54321',GAMESBANK_TEST_MAILPIT_URL:'http://127.0.0.1:54324',GAMESBANK_TEST_SUPABASE_KEY:key,GAMESBANK_TEST_RPC_PROOF:proof},
  encoding:'utf8',stdio:['ignore','pipe','inherit']
});
if(result.status!==0) {
  // Report source locations only. Never dump a message body or process environment.
  console.error(result.stdout.match(/product-account-email\.test\.mjs:\d+:\d+/g)??'Local account test failed');
  process.exit(1);
}
assert.ok(/^# pass 1$/m.test(result.stdout)&&/^# skipped 0$/m.test(result.stdout),'Local account lifecycle must execute');
console.log('PASS local email lifecycle. No hosted account, mail or production verification.');
