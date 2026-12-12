module.exports = {
  num: '04',
  title: 'Inter-Task Communication',
  summary: 'Queues, stream and message buffers, event groups, direct notifications - and how to choose between them.',
  lab: { href: '../../module-04-ipc.html', label: 'Module 04 lab page' },
  lessons: [
    // ------------------------------------------------------------------
    // 4.1
    // ------------------------------------------------------------------
    {
      id: '4.1',
      slug: '4-1-queues',
      title: 'Queues: Semantics, Copying, Blocking',
      subtitle: 'The workhorse: fixed-size items copied by value, with blocking built in on both ends.',
      minutes: 14,
      objectives: [
        'Create queues and send/receive items',
        'Explain copy-by-value semantics and their consequences',
        'Use blocking with timeouts on both ends'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The workhorse',
          html: `<p>A FreeRTOS queue is a <strong>fixed-length FIFO</strong> holding <strong>fixed-size items</strong>, copied <strong>by value</strong> in and out. It is thread-safe, ISR-accessible, and carries its own blocking machinery - tasks sleep automatically when sending to a full queue or receiving from an empty one.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'producer / consumer',
          code: `typedef struct {
    uint8_t  sensor_id;
    int16_t  value;
    uint32_t timestamp;
} Sample_t;

QueueHandle_t xSamples;

void vSetup(void) {
    // Room for 10 items, each sizeof(Sample_t) bytes - copied by value
    xSamples = xQueueCreate(10, sizeof(Sample_t));
}

void vProducer(void *pv) {
    Sample_t s;
    for (;;) {
        s = read_sensor();
        // Block up to 100ms if the queue is FULL
        if (xQueueSend(xSamples, &s, pdMS_TO_TICKS(100)) != pdTRUE) {
            dropped++;    // queue stayed full - policy decision!
        }
    }
}

void vConsumer(void *pv) {
    Sample_t s;
    for (;;) {
        // Block forever until an item arrives
        xQueueReceive(xSamples, &s, portMAX_DELAY);
        process(&s);
    }
}`
        },
        {
          type: 'prose',
          title: 'Copy by value - and its two consequences',
          html: `<ol>
  <li><strong>The sender can reuse or free its buffer immediately</strong> after <code>xQueueSend</code> returns. The queue owns its own copy.</li>
  <li><strong>Large items are expensive.</strong> Copying a 1 KB struct costs microseconds of critical-section time. The idiom: <strong>queue pointers</strong> (or handles) to large buffers instead.</li>
</ol>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `QueueHandle_t xBigItems = xQueueCreate(4, sizeof(BigBuffer_t *));
// ...
BigBuffer_t *buf = pool_acquire();
fill(buf);
xQueueSend(xBigItems, &buf, timeout);   // sends 4 bytes, not 4 KB`
        },
        {
          type: 'prose',
          html: `<p>But now <em>you</em> own the lifetime problem: who frees <code>buf</code>? (Module 06’s memory pools are the standard answer.)</p>`
        },
        {
          type: 'table',
          title: 'The blocking matrix',
          head: ['Call', 'Queue state', 'Behavior with timeout'],
          rows: [
            ['<code>xQueueSend</code>', 'Full', 'Block up to timeout, then fail'],
            ['<code>xQueueReceive</code>', 'Empty', 'Block up to timeout, then fail'],
            ['Either', 'Normal', 'Never blocks']
          ]
        },
        {
          type: 'prose',
          html: `<p>Blocked senders and receivers wake in <strong>priority order</strong>. One queue can have both blocked senders and blocked receivers - the classic producer/consumer rendezvous.</p>`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Decide your overflow policy now',
          html: `<p>When the queue is full you have exactly three options: <strong>block</strong> (backpressure), <strong>drop</strong> (count it!), or <strong>overwrite</strong> (for "latest value only" data, use <code>xQueueOverwrite</code> on a length-1 queue - a mailbox). "It never fills in testing" is not a policy.</p>`
        },
        {
          type: 'lab',
          tag: 'Queue & Message Buffer Visualizer',
          title: 'Watch a ring buffer fill and drain',
          description: 'Send to the back or front, receive, and follow pcReadFrom / pcWriteTo around the circular slots.',
          href: '../../module-04-ipc.html#ipc-visualizer'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Queues: FIFO, fixed-size items, copied by value, block on full/empty.</li>
  <li>Queue pointers for large data; queue values for small data.</li>
  <li>Overflow policy (block / drop / overwrite) is a design decision, not an afterthought.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'After <code>xQueueSend</code> returns successfully, the sender’s local buffer:',
              a: 'Can be reused immediately - the queue has its own copy (answer B).'
            },
            {
              q: 'The standard way to pass a 2 KB buffer between tasks is:',
              a: 'A queue of pointers to pooled buffers (answer B) - with a memory pool managing lifetime.'
            },
            {
              q: '<code>xQueueOverwrite</code> is appropriate for:',
              a: '"Latest reading wins" data like a live temperature (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 4.2
    // ------------------------------------------------------------------
    {
      id: '4.2',
      slug: '4-2-producer-consumer',
      title: 'Producer–Consumer Patterns',
      subtitle: 'Three topologies cover most systems - and backpressure is information, not a nuisance.',
      minutes: 13,
      objectives: [
        'Apply 1:1, N:1 and 1:N queue topologies',
        'Design backpressure behavior',
        'Structure the canonical "many sources, one logger" system'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Three topologies that cover 90% of systems',
          html: `<p><strong>1:1 - pipeline stage.</strong> One producer, one consumer. Decouples timing: a bursty producer feeds a steady consumer. The queue is a shock absorber.</p>
<p><strong>N:1 - funnel.</strong> Many producers, one consumer. <em>The</em> embedded pattern: sensors, ISRs and comms tasks all send to <strong>one logging/UART task</strong>. Only the logger touches the UART - no mutex needed on the peripheral, no interleaved output.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'the N:1 logger',
          code: `// Every task in the system does this:
void log(const char *fmt, ...) {
    LogMsg_t m;
    build(&m, fmt, ...);
    xQueueSend(xLogQueue, &m, 0);   // non-blocking: logging must never stall a task
}

// Exactly one task owns the UART:
void vLoggerTask(void *pv) {
    LogMsg_t m;
    for (;;) {
        xQueueReceive(xLogQueue, &m, portMAX_DELAY);
        uart_write(m.text);
    }
}`
        },
        {
          type: 'prose',
          html: `<p><strong>1:N - fan-out.</strong> One producer, several consumers - one queue <em>per consumer</em> (a single queue load-balances, it does not broadcast; each item goes to exactly one receiver). For true broadcast, send a copy to each queue, or use event groups (Lesson 4.4) for pure signals.</p>`
        },
        {
          type: 'prose',
          title: 'Backpressure is information',
          html: `<p>A persistently full queue tells you something is mis-designed: consumer too slow, producer too fast, or a priority inversion between them. Healthy steady state: the queue oscillates around a <strong>low watermark</strong>, not pinned at full.</p>`
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'Instrument your queues',
          html: `<p><code>uxQueueMessagesWaiting()</code> and <code>uxQueueSpacesAvailable()</code> are nearly free. Log them periodically in development. A queue at 95% full for minutes is a bug report writing itself.</p>`
        },
        {
          type: 'prose',
          title: 'Priority assignment for pipelines',
          html: `<p>Rule of thumb: <strong>consumers get higher priority than their producers.</strong> A fast consumer keeps queues drained and latency low; a fast producer with a slow consumer just fills queues and then blocks anyway - you gain nothing but RAM usage.</p>`
        },
        {
          type: 'lab',
          tag: 'Queue Visualizer · topology mode',
          title: 'Funnel, fan-out and backpressure',
          description: 'Send from several producers into one queue, then drain it; watch the queue pin at full when the consumer is slower than the producers.',
          href: '../../module-04-ipc.html#ipc-visualizer'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>N:1 funnel into a single owner task is how you tame shared peripherals without mutexes.</li>
  <li>A queue load-balances; it never broadcasts. Fan-out = one queue per consumer.</li>
  <li>Consumers outrank producers; monitor queue depth as a health metric.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'The N:1 logging pattern removes the need for a UART mutex because:',
              a: 'Only one task ever touches the UART (answer B) - single ownership beats locking.'
            },
            {
              q: 'A single queue with three receiving tasks will:',
              a: 'Deliver each item to exactly one receiver - load balancing (answer B).'
            },
            {
              q: 'Why should consumers usually have higher priority than producers?',
              a: 'Keeping queues drained minimizes latency; fast producers just fill queues and block (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 4.3
    // ------------------------------------------------------------------
    {
      id: '4.3',
      slug: '4-3-stream-message-buffers',
      title: 'Stream Buffers & Message Buffers',
      subtitle: 'Leaner than queues when there is exactly one writer and one reader.',
      minutes: 11,
      objectives: [
        'Choose between byte-stream and discrete-message transfer',
        'Use trigger levels and ISR-safe sends',
        'Respect the single reader / single writer constraint'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Lighter than queues',
          html: `<p>Queues are general-purpose: any task can send, any can receive. That generality costs RAM (two blocking lists) and time (critical sections). When you have <strong>exactly one writer and one reader</strong> - extremely common (UART ISR → task, task → DMA) - stream and message buffers are the leaner tools.</p>
<p><strong>Stream buffer</strong> - a pipe of <em>bytes</em>. No message boundaries.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          caption: 'stream buffer',
          code: `StreamBufferHandle_t sb = xStreamBufferCreate(256, 16); // 256 bytes, trigger 16

// UART RX ISR: shove bytes in
void vUartISR(void) {
    uint8_t b = UART->DR;
    BaseType_t hp = pdFALSE;
    xStreamBufferSendFromISR(sb, &b, 1, &hp);
    portYIELD_FROM_ISR(hp);
}

// Task: read a chunk whenever convenient
void vParserTask(void *pv) {
    uint8_t buf[32];
    for (;;) {
        size_t n = xStreamBufferReceive(sb, buf, sizeof(buf), portMAX_DELAY);
        parse(buf, n);   // n can be anything from 1..32 - no boundaries!
    }
}`
        },
        {
          type: 'prose',
          html: `<p><strong>Message buffer</strong> - same thing, but each send is a <em>discrete message</em>. A hidden length prefix (<code>sizeof(size_t)</code> bytes) preserves boundaries; each receive returns exactly one whole message.</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `MessageBufferHandle_t mb = xMessageBufferCreate(256);

const char *cmd = "SET RATE 100";
xMessageBufferSend(mb, cmd, strlen(cmd) + 1, timeout);
// receiver gets exactly "SET RATE 100" in one call - never a fragment`
        },
        {
          type: 'prose',
          title: 'The trigger level',
          html: `<p><code>xStreamBufferCreate(bytes, trigger)</code> - the reader is only unblocked when at least <code>trigger</code> bytes are available. A parser that needs a full 16-byte frame should not wake on every single byte: set the trigger to 16 and save 15 wakeups.</p>`
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'One reader, one writer - enforced by nobody',
          html: `<p>The API will not stop a second task from reading the same stream buffer. It will "work" until data interleaves and corrupts silently. Treat this as a hard design rule. Need multiple readers? You want queues.</p>`
        },
        {
          type: 'table',
          title: 'When to use what',
          head: ['Data', 'Tool'],
          rows: [
            ['UART byte stream, audio samples', 'Stream buffer'],
            ['Commands, packets with boundaries', 'Message buffer'],
            ['Multiple senders or receivers', 'Queue'],
            ['Small fixed structs', 'Queue (of structs)']
          ]
        },
        {
          type: 'lab',
          tag: 'Message Buffer mode',
          title: 'Compare queue vs message buffer',
          description: 'The IPC lab switches between a fixed-slot queue and a length-prefixed message buffer - see the 4-byte headers in action.',
          href: '../../module-04-ipc.html#ipc-visualizer'
        },
        {
          type: 'widget',
          id: 'stream-buffer',
          title: 'Stream Buffer Playground',
          hint: 'Write bytes · slide the trigger level',
          script: 'widgets/stream-buffer.js',
          html: `<div class="flex flex-col gap-gutter-md">
  <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
    <div class="flex flex-wrap items-center gap-gutter-xs">
      <button type="button" data-stream="write" data-bytes="1" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Write 1 B</button>
      <button type="button" data-stream="write" data-bytes="8" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Write 8 B</button>
      <button type="button" data-stream="write" data-bytes="16" class="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Write 16 B</button>
      <button type="button" data-stream="read" class="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change">Read 8 B →</button>
    </div>
    <span id="stream-state" class="font-mono text-label-sm font-bold text-light-on-surface-variant">reader BLOCKED</span>
  </div>

  <div id="stream-slots" class="grid gap-0.5 rounded border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xs" style="grid-template-columns:repeat(16,minmax(0,1fr))" aria-label="32 byte buffer"></div>

  <label class="flex items-center gap-gutter-sm font-mono text-label-sm text-light-on-surface-variant">
    <span class="whitespace-nowrap">Trigger level</span>
    <input id="stream-trigger" type="range" min="1" max="16" step="1" value="16" class="flex-1 accent-light-primary">
    <span id="stream-trigger-label" class="w-12 text-right tabular-nums">16 B</span>
  </label>

  <div id="stream-metrics" class="grid grid-cols-2 gap-gutter-xs sm:grid-cols-4"></div>
  <p id="stream-note" class="font-body text-body-md text-light-on-surface-variant"></p>
</div>`
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Stream = bytes, no boundaries. Message = discrete messages, boundaries preserved.</li>
  <li>Single reader / single writer only - a design contract, not an API guarantee.</li>
  <li>Trigger levels batch wakeups; both are ISR-safe and leaner than queues.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'You receive variable-length AT commands from a modem ISR. Best tool:',
              a: 'Message buffer (answer B) - boundaries preserved, ISR-safe, single reader.'
            },
            {
              q: 'The trigger level in a stream buffer controls:',
              a: 'The minimum bytes available before a blocked reader wakes (answer B).'
            },
            {
              q: 'Two tasks reading the same stream buffer:',
              a: 'Violates the design contract and can silently corrupt the stream (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 4.4
    // ------------------------------------------------------------------
    {
      id: '4.4',
      slug: '4-4-event-groups',
      title: 'Event Groups / Event Flags',
      subtitle: 'Block on a Boolean combination of flags - ANY or ALL - in one object.',
      minutes: 12,
      objectives: [
        'Wait for combinations of events (ANY / ALL)',
        'Distinguish events (sticky) from data',
        'Avoid the shared-consumer pitfall'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'Many booleans, one object',
          html: `<p>An event group is a word of <strong>24 usable flag bits</strong> that tasks can set, clear and - critically - <strong>block on a Boolean combination of</strong>:</p>
<ul>
  <li>"Wake me when bit 0 <strong>OR</strong> bit 3 is set" (<code>xWaitForAllBits = pdFALSE</code>).</li>
  <li>"Wake me when bit 0 <strong>AND</strong> bit 1 <strong>AND</strong> bit 2 are all set" (<code>pdTRUE</code>).</li>
</ul>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `#define BIT_SENSOR_READY   (1 << 0)
#define BIT_CALIBRATION_OK (1 << 1)
#define BIT_ERROR          (1 << 2)

EventGroupHandle_t xSystemEvents;

void vInitTasks(void) {
    // ... as each subsystem finishes:
    xEventGroupSetBits(xSystemEvents, BIT_SENSOR_READY);
}

void vMainTask(void *pv) {
    // Proceed only when BOTH init steps are done
    xEventGroupWaitBits(xSystemEvents,
                        BIT_SENSOR_READY | BIT_CALIBRATION_OK,
                        pdTRUE,          // clear bits on exit (consume them)
                        pdTRUE,          // wait for ALL
                        portMAX_DELAY);
    start_mission();
}

void vAnyErrorHandler(void *pv) {
    for (;;) {
        xEventGroupWaitBits(xSystemEvents, BIT_ERROR,
                            pdTRUE, pdFALSE,   // ANY bit is enough
                            portMAX_DELAY);
        safe_shutdown();
    }
}`
        },
        {
          type: 'prose',
          title: 'Events are not data',
          html: `<p>Bits are <strong>sticky flags</strong>: set until someone clears or consumes them. They say <em>"X happened"</em> - not <em>"X happened 4 times"</em> and not <em>"the value was 42."</em> If you need counts, use a counting semaphore. If you need payloads, use a queue. <code>xEventGroupSetBitsFromISR</code> exists for signaling from interrupts (it is deferred to the daemon task - a subtlety worth remembering in Module 05).</p>`
        },
        {
          type: 'callout',
          tone: 'danger',
          title: 'The shared-consumer pitfall',
          html: `<p>If two tasks wait on the same bits with "clear on exit", whichever wakes first <strong>consumes the bits</strong> - the other may never see the event. For multi-listener broadcast, either do not clear on exit (and manage clearing centrally), or use per-listener event groups.</p>`
        },
        {
          type: 'lab',
          tag: 'Event Flags Playground',
          title: 'Switch ANY / ALL live',
          description: 'Toggle event bits, choose the wait mask and wait mode, and watch Task_Logger block or unblock with the kernel fields updating.',
          href: '../../module-04-ipc.html#event-flags'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Event groups = blocking on Boolean combinations of up to 24 flags.</li>
  <li>ANY for "respond to first problem", ALL for "proceed when everything is ready".</li>
  <li>Bits are signals, not data; shared consumers + clear-on-exit = missed events.</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Wait for "sensor ready AND calibrated" uses:',
              a: 'xWaitForAllBits = pdTRUE (answer A).'
            },
            {
              q: 'Event bits are unsuitable for:',
              a: 'Counting how many packets arrived (answer B) - no counting, no payload.'
            },
            {
              q: 'Two tasks wait on the same bit, both with clear-on-exit. The risk is:',
              a: 'The first to wake consumes the bit and the other misses the event (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 4.5
    // ------------------------------------------------------------------
    {
      id: '4.5',
      slug: '4-5-task-notifications',
      title: 'Direct Task Notifications',
      subtitle: 'A 32-bit mailbox hidden in every TCB - the fastest signaling in FreeRTOS.',
      minutes: 12,
      objectives: [
        'Use notifications as fast semaphore / event-group replacements',
        'Choose the right notify action (give, increment, set bits, set value)',
        'State the one-receiver / one-slot constraint'
      ],
      scripts: [],
      blocks: [
        {
          type: 'prose',
          title: 'The hidden 32-bit mailbox in every task',
          html: `<p>Every task’s TCB already contains a <strong>32-bit notification value</strong> and a state flag. A <em>direct task notification</em> writes that value and unblocks the task - <strong>no intermediate object, no allocation, no queue management.</strong> FreeRTOS’s docs quantify it: <strong>up to ~45% faster</strong> than a binary semaphore, with less RAM.</p>`
        },
        {
          type: 'prose',
          title: 'Three idioms',
          html: `<p><strong>1. As a binary/counting semaphore</strong> (<code>xTaskNotifyGive</code> / <code>ulTaskNotifyTake</code>):</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `TaskHandle_t xHandlerTask;

void vAdcISR(void) {                          // ISR → task
    BaseType_t hp = pdFALSE;
    vTaskNotifyGiveFromISR(xHandlerTask, &hp);   // increments the value
    portYIELD_FROM_ISR(hp);
}

void vHandler(void *pv) {
    for (;;) {
        // take-as-counting-semaphore: decrements; blocks while 0
        ulTaskNotifyTake(pdTRUE, portMAX_DELAY);
        process_adc();
    }
}`
        },
        {
          type: 'prose',
          html: `<p><strong>2. As an event group</strong> (<code>xTaskNotify</code> with <code>eSetBits</code> / <code>xTaskNotifyWait</code>):</p>`
        },
        {
          type: 'code',
          lang: 'C',
          code: `// Setter: OR bits into the task's notification value
xTaskNotify(xHandlerTask, BIT_ERROR | BIT_TIMEOUT, eSetBits);

// Waiter: block until any requested bit appears
uint32_t bits;
xTaskNotifyWait(0, ULONG_MAX, &bits, portMAX_DELAY);
if (bits & BIT_ERROR) { /* ... */ }`
        },
        {
          type: 'prose',
          html: `<p><strong>3. As a one-slot mailbox</strong> (<code>eSetValueWithOverwrite</code> / <code>eSetValueWithoutOverwrite</code>) - send an actual 32-bit value (a reading, an index, a packed enum) directly.</p>`
        },
        {
          type: 'table',
          title: 'Notify actions cheat-sheet',
          head: ['Action', 'Behavior', 'Replaces'],
          rows: [
            ['<code>xTaskNotifyGive</code>', 'Increment value', 'Counting/binary semaphore'],
            ['<code>eSetBits</code>', 'OR bits in', 'Event group'],
            ['<code>eIncrement</code>', 'Increment (with notification)', 'Counting semaphore'],
            ['<code>eSetValueWithOverwrite</code>', 'Write value unconditionally', 'Length-1 queue (mailbox)'],
            ['<code>eSetValueWithoutOverwrite</code>', 'Write only if unread', 'Mailbox that refuses to clobber']
          ]
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'The hard constraint',
          html: `<p>A notification targets <strong>one specific task</strong>, and each task has <strong>only one</strong> notification value. One receiver, one slot. Need a second independent channel to the same task, or multiple waiters? You are back to queues/semaphores/event groups. (Modern FreeRTOS adds <em>notification arrays</em> - multiple slots per task - via <code>configTASK_NOTIFICATION_ARRAY_ENTRIES</code>.)</p>`
        },
        {
          type: 'lab',
          tag: 'Notification vs Queue Race',
          title: 'Measure the 45%',
          description: 'Produce the same messages through a notification and a four-deep queue, and compare cycle counters and overflow behavior.',
          href: '../../module-04-ipc.html#notification-race'
        },
        {
          type: 'prose',
          title: 'Key takeaways',
          html: `<ul>
  <li>Notifications live in the TCB: the fastest, leanest signaling in FreeRTOS.</li>
  <li>One mechanism replaces semaphores, event groups and 1-slot mailboxes.</li>
  <li>One receiver, one slot per task (unless using notification arrays).</li>
</ul>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'Task notifications are faster than semaphores because:',
              a: 'They write directly to the target’s TCB with no intermediate kernel object (answer B).'
            },
            {
              q: 'To replace an event group for ONE task, use:',
              a: 'xTaskNotify with eSetBits + xTaskNotifyWait (answer B).'
            },
            {
              q: 'The fundamental limitation of classic task notifications:',
              a: 'One receiving task and one notification value per task (answer B).'
            }
          ]
        }
      ]
    },

    // ------------------------------------------------------------------
    // 4.6
    // ------------------------------------------------------------------
    {
      id: '4.6',
      slug: '4-6-choosing-the-right-primitive',
      title: 'Choosing the Right Primitive',
      subtitle: 'A decision flow for data, signals and shared state - with the cost table behind it.',
      minutes: 10,
      objectives: [
        'Select the correct IPC mechanism for any scenario',
        'Justify the choice on RAM, speed and semantics'
      ],
      scripts: ['widgets/ipc-decision.js'],
      blocks: [
        {
          type: 'prose',
          title: 'The flowchart',
          html: `<p>Start with what you are moving. The interactive version below walks the same tree and explains each recommendation.</p>`
        },
        {
          type: 'code',
          lang: 'TEXT',
          code: `START: What are you moving?
│
├─ DATA with boundaries (structs, messages)
│    ├─ Multiple senders or receivers? → QUEUE
│    └─ One writer + one reader?
│         ├─ Discrete messages → MESSAGE BUFFER
│         └─ Byte stream → STREAM BUFFER
│
├─ JUST A SIGNAL ("X happened")
│    ├─ To one known task → TASK NOTIFICATION
│    ├─ To/from anyone, classic → BINARY SEMAPHORE
│    ├─ Counting occurrences → COUNTING SEMAPHORE
│    └─ Combination of conditions → EVENT GROUP
│
└─ PROTECTING shared state
     → MUTEX (never a semaphore - Lesson 3.3)`
        },
        {
          type: 'widget',
          id: 'ipc-decision-flow',
          title: 'IPC Decision Flow',
          hint: 'Answer three questions, get a primitive',
          html: `<div class="flex flex-col gap-gutter-md">
  <div id="ipc-flow-history" class="flex flex-wrap items-center gap-gutter-xs font-mono text-label-sm text-light-on-surface-variant"></div>
  <div class="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-md">
    <h3 id="ipc-flow-question" class="font-title text-title-md text-light-on-surface"></h3>
    <div id="ipc-flow-options" class="flex flex-col gap-gutter-xs"></div>
    <div id="ipc-flow-result" class="hidden flex-col gap-gutter-xs"></div>
  </div>
  <button type="button" id="ipc-flow-reset" class="self-start px-gutter-sm py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-mono text-label-sm hover:text-light-on-surface transition-colors duration-state-change">Start over</button>
</div>`
        },
        {
          type: 'table',
          title: 'The comparison table',
          head: ['Primitive', 'RAM', 'Speed', 'From ISR', 'Multi receiver', 'Carries data'],
          rows: [
            ['Queue', 'Highest', 'Slowest', 'Yes', 'Yes (send); receivers load-balance', 'Yes'],
            ['Stream/Message buffer', 'Low', 'Fast', 'Yes', 'No (1:1)', 'Yes'],
            ['Binary semaphore', 'Low', 'Fast', 'Yes (give)', 'Yes', 'No'],
            ['Counting semaphore', 'Low', 'Fast', 'Yes (give)', 'Yes', 'Count only'],
            ['Event group', 'Low', 'Medium', 'Deferred', 'Yes (with care)', 'No'],
            ['Task notification', '<strong>Zero</strong>', '<strong>Fastest</strong>', 'Yes', 'No', '32 bits'],
            ['Mutex', 'Low', 'Medium', 'No', 'Yes', 'No (protects)']
          ]
        },
        {
          type: 'prose',
          title: 'Design heuristics',
          html: `<ol>
  <li><strong>Default to a notification</strong> for ISR → one-task signals; upgrade only when you hit the one-slot limit.</li>
  <li><strong>Default to a queue</strong> for data; specialize to stream/message buffers in 1:1 hot paths.</li>
  <li><strong>Counting semaphore</strong> when you need "how many", <strong>event group</strong> when you need "which ones".</li>
  <li>Reach for the <strong>mutex</strong> the instant data is <em>shared</em> rather than <em>transferred</em>.</li>
</ol>`
        },
        {
          type: 'quiz',
          items: [
            {
              q: 'UART RX ISR → one parser task, raw bytes:',
              a: 'Stream buffer (answer B).'
            },
            {
              q: 'Five sensor tasks → one SD-card logger task:',
              a: 'One queue; all tasks send (answer B).'
            },
            {
              q: 'A task must wake when <em>either</em> of two unrelated subsystems reports an error:',
              a: 'Event group, wait ANY (answer B).'
            }
          ]
        }
      ]
    }
  ]
};
