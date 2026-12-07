import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

// A fresh public build is versioned as one dependency graph. This also covers
// injected account/bot entry points and their relative imports without a CDN,
// shared manifest or runtime request to another product.
export async function fingerprintStaticReferences(directory) {
  const root = path.resolve(directory), files = new Map();
  async function visit(folder, prefix = '') {
    for (const entry of (await readdir(folder, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      const relative = prefix + entry.name;
      if (relative === 'build-evidence.json') continue;
      if (entry.isDirectory()) await visit(path.join(folder, entry.name), relative + '/');
      else files.set(relative, await readFile(path.join(folder, entry.name)));
    }
  }
  await visit(root);
  const digest = createHash('sha256');
  for (const [name, content] of files) digest.update(name + '\0').update(content).update('\0');
  const version = digest.digest('hex').slice(0, 20);
  const references = [];
  function reference(from, value) {
    if (!value || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(value) || /[\s${}]/.test(value)) return value;
    const [withoutFragment, fragment] = value.split('#');
    const question = withoutFragment.indexOf('?');
    const pathname = question < 0 ? withoutFragment : withoutFragment.slice(0, question);
    let decoded;
    try { decoded = decodeURIComponent(pathname); } catch { return value; }
    const target = path.posix.normalize(decoded.startsWith('/') ? decoded.slice(1) : path.posix.join(path.posix.dirname(from), decoded));
    if (target.startsWith('../') || !files.has(target) || /\.html$/i.test(target)) return value;
    const query = new URLSearchParams(question < 0 ? '' : withoutFragment.slice(question + 1));
    query.set('v', version);
    references.push({ from, target });
    return pathname + '?' + query.toString() + (fragment === undefined ? '' : '#' + fragment);
  }
  for (const [name, content] of files) {
    if (!/\.(?:html|css|js|mjs)$/i.test(name)) continue;
    let source = content.toString('utf8');
    const html = /\.html$/i.test(name), css = /\.css$/i.test(name);
    if (html) source = source.replace(/\b(src|href|poster)\s*=\s*(["'])(.*?)\2/gi, (whole, attribute, quote, value) => `${attribute}=${quote}${reference(name, value)}${quote}`);
    if (css || html) source = source.replace(/url\(\s*(["']?)([^"')\s]+)\1\s*\)/gi, (whole, quote, value) => `url(${quote}${reference(name, value)}${quote})`);
    if (!css) {
      source = source.replace(/\b(from\s*|import\s*\(\s*|import\s*|new\s+URL\s*\(\s*|fetch\s*\(\s*)(["'])([^"'\n]+)\2/g, (whole, prefix, quote, value) => prefix + quote + reference(name, value) + quote);
    }
    if (source !== content.toString('utf8')) await writeFile(path.join(root, name), source);
  }
  return { version, references };
}
