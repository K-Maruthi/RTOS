// Multiple-choice self-checks for Module 11.
// The first choice is the correct one; the build rotates the order per item.
module.exports = {
  '11.1': [
    {
      choices: [
        'It prevents compiler caching but not CPU reordering or multicore invisibility.',
        'It disables all compiler optimizations.',
        'It is slower than a mutex.',
        'It cannot be used with interrupts.'
      ],
      why: 'volatile tells the compiler to reload the variable, but it does not emit memory barriers or make accesses atomic. CPU and compiler reordering can still break the protocol.'
    },
    {
      choices: [
        'head == tail must mean empty, so full is declared one slot early.',
        'The hardware requires an odd number of slots.',
        'One slot stores the mutex.',
        'It reserves space for the producer\'s stack.'
      ],
      why: 'With a plain head/tail ring, equal indices are ambiguous between empty and full. Leaving one slot unused makes equal indices unambiguously mean empty.'
    },
    {
      choices: [
        'Tagged pointers: a version counter bundled into the CAS.',
        'A larger ring buffer.',
        'Disabling interrupts.',
        'Using volatile.'
      ],
      why: 'ABA happens when a value changes away and back between a read and a CAS. A tag that increments on every update makes the old and new states distinguishable.'
    }
  ],
  '11.2': [
    {
      choices: [
        'Masks interrupts on core 0 only; the other core still runs.',
        'Masks interrupts on every core.',
        'Stops the other core\'s clock.',
        'Takes a global mutex.'
      ],
      why: 'A local critical section protects against interrupts on the current core. Another core can still read or write the same memory, so cross-core data needs a shared-memory protocol or lock.'
    },
    {
      choices: [
        'False sharing: both variables share one cache line.',
        'True sharing: both variables are the same.',
        'The variables are in flash.',
        'The compiler serialized the writes.'
      ],
      why: 'Independent variables on the same cache line cause the cores to fight over ownership of that line. Padding each variable to its own line removes the false sharing.'
    },
    {
      choices: [
        'AMP: separate kernels per core.',
        'SMP with a shared ready list.',
        'A single kernel with time slicing.',
        'A larger cache.'
      ],
      why: 'Certified and uncertified components need architectural isolation, not just priority separation. AMP gives each core its own kernel and memory domain.'
    }
  ],
  '11.3': [
    {
      choices: [
        'Start at an 8 KB-aligned address.',
        'Start at any 4-byte-aligned address.',
        'Start at a 1 KB-aligned address.',
        'Start at the top of RAM.'
      ],
      why: 'MPU region alignment equals the region size. An 8 KB region must start on an 8 KB boundary, or the hardware cannot represent it.'
    },
    {
      choices: [
        'An SVC trap escalates privilege for the kernel call, then drops it.',
        'The task directly writes the queue\'s memory.',
        'The MPU temporarily disables protection.',
        'The call is silently ignored.'
      ],
      why: 'An unprivileged task cannot touch kernel data. The SVC exception switches to privileged mode, the kernel performs the operation, and execution returns to unprivileged mode.'
    },
    {
      choices: [
        'Virtual address translation and demand paging.',
        'Read-only regions.',
        'Execute-never regions.',
        'Privilege levels.'
      ],
      why: 'An MPU checks physical addresses against region attributes. It has no page tables, TLB or translation mechanism, so it cannot remap virtual addresses or page memory on demand.'
    }
  ],
  '11.4': [
    {
      choices: [
        'Cheap evidence normally; pessimistic evidence only when the optimistic model fails.',
        'One for each CPU core.',
        'One for interrupts and one for tasks.',
        'One measured and one guessed.'
      ],
      why: 'Mixed-criticality analysis starts with an optimistic WCET and switches to a conservative one only if a high-integrity task overruns. That avoids paying worst-case cost all the time.'
    },
    {
      choices: [
        'Any HI-criticality task exceeding its C(LO).',
        'Any LO task completing early.',
        'The tick counter overflowing.',
        'A watchdog reset.'
      ],
      why: 'A HI task overrunning its optimistic budget is evidence that the system is in a worse-than-assumed mode. The system then switches to the conservative budgets.'
    },
    {
      choices: [
        'Degraded, suspended or dropped to guarantee HI tasks under C(HI).',
        'Raised to HI priority.',
        'Given more CPU time.',
        'Converted to interrupts.'
      ],
      why: 'HI mode reserves CPU for the certified tasks using their conservative WCETs. LO work is reduced or stopped so the HI guarantees still hold.'
    }
  ],
  '11.5': [
    {
      choices: ['25% of CPU', '3% of CPU', '12% of CPU', '75% of CPU'],
      why: 'Server bandwidth is Qs/Ts = 3 ms / 12 ms = 0.25, or 25% of the CPU.'
    },
    {
      choices: [
        'Deadline postponed by Ts and budget refilled, capping its share.',
        'The task is deleted permanently.',
        'The server borrows another task\'s budget.',
        'The CPU frequency increases.'
      ],
      why: 'A constant-bandwidth server caps the task\'s long-run share. When the budget runs out, the deadline moves forward and the budget refills, so the task cannot monopolize the CPU.'
    },
    {
      choices: [
        'One task\'s overrun cannot consume another task\'s guaranteed share.',
        'Tasks cannot read each other\'s memory.',
        'Each task gets its own core.',
        'Interrupts are disabled during a task.'
      ],
      why: 'Temporal isolation is about time, not memory. A server or reservation prevents one task from taking CPU that another task has been guaranteed.'
    }
  ],
  '11.6': [
    {
      choices: [
        'The lowest ID, non-destructively, in bounded time.',
        'The highest ID, with retries.',
        'The first message to finish transmitting.',
        'A random message.'
      ],
      why: 'CAN arbitration is bitwise: dominant bits win, and lower identifiers have more dominant leading bits. The winner continues without corruption, and the worst-case arbitration time is bounded.'
    },
    {
      choices: [
        'Gate Control Lists granting traffic classes exclusive, synchronized windows.',
        'Priority queues only.',
        'A larger frame size.',
        'Best-effort congestion control.'
      ],
      why: '802.1Qbv schedules transmission windows for traffic classes using synchronized clocks. Time-sensitive traffic gets exclusive windows instead of competing with best-effort frames.'
    },
    {
      choices: [
        'The sum of worst-case latencies of every stage, including queues.',
        'The latency of the slowest single stage.',
        'The average of all stage latencies.',
        'The fastest stage\'s latency.'
      ],
      why: 'End-to-end latency accumulates through every processing, queueing and transmission stage. The bound must add the worst case of each stage, including worst-case queue wait.'
    }
  ],
  '11.7': [
    {
      choices: [
        'Immutable ROM code plus the vendor key hash fused in OTP.',
        'A password stored in flash.',
        'The application\'s debug port.',
        'A random number generated at boot.'
      ],
      why: 'The root of trust must be immutable and impossible to replace in the field. Boot ROM and a fused key hash anchor verification of everything loaded later.'
    },
    {
      choices: [
        'NSC veneers: designated entries beginning with the SG instruction.',
        'A direct branch into Secure flash.',
        'An interrupt priority change.',
        'A shared global variable.'
      ],
      why: 'Non-Secure code cannot branch directly into Secure code. Non-Secure Callable veneers are the controlled entry points that switch state and validate the call.'
    },
    {
      choices: [
        'A monotonic version counter in fuses/secure storage, checked at boot.',
        'A digital signature on the firmware.',
        'A checksum of the bootloader.',
        'A random boot nonce.'
      ],
      why: 'A signature proves authenticity, not freshness; an old signed image would still verify. A monotonic counter lets the bootloader reject versions older than the last accepted one.'
    }
  ],
  '11.8': [
    {
      choices: [
        'Cuts dynamic power ~8x but doubles execution time, roughly ~4x energy saving before leakage.',
        'Halves power and halves execution time.',
        'Cuts energy by 50% with no time change.',
        'Has no effect on energy.'
      ],
      why: 'Dynamic power scales roughly with frequency times voltage squared. Halving frequency usually lets voltage drop too, so power falls sharply, but the same work takes twice as long; the net is often about a 4x energy reduction before leakage.'
    },
    {
      choices: [
        'Leakage is high relative to dynamic power and sleep states are deep.',
        'Leakage is zero and sleep is shallow.',
        'The CPU has no DVFS support.',
        'The workload is entirely interrupt-driven.'
      ],
      why: 'Race-to-halt finishes work quickly and enters a deep sleep state. It wins when leakage would otherwise burn power during a long slow run and sleep saves most of the idle energy.'
    },
    {
      choices: [
        'Keep the task set schedulable with margin and respect transition costs.',
        'Always run at the lowest frequency.',
        'Ignore deadlines to save power.',
        'Change frequency only inside ISRs.'
      ],
      why: 'A DVFS governor must preserve timing guarantees while saving energy. It has to account for frequency-transition latency and voltage/frequency constraints, not just minimize clock speed.'
    }
  ]
};
