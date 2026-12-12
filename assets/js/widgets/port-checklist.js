(() => {
  'use strict';

  const root = document.getElementById('port-checklist');
  if (!root) return;

  const STEPS = [
    ['Clock tree init', 'CPU at full speed, flash wait states set.'],
    ['Vector table', 'SVC, PendSV and SysTick point at the port handlers.'],
    ['configPRIO_BITS', 'Read from the datasheet, not from an example project.'],
    ['configASSERT on', 'Breakpoint on failure - leave it on for all of bring-up.'],
    ['One task blinks', 'A GPIO toggle + vTaskDelay proves the scheduler starts.'],
    ['Tick verified', 'Toggle a pin in the tick hook and watch it on a scope.'],
    ['Context switch verified', 'Two tasks blinking at different rates.'],
    ['ISR → task handoff', 'One ISR gives a semaphore; verify NVIC priorities.'],
    ['Heap create/delete', 'xPortGetFreeHeapSize returns to its baseline.'],
    ['24 h stress test', 'Context-switch and interrupt storms, then trust it.']
  ];

  const done = new Set();
  const stepsEl = document.getElementById('port-steps');
  const labelEl = document.getElementById('port-progress-label');
  const barEl = document.getElementById('port-progress-bar');

  function render() {
    stepsEl.innerHTML = STEPS.map(([title, detail], index) => {
      const checked = done.has(index);
      return `<li>
        <button type="button" data-step="${index}" aria-pressed="${checked}" class="flex w-full items-start gap-gutter-sm rounded border p-gutter-sm text-left transition-colors duration-state-change ${
          checked
            ? 'border-light-primary bg-light-surface-variant'
            : 'border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary'
        }">
          <span class="material-symbols-outlined text-[18px] ${checked ? 'text-light-primary' : 'text-light-on-surface-variant'}" aria-hidden="true">check</span>
          <span class="flex flex-col gap-gutter-xs">
            <span class="font-mono text-label-sm font-bold text-light-on-surface">${index + 1}. ${title}</span>
            <span class="font-body text-body-md text-light-on-surface-variant">${detail}</span>
          </span>
        </button>
      </li>`;
    }).join('');

    labelEl.textContent = `${done.size} / ${STEPS.length} steps verified`;
    barEl.style.width = `${(done.size / STEPS.length) * 100}%`;
    barEl.className = done.size === STEPS.length
      ? 'h-full bg-light-primary transition-all duration-surface-enter'
      : 'h-full bg-light-secondary transition-all duration-surface-enter';
  }

  stepsEl.addEventListener('click', (event) => {
    const button = event.target.closest('[data-step]');
    if (!button) return;
    const index = Number(button.dataset.step);
    if (done.has(index)) done.delete(index);
    else done.add(index);
    render();
  });

  document.getElementById('port-reset').addEventListener('click', () => {
    done.clear();
    render();
  });

  render();
})();
