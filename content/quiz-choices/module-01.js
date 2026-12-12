// Multiple-choice self-checks for Module 01.
// The first choice is the correct one; the build rotates the order per item.
module.exports = {
  '1.1': [
    {
      choices: [
        'Otherwise lower-priority tasks, including idle, may never run.',
        'The kernel automatically lowers its priority after one tick.',
        'FreeRTOS deletes tasks that run longer than one tick.',
        'Blocking is required to keep the task stack from growing.'
      ],
      why: 'A continuously ready highest-priority task owns the CPU. Lower-priority work only runs when that task blocks, delays or is preempted by something even higher.'
    },
    {
      choices: ['512 bytes', '128 bytes', '256 bytes', '1024 bytes'],
      why: 'The stack depth argument is in words, not bytes. On Cortex-M a word is four bytes, so 128 words is 512 bytes.'
    }
  ],
  '1.2': [
    {
      choices: [
        'One links it into its state list; the other links it into the event list it is waiting on.',
        'One stores its priority; the other stores its stack pointer.',
        'One is for the ready list; the other is for the timer list only.',
        'One is used by the scheduler; the other is reserved for the idle task.'
      ],
      why: 'The kernel must answer two different questions in constant time: who is ready, and who is waiting for this queue or event. Two embedded list items provide both indexes.'
    },
    {
      choices: ['Ready to Delayed', 'Ready to Blocked forever', 'Delayed to Suspended', 'Ready to Suspended'],
      why: 'vTaskDelay removes the task from the ready list and puts it on the delayed list until its wake tick. It is not suspended, because the kernel will resume it automatically.'
    }
  ],
  '1.3': [
    {
      choices: [
        'Blocked with a timeout armed.',
        'Ready and polling the queue.',
        'Suspended until explicitly resumed.',
        'Deleted after 100 ticks.'
      ],
      why: 'A finite-timeout receive blocks the task and arms a timeout. The task leaves the blocked state when data arrives or when the timeout expires.'
    },
    {
      choices: [
        'Blocked waits on an event with an optional timeout; Suspended waits for an explicit resume.',
        'Blocked tasks have no timeout; Suspended tasks always time out.',
        'They are the same state with different names.',
        'Blocked tasks are not in any list; Suspended tasks are ready.'
      ],
      why: 'Blocking is event-driven and may have a deadline. Suspension is an explicit hold with no timeout; only vTaskResume can make the task runnable again.'
    }
  ],
  '1.4': [
    {
      choices: ['C', 'A', 'B', 'The idle task'],
      why: 'B is blocked, so it cannot run. C and A are ready, and C has the higher task priority (5 versus 2).'
    },
    {
      choices: [
        'Priority 2, because a lower numeric value is more urgent.',
        'Priority 6, because a higher numeric value is more urgent.',
        'Neither; they cannot preempt each other.',
        'The interrupt that arrived first.'
      ],
      why: 'NVIC priority numbers run opposite to the intuition of "higher priority": a smaller number is more urgent. Task priorities in FreeRTOS use the opposite convention.'
    }
  ],
  '1.5': [
    {
      choices: [
        'vTaskDelay is relative to call time; vTaskDelayUntil anchors releases to an absolute schedule.',
        'vTaskDelay is absolute; vTaskDelayUntil is relative.',
        'vTaskDelayUntil only works with a 1 kHz tick.',
        'There is no difference unless the task blocks.'
      ],
      why: 'vTaskDelay starts counting after the work finishes, so work time stretches the period. vTaskDelayUntil takes the previous wake time and keeps releases on a fixed grid.'
    },
    {
      choices: ['10 ms', '1 ms', '100 ms', '0.1 ms'],
      why: 'A 100 Hz tick produces one tick every 1/100 second, which is 10 ms. Delay resolution cannot be finer than the tick.'
    }
  ],
  '1.6': [
    {
      choices: [
        'Save R4-R11, save SP, select the new task, restore R4-R11.',
        'Select the new task, save R4-R11, save SP, restore R4-R11.',
        'Save SP, restore R4-R11, select the new task, save R4-R11.',
        'Restore R4-R11, select the new task, save SP, save R4-R11.'
      ],
      why: 'The outgoing task saves its callee-saved registers and stack pointer, the scheduler chooses the next TCB, and the incoming task restores its registers before returning.'
    },
    {
      choices: [
        'So the context switch runs after all ISRs finish.',
        'So it can preempt every other exception.',
        'So it can run while interrupts are masked.',
        'Because it has no stack of its own.'
      ],
      why: 'PendSV is deliberately the lowest-priority exception. It pends until higher-priority handlers drain, so a context switch never cuts an ISR in half.'
    }
  ],
  '1.7': [
    {
      choices: [
        'The idle task is starved, so deleted tasks\' memory is never reclaimed.',
        'The heap is fragmented beyond repair after one delete.',
        'FreeRTOS limits each application to 32 tasks total.',
        'Task creation fails because the tick interrupt stopped.'
      ],
      why: 'FreeRTOS reclaims deleted task memory in the idle task. If a higher-priority task never blocks, idle never runs and the free heap shrinks until creation fails.'
    }
  ]
};
