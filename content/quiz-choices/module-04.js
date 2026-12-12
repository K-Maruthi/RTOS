// Multiple-choice self-checks for Module 04.
// The first choice is the correct one; the build rotates the order per item.
module.exports = {
  '4.1': [
    {
      choices: [
        'It can be reused immediately; the queue stores a copy.',
        'It must remain unchanged until the receiver reads it.',
        'It is locked until the receiver calls receive.',
        'It is automatically freed by the kernel.'
      ],
      why: 'A FreeRTOS queue copies the item into its own storage. Once xQueueSend returns successfully, the sender owns its local buffer again.'
    },
    {
      choices: [
        'A queue of pointers to pooled buffers.',
        'A queue that copies the whole 2 KB buffer per item.',
        'A binary semaphore.',
        'A task notification value.'
      ],
      why: 'Copying 2 KB per queue item is expensive in RAM and time. Queueing pointers to fixed-size pool blocks keeps the queue small while the pool manages lifetime.'
    },
    {
      choices: [
        '"Latest reading wins" data such as a live temperature.',
        'A log of every sensor sample.',
        'A command queue that must preserve order.',
        'A pool of reusable buffers.'
      ],
      why: 'xQueueOverwrite replaces the existing item, so it suits state-like data where only the newest value matters. It would silently discard history or commands.'
    }
  ],
  '4.2': [
    {
      choices: [
        'Only one task ever touches the UART.',
        'The queue disables interrupts around every write.',
        'Logging tasks run at the same priority.',
        'The UART hardware serializes all writes.'
      ],
      why: 'Single ownership removes the shared resource. Producers send records to the logger, and only the logger task calls the UART, so no mutex is needed.'
    },
    {
      choices: [
        'Each item goes to exactly one receiver, balancing load.',
        'Every receiver gets a copy of every item.',
        'The highest-priority receiver gets all items.',
        'The queue refuses to accept more than one receiver.'
      ],
      why: 'A queue is a single-consumer queue per item: one receive removes the item. Multiple waiters provide work sharing, not broadcast.'
    },
    {
      choices: [
        'Keeping queues drained minimizes latency; fast producers just fill queues and block.',
        'Consumers always need more CPU than producers.',
        'FreeRTOS requires consumers to have higher priority.',
        'Producers cannot block, so consumers must.'
      ],
      why: 'If consumers run below producers, the queue fills and producers block, adding latency and coupling. Giving consumers enough priority keeps the pipeline moving.'
    }
  ],
  '4.3': [
    {
      choices: ['Message buffer', 'Stream buffer', 'Counting semaphore', 'Event group'],
      why: 'A message buffer preserves message boundaries for variable-length records and is ISR-safe. A stream buffer would merge the bytes and lose command boundaries.'
    },
    {
      choices: [
        'The minimum bytes available before a blocked reader wakes.',
        'The maximum bytes the buffer can hold.',
        'The number of writers allowed.',
        'The timeout for each read.'
      ],
      why: 'The trigger level controls wake-up behaviour: a blocked reader waits until at least that many bytes are available, reducing wake-ups for small arrivals.'
    },
    {
      choices: [
        'It violates the single-reader contract and can corrupt the stream.',
        'It is supported and load-balances bytes.',
        'It automatically duplicates every byte.',
        'It converts the stream into a message buffer.'
      ],
      why: 'Stream and message buffers are designed for one reader. Two readers race for the same bytes and can split or lose a message.'
    }
  ],
  '4.4': [
    {
      choices: ['Wait for all bits', 'Wait for any bit', 'Use a counting semaphore', 'Use a stream buffer'],
      why: 'AND semantics require every bit in the wait mask to be set. xEventGroupWaitBits with xWaitForAllBits = pdTRUE expresses that directly.'
    },
    {
      choices: [
        'Counting how many packets arrived.',
        'Waiting for several conditions at once.',
        'Signalling one-time system states.',
        'Waking several tasks on a state change.'
      ],
      why: 'Event bits are boolean state, not counters. They have no payload and cannot represent "three packets arrived" without extra bookkeeping.'
    },
    {
      choices: [
        'The first to wake consumes the bit and the other may miss it.',
        'Both always wake and see the bit.',
        'The kernel copies the bit for each waiter.',
        'The bit cannot be cleared while two tasks wait.'
      ],
      why: 'Clear-on-exit means the woken task clears the bit. If two tasks wait on the same bit, one can consume the event before the other observes it.'
    }
  ],
  '4.5': [
    {
      choices: [
        'They write directly to the target\'s TCB with no intermediate kernel object.',
        'They use a hardware mailbox on every Cortex-M.',
        'They bypass the scheduler entirely.',
        'They are implemented as macros with no memory writes.'
      ],
      why: 'A task notification stores the value in the receiving task\'s TCB. There is no separate queue or semaphore object, so the path is shorter and cheaper.'
    },
    {
      choices: [
        'xTaskNotify with eSetBits and xTaskNotifyWait',
        'A counting semaphore',
        'A stream buffer',
        'A recursive mutex'
      ],
      why: 'Task notifications can act like a per-task event group with bit operations. They replace a multi-bit event group for one receiving task.'
    },
    {
      choices: [
        'One receiving task and one notification value per task.',
        'A maximum of 8 bits per notification.',
        'They cannot be used from an ISR.',
        'They require dynamic allocation.'
      ],
      why: 'The notification state lives in one TCB, so only one task can receive it and only one value is stored. Multiple receivers need a queue or event group.'
    }
  ],
  '4.6': [
    {
      choices: ['Stream buffer', 'Message buffer', 'Queue of structs', 'Event group'],
      why: 'Raw bytes have no message boundaries, which is exactly what a stream buffer handles. The parser task reads bytes as they arrive.'
    },
    {
      choices: [
        'One queue; all tasks send.',
        'Five separate queues, one per task.',
        'A binary semaphore.',
        'A recursive mutex.'
      ],
      why: 'A single queue gives the logger one place to receive records from every producer. Five queues would require the logger to multiplex and could starve some producers.'
    },
    {
      choices: ['Event group, wait ANY', 'Event group, wait ALL', 'Counting semaphore', 'Stream buffer'],
      why: 'The task must wake when either subsystem reports an error, so it waits for any bit in the error mask. Waiting for all bits would require both errors to occur.'
    }
  ]
};
