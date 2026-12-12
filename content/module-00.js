module.exports = {
  num: '00',
  title: 'Foundations of Real-Time Systems',
  summary: 'What a kernel is for, what "real-time" actually means, and the vocabulary every later module assumes.',
  lab: { href: '../../index.html#jitter-lab', label: 'Module 00 Jitter Lab' },
  lessons: [
    // ------------------------------------------------------------------
    // 0.1
    // ------------------------------------------------------------------
    {
      id: '0.1',
      slug: '0-1-what-is-an-operating-system',
      title: 'What Is an Operating System?',
      subtitle: 'Bare-metal superloop versus kernel-managed design - and when an RTOS earns its footprint.',
      minutes: 10,
      objectives: [
        'Distinguish bare-metal superloop from kernel-managed design',
        'Name the 6 core kernel services',
        'Decide when an OS is justified'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The hook',
          html: `<p>A microwave and a flight controller both have a CPU. One can live in a <code>while(1)</code> loop; the other cannot. Why?</p>`
        },
        {
          type: 'prose',
          title: 'The superloop',
          html: `<p>Most small firmware starts life as a <strong>foreground/background</strong> system: one infinite loop does all the work, while interrupts handle the truly urgent bits.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'classic superloop',
          code: `int main(void) {
    hardware_init();
    while (1) {
        read_sensors();      // foreground: everything
        update_motor();
        service_display();   // ...shares one timeline
        poll_buttons();
    }
}`
        },
        {
          type: 'prose',
          html: `<p>The ISRs are the background. This architecture works - until one of these happens:</p>
<ul>
  <li>One slow function delays everything behind it.</li>
  <li>There are no priorities: every activity shares one timeline.</li>
  <li>Timing of unrelated features becomes coupled.</li>
  <li>Adding a feature means re-tuning the whole loop.</li>
</ul>`
        },
        {
          type: 'visual',
          title: 'Superloop vs. kernel',
          html: `<div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
  <div class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md flex flex-col items-center gap-gutter-sm">
    <span class="font-mono text-label-sm text-light-primary font-bold">Superloop</span>
    <div class="flex w-full flex-col items-center gap-1 font-mono text-label-sm">
      <span class="w-full rounded-sm border border-light-outline-variant bg-light-surface-container-low px-gutter-sm py-1 text-center">read_sensors()</span>
      <span class="text-light-outline-variant" aria-hidden="true">↓</span>
      <span class="w-full rounded-sm border border-light-outline-variant bg-light-surface-container-low px-gutter-sm py-1 text-center">update_motor()</span>
      <span class="text-light-outline-variant" aria-hidden="true">↓</span>
      <span class="w-full rounded-sm border border-light-outline-variant bg-light-surface-container-low px-gutter-sm py-1 text-center">service_display()</span>
      <span class="text-light-outline-variant" aria-hidden="true">↓</span>
      <span class="w-full rounded-sm border border-light-outline-variant bg-light-surface-container-low px-gutter-sm py-1 text-center">poll_buttons()</span>
      <span class="pt-gutter-xs text-light-primary">↺ forever · one timeline</span>
    </div>
  </div>
  <div class="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md flex flex-col items-center gap-gutter-sm">
    <span class="font-mono text-label-sm text-light-primary font-bold">Kernel</span>
    <div class="flex w-full flex-col items-center gap-2 font-mono text-label-sm">
      <span class="rounded-sm bg-light-primary px-gutter-md py-1 text-center text-light-on-primary">Scheduler</span>
      <span class="text-light-outline-variant" aria-hidden="true">↙ &nbsp; ↓ &nbsp; ↘</span>
      <div class="grid w-full grid-cols-2 gap-1">
        <span class="rounded-sm border border-light-outline-variant bg-light-surface-container-low px-1 py-1 text-center">Task A</span>
        <span class="rounded-sm border border-light-outline-variant bg-light-surface-container-low px-1 py-1 text-center">Task B</span>
        <span class="rounded-sm border border-light-outline-variant bg-light-surface-container-low px-1 py-1 text-center">Task C</span>
        <span class="rounded-sm border border-light-outline-variant bg-light-surface-container-low px-1 py-1 text-center">ISR</span>
      </div>
      <span class="pt-gutter-xs text-light-primary">priorities · preemption</span>
    </div>
  </div>
</div>`
        },
        {
          type: 'prose',
          title: 'Worked example: one slow pass',
          html: `<p>Suppose the loop runs <code>service_display()</code> (40 ms), then <code>read_sensors()</code> (5 ms), then <code>poll_buttons()</code> (2 ms). A button press that lands just after the poll waits for the rest of the pass:</p>
<ol>
  <li>Display refresh: 40 ms, running total 40 ms.</li>
  <li>Sensor read: 5 ms, running total 45 ms.</li>
  <li>Button poll: 2 ms, running total 47 ms.</li>
</ol>
<p>The press is not noticed until the next poll, so the worst-case button latency is about <strong>45 ms</strong> - not because the button code is slow, but because it shares a timeline with the display. An RTOS cannot make the display faster; it lets the button task preempt the display when responsiveness matters.</p>`
        },
        {
          type: 'prose',
          title: 'What a kernel gives you',
          html: `<p>An RTOS kernel provides six services. We will meet them repeatedly; each later module takes one of them deeper rather than asking you to memorize the list up front.</p>`
        },
        {
          type: 'visual',
          title: 'Six kernel services',
          html: `<div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-gutter-xs">
  <div class="flex items-center gap-gutter-sm rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm"><span class="font-mono text-label-sm text-light-primary tabular-nums">01</span><span class="font-body text-body-md text-light-on-surface">Task management</span></div>
  <div class="flex items-center gap-gutter-sm rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm"><span class="font-mono text-label-sm text-light-primary tabular-nums">02</span><span class="font-body text-body-md text-light-on-surface">Scheduling</span></div>
  <div class="flex items-center gap-gutter-sm rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm"><span class="font-mono text-label-sm text-light-primary tabular-nums">03</span><span class="font-body text-body-md text-light-on-surface">Timing services</span></div>
  <div class="flex items-center gap-gutter-sm rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm"><span class="font-mono text-label-sm text-light-primary tabular-nums">04</span><span class="font-body text-body-md text-light-on-surface">Inter-task communication</span></div>
  <div class="flex items-center gap-gutter-sm rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm"><span class="font-mono text-label-sm text-light-primary tabular-nums">05</span><span class="font-body text-body-md text-light-on-surface">Synchronization</span></div>
  <div class="flex items-center gap-gutter-sm rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm"><span class="font-mono text-label-sm text-light-primary tabular-nums">06</span><span class="font-body text-body-md text-light-on-surface">Interrupt management</span></div>
</div>`
        },
        {
          type: 'prose',
          title: 'What an OS costs',
          html: `<p>As a rough starting point, an ARM Cortex-M build of FreeRTOS with a typical feature set uses on the order of <strong>6-12 KB of flash</strong>, a few hundred bytes of kernel RAM plus a stack per task, and roughly <strong>1-2% of the CPU</strong> for a 1 kHz tick. Treat these as planning estimates, not guarantees: the real numbers depend on the port, compiler and optimisation level, enabled features, heap scheme, tick rate, clock speed and how much time the application spends in critical sections.</p>
<p>That is a real price on a 32 KB MCU - and it is never magic. The kernel earns its keep by making concurrency explicit and timing analyzable.</p>`
        },
        {
          type: 'prose',
          title: 'Decision heuristic',
          html: `<p>There is no universal answer, but there is a useful first pass:</p>`
        },
        {
          type: 'visual',
          title: 'RTOS or bare-metal?',
          html: `<div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
  <div class="rounded-md border border-light-primary bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-xs">
    <span class="font-mono text-label-sm text-light-primary font-bold">Reach for an RTOS when</span>
    <ul class="flex list-disc flex-col gap-1 pl-gutter-md font-body text-body-md text-light-on-surface-variant">
      <li>3–4 or more concurrent activities</li>
      <li>Hard timing requirements</li>
      <li>A communication stack (TCP/IP, USB, BLE)</li>
      <li>Multiple developers touch the firmware</li>
    </ul>
  </div>
  <div class="rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-xs">
    <span class="font-mono text-label-sm text-light-secondary font-bold">Stay bare-metal when</span>
    <ul class="flex list-disc flex-col gap-1 pl-gutter-md font-body text-body-md text-light-on-surface-variant">
      <li>The device is single-purpose</li>
      <li>Resources are extreme (8-bit MCU, KB of RAM)</li>
      <li>One loop genuinely fits the timing model</li>
    </ul>
  </div>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: "A superloop's display refresh takes 40 ms. What happens to button response?",
              a: 'Buttons feel laggy: everything shares one timeline, so a 40 ms display pass delays the button poll by up to 40 ms. There is no priority that lets the button jump the queue.'
            },
            {
              q: 'Which is NOT a kernel service: scheduling / IPC / filesystem / timing?',
              a: 'Filesystem. It is middleware layered on top of the kernel, not one of the six core kernel services.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 0.2
    // ------------------------------------------------------------------
    {
      id: '0.2',
      slug: '0-2-what-makes-it-real-time',
      title: 'What Makes It "Real-Time"? Deadlines',
      subtitle: 'Logical correctness is not enough: the result has to arrive in time. Hard, firm and soft deadlines, precisely.',
      minutes: 12,
      objectives: [
        'Define real-time as logical + temporal correctness',
        'Classify hard / firm / soft deadlines',
        'Master the timing vocabulary'
      ],
      scripts: ['widgets/deadline-value.js'],
      blocks: [
        {
          type: 'prose',
          title: 'The definition',
          html: `<p>Real-time does not mean "fast". It means correct in time - the canonical definition comes from John Stankovic:</p>
<blockquote>A real-time system is one in which correctness depends not only on the logical result of computation, but also on the time at which the result is produced.</blockquote>`
        },
        {
          type: 'prose',
          title: 'Real-time is not the same as fast',
          html: `<p><strong>Predictable beats quick.</strong> A guaranteed 10 ms response is better than an average of 1 ms with occasional 100 ms spikes. Real-time engineering is worst-case engineering.</p>`
        },
        {
          type: 'visual',
          title: 'Three deadline classes',
          html: `<div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
  <div class="flex flex-col gap-gutter-xs rounded-md border border-light-error bg-light-error-container p-gutter-md text-light-on-error-container">
    <span class="font-mono text-label-sm font-bold">HARD</span>
    <span class="font-title text-title-md font-bold">Miss = system failure</span>
    <span class="font-body text-body-md">Airbag deployment (~10 ms window), pacemaker pacing, ABS brake modulation.</span>
  </div>
  <div class="flex flex-col gap-gutter-xs rounded-md border border-light-secondary bg-light-surface-container-low p-gutter-md">
    <span class="font-mono text-label-sm font-bold text-light-secondary">FIRM</span>
    <span class="font-title text-title-md font-bold text-light-on-surface">Worthless after the deadline</span>
    <span class="font-body text-body-md text-light-on-surface-variant">A video frame is dropped, not replayed; a VoIP packet arrives too late to use. Occasional misses are tolerated.</span>
  </div>
  <div class="flex flex-col gap-gutter-xs rounded-md border border-light-primary bg-light-surface-container-low p-gutter-md">
    <span class="font-mono text-label-sm font-bold text-light-primary">SOFT</span>
    <span class="font-title text-title-md font-bold text-light-on-surface">Value degrades gracefully</span>
    <span class="font-body text-body-md text-light-on-surface-variant">UI responsiveness, dashboard refresh: late is worse, but still useful.</span>
  </div>
</div>`
        },
        {
          type: 'prose',
          title: 'Timing vocabulary',
          html: `<p>These terms are used for the rest of the course.</p>`
        },
        {
          type: 'table',
          head: ['Term', 'Meaning'],
          rows: [
            ['release time', 'The moment a task becomes ready to run.'],
            ['start time', 'The moment it first gets the CPU.'],
            ['completion time', 'The moment it finishes.'],
            ['response time', 'completion time − release time.'],
            ['absolute deadline', 'The wall-clock instant by which the job must finish.'],
            ['relative deadline', 'The deadline expressed as an offset from release.'],
            ['execution time', 'The CPU time the job actually needs.'],
            ['WCET', 'Worst-case execution time - the number schedulability analysis uses.'],
            ['slack (laxity)', 'deadline − response: the spare time left.']
          ]
        },
        {
          type: 'visual',
          title: 'Annotated task timeline',
          html: `<div class="rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
  <div class="relative h-10 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest">
    <div class="absolute inset-y-0 left-[20%] w-[50%] bg-light-primary text-light-on-primary font-mono text-label-sm flex items-center justify-center">executing</div>
    <div class="absolute inset-y-0 left-0 w-[20%] bg-light-surface-container-high" title="released, waiting"></div>
    <div class="absolute inset-y-0 left-[20%] w-px bg-light-on-surface"></div>
    <div class="absolute inset-y-0 left-[70%] w-px bg-light-on-surface"></div>
    <div class="absolute inset-y-0 left-full w-px -translate-x-full bg-light-error"></div>
  </div>
  <div class="flex justify-between font-mono text-label-sm text-light-on-surface-variant tabular-nums">
    <span>release 0 ms</span><span>start 2 ms</span><span>completion 7 ms</span><span class="text-light-error">deadline 10 ms</span>
  </div>
  <p class="font-body text-body-md text-light-on-surface-variant">Response time = 7 ms − 0 ms = 7 ms. Slack = 10 ms − 7 ms = 3 ms.</p>
</div>`
        },
        {
          type: 'widget',
          id: 'deadline-grapher',
          title: 'Deadline Value Grapher',
          hint: 'Drag the completion time, switch deadline class',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div role="tablist" aria-label="Deadline class" class="inline-flex gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-xs">
      <button type="button" data-dv-mode="hard" aria-selected="true" class="px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change">Hard</button>
      <button type="button" data-dv-mode="firm" aria-selected="false" class="px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface">Firm</button>
      <button type="button" data-dv-mode="soft" aria-selected="false" class="px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface">Soft</button>
    </div>
    <span id="dv-readout" class="font-mono text-label-sm text-light-on-surface-variant tabular-nums">completion 6.0 ms · value 100</span>
  </div>

  <div class="relative h-40 overflow-hidden rounded border border-light-outline-variant bg-light-surface-container-lowest">
    <svg viewBox="0 0 320 100" preserveAspectRatio="none" class="h-full w-full" aria-hidden="true">
      <line x1="266" y1="0" x2="266" y2="100" class="text-light-error" stroke="currentColor" stroke-width="1" stroke-dasharray="4 3"></line>
      <line x1="12" y1="92" x2="308" y2="92" class="text-light-outline-variant" stroke="currentColor" stroke-width="1"></line>
      <path id="dv-curve" fill="none" stroke="currentColor" class="text-light-primary" stroke-width="2" stroke-linejoin="round"></path>
      <circle id="dv-point" r="4" class="fill-light-secondary"></circle>
    </svg>
    <span class="absolute right-2 top-1 font-mono text-label-sm text-light-error">deadline 10 ms</span>
  </div>

  <input id="dv-slider" type="range" min="0" max="12" step="0.1" value="6" aria-label="Task completion time in milliseconds" class="w-full accent-light-primary">

  <div class="grid grid-cols-3 gap-gutter-xs">
    <div class="flex flex-col rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">Deadline</span>
      <span class="font-mono text-mono-md font-bold text-light-on-surface tabular-nums">10.0 ms</span>
    </div>
    <div class="flex flex-col rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">Value</span>
      <span id="dv-value" class="font-mono text-mono-md font-bold text-light-on-surface tabular-nums">100</span>
    </div>
    <div class="flex flex-col rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">Verdict</span>
      <span id="dv-verdict" class="font-mono text-label-sm font-bold text-success">Deadline met</span>
    </div>
  </div>
</div>`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Soft real-time still cares',
          html: `<p>"Soft real-time" does not mean "timing does not matter". An audio buffer underrun is a firm miss - you hear the click.</p>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Classify: antilock braking / smartwatch step counter / live sports stream.',
              a: 'Antilock braking: hard. Smartwatch step counter: soft. Live sports stream: firm (a late frame is dropped, but the stream continues).'
            },
            {
              q: 'Response time = ?',
              a: 'Completion time − release time.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 0.3
    // ------------------------------------------------------------------
    {
      id: '0.3',
      slug: '0-3-determinism-latency-jitter',
      title: 'Determinism, Latency & Jitter',
      subtitle: 'The three words that separate a real-time system from a fast one - defined precisely, then measured.',
      minutes: 12,
      objectives: [
        'Define determinism, latency and jitter precisely',
        'Enumerate jitter sources',
        'Explain why averages mislead'
      ],
      scripts: ['widgets/jitter-scatter.js'],
      blocks: [
        {
          type: 'prose',
          title: 'Three words, defined precisely',
          html: `<p>They are related but not interchangeable. The distinction matters when you specify latency, measure jitter, or explain why a system that feels fast can still miss a deadline.</p>`
        },
        {
          type: 'visual',
          title: 'Determinism · latency · jitter',
          html: `<div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
  <div class="flex flex-col gap-gutter-xs rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
    <span class="font-mono text-label-sm font-bold text-light-primary">DETERMINISM</span>
    <span class="font-body text-body-md text-light-on-surface-variant">The system's temporal behavior is predictable: the worst case is known and bounded. Not "usually fast".</span>
  </div>
  <div class="flex flex-col gap-gutter-xs rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
    <span class="font-mono text-label-sm font-bold text-light-primary">LATENCY</span>
    <span class="font-body text-body-md text-light-on-surface-variant">The delay between an event and its response. Interrupt latency = IRQ assertion to the first ISR instruction.</span>
  </div>
  <div class="flex flex-col gap-gutter-xs rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
    <span class="font-mono text-label-sm font-bold text-light-primary">JITTER</span>
    <span class="font-body text-body-md text-light-on-surface-variant">Variation in timing: period jitter (release-to-release) and response jitter (completion spread).</span>
  </div>
</div>`
        },
        {
          type: 'prose',
          title: 'Where interrupt latency comes from',
          html: `<p>Interrupt latency is the sum of:</p>
<ul>
  <li>Interrupt-disabled regions (critical sections, kernel code).</li>
  <li>Higher-priority ISRs already in flight.</li>
  <li>The hardware exception-entry sequence itself (about 12 cycles on Cortex-M).</li>
</ul>`
        },
        {
          type: 'prose',
          title: 'Where jitter comes from',
          html: `<p>Even with identical code, releases never land at exactly the same instant. The usual suspects:</p>
<ul>
  <li><strong>Caches</strong> - a cold instruction or data cache adds unpredictable cycles.</li>
  <li><strong>Interrupt interference</strong> - other ISRs run first.</li>
  <li><strong>Scheduling decisions</strong> - the kernel may pick a different task first.</li>
  <li><strong>Bus / DMA contention</strong> - memory is shared with peripherals.</li>
  <li><strong>Compiler behavior</strong> - different code paths for the same source.</li>
</ul>`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Averages lie',
          html: `<p>A mean of 1 ms with a max of 80 ms will kill a motor control loop tuned for 2 ms. Always quote the worst case.</p><p class="font-mono text-mono-md text-light-on-surface">"Fast is a benchmark. Deterministic is a guarantee."</p>`
        },
        {
          type: 'prose',
          title: 'How engineers actually measure it',
          html: `<p>Toggle a GPIO at entry and exit and read it on an oscilloscope; count cycles with the Cortex-M <code>DWT</code> cycle counter; or record a trace and analyze the distribution offline (Module 09 goes deeper). One number is never enough: you want min, mean, <strong>max</strong> and a histogram.</p>`
        },
        {
          type: 'prose',
          title: 'Worked example: reading a jitter sample',
          html: `<p>A task should be released every 10 ms. You measure five periods: 10.02, 9.98, 10.05, 10.01 and 10.34 ms.</p>
<ol>
  <li>Minimum period = 9.98 ms.</li>
  <li>Maximum period = 10.34 ms.</li>
  <li>Mean = (10.02 + 9.98 + 10.05 + 10.01 + 10.34) / 5 = 10.08 ms.</li>
  <li>Peak-to-peak jitter = 10.34 - 9.98 = 0.36 ms.</li>
  <li>Worst error from the ideal period = 10.34 - 10.00 = 0.34 ms.</li>
</ol>
<p>The mean looks excellent, but the single 10.34 ms sample is the one that matters: a controller tuned for a 10.1 ms budget would fail. This is why the summary must include max and a distribution, not just an average.</p>`
        },
        {
          type: 'widget',
          id: 'jitter-widget',
          title: 'Jitter Visualizer',
          hint: 'Toggle GPOS / RTOS · drag system load',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div role="tablist" aria-label="Operating system" class="inline-flex gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-xs">
      <button type="button" data-jitter-mode="gpos" aria-selected="false" class="px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface">GPOS (Linux)</button>
      <button type="button" data-jitter-mode="rtos" aria-selected="true" class="px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change">RTOS</button>
    </div>
    <span id="jitter-stats" class="font-mono text-label-sm text-light-on-surface-variant tabular-nums">min 0.01 · avg 0.03 · max 0.06 ms</span>
  </div>

  <div id="jitter-lane" class="relative h-24 overflow-hidden rounded border border-light-outline-variant bg-light-surface-container-lowest"></div>

  <label class="flex items-center gap-gutter-sm font-mono text-label-sm text-light-on-surface-variant">
    <span class="whitespace-nowrap">System load</span>
    <input id="jitter-load" type="range" min="0" max="100" value="30" class="flex-1 accent-light-primary">
    <span id="jitter-load-value" class="w-10 text-right tabular-nums">30%</span>
  </label>

  <p class="font-body text-body-md text-light-on-surface-variant">One illustrative scenario: both systems run the same periodic workload, and load is the share of CPU consumed by other work. At low load the RTOS scheduler's bounded preemption keeps releases close to schedule; on a GPOS, fairness, background work and long kernel paths widen the spread. Real results depend on workload, kernel configuration, drivers and hardware - and an RTOS helps only when priorities, blocking and interrupt latency are designed correctly. A continuously ready high-priority task can still starve lower-priority work.</p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Which matters more for a 10 kHz control loop: average or max response?',
              a: 'Max. The worst case defines correctness - a loop that is usually fast but occasionally late is a broken loop.'
            },
            {
              q: 'Name three jitter sources.',
              a: 'Any three of: interrupts, cache effects, scheduling decisions, bus/DMA contention, compiler behavior.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 0.4
    // ------------------------------------------------------------------
    {
      id: '0.4',
      slug: '0-4-rtos-vs-gpos',
      title: 'RTOS vs GPOS',
      subtitle: 'Fairness for many versus determinism for the few - and why modern cars use both on purpose.',
      minutes: 12,
      objectives: [
        'Articulate the different design goals',
        'Compare concrete kernel behaviors',
        'Choose correctly per product'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Two different design goals',
          html: `<p><strong>General-purpose OSes</strong> (Linux, Windows) optimize throughput and fairness across many applications. The scheduler is built to keep everything moving and make the average case good.</p>
<p><strong>RTOSes</strong> optimize determinism for the few. Scheduling is fixed-priority preemptive: the highest-priority ready task always runs, and the worst-case latency is a design property, not a hope.</p>`
        },
        {
          type: 'table',
          title: 'Side by side',
          head: ['Dimension', 'Linux (GPOS)', 'FreeRTOS (RTOS)'],
          rows: [
            ['Scheduling policy', 'CFS - fair share', 'Fixed-priority preemptive'],
            ['Kernel preemptibility', 'Mostly preemptible, some non-preemptible sections', 'Always preempted by a higher-priority task or ISR'],
            ['Footprint', 'Megabytes', '~9 KB'],
            ['Boot time', 'Seconds', 'Milliseconds'],
            ['Memory protection', 'MMU - virtual memory', 'Optional MPU - no MMU'],
            ['Interrupt latency', 'Statistical, no guarantee', 'Bounded by design']
          ]
        },
        {
          type: 'prose',
          title: 'The middle ground',
          html: `<p>The <code>PREEMPT_RT</code> patch pushes Linux toward bounded latency: nearly all kernel code becomes preemptible, spinlocks become sleeping mutexes, and threaded interrupt handlers appear. It is excellent for soft and many firm workloads - and still not the same as a small kernel with a provable bound.</p>`
        },
        {
          type: 'prose',
          title: 'Hybrid reality',
          html: `<p>Modern cars run Linux on the infotainment screen and an MCU running an RTOS on the brakes. Both, on purpose. The question is never "which OS is better" - it is "what does this subsystem actually need?"</p>`
        },
        {
          type: 'visual',
          title: 'Same interrupt, two response distributions',
          html: `<div class="flex flex-col gap-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
  <div class="flex items-center gap-gutter-sm">
    <span class="w-24 shrink-0 font-mono text-label-sm text-light-on-surface">Linux GPOS</span>
    <div class="relative h-7 flex-1 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest">
      <div class="absolute inset-y-0 left-[6%] w-[58%] bg-light-secondary opacity-30"></div>
      <div class="absolute inset-y-0 left-[18%] w-px bg-light-on-surface"></div>
      <div class="absolute inset-y-0 left-[64%] w-px bg-light-on-surface"></div>
      <span class="absolute inset-y-0 left-[62%] flex items-center font-mono text-label-sm text-light-secondary">variable band</span>
    </div>
  </div>
  <div class="flex items-center gap-gutter-sm">
    <span class="w-24 shrink-0 font-mono text-label-sm text-light-on-surface">RTOS</span>
    <div class="relative h-7 flex-1 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest">
      <div class="absolute inset-y-0 left-[22%] w-[6%] bg-light-primary opacity-40"></div>
      <div class="absolute inset-y-0 left-[24%] w-px bg-light-primary"></div>
      <span class="absolute inset-y-0 left-[32%] flex items-center font-mono text-label-sm text-light-primary">tight, bounded band</span>
    </div>
  </div>
  <span class="font-mono text-label-sm text-light-on-surface-variant">IRQ arrives at the left edge · marker = response time</span>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Why can Linux miss deadlines even on a fast CPU?',
              a: 'Fairness-oriented scheduling, non-preemptible kernel sections and cache/TLB effects mean there is no bounded worst case - speed raises the average, not the guarantee.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 0.5
    // ------------------------------------------------------------------
    {
      id: '0.5',
      slug: '0-5-anatomy-of-an-mcu',
      title: 'Anatomy of an MCU',
      subtitle: 'Registers, stacks, the vector table and NVIC - the hardware picture that every context-switch explanation reuses.',
      minutes: 15,
      objectives: [
        'Identify the registers context switching touches',
        'Read a vector table',
        'Describe exception entry on Cortex-M'
      ],
      scripts: ['widgets/exception-entry.js'],
      blocks: [
        {
          type: 'prose',
          title: "The programmer's model",
          html: `<p>This is the picture Module 01 reuses when we switch tasks. Learn it once.</p>`
        },
        {
          type: 'visual',
          title: 'Cortex-M registers',
          html: `<div class="flex flex-col gap-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
  <div class="flex flex-wrap gap-1">
    ${['R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10', 'R11', 'R12', 'SP (MSP)', 'SP (PSP)', 'LR', 'PC', 'xPSR']
      .map((reg) => `<span class="rounded-sm border border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-0.5 font-mono text-label-sm text-light-on-surface">${reg}</span>`)
      .join('')}
  </div>
  <p class="font-body text-body-md text-light-on-surface-variant">R0–R12 are general purpose. The <strong>two stack pointers</strong> (MSP for handler mode, PSP for thread mode), the link register, the program counter and the flags register round out what a context switch must preserve.</p>
</div>`
        },
        {
          type: 'prose',
          title: 'The stack',
          html: `<p>The Cortex-M stack is <strong>full-descending</strong> and 8-byte aligned: it serves both function calls and exception frames, and every task will eventually get its own. Thread mode can use PSP while handlers use MSP - that separation is what keeps task stacks isolated from interrupt nesting depth.</p>`
        },
        {
          type: 'visual',
          title: 'Vector table (excerpt)',
          html: `<div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md font-mono text-label-sm">
  <div class="flex justify-between gap-gutter-sm"><span class="text-light-on-surface-variant">0 · Initial SP</span><span class="text-light-on-surface">0x2000_8000</span></div>
  <div class="flex justify-between gap-gutter-sm"><span class="text-light-on-surface-variant">1 · Reset</span><span class="text-light-on-surface">Reset_Handler</span></div>
  <div class="flex justify-between gap-gutter-sm"><span class="text-light-on-surface-variant">2 · NMI</span><span class="text-light-on-surface">NMI_Handler</span></div>
  <div class="flex justify-between gap-gutter-sm"><span class="text-light-on-surface-variant">3 · HardFault</span><span class="text-light-on-surface">HardFault_Handler</span></div>
  <div class="flex justify-between gap-gutter-sm"><span class="text-light-on-surface-variant">14 · PendSV</span><span class="text-light-on-surface">PendSV_Handler</span></div>
  <div class="flex justify-between gap-gutter-sm rounded-sm bg-light-surface-variant px-1"><span class="text-light-primary font-bold">15 · SysTick</span><span class="text-light-primary font-bold">SysTick_Handler</span></div>
  <div class="flex justify-between gap-gutter-sm"><span class="text-light-on-surface-variant">16+ · IRQs</span><span class="text-light-on-surface">peripheral handlers</span></div>
</div>`
        },
        {
          type: 'prose',
          title: 'NVIC: the interrupt controller',
          html: `<p>The Nested Vectored Interrupt Controller gives you:</p>
<ul>
  <li><strong>Priority levels</strong> - with 4 priority bits, 16 levels; a lower number is more urgent.</li>
  <li><strong>Tail-chaining</strong> - back-to-back ISRs skip the redundant pop/push, saving cycles.</li>
  <li><strong>Late-arrival preemption</strong> - a more urgent IRQ arriving during stacking takes over the vector fetch.</li>
</ul>`
        },
        {
          type: 'prose',
          title: 'Exception entry is half a context switch',
          html: `<p>On exception entry the hardware automatically pushes <code>R0–R3, R12, LR, PC, xPSR</code> - the "basic frame" - onto the active stack. That is why context switching is cheap: half the work is done in silicon before a single line of RTOS code runs.</p>`
        },
        {
          type: 'prose',
          title: 'SysTick: the heartbeat',
          html: `<p>SysTick is a 24-bit countdown timer wired into the NVIC. The RTOS tick interrupt lives there - it drives delays, timeouts and time slicing (Module 01 covers exactly what the tick ISR does).</p>`
        },
        {
          type: 'widget',
          id: 'exception-animator',
          title: 'Exception Entry Animator',
          hint: 'Step through the hardware sequence',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <span id="exc-step-label" class="font-mono text-label-sm text-light-on-surface tabular-nums">Step 1 / 5 · Instruction completes</span>
    <div class="flex items-center gap-gutter-xs">
      <button type="button" id="exc-fire" class="px-gutter-sm py-gutter-xs rounded bg-light-secondary text-light-on-secondary font-mono text-label-sm hover:opacity-90 transition-colors duration-state-change">Fire IRQ</button>
      <button type="button" id="exc-prev" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm transition-colors duration-state-change">← Prev</button>
      <button type="button" id="exc-next" class="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change">Next →</button>
    </div>
  </div>

  <div class="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
    <div class="flex flex-col gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
      <span class="font-mono text-label-sm text-light-on-surface-variant">Process stack (PSP)</span>
      <div id="exc-stack" class="flex flex-col gap-0.5"></div>
      <span class="font-mono text-label-sm text-light-on-surface-variant">Basic frame = 8 words = 32 bytes</span>
    </div>
    <div class="flex flex-col gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
      <span class="font-mono text-label-sm text-light-on-surface-variant">CPU state</span>
      <div id="exc-state" class="flex flex-col font-mono text-label-sm"></div>
    </div>
  </div>

  <p id="exc-narration" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Which registers does hardware save on exception entry?',
              a: 'R0–R3, R12, LR, PC and xPSR - the basic frame, eight words, 32 bytes.'
            },
            {
              q: 'What lives at vector table entry 15?',
              a: 'The SysTick handler - exception number 15, the RTOS heartbeat.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 0.6
    // ------------------------------------------------------------------
    {
      id: '0.6',
      slug: '0-6-where-rtos-runs',
      title: 'Where RTOS Runs',
      subtitle: 'Automotive, medical, aerospace, industrial, IoT - the same kernel ideas under very different standards.',
      minutes: 10,
      objectives: [
        'Map domains to requirements and RTOS features',
        'Meet the standards acronyms',
        'Learn from famous incidents'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Domains map to requirements',
          html: `<p>Every domain below uses the same building blocks - tasks, priorities, queues, mutexes - but weighs them differently. Safety and certification dominate one field; cost and connectivity dominate another.</p>`
        },
        {
          type: 'visual',
          title: 'Where RTOSes run',
          html: `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
  <div class="flex flex-col gap-gutter-xs rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
    <span class="font-mono text-label-sm font-bold text-light-primary">AUTOMOTIVE</span>
    <span class="font-title text-title-md text-light-on-surface">ISO 26262 · AUTOSAR OS</span>
    <span class="font-body text-body-md text-light-on-surface-variant">Engine ECUs, airbags, ABS. Deadlines in microseconds, functional safety in ASIL levels.</span>
  </div>
  <div class="flex flex-col gap-gutter-xs rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
    <span class="font-mono text-label-sm font-bold text-light-primary">MEDICAL</span>
    <span class="font-title text-title-md text-light-on-surface">IEC 62304</span>
    <span class="font-body text-body-md text-light-on-surface-variant">Insulin pumps, patient monitors. A missed deadline can be a patient-safety event.</span>
  </div>
  <div class="flex flex-col gap-gutter-xs rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
    <span class="font-mono text-label-sm font-bold text-light-primary">AEROSPACE</span>
    <span class="font-title text-title-md text-light-on-surface">DO-178C</span>
    <span class="font-body text-body-md text-light-on-surface-variant">Flight control, spacecraft. Mars Pathfinder and Ingenuity both have VxWorks heritage.</span>
  </div>
  <div class="flex flex-col gap-gutter-xs rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
    <span class="font-mono text-label-sm font-bold text-light-primary">INDUSTRIAL</span>
    <span class="font-title text-title-md text-light-on-surface">PLCs · motion control</span>
    <span class="font-body text-body-md text-light-on-surface-variant">Robot arms and motor drives with microsecond control loops and decades-long uptime.</span>
  </div>
  <div class="flex flex-col gap-gutter-xs rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
    <span class="font-mono text-label-sm font-bold text-light-primary">CONSUMER / IOT</span>
    <span class="font-title text-title-md text-light-on-surface">FreeRTOS ships in billions</span>
    <span class="font-body text-body-md text-light-on-surface-variant">Wearables, sensors, appliances - cost and connectivity rule; Amazon has stewarded FreeRTOS since 2017.</span>
  </div>
</div>`
        },
        {
          type: 'prose',
          title: 'War stories',
          html: `<p>Two incidents explain why this field exists. We will unpack both in later modules.</p>`
        },
        {
          type: 'visual',
          title: 'Two famous failures',
          html: `<div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
  <div class="flex flex-col gap-gutter-xs rounded-md border border-light-secondary bg-light-surface-container-low p-gutter-md">
    <span class="font-mono text-label-sm font-bold text-light-secondary">1997 · Mars Pathfinder</span>
    <span class="font-title text-title-md text-light-on-surface">Priority inversion</span>
    <span class="font-body text-body-md text-light-on-surface-variant">The lander kept resetting on Mars because a low-priority task held a mutex while a medium-priority task preempted it. A watchdog saved the mission - and priority inheritance fixed it. Full story in Module 03.</span>
    <a href="../../module-03-synchronization.html#priority-inversion" class="font-mono text-label-sm font-bold text-light-primary hover:underline">Open Module 03 →</a>
  </div>
  <div class="flex flex-col gap-gutter-xs rounded-md border border-light-secondary bg-light-surface-container-low p-gutter-md">
    <span class="font-mono text-label-sm font-bold text-light-secondary">1985–87 · Therac-25</span>
    <span class="font-title text-title-md text-light-on-surface">Race conditions</span>
    <span class="font-body text-body-md text-light-on-surface-variant">Software interleavings in a radiotherapy machine delivered massive overdoses, killing patients. One of the reasons embedded concurrency is treated as a safety discipline. Reproduce the mechanism in Module 03.</span>
    <a href="../../module-03-synchronization.html#race-reproducer" class="font-mono text-label-sm font-bold text-light-primary hover:underline">Open Module 03 →</a>
  </div>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Match: DO-178C / ISO 26262 / IEC 62304 → avionics / automotive / medical.',
              a: 'DO-178C → avionics. ISO 26262 → automotive. IEC 62304 → medical.'
            }
          ]
        }
      ]
    }
  ]
};
