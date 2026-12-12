// Multiple-choice self-checks for Module 03.
// The first choice is the correct one; the build rotates the order per item.
module.exports = {
  '3.1': [
    {
      choices: [
        'It expands to load, add and store, and a switch between them can overwrite the other task\'s update.',
        'The compiler removes the increment unless the variable is volatile.',
        'FreeRTOS serializes all C statements by default.',
        'Two tasks cannot access the same memory address.'
      ],
      why: 'The read-modify-write sequence is not atomic. If both tasks load the same old value, both add one, and both store, one increment disappears.'
    },
    {
      choices: ['Mutual exclusion', 'Priority inversion', 'Preemption', 'Persistence'],
      why: 'A critical section must ensure that at most one task executes the shared-state code at a time. That property is mutual exclusion.'
    },
    {
      choices: [
        'The triggering interleaving is rare and timing-dependent.',
        'The code must contain a syntax error.',
        'The field device has a faster CPU.',
        'The compiler optimized the bug away.'
      ],
      why: 'Races need a particular overlap between loads, stores, interrupts and preemption. Testing may never hit that exact window, while field conditions eventually do.'
    }
  ],
  '3.2': [
    {
      choices: [
        'All future takers block forever; locks are not garbage-collected.',
        'The mutex is automatically released when the function returns.',
        'The next taker receives an error and continues.',
        'The scheduler deletes the offending task.'
      ],
      why: 'A mutex has ownership and no automatic cleanup. If the owner never gives it back, every later taker waits indefinitely.'
    },
    {
      choices: [
        'Ownership and priority inheritance only make sense for schedulable tasks.',
        'ISRs run too quickly to need mutual exclusion.',
        'Mutexes are always implemented in hardware.',
        'The kernel disables all interrupts inside a mutex.'
      ],
      why: 'An ISR has no task context to own the mutex, block or inherit a priority. ISRs must use the FromISR-safe signalling primitives instead.'
    },
    {
      choices: [
        'The highest-priority waiter, with ties broken by arrival order.',
        'The first task that blocked, regardless of priority.',
        'The lowest-priority waiter.',
        'A random waiter to ensure fairness.'
      ],
      why: 'FreeRTOS wakes the highest-priority task waiting on the mutex, which preserves priority ordering. Equal-priority waiters are served in their queue order.'
    }
  ],
  '3.3': [
    {
      choices: [
        'Mutexes have ownership and priority inheritance; semaphores do not.',
        'Mutexes can be given from an ISR; semaphores cannot.',
        'Binary semaphores can count to 255; mutexes cannot.',
        'There is no practical difference.'
      ],
      why: 'Ownership is the key difference. A mutex knows which task holds it, so it can lend priority to that owner. A binary semaphore is just a signal.'
    },
    {
      choices: [
        'So the first take blocks until the first event is signalled.',
        'So the first give fails.',
        'Because FreeRTOS requires all semaphores to start empty.',
        'To reserve the semaphore for the idle task.'
      ],
      why: 'An empty semaphore means "nothing has happened yet". The consumer blocks on the first take and wakes only after an ISR or producer gives the semaphore.'
    },
    {
      choices: [
        'Heavy work is deferred to a task so the ISR stays short.',
        'ISRs cannot read peripheral registers.',
        'The task has higher priority than the ISR.',
        'Data is automatically copied by the kernel.'
      ],
      why: 'ISRs should be short and non-blocking. Signalling a task moves parsing, logging or protocol work out of the interrupt path, reducing latency for everyone else.'
    }
  ],
  '3.4': [
    {
      choices: ['max 5, initial 5', 'max 5, initial 0', 'max 1, initial 1', 'max 0, initial 5'],
      why: 'All five buffers are available at startup, so the count starts at the maximum of five. Each successful take decrements it and each give increments it.'
    },
    {
      choices: [
        'The give fails and the event is lost.',
        'The count wraps to zero.',
        'The semaphore blocks the ISR.',
        'The kernel grows the maximum automatically.'
      ],
      why: 'A counting semaphore does not queue overflow events. If the count is already at max, the give fails; size the maximum for the worst-case burst or handle the loss explicitly.'
    },
    {
      choices: [
        'Protecting a shared struct from concurrent access.',
        'Tracking five identical buffers.',
        'Counting completed DMA transfers.',
        'Limiting concurrent users of a resource.'
      ],
      why: 'Protecting a shared struct is mutual exclusion, which needs ownership and priority inheritance. A counting semaphore is for counting resources or events.'
    }
  ],
  '3.5': [
    {
      choices: [
        'M, by preempting L while L holds the mutex H needs.',
        'L, because L holds the mutex too long.',
        'H, because it requests the mutex too often.',
        'The scheduler, because it ignores priorities.'
      ],
      why: 'L\'s critical section is finite. What makes H\'s wait unbounded is medium-priority M running repeatedly and preventing L from finishing.'
    },
    {
      choices: [
        'H\'s wait depends on arbitrary medium-priority execution time, not just the critical section.',
        'The mutex has no maximum hold time.',
        'Priority inversion happens only in interrupts.',
        'The kernel repeatedly resets the wait timer.'
      ],
      why: 'Without inheritance, L runs at low priority, so any medium-priority task can preempt it. H waits for all of that unrelated work, with no bound tied to the critical section.'
    },
    {
      choices: [
        'Enabling priority inheritance on the bus mutex via a remote patch.',
        'Rebooting the lander every day.',
        'Raising the low-priority task\'s base priority permanently.',
        'Removing all mutexes from the flight software.'
      ],
      why: 'The VxWorks mutexes already supported priority inheritance, but the flag was disabled. JPL uploaded a patch that enabled it, which bounded the inversion.'
    }
  ],
  '3.6': [
    {
      choices: ['H\'s priority while it holds the mutex', 'L\'s original priority', 'M\'s priority', 'The idle priority'],
      why: 'L inherits H\'s priority for the duration of the critical section. That prevents medium-priority work from preempting L and stretching H\'s wait.'
    },
    {
      choices: ['Priority ceiling', 'Priority inheritance', 'Round-robin', 'Time slicing'],
      why: 'The priority ceiling protocol raises a task to the ceiling of the resource before it enters, which both bounds inversion and rules out circular waits among participating tasks.'
    },
    {
      choices: [
        'It does not propagate through chains of multiple mutexes.',
        'It only works with counting semaphores.',
        'It requires a hardware MPU.',
        'It disables interrupts for the whole critical section.'
      ],
      why: 'FreeRTOS priority inheritance is not transitive across nested mutexes. Nested locks can still create long inversion chains, so keep lock nesting out of the design.'
    }
  ],
  '3.7': [
    {
      choices: ['Circular wait', 'Mutual exclusion', 'Preemption', 'Starvation'],
      why: 'Deadlock needs a cycle of tasks each waiting for a resource held by the next. A global lock order makes such cycles impossible.'
    },
    {
      choices: [
        'Deadlocked tasks are Blocked, not Ready.',
        'The scheduler has no access to the ready list.',
        'Deadlocks only happen in ISRs.',
        'The watchdog disables the scheduler.'
      ],
      why: 'Every deadlocked task is waiting for a resource, so none is runnable. The scheduler only chooses among ready tasks and cannot break the wait.'
    },
    {
      choices: [
        'The task can detect the stall, release what it holds and retry.',
        'The kernel automatically kills the other task.',
        'It prevents the other task from blocking.',
        'It converts the mutex into a binary semaphore.'
      ],
      why: 'A finite timeout turns an indefinite wait into an error path. The task can back off, release its own locks and retry with a different order, breaking hold-and-wait.'
    }
  ],
  '3.8': [
    {
      choices: ['3 gives', '1 give', '2 gives', 'A single give regardless of count'],
      why: 'A recursive mutex tracks the recursion count. Each take increments it and each give decrements it; the lock is free only when the count returns to zero.'
    },
    {
      choices: [
        'A task re-entering code that takes a mutex it already owns.',
        'Two tasks sharing one mutex.',
        'An ISR taking a mutex.',
        'A mutex used as a counting semaphore.'
      ],
      why: 'A recursive mutex exists for call chains where the same task may re-enter a locked function. It is not a fix for sharing across tasks.'
    },
    {
      choices: [
        'Unclear lock ownership and locking boundaries.',
        'A correctly layered architecture.',
        'A hardware limitation of Cortex-M.',
        'The absence of priority inheritance.'
      ],
      why: 'If every lock must be recursive, the code probably does not know which layer owns which lock. Recursive mutexes hide that design problem rather than solve it.'
    }
  ]
};
