module.exports = {
  num: '01',
  title: 'Tasks & the Kernel',
  summary: 'What a task really is, the TCB dissected, task states, priorities and the ready list, the tick, context switching and the idle task.',
  lab: { href: '../../scheduling.html', label: 'Module 01 lab page' },
  lessons: [
    // ------------------------------------------------------------------
    // 1.1
    // ------------------------------------------------------------------
    {
      id: '1.1',
      slug: '1-1-tasks-threads-processes',
      title: 'Tasks vs Threads vs Processes',
      subtitle: 'An RTOS task is a function, a stack and a TCB - sharing one address space with everyone else.',
      minutes: 12,
      objectives: [
        'Define a task precisely',
        'Contrast with processes (address space!)',
        'Create real tasks'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'What a task is',
          html: `<p>A task is an <strong>independent thread of execution</strong>: a C function (usually an infinite loop), its own stack, and its own TCB. It never returns - if it does, that is a bug (FreeRTOS will assert).</p>`
        },
        {
          type: 'prose',
          title: 'Tasks vs processes',
          html: `<p>A process has its own address space, protected by an MMU. An RTOS task does not: all tasks share one memory map. That buys fast switching and zero-copy communication - and it means one task can corrupt another’s memory. Power and danger, same coin.</p>`
        },
        {
          type: 'prose',
          title: 'Tasks vs threads',
          html: `<p>An RTOS "task" is approximately a thread. FreeRTOS says task, Zephyr says thread - same beast: independently scheduled execution with its own stack inside a shared address space.</p>`
        },
        {
          type: 'prose',
          title: 'Anatomy of a task function',
          html: `<p>Setup code → <code>for(;;)</code> → a blocking call. The blocking call is critical: a task that never blocks starves everything below it.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'xTaskCreate',
          code: `xTaskCreate(
    vBlinkTask,     // function
    "blink",        // debug name
    256,            // stack depth - in WORDS, not bytes! (×4 on 32-bit)
    (void*)&led,    // parameter
    2,              // priority (0 = lowest)
    &xBlinkHandle   // handle out
);`
        },
        {
          type: 'prose',
          html: `<p>The static variant, <code>xTaskCreateStatic()</code>, has you supply the TCB and stack memory yourself (Lesson 6.1).</p>`
        },
        {
          type: 'visual',
          title: 'One address space, many stacks',
          html: `<div class="flex flex-col gap-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
  <div class="flex items-center justify-between font-mono text-label-sm text-light-on-surface-variant"><span>Flash · shared code</span><span>RAM · one memory map</span></div>
  <div class="grid grid-cols-3 gap-1">
    <div class="col-span-3 h-8 rounded-sm bg-light-surface-container-high border border-light-outline-variant flex items-center justify-center font-mono text-label-sm text-light-on-surface-variant">shared .text / .rodata</div>
    <div class="h-16 rounded-sm bg-light-primary text-light-on-primary border border-light-primary flex items-center justify-center font-mono text-label-sm text-center">Task A<br>stack</div>
    <div class="h-16 rounded-sm bg-light-primary text-light-on-primary border border-light-primary flex items-center justify-center font-mono text-label-sm text-center">Task B<br>stack</div>
    <div class="h-16 rounded-sm bg-light-primary text-light-on-primary border border-light-primary flex items-center justify-center font-mono text-label-sm text-center">Task C<br>stack</div>
    <div class="col-span-3 h-8 rounded-sm bg-light-secondary text-light-on-secondary border border-light-secondary flex items-center justify-center font-mono text-label-sm">kernel TCBs · queues · heap</div>
  </div>
  <p class="font-body text-body-md text-light-on-surface-variant">No MMU between tasks - the stack is the isolation boundary, and it is only as strong as your discipline.</p>
</div>`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'The stack-depth-in-words trap',
          html: `<p>It causes more first-day bugs than anything else in FreeRTOS. <code>xTaskCreate(..., 128, ...)</code> on a 32-bit Cortex-M means 128 <strong>words</strong> = 512 bytes, not 128 bytes.</p>`
        },
        {
          type: 'lab',
          tag: 'Task State Machine',
          title: 'Create some tasks',
          description: 'The scheduling lab’s state machine shows tasks moving between ready, running, blocked and suspended.',
          href: '../../scheduling.html#state-machine'
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Why must a task block regularly?',
              a: 'Otherwise lower-priority tasks (including idle) never run - a highest-priority task that never blocks owns the CPU forever.'
            },
            {
              q: 'xTaskCreate(..., 128, ...) on Cortex-M = how many bytes of stack?',
              a: '512 bytes - the depth is in words, and one word is 4 bytes.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 1.2
    // ------------------------------------------------------------------
    {
      id: '1.2',
      slug: '1-2-tcb-dissected',
      title: 'The Task Control Block, Dissected',
      subtitle: 'The kernel’s identity card for a task - and why it belongs to two lists at once.',
      minutes: 12,
      objectives: [
        'Name TCB fields and their jobs',
        "Explain the kernel's list architecture",
        'Compute per-task RAM cost'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The TCB',
          html: `<p>The task’s identity card, allocated at creation. Its <strong>first field is the stack pointer</strong> - deliberately, so context-switch assembly can find it in one instruction.</p>`
        },
        {
          type: 'prose',
          title: 'Field tour',
          html: `<ul>
  <li><strong>Top-of-stack pointer</strong> - where the saved context lives.</li>
  <li><strong>State list item</strong> - membership in ready / delayed / suspended.</li>
  <li><strong>Event list item</strong> - membership in the queue or semaphore it waits on.</li>
  <li><strong>Priority</strong> - and, with inheritance, the base priority plus the current one.</li>
  <li><strong>Task name</strong> - for debugging (fixed-length array, not a string pointer).</li>
  <li><strong>Stack base &amp; size</strong> - bounds for overflow checking.</li>
  <li><strong>Notification value + state</strong> - the hidden 32-bit mailbox (Lesson 4.5).</li>
  <li><strong>Runtime stats counter</strong> - for vTaskGetRunTimeStats (Lesson 9.1).</li>
  <li><strong>Critical-section nesting depth</strong> - how many nested locks this task holds.</li>
</ul>`
        },
        {
          type: 'prose',
          title: 'Two list memberships',
          html: `<p>A task lives in a <em>state</em> list (ready/blocked/…) <strong>and</strong> an <em>event</em> list (the queue it is waiting on) simultaneously, via two embedded list items. That is how the kernel can answer both "who is ready?" and "who is waiting for this queue?" in O(1).</p>
<p>Kernel list inventory: ready lists (one per priority), delayed list, overflow delayed list (when the tick count wraps), pending-ready list, suspended list, tasks-awaiting-deletion list.</p>`
        },
        {
          type: 'prose',
          title: 'RAM math',
          html: `<p>TCB ≈ 100 bytes + stack. Ten tasks × (TCB + 1 KB stack) ≈ 10.6 KB - plan your MCU accordingly (Lesson 6.4 budgets stacks properly).</p>`
        },
        {
          type: 'lab',
          tag: 'Ready List Explorer',
          title: 'See the lists move',
          description: 'Create, block and wake tasks in the scheduling lab and watch pxReadyTasksLists and the priority bitmap update.',
          href: '../../scheduling.html#ready-list'
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Why two list items per TCB?',
              a: 'A blocked task must be findable both by state and by the event that will wake it.'
            },
            {
              q: 'When a task calls vTaskDelay(100), which lists does it move between?',
              a: 'Ready → Delayed (until expiry).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 1.3
    // ------------------------------------------------------------------
    {
      id: '1.3',
      slug: '1-3-task-states',
      title: 'Task States',
      subtitle: 'Running, ready, blocked, suspended - and the one distinction everyone gets wrong: "wake me when" vs "wake me if".',
      minutes: 12,
      objectives: [
        'Draw the state machine from memory',
        'Distinguish Blocked vs Suspended',
        'Name every transition trigger'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Four states',
          html: `<ul>
  <li><strong>Running</strong> - exactly one per core.</li>
  <li><strong>Ready</strong> - wants the CPU, does not have it.</li>
  <li><strong>Blocked</strong> - waiting for an event, with a timeout.</li>
  <li><strong>Suspended</strong> - waiting for explicit resume, no timeout.</li>
</ul>`
        },
        {
          type: 'prose',
          title: 'The crucial distinction',
          html: `<p>Blocked tasks wake <em>themselves</em> (timeout or event). Suspended tasks wake only when another task calls the counterpart to <code>vTaskSuspend</code>. Blocked = "wake me when"; Suspended = "wake me if".</p>`
        },
        {
          type: 'prose',
          title: 'Transition catalog',
          html: `<ul>
  <li><code>vTaskDelay</code> → Blocked</li>
  <li>Reading an empty queue → Blocked</li>
  <li>Timeout expiry or event → Ready</li>
  <li><code>vTaskSuspend</code> → Suspended (from any state)</li>
  <li>Scheduler selection → Running</li>
</ul>`
        },
        {
          type: 'prose',
          title: 'The fifth pseudo-state',
          html: `<p><strong>Deleted</strong> - the memory is reclaimed later by the idle task (Lesson 1.7). And what you will never see: a Running task querying its own state - by definition every other task is not running when your code executes.</p>`
        },
        {
          type: 'lab',
          tag: 'Task State Machine',
          title: 'Click through the transitions',
          description: 'Trigger API calls in the scheduling lab and watch a task token traverse the diagram with narration.',
          href: '../../scheduling.html#state-machine'
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Task calls xQueueReceive on an empty queue with a 100-tick timeout. State?',
              a: 'Blocked - waiting on the queue with a timeout armed.'
            },
            {
              q: 'Difference between Blocked and Suspended?',
              a: 'Blocked has a timeout and wakes on events; Suspended waits indefinitely for an explicit resume.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 1.4
    // ------------------------------------------------------------------
    {
      id: '1.4',
      slug: '1-4-priorities-ready-list',
      title: 'Priorities & the Ready List',
      subtitle: 'FreeRTOS: bigger number wins. NVIC: smaller number wins. Never mix them up.',
      minutes: 12,
      objectives: [
        'Master FreeRTOS priority semantics (and the NVIC trap)',
        'State the scheduler invariant',
        'Understand O(1) selection'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Direction matters',
          html: `<p><strong>FreeRTOS:</strong> 0 = lowest (the idle task lives there), <code>configMAX_PRIORITIES − 1</code> = highest. <strong>NVIC interrupt priorities are the opposite:</strong> a lower number is more urgent. Mixing these up is a rite of passage - we make it explicit now.</p>`
        },
        {
          type: 'prose',
          title: 'The invariant',
          html: `<p>In preemptive mode: <strong>the highest-priority ready task always runs.</strong> Everything in an RTOS - timing, bugs, design - flows from this sentence.</p>`
        },
        {
          type: 'prose',
          title: 'Equal priorities & the bitmap',
          html: `<p>Equal-priority tasks round-robin with time slicing on each tick (<code>configUSE_TIME_SLICING</code>). Under the hood, ready lists are an array of lists indexed by priority plus a <strong>bitmap</strong>; finding the top priority is a find-first-set bit - one <code>CLZ</code> instruction on Cortex-M. O(1) scheduling regardless of task count.</p>
<p>How to assign priorities? Rate Monotonic (Lesson 2.3) is the starting point: shortest period → highest priority.</p>`
        },
        {
          type: 'visual',
          title: 'The ready-list array',
          html: `<div class="flex flex-col gap-gutter-xs rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md font-mono text-label-sm">
  <div class="flex items-center gap-gutter-sm"><span class="w-10 text-light-on-surface-variant">P4</span><div class="h-8 flex-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest flex items-center px-2 text-light-on-surface-variant">empty</div></div>
  <div class="flex items-center gap-gutter-sm"><span class="w-10 text-light-on-surface-variant">P3</span><div class="h-8 flex-1 rounded-sm border border-light-primary bg-light-surface-variant flex items-center px-2 text-light-on-surface font-bold">Task_Motor ← pxCurrentTCB</div></div>
  <div class="flex items-center gap-gutter-sm"><span class="w-10 text-light-on-surface-variant">P2</span><div class="h-8 flex-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest flex items-center px-2 text-light-on-surface-variant">Task_Sensor → Task_Comms</div></div>
  <div class="flex items-center gap-gutter-sm"><span class="w-10 text-light-on-surface-variant">P1</span><div class="h-8 flex-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest flex items-center px-2 text-light-on-surface-variant">Task_Log</div></div>
  <div class="flex items-center gap-gutter-sm"><span class="w-10 text-light-on-surface-variant">P0</span><div class="h-8 flex-1 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest flex items-center px-2 text-light-on-surface-variant">Task_Idle</div></div>
  <div class="flex items-center gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant"><span class="w-10 text-light-on-surface-variant">bits</span><span class="px-2 py-0.5 rounded-sm bg-light-primary text-light-on-primary">0b01111</span><span class="text-light-on-surface-variant">CLZ → 3 → P3 list wins</span></div>
</div>`
        },
        {
          type: 'prose',
          title: 'Worked example: walk the ready list',
          html: `<p>Take four tasks and one interrupt:</p>
<ul>
  <li>Motor, FreeRTOS priority 4, ready.</li>
  <li>Comms, priority 3, ready.</li>
  <li>Sensor, priority 2, blocked on a queue.</li>
  <li>Log, priority 1, ready.</li>
</ul>
<ol>
  <li>The ready bitmap contains priorities 4, 3 and 1. The highest set bit selects Motor, so Motor runs.</li>
  <li>Motor blocks on a semaphore. The ready bitmap now has bits 3 and 1; Comms runs.</li>
  <li>Comms blocks waiting for a message. Only priority 1 remains, so Log runs.</li>
  <li>A UART interrupt at NVIC priority 2 becomes pending. Because 2 is numerically lower than the current interrupt threshold, it preempts task code. Its handler runs, then returns to Log.</li>
</ol>
<p>The two numbering schemes are doing different jobs: FreeRTOS task priority 4 is above priority 3, while NVIC priority 2 is more urgent than NVIC priority 6. Keep the domains separate in your head.</p>`
        },
        {
          type: 'lab',
          tag: 'Ready List Explorer',
          title: 'Mutate the bitmap live',
          description: 'Add, block and wake tasks and watch uxTopReadyPriority and the dispatcher change.',
          href: '../../scheduling.html#ready-list'
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Tasks: A(pri 2, ready), B(pri 5, blocked), C(pri 5, ready). Who runs?',
              a: 'C - B is blocked, so C is the highest-priority ready task.'
            },
            {
              q: 'NVIC priority 2 vs priority 6 interrupt - which preempts?',
              a: 'Priority 2 - lower number is more urgent in the NVIC, opposite to task priorities.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 1.5
    // ------------------------------------------------------------------
    {
      id: '1.5',
      slug: '1-5-system-tick-vtaskdelay',
      title: 'The System Tick & vTaskDelay',
      subtitle: 'The heartbeat that drives delays, timeouts and time slicing - and the drift bug hiding in vTaskDelay.',
      minutes: 12,
      objectives: [
        'Trace what the tick ISR does',
        'Choose a tick rate',
        'Kill drift with vTaskDelayUntil'
      ],
      scripts: ['widgets/drift-demo.js'],
      blocks: [
        {
          type: 'prose',
          title: 'Tick ISR duties',
          html: `<p><code>xTaskIncrementTick</code> does: increment the tick count · move expired tasks from Delayed → Ready · trigger a time-slice switch among equal priorities · and possibly request a context switch.</p>`
        },
        {
          type: 'prose',
          title: 'Tick rate trade-off',
          html: `<p><strong>100 Hz</strong>: coarse 10 ms resolution, less overhead, battery-friendly. <strong>1000 Hz</strong>: 1 ms resolution, more ISR overhead. The knob is <code>configTICK_RATE_HZ</code>.</p>`
        },
        {
          type: 'prose',
          title: 'The drift bug',
          html: `<p><code>vTaskDelay</code> is relative to <em>call time</em>, so work time accumulates into the period:</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'drifting period',
          code: `while (1) {
    do_work();            // takes 3 ms
    vTaskDelay(pdMS_TO_TICKS(10));  // "10ms from WHEN?" - from here!
}                         // actual period: 13ms and drifting`
        },
        {
          type: 'prose',
          title: 'The fix',
          html: `<p><code>vTaskDelayUntil(&amp;xLastWakeTime, period)</code>: absolute schedule, self-correcting, period stays exact even if an iteration runs long (as long as it fits).</p>`
        },
        {
          type: 'prose',
          title: 'Rounding rule',
          html: `<p>Delays round up: asking for 1 tick at an arbitrary moment yields between 0 and 1 ticks of actual delay. Rule of thumb: request n+1 ticks for a guaranteed n.</p>`
        },
        {
          type: 'widget',
          id: 'drift-demo',
          title: 'Drift Demonstrator',
          hint: 'Slide the work duration',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
    <div class="flex flex-col gap-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm font-bold text-light-secondary">vTaskDelay</span>
      <span id="drift-delay-metric" class="font-mono text-mono-md font-bold text-light-on-surface tabular-nums">period 10.0 ms</span>
    </div>
    <div class="flex flex-col gap-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm font-bold text-light-primary">vTaskDelayUntil</span>
      <span id="drift-until-metric" class="font-mono text-mono-md font-bold text-light-on-surface tabular-nums">period 10.0 ms</span>
    </div>
  </div>

  <div class="relative h-36 overflow-hidden rounded border border-light-outline-variant bg-light-surface-container-lowest">
    <svg id="drift-chart" viewBox="0 0 320 120" preserveAspectRatio="none" class="h-full w-full" aria-hidden="true"></svg>
  </div>

  <label class="flex items-center gap-gutter-sm font-mono text-label-sm text-light-on-surface-variant">
    <span class="whitespace-nowrap">Work per iteration</span>
    <input id="drift-work" type="range" min="0" max="15" step="1" value="3" class="flex-1 accent-light-primary">
    <span id="drift-work-label" class="w-12 text-right tabular-nums">3 ms</span>
  </label>

  <p id="drift-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Why does vTaskDelay drift but vTaskDelayUntil does not?',
              a: 'Relative vs absolute scheduling - Until anchors to a fixed phase.'
            },
            {
              q: 'At 100 Hz tick, finest possible delay resolution?',
              a: '10 ms.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 1.6
    // ------------------------------------------------------------------
    {
      id: '1.6',
      slug: '1-6-context-switching',
      title: 'Context Switching, Register by Register',
      subtitle: 'Half the work is done by hardware; PendSV does the other half - and it looks like a function return.',
      minutes: 15,
      objectives: [
        'Enumerate the exact switch sequence',
        'Explain the PendSV trick',
        'Estimate switch cost'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Triggers',
          html: `<p>A context switch happens on the tick ISR, on <code>taskYIELD()</code>, or when an ISR unblocks a higher-priority task.</p>`
        },
        {
          type: 'prose',
          title: 'The sequence (Cortex-M, PendSV handler)',
          html: `<ol>
  <li>Old task’s R4–R11 pushed by software (hardware already saved R0–R3 etc. on exception entry).</li>
  <li>Old SP stored into the old task’s TCB.</li>
  <li>Kernel selects the new task (bitmap + CLZ).</li>
  <li>New SP loaded from the new TCB.</li>
  <li>R4–R11 popped.</li>
  <li>Exception return - hardware restores the rest, and the CPU resumes… in a different task. It looks like the function simply returned.</li>
</ol>`
        },
        {
          type: 'prose',
          title: 'Why PendSV',
          html: `<p>The switch is pended as the <strong>lowest-priority exception</strong>, so it executes only after all pending ISRs complete. Switching can never slice through an interrupt handler. Every serious Cortex-M RTOS does it this way.</p>`
        },
        {
          type: 'prose',
          title: 'The cost',
          html: `<p>Dozens to a few hundred cycles (≈1 µs at 100 MHz class). Cheap, but not free - it sets the ceiling on how fine-grained your task design can be.</p>
<p><code>taskYIELD()</code> is a voluntary switch; it only helps among equal-priority tasks (a lower-priority task cannot be selected over you).</p>`
        },
        {
          type: 'lab',
          tag: 'Context Switch Animator',
          title: 'Step the switch',
          description: 'Walk the register file, two stacks and two TCBs through save → select → restore on the Interrupts page.',
          href: '../../interrupts.html#context-switch'
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Put in order: select new task / save SP / save R4–R11 / restore R4–R11.',
              a: 'Save R4–R11 → save SP → select → restore R4–R11.'
            },
            {
              q: 'Why is PendSV the lowest-priority exception?',
              a: 'So the context switch happens after all ISRs finish, never mid-interrupt.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 1.7
    // ------------------------------------------------------------------
    {
      id: '1.7',
      slug: '1-7-idle-task-hooks',
      title: 'The Idle Task & Hook Functions',
      subtitle: 'The task that must always exist - and the cleanup job that leaks memory if you starve it.',
      minutes: 10,
      objectives: [
        "Justify the idle task's existence",
        'Explain its cleanup duty',
        'Diagnose idle starvation'
      ],
      scripts: ['widgets/idle-cleanup.js'],
      blocks: [
        {
          type: 'prose',
          title: 'Why it exists',
          html: `<p>The scheduler must always have something to run. When nothing is ready, the idle task runs at priority 0.</p>`
        },
        {
          type: 'prose',
          title: 'Its secret job',
          html: `<p>When a task is deleted, the <strong>idle task frees its TCB and stack</strong>. Starve the idle task and deleted tasks leak memory until <code>xTaskCreate</code> fails.</p>`
        },
        {
          type: 'prose',
          title: 'The idle hook',
          html: `<p><code>vApplicationIdleHook()</code> runs your code in idle context. Constraints: never block, keep it short, and do not starve the cleanup duty.</p>`
        },
        {
          type: 'prose',
          title: 'Config knobs',
          html: `<p><code>configUSE_IDLE_HOOK</code>, <code>configIDLE_SHOULD_YIELD</code> (idle yields to same-priority user tasks each loop) - and idle is where tickless sleep begins (Lesson 7.3).</p>`
        },
        {
          type: 'widget',
          id: 'idle-cleanup',
          title: 'Idle Cleanup Simulator',
          hint: 'Create, delete, and starve the idle task',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div class="flex flex-wrap items-center gap-gutter-xs">
      <button type="button" id="idle-create" class="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change">Create task (+1 KB)</button>
      <button type="button" id="idle-delete" class="px-gutter-sm py-gutter-xs rounded bg-light-secondary text-light-on-secondary font-mono text-label-sm hover:opacity-90 transition-colors duration-state-change">Delete task</button>
      <button type="button" id="idle-hog" aria-pressed="false" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">CPU hog ON</button>
    </div>
    <span id="idle-status" class="font-mono text-label-sm font-bold text-success">idle runs · memory reclaimed</span>
  </div>

  <div class="flex flex-col gap-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
    <div class="flex items-center justify-between font-mono text-label-sm text-light-on-surface-variant">
      <span>Heap used by tasks</span><span id="idle-heap-label" class="tabular-nums">0 B</span>
    </div>
    <div class="h-4 overflow-hidden rounded-full bg-light-surface-container-highest">
      <div id="idle-heap-bar" class="h-full bg-light-primary transition-all duration-surface-enter" style="width:0%"></div>
    </div>
    <div id="idle-tasks" class="flex flex-wrap gap-1 pt-gutter-xs"></div>
  </div>

  <p id="idle-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Symptom: system creates/deletes tasks for hours, then creation fails though few tasks exist. Cause?',
              a: 'Idle task starved - deleted tasks’ memory was never reclaimed.'
            }
          ]
        }
      ]
    }
  ]
};
