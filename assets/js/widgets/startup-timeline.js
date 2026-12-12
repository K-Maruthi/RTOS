(() => {
  'use strict';

  const root = document.getElementById('startup-timeline');
  if (!root) return;

  const STAGES = [
    {
      name: 'POWER-ON',
      title: 'Reset vector fetch',
      owner: 'Hardware',
      detail: 'The core reads the initial main stack pointer from word 0 and the Reset_Handler address from word 1 of the vector table. No C code has run yet.',
      caution: 'If the table is missing or misaligned, the core faults before your debugger can explain why.',
      metrics: [['PC', 'Reset_Handler'], ['MSP', 'word 0'], ['Clocks', 'reset / HSI'], ['Scheduler', 'not started']]
    },
    {
      name: 'STARTUP FILE',
      title: 'Runtime init',
      owner: 'Startup file / C library',
      detail: 'The startup code copies initialised data from flash to RAM, zeroes .bss, and prepares the C runtime. On some toolchains this is split across two assembly files.',
      caution: 'A wrong linker symbol here silently corrupts globals; the bug usually surfaces far from startup.',
      metrics: [['PC', 'Reset_Handler'], ['MSP', 'still pre-main'], ['Data', '.data copied'], ['Scheduler', 'not started']]
    },
    {
      name: 'BOARD INIT',
      title: 'Clocks, FPU & watchdog',
      owner: 'Board support',
      detail: 'SystemInit or Board_Init configures PLL and flash wait states, enables the FPU, sets pin muxing and decides the watchdog policy.',
      caution: 'Enable the FPU before any floating-point instruction, and size the watchdog window for the whole boot path.',
      metrics: [['PC', 'SystemInit'], ['Clock', 'PLL locked'], ['FPU', 'enabled'], ['Scheduler', 'not started']]
    },
    {
      name: 'VECTOR RELOCATION',
      title: 'Point VTOR at the live table',
      owner: 'Startup / application',
      detail: 'If the table is not where the core resets from - a bootloader handoff or a RAM copy - write SCB->VTOR and publish the change with a DSB/ISB pair.',
      caution: 'Interrupts taken between the jump and the VTOR write still use the old table. Mask them around the handoff.',
      metrics: [['PC', 'app startup'], ['VTOR', 'app table'], ['Interrupts', 'masked'], ['Scheduler', 'not started']]
    },
    {
      name: 'C++ INIT',
      title: 'Static constructors',
      owner: 'Startup / library',
      detail: '__libc_init_array runs global constructors and initialises the C++ runtime. Driver objects and static configuration are live after this point.',
      caution: 'Constructors run before main; blocking or allocating inside one makes startup order part of your kernel design.',
      metrics: [['PC', '__libc_init_array'], ['VTOR', 'app table'], ['Objects', 'constructed'], ['Scheduler', 'not started']]
    },
    {
      name: 'KERNEL START',
      title: 'vTaskStartScheduler()',
      owner: 'RTOS port',
      detail: 'The port initialises kernel state, creates the idle and timer tasks, configures SysTick and PendSV, then starts the first task. It does not return on success.',
      caution: 'Heap exhaustion here is fatal. A return from this call is a startup error, not a normal code path.',
      metrics: [['PC', 'scheduler'], ['VTOR', 'app table'], ['Tick', 'armed'], ['Scheduler', 'starting']]
    },
    {
      name: 'FIRST TASK',
      title: 'Scheduler owns the CPU',
      owner: 'RTOS port',
      detail: 'The first task starts on its own stack. From here the tick, delays, blocking calls and context switches are all valid.',
      caution: 'Anything that needs the scheduler - delays, timeouts, blocking queues - is now legal; before this point it was not.',
      metrics: [['PC', 'task entry'], ['MSP', 'kernel stack'], ['Tick', '1 kHz'], ['Scheduler', 'running']]
    }
  ];

  let index = 0;

  const stageEl = document.getElementById('startup-stage');
  const stepsEl = document.getElementById('startup-steps');
  const detailEl = document.getElementById('startup-detail');
  const cautionEl = document.getElementById('startup-caution');
  const metricsEl = document.getElementById('startup-metrics');

  function stepClass(i, active) {
    if (i === active) return 'border-light-primary bg-light-surface-variant';
    if (i < active) return 'border-light-primary bg-light-surface-container-lowest';
    return 'border-light-outline-variant bg-light-surface-container-lowest';
  }

  function render() {
    const stage = STAGES[index];
    stageEl.textContent = stage.name;

    stepsEl.innerHTML = STAGES.map((item, i) => `<button type="button" data-stage="${i}" class="flex items-start gap-gutter-xs rounded border p-gutter-sm text-left transition-colors duration-state-change ${stepClass(i, index)}">
      <span class="material-symbols-outlined text-[16px] ${i <= index ? 'text-light-primary' : 'text-light-on-surface-variant'}" aria-hidden="true">${i < index ? 'check' : i === index ? 'radio_button_checked' : 'radio_button_unchecked'}</span>
      <span class="flex min-w-0 flex-col">
        <span class="font-mono text-label-sm font-bold text-light-on-surface">${item.name}</span>
        <span class="font-body text-body-md text-light-on-surface-variant">${item.title}</span>
        <span class="font-mono text-label-sm text-light-on-surface-variant">${item.owner}</span>
      </span>
    </button>`).join('');

    detailEl.textContent = stage.detail;
    cautionEl.textContent = stage.caution;

    metricsEl.innerHTML = stage.metrics.map(([label, value]) => `<div class="flex flex-col rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">${label}</span>
      <span class="font-mono text-mono-md font-bold text-light-on-surface">${value}</span>
    </div>`).join('');

    root.querySelectorAll('[data-stage]').forEach((button) => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.stage) === index));
    });
  }

  document.getElementById('startup-next').addEventListener('click', () => {
    index = (index + 1) % STAGES.length;
    render();
  });

  document.getElementById('startup-reset').addEventListener('click', () => {
    index = 0;
    render();
  });

  stepsEl.addEventListener('click', (event) => {
    const button = event.target.closest('[data-stage]');
    if (!button) return;
    index = Number(button.dataset.stage);
    render();
  });

  render();
})();
