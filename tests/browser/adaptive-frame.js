import { expect } from '@playwright/test';

// A resized buffer is not evidence that the scene has painted at that size.
// Observe real WebGL draw calls over the app's next frames, then finish the
// submitted GPU work before measuring input responsiveness after a 4K capture.
export async function waitForAdaptiveFrame(canvas) {
  const frame = await canvas.evaluate(async element => {
    const gl = element.getContext('webgl2');
    if (!gl) throw new Error('Adaptive handoff requires the real WebGL 2 scene.');
    const methods = ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced'];
    const original = new Map();
    let draws = 0;
    try {
      for (const name of methods) {
        original.set(name, gl[name]);
        gl[name] = function (...args) { draws++; return original.get(name).apply(this, args); };
      }
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      gl.finish();
      return { draws, width: gl.drawingBufferWidth, height: gl.drawingBufferHeight, error: gl.getError() };
    } finally {
      for (const [name, method] of original) gl[name] = method;
    }
  });
  expect(frame.draws, 'the application must draw a genuine adaptive scene frame').toBeGreaterThan(0);
  expect(frame.width).toBeGreaterThan(0);
  expect(frame.height).toBeGreaterThan(0);
  expect(frame.width * frame.height, 'the 4K capture must be retired before the real-time input check').toBeLessThan(3840 * 2160);
  expect(frame.error).toBe(0);
}
