// Multiple-choice self-checks for Module 00.
// The first choice is the correct one; the build rotates the order per item.
module.exports = {
  '0.1': [
    {
      choices: [
        'The button poll is delayed by up to 40 ms because the loop shares one timeline.',
        'The button is handled immediately by a hardware interrupt, so response is unchanged.',
        'The button poll runs twice as often to catch up.',
        'The display refresh is skipped while the button is pressed.'
      ],
      why: 'A superloop has one execution timeline. A 40 ms display pass delays every later step, including the button poll, by up to 40 ms; nothing can preempt it based on urgency.'
    },
    {
      choices: ['Filesystem', 'Scheduling', 'Inter-task communication', 'Timing services'],
      why: 'The six kernel services are task management, scheduling, timing, IPC, synchronization and interrupt management. A filesystem is optional middleware built on top of those services.'
    }
  ],
  '0.2': [
    {
      choices: [
        'Antilock braking: hard; smartwatch step counter: soft; live sports stream: firm.',
        'Antilock braking: firm; smartwatch step counter: hard; live sports stream: soft.',
        'Antilock braking: hard; smartwatch step counter: firm; live sports stream: soft.',
        'Antilock braking: soft; smartwatch step counter: firm; live sports stream: hard.'
      ],
      why: 'A missed brake deadline can cause harm (hard), a late step count is still useful (soft), and a late video frame is discarded rather than replayed (firm).'
    },
    {
      choices: [
        'Completion time minus release time.',
        'Deadline minus execution time.',
        'Completion time minus start time.',
        'Release time plus execution time.'
      ],
      why: 'Response time measures the whole delay from release to completion. Start time only tells you when the task first got the CPU, and slack is a different quantity.'
    }
  ],
  '0.3': [
    {
      choices: [
        'Max response, because the worst case defines correctness.',
        'Average response, because it reflects typical behaviour.',
        'Neither; only the median matters.',
        'Average response, provided the maximum stays under 100 ms.'
      ],
      why: 'A control loop must meet every deadline, not most of them. A good average with an occasional late sample is still a broken loop.'
    },
    {
      choices: [
        'Interrupt interference, cache effects and bus/DMA contention.',
        'Tick rate, task priority and stack size.',
        'Source file size, compiler version and linker script.',
        'Mutex ownership, queue length and semaphore count.'
      ],
      why: 'Jitter comes from timing variation around releases and completions. Interrupts, caches and shared buses all change how long a path takes even when the source code is identical.'
    }
  ],
  '0.4': [
    {
      choices: [
        'Fairness-oriented scheduling and non-preemptible kernel paths leave no bounded worst case.',
        'Linux cannot use more than one CPU core at a time.',
        'The CPU clock is always too slow for real-time work.',
        'Linux permanently disables interrupts after boot.'
      ],
      why: 'A fast average does not imply a bounded worst case. Fair scheduling, long kernel critical sections and cache/TLB effects can delay a task unpredictably.'
    }
  ],
  '0.5': [
    {
      choices: [
        'R0-R3, R12, LR, PC and xPSR.',
        'R4-R11 and the stack pointer only.',
        'All 16 general-purpose registers.',
        'Only the program counter and xPSR.'
      ],
      why: 'Cortex-M hardware pushes the eight-word "basic frame". Software must save the rest, including R4-R11, when a full context switch is needed.'
    },
    {
      choices: ['SysTick', 'Reset_Handler', 'NMI', 'SVC'],
      why: 'Vector table entry 15 is exception number 15: SysTick. Entry 1 is Reset_Handler; entries 2 and 11 are NMI and SVC.'
    }
  ],
  '0.6': [
    {
      choices: [
        'DO-178C to avionics; ISO 26262 to automotive; IEC 62304 to medical.',
        'DO-178C to automotive; ISO 26262 to medical; IEC 62304 to avionics.',
        'DO-178C to medical; ISO 26262 to avionics; IEC 62304 to automotive.',
        'All three apply only to industrial automation.'
      ],
      why: 'Each standard names its domain: DO-178C is the avionics software standard, ISO 26262 covers automotive functional safety, and IEC 62304 covers medical device software.'
    }
  ]
};
