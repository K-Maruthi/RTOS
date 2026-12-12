(() => {
  'use strict';

  const root = document.getElementById('irq-nesting');
  if (!root) return;

  const STEPS = [
    { active: [], status: 'before any interrupt', note: 'Main runs. No exception active.' },
    { active: ['A'], status: 'A active', note: 'IRQ A (priority 1) entered. Its context is pushed on the stack.' },
    { active: ['A', 'B'], status: 'B preempts A', note: 'IRQ B (priority 2) is more urgent, so it preempts A. A’s context is stacked below B’s.' },
    { active: ['A', 'B', 'C'], status: 'C preempts B', note: 'IRQ C (priority 3) nests inside B. Three frames deep - and the stack must have room for all three.' },
    { active: ['A', 'B'], status: 'C returns', note: 'C completes and returns; B resumes exactly where it stopped.' },
    { active: ['A'], status: 'B returns', note: 'B completes; A resumes.' },
    { active: [], status: 'A returns', note: 'A completes and returns to main. Stack unwound cleanly.' }
  ];

  const LANES = [
    { name: 'IRQ C (P3)', segments: [{ start: 48, width: 12, reveal: 3 }], rank: 2 },
    { name: 'IRQ B (P2)', segments: [{ start: 28, width: 20, reveal: 2 }, { start: 60, width: 16, reveal: 5 }], rank: 1 },
    { name: 'IRQ A (P1)', segments: [{ start: 0, width: 28, reveal: 1 }, { start: 76, width: 24, reveal: 6 }], rank: 0 }
  ];

  let step = 0;

  const stackEl = document.getElementById('nest-stack');
  const timelineEl = document.getElementById('nest-timeline');
  const statusEl = document.getElementById('nest-status');
  const noteEl = document.getElementById('nest-note');
  const nextBtn = document.getElementById('nest-next');

  const TONE = ['border-light-primary bg-light-primary text-light-on-primary', 'border-light-secondary bg-light-secondary text-light-on-secondary', 'border-light-error bg-light-error text-light-on-error'];

  function render() {
    const current = STEPS[step];
    statusEl.textContent = current.status;
    noteEl.textContent = current.note;

    stackEl.innerHTML = current.active.length
      ? [...current.active].reverse().map((name, index) => {
        const rank = { A: 0, B: 1, C: 2 }[name];
        const running = index === 0;
        return `<div class="flex items-center justify-between rounded-sm border px-gutter-sm py-gutter-xs font-mono text-label-sm ${TONE[rank]} ${running ? '' : 'opacity-60'}">
          <span>${name}</span><span class="text-[10px]">${running ? 'RUNNING' : 'PREEMPTED'}</span>
        </div>`;
      }).join('')
      : '<span class="font-mono text-label-sm text-light-on-surface-variant">empty</span>';

    timelineEl.innerHTML = LANES.map((lane) => `
      <div class="grid grid-cols-[80px_1fr] items-center gap-gutter-sm">
        <span class="truncate font-mono text-label-sm text-light-on-surface-variant">${lane.name}</span>
        <div class="relative h-6 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest">
          ${lane.segments.map((segment) => {
            const revealed = step >= segment.reveal;
            return `<div class="absolute top-1 bottom-1 rounded-sm border transition-opacity duration-200 ${TONE[lane.rank]} ${revealed ? '' : 'opacity-20'}" style="left:${segment.start}%;width:${segment.width}%"></div>`;
          }).join('')}
        </div>
      </div>`).join('');

    nextBtn.disabled = step >= STEPS.length - 1;
    nextBtn.className = step >= STEPS.length - 1
      ? 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm opacity-40'
      : 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change';
  }

  nextBtn.addEventListener('click', () => {
    step = Math.min(step + 1, STEPS.length - 1);
    render();
  });

  document.getElementById('nest-reset').addEventListener('click', () => {
    step = 0;
    render();
  });

  render();
})();
