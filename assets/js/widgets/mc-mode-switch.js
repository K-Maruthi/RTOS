(() => {
  'use strict';

  const root = document.getElementById('mc-mode-switch');
  if (!root) return;

  const TASKS = [
    { name: 'H1', crit: 'HI', T: 10, C: 2, base: 0.20 },
    { name: 'H2', crit: 'HI', T: 20, C: 3, base: 0.15 },
    { name: 'L1', crit: 'LO', T: 20, C: 4, base: 0.20 },
    { name: 'L2', crit: 'LO', T: 40, C: 6, base: 0.15 }
  ];

  let overrun = false;

  const tasksEl = document.getElementById('mc-tasks');
  const modeEl = document.getElementById('mc-mode');
  const metricsEl = document.getElementById('mc-metrics');
  const noteEl = document.getElementById('mc-note');
  const overrunBtn = document.getElementById('mc-overrun');

  function render() {
    const mode = overrun ? 'HI' : 'LO';

    tasksEl.innerHTML = TASKS.map((task) => {
      const suspended = mode === 'HI' && task.crit === 'LO';
      const util = task.base + (overrun && task.name === 'L1' ? 0.5 : 0);
      const width = Math.min(util * 100, 100);
      return `<div class="flex items-center gap-gutter-sm ${suspended ? 'opacity-50' : ''}">
        <span class="w-20 font-mono text-label-sm ${task.crit === 'HI' ? 'text-light-primary' : 'text-light-on-surface-variant'}">${task.name} · ${task.crit}</span>
        <div class="relative h-6 flex-1 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest">
          <div class="h-full ${task.crit === 'HI' ? 'bg-light-primary' : 'bg-light-secondary'} ${suspended ? 'opacity-40' : ''}" style="width:${width}%" title="${(util * 100).toFixed(0)}% of the CPU"></div>
        </div>
        <span class="w-16 text-right font-mono text-label-sm text-light-on-surface-variant tabular-nums">${suspended ? 'SUSPENDED' : `${(util * 100).toFixed(0)}%`}</span>
      </div>`;
    }).join('');

    const hiUtil = 0.35;
    const loBase = 0.35;
    const loUtil = mode === 'HI' ? 0 : loBase + (overrun ? 0.5 : 0);
    const total = hiUtil + loUtil;

    modeEl.textContent = `MODE: ${mode}`;
    modeEl.className = mode === 'HI'
      ? 'font-mono text-label-sm font-bold text-light-error'
      : 'font-mono text-label-sm font-bold text-light-primary';

    metricsEl.innerHTML = [
      ['HI utilisation', `${(hiUtil * 100).toFixed(0)}%`],
      ['LO utilisation', `${(loUtil * 100).toFixed(0)}%`],
      ['Total', `${(total * 100).toFixed(0)}%`],
      ['Mode switch', overrun ? 'latched' : 'not needed']
    ].map(([key, value], i) => `<div class="flex flex-col rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">${key}</span>
      <span class="font-mono text-mono-md font-bold tabular-nums ${i === 2 && total > 1 ? 'text-light-error' : i === 3 && overrun ? 'text-light-error' : 'text-light-on-surface'}">${value}</span>
    </div>`).join('');

    overrunBtn.setAttribute('aria-pressed', String(overrun));
    overrunBtn.textContent = overrun ? 'Overrun latched - reset to reboot' : 'Inject LO overrun';
    overrunBtn.className = overrun
      ? 'px-gutter-sm py-gutter-xs rounded bg-light-error text-light-on-error font-mono text-label-sm transition-colors duration-state-change'
      : 'px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change';

    noteEl.textContent = overrun
      ? 'LO demand rose above its assumed budget, so total utilisation would exceed 100%. The system switches to HI mode: LO tasks are suspended and the HI deadline guarantee is restored. The switch is latched - real systems reboot or renegotiate, because LO work did not become trustworthy again.'
      : 'In LO mode, HI tasks are provisioned with pessimistic (HI-mode) WCETs so they still meet deadlines even after a switch. LO tasks run opportunistically in the slack.';
  }

  overrunBtn.addEventListener('click', () => {
    overrun = true;
    render();
  });

  document.getElementById('mc-reset').addEventListener('click', () => {
    overrun = false;
    render();
  });

  render();
})();
