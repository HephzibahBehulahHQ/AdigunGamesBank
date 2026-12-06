import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {browserGateArgs} from './browser-gate-args.mjs';
const root=path.resolve(import.meta.dirname,'..');
function inventory(shard){
  const args=browserGateArgs(root,'gameplay',['--list',...(shard?[`--shard=${shard}/2`]:[])]);
  const run=spawnSync(process.execPath,[path.join(root,'node_modules/@playwright/test/cli.js'),...args,'--reporter=json'],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
  if(run.status!==0)throw Error('Playwright inventory failed: '+run.stderr);
  const report=JSON.parse(run.stdout);assert.equal(report.errors?.length||0,0,'test discovery must succeed');
  const ids=[];function collect(suite){for(const spec of suite.specs||[])for(const test of spec.tests||[])ids.push(`${spec.file}:${spec.line} ${spec.title} [${test.projectName||''}]`);for(const nested of suite.suites||[])collect(nested);}
  for(const suite of report.suites||[])collect(suite);
  assert.equal(new Set(ids).size,ids.length,'test identities must be unique');return ids.sort();
}
const all=inventory(),first=inventory(1),second=inventory(2);assert.ok(all.length&&first.length&&second.length,'all inventories must be nonempty');
assert.deepEqual([...first,...second].sort(),all,'the shards must cover every original gameplay test exactly once');
assert.ok(Math.abs(first.length-second.length)<=1,'the independent test inventories must be balanced');
const output={total:all.length,counts:[first.length,second.length],all,shards:{'1/2':first,'2/2':second}};
mkdirSync(path.join(root,'test-results'),{recursive:true});writeFileSync(path.join(root,'test-results/browser-shard-inventory.json'),JSON.stringify(output,null,2)+'\n');
console.log(`Gameplay inventory: ${all.length} tests, complete disjoint shards ${first.length} + ${second.length}.`);
