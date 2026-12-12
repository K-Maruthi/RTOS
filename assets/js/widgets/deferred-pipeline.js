(() => {
  'use strict';

  const root = document.getElementById('deferred-pipeline');
  if (!root) return;

  const WINDOW = 100;
  const EVENTS = [20, 50, 80];
  const WORK = 4;
  const ENTRY = 0.3;

  let mode = 'task';

  const isrLane = document.getElementById('defer-isr-lane');
  const taskLane = document.getElementById('defer-task-lane');
  const metricsEl = document.getElementById('defer-metrics');
  const noteEl = document.getElementById('defer-note');
  const badge = document.getElementById('defer-badge');

  const pct = (ms) => (ms / WINDOW) * 100;

  function blocks() {
    if (mode === 'isr') {
      return {
        isr: EVENTS.map((t) => ({ start: t, width: WORK, label: 'work' })),
        task: [],
        worstWait: WORK,
        firstAck: 0
      };
    }
    let cursor = 0;
    const tasks = EVENTS.map((t) => {
      const start = Math.max(t + ENTRY, cursor);
      cursor = start + WORK;
      return { start, width: WORK, label: 'handle', event: t };
    });
    return {
      isr: EVENTS.map((t) => ({ start: t, width: ENTRY, label: '' })),
      task: tasks,
      worstWait: ENTRY,
      firstAck: tasks[0].start - EVENTS[0]
    };
  }

  function render() {
    const data = blocks();

    isrLane.innerHTML = data.isr.map((block) => `
      <div class="absolute top-1 bottom-1 rounded-sm ${mode === 'isr' ? 'border-light-error bg-light-error text-light-on-error' : 'border-light-primary bg-light-primary text-light-on-primary'} flex items-center justify-center overflow-hidden font-mono text-label-sm" style="left:${pct(block.start)}%;width:${Math.max(pct(block.width), 0.6)}%" title="ISR at ${block.start} ms">
        ${block.label ? `<span class="truncate px-1">${block.label}</span>` : ''}
      </div>`).join('');

    taskLane.innerHTML = data.task.length
      ? data.task.map((block) => `
        <div class="absolute top-1 bottom-1 rounded-sm border border-light-secondary bg-light-secondary text-light-on-secondary flex items-center justify-center overflow-hidden font-mono text-label-sm" style="left:${pct(block.start)}%;width:${pct(block.width)}%" title="handler runs from ${block.start.toFixed(1)} ms">
          <span class="truncate px-1">${block.label}</span>
        </div>`).join('')
      : '<span class="absolute inset-0 flex items-center justify-center font-mono text-label-sm text-light-on-surface-variant">handler idle</span>';

    badge.textContent = `max ISR: ${mode === 'isr' ? WORK : ENTRY} ms`;
    badge.className = mode === 'isr'
      ? 'font-mono text-label-sm font-bold text-light-error tabular-nums'
      : 'font-mono text-label-sm font-bold text-light-primary tabular-nums';

    const last = data.task[data.task.length - 1];
    metricsEl.innerHTML = [
      ['Max ISR time', `${mode === 'isr' ? WORK : ENTRY} ms`],
      ['Worst IRQ wait', `${data.worstWait} ms`],
      ['Ack → handled', mode === 'isr' ? 'inside ISR' : `${data.firstAck.toFixed(1)} ms`],
      ['Last work done', mode === 'isr' ? '84 ms' : `${last ? last.start + last.width : 0} ms`]
    ].map(([key, value], i) => `<div class="flex flex-col rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">${key}</span>
      <span class="font-mono text-mono-md font-bold tabular-nums ${i === 0 && mode === 'isr' ? 'text-light-error' : 'text-light-on-surface'}">${value}</span>
    </div>`).join('');

    noteEl.textContent = mode === 'isr'
      ? 'Doing the 4 ms job inside the ISR blocks every equal- or lower-priority interrupt for the whole time. Short ISRs mean short worst-case interrupt latency for everyone else.'
      : 'The ISR hands off in 0.3 ms and returns; the handler task does the 4 ms work at a lower priority. Interrupt latency stays bounded, and the queue absorbs bursts. You pay with one queue and one task.';

    root.querySelectorAll('[data-defer-mode]').forEach((button) => {
      const active = button.dataset.deferMode === mode;
      button.setAttribute('aria-selected', String(active));
      button.className = active
        ? 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change'
        : 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
    });
  }

  root.querySelectorAll('[data-defer-mode]').forEach((button) => {
    button.addEventListener('click', () => {
      mode = button.dataset.deferMode;
      render();
    });
  });

  render();
})();
