/* TickZero - Tracks 03 & 05: Synchronization & IPC */
// 1. Priority Inversion & Inheritance Interactive Audit
    function setMutexMode(mode) {
      const stdBtn = document.getElementById('mutex-std-btn');
      const piBtn = document.getElementById('mutex-pi-btn');
      const visual = document.getElementById('mutex-visual');
      const verdict = document.getElementById('mutex-verdict');
      const exp = document.getElementById('mutex-explanation');

      if (mode === 'standard') {
        stdBtn.className = 'px-gutter-sm py-gutter-xs rounded-sm font-mono text-label-sm border border-light-error bg-light-error text-light-on-error transition-colors duration-state-change';
        piBtn.className = 'px-gutter-sm py-gutter-xs rounded-sm font-mono text-label-sm border border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant transition-colors duration-state-change';
        visual.innerHTML = `
          <div class="grid grid-cols-12 items-center gap-gutter-sm">
            <span class="col-span-4 sm:col-span-3 font-mono text-label-sm text-light-on-surface">Task_High (P3)</span>
            <div class="col-span-8 sm:col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-error-container border border-light-error text-light-on-error-container font-mono text-label-sm flex items-center justify-center" style="left:16%;width:68%">BLOCKED (6.9ms)</div>
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm flex items-center justify-center" style="left:84%;width:14%">MISS</div>
            </div>
          </div>
          <div class="grid grid-cols-12 items-center gap-gutter-sm">
            <span class="col-span-4 sm:col-span-3 font-mono text-label-sm text-light-secondary">Task_Med (P2)</span>
            <div class="col-span-8 sm:col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-secondary text-light-on-secondary font-mono text-label-sm flex items-center justify-center" style="left:24%;width:52%">PREEMPTS LOW (6.2ms)</div>
            </div>
          </div>
          <div class="grid grid-cols-12 items-center gap-gutter-sm">
            <span class="col-span-4 sm:col-span-3 font-mono text-label-sm text-light-on-surface-variant">Task_Low (P1)</span>
            <div class="col-span-8 sm:col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-surface-container-high text-light-on-surface font-mono text-label-sm flex items-center justify-center" style="left:0%;width:24%">LOCK</div>
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-surface-container-high text-light-on-surface font-mono text-label-sm flex items-center justify-center" style="left:76%;width:8%">REL</div>
            </div>
          </div>
        `;
        exp.textContent = 'Without priority inheritance, Task_Med (P2) preempts Task_Low (P1) while it holds I2C_Mutex, starving Task_High (P3) past its 5.0 ms deadline.';
        verdict.textContent = 'FAIL · Unbounded inversion (6.9 ms > 5.0 ms deadline)';
        verdict.className = 'font-mono text-label-sm text-light-error tabular-nums';
      } else {
        piBtn.className = 'px-gutter-sm py-gutter-xs rounded-sm font-mono text-label-sm border border-light-primary bg-light-primary text-light-on-primary transition-colors duration-state-change';
        stdBtn.className = 'px-gutter-sm py-gutter-xs rounded-sm font-mono text-label-sm border border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant transition-colors duration-state-change';
        visual.innerHTML = `
          <div class="grid grid-cols-12 items-center gap-gutter-sm">
            <span class="col-span-4 sm:col-span-3 font-mono text-label-sm text-light-primary">Task_High (P3)</span>
            <div class="col-span-8 sm:col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-surface-container-high text-light-on-surface-variant font-mono text-label-sm flex items-center justify-center" style="left:16%;width:12%">0.8ms</div>
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm flex items-center justify-center" style="left:28%;width:32%">RUN (ON TIME)</div>
            </div>
          </div>
          <div class="grid grid-cols-12 items-center gap-gutter-sm">
            <span class="col-span-4 sm:col-span-3 font-mono text-label-sm text-light-on-surface-variant">Task_Med (P2)</span>
            <div class="col-span-8 sm:col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-surface-container-high text-light-on-surface-variant font-mono text-label-sm flex items-center justify-center" style="left:60%;width:28%">DEFERRED</div>
            </div>
          </div>
          <div class="grid grid-cols-12 items-center gap-gutter-sm">
            <span class="col-span-4 sm:col-span-3 font-mono text-label-sm text-light-primary">Task_Low (→P3)</span>
            <div class="col-span-8 sm:col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-primary-container text-light-on-primary-container font-mono text-label-sm flex items-center justify-center" style="left:0%;width:28%">INHERIT P3</div>
            </div>
          </div>
        `;
        exp.textContent = 'When Task_High blocks on I2C_Mutex, the kernel temporarily elevates Task_Low to P3 so Task_Med cannot preempt it.';
        verdict.textContent = 'PASS · Task_High blocks 0.8 ms (bounded)';
        verdict.className = 'font-mono text-label-sm text-success tabular-nums';
      }
    }

    // 2. Mutex & Semaphore State Visualizer
    let syncType = 'binary';
    let syncTokens = 1;
    let syncMax = 1;
    let syncHolder = null;
    let syncDepth = 0;
    let syncWaitQueue = [];
    let syncLastLog = 'xSemaphoreCreateBinary() -> initialized with 1 token.';

    function setSyncPrimitive(type) {
      syncType = type;
      ['binary', 'counting', 'mutex'].forEach(t => {
        const btn = document.getElementById(`sync-tab-${t}`);
        if (t === type) {
          btn.setAttribute('aria-selected', 'true');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change';
        } else {
          btn.setAttribute('aria-selected', 'false');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
        }
      });
      resetSync();
    }

    function resetSync() {
      syncWaitQueue = [];
      syncHolder = null;
      syncDepth = 0;
      if (syncType === 'binary') {
        syncMax = 1;
        syncTokens = 1;
        syncLastLog = 'Binary semaphore ready (uxMessagesWaiting = 1).';
      } else if (syncType === 'counting') {
        syncMax = 3;
        syncTokens = 2;
        syncLastLog = 'Counting semaphore ready (2 / 3 resource slots free).';
      } else {
        syncMax = 1;
        syncTokens = 1;
        syncLastLog = 'Recursive mutex unlocked (pxMutexHolder = NULL).';
      }
      renderSyncState();
    }

    function syncTake(taskName) {
      const prio = taskName.includes('P3') ? 3 : 2;
      if (syncType === 'mutex') {
        if (syncHolder === null) {
          syncHolder = taskName;
          syncDepth = 1;
          syncTokens = 0;
          syncLastLog = `${taskName} acquired mutex (depth = 1).`;
        } else if (syncHolder === taskName) {
          syncDepth++;
          syncLastLog = `${taskName} re-entered recursive mutex (depth = ${syncDepth}).`;
        } else {
          if (!syncWaitQueue.some(w => w.name === taskName)) {
            syncWaitQueue.push({ name: taskName, prio });
            syncWaitQueue.sort((a, b) => b.prio - a.prio);
          }
          syncLastLog = `${taskName} blocked on xTasksWaitingToReceive!`;
        }
      } else {
        if (syncTokens > 0) {
          syncTokens--;
          syncLastLog = `${taskName} took token (remaining = ${syncTokens}).`;
        } else {
          if (!syncWaitQueue.some(w => w.name === taskName)) {
            syncWaitQueue.push({ name: taskName, prio });
            syncWaitQueue.sort((a, b) => b.prio - a.prio);
          }
          syncLastLog = `${taskName} blocked (0 tokens available).`;
        }
      }
      renderSyncState();
    }

    function syncGive() {
      if (syncType === 'mutex') {
        if (syncHolder === null) {
          syncLastLog = 'Give() ignored: mutex is already unlocked.';
        } else if (syncDepth > 1) {
          syncDepth--;
          syncLastLog = `${syncHolder} decremented recursive lock (depth = ${syncDepth}).`;
        } else {
          const prev = syncHolder;
          if (syncWaitQueue.length > 0) {
            const next = syncWaitQueue.shift();
            syncHolder = next.name;
            syncDepth = 1;
            syncTokens = 0;
            syncLastLog = `${prev} released -> woke highest-prio ${next.name}!`;
          } else {
            syncHolder = null;
            syncDepth = 0;
            syncTokens = 1;
            syncLastLog = `${prev} released mutex (pxMutexHolder = NULL).`;
          }
        }
      } else {
        if (syncWaitQueue.length > 0) {
          const next = syncWaitQueue.shift();
          syncLastLog = `Give() unblocked highest-prio ${next.name} directly!`;
        } else if (syncTokens < syncMax) {
          syncTokens++;
          syncLastLog = `Give() incremented token count (${syncTokens} / ${syncMax}).`;
        } else {
          syncLastLog = `Give() saturated at max count (${syncMax}).`;
        }
      }
      renderSyncState();
    }

    function renderSyncState() {
      const titleEl = document.getElementById('sync-title');
      const countBadge = document.getElementById('sync-count-badge');
      const slotsEl = document.getElementById('sync-slots');
      const fieldsEl = document.getElementById('sync-fields');
      const waitListEl = document.getElementById('sync-wait-list');
      const waitCountEl = document.getElementById('sync-wait-count');
      const ruleEl = document.getElementById('sync-rule-note');
      const isrEl = document.getElementById('sync-isr-safe');
      const piEl = document.getElementById('sync-pi-support');
      const giveBtn = document.getElementById('sync-give-btn');

      if (syncType === 'binary') {
        titleEl.textContent = 'Binary Semaphore State';
        countBadge.textContent = `Tokens: ${syncTokens} / 1`;
        giveBtn.textContent = 'GiveFromISR()';
        ruleEl.textContent = 'Binary semaphores have no owner: any task or ISR can call Give() to signal an event. Priority inheritance is disabled.';
        isrEl.textContent = 'ISR-safe: Yes (xSemaphoreGiveFromISR)';
        piEl.textContent = 'Priority Inheritance: No';
      } else if (syncType === 'counting') {
        titleEl.textContent = 'Counting Semaphore (Pool = 3)';
        countBadge.textContent = `Tokens: ${syncTokens} / 3`;
        giveBtn.textContent = 'Give()';
        ruleEl.textContent = 'Counting semaphores track multiple identical resources (e.g. DMA buffers) or queued ISR events up to uxMaxCount.';
        isrEl.textContent = 'ISR-safe: Yes (xSemaphoreGiveFromISR)';
        piEl.textContent = 'Priority Inheritance: No';
      } else {
        titleEl.textContent = 'Recursive Mutex State';
        countBadge.textContent = syncHolder ? `LOCKED (Depth ${syncDepth})` : 'UNLOCKED';
        giveBtn.textContent = 'Owner: Give()';
        ruleEl.textContent = 'Only the owning task (pxMutexHolder) may release a mutex. Recursive takes increment depth; ISRs cannot call Give() on a mutex.';
        isrEl.textContent = 'ISR-safe: No (ownership required)';
        piEl.textContent = 'Priority Inheritance: Active';
      }

      let slotsHtml = '';
      for (let i = 0; i < syncMax; i++) {
        const filled = i < syncTokens;
        if (syncType === 'mutex') {
          slotsHtml += `
            <div class="flex-1 h-10 rounded-sm border font-mono text-label-sm flex items-center justify-center ${syncHolder ? 'bg-light-secondary text-light-on-secondary border-light-secondary' : 'bg-light-primary text-light-on-primary border-light-primary'}">
              <span>${syncHolder ? `HELD BY ${syncHolder} · DEPTH ${syncDepth}` : 'UNLOCKED (AVAILABLE)'}</span>
            </div>
          `;
        } else {
          slotsHtml += `
            <div class="flex-1 h-10 rounded-sm border font-mono text-label-sm flex items-center justify-center ${filled ? 'bg-light-primary text-light-on-primary border-light-primary' : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant'}">
              <span>${filled ? `TOKEN #${i + 1}` : 'EMPTY'}</span>
            </div>
          `;
        }
      }
      slotsEl.innerHTML = slotsHtml;

      fieldsEl.innerHTML = `
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">uxMessagesWaiting</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">${syncTokens}</span>
        </div>
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">pxMutexHolder</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold">${syncHolder || 'NULL'}</span>
        </div>
      `;

      waitCountEl.textContent = `${syncWaitQueue.length} blocked`;
      if (syncWaitQueue.length === 0) {
        waitListEl.innerHTML = `<span class="font-mono text-label-sm text-light-on-surface-variant m-auto">Queue empty · no tasks blocked</span>`;
      } else {
        waitListEl.innerHTML = syncWaitQueue.map((w, idx) => `
          <div class="px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between font-mono text-label-sm">
            <span class="text-light-on-surface font-bold">${w.name}</span>
            <span class="text-light-secondary">${idx === 0 ? 'Next to wake' : 'Waiting'}</span>
          </div>
        `).join('');
      }

      document.getElementById('sync-log').textContent = syncLastLog;
    }

    setMutexMode('inheritance');
    setSyncPrimitive('binary');

    // 3. Deadlock Detective (wait-for graph + Coffman conditions)
    const deadlockResources = ['R1', 'R2'];
    let deadlockState;
    let deadlockLog;

    function resetDeadlock() {
      deadlockState = {
        holders: { R1: null, R2: null },
        tasks: {
          Task_A: { prio: 2, holds: [], waits: null },
          Task_B: { prio: 1, holds: [], waits: null }
        }
      };
      deadlockLog = 'Two tasks, two resources. Each task can hold a resource and wait for another.';
      renderDeadlock();
    }

    function deadlockCycle() {
      const edges = {};
      for (const [name, task] of Object.entries(deadlockState.tasks)) {
        if (task.waits && deadlockState.holders[task.waits]) edges[name] = deadlockState.holders[task.waits];
      }
      for (const start of Object.keys(edges)) {
        const seen = [];
        let cur = start;
        while (cur && !seen.includes(cur)) {
          seen.push(cur);
          cur = edges[cur];
        }
        if (cur && seen.includes(cur)) return seen.slice(seen.indexOf(cur));
      }
      return null;
    }

    function deadlockAction(taskName, resource) {
      const task = deadlockState.tasks[taskName];
      if (task.waits) {
        deadlockLog = `${taskName} is already blocked on ${task.waits}; a task waits on one resource at a time.`;
      } else if (task.holds.includes(resource)) {
        deadlockLog = `${taskName} already holds ${resource}.`;
      } else if (deadlockState.holders[resource] === null) {
        deadlockState.holders[resource] = taskName;
        task.holds.push(resource);
        deadlockLog = `${taskName} acquired ${resource} - now it can hold it while requesting another (hold and wait).`;
      } else if (deadlockState.holders[resource] === taskName) {
        deadlockLog = `${taskName} already holds ${resource}.`;
      } else {
        task.waits = resource;
        deadlockLog = `${taskName} blocks waiting for ${resource}, held by ${deadlockState.holders[resource]}.`;
      }
      renderDeadlock();
    }

    function chainChip(label, tone) {
      const cls = tone === 'error'
        ? 'bg-light-error-container text-light-on-error-container border-light-error'
        : tone === 'res'
          ? 'bg-light-surface-container-high text-light-on-surface border-light-outline-variant'
          : 'bg-light-primary text-light-on-primary border-light-primary';
      return `<span class="px-gutter-sm py-0.5 rounded-sm border font-mono text-label-sm font-bold ${cls}">${label}</span>`;
    }

    function renderDeadlock() {
      const cycle = deadlockCycle();
      const status = document.getElementById('deadlock-status');
      status.textContent = cycle ? 'DEADLOCK DETECTED' : 'NO DEADLOCK';
      status.className = cycle
        ? 'font-mono text-label-sm text-light-error font-bold'
        : 'font-mono text-label-sm text-success font-bold';

      const chainEl = document.getElementById('deadlock-chain');
      if (cycle) {
        const parts = [];
        cycle.forEach((task) => {
          parts.push(chainChip(task, 'error'));
          const res = deadlockState.tasks[task].waits;
          if (res) parts.push(chainChip(res, 'res'));
        });
        parts.push(chainChip(cycle[0], 'error'));
        chainEl.innerHTML = parts.join('<span class="font-mono text-label-sm text-light-error">→</span>');
      } else {
        const waiting = Object.entries(deadlockState.tasks).filter(([, t]) => t.waits);
        if (waiting.length === 0) {
          chainEl.innerHTML = '<span class="font-mono text-label-sm text-light-on-surface-variant">No task is waiting - no cycle possible.</span>';
        } else {
          chainEl.innerHTML = waiting.map(([name, t]) =>
            `${chainChip(name, 'task')}<span class="font-mono text-label-sm text-light-secondary">→ waits for</span>${chainChip(t.waits, 'res')}<span class="font-mono text-label-sm text-light-on-surface-variant">held by ${deadlockState.holders[t.waits]}</span>`
          ).join('<span class="font-mono text-label-sm text-light-outline-variant">·</span>');
        }
      }

      document.getElementById('deadlock-tasks').innerHTML = Object.entries(deadlockState.tasks).map(([name, task]) => {
        const waiting = !!task.waits;
        const boxCls = cycle && waiting
          ? 'bg-light-error-container border-light-error text-light-on-error-container'
          : waiting
            ? 'bg-light-surface-container-low border-light-secondary'
            : 'bg-light-surface-container-low border-light-outline-variant';
        return `<div class="p-gutter-sm rounded-sm border flex flex-col gap-gutter-xs ${boxCls}">
          <div class="flex items-center justify-between font-mono text-label-sm"><span class="font-bold">${name}</span><span>P${task.prio}</span></div>
          <div class="flex flex-wrap gap-1">${task.holds.map(r => `<span class="px-1.5 py-0.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-label-sm">${r} held</span>`).join('') || '<span class="font-mono text-label-sm text-light-on-surface-variant">holds nothing</span>'}</div>
          <span class="font-mono text-label-sm font-bold">${waiting ? 'WAITING → ' + task.waits : 'RUNNABLE'}</span>
        </div>`;
      }).join('');

      document.getElementById('deadlock-resources').innerHTML = deadlockResources.map(res => {
        const holder = deadlockState.holders[res];
        return `<div class="p-gutter-sm rounded-sm border flex items-center justify-between font-mono text-label-sm ${holder ? 'bg-light-surface-container-low border-light-outline-variant' : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'}">
          <span class="font-bold">${res}</span>
          <span>${holder ? `held by ${holder}` : 'FREE'}</span>
        </div>`;
      }).join('');

      const anyHeld = deadlockResources.some(r => deadlockState.holders[r]);
      const holdAndWait = Object.values(deadlockState.tasks).some(t => t.holds.length > 0 && t.waits);
      const conditions = [
        { name: 'Mutual exclusion', on: anyHeld, detail: 'A resource has exactly one owner at a time.' },
        { name: 'Hold and wait', on: holdAndWait, detail: 'A task keeps one resource while requesting another.' },
        { name: 'No preemption', on: true, detail: 'Mutexes are released only by their owner.' },
        { name: 'Circular wait', on: !!cycle, detail: 'A closed chain of tasks waits on itself.' }
      ];
      document.getElementById('coffman-list').innerHTML = conditions.map(c => `
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
          <div class="flex items-center justify-between font-mono text-label-sm">
            <span class="text-light-on-surface font-bold">${c.name}</span>
            <span class="${c.on ? 'text-light-error' : 'text-light-on-surface-variant'} font-bold">${c.on ? 'HOLDS' : 'not yet'}</span>
          </div>
          <span class="font-body text-body-md text-light-on-surface-variant">${c.detail}</span>
        </div>`).join('');

      document.getElementById('deadlock-note').textContent = cycle
        ? 'All four conditions hold: the cycle is the deadlock. Break it by releasing a resource (preemption or a timeout) or by imposing a global lock order.'
        : 'A deadlock needs all four Coffman conditions at once. Remove any one and the system can recover.';
      document.getElementById('deadlock-log').textContent = deadlockLog;
    }

    // 4. Race Condition Reproducer (lost update)
    const raceSequences = {
      unprotected: ['A:load', 'B:load', 'A:add', 'B:add', 'A:store', 'B:store'],
      mutex: ['A:load', 'A:add', 'A:store', 'B:load', 'B:add', 'B:store']
    };
    const raceLabels = { load: 'LDR r0, [count]', add: 'ADD r0, #1', store: 'STR r0, [count]' };
    let raceMode = 'unprotected';
    let raceIndex = 0;
    let raceCounter = 0;
    let raceRegs = { A: 0, B: 0 };
    let raceTimer = null;

    function setRaceMode(mode) {
      raceMode = mode;
      ['unprotected', 'mutex'].forEach(m => {
        const btn = document.getElementById(`race-tab-${m}`);
        if (m === mode) {
          btn.setAttribute('aria-selected', 'true');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change';
        } else {
          btn.setAttribute('aria-selected', 'false');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
        }
      });
      resetRace();
    }

    function resetRace() {
      if (raceTimer) {
        clearInterval(raceTimer);
        raceTimer = null;
      }
      raceIndex = 0;
      raceCounter = 0;
      raceRegs = { A: 0, B: 0 };
      const runBtn = document.getElementById('race-run-btn');
      if (runBtn) runBtn.textContent = 'Auto-run';
      renderRace();
    }

    function raceStep(index) {
      const [task, op] = raceSequences[raceMode][index].split(':');
      if (op === 'load') raceRegs[task] = raceCounter;
      if (op === 'add') raceRegs[task] += 1;
      if (op === 'store') raceCounter = raceRegs[task];
    }

    function stepRace() {
      if (raceIndex >= raceSequences[raceMode].length) return;
      raceStep(raceIndex);
      raceIndex++;
      renderRace();
    }

    function toggleRaceRun() {
      const btn = document.getElementById('race-run-btn');
      if (raceTimer) {
        clearInterval(raceTimer);
        raceTimer = null;
        btn.textContent = 'Auto-run';
        return;
      }
      btn.textContent = 'Pause';
      raceTimer = setInterval(() => {
        if (raceIndex >= raceSequences[raceMode].length) {
          clearInterval(raceTimer);
          raceTimer = null;
          btn.textContent = 'Auto-run';
          return;
        }
        stepRace();
      }, 650);
    }

    function renderRaceTask(task) {
      const seq = raceSequences[raceMode];
      return ['load', 'add', 'store'].map(op => {
        const idx = seq.indexOf(`${task}:${op}`);
        const done = idx !== -1 && idx < raceIndex;
        const current = idx === raceIndex;
        return `<div class="px-gutter-sm py-gutter-xs rounded-sm border font-mono text-label-sm flex items-center justify-between gap-gutter-xs ${
          current
            ? 'border-light-primary bg-light-primary text-light-on-primary'
            : done
              ? 'border-light-outline-variant bg-light-surface-container text-light-on-surface-variant'
              : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant'
        }">
          <span>${raceLabels[op]}</span>
          <span aria-hidden="true">${done ? '✓' : current ? '▶' : ''}</span>
        </div>`;
      }).join('');
    }

    function renderRace() {
      document.getElementById('race-a').innerHTML = renderRaceTask('A');
      document.getElementById('race-b').innerHTML = renderRaceTask('B');
      document.getElementById('race-counter').textContent = String(raceCounter);
      document.getElementById('race-step-label').textContent = `Step ${raceIndex} / ${raceSequences[raceMode].length}`;

      const finished = raceIndex >= raceSequences[raceMode].length;
      const verdict = document.getElementById('race-verdict');
      if (finished) {
        const ok = raceCounter === 2;
        verdict.textContent = ok ? 'counter = 2 · correct' : `counter = ${raceCounter} · LOST UPDATE`;
        verdict.className = ok
          ? 'font-mono text-label-sm text-success font-bold tabular-nums'
          : 'font-mono text-label-sm text-light-error font-bold tabular-nums';
      } else {
        verdict.textContent = `counter = ${raceCounter} · expected 2`;
        verdict.className = 'font-mono text-label-sm text-light-on-surface-variant tabular-nums';
      }

      document.getElementById('race-registers').innerHTML = ['A', 'B'].map(task => `
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">Task_${task} · r0</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">${raceRegs[task]}</span>
        </div>`).join('');

      document.getElementById('race-note').textContent =
        raceMode === 'unprotected'
          ? (finished
            ? 'Both tasks read the same old value before either wrote back, so the second store overwrote the first increment. Two increments, one visible result.'
            : 'Both tasks can read the shared counter before either writes. Step through and watch r0 in each task.')
          : (finished
            ? 'The mutex made the read-modify-write atomic with respect to the other task: each increment saw the previous result.'
            : 'The mutex serializes the three-instruction sequence: Task_B cannot load the counter until Task_A stores it.');
    }

    resetDeadlock();
    setRaceMode('unprotected');

