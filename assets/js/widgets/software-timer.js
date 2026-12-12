(() => {
  'use strict';

  const root = document.getElementById('timer-playground');
  if (!root) return;

  const WINDOW_MS = 2000;
  const CALLBACK_MS = 20;
  const HOG_END = 800;
  const EXPIRIES = [
    { t: 500, timer: 'A' },
    { t: 700, timer: 'B' },
    { t: 1000, timer: 'A' },
    { t: 1400, timer: 'B' },
    { t: 1500, timer: 'A' },
    { t: 2000, timer: 'A' }
  ];

  let hog = false;
  let daemonHigh = true;

  const lanesEl = document.getElementById('timer-lanes');
  const metricsEl = document.getElementById('timer-metrics');
  const noteEl = document.getElementById('timer-note');
  const delayBadge = document.getElementById('timer-delay-badge');
  const hogBtn = document.getElementById('timer-hog');
  const daemonBtn = document.getElementById('timer-daemon');

  const pct = (ms) => (ms / WINDOW_MS) * 100;

  function executions() {
    let cursor = 0;
    return EXPIRIES.map((expiry) => {
      let start = expiry.t;
      if (!daemonHigh && hog) start = Math.max(start, HOG_END);
      start = Math.max(start, cursor);
      cursor = start + CALLBACK_MS;
      return { ...expiry, start, delay: start - expiry.t };
    });
  }

  function render() {
    const runs = executions();
    const maxDelay = Math.max(...runs.map((run) => run.delay));
    const late = runs.filter((run) => run.delay > 0).length;

    const laneRow = (name, inner) => `<div class="grid grid-cols-[100px_1fr] items-center gap-gutter-sm">
      <span class="truncate font-mono text-label-sm text-light-on-surface">${name}</span>
      <div class="relative h-7 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest">${inner}</div>
    </div>`;

    lanesEl.innerHTML = [
      laneRow('Expiries', EXPIRIES.map((expiry) => `<div class="absolute top-0 bottom-0 w-0.5 bg-light-secondary" style="left:${pct(expiry.t)}%" title="Timer ${expiry.timer} expires at ${expiry.t} ms"></div>`).join('')),
      laneRow('Daemon', runs.map((run) => `<div class="absolute top-1 bottom-1 rounded-sm border font-mono text-label-sm flex items-center justify-center overflow-hidden ${run.delay > 0 ? 'border-light-error bg-light-error text-light-on-error' : 'border-light-primary bg-light-primary text-light-on-primary'}" style="left:${pct(run.start)}%;width:${pct(CALLBACK_MS)}%" title="Callback for timer ${run.timer} at ${run.start} ms (${run.delay} ms late)"><span class="truncate px-1">${run.timer}</span></div>`).join('')),
      laneRow('CPU hog', hog ? `<div class="absolute top-1 bottom-1 rounded-sm border border-light-outline-variant bg-light-surface-container-high font-mono text-label-sm text-light-on-surface-variant flex items-center justify-center" style="left:0%;width:${pct(HOG_END)}%">busy task runs (higher priority than daemon)</div>` : '<span class="absolute inset-0 flex items-center justify-center font-mono text-label-sm text-light-on-surface-variant">no hog running</span>')
    ].join('');

    delayBadge.textContent = `max callback delay: ${maxDelay} ms`;
    delayBadge.className = maxDelay > 0
      ? 'font-mono text-label-sm font-bold text-light-error tabular-nums'
      : 'font-mono text-label-sm font-bold text-light-primary tabular-nums';

    metricsEl.innerHTML = [
      ['Max delay', `${maxDelay} ms`],
      ['Late callbacks', `${late} / ${runs.length}`],
      ['Callbacks run', String(runs.length)],
      ['Daemon priority', daemonHigh ? 'HIGH' : 'LOW']
    ].map(([key, value], i) => `<div class="flex flex-col rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">${key}</span>
      <span class="font-mono text-mono-md font-bold tabular-nums ${i === 0 && maxDelay > 0 ? 'text-light-error' : 'text-light-on-surface'}">${value}</span>
    </div>`).join('');

    noteEl.textContent = hog && !daemonHigh
      ? 'The daemon is a task like any other: while a higher-priority hog runs, every timer callback waits. Timers do not run when they expire - they run when the daemon runs.'
      : 'The daemon runs promptly at each expiry. Timer precision is bounded by daemon priority and by every other callback ahead of yours.';

    hogBtn.setAttribute('aria-pressed', String(hog));
    hogBtn.textContent = hog ? 'CPU hog ON' : 'CPU hog OFF';
    hogBtn.className = hog
      ? 'px-gutter-sm py-gutter-xs rounded bg-light-error text-light-on-error font-mono text-label-sm transition-colors duration-state-change'
      : 'px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change';

    daemonBtn.setAttribute('aria-pressed', String(!daemonHigh));
    daemonBtn.textContent = `Daemon priority: ${daemonHigh ? 'HIGH' : 'LOW'}`;
    daemonBtn.className = daemonHigh
      ? 'px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change'
      : 'px-gutter-sm py-gutter-xs rounded bg-light-secondary text-light-on-secondary font-mono text-label-sm transition-colors duration-state-change';
  }

  hogBtn.addEventListener('click', () => {
    hog = !hog;
    render();
  });

  daemonBtn.addEventListener('click', () => {
    daemonHigh = !daemonHigh;
    render();
  });

  render();
})();
