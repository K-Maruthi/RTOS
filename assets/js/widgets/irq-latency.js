(() => {
  'use strict';

  const root = document.getElementById('irq-latency');
  if (!root) return;

  const CPU_HZ = 168000000;
  const options = { hpIsr: false, critical: false, tail: false };

  function segments() {
    const list = [{ label: 'Hardware entry', cycles: 12, tone: 'bg-light-primary text-light-on-primary' }];
    if (options.hpIsr) list.push({ label: 'Higher-prio ISR', cycles: 30, tone: 'bg-light-secondary text-light-on-secondary' });
    if (options.critical) list.push({ label: 'Interrupts masked', cycles: 20, tone: 'bg-light-error text-light-on-error' });
    list.push({ label: 'ISR body', cycles: 18, tone: 'bg-light-primary-container text-light-on-primary-container' });
    list.push({ label: 'Exception exit', cycles: options.tail ? 6 : 12, tone: 'bg-light-primary text-light-on-primary' });
    return list;
  }

  function render() {
    const list = segments();
    const total = list.reduce((sum, segment) => sum + segment.cycles, 0);
    const micros = total / (CPU_HZ / 1000000);

    document.getElementById('irq-total').textContent = `${total} cycles · ${micros.toFixed(2)} µs`;

    document.getElementById('irq-bar').innerHTML = list.map((segment) =>
      `<div class="${segment.tone} flex items-center justify-center overflow-hidden font-mono text-label-sm" style="width:${(segment.cycles / total) * 100}%" title="${segment.label}: ${segment.cycles} cycles"><span class="truncate px-1">${segment.cycles}</span></div>`
    ).join('');

    document.getElementById('irq-legend').innerHTML = list.map((segment) =>
      `<span class="flex items-center gap-gutter-xs"><span class="h-2 w-2 rounded-sm ${segment.tone.split(' ')[0]}"></span>${segment.label} ${segment.cycles}c</span>`
    ).join('');

    document.getElementById('irq-note').textContent = options.critical
      ? 'The masked region is the one you control: keep interrupt-disabled sections short, or bound them and put the bound into your latency budget.'
      : 'Entry and exit are fixed by silicon; the variable parts are the ISR body, contention from other interrupts, and any masked region.';

    root.querySelectorAll('[data-irq-opt]').forEach((button) => {
      const on = options[button.dataset.irqOpt];
      button.setAttribute('aria-pressed', String(on));
      button.className = on
        ? 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change'
        : 'px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change';
    });
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-irq-opt]');
    if (!button) return;
    options[button.dataset.irqOpt] = !options[button.dataset.irqOpt];
    render();
  });

  render();
})();
