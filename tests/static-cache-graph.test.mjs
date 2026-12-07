import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fingerprintStaticReferences } from '../scripts/fingerprint-static.mjs';

test('served HTML and transitive local imports receive a deterministic new graph URL when a leaf changes', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'games-static-cache-'));
  async function build(name, leaf) {
    const folder = path.join(root, name); await mkdir(path.join(folder, 'nested'), { recursive: true });
    const files = {
      'index.html': '<link href="style.css?theme=night#theme" rel="stylesheet"><script src="entry.mjs" type="module"></script><a href="#studio">Studio</a><a href="https://example.com/help">Help</a>',
      'style.css': 'body{background:url(logo.svg#symbol)}', 'logo.svg': '<svg/>',
      'entry.mjs': "import {value} from './nested/module.mjs';fetch('/data.json');fetch('/api/account');new URL('./logo.svg', import.meta.url);",
      'nested/module.mjs': "export {value} from '../leaf.mjs';", 'leaf.mjs': `export const value=${leaf};`, 'data.json': '{}',
    };
    for (const [file, text] of Object.entries(files)) await writeFile(path.join(folder, file), text);
    const graph = await fingerprintStaticReferences(folder);
    return {folder, graph, html: await readFile(path.join(folder, 'index.html'), 'utf8')};
  }
  try {
    const first = await build('first', 1), same = await build('same', 1), next = await build('next', 2);
    assert.equal(first.graph.version, same.graph.version); assert.equal(first.html, same.html);
    assert.notEqual(first.graph.version, next.graph.version);
    for (const build of [first, next]) {
      const version = build.graph.version;
      assert.match(build.html, new RegExp(`entry\\.mjs\\?v=${version}`));
      assert.match(build.html, new RegExp(`style\\.css\\?theme=night&v=${version}#theme`));
      assert.ok(build.html.includes('href="#studio"')); assert.ok(build.html.includes('https://example.com/help'));
      const entry = await readFile(path.join(build.folder, 'entry.mjs'), 'utf8');
      assert.ok(entry.includes(`./nested/module.mjs?v=${version}`));
      assert.ok(entry.includes(`/data.json?v=${version}`)); assert.ok(entry.includes("fetch('/api/account')"));
      assert.ok((await readFile(path.join(build.folder, 'nested/module.mjs'), 'utf8')).includes(`../leaf.mjs?v=${version}`));
      assert.ok((await readFile(path.join(build.folder, 'style.css'), 'utf8')).includes(`logo.svg?v=${version}#symbol`));
    }
  } finally { await rm(root, {recursive:true,force:true}); }
});
