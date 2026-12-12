(() => {
  'use strict';

  const root = document.getElementById('config-explorer');
  if (!root) return;

  const OPTIONS = [
    { id: 'timers', label: 'Software timers', ram: 400, flash: 1800, effect: 'Creates the daemon task, timer objects and the command queue.' },
    { id: 'mutexes', label: 'Mutexes + inheritance', ram: 40, flash: 900, effect: 'Ownership and priority inheritance for mutex objects.' },
    { id: 'events', label: 'Event groups', ram: 50, flash: 700, effect: '24-bit event flags with wait-any / wait-all.' },
    { id: 'notifications', label: 'Task notifications', ram: 0, flash: 350, effect: 'Zero extra RAM - the mailbox already lives in the TCB.' },
    { id: 'stats', label: 'Run-time stats', ram: 120, flash: 600, effect: 'Per-task CPU counters; needs a fast timer source.' },
    { id: 'stackcheck', label: 'Stack overflow checking', ram: 0, flash: 300, effect: 'Canary / limit checks on every context switch.' }
  ];

  const BASE = { ram: 3200, flash: 8200 };
  const enabled = new Set(['timers', 'mutexes', 'events', 'notifications', 'stackcheck']);

  const togglesEl = document.getElementById('config-toggles');
  const budgetEl = document.getElementById('config-budget');
  const effectsEl = document.getElementById('config-effects');

  function render() {
    togglesEl.innerHTML = OPTIONS.map((option) => {
      const on = enabled.has(option.id);
      return `<button type="button" data-option="${option.id}" aria-pressed="${on}" class="flex items-center justify-between gap-gutter-sm rounded border px-gutter-sm py-gutter-xs text-left transition-colors duration-state-change ${
        on
          ? 'border-light-primary bg-light-surface-variant'
          : 'border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary'
      }">
        <span class="flex items-center gap-gutter-sm font-mono text-label-sm text-light-on-surface">
          <span class="w-10 font-bold ${on ? 'text-light-primary' : 'text-light-on-surface-variant'}">${on ? 'ON' : 'OFF'}</span>
          configUSE_${option.id.toUpperCase()}
        </span>
        <span class="font-mono text-label-sm text-light-on-surface-variant tabular-nums">+${option.ram} B RAM · +${option.flash} B flash</span>
      </button>`;
    }).join('');

    const ram = BASE.ram + OPTIONS.filter((o) => enabled.has(o.id)).reduce((a, o) => a + o.ram, 0);
    const flash = BASE.flash + OPTIONS.filter((o) => enabled.has(o.id)).reduce((a, o) => a + o.flash, 0);

    budgetEl.innerHTML = [['RAM', ram, 4600], ['Flash', flash, 12500]].map(([label, value, max]) => `
      <div class="flex flex-col gap-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
        <div class="flex items-center justify-between font-mono text-label-sm text-light-on-surface-variant"><span>${label}</span><span class="tabular-nums">${value.toLocaleString('en-US')} B</span></div>
        <div class="h-2 overflow-hidden rounded-full bg-light-surface-container-highest"><div class="h-full bg-light-primary transition-all duration-surface-enter" style="width:${Math.min((value / max) * 100, 100)}%"></div></div>
      </div>`).join('');

    const lines = [];
    if (enabled.has('timers')) lines.push('daemon task created · timer command queue · Software Timer Playground available');
    if (enabled.has('mutexes')) lines.push('xSemaphoreCreateMutex() → ownership + priority inheritance enabled');
    if (enabled.has('events')) lines.push('xEventGroupCreate() → Event Flags Playground available');
    if (enabled.has('notifications')) lines.push('ulTaskNotifyTake() → 0 B extra; the fastest signal stays compiled in');
    if (enabled.has('stats')) lines.push('vTaskGetRunTimeStats() → needs portGET_RUN_TIME_COUNTER_VALUE()');
    if (enabled.has('stackcheck')) lines.push('configCHECK_FOR_STACK_OVERFLOW → vApplicationStackOverflowHook() required');
    lines.push(`task list: idle + 2 app${enabled.has('timers') ? ' + daemon' : ''}`);

    effectsEl.innerHTML = lines.map((line) => `<span class="flex items-start gap-gutter-xs"><span class="text-light-primary">→</span><span>${line}</span></span>`).join('');
  }

  togglesEl.addEventListener('click', (event) => {
    const button = event.target.closest('[data-option]');
    if (!button) return;
    const id = button.dataset.option;
    if (enabled.has(id)) enabled.delete(id);
    else enabled.add(id);
    render();
  });

  render();
})();
