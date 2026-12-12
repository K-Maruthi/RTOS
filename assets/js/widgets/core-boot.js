(() => {
  'use strict';

  const root = document.getElementById('core-boot');
  if (!root) return;

  const MODES = {
    smp: {
      label: 'SMP',
      steps: [
        {
          title: 'Core 0 reset',
          log: 'Core 0 fetches MSP and Reset_Handler. Core 1 is still held in its boot wait state.',
          c0: 'Reset → startup',
          c1: 'Held (WFE)',
          v0: '0x0000_0000',
          v1: 'not set',
          t0: 'off',
          t1: 'off',
          note: 'Only the master core runs startup code. The secondary must not touch shared state yet.'
        },
        {
          title: 'Shared kernel init',
          log: 'Core 0 copies .data, zeroes .bss, initialises clocks, heap, spinlocks and the scheduler data structures.',
          c0: 'Kernel init',
          c1: 'Held (WFE)',
          v0: 'app table',
          v1: 'not set',
          t0: 'off',
          t1: 'off',
          note: 'Every shared object the second core will use must exist before the barrier is published.'
        },
        {
          title: 'Publish boot barrier',
          log: 'Core 0 writes the boot magic, stores the vector-table base, then executes DSB and SEV.',
          c0: 'Barrier published',
          c1: 'Wakes on event',
          v0: 'app table',
          v1: 'reads shared base',
          t0: 'off',
          t1: 'off',
          note: 'The barrier is a synchronisation event, not a delay. "Wait 10 ms then start core 1" is a bug waiting for a warm reset.'
        },
        {
          title: 'Core 1 per-core init',
          log: 'Core 1 sets its own VTOR, FPU, cache and MPU state, then prepares its idle context.',
          c0: 'Ready for scheduler',
          c1: 'Per-core init',
          v0: 'app table',
          v1: 'app table',
          t0: 'off',
          t1: 'off',
          note: 'VTOR, MSP, FPU, cache and MPU are commonly banked per core. Verify the banking rules in the reference manual.'
        },
        {
          title: 'Join shared scheduler',
          log: 'Core 1 enters the same kernel and takes its place in the shared ready list. Both cores now schedule the same task set.',
          c0: 'Scheduler',
          c1: 'Joins scheduler',
          v0: 'app table',
          v1: 'app table',
          t0: '1 kHz',
          t1: '1 kHz',
          note: 'One ready list and one global task state, but a separate current task per core.'
        },
        {
          title: 'Steady state',
          log: 'Both cores run tasks, take their own SysTick/PendSV exceptions and contend on spinlocks only where data is shared.',
          c0: 'Running',
          c1: 'Running',
          v0: 'app table',
          v1: 'app table',
          t0: '1 kHz',
          t1: '1 kHz',
          note: 'Shared data needs explicit locking and cache maintenance; per-core data should be kept on separate cache lines.'
        },
        {
          title: 'Warm-reset failure',
          log: 'Core 0 resets, but core 1 is still running the old image and already using the shared heap. Core 0 reinitialises it underneath core 1.',
          c0: 'Startup again',
          c1: 'STILL RUNNING old image',
          v0: 'app table',
          v1: 'old app table',
          t0: 'off',
          t1: '1 kHz',
          note: 'BUG: reset must also reset or halt the secondaries, or the boot barrier must detect that they never stopped. This failure is invisible on a cold bench boot.'
        }
      ]
    },
    amp: {
      label: 'AMP',
      steps: [
        {
          title: 'Core 0 reset',
          log: 'Core 0 starts the safety or control image. Core 1 remains in reset until explicitly released.',
          c0: 'Reset → startup',
          c1: 'Held in reset',
          v0: '0x0000_0000',
          v1: 'not set',
          t0: 'off',
          t1: 'off',
          note: 'AMP gives each core its own image or kernel instance; the boot protocol becomes an integration contract.'
        },
        {
          title: 'Release core 1',
          log: 'Core 0 configures the shared-memory region and inter-core interrupt, then releases core 1 to its own entry point.',
          c0: 'Kernel init',
          c1: 'Boots own image',
          v0: 'own table',
          v1: 'own table',
          t0: 'off',
          t1: 'off',
          note: 'Each core owns its vector table, tick and ready list. Nothing is shared unless you designed it to be.'
        },
        {
          title: 'Private schedulers',
          log: 'Both kernels start independently. Core 0 runs the control loop; core 1 runs application and connectivity work.',
          c0: 'Running control',
          c1: 'Running app',
          v0: 'own table',
          v1: 'own table',
          t0: '1 kHz',
          t1: '1 kHz',
          note: 'Two time bases can drift. Cross-core timestamps need a shared counter, not two SysTicks.'
        },
        {
          title: 'Mailbox & IPI setup',
          log: 'The cores agree on a shared ring buffer and an IPI doorbell. Core 0 sends a message; core 1 acknowledges through the mailbox.',
          c0: 'Waiting for ack',
          c1: 'Servicing mailbox',
          v0: 'own table',
          v1: 'own table',
          t0: '1 kHz',
          t1: '1 kHz',
          note: 'An IPI is an interrupt: it needs a priority consistent with each core\'s local policy, and it must be cleared before return.'
        },
        {
          title: 'Steady state',
          log: 'Both cores run their own task sets and exchange data only through the reviewed shared region.',
          c0: 'Running control',
          c1: 'Running app',
          v0: 'own table',
          v1: 'own table',
          t0: '1 kHz',
          t1: '1 kHz',
          note: 'Treat the shared bus and memory controller as a shared resource with a timing budget.'
        },
        {
          title: 'Cache-line failure',
          log: 'A shared counter and a private variable land on the same cache line. Core 1 writes its private data and invalidates core 0\'s copy of the counter.',
          c0: 'Reads stale counter',
          c1: 'Writes private data',
          v0: 'own table',
          v1: 'own table',
          t0: '1 kHz',
          t1: '1 kHz',
          note: 'BUG: false sharing plus missing cache maintenance turns a logically correct mailbox into intermittent corruption. Align shared buffers to cache lines and document the coherency protocol.'
        }
      ]
    }
  };

  let mode = 'smp';
  let index = 0;

  const cardsEl = document.getElementById('core-cards');
  const logEl = document.getElementById('core-log');
  const noteEl = document.getElementById('core-note');

  function render() {
    const data = MODES[mode];
    const step = data.steps[index];
    const failure = index === data.steps.length - 1;

    cardsEl.innerHTML = [
      { name: 'Core 0', state: step.c0, vtor: step.v0, tick: step.t0 },
      { name: 'Core 1', state: step.c1, vtor: step.v1, tick: step.t1 }
    ].map((core) => `<div class="flex flex-col gap-gutter-xs rounded border p-gutter-md ${
      failure && core.name === 'Core 1'
        ? 'border-light-error bg-light-error-container'
        : 'border-light-outline-variant bg-light-surface-container-low'
    }">
      <div class="flex items-center justify-between gap-gutter-sm">
        <span class="font-mono text-label-sm font-bold text-light-on-surface">${core.name}</span>
        <span class="font-mono text-label-sm ${failure && core.name === 'Core 1' ? 'text-light-error' : 'text-light-primary'}">${core.state}</span>
      </div>
      <dl class="grid grid-cols-2 gap-gutter-xs font-mono text-label-sm">
        <div><dt class="text-light-on-surface-variant">VTOR</dt><dd class="text-light-on-surface">${core.vtor}</dd></div>
        <div><dt class="text-light-on-surface-variant">Tick</dt><dd class="text-light-on-surface">${core.tick}</dd></div>
      </dl>
    </div>`).join('');

    logEl.innerHTML = data.steps.slice(0, index + 1).map((item, i) => `<div class="flex items-start gap-gutter-sm font-mono text-label-sm">
      <span class="${i === index ? 'text-light-primary' : 'text-light-on-surface-variant'} tabular-nums">${String(i + 1).padStart(2, '0')}</span>
      <span class="${i === index ? 'text-light-on-surface' : 'text-light-on-surface-variant'}">${item.log}</span>
    </div>`).join('');

    noteEl.textContent = step.note;
    noteEl.className = failure
      ? 'font-body text-body-md font-bold text-light-error'
      : 'font-body text-body-md text-light-on-surface-variant';

    root.querySelectorAll('[data-core-mode]').forEach((button) => {
      const on = button.dataset.coreMode === mode;
      button.setAttribute('aria-selected', String(on));
      button.className = on
        ? 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm'
        : 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm hover:text-light-on-surface';
    });
  }

  document.getElementById('core-next').addEventListener('click', () => {
    const steps = MODES[mode].steps.length;
    index = (index + 1) % steps;
    render();
  });

  document.getElementById('core-reset').addEventListener('click', () => {
    index = 0;
    render();
  });

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-core-mode]');
    if (!button) return;
    mode = button.dataset.coreMode;
    index = 0;
    render();
  });

  render();
})();
