(() => {
  'use strict';

  const root = document.getElementById('can-arbitration');
  if (!root) return;

  const FRAMES = [
    { id: 0x0a1, label: '0x0A1' },
    { id: 0x0ff, label: '0x0FF' },
    { id: 0x200, label: '0x200' }
  ];

  const framesEl = document.getElementById('can-frames');
  const wireEl = document.getElementById('can-wire');
  const winnerEl = document.getElementById('can-winner');
  const bitLabel = document.getElementById('can-bit-label');
  const noteEl = document.getElementById('can-note');
  const stepBtn = document.getElementById('can-step');

  let active = new Set();
  let sent = {};
  let bitIndex = 10;
  let note = '';

  function reset() {
    active = new Set(FRAMES.map((frame) => frame.label));
    sent = Object.fromEntries(FRAMES.map((frame) => [frame.label, []]));
    bitIndex = 10;
    note = 'All three frames are queued. CAN resolves them bit by bit, MSB first - no collisions, no retries.';
    render();
  }

  function step() {
    if (active.size <= 1 || bitIndex < 0) return;

    const bits = {};
    [...active].forEach((label) => {
      const frame = FRAMES.find((item) => item.label === label);
      bits[label] = (frame.id >> bitIndex) & 1;
    });

    const hasDominant = Object.values(bits).some((bit) => bit === 0);
    const losers = hasDominant ? Object.entries(bits).filter(([, bit]) => bit === 1).map(([label]) => label) : [];

    Object.entries(bits).forEach(([label, bit]) => sent[label].push(bit));
    losers.forEach((label) => active.delete(label));

    note = losers.length
      ? `Bit ${bitIndex}: ${losers.join(', ')} sent recessive 1 while another frame sent dominant 0 - backed off immediately.`
      : `Bit ${bitIndex}: ${active.size === 1 ? 'no contention' : 'all contenders sent the same bit'} - arbitration continues.`;

    bitIndex -= 1;

    if (active.size === 1) note += ` ${[...active][0]} wins the bus and transmits without interruption.`;
    render();
  }

  function render() {
    const winner = active.size === 1 ? [...active][0] : null;

    framesEl.innerHTML = FRAMES.map((frame) => {
      const won = frame.label === winner;
      const lost = !active.has(frame.label);
      const tone = won
        ? 'border-light-primary bg-light-primary text-light-on-primary'
        : lost
          ? 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant opacity-50 line-through'
          : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface';
      return `<span class="rounded-sm border px-gutter-sm py-0.5 font-mono text-label-sm ${tone}">${frame.label}</span>`;
    }).join('');

    wireEl.innerHTML = FRAMES.map((frame) => {
      const lost = !active.has(frame.label);
      const cells = Array.from({ length: 11 }, (_, index) => {
        const bitPos = 10 - index;
        const value = sent[frame.label][index];
        const filled = value !== undefined;
        const isNext = bitPos === bitIndex && !lost && !winner;
        const tone = filled
          ? lost
            ? 'border-light-outline-variant bg-light-surface-container-high text-light-on-surface-variant'
            : 'border-light-primary bg-light-primary text-light-on-primary'
          : isNext
            ? 'border-light-secondary text-light-secondary'
            : 'border-dashed border-light-outline-variant text-light-on-surface-variant';
        return `<span class="flex h-6 w-5 items-center justify-center rounded-sm border font-mono text-label-sm ${tone}">${filled ? value : isNext ? '?' : '·'}</span>`;
      }).join('');

      const badge = frame.label === winner
        ? '<span class="font-mono text-label-sm font-bold text-success">won</span>'
        : lost
          ? '<span class="font-mono text-label-sm text-light-error">lost</span>'
          : '';

      return `<div class="flex items-center gap-gutter-sm ${lost ? 'opacity-60' : ''}">
        <span class="w-14 shrink-0 font-mono text-label-sm text-light-on-surface">${frame.label}</span>
        <div class="flex gap-0.5">${cells}</div>
        ${badge}
      </div>`;
    }).join('');

    winnerEl.textContent = winner ? `${winner} wins` : `${active.size} contenders`;
    bitLabel.textContent = bitIndex >= 0 && !winner ? `bit ${bitIndex}` : 'done';
    noteEl.textContent = note;

    const disabled = active.size <= 1 || bitIndex < 0;
    stepBtn.disabled = disabled;
    stepBtn.className = disabled
      ? 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm opacity-40'
      : 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change';
  }

  stepBtn.addEventListener('click', step);
  document.getElementById('can-reset').addEventListener('click', reset);

  reset();
})();
