(() => {
  'use strict';

  const root = document.getElementById('autosar-sc');
  if (!root) return;

  const CLASSES = {
    1: {
      timing: false,
      memory: false,
      apps: 'optional / none',
      features: [
        ['Static configuration', true],
        ['Counters, alarms & schedule tables', true],
        ['Execution budget enforcement', false],
        ['Inter-arrival / lock budgets', false],
        ['MPU-isolated OS-Applications', false],
        ['Trusted functions', false],
        ['Per-core timing budgets', false]
      ],
      note: 'SC1 is the classic OSEK-style kernel: preemptive fixed-priority scheduling with no runtime enforcement. Correctness depends entirely on the design analysis being right.'
    },
    2: {
      timing: true,
      memory: false,
      apps: 'none',
      features: [
        ['Static configuration', true],
        ['Counters, alarms & schedule tables', true],
        ['Execution budget enforcement', true],
        ['Inter-arrival / lock budgets', true],
        ['MPU-isolated OS-Applications', false],
        ['Trusted functions', false],
        ['Per-core timing budgets', true]
      ],
      note: 'SC2 adds timing protection: execution budgets, inter-arrival limits and resource lock budgets. A violation invokes ProtectionHook, so the safety case now includes the hook behaviour itself.'
    },
    3: {
      timing: false,
      memory: true,
      apps: '2 or more',
      features: [
        ['Static configuration', true],
        ['Counters, alarms & schedule tables', true],
        ['Execution budget enforcement', false],
        ['Inter-arrival / lock budgets', false],
        ['MPU-isolated OS-Applications', true],
        ['Trusted functions', true],
        ['Per-core timing budgets', false]
      ],
      note: 'SC3 adds memory protection: OS-Applications, MPU regions, private stacks and trusted functions. An unprivileged application can only reach privileged work through the validated system-service gate.'
    },
    4: {
      timing: true,
      memory: true,
      apps: '2 or more',
      features: [
        ['Static configuration', true],
        ['Counters, alarms & schedule tables', true],
        ['Execution budget enforcement', true],
        ['Inter-arrival / lock budgets', true],
        ['MPU-isolated OS-Applications', true],
        ['Trusted functions', true],
        ['Per-core timing budgets', true]
      ],
      note: 'SC4 combines both: memory domains plus enforced timing budgets. It is the configuration used when a spatial fault must not become a temporal fault, or vice versa - at the cost of MPU regions, context-switch work and integration complexity.'
    }
  };

  let selected = 1;

  const timingEl = document.getElementById('sc-timing');
  const memoryEl = document.getElementById('sc-memory');
  const appsEl = document.getElementById('sc-apps');
  const featuresEl = document.getElementById('sc-features');
  const noteEl = document.getElementById('sc-note');

  function render() {
    const data = CLASSES[selected];

    timingEl.textContent = data.timing ? 'enforced' : 'not enforced';
    timingEl.className = `mt-gutter-xs block font-mono text-mono-md font-bold ${data.timing ? 'text-success' : 'text-light-on-surface-variant'}`;

    memoryEl.textContent = data.memory ? 'enforced' : 'not enforced';
    memoryEl.className = `mt-gutter-xs block font-mono text-mono-md font-bold ${data.memory ? 'text-success' : 'text-light-on-surface-variant'}`;

    appsEl.textContent = data.apps;
    appsEl.className = `mt-gutter-xs block font-mono text-mono-md font-bold ${data.memory ? 'text-light-on-surface' : 'text-light-on-surface-variant'}`;

    featuresEl.innerHTML = data.features.map(([label, on]) => `<div class="flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-xs last:border-0 last:pb-0">
      <span>${label}</span>
      <span class="${on ? 'text-success' : 'text-light-on-surface-variant'}">${on ? 'included' : 'not included'}</span>
    </div>`).join('');

    noteEl.textContent = data.note;

    root.querySelectorAll('[data-sc]').forEach((button) => {
      const on = Number(button.dataset.sc) === selected;
      button.setAttribute('aria-pressed', String(on));
      button.className = on
        ? 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm'
        : 'px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary';
    });
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-sc]');
    if (!button) return;
    selected = Number(button.dataset.sc);
    render();
  });

  render();
})();
