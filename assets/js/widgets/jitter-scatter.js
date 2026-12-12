(() => {
  'use strict';

  const root = document.getElementById('jitter-widget');
  if (!root) return;

  const RELEASES = 36;
  const lane = document.getElementById('jitter-lane');
  const loadInput = document.getElementById('jitter-load');
  const loadLabel = document.getElementById('jitter-load-value');
  const statsEl = document.getElementById('jitter-stats');

  let mode = 'rtos';
  let load = 30;

  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function samples() {
    const rand = mulberry32(0x51ed270b ^ (mode === 'rtos' ? 11 : 29) ^ (load * 131));
    return Array.from({ length: RELEASES }, () => {
      if (mode === 'rtos') return 0.008 + rand() * 0.035 + (load / 100) * 0.03;
      const scale = 0.25 + (load / 100) * 7.5;
      let value = -Math.log(1 - rand()) * scale;
      if (rand() < 0.05 + load / 500) value += scale * (1.5 + rand() * 2);
      return value;
    });
  }

  function render() {
    const data = samples();
    const min = Math.min(...data);
    const max = Math.max(...data);
    const avg = data.reduce((a, b) => a + b, 0) / data.length;

    statsEl.textContent = `min ${min.toFixed(2)} · avg ${avg.toFixed(2)} · max ${max.toFixed(2)} ms`;

    lane.innerHTML = data.map((lateness, i) => {
      const expected = ((i + 0.5) / RELEASES) * 100;
      const actual = Math.min(expected + lateness, 99.5);
      const tone = lateness > 5 ? 'bg-light-error' : lateness > 0.5 ? 'bg-light-secondary' : 'bg-light-primary';
      return `<div class="absolute inset-y-0 border-l border-light-outline-variant opacity-30" style="left:${expected}%"></div>
        <div class="absolute top-1/2 h-0.5 -translate-y-1/2 ${tone} opacity-60" style="left:${expected}%;width:${Math.max(actual - expected, 0.15)}%"></div>
        <div class="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${tone} ring-2 ring-light-surface-container-lowest" style="left:${actual}%" title="Release ${i + 1}: +${lateness.toFixed(2)} ms"></div>`;
    }).join('');
  }

  function setMode(next) {
    mode = next;
    root.querySelectorAll('[data-jitter-mode]').forEach((button) => {
      const active = button.dataset.jitterMode === mode;
      button.setAttribute('aria-selected', String(active));
      button.className = active
        ? 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change'
        : 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
    });
    render();
  }

  root.querySelectorAll('[data-jitter-mode]').forEach((button) => {
    button.addEventListener('click', () => setMode(button.dataset.jitterMode));
  });

  loadInput.addEventListener('input', () => {
    load = Number(loadInput.value);
    loadLabel.textContent = `${load}%`;
    render();
  });

  render();
})();
