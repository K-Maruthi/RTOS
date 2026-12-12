// Multiple-choice self-checks for Module 09.
// The first choice is the correct one; the build rotates the order per item.
module.exports = {
  '9.1': [
    {
      choices: [
        'A timer running at least ~10x faster than the tick.',
        'The same timer as the tick.',
        'The watchdog timer.',
        'A GPIO pin toggled by the idle task.'
      ],
      why: 'Run-time stats need a fine-grained time base so short task runs are measured with useful resolution. A counter at least an order of magnitude faster than the tick is the usual starting point.'
    },
    {
      choices: [
        'The stack came within 6 words of overflowing; resize urgently.',
        'The stack has 6 words free and is healthy.',
        'The task used 6 words total.',
        'The stack overflowed 6 times.'
      ],
      why: 'The high-water mark is the minimum free stack ever observed, in words. Six words of headroom is dangerously small once interrupt and library paths are included.'
    },
    {
      choices: [
        'The system is nearly saturated; almost no headroom.',
        'The system is 97% idle.',
        'The idle task is broken.',
        'The tick rate is too low.'
      ],
      why: 'Idle running only 3% of the time means application work consumes about 97% of the CPU. There is little margin for bursts, blocking or future features.'
    }
  ],
  '9.2': [
    {
      choices: [
        'Empty macros at kernel event points that a recorder library fills in.',
        'Hardware breakpoints in the debugger.',
        'Interrupt handlers that print to UART.',
        'Functions that run only in the idle task.'
      ],
      why: 'Trace hooks mark scheduler and kernel events. A recording library implements the macros to timestamp events without changing the kernel source.'
    },
    {
      choices: [
        'Snapshot mode with the buffer dumped from an error hook.',
        'Continuous streaming to a host.',
        'A single GPIO toggle.',
        'A printf in every ISR.'
      ],
      why: 'Snapshot mode keeps a rolling history in RAM. When the crash hook fires, the buffer still contains the seconds before the fault and can be dumped for analysis.'
    },
    {
      choices: ['Priority inversion', 'A deadlock', 'Starvation', 'False sharing'],
      why: 'A high-priority task waited on a lock held by a low-priority task that was preempted by medium-priority work. That is the classic priority-inversion pattern.'
    }
  ],
  '9.3': [
    {
      choices: [
        'Stack overflow or memory corruption from another task.',
        'A syntax error in the main loop.',
        'A slow CPU clock.',
        'Too many comments in the code.'
      ],
      why: 'Corruption writes past a valid object and damages unrelated state. The eventual crash location has little to do with the original overflow, which is why "random" crashes point to memory.'
    },
    {
      choices: [
        'Capture reset cause, heap minimums, task list and trace buffer before restart.',
        'Immediately reflash the firmware.',
        'Disable the watchdog.',
        'Raise all task priorities.'
      ],
      why: 'A watchdog reset destroys volatile evidence. Save the reset cause and runtime state first, then restart, so the failure can be diagnosed instead of repeated.'
    },
    {
      choices: [
        'Stress testing well beyond normal load conditions.',
        'A single successful boot.',
        'Code review only.',
        'Running at a lower clock speed.'
      ],
      why: 'Races need specific interleavings. Heavy stress increases the chance of hitting them and gives more confidence that the fix holds under pressure.'
    }
  ],
  '9.4': [
    {
      choices: [
        'Zero instrumentation overhead on the measured code.',
        'It measures every task at once.',
        'It needs no oscilloscope.',
        'It works without a debugger or pins.'
      ],
      why: 'A GPIO toggle adds a pin write at the measurement boundaries but does not instrument every instruction. The measured code itself runs at normal speed.'
    },
    {
      choices: [
        'Exact CPU cycles between two reads.',
        'Wall-clock milliseconds only.',
        'The number of task switches.',
        'The stack high-water mark.'
      ],
      why: 'The DWT cycle counter counts core clock cycles. Reading it before and after a section gives cycle-accurate elapsed time, which converts to microseconds at a known clock.'
    },
    {
      choices: [
        'A lower bound on the true WCET plus whatever coverage missed.',
        'The exact WCET.',
        'An upper bound on all possible executions.',
        'The average execution time.'
      ],
      why: 'Testing can only observe the paths it executes. The maximum seen is therefore a lower bound on the true worst case, and untested paths can be slower.'
    }
  ]
};
