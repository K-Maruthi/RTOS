(() => {
  'use strict';

  const root = document.getElementById('port-matrix');
  if (!root) return;

  const MCUS = [
    {
      id: 'tc3xx',
      label: 'AURIX TC3xx',
      core: 'TriCore',
      compilers: ['TASKING', 'GHS'],
      note: 'Lockstep cores, safety peripherals and multicore OS support. Port selection depends on the exact TC3xx derivative, not just the family.'
    },
    {
      id: 's32k3',
      label: 'S32K3',
      core: 'Cortex-M7',
      compilers: ['GHS', 'GCC'],
      note: 'Body and zone-controller workhorse. Confirm the FPU/ABI options and the vector-table layout expected by the AUTOSAR MCAL.'
    },
    {
      id: 's32ze',
      label: 'S32Z / S32E',
      core: 'Cortex-R52',
      compilers: ['GHS', 'Arm'],
      note: 'Real-time domain controllers with virtualization options. Cortex-R startup, MPU and cache maintenance differ substantially from Cortex-M.'
    },
    {
      id: 'rh850',
      label: 'RH850 / U2A',
      core: 'RH850 G4MH',
      compilers: ['GHS', 'IAR'],
      note: 'Automotive body and chassis family. Interrupt priority and vector configuration are device-specific - validate against the port manual.'
    },
    {
      id: 'stellar',
      label: 'Stellar',
      core: 'Cortex-M / R',
      compilers: ['GHS', 'TASKING'],
      note: 'Domain and zone architectures with mixed core types. Each core may need a different port within the same ECU.'
    }
  ];

  const COMPILERS = ['TASKING', 'GHS', 'GCC', 'IAR', 'Arm'];

  const CHECKLIST = [
    'Port package version matches the compiler version and options',
    'Startup template and linker/scatter file applied unchanged',
    'FPU, stack alignment and ABI flags match the qualified port',
    'Vector table address and alignment verified on the target',
    'Vendor port validation suite passed',
    'WCET and interrupt latency measured at production optimisation',
    'Compiler version, options, linker map and config hash archived'
  ];

  let mcuId = 's32k3';
  let compiler = 'GCC';

  const mcusEl = document.getElementById('port-mcus');
  const compilersEl = document.getElementById('port-compilers');
  const verdictEl = document.getElementById('port-verdict');
  const checklistEl = document.getElementById('port-checklist');
  const noteEl = document.getElementById('port-note');

  function mcu() {
    return MCUS.find((item) => item.id === mcuId) || MCUS[0];
  }

  function supported() {
    return mcu().compilers.includes(compiler);
  }

  function chip(label, on) {
    return `<button type="button" data-compiler="${label}" aria-pressed="${on}" class="px-gutter-sm py-gutter-xs rounded border font-mono text-label-sm transition-colors duration-state-change ${
      on
        ? 'border-light-primary bg-light-primary text-light-on-primary'
        : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary'
    }">${label}</button>`;
  }

  function render() {
    const active = mcu();

    mcusEl.innerHTML = MCUS.map((item) => `<button type="button" data-mcu="${item.id}" aria-pressed="${item.id === mcuId}" class="px-gutter-sm py-gutter-xs rounded border font-mono text-label-sm transition-colors duration-state-change ${
      item.id === mcuId
        ? 'border-light-primary bg-light-primary text-light-on-primary'
        : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary'
    }">${item.label}</button>`).join('');

    compilersEl.innerHTML = COMPILERS.map((name) => chip(name, name === compiler)).join('');

    const ok = supported();
    verdictEl.className = `rounded border p-gutter-md ${ok ? 'border-light-primary bg-light-surface-container-low' : 'border-light-error bg-light-error-container'}`;
    verdictEl.innerHTML = `<span class="font-mono text-label-sm font-bold ${ok ? 'text-light-primary' : 'text-light-error'}">${ok ? 'QUALIFIED COMBINATION - verify the exact port revision' : 'NO QUALIFIED PORT - do not hand-roll it for ASIL work'}</span>
      <p class="mt-gutter-xs font-body text-body-md text-light-on-surface-variant">${active.label} · ${active.core} · ${compiler}</p>`;

    checklistEl.innerHTML = CHECKLIST.map((item) => `<div class="flex items-start gap-gutter-xs">
      <span class="material-symbols-outlined text-[16px] ${ok ? 'text-light-primary' : 'text-light-error'}" aria-hidden="true">${ok ? 'check_box' : 'warning'}</span>
      <span>${item}</span>
    </div>`).join('');

    noteEl.textContent = ok
      ? `${active.note} The vendor port is qualified for a specific core and compiler version; changing optimisation level, ABI flags or the linker template takes you outside that evidence.`
      : `${active.note} ${compiler} is not a qualified compiler for this family in this planner. Selecting it would move the context-switch and interrupt-entry proof onto your team - a poor trade for an ASIL-rated project.`;
  }

  root.addEventListener('click', (event) => {
    const mcuButton = event.target.closest('[data-mcu]');
    if (mcuButton) {
      mcuId = mcuButton.dataset.mcu;
      render();
      return;
    }

    const compilerButton = event.target.closest('[data-compiler]');
    if (compilerButton) {
      compiler = compilerButton.dataset.compiler;
      render();
    }
  });

  render();
})();
