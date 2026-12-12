(() => {
  'use strict';

  const root = document.getElementById('lockfree-ring');
  if (!root) return;

  const SIZE = 4;

  let slots = Array(SIZE).fill(null);
  let head = 0;
  let tail = 0;
  let size = 0;
  let counter = 1;

  const slotsEl = document.getElementById('ring-slots');
  const stateEl = document.getElementById('ring-state');
  const headEl = document.getElementById('ring-head');
  const tailEl = document.getElementById('ring-tail');
  const occupancyEl = document.getElementById('ring-occupancy');
  const noteEl = document.getElementById('ring-note');

  function render(message) {
    slotsEl.innerHTML = slots.map((value, i) => {
      const isHead = i === head % SIZE && size < SIZE;
      const isTail = i === tail % SIZE && size > 0;
      return `<div class="relative flex h-16 flex-col items-center justify-center rounded-sm border font-mono ${value === null ? 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant' : 'border-light-primary bg-light-surface-variant text-light-on-surface'}">
        <span class="text-[10px] text-light-on-surface-variant">[${i}]</span>
        <span class="text-mono-md font-bold tabular-nums">${value === null ? '·' : value}</span>
        ${isHead ? '<span class="absolute left-1 top-1 text-[9px] font-bold text-light-secondary">H</span>' : ''}
        ${isTail ? '<span class="absolute right-1 bottom-1 text-[9px] font-bold text-light-primary">T</span>' : ''}
      </div>`;
    }).join('');

    const full = size === SIZE;
    const empty = size === 0;
    stateEl.textContent = full ? 'FULL - producer spins' : empty ? 'EMPTY - consumer spins' : 'RUNNING';
    stateEl.className = full
      ? 'font-mono text-label-sm font-bold text-light-error'
      : empty
        ? 'font-mono text-label-sm font-bold text-light-on-surface-variant'
        : 'font-mono text-label-sm font-bold text-light-primary';

    headEl.textContent = `head (producer) = ${head}`;
    tailEl.textContent = `tail (consumer) = ${tail}`;
    occupancyEl.textContent = `${size} / ${SIZE} slots`;

    noteEl.textContent = message || 'Each index is written by exactly one side: the producer owns head, the consumer owns tail. That is what makes the SPSC ring lock-free.';
  }

  document.getElementById('ring-produce').addEventListener('click', () => {
    if (size === SIZE) { render('Full: the producer must not overwrite unread data. It waits, or drops - but never stomps tail.'); return; }
    slots[head % SIZE] = counter;
    counter += 1;
    head += 1;
    size += 1;
    render(`Producer wrote to slot ${(head - 1) % SIZE}. With real hardware you also need a release barrier so the payload is visible before head advances.`);
  });

  document.getElementById('ring-consume').addEventListener('click', () => {
    if (size === 0) { render('Empty: the consumer must not read ahead of head. It waits, or goes idle.'); return; }
    const value = slots[tail % SIZE];
    slots[tail % SIZE] = null;
    tail += 1;
    size -= 1;
    render(`Consumer read value ${value} from slot ${(tail - 1) % SIZE}. An acquire barrier before reading ensures the payload arrived before head.`);
  });

  document.getElementById('ring-reset').addEventListener('click', () => {
    slots = Array(SIZE).fill(null);
    head = 0;
    tail = 0;
    size = 0;
    counter = 1;
    render();
  });

  render();
})();
