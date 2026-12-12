module.exports = {
  num: '10',
  title: 'Capstone Labs',
  summary: 'Four guided labs from two blinking LEDs to a deadline-driven motor controller and a full design review.',
  lessons: [
    // ------------------------------------------------------------------
    // 10.1
    // ------------------------------------------------------------------
    {
      id: '10.1',
      slug: '10-1-lab-blink',
      title: 'Lab 1: Blink Tasks + Button ISR',
      subtitle: 'Hello world, done right: two independent periodic tasks and an interrupt that defers properly.',
      minutes: 45,
      objectives: [
        'Create periodic tasks with independent rates',
        'Handle a button interrupt with proper deferred processing',
        'Pass a trace-based verification'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Scenario',
          html: `<p>An instrument panel: <strong>LED1</strong> blinks at 2 Hz, <strong>LED2</strong> at 5 Hz, forever, independently. A <strong>button</strong> toggles the panel between RUN and STANDBY (both LEDs off). Simple enough to finish - strict enough to teach.</p>`
        },
        {
          type: 'table',
          title: 'Requirements',
          head: ['#', 'Requirement', 'Verifies'],
          rows: [
            ['R1', 'LED1 period 500 ms ± 5% (jitter from scheduling is fine; drift is not)', '<code>vTaskDelayUntil</code> or <code>vTaskDelay</code> used correctly'],
            ['R2', 'LED2 period 200 ms ± 5%', 'independent task timing'],
            ['R3', 'Button press → mode change within 50 ms', 'ISR → deferred task latency'],
            ['R4', 'The ISR does <strong>no</strong> GPIO writes for the LEDs and no mode logic', 'Lesson 5.2 discipline'],
            ['R5', 'No busy-waiting anywhere', 'Blocked-state correctness']
          ]
        },
        {
          type: 'prose',
          title: 'Starter code',
          html: `<p>Fill in the TODOs. The comment in <code>vButtonISR</code> is the whole lesson.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `// TODO R1/R2: create two LED tasks
// TODO R3/R4: wire the button ISR

void vButtonISR(void) {
    BaseType_t hp = pdFALSE;
    // TODO: what is the MINIMUM work allowed here? (Lesson 5.2)
    //   1. clear the interrupt flag  ← forget this and enjoy your hang
    //   2. signal something
    portYIELD_FROM_ISR(hp);
}

int main(void) {
    board_init();
    // TODO: tasks, enable interrupts, scheduler
    vTaskStartScheduler();
    for (;;);   // must never arrive
}`
        },
        {
          type: 'prose',
          title: 'Verification',
          html: `<ul>
  <li>Trace shows two periodic lanes at 2 Hz / 5 Hz for 60 s, no drift.</li>
  <li>Press the simulated button: button-ISR lane → handler task → mode flip, latency displayed &lt; 50 ms.</li>
  <li>Hold the button: no interrupt storm (flag cleared properly).</li>
  <li><code>vTaskList</code> output: both LED tasks &gt;90% Blocked, stacks healthy.</li>
</ul>`
        },
        {
          type: 'prose',
          title: 'Solution walkthrough (key moves)',
          html: `<p>The mode logic lives in a <strong>button task</strong> at high priority (Lesson 5.4): the ISR clears the flag and calls <code>vTaskNotifyGiveFromISR</code>. LED tasks check the mode each cycle - or better, the button task <strong>suspends/resumes</strong> them (<code>vTaskSuspend</code>), so standby costs literally zero CPU. <code>vTaskDelayUntil</code> kills drift (Lesson 7.4).</p>`
        },
        {
          type: 'prose',
          title: 'Stretch goals',
          html: `<ol>
  <li>Replace one LED task with an <strong>auto-reload software timer</strong> (Lesson 7.2) - compare stack usage.</li>
  <li>Enable tickless idle and measure simulated power in STANDBY (Lesson 7.3).</li>
  <li>Debounce: physical buttons bounce; absorb it with a one-shot timer (Lesson 7.2 pattern).</li>
</ol>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'The ISR should contain, at most:',
              a: 'Flag clear + notify + yield (answer B).'
            },
            {
              q: 'Using vTaskSuspend for standby beats polling the mode flag because:',
              a: 'Suspended tasks consume zero CPU and cannot wake spuriously (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 10.2
    // ------------------------------------------------------------------
    {
      id: '10.2',
      slug: '10-2-lab-sensor-hub',
      title: 'Lab 2: Sensor Hub',
      subtitle: 'The canonical N:1 funnel: three producers, one queue, one UART owner, and an overflow policy you can defend.',
      minutes: 75,
      objectives: [
        'Build the canonical N:1 funnel architecture',
        'Design and verify an overflow policy',
        'Instrument the system with runtime stats'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Scenario',
          html: `<p>Three simulated sensors (temperature @ 2 Hz, humidity @ 1 Hz, pressure @ 10 Hz) produce timestamped samples. One <strong>logger task</strong> owns the UART. A <strong>stats task</strong> prints system health every 5 s. This is Lesson 4.2’s funnel, built for real.</p>`
        },
        {
          type: 'table',
          title: 'Requirements',
          head: ['#', 'Requirement', 'Verifies'],
          rows: [
            ['R1', 'All producers send to <strong>one</strong> queue; only the logger touches the UART', 'N:1 pattern'],
            ['R2', 'Samples carry: sensor id, value, tick timestamp', 'queue-of-structs'],
            ['R3', 'Queue full → <strong>drop and count</strong>, never block producers (they are time-critical)', 'overflow policy (4.1)'],
            ['R4', 'Logger must never interleave bytes from different samples', 'single ownership'],
            ['R5', 'Stats output: per-task %CPU + drop counter + queue watermark', 'Lesson 9.1'],
            ['R6', 'System survives 100× pressure-sensor rate (fault-injection test)', 'stress verification']
          ]
        },
        {
          type: 'prose',
          title: 'Starter architecture',
          html: `<p>Justify your queue length before writing it.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `typedef struct { uint8_t id; int32_t value; uint32_t tick; } Sample_t;

QueueHandle_t xSampleQueue;      // TODO: length? Justify your choice.
volatile uint32_t ulDropped;     // R3 evidence

void vPressureTask(void *pv) {   // the fast producer - pattern for all three
    TickType_t xLastWake = xTaskGetTickCount();
    for (;;) {
        vTaskDelayUntil(&xLastWake, pdMS_TO_TICKS(100));
        Sample_t s = { .id = PRESSURE, .value = read_pressure(), .tick = xTaskGetTickCount() };
        // TODO R3: send WITHOUT blocking; count drops
    }
}

void vLoggerTask(void *pv) {
    Sample_t s;
    for (;;) {
        // TODO R1/R4: receive and print
    }
}`
        },
        {
          type: 'prose',
          title: 'Verification',
          html: `<ul>
  <li>Trace: three producer lanes at correct rates; logger keeps up at nominal load.</li>
  <li>Queue depth: stable low watermark, never pinned full.</li>
  <li>Fault injection at 100× pressure rate: drops counted, <strong>no producer ever blocks</strong>, system recovers when the rate normalizes.</li>
  <li>Stats show the logger as top CPU consumer (it does the formatting) - is that acceptable? Defend your answer.</li>
</ul>`
        },
        {
          type: 'prose',
          title: 'Solution walkthrough (key moves)',
          html: `<p>Queue length reasoning: worst burst = pressure (10 Hz) plus two stragglers arriving while the logger formats one line (~5 ms). A length-16 queue gives ~1.6 s of total logger stall tolerance - oversized but cheap (16 × 12 B). Producers use <code>xQueueSend(..., 0)</code> - non-negotiable with R3. Logger priority <strong>above</strong> producers (Lesson 4.2) so the queue drains eagerly. The stats task is lowest priority - diagnostics never steal from function.</p>`
        },
        {
          type: 'prose',
          title: 'Stretch goals',
          html: `<ol>
  <li>Replace copy-by-value with a <strong>pool + pointer queue</strong> (Lessons 4.1 + 6.3); measure the timing difference with the DWT counter.</li>
  <li>Add a one-shot <strong>inactivity timer</strong> per sensor: no sample for 3 s → raise an event-group bit → the stats task reports the dead sensor.</li>
  <li>The pressure task becomes an interrupt-driven producer (simulated ADC ISR → <code>xQueueSendFromISR</code>, Lesson 5.3).</li>
</ol>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Producers must use zero block time here because:',
              a: 'A blocked producer misses its own deadlines; dropping is the designed policy (answer B) - R3 is a policy decision, stated in requirements.'
            },
            {
              q: 'Logger priority above producers ensures:',
              a: 'The queue drains promptly and latency stays low (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 10.3
    // ------------------------------------------------------------------
    {
      id: '10.3',
      slug: '10-3-lab-motor',
      title: 'Lab 3: Motor Controller',
      subtitle: 'A 1 kHz hard-deadline control loop, deadline-miss detection, and a supervisor that feeds the watchdog only on trust.',
      minutes: 90,
      objectives: [
        'Implement a hard-deadline control loop',
        'Detect deadline misses and respond with a safe state',
        'Build a multi-task watchdog supervision pattern'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Scenario',
          html: `<p>A simulated DC motor: your <strong>control task</strong> runs at 1 kHz - read position, compute PID, set PWM. Every cycle has a <strong>1 ms hard deadline</strong>. A <strong>housekeeping task</strong> does slower work. A <strong>supervisor task</strong> feeds the hardware watchdog only when every supervised task has checked in fresh. Fail the deadline or the check-in → safe state (PWM = 0) → watchdog reset.</p>`
        },
        {
          type: 'table',
          title: 'Requirements',
          head: ['#', 'Requirement', 'Verifies'],
          rows: [
            ['R1', 'Control loop period 1.000 ms, <strong>no drift</strong>', '<code>vTaskDelayUntil</code> (7.4)'],
            ['R2', 'Deadline miss (cycle overruns 1 ms) detected, counted, reported', 'deadline monitoring'],
            ['R3', 'On 3 consecutive misses → motor to safe state', 'failure policy'],
            ['R4', 'Supervisor feeds the hardware watchdog <strong>only if</strong> all tasks checked in within their windows', 'watchdog pattern'],
            ['R5', 'Housekeeping can never delay the control loop', 'priority assignment, inversion'],
            ['R6', 'A "stuck" housekeeping task (fault injection) causes watchdog reset within 500 ms - with the motor already safe', 'end-to-end safety']
          ]
        },
        {
          type: 'prose',
          title: 'The supervisor pattern (core of the lab)',
          html: `<p>Each supervised task has a check-in slot and a maximum interval. The supervisor’s only action is deciding whether to feed the dog.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `// Each supervised task gets a check-in slot
static volatile TickType_t xLastCheckIn[TASK_COUNT];
static const TickType_t  xMaxInterval[TASK_COUNT] = {
    [TASK_CONTROL] = pdMS_TO_TICKS(5),      // must prove life every 5 ms
    [TASK_HK]      = pdMS_TO_TICKS(200),
};

void vControlTask(void *pv) {
    TickType_t xLastWake = xTaskGetTickCount();
    for (;;) {
        vTaskDelayUntil(&xLastWake, pdMS_TO_TICKS(1));   // R1
        uint32_t t0 = DWT->CYCCNT;                        // R2 evidence (9.4)
        motor_set_pwm(pid_update(&ctrl, read_position()));
        if (DWT->CYCCNT - t0 > CYCLES_PER_MS) deadline_miss();   // R2/R3
        xLastCheckIn[TASK_CONTROL] = xTaskGetTickCount();
    }
}

void vSupervisorTask(void *pv) {   // highest priority of all
    for (;;) {
        vTaskDelay(pdMS_TO_TICKS(50));
        if (all_checkins_fresh() && !safe_state_active) feed_watchdog();
        // else: do NOT feed. Hardware watchdog resets the system. (R4/R6)
    }
}`
        },
        {
          type: 'prose',
          title: 'Verification',
          html: `<ul>
  <li>Trace: control lane is a metronome at 1 kHz; housekeeping fills gaps, never displaces control.</li>
  <li>Fault injection "housekeeping infinite loop": misses counted → safe state → check-ins stop → watchdog bites ≤ 500 ms → clean reset → system restarts in safe state.</li>
  <li>Fault injection "medium-priority CPU hog": recreate priority inversion from Lesson 3.5 - then fix it (control task priority, mutex audit) and re-verify.</li>
</ul>`
        },
        {
          type: 'prose',
          title: 'Solution walkthrough (key moves)',
          html: `<p>Priority ladder: supervisor &gt; control &gt; housekeeping. The control task takes <strong>no mutexes</strong> (nothing to invert - the strongest inversion defense is not sharing anything). Deadline-miss detection uses the DWT counter, and the count surfaces via the stats task from Lab 2 - reuse your own infrastructure. The supervisor’s genius is what it <em>doesn’t</em> do: on suspicion, it simply stops feeding the watchdog. Silence = reset. There is no error-handling path to get wrong.</p>`
        },
        {
          type: 'prose',
          title: 'Stretch goals',
          html: `<ol>
  <li>Prove schedulability: measure control-task WCET (9.4), apply a 25% factor, run the RM check (2.3).</li>
  <li>Windowed watchdog: feeding <em>too early</em> is also a failure - catch a control task that runs twice per period.</li>
  <li>Add tickless idle; verify the 1 kHz loop still meets its deadline (it should - the loop is never the idle case).</li>
</ol>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'The control task avoids mutexes because:',
              a: 'With nothing shared, priority inversion against the hardest deadline is impossible (answer B) - the strongest protocol is not needing one.'
            },
            {
              q: 'The supervisor’s failure action is "stop feeding the watchdog" because:',
              a: 'Silence triggers a hardware reset with no error-handling path that could itself fail (answer B).'
            },
            {
              q: 'vTaskDelayUntil is mandatory (R1) because:',
              a: 'vTaskDelay would add the loop’s execution time to every period - drift (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 10.4
    // ------------------------------------------------------------------
    {
      id: '10.4',
      slug: '10-4-lab-review',
      title: 'Lab 4: Design Review - Find the 5 Bugs',
      subtitle: 'A complete thermostat with five planted defects. Compiles cleanly. Good luck.',
      minutes: 60,
      objectives: [
        "Audit a complete system against everything you've learned",
        'Find, classify and fix five planted bugs',
        'Defend each fix in review language'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Scenario',
          html: `<p>You have inherited "SmartStat", a thermostat: a sensor task, a control task, a display task, a comms task (UART), a software timer for the display backlight, and a temperature ISR. QA reports: <em>"sometimes the display freezes, it crashed once overnight, and the heating relay chattered during comms tests."</em> The code compiles cleanly. Good luck.</p>`
        },
        {
          type: 'table',
          title: 'The five bugs (instructor key - do not peek if you are doing the lab)',
          head: ['#', 'Bug', 'Symptom it produces', 'Lesson'],
          rows: [
            ['1', 'Display protected by a <strong>binary semaphore</strong>, not a mutex', 'Multi-second display freezes under comms load - inversion without inheritance', '3.3, 3.5'],
            ['2', 'Temp ISR calls <code>printf</code> and filters inline', 'UART garbage; relay chatter; 100+ µs ISR', '5.2, 5.4'],
            ['3', 'Comms task stack = 64 words, uses <code>snprintf</code>', 'The overnight crash - overflow on the error-message path', '6.4'],
            ['4', 'Temp IRQ at NVIC priority <strong>2</strong> while <code>configMAX_SYSCALL_INTERRUPT_PRIORITY</code> = 5 - and it calls <code>xQueueSendFromISR</code>', 'Intermittent corruption "somewhere else", hours apart', '5.5'],
            ['5', 'Backlight timer callback calls <code>xQueueReceive</code> with a 200 ms block time', 'Random 200 ms stalls of <em>all</em> timers and deferred event-group operations', '7.1, 7.2']
          ]
        },
        {
          type: 'prose',
          title: 'Your workflow',
          html: `<ol>
  <li><strong>Static pass</strong> (20 min): read the code with the Bug Catalog table (9.3) open. Flag candidates with lesson citations.</li>
  <li><strong>Dynamic pass</strong> (20 min): run the system with tracing on. QA’s symptoms are reproducible - match each trace anomaly to a code suspect.</li>
  <li><strong>Fix &amp; verify</strong> (20 min): minimal diffs. Each fix must reference the requirement it restores and include verification evidence (trace excerpt, watermark, or assert).</li>
</ol>`
        },
        {
          type: 'table',
          title: 'Grading rubric',
          head: ['Points', 'Criterion'],
          rows: [
            ['5 × 10', 'Bug found + root cause correctly named (not just the symptom)'],
            ['5 × 5', 'Fix is minimal and correct'],
            ['5 × 5', 'Verification evidence provided per fix'],
            ['-', 'Passing = 80. Senior-level = 95 + a 6th issue you found that was not planted <em>(there is at least one - there is always one)</em>']
          ]
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'QA’s "display freezes under comms load" most precisely matches bug #:',
              a: 'Bug 1 - binary semaphore + no inheritance + medium-priority comms = inversion (answer B).'
            },
            {
              q: '"Crashed once overnight" is the classic signature of:',
              a: 'Bug 3 - stack overflow on a rare path (6.4), possibly compounded by bug 4’s corruption (answer B). Rare path + hours of uptime = the 6.x signature.'
            },
            {
              q: 'The correct fix for bug 5:',
              a: 'Zero block time in the callback, or notify a task to do the work (answer B) - daemon callbacks never block (7.2).'
            }
          ]
        }
      ]
    }
  ]
};
