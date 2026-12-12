/* TickZero - Track 01: Scheduling & Task Lifecycle */
// 1. Interactive Task State Machine
    const fsmDetails = {
      READY: 'Task is runnable and queued in pxReadyTasksLists[priority], waiting for the scheduler to dispatch it to the CPU.',
      RUNNING: 'pxCurrentTCB points to this task. It owns the CPU until a higher-priority task wakes, its time slice expires, or it blocks on an OS primitive.',
      BLOCKED: 'Task called vTaskDelay() or xSemaphoreTake() and moved to xDelayedTaskList. It consumes zero CPU cycles until the timeout or ISR event fires.',
      SUSPENDED: 'Task was explicitly halted via vTaskSuspend() and placed in xSuspendedTaskList. It will not run regardless of priority until vTaskResume() is called.'
    };

    function setFsmState(state) {
      document.getElementById('fsm-active-badge').textContent = `State: ${state}`;
      document.getElementById('fsm-explanation').textContent = fsmDetails[state];

      ['READY', 'RUNNING', 'BLOCKED', 'SUSPENDED'].forEach(st => {
        const g = document.getElementById(`node-${st}`);
        const rect = g.querySelector('rect');
        const texts = g.querySelectorAll('text');
        if (st === state) {
          rect.setAttribute('fill', 'var(--primary)');
          rect.setAttribute('stroke', 'var(--primary)');
          texts[0].setAttribute('fill', 'var(--on-primary)');
          texts[1].setAttribute('fill', 'var(--on-primary-container)');
        } else {
          rect.setAttribute('fill', 'var(--surface-container-lowest)');
          rect.setAttribute('stroke', 'var(--outline-variant)');
          texts[0].setAttribute('fill', 'var(--on-surface)');
          texts[1].setAttribute('fill', 'var(--on-surface-variant)');
        }
      });
    }

    // 2. Interactive Task Scheduler Simulator (16ms discrete-tick kernel)
    let simAlgo = 'rms';
    let simActiveTick = 0;
    let simPlayTimer = null;
    const defaultSimTasks = [
      { id: 'ctrl', name: 'Task_Control', prio: 3, period: 4, wcet: 1, color: 'bg-light-primary text-light-on-primary' },
      { id: 'sens', name: 'Task_Sensor', prio: 2, period: 8, wcet: 2, color: 'bg-light-primary-container text-light-on-primary-container' },
      { id: 'log', name: 'Task_Logging', prio: 1, period: 16, wcet: 4, color: 'bg-light-secondary text-light-on-secondary' }
    ];
    let simTasks = JSON.parse(JSON.stringify(defaultSimTasks));
    let simTrace = [];

    function resetSimTasks() {
      simTasks = JSON.parse(JSON.stringify(defaultSimTasks));
      simActiveTick = 0;
      runTaskSim();
    }

    function setSimAlgo(algo) {
      simAlgo = algo;
      ['rms', 'edf', 'rr'].forEach(a => {
        const btn = document.getElementById(`sim-algo-${a}`);
        if (a === algo) {
          btn.setAttribute('aria-selected', 'true');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change';
        } else {
          btn.setAttribute('aria-selected', 'false');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
        }
      });
      runTaskSim();
    }

    function adjTask(idx, field, delta) {
      const t = simTasks[idx];
      if (field === 'prio') t.prio = Math.max(1, Math.min(5, t.prio + delta));
      if (field === 'period') {
        t.period = Math.max(2, Math.min(16, t.period + delta));
        if (t.wcet > t.period) t.wcet = t.period;
      }
      if (field === 'wcet') t.wcet = Math.max(1, Math.min(t.period, t.wcet + delta));
      runTaskSim();
    }

    function stepSimTick() {
      simActiveTick = (simActiveTick + 1) % 16;
      renderSimGantt();
    }

    function selectSimTick(t) {
      simActiveTick = t;
      renderSimGantt();
    }

    function toggleSimPlay() {
      const icon = document.getElementById('sim-play-icon');
      const label = document.getElementById('sim-play-label');
      if (simPlayTimer) {
        clearInterval(simPlayTimer);
        simPlayTimer = null;
        icon.textContent = 'play_arrow';
        label.textContent = 'Simulate';
      } else {
        icon.textContent = 'pause';
        label.textContent = 'Pause';
        simPlayTimer = setInterval(() => {
          simActiveTick = (simActiveTick + 1) % 16;
          renderSimGantt();
        }, 350);
      }
    }

    function runTaskSim() {
      const listEl = document.getElementById('sim-task-list');
      listEl.innerHTML = simTasks.map((t, i) => `
        <div class="p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
          <div class="flex items-center justify-between">
            <span class="font-mono text-label-sm text-light-on-surface font-bold">${t.name}</span>
            <span class="font-mono text-label-sm text-light-primary tabular-nums">U = ${((t.wcet / t.period) * 100).toFixed(0)}%</span>
          </div>
          <div class="grid grid-cols-3 gap-gutter-xs font-mono text-label-sm tabular-nums">
            <div class="flex items-center justify-between bg-light-surface-container-lowest border border-light-outline-variant rounded-sm px-gutter-xs py-0.5">
              <span class="text-light-on-surface-variant">P</span>
              <div class="flex items-center gap-1">
                <button type="button" onclick="adjTask(${i}, 'prio', -1)" aria-label="Decrease priority" class="px-1 text-light-on-surface hover:text-light-primary">-</button>
                <span class="text-light-on-surface font-bold">${t.prio}</span>
                <button type="button" onclick="adjTask(${i}, 'prio', 1)" aria-label="Increase priority" class="px-1 text-light-on-surface hover:text-light-primary">+</button>
              </div>
            </div>
            <div class="flex items-center justify-between bg-light-surface-container-lowest border border-light-outline-variant rounded-sm px-gutter-xs py-0.5">
              <span class="text-light-on-surface-variant">T</span>
              <div class="flex items-center gap-1">
                <button type="button" onclick="adjTask(${i}, 'period', -1)" aria-label="Decrease period" class="px-1 text-light-on-surface hover:text-light-primary">-</button>
                <span class="text-light-on-surface font-bold">${t.period}ms</span>
                <button type="button" onclick="adjTask(${i}, 'period', 1)" aria-label="Increase period" class="px-1 text-light-on-surface hover:text-light-primary">+</button>
              </div>
            </div>
            <div class="flex items-center justify-between bg-light-surface-container-lowest border border-light-outline-variant rounded-sm px-gutter-xs py-0.5">
              <span class="text-light-on-surface-variant">C</span>
              <div class="flex items-center gap-1">
                <button type="button" onclick="adjTask(${i}, 'wcet', -1)" aria-label="Decrease execution time" class="px-1 text-light-on-surface hover:text-light-primary">-</button>
                <span class="text-light-on-surface font-bold">${t.wcet}ms</span>
                <button type="button" onclick="adjTask(${i}, 'wcet', 1)" aria-label="Increase execution time" class="px-1 text-light-on-surface hover:text-light-primary">+</button>
              </div>
            </div>
          </div>
        </div>
      `).join('');

      const state = simTasks.map((t, idx) => ({ idx, rem: 0, deadline: t.period, misses: 0 }));
      simTrace = [];
      let rrCursor = 0;
      let totalMisses = 0;

      for (let tick = 0; tick < 16; tick++) {
        simTasks.forEach((t, idx) => {
          if (tick > 0 && tick % t.period === 0) {
            if (state[idx].rem > 0) {
              state[idx].misses++;
              totalMisses++;
            }
            state[idx].rem = t.wcet;
            state[idx].deadline = tick + t.period;
          } else if (tick === 0) {
            state[idx].rem = t.wcet;
            state[idx].deadline = t.period;
          }
        });

        const ready = state.filter(s => s.rem > 0);
        let chosen = null;

        if (ready.length > 0) {
          if (simAlgo === 'rms') {
            ready.sort((a, b) => simTasks[b.idx].prio - simTasks[a.idx].prio || a.idx - b.idx);
            chosen = ready[0];
          } else if (simAlgo === 'edf') {
            ready.sort((a, b) => a.deadline - b.deadline || simTasks[b.idx].prio - simTasks[a.idx].prio);
            chosen = ready[0];
          } else {
            for (let step = 0; step < simTasks.length; step++) {
              const candIdx = (rrCursor + step) % simTasks.length;
              if (state[candIdx].rem > 0) {
                chosen = state[candIdx];
                rrCursor = (candIdx + 1) % simTasks.length;
                break;
              }
            }
          }
        }

        const readyNames = ready.filter(r => !chosen || r.idx !== chosen.idx).map(r => simTasks[r.idx].name);
        if (chosen) {
          chosen.rem--;
          simTrace.push({ tick, runIdx: chosen.idx, readyNames });
        } else {
          simTrace.push({ tick, runIdx: -1, readyNames: [] });
        }
      }

      const util = simTasks.reduce((acc, t) => acc + t.wcet / t.period, 0) * 100;
      const bound = simAlgo === 'edf' ? 100.0 : 77.9;
      document.getElementById('sim-util-text').textContent = `${util.toFixed(1)}% (Bound: ${bound.toFixed(1)}%)`;

      const statusBadge = document.getElementById('sim-status-badge');
      if (totalMisses > 0 || util > 100) {
        statusBadge.textContent = `DEADLINE MISS · ${totalMisses} miss${totalMisses === 1 ? '' : 'es'}`;
        statusBadge.className = 'font-mono text-label-sm text-light-error font-bold tabular-nums';
      } else {
        statusBadge.textContent = 'SCHEDULABLE · 0 misses';
        statusBadge.className = 'font-mono text-label-sm text-success font-bold tabular-nums';
      }

      renderSimGantt();
    }

    function renderSimGantt() {
      const rowsEl = document.getElementById('sim-gantt-rows');
      const allRows = [
        ...simTasks.map((t, idx) => ({ name: t.name, idx, color: t.color })),
        { name: 'Idle (WFI)', idx: -1, color: 'bg-light-surface-container-high text-light-on-surface-variant' }
      ];

      rowsEl.innerHTML = allRows.map(r => `
        <div class="grid grid-cols-12 items-center gap-gutter-sm">
          <span class="col-span-3 font-mono text-label-sm text-light-on-surface truncate">${r.name}</span>
          <div class="col-span-9 grid gap-0.5" style="grid-template-columns: repeat(16, minmax(0, 1fr));">
            ${simTrace.map((cell, t) => {
              const active = cell.runIdx === r.idx;
              const isCursor = t === simActiveTick;
              return `<button type="button" onclick="selectSimTick(${t})" aria-label="Tick ${t}" class="h-6 rounded-sm border transition-colors duration-state-change ${active ? r.color + ' border-transparent' : 'bg-light-surface-container-lowest border-light-outline-variant'} ${isCursor ? 'ring-2 ring-light-primary ring-offset-1' : ''}"></button>`;
            }).join('')}
          </div>
        </div>
      `).join('');

      const info = simTrace[simActiveTick];
      document.getElementById('sim-tick-label').textContent = `Tick T${simActiveTick}:`;
      const runName = info.runIdx === -1 ? 'Idle (WFI)' : simTasks[info.runIdx].name;
      const readyStr = info.readyNames.length > 0 ? info.readyNames.join(', ') : 'Empty';
      document.getElementById('sim-queue-info').textContent = `Running ${runName} · Ready: [${readyStr}]`;
    }

    setFsmState('RUNNING');
    runTaskSim();

    // 3. Ready List Explorer
    let readyTasks = [];
    let readyLog = '';

    function resetReadyList() {
      readyTasks = [
        { name: 'Task_Idle', prio: 0, state: 'ready' },
        { name: 'Task_Log', prio: 1, state: 'ready' },
        { name: 'Task_Sensor', prio: 2, state: 'ready' },
        { name: 'Task_Motor', prio: 3, state: 'ready' }
      ];
      readyLog = 'vTaskStartScheduler(): four tasks across priorities 0-3.';
      renderReadyList();
    }

    function readyAddComms() {
      if (readyTasks.some(t => t.name === 'Task_Comms')) {
        readyLog = 'Task_Comms is already in a ready list (same priority as Task_Sensor).';
      } else {
        readyTasks.push({ name: 'Task_Comms', prio: 2, state: 'ready' });
        readyLog = 'xTaskCreate(Task_Comms, P2): inserted at the tail of pxReadyTasksLists[2].';
      }
      renderReadyList();
    }

    function readyBlockMotor() {
      const motor = readyTasks.find(t => t.name === 'Task_Motor');
      if (motor.state === 'blocked') {
        readyLog = 'Task_Motor is already blocked (not in any ready list).';
      } else {
        motor.state = 'blocked';
        readyLog = 'Task_Motor calls xQueueReceive() with no data: removed from pxReadyTasksLists[3], added to xTasksWaitingToReceive.';
      }
      renderReadyList();
    }

    function readyWakeMotor() {
      const motor = readyTasks.find(t => t.name === 'Task_Motor');
      if (motor.state === 'ready') {
        readyLog = 'Task_Motor is already ready.';
      } else {
        motor.state = 'ready';
        readyLog = 'Queue data arrives: Task_Motor moved back to pxReadyTasksLists[3] and may preempt the running task.';
      }
      renderReadyList();
    }

    function renderReadyList() {
      const MAX_PRIO = 4;
      const ready = readyTasks.filter(t => t.state === 'ready');
      const topPrio = ready.length ? Math.max(...ready.map(t => t.prio)) : -1;
      const topTasks = ready.filter(t => t.prio === topPrio);
      const current = topTasks[0] || { name: 'None (idle)' };

      let bitmask = 0;
      ready.forEach(t => { bitmask |= 1 << t.prio; });
      const bits = Array.from({ length: MAX_PRIO + 1 }, (_, i) => ((bitmask >> (MAX_PRIO - i)) & 1)).join('');
      document.getElementById('ready-bitmap').textContent = `uxTopReadyPriority = 0b${bits}`;

      document.getElementById('ready-lists').innerHTML = Array.from({ length: MAX_PRIO + 1 }, (_, k) => MAX_PRIO - k).map(prio => {
        const tasks = ready.filter(t => t.prio === prio);
        const isTop = prio === topPrio;
        return `<div class="grid grid-cols-12 items-center gap-gutter-sm">
          <span class="col-span-2 font-mono text-label-sm ${isTop ? 'text-light-primary font-bold' : 'text-light-on-surface-variant'}">P${prio}</span>
          <div class="col-span-10 min-h-[30px] rounded-sm border px-1 flex flex-wrap items-center gap-1 ${isTop ? 'border-light-primary bg-light-surface-variant' : 'border-light-outline-variant bg-light-surface-container-lowest'}">
            ${tasks.map(t => `<span class="px-1.5 py-0.5 rounded-sm font-mono text-label-sm ${isTop && t === tasks[0] ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container-low text-light-on-surface'}">${t.name}${isTop && t === tasks[0] ? ' · running' : ''}</span>`).join('') || '<span class="px-1 font-mono text-label-sm text-light-on-surface-variant">empty</span>'}
          </div>
        </div>`;
      }).join('');

      const blocked = readyTasks.filter(t => t.state === 'blocked');
      document.getElementById('ready-dispatch').innerHTML = `
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">pxCurrentTCB</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold">${current.name}</span>
        </div>
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">CLZ(0b${bits})</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">${topPrio === -1 ? 'no ready task' : `P${topPrio}`}</span>
        </div>
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">Blocked list</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold">${blocked.length ? blocked.map(t => t.name).join(', ') : 'empty'}</span>
        </div>`;

      document.getElementById('ready-note').textContent = topTasks.length > 1
        ? `Two tasks share P${topPrio}; the head runs one tick, then rotates to the tail.`
        : 'The highest non-empty list wins. Blocking removes a task from the ready lists entirely.';
      document.getElementById('ready-log').textContent = readyLog;
    }

    // 4. Schedulability Calculator (utilization bound + exact RTA)
    const defaultRtaTasks = [
      { name: 'Task_Ctrl', T: 4, C: 1 },
      { name: 'Task_Sensor', T: 8, C: 2 },
      { name: 'Task_Log', T: 16, C: 4 }
    ];
    let rtaTasks = [];

    function resetRtaTasks() {
      rtaTasks = defaultRtaTasks.map(t => ({ ...t }));
      renderRta();
    }

    function updateRtaTask(index, field, value) {
      const next = Math.max(1, Math.min(32, Math.round(Number(value)) || 1));
      rtaTasks[index][field] = next;
      if (field === 'T' && rtaTasks[index].C > next) rtaTasks[index].C = next;
      if (field === 'C' && rtaTasks[index].C > rtaTasks[index].T) rtaTasks[index].C = rtaTasks[index].T;
      renderRta();
    }

    function analyzeRta() {
      const tasks = rtaTasks.map((t, i) => ({ ...t, idx: i })).sort((a, b) => a.T - b.T);
      const n = tasks.length;
      const U = tasks.reduce((acc, t) => acc + t.C / t.T, 0);
      const bound = n * (Math.pow(2, 1 / n) - 1);
      const rows = [];
      let schedulable = true;

      tasks.forEach((task, i) => {
        let R = task.C;
        let iterations = 0;
        for (; iterations < 50; iterations++) {
          const interference = tasks.slice(0, i).reduce((acc, hp) => acc + Math.ceil(R / hp.T) * hp.C, 0);
          const next = task.C + interference;
          if (next === R) break;
          R = next;
          if (R > task.T) break;
        }
        const ok = R <= task.T;
        if (!ok) schedulable = false;
        rows.push({ ...task, R, ok, prio: n - i });
      });

      return { tasks, U, bound, rows, schedulable };
    }

    function renderRta() {
      document.getElementById('rta-tasks').innerHTML = rtaTasks.map((t, i) => `
        <div class="p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
          <div class="flex items-center justify-between">
            <span class="font-mono text-label-sm text-light-on-surface font-bold">${t.name}</span>
            <span class="font-mono text-label-sm text-light-primary tabular-nums">U = ${((t.C / t.T) * 100).toFixed(1)}%</span>
          </div>
          <div class="grid grid-cols-2 gap-gutter-xs font-mono text-label-sm">
            <label class="flex items-center justify-between bg-light-surface-container-lowest border border-light-outline-variant rounded-sm px-gutter-xs py-0.5 gap-gutter-xs">
              <span class="text-light-on-surface-variant">T</span>
              <input type="number" min="1" max="32" value="${t.T}" oninput="updateRtaTask(${i}, 'T', this.value)" aria-label="${t.name} period" class="w-12 bg-transparent text-right text-light-on-surface font-bold focus:outline-none">
            </label>
            <label class="flex items-center justify-between bg-light-surface-container-lowest border border-light-outline-variant rounded-sm px-gutter-xs py-0.5 gap-gutter-xs">
              <span class="text-light-on-surface-variant">C</span>
              <input type="number" min="1" max="32" value="${t.C}" oninput="updateRtaTask(${i}, 'C', this.value)" aria-label="${t.name} execution time" class="w-12 bg-transparent text-right text-light-on-surface font-bold focus:outline-none">
            </label>
          </div>
        </div>`).join('');

      const analysis = analyzeRta();
      const badge = document.getElementById('rta-verdict-badge');
      badge.textContent = analysis.schedulable ? 'SCHEDULABLE' : 'UNSCHEDULABLE';
      badge.className = analysis.schedulable
        ? 'font-mono text-label-sm text-success font-bold'
        : 'font-mono text-label-sm text-light-error font-bold';

      document.getElementById('rta-metrics').innerHTML = [
        ['Utilization U', `${(analysis.U * 100).toFixed(1)}%`],
        ['RM bound', `${(analysis.bound * 100).toFixed(1)}%`],
        ['RM sufficient test', analysis.U <= analysis.bound ? 'PASS' : 'INCONCLUSIVE'],
        ['Exact RTA', analysis.schedulable ? 'PASS' : 'FAIL']
      ].map(([k, v], i) => `<div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">${k}</span>
          <span class="font-mono text-mono-md ${i >= 2 && (v === 'FAIL' || v === 'INCONCLUSIVE') ? 'text-light-error' : i >= 2 ? 'text-success' : 'text-light-on-surface'} font-bold tabular-nums">${v}</span>
        </div>`).join('');

      document.getElementById('rta-table').innerHTML = `
        <div class="grid grid-cols-12 gap-gutter-xs font-mono text-label-sm text-light-on-surface-variant">
          <span class="col-span-4">Task (RM order)</span><span class="col-span-2 text-right">C</span><span class="col-span-2 text-right">T</span><span class="col-span-2 text-right">R</span><span class="col-span-2 text-right">Verdict</span>
        </div>
        ${analysis.rows.map(r => `<div class="grid grid-cols-12 gap-gutter-xs font-mono text-label-sm items-center border-t border-light-outline-variant pt-gutter-xs">
          <span class="col-span-4 text-light-on-surface font-bold truncate">P${r.prio} ${r.name}</span>
          <span class="col-span-2 text-right text-light-on-surface tabular-nums">${r.C}</span>
          <span class="col-span-2 text-right text-light-on-surface tabular-nums">${r.T}</span>
          <span class="col-span-2 text-right ${r.ok ? 'text-light-primary' : 'text-light-error'} font-bold tabular-nums">${r.R}</span>
          <span class="col-span-2 text-right ${r.ok ? 'text-success' : 'text-light-error'} font-bold">${r.ok ? '✓ met' : '✗ miss'}</span>
        </div>`).join('')}`;

      document.getElementById('rta-log').textContent = analysis.schedulable
        ? `U = ${(analysis.U * 100).toFixed(1)}%. The RM bound is sufficient only, but RTA converges for every task: all response times ≤ their periods.`
        : `U = ${(analysis.U * 100).toFixed(1)}%. RTA found a task whose response time exceeds its period - fixed-priority RM cannot guarantee this set. EDF may still schedule it if U ≤ 100%.`;
    }

    resetReadyList();
    resetRtaTasks();
