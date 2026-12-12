    // 3. Queue & Message Buffer Visualizer
    let ipcMode = 'queue';
    let qSlots = [null, null, null, null, null];
    let qHead = 0;
    let qTail = 0;
    let qCount = 0;
    let qSeq = 1;
    let msgFrames = [];
    let msgBytesUsed = 0;
    const msgMaxBytes = 64;
    let ipcLastLog = '';

    function setIpcMode(mode) {
      ipcMode = mode;
      ['queue', 'msgbuf'].forEach(m => {
        const btn = document.getElementById(`ipc-tab-${m}`);
        if (m === mode) {
          btn.setAttribute('aria-selected', 'true');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change';
        } else {
          btn.setAttribute('aria-selected', 'false');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
        }
      });
      resetIpc();
    }

    function resetIpc() {
      if (ipcMode === 'queue') {
        qSlots = ['IMU_01', 'IMU_02', null, null, null];
        qHead = 0;
        qTail = 2;
        qCount = 2;
        qSeq = 3;
        ipcLastLog = 'xQueueCreate(5, 16) -> 2 sensor frames queued.';
      } else {
        msgFrames = [
          { label: 'CAN_ID', len: 8 },
          { label: 'TELEM_PKT', len: 16 }
        ];
        msgBytesUsed = (4 + 8) + (4 + 16);
        ipcLastLog = 'xMessageBufferCreate(64) -> 32B used (incl. 4B headers).';
      }
      renderIpc();
    }

    function ipcSendQueue(toFront) {
      if (qCount >= 5) {
        ipcLastLog = 'xQueueSend() -> errQUEUE_FULL (5/5 slots occupied).';
        renderIpc();
        return;
      }
      const label = toFront ? `URG_${String(qSeq++).padStart(2, '0')}` : `IMU_${String(qSeq++).padStart(2, '0')}`;
      if (toFront) {
        qHead = (qHead - 1 + 5) % 5;
        qSlots[qHead] = label;
        ipcLastLog = `xQueueSendToFront("${label}") -> inserted at Slot ${qHead}.`;
      } else {
        qSlots[qTail] = label;
        ipcLastLog = `xQueueSendToBack("${label}") -> copied 16B to Slot ${qTail}.`;
        qTail = (qTail + 1) % 5;
      }
      qCount++;
      renderIpc();
    }

    function ipcReceiveQueue() {
      if (qCount === 0) {
        ipcLastLog = 'xQueueReceive() -> errQUEUE_EMPTY (task blocks).';
        renderIpc();
        return;
      }
      const item = qSlots[qHead];
      qSlots[qHead] = null;
      ipcLastLog = `xQueueReceive() -> popped "${item}" from Slot ${qHead}.`;
      qHead = (qHead + 1) % 5;
      qCount--;
      renderIpc();
    }

    function ipcSendMsg(payloadLen) {
      const total = 4 + payloadLen;
      if (msgBytesUsed + total > msgMaxBytes) {
        ipcLastLog = `xMessageBufferSend(${payloadLen}B) -> failed (needs ${total}B, ${msgMaxBytes - msgBytesUsed}B free).`;
        renderIpc();
        return;
      }
      msgFrames.push({ label: payloadLen === 8 ? 'CMD_8B' : 'PKT_16B', len: payloadLen });
      msgBytesUsed += total;
      ipcLastLog = `xMessageBufferSend(${payloadLen}B) -> wrote [4B len=${payloadLen} + ${payloadLen}B payload].`;
      renderIpc();
    }

    function ipcReceiveMsg() {
      if (msgFrames.length === 0) {
        ipcLastLog = 'xMessageBufferReceive() -> 0 bytes (task blocks).';
        renderIpc();
        return;
      }
      const f = msgFrames.shift();
      msgBytesUsed -= (4 + f.len);
      ipcLastLog = `xMessageBufferReceive() -> read ${f.len}B atomic frame ("${f.label}").`;
      renderIpc();
    }

    function renderIpc() {
      const badge = document.getElementById('ipc-badge');
      const title = document.getElementById('ipc-title');
      const usage = document.getElementById('ipc-usage-badge');
      const view = document.getElementById('ipc-buffer-view');
      const ctrls = document.getElementById('ipc-controls');
      const note = document.getElementById('ipc-note');
      const copyBadge = document.getElementById('ipc-copy-badge');
      const ptrs = document.getElementById('ipc-pointers');
      const conc = document.getElementById('ipc-concurrency');

      if (ipcMode === 'queue') {
        badge.textContent = 'xQueue';
        title.textContent = 'Circular Slot Ring Buffer (5 × 16B)';
        usage.textContent = `${qCount} / 5 items`;
        copyBadge.textContent = 'Copy-by-value (16B)';
        conc.textContent = 'Multi-producer / Multi-consumer';
        note.textContent = 'xQueue copies fixed-size items by value into the ring buffer, so the sender can immediately reuse its local stack buffer.';

        view.innerHTML = `
          <div class="grid grid-cols-5 gap-gutter-xs">
            ${qSlots.map((val, idx) => {
              const isR = idx === qHead && qCount > 0;
              const isW = idx === qTail && qCount < 5;
              return `
                <div class="p-gutter-sm rounded-sm border flex flex-col items-center justify-between gap-gutter-xs min-h-[76px] ${val ? 'bg-light-primary text-light-on-primary border-light-primary' : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant'}">
                  <span class="font-mono text-label-sm">Slot ${idx}</span>
                  <span class="font-mono text-label-sm font-bold">${val || 'EMPTY'}</span>
                  <span class="font-mono text-label-sm">${isR && isW ? 'R / W' : isR ? 'READ' : isW ? 'WRITE' : '·'}</span>
                </div>
              `;
            }).join('')}
          </div>
        `;

        ctrls.innerHTML = `
          <button type="button" onclick="ipcSendQueue(false)" class="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change">SendToBack()</button>
          <button type="button" onclick="ipcSendQueue(true)" class="px-gutter-sm py-gutter-xs rounded bg-light-secondary text-light-on-secondary font-mono text-label-sm hover:opacity-90 transition-colors duration-state-change">SendToFront()</button>
          <button type="button" onclick="ipcReceiveQueue()" class="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Receive()</button>
          <button type="button" onclick="resetIpc()" class="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-mono text-label-sm hover:text-light-on-surface">Reset</button>
        `;

        ptrs.innerHTML = `
          <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
            <span class="font-mono text-label-sm text-light-on-surface-variant">pcReadFrom</span>
            <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">Slot ${qHead} (+${qHead * 16}B)</span>
          </div>
          <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
            <span class="font-mono text-label-sm text-light-on-surface-variant">pcWriteTo</span>
            <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">Slot ${qTail} (+${qTail * 16}B)</span>
          </div>
        `;
      } else {
        badge.textContent = 'xMessageBuffer';
        title.textContent = 'Variable-Length Stream Buffer (64B)';
        usage.textContent = `${msgBytesUsed} / ${msgMaxBytes} B`;
        copyBadge.textContent = '4B length-prefixed';
        conc.textContent = 'Lock-free SPSC (Single Producer/Consumer)';
        note.textContent = 'Each message is preceded by a 4-byte length header so variable-size packets are read atomically without wasting fixed-slot RAM.';

        const freeBytes = msgMaxBytes - msgBytesUsed;
        view.innerHTML = `
          <div class="h-12 w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-1 flex items-center gap-0.5 overflow-hidden">
            ${msgFrames.map(f => {
              const hdrPct = (4 / msgMaxBytes) * 100;
              const payPct = (f.len / msgMaxBytes) * 100;
              return `
                <div class="h-full rounded-sm bg-light-secondary text-light-on-secondary font-mono text-label-sm flex items-center justify-center overflow-hidden" style="width:${hdrPct}%" title="4B Length Header">L</div>
                <div class="h-full rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm flex items-center justify-center overflow-hidden" style="width:${payPct}%"><span class="truncate px-1">${f.label} (${f.len}B)</span></div>
              `;
            }).join('')}
            ${freeBytes > 0 ? `<div class="h-full flex-1 rounded-sm bg-light-surface-container-low text-light-on-surface-variant font-mono text-label-sm flex items-center justify-center"><span>${freeBytes}B free</span></div>` : ''}
          </div>
        `;

        ctrls.innerHTML = `
          <button type="button" onclick="ipcSendMsg(8)" class="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change">Send 8B Frame</button>
          <button type="button" onclick="ipcSendMsg(16)" class="px-gutter-sm py-gutter-xs rounded bg-light-secondary text-light-on-secondary font-mono text-label-sm hover:opacity-90 transition-colors duration-state-change">Send 16B Frame</button>
          <button type="button" onclick="ipcReceiveMsg()" class="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change">Receive Frame</button>
          <button type="button" onclick="resetIpc()" class="px-gutter-sm py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-mono text-label-sm hover:text-light-on-surface">Reset</button>
        `;

        ptrs.innerHTML = `
          <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
            <span class="font-mono text-label-sm text-light-on-surface-variant">Frames Queued</span>
            <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">${msgFrames.length} packets</span>
          </div>
          <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
            <span class="font-mono text-label-sm text-light-on-surface-variant">xSpaceAvailable</span>
            <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">${freeBytes} bytes</span>
          </div>
        `;
      }

      document.getElementById('ipc-log').textContent = ipcLastLog;
    }
    setIpcMode('queue');

    // 2. Event Flags Playground
    let eventBits = [true, false, true, false, false, false, false, false];
    let eventMask = [true, false, true, false, false, false, false, false];
    let eventWaitMode = 'all';
    let eventLog = 'xEventGroupCreate() -> 8-bit group. Bits 0 and 2 set; Task_Logger waits on bits 0 and 2 (ALL).';

    const eventHex = (bits) => '0x' + bits.reduce((acc, on, i) => (on ? acc | (1 << i) : acc), 0).toString(16).toUpperCase().padStart(2, '0');

    function toggleEventBit(index) {
      eventBits[index] = !eventBits[index];
      eventLog = eventBits[index]
        ? `xEventGroupSetBits(0x${(1 << index).toString(16).toUpperCase().padStart(2, '0')}) -> bit ${index} set.`
        : `xEventGroupClearBits(0x${(1 << index).toString(16).toUpperCase().padStart(2, '0')}) -> bit ${index} cleared.`;
      renderEventFlags();
    }

    function toggleEventMask(index) {
      eventMask[index] = !eventMask[index];
      eventLog = `Wait mask ${eventMask[index] ? 'includes' : 'excludes'} bit ${index}.`;
      renderEventFlags();
    }

    function toggleEventWaitMode() {
      eventWaitMode = eventWaitMode === 'all' ? 'any' : 'all';
      eventLog = `xEventGroupWaitBits() now waits for ${eventWaitMode === 'all' ? 'ALL' : 'ANY'} of the masked bits.`;
      renderEventFlags();
    }

    function clearAllEventBits() {
      eventBits = eventBits.map(() => false);
      eventLog = 'xEventGroupClearBits(0xFF) -> every event bit cleared.';
      renderEventFlags();
    }

    function renderEventFlags() {
      const value = eventBits.reduce((acc, on, i) => (on ? acc | (1 << i) : acc), 0);
      document.getElementById('event-summary').textContent = `0x${value.toString(16).toUpperCase().padStart(2, '0')} set`;

      document.getElementById('event-bits').innerHTML = eventBits.map((on, i) => `
        <button type="button" onclick="toggleEventBit(${i})" aria-pressed="${on}" class="p-gutter-sm rounded-sm border flex flex-col items-center gap-gutter-xs font-mono text-label-sm transition-colors duration-state-change ${on ? 'bg-light-primary text-light-on-primary border-light-primary' : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:border-light-primary'}">
          <span>Bit ${i}</span>
          <span class="font-bold text-mono-md">${on ? '1' : '0'}</span>
          <span>0x${(1 << i).toString(16).toUpperCase().padStart(2, '0')}</span>
        </button>`).join('');

      document.getElementById('event-mask').innerHTML = eventMask.map((on, i) => `
        <button type="button" onclick="toggleEventMask(${i})" aria-pressed="${on}" aria-label="Toggle bit ${i} in wait mask" class="w-6 h-6 rounded-sm border font-mono text-label-sm transition-colors duration-state-change ${on ? 'bg-light-primary text-light-on-primary border-light-primary' : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:border-light-primary'}">${i}</button>`).join('');

      const masked = eventMask.map((on, i) => (on ? i : -1)).filter((i) => i >= 0);
      const setCount = masked.filter((i) => eventBits[i]).length;
      const satisfied = masked.length > 0 && (eventWaitMode === 'all' ? setCount === masked.length : setCount > 0);

      const badge = document.getElementById('event-status-badge');
      badge.textContent = satisfied ? 'UNBLOCKED' : 'BLOCKED';
      badge.className = satisfied
        ? 'font-mono text-label-sm text-success font-bold tabular-nums'
        : 'font-mono text-label-sm text-light-secondary font-bold tabular-nums';

      document.getElementById('event-progress').style.width = (masked.length ? (setCount / masked.length) * 100 : 0) + '%';
      document.getElementById('event-status-note').textContent = masked.length === 0
        ? 'No bits in the wait mask - Task_Logger would block forever.'
        : `Task_Logger waits for ${masked.map((i) => 'bit ' + i).join(', ')} (${eventWaitMode.toUpperCase()}); ${setCount} of ${masked.length} satisfied.`;
      document.getElementById('event-wait-mode').textContent = `Wait for ${eventWaitMode.toUpperCase()}`;

      document.getElementById('event-fields').innerHTML = [
        ['uxEventBits', eventHex(eventBits)],
        ['xTasksWaitingForBits', satisfied ? '0' : '1'],
        ['xWaitCondition', eventWaitMode === 'all' ? 'ALL (pdTRUE)' : 'ANY (pdFALSE)'],
        ['xClearOnExit', 'pdFALSE']
      ].map(([k, v]) => `<div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">${k}</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold">${v}</span>
        </div>`).join('');

      document.getElementById('event-note').textContent = satisfied
        ? 'The wait condition is met, so the kernel moves Task_Logger from xTasksWaitingForBits to the ready list.'
        : 'The wait condition is not met: Task_Logger stays blocked in xTasksWaitingForBits until another bit is set.';
      document.getElementById('event-log').textContent = eventLog;
    }

    // 3. Notification vs Queue Race
    const QUEUE_CAPACITY = 4;
    const CYCLES_NOTIF = 45;
    const CYCLES_QUEUE = 120;
    let notifCount = 0;
    let queueItems = [];
    let notifCycles = 0;
    let queueCycles = 0;
    let queueBlocked = 0;
    let notifLog = 'Both primitives start empty. Produce a message to compare their cost and behaviour.';

    function produceCore() {
      notifCount += 1;
      notifCycles += CYCLES_NOTIF;
      if (queueItems.length < QUEUE_CAPACITY) {
        queueItems.push(1);
        queueCycles += CYCLES_QUEUE;
        return 'queued';
      }
      queueBlocked += 1;
      return 'blocked';
    }

    function produceMessage() {
      const result = produceCore();
      notifLog = result === 'queued'
        ? `xTaskNotifyGive() + xQueueSend(): notification count ${notifCount}, queue ${queueItems.length}/${QUEUE_CAPACITY}.`
        : `xQueueSend() blocked at depth ${QUEUE_CAPACITY}; the notification still incremented to ${notifCount}.`;
      renderNotifRace();
    }

    function runProducerBurst() {
      let queued = 0;
      for (let i = 0; i < 6; i++) if (produceCore() === 'queued') queued += 1;
      notifLog = `Burst of 6: queue accepted ${queued}, blocked ${6 - queued}; notifications counted all 6.`;
      renderNotifRace();
    }

    function consumeMessage() {
      const hadNotif = notifCount > 0;
      if (hadNotif) notifCount -= 1;
      const hadItem = queueItems.length > 0;
      if (hadItem) queueItems.shift();
      notifLog = `Consumer: ${hadNotif ? 'notification consumed' : 'no notification'}, ${hadItem ? 'queue item received' : 'queue empty'}.`;
      renderNotifRace();
    }

    function resetNotifRace() {
      notifCount = 0;
      queueItems = [];
      notifCycles = 0;
      queueCycles = 0;
      queueBlocked = 0;
      notifLog = 'Reset: notification value 0, queue empty.';
      renderNotifRace();
    }

    function renderNotifRace() {
      document.getElementById('notif-cycles').textContent = `${notifCycles.toLocaleString('en-US')} cycles`;
      document.getElementById('queue-cycles').textContent = `${queueCycles.toLocaleString('en-US')} cycles`;
      document.getElementById('notif-bar').style.width = Math.min((notifCount / 8) * 100, 100) + '%';
      document.getElementById('notif-state').textContent = `ulTaskNotifyValue = ${notifCount}`;
      document.getElementById('queue-state').textContent = `${queueItems.length} / ${QUEUE_CAPACITY} items · ${queueBlocked} send${queueBlocked === 1 ? '' : 's'} blocked`;
      document.getElementById('notif-round').textContent = `${notifCount} sends`;

      document.getElementById('queue-slots').innerHTML = Array.from({ length: QUEUE_CAPACITY }, (_, i) => `
        <div class="flex-1 h-6 rounded-sm border font-mono text-label-sm flex items-center justify-center ${i < queueItems.length ? 'bg-light-secondary text-light-on-secondary border-light-secondary' : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant'}">${i < queueItems.length ? 'MSG' : '·'}</div>`).join('');

      document.getElementById('notif-metrics').innerHTML = [
        ['Notification cost', `${CYCLES_NOTIF} cyc`],
        ['Queue cost', `${CYCLES_QUEUE} cyc`],
        ['Extra RAM', '0 B vs ~96 B'],
        ['Payload', 'count vs 16 B']
      ].map(([k, v]) => `<div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">${k}</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">${v}</span>
        </div>`).join('');

      document.getElementById('notif-race-note').textContent = queueBlocked > 0
        ? 'The queue applied backpressure while the notification absorbed every send. Notifications are fast and tiny, but they carry no payload and cannot be selectively consumed.'
        : 'Notifications are cheaper per send; queues carry data and provide backpressure. Choose based on what the consumer needs.';
      document.getElementById('notif-log').textContent = notifLog;
    }

    renderEventFlags();
    resetNotifRace();
