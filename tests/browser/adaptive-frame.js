import { expect } from '@playwright/test';

// Observe the transition itself: a static scene can paint during selectOption,
// before the following Escape/focus calls. Buffer resize alone proves no draw.
export async function waitForAdaptiveFrame(canvas, switchToAdaptive) {
  await canvas.evaluate(element => {
    const gl = element.getContext('webgl2');
    if (!gl) throw new Error('Adaptive handoff requires the real WebGL 2 scene.');
    const observation = { gl, original: new Map(), draws: 0 };
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      observation.original.set(name, gl[name]);
      gl[name] = function (...args) {
        if (gl.drawingBufferWidth * gl.drawingBufferHeight < 3840 * 2160) observation.draws++;
        return observation.original.get(name).apply(this, args);
      };
    }
    element.__adaptiveFrameObservation = observation;
  });
  try {
    await switchToAdaptive();
    const frame = await canvas.evaluate(async element => {
      const { gl } = element.__adaptiveFrameObservation;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      gl.finish();
      return { draws: element.__adaptiveFrameObservation.draws, width: gl.drawingBufferWidth, height: gl.drawingBufferHeight, error: gl.getError() };
    });
    expect(frame.draws, 'the application must draw a genuine adaptive scene frame').toBeGreaterThan(0);
    expect(frame.width).toBeGreaterThan(0);
    expect(frame.height).toBeGreaterThan(0);
    expect(frame.width * frame.height, 'the 4K capture must be retired before the real-time input check').toBeLessThan(3840 * 2160);
    expect(frame.error).toBe(0);
  } finally {
    await canvas.evaluate(element => {
      const observation = element.__adaptiveFrameObservation;
      for (const [name, method] of observation.original) observation.gl[name] = method;
      delete element.__adaptiveFrameObservation;
    });
  }
}
