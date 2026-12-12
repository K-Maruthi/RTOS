(() => {
  'use strict';

  const root = document.getElementById('ipc-decision-flow');
  if (!root) return;

  const questionEl = document.getElementById('ipc-flow-question');
  const optionsEl = document.getElementById('ipc-flow-options');
  const resultEl = document.getElementById('ipc-flow-result');
  const historyEl = document.getElementById('ipc-flow-history');

  const FLOW = {
    start: {
      q: 'What are you moving?',
      options: [
        ['Data with boundaries (structs, messages)', 'data'],
        ['Just a signal ("X happened")', 'signal'],
        ['Protecting shared state', 'protect']
      ]
    },
    data: {
      q: 'How many senders and receivers?',
      options: [
        ['Multiple senders or receivers', 'queue'],
        ['One writer + one reader', 'oneToOne']
      ]
    },
    oneToOne: {
      q: 'What shape is the data?',
      options: [
        ['Discrete messages', 'msgbuf'],
        ['Byte stream', 'streambuf']
      ]
    },
    signal: {
      q: 'Who needs the signal, and what does it mean?',
      options: [
        ['One known task', 'notify'],
        ['Classic event, anyone can give', 'binary'],
        ['Counting occurrences', 'counting'],
        ['A combination of conditions', 'eventgroup']
      ]
    },
    protect: {
      q: 'Is it shared data or a shared peripheral?',
      options: [['Either - I just need exclusive access', 'mutex']]
    },
    queue: {
      result: 'Queue',
      why: 'Data with boundaries and multiple senders or receivers: a queue copies fixed-size items by value and wakes waiters in priority order.',
      api: 'xQueueCreate · xQueueSend · xQueueReceive'
    },
    msgbuf: {
      result: 'Message buffer',
      why: 'One writer, one reader, discrete messages: a message buffer preserves boundaries with a length header and is leaner than a queue.',
      api: 'xMessageBufferCreate · xMessageBufferSend · xMessageBufferReceive'
    },
    streambuf: {
      result: 'Stream buffer',
      why: 'One writer, one reader, a raw byte stream: a stream buffer moves bytes with minimal overhead and ISR-safe sends.',
      api: 'xStreamBufferCreate · xStreamBufferSend · xStreamBufferReceive'
    },
    notify: {
      result: 'Task notification',
      why: 'A signal to one known task: the notification lives in the TCB - fastest and zero extra RAM. One receiver, one slot.',
      api: 'xTaskNotifyGive · ulTaskNotifyTake'
    },
    binary: {
      result: 'Binary semaphore',
      why: 'A classic event any task or ISR can give: no ownership, no inheritance, ISR-safe give.',
      api: 'xSemaphoreCreateBinary · xSemaphoreGive · xSemaphoreTake'
    },
    counting: {
      result: 'Counting semaphore',
      why: 'Counting occurrences or resources: the value tracks how many events are pending.',
      api: 'xSemaphoreCreateCounting · uxSemaphoreGetCount'
    },
    eventgroup: {
      result: 'Event group',
      why: 'Waiting on a combination of conditions: block until ANY or ALL of a set of bits are set.',
      api: 'xEventGroupSetBits · xEventGroupWaitBits'
    },
    mutex: {
      result: 'Mutex',
      why: 'Protecting shared state: ownership plus priority inheritance. Never use a plain semaphore here.',
      api: 'xSemaphoreCreateMutex · xSemaphoreTake · xSemaphoreGive'
    }
  };

  const history = [];
  let current = 'start';

  function render() {
    historyEl.innerHTML = history.length
      ? history.map((label) => `<span class="rounded-sm border border-light-outline-variant bg-light-surface-container px-1.5 py-0.5">${label}</span>`).join('<span class="text-light-outline-variant">/</span>')
      : '<span class="text-light-on-surface-variant">start</span>';

    const node = FLOW[current];

    if (node.result) {
      questionEl.textContent = 'Recommendation';
      optionsEl.innerHTML = '';
      resultEl.className = 'flex flex-col gap-gutter-xs rounded-sm border border-light-primary bg-light-surface-container-low p-gutter-md';
      resultEl.innerHTML = `<span class="font-mono text-label-sm font-bold text-light-primary">${node.result}</span>
        <p class="font-body text-body-md text-light-on-surface-variant">${node.why}</p>
        <span class="font-mono text-label-sm text-light-on-surface">API: ${node.api}</span>`;
      return;
    }

    resultEl.className = 'hidden';
    questionEl.textContent = node.q;
    optionsEl.innerHTML = node.options
      .map(([label, next]) => `<button type="button" data-next="${next}" data-label="${label}" class="rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-gutter-xs text-left font-body text-body-md text-light-on-surface transition-colors duration-state-change hover:border-light-primary">${label}</button>`)
      .join('');

    optionsEl.querySelectorAll('button').forEach((button) => {
      button.addEventListener('click', () => {
        history.push(button.dataset.label);
        current = button.dataset.next;
        render();
      });
    });
  }

  document.getElementById('ipc-flow-reset').addEventListener('click', () => {
    history.length = 0;
    current = 'start';
    render();
  });

  render();
})();
