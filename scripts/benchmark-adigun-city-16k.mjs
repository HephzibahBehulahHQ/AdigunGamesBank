import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium } from 'playwright';

const legs = Number(process.argv[2] ?? 12);
assert.ok(Number.isInteger(legs) && legs >= 1 && legs <= 100, 'Pass a leg count from 1 through 100');
const lighting = process.argv[3] ?? 'Dusk';
assert.ok(['Daylight', 'Dusk'].includes(lighting), 'Pass Daylight or Dusk as the lighting mode');
const backend = process.argv[4] ?? 'd3d11';
assert.ok(['d3d11', 'vulkan'].includes(backend), 'Pass d3d11 or vulkan as the ANGLE backend');
const tracePath = process.argv[5];
const resolution = process.argv[6] ?? '16k';
assert.ok(['4k', '16k'].includes(resolution), 'Pass 4k or 16k as the render mode');
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json' };
const root = new URL('../', import.meta.url);
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname.replace(/\/$/, '/index.html');
  const match = /^\/(game26|shared|vendor\/three)\/[\w.-]+\.(js|html|css|json)$/.exec(path);
  if (!match) return response.writeHead(404).end();
  try {
    const content = await readFile(new URL(path.slice(1), root));
    response.writeHead(200, { 'Content-Type': mime[match[2]] }).end(content);
  } catch {
    response.writeHead(404).end();
  }
});

function summarize(gaps) {
  const sorted = gaps.toSorted((a, b) => a - b);
  const percentile = fraction => sorted[Math.ceil(sorted.length * fraction) - 1];
  return { medianMs: percentile(.5), p95Ms: percentile(.95), p99Ms: percentile(.99),
    maxMs: sorted.at(-1), gapsAtLeast250Ms: sorted.filter(gap => gap >= 250).length };
}

