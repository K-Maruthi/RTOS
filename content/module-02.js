module.exports = {
  num: '02',
  title: 'Scheduling',
  summary: 'Preemptive vs cooperative, fixed-priority theory, Rate Monotonic, EDF, response-time analysis and aperiodic work.',
  lab: { href: '../../scheduling.html', label: 'Module 02 lab page' },
  lessons: [
    // ------------------------------------------------------------------
    // 2.1
    // ------------------------------------------------------------------
    {
      id: '2.1',
      slug: '2-1-preemptive-vs-cooperative',
      title: 'Preemptive vs Cooperative',
      subtitle: 'Response time versus synchronization complexity - the oldest trade in RTOS design.',
      minutes: 10,
      objectives: [
        'Define both modes',
        'Reason about worst-case response in each',
        'Know when cooperative wins'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Two modes',
          html: `<p><strong>Preemptive</strong> (<code>configUSE_PREEMPTION 1</code>): a higher-priority task becoming ready immediately takes the CPU (at tick or ISR exit). Best responsiveness; more shared-data exposure.</p>
<p><strong>Cooperative</strong>: a task runs until it blocks or calls <code>taskYIELD()</code>. Context switches happen only at known points → fewer race conditions between tasks, but worst-case response = the longest non-blocking stretch of any higher-priority task.</p>`
        },
        {
          type: 'prose',
          title: 'The trade',
          html: `<p>Preemptive buys response time with synchronization complexity; cooperative buys simplicity with latency. The middle path is the practical norm: a preemptive kernel <em>plus</em> critical sections where shared data demands them (Lesson 3.1).</p>
<p>Still true in both modes: a blocked task never holds the CPU. Blocking discipline is universal.</p>`
        },
        {
          type: 'visual',
          title: 'Same three tasks, two modes',
          html: `<div class="flex flex-col gap-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
  <span class="font-mono text-label-sm font-bold text-light-primary">Preemptive</span>
  <div class="flex h-7 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-label-sm">
    <div class="flex w-[30%] items-center justify-center bg-light-primary text-light-on-primary">Low</div>
    <div class="flex w-[25%] items-center justify-center bg-light-secondary text-light-on-secondary">High preempts</div>
    <div class="flex w-[20%] items-center justify-center bg-light-primary text-light-on-primary">Low</div>
    <div class="flex w-[25%] items-center justify-center bg-light-primary-container text-light-on-primary-container">Idle</div>
  </div>
  <span class="font-mono text-label-sm font-bold text-light-secondary">Cooperative</span>
  <div class="flex h-7 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest font-mono text-label-sm">
    <div class="flex w-[55%] items-center justify-center bg-light-primary text-light-on-primary">Low runs until it blocks</div>
    <div class="flex w-[25%] items-center justify-center bg-light-secondary text-light-on-secondary">High</div>
    <div class="flex w-[20%] items-center justify-center bg-light-primary-container text-light-on-primary-container">Idle</div>
  </div>
  <p class="font-body text-body-md text-light-on-surface-variant">The high-priority task waits for a yield point in cooperative mode - which is exactly the latency you agreed to trade away.</p>
</div>`
        },
        {
          type: 'lab',
          tag: 'Scheduler Simulator',
          title: 'Switch modes and compare',
          description: 'The scheduling lab can run the same task set preemptively or cooperatively - compare the Gantt charts.',
          href: '../../scheduling.html#task-simulator'
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'In cooperative mode, what determines worst-case response for the top-priority task?',
              a: 'The longest run-without-yield of any task that can hold the CPU.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 2.2
    // ------------------------------------------------------------------
    {
      id: '2.2',
      slug: '2-2-fixed-priority-scheduling',
      title: 'Fixed-Priority Scheduling',
      subtitle: 'Mechanics are trivial. Assignment is the science - and predictable failure is a feature.',
      minutes: 10,
      objectives: [
        'Describe FPS mechanics',
        'Frame the priority-assignment problem',
        'Argue its overload behavior as a feature'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'FPS',
          html: `<p>Every task has a static priority; the scheduler always runs the highest-priority ready task. Simple, small, analyzable. FreeRTOS, VxWorks and AUTOSAR OS are all FPS.</p>`
        },
        {
          type: 'prose',
          title: 'The open question',
          html: `<p>The mechanics are trivial - the <em>assignment</em> is the science. The next two lessons answer it (Rate Monotonic and Earliest Deadline First).</p>`
        },
        {
          type: 'prose',
          title: 'Why industry loves it',
          html: `<p>The kernel stays tiny (O(1) selection), behavior is analyzable offline, and the tooling is mature.</p>`
        },
        {
          type: 'prose',
          title: 'Overload behavior',
          html: `<p>In the simple fixed-priority model - periodic independent tasks, static priorities, no blocking and a sustained overload - the scheduler keeps choosing the highest-priority ready task, so the lowest-priority tasks miss first. <strong>That ordering can be a safety feature</strong> when the priority assignment reflects criticality, because failure is predictable instead of arbitrary.</p>
<p>It is not a blanket guarantee. A high-priority task can still miss if its own WCET or deadline is wrong, if a lower-priority task blocks it for too long, if work arrives in bursts, or if the priority assignment is poor. "Critical tasks survive" is a property of the design and its assumptions, not of FPS by itself. Compare EDF's domino effect (Lesson 2.4).</p>`
        },
        {
          type: 'prose',
          title: 'The catch',
          html: `<p>Poor priority assignment silently breaks everything. FPS <em>amplifies</em> design errors rather than hiding them.</p>`
        },
        {
          type: 'prose',
          title: 'Worked example: 130% load by the numbers',
          html: `<p>Three tasks, highest priority first: H (C=2, T=5), M (C=3, T=10), L (C=6, T=10). Utilization is 2/5 + 3/10 + 6/10 = 0.40 + 0.30 + 0.60 = <strong>1.30</strong>.</p>
<ol>
  <li>H is alone above it: R_H = 2 ms, comfortably below 5 ms.</li>
  <li>M sees H's releases: R starts at 3, then 3 + ceil(3/5) x 2 = 5; repeating gives 5. M finishes at 5 ms, below 10 ms.</li>
  <li>L sees both: R starts at 6, then 6 + 1 x 2 + 1 x 3 = 11, then 6 + 3 x 2 + 2 x 3 = 18, then 6 + 4 x 2 + 2 x 3 = 20, and stays at 20.</li>
  <li>L's response is 20 ms against a 10 ms deadline, so L misses - repeatedly, while H and M continue to meet theirs.</li>
</ol>
<p>That is the model's predictable degradation: with this priority order, the low-priority task absorbs the overload. Change the assignment or the criticality assumptions and the conclusion can change, which is why the analysis must be repeated for the actual task set.</p>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'A system at 130% load, FPS, 5 tasks. Which miss first?',
              a: 'The lowest-priority tasks - by design.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 2.3
    // ------------------------------------------------------------------
    {
      id: '2.3',
      slug: '2-3-rate-monotonic',
      title: 'Rate Monotonic Scheduling',
      subtitle: 'Shorter period, higher priority - provably the best fixed-priority assignment, with a conservative utilization bound.',
      minutes: 15,
      objectives: [
        'State the RM rule and optimality result',
        'Compute utilization',
        'Apply the Liu & Layland bound'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The rule',
          html: `<p><strong>Shorter period → higher priority.</strong> Frequency is importance.</p>`
        },
        {
          type: 'prose',
          title: 'Optimality',
          html: `<p>Among all fixed-priority assignments: if RM cannot schedule a task set, no fixed assignment can (Liu &amp; Layland, 1973 - one of the most-cited results in the field).</p>`
        },
        {
          type: 'prose',
          title: 'Utilization and the bound',
          html: `<p>Utilization is <code>U = Σ Cᵢ/Tᵢ</code> (execution time ÷ period, summed). The sufficient condition:<br><code>U ≤ n(2^(1/n) − 1)</code> guarantees RM schedulability.</p>`
        },
        {
          type: 'table',
          head: ['n (tasks)', 'RM bound'],
          rows: [
            ['1', '1.000'],
            ['2', '0.828'],
            ['3', '0.780'],
            ['∞', 'ln 2 ≈ 0.693']
          ]
        },
        {
          type: 'prose',
          title: 'Sufficient is not necessary',
          html: `<p>Task sets above the bound may still be schedulable; the bound is the conservative gate. The exact test is Response Time Analysis (Lesson 2.5).</p>`
        },
        {
          type: 'prose',
          title: 'Assumptions to state out loud',
          html: `<p>Periodic tasks, deadline = period, independent tasks, negligible switch cost, no blocking. Each assumption gets challenged later in the course - which is the honest way to teach a theorem.</p>`
        },
        {
          type: 'prose',
          title: 'Worked example: apply the bound',
          html: `<p>Three periodic tasks with deadline equal to period: (C=1, T=4), (C=2, T=8) and (C=2, T=16).</p>
<ol>
  <li>Utilization: U = 1/4 + 2/8 + 2/16 = 0.25 + 0.25 + 0.125 = <strong>0.625</strong>.</li>
  <li>Three tasks: the Liu and Layland bound is 3 x (2^(1/3) - 1) = 0.780.</li>
  <li>0.625 is below 0.780, so RM is guaranteed to schedule this set if the assumptions hold.</li>
  <li>The guarantee is sufficient, not necessary. A set above 0.780 is not automatically unschedulable; run the exact response-time test before rejecting it.</li>
</ol>`
        },
        {
          type: 'lab',
          tag: 'Schedulability Calculator',
          title: 'Compute U, the bound and exact RTA',
          description: 'Edit periods and execution times and watch the RM bound and exact response-time analysis agree or disagree.',
          href: '../../scheduling.html#sched-calculator'
        },
        {
          type: 'widget',
          id: 'rm-game',
          title: 'RM Assignment Game',
          hint: 'Click tasks highest → lowest priority',
          script: 'widgets/rm-game.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex items-center justify-between font-mono text-label-sm">
    <span class="text-light-on-surface-variant">Click tasks from highest → lowest priority</span>
    <span id="rm-game-status" class="font-bold text-light-primary tabular-nums">0 / 4 assigned</span>
  </div>
  <div id="rm-tasks" class="grid grid-cols-2 gap-gutter-xs"></div>
  <div id="rm-verdict" class="hidden"></div>
  <button type="button" id="rm-reset" class="self-start px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Reset</button>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Tasks (C,T): (1,4), (2,6), (3,12). U? Bound verdict?',
              a: 'U = 0.25 + 0.333 + 0.25 = 0.833 > 0.780 → inconclusive; not provably unschedulable - run RTA.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 2.4
    // ------------------------------------------------------------------
    {
      id: '2.4',
      slug: '2-4-earliest-deadline-first',
      title: 'Earliest Deadline First',
      subtitle: 'Dynamic priorities reach 100% utilization - and fail unpredictably above it.',
      minutes: 12,
      objectives: [
        'Describe EDF and its optimality',
        'Contrast overload behavior with FPS',
        "Explain industry's FPS loyalty"
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The rule',
          html: `<p>Run whichever ready task has the nearest absolute deadline. Priorities are <em>dynamic</em> - they shift as time advances and tasks release.</p>`
        },
        {
          type: 'prose',
          title: 'Optimality',
          html: `<p>For periodic task sets (D = T, preemptive, independent), EDF is schedulable <strong>if and only if U ≤ 1</strong>. Full stop. EDF squeezes 100% from the CPU where RM guarantees only ~69% worst case.</p>`
        },
        {
          type: 'prose',
          title: 'The classic demo',
          html: `<p>Take (C₁=2, T₁=5), (C₂=4, T₂=7): U = 0.4 + 0.571 = 0.971. Above the n=2 RM bound (0.828), so RM is inconclusive - but exact RTA shows RM misses: task 2’s response time converges to 8 &gt; 7. EDF, with U ≤ 1, schedules it cleanly. The simulator renders both.</p>`
        },
        {
          type: 'prose',
          title: 'Overload: the domino effect',
          html: `<p>Past 100% load, EDF’s misses become unpredictable - any task, cascading. FPS misses low-priority tasks first. For safety systems, <em>predictable failure beats efficient failure</em>.</p>`
        },
        {
          type: 'prose',
          title: 'Why FreeRTOS does not do EDF',
          html: `<p>Dynamic priorities complicate kernels, analysis tooling is FPS-first, and certification heritage is FPS. (You can fake EDF by reassigning priorities from a periodic manager task - a common exercise, not a common production choice.)</p>`
        },
        {
          type: 'lab',
          tag: 'Scheduler Simulator',
          title: 'RM vs EDF on the same set',
          description: 'Switch the simulator’s algorithm between fixed-priority RM and EDF and watch the Gantt chart change.',
          href: '../../scheduling.html#task-simulator'
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'EDF schedulability condition (D=T, periodic)?',
              a: 'U ≤ 1 - necessary and sufficient.'
            },
            {
              q: 'Which degrades more predictably under overload?',
              a: 'FPS - misses follow priority order.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 2.5
    // ------------------------------------------------------------------
    {
      id: '2.5',
      slug: '2-5-response-time-analysis',
      title: 'Response Time Analysis',
      subtitle: 'The exact fixed-priority test: iterate interference to a fixed point, then compare to the deadline.',
      minutes: 15,
      objectives: [
        'Run the RTA recurrence by hand',
        'Add the blocking term',
        'Judge schedulability per task'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The exact FPS test',
          html: `<p>For each task, solve by iteration: start with <code>R = Cᵢ</code>, evaluate the recurrence, feed the result back, until it reaches a fixed point (or exceeds the deadline - then the task fails).</p>`
        },
        {
          type: 'code',
          lang: 'TEXT',
          code: `Rᵢ = Cᵢ + Bᵢ + Σ ( ⌈Rᵢ/Tⱼ⌉ · Cⱼ )   for all j higher priority than i`
        },
        {
          type: 'prose',
          title: 'Why the formula is shaped this way',
          html: `<p><code>⌈R/Tⱼ⌉</code> counts how many times task j releases during i’s response window; each release preempts and adds <code>Cⱼ</code>. Interference, quantified exactly. The ceiling is the whole trick: partial releases still cost a full execution.</p>`
        },
        {
          type: 'prose',
          title: 'Worked example',
          html: `<p>Task A (C=1, T=4) is higher priority than task B (C=2, T=10):</p>
<ol>
  <li>R₀ = 2</li>
  <li>R₁ = 2 + ⌈2/4⌉·1 = 2 + 1 = 3</li>
  <li>R₂ = 2 + ⌈3/4⌉·1 = 2 + 1 = 3 → fixed point</li>
  <li>R = 3 ≤ 10 → B is schedulable.</li>
</ol>`
        },
        {
          type: 'prose',
          title: 'The blocking term Bᵢ',
          html: `<p>Time a lower-priority task can hold a resource i needs (priority inversion preview - Lessons 3.5/3.6). RTA is where synchronization comes home to scheduling: a long critical section shows up as extra response time.</p>`
        },
        {
          type: 'prose',
          title: 'Deadline < period',
          html: `<p>RM is no longer optimal; Deadline-Monotonic (shorter deadline → higher priority) takes over. The RTA recurrence still applies - just compare Rᵢ to Dᵢ, not Tᵢ.</p>`
        },
        {
          type: 'lab',
          tag: 'Schedulability Calculator',
          title: 'Converge the recurrence live',
          description: 'The scheduling lab runs exact RTA per task and shows each response time against its deadline.',
          href: '../../scheduling.html#sched-calculator'
        },
        {
          type: 'widget',
          id: 'rta-workbench',
          title: 'RTA Workbench',
          hint: 'Resize tasks · watch the fixed point converge',
          script: 'widgets/rta-workbench.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex items-center justify-between font-mono text-label-sm">
    <span class="text-light-on-surface-variant">Iterative response-time analysis</span>
    <span id="rta-verdict" class="font-bold text-success">SCHEDULABLE</span>
  </div>
  <div class="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
    <div id="rta-sliders" class="flex flex-col gap-gutter-sm"></div>
    <div id="rta-results" class="flex flex-col gap-gutter-xs"></div>
  </div>
  <p id="rta-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Compute R for: task B (C=2, T=10) with one higher-priority task A (C=1, T=4).',
              a: 'R=2 → 2+1=3 → 3+1=3 ✓ R=3.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 2.6
    // ------------------------------------------------------------------
    {
      id: '2.6',
      slug: '2-6-aperiodic-work',
      title: 'Handling Aperiodic Work',
      subtitle: 'Periodic, sporadic, aperiodic - and the server patterns that keep unbounded arrivals from destroying your guarantees.',
      minutes: 12,
      objectives: [
        'Classify arrival patterns',
        'Compare polling vs sporadic servers',
        'Apply the ISR+task pattern'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Taxonomy',
          html: `<ul>
  <li><strong>Periodic</strong> - exact period T.</li>
  <li><strong>Sporadic</strong> - minimum inter-arrival time (a bound you can analyze with).</li>
  <li><strong>Aperiodic</strong> - no bound at all. The dangerous kind.</li>
</ul>`
        },
        {
          type: 'prose',
          title: 'Polling server',
          html: `<p>A periodic task with a budget; aperiodic requests queue for its slot. Simple and analyzable (its bandwidth = budget/period counts into U), but adds up to one period of latency.</p>`
        },
        {
          type: 'prose',
          title: 'Sporadic server',
          html: `<p>Preserves priority and replenishes budget on a schedule - better response, more machinery. Both exist because <em>unbounded</em> aperiodic work would otherwise eat your hard real-time guarantees.</p>`
        },
        {
          type: 'prose',
          title: 'The practical pattern',
          html: `<p>What real firmware does: the ISR captures the event → gives a semaphore or notification → a high-priority handler task does the work. Deferred processing, covered in Module 05.</p>`
        },
        {
          type: 'prose',
          title: 'Protecting the schedule',
          html: `<p>Untamed aperiodic load destroys guarantees; servers exist to bound it. Rate-limit at the source when possible.</p>`
        },
        {
          type: 'lab',
          tag: 'Scheduler Simulator',
          title: 'See the interference',
          description: 'Raise a task’s rate until the set becomes unschedulable and watch which task loses first.',
          href: '../../scheduling.html#task-simulator'
        },
        {
          type: 'widget',
          id: 'aperiodic-storm',
          title: 'Aperiodic Storm',
          hint: 'Toggle the polling server · compare latency',
          script: 'widgets/aperiodic-storm.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <button type="button" id="storm-toggle" aria-pressed="false" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Polling server: OFF</button>
    <span id="storm-verdict" class="font-mono text-label-sm font-bold text-light-error tabular-nums">2 deadlines missed</span>
  </div>

  <div class="flex flex-col gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
    <div id="storm-jobs" class="flex flex-col gap-gutter-xs"></div>
    <div class="grid grid-cols-[52px_1fr] gap-gutter-sm font-mono text-label-sm text-light-on-surface-variant tabular-nums">
      <span></span>
      <div class="flex justify-between"><span>0 ms</span><span>15</span><span>30</span><span>45</span><span>60 ms</span></div>
    </div>
  </div>

  <div id="storm-metrics" class="grid grid-cols-2 gap-gutter-xs sm:grid-cols-4"></div>
  <p id="storm-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Sporadic vs aperiodic?',
              a: 'Sporadic has a minimum inter-arrival bound; aperiodic has none.'
            },
            {
              q: 'Polling server budget 2 ms every 10 ms - bandwidth cost?',
              a: '20% utilization.'
            }
          ]
        }
      ]
    }
  ]
};
