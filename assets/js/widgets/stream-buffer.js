(() => {
  'use strict';

  const root = document.getElementById('stream-buffer');
  if (!root) return;

  const SIZE = 32;
  const READ_CHUNK = 8;

  let bytes = 0;
  let trigger = 16;
  let wakeups = 0;
  let overflow = 0;
  let awake = false;

  const slotsEl = document.getElementById('stream-slots');
  const stateEl = document.getElementById('stream-state');
  const triggerInput = document.getElementById('stream-trigger');
  const triggerLabel = document.getElementById('stream-trigger-label');
  const metricsEl = document.getElementById('stream-metrics');
  const noteEl = document.getElementById('stream-note');

  function render() {
    slotsEl.innerHTML = Array.from({ length: SIZE }, (_, i) => {
      const filled = i < bytes;
      const isTrigger = i === trigger - 1;
      return `<div class="relative h-6 ${filled ? 'bg-light-primary' : 'bg-light-surface-container-high'} ${isTrigger ? 'ring-2 ring-light-secondary ring-inset' : ''}" title="byte ${i + 1}${isTrigger ? ' · trigger' : ''}"></div>`;
    }).join('');

    stateEl.textContent = awake ? 'reader RUNNING' : 'reader BLOCKED';
    stateEl.className = awake
      ? 'font-mono text-label-sm font-bold text-light-primary'
      : 'font-mono text-label-sm font-bold text-light-on-surface-variant';

    triggerLabel.textContent = `${trigger} B`;
    metricsEl.innerHTML = [
      ['Buffered', `${bytes} / ${SIZE} B`],
      ['Trigger', `${trigger} B`],
      ['Reader wakeups', String(wakeups)],
      ['Overflow', `${overflow} B`]
    ].map(([key, value], i) => `<div class="flex flex-col rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">${key}</span>
      <span class="font-mono text-mono-md font-bold tabular-nums ${i === 3 && overflow > 0 ? 'text-light-error' : 'text-light-on-surface'}">${value}</span>
    </div>`).join('');

    noteEl.textContent = overflow > 0
      ? 'The buffer overflowed: bytes are gone. With a single producer that is a sizing or backpressure bug, not a stream-buffer feature.'
      : trigger > 8
        ? `With a ${trigger}-byte trigger, a parser waiting for one frame wakes once per frame instead of once per byte - but a short frame can sit until more data arrives.`
        : `A ${trigger}-byte trigger wakes the reader early and often. More wakeups, lower latency; fewer wakeups, more batching. That is the whole tuning knob.`;
  }

  function checkWake() {
    if (!awake && bytes >= trigger) {
      awake = true;
      wakeups += 1;
    }
    if (awake && bytes < trigger) awake = false;
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-stream]');
    if (!button) return;
    if (button.dataset.stream === 'write') {
      const n = Number(button.dataset.bytes);
      const room = SIZE - bytes;
      bytes = Math.min(SIZE, bytes + n);
      if (n > room) overflow += n - room;
    } else {
      bytes = Math.max(0, bytes - READ_CHUNK);
    }
    checkWake();
    render();
  });

  triggerInput.addEventListener('input', () => {
    trigger = Number(triggerInput.value);
    checkWake();
    render();
  });

  render();
})();
