import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {browserGateArgs} from './browser-gate-args.mjs';
const root=path.resolve(import.meta.dirname,'..');
const result=spawnSync(process.execPath,[path.join(root,'node_modules/@playwright/test/cli.js'),...browserGateArgs(root,process.argv[2],process.argv.slice(3))],{cwd:root,stdio:'inherit'});
if(result.error)throw result.error;
process.exitCode=result.status??1;
