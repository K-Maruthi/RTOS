/* TickZero - RTOS Internals, Scheduling & Real-Time Systems */
// 1. Live Preemptive Scheduler & ISR Simulator
    let currentPolicy = 'preemptive';
    let irqInjected = true;
    let playheadPos = 0;
    let playTimer = null;

    function togglePlayTrace() {
      const icon = document.getElementById('play-trace-icon');
      const label = document.getElementById('play-trace-label');
      if (playTimer) {
        clearInterval(playTimer);
        playTimer = null;
        icon.textContent = 'play_arrow';
        label.textContent = 'Run';
      } else {
        icon.textContent = 'pause';
        label.textContent = 'Pause';
        playTimer = setInterval(() => {
          playheadPos = (playheadPos + 4) % 100;
          renderTimeline();
        }, 140);
      }
    }

    function setPolicy(policy) {
      currentPolicy = policy;
      ['preemptive', 'roundrobin', 'cooperative'].forEach(p => {
        const btn = document.getElementById(`policy-${p}`);
        if (p === policy) {
          btn.setAttribute('aria-selected', 'true');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-mono text-label-sm transition-colors duration-state-change';
        } else {
          btn.setAttribute('aria-selected', 'false');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
        }
      });
      renderTimeline();
    }

    function toggleIrq() {
      irqInjected = !irqInjected;
      document.getElementById('irq-btn-label').textContent = irqInjected ? 'Clear CAN_RX IRQ' : 'Inject CAN_RX IRQ';
      renderTimeline();
    }

    function resetTrace() {
      if (playTimer) togglePlayTrace();
      playheadPos = 0;
      currentPolicy = 'preemptive';
      irqInjected = true;
      document.getElementById('irq-btn-label').textContent = 'Clear CAN_RX IRQ';
      setPolicy('preemptive');
    }

    function renderTimeline() {
      const container = document.getElementById('timeline-tracks');
      const badge = document.getElementById('latency-badge');
      const exp = document.getElementById('trace-explanation');
      const mWakeup = document.getElementById('metric-wakeup');
      const mCpu = document.getElementById('metric-cpu');
      const mSwitches = document.getElementById('metric-switches');

      let motorBlocks = [];
      let telemBlocks = [];
      let idleBlocks = [];

      if (!irqInjected) {
        telemBlocks = [{ start: 0, width: 62, label: 'RUN', color: 'bg-light-primary-container text-light-on-primary-container' }];
        idleBlocks = [{ start: 62, width: 38, label: 'WFI', color: 'bg-light-surface-container-high text-light-on-surface-variant' }];
      } else if (currentPolicy === 'preemptive') {
        motorBlocks = [{ start: 32, width: 31, label: 'RUN', color: 'bg-light-primary text-light-on-primary' }];
        telemBlocks = [
          { start: 0, width: 25, label: 'RUN', color: 'bg-light-primary-container text-light-on-primary-container' },
          { start: 63, width: 25, label: 'RESUME', color: 'bg-light-primary-container text-light-on-primary-container' }
        ];
        idleBlocks = [{ start: 88, width: 12, label: 'WFI', color: 'bg-light-surface-container-high text-light-on-surface-variant' }];
      } else if (currentPolicy === 'roundrobin') {
        motorBlocks = [
          { start: 32, width: 16, label: 'SLICE 1', color: 'bg-light-primary text-light-on-primary' },
          { start: 64, width: 15, label: 'SLICE 2', color: 'bg-light-primary text-light-on-primary' }
        ];
        telemBlocks = [
          { start: 0, width: 25, label: 'RUN', color: 'bg-light-primary-container text-light-on-primary-container' },
          { start: 48, width: 16, label: 'SLICE 1', color: 'bg-light-primary-container text-light-on-primary-container' },
          { start: 79, width: 14, label: 'SLICE 2', color: 'bg-light-primary-container text-light-on-primary-container' }
        ];
        idleBlocks = [{ start: 93, width: 7, label: 'WFI', color: 'bg-light-surface-container-high text-light-on-surface-variant' }];
      } else {
        motorBlocks = [{ start: 62, width: 31, label: 'DELAYED', color: 'bg-light-primary text-light-on-primary' }];
        telemBlocks = [
          { start: 0, width: 25, label: 'RUN', color: 'bg-light-primary-container text-light-on-primary-container' },
          { start: 32, width: 30, label: 'UNYIELDED', color: 'bg-light-primary-container text-light-on-primary-container' }
        ];
        idleBlocks = [{ start: 93, width: 7, label: 'WFI', color: 'bg-light-surface-container-high text-light-on-surface-variant' }];
      }

      const tracks = [
        { name: 'CAN_RX ISR', blocks: irqInjected ? [{ start: 25, width: 7, label: 'IRQ', color: 'bg-light-secondary text-light-on-secondary' }] : [] },
        { name: 'Task_Motor (P3)', blocks: motorBlocks },
        { name: 'Task_Telem (P2)', blocks: telemBlocks },
        { name: 'Task_Idle (P0)', blocks: idleBlocks }
      ];

      container.innerHTML = tracks.map(t => `
        <div class="grid grid-cols-12 items-center gap-gutter-sm">
          <span class="col-span-4 sm:col-span-3 font-mono text-label-sm text-light-on-surface truncate">${t.name}</span>
          <div class="col-span-8 sm:col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
            <div class="absolute inset-0 grid grid-cols-4 pointer-events-none">
              <div class="border-r border-light-outline-variant opacity-40"></div>
              <div class="border-r border-light-outline-variant opacity-40"></div>
              <div class="border-r border-light-outline-variant opacity-40"></div>
              <div></div>
            </div>
            ${t.blocks.map(b => `<div class="absolute top-1 bottom-1 rounded-sm ${b.color} flex items-center justify-center font-mono text-label-sm overflow-hidden" style="left:${b.start}%;width:${b.width}%"><span>${b.label}</span></div>`).join('')}
            ${playTimer ? `<div class="absolute top-0 bottom-0 w-0.5 bg-light-secondary pointer-events-none" style="left:${playheadPos}%"></div>` : ''}
          </div>
        </div>
      `).join('');

      if (!irqInjected) {
        badge.textContent = 'No IRQ active · Task_Telem runs to completion';
        badge.className = 'font-mono text-label-sm text-light-on-surface-variant tabular-nums';
        mWakeup.textContent = '—';
        mCpu.textContent = '62%';
        mSwitches.textContent = '1';
        exp.textContent = 'Without an external CAN_RX interrupt, Task_Telemetry (P2) runs until it yields, then Task_Idle (P0) enters WFI sleep.';
      } else if (currentPolicy === 'preemptive') {
        badge.textContent = 'ISR → Task_Motor wakeup: 1.42 µs (bounded)';
        badge.className = 'font-mono text-label-sm text-light-primary tabular-nums';
        mWakeup.textContent = '1.42 µs';
        mCpu.textContent = '88%';
        mSwitches.textContent = '4';
        exp.textContent = 'In preemptive mode, CAN_RX_ISR posts the semaphore and triggers PendSV, immediately preempting Task_Telemetry (P2) to run Task_Motor (P3).';
      } else if (currentPolicy === 'roundrobin') {
        badge.textContent = 'Time-sliced 1.2ms quanta · 6 context switches';
        badge.className = 'font-mono text-label-sm text-light-primary tabular-nums';
        mWakeup.textContent = '1.42 µs';
        mCpu.textContent = '93%';
        mSwitches.textContent = '6';
        exp.textContent = 'In round-robin mode with equal-priority ready tasks, SysTick rotates execution every quantum, trading extra context switches for fairness.';
      } else {
        badge.textContent = 'ISR → Task_Motor wakeup: 2.48 ms (delayed until yield)';
        badge.className = 'font-mono text-label-sm text-light-secondary tabular-nums';
        mWakeup.textContent = '2.48 ms';
        mCpu.textContent = '93%';
        mSwitches.textContent = '3';
        exp.textContent = 'In cooperative mode, Task_Motor (P3) stays Ready while Task_Telemetry (P2) finishes its slice—introducing unbounded jitter.';
      }
    }

    // 2. Curriculum Track Filter
    function filterModules(track, btn) {
      document.querySelectorAll('.track-chip').forEach(c => {
        c.setAttribute('aria-pressed', 'false');
        c.className = 'track-chip px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-mono text-label-sm transition-colors duration-state-change hover:border-light-primary';
      });
      btn.setAttribute('aria-pressed', 'true');
      btn.className = 'track-chip px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change';

      document.querySelectorAll('.module-card').forEach(card => {
        if (track === 'all' || card.dataset.track === track) {
          card.classList.remove('hidden');
        } else {
          card.classList.add('hidden');
        }
      });
    }

    renderTimeline();

    // 3. Module 00 - Jitter Visualizer (Linux GPOS vs RTOS release scatter)
    let jitterMode = 'rtos';
    let jitterRun = 0;

    const jitterProfiles = {
      rtos: {
        label: 'FreeRTOS',
        base: 14,
        spread: 22,
        spikeChance: 0.06,
        spike: 60,
        log: 'SysTick → xTaskIncrementTick() → pxReadyTasksLists[3] → PendSV. Worst case is bounded by the longest interrupt-masking region.',
        summary: 'Bounded release latency: priority preemption and a fixed tick keep every job close to its period.'
      },
      linux: {
        label: 'Linux GPOS',
        base: 700,
        spread: 1600,
        spikeChance: 0.3,
        spike: 9000,
        log: 'hrtimer expires → CFS picks the next task → page fault / IRQ work → task finally runs. No deadline guarantee.',
        summary: 'Best-effort latency: timer coalescing, faults and competing processes push releases by milliseconds.'
      }
    };

    // Small deterministic PRNG so each re-sample is reproducible and stable.
    function mulberry32(seed) {
      return function () {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function jitterSamples(mode, run) {
      const profile = jitterProfiles[mode];
      const rand = mulberry32(0x9e3779b9 ^ (run * 2654435761) ^ (mode === 'rtos' ? 0x1234 : 0x5678));
      return Array.from({ length: 10 }, () => {
        let value = profile.base + rand() * profile.spread;
        if (rand() < profile.spikeChance) value += profile.spike * (0.4 + rand() * 0.9);
        return Math.round(value);
      });
    }

    function formatLatency(us) {
      return us >= 1000 ? (us / 1000).toFixed(2) + ' ms' : us + ' µs';
    }

    function setJitterMode(mode) {
      jitterMode = mode;
      ['linux', 'rtos'].forEach(m => {
        const btn = document.getElementById(`jitter-tab-${m}`);
        if (m === mode) {
          btn.setAttribute('aria-selected', 'true');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change';
        } else {
          btn.setAttribute('aria-selected', 'false');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
        }
      });
      renderJitter();
    }

    function resampleJitter() {
      jitterRun++;
      renderJitter();
    }

    function renderJitter() {
      const profile = jitterProfiles[jitterMode];
      const samples = jitterSamples(jitterMode, jitterRun);

      document.getElementById('jitter-mode-badge').textContent = profile.label;
      document.getElementById('jitter-log').textContent = profile.log;

      document.getElementById('jitter-ticks').innerHTML =
        '<div class="absolute left-0 right-0 top-1/2 h-px bg-light-outline-variant opacity-50"></div>' +
        samples.map((_, i) => {
          const left = (i + 0.5) * 10;
          return `<div class="absolute top-0 bottom-0 border-l border-light-outline-variant opacity-40" style="left:${left}%"></div>
            <span class="absolute bottom-1 -translate-x-1/2 font-mono text-label-sm text-light-on-surface-variant tabular-nums opacity-70" style="left:${left}%">${i}</span>`;
        }).join('');

      document.getElementById('jitter-scatter').innerHTML = samples.map((us, i) => {
        const expected = (i + 0.5) * 10;
        const actual = Math.min(expected + us / 1000, 99.4);
        const missed = us >= 10000;
        const late = us >= 2000;
        const tone = missed ? 'bg-light-error' : late ? 'bg-light-secondary' : 'bg-light-primary';
        return `<div class="absolute top-1/2 -translate-y-1/2 h-0.5 ${tone} opacity-60" style="left:${expected}%;width:${Math.max(actual - expected, 0.25)}%"></div>
          <div class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full ${tone} ring-2 ring-light-surface-container-lowest" style="left:${actual}%" title="Release #${i + 1}: ${formatLatency(us)} after the tick"></div>`;
      }).join('');

      const mean = Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
      const worst = Math.max(...samples);
      const misses = samples.filter(s => s >= 10000).length;
      const sigma = Math.round(Math.sqrt(samples.reduce((a, b) => a + (b - mean) ** 2, 0) / samples.length));

      document.getElementById('jitter-metrics').innerHTML = [
        ['Mean latency', formatLatency(mean)],
        ['Worst case', formatLatency(worst)],
        ['Jitter (σ)', formatLatency(sigma)],
        ['Deadline misses', `${misses} / 10`]
      ].map(([k, v], i) => `<div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">${k}</span>
          <span class="font-mono text-mono-md ${i === 3 && misses > 0 ? 'text-light-error' : 'text-light-on-surface'} font-bold tabular-nums">${v}</span>
        </div>`).join('');

      document.getElementById('jitter-verdict').textContent = misses > 0
        ? `${profile.summary} In this run ${misses} of 10 releases started after their 10 ms deadline (worst case ${formatLatency(worst)}).`
        : `${profile.summary} In this run no release missed its 10 ms deadline (worst case ${formatLatency(worst)}).`;
    }

    renderJitter();
