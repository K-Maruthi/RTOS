(() => {
  'use strict';

  const root = document.getElementById('bug-clinic');
  if (!root) return;

  const CASES = [
    {
      symptom: 'Crashes at random, always in a different function. More likely after heavy UART logging.',
      options: ['A compiler optimization bug', 'Stack overflow', 'Priority inversion'],
      correct: 1,
      explain: 'The stack high-water mark will be near zero on the logging task. Overflow corrupts whatever sits below the stack - hence the varying crash sites.',
      tool: 'uxTaskGetStackHighWaterMark + configCHECK_FOR_STACK_OVERFLOW'
    },
    {
      symptom: 'One task stopped responding hours ago; everything else is fine. The debugger shows it Blocked.',
      options: ['Deadlock or a missed wakeup', 'Heap fragmentation', 'Tick stopped'],
      correct: 0,
      explain: 'A task blocked on a mutex, queue or event that can never arrive is deadlocked (or a consumed event bit). Inspect its wait object and who holds it.',
      tool: 'Debugger: blocked-task wait object + the Deadlock Detective lab'
    },
    {
      symptom: 'Ran for 6 hours, then xTaskCreate returned NULL although only a few tasks exist.',
      options: ['CPU overheating', 'Heap fragmentation or a leak', 'Too many priorities'],
      correct: 1,
      explain: 'Total free heap may look fine while no contiguous block fits - or deleted-task memory was never reclaimed because idle was starved.',
      tool: 'xPortGetMinimumEverFreeHeapSize trend + the heap lab'
    },
    {
      symptom: 'UART output corrupts and a task hangs only when interrupts are heavy.',
      options: ['NVIC priority misconfiguration', 'Baud rate too low', 'Stack too big'],
      correct: 0,
      explain: 'An API-calling ISR above configMAX_SYSCALL_INTERRUPT_PRIORITY corrupts kernel lists during a critical section. The failure shows up later, somewhere else.',
      tool: 'configASSERT enabled + interrupt priority audit'
    },
    {
      symptom: 'Sensor values are occasionally stale or doubled, with no bus errors.',
      options: ['I2C noise', 'Shared event bits with clear-on-exit, or a notification overwrite', 'Tick overflow'],
      correct: 1,
      explain: 'Two consumers racing on sticky bits, or a one-slot notification losing values, produce exactly this "sometimes wrong, never broken" behaviour.',
      tool: 'Trace Viewer + queue/notification counters'
    },
    {
      symptom: 'Deadlines missed only under load, and adding a mutex made it worse.',
      options: ['Priority inversion or a long critical section', 'Heap fragmentation', 'Tick rate too high'],
      correct: 0,
      explain: 'The mutex introduced blocking: the holder can be delayed by medium-priority work (inversion), or the critical section itself is too long. RTA with a blocking term explains it.',
      tool: 'Trace Viewer + RTA with the blocking term'
    }
  ];

  let index = 0;
  let answered = false;
  let chosen = -1;
  let score = 0;

  const progress = document.getElementById('bug-progress');
  const scoreEl = document.getElementById('bug-score');
  const symptomEl = document.getElementById('bug-symptom');
  const optionsEl = document.getElementById('bug-options');
  const feedbackEl = document.getElementById('bug-feedback');
  const nextBtn = document.getElementById('bug-next');

  function render() {
    const current = CASES[index];
    progress.textContent = `Case ${index + 1} / ${CASES.length}`;
    scoreEl.textContent = `Score ${score} / ${CASES.length}`;
    symptomEl.textContent = current.symptom;

    optionsEl.innerHTML = current.options.map((option, i) => {
      let tone = 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary';
      if (answered) {
        if (i === current.correct) tone = 'border-light-primary bg-light-surface-variant text-light-on-surface font-bold';
        else if (i === chosen) tone = 'border-light-error bg-light-error-container text-light-on-error-container';
        else tone = 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant opacity-60';
      }
      return `<button type="button" data-option="${i}" ${answered ? 'disabled' : ''} class="rounded border px-gutter-sm py-gutter-xs text-left font-mono text-label-sm transition-colors duration-state-change ${tone}">${String.fromCharCode(65 + i)}. ${option}</button>`;
    }).join('');

    if (!answered) {
      optionsEl.querySelectorAll('[data-option]').forEach((button) => {
        button.addEventListener('click', () => {
          chosen = Number(button.dataset.option);
          answered = true;
          if (chosen === current.correct) score += 1;
          render();
        });
      });
    }

    if (answered) {
      const correct = chosen === current.correct;
      feedbackEl.className = `flex flex-col gap-gutter-xs rounded-sm border p-gutter-sm font-body text-body-md ${
        correct
          ? 'border-light-primary bg-light-surface-variant text-light-on-surface'
          : 'border-light-error bg-light-error-container text-light-on-error-container'
      }`;
      feedbackEl.innerHTML = `
        <span class="font-mono text-label-sm font-bold">${correct ? '✓ Correct' : '✗ Not quite'}</span>
        <span>${current.explain}</span>
        <span class="font-mono text-label-sm">First tool: ${current.tool}</span>
        ${index === CASES.length - 1 ? `<span class="font-mono text-label-sm font-bold">Audit complete - final score ${score} / ${CASES.length}.</span>` : ''}`;
    } else {
      feedbackEl.className = 'hidden';
      feedbackEl.innerHTML = '';
    }

    nextBtn.disabled = !answered || index >= CASES.length - 1;
    nextBtn.className = !answered || index >= CASES.length - 1
      ? 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm opacity-40'
      : 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change';
  }

  nextBtn.addEventListener('click', () => {
    if (index >= CASES.length - 1) return;
    index += 1;
    answered = false;
    chosen = -1;
    render();
  });

  document.getElementById('bug-restart').addEventListener('click', () => {
    index = 0;
    answered = false;
    chosen = -1;
    score = 0;
    render();
  });

  render();
})();
