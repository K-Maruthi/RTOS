/* TickZero - Track 06: AMP & SMP Multi-Core Kernels */
// 1. AMP vs SMP Core-Pinning Simulator
    const mcConfigs = {
      smp: {
        title: 'SMP Global Ready List',
        badge: '2 task migrations',
        desc: 'In unconstrained SMP, Task_Motor migrates between Core 0 and Core 1 depending on which core finishes first—maximizing throughput but causing L1 cache misses.',
        affinity: 'Affinity: Any Core (0b11)',
        cfgTag: 'configUSE_CORE_AFFINITY = 0',
        code: `xTaskCreate(vMotorTask, "Motor", 512, NULL, 3, NULL);\n// Scheduler dispatches to first idle core`,
        metrics: [
          { k: 'L1 Cache Hit', v: '78% (Cold)' },
          { k: 'Jitter', v: '±4.2 µs' }
        ],
        tracks: [
          { core: 'Core 0 (CPU0)', blocks: [{ s: 0, w: 30, l: 'Motor', c: 'bg-light-primary text-light-on-primary' }, { s: 30, w: 45, l: 'Telemetry', c: 'bg-light-primary-container text-light-on-primary-container' }, { s: 75, w: 25, l: 'Logging', c: 'bg-light-secondary text-light-on-secondary' }] },
          { core: 'Core 1 (CPU1)', blocks: [{ s: 0, w: 35, l: 'Sensor', c: 'bg-light-primary-container text-light-on-primary-container' }, { s: 35, w: 30, l: 'Motor (MIG)', c: 'bg-light-primary text-light-on-primary' }, { s: 65, w: 35, l: 'Idle WFI', c: 'bg-light-surface-container-high text-light-on-surface-variant' }] }
        ]
      },
      pinned: {
        title: 'SMP with Hard Core-Pinning',
        badge: '0 migrations · Warm L1',
        desc: 'Pinning Task_Motor to Core 0 via vTaskCoreAffinitySet(0x01) keeps its PID state hot in Core 0 L1D cache and isolates it from Core 1 background work.',
        affinity: 'Task_Motor → Core 0 (0b01)',
        cfgTag: 'configUSE_CORE_AFFINITY = 1',
        code: `vTaskCoreAffinitySet(xMotorHandle, (1U << 0));\n// Task_Motor runs exclusively on Core 0`,
        metrics: [
          { k: 'L1 Cache Hit', v: '98% (Warm)' },
          { k: 'Jitter', v: '±0.4 µs' }
        ],
        tracks: [
          { core: 'Core 0 (RT)', blocks: [{ s: 0, w: 28, l: 'Motor', c: 'bg-light-primary text-light-on-primary' }, { s: 28, w: 22, l: 'WFI', c: 'bg-light-surface-container-high text-light-on-surface-variant' }, { s: 50, w: 28, l: 'Motor', c: 'bg-light-primary text-light-on-primary' }, { s: 78, w: 22, l: 'WFI', c: 'bg-light-surface-container-high text-light-on-surface-variant' }] },
          { core: 'Core 1 (App)', blocks: [{ s: 0, w: 45, l: 'Telemetry', c: 'bg-light-primary-container text-light-on-primary-container' }, { s: 45, w: 55, l: 'Logging + Net', c: 'bg-light-secondary text-light-on-secondary' }] }
        ]
      },
      amp: {
        title: 'AMP Asymmetric Dual-Kernel',
        badge: 'Separate OS instances',
        desc: 'Core 0 runs a bare-metal / FreeRTOS safety loop while Core 1 runs Zephyr or Linux. Cores share zero kernel locks and communicate only over RPMsg shared memory.',
        affinity: 'Zero shared kernel state',
        cfgTag: 'AMP · RPMsg / OpenAMP',
        code: `// Core 0: Hard-RT FreeRTOS (SRAM0)\n// Core 1: Network Stack (SRAM1)\nrpmsg_send(&ept, &motor_telem, 32);`,
        metrics: [
          { k: 'L1 Cache Hit', v: '99% (Isolated)' },
          { k: 'Fault Isolation', v: 'Hardware' }
        ],
        tracks: [
          { core: 'Core 0 (RTOS)', blocks: [{ s: 0, w: 35, l: 'Motor Control', c: 'bg-light-primary text-light-on-primary' }, { s: 35, w: 30, l: 'Safety Mon', c: 'bg-light-primary text-light-on-primary' }, { s: 65, w: 35, l: 'Motor Control', c: 'bg-light-primary text-light-on-primary' }] },
          { core: 'Core 1 (Host)', blocks: [{ s: 0, w: 55, l: 'TLS / MQTT Stack', c: 'bg-light-secondary text-light-on-secondary' }, { s: 55, w: 45, l: 'RPMsg RX', c: 'bg-light-primary-container text-light-on-primary-container' }] }
        ]
      }
    };

    function setMcMode(mode) {
      ['smp', 'pinned', 'amp'].forEach(m => {
        const btn = document.getElementById(`mc-tab-${m}`);
        if (m === mode) {
          btn.setAttribute('aria-selected', 'true');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change';
        } else {
          btn.setAttribute('aria-selected', 'false');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
        }
      });

      const c = mcConfigs[mode];
      document.getElementById('mc-title').textContent = c.title;
      document.getElementById('mc-badge').textContent = c.badge;
      document.getElementById('mc-desc').textContent = c.desc;
      document.getElementById('mc-affinity-badge').textContent = c.affinity;
      document.getElementById('mc-cfg-tag').textContent = c.cfgTag;
      document.getElementById('mc-code').textContent = c.code;

      document.getElementById('mc-tracks').innerHTML = c.tracks.map(t => `
        <div class="grid grid-cols-12 items-center gap-gutter-sm">
          <span class="col-span-3 font-mono text-label-sm text-light-on-surface truncate">${t.core}</span>
          <div class="col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
            ${t.blocks.map(b => `<div class="absolute top-1 bottom-1 rounded-sm ${b.c} font-mono text-label-sm flex items-center justify-center overflow-hidden" style="left:${b.s}%;width:${b.w}%"><span class="truncate px-1">${b.l}</span></div>`).join('')}
          </div>
        </div>
      `).join('');

      document.getElementById('mc-metrics').innerHTML = c.metrics.map(m => `
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">${m.k}</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold">${m.v}</span>
        </div>
      `).join('');
    }

    // 2. Spinlock Contention & MESI Cache Coherency
    let spinOwner = null;
    let spinWaiter = null;
    let busInvalidations = 0;
    let spinLog = 'Spinlock word = 0x00 (Shared across Core 0 & Core 1 L1D).';

    function spinAcquire(core) {
      if (spinOwner === null) {
        spinOwner = core;
        busInvalidations++;
        spinLog = `Core ${core} executed STREX -> acquired lock! Other core's L1D line invalidated (MESI: Modified).`;
      } else if (spinOwner === core) {
        spinLog = `Core ${core} already holds lock! Re-acquiring without recursion check would deadlock.`;
      } else {
        spinWaiter = core;
        busInvalidations++;
        spinLog = `Core ${core} spinning in WFE loop on xKernelLock while Core ${spinOwner} holds critical section.`;
      }
      renderSpin();
    }

    function spinRelease() {
      if (spinOwner === null) {
        spinLog = 'Release() ignored: spinlock is already free.';
      } else {
        const prev = spinOwner;
        if (spinWaiter !== null) {
          spinOwner = spinWaiter;
          spinWaiter = null;
          busInvalidations++;
          spinLog = `Core ${prev} executed DMB + STR 0 + SEV -> Core ${spinOwner} woke and acquired lock!`;
        } else {
          spinOwner = null;
          spinLog = `Core ${prev} executed DMB + STR 0 -> spinlock free (0x00).`;
        }
      }
      renderSpin();
    }

    function resetSpin() {
      spinOwner = null;
      spinWaiter = null;
      busInvalidations = 0;
      spinLog = 'Spinlock word = 0x00 (Shared across Core 0 & Core 1 L1D).';
      renderSpin();
    }

    function renderSpin() {
      const pill = document.getElementById('spin-status-pill');
      if (spinOwner === null) {
        pill.textContent = 'LOCK FREE (0x00)';
        pill.className = 'font-mono text-label-sm text-success bg-light-surface-container-low border border-light-outline-variant px-gutter-sm py-gutter-xs rounded-sm self-start md:self-auto';
      } else if (spinWaiter !== null) {
        pill.textContent = `CONTENTION · C${spinWaiter} SPINNING`;
        pill.className = 'font-mono text-label-sm text-light-error bg-light-error-container border border-light-error px-gutter-sm py-gutter-xs rounded-sm self-start md:self-auto font-bold';
      } else {
        pill.textContent = `HELD BY CORE ${spinOwner}`;
        pill.className = 'font-mono text-label-sm text-light-secondary bg-light-surface-container-low border border-light-outline-variant px-gutter-sm py-gutter-xs rounded-sm self-start md:self-auto font-bold';
      }

      document.getElementById('spin-cores-grid').innerHTML = [0, 1].map(c => {
        const isOwner = spinOwner === c;
        const isSpinning = spinWaiter === c;
        const mesi = isOwner ? 'M (Modified)' : spinOwner !== null ? 'I (Invalidated)' : 'S (Shared)';
        const stateText = isOwner ? 'CRITICAL SECTION' : isSpinning ? 'SPINNING (WFE)' : 'IDLE / THREAD';
        const boxCls = isOwner
          ? 'bg-light-primary text-light-on-primary border-light-primary'
          : isSpinning
            ? 'bg-light-secondary text-light-on-secondary border-light-secondary'
            : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant';
        return `
          <div class="p-gutter-md rounded border flex flex-col gap-gutter-xs ${boxCls}">
            <div class="flex items-center justify-between font-mono text-label-sm">
              <span class="font-bold">Core ${c}</span>
              <span>MESI: ${mesi}</span>
            </div>
            <span class="font-mono text-mono-md font-bold">${stateText}</span>
          </div>
        `;
      }).join('');

      document.getElementById('spin-bus-badge').textContent = `${busInvalidations} bus invalidation${busInvalidations === 1 ? '' : 's'}`;
      document.getElementById('spin-metrics').innerHTML = `
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">Lock Owner</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold">${spinOwner !== null ? `Core ${spinOwner}` : 'None'}</span>
        </div>
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">Contending Core</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold">${spinWaiter !== null ? `Core ${spinWaiter} (Busy)` : 'None'}</span>
        </div>
      `;
      document.getElementById('spin-log').textContent = spinLog;
    }

    // 3. IPI & Mailbox Trace
    function triggerIpi(kind) {
      const tracksEl = document.getElementById('ipi-tracks');
      const latBadge = document.getElementById('ipi-latency-badge');
      const noteEl = document.getElementById('ipi-note');
      const tagEl = document.getElementById('ipi-mode-tag');
      const codeEl = document.getElementById('ipi-code');

      if (kind === 'yield') {
        latBadge.textContent = 'IPI Latency: 180 ns';
        tagEl.textContent = 'SMP Reschedule';
        noteEl.textContent = 'Core 0 writes GICD_SGIR to raise SGI #0 on Core 1. Core 1 exits WFI and runs PendSV to switch to the newly unblocked high-priority task.';
        codeEl.textContent = `// Triggered by Core 0 xTaskNotifyGive()\nGICD->SGIR = (1U << 16) | 0x00; // SGI #0 -> CPU1\n// Core 1 enters SGI0_Handler -> PendSV`;
        tracksEl.innerHTML = `
          <div class="grid grid-cols-12 items-center gap-gutter-sm">
            <span class="col-span-3 font-mono text-label-sm text-light-on-surface">Core 0</span>
            <div class="col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm flex items-center justify-center" style="left:4%;width:24%">Notify + SGIR</div>
            </div>
          </div>
          <div class="grid grid-cols-12 items-center gap-gutter-sm">
            <span class="col-span-3 font-mono text-label-sm text-light-secondary">GIC SGI #0</span>
            <div class="col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-secondary text-light-on-secondary font-mono text-label-sm flex items-center justify-center" style="left:28%;width:10%">IPI</div>
            </div>
          </div>
          <div class="grid grid-cols-12 items-center gap-gutter-sm">
            <span class="col-span-3 font-mono text-label-sm text-light-on-surface">Core 1</span>
            <div class="col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-surface-container-high text-light-on-surface-variant font-mono text-label-sm flex items-center justify-center" style="left:4%;width:34%">WFI Sleep</div>
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm flex items-center justify-center" style="left:38%;width:54%">Task_High (P3)</div>
            </div>
          </div>
        `;
      } else {
        latBadge.textContent = 'Doorbell: 320 ns';
        tagEl.textContent = 'AMP Shared Mailbox';
        noteEl.textContent = 'In AMP mode, Core 0 writes a descriptor to shared uncached SRAM, executes a DSB barrier, and rings the hardware IPCC/MU doorbell to wake Core 1.';
        codeEl.textContent = `// AMP Core 0 -> Core 1 Mailbox\nshm_ring[tail] = msg;\n__DSB();               // Flush write buffer\nIPCC->C1SCR = BIT(0);  // Ring HW doorbell`;
        tracksEl.innerHTML = `
          <div class="grid grid-cols-12 items-center gap-gutter-sm">
            <span class="col-span-3 font-mono text-label-sm text-light-on-surface">Core 0 (RTOS)</span>
            <div class="col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm flex items-center justify-center" style="left:4%;width:30%">Write SHM + DSB</div>
            </div>
          </div>
          <div class="grid grid-cols-12 items-center gap-gutter-sm">
            <span class="col-span-3 font-mono text-label-sm text-light-secondary">IPCC Doorbell</span>
            <div class="col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-secondary text-light-on-secondary font-mono text-label-sm flex items-center justify-center" style="left:34%;width:12%">IRQ</div>
            </div>
          </div>
          <div class="grid grid-cols-12 items-center gap-gutter-sm">
            <span class="col-span-3 font-mono text-label-sm text-light-on-surface">Core 1 (Host)</span>
            <div class="col-span-9 h-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm relative overflow-hidden">
              <div class="absolute top-1 bottom-1 rounded-sm bg-light-primary-container text-light-on-primary-container font-mono text-label-sm flex items-center justify-center" style="left:46%;width:48%">RPMsg Callback</div>
            </div>
          </div>
        `;
      }
    }

    setMcMode('smp');
    resetSpin();
    triggerIpi('yield');
