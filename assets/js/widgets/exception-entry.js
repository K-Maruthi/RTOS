(() => {
  'use strict';

  const root = document.getElementById('exception-animator');
  if (!root) return;

  const FRAME = [
    { name: 'xPSR', addr: '0x1F7C' },
    { name: 'PC', addr: '0x1F78' },
    { name: 'LR', addr: '0x1F74' },
    { name: 'R12', addr: '0x1F70' },
    { name: 'R3', addr: '0x1F6C' },
    { name: 'R2', addr: '0x1F68' },
    { name: 'R1', addr: '0x1F64' },
    { name: 'R0', addr: '0x1F60' }
  ];

  const STEPS = [
    {
      label: 'Step 1 / 5 · Instruction completes',
      narration: 'Thread mode runs on PSP. The current instruction finishes; the pending SysTick IRQ is only recognized at the next instruction boundary.',
      pushed: 0,
      mode: 'Thread · PSP',
      pc: '0x0800_1234',
      sp: '0x2000_1F80',
      irq: 'Pending',
      excReturn: '—'
    },
    {
      label: 'Step 2 / 5 · Hardware stacks the frame',
      narration: 'The core pushes the 8-register basic frame onto the Process Stack: xPSR, PC, LR, R12, R3, R2, R1, R0. SP drops by 32 bytes and stays 8-byte aligned.',
      pushed: 8,
      mode: 'Thread · PSP (entry)',
      pc: '0x0800_1234',
      sp: '0x2000_1F60',
      irq: 'Stacking',
      excReturn: '—'
    },
    {
      label: 'Step 3 / 5 · Vector fetch',
      narration: 'The exception number indexes the vector table, the handler address is loaded into PC, and LR receives EXC_RETURN = 0xFFFFFFFD (return to Thread mode on PSP).',
      pushed: 8,
      mode: 'Handler · MSP',
      pc: '0x0800_4A20',
      sp: '0x2000_4000',
      irq: 'Active',
      excReturn: '0xFFFFFFFD'
    },
    {
      label: 'Step 4 / 5 · ISR runs',
      narration: 'SysTick_Handler executes on the Main Stack (MSP). The task frame stays untouched on PSP while nested interrupts stack on MSP.',
      pushed: 8,
      mode: 'Handler · MSP',
      pc: '0x0800_4A2C',
      sp: '0x2000_3FE0',
      irq: 'Active',
      excReturn: '0xFFFFFFFD'
    },
    {
      label: 'Step 5 / 5 · EXC_RETURN unstacks',
      narration: 'On return, hardware pops the frame from PSP and restores PC and xPSR. Thread mode resumes exactly where it left off - the ISR looks like a function call that returned.',
      pushed: 0,
      mode: 'Thread · PSP',
      pc: '0x0800_1234',
      sp: '0x2000_1F80',
      irq: 'Returned',
      excReturn: 'resumed'
    }
  ];

  let step = 0;

  const stackEl = document.getElementById('exc-stack');
  const stateEl = document.getElementById('exc-state');
  const labelEl = document.getElementById('exc-step-label');
  const narrationEl = document.getElementById('exc-narration');
  const prevBtn = document.getElementById('exc-prev');
  const nextBtn = document.getElementById('exc-next');

  function render() {
    const current = STEPS[step];
    labelEl.textContent = current.label;
    narrationEl.textContent = current.narration;

    stackEl.innerHTML = FRAME.map((reg, i) => {
      const pushed = i < current.pushed;
      const isSp = pushed && i === current.pushed - 1;
      return `<div class="flex items-center justify-between rounded-sm border px-gutter-sm py-0.5 font-mono text-label-sm ${
        pushed
          ? 'border-light-primary bg-light-primary text-light-on-primary'
          : 'border-dashed border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant'
      } ${isSp ? 'ring-2 ring-light-secondary ring-offset-1' : ''}">
        <span>${reg.name}</span>
        <span>${pushed ? reg.addr : 'unused'}</span>
      </div>`;
    }).join('');

    stateEl.innerHTML = [
      ['Mode', current.mode],
      ['SP', current.sp],
      ['PC', current.pc],
      ['IRQ', current.irq],
      ['EXC_RETURN', current.excReturn]
    ].map(([key, value]) => `<div class="flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant py-0.5 last:border-0">
      <span class="text-light-on-surface-variant">${key}</span>
      <span class="font-bold text-light-on-surface">${value}</span>
    </div>`).join('');

    prevBtn.disabled = step === 0;
    nextBtn.disabled = step === STEPS.length - 1;
    prevBtn.className = step === 0
      ? 'px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant font-mono text-label-sm opacity-40'
      : 'px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change';
    nextBtn.className = step === STEPS.length - 1
      ? 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm opacity-40'
      : 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change';
  }

  prevBtn.addEventListener('click', () => {
    step = Math.max(0, step - 1);
    render();
  });

  nextBtn.addEventListener('click', () => {
    step = Math.min(STEPS.length - 1, step + 1);
    render();
  });

  document.getElementById('exc-fire').addEventListener('click', () => {
    step = 0;
    render();
  });

  render();
})();
