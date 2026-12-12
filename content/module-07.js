module.exports = {
  num: '07',
  title: 'Time, Timers & Power',
  summary: 'Software timers in the daemon task, callback discipline, tickless idle and the timeout patterns that keep systems correct and low-power.',
  lessons: [
    // ------------------------------------------------------------------
    // 7.1
    // ------------------------------------------------------------------
    {
      id: '7.1',
      slug: '7-1-software-timers',
      title: 'Software Timers & the Timer Service (Daemon) Task',
      subtitle: 'A timer is a message to a task - which explains every rule about callback timing.',
      minutes: 12,
      objectives: [
        'Create and control software timers',
        'Explain how the timer service (daemon) task works',
        'Configure the timer subsystem correctly'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Timers without hardware',
          html: `<p>A software timer asks the kernel: <em>"run this function N ticks from now."</em> No hardware timer peripheral is involved - timing is derived from the RTOS tick itself. That has a profound consequence: <strong>software timer callbacks do not run in interrupt context.</strong> They run in a special system task - the <strong>timer service task</strong>, universally called the <strong>daemon task</strong>.</p>`
        },
        {
          type: 'prose',
          title: 'The daemon task, revealed',
          html: `<p>When the scheduler starts with <code>configUSE_TIMERS 1</code>, FreeRTOS automatically creates one task: the daemon. <strong>Every timer callback in the system executes inside it.</strong> Your timers do not run "when they expire" - they <em>expire</em>, which posts a command to a queue, and the daemon wakes and runs the callback.</p>`
        },
        {
          type: 'code',
          lang: 'TEXT',
          code: `xTimerStart(t, ...)  ──►  timer command queue  ──►  daemon task wakes
                                                    at expiry, runs your
                                                    callback()`
        },
        {
          type: 'prose',
          html: `<p>This architecture explains every rule in the next lesson. The daemon is a shared resource - the same insight as the deferred-function discussion in Lesson 5.4, because <code>xTimerPendFunctionCall</code> uses this very task.</p>`
        },
        {
          type: 'prose',
          title: 'Creating and starting',
          html: `<p>Note the failure mode: <code>xTimerStart</code> can fail if the <strong>command queue</strong> is full.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `static void vBlinkCallback(TimerHandle_t xTimer);   // prototype

TimerHandle_t xBlinkTimer;

void vSetup(void) {
    xBlinkTimer = xTimerCreate(
        "blink",                    // debug name
        pdMS_TO_TICKS(500),         // period in ticks
        pdTRUE,                     // auto-reload (next lesson)
        NULL,                       // timer ID (next lesson)
        vBlinkCallback);

    if (xBlinkTimer != NULL) {
        // Returns pdFAIL if the command queue is FULL - check it!
        if (xTimerStart(xBlinkTimer, pdMS_TO_TICKS(100)) != pdPASS) {
            // queue stayed full for 100ms - daemon is stuck or swamped
        }
    }
}`
        },
        {
          type: 'prose',
          html: `<p>The control API family: <code>xTimerStart</code>, <code>xTimerStop</code>, <code>xTimerReset</code> (restart the countdown), <code>xTimerChangePeriod</code>, <code>xTimerDelete</code> - each with a <code>...FromISR</code> variant. Every one of these is a <strong>message to the daemon</strong>, which is why they take a block time: you are waiting for space in the <em>command queue</em>, not for the timer itself.</p>`
        },
        {
          type: 'prose',
          title: 'The four configuration lines',
          html: `<ul>
  <li><strong>Priority</strong> (<code>configTIMER_TASK_PRIORITY</code>): set the daemon <em>high</em> (often highest). A low-priority daemon means timers fire late under load. Timer precision is bounded by daemon scheduling.</li>
  <li><strong>Queue length</strong> (<code>configTIMER_QUEUE_LENGTH</code>): how many pending commands. ISRs firing <code>xTimerStartFromISR</code> in bursts can fill it - every such call can fail.</li>
  <li><strong>Stack depth</strong> (<code>configTIMER_TASK_STACK_DEPTH</code>): the daemon's stack must hold <em>your</em> callbacks' needs. A callback that calls <code>snprintf</code> needs room.</li>
</ul>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `#define configUSE_TIMERS                1
#define configTIMER_TASK_PRIORITY       ( configMAX_PRIORITIES - 1 )
#define configTIMER_QUEUE_LENGTH        10
#define configTIMER_TASK_STACK_DEPTH    ( 2 * configMINIMAL_STACK_SIZE )`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Timers created before the scheduler starts',
          html: `<p>Creating and starting a timer before <code>vTaskStartScheduler()</code> is legal - but the countdown effectively begins when the scheduler (and daemon) starts. Don’t measure absolute "time since boot" with timer expiry order.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Software timers = "run my function later, in the daemon task."</li>
  <li>All callbacks share one task context - the daemon is a singleton and a shared resource.</li>
  <li><code>xTimerStart</code> can fail (queue full). Daemon priority bounds timer precision.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'timer-playground',
          title: 'Software Timer Playground',
          hint: 'Toggle daemon priority and CPU load',
          script: 'widgets/software-timer.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div class="flex flex-wrap items-center gap-gutter-xs">
      <button type="button" id="timer-hog" aria-pressed="false" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">CPU hog OFF</button>
      <button type="button" id="timer-daemon" aria-pressed="false" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Daemon priority: HIGH</button>
    </div>
    <span id="timer-delay-badge" class="font-mono text-label-sm font-bold text-light-primary tabular-nums">max callback delay: 0 ms</span>
  </div>

  <div class="flex flex-col gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
    <div id="timer-lanes" class="flex flex-col gap-gutter-xs"></div>
    <div class="grid grid-cols-[100px_1fr] gap-gutter-sm font-mono text-label-sm text-light-on-surface-variant tabular-nums">
      <span></span>
      <div class="flex justify-between"><span>0 ms</span><span>500</span><span>1000</span><span>1500</span><span>2000 ms</span></div>
    </div>
  </div>

  <div id="timer-metrics" class="grid grid-cols-2 gap-gutter-xs sm:grid-cols-4"></div>
  <p id="timer-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Where do software timer callbacks execute?',
              a: 'In the timer service (daemon) task (answer B) - which is why callbacks share one context and must obey its constraints.'
            },
            {
              q: 'xTimerStart returns pdFAIL when:',
              a: 'The timer command queue stayed full for the specified block time (answer B) - timer commands are queued messages to the daemon.'
            },
            {
              q: 'Timer callbacks fire late under CPU load. First thing to check:',
              a: 'The daemon task’s priority relative to application tasks (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 7.2
    // ------------------------------------------------------------------
    {
      id: '7.2',
      slug: '7-2-timer-modes-callbacks',
      title: 'One-Shot vs Auto-Reload & Callback Discipline',
      subtitle: 'Periodic work, inactivity detection, and the three rules that keep the daemon healthy.',
      minutes: 13,
      objectives: [
        'Choose one-shot vs auto-reload semantics',
        'Apply the three callback rules and know why they exist',
        'Parameterize shared callbacks with timer IDs'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Two modes',
          html: `<p><strong>Auto-reload</strong> suits periodic work: LED blinks, sensor sampling, heartbeat messages. <strong>One-shot</strong> suits events relative to <em>now</em>: inactivity timeouts, debounce, "if no response within 2 s, fail".</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `xTimerCreate("led",  pdMS_TO_TICKS(500),  pdTRUE,  NULL, cb);  // auto-reload:
                                            // fires every 500 ms forever

xTimerCreate("idle", pdMS_TO_TICKS(5000), pdFALSE, NULL, cb);  // one-shot:
                                            // fires once, then goes dormant`
        },
        {
          type: 'prose',
          title: 'The classic one-shot pattern',
          html: `<p>Reset the timer on every activity - it only fires when activity <em>stops</em>. This is how backlight dimming, debounce and connection timeouts are built.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `// Backlight auto-dim: any key press resets the countdown
void vKeyHandler(void) {
    backlight_on();
    xTimerReset(xDimTimer, 0);        // activity → restart the 5s countdown
}

static void vDimCallback(TimerHandle_t t) {   // fires only after 5s of silence
    backlight_off();
}`
        },
        {
          type: 'prose',
          title: 'The three callback rules (and their reasons)',
          html: `<ol>
  <li><strong>Never block.</strong> No <code>xQueueReceive(..., portMAX_DELAY)</code>, no <code>vTaskDelay</code>, no semaphore takes with a timeout. A blocked daemon freezes <em>every</em> timer in the system - and every pended function call (Lesson 5.4), and every deferred event-group set (Lesson 5.3).</li>
  <li><strong>Keep it short.</strong> Callbacks run back-to-back inside one task. Your 10 ms callback delays every timer expiring behind it.</li>
  <li><strong>Assume nothing about order.</strong> Multiple timers expiring in the same tick run in an implementation-defined sequence.</li>
</ol>
<p>Same discipline as ISRs (Lesson 5.2), one level down. Heavy work? Notify a task from the callback - the deferred-processing pattern, again.</p>`
        },
        {
          type: 'prose',
          title: 'One callback, many timers - the ID trick',
          html: `<p>The timer ID is a <code>void *</code> you pass at creation. One callback can serve many timers.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `static void vLedCallback(TimerHandle_t xTimer) {
    int led = (int)pvTimerGetTimerID(xTimer);   // which timer fired?
    gpio_toggle(led);
}

void vSetup(void) {
    for (int i = 0; i < 4; i++) {
        xTimerCreate("led", pdMS_TO_TICKS(100 * (i + 1)),
                     pdTRUE, (void *)i, vLedCallback);   // ID = led number
    }
}`
        },
        {
          type: 'prose',
          html: `<p><code>vTimerSetTimerID</code> can even change the ID at runtime - passing evolving state to a recurring callback.</p>`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Software timers are not precision instruments',
          html: `<p>Callback timing inherits <strong>task-level jitter</strong>: daemon priority, other callbacks, other tasks. Guaranteed 500 ms? Yes. Guaranteed 500.0 ms? No. For microsecond-grade periodicity - motor PWM, sample clocks - use a <strong>hardware timer ISR</strong>, not a software timer.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Auto-reload = periodic; one-shot + reset = inactivity detection.</li>
  <li>Callback rules: never block, stay short, expect no ordering. All because one task runs them all.</li>
  <li>Timer IDs let one callback serve many timers. Need precision? Hardware timer ISR.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'A debounce timeout ("act 50 ms after the LAST bounce") uses:',
              a: 'A one-shot timer reset on every bounce (answer B) - reset pushes the expiry forward; it only fires when bouncing stops.'
            },
            {
              q: 'A timer callback calls xSemaphoreTake with portMAX_DELAY and the semaphore is held. Consequence:',
              a: 'The entire daemon task blocks - all timers and pended functions stall (answer B).'
            },
            {
              q: 'You need exactly 20 kHz sampling. Correct tool:',
              a: 'A hardware timer ISR (answer B) - software timers carry task-level jitter.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 7.3
    // ------------------------------------------------------------------
    {
      id: '7.3',
      slug: '7-3-tickless-idle',
      title: 'Tickless Idle: Sleeping Between Ticks',
      subtitle: 'Stop waking a thousand times a second to ask "anything to do?" when the answer is already known.',
      minutes: 14,
      objectives: [
        'Explain the energy cost of the system tick',
        'Describe the tickless idle algorithm',
        'Configure and validate tickless operation'
      ],
      scripts: ['widgets/tickless-power.js'],
      blocks: [
        {
          type: 'prose',
          title: 'The tick is an alarm that never stops ringing',
          html: `<p>Your RTOS tick fires 100–1000 times per second, <em>forever</em> - including when the system has nothing to do. Each tick pulls the MCU out of sleep, runs the tick ISR, discovers no task is due, and goes back to sleep. On a battery-powered sensor that sleeps 99% of its life, the tick can dominate the power budget. <strong>You are burning battery to ask "anything to do?" a thousand times a second, when the answer is known in advance: no.</strong></p>`
        },
        {
          type: 'prose',
          title: 'The tickless idea',
          html: `<p>The kernel always knows when the next task wakeup is due - it is in the delayed-task list. Tickless idle exploits this:</p>
<ol>
  <li>The <strong>idle task</strong> runs (nothing else is ready).</li>
  <li>Kernel computes <strong>expected idle time</strong> = ticks until the next task wakeup.</li>
  <li>If that exceeds <code>configEXPECTED_IDLE_TIME_BEFORE_SLEEP</code>, the tick is <strong>suppressed</strong> and a low-power timer is programmed to wake at the deadline.</li>
  <li>The MCU sleeps - no ticks at all.</li>
  <li>Wake happens at the deadline (a task is due) or early (some other interrupt).</li>
  <li>On wake, the kernel <strong>corrects the tick count</strong> by however long the sleep actually lasted, then scheduling resumes.</li>
</ol>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `#define configUSE_TICKLESS_IDLE                 1
#define configEXPECTED_IDLE_TIME_BEFORE_SLEEP   5   // don't bother for <5 ticks`
        },
        {
          type: 'prose',
          html: `<p>Why the minimum? <strong>Sleep entry and exit have overhead</strong> - reprogramming timers, stopping/starting clocks. Sleeping for one tick costs more energy than it saves.</p>`
        },
        {
          type: 'prose',
          title: 'The details that bite',
          html: `<ul>
  <li><strong>Wall-clock time ≠ tick count.</strong> With ticks suppressed, <code>xTaskGetTickCount()</code> advances in jumps. Code assuming "every tick = one invocation" breaks. Use tick counts for <em>relative</em> timing, or a real-time clock for absolute time.</li>
  <li><strong>Wake sources must be real.</strong> If the interrupt that would wake your task is not configured to wake the MCU from sleep, your task wakes... never. The number-one tickless bug in the field.</li>
  <li><strong>Deeper sleep needs hooks.</strong> <code>configPRE_SLEEP_PROCESSING()</code> / <code>configPOST_SLEEP_PROCESSING()</code> gate clocks and restore peripherals around the built-in sleep.</li>
  <li>Debugging gets weird: JTAG/SWD often cannot halt a sleeping core. Disable tickless while debugging (one <code>#define</code>).</li>
</ul>`
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'Tickless vs deep sleep',
          html: `<p>Tickless idle is a <em>scheduling</em> optimization - it removes the tick. How deep the MCU actually sleeps (retention? peripherals on?) depends on your <code>portSUPPRESS_TICKS_AND_SLEEP</code> implementation and pre/post-sleep hooks. The kernel gets you the <em>opportunity</em>; the port decides the <em>savings</em>.</p>`
        },
        {
          type: 'widget',
          id: 'tickless-power',
          title: 'Tick vs Tickless Power Simulator',
          hint: 'Toggle tickless · tune the sleep threshold',
          scripts: ['widgets/tickless-power.js'],
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div class="inline-flex gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-xs">
      <button type="button" data-tickless-mode="off" aria-selected="false" class="px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface">Tickless OFF</button>
      <button type="button" data-tickless-mode="on" aria-selected="true" class="px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change">Tickless ON</button>
    </div>
    <span id="tickless-battery" class="font-mono text-label-sm font-bold text-light-primary tabular-nums">Battery: 3.1 years</span>
  </div>

  <div class="relative h-40 overflow-hidden rounded border border-light-outline-variant bg-light-surface-container-lowest">
    <svg id="tickless-chart" viewBox="0 0 320 120" preserveAspectRatio="none" class="h-full w-full" aria-hidden="true"></svg>
    <span class="absolute left-2 top-1 font-mono text-label-sm text-light-on-surface-variant">power draw over 2 s</span>
  </div>

  <div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
    <label class="flex flex-col gap-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm font-mono text-label-sm text-light-on-surface-variant">
      <span class="flex items-center justify-between"><span>Sensor period</span><span id="tickless-period-label" class="tabular-nums text-light-on-surface">2000 ms</span></span>
      <input id="tickless-period" type="range" min="20" max="2000" step="20" value="2000" class="accent-light-primary">
    </label>
    <label class="flex flex-col gap-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm font-mono text-label-sm text-light-on-surface-variant">
      <span class="flex items-center justify-between"><span>Sleep threshold</span><span id="tickless-threshold-label" class="tabular-nums text-light-on-surface">5 ticks</span></span>
      <input id="tickless-threshold" type="range" min="1" max="20" step="1" value="5" class="accent-light-primary">
    </label>
    <div class="flex flex-col gap-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm font-mono text-label-sm">
      <span class="text-light-on-surface-variant">Energy ledger</span>
      <span id="tickless-ledger" class="text-light-on-surface">tick wakes eliminated: 0</span>
    </div>
  </div>

  <p class="font-body text-body-md text-light-on-surface-variant">The tick keeps a baseline of wake-ups even while idle. Tickless removes them but pays a sleep-entry cost - short sleeps can make power <em>worse</em>.</p>
</div>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>The tick wastes energy exactly when the system is idle - the common case for battery devices.</li>
  <li>Tickless: compute next wakeup, suppress tick, sleep, correct time on wake.</li>
  <li>Respect the minimum sleep threshold; verify every wake source; expect debugging friction.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Tickless idle saves power by:',
              a: 'Suppressing tick interrupts and sleeping until the next scheduled wakeup (answer B).'
            },
            {
              q: 'configEXPECTED_IDLE_TIME_BEFORE_SLEEP exists because:',
              a: 'Sleep entry/exit overhead can exceed the energy saved on short sleeps (answer B).'
            },
            {
              q: 'After enabling tickless, a task with a 2 s delay never wakes. Most likely cause:',
              a: 'Its wake interrupt is not configured as a sleep wake source (answer B) - the classic tickless field bug.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 7.4
    // ------------------------------------------------------------------
    {
      id: '7.4',
      slug: '7-4-timeouts-temporal-correctness',
      title: 'Timeouts & Temporal Correctness',
      subtitle: 'Budgets that survive multiple calls, absolute deadlines that kill drift, and timeouts as stated policy.',
      minutes: 11,
      objectives: [
        'Implement budgeted timeouts across multiple blocking calls',
        'Apply the absolute-deadline pattern',
        'Trust (and verify) tick-overflow handling'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The drifting timeout',
          html: `<p>Each call gets a <em>fresh</em> 100 ms. Worst case: 400 ms plus handling time - the "budget" was a fiction. Timeouts that restart per call <strong>drift</strong>; budgets must survive across calls.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'not a budget',
          code: `// "Process up to 4 items, total budget 100 ms"
for (int i = 0; i < 4; i++) {
    xQueueReceive(xQueue, &item, pdMS_TO_TICKS(100));  // 100ms EACH
    handle(item);
}`
        },
        {
          type: 'prose',
          title: 'The budgeted pattern',
          html: `<p>FreeRTOS provides exactly the machinery. <code>vTaskSetTimeOutState</code> records the tick count; <code>xTaskCheckForTimeOut</code> measures elapsed time <strong>since that stamp</strong> and decrements your remaining allowance - correctly across tick-count overflow, which is the entire reason these functions exist instead of user arithmetic.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `TimeOut_t xTimeout;
TickType_t xRemaining = pdMS_TO_TICKS(100);   // THE budget

vTaskSetTimeOutState(&xTimeout);              // stamp "the budget started now"

for (int i = 0; i < 4; i++) {
    // Deducts elapsed time from xRemaining; pdTRUE = budget exhausted
    if (xTaskCheckForTimeOut(&xTimeout, &xRemaining) == pdTRUE) {
        break;
    }
    xQueueReceive(xQueue, &item, xRemaining);  // waits AT MOST what's left
    handle(item);
}
// Total worst case: 100 ms + one handle() - the budget held.`
        },
        {
          type: 'prose',
          title: 'The absolute-deadline pattern',
          html: `<p>For periodic tasks the temporal bug is subtler: <code>vTaskDelay(period)</code> measures from <em>when the delay call executes</em>, so period drift accumulates with the task’s own execution time. Measure from the last <em>release</em> instead:</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `TickType_t xLastWake = xTaskGetTickCount();
for (;;) {
    vTaskDelayUntil(&xLastWake, pdMS_TO_TICKS(10));  // absolute schedule
    run_control_step();      // execution time is absorbed, not added
}`
        },
        {
          type: 'prose',
          html: `<p>Period jitter now comes only from scheduling (preemption), never from drift. If the task itself overruns 10 ms, <code>vTaskDelayUntil</code> returns immediately - the deadline miss is visible rather than silently stretching the period.</p>`
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'Timeouts are a policy, not a formality',
          html: `<p>Every blocking call’s timeout is a design decision: what does this task do when the world does not respond? "Wait forever" is a correctness claim; "wait 100 ms then retry" is a liveness claim; "wait 10 ms then enter safe state" is a safety claim. Write the claim down.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Per-call timeouts drift; budgeted timeouts hold a total across calls.</li>
  <li><code>vTaskDelayUntil</code> pins a period to an absolute schedule; <code>vTaskDelay</code> lets execution time stretch it.</li>
  <li>Choose each timeout as a stated policy: forever / retry / safe-state.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'timeout-budget',
          title: 'Timeout Budget Visualizer',
          hint: 'Slide the arrival interval',
          script: 'widgets/timeout-budget.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm font-mono text-label-sm">
    <span class="font-bold text-light-primary">Total budget: 100 ms</span>
    <span id="timeout-summary" class="text-light-on-surface-variant tabular-nums"></span>
  </div>

  <div class="flex flex-col gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
    <div id="timeout-lanes" class="flex flex-col gap-gutter-xs"></div>
    <div class="grid grid-cols-[100px_1fr] gap-gutter-sm font-mono text-label-sm text-light-on-surface-variant tabular-nums">
      <span></span>
      <div id="timeout-axis" class="flex justify-between"></div>
    </div>
  </div>

  <label class="flex items-center gap-gutter-sm font-mono text-label-sm text-light-on-surface-variant">
    <span class="whitespace-nowrap">Item arrival interval</span>
    <input id="timeout-interval" type="range" min="10" max="120" step="5" value="90" class="flex-1 accent-light-primary">
    <span id="timeout-interval-label" class="w-14 text-right tabular-nums">90 ms</span>
  </label>

  <div id="timeout-metrics" class="grid grid-cols-2 gap-gutter-xs sm:grid-cols-4"></div>
  <p id="timeout-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'xTaskCheckForTimeOut’s key service is:',
              a: 'Deducting elapsed time from a remaining budget, correctly across tick overflow (answer B).'
            },
            {
              q: 'vTaskDelay vs vTaskDelayUntil for a 10 ms control loop:',
              a: 'vTaskDelay lets the task’s execution time stretch the period; vTaskDelayUntil pins releases to an absolute schedule (answer B).'
            },
            {
              q: 'A blocking call with portMAX_DELAY expresses the claim:',
              a: '"It is correct to wait forever - the event is guaranteed" (answer B) - a claim to make deliberately.'
            }
          ]
        }
      ]
    }
  ]
};
