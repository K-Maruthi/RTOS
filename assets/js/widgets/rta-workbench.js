(() => {
  'use strict';

  const root = document.getElementById('rta-workbench');
  if (!root) return;

  const TASKS = [
    { name: 'Task_A', T: 4, C: 1 },
    { name: 'Task_B', T: 10, C: 2 },
    { name: 'Task_C', T: 20, C: 3 }
  ];

  const slidersEl = document.getElementById('rta-sliders');
  const resultsEl = document.getElementById('rta-results');
  const verdictEl = document.getElementById('rta-verdict');
  const noteEl = document.getElementById('rta-note');

  function analyse() {
    return TASKS.map((task, index) => {
      let R = task.C;
      let steps = 0;
      let stable = true;
      while (steps < 20) {
        const interference = TASKS.slice(0, index)
          .reduce((sum, hp) => sum + Math.ceil(R / hp.T) * hp.C, 0);
        const next = task.C + interference;
        steps += 1;
        if (next === R) break;
        R = next;
        if (R > task.T * 2) { stable = false; break; }
      }
      return { ...task, R, steps, pass: stable && R <= task.T };
    });
  }

  function render() {
    slidersEl.innerHTML = TASKS.map((task, index) => `
      <label class="flex flex-col gap-gutter-xs font-mono text-label-sm text-light-on-surface-variant">
        <span class="flex justify-between"><span>${task.name} C (T=${task.T})</span><span id="rta-c-${index}" class="font-bold text-light-on-surface tabular-nums">${task.C} ms</span></span>
        <input type="range" min="1" max="${task.T - 1}" step="1" value="${task.C}" data-rta-index="${index}" class="accent-light-primary" aria-label="${task.name} worst-case execution time">
      </label>`).join('');

    slidersEl.querySelectorAll('[data-rta-index]').forEach((input) => {
      input.addEventListener('input', () => {
        TASKS[Number(input.dataset.rtaIndex)].C = Number(input.value);
        render();
      });
    });

    const results = analyse();
    const utilisation = results.reduce((sum, task) => sum + task.C / task.T, 0);
    const allPass = results.every((task) => task.pass);
    const worst = results[results.length - 1];

    resultsEl.innerHTML = results.map((task) => `
      <div class="flex items-center justify-between rounded-sm border px-gutter-sm py-gutter-xs font-mono text-label-sm ${
        task.pass
          ? 'border-light-outline-variant bg-light-surface-container-low'
          : 'border-light-error bg-light-error-container text-light-on-error-container'
      }">
        <span>${task.name} R=${task.R} ms ${task.pass ? '≤' : '>'} ${task.T}</span>
        <span class="font-bold ${task.pass ? 'text-success' : 'text-light-error'}">${task.pass ? 'PASS' : 'MISS'}</span>
      </div>`).join('');

    verdictEl.textContent = allPass ? 'SCHEDULABLE' : 'NOT SCHEDULABLE';
    verdictEl.className = allPass
      ? 'font-mono text-label-sm font-bold text-success'
      : 'font-mono text-label-sm font-bold text-light-error';

    noteEl.textContent = allPass
      ? `U = ${(utilisation * 100).toFixed(1)}%. The fixed point converged for every task: ${worst.name} settles at R=${worst.R} ms inside its ${worst.T} ms period. Note that RTA proves schedulability even when U is below 100% but above the RM bound.`
      : `U = ${(utilisation * 100).toFixed(1)}%. ${worst.name} cannot converge below its ${worst.T} ms period - the interference from higher-priority tasks grows faster than the iteration shrinks it. Reduce a WCET or raise a period.`;
  }

  render();
})();
