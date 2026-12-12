(() => {
  'use strict';

  const root = document.getElementById('timing-protection');
  if (!root) return;

  const BUDGET = 5;
  const PERIOD = 20;
  const LOCK_BUDGET = 2;
  const RUNS = [3.2, 4.4, 6.1, 2.7, 5.6, 3.9, 7.4, 2.2];

  let run = 0;
  let last = 0;
  let violations = 0;
  let worst = 0;
  let state = 'RUNNING';
  let shutdown = false;

  const stateEl = document.getElementById('tp-state');
  const budgetLabelEl = document.getElementById('tp-budget-label');
  const barEl = document.getElementById('tp-bar');
  const metricsEl = document.getElementById('tp-metrics');
  const noteEl = document.getElementById('tp-note');
  const actionEl = document.getElementById('tp-action');
  const runBtn = document.getElementById('tp-run');

  function action() {
    return actionEl.value;
  }

  function render() {
    const over = last > BUDGET;
    const scale = Math.max(last, BUDGET);
    const usedWidth = (Math.min(last, BUDGET) / scale) * 100;
    const overWidth = (Math.max(0, last - BUDGET) / scale) * 100;

    budgetLabelEl.textContent = `${last.toFixed(1)} / ${BUDGET} ms`;
    barEl.innerHTML = `<div class="bg-light-primary" style="width:${usedWidth}%"></div>${overWidth > 0 ? `<div class="bg-light-error" style="width:${overWidth}%"></div>` : ''}`; 
    barEl.setAttribute('aria-label', `${last.toFixed(1)} of ${BUDGET} milliseconds execution budget used`);

    const faulted = state === 'VIOLATION' || shutdown;
    stateEl.textContent = shutdown ? 'SHUTDOWN' : state;
    stateEl.className = `font-mono text-label-sm font-bold ${faulted ? 'text-light-error' : 'text-success'}`;

    metricsEl.innerHTML = [
      ['Activations', run],
      ['Last execution', `${last.toFixed(1)} ms`],
      ['Violations', violations],
      ['Worst overrun', `${worst.toFixed(1)} ms`]
    ].map(([label, value], i) => `<div class="flex flex-col rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">${label}</span>
      <span class="font-mono text-mono-md font-bold tabular-nums ${i === 2 && violations > 0 ? 'text-light-error' : 'text-light-on-surface'}">${value}</span>
    </div>`).join('');

    runBtn.disabled = shutdown;
    runBtn.className = shutdown
      ? 'px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant font-mono text-label-sm opacity-50'
      : 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change';

    if (shutdown) {
      noteEl.textContent = 'ShutdownOS was invoked. Every task stopped - including the ones that were healthy. A shutdown path is a safety decision: it must be deliberate, documented and tested, not a default reaction to a single overrun.';
      return;
    }

    if (state === 'VIOLATION') {
      const response = action();
      if (response === 'terminate') {
        noteEl.textContent = 'Execution budget exceeded. The hook terminated the faulty task; the rest of the system keeps running. This is degradation, not repair - the lost function must be covered by a safe state or a redundant path.';
      } else if (response === 'restart') {
        noteEl.textContent = 'Execution budget exceeded. The hook restarted the task, which is only safe if its state can be reinitialised without touching shared resources. A task that overruns because of corrupted state will overrun again.';
      } else {
        noteEl.textContent = 'Execution budget exceeded and ShutdownOS was selected. The system chose silence over unpredictable behaviour - valid only if the safe state is actually safe for the vehicle.';
      }
      return;
    }

    noteEl.textContent = `Each activation must finish within ${BUDGET} ms. Inter-arrival protection rejects activations closer than ${PERIOD} ms apart, and a resource may be held for at most ${LOCK_BUDGET} ms. Run activations until one exceeds its budget, then change the hook response.`;
  }

  runBtn.addEventListener('click', () => {
    if (shutdown) return;
    last = RUNS[run % RUNS.length];
    run += 1;

    if (last > BUDGET) {
      violations += 1;
      worst = Math.max(worst, last - BUDGET);
      state = 'VIOLATION';
      if (action() === 'shutdown') {
        shutdown = true;
        state = 'SHUTDOWN';
      }
    } else {
      state = 'RUNNING';
    }

    render();
  });

  document.getElementById('tp-reset').addEventListener('click', () => {
    run = 0;
    last = 0;
    violations = 0;
    worst = 0;
    state = 'RUNNING';
    shutdown = false;
    render();
  });

  actionEl.addEventListener('change', render);

  render();
})();