server.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: false, args: [`--use-angle=${backend}`] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('adigun-city-roam', JSON.stringify({ x: -66, z: 31, yaw: 0 })));
  await page.goto(`http://127.0.0.1:${server.address().port}/game26/${resolution === '16k' ? '?render=16k' : ''}`);
  const canvas = page.locator('#district[data-renderer="WebGL2"]');
  await canvas.waitFor();
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await page.getByLabel('Lighting').selectOption({ label: lighting });
  if (resolution === '4k') await page.locator('#quality').selectOption('4k');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(2000);
  const hardware = await canvas.evaluate((element, recordTrace) => {
    const gl = element.getContext('webgl2');
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    globalThis.fenceCompletions = [];
    globalThis.animationCallbacks = [];
    globalThis.longTasks = [];
    globalThis.pageStateChanges = [];
    globalThis.webglCalls = [];
    new PerformanceObserver(list => {
      for (const { startTime, duration } of list.getEntries()) {
        globalThis.longTasks.push({ startTime, duration });
      }
    }).observe({ type: 'longtask' });
    for (const type of ['focus', 'blur', 'visibilitychange']) {
      globalThis.addEventListener(type, () => {
        globalThis.pageStateChanges.push({ type, at: performance.now(), hidden: document.hidden });
      }, true);
    }
    function sampleCallback() {
      globalThis.animationCallbacks.push(performance.now());
      if (recordTrace) performance.mark('City animation callback');
      requestAnimationFrame(sampleCallback);
    }
    requestAnimationFrame(sampleCallback);
    const poll = gl.clientWaitSync.bind(gl);
    gl.clientWaitSync = (...args) => {
      const start = performance.now();
      const status = poll(...args);
      const end = performance.now();
      globalThis.webglCalls.push({ method: 'clientWaitSync', start, end, status });
      if (status === gl.CONDITION_SATISFIED || status === gl.ALREADY_SIGNALED) {
        globalThis.fenceCompletions.push(end);
        if (recordTrace) performance.mark('City fence completion', { startTime: end });
      }
      return status;
    };
    for (const method of ['fenceSync', 'flush']) {
      const call = gl[method].bind(gl);
      gl[method] = (...args) => {
        const start = performance.now();
        const result = call(...args);
        globalThis.webglCalls.push({ method, start, end: performance.now() });
        return result;
      };
    }
    return { buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      renderer: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL), fenceTimeoutStatus: gl.TIMEOUT_EXPIRED };
  }, Boolean(tracePath));
  assert.deepEqual(hardware.buffer, resolution === '16k' ? [15360, 8640] : [3840, 2160]);
  assert.match(hardware.renderer ?? '', backend === 'vulkan' ? /Vulkan/i : /D3D11/i);
  console.log(JSON.stringify({ chrome: browser.version(), legs, lighting, backend,
    sampleKind: resolution === '16k' ? 'fence completions' : 'animation callbacks', ...hardware }));

  const trace = tracePath && await browser.newBrowserCDPSession();
  const traceEvents = [];
  if (trace) {
    trace.on('Tracing.dataCollected', ({ value }) => {
      for (const event of value) traceEvents.push(event);
    });
    await trace.send('Tracing.start', { traceConfig: {
      includedCategories: ['blink.user_timing', 'cc', 'gpu', 'viz', 'disabled-by-default-display.framedisplayed'],
      recordMode: 'recordUntilFull'
    } });
  }

  const allGaps = [];
  const viewSamples = {
    passenger: { gaps: [], seconds: 0, frames: 0 },
    overhead: { gaps: [], seconds: 0, frames: 0 }
  };
  let activeSeconds = 0;
  let completedFrames = 0;
  for (let leg = 0; leg < legs; leg++) {
    const destination = leg % 2 ? 'Depot' : 'South Plaza';
    const overhead = leg % 4 >= 2;
    await page.locator('#interact').click();
    await page.getByRole('button', { name: `Ride to ${destination}`, exact: true }).click();
    await page.getByText(`Shuttle to ${destination}`, { exact: true }).waitFor();
    const view = page.locator('#shuttle-view');
    if (overhead) await view.click();
    assert.equal(await view.getAttribute('aria-pressed'), String(overhead));
    await page.evaluate(label => {
      globalThis.fenceCompletions = [];
      globalThis.animationCallbacks = [];
      globalThis.longTasks = [];
      globalThis.pageStateChanges = [];
      globalThis.webglCalls = [];
      globalThis.measureFrom = performance.now();
      if (label) performance.mark(label);
    }, trace && `City leg ${leg + 1} ${destination} ${overhead ? 'overhead' : 'passenger'}`);
    await page.waitForFunction(name => document.querySelector('#delivery-announcement').textContent === `Arrived at ${name}.`,
      destination, { timeout: 40000 });
    const { samples, callbacks, longTasks, pageStateChanges, webglCalls, seconds } = await page.evaluate(native => ({ samples: native ? globalThis.fenceCompletions : globalThis.animationCallbacks,
      callbacks: globalThis.animationCallbacks,
      longTasks: globalThis.longTasks,
      pageStateChanges: globalThis.pageStateChanges,
      webglCalls: globalThis.webglCalls,
      seconds: (performance.now() - globalThis.measureFrom) / 1000 }), resolution === '16k');
    assert.ok(samples.length > 1, `Only ${samples.length} timing samples on leg ${leg + 1} over ${seconds.toFixed(2)} s`);
    const gaps = samples.slice(1).map((time, index) => time - samples[index]);
    const stalls = gaps.flatMap((gap, index) => {
      if (gap < 250) return [];
      const start = samples[index], end = samples[index + 1];
      const calls = webglCalls.filter(call => call.start >= start && call.end <= end);
      return [{ gapMs: gap,
        callbacks: callbacks.filter(time => time > start && time < end).length,
        submissions: calls.filter(call => call.method === 'fenceSync').length,
        fenceTimeouts: calls.filter(call => call.status === hardware.fenceTimeoutStatus).length,
        slowWebglCalls: calls.filter(call => call.end - call.start >= 10),
        longTasks: longTasks.filter(task => task.startTime < end && task.startTime + task.duration > start),
        pageStateChanges: pageStateChanges.filter(event => event.at > start && event.at < end) }];
    });
    allGaps.push(...gaps);
    const cameraSamples = viewSamples[overhead ? 'overhead' : 'passenger'];
    cameraSamples.gaps.push(...gaps);
    cameraSamples.seconds += seconds;
    cameraSamples.frames += samples.length;
    activeSeconds += seconds;
    completedFrames += samples.length;
    console.log(JSON.stringify({ leg: leg + 1, destination, overhead, seconds, samples: samples.length,
      ...summarize(gaps), stalls }));
  }
  if (trace) {
    const finished = once(trace, 'Tracing.tracingComplete');
    await trace.send('Tracing.end');
    const [{ dataLossOccurred }] = await finished;
    await writeFile(tracePath, JSON.stringify({ traceEvents }));
    assert.ok(!dataLossOccurred, 'Chrome trace buffer overflowed');
  }
  const health = await canvas.evaluate(element => {
    const gl = element.getContext('webgl2');
    return [gl.getError(), gl.isContextLost()];
  });
  assert.deepEqual(health, [0, false]);
  assert.deepEqual(errors, []);
  for (const [view, { gaps, seconds, frames }] of Object.entries(viewSamples)) {
    if (!frames) continue;
    console.log(JSON.stringify({ view, activeSeconds: seconds, samples: frames,
      samplesPerSecond: frames / seconds, ...summarize(gaps) }));
  }
  console.log(JSON.stringify({ activeSeconds, samples: completedFrames, samplesPerSecond: completedFrames / activeSeconds, ...summarize(allGaps) }));
} finally {
  try {
    await browser?.close();
  } finally {
    server.close();
  }
}
