module.exports = {
  num: '05',
  title: 'Interrupts & ISRs',
  summary: 'NVIC anatomy, ISR constraints, FromISR handoffs, deferred processing and the priority-configuration traps that corrupt kernels.',
  lab: { href: '../../interrupts.html', label: 'Module 05 lab page' },
  lessons: [
    // ------------------------------------------------------------------
    // 5.1
    // ------------------------------------------------------------------
    {
      id: '5.1',
      slug: '5-1-interrupt-anatomy',
      title: 'Interrupt Anatomy: NVIC, Vector Table, Priorities',
      subtitle: 'Trace the hardware sequence from trigger to handler - and the inverted priority numbering that trips everyone once.',
      minutes: 15,
      objectives: [
        'Trace the hardware sequence from trigger to handler',
        'Read a vector table and configure NVIC priorities',
        "Explain Cortex-M's inverted priority numbering"
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'What the hardware does for you',
          html: `<p>When a peripheral raises an interrupt line on a Cortex-M, this happens <strong>in hardware</strong>, with no code of yours involved:</p>
<ol>
  <li><strong>Finish the current instruction</strong> (or abandon a multi-cycle one - it restarts later).</li>
  <li><strong>Stacking</strong>: the CPU pushes <code>xPSR, PC, LR, R12, R3, R2, R1, R0</code> onto the current stack - 8 words, automatic, about 12 cycles.</li>
  <li><strong>Vector fetch</strong>: the CPU reads the handler address from the <strong>vector table</strong> (an array of function pointers at the base of flash, indexed by interrupt number) and jumps.</li>
  <li>Your ISR runs. On <code>BX LR</code> with the special <code>EXC_RETURN</code> value, the hardware <strong>unstacks</strong> everything and resumes the interrupted code exactly where it left off.</li>
</ol>
<p>Two hardware niceties: <strong>tail-chaining</strong> (back-to-back interrupts skip the unstack/restack in between) and <strong>late arrival</strong> (a higher-priority interrupt arriving during stacking preempts <em>before</em> the first handler runs).</p>`
        },
        {
          type: 'prose',
          title: 'NVIC priorities - the mind-bender',
          html: `<p>The Nested Vectored Interrupt Controller gives each interrupt a priority. On Cortex-M: <strong>numerically lower = logically more urgent.</strong> Priority 0 preempts everything. This is the <em>opposite</em> of task priorities in FreeRTOS, where a bigger number is more urgent.</p>`
        },
        {
          type: 'table',
          head: ['', 'Bigger number = more urgent?'],
          rows: [
            ['Task priorities (FreeRTOS)', 'Yes'],
            ['Interrupt priorities (NVIC)', '<strong>No - smaller is more urgent</strong>']
          ]
        },
        {
          type: 'prose',
          html: `<p>Also: most MCUs implement only the <strong>high bits</strong> of the 8-bit priority field. With 4 bits you get 16 levels (0–15); writing priority <code>5</code> to the hardware register actually programs <code>0x50</code>. Lesson 5.5 turns that into a debugging war story.</p>`
        },
        {
          type: 'prose',
          title: "FreeRTOS's own interrupts",
          html: `<ul>
  <li><strong>SysTick</strong> - the RTOS tick: time slicing and delays.</li>
  <li><strong>PendSV</strong> - context switches happen here, deliberately at the <strong>lowest</strong> interrupt priority so no ISR is ever interrupted by a context switch.</li>
  <li><strong>SVC</strong> - used once, to start the first task.</li>
</ul>`
        },
        {
          type: 'lab',
          tag: 'Context Switch & ISR Visualizer',
          title: 'See exception entry and the switch',
          description: 'Step through a Cortex-M context switch and the ISR scenarios (deferred, nested, heavy-ISR anti-pattern).',
          href: '../../interrupts.html'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Stacking/unstacking is automatic; your ISR starts with registers already saved.</li>
  <li>NVIC: lower number = higher urgency. Tasks: higher number = higher urgency. Never mix these up.</li>
  <li>PendSV at lowest priority is how FreeRTOS keeps ISRs sacred.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'irq-latency',
          title: 'Interrupt Latency Simulator',
          hint: 'Toggle the latency contributors',
          script: 'widgets/irq-latency.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center gap-gutter-xs">
    <button type="button" data-irq-opt="hpIsr" aria-pressed="false" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Higher-priority ISR in flight</button>
    <button type="button" data-irq-opt="critical" aria-pressed="false" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Kernel critical section</button>
    <button type="button" data-irq-opt="tail" aria-pressed="false" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Tail-chained exit</button>
  </div>

  <div class="flex flex-col gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
    <div class="flex items-center justify-between font-mono text-label-sm text-light-on-surface-variant">
      <span>IRQ assertion → first instruction of your ISR</span>
      <span id="irq-total" class="font-bold text-light-primary tabular-nums">12 cycles · 0.07 µs</span>
    </div>
    <div id="irq-bar" class="flex h-8 items-stretch gap-0.5 overflow-hidden rounded-sm"></div>
    <div id="irq-legend" class="flex flex-wrap items-center gap-gutter-md font-mono text-label-sm text-light-on-surface-variant"></div>
  </div>

  <p id="irq-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Which registers are pushed automatically on exception entry?',
              a: 'xPSR, PC, LR, R12 and R0–R3. R4–R11 are saved by software only if needed - part of a context switch.'
            },
            {
              q: 'On Cortex-M, the most urgent NVIC priority is:',
              a: '0.'
            },
            {
              q: 'PendSV is set to the lowest priority so that:',
              a: 'Context switches never interrupt an ISR.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 5.2
    // ------------------------------------------------------------------
    {
      id: '5.2',
      slug: '5-2-isr-constraints',
      title: 'ISR Constraints: What You May and May Not Do',
      subtitle: 'Five rules, each with a reason - and the ISR job description that follows from them.',
      minutes: 11,
      objectives: [
        'State the ISR rules and the reasons behind each',
        'Recognize illegal patterns in code review'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The rules, and why',
          html: `<p><strong>Rule 1 - Never block.</strong> An ISR is not a task. There is no scheduler context to suspend, no timeout that can fire while you are "waiting". <code>xQueueReceive(..., portMAX_DELAY)</code> inside an ISR is not slow - it is <em>undefined</em>. (FreeRTOS ports will <code>configASSERT</code> if you try.)</p>
<p><strong>Rule 2 - Only <code>FromISR</code> API variants.</strong> Regular API functions manipulate kernel state assuming task context. The <code>FromISR</code> family exists for interrupt context; anything else is off-limits.</p>
<p><strong>Rule 3 - Keep it short.</strong> While your ISR runs, every equal-or-lower-priority interrupt is masked. A 100 µs ISR is 100 µs of added latency for the rest of the system - including the <em>hard real-time</em> interrupt you forgot about.</p>
<p><strong>Rule 4 - No printf, no malloc.</strong> Not illegal - worse: slow, non-reentrant (your task might be mid-<code>printf</code> when the ISR fires) and giant. Corrupt output on a good day.</p>
<p><strong>Rule 5 - Beware floating point.</strong> Cortex-M4F lazily stacks FP registers. An ISR doing float math can force a large context save, inflating worst-case latency for <em>every</em> interrupt.</p>`
        },
        {
          type: 'prose',
          title: 'The ISR job description',
          html: `<p>Capture. Acknowledge. <strong>Wake a task.</strong> Get out. (Forgetting step 2 is a classic: the interrupt line stays asserted and the CPU re-enters the ISR forever - a hung system that "does nothing".)</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'an exemplary ISR',
          code: `void vDmaISR(void) {
    BaseType_t hp = pdFALSE;

    uint32_t status = DMA->ISR;      // 1. Read status / capture data FAST
    DMA->IFCR = status;              // 2. Acknowledge/clear the interrupt source

    vTaskNotifyGiveFromISR(xDmaTask, &hp);  // 3. Hand off to a task
    portYIELD_FROM_ISR(hp);          // 4. Done. ~microseconds total.
}`
        },
        {
          type: 'prose',
          title: 'Worked example: budget an ISR',
          html: `<p>A motor encoder interrupt fires 20,000 times per second. Suppose the handler takes 4 µs to read the counter, clear the flag and notify the control task.</p>
<ol>
  <li>CPU time per second = 20,000 × 4 µs = 80,000 µs = 80 ms.</li>
  <li>That is 80 ms of every 1,000 ms, or <strong>8% of the CPU</strong> - before the control task has done any work.</li>
  <li>Each run also masks equal-or-lower-priority interrupts for 4 µs. If another ISR has a 10 µs latency budget, one collision with this handler consumes 40% of that budget.</li>
</ol>
<p>Now suppose someone adds a <code>printf</code> that takes 60 µs. The handler becomes 64 µs, so the demand is 20,000 × 64 µs = 1.28 s of work per second - more than the CPU can supply, and the system stops keeping up. "Keep it short" is a CPU-budget calculation, and the budget must use the worst-case path, not the typical one.</p>`
        },
        {
          type: 'lab',
          tag: 'ISR Flow Visualizer',
          title: 'Compare healthy and heavy ISRs',
          description: 'Switch between the deferred, nested and heavy-ISR scenarios to see execution flow, cycle breakdown and the anti-pattern.',
          href: '../../interrupts.html#isr-visualizer'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>ISRs: never block, <code>FromISR</code> APIs only, microseconds of work, no printf/malloc.</li>
  <li>Always clear the interrupt source.</li>
  <li>The real work belongs in a task - the next lessons are about the handoff.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: "Why can't an ISR block on a queue?",
              a: 'Blocking requires task context - an ISR has nothing to suspend.'
            },
            {
              q: 'Forgetting to clear the interrupt flag typically causes:',
              a: 'Immediate re-entry - the CPU spins in the ISR forever.'
            },
            {
              q: 'Which is acceptable in an ISR?',
              a: 'xTaskNotifyGiveFromISR.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 5.3
    // ------------------------------------------------------------------
    {
      id: '5.3',
      slug: '5-3-fromisr-apis',
      title: 'FromISR APIs & portYIELD_FROM_ISR',
      subtitle: 'The three-line protocol that hands work from interrupt context to the scheduler.',
      minutes: 13,
      objectives: [
        'Use the xHigherPriorityTaskWoken protocol correctly',
        'Explain when the context switch actually happens',
        'List the FromISR API family'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The sacred incantation',
          html: `<p>Every <code>FromISR</code> interaction follows the same three-line shape. Learn the shape once, then focus on the <em>why</em>:</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `void vExtiISR(void) {
    BaseType_t xHigherPriorityTaskWoken = pdFALSE;     // 1. init to pdFALSE

    xSemaphoreGiveFromISR(xSyncSem, &xHigherPriorityTaskWoken);  // 2. API may set it

    portYIELD_FROM_ISR(xHigherPriorityTaskWoken);      // 3. act on it
}`
        },
        {
          type: 'prose',
          title: "What's happening",
          html: `<p>Your <code>Give</code> may have unblocked a task with higher priority than the one the ISR interrupted. By the priority law, the system should switch to it <em>immediately</em>. But an ISR cannot just switch - so the API does not switch; it <strong>writes <code>pdTRUE</code> into your flag</strong> as a message: <em>"a switch is warranted."</em> <code>portYIELD_FROM_ISR</code> consumes that message and requests the context switch, which actually happens as the ISR exits (via PendSV, lowest priority - after all pending ISRs drain).</p>`
        },
        {
          type: 'prose',
          title: 'The subtle bug everyone writes once',
          html: `<p>Folklore says the flag must be reset between calls. The actual rule is simpler: initialize once to <code>pdFALSE</code>, pass it to every <code>FromISR</code> call, yield once at the end. Sticky <code>pdTRUE</code> is by design - a switch is still warranted.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'wrong-ish vs. canonical',
          code: `// Canonical: one flag per ISR, checked ONCE at the end
BaseType_t hp = pdFALSE;
xSemaphoreGiveFromISR(semA, &hp);
xQueueSendFromISR(queueB, &item, &hp);
portYIELD_FROM_ISR(hp);   // pdTRUE is sticky and that is OK`
        },
        {
          type: 'table',
          title: 'The family',
          head: ['API', 'Use'],
          rows: [
            ['<code>xSemaphoreGiveFromISR</code>', 'Signal a task'],
            ['<code>xQueueSendFromISR</code> / <code>xQueueReceiveFromISR</code>', 'Move data'],
            ['<code>vTaskNotifyGiveFromISR</code> / <code>xTaskNotifyFromISR</code>', 'Fastest signal'],
            ['<code>xStreamBufferSendFromISR</code>', 'Byte streams'],
            ['<code>xTimerPendFunctionCallFromISR</code>', 'Defer an arbitrary function to the daemon task'],
            ['<code>xEventGroupSetBitsFromISR</code>', 'Deferred via the daemon task - not truly immediate']
          ]
        },
        {
          type: 'lab',
          tag: 'Context Switch Stepper',
          title: 'Where the yield actually lands',
          description: 'Step the hardware/PendSV stages and see the switch happen at ISR exit rather than mid-handler.',
          href: '../../interrupts.html#context-switch'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li><code>FromISR</code> APIs never switch context directly - they report via <code>xHigherPriorityTaskWoken</code>.</li>
  <li><code>portYIELD_FROM_ISR</code> turns that report into a PendSV request at ISR exit.</li>
  <li>One flag, init <code>pdFALSE</code>, yield once, at the end.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'xHigherPriorityTaskWoken is set to pdTRUE when:',
              a: 'The FromISR call unblocked a task with priority above the interrupted one.'
            },
            {
              q: 'When does the actual context switch occur after portYIELD_FROM_ISR?',
              a: 'At ISR exit, via the lowest-priority PendSV exception.'
            },
            {
              q: 'Which FromISR call is deferred through the timer daemon task rather than executed directly?',
              a: 'xEventGroupSetBitsFromISR - a notorious gotcha for latency-critical signaling.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 5.4
    // ------------------------------------------------------------------
    {
      id: '5.4',
      slug: '5-4-deferred-processing',
      title: 'Deferred Interrupt Processing',
      subtitle: 'Top half captures, bottom half computes - and the handler task priority is load-bearing.',
      minutes: 12,
      objectives: [
        'Split interrupt work into top half / bottom half',
        'Prioritize handler tasks correctly',
        'Choose between a dedicated task and the daemon task'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Top half / bottom half',
          html: `<p>Borrowed from Linux driver lore, universal in RTOS design:</p>
<ul>
  <li><strong>Top half (the ISR):</strong> the absolute minimum - capture volatile data, clear the flag, record what happened. Measured in microseconds.</li>
  <li><strong>Bottom half (a task):</strong> everything else - parsing, filtering, logging, talking to other subsystems. Runs in task context: can block, can <code>printf</code>, can take its time (within its deadline).</li>
</ul>`
        },
        {
          type: 'code',
          lang: 'TEXT',
          code: `Interrupt fires
   │
   ▼
┌─ ISR (top half) ─────────┐     ┌─ Handler task (bottom half) ──┐
│ read DR, clear flag      │ ──▶ │ parse frame, update state,    │
│ notify/give → get out    │     │ reply, log                    │
└──────────────────────────┘     └───────────────────────────────┘
        µs                                   as long as the deadline allows`
        },
        {
          type: 'prose',
          title: 'The priority that makes it real-time',
          html: `<p>The whole scheme has one load-bearing detail: <strong>the handler task must be among the highest-priority tasks in the system.</strong> The interrupt is urgent; its <em>consequences</em> are equally urgent. If a medium-priority task can delay the handler, you have recreated priority inversion with extra steps.</p>
<p>The sequence that makes it work: ISR ends → <code>portYIELD_FROM_ISR</code> → handler (highest-priority ready task) runs <strong>immediately</strong> - often faster than the interrupted task would have resumed. Total interrupt-to-processing latency can be <em>lower</em> than doing the work in the ISR, because the ISR no longer blocks other interrupts while crunching.</p>`
        },
        {
          type: 'prose',
          title: 'Alternative: the timer daemon task',
          html: `<p><code>xTimerPendFunctionCallFromISR(callback, param1, param2, &amp;hp)</code> queues an arbitrary function to run in the <strong>daemon task</strong> context. No dedicated task needed.</p>`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'The daemon is a shared resource',
          html: `<p>Every deferred function, every timer callback, every <code>xEventGroupSetBitsFromISR</code> in the system executes in the <em>same</em> daemon task. One slow callback delays everyone. Daemon priority (<code>configTIMER_TASK_PRIORITY</code>) is therefore a system-wide tuning knob. Rule: daemon callbacks must be as disciplined as ISRs.</p>`
        },
        {
          type: 'lab',
          tag: 'Deferred ISR Flow',
          title: 'Inspect the handoff',
          description: 'The ISR scenario panel shows notify → PendSV → task processing on one timeline, with cycle counts.',
          href: '../../interrupts.html#isr-visualizer'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Top half captures, bottom half computes.</li>
  <li>Handler tasks must be near-top priority or the deferral defeats itself.</li>
  <li>The daemon task is convenient but shared - treat its callbacks like mini-ISRs.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'deferred-pipeline',
          title: 'Deferred Processing Pipeline',
          hint: 'Compare work-in-ISR with work-in-task',
          script: 'widgets/deferred-pipeline.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div role="tablist" aria-label="Processing strategy" class="inline-flex gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-xs">
      <button type="button" data-defer-mode="isr" aria-selected="false" class="px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface">Work in ISR</button>
      <button type="button" data-defer-mode="task" aria-selected="true" class="px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change">Defer to task</button>
    </div>
    <span id="defer-badge" class="font-mono text-label-sm font-bold text-light-primary tabular-nums">max ISR: 0.3 ms</span>
  </div>

  <div class="flex flex-col gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
    <div class="grid grid-cols-[110px_1fr] items-center gap-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface">ISRs</span>
      <div class="relative h-8 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest"><div id="defer-isr-lane" class="absolute inset-0"></div></div>
    </div>
    <div class="grid grid-cols-[110px_1fr] items-center gap-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface">Handler task</span>
      <div class="relative h-8 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest"><div id="defer-task-lane" class="absolute inset-0"></div></div>
    </div>
    <div class="grid grid-cols-[110px_1fr] gap-gutter-sm font-mono text-label-sm text-light-on-surface-variant tabular-nums">
      <span></span>
      <div class="flex justify-between"><span>0 ms</span><span>25</span><span>50</span><span>75</span><span>100 ms</span></div>
    </div>
  </div>

  <div id="defer-metrics" class="grid grid-cols-2 gap-gutter-xs sm:grid-cols-4"></div>
  <p id="defer-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'The main benefit of deferred processing is:',
              a: 'Short ISRs, which means low latency for all other interrupts.'
            },
            {
              q: 'The handler task should have:',
              a: 'One of the highest task priorities.'
            },
            {
              q: 'A 5 ms function pended to the timer daemon task will:',
              a: 'Delay every other timer callback and deferred function.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 5.5
    // ------------------------------------------------------------------
    {
      id: '5.5',
      slug: '5-5-nesting-and-config',
      title: 'Interrupt Nesting & Priority Configuration Pitfalls',
      subtitle: 'configMAX_SYSCALL_INTERRUPT_PRIORITY, bit shifting, and the corruption that shows up minutes later.',
      minutes: 14,
      objectives: [
        'Explain configMAX_SYSCALL_INTERRUPT_PRIORITY and why it exists',
        'Configure NVIC priorities correctly despite bit-shifting',
        'Diagnose the symptoms of misconfiguration'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The most misconfigured line in FreeRTOS',
          html: `<p><code>#define configMAX_SYSCALL_INTERRUPT_PRIORITY 5</code> (logical priority).</p>
<p><strong>The rule:</strong> an ISR may call <code>FromISR</code> APIs <strong>only if</strong> its NVIC priority is <em>numerically ≥</em> this value (logically equal or lower urgency). Interrupts more urgent than this threshold must never touch the RTOS API.</p>
<p><strong>Why it exists:</strong> FreeRTOS masks interrupts during critical sections - but only <em>those that could call the API</em>. Interrupts above the syscall threshold stay <strong>completely unmasked</strong>, giving a band of zero-jitter interrupts for hard real-time needs (motor PWM, fast control loops). The price: that band is on its own - no kernel services, not even a semaphore give.</p>`
        },
        {
          type: 'prose',
          title: 'The bit-shifting trap',
          html: `<p>Cortex-M implements only the <strong>high bits</strong> of the 8-bit priority register. With 4 implemented bits, logical priority <code>5</code> is stored as <code>0x50</code>. Hence two defines that must agree:</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `#define configPRIO_BITS                        4
#define configLIBRARY_MAX_SYSCALL_INTERRUPT_PRIORITY   5
#define configMAX_SYSCALL_INTERRUPT_PRIORITY  (5 << (8 - configPRIO_BITS))  // 0x50`
        },
        {
          type: 'prose',
          html: `<p>And use the CMSIS helper, never raw registers:</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `NVIC_SetPriority(USART1_IRQn, 6);   // CMSIS shifts for you - this is "logical 6"
// USART1_IRQn at logical 6 ≥ 5 → may call FromISR APIs

NVIC_SetPriority(TIM2_IRQn,   3);   // urgent control loop - NO RTOS calls allowed`
        },
        {
          type: 'callout',
          tone: 'danger',
          title: 'Symptoms of getting this wrong',
          html: `<p>An API-calling ISR at priority 0–4 (above the syscall threshold) corrupts kernel lists <em>during</em> a kernel critical section. The system does not fail at the ISR - it fails minutes later, somewhere else, as a "random" crash or a task stuck in Blocked forever. <code>configASSERT</code> catches this <em>if</em> enabled. <strong>Always enable <code>configASSERT</code> in development.</strong> It converts silent corruption into a breakpoint on the exact line.</p>`
        },
        {
          type: 'prose',
          title: 'Nesting checklist',
          html: `<ol>
  <li>List every interrupt. Assign logical priorities <strong>5–15</strong> to any that call <code>FromISR</code> APIs.</li>
  <li>Reserve <strong>0–4</strong> for the truly unmaskable, API-free ones.</li>
  <li>Keep FreeRTOS’s own (SysTick, PendSV) at the very bottom - the port does this; do not "optimize" it.</li>
</ol>`
        },
        {
          type: 'lab',
          tag: 'NVIC & ISR Nesting',
          title: 'Inspect priorities and nesting',
          description: 'The ISR visualizer shows handler mode, MSP, nesting and tail-chaining; keep the config rules in mind while stepping.',
          href: '../../interrupts.html#isr-visualizer'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Priority ≥ <code>configMAX_SYSCALL_INTERRUPT_PRIORITY</code> (numerically) means it may call <code>FromISR</code>.</li>
  <li>Above that band: zero-jitter, zero-kernel.</li>
  <li>Use <code>NVIC_SetPriority</code> (logical), mind the implemented-bits shift, enable <code>configASSERT</code>.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'irq-nesting',
          title: 'Nesting Visualizer',
          hint: 'Step through three nested interrupts',
          script: 'widgets/irq-nesting.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div class="flex items-center gap-gutter-xs">
      <button type="button" id="nest-next" class="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change">Next event →</button>
      <button type="button" id="nest-reset" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Reset</button>
    </div>
    <span id="nest-status" class="font-mono text-label-sm font-bold text-light-on-surface-variant">before any interrupt</span>
  </div>

  <div class="grid grid-cols-1 gap-gutter-md sm:grid-cols-[160px_1fr]">
    <div class="flex flex-col gap-gutter-xs">
      <span class="font-mono text-label-sm text-light-on-surface-variant">Active stack</span>
      <div id="nest-stack" class="flex flex-col gap-gutter-xs"></div>
    </div>
    <div class="flex flex-col gap-gutter-xs">
      <span class="font-mono text-label-sm text-light-on-surface-variant">Timeline</span>
      <div id="nest-timeline" class="flex flex-col gap-gutter-xs"></div>
    </div>
  </div>

  <p id="nest-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'An ISR at NVIC priority 3 with configMAX_SYSCALL_INTERRUPT_PRIORITY = 5 may:',
              a: 'Never call any RTOS API - it runs in the unmasked band above kernel control.'
            },
            {
              q: 'On a 4-bit-priority MCU, logical priority 5 is stored in the register as:',
              a: '0x50 - high bits only.'
            },
            {
              q: 'The classic symptom of an API-calling ISR violating the threshold:',
              a: 'Delayed, "random" kernel corruption elsewhere - which is why configASSERT is non-negotiable in development.'
            }
          ]
        }
      ]
    }
  ]
};
