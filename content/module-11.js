module.exports = {
  num: '11',
  title: 'Advanced Topics (The Graduate Track)',
  summary: 'What breaks when the assumptions do: lock-free code, SMP, MPU isolation, mixed criticality, reservation, fieldbus timing, security and energy.',
  lab: { href: '../../multicore.html', label: 'Multi-Core lab page' },
  lessons: [
    // ------------------------------------------------------------------
    // 11.1
    // ------------------------------------------------------------------
    {
      id: '11.1',
      slug: '11-1-lock-free-wait-free',
      title: 'Lock-Free & Wait-Free Programming',
      subtitle: 'Correct by construction for a fixed access pattern - and why volatile is not synchronization.',
      minutes: 16,
      objectives: [
        'Explain why volatile is not synchronization',
        'Implement a correct single-producer/single-consumer ring buffer',
        'Describe memory ordering and the ABA problem'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Why leave locks behind?',
          html: `<p>Mutexes are wonderful - and costly: blocking, context switches, priority-inversion surface area, ISR-forbidden. For the hottest data paths (ISR → task byte streams, audio DMA buffers, logging pipelines) there is another discipline: <strong>structures that are correct by construction for a fixed access pattern</strong>, using hardware atomic operations instead of mutual exclusion.</p>`
        },
        {
          type: 'table',
          title: 'Three tiers of progress guarantee',
          head: ['Tier', 'Guarantee', 'Blocking possible?'],
          rows: [
            ['<strong>Blocking</strong>', 'With locks', 'Yes - worst case unbounded-ish'],
            ['<strong>Lock-free</strong>', '<em>Some</em> thread always makes progress', 'Retries, never blocking'],
            ['<strong>Wait-free</strong>', '<em>Every</em> thread finishes in bounded steps', 'Never - the real-time ideal']
          ]
        },
        {
          type: 'prose',
          title: 'The trap door: volatile is not synchronization',
          html: `<p><code>volatile</code> tells the <strong>compiler</strong> not to cache the variable in a register. It says <em>nothing</em> about:</p>
<ul>
  <li><strong>CPU reordering</strong> - the core may reorder your stores relative to each other (store buffers).</li>
  <li><strong>Multicore visibility</strong> - another core’s cache may not see your write yet.</li>
</ul>
<p>Correctness requires <strong>memory ordering</strong> - explicit instructions about which operations must be visible before others. C11 gives the vocabulary: <code>memory_order_acquire</code> (reads) and <code>memory_order_release</code> (writes).</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'common and wrong',
          code: `volatile uint32_t head, tail;   // ❌ no ordering, no visibility guarantee`
        },
        {
          type: 'prose',
          title: 'The workhorse: SPSC ring buffer',
          html: `<p>One producer, one consumer. Each owns one index. This constraint is what makes it correct without locks - the same single-reader/single-writer contract as stream buffers (Lesson 4.3), now understood at the metal:</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `#include <stdatomic.h>

#define RB_SIZE 64

typedef struct {
    uint8_t  buffer[RB_SIZE];
    _Atomic uint32_t head;   // next read  - written ONLY by consumer
    _Atomic uint32_t tail;   // next write - written ONLY by producer
} RingBuf_t;

bool rb_push(RingBuf_t *rb, uint8_t b) {                 // producer side
    uint32_t tail = atomic_load_explicit(&rb->tail, memory_order_relaxed);
    uint32_t next = (tail + 1) % RB_SIZE;
    // full when next would collide with head
    if (next == atomic_load_explicit(&rb->head, memory_order_acquire))
        return false;
    rb->buffer[tail] = b;                                 // write data FIRST
    atomic_store_explicit(&rb->tail, next, memory_order_release);  // publish AFTER
    return true;
}

bool rb_pop(RingBuf_t *rb, uint8_t *out) {               // consumer side
    uint32_t head = atomic_load_explicit(&rb->head, memory_order_relaxed);
    if (head == atomic_load_explicit(&rb->tail, memory_order_acquire))
        return false;                                     // empty
    *out = rb->buffer[head];
    atomic_store_explicit(&rb->head, (head + 1) % RB_SIZE, memory_order_release);
    return true;
}`
        },
        {
          type: 'prose',
          title: 'Why each ordering matters',
          html: `<p>The producer’s <code>release</code> store on <code>tail</code> guarantees the consumer that <em>if it sees the new tail, it is guaranteed to see the data write that preceded it</em>. The consumer’s <code>acquire</code> load completes the pair. Remove the orderings and a reordering CPU can publish the tail before the data - the consumer reads garbage "legally".</p>
<p><strong>The one-slot sacrifice:</strong> <code>head == tail</code> means empty, so full must be declared one slot early. A 64-byte buffer holds 63. The alternative (a separate counter) reintroduces the shared-write problem we just eliminated.</p>`
        },
        {
          type: 'prose',
          title: 'The ABA problem',
          html: `<p>Lock-free algorithms often use compare-and-swap: <em>"if the pointer still equals A, swap in B."</em> Failure mode: between read and CAS, the value went A → B → <strong>A</strong>. CAS succeeds - but the <em>meaning</em> changed (a freed-and-reallocated node, say, in a lock-free stack). Classic fix: <strong>tagged pointers</strong> - CAS a (pointer, counter) pair; the counter changes on every update, so A→B→A becomes detectably A₁→B→A₂.</p>`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Lock-free is a scalpel, not a lifestyle',
          html: `<p>SPSC rings are simple and safe. General lock-free queues and stacks are among the hardest artifacts in computing - published, peer-reviewed implementations have been found buggy years later. Rule: use lock-free for proven patterns (SPSC ring, atomic flags), use locks for everything else, and never roll a lock-free algorithm you cannot model-check.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li><code>volatile</code> is not synchronization. Ordering, not freshness, is the hard part.</li>
  <li>SPSC ring: two indices, two owners, acquire/release pairing, one sacrificed slot.</li>
  <li>Lock-free’s sweet spot is fixed access patterns; general lock-free structures are expert-only territory.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'lockfree-ring',
          title: 'Lock-Free Ring Buffer Visualizer',
          hint: 'Step the producer and consumer',
          script: 'widgets/lockfree-ring.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div class="flex items-center gap-gutter-xs">
      <button type="button" id="ring-produce" class="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change">Producer writes →</button>
      <button type="button" id="ring-consume" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">← Consumer reads</button>
      <button type="button" id="ring-reset" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant font-mono text-label-sm hover:text-light-on-surface transition-colors duration-state-change">Reset</button>
    </div>
    <span id="ring-state" class="font-mono text-label-sm font-bold text-light-primary">EMPTY</span>
  </div>

  <div id="ring-slots" class="grid grid-cols-4 gap-gutter-xs"></div>

  <div class="flex flex-wrap items-center justify-between gap-gutter-sm font-mono text-label-sm text-light-on-surface-variant tabular-nums">
    <span id="ring-head">head (producer) = 0</span>
    <span id="ring-tail">tail (consumer) = 0</span>
    <span id="ring-occupancy">0 / 4 slots</span>
  </div>

  <p id="ring-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'The core failure of volatile-only "lock-free" code is:',
              a: 'It prevents compiler caching but not CPU reordering or multicore invisibility (answer B) - synchronization is about ordering and visibility, which volatile never promised.'
            },
            {
              q: 'The SPSC ring sacrifices one slot because:',
              a: 'head == tail must unambiguously mean "empty", so full is declared one early (answer B).'
            },
            {
              q: 'ABA is prevented by:',
              a: 'Tagged pointers - a version counter bundled into the CAS (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 11.2
    // ------------------------------------------------------------------
    {
      id: '11.2',
      slug: '11-2-multicore-smp',
      title: 'Multicore & SMP: When Parallelism Gets Real',
      subtitle: 'Two cores break the assumptions your single-core code was built on - starting with "only one thing runs at a time".',
      minutes: 18,
      objectives: [
        'Contrast AMP and SMP architectures',
        'Configure FreeRTOS SMP: cores, affinity and the new rules',
        'Recognize the failure modes that only exist with true parallelism'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Two philosophies of more cores',
          html: `<p><strong>AMP (Asymmetric MultiProcessing):</strong> each core runs its own kernel - its own scheduler, ready lists, everything. Cores cooperate through shared-memory mailboxes (OpenAMP/RPMsg). Think: <em>two computers that share RAM.</em> Deterministic, isolated, common in mixed-criticality systems (Linux on A-cores, FreeRTOS on an M-core).</p>
<p><strong>SMP (Symmetric MultiProcessing):</strong> <strong>one</strong> kernel schedules across <strong>all</strong> cores. One ready list. The N highest-priority ready tasks run on the N cores <em>right now</em>.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'FreeRTOS SMP',
          code: `#define configNUMBER_OF_CORES         2
#define configUSE_CORE_AFFINITY       1

// Pin the control task to core 0 (cache locality, isolation):
vTaskCoreAffinitySet(xControlTask, (1 << 0));
// Leave comms task free to run anywhere:
vTaskCoreAffinitySet(xCommsTask,  (1 << 0) | (1 << 1));   // or NULL = any`
        },
        {
          type: 'prose',
          title: 'The assumption that just died',
          html: `<p>On one core you learned: <em>only one thing executes at a time; preemption happens at defined points.</em> On SMP: <strong>two tasks genuinely execute simultaneously.</strong> Consequences:</p>
<ol>
  <li><strong>Critical sections got narrower.</strong> <code>taskENTER_CRITICAL()</code> masks interrupts on <em>your</em> core only. The other core is still running - and can touch your shared data mid-"critical section". Cross-core shared data needs real mutual exclusion (a mutex - the SMP-aware kernel handles task-level locking - or spinlocks for the rare core-vs-core kernel cases).</li>
  <li><strong>Priority is no longer a serialization guarantee.</strong> On one core, a higher-priority task could never overlap a lower one. On two, they run side by side. Every "they cannot overlap" assumption is now a bug report.</li>
  <li><strong>Lock-free rules harden.</strong> The SPSC ring from Lesson 11.1 now faces genuine concurrent execution plus cache coherency - acquire/release ordering is no longer optional decoration.</li>
</ol>`
        },
        {
          type: 'prose',
          title: 'Cache coherency & false sharing',
          html: `<p>Cores keep memory coherent via protocols (MESI and friends): a cache line lives in exactly one core’s cache while written. Two implications:</p>
<ul>
  <li>Shared data is eventually consistent <em>at the line level</em> - but "eventually" is per-line and unordered across lines. Hence the ordering rules.</li>
  <li><strong>False sharing:</strong> two <em>unrelated</em> variables that happen to share one cache line. Core 0 hammers <code>stats_a</code>, core 1 hammers <code>stats_b</code>; the hardware ping-pongs the whole line on every write. Both cores crawl despite "no shared data".</li>
</ul>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'padding hot per-core data',
          code: `typedef struct {
    uint32_t counter;
    uint8_t  _pad[64 - sizeof(uint32_t)];   // own the whole cache line
} CoreStats_t __attribute__((aligned(64)));`
        },
        {
          type: 'prose',
          title: 'Does SMP help real-time?',
          html: `<p>Honestly: <strong>it trades determinism for throughput.</strong> Contention for shared caches, buses and memory widens WCET distributions - sometimes dramatically (the "multicore WCET problem" is an active certification headache; CAST-32A is the avionics guidance). Choose SMP when you need throughput and can bound interference; choose AMP when isolation matters more than utilization.</p>`
        },
        {
          type: 'lab',
          tag: 'Multi-Core Lab',
          title: 'Compare SMP, pinning and AMP',
          description: 'Switch architectures, watch cache-hit and jitter telemetry change, then contend on a spinlock.',
          href: '../../multicore.html'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>AMP = separate kernels, isolation; SMP = one kernel, throughput, new hazards.</li>
  <li>True parallelism breaks priority-as-serialization and per-core critical sections.</li>
  <li>Cache lines are the real unit of sharing; pad per-core hot data. SMP widens WCET - budget for interference.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'taskENTER_CRITICAL on core 0 of an SMP system:',
              a: 'Masks interrupts on core 0 only - the other core still runs (answer B) - cross-core data still needs real mutual exclusion.'
            },
            {
              q: 'Two cores slow down while writing <em>different</em> variables. Likely cause:',
              a: 'False sharing - both variables share one cache line (answer B). Pad to cache-line boundaries.'
            },
            {
              q: 'A control system needing hard isolation between a certified and an uncertified component should prefer:',
              a: 'AMP - separate kernels per core (answer B): isolation is an architecture property, not a configuration.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 11.3
    // ------------------------------------------------------------------
    {
      id: '11.3',
      slug: '11-3-mpu-memory-protection',
      title: 'Memory Protection with the MPU',
      subtitle: 'A permission table for physical memory: silent corruption becomes an attributed, immediate fault.',
      minutes: 15,
      objectives: [
        'Distinguish MPU from MMU',
        'Create privileged and restricted tasks in FreeRTOS-MPU',
        'Use the MPU as a safety and security boundary'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'What the MPU is (and is not)',
          html: `<p>The Memory Protection Unit on Cortex-M is a <strong>permission table for physical memory</strong>, checked on every access, with no address translation.</p>`
        },
        {
          type: 'table',
          head: ['', 'MPU (Cortex-M)', 'MMU (Cortex-A)'],
          rows: [
            ['Address translation', 'None - physical addresses', 'Yes - virtual memory'],
            ['Demand paging', 'No', 'Yes'],
            ['Regions', '8–16, power-of-two sized', 'Page tables, thousands'],
            ['Purpose', 'Protection &amp; isolation', 'Protection + abstraction']
          ]
        },
        {
          type: 'prose',
          html: `<p>Region rules that bite: <strong>the base address must be aligned to the region size</strong>, sizes are powers of two, minimum 32 bytes. An 8 KB region must start at an 8 KB boundary. Overlapping regions: the higher-numbered region’s attributes win.</p>`
        },
        {
          type: 'prose',
          title: 'FreeRTOS-MPU: two classes of tasks',
          html: `<p>Privileged tasks behave like normal FreeRTOS. Restricted tasks run unprivileged with an explicit memory map:</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `// Privileged tasks: the default. Full access, like normal FreeRTOS.
xTaskCreate(vControlTask, "ctrl", 256, NULL, 2, NULL);

// Restricted tasks: run unprivileged, with an explicit memory map
const TaskParameters_t xSensorTaskDef = {
    .pvTaskCode      = vSensorTask,
    .pcName          = "sensor",
    .usStackDepth    = 256,
    .pvParameters    = NULL,
    .uxPriority      = 1,
    .puxStackBuffer  = xSensorStack,
    .xRegions = {
        { xSensorStack,        512,  portMPU_REGION_READ_WRITE },
        { (void *)0x40020000,  1024, portMPU_REGION_READ_WRITE },  // its UART regs
        { xSharedSampleBuffer, 128,  portMPU_REGION_READ_WRITE },  // the ONLY shared window
    },
};
xTaskCreateRestricted(&xSensorTaskDef, NULL);`
        },
        {
          type: 'prose',
          html: `<p>A restricted task touching anything outside its regions → <strong>MemManage fault</strong> → your handler decides: log, kill the task, reset. A wild pointer in the sensor task can no longer silently corrupt the control task. "Intermittent crashes somewhere unrelated" becomes a precise, attributed fault at the offending instruction.</p>`
        },
        {
          type: 'prose',
          title: 'Kernel calls from jail: the privilege-escalation dance',
          html: `<p>Restricted tasks still need <code>xQueueSend</code>. The port solves it with <strong>MPU wrappers</strong>: the API call traps through <strong>SVC</strong>, the CPU escalates to privileged mode, the kernel validates parameters and executes, then drops privilege on return. User code never gets direct kernel-structure access.</p>
<p><strong>Costs to budget:</strong> the MPU is reprogrammed on <strong>every context switch</strong> involving restricted tasks (microseconds), and regions are scarce - typically 3 task-definable plus stack and defaults. Design your memory maps accordingly.</p>`
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'One mechanism, two arguments',
          html: `<p>A task that <em>cannot</em> write outside its window cannot corrupt its neighbors (safety) and cannot be a stepping stone for an attacker who compromises it (security). One mechanism, two certifications’ worth of justification. Zephyr’s userspace mode is the same idea with different plumbing.</p>`
        },
        {
          type: 'prose',
          title: 'What the MPU cannot do',
          html: `<ul>
  <li>No virtual addressing - pointers are physical; no swapping, no overcommit.</li>
  <li>8–16 regions total; complex maps do not fit.</li>
  <li>No protection <em>between privileged tasks</em> - kernel and privileged tasks remain one trust domain.</li>
  <li>Alignment constraints waste memory at region edges.</li>
</ul>`
        },
        {
          type: 'lab',
          tag: 'MPU Region Probe',
          title: 'Trigger real MemManage faults',
          description: 'Switch privilege modes and probe flash, stack, kernel TCB and XN regions - watch access flip from granted to fault.',
          href: '../../memory.html#mpu-partitioning'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>MPU = physical-address permission table; regions are power-of-two, size-aligned and scarce.</li>
  <li>Restricted tasks + MemManage faults convert silent corruption into attributed, immediate failures.</li>
  <li>The MPU is simultaneously a safety boundary and a security boundary. It is not an MMU.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'An MPU region of 8 KB must:',
              a: 'Start at an 8 KB-aligned address (answer B) - base alignment equals region size.'
            },
            {
              q: 'A restricted task calling xQueueSend works via:',
              a: 'An SVC trap that escalates privilege for the kernel call, then drops it (answer B).'
            },
            {
              q: 'Compared to an MMU, the MPU lacks:',
              a: 'Virtual address translation and demand paging (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 11.4
    // ------------------------------------------------------------------
    {
      id: '11.4',
      slug: '11-4-mixed-criticality',
      title: 'Mixed-Criticality Systems',
      subtitle: 'Certification-grade pessimism applied everywhere is unaffordable and unschedulable - so run two world models.',
      minutes: 16,
      objectives: [
        'Explain why certification cost drives mixed-criticality design',
        'Apply the Vestal model: multiple WCET estimates',
        'Implement LO/HI mode switching with graceful degradation'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The economic problem',
          html: `<p>Certifying software to the highest assurance level costs ~10–100× more per line than low-assurance software (Lesson 8.3). Real systems mix both on one processor: a cluster has ASIL-D warning telltales <em>and</em> QM-grade media playback. "Certify everything at the highest level" is unaffordable; "just give the critical stuff higher priority" has a hidden flaw.</p>
<p><strong>The flaw:</strong> certification-grade WCET analysis (Lesson 9.4) is <em>pessimistic</em> - worst cache behavior, worst path, everything. A telltale task might measure C = 0.5 ms but certify at C = 2.1 ms. Schedule everything with certified WCETs and the system is unschedulable on paper. Use measured WCETs and your safety argument is built on sand.</p>`
        },
        {
          type: 'prose',
          title: 'The Vestal model (2007)',
          html: `<p>Assign each task <strong>multiple WCET estimates, one per assurance level</strong>:</p>`
        },
        {
          type: 'table',
          head: ['Task', 'Criticality', 'C(LO) - measured + buffer', 'C(HI) - certified pessimistic'],
          rows: [
            ['Telltale render', 'HI', '0.5 ms', '2.1 ms'],
            ['Brake monitor', 'HI', '0.3 ms', '1.4 ms'],
            ['Media art fetch', 'LO', '3 ms', 'not needed'],
            ['Nav ETA update', 'LO', '2 ms', 'not needed']
          ]
        },
        {
          type: 'prose',
          title: 'Two modes',
          html: `<ul>
  <li><strong>LO mode (normal):</strong> schedule with C(LO) for everyone. Everything fits; media art flows.</li>
  <li><strong>Mode-switch trigger:</strong> any HI-criticality task overruns its C(LO) - the optimistic world model just failed, and the pessimistic one is now in force.</li>
  <li><strong>HI mode:</strong> guarantee the HI tasks using C(HI). The math only closes if you reclaim capacity - so <strong>LO tasks are degraded, suspended or dropped</strong> (least critical first). Graceful degradation with a formal guarantee.</li>
</ul>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `void vModeMonitor(void *pv) {              // highest priority
    for (;;) {
        if (any_hi_task_exceeded_C_LO()) {     // checked via per-task budget hooks
            system_mode = HI;
            for (int i = 0; i < n_lo_tasks; i++)
                vTaskSuspend(xLoTasks[i]);     // reclaim capacity, deterministically
            log_event(MODE_SWITCH_HI);         // this event is a certification artifact
        }
        vTaskDelay(pdMS_TO_TICKS(1));
    }
}`
        },
        {
          type: 'prose',
          title: 'The scheduling theorems (existence, not derivation)',
          html: `<ul>
  <li>Static-priority mixed-criticality (HI tasks above LO tasks) with mode switch is analyzable: response-time analysis <strong>per mode</strong>, plus a mode-switch transition analysis.</li>
  <li>The certification argument: <em>only</em> HI tasks need the expensive C(HI) evidence; LO tasks need only cheap C(LO). That is the entire economic win.</li>
  <li>Research frontier (know the names): AMC (Adaptive Mixed Criticality), EDF-VD (EDF with Virtual Deadlines). Same idea, better utilization.</li>
</ul>`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'The mode switch itself must be certified',
          html: `<p>The monitor, the trigger detection, the suspension logic - all of it is HI-criticality code, because HI-mode correctness depends on it. A mode-switch mechanism with a bug is a system whose safety net has a hole. Keep the monitor tiny, static and audited.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Mixed criticality exists because certification-grade pessimism, applied everywhere, is unaffordable and unschedulable.</li>
  <li>Vestal: per-level WCETs; overrun of C(LO) triggers HI mode; LO tasks shed by design, not by luck.</li>
  <li>The switch mechanism is itself safety-critical. Per-mode schedulability analysis replaces single-mode analysis.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'mc-mode-switch',
          title: 'Mixed-Criticality Mode-Switch Simulator',
          hint: 'Trigger a budget overrun · watch LO tasks drop',
          script: 'widgets/mc-mode-switch.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div class="flex items-center gap-gutter-xs">
      <button type="button" id="mc-overrun" aria-pressed="false" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Inject LO overrun</button>
      <button type="button" id="mc-reset" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant font-mono text-label-sm hover:text-light-on-surface transition-colors duration-state-change">Reset</button>
    </div>
    <span id="mc-mode" class="font-mono text-label-sm font-bold text-light-primary">MODE: LO</span>
  </div>

  <div id="mc-tasks" class="flex flex-col gap-gutter-xs"></div>

  <div id="mc-metrics" class="grid grid-cols-2 gap-gutter-xs sm:grid-cols-4"></div>
  <p id="mc-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'HI tasks carry two WCET estimates because:',
              a: 'Cheap evidence suffices normally; expensive pessimistic evidence is reserved for when the optimistic model fails (answer B).'
            },
            {
              q: 'The mode-switch trigger is:',
              a: 'Any HI-criticality task exceeding its C(LO) (answer B).'
            },
            {
              q: 'In HI mode, LO tasks are:',
              a: 'Degraded, suspended or dropped to guarantee HI tasks under C(HI) (answer B) - graceful degradation with a formal guarantee.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 11.5
    // ------------------------------------------------------------------
    {
      id: '11.5',
      slug: '11-5-resource-reservation',
      title: 'Resource Reservation & Bandwidth Servers',
      subtitle: 'Analysis without enforcement is a promise. The Constant Bandwidth Server turns it into a contract.',
      minutes: 15,
      objectives: [
        'Explain temporal isolation and why utilization caps need enforcement',
        'Apply the Constant Bandwidth Server rules',
        'Sketch budget enforcement on top of FreeRTOS'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The missing guarantee',
          html: `<p>Module 02 gave you <em>analysis</em>: if utilization ≤ bound, deadlines hold. But analysis assumes every task <em>behaves</em> - stays within WCET, releases no faster than its period. What enforces that against a buggy task, a flood of aperiodic requests, or a third-party component you do not control? Nothing in a standard fixed-priority kernel. <strong>Resource reservation</strong> adds the missing enforcement: each task (or server) gets a guaranteed, <em>capped</em> share of the CPU.</p>
<p>The property purchased is <strong>temporal isolation</strong>: <em>no task’s misbehavior can steal another task’s guaranteed share.</em> Combined with the MPU’s spatial isolation (Lesson 11.3), you get full fault containment.</p>`
        },
        {
          type: 'prose',
          title: 'Constant Bandwidth Server (CBS) - the classic algorithm',
          html: `<p>Wrap each workload in a server with two parameters: <strong>(Qs, Ts)</strong> - maximum budget per period. Its <em>bandwidth</em> is <strong>Us = Qs/Ts</strong> (e.g., Qs = 2 ms, Ts = 10 ms → 20% of CPU, guaranteed and capped).</p>
<p>The rules:</p>
<ol>
  <li>While the server executes, its <strong>budget drains</strong> in real time.</li>
  <li>Budget hits zero → the server’s <strong>deadline is postponed</strong> by Ts and its <strong>budget refilled</strong> by Qs. Postponing demotes the server in an EDF schedule - it can never exceed its share, no matter what it asks for.</li>
  <li>New work arrives with an empty server → budget refilled, fresh deadline assigned.</li>
  <li>Schedulability test: <strong>Σ Us ≤ 1</strong> - beautifully simple.</li>
</ol>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'budget enforcement sketch',
          code: `// Sketch: budget enforcement via task accounting hooks
void vApplicationTickHook(void) {
    if (xCurrentServer && xCurrentServer->budget > 0)
        xCurrentServer->budget--;                    // drain per tick (or finer via DWT)
    if (xCurrentServer && xCurrentServer->budget == 0) {
        xCurrentServer->deadline += xCurrentServer->period;   // postpone
        xCurrentServer->budget    = xCurrentServer->capacity; // refill
        resort_ready_list_by_deadline();                      // EDF bookkeeping
    }
}`
        },
        {
          type: 'prose',
          html: `<p>Production implementations track budget at microsecond resolution with runtime-stats counters (Lesson 9.1) - tick granularity is too coarse.</p>`
        },
        {
          type: 'table',
          title: 'Hard vs soft reservation',
          head: ['', 'Soft (classic CBS)', 'Hard'],
          rows: [
            ['On budget exhaustion', 'Deadline postponed - task runs later', 'Task <strong>suspended</strong> until replenishment'],
            ['Overrunning work', 'Eventually completes', 'Delayed to next period'],
            ['Use for', 'Soft/aperiodic workloads, media', 'Untrusted/buggy components'],
            ['FreeRTOS fit', 'Custom EDF layer needed', 'Possible on fixed priority with suspend/resume enforcement']
          ]
        },
        {
          type: 'prose',
          title: 'The graduation from aperiodic servers',
          html: `<p>Module 02’s sporadic server was a polite fiction: it worked because we <em>declared</em> task parameters. CBS turns the declaration into a <strong>runtime-enforced contract</strong>. This is also exactly how hypervisors partition CPU between VMs on mixed-criticality ECUs - the same idea, one stack up.</p>`
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'Reservation turns unknowns into line items',
          html: `<p>A third-party library with unknown timing? Do not analyze it - <em>cap it</em>. Wrap it in a server at 15% bandwidth. Its worst case is now a schedule line item you control, not a mystery you hope about. The most practical trick in this module.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Analysis without enforcement is a promise; reservation makes it a contract.</li>
  <li>CBS: drain budget on execution; on exhaustion, postpone deadline + refill. Bandwidth capped by construction; test is Σ Us ≤ 1.</li>
  <li>Hard reservation suspends, soft postpones. Both deliver temporal isolation - the completion of fault containment alongside the MPU.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'cbs-budget',
          title: 'CBS Bandwidth Visualizer',
          hint: 'Slide budget and period · see the reservation',
          script: 'widgets/cbs-budget.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div id="cbs-sliders" class="grid grid-cols-1 gap-gutter-md sm:grid-cols-2"></div>

  <div class="flex flex-col gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
    <div class="flex items-center justify-between font-mono text-label-sm text-light-on-surface-variant">
      <span>CPU reservation</span>
      <span id="cbs-bandwidth" class="font-bold text-light-primary tabular-nums">20.0%</span>
    </div>
    <div id="cbs-bar" class="flex h-8 items-stretch overflow-hidden rounded-sm border border-light-outline-variant"></div>
  </div>

  <div id="cbs-metrics" class="grid grid-cols-2 gap-gutter-xs sm:grid-cols-4"></div>
  <p id="cbs-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'A server with Qs = 3 ms, Ts = 12 ms has bandwidth:',
              a: '0.25 - 25% of CPU (answer B) - Us = Qs/Ts.'
            },
            {
              q: "When a CBS server's budget exhausts mid-execution:",
              a: 'Deadline postponed by Ts and budget refilled - capping its share (answer B).'
            },
            {
              q: 'Temporal isolation means:',
              a: 'One task’s overrun cannot consume another task’s guaranteed CPU share (answer B) - spatial isolation is the MPU’s job.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 11.6
    // ------------------------------------------------------------------
    {
      id: '11.6',
      slug: '11-6-realtime-communication',
      title: 'Real-Time Communication: CAN, TSN & End-to-End Latency',
      subtitle: 'The bus is a scheduler - and the end-to-end deadline is the only one that matters.',
      minutes: 16,
      objectives: [
        'Analyze CAN arbitration as a scheduling problem',
        'Explain TSN time-aware shaping',
        'Compose and bound end-to-end latency budgets'
      ],
      scripts: ['widgets/can-arbitration.js'],
      blocks: [
        {
          type: 'prose',
          title: 'The bus is a scheduler',
          html: `<p>Everything you know about task scheduling has a bus-level analog: messages are tasks, the bus is the CPU, arbitration is the scheduling policy. And just like tasks, the question is never average latency - it is the <strong>worst case</strong>.</p>`
        },
        {
          type: 'prose',
          title: 'CAN: priority arbitration done in hardware',
          html: `<p>CAN’s genius is <strong>non-destructive bitwise arbitration</strong>. Every transmitter sends its message ID bit-by-bit while monitoring the bus. Dominant (0) beats recessive (1). The moment a transmitter sees a dominant bit where it sent recessive, it <strong>backs off instantly</strong> - no collision, no retry storm, no lost time.</p>
<p>Consequence: <strong>lowest message ID = highest priority, always wins, in bounded time.</strong> CAN is a fixed-priority non-preemptive scheduler implemented in physics. The Module 02 analysis ports directly - including blocking by one lower-priority frame already transmitting.</p>`
        },
        {
          type: 'prose',
          title: 'The inversion trap',
          html: `<p>If your driver has a single TX buffer and you enqueue a low-priority frame just before a high-priority one requests the bus, the low one can win the next arbitration slot. That is <strong>bus-level priority inversion</strong> (Lesson 3.5). Fix: multiple TX mailboxes with ID-ordered transmission, or abort-and-requeue.</p>`
        },
        {
          type: 'code',
          lang: 'TEXT',
          caption: 'CAN response-time analysis',
          code: `R_i = C_i + B_i + Σ(∀j∈hp(i)) ⌈(R_i + τ)/T_j⌉ · C_j
// C_i = transmission time, B_i = blocking by longest lower-prio frame,
// hp(i) = higher-priority messages, T_j = their periods.
// Familiar shape? That is the RTA recurrence from Lesson 2.5.`
        },
        {
          type: 'prose',
          title: 'TSN: Ethernet learns deadlines',
          html: `<p>Standard Ethernet is best-effort queues. <strong>Time-Sensitive Networking</strong> adds:</p>
<ul>
  <li><strong>802.1AS</strong> - network-wide clock synchronization (microsecond grade).</li>
  <li><strong>802.1Qbv - Time-Aware Shaper:</strong> each egress queue has a <strong>gate</strong> controlled by a repeating Gate Control List. Scheduled traffic gets an exclusive window - during which latency is a timetable lookup with zero contention.</li>
</ul>`
        },
        {
          type: 'code',
          lang: 'TEXT',
          code: `|── gate open: control msgs ──|── gate open: best-effort ──|── control ──|
       guaranteed latency              everything else          repeating cycle`
        },
        {
          type: 'prose',
          html: `<p>The cost: the schedule is computed offline; adding flows means re-solving a nasty constraint problem. Flexibility for determinism - the eternal trade.</p>`
        },
        {
          type: 'table',
          title: 'Time-triggered vs event-triggered',
          head: ['', 'Event-triggered (CAN)', 'Time-triggered (TTP, FlexRay static, TSN scheduled)'],
          rows: [
            ['Latency bound', 'Analyzable, probabilistic-ish under faults', 'Exact by construction'],
            ['Bandwidth use', 'Efficient - bus only when events', 'Reserved slots idle if no data'],
            ['Flexibility', 'Add messages freely', 'Schedule must be recomputed'],
            ['Fault behavior', 'Interference possible', 'Fault containment in time slots']
          ]
        },
        {
          type: 'prose',
          title: 'End-to-end: the budget that actually matters',
          html: `<p>A brake-by-wire path: sensor → ADC → task → CAN → gateway → CAN → task → PWM. The deadline applies to the <strong>whole chain</strong>:</p>
<p><code>E2E = t_sample + t_task_rise + t_queue + t_bus_tx + t_gateway + t_bus_rx + t_task + t_drive</code></p>
<p>Worst case = the sum of worst cases, each bounded by its own analysis.</p>`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'The gateway is where budgets go to die',
          html: `<p>Every store-and-forward hop adds queueing delay <em>that depends on other traffic</em>. End-to-end analysis must include every queue on the path - a system of per-hop deadlines with slack accounting. "Each hop meets its deadline" is how you compose the guarantee; "the path is fast on average" is how you do not.</p>`
        },
        {
          type: 'widget',
          id: 'can-arbitration',
          title: 'CAN Arbitration Simulator',
          hint: 'Step the bit-by-bit arbitration',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div class="flex flex-wrap items-center gap-gutter-xs" id="can-frames"></div>
    <button type="button" id="can-reset" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Reset frames</button>
  </div>

  <div class="flex flex-col gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
    <div class="flex items-center justify-between font-mono text-label-sm text-light-on-surface-variant">
      <span>Bus bits (ID, MSB first)</span><span id="can-winner" class="font-bold text-light-primary tabular-nums">3 contenders</span>
    </div>
    <div id="can-wire" class="flex flex-wrap gap-0.5"></div>
  </div>

  <div class="flex items-center gap-gutter-xs">
    <button type="button" id="can-step" class="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change">Arbitrate next bit →</button>
    <span id="can-bit-label" class="font-mono text-label-sm text-light-on-surface-variant tabular-nums">bit 10</span>
  </div>

  <p id="can-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>CAN = hardware fixed-priority scheduling; lowest ID wins; RTA applies directly. Watch TX-queue-induced inversion.</li>
  <li>TSN 802.1Qbv gives scheduled traffic exclusive time gates - exact latency at the cost of offline scheduling.</li>
  <li>End-to-end deadlines compose from per-hop worst cases. Average latency is a marketing metric.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'In CAN arbitration, the winning message is:',
              a: 'The lowest ID - non-destructively, in bounded time (answer B).'
            },
            {
              q: '802.1Qbv provides deterministic latency by:',
              a: 'Gate Control Lists granting traffic classes exclusive, synchronized time windows (answer B).'
            },
            {
              q: 'A correct end-to-end latency bound is:',
              a: 'The sum of worst-case latencies of every stage, including every queue (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 11.7
    // ------------------------------------------------------------------
    {
      id: '11.7',
      slug: '11-7-security',
      title: 'Security for RTOS Systems',
      subtitle: 'No MMU, flat memory, everything privileged - so security is built from boot integrity and isolation.',
      minutes: 17,
      objectives: [
        'Construct a secure boot chain of trust',
        "Explain TrustZone-M's two worlds",
        'Design a safe OTA update with rollback protection'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The threat model comes first',
          html: `<p>Security is meaningless without adversaries. Embedded threats, in rough order of reality:</p>
<ol>
  <li><strong>Network-facing</strong> - your device parses attacker-controlled bytes (every network stack CVE ever).</li>
  <li><strong>Physical</strong> - debug ports, bus probing, fault injection.</li>
  <li><strong>Supply chain / update channel</strong> - malicious or corrupted firmware images.</li>
</ol>
<p>The RTOS-specific twist: <strong>no MMU, flat memory, everything privileged.</strong> A buffer overflow in a TCP parser on a typical FreeRTOS system owns <em>the entire device</em> - kernel, keys, actuators. Security here is built from boot and isolation, because runtime exploit mitigation is thin.</p>`
        },
        {
          type: 'prose',
          title: 'Secure boot: the chain of trust',
          html: `<p>The root of trust is immutable ROM code plus a <strong>hash of the vendor public key burned into OTP fuses</strong>. Nothing to patch, nothing to forge. Each stage <strong>verifies the next stage’s signature</strong> (ECDSA over SHA-256, typically) before jumping. Verification failure → halt, or boot a known-good recovery image.</p>
<p><strong>Anti-rollback:</strong> a signed <em>version counter</em>; a fuse bank stores the minimum accepted version, monotonically increased. Without it, an attacker "updates" you to last year’s CVE.</p>`
        },
        {
          type: 'code',
          lang: 'TEXT',
          code: `ROM bootloader ──verifies──► bootloader ──verifies──► application
 (immutable,      signature of BL2      signature of app
  in silicon)     using fused key       using same/trusted key`
        },
        {
          type: 'prose',
          title: 'TrustZone-M: two worlds on one core',
          html: `<p>ARMv8-M splits the system into <strong>Secure</strong> and <strong>Non-Secure</strong> worlds - separate stacks, separate memory (partitioned by the SAU/IDAU), hardware-checked transitions. Non-Secure code can <strong>only</strong> call into Secure through <strong>NSC (Non-Secure Callable) veneers</strong> - designated entry functions beginning with the <code>SG</code> instruction. One gate, audited.</p>
<p>Typical partition: the <strong>Secure world</strong> owns keys, crypto, secure boot state and the OTA verifier. The <strong>Non-Secure world</strong> runs the RTOS, the app and the network stack - the attack surface.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `// Secure world: the veneer (compiled into the NSC region)
int tz_crypto_sign(uint8_t *msg, size_t len, uint8_t *sig) __cmse_nonsecure_entry;
// Non-Secure RTOS app calls it like a normal function -
// hardware enforces the world switch. Keys never leave the Secure world.`
        },
        {
          type: 'prose',
          html: `<p>A compromised Non-Secure network stack can crash, leak and burn - but it cannot read the signing key. Combined with the MPU (Lesson 11.3): defense in depth, world within world.</p>`
        },
        {
          type: 'prose',
          title: 'OTA updates: the dangerous feature',
          html: `<ol>
  <li><strong>Download</strong> to a staging slot (never overwrite the running image).</li>
  <li><strong>Verify signature + version</strong> <em>before</em> marking bootable - in the Secure world.</li>
  <li><strong>Atomic swap / A-B slots:</strong> the bootloader picks the valid image; the new image must <strong>self-confirm</strong> ("I booted, I am alive") within a watchdog window.</li>
  <li><strong>Automatic fallback:</strong> unconfirmed image → bootloader reverts to the previous slot.</li>
  <li><strong>Anti-rollback</strong> counter check on every boot.</li>
</ol>`
        },
        {
          type: 'callout',
          tone: 'danger',
          title: 'The bricking modes are all silent',
          html: `<p>No signature verification → attacker firmware. No self-confirm + fallback → a power cut mid-update bricks the fleet. No rollback counter → attackers downgrade to known-vulnerable firmware. No staged download → a corrupt image kills the device. Every one has happened to shipped products. OTA is a bootloader feature, not a networking feature.</p>`
        },
        {
          type: 'prose',
          title: 'Hygiene that closes the boring holes',
          html: `<ul>
  <li><strong>Disable/lock debug ports in production</strong> (RDP levels, DAP auth) - the number-one physical attack is a $10 debug probe.</li>
  <li><strong>Harden the parsers</strong> - network-facing code gets the scrutiny, the fuzzing, and ideally the MPU jail.</li>
  <li><strong>Stack canaries + the Lesson 6.4 toolkit</strong> - overflow detection is also exploit mitigation.</li>
  <li><strong>Keys in the Secure world or a secure element</strong> - never in flash next to code.</li>
</ul>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Chain of trust: immutable ROM root, fused key hash, signature at every stage, monotonic anti-rollback.</li>
  <li>TrustZone-M isolates keys and crypto behind hardware-enforced veneers; the RTOS and its attack surface stay Non-Secure.</li>
  <li>OTA = staged download, secure-world verification, A/B slots, self-confirm, automatic fallback. Bricking is the default; you engineer it out.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'secure-boot',
          title: 'Secure Boot Chain Visualizer',
          hint: 'Verify each stage · tamper with the app',
          script: 'widgets/secure-boot.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div class="flex flex-wrap items-center gap-gutter-xs">
      <button type="button" id="boot-step" class="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change">Next stage →</button>
      <button type="button" id="boot-tamper" aria-pressed="false" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Tamper app image</button>
      <button type="button" id="boot-reset" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant font-mono text-label-sm hover:text-light-on-surface transition-colors duration-state-change">Reset</button>
    </div>
    <span id="boot-status" class="font-mono text-label-sm font-bold text-success">WAITING FOR ROM</span>
  </div>

  <div id="boot-chain" class="flex flex-col gap-gutter-xs sm:flex-row sm:items-stretch"></div>

  <div class="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md font-mono text-label-sm text-light-on-surface-variant">
    <span class="block text-light-on-surface">OTP fuses</span>
    <span id="boot-fuses">vendor key hash 0x9F3A…C21 · anti-rollback min version 5</span>
  </div>

  <p id="boot-detail" class="font-body text-body-md text-light-on-surface-variant">ROM code holds the root public-key hash. It can verify, but it cannot be modified.</p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'The root of trust consists of:',
              a: 'Immutable ROM code plus the vendor key hash fused in OTP (answer B) - everything else is verified by it.'
            },
            {
              q: 'Non-Secure code reaches Secure services via:',
              a: 'NSC veneers - designated entries beginning with the SG instruction (answer B).'
            },
            {
              q: 'Anti-rollback is enforced by:',
              a: 'A monotonic version counter in fuses/secure storage, checked at boot (answer B) - signatures prove authenticity, only the counter proves freshness.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 11.8
    // ------------------------------------------------------------------
    {
      id: '11.8',
      slug: '11-8-energy-aware-scheduling',
      title: 'Energy-Aware Scheduling: DVFS & DPM',
      subtitle: 'P ∝ f³ tempts you to slow down forever - leakage makes that wrong below the critical frequency.',
      minutes: 14,
      objectives: [
        'Model dynamic vs static power and the energy-optimal frequency',
        'Apply deadline-constrained DVFS',
        'Reconcile race-to-halt with slow-and-steady'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The physics in one paragraph',
          html: `<p>Dynamic power: <strong>P ≈ C·V²·f</strong> - and because voltage scales with frequency, roughly <strong>f³</strong>. Halve the frequency → ~8× less dynamic power… but tasks take 2× longer, so energy per task drops ~4×. Tempting! The catch: <strong>leakage (static power)</strong> burns the whole time you are awake regardless of frequency. Slow down too far and leakage during stretched execution eats the dynamic savings. Every chip has a <strong>critical frequency</strong> below which slowing down <em>increases</em> total energy.</p>
<p>Hence two canonical strategies, both correct in different regimes:</p>
<ul>
  <li><strong>Race-to-halt:</strong> run at max speed, finish, sleep deep and long. Wins when sleep is deep and workload bursty (Lesson 7.3).</li>
  <li><strong>Slow-and-steady (DVFS):</strong> run at the <em>lowest frequency that still meets deadlines</em>. Wins when leakage is low relative to dynamic and work is continuous.</li>
</ul>`
        },
        {
          type: 'prose',
          title: 'Deadline-constrained DVFS',
          html: `<p>The rule that matters: <strong>frequency is a schedulability variable.</strong> A task with WCET = C at f_max has WCET ≈ C·(f_max/f) at frequency f. Pick the lowest frequency that keeps the set schedulable, with margin and hysteresis:</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `// At each scheduling decision point:
// find the lowest frequency at which the task set remains schedulable
float required_util = total_utilization();            // Σ C_i/T_i at f_max
float f_scale = required_util / target_util_ceiling;  // e.g. ceiling 0.9 for margin
float f = clamp(f_max * f_scale, f_min, f_max);
if (f < f_critical) f = f_critical;                   // below this, leakage wins
set_cpu_frequency(f);                                  // respect transition latency`
        },
        {
          type: 'prose',
          html: `<p>Constraints that keep it honest: frequency transitions cost time and energy (µs–ms), so do not re-decide more often than the transition cost justifies; and peripherals often need fixed clocks - the bus may not follow the core.</p>`
        },
        {
          type: 'prose',
          title: 'DPM: the other half',
          html: `<p>Device Power Management: idle peripherals get clock-gated or power-gated. The discipline is identical to tickless idle (Lesson 7.3): savings must exceed transition cost; wake latency becomes part of the device’s response-time budget. The UART that takes 200 µs to wake is a 200 µs addition to your interrupt-latency analysis (Lesson 5.1) - put it in the budget or get surprised.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>P_dynamic ~ f³ vs constant leakage ⇒ energy bathtub ⇒ critical frequency.</li>
  <li>DVFS picks the lowest frequency that keeps the task set schedulable, with margin and transition-cost hysteresis.</li>
  <li>Race-to-halt and slow-and-steady are both right; leakage tells you which. DPM wake latencies belong in your timing budgets.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'dvfs-explorer',
          title: 'DVFS Energy Explorer',
          hint: 'Slide the frequency · toggle leakage',
          script: 'widgets/dvfs-explorer.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex items-center justify-between font-mono text-label-sm">
    <span class="text-light-on-surface-variant">CPU frequency</span>
    <span id="dvfs-freq-label" class="font-bold text-light-primary tabular-nums">168 MHz</span>
  </div>
  <input id="dvfs-freq" type="range" min="24" max="168" step="6" value="168" class="accent-light-primary" aria-label="CPU frequency in MHz">

  <div class="relative h-40 overflow-hidden rounded border border-light-outline-variant bg-light-surface-container-lowest">
    <svg id="dvfs-chart" viewBox="0 0 320 120" preserveAspectRatio="none" class="h-full w-full" aria-hidden="true"></svg>
  </div>

  <div id="dvfs-metrics" class="grid grid-cols-2 gap-gutter-xs sm:grid-cols-4"></div>

  <label class="flex items-center gap-gutter-sm font-mono text-label-sm text-light-on-surface-variant">
    <input id="dvfs-leakage" type="checkbox" class="accent-light-primary">
    <span>Older process node (5× leakage)</span>
  </label>

  <p id="dvfs-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Halving CPU frequency roughly:',
              a: 'Cuts dynamic power ~8× but doubles execution time → ~4× energy saving, before leakage (answer B) - and below the critical frequency, leakage reverses the win.'
            },
            {
              q: 'Race-to-halt beats slow-and-steady when:',
              a: 'Leakage is high relative to dynamic power and sleep states are deep (answer B).'
            },
            {
              q: 'A safe DVFS governor must:',
              a: 'Keep the task set schedulable with margin and respect transition costs (answer B).'
            }
          ]
        }
      ]
    }
  ]
};
