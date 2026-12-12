(() => {
  'use strict';

  const root = document.getElementById('wcet-bench');
  if (!root) return;

  const chart = document.getElementById('wcet-histogram');
  const readout = document.getElementById('wcet-readout');
  const statsEl = document.getElementById('wcet-stats');
  const noteEl = document.getElementById('wcet-note');
  const worstBtn = document.getElementById('wcet-worst');
  const coldBtn = document.getElementById('wcet-cold');

  const BINS = 45;
  const BIN_WIDTH = 10; // µs
  let seed = 1;
  let worst = false;
  let cold = false;
  let samples = [];

  function mulberry32(value) {
    return function () {
      value |= 0;
      value = (value + 0x6d2b79f5) | 0;
      let t = Math.imul(value ^ (value >>> 15), 1 | value);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generate() {
    const rand = mulberry32(0x51ed + seed * 977);
    samples = [];
    for (let i = 0; i < 10000; i++) {
      let value = 120 + (rand() + rand() + rand() - 1.5) * 20;
      if (rand() < 0.02) value += rand() * 45;
      samples.push(Math.max(60, Math.round(value)));
    }
    if (worst) for (let i = 0; i < 140; i++) samples.push(340);
    if (cold) for (let i = 0; i < 90; i++) samples.push(worst ? 410 : 250);
  }

  function render() {
    const max = Math.max(...samples);
    const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
    const sorted = [...samples].sort((a, b) => a - b);
    const p99 = sorted[Math.floor(sorted.length * 0.99)];

    readout.textContent = `max ${max} µs`;

    const bins = new Array(BINS).fill(0);
    samples.forEach((value) => {
      const index = Math.min(BINS - 1, Math.floor(value / BIN_WIDTH));
      bins[index] += 1;
    });
    const peak = Math.max(...bins, 1);
    const barWidth = 320 / BINS;

    chart.innerHTML =
      `<line x1="0" y1="118" x2="320" y2="118" class="text-light-outline-variant" stroke="currentColor" stroke-width="1"></line>` +
      bins.map((count, i) => {
        if (!count) return '';
        const height = (count / peak) * 106;
        const center = i * BIN_WIDTH;
        const tone = center >= 400 ? 'fill-light-error' : center >= 300 ? 'fill-light-secondary' : 'fill-light-primary';
        return `<rect x="${(i * barWidth).toFixed(2)}" y="${(118 - height).toFixed(2)}" width="${Math.max(barWidth - 0.6, 0.6).toFixed(2)}" height="${height.toFixed(2)}" class="${tone}"></rect>`;
      }).join('');

    statsEl.innerHTML = [
      ['Mean', `${Math.round(mean)} µs`],
      ['p99', `${p99} µs`],
      ['Max (observed)', `${max} µs`]
    ].map(([key, value], i) => `<div class="flex flex-col rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">${key}</span>
      <span class="font-mono text-mono-md font-bold tabular-nums ${i === 2 ? 'text-light-primary' : 'text-light-on-surface'}">${value}</span>
    </div>`).join('');

    if (worst && cold) {
      noteEl.textContent = `Worst input + cold cache = ${max} µs. Apply a 25% safety factor before schedulability analysis: ${Math.ceil(max * 1.25)} µs.`;
    } else if (worst) {
      noteEl.textContent = 'The pathological input (max length, all options, CRC retry) costs 340 µs - nearly double the random maximum. The worst case is a place you have to go looking for.';
    } else if (cold) {
      noteEl.textContent = 'Cold cache adds ~70 µs on top of the worst execution. The true worst case combines the worst input with a cold cache.';
    } else {
      noteEl.textContent = '10,000 random invocations. The tail is thin - and the maximum is only the worst case you happened to see. Construct the worst input before trusting it.';
    }

    [[worstBtn, worst], [coldBtn, cold]].forEach(([button, active]) => {
      button.setAttribute('aria-pressed', String(active));
      button.className = active
        ? 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change'
        : 'px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change';
    });
  }

  document.getElementById('wcet-run').addEventListener('click', () => {
    seed += 1;
    generate();
    render();
  });

  worstBtn.addEventListener('click', () => {
    worst = !worst;
    generate();
    render();
  });

  coldBtn.addEventListener('click', () => {
    cold = !cold;
    generate();
    render();
  });

  generate();
  render();
})();
