import { cp, mkdir, readFile, readdir, writeFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fingerprintStaticReferences } from './fingerprint-static.mjs';
const root = path.resolve(import.meta.dirname, '..'), output = path.join(root, 'dist');
// Preserve the directory inode: the managed preview serves this directory continuously.
await mkdir(output, { recursive: true });
// Remove obsolete output while keeping the directory used by the preview server.
for (const name of await readdir(output)) await rm(path.join(output, name), { recursive: true, force: true });
const files = ['index.html', 'style.css', 'script.js', 'CNAME', '.nojekyll'];
const folders = ['.well-known', 'assets', 'shared', 'vendor', 'data', ...(await readdir(root)).filter(name => /^game\d+$/.test(name))];
for (const name of [...files, ...folders]) {
  try { await cp(path.join(root, name), path.join(output, name), { recursive: true }); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}
for (const asset of ["product-bot-ui.mjs", "product-bot-ui.css", "product-bot-actions.mjs"]) {
  await cp(path.join(root, "cloudflare", asset), path.join(output, asset));
}
async function attachBot(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await attachBot(target);
    } else if (entry.name.endsWith(".html")) {
      const html = await readFile(target, "utf8");
      if (!/<\/head>/i.test(html) || !/<\/body>/i.test(html)) {
        throw new Error("Missing HTML boundary for Adigun BOT: " + target);
      }
      await writeFile(target, html
        .replace(/<\/head>/i, '<link rel="stylesheet" href="/product-bot-ui.css"></head>')
        .replace(/<\/body>/i, '<script type="module" src="/product-bot-ui.mjs"></script></body>'));
    }
  }
}
await attachBot(output);
if (process.env.GAMESBANK_ACCOUNT_PREVIEW === 'true') {
  for (const asset of ['product-account-ui.mjs', 'product-account-ui.css', 'private-native-bootstrap.mjs']) {
    await cp(path.join(root, 'cloudflare', asset), path.join(output, asset));
  }
  async function attachAccountInterface(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const target = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await attachAccountInterface(target);
      } else if (entry.name.endsWith('.html')) {
        const html = await readFile(target, 'utf8');
        if (!/<\/head>/i.test(html) || !/<\/body>/i.test(html)) {
          throw new Error('Missing HTML boundary for account controls: ' + target);
        }
        let nativeHtml=html;
        if (/^game(?:[1-9]|1\d|2[0-4]|26)\//.test(path.relative(output,target))) {
          nativeHtml=nativeHtml.replace(/<script\b([^>]*?)src=["']([^"']+)["']([^>]*)><\/script>/gi,(tag,before,src,after)=>{
            if(src.startsWith('/product-'))return tag;
            const type=/type=["']module["']/.test(before+after)?'module':'classic';
            return '<script type="application/x-gamesbank-native" data-gamesbank-native-type="'+type+'" data-gamesbank-native-src="'+src+'"></script>';
          });
        }
        await writeFile(target, nativeHtml
          .replace(/<\/head>/i, '<script type="module" src="/private-native-bootstrap.mjs"></script><link rel="stylesheet" href="/product-account-ui.css"></head>')
          .replace(/<\/body>/i, '<script type="module" src="/product-account-ui.mjs"></script></body>'));
      }
    }
  }
  await attachAccountInterface(output);
}
const { version: assetVersion } = await fingerprintStaticReferences(output);
const hashes = {};
async function fingerprint(directory, prefix = '') {
  for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const relative = prefix + entry.name;
    if (relative === 'build-evidence.json' || relative.startsWith('qa-')) continue;
    if (entry.isDirectory()) await fingerprint(path.join(directory, entry.name), `${relative}/`);
    else hashes[relative] = createHash('sha256').update(await readFile(path.join(directory, entry.name))).digest('hex');
  }
}
await fingerprint(output);
const fingerprintSha256 = createHash('sha256').update(JSON.stringify(hashes)).digest('hex');
const baseCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const modified = execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).trim().length > 0;
await writeFile(path.join(output, 'build-evidence.json'), JSON.stringify({ baseCommit, modified, fingerprintSha256, assetVersion, files: hashes }, null, 2));
console.log(`Static build: ${Object.keys(hashes).length} files; SHA256 ${fingerprintSha256}; base ${baseCommit}${modified ? ' + working changes' : ''}`);
