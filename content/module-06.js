module.exports = {
  num: '06',
  title: 'Memory Management',
  summary: 'Static versus dynamic allocation, heap_1 through heap_5, block pools, stack sizing and the fragmentation that kills long-running systems.',
  lab: { href: '../../memory.html', label: 'Module 06 lab page' },
  lessons: [
    // ------------------------------------------------------------------
    // 6.1
    // ------------------------------------------------------------------
    {
      id: '6.1',
      slug: '6-1-static-vs-dynamic',
      title: 'Static vs Dynamic Allocation in RTOS',
      subtitle: 'Two philosophies, one safety standard, and the pragmatic middle that production firmware actually uses.',
      minutes: 12,
      objectives: [
        'Argue both sides of the embedded allocation debate',
        'Use FreeRTOS static creation APIs',
        'Know what safety standards say'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The two philosophies',
          html: `<p><strong>Dynamic</strong> (<code>xTaskCreate</code>, <code>pvPortMalloc</code>): flexible, convenient, memory returned when done. <strong>Static</strong> (<code>xTaskCreateStatic</code>, compile-time arrays): every byte accounted for at link time; nothing can fail at runtime because nothing is <em>requested</em> at runtime.</p>
<p>The safety-critical world has largely voted: <strong>MISRA-C:2012 Directive 4.12</strong> - <em>dynamic memory allocation shall not be used.</em> The reasoning: allocation is a runtime failure point, freeing is a bug opportunity, and fragmentation is a slow poison. A static system that links is a system whose memory fits - <strong>forever</strong>.</p>`
        },
        {
          type: 'prose',
          title: 'Static creation in FreeRTOS',
          html: `<p>Enable with <code>configSUPPORT_STATIC_ALLOCATION 1</code>. Every kernel object type has a <code>...Static()</code> variant. You provide the memory; the kernel provides zero surprises.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `#define STACK_WORDS 256

static StaticTask_t xTaskBuffer;              // the TCB
static StackType_t  xStack[STACK_WORDS];      // the stack

void vSetup(void) {
    xTaskCreateStatic(
        vWorkerTask, "worker", STACK_WORDS,
        NULL, tskIDLE_PRIORITY + 2,
        xStack,              // stack memory
        &xTaskBuffer);       // TCB memory
    // returns the handle directly - no NULL failure mode!
}`
        },
        {
          type: 'table',
          title: 'Honest trade-offs',
          head: ['', 'Static', 'Dynamic'],
          rows: [
            ['Runtime allocation failure', 'Impossible', 'Must be handled'],
            ['RAM efficiency', 'Worst-case reservation', 'Shared / reused'],
            ['Fragmentation', 'None', 'Real (Lesson 6.5)'],
            ['Flexibility (runtime config)', 'Poor', 'Good'],
            ['Certification (MISRA, DO-178C)', 'Preferred', 'Usually barred'],
            ['Prototyping speed', 'Slower', 'Faster']
          ]
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'The pragmatic middle',
          html: `<p>Create everything <strong>once, at startup</strong>, dynamically - then never create or delete again at steady state. You get dynamic convenience with most of static determinism. This is the dominant pattern in production firmware that is not formally certified.</p>`
        },
        {
          type: 'lab',
          tag: 'Allocator Lab',
          title: 'Feel the difference',
          description: 'Compare a static block pool with a dynamic heap under mixed allocation sizes and watch fragmentation appear.',
          href: '../../memory.html#pool-allocator'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Static = deterministic, certifiable, inflexible. Dynamic = flexible, failure-prone, fragment-prone.</li>
  <li><code>xTaskCreateStatic</code> and friends: you supply TCB + stack; creation cannot fail.</li>
  <li>Common compromise: allocate once at init, never again.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'MISRA-C:2012 Directive 4.12 says:',
              a: 'Dynamic memory allocation shall not be used.'
            },
            {
              q: 'An advantage unique to static creation:',
              a: 'Object creation cannot fail at runtime.'
            },
            {
              q: 'A common production compromise is:',
              a: 'Creating all objects at startup and never deleting them.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 6.2
    // ------------------------------------------------------------------
    {
      id: '6.2',
      slug: '6-2-heap-schemes',
      title: 'The Five FreeRTOS Heap Implementations',
      subtitle: 'heap_1 through heap_5 on the same arena - plus the two counters that tell you when the heap is dying.',
      minutes: 15,
      objectives: [
        'Describe all five schemes and their trade-offs',
        'Choose the right heap for a given product',
        'Monitor heap health at runtime'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'One API, five implementations',
          html: `<p>All FreeRTOS dynamic allocation goes through <code>pvPortMalloc</code> / <code>vPortFree</code>, whose implementation you pick by linking exactly one <code>heap_x.c</code>. The heap is a big byte array (<code>configTOTAL_HEAP_SIZE</code>) - here is how each scheme manages it.</p>`
        },
        {
          type: 'prose',
          title: 'heap_1 - allocate only',
          html: `<p><code>pvPortMalloc</code> bumps a pointer. <code>vPortFree</code> <strong>does nothing</strong>. Deterministic, tiny, unfragmentable (nothing is ever freed!). Perfect for the "create at startup, never delete" pattern - which is why heap_1 ships with many demos. If your code ever frees, this leaks.</p>`
        },
        {
          type: 'prose',
          title: 'heap_2 - free, but no coalescing',
          html: `<p>Best-fit allocation; freed blocks go back on a free list - but <strong>adjacent free blocks are never merged.</strong> Allocate and free mixed sizes for a while and the heap becomes a honeycomb of unusably small holes (Lesson 6.5, live). <strong>Considered legacy - heap_4 replaces it.</strong></p>`
        },
        {
          type: 'prose',
          title: 'heap_3 - the C library, with a seatbelt',
          html: `<p>Wraps <code>malloc</code>/<code>free</code> with scheduler suspension for thread safety. Uses the linker’s heap, not <code>configTOTAL_HEAP_SIZE</code>. Non-deterministic (library-dependent) - rarely chosen for real products.</p>`
        },
        {
          type: 'prose',
          title: 'heap_4 - first-fit + coalescing (the default)',
          html: `<p>Freed blocks are merged with adjacent free neighbors, greatly slowing fragmentation. Still not time-deterministic (allocation walks the free list), but predictable enough for most systems. Option <code>configAPPLICATION_ALLOCATED_HEAP</code> lets you place the heap array in a specific memory region.</p>`
        },
        {
          type: 'prose',
          title: 'heap_5 - heap_4 across regions',
          html: `<p>Same algorithm, but the heap can span <strong>non-contiguous memory</strong> - 128 KB internal SRAM plus 2 MB external SDRAM - described as a table of <code>HeapRegion_t</code> regions and initialized via <code>vPortDefineHeapRegions()</code>.</p>`
        },
        {
          type: 'prose',
          title: 'Monitoring - do this from day one',
          html: `<p><code>xPortGetFreeHeapSize()</code> gives the current free bytes; <code>xPortGetMinimumEverFreeHeapSize()</code> gives the all-time low watermark. The second one is the one that catches slow leaks and fragmentation.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `size_t free_now  = xPortGetFreeHeapSize();            // current free bytes
size_t free_ever = xPortGetMinimumEverFreeHeapSize(); // the all-time low watermark`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Enable the malloc failed hook',
          html: `<p><code>configUSE_MALLOC_FAILED_HOOK 1</code> calls <code>vApplicationMallocFailedHook()</code> on allocation failure. Without it, a failed <code>pvPortMalloc</code> returns NULL deep inside <code>xTaskCreate</code> - and your error is a task that silently never started.</p>`
        },
        {
          type: 'lab',
          tag: 'heap_1 → heap_5 Lab',
          title: 'Same arena, five policies',
          description: 'Allocate and free blocks under each scheme and compare coalescing, fragmentation, determinism and use cases.',
          href: '../../memory.html#heap-schemes'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>heap_1: never free. heap_4: the standard. heap_5: multi-region. heap_2/3: mostly historical.</li>
  <li>Coalescing fights fragmentation but does not grant determinism.</li>
  <li>Monitor the <em>minimum ever free</em>; hook allocation failures.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Your system creates all objects at startup and never deletes. Ideal heap:',
              a: 'heap_1.'
            },
            {
              q: 'heap_4 improves on heap_2 by:',
              a: 'Merging adjacent free blocks - coalescing.'
            },
            {
              q: "heap_5's distinguishing feature:",
              a: 'Supporting multiple non-contiguous memory regions.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 6.3
    // ------------------------------------------------------------------
    {
      id: '6.3',
      slug: '6-3-memory-pools',
      title: 'Memory Pools / Block Allocators',
      subtitle: 'O(1), fragmentation-free, and the queue-of-pointers pattern that powers real pipelines.',
      minutes: 11,
      objectives: [
        'Implement a fixed-block pool allocator',
        'Explain why pools are O(1) and fragmentation-free',
        'Recognize the queue-of-pointers + pool pattern'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The embedded allocator of choice',
          html: `<p>A <strong>pool</strong> pre-allocates an array of N fixed-size blocks and hands them out via a free list. Allocation: pop one pointer. Free: push it back. Both are <strong>O(1), constant-time, worst-case-known</strong> - real-time gold. And because every block is identical, the pool <em>cannot fragment externally</em>: a free block always fits any request.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'a minimal fixed-block pool',
          code: `#define POOL_BLOCKS 16

static Msg_t  pool_storage[POOL_BLOCKS];
static Msg_t *free_list[POOL_BLOCKS];
static int    free_count;

static SemaphoreHandle_t xPoolMutex;    // or use critical sections

void pool_init(void) {
    for (int i = 0; i < POOL_BLOCKS; i++)
        free_list[i] = &pool_storage[i];
    free_count = POOL_BLOCKS;
}

Msg_t *pool_acquire(void) {                 // O(1), always
    Msg_t *p = NULL;
    xSemaphoreTake(xPoolMutex, portMAX_DELAY);
    if (free_count > 0) p = free_list[--free_count];
    xSemaphoreGive(xPoolMutex);
    return p;                               // NULL = pool exhausted
}

void pool_release(Msg_t *p) {
    xSemaphoreTake(xPoolMutex, portMAX_DELAY);
    free_list[free_count++] = p;
    xSemaphoreGive(xPoolMutex);
}`
        },
        {
          type: 'prose',
          title: 'The pattern that builds real systems',
          html: `<p>Pool + queue-of-pointers (Lesson 4.1) is the canonical high-throughput pipeline: zero copying of payloads, zero heap usage, constant-time everything.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `// Producer
Msg_t *m = pool_acquire();
if (m) { fill(m); xQueueSend(xQueue, &m, timeout); }

// Consumer
Msg_t *m;
xQueueReceive(xQueue, &m, portMAX_DELAY);
process(m);
pool_release(m);          // ownership returned - no malloc anywhere`
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'The price: internal fragmentation',
          html: `<p>A 40-byte message in a 64-byte block wastes 24 bytes. With wildly variable message sizes, either accept the waste or use a few pools of different block sizes (small/medium/large) - still O(1).</p>`
        },
        {
          type: 'lab',
          tag: 'Pool vs Heap',
          title: 'Watch the largest hole shrink',
          description: 'Run mixed allocations against the static pool and the dynamic heap; the pool stays flat while heap holes scatter.',
          href: '../../memory.html#pool-allocator'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Pools: O(1), deterministic, externally fragmentation-free.</li>
  <li>The queue-of-pointers + pool pattern powers real pipelines.</li>
  <li>Trade internal waste for determinism; size blocks deliberately.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Pool allocation time complexity:',
              a: 'O(1).'
            },
            {
              q: 'Pools avoid external fragmentation because:',
              a: 'Every free block fits every possible request.'
            },
            {
              q: 'A 20-byte message in a 64-byte pool block wastes 44 bytes. This is called:',
              a: 'Internal fragmentation.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 6.4
    // ------------------------------------------------------------------
    {
      id: '6.4',
      slug: '6-4-stack-sizing',
      title: 'Stack Sizing & Overflow Detection',
      subtitle: 'Measure, multiply by a safety factor, and treat every overflow hook firing as a bug.',
      minutes: 14,
      objectives: [
        "Explain what lives on a task's stack",
        'Measure stack usage with high-water marks',
        'Enable and compare FreeRTOS overflow detection methods'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Every task, its own stack',
          html: `<p>Each task’s stack holds <strong>local variables, function call frames, saved registers</strong> (during context switches the CPU pushes R4–R11 there too), and anything the C library needs (<code>printf</code> with <code>%f</code> can devour hundreds of bytes). On Cortex-M, <em>interrupt</em> stacking goes to the separate main stack - one less thing to budget per task.</p>
<p>Overflow the stack and you corrupt... whatever memory sits below it. Usually another task’s stack or TCB. The failure appears somewhere unrelated, sometime later. It is the embedded bug most likely to be described as "intermittent".</p>`
        },
        {
          type: 'prose',
          title: "Measure, don't guess",
          html: `<p>FreeRTOS fills each new stack with the pattern <code>0xA5</code>. The high-water mark is the minimum free stack ever, in <strong>words</strong> - multiply by 4 for bytes on a 32-bit MCU.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `UBaseType_t words_left = uxTaskGetStackHighWaterMark(NULL);  // this task
// Returns the MINIMUM free stack ever, in WORDS (×4 for bytes on 32-bit)`
        },
        {
          type: 'prose',
          title: 'Sizing recipe',
          html: `<ol>
  <li>Start generous. Run the system through its <strong>worst realistic scenario</strong> - deepest call chain, biggest locals, error paths (errors often have the deepest stacks!).</li>
  <li>Read the high-water mark.</li>
  <li>Final size = measured peak × <strong>~1.3–1.5 safety factor</strong>. Never ship "measured exactly".</li>
</ol>`
        },
        {
          type: 'prose',
          title: 'Runtime detection',
          html: `<p><code>configCHECK_FOR_STACK_OVERFLOW</code>: method 1 checks the stack pointer against the limit at every context switch (fast, catches late); method 2 also verifies the <code>0xA5</code> fill pattern at the stack’s end (catches earlier, because overflow usually overwrites the pattern <em>before</em> SP crosses the limit). The hook must never return.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `#define configCHECK_FOR_STACK_OVERFLOW  2

void vApplicationStackOverflowHook(TaskHandle_t t, char *name) {
    // Task named \`name\` overflowed. Log it, trap, reset - never return.
    for (;;);
}`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Detection is a development tool, not a safety net',
          html: `<p>The hook fires <em>after</em> corruption may have occurred. Ship it enabled anyway (a controlled reset beats undefined behavior), but treat any hook firing in testing as a <strong>sizing bug to fix</strong>, not an event to tolerate.</p>`
        },
        {
          type: 'prose',
          title: 'The usual suspects',
          html: `<ul>
  <li><code>printf</code>/<code>sprintf</code> (especially with floats).</li>
  <li>Large local arrays/structs - "just a temp buffer" of 1 KB.</li>
  <li>Deep recursion or long call chains through library code.</li>
  <li>ISR-heavy phases and deep library call chains during them.</li>
</ul>`
        },
        {
          type: 'prose',
          title: 'Worked example: from watermark to stack size',
          html: `<p>A task is created with a 200-word stack (800 bytes on Cortex-M). After a run through its deepest call chain, including the error paths, <code>uxTaskGetStackHighWaterMark()</code> returns <strong>40 words</strong>.</p>
<ol>
  <li>Peak used = created size − high-water mark = 200 − 40 = <strong>160 words</strong> (640 bytes).</li>
  <li>Apply a safety factor of 1.5 for untested paths and future changes: 160 × 1.5 = <strong>240 words</strong> (960 bytes).</li>
  <li>Round up to the next convenient size, say 256 words (1,024 bytes), rebuild, and run the same worst-case scenario again.</li>
  <li>Confirm the new watermark is comfortably above zero - a few words of headroom is not "comfortable", it is a bug waiting for a deeper call.</li>
</ol>
<p>Two cautions. The measurement is a <em>lower bound</em>: paths you never executed may use more. And if the watermark reads zero or the overflow hook fires, the stack already overflowed during the test, so that run cannot be used as the measurement - enlarge the stack and repeat.</p>`
        },
        {
          type: 'lab',
          tag: 'Stack Watermark Viewer',
          title: 'Push frames until the canary dies',
          description: 'Grow the call depth on a 512-byte stack, watch the high-water mark shrink and the overflow hook fire.',
          href: '../../memory.html#stack-safety'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Stacks overflow silently and corrupt neighbors - the "intermittent" bug factory.</li>
  <li>Size = measured high-water mark × safety factor. Measure worst paths, including error handling.</li>
  <li><code>configCHECK_FOR_STACK_OVERFLOW 2</code> catches earlier than 1; enable the hook and treat firings as bugs.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'uxTaskGetStackHighWaterMark returns:',
              a: 'The minimum free stack ever, in words - words, not bytes!'
            },
            {
              q: 'Method 2 overflow checking can catch overflows earlier than method 1 because:',
              a: 'Corruption of the end-of-stack fill pattern happens before SP crosses the limit.'
            },
            {
              q: "A stack overflow's typical symptom is:",
              a: 'Corruption of adjacent memory, failing later somewhere unrelated.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 6.5
    // ------------------------------------------------------------------
    {
      id: '6.5',
      slug: '6-5-fragmentation',
      title: 'Fragmentation: The Slow Killer',
      subtitle: 'It passes every test, then fails on week three - because the bug is a function of uptime.',
      minutes: 12,
      objectives: [
        'Distinguish internal and external fragmentation',
        'Explain why fragmentation escapes testing and kills deployed devices',
        'Apply the mitigation ladder'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Two different diseases',
          html: `<p><strong>External fragmentation:</strong> free memory exists in total, but it is scattered in holes too small for the request. <code>pvPortMalloc(256)</code> fails with 10 KB free - as 10,000 one-byte gaps.</p>
<p><strong>Internal fragmentation:</strong> waste <em>inside</em> an allocation - a 20-byte request rounded into a 64-byte pool block. Predictable, bounded, usually acceptable.</p>
<p>External fragmentation is the killer, and its special cruelty is <strong>time</strong>:</p>`
        },
        {
          type: 'code',
          lang: 'TEXT',
          code: `Day 1:   alloc A(100) alloc B(200) alloc C(100) ... free B ... alloc D(150)...
Week 3:  the heap is a mosaic of small holes.
         Largest free block: 180 bytes.
         Next request: 256 bytes.  →  NULL.  →  device hangs or resets.`
        },
        {
          type: 'prose',
          html: `<p>Week 3 is <em>after</em> your 48-hour factory burn-in test. Every time. This is why "it passed testing" means almost nothing for dynamic-memory systems: the failure is a function of <strong>uptime and allocation history</strong>, not of any single test.</p>`
        },
        {
          type: 'prose',
          title: "Why coalescing isn't a cure",
          html: `<p>heap_4 merges adjacent free blocks - it helps enormously. But interleaved lifetimes (a long-lived allocation sandwiched between short-lived ones) still strand holes. Coalescing merges neighbors; it cannot <em>move</em> allocations to compact memory. C pointers forbid it - moving a block would invalidate every pointer to it.</p>`
        },
        {
          type: 'prose',
          title: 'The mitigation ladder (climb as high as your product requires)',
          html: `<ol>
  <li><strong>Never allocate at steady state.</strong> Create everything at init; keep it forever. (heap_1 discipline - fragmentation is then <em>impossible</em>.)</li>
  <li><strong>Static allocation everywhere.</strong> The MISRA / certified answer.</li>
  <li><strong>Pools</strong> for anything variable at runtime. O(1), no external fragmentation.</li>
  <li><strong>heap_4 + discipline:</strong> if you must free, free in strict patterns, monitor <code>xPortGetMinimumEverFreeHeapSize</code>, and test with uptime simulation (run allocation scripts at 1000× speed - like the lab).</li>
  <li><strong>Defensive:</strong> on allocation failure, degrade gracefully (drop the feature, log, continue) rather than crash.</li>
</ol>`
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'The one-sentence design review question',
          html: `<p><em>"Show me every place this system allocates after the first 100 ms of uptime."</em> If the list is not empty, each entry needs a justification, a bound, and a failure plan.</p>`
        },
        {
          type: 'lab',
          tag: 'Long-run Heap Lab',
          title: 'Watch the largest hole decay',
          description: 'Under heap_2, keep allocating and freeing mixed sizes until a request fails while plenty of total free memory remains.',
          href: '../../memory.html#heap-schemes'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>External fragmentation = free memory in unusable pieces; a function of uptime, so testing misses it.</li>
  <li>Coalescing slows it; only design discipline (static, pools, no steady-state alloc) prevents it.</li>
  <li>Monitor the largest-free-block trend, not just total free.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'pvPortMalloc(512) fails while 8 KB is free. Most likely cause:',
              a: 'External fragmentation - no contiguous 512-byte block exists.'
            },
            {
              q: 'Why cannot a C heap compact (move) allocations to defragment?',
              a: 'Moving blocks would invalidate existing pointers.'
            },
            {
              q: 'The most robust long-term defense against fragmentation:',
              a: 'Never allocate/free at steady state - all memory assigned at init.'
            }
          ]
        }
      ]
    }
  ]
};
