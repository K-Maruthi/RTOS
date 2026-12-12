(() => {
  'use strict';

  const root = document.getElementById('tickless-power');
  if (!root) return;

  const WORK_MS = 10;
  const TICK_COST = 1;
  const WAKE_COST = 25;
  const SLEEP_ENTRY_COST = 190;
  const SECONDS_PER_YEAR = 31536000;
  const CAPACITY = 0.35 * 2025 * (SECONDS_PER_YEAR / 2); // calibrated: default = 4.2 months

  const chart = document.getElementById('tickless-chart');
  const periodInput = document.getElementById('tickless-period');
  const thresholdInput = document.getElementById('tickless-threshold');
  const periodLabel = document.getElementById('tickless-period-label');
  const thresholdLabel = document.getElementById('tickless-threshold-label');
  const batteryEl = document.getElementById('tickless-battery');
  const ledgerEl = document.getElementById('tickless-ledger');

  let mode = 'on';
  let period = Number(periodInput.value);
  let threshold = Number(thresholdInput.value);

  function trace() {
    const bins = new Array(320).fill(0);
    const msPerBin = 2000 / 320;
    let tickWakes = 0;

    for (let t = 0; t < 2000; t++) {
      const bin = Math.floor(t / msPerBin);
      const phase = t % period;
      const working = phase < WORK_MS;
      const idleTicks = Math.max(0, period - WORK_MS);
      const suppress = mode === 'on' && idleTicks > threshold;
      let energy = 0;

      if (mode === 'off' || !suppress) {
        energy += TICK_COST;
        tickWakes++;
      } else if (working) {
        energy += TICK_COST;
        tickWakes++;
      } else if (phase === WORK_MS) {
        energy += SLEEP_ENTRY_COST; // pay entry once per suppressed idle period
      }

      if (phase === 0) energy += WAKE_COST; // the real sensor wake
      bins[bin] += energy;
    }

    return { bins, tickWakes };
  }

  function batteryLabel(years) {
    if (years >= 1) return `${years.toFixed(1)} years`;
    const months = years * 12;
    if (months >= 1) return `${months.toFixed(1)} months`;
    return `${Math.max(1, Math.round(months * 30))} days`;
  }

  function render() {
    const on = trace();
    const off = (() => {
      const previous = mode;
      mode = 'off';
      const result = trace();
      mode = previous;
      return result;
    })();

    const energy = on.bins.reduce((a, b) => a + b, 0);
    const years = CAPACITY / (energy * (SECONDS_PER_YEAR / 2));

    batteryEl.textContent = `Battery: ${batteryLabel(years)}`;
    batteryEl.className = years >= 1
      ? 'font-mono text-label-sm font-bold text-success tabular-nums'
      : 'font-mono text-label-sm font-bold text-light-primary tabular-nums';
    ledgerEl.textContent = `tick wakes eliminated: ${(off.tickWakes - on.tickWakes).toLocaleString('en-US')}`;

    const max = Math.max(...on.bins, 1);
    const barWidth = 320 / on.bins.length;
    chart.innerHTML =
      `<line x1="0" y1="118" x2="320" y2="118" class="text-light-outline-variant" stroke="currentColor" stroke-width="1"></line>` +
      on.bins.map((value, i) => {
        const height = (value / max) * 108;
        if (value <= 0) return '';
        const tone = value > max * 0.45 ? 'fill-light-secondary' : 'fill-light-primary';
        return `<rect x="${(i * barWidth).toFixed(2)}" y="${(118 - height).toFixed(2)}" width="${Math.max(barWidth - 0.2, 0.4).toFixed(2)}" height="${height.toFixed(2)}" class="${tone}"></rect>`;
      }).join('');
  }

  root.querySelectorAll('[data-tickless-mode]').forEach((button) => {
    button.addEventListener('click', () => {
      mode = button.dataset.ticklessMode;
      root.querySelectorAll('[data-tickless-mode]').forEach((other) => {
        const active = other.dataset.ticklessMode === mode;
        other.setAttribute('aria-selected', String(active));
        other.className = active
          ? 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change'
          : 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
      });
      render();
    });
  });

  periodInput.addEventListener('input', () => {
    period = Number(periodInput.value);
    periodLabel.textContent = `${period} ms`;
    render();
  });

  thresholdInput.addEventListener('input', () => {
    threshold = Number(thresholdInput.value);
    thresholdLabel.textContent = `${threshold} ticks`;
    render();
  });

  render();
})();
