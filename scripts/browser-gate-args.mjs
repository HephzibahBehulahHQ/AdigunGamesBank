import {readdirSync} from 'node:fs';
import path from 'node:path';
export function browserGateArgs(root,mode,extra=[]) {
  if(!['contracts','gameplay'].includes(mode))throw new Error('Select contracts or gameplay');
  const shards=extra.filter(value=>value.startsWith('--shard='));
  if(extra.some(value=>value!=='--list'&&!['--shard=1/2','--shard=2/2'].includes(value))||shards.length>1||(mode!=='gameplay'&&shards.length))throw new Error('Only --list and one of the two gameplay shards are supported.');
  const specs=readdirSync(path.join(root,'tests/browser'))
    .filter(name=>name.endsWith('.spec.js')&&name!=='accessibility.spec.js'&&(mode==='contracts'||name!=='arena-contract.spec.js'))
    .sort().map(name=>`tests/browser/${name}`);
  if(!specs.length)throw new Error('No game browser suites were discovered');
  const selector=mode==='contracts'?['--grep','TEST-ONLY gateway|keeps visible keyboard']:['--grep-invert','keeps visible keyboard'];
  return ['test','--config=playwright.config.js',...specs,...selector,...(shards.length?['--fully-parallel']:[]),...extra];
}
