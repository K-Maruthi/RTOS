// Multiple-choice self-checks for Module 06.
// The first choice is the correct one; the build rotates the order per item.
module.exports = {
  '6.1': [
    {
      choices: [
        'Dynamic memory allocation shall not be used.',
        'All memory must be dynamically allocated.',
        'Only heap_4 may be used.',
        'Every task must have a 1 KB stack.'
      ],
      why: 'MISRA-C:2012 Directive 4.12 discourages dynamic allocation because allocation failure, fragmentation and lifetime are hard to bound in safety-related systems.'
    },
    {
      choices: [
        'Object creation cannot fail at runtime.',
        'It uses less flash than dynamic allocation.',
        'It supports automatic deletion.',
        'It avoids the need for priorities.'
      ],
      why: 'Static objects are reserved at link time, so there is no runtime allocator that can fail. Creation is deterministic and the memory cost is visible in the map file.'
    },
    {
      choices: [
        'Create all objects at startup and never delete them.',
        'Allocate and free on every loop iteration.',
        'Use malloc directly instead of pvPortMalloc.',
        'Disable the idle task.'
      ],
      why: 'Startup-only creation gives deterministic memory without steady-state fragmentation. It is a common compromise when full static creation is impractical.'
    }
  ],
  '6.2': [
    {
      choices: ['heap_1', 'heap_2', 'heap_4', 'heap_5'],
      why: 'heap_1 only allocates and never frees, which exactly matches create-once, never-delete systems. It is the smallest and most deterministic scheme.'
    },
    {
      choices: [
        'Merging adjacent free blocks (coalescing).',
        'Supporting multiple memory regions.',
        'Making allocation O(1).',
        'Removing the need for a heap.'
      ],
      why: 'heap_4 adds coalescing, so neighbouring free blocks merge back into larger blocks. That reduces long-term external fragmentation compared with heap_2.'
    },
    {
      choices: [
        'Supporting multiple non-contiguous memory regions.',
        'Merging adjacent free blocks.',
        'Allowing only one allocation.',
        'Providing a fixed-block pool.'
      ],
      why: 'heap_5 lets the application register several separate memory regions, which is useful when RAM is split across banks or linker sections.'
    }
  ],
  '6.3': [
    {
      choices: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
      why: 'A fixed-block pool keeps a free list. Taking or returning a block is a constant-time list operation, independent of the number of blocks.'
    },
    {
      choices: [
        'Every free block fits every possible request.',
        'The heap is compacted after every free.',
        'Allocation always returns the largest block.',
        'Blocks are allocated from flash.'
      ],
      why: 'Pools serve one fixed block size, so any free block satisfies any request. That removes the size-mismatch cause of external fragmentation.'
    },
    {
      choices: ['Internal fragmentation', 'External fragmentation', 'Coalescing', 'Paging'],
      why: 'The block is allocated and unusable space remains inside it. That is internal fragmentation; external fragmentation is free space that cannot satisfy a request because it is split up.'
    }
  ],
  '6.4': [
    {
      choices: [
        'The minimum free stack ever, in words.',
        'The current free stack, in bytes.',
        'The maximum stack used, in bytes.',
        'The total stack size, in words.'
      ],
      why: 'uxTaskGetStackHighWaterMark reports the smallest amount of free stack observed, measured in words on most ports. A small value means the stack nearly overflowed.'
    },
    {
      choices: [
        'The end-of-stack fill pattern is corrupted before SP crosses the limit.',
        'It reads the SP register more often.',
        'It disables interrupts during the check.',
        'It uses the MPU to trap the write.'
      ],
      why: 'Method 2 checks a canary pattern at the stack end. A write below the current stack pointer can hit the canary before the stack limit check trips, giving earlier warning.'
    },
    {
      choices: [
        'Corruption of adjacent memory, failing later somewhere unrelated.',
        'An immediate reset with a clear stack-overflow code.',
        'The task automatically restarts.',
        'The scheduler lowers the task\'s priority.'
      ],
      why: 'A stack overflow writes past the task\'s stack into neighbouring memory. The visible failure often appears much later in another task or data structure.'
    }
  ],
  '6.5': [
    {
      choices: [
        'External fragmentation; no contiguous 512-byte block exists.',
        'Internal fragmentation; the heap is full.',
        'The heap is read-only.',
        'The block size exceeds the maximum allocation.'
      ],
      why: 'The heap can have plenty of total free bytes but no single free block large enough. That is external fragmentation.'
    },
    {
      choices: [
        'Moving blocks would invalidate existing pointers.',
        'The CPU cannot copy memory.',
        'Compaction would disable interrupts.',
        'The heap is stored in flash.'
      ],
      why: 'C code holds raw pointers to allocated blocks. A compacting heap would move those blocks and leave every existing pointer dangling.'
    },
    {
      choices: [
        'Never allocate/free at steady state; assign memory at init.',
        'Call malloc more often to keep blocks warm.',
        'Use a larger heap than you need.',
        'Free memory in reverse allocation order.'
      ],
      why: 'If the allocation pattern is fixed after initialization, the heap reaches a stable layout and cannot fragment further. A larger heap only postpones the problem.'
    }
  ]
};
