// Multiple-choice self-checks for Module 07.
// The first choice is the correct one; the build rotates the order per item.
module.exports = {
  '7.1': [
    {
      choices: [
        'In the timer service (daemon) task.',
        'Inside the tick ISR.',
        'In the task that started the timer.',
        'In a dedicated hardware interrupt.'
      ],
      why: 'Software timer callbacks run in the timer daemon task, not in the tick ISR. That is why they share one context and must obey task-level blocking rules.'
    },
    {
      choices: [
        'The timer command queue stayed full for the block time.',
        'The timer was already running.',
        'The callback returned too slowly.',
        'The tick rate is too high.'
      ],
      why: 'Timer commands are messages to the daemon task. If its queue is full for the requested block time, the command cannot be queued and xTimerStart returns pdFAIL.'
    },
    {
      choices: [
        'The daemon task\'s priority relative to application tasks.',
        'The timer\'s period.',
        'The size of the timer handle.',
        'The number of timers created.'
      ],
      why: 'The daemon is a normal task. If it runs below busy application tasks, callbacks are delayed even when the timer expires on schedule.'
    }
  ],
  '7.2': [
    {
      choices: [
        'A one-shot timer reset on every bounce.',
        'A periodic timer running forever.',
        'A binary semaphore given in the ISR.',
        'A task delay of 50 ms in the ISR.'
      ],
      why: 'Resetting a one-shot timer on each bounce pushes its expiry forward. It fires only after the input has been quiet for the full debounce interval.'
    },
    {
      choices: [
        'The entire daemon task blocks and all timers stall.',
        'Only that timer is delayed.',
        'The semaphore is released automatically.',
        'The tick interrupt takes over the callback.'
      ],
      why: 'All callbacks share the daemon task. A callback that blocks with portMAX_DELAY suspends that one task, stopping every other timer and pended function behind it.'
    },
    {
      choices: [
        'A hardware timer ISR.',
        'A software timer callback.',
        'The idle task hook.',
        'A task notification.'
      ],
      why: 'A 20 kHz period is 50 microseconds. Software timers run in a task and carry scheduling jitter, so precise sampling needs a hardware timer and a short ISR.'
    }
  ],
  '7.3': [
    {
      choices: [
        'Suppressing tick interrupts and sleeping until the next wakeup.',
        'Running the tick faster.',
        'Disabling the idle task.',
        'Lowering all task priorities.'
      ],
      why: 'Tickless idle stops the periodic tick when the system would otherwise wake for nothing. It programs the next actual timer expiry and sleeps until then.'
    },
    {
      choices: [
        'Sleep entry/exit overhead can exceed the energy saved on short sleeps.',
        'The tick must run at least once per millisecond.',
        'FreeRTOS cannot wake from deep sleep.',
        'The idle task needs a fixed stack.'
      ],
      why: 'Entering and leaving a low-power state costs time and energy. For very short idle windows, staying awake can use less total energy than sleeping.'
    },
    {
      choices: [
        'Its wake interrupt is not configured as a sleep wake source.',
        'The timer callback is too slow.',
        'The task priority is too high.',
        'The tick rate is 100 Hz.'
      ],
      why: 'The low-power driver must know which interrupt can wake the MCU. If the timer or RTC wake source is missing from the configuration, the device sleeps through the wake event.'
    }
  ],
  '7.4': [
    {
      choices: [
        'Deducting elapsed time from a remaining budget across tick overflow.',
        'Restarting a timeout from zero.',
        'Converting ticks to milliseconds.',
        'Cancelling all blocked tasks.'
      ],
      why: 'xTaskCheckForTimeOut adjusts the remaining timeout by the time already spent waiting, and handles tick-counter wraparound correctly. That prevents a loop from restarting the full timeout each pass.'
    },
    {
      choices: [
        'vTaskDelay lets execution time stretch the period; vTaskDelayUntil pins an absolute schedule.',
        'vTaskDelay is absolute; vTaskDelayUntil is relative.',
        'Both produce identical periods.',
        'vTaskDelayUntil requires a hardware timer.'
      ],
      why: 'A 10 ms loop that takes 3 ms of work becomes 13 ms with vTaskDelay. vTaskDelayUntil releases against the previous wake time, so the period stays 10 ms as long as the work fits.'
    },
    {
      choices: [
        '"The event is guaranteed to arrive eventually."',
        '"The task should never wake."',
        '"The timeout is one tick."',
        '"The event is optional."'
      ],
      why: 'portMAX_DELAY means wait without a timeout. It encodes a design claim that the event is guaranteed; if that claim is wrong, the task can block forever.'
    }
  ]
};
