module.exports = {
  num: '09',
  title: 'Debugging, Tracing & Analysis',
  summary: 'Runtime statistics, execution traces, the classic bug catalog, and how to measure worst-case execution time honestly.',
  lessons: [
    // ------------------------------------------------------------------
    // 9.1
    // ------------------------------------------------------------------
    {
      id: '9.1',
      slug: '9-1-runtime-stats',
      title: 'Runtime Statistics & vTaskGetRunTimeStats',
      subtitle: 'Observe without stopping: CPU distribution, task states and stack margins in a few lines.',
      minutes: 13,
      objectives: [
        'Enable run-time stats with a fast counter',
        'Interpret per-task CPU usage and task states',
        'Build a live system-health task'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Your first flight recorder',
          html: `<p>Debugging an RTOS system with breakpoints is like debugging a traffic system by stopping all the cars. Instead: <strong>observe without stopping.</strong> The cheapest instrumentation is built in - you just supply a fast clock:</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'FreeRTOSConfig.h',
          code: `#define configGENERATE_RUN_TIME_STATS     1
#define configUSE_TRACE_FACILITY          1
#define configUSE_STATS_FORMATTING_FUNCTIONS 1
#define portCONFIGURE_TIMER_FOR_RUN_TIME_STATS()  vSetupStatsTimer()
#define portGET_RUN_TIME_COUNTER_VALUE()          ulGetStatsCounter()`
        },
        {
          type: 'prose',
          html: `<p>The kernel counts how much <em>counter time</em> each task spends running. The rules:</p>
<ul>
  <li>The counter must run <strong>much faster than the tick</strong> - at least ~10×, ideally more (1 ms tick → 20–50 kHz counter). A spare 32-bit hardware timer is perfect.</li>
  <li>The counter may overflow - it is only ever used for deltas. Do not "fix" it.</li>
</ul>`
        },
        {
          type: 'prose',
          title: 'Reading the output',
          html: `<p><code>vTaskGetRunTimeStats</code> gives the CPU distribution; its companion <code>vTaskList</code> gives the full system census.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `void vStatsTask(void *pv) {
    static char buf[512];
    for (;;) {
        vTaskGetRunTimeStats(buf);
        printf("\\nTask          AbsTime      %%CPU\\n%s\\n", buf);
        vTaskDelay(pdMS_TO_TICKS(5000));
    }
}`
        },
        {
          type: 'code',
          lang: 'TEXT',
          code: `Task          AbsTime      %CPU
--------------------------------
ctrl           830214       41%
logger         201155       10%
sensors        130064        6%
IDLE           841338       41%   ← headroom, made visible

/* vTaskList: state, priority, stack high-water mark (words) */
ctrl        R   3   212
logger      B   2   118      B=Blocked R=Ready X=Running S=Suspended D=Deleted
sensors     B   2   96
IDLE        R   0   110`
        },
        {
          type: 'prose',
          html: `<p>Three facts you can read in seconds: <strong>CPU distribution</strong> (is one task eating everything?), <strong>task states</strong> (is something stuck Blocked?), and <strong>stack margins</strong> (any watermark near zero - Lesson 6.4 - is a live grenade).</p>`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Percentages are cumulative since boot',
          html: `<p>A task that burned CPU during startup and then idled shows a misleadingly high average forever. For <em>instantaneous</em> load, take two samples and compute the delta. The same caveat applies to the IDLE task as a headroom signal.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Stats need a counter ≥10× the tick and three config lines. Cost: nearly zero. Value: enormous.</li>
  <li><code>vTaskGetRunTimeStats</code> → CPU distribution; <code>vTaskList</code> → states + stack watermarks.</li>
  <li>Cumulative percentages lie about the present; diff your samples.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'stats-console',
          title: 'Stats Console',
          hint: 'Step the samples · spot the runaway task',
          script: 'widgets/stats-console.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div class="flex items-center gap-gutter-xs">
      <button type="button" id="stats-next" class="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change">Next sample (+5 s)</button>
      <button type="button" id="stats-reset" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Reset</button>
    </div>
    <span id="stats-clock" class="font-mono text-label-sm text-light-on-surface-variant tabular-nums">t = 5 s</span>
  </div>

  <div class="overflow-x-auto rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
    <pre id="stats-output" class="whitespace-pre font-mono text-mono-md leading-relaxed text-light-on-surface"></pre>
  </div>

  <div class="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
    <div class="flex flex-col gap-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">CPU headroom (IDLE)</span>
      <div class="h-2 overflow-hidden rounded-full bg-light-surface-container-highest"><div id="stats-idle-bar" class="h-full bg-light-primary transition-all duration-surface-enter" style="width:68%"></div></div>
      <span id="stats-idle-label" class="font-mono text-label-sm text-light-on-surface tabular-nums">68% idle</span>
    </div>
    <div class="flex flex-col gap-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">Observation</span>
      <span id="stats-note" class="font-body text-body-md text-light-on-surface-variant">Steady state: IDLE owns most of the CPU.</span>
    </div>
  </div>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'The run-time stats counter should be:',
              a: 'A timer running at least ~10× faster than the tick (answer B).'
            },
            {
              q: 'In vTaskList output, a stack high-water mark of 6 (words) means:',
              a: 'The stack came within 6 words of overflowing - resize urgently (answer B).'
            },
            {
              q: 'IDLE task at 3% CPU tells you:',
              a: 'The system is nearly saturated - almost no headroom (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 9.2
    // ------------------------------------------------------------------
    {
      id: '9.2',
      slug: '9-2-trace-visualization',
      title: 'Trace Visualization',
      subtitle: 'What actually happened, in order - the evidence a breakpoint destroys.',
      minutes: 15,
      objectives: [
        'Explain event-based tracing and its cost model',
        'Read a trace: switches, ISRs, blocking chains',
        'Choose snapshot vs streaming capture'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Beyond statistics',
          html: `<p>Stats tell you <em>how much</em>; traces tell you <em>what actually happened, in order</em>. An <strong>execution trace</strong> is a timestamped event stream recorded inside the target:</p>`
        },
        {
          type: 'code',
          lang: 'TEXT',
          code: `t=1012.3µs  ISR: UART_RX enter
t=1014.1µs  xQueueSendFromISR → task 'parser' unblocked
t=1014.4µs  ISR: UART_RX exit
t=1014.6µs  CONTEXT SWITCH: logger → parser
t=1020.2µs  parser → xQueueReceive (block, 50ms)
t=1020.5µs  CONTEXT SWITCH: parser → logger`
        },
        {
          type: 'prose',
          title: 'How it is recorded',
          html: `<p>The kernel is already full of <strong>trace hooks</strong> (<code>traceTASK_SWITCHED_IN</code>, <code>traceQUEUE_SEND</code>, ...) - empty macros at every interesting point. A trace recorder library (Percepio’s recorder for Tracealyzer, SEGGER’s SystemView) fills those macros with code that appends compact events to a <strong>ring buffer in RAM</strong>. Overhead: typically a few percent of CPU.</p>
<p><strong>Snapshot mode:</strong> record to RAM; on demand (breakpoint, error hook) a debugger halts the target and pulls the buffer out. Perfect for "capture the moment it crashed." <strong>Streaming mode:</strong> continuously offload over RTT/UART/Ethernet for a live view - SEGGER SystemView is famously free with a J-Link.</p>`
        },
        {
          type: 'prose',
          title: 'Reading a trace like a professional',
          html: `<p>Traces expose the difference between the system you <em>designed</em> and the system that <em>runs</em>:</p>
<ul>
  <li><strong>Jitter:</strong> your 10 ms task releases at 10.0, 10.2, 9.8, 12.6… - something is delaying it. Which lane was running at 12.6? Click it.</li>
  <li><strong>Blocking chains:</strong> task A blocks on a queue; the trace shows the <em>sender</em> was preempted by an idle-ish task - priority inversion, visible as a canyon between intent and execution.</li>
  <li><strong>Interrupt storms:</strong> an ISR lane that is a solid bar. The starving tasks beneath it explain themselves.</li>
  <li><strong>The zombie:</strong> a task lane that simply stops - blocked forever on something. What was its last event? The trace <em>ends</em> there for a reason.</li>
</ul>`
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'Trace first, breakpoint second',
          html: `<p>A breakpoint stops the world and destroys the timing evidence. The professional reflex for any timing/ordering bug: <strong>capture a trace of the failure, then</strong> decide where a breakpoint could even survive.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Tracing = timestamped event stream from kernel hooks into a RAM ring buffer; snapshot for postmortem, streaming for live.</li>
  <li>Traces reveal jitter, blocking chains, inversion and starvation - the gap between designed and actual behavior.</li>
  <li>Read backwards from the symptom: late task → why blocked → who held → who preempted.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'trace-viewer',
          title: 'Trace Viewer',
          hint: 'Zoom, click events, read backwards from the symptom',
          script: 'widgets/trace-viewer.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div role="tablist" aria-label="Trace scenario" class="inline-flex gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-xs">
      <button type="button" data-trace-scenario="logger" aria-selected="true" class="px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change">Sluggish Logger</button>
      <button type="button" data-trace-scenario="inversion" aria-selected="false" class="px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface">Priority Inversion</button>
    </div>
    <div class="flex items-center gap-gutter-xs" role="group" aria-label="Zoom">
      <button type="button" data-trace-zoom="1" class="px-gutter-sm py-gutter-xs rounded-sm border border-light-primary bg-light-primary text-light-on-primary font-mono text-label-sm">1×</button>
      <button type="button" data-trace-zoom="2" class="px-gutter-sm py-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary">2×</button>
      <button type="button" data-trace-zoom="4" class="px-gutter-sm py-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary">4×</button>
    </div>
  </div>

  <div class="overflow-x-auto rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
    <div id="trace-canvas" style="width:100%">
      <div id="trace-lanes" class="flex flex-col gap-gutter-xs"></div>
      <div class="mt-gutter-xs grid grid-cols-[100px_1fr] gap-gutter-sm font-mono text-label-sm text-light-on-surface-variant tabular-nums">
        <span></span>
        <div class="flex justify-between"><span>0 ms</span><span>25</span><span>50</span><span>75</span><span>100 ms</span></div>
      </div>
    </div>
  </div>

  <div id="trace-detail" class="rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm font-mono text-label-sm text-light-on-surface-variant">Click any block to inspect the event.</div>
  <p id="trace-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Trace hooks are:',
              a: 'Empty macros at kernel event points that a recorder library fills in (answer B).'
            },
            {
              q: 'For "capture the seconds before a rare crash," choose:',
              a: 'Snapshot mode with the buffer dumped from an error hook (answer B).'
            },
            {
              q: 'A trace shows your task blocked 8 ms on a mutex held by a task that was itself preempted by medium-priority work. You are looking at:',
              a: 'Priority inversion (answer B) - and Module 03 has the fix.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 9.3
    // ------------------------------------------------------------------
    {
      id: '9.3',
      slug: '9-3-bug-catalog',
      title: 'The Bug Catalog: Classic RTOS Failures',
      subtitle: 'Symptom → cause → tool, and the diagnosis order that keeps you from guessing.',
      minutes: 13,
      objectives: [
        'Map symptoms to probable causes using the whole course',
        'Apply a systematic diagnosis order',
        'Preserve evidence instead of destroying it'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Symptom → cause → tool',
          html: `<p>Most RTOS bugs are catalog bugs. Learn the table until the mapping is reflex.</p>`
        },
        {
          type: 'table',
          head: ['Symptom', 'Prime suspects', 'First tool'],
          rows: [
            ['"Intermittent crashes, always somewhere different"', '<strong>Stack overflow</strong> (6.4), race condition (3.1)', 'Stack watermarks + overflow hook'],
            ['"Task stuck forever, system otherwise fine"', '<strong>Deadlock</strong> (3.7), failed take never checked, missed event-group bit (4.4)', 'Debugger: inspect the blocked task’s wait object'],
            ['"Works for hours, then malloc/create fails"', '<strong>Heap fragmentation</strong> (6.5)', '<code>xPortGetMinimumEverFreeHeapSize</code> trend'],
            ['"Corruption around heavy interrupt load"', '<strong>NVIC priority misconfig</strong> (5.5), missing <code>FromISR</code>', '<code>configASSERT</code> enabled? Then audit priorities'],
            ['"Everything got slow after adding feature X"', '<strong>Priority inversion</strong> (3.5), daemon congestion (7.2), priority misassignment (4.2)', 'Trace viewer'],
            ['"Missed deadlines only under load"', 'Unschedulable task set (02), inversion, long critical sections', 'Trace + RTA recheck'],
            ['"Device dead, no output, happens at random"', 'Interrupt flag not cleared (5.2), watchdog reset loop', 'Register dump at reset cause'],
            ['"Data occasionally stale or doubled"', 'Shared-consumer event bits (4.4), queue overflow policy (4.1), notification overwrite (4.5)', 'Trace + counters']
          ]
        },
        {
          type: 'prose',
          title: 'The diagnosis order',
          html: `<ol>
  <li><strong>Reproduce under instrumentation</strong> - never debug a system you cannot observe. Stats task + trace recorder + asserts, always on in development.</li>
  <li><strong>Read the cheap signals first</strong> - watermarks, heap minimum, blocked-task census. Half of all bugs surface here in minutes.</li>
  <li><strong>Trace the failure</strong> - capture the ordering evidence.</li>
  <li><strong>One hypothesis, one change</strong> - change two things and you have learned nothing; you may also have shipped a second bug.</li>
  <li><strong>Verify under 10× stress</strong> - a concurrency fix "verified" at normal load is unverified (Lesson 3.1).</li>
</ol>`
        },
        {
          type: 'callout',
          tone: 'danger',
          title: 'Resets destroy evidence',
          html: `<p>"Reboot and see if it happens again" is the enemy of embedded debugging. Before <em>any</em> reset: dump the reset-cause register, the heap minimum, the task list and the trace buffer. A watchdog reset that erases its own history will happen a thousand times before you catch it. Make failure <strong>loud and self-documenting</strong>: error hooks that capture state <em>then</em> reset.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Most RTOS bugs are catalog bugs: stack, inversion, deadlock, fragmentation, config. Know the symptoms cold.</li>
  <li>Diagnose with cheap observation before expensive intervention.</li>
  <li>Preserve evidence on every failure path; make resets self-documenting.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'bug-clinic',
          title: 'Bug Clinic',
          hint: 'Diagnose six field symptoms',
          script: 'widgets/bug-clinic.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex items-center justify-between font-mono text-label-sm text-light-on-surface-variant">
    <span id="bug-progress" class="tabular-nums">Case 1 / 6</span>
    <span id="bug-score" class="font-bold text-light-primary tabular-nums">Score 0 / 6</span>
  </div>

  <div class="flex flex-col gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
    <span class="font-mono text-label-sm font-bold text-light-secondary">Symptom</span>
    <p id="bug-symptom" class="font-body text-body-lg text-light-on-surface"></p>
    <div id="bug-options" class="flex flex-col gap-gutter-xs"></div>
    <div id="bug-feedback" class="hidden"></div>
  </div>

  <div class="flex items-center justify-between gap-gutter-sm">
    <button type="button" id="bug-next" disabled class="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm opacity-40">Next case →</button>
    <button type="button" id="bug-restart" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Restart</button>
  </div>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: '"Random crashes at unrelated code locations" most strongly suggests:',
              a: 'Stack overflow or memory corruption from another task (answer B).'
            },
            {
              q: 'The correct first response to a watchdog reset in the field:',
              a: 'Capture reset cause, heap minimums, task list and trace buffer before restart (answer B).'
            },
            {
              q: 'A fix for a race condition should be verified by:',
              a: 'Stress testing well beyond normal load conditions (answer B) - rare interleavings need pressure to surface.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 9.4
    // ------------------------------------------------------------------
    {
      id: '9.4',
      slug: '9-4-wcet',
      title: 'WCET: Measuring the Worst Case',
      subtitle: 'Every schedulability guarantee rests on this number. Measurement gives you a lower bound, not the truth.',
      minutes: 14,
      objectives: [
        'Define WCET and its role in schedulability',
        'Measure execution time via GPIO and the DWT cycle counter',
        'Explain why measurement alone can never prove the worst case'
      ],
      scripts: ['widgets/wcet-bench.js'],
      blocks: [
        {
          type: 'prose',
          title: 'The number everything depends on',
          html: `<p>Back in Module 02, schedulability analysis asked for each task’s <strong>Worst-Case Execution Time</strong> - and we quietly assumed you had it. RM bounds and response-time analysis are exactly as trustworthy as the WCET you feed them. <strong>Garbage in, guarantees out the window.</strong> This lesson is where that number comes from.</p>`
        },
        {
          type: 'prose',
          title: 'Method 1: GPIO + oscilloscope - zero-overhead truth',
          html: `<p>Run the measured code between two pin writes:</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `void vControlTask(void *pv) {
    TickType_t xLastWake = xTaskGetTickCount();
    for (;;) {
        vTaskDelayUntil(&xLastWake, pdMS_TO_TICKS(10));
        GPIO_SET(TRIG);            // ↑ rising edge: work begins
        run_control_step();        // the code under test
        GPIO_CLEAR(TRIG);          // ↓ falling edge: work done
    }
}`
        },
        {
          type: 'prose',
          html: `<p>A logic analyzer on the pin shows pulse width = execution time, per invocation, with <strong>zero code overhead</strong>. Run it for hours, log every pulse, take the maximum. This is the field workhorse - cheap, honest, and it captures the <em>real</em> system including cache behavior and compiler output.</p>`
        },
        {
          type: 'prose',
          title: 'Method 2: the DWT cycle counter - inside the chip',
          html: `<p>Cortex-M3+ carries a free-running cycle counter: in-circuit, no pin needed, cycle-accurate - ideal for profiling functions and for histograms of <em>every</em> invocation in a test rig.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `static void dwt_init(void) {
    CoreDebug->DEMCR |= CoreDebug_DEMCR_TRCENA_Msk;
    DWT->CYCCNT = 0;
    DWT->CTRL  |= DWT_CTRL_CYCCNTENA_Msk;
}

uint32_t t0 = DWT->CYCCNT;
run_control_step();
uint32_t cycles = DWT->CYCCNT - t0;     // exact cycles, ±few for instrumentation
float us = (float)cycles / (SystemCoreClock / 1000000U);`
        },
        {
          type: 'prose',
          title: 'The uncomfortable truth about measurement',
          html: `<p>You have now measured the <strong>Observed</strong> Worst-Case Execution Time. The true WCET may be worse, lurking behind:</p>
<ul>
  <li><strong>An input you did not test</strong> - the pathological sensor value that takes the long branch.</li>
  <li><strong>A state you did not reach</strong> - the nearly-full buffer that changes loop counts.</li>
  <li><strong>Cache/flash state</strong> - first execution after reset, or after another task evicted your cache lines.</li>
</ul>
<p>The testing paradox from Lesson 3.1 returns, wearing a timing costume. Mitigations:</p>
<ol>
  <li><strong>Measure with worst-case inputs deliberately constructed</strong>, not whatever the bench produces.</li>
  <li><strong>Measure in the integrated system</strong> (real cache pressure, real interrupts) - or measure clean and add an interference budget.</li>
  <li><strong>Apply a safety factor</strong> - industry practice runs 20–100% on top of measured maxima, depending on criticality.</li>
  <li><strong>Static analysis</strong> (AbsInt aiT, Bound-T, RapiTime) computes WCET <em>bounds</em> from the binary using a processor model - mathematically sound, but needs loop-bound annotations and a model of your exact MCU. This is what certified avionics does; it is also why certified code forbids recursion and unbounded loops.</li>
</ol>`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'The lab maximum is a lower bound on your ignorance',
          html: `<p>"It never took longer than 3.2 ms in testing" means: <em>you never saw worse than 3.2 ms.</em> Ship 3.2 ms into a hard real-time system and you have bet the product that your test coverage was complete. It was not. Use the safety factor.</p>`
        },
        {
          type: 'widget',
          id: 'wcet-bench',
          title: 'WCET Bench',
          hint: 'Sample the function, then hunt the worst case',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div class="flex flex-wrap items-center gap-gutter-xs">
      <button type="button" id="wcet-run" class="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change">Run 10,000 invocations</button>
      <button type="button" id="wcet-worst" aria-pressed="false" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Discover worst-case input</button>
      <button type="button" id="wcet-cold" aria-pressed="false" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Cache-cold mode</button>
    </div>
    <span id="wcet-readout" class="font-mono text-label-sm font-bold text-light-primary tabular-nums">max 0 µs</span>
  </div>

  <div class="relative h-44 overflow-hidden rounded border border-light-outline-variant bg-light-surface-container-lowest">
    <svg id="wcet-histogram" viewBox="0 0 320 120" preserveAspectRatio="none" class="h-full w-full" aria-hidden="true"></svg>
    <span class="absolute left-2 top-1 font-mono text-label-sm text-light-on-surface-variant">execution time histogram</span>
  </div>

  <div id="wcet-stats" class="grid grid-cols-3 gap-gutter-xs"></div>
  <p id="wcet-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>WCET feeds every schedulability guarantee; measure it with GPIO pins (zero overhead) or the DWT cycle counter (in-chip, exact).</li>
  <li>Measurement yields <em>observed</em> WCET - construct worst-case inputs and states deliberately.</li>
  <li>Safety factor on measurements; static analysis with bounds when certification demands proof.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: "GPIO-toggle measurement's main advantage:",
              a: 'Zero instrumentation overhead on the measured code (answer B).'
            },
            {
              q: 'The DWT cycle counter measures:',
              a: 'Exact CPU cycles between two reads (answer B).'
            },
            {
              q: 'Measured maximum execution time in testing is best described as:',
              a: 'A lower bound on the true WCET - plus whatever your test coverage missed (answer B).'
            }
          ]
        }
      ]
    }
  ]
};
