module.exports = {
  num: '03',
  title: 'Synchronization',
  summary: 'Races, mutexes, semaphores, inversion, inheritance, deadlock and recursive locks - the concurrency hazards that bite real firmware.',
  lab: { href: '../../module-03-synchronization.html', label: 'Module 03 lab page' },
  lessons: [
    // ------------------------------------------------------------------
    // 3.1
    // ------------------------------------------------------------------
    {
      id: '3.1',
      slug: '3-1-race-conditions',
      title: 'Race Conditions & Critical Sections',
      subtitle: 'One line of C is three instructions - and the scheduler can stop you between any of them.',
      minutes: 14,
      objectives: [
        'Explain what a race condition is at the instruction level',
        'Identify critical sections in real code',
        'Predict the outcome of instruction interleavings'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The bug that is not in your code',
          html: `<p>Two tasks share a counter. Both increment it. Sometimes the final value is wrong - not often, just often enough to ship a broken product.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'shared counter',
          code: `volatile uint32_t counter = 0;   // shared

void vTaskA(void *pv) {
    for (;;) {
        counter++;             // one line of C...
        vTaskDelay(pdMS_TO_TICKS(10));
    }
}
void vTaskB(void *pv) { /* identical */ }`
        },
        {
          type: 'prose',
          title: 'One line of C, three instructions',
          html: `<p>On a Cortex-M, <code>counter++</code> compiles to three instructions:</p>`
        },
        {
          type: 'code',
          lang: 'ASM',
          code: `LDR  r0, [counter]    ; 1. load current value into register
ADD  r0, r0, #1       ; 2. increment the register
STR  r0, [counter]    ; 3. store back to memory`
        },
        {
          type: 'prose',
          title: 'The interleaving that loses an update',
          html: `<p>Now watch what the scheduler can do:</p>`
        },
        {
          type: 'table',
          head: ['Time', 'Task A', 'Task B', 'Memory'],
          rows: [
            ['t1', '<code>LDR</code> → r0 = <strong>5</strong>', '', 'counter = 5'],
            ['t2', '⏸ <em>preempted</em>', '<code>LDR</code> → r0 = <strong>5</strong>', 'counter = 5'],
            ['t3', '', '<code>ADD</code> → r0 = 6', 'counter = 5'],
            ['t4', '', '<code>STR</code> → counter = <strong>6</strong>', 'counter = 6'],
            ['t5', '<code>ADD</code> → r0 = <strong>6</strong> <em>(stale!)</em>', '', 'counter = 6'],
            ['t6', '<code>STR</code> → counter = <strong>6</strong>', '', 'counter = <strong>6</strong>']
          ]
        },
        {
          type: 'prose',
          html: `<p>Two increments. Result: 6. <strong>An update was silently lost.</strong> This is a race condition: the result depends on the <em>timing</em> of execution, not on the logic of the program.</p>`
        },
        {
          type: 'prose',
          title: 'Critical sections',
          html: `<p>A <strong>critical section</strong> is any stretch of code that touches shared state and must execute without interruption. It has three parts:</p>
<ol>
  <li><strong>Entry</strong> - claim exclusive access.</li>
  <li><strong>Body</strong> - touch the shared resource.</li>
  <li><strong>Exit</strong> - release access.</li>
</ol>
<p>The property we need is <strong>mutual exclusion</strong>: at most one task inside the critical section at any moment. Everything in this module - mutexes, semaphores - exists to provide that property.</p>`
        },
        {
          type: 'callout',
          tone: 'danger',
          title: "Why testing won't save you",
          html: `<p>Race conditions may need a <em>specific</em> interleaving to appear - one that occurs once per million runs. Your device passes every test, ships, and fails in the field on a full moon. Concurrency bugs are found by <em>design and analysis</em>, not by testing.</p>`
        },
        {
          type: 'lab',
          tag: 'Race Condition Reproducer',
          title: 'Step through the lost update yourself',
          description: 'Two tasks, one shared counter, instruction-level stepping - then wrap the increment in a mutex and try to make it fail.',
          href: '../../module-03-synchronization.html#race-reproducer'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Race conditions come from <strong>interleaving</strong>, not bad logic.</li>
  <li>One line of C is not atomic. Assume nothing is atomic unless the datasheet says so.</li>
  <li>A critical section needs <strong>mutual exclusion</strong> - the next lessons provide it.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Why can <code>counter++</code> lose updates between two tasks?',
              a: 'It compiles to multiple instructions (load, add, store) and a context switch can occur between them - so one task overwrites the other’s result (answer B).'
            },
            {
              q: 'Which property must a critical section guarantee?',
              a: 'Mutual exclusion: only one task executes it at a time (answer C).'
            },
            {
              q: 'A race condition appears once per week in the field but never in testing. The most likely explanation is:',
              a: 'The triggering interleaving is rare and timing-dependent (answer B) - exactly why concurrency bugs escape testing.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 3.2
    // ------------------------------------------------------------------
    {
      id: '3.2',
      slug: '3-2-mutexes',
      title: 'Mutexes: Ownership Semantics',
      subtitle: 'The lock with an owner - and why that owner is what makes priority inheritance possible.',
      minutes: 12,
      objectives: [
        'Create and use a FreeRTOS mutex',
        'Explain ownership and why only the owner may release',
        'Know where mutexes may NOT be used'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The lock with an owner',
          html: `<p>A <strong>mutex</strong> (MUTual EXclusion) is a lock with a strict rule: <strong>the task that takes it must be the one that gives it back.</strong> This is <em>ownership</em>, and it separates a mutex from a plain semaphore - and makes priority inheritance possible (Lesson 3.6).</p>`
        },
        {
          type: 'prose',
          title: 'Using a mutex in FreeRTOS',
          html: `<p>Both tasks print multi-line messages - without the lock, lines interleave.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'serializing a UART',
          code: `SemaphoreHandle_t xUartMutex;

void vSetup(void) {
    xUartMutex = xSemaphoreCreateMutex();
}

void vPrintTask(void *pv) {
    const char *name = (const char *)pv;
    for (;;) {
        if (xSemaphoreTake(xUartMutex, portMAX_DELAY) == pdTRUE) {
            printf("[%s] line 1\\n", name);   // ── critical section ──
            printf("[%s] line 2\\n", name);   // ── critical section ──
            xSemaphoreGive(xUartMutex);
        }
        vTaskDelay(pdMS_TO_TICKS(100));
    }
}`
        },
        {
          type: 'prose',
          title: 'The mechanics',
          html: `<ul>
  <li><code>xSemaphoreTake(mutex, timeout)</code> - if free, you now <em>own</em> it. If held, you <strong>block</strong> until it is released or the timeout expires.</li>
  <li><code>xSemaphoreGive(mutex)</code> - releases the lock. Only valid from the owning task.</li>
  <li>Blocked tasks form a queue ordered by <strong>priority</strong> - the highest-priority waiter gets the mutex next.</li>
</ul>`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Never in an ISR',
          html: `<p>Mutexes have <strong>no <code>FromISR</code> variants</strong>. Taking or giving a mutex inside an interrupt handler is invalid - ownership and priority inheritance are task concepts. If an ISR touches shared data, protect it differently (Module 05).</p>`
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'Always take with a timeout',
          html: `<p><code>portMAX_DELAY</code> means "wait forever". In production code, prefer a finite timeout and handle the failure - an unexpectedly held mutex is a symptom you want to <em>know</em> about, not hang silently on.</p>`
        },
        {
          type: 'table',
          title: 'The mutex contract',
          head: ['Rule', 'Why'],
          rows: [
            ['Take before touching shared state', 'That is the whole point'],
            ['Give back on <strong>every</strong> path', 'A <code>return</code> before <code>Give</code> is a permanent lock'],
            ['Keep critical sections <strong>short</strong>', 'Every waiter is blocked for the duration'],
            ['Only the owner gives', 'Ownership enables priority inheritance']
          ]
        },
        {
          type: 'lab',
          tag: 'Priority Inversion Theater · Act 1',
          title: 'Two tasks, one lock',
          description: 'Run the "two tasks, one lock" scenario: Task B blocks on the mutex while Task A holds it, and the timeline shows a clean handoff when A gives. A third task arrives in Lesson 3.5.',
          href: '../../module-03-synchronization.html#priority-inversion'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Mutex = mutual exclusion <strong>+ ownership</strong>.</li>
  <li>FreeRTOS mutexes include <strong>priority inheritance</strong> automatically - semaphores do not.</li>
  <li>Mutexes are task-only. Never in ISRs.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'A task takes a mutex, then hits <code>return</code> before giving it back. What happens?',
              a: 'All future takers block forever (answer B) - there is no garbage collection for locks. One of the most common real-world deadlock causes.'
            },
            {
              q: "Why can't a mutex be used inside an ISR?",
              a: 'Ownership and priority inheritance only make sense for schedulable tasks (answer B).'
            },
            {
              q: 'When several tasks block on the same mutex, which gets it first when released?',
              a: 'The highest-priority waiter (answer C); ties break by arrival order.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 3.3
    // ------------------------------------------------------------------
    {
      id: '3.3',
      slug: '3-3-binary-semaphores',
      title: 'Binary Semaphores',
      subtitle: 'A one-bit signal with no owner - the right tool for waking a task, the wrong tool for protecting data.',
      minutes: 12,
      objectives: [
        'Distinguish signaling from mutual exclusion',
        'Synchronize two tasks with a binary semaphore',
        'Use xSemaphoreGiveFromISR to wake a task from an interrupt'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'A signal, not a lock',
          html: `<p>A binary semaphore holds one value: 0 or 1. Unlike a mutex it has <strong>no owner</strong> - any task (or ISR!) can give it, any task can take it. That makes it the wrong tool for protecting data and the <em>right</em> tool for a different job: <strong>signaling</strong>.</p>
<p>Think of it as a flag that says <em>"something happened - wake up."</em></p>`
        },
        {
          type: 'prose',
          title: 'Pattern 1: task-to-task synchronization',
          html: `<p>The processing task consumes <strong>zero CPU</strong> while waiting - it is Blocked, not polling.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `SemaphoreHandle_t xDataReady;

void vSensorTask(void *pv) {          // producer
    for (;;) {
        read_sensor(&sample);
        xSemaphoreGive(xDataReady);   // "data is ready"
        vTaskDelay(pdMS_TO_TICKS(50));
    }
}

void vProcessingTask(void *pv) {      // consumer
    for (;;) {
        xSemaphoreTake(xDataReady, portMAX_DELAY);  // sleep until signaled
        process(sample);
    }
}`
        },
        {
          type: 'prose',
          title: 'Pattern 2: ISR-to-task (the most important one)',
          html: `<p>The interrupt does the minimum (signal) and a task does the real work. This is <strong>deferred interrupt processing</strong> - the heart of Module 05.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `void vButtonISR(void) {                        // runs in interrupt context
    BaseType_t xHigherPriorityTaskWoken = pdFALSE;
    xSemaphoreGiveFromISR(xDataReady, &xHigherPriorityTaskWoken);
    portYIELD_FROM_ISR(xHigherPriorityTaskWoken);
}`
        },
        {
          type: 'table',
          title: 'Mutex vs binary semaphore - the difference that matters',
          head: ['', 'Mutex', 'Binary semaphore'],
          rows: [
            ['Purpose', 'Protect a resource', 'Signal an event'],
            ['Owner', 'Yes - taker must give', 'No - anyone gives'],
            ['Priority inheritance', '<strong>Yes</strong>', '<strong>No</strong>'],
            ['Usable from ISR', 'No', 'Yes (give only)'],
            ['Starts "full"?', 'Yes (available)', 'No (empty)']
          ]
        },
        {
          type: 'callout',
          tone: 'danger',
          title: 'The classic trap',
          html: `<p>Using a binary semaphore <em>as a mutex</em> compiles fine and often works fine - until a priority inversion hangs your system because binary semaphores have <strong>no priority inheritance</strong>. Protect data with mutexes. Signal with semaphores.</p>`
        },
        {
          type: 'lab',
          tag: 'Interrupts & ISR Visualizer',
          title: 'See the ISR-to-task handoff',
          description: 'The Interrupts module visualizes ISR entry/exit and deferred FromISR work. (A dedicated interrupt-latency simulator lands with Module 05 lessons.)',
          href: '../../interrupts.html'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Binary semaphore = one-bit signal for synchronization, no ownership.</li>
  <li>The ISR → semaphore → task pattern is the canonical way to handle interrupts.</li>
  <li>Wrong tool for mutual exclusion: no ownership, no inheritance.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'The main difference between a mutex and a binary semaphore is:',
              a: 'Mutexes have ownership and priority inheritance; semaphores do not (answer B).'
            },
            {
              q: 'Why is a binary semaphore created "empty"?',
              a: 'So the first Take blocks until the first event is signaled (answer B) - an empty semaphore means "nothing has happened yet".'
            },
            {
              q: 'In the ISR pattern, why does the ISR not process the data itself?',
              a: 'ISRs should be minimal; heavy work belongs in a task (answer B) - long ISRs increase latency for every other interrupt.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 3.4
    // ------------------------------------------------------------------
    {
      id: '3.4',
      slug: '3-4-counting-semaphores',
      title: 'Counting Semaphores',
      subtitle: 'From flag to counter: N identical resources, or a backlog of events.',
      minutes: 10,
      objectives: [
        'Model a pool of N identical resources',
        'Count events from a fast producer',
        'Choose correct max/initial counts'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'From flag to counter',
          html: `<p>A counting semaphore generalizes the binary one: its value ranges 0…N. There are two canonical uses.</p>`
        },
        {
          type: 'prose',
          title: 'Use 1 - resource counting',
          html: `<p>You have N identical resources (4 DMA channels, 3 buffers). The semaphore count = how many are free.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `SemaphoreHandle_t xBufPool;

void vSetup(void) {
    // 3 buffers, all initially available
    xBufPool = xSemaphoreCreateCounting(3, 3);
}

void vTask(void *pv) {
    for (;;) {
        xSemaphoreTake(xBufPool, portMAX_DELAY);  // wait for a free buffer
        Buffer_t *b = pool_acquire();
        fill_and_send(b);
        pool_release(b);
        xSemaphoreGive(xBufPool);                  // one more available
    }
}`
        },
        {
          type: 'prose',
          title: 'Use 2 - event counting',
          html: `<p>A fast producer (often an ISR) generates events faster than the consumer handles them. Each <code>Give</code> increments; each <code>Take</code> consumes one event. None are lost as long as the count never hits the max.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `// ISR: pulse arrives on a capture pin
void vCaptureISR(void) {
    BaseType_t hp = pdFALSE;
    xSemaphoreGiveFromISR(xPulseEvents, &hp);
    portYIELD_FROM_ISR(hp);
}

void vMeterTask(void *pv) {
    for (;;) {
        xSemaphoreTake(xPulseEvents, portMAX_DELAY);
        pulses_total++;
    }
}`
        },
        {
          type: 'prose',
          html: `<p><code>uxSemaphoreGetCount()</code> lets you inspect the current value - useful for diagnostics ("how deep is my backlog?").</p>`
        },
        {
          type: 'table',
          title: 'Choosing parameters',
          head: ['Parameter', 'Resource counting', 'Event counting'],
          rows: [
            ['Max count', 'Number of resources', 'Max tolerable backlog'],
            ['Initial count', 'Number of resources (all free)', '0 (no events yet)']
          ]
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Count overflow silently drops events',
          html: `<p><code>Give</code> on a semaphore already at max count <strong>fails</strong> (returns <code>pdFALSE</code> - which ISRs usually ignore). If your event producer can outrun the consumer’s worst-case latency, size the backlog accordingly or accept - and count - the loss.</p>`
        },
        {
          type: 'lab',
          tag: 'Mutex & Semaphore State Visualizer',
          title: 'Drive a counting semaphore',
          description: 'Switch the lab to "Counting (Max 3)" and take/give tokens while watching the wait queue and kernel fields update.',
          href: '../../module-03-synchronization.html#sync-visualizer'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Counting semaphore = integer 0…N with atomic take/give.</li>
  <li>Two idioms: count <em>resources</em> (start full) or count <em>events</em> (start empty).</li>
  <li>Overflowing the count loses events silently - check return values in tasks.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'For a pool of 5 identical buffers, the counting semaphore should be created with:',
              a: 'max 5, initial 5 (answer B) - all five buffers start available.'
            },
            {
              q: 'An ISR gives a counting semaphore that is already at max count. The result:',
              a: 'The give fails and the event is lost (answer B) - size for worst-case burst or handle the loss explicitly.'
            },
            {
              q: 'Which use case does NOT fit a counting semaphore?',
              a: 'Protecting a shared struct from concurrent access (answer C) - that is mutual exclusion; use a mutex.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 3.5
    // ------------------------------------------------------------------
    {
      id: '3.5',
      slug: '3-5-priority-inversion',
      title: 'Priority Inversion (The Mars Pathfinder Story)',
      subtitle: 'The scheduler promises the highest-priority ready task runs. Three tasks and one mutex break that promise.',
      minutes: 15,
      objectives: [
        'Construct a priority inversion scenario',
        "Explain why it defeats the scheduler's guarantees",
        'Retell the Mars Pathfinder incident and its fix'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: "When the scheduler's contract breaks",
          html: `<p>Fixed-priority scheduling makes one promise: <strong>the highest-priority ready task runs.</strong> Priority inversion is the scenario where that promise breaks.</p>
<p>Three tasks:</p>
<ul>
  <li><strong>H</strong> (high priority) - needs the mutex.</li>
  <li><strong>L</strong> (low priority) - holds the mutex.</li>
  <li><strong>M</strong> (medium priority) - CPU-hungry, never touches the mutex.</li>
</ul>`
        },
        {
          type: 'prose',
          title: 'The timeline of doom',
          html: `<p>Follow the priority order as it inverts:</p>`
        },
        {
          type: 'code',
          lang: 'TEXT',
          code: `1. L takes the mutex
2. H wakes up, tries to take the mutex → BLOCKS (L still holds it)
3. L resumes... but M becomes ready
4. M preempts L (higher priority) and runs... and runs...
5. H - the most urgent task - waits not just for L,
   but for EVERY medium-priority task in the system`
        },
        {
          type: 'prose',
          html: `<p>H is effectively running at a priority <strong>below M</strong> - the priority order is <em>inverted</em>. Worse, the delay is <strong>unbounded</strong>: it depends on how long M (and any other medium task) runs, which has nothing to do with the critical section length.</p>`
        },
        {
          type: 'prose',
          title: 'Mars, July 1997',
          html: `<p>The <strong>Mars Pathfinder</strong> lander ran VxWorks. Days after landing, the system began suffering <strong>repeated watchdog resets</strong> - each one losing a day of science.</p>
<p>The cause, diagnosed from Earth by Glenn Reeves’ team at JPL:</p>
<ol>
  <li>A <strong>low-priority</strong> task (gathering meteorology data) held a mutex on the communications bus.</li>
  <li>A <strong>high-priority</strong> bus management task periodically blocked waiting for that mutex.</li>
  <li><strong>Medium-priority</strong> communications tasks - long-running and unpredictable - kept preempting the low-priority task, stretching the hold time without limit.</li>
  <li>The high-priority task missed its deadline. A watchdog noticed incomplete work and <strong>reset the system</strong>.</li>
</ol>
<p>The killer detail: the VxWorks mutexes in use supported priority inheritance, but the flag was <strong>disabled</strong>. The fix was a debug patch uploaded <em>to Mars</em>, flipping inheritance on. The resets stopped.</p>`
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'Read the original account',
          html: `<p>Mike Jones’ 1997 email - <em>"What really happened on Mars"</em> - is one of the great engineering postmortems. Key line: the system <em>was</em> tested under load, but the failure needed a rare alignment of timing windows. Sound familiar? (Lesson 3.1.)</p>`
        },
        {
          type: 'lab',
          tag: 'Priority Inversion Theater',
          title: 'Replay the story',
          description: 'Toggle standard mutex vs priority inheritance and watch Task_High miss its deadline - then recover when inheritance is enabled.',
          href: '../../module-03-synchronization.html#priority-inversion'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Priority inversion: a high-priority task indirectly delayed by lower-priority work.</li>
  <li>It is <strong>unbounded</strong> - that is what makes it fatal to real-time guarantees.</li>
  <li>Mars Pathfinder was fixed remotely by enabling priority inheritance. This is not theoretical.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'In the classic scenario, which task is the true cause of H’s delay?',
              a: 'M, for preempting L while L holds what H needs (answer B) - L’s hold time is bounded; M’s interference is what makes H’s wait unbounded.'
            },
            {
              q: 'Why is the inversion "unbounded"?',
              a: 'H’s delay depends on arbitrary medium-priority execution time, not on the critical section length (answer B).'
            },
            {
              q: 'The Mars Pathfinder fix was:',
              a: 'Enabling priority inheritance on the bus mutex via a remote patch (answer C).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 3.6
    // ------------------------------------------------------------------
    {
      id: '3.6',
      slug: '3-6-priority-inheritance-ceiling',
      title: 'Priority Inheritance & Priority Ceiling',
      subtitle: 'Lend your urgency to whoever holds what you need - or boost the holder the moment it takes the lock.',
      minutes: 14,
      objectives: [
        'Explain how priority inheritance bounds inversion',
        'Explain the priority ceiling protocol and its deadlock bonus',
        "Know FreeRTOS's implementation and its limits"
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Priority Inheritance Protocol (PIP)',
          html: `<p>The idea: <strong>lend your urgency to whoever holds what you need.</strong></p>
<ol>
  <li>Task H blocks on a mutex held by L.</li>
  <li>L is <strong>temporarily boosted to H’s priority</strong> - it "inherits" it.</li>
  <li>L runs at high priority, finishes its critical section quickly - M can no longer preempt it.</li>
  <li>On <code>Give</code>, L drops back to its original priority. H unblocks and runs.</li>
</ol>
<p>Inversion still happens (H does wait for L’s critical section) - but it is now <strong>bounded</strong> by the critical section length, which you control by keeping it short. FreeRTOS mutexes do this <strong>automatically</strong>. No flags, no calls.</p>`
        },
        {
          type: 'prose',
          title: 'Priority Ceiling Protocol (PCP)',
          html: `<p>A stronger idea: don’t wait for a block - raise the priority <strong>the moment the mutex is taken.</strong></p>
<ul>
  <li>Every mutex gets a <strong>ceiling</strong> = the highest priority of any task that can ever take it.</li>
  <li>When any task takes the mutex, it is immediately boosted to the ceiling.</li>
  <li><strong>Bonus property:</strong> PCP <strong>prevents deadlock</strong> among tasks sharing these mutexes - a task holding a ceiling-boosted mutex cannot be preempted by anything that could contend for another mutex in the set, so circular waits cannot form.</li>
</ul>`
        },
        {
          type: 'callout',
          tone: 'insight',
          title: "Where you'll meet PCP",
          html: `<p>POSIX pthreads (<code>PTHREAD_PRIO_PROTECT</code>), AUTOSAR OS (resources use ceiling by default) and most certified-safety RTOSes. FreeRTOS does <strong>not</strong> implement ceiling - inheritance only.</p>`
        },
        {
          type: 'table',
          title: 'Inheritance vs ceiling',
          head: ['', 'Priority inheritance', 'Priority ceiling'],
          rows: [
            ['When the boost happens', 'When a higher task blocks', 'Immediately on take'],
            ['Bounds inversion', 'Yes', 'Yes'],
            ['Prevents deadlock', 'No', 'Yes (within the protocol)'],
            ['FreeRTOS', 'Yes (mutexes)', 'No'],
            ['Overhead', 'Low', 'Needs ceiling assignment analysis']
          ]
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'FreeRTOS inheritance is simplified',
          html: `<p>FreeRTOS inheritance is <strong>not transitive across multiple mutexes</strong>: if H blocks on mutex A held by M, and M blocks on mutex B held by L, L is <em>not</em> boosted through the chain. Deep mutex chains can still produce long blocking. Design rule: <strong>don’t nest mutexes</strong>; if you must, keep chains depth ≤ 1.</p>`
        },
        {
          type: 'lab',
          tag: 'Priority Inversion Theater · Act 2',
          title: 'Compare the protocols',
          description: 'Replay the three-task scenario with standard mutexes vs inheritance. Watch the priority badge of the holder and the deadline marker.',
          href: '../../module-03-synchronization.html#priority-inversion'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Inheritance: boost on block. Bounds inversion to critical-section length. Built into FreeRTOS mutexes.</li>
  <li>Ceiling: boost on take. Also prevents deadlock. Not in FreeRTOS - standard in AUTOSAR/POSIX.</li>
  <li>FreeRTOS inheritance does not chain - avoid nested mutexes.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'With inheritance, while L holds a mutex that H is blocked on, L runs at:',
              a: 'H’s priority (answer B).'
            },
            {
              q: 'Which protocol also prevents deadlock?',
              a: 'Priority ceiling (answer B).'
            },
            {
              q: "FreeRTOS's inheritance limitation is:",
              a: 'It does not propagate through chains of multiple mutexes (answer B) - hence: avoid nested locks.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 3.7
    // ------------------------------------------------------------------
    {
      id: '3.7',
      slug: '3-7-deadlock',
      title: 'Deadlock: The Four Conditions',
      subtitle: 'The freeze no priority can fix - and the three industrial ways out.',
      minutes: 13,
      objectives: [
        'State the four Coffman conditions',
        'Recognize circular-wait lock ordering bugs',
        'Apply prevention strategies: ordering, timeouts, single-lock'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The freeze',
          html: `<p>If A grabs mutex 1 and B grabs mutex 2, each then waits forever for the other. <strong>Deadlock.</strong> No priority can save you - both tasks are Blocked, not Ready. The scheduler is blameless.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `// Task A                          // Task B
xSemaphoreTake(xMutex1, ∞);       xSemaphoreTake(xMutex2, ∞);
xSemaphoreTake(xMutex2, ∞);       xSemaphoreTake(xMutex1, ∞);
// ... never reached              // ... never reached`
        },
        {
          type: 'table',
          title: 'The four Coffman conditions',
          head: ['#', 'Condition', 'Meaning'],
          rows: [
            ['1', '<strong>Mutual exclusion</strong>', 'Resources cannot be shared'],
            ['2', '<strong>Hold and wait</strong>', 'Tasks hold one resource while waiting for another'],
            ['3', '<strong>No preemption</strong>', 'Resources cannot be forcibly taken away'],
            ['4', '<strong>Circular wait</strong>', 'A cycle: A waits on B, B waits on A']
          ]
        },
        {
          type: 'prose',
          html: `<p>Deadlock requires <strong>all four simultaneously</strong>. Break any one and deadlock is impossible. Conditions 1 and 3 are usually intrinsic to mutexes - so we attack <strong>2 and 4</strong>.</p>`
        },
        {
          type: 'prose',
          title: 'Strategy 1 - lock ordering (kills circular wait)',
          html: `<p>Assign every mutex a global rank. All tasks acquire in ascending rank order.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `// Global rule: mutex1 (rank 1) always before mutex2 (rank 2)
// Task B rewritten:
xSemaphoreTake(xMutex1, ∞);   // was: mutex2 first - illegal now
xSemaphoreTake(xMutex2, ∞);`
        },
        {
          type: 'prose',
          html: `<p>Now a cycle cannot form: someone always gets the lower-ranked lock first.</p>`
        },
        {
          type: 'prose',
          title: 'Strategy 2 - timeouts (detect, then recover)',
          html: `<p>A finite timeout turns silent death into a recoverable error.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `if (xSemaphoreTake(xMutex2, pdMS_TO_TICKS(50)) == pdFALSE) {
    xSemaphoreGive(xMutex1);      // back out, don't hold-and-wait
    retry_later();
}`
        },
        {
          type: 'prose',
          title: 'Strategy 3 - one big lock (kills hold-and-wait)',
          html: `<p>Coarse, but a single mutex protecting everything can never deadlock. It is often the <em>right</em> choice for small systems - don’t let anyone shame you out of it.</p>`
        },
        {
          type: 'lab',
          tag: 'Deadlock Detective',
          title: 'Build the cycle, then break it',
          description: 'Acquire and request resources until the wait-for chain closes, then reset and try a lock-ordering fix. The Coffman checklist updates live.',
          href: '../../module-03-synchronization.html#deadlock-detective'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Deadlock needs all four Coffman conditions; prevention = break one.</li>
  <li><strong>Global lock ordering</strong> is the standard industrial fix.</li>
  <li>Timeouts turn silent death into a recoverable error.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Which condition does global lock ordering eliminate?',
              a: 'Circular wait (answer C) - ordered acquisition makes cycles impossible.'
            },
            {
              q: "Why can't the scheduler resolve a deadlock?",
              a: 'Deadlocked tasks are Blocked, not Ready - there is nothing schedulable to fix (answer B).'
            },
            {
              q: 'A mutex take with a finite timeout helps by:',
              a: 'Letting the task detect the stall, release what it holds and retry (answer B) - it breaks hold-and-wait dynamically.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 3.8
    // ------------------------------------------------------------------
    {
      id: '3.8',
      slug: '3-8-recursive-mutexes',
      title: 'Recursive Mutexes',
      subtitle: 'When a task deadlocks against itself - and why the fix is often a design smell.',
      minutes: 9,
      objectives: [
        'Explain self-deadlock and when it arises',
        'Use recursive mutexes correctly (matching take/give counts)',
        'Recognize when a recursive mutex signals a design problem'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Deadlocking against yourself',
          html: `<p><code>log_message</code> calls <code>transmit</code>, which takes the same mutex again. A normal mutex sees "already owned" and blocks - <strong>even though the owner is you.</strong></p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'self-deadlock',
          code: `void log_message(const char *msg) {
    xSemaphoreTake(xLogMutex, ∞);        // takes the lock
    transmit(msg);                        // ← calls transmit()
    xSemaphoreGive(xLogMutex);
}

void transmit(const char *s) {
    xSemaphoreTake(xLogMutex, ∞);        // takes it AGAIN → blocks forever
    uart_write(s);
    xSemaphoreGive(xLogMutex);
}`
        },
        {
          type: 'prose',
          title: 'The fix (and its cost)',
          html: `<p>A recursive mutex counts how many times the <em>owner</em> has taken it. It is released only when gives match takes. Same rules otherwise: owner-only release, priority inheritance included, never in ISRs.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `SemaphoreHandle_t xLogMutex = xSemaphoreCreateRecursiveMutex();

xSemaphoreTakeRecursive(xLogMutex, ∞);   // count: 1
xSemaphoreTakeRecursive(xLogMutex, ∞);   // count: 2 - owner re-entering, OK
xSemaphoreGiveRecursive(xLogMutex);      // count: 1 - still locked!
xSemaphoreGiveRecursive(xLogMutex);      // count: 0 - NOW released`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'A useful tool that invites bad architecture',
          html: `<p>Recursive mutexes often mean "I lost track of who holds what." Deep call stacks silently locking is how critical sections grow unboundedly long - and long critical sections re-introduce priority inversion pain (Lesson 3.5). Prefer restructuring into <code>foo_locked()</code> / <code>foo_unlocked()</code> function pairs, and keep the recursive mutex for genuinely recursive algorithms.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Normal mutex + same task + second take = self-deadlock.</li>
  <li>Recursive mutex: the owner may re-take; released when take/give counts balance.</li>
  <li>If you need one everywhere, your locking boundaries are probably wrong.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'A recursive mutex taken 3 times is fully released after:',
              a: '3 gives (answer C).'
            },
            {
              q: 'Recursive mutexes exist primarily to handle:',
              a: 'A task re-entering code that takes a mutex it already owns (answer B).'
            },
            {
              q: 'A codebase using recursive mutexes on every lock likely indicates:',
              a: 'Unclear lock ownership / locking boundaries (answer B).'
            }
          ]
        }
      ]
    }
  ]
};
