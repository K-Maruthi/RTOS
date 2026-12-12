(() => {
  'use strict';

  const root = document.getElementById('rm-game');
  if (!root) return;

  const TASKS = [
    { name: 'Task_Media', T: 12 },
    { name: 'Task_Sensor', T: 6 },
    { name: 'Task_Control', T: 4 },
    { name: 'Task_Log', T: 8 }
  ];

  let order = []; // indices in click order: highest priority first

  function render() {
    document.getElementById('rm-tasks').innerHTML = TASKS.map((task, index) => {
      const rank = order.indexOf(index);
      const assigned = rank !== -1;
      return `<button type="button" data-task="${index}" ${assigned ? 'disabled' : ''} class="flex items-center justify-between rounded border px-gutter-sm py-gutter-xs font-mono text-label-sm transition-colors duration-state-change ${
        assigned
          ? 'border-light-primary bg-light-surface-variant text-light-primary'
          : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary'
      }">
        <span>${task.name}</span>
        <span class="tabular-nums">T=${task.T}${assigned ? ` · P${TASKS.length - rank}` : ''}</span>
      </button>`;
    }).join('');

    document.getElementById('rm-game-status').textContent = `${order.length} / ${TASKS.length} assigned`;

    const verdict = document.getElementById('rm-verdict');
    if (order.length !== TASKS.length) {
      verdict.className = 'hidden';
      return;
    }

    const periods = order.map((index) => TASKS[index].T);
    const correct = periods.every((period, index) => index === 0 || period >= periods[index - 1]);

    verdict.className = `rounded border p-gutter-sm font-body text-body-md ${
      correct
        ? 'border-light-primary bg-light-surface-variant text-light-on-surface'
        : 'border-light-error bg-light-error-container text-light-on-error-container'
    }`;
    verdict.innerHTML = correct
      ? '<span class="font-mono text-label-sm font-bold">✓ Correct - exactly Rate Monotonic.</span><br>Shortest period got the highest priority: T=4 → P4, T=6 → P3, T=8 → P2, T=12 → P1.'
      : `<span class="font-mono text-label-sm font-bold">✗ Not Rate Monotonic.</span><br>You assigned ${periods.join(' → ')} (highest first). RM requires 4 → 6 → 8 → 12.`;
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-task]');
    if (!button) return;
    order.push(Number(button.dataset.task));
    render();
  });

  document.getElementById('rm-reset').addEventListener('click', () => {
    order = [];
    render();
  });

  render();
})();
