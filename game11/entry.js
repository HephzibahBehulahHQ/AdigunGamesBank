await import('./app.js').catch(() => {
  document.getElementById('render-status').textContent = 'The 3D game could not load.';
  document.getElementById('overlay-title').textContent = 'Pitch unavailable';
  document.getElementById('overlay-copy').textContent = 'Reload with WebGL enabled to play the match.';
});
