// Multiple-choice self-checks for Module 10.
// The first choice is the correct one; the build rotates the order per item.
module.exports = {
  '10.1': [
    {
      choices: ['Flag clear + notify + yield', 'Full sensor processing', 'A blocking queue receive', 'A 5 ms delay'],
      why: 'The ISR should clear the source and hand work to a task. Parsing, filtering and logging belong outside the interrupt so other interrupts are not held off.'
    },
    {
      choices: [
        'Suspended tasks consume zero CPU and cannot wake spuriously.',
        'Suspended tasks have higher priority.',
        'It disables the tick interrupt.',
        'It keeps the task in the ready list.'
      ],
      why: 'A suspended task is removed from scheduling and only an explicit resume can wake it. Polling burns CPU and can miss the mode change between polls.'
    }
  ],
  '10.2': [
    {
      choices: [
        'A blocked producer misses its own deadline; dropping is the designed policy.',
        'The queue is faster with zero block.',
        'FreeRTOS forbids blocking sends.',
        'Producers run in ISRs.'
      ],
      why: 'A producer that blocks on a full queue stops sampling. The requirement chooses freshness over completeness, so the producer drops the sample and keeps its deadline.'
    },
    {
      choices: [
        'The queue drains promptly and latency stays low.',
        'The producers run more often.',
        'The logger uses less stack.',
        'The queue becomes lock-free.'
      ],
      why: 'A logger above the producers gets CPU as soon as data is available, so the queue does not stay full and producers do not block unnecessarily.'
    }
  ],
  '10.3': [
    {
      choices: [
        'With nothing shared, priority inversion against the hardest deadline is impossible.',
        'Mutexes are slower than semaphores.',
        'FreeRTOS mutexes cannot be used in control tasks.',
        'The control task runs in an ISR.'
      ],
      why: 'The strongest synchronization strategy is not needing a lock. If the control task owns its data and receives inputs by value through a queue, no other task can hold it up.'
    },
    {
      choices: [
        'Silence triggers a hardware reset with no error-handling path that could itself fail.',
        'The watchdog consumes too much power.',
        'The supervisor needs the CPU for logging.',
        'FreeRTOS requires the watchdog to be disabled.'
      ],
      why: 'A watchdog reset is a simple, hardware-enforced fail-safe. Trying to recover in software adds another path that can fail in the same fault conditions.'
    },
    {
      choices: [
        'vTaskDelay adds the loop\'s execution time to every period, causing drift.',
        'vTaskDelayUntil uses less CPU.',
        'vTaskDelay cannot be used with a 1 ms tick.',
        'vTaskDelayUntil disables preemption.'
      ],
      why: 'A control loop must keep a fixed phase. vTaskDelay waits after the work, so the period becomes work plus delay; vTaskDelayUntil releases against an absolute schedule.'
    }
  ],
  '10.4': [
    {
      choices: [
        'Bug 1: binary semaphore + no inheritance + medium-priority comms = inversion.',
        'Bug 2: a slow ADC.',
        'Bug 3: stack overflow.',
        'Bug 4: a queue overflow.'
      ],
      why: 'The display freezes under comms load because a medium-priority communications task preempts the low-priority holder of the display lock. That is priority inversion.'
    },
    {
      choices: [
        'Bug 3: stack overflow on a rare path, possibly compounded by corruption.',
        'Bug 1: priority inversion.',
        'Bug 2: a missing mutex.',
        'Bug 5: a blocking timer callback.'
      ],
      why: 'A crash after hours of uptime on a rare path matches stack overflow or memory corruption. The corruption can surface far from the original overflow.'
    },
    {
      choices: [
        'Zero block time in the callback, or notify a task to do the work.',
        'Raise the daemon task\'s priority above all tasks.',
        'Use a recursive mutex in the callback.',
        'Call vTaskDelay inside the callback.'
      ],
      why: 'Timer callbacks share the daemon task and must never block. Use a zero timeout or signal a worker task so the daemon can continue servicing other timers.'
    }
  ]
};
