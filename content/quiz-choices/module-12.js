// Multiple-choice self-checks for Module 12.
// The first choice is the correct one; the build rotates the order per item.
module.exports = {
  '12.1': [
    {
      choices: [
        'The initial main stack pointer and the Reset_Handler address.',
        'The initial program counter and the vector table base.',
        'The xPSR and the control register.',
        'The stack limit and the current MSP.'
      ],
      why: 'The Cortex-M reset sequence reads entry 0 as the initial MSP and entry 1 as the reset vector. It loads both before executing Reset_Handler.'
    },
    {
      choices: [
        'It switches to the first task and the scheduler owns the CPU; returning means idle or timer creation failed.',
        'It must return to main to free the startup stack.',
        'The tick interrupt restarts main.',
        'FreeRTOS requires a return to configure priorities.'
      ],
      why: 'A successful vTaskStartScheduler starts the first task and never returns. A return means the idle or timer task could not be created, usually because the heap ran out.'
    },
    {
      choices: [
        'The tick and scheduler are not running yet.',
        'Delays are only allowed inside ISRs.',
        'The idle task has not been created.',
        'vTaskDelay requires a mutex.'
      ],
      why: 'vTaskDelay blocks on the tick and needs a running scheduler. Before vTaskStartScheduler there is no tick to wake the task, so the call is invalid.'
    }
  ],
  '12.2': [
    {
      choices: [
        'Tell the core where the active vector table starts, enabling relocation.',
        'Set the vector table\'s priority.',
        'Enable the FPU.',
        'Clear all pending interrupts.'
      ],
      why: 'VTOR holds the base address the core uses for exception vectors. Writing it lets a bootloader or application relocate the active table.'
    },
    {
      choices: [
        'Macro mapping in FreeRTOSConfig.h.',
        'Editing the CMSIS startup file directly.',
        'Using a linker script.',
        'Calling NVIC_SetVector at runtime for every IRQ.'
      ],
      why: 'FreeRTOSConfig.h can map its handler names onto the CMSIS vector names with macros. That avoids duplicate symbols and keeps the vendor startup file intact.'
    },
    {
      choices: [
        'Interrupts still use the bootloader table and may vector to the wrong handler.',
        'The application runs without interrupts.',
        'The core resets automatically.',
        'VTOR is set by hardware on jump.'
      ],
      why: 'VTOR is not updated by a normal branch. If the application does not set it, exceptions still fetch vectors from the bootloader\'s table and can land on the wrong handler.'
    }
  ],
  '12.3': [
    {
      choices: [
        'After the master initialises shared kernel state and publishes a barrier.',
        'Before the master configures the clock.',
        'At the same instant as the master.',
        'Only after the first task blocks.'
      ],
      why: 'The secondary core must not touch shared kernel data before the master has initialized it. A barrier or release protocol establishes that ordering.'
    },
    {
      choices: [
        'VTOR, MSP, FPU/cache/MPU configuration.',
        'The global tick count.',
        'The shared ready list.',
        'The heap allocator.'
      ],
      why: 'Each core has its own exception state, stack pointer and optional hardware configuration. Shared kernel data is initialized once, but per-core state must be set on each core.'
    },
    {
      choices: [
        'Each core runs its own kernel and ready list, cooperating through shared memory/IPIs.',
        'All cores share one ready list.',
        'AMP requires identical cores.',
        'AMP has no inter-core communication.'
      ],
      why: 'Asymmetric multiprocessing gives each core an independent OS image and scheduler. Cores communicate explicitly through shared memory and inter-processor interrupts.'
    }
  ],
  '12.4': [
    {
      choices: [
        'Cannot exist at runtime; there is no runtime task-creation API.',
        'Can be created with xTaskCreate.',
        'Is created automatically at startup.',
        'Runs in the idle loop.'
      ],
      why: 'AUTOSAR OS is statically configured. Every task and ISR is declared in the configuration, and the generated OS has no API to create tasks at runtime.'
    },
    {
      choices: ['SC2', 'SC1', 'SC3', 'SC4'],
      why: 'AUTOSAR scalability classes add features in order. SC2 adds timing protection to the SC1 base; memory protection and multi-core support come with later classes.'
    },
    {
      choices: [
        'A commercially supported, certified AUTOSAR OS with qualified MCU/compiler ports.',
        'A free RTOS for Arduino.',
        'A Linux scheduling policy.',
        'A hardware timer peripheral.'
      ],
      why: 'RTA-OS is a commercial AUTOSAR OS from ETAS with certification evidence and qualified ports. It is not a hobby kernel or a hardware component.'
    }
  ],
  '12.5': [
    {
      choices: [
        'An alarm attached to a counter.',
        'A task notification.',
        'A binary semaphore.',
        'A message queue.'
      ],
      why: 'AUTOSAR alarms attach to counters and fire actions at a tick value. That is how the configuration schedules periodic activations without runtime timing code.'
    },
    {
      choices: [
        'Fast handlers that must not call OS APIs.',
        'Handlers that may call any OS API.',
        'Tasks with the highest priority.',
        'Interrupts that are always disabled.'
      ],
      why: 'Category 1 ISRs run outside the OS and must be short and OS-free. Category 2 ISRs are allowed to call a restricted set of OS services.'
    },
    {
      choices: [
        'Correct transformation of a valid configuration, not that the configuration is functionally correct.',
        'That the configuration meets all safety goals.',
        'That the application has no bugs.',
        'That the target hardware is certified.'
      ],
      why: 'A qualified generator guarantees that the generated code faithfully represents its input. It cannot know whether the timing, priorities and resource assignments are right for the system.'
    }
  ],
  '12.6': [
    {
      choices: [
        'The inter-arrival time budget.',
        'The execution-time budget.',
        'The stack budget.',
        'The memory budget.'
      ],
      why: 'Timing protection tracks both execution time and activation rate. The inter-arrival budget catches a task or alarm that fires more often than configured.'
    },
    {
      choices: [
        'Let an unprivileged OS-Application request validated privileged work through the OS.',
        'Run any code with full privileges.',
        'Disable the MPU.',
        'Replace the OS scheduler.'
      ],
      why: 'A trusted function is a controlled privileged entry point. The OS validates the caller and parameters before performing the privileged operation on its behalf.'
    },
    {
      choices: [
        'Short, non-blocking and tested on target.',
        'Long enough to log the whole system state.',
        'Blocking until the debugger attaches.',
        'Calling every OS API to diagnose.'
      ],
      why: 'The ProtectionHook runs in a degraded, already-failing system. It must be minimal and deterministic, with no blocking or risky calls, and must be verified on the target.'
    }
  ],
  '12.7': [
    {
      choices: [
        'A specific core/compiler combination and version, with a documented safety argument.',
        'Any compiler and any core.',
        'Only the application code.',
        'The hardware schematic.'
      ],
      why: 'Qualification is tied to the exact toolchain, core and options used to build the evidence. A different compiler or optimization level is a different configuration.'
    },
    {
      choices: [
        'Invalidates the qualification evidence and requires re-validation.',
        'Has no effect on certification.',
        'Improves the qualification automatically.',
        'Only affects code size.'
      ],
      why: 'Optimization changes the generated machine code and timing. That invalidates the tested binary and requires the impact on the safety evidence to be re-assessed.'
    },
    {
      choices: [
        'The linker/scatter file and startup code, verified against core requirements.',
        'FreeRTOSConfig.h only.',
        'The application\'s main.c.',
        'The debugger configuration.'
      ],
      why: 'The table address and alignment are physical layout properties. They belong in the linker/scatter file and startup code, where they can be checked against the core\'s alignment rules.'
    }
  ],
  '12.8': [
    {
      choices: [
        'The kernel component was developed to ASIL D, not that your ECU meets its safety goals.',
        'Your ECU is certified to ASIL D.',
        'Your application has no bugs.',
        'The system needs no further verification.'
      ],
      why: 'A component certificate covers the kernel\'s development process and evidence. The ECU integrator must still show that the complete system meets its own safety goals.'
    },
    {
      choices: [
        'Schedule management and exclusive-area coordination built on OS mechanisms.',
        'Memory protection and MPU setup.',
        'CAN message filtering.',
        'Compiler optimization.'
      ],
      why: 'The AUTOSAR SchM coordinates runnables and exclusive areas on top of OS tasks and ISRs. It does not provide memory protection or communication hardware.'
    },
    {
      choices: [
        'Shared caches, buses and memory make WCET depend on other cores, so bounds must be measured.',
        'Each core runs independently with no shared resources.',
        'WCET is always lower on multicore.',
        'Interference only affects interrupts.'
      ],
      why: 'Cores contend for shared caches, buses and memory controllers. A task\'s execution time can grow because of work on another core, so single-core WCET numbers are not enough.'
    }
  ]
};
