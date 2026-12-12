(() => {
  'use strict';

  const root = document.getElementById('rtos-selector');
  if (!root) return;

  const KERNELS = [
    { name: 'FreeRTOS', license: 'MIT', cert: false, isolation: false, lowRam: true, ecosystem: true, commercial: false, tag: 'the default' },
    { name: 'Zephyr', license: 'Apache 2.0', cert: false, isolation: false, lowRam: false, ecosystem: true, commercial: false, tag: 'portable Linux-style' },
    { name: 'Eclipse ThreadX', license: 'MIT', cert: true, isolation: false, lowRam: true, ecosystem: true, commercial: true, tag: 'picokernel' },
    { name: 'RT-Thread', license: 'Apache 2.0', cert: false, isolation: false, lowRam: true, ecosystem: true, commercial: false, tag: 'IoT components' },
    { name: 'VxWorks', license: 'Commercial', cert: true, isolation: true, lowRam: false, ecosystem: true, commercial: true, tag: 'certified' },
    { name: 'QNX', license: 'Commercial', cert: true, isolation: true, lowRam: false, ecosystem: true, commercial: true, tag: 'microkernel' }
  ];

  const NEEDS = [
    { id: 'cert', label: 'Certification evidence', reason: 'no certified kernel evidence' },
    { id: 'isolation', label: 'Fault isolation', reason: 'no process-level isolation' },
    { id: 'lowRam', label: 'Under 16 KB RAM', reason: 'footprint too large' },
    { id: 'ecosystem', label: 'Rich driver ecosystem', reason: 'thinner ecosystem' },
    { id: 'commercial', label: 'Commercial support', reason: 'no commercial support contract' }
  ];

  const selected = new Set();

  function render() {
    document.getElementById('rtos-needs').innerHTML = NEEDS.map((need) => {
      const on = selected.has(need.id);
      return `<button type="button" data-need="${need.id}" aria-pressed="${on}" class="px-gutter-sm py-gutter-xs rounded-full border font-mono text-label-sm transition-colors duration-state-change ${
        on
          ? 'border-light-primary bg-light-primary text-light-on-primary'
          : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:border-light-primary'
      }">${need.label}</button>`;
    }).join('');

    const rows = KERNELS.map((kernel) => {
      const failures = NEEDS.filter((need) => selected.has(need.id) && !kernel[need.id]);
      const fits = failures.length === 0;
      return { kernel, failures, fits };
    });

    const fitsCount = rows.filter((row) => row.fits).length;

    document.getElementById('rtos-matrix').innerHTML = rows.map(({ kernel, failures, fits }) => `
      <div class="flex flex-col gap-gutter-xs rounded-sm border p-gutter-sm sm:flex-row sm:items-center sm:justify-between ${
        fits ? 'border-light-primary bg-light-surface-variant' : 'border-light-outline-variant bg-light-surface-container-lowest opacity-60'
      }">
        <div class="flex flex-wrap items-center gap-gutter-sm">
          <span class="font-mono text-label-sm font-bold text-light-on-surface">${kernel.name}</span>
          <span class="font-mono text-label-sm text-light-on-surface-variant">${kernel.license}</span>
          <span class="font-mono text-label-sm text-light-primary">${kernel.tag}</span>
        </div>
        <span class="font-mono text-label-sm ${fits ? 'text-success font-bold' : 'text-light-on-surface-variant'}">${fits ? 'fits' : failures.map((f) => f.reason).join(' · ')}</span>
      </div>`).join('');

    const verdict = document.getElementById('rtos-verdict');
    if (selected.size === 0) {
      verdict.textContent = 'No requirements selected yet - every kernel is on the table. Toggle a constraint above to start eliminating.';
    } else if (fitsCount === 0) {
      verdict.textContent = 'No single kernel fits every requirement. Revisit the requirements - or design an AMP system that pairs two kernels.';
    } else if (fitsCount === 1) {
      verdict.textContent = 'Exactly one survivor. The requirements did the choosing; you just report it.';
    } else {
      verdict.textContent = `${fitsCount} kernels survive. Now break the tie on ecosystem fit, team familiarity and long-term maintenance.`;
    }

    root.querySelectorAll('[data-need]').forEach((button) => {
      button.addEventListener('click', () => {
        const id = button.dataset.need;
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
        render();
      });
    });
  }

  render();
})();
