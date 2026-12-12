// Multiple-choice self-checks for Module 08.
// The first choice is the correct one; the build rotates the order per item.
module.exports = {
  '8.1': [
    {
      choices: [
        'Source compiled into your application, configured via FreeRTOSConfig.h.',
        'A closed binary loaded by a bootloader.',
        'A separate operating system process.',
        'A cloud service.'
      ],
      why: 'FreeRTOS is distributed as source that you build with your application. FreeRTOSConfig.h selects features, priorities, tick rate and memory scheme.'
    },
    {
      choices: [
        'Task stacks.',
        'The scheduler\'s ready bitmap.',
        'The tick counter.',
        'The interrupt vector table.'
      ],
      why: 'Each task needs a stack, and stack sizes often dominate RAM. The kernel\'s own data structures are comparatively small, so budget task stacks first.'
    },
    {
      choices: [
        'Wastes RAM and can slow priority-critical kernel paths.',
        'Speeds up scheduling because there are more choices.',
        'Has no effect on RAM or speed.',
        'Reduces the number of tasks allowed.'
      ],
      why: 'A larger priority range allocates larger ready-list structures and can make bitmap operations less cache-friendly. Set configMAX_PRIORITIES to what the design actually uses.'
    }
  ],
  '8.2': [
    {
      choices: [
        'Describe hardware separately from application code.',
        'Store the application\'s task priorities.',
        'Replace the C compiler.',
        'Configure the RTOS tick rate.'
      ],
      why: 'Devicetree is a hardware description consumed by Zephyr\'s build and drivers. It keeps board wiring and peripheral layout out of application source files.'
    },
    {
      choices: [
        'The lowest number; negative values are cooperative.',
        'The highest number; negative values are preemptive.',
        'Priority 0 only.',
        'Any priority, because Zephyr is EDF.'
      ],
      why: 'Zephyr uses lower numbers for more urgent threads. Negative priorities are reserved for cooperative threads that do not time-slice.'
    },
    {
      choices: ['k_msgq', 'k_sem', 'k_mutex', 'k_fifo'],
      why: 'k_msgq copies fixed-size messages by value, which matches a FreeRTOS queue of structs. k_fifo carries pointers, and semaphores carry no payload.'
    }
  ],
  '8.3': [
    {
      choices: [
        'Drivers run as user-space processes isolated by the microkernel.',
        'QNX runs all drivers in the kernel with higher priority.',
        'QNX disables interrupts during driver calls.',
        'QNX uses a single address space.'
      ],
      why: 'In a microkernel design, a driver crash can be contained and restarted without taking down the whole system. A monolithic kernel lets a driver fault corrupt kernel state.'
    },
    {
      choices: [
        'Automotive functional safety.',
        'Avionics software.',
        'Medical devices.',
        'Industrial network security.'
      ],
      why: 'ISO 26262 is the automotive functional-safety standard. DO-178C covers avionics and IEC 62304 covers medical device software.'
    },
    {
      choices: [
        'The kernel\'s evidence pack; your system still needs its own certification.',
        'A complete certification for your ECU.',
        'A guarantee that your application has no bugs.',
        'A waiver from all safety standards.'
      ],
      why: 'A certified kernel supplies evidence for one component. The ECU integrator must still show that the complete system, including application code and hardware, meets its safety goals.'
    }
  ],
  '8.4': [
    {
      choices: [
        'A task that was preempted mid-execution, so the context restore starts it.',
        'An empty stack with only the PC set.',
        'A copy of the idle task\'s stack.',
        'A stack filled with zeroes and no context.'
      ],
      why: 'The port builds a synthetic exception frame on the new stack. The first context restore then "returns" into the task entry function as if it had been preempted.'
    },
    {
      choices: [
        'As the lowest-priority exception, it runs only after all ISRs drain.',
        'It has the highest priority of all exceptions.',
        'It can preempt any ISR.',
        'It runs before the NVIC is configured.'
      ],
      why: 'PendSV\'s low priority guarantees that the context switch waits for all active interrupt handlers to finish. That avoids switching stacks in the middle of an ISR.'
    },
    {
      choices: [
        'The MCU datasheet\'s NVIC priority-width specification.',
        'The FreeRTOS version number.',
        'The number of tasks in the system.',
        'The tick rate divided by 1000.'
      ],
      why: 'configPRIO_BITS must match the number of implemented NVIC priority bits on the specific MCU. Guessing it breaks the syscall priority threshold and causes subtle corruption.'
    }
  ],
  '8.5': [
    {
      choices: [
        'The certification evidence pack and support liability chain.',
        'The lowest purchase price.',
        'The largest feature list.',
        'The fastest benchmark score.'
      ],
      why: 'Commercial kernels sell qualification evidence and a support relationship. If certification is a requirement, that evidence can be worth more than the license cost.'
    },
    {
      choices: ['FreeRTOS or ThreadX', 'AUTOSAR OS with RTA-OS', 'QNX Neutrino', 'A certified avionics kernel'],
      why: 'A small sensor node without certification needs a compact kernel with a familiar toolchain and low overhead. Fully certified automotive or avionics kernels add cost and complexity it does not need.'
    },
    {
      choices: [
        'License + driver integration + certification evidence + maintenance.',
        'License fee only.',
        'Hardware cost only.',
        'Developer salaries only.'
      ],
      why: 'The purchase price is only the start. Porting, driver work, qualification evidence, training and long-term support usually dominate total cost.'
    }
  ]
};
