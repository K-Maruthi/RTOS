// Multiple-choice self-checks for Module 02.
// The first choice is the correct one; the build rotates the order per item.
module.exports = {
  '2.1': [
    {
      choices: [
        'The longest run-without-yield of any task that can hold the CPU.',
        'The shortest period in the task set.',
        'The highest priority in the task set.',
        'The tick period.'
      ],
      why: 'Without preemption, the top-priority task must wait for whoever currently owns the CPU to yield. The worst case is therefore the longest non-yielding stretch among all tasks that can run before it.'
    }
  ],
  '2.2': [
    {
      choices: [
        'The lowest-priority tasks, under the usual fixed-priority model.',
        'The highest-priority task, because it runs most often.',
        'All tasks equally, because overload is shared.',
        'Whichever task has the shortest period.'
      ],
      why: 'In the simple FPS model, higher-priority ready work always wins, so sustained overload consumes the CPU from the bottom of the priority order upward. This is a model, not a blanket guarantee: blocking, wrong WCET estimates, bursts and poor priority assignment can still make a high-priority task miss.'
    }
  ],
  '2.3': [
    {
      choices: [
        'U = 0.833, above the 0.780 bound, so the test is inconclusive; run RTA.',
        'U = 0.833, above the 0.780 bound, so the set is unschedulable.',
        'U = 0.500, below the bound, so the set is schedulable.',
        'U = 1.083, above 1.0, so the set is unschedulable.'
      ],
      why: 'U = 1/4 + 2/6 + 3/12 = 0.25 + 0.333 + 0.25 = 0.833. The Liu and Layland bound for three tasks is 0.780, so utilization alone cannot prove the set schedulable or unschedulable; the exact response-time test decides.'
    }
  ],
  '2.4': [
    {
      choices: ['U <= 1', 'U <= n(2^(1/n) - 1)', 'U < 0.693', 'U <= 1/n'],
      why: 'For periodic, independent tasks with deadline equal to period and preemption allowed, EDF is optimal and schedulable exactly when total utilization does not exceed 100%.'
    },
    {
      choices: [
        'FPS, because misses follow priority order.',
        'EDF, because it always drops the longest task first.',
        'Both behave identically under overload.',
        'Neither; both stop scheduling entirely.'
      ],
      why: 'Under overload, FPS tends to starve the lowest-priority tasks first, so the failure is at least ordered. EDF can miss any task as deadlines bunch up, which is less predictable for safety planning.'
    }
  ],
  '2.5': [
    {
      choices: ['3 ms', '2 ms', '4 ms', '5 ms'],
      why: 'Start with R0 = C_B = 2. The higher-priority A releases once in a 2 ms window, so R1 = 2 + ceil(2/4) * 1 = 3. Repeating gives ceil(3/4) = 1 again, so R = 3 ms, which is below B\'s 10 ms deadline.'
    }
  ],
  '2.6': [
    {
      choices: [
        'Sporadic has a minimum inter-arrival bound; aperiodic has none.',
        'Sporadic has no bound; aperiodic has a fixed period.',
        'They are identical in real-time analysis.',
        'Sporadic tasks only run in interrupts.'
      ],
      why: 'A sporadic task can arrive at any time but not more often than its minimum inter-arrival time, which makes it analyzable. Aperiodic work has no such guarantee.'
    },
    {
      choices: ['20%', '2%', '10%', '80%'],
      why: 'Server bandwidth is budget divided by period: 2 ms / 10 ms = 0.20, or 20% of the CPU.'
    }
  ]
};
