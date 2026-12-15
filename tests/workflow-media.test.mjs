import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

test('published workflow films have matching local assets, content hashes and native game destinations', async () => {
  const manifest = JSON.parse(await readFile(new URL('../assets/films/manifest.json', import.meta.url)));
  assert.equal(manifest.division, 'Trading');
  assert.equal(manifest.films.length, 2);
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const film of manifest.films) {
    assert.match(film.launch, /^#studio\?game=game(?:3|20)$/);
    assert.ok(film.durationSeconds > 20);
    const video = await readFile(new URL('../' + film.video, import.meta.url));
    const hash = createHash('sha256').update(video).digest('hex');
    assert.equal(hash, film.sha256);
    assert.ok(film.video.includes(hash.slice(0, 12)));
    for (const asset of [film.video, film.poster, film.captions]) {
      assert.ok(html.includes(asset), 'actual HTML must reference ' + asset);
      assert.ok((await readFile(new URL('../' + asset, import.meta.url))).length > 0);
    }
    const captions = await readFile(new URL('../' + film.captions, import.meta.url), 'utf8');
    assert.ok(captions.startsWith('WEBVTT\n'));
    for (const match of captions.matchAll(/(\d\d):(\d\d):(\d\d)\.(\d{3}) --> (\d\d):(\d\d):(\d\d)\.(\d{3})/g)) {
      const seconds = i => +match[i] * 3600 + +match[i+1] * 60 + +match[i+2] + +match[i+3] / 1000;
      assert.ok(seconds(1) < seconds(5));
      assert.ok(seconds(5) <= film.durationSeconds + .001);
    }
  }
});
