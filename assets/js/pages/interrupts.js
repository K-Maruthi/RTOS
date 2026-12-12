/* TickZero - Track 02: Interrupts & Context Switching */
// 1. Context Switch 4-Stage Interactive Anatomy
    let ctxStep = 1;
    const ctxStages = [
      {
        cycles: 'Step 1 of 4 · 0 cycles',
        sp: 'PSP → 0x2000_1F80',
        title: '1. SysTick sets PendSV pending bit',
        desc: 'When a 1ms SysTick interrupt determines a higher-priority task is ready, it does not switch tasks inside SysTick itself. Instead, it writes to ICSR.PENDSVSET so the switch defers until all higher-priority hardware ISRs finish.',
        mode: 'Handler Mode · MSP',
        code: 'SCB->ICSR = SCB_ICSR_PENDSVSET_Msk; // Defer switch to lowest IRQ priority',
        highlight: []
      },
      {
        cycles: 'Step 2 of 4 · 12 cycles',
        sp: 'PSP → 0x2000_1F60',
        title: '2. Hardware auto-stacks caller-saved registers',
        desc: 'On exception entry, the Cortex-M4 hardware core automatically pushes 8 words (xPSR, PC, LR, R12, R3, R2, R1, R0) onto Task_A\'s Process Stack (PSP) in parallel with fetching the PendSV vector.',
        mode: 'Exception Entry · Hardware',
        code: '// Automatic hardware push to PSP (32 bytes):\n// [xPSR, PC, LR, R12, R3, R2, R1, R0]',
        highlight: ['xPSR', 'PC', 'LR', 'R12', 'R3', 'R2', 'R1', 'R0']
      },
      {
        cycles: 'Step 3 of 4 · 21 cycles',
        sp: 'PSP → 0x2000_1F40',
        title: '3. PendSV saves R4–R11 & stores PSP in TCB_A',
        desc: 'PendSV reads PSP into R0, pushes callee-saved registers R4–R11 using STMDB, and writes the updated stack pointer into Task_A\'s Task Control Block (TCB_A->pxTopOfStack).',
        mode: 'PendSV_Handler · MSP',
        code: 'mrs   r0, psp\nstmdb r0!, {r4-r11}\nstr   r0, [r1]        ; Save PSP to TCB_A',
        highlight: ['R11', 'R10', 'R9', 'R8', 'R7', 'R6', 'R5', 'R4']
      },
      {
        cycles: 'Step 4 of 4 · 30 cycles (~178 ns)',
        sp: 'PSP → 0x2000_2B40 (Task_B)',
        title: '4. Load TCB_B & return via EXC_RETURN',
        desc: 'PendSV selects TCB_B, pops R4–R11 from Task_B\'s stack, updates PSP, and branches to EXC_RETURN (0xFFFFFFFD). Hardware automatically unstacks Task_B\'s R0–R3, PC, and xPSR.',
        mode: 'Thread Mode · Task_B PSP',
        code: 'ldr   r0, [r2]        ; Load TCB_B->pxTopOfStack\nldmia r0!, {r4-r11}\nmsr   psp, r0\nbx    lr              ; 0xFFFFFFFD -> Thread Mode',
        highlight: ['xPSR', 'PC', 'LR', 'R12', 'R3', 'R2', 'R1', 'R0', 'R11', 'R10', 'R9', 'R8', 'R7', 'R6', 'R5', 'R4']
      }
    ];

    const allRegs = [
      { name: 'xPSR', addr: '1F7C', hw: true },
      { name: 'PC', addr: '1F78', hw: true },
      { name: 'LR', addr: '1F74', hw: true },
      { name: 'R12', addr: '1F70', hw: true },
      { name: 'R3', addr: '1F6C', hw: true },
      { name: 'R2', addr: '1F68', hw: true },
      { name: 'R1', addr: '1F64', hw: true },
      { name: 'R0', addr: '1F60', hw: true },
      { name: 'R11', addr: '1F5C', hw: false },
      { name: 'R10', addr: '1F58', hw: false },
      { name: 'R9', addr: '1F54', hw: false },
      { name: 'R8', addr: '1F50', hw: false },
      { name: 'R7', addr: '1F4C', hw: false },
      { name: 'R6', addr: '1F48', hw: false },
      { name: 'R5', addr: '1F44', hw: false },
      { name: 'R4', addr: '1F40', hw: false }
    ];

    function setCtxStep(idx) {
      ctxStep = idx;
      const s = ctxStages[idx];
      document.getElementById('ctx-cycles').textContent = s.cycles;
      document.getElementById('ctx-sp-label').textContent = s.sp;
      document.getElementById('ctx-title').textContent = s.title;
      document.getElementById('ctx-desc').textContent = s.desc;
      document.getElementById('ctx-mode-badge').textContent = s.mode;
      document.getElementById('ctx-code').textContent = s.code;

      for (let i = 0; i < 4; i++) {
        const tab = document.getElementById(`ctx-tab-${i}`);
        if (i === idx) {
          tab.className = 'text-left p-gutter-md rounded-md border border-light-primary bg-light-surface-container-lowest flex flex-col gap-gutter-xs transition-colors duration-state-change shadow-sm';
        } else {
          tab.className = 'text-left p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-xs transition-colors duration-state-change hover:border-light-primary';
        }
      }

      document.getElementById('ctx-stack-grid').innerHTML = allRegs.map(reg => {
        const active = s.highlight.includes(reg.name);
        return `
          <div class="px-gutter-sm py-gutter-xs rounded-sm border font-mono text-label-sm flex items-center justify-between tabular-nums ${active ? 'bg-light-primary text-light-on-primary border-light-primary' : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant'}">
            <span>${reg.name}</span>
            <span>${reg.hw ? 'HW' : 'SW'} · ${reg.addr}</span>
          </div>
        `;
      }).join('');
    }

    function nextCtxStep() {
      setCtxStep((ctxStep + 1) % 4);
    }

    // 2. Interrupt Service Routine Visualizer
    const isrScenarios = {
      deferred: {
        verdict: '1.42 µs · Safe',
        verdictClass: 'font-mono text-label-sm text-success font-bold',
        regs: [
          { k: 'CPU Mode', v: 'Handler (MSP)' },
          { k: 'IPSR', v: 'IRQ #37 (UART)' },
          { k: 'BASEPRI', v: '0x00 (Unmasked)' },
          { k: 'PendSV', v: 'Pending (Yield)' }
        ],
        cycles: [
          { w: '28%', label: '12c Entry', c: 'bg-light-primary text-light-on-primary' },
          { w: '44%', label: '18c Notify', c: 'bg-light-secondary text-light-on-secondary' },
          { w: '28%', label: '12c Exit', c: 'bg-light-primary-container text-light-on-primary-container' }
        ],
        cyclesCap: '12 cyc Entry + 18 cyc Notify + 12 cyc Exit = 42 cyc (@168MHz ≈ 250ns)',
        flowBadge: 'xHigherPriorityTaskWoken = pdTRUE',
        tracks: [
          { name: 'UART_RX_ISR', blocks: [{ s: 18, w: 12, l: 'NOTIFY', c: 'bg-light-secondary text-light-on-secondary' }] },
          { name: 'PendSV', blocks: [{ s: 30, w: 8, l: 'CTX', c: 'bg-light-surface-container-high text-light-on-surface' }] },
          { name: 'Task_Parser (P3)', blocks: [{ s: 38, w: 42, l: 'PROCESS PACKET', c: 'bg-light-primary text-light-on-primary' }] },
          { name: 'Task_Main (P1)', blocks: [{ s: 0, w: 18, l: 'RUN', c: 'bg-light-primary-container text-light-on-primary-container' }, { s: 80, w: 20, l: 'RESUME', c: 'bg-light-primary-container text-light-on-primary-container' }] }
        ],
        codeTag: 'Non-blocking FromISR',
        code: `void UART_RX_IRQHandler(void) {\n  BaseType_t xWoken = pdFALSE;\n  vTaskNotifyGiveFromISR(xParserTask, &xWoken);\n  portYIELD_FROM_ISR(xWoken); // Sets PendSV if P3 > P1\n}`,
        rightDesc: 'The ISR only latches the hardware byte and wakes Task_Parser via vTaskNotifyGiveFromISR(). Heavy parsing runs in Thread Mode where it can be preempted safely.'
      },
      nested: {
        verdict: 'Tail-Chained · -12 cyc',
        verdictClass: 'font-mono text-label-sm text-light-primary font-bold',
        regs: [
          { k: 'CPU Mode', v: 'Handler (Nested)' },
          { k: 'IPSR', v: 'IRQ #12 (DMA_TC)' },
          { k: 'NVIC Pri', v: 'DMA(1) > UART(2)' },
          { k: 'Stacking', v: 'Tail-Chained (6c)' }
        ],
        cycles: [
          { w: '24%', label: '12c Entry', c: 'bg-light-primary text-light-on-primary' },
          { w: '36%', label: 'DMA Preempt', c: 'bg-light-secondary text-light-on-secondary' },
          { w: '16%', label: '6c Tail', c: 'bg-light-primary-container text-light-on-primary-container' },
          { w: '24%', label: '12c Exit', c: 'bg-light-primary text-light-on-primary' }
        ],
        cyclesCap: 'Tail-chaining skips redundant unstack/restack between ISRs (saves 12 cycles)',
        flowBadge: 'NVIC Preemption + Tail-Chaining',
        tracks: [
          { name: 'DMA_TC_ISR (P1)', blocks: [{ s: 28, w: 16, l: 'DMA PREEMPT', c: 'bg-light-primary text-light-on-primary' }] },
          { name: 'UART_RX_ISR (P2)', blocks: [{ s: 16, w: 12, l: 'P1', c: 'bg-light-secondary text-light-on-secondary' }, { s: 44, w: 14, l: 'TAIL', c: 'bg-light-secondary text-light-on-secondary' }] },
          { name: 'Task_Main (P1)', blocks: [{ s: 0, w: 16, l: 'RUN', c: 'bg-light-primary-container text-light-on-primary-container' }, { s: 58, w: 42, l: 'RESUME', c: 'bg-light-primary-container text-light-on-primary-container' }] }
        ],
        codeTag: 'Hardware NVIC Nesting',
        code: `// DMA_TC (Pri 1) preempts UART_RX (Pri 2) on MSP.\n// On DMA_TC return, NVIC tail-chains back to UART_RX\n// in 6 cycles without popping R0-R3, PC, xPSR.`,
        rightDesc: 'Because DMA_TC has a numerically lower NVIC priority (1 < 2), it preempts UART_RX mid-execution and uses hardware tail-chaining to resume without re-stacking.'
      },
      antipattern: {
        verdict: 'FAULT · 420 µs jitter',
        verdictClass: 'font-mono text-label-sm text-light-error font-bold',
        regs: [
          { k: 'CPU Mode', v: 'Handler (Stalled)' },
          { k: 'IPSR', v: 'IRQ #37 (Blocked)' },
          { k: 'Lower IRQs', v: 'Starved (420µs)' },
          { k: 'RTOS Tick', v: 'Delayed!' }
        ],
        cycles: [
          { w: '15%', label: '12c', c: 'bg-light-primary text-light-on-primary' },
          { w: '75%', label: '420 µs JSON/printf inside ISR!', c: 'bg-light-error text-light-on-error' },
          { w: '10%', label: 'Exit', c: 'bg-light-primary text-light-on-primary' }
        ],
        cyclesCap: 'Anti-pattern: blocking/looping in Handler Mode starves SysTick & lower IRQs',
        flowBadge: 'Motor_PWM_ISR Missed Deadline',
        tracks: [
          { name: 'UART_RX_ISR (P2)', blocks: [{ s: 12, w: 68, l: 'HEAVY PARSE + PRINTF IN ISR', c: 'bg-light-error text-light-on-error' }] },
          { name: 'SysTick (P15)', blocks: [{ s: 80, w: 8, l: 'LATE', c: 'bg-light-secondary text-light-on-secondary' }] },
          { name: 'Task_Motor (P3)', blocks: [{ s: 0, w: 12, l: 'RUN', c: 'bg-light-primary text-light-on-primary' }, { s: 88, w: 12, l: 'STARVED', c: 'bg-light-surface-container-high text-light-on-surface-variant' }] }
        ],
        codeTag: 'Anti-Pattern (Do Not Ship)',
        code: `void UART_RX_IRQHandler(void) {\n  parse_json_frame(rx_buf); // BAD: 420us in Handler Mode!\n  printf("OK\\n");           // BAD: UART TX spin-wait in ISR\n}`,
        rightDesc: 'Executing loops, printf(), or blocking calls inside an ISR starves SysTick and all equal/lower-priority interrupts, breaking real-time determinism.'
      }
    };

    function setIsrScenario(key) {
      ['deferred', 'nested', 'antipattern'].forEach(k => {
        const btn = document.getElementById(`isr-tab-${k}`);
        if (k === key) {
          btn.setAttribute('aria-selected', 'true');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change';
        } else {
          btn.setAttribute('aria-selected', 'false');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
        }
      });

      const s = isrScenarios[key];
      const vPill = document.getElementById('isr-verdict-pill');
      vPill.textContent = s.verdict;
      vPill.className = s.verdictClass;

      document.getElementById('isr-registers').innerHTML = s.regs.map(r => `
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">${r.k}</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold">${r.v}</span>
        </div>
      `).join('');

      document.getElementById('isr-cycles-bar').innerHTML = s.cycles.map(c => `
        <div class="h-full rounded-sm ${c.c} font-mono text-label-sm flex items-center justify-center overflow-hidden" style="width:${c.w}">
          <span class="truncate px-1">${c.label}</span>
        </div>
      `).join('');
      document.getElementById('isr-cycles-caption').textContent = s.cyclesCap;
      document.getElementById('isr-flow-badge').textContent = s.flowBadge;

      document.getElementById('isr-flow-tracks').innerHTML = s.tracks.map(t => `
        <div class="grid grid-cols-12 items-center gap-gutter-sm">
          <span class="col-span-4 sm:col-span-3 font-mono text-label-sm text-light-on-surface truncate">${t.name}</span>
          <div class="col-span-8 sm:col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
            ${t.blocks.map(b => `<div class="absolute top-1 bottom-1 rounded-sm ${b.c} font-mono text-label-sm flex items-center justify-center overflow-hidden" style="left:${b.s}%;width:${b.w}%"><span class="truncate px-1">${b.l}</span></div>`).join('')}
          </div>
        </div>
      `).join('');

      document.getElementById('isr-code-tag').textContent = s.codeTag;
      document.getElementById('isr-code-block').textContent = s.code;
      document.getElementById('isr-right-desc').textContent = s.rightDesc;
    }

    setCtxStep(1);
    setIsrScenario('deferred');
