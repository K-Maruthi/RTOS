(() => {
  'use strict';

  const root = document.getElementById('idle-cleanup');
  if (!root) return;

  const TASK_BYTES = 1024;
  const CAPACITY = 8 * TASK_BYTES;

  let tasks = [
    { id: 1, deleted: false },
    { id: 2, deleted: false }
  ];
  let nextId = 3;
  let hog = false;
  let message = 'Two tasks running. The idle task has nothing to clean up.';

  const heapLabel = document.getElementById('idle-heap-label');
  const heapBar = document.getElementById('idle-heap-bar');
  const taskList = document.getElementById('idle-tasks');
  const status = document.getElementById('idle-status');
  const note = document.getElementById('idle-note');
  const hogButton = document.getElementById('idle-hog');

  function pending() {
    return tasks.filter((task) => task.deleted).length;
  }

  function heapUsed() {
    return tasks.length * TASK_BYTES;
  }

  function reclaim() {
    const reclaimed = pending();
    tasks = tasks.filter((task) => !task.deleted);
    if (reclaimed > 0) {
      message = `Idle ran: reclaimed ${reclaimed * TASK_BYTES} B from ${reclaimed} deleted task${reclaimed === 1 ? '' : 's'}.`;
    }
  }

  function render() {
    const used = heapUsed();
    heapLabel.textContent = `${used} B / ${CAPACITY} B`;
    heapBar.style.width = Math.min((used / CAPACITY) * 100, 100) + '%';
    heapBar.className = used >= CAPACITY
      ? 'h-full bg-light-error transition-all duration-surface-enter'
      : used >= CAPACITY * 0.75
        ? 'h-full bg-light-secondary transition-all duration-surface-enter'
        : 'h-full bg-light-primary transition-all duration-surface-enter';

    taskList.innerHTML = tasks.length === 0
      ? '<span class="font-mono text-label-sm text-light-on-surface-variant">no tasks</span>'
      : tasks.map((task) => `<span class="rounded-sm border px-1.5 py-0.5 font-mono text-label-sm ${
          task.deleted
            ? 'border-light-secondary bg-light-surface-container-high text-light-on-surface-variant'
            : 'border-light-primary bg-light-primary text-light-on-primary'
        }">T${task.id}${task.deleted ? ' · deleted, waiting' : ''}</span>`).join('');

    status.textContent = hog ? 'idle STARVED · memory not reclaimed' : 'idle runs · memory reclaimed';
    status.className = hog
      ? 'font-mono text-label-sm font-bold text-light-error'
      : 'font-mono text-label-sm font-bold text-success';

    hogButton.setAttribute('aria-pressed', String(hog));
    hogButton.textContent = hog ? 'CPU hog ON' : 'CPU hog OFF';
    hogButton.className = hog
      ? 'px-gutter-sm py-gutter-xs rounded bg-light-error text-light-on-error font-mono text-label-sm transition-colors duration-state-change'
      : 'px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change';

    note.textContent = message;
  }

  document.getElementById('idle-create').addEventListener('click', () => {
    if (heapUsed() >= CAPACITY) {
      message = 'xTaskCreate failed: heap exhausted. Look for deleted tasks the idle task never reclaimed.';
    } else {
      tasks.push({ id: nextId++, deleted: false });
      message = 'Task created: 1 KB TCB + stack taken from the heap.';
    }
    render();
  });

  document.getElementById('idle-delete').addEventListener('click', () => {
    const live = tasks.find((task) => !task.deleted);
    if (!live) {
      message = 'Nothing left to delete.';
      render();
      return;
    }
    live.deleted = true;
    message = `vTaskDelete(T${live.id}): memory is now pending - only the idle task can reclaim it.`;
    if (!hog) reclaim();
    render();
  });

  hogButton.addEventListener('click', () => {
    hog = !hog;
    if (!hog) {
      message = 'CPU hog stopped - the idle task finally runs.';
      reclaim();
    } else {
      message = 'A high-priority task now never blocks: the idle task never runs.';
    }
    render();
  });

  render();
})();
