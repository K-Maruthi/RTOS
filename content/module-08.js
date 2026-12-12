module.exports = {
  num: '08',
  title: 'Real Kernels in the Real World',
  summary: 'FreeRTOS configuration, Zephyr’s devicetree/Kconfig model, the commercial landscape, porting and a structured way to choose.',
  lessons: [
    // ------------------------------------------------------------------
    // 8.1
    // ------------------------------------------------------------------
    {
      id: '8.1',
      slug: '8-1-freertos-deep-dive',
      title: 'FreeRTOS Deep Dive: Kernel Objects & FreeRTOSConfig.h',
      subtitle: 'One header file is your feature set, your memory map and your safety policy.',
      minutes: 15,
      objectives: [
        'Read and write a complete FreeRTOSConfig.h',
        'Map the full kernel object inventory and its RAM cost',
        'Understand config-driven compilation'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'FreeRTOS is source, not a binary',
          html: `<p>You do not link a FreeRTOS library - you compile <code>tasks.c</code>, <code>queue.c</code>, <code>list.c</code>, <code>timers.c</code> and a port layer <strong>into your application</strong>, configured by one file you own: <code>FreeRTOSConfig.h</code>. There are almost no defaults. Every <code>configUSE_*</code> you do not define, you do not get - and features you do not enable compile away to nothing. That is how one kernel scales from an 8 KB sensor node to a flight computer.</p>`
        },
        {
          type: 'prose',
          title: 'The config file, annotated',
          html: `<p>A working configuration, grouped by concern:</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'FreeRTOSConfig.h',
          code: `/* ── Clock & scheduling ───────────────────────────── */
#define configCPU_CLOCK_HZ            ( 168000000UL )
#define configTICK_RATE_HZ            ( 1000 )          /* 1 ms tick */
#define configUSE_PREEMPTION          1
#define configUSE_TIME_SLICING        1
#define configMAX_PRIORITIES          ( 7 )             /* keep small: RAM + speed */
#define configUSE_TICKLESS_IDLE       1

/* ── Memory ───────────────────────────────────────── */
#define configMINIMAL_STACK_SIZE      ( 128 )           /* words */
#define configTOTAL_HEAP_SIZE         ( 40 * 1024 )     /* heap_4 pool */
#define configMAX_TASK_NAME_LEN       ( 16 )
#define configSUPPORT_STATIC_ALLOCATION   1
#define configSUPPORT_DYNAMIC_ALLOCATION  1

/* ── Features (compile in/out) ────────────────────── */
#define configUSE_MUTEXES             1
#define configUSE_RECURSIVE_MUTEXES   1
#define configUSE_COUNTING_SEMAPHORES 1
#define configUSE_TIMERS              1
#define configTIMER_TASK_PRIORITY     ( configMAX_PRIORITIES - 1 )
#define configTIMER_QUEUE_LENGTH      10
#define configUSE_TASK_NOTIFICATIONS  1

/* ── Diagnostics & safety ─────────────────────────── */
#define configCHECK_FOR_STACK_OVERFLOW    2
#define configUSE_MALLOC_FAILED_HOOK      1
#define configGENERATE_RUN_TIME_STATS     1
#define configUSE_TRACE_FACILITY          1
#define configASSERT( x )  if( ( x ) == 0 ) { taskDISABLE_INTERRUPTS(); for( ;; ); }

/* ── Interrupt priorities (see Lesson 5.5!) ───────── */
#define configPRIO_BITS                       4
#define configKERNEL_INTERRUPT_PRIORITY       ( 15 << 4 )
#define configMAX_SYSCALL_INTERRUPT_PRIORITY  (  5 << 4 )`
        },
        {
          type: 'prose',
          title: 'The kernel object inventory',
          html: `<p>Everything you have learned is one of these - each with a <code>Create</code>, a RAM cost, and a config gate:</p>`
        },
        {
          type: 'table',
          head: ['Object', 'RAM (approx, 32-bit)', 'Module'],
          rows: [
            ['Task (TCB + stack)', '~100 B TCB + stack', '01'],
            ['Queue', '~80 B + length × item size', '04'],
            ['Semaphore / mutex', '~80–90 B', '03'],
            ['Event group', '~50 B', '04'],
            ['Stream/message buffer', '~60 B + storage', '04'],
            ['Software timer', '~50 B', '07'],
            ['Task notification', '<strong>0</strong> (in the TCB)', '04']
          ]
        },
        {
          type: 'prose',
          html: `<p>RAM budgeting rule: <strong>stacks dominate everything.</strong> Ten objects might cost 1 KB; ten tasks’ stacks cost 10–40 KB. Budget stacks first (Lesson 6.4), then heap, then objects.</p>`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'configMAX_PRIORITIES is not free',
          html: `<p>The ready list holds one list per priority level, and some kernel structures scale with this number. Setting it to 56 "just in case" wastes RAM and can slow scheduling-critical paths. Set it to what you actually use, plus one or two.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>FreeRTOS compiles with your app; <code>FreeRTOSConfig.h</code> is the feature set, the memory map and the safety policy in one file.</li>
  <li>Stacks dominate RAM; objects are cheap; priorities are not free.</li>
  <li><code>configASSERT</code> + stack checking + malloc hook: the diagnostic triad. Enable on day one.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'config-explorer',
          title: 'Config Explorer',
          hint: 'Toggle features · watch RAM, flash and the task list',
          script: 'widgets/config-explorer.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div id="config-toggles" class="flex flex-col gap-gutter-xs"></div>
  <div id="config-budget" class="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2"></div>
  <div id="config-effects" class="flex flex-col gap-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md font-mono text-label-sm text-light-on-surface-variant"></div>
  <p class="font-body text-body-md text-light-on-surface-variant">Every <code class="font-mono text-mono-md text-light-on-surface">configUSE_*</code> you leave undefined costs nothing - the feature does not exist. What you enable is what you pay for, in flash, RAM and complexity.</p>
</div>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'FreeRTOS is typically delivered as:',
              a: 'Source compiled into your application, configured via FreeRTOSConfig.h (answer B).'
            },
            {
              q: 'The largest RAM consumers in a typical system are:',
              a: 'Task stacks (answer B) - budget them first.'
            },
            {
              q: 'Leaving configMAX_PRIORITIES at a large unused value:',
              a: 'Wastes RAM and can slow priority-critical kernel paths (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 8.2
    // ------------------------------------------------------------------
    {
      id: '8.2',
      slug: '8-2-zephyr-intro',
      title: 'Zephyr: Devicetree, Kconfig, Threads',
      subtitle: 'A second kernel, a different philosophy - and a concept map from everything you already know.',
      minutes: 16,
      objectives: [
        "Explain Zephyr's two-configuration philosophy",
        'Create threads and use core primitives',
        'Map every FreeRTOS concept you know to its Zephyr equivalent'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Why learn a second RTOS?',
          html: `<p>Because FreeRTOS taught you <em>concepts</em>; Zephyr teaches you how those concepts look in a different - and increasingly dominant - ecosystem. Zephyr is a Linux Foundation project: governed like Linux, configured like Linux, structured for <em>portable</em> applications across hundreds of boards. If FreeRTOS is a kernel configured by a header, Zephyr is an <strong>operating system distribution</strong> with a kernel inside.</p>`
        },
        {
          type: 'prose',
          title: 'The two configuration systems',
          html: `<p><strong>Devicetree</strong> describes <em>what hardware exists</em>. Inherited from Linux: your board’s <code>.dts</code> declares every peripheral, pin and bus; code refers to devices <em>by alias</em>, not by address.</p>`
        },
        {
          type: 'code',
          lang: 'DTS',
          caption: 'board overlay',
          code: `/* "this board has a button on GPIO0 pin 5" */
/ {
    aliases { sw0 = &button0; };
    buttons {
        button0: button_0 {
            gpios = <&gpio0 5 GPIO_ACTIVE_LOW>;
        };
    };
};`
        },
        {
          type: 'prose',
          html: `<p>Move to a different board? Change the overlay, not the code. <strong>This is the answer to "how do I write portable firmware"</strong> - the hardware description lives outside the C.</p>
<p><strong>Kconfig</strong> describes <em>what software is enabled</em>:</p>`
        },
        {
          type: 'code',
          lang: 'CONF',
          caption: 'prj.conf',
          code: `CONFIG_GPIO=y
CONFIG_THREAD_STACK_INFO=y
CONFIG_HEAP_MEM_POOL_SIZE=4096`
        },
        {
          type: 'prose',
          html: `<p>Features compile in/out exactly like <code>configUSE_*</code> - same idea, industrialized, with dependency checking. <strong>west</strong> is the meta-tool wrapping it all: <code>west build</code>, <code>west flash</code>, <code>west debug</code>.</p>`
        },
        {
          type: 'prose',
          title: 'Threads - same ideas, mirrored numbers',
          html: `<p><strong>The priority mind-flip:</strong> Zephyr priorities are <em>lower number = higher precedence</em> (like NVIC - the pattern repeats). There are two classes: <strong>cooperative</strong> (negative priorities: runs until it yields, cannot be preempted by other threads) and <strong>preemptive</strong> (non-negative: normal preemptible tasks). A FreeRTOS task at priority 3 ≈ a Zephyr preemptive thread at priority 3.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `#include <zephyr/kernel.h>

K_THREAD_STACK_DEFINE(blink_stack, 512);
static struct k_thread blink_data;

void blink_entry(void *p1, void *p2, void *p3)
{
    while (1) {
        gpio_pin_toggle_dt(&led);
        k_msleep(500);                 /* ≈ vTaskDelay */
    }
}

void main(void)
{
    k_thread_create(&blink_data, blink_stack,
                    K_THREAD_STACK_SIZEOF(blink_stack),
                    blink_entry, NULL, NULL, NULL,
                    5,                 /* priority */
                    0, K_NO_WAIT);
}`
        },
        {
          type: 'table',
          title: 'The concept map',
          head: ['FreeRTOS', 'Zephyr', 'Notes'],
          rows: [
            ['<code>xTaskCreate</code>', '<code>k_thread_create</code> / <code>K_THREAD_DEFINE</code>', 'static define preferred'],
            ['<code>vTaskDelay</code>', '<code>k_msleep</code> / <code>k_sleep</code>', ''],
            ['Semaphore', '<code>struct k_sem</code>, <code>k_sem_take/give</code>', ''],
            ['Mutex (with inheritance)', '<code>struct k_mutex</code>', 'inheritance built in'],
            ['Queue (copy by value)', '<code>k_msgq</code>', 'closest match'],
            ['Queue of pointers', '<code>k_fifo</code>', 'pointer/link based'],
            ['Task notification', '<code>k_event</code> (closest)', 'heavier than FreeRTOS’s'],
            ['Software timer', '<code>k_timer</code>', 'expiry context varies!'],
            ['Deferred ISR work', '<code>k_work</code> / workqueues', 'dedicated pattern'],
            ['Stream buffer', 'ring buffer', '']
          ]
        },
        {
          type: 'callout',
          tone: 'danger',
          title: 'One trap that bites FreeRTOS migrants',
          html: `<p>In Zephyr, <code>k_timer</code> expiry callbacks run in <strong>interrupt context</strong> (the system clock ISR), not in a task. That is the opposite of FreeRTOS's daemon-task model - and it means ISR rules apply to Zephyr timer callbacks. Always check the documented execution context of every callback.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Zephyr = devicetree (hardware) + Kconfig (software) + west (tooling). Portability is the design goal.</li>
  <li>Threads map 1:1 from what you know - with inverted priority numbers and a cooperative/preemptive split.</li>
  <li>Every concept transfers; execution-context assumptions do not. Check callback contexts.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Devicetree exists to:',
              a: 'Describe hardware separately from application code (answer B).'
            },
            {
              q: 'In Zephyr, the most urgent thread priority is:',
              a: 'The lowest number - and negative values are cooperative (answer C).'
            },
            {
              q: 'The Zephyr closest equivalent of a FreeRTOS queue of structs:',
              a: 'k_msgq (answer B) - it copies fixed-size items by value.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 8.3
    // ------------------------------------------------------------------
    {
      id: '8.3',
      slug: '8-3-landscape-certification',
      title: 'The Landscape: Kernels, Architectures & Certification',
      subtitle: 'Monolithic vs microkernel, and the alphabet soup of safety standards decoded.',
      minutes: 14,
      objectives: [
        'Place the major kernels on the landscape',
        'Contrast monolithic and microkernel architectures',
        'Decode the certification alphabet soup'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The field',
          html: `<p>You will meet these names in job postings, vendor meetings and code reviews. Here is the field, honestly:</p>`
        },
        {
          type: 'table',
          head: ['Kernel', 'Model', 'Notable for'],
          rows: [
            ['<strong>FreeRTOS</strong>', 'Open (MIT)', 'The default; huge ecosystem; SMP since v11'],
            ['<strong>Zephyr</strong>', 'Open (Apache 2.0)', 'Linux-Foundation governance, portability'],
            ['<strong>Eclipse ThreadX</strong>', 'Open (MIT)', 'Picokernel (~2 KB); shipped in billions of devices'],
            ['<strong>RT-Thread</strong>', 'Open (Apache 2.0)', 'Strong IoT component ecosystem'],
            ['<strong>VxWorks</strong>', 'Commercial', 'Mars rovers - every one since Pathfinder'],
            ['<strong>QNX</strong>', 'Commercial', 'Microkernel; dominates automotive cockpits'],
            ['<strong>SAFERTOS</strong>', 'Commercial', 'FreeRTOS-like API, pre-certified'],
            ['<strong>INTEGRITY</strong>', 'Commercial', 'Separation kernel; security-critical systems']
          ]
        },
        {
          type: 'prose',
          title: 'The architecture axis: monolithic vs microkernel',
          html: `<p><strong>Monolithic</strong> (FreeRTOS, Zephyr, ThreadX): drivers, protocol stacks and the kernel share one address space. Fast - a driver call is a function call. Fragile - a driver bug <em>is</em> a kernel bug.</p>
<p><strong>Microkernel</strong> (QNX): the kernel does almost nothing - scheduling, IPC, low-level memory. Drivers, filesystems and network stacks are <strong>user-space processes</strong> talking to each other through kernel-mediated <strong>message passing</strong>.</p>`
        },
        {
          type: 'code',
          lang: 'TEXT',
          code: `App  ──MsgSend()──►  Kernel  ──►  Driver process
                                    (crashes? restart it.
                                     Kernel unaffected.)`
        },
        {
          type: 'prose',
          html: `<p>A crashed CAN driver on QNX is a restarted process. A crashed CAN driver on a monolithic kernel is a reboot. The price: every service call is a message round-trip plus context switches - the engineering trade that bought QNX its reliability reputation. FreeRTOS is monolithic, and that is fine for most systems; knowing <em>why the alternative exists</em> is what makes you dangerous in a design review.</p>`
        },
        {
          type: 'prose',
          title: 'The certification alphabet',
          html: `<p>Standards, decoded by domain:</p>`
        },
        {
          type: 'table',
          head: ['Standard', 'Domain', 'Grades'],
          rows: [
            ['<strong>IEC 61508</strong>', 'Functional safety (umbrella)', 'SIL 1–4'],
            ['<strong>ISO 26262</strong>', 'Automotive', 'ASIL A–D (D strictest)'],
            ['<strong>DO-178C</strong>', 'Airborne software', 'DAL A–E (A strictest)'],
            ['<strong>IEC 62304</strong>', 'Medical device software', 'Class A/B/C'],
            ['<strong>MISRA-C</strong>', '<em>Coding guidelines</em>, any domain', 'Directives &amp; rules - <strong>not a certification</strong>']
          ]
        },
        {
          type: 'prose',
          title: 'Two truths about certification',
          html: `<ol>
  <li><strong>It certifies process and evidence, not just code.</strong> Traceability from requirement → implementation → test → result, for every line. A "pre-certified" kernel comes with that evidence pack <em>for the kernel</em> - you still must certify <em>your</em> system.</li>
  <li><strong>It changes what code you may write.</strong> MISRA-C Directive 4.12 (no dynamic allocation - Lesson 6.1), restricted language features, mandatory static analysis. Certification is why those "extreme" rules in Module 06 exist.</li>
</ol>`
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'The business reality',
          html: `<p>Certification evidence for a kernel costs its vendor millions. That is the entire commercial RTOS business model: you are not buying code (open kernels are excellent), you are buying <strong>evidence, indemnification and long-term maintenance guarantees</strong>. Choose accordingly in Lesson 8.5.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>The landscape splits on architecture (monolithic vs microkernel) and business model (open vs commercial-with-evidence).</li>
  <li>Microkernels trade message-passing overhead for fault isolation.</li>
  <li>Certifications grade <em>process evidence</em>; MISRA-C is a coding standard that supports them.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'QNX survives driver crashes better than monolithic kernels because:',
              a: 'Drivers run as user-space processes isolated by the microkernel (answer B).'
            },
            {
              q: 'ISO 26262 applies to:',
              a: 'Automotive functional safety (answer B).'
            },
            {
              q: 'Buying a "pre-certified" kernel means you get:',
              a: 'The kernel’s evidence pack - your system still needs its own certification (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 8.4
    // ------------------------------------------------------------------
    {
      id: '8.4',
      slug: '8-4-porting',
      title: 'Porting an RTOS to New Hardware',
      subtitle: 'Five obligations, one bring-up sequence, and a stress suite that finds assembly bugs in minutes.',
      minutes: 13,
      objectives: [
        'List the five obligations of a port layer',
        'Execute a structured bring-up sequence',
        'Validate a port under stress'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'What a port actually is',
          html: `<p>A port is the seam between the portable kernel and your specific CPU/compiler. In FreeRTOS: one <code>port.c</code> + one <code>portmacro.h</code> per (architecture, compiler) pair. Its obligations - five, and you met every one in earlier modules:</p>
<ol>
  <li><strong>Initialize a new task’s stack</strong> so it looks <em>exactly</em> like a task that was preempted mid-run - because the first context switch "restores" it into existence (Lesson 1.6). On Cortex-M: fabricate the 8-word hardware frame (with the entry function as PC) plus the software-saved registers.</li>
  <li><strong>Start the first task</strong> - on Cortex-M via an SVC exception that switches from the main stack to the first task’s stack and "returns" into the task.</li>
  <li><strong>Provide the tick</strong> - configure SysTick (or a timer) for <code>configTICK_RATE_HZ</code> and route its ISR to the kernel’s tick handler.</li>
  <li><strong>Implement yield/context switch</strong> - <code>portYIELD</code> pends PendSV (lowest priority, Lesson 5.1); the PendSV handler saves R4–R11 to the old task’s stack and restores them from the new one.</li>
  <li><strong>Critical sections</strong> - <code>portENTER_CRITICAL</code> masks interrupts <em>up to</em> the syscall threshold, leaving the zero-jitter band open (Lesson 5.5). Plus the priority constants: <code>configPRIO_BITS</code>, kernel priority at the bottom, syscall threshold above it.</li>
</ol>`
        },
        {
          type: 'prose',
          title: 'The bring-up sequence',
          html: `<p>Each step proves one obligation. <strong>Never bring up everything at once</strong> - each step isolates exactly one subsystem.</p>`
        },
        {
          type: 'code',
          lang: 'TEXT',
          code: `1. Clock tree init - CPU at full speed, flash wait states set
2. Vector table - relocate if needed; SVC, PendSV, SysTick point at port handlers
3. FreeRTOSConfig.h - configPRIO_BITS from the DATASHEET, not the example
4. configASSERT with a breakpoint - leave it on for ALL of bring-up
5. One task: toggle a GPIO, vTaskDelay in a loop
6. Tick running? (toggle a pin in the tick hook, watch on a scope)
7. Context switch working? (two tasks, both blinking at different rates)
8. Interrupts: one ISR → xSemaphoreGiveFromISR → task. Verify priorities.
9. Heap: create/delete cycles, check xPortGetFreeHeapSize
10. Stress test - 24 hours minimum`
        },
        {
          type: 'prose',
          title: 'The stress suite',
          html: `<ul>
  <li><strong>Context-switch storm:</strong> two same-priority tasks yielding in tight loops, plus a timer preempting at max rate. Any stack-frame error in the port shows up as corruption within minutes.</li>
  <li><strong>Interrupt storm:</strong> an ISR at max rate giving a semaphore; verify no lost wakeups, no assert.</li>
  <li><strong>Config validation:</strong> deliberately mis-set <code>configPRIO_BITS</code> once, confirm your assert catches it - then fix it. Know your safety net works.</li>
</ul>`
        },
        {
          type: 'widget',
          id: 'port-checklist',
          title: 'Port Checklist Walkthrough',
          hint: 'Verify the port one obligation at a time',
          script: 'widgets/port-checklist.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <span id="port-progress-label" class="font-mono text-label-sm text-light-on-surface-variant tabular-nums">0 / 10 steps verified</span>
    <button type="button" id="port-reset" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Reset</button>
  </div>
  <div class="h-2 overflow-hidden rounded-full bg-light-surface-container-highest"><div id="port-progress-bar" class="h-full bg-light-primary transition-all duration-surface-enter" style="width:0%"></div></div>
  <ol id="port-steps" class="flex flex-col gap-gutter-xs"></ol>
  <p class="font-body text-body-md text-light-on-surface-variant">Bring up one subsystem at a time - each step proves exactly one port obligation.</p>
</div>`
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'Steal first, port second',
          html: `<p>Before writing a port, check: FreeRTOS supports ~40 architectures officially; Zephyr, hundreds of boards. The "port" you need probably exists - your real job is usually steps 3–9: configuration and validation, not assembly.</p>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>A port = stack init, first-task start, tick, context switch, critical sections. Five obligations, each testable in isolation.</li>
  <li>Bring up one subsystem at a time; asserts on from the first boot.</li>
  <li>Validate with context-switch and interrupt storms, for hours, before trusting anything built on top.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'A new task’s stack is initialized to look like:',
              a: 'A task that was preempted mid-execution, so the context restore starts it (answer B).'
            },
            {
              q: 'PendSV is used for context switches because:',
              a: 'As the lowest-priority exception, the switch happens only after all ISRs drain (answer B).'
            },
            {
              q: 'The correct source for configPRIO_BITS is:',
              a: 'The MCU datasheet’s NVIC priority-width specification (answer B) - wrong values are the classic bring-up killer.'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 8.5
    // ------------------------------------------------------------------
    {
      id: '8.5',
      slug: '8-5-choosing-an-rtos',
      title: 'Choosing an RTOS: A Structured Decision',
      subtitle: 'Requirements eliminate candidates. You merely report the survivors.',
      minutes: 10,
      objectives: [
        'Drive selection from requirements, not fashion',
        'Build and defend a comparison matrix'
      ],
      scripts: ['widgets/rtos-selector.js'],
      blocks: [
        {
          type: 'prose',
          title: 'The questions that actually decide',
          html: `<ol>
  <li><strong>Certification?</strong> Safety domain → pre-certified kernel or a certification program (SAFERTOS, QNX OS for Safety, VxWorks Cert). No domain → open kernels win.</li>
  <li><strong>Fault isolation?</strong> Untrusted or third-party components, mixed criticality → microkernel or MPU-enforced separation.</li>
  <li><strong>Ecosystem fit?</strong> Need drivers for <em>your</em> radio, filesystem, TLS, OTA - today, maintained? Zephyr and vendor SDKs lead here.</li>
  <li><strong>Resources?</strong> Under 16 KB RAM → picokernels (ThreadX). Linux-class SoC → maybe you do not need an RTOS at all (or you need one <em>beside</em> Linux: AMP).</li>
  <li><strong>Multicore?</strong> SMP support is now table stakes (FreeRTOS v11+, Zephyr) but asymmetric multicore (AMP) remains a design project.</li>
  <li><strong>Team &amp; longevity?</strong> Who maintains this in 10 years? Governance (Linux Foundation, Eclipse) and commercial support contracts are both legitimate answers; "a vendor SDK nobody maintains" is not.</li>
  <li><strong>License.</strong> MIT/Apache (FreeRTOS, ThreadX, Zephyr, RT-Thread): permissive, no copyleft friction. Commercial: you are buying evidence and support, per Lesson 8.3.</li>
</ol>`
        },
        {
          type: 'table',
          title: 'The matrix',
          head: ['', 'License', 'Cert path', 'Min footprint', 'MPU', 'SMP', 'Ecosystem'],
          rows: [
            ['FreeRTOS', 'MIT', 'SAFERTOS / self', '~6–10 KB', 'Yes', 'Yes (v11+)', 'Huge'],
            ['Zephyr', 'Apache 2.0', 'Safety program underway', '~8–32 KB', 'Yes', 'Yes', 'Very large'],
            ['Eclipse ThreadX', 'MIT', 'Pre-cert history', '~2 KB', 'Yes', 'Yes', 'Large'],
            ['VxWorks', 'Commercial', 'Cert editions', 'Medium', 'Yes', 'Yes', 'Mature'],
            ['QNX', 'Commercial', 'ASIL D / SIL 3', 'Medium', 'Yes (isolation)', 'Yes', 'Automotive'],
            ['RT-Thread', 'Apache 2.0', 'Limited', 'Small', 'Partial', 'Yes', 'Growing IoT']
          ]
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Total cost is not the sticker price',
          html: `<p>A free kernel with poor driver support for your hardware costs you six months of driver work. A $50k commercial license with certified evidence can <em>save</em> a million in certification labor. Price the integration and the evidence, not the download.</p>`
        },
        {
          type: 'widget',
          id: 'rtos-selector',
          title: 'RTOS Selector',
          hint: 'Toggle requirements to eliminate candidates',
          html: `<div class="flex flex-col gap-gutter-md">
  <div id="rtos-needs" class="flex flex-wrap gap-gutter-xs"></div>
  <div id="rtos-matrix" class="flex flex-col gap-gutter-xs"></div>
  <p id="rtos-verdict" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Requirements eliminate; you do not "pick a favorite".</li>
  <li>License, evidence and maintenance are costs; footprint and features are constraints.</li>
  <li>The honest default for uncertified embedded: FreeRTOS or Zephyr, chosen by ecosystem fit.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'The strongest reason to choose a commercial certified kernel:',
              a: 'The certification evidence pack and support liability chain (answer B).'
            },
            {
              q: 'For a 32 KB RAM sensor node with no certification needs, the matrix favors:',
              a: 'FreeRTOS or ThreadX (answer C).'
            },
            {
              q: '"Total cost of an RTOS" properly includes:',
              a: 'License + driver integration + certification evidence + maintenance (answer B).'
            }
          ]
        }
      ]
    }
  ]
};
