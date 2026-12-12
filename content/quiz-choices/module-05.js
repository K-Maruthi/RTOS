// Multiple-choice self-checks for Module 05.
// The first choice is the correct one; the build rotates the order per item.
module.exports = {
  '5.1': [
    {
      choices: [
        'xPSR, PC, LR, R12 and R0-R3.',
        'R4-R11 and the stack pointer.',
        'All registers including the FPU state.',
        'Only PC and SP.'
      ],
      why: 'The Cortex-M exception-entry sequence pushes the basic frame automatically. R4-R11 are added by software when a full task context switch is required.'
    },
    {
      choices: ['0', '15', '255', 'The highest number'],
      why: 'On Cortex-M, a smaller NVIC priority value means more urgent. Zero is the most urgent programmable priority.'
    },
    {
      choices: [
        'Context switches never interrupt an ISR.',
        'It has the largest stack.',
        'It must preempt every other exception.',
        'It runs before the tick.'
      ],
      why: 'PendSV is set to the lowest priority so it only executes after every other active exception has drained. The switch happens at a clean boundary, not inside an ISR.'
    }
  ],
  '5.2': [
    {
      choices: [
        'Blocking needs task context; an ISR has nothing to suspend.',
        'ISRs are always higher priority than the scheduler.',
        'Queues cannot be used from interrupts.',
        'The kernel disables the queue inside an ISR.'
      ],
      why: 'An ISR cannot be descheduled and resumed later, so it cannot wait. It must use a non-blocking FromISR call to signal a task instead.'
    },
    {
      choices: [
        'Immediate re-entry; the CPU spins in the ISR.',
        'The interrupt is permanently disabled.',
        'The kernel resets the device.',
        'The flag clears automatically on exit.'
      ],
      why: 'The peripheral keeps the interrupt line asserted until the flag is cleared. Returning from the handler immediately re-enters it, starving the rest of the system.'
    },
    {
      choices: ['xTaskNotifyGiveFromISR', 'xQueueReceive with portMAX_DELAY', 'vTaskDelay', 'xSemaphoreTake on a mutex'],
      why: 'xTaskNotifyGiveFromISR is non-blocking and ISR-safe. The other calls may block or assume task context, so they are illegal inside an ISR.'
    }
  ],
  '5.3': [
    {
      choices: [
        'The FromISR call unblocked a task above the interrupted task\'s priority.',
        'Any FromISR call returns pdTRUE.',
        'The ISR itself has the highest priority.',
        'The tick interrupt fired during the ISR.'
      ],
      why: 'The flag is the ISR\'s request for a context switch on exit. It is set only when the woken task should preempt the task that was interrupted.'
    },
    {
      choices: [
        'At ISR exit, through the lowest-priority PendSV exception.',
        'Immediately inside the ISR, before it returns.',
        'At the next tick interrupt.',
        'Only when the idle task runs.'
      ],
      why: 'portYIELD_FROM_ISR pends PendSV. The actual switch happens after the ISR returns and all higher-priority exceptions have drained.'
    },
    {
      choices: ['xEventGroupSetBitsFromISR', 'xQueueSendFromISR', 'xTaskNotifyGiveFromISR', 'portYIELD_FROM_ISR'],
      why: 'xEventGroupSetBitsFromISR defers the work through the timer daemon task because event-group operations need task context. That adds latency and can fail if the daemon queue is full.'
    }
  ],
  '5.4': [
    {
      choices: [
        'Short ISRs mean lower latency for all other interrupts.',
        'Deferred work runs at interrupt priority.',
        'It removes the need for a scheduler.',
        'It guarantees zero jitter.'
      ],
      why: 'The point of deferral is to get out of the interrupt quickly. Shorter ISRs reduce the time other interrupts are held off, improving overall responsiveness.'
    },
    {
      choices: [
        'One of the highest task priorities.',
        'The idle priority.',
        'Exactly the tick priority.',
        'The lowest task priority.'
      ],
      why: 'The handler task does the urgent work that the ISR deferred. If it runs below unrelated application tasks, the response latency grows unpredictably.'
    },
    {
      choices: [
        'It delays every other timer callback and deferred function.',
        'It runs in parallel on another core.',
        'It is preempted by the tick without delay.',
        'It executes inside the original ISR.'
      ],
      why: 'Software timer callbacks and pended functions share the daemon task. A long callback blocks that single context, so every other timer waits behind it.'
    }
  ],
  '5.5': [
    {
      choices: [
        'It must never call any RTOS API.',
        'It may call any FromISR API.',
        'It may call only xQueueSend.',
        'It may call APIs if interrupts are disabled.'
      ],
      why: 'An NVIC priority numerically above configMAX_SYSCALL_INTERRUPT_PRIORITY (more urgent) is outside the range the kernel can mask. Calling an RTOS API there breaks kernel critical sections.'
    },
    {
      choices: ['0x50', '0x05', '0x55', '0xF0'],
      why: 'On a 4-bit-priority part, the implemented bits sit in the upper nibble of the 8-bit priority register. Logical priority 5 becomes 0x50.'
    },
    {
      choices: [
        'Delayed, seemingly random kernel corruption elsewhere.',
        'An immediate compile error.',
        'The ISR runs twice as fast.',
        'The NVIC lowers the priority automatically.'
      ],
      why: 'An API call above the syscall ceiling can corrupt kernel state while a critical section is active. The symptom often appears later and somewhere unrelated, which is why configASSERT matters.'
    }
  ]
};
