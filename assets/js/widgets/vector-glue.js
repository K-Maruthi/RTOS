(() => {
  'use strict';

  const root = document.getElementById('vector-glue');
  if (!root) return;

  const EXCEPTIONS = [
    { vector: 'SVC_Handler', port: 'vPortSVCHandler' },
    { vector: 'PendSV_Handler', port: 'xPortPendSVHandler' },
    { vector: 'SysTick_Handler', port: 'xPortSysTickHandler' }
  ];

  const STATES = ['mapped', 'duplicate', 'dangling'];
  const STATE_LABEL = {
    mapped: 'port handler',
    duplicate: 'strong vendor copy',
    dangling: 'Default_Handler'
  };

  const mapping = [0, 0, 0];
  let compiler = 'gcc';
  let ramTable = false;

  const rowsEl = document.getElementById('vector-rows');
  const statusEl = document.getElementById('vector-status');
  const codeEl = document.getElementById('vector-code');
  const noteEl = document.getElementById('vector-note');
  const ramEl = document.getElementById('vector-ram');

  const ISR_SNIPPET = {
    gcc: `/* Application ISR - GCC / Clang */
void __attribute__((interrupt)) USART1_Handler(void) {
    BaseType_t woken = pdFALSE;
    xSemaphoreGiveFromISR(uartSem, &woken);
    portYIELD_FROM_ISR(woken);
}`,
    iar: `/* Application ISR - IAR */
#pragma vector = USART1_IRQn
__interrupt void USART1_Handler(void) {
    BaseType_t woken = pdFALSE;
    xSemaphoreGiveFromISR(uartSem, &woken);
    portYIELD_FROM_ISR(woken);
}`,
    tasking: `/* Application ISR - TASKING */
void __interrupt(USART1_IRQn) USART1_Handler(void) {
    BaseType_t woken = pdFALSE;
    xSemaphoreGiveFromISR(uartSem, &woken);
    portYIELD_FROM_ISR(woken);
}`
  };

  function rowState(i) {
    return STATES[mapping[i]];
  }

  function verdict() {
    if (mapping.some((value) => STATES[value] === 'duplicate')) {
      return { text: 'DUPLICATE HANDLER - the port never runs', tone: 'text-light-error' };
    }
    if (mapping.some((value) => STATES[value] === 'dangling')) {
      return { text: 'DANGLING VECTOR - default handler spins', tone: 'text-light-error' };
    }
    return { text: 'WIRED - all kernel exceptions reach the port', tone: 'text-success' };
  }

  function buildCode() {
    const macros = `/* FreeRTOSConfig.h - bind CMSIS names to port handlers */
#define vPortSVCHandler       SVC_Handler
#define xPortPendSVHandler    PendSV_Handler
#define xPortSysTickHandler   SysTick_Handler`;

    const relocate = ramTable
      ? `\n\n/* Relocate the table and tell the core where it lives */
extern uint32_t __Vectors[];
memcpy((void *)0x20000000UL, __Vectors, VECTOR_TABLE_SIZE);
SCB->VTOR = 0x20000000UL;
__DSB();
__ISB();`
      : '';

    const broken = mapping.some((value) => STATES[value] !== 'mapped')
      ? '\n\n/* WARNING: this mapping does not match the vector table above. */'
      : '';

    return `${macros}${relocate}\n\n${ISR_SNIPPET[compiler]}${broken}`;
  }

  function render() {
    rowsEl.innerHTML = EXCEPTIONS.map((item, i) => {
      const state = rowState(i);
      const ok = state === 'mapped';
      const target = state === 'mapped' ? item.port : state === 'duplicate' ? item.vector : 'Default_Handler';
      return `<button type="button" data-vector-row="${i}" aria-pressed="${ok}" class="flex flex-wrap items-center justify-between gap-gutter-sm rounded border p-gutter-sm text-left transition-colors duration-state-change ${
        ok
          ? 'border-light-primary bg-light-surface-container-lowest'
          : 'border-light-error bg-light-error-container'
      }">
        <span class="font-mono text-label-sm ${ok ? 'text-light-primary' : 'text-light-error'}">${item.vector}</span>
        <span class="font-mono text-label-sm text-light-on-surface-variant">→ ${target}()</span>
        <span class="font-mono text-label-sm ${ok ? 'text-success' : 'text-light-error'}">${ok ? 'OK' : STATE_LABEL[state]}</span>
      </button>`;
    }).join('');

    const result = verdict();
    statusEl.textContent = result.text;
    statusEl.className = `font-mono text-label-sm font-bold ${result.tone}`;
    codeEl.textContent = buildCode();

    const broken = mapping.some((value) => STATES[value] !== 'mapped');
    noteEl.textContent = broken
      ? 'Click a row to cycle its wiring. A duplicate definition means the startup file wins and the kernel handlers are never entered; a dangling vector means the core jumps to Default_Handler and loops. Both look like a hang with no kernel activity.'
      : ramTable
        ? 'All three exceptions are bound by macro, so the startup file needs no edits. The RAM table is copied and VTOR updated with a DSB/ISB pair so no interrupt can observe a half-written table.'
        : 'All three exceptions are bound by macro, so the vendor startup file can be regenerated safely. The compiler buttons only change the application ISR spelling - the kernel wiring stays the same.';

    root.querySelectorAll('[data-vector-compiler]').forEach((button) => {
      const on = button.dataset.vectorCompiler === compiler;
      button.setAttribute('aria-pressed', String(on));
      button.className = on
        ? 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm'
        : 'px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary';
    });
  }

  root.addEventListener('click', (event) => {
    const compilerButton = event.target.closest('[data-vector-compiler]');
    if (compilerButton) {
      compiler = compilerButton.dataset.vectorCompiler;
      render();
      return;
    }

    const row = event.target.closest('[data-vector-row]');
    if (row) {
      const i = Number(row.dataset.vectorRow);
      mapping[i] = (mapping[i] + 1) % STATES.length;
      render();
    }
  });

  if (ramEl) {
    ramEl.addEventListener('change', () => {
      ramTable = ramEl.checked;
      render();
    });
  }

  render();
})();
