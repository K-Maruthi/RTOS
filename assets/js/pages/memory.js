/* TickZero - Track 04: Static Memory & Stack Safety */
// 1. MPU Region Partitioning & Fault Trap Simulator
    let mpuPriv = 'unpriv';
    let mpuActiveRegion = 1;
    const mpuRegions = [
      { id: 0, name: 'Flash (.text)', range: '0x0800_0000 – 0x0803_FFFF', ap: 'Priv RO / Unpriv RO', xn: false, tag: 'flash' },
      { id: 1, name: 'Kernel TCBs & Lists', range: '0x2000_0000 – 0x2000_0FFF', ap: 'Priv RW / Unpriv None', xn: true, tag: 'kernel' },
      { id: 2, name: 'Task_Sensor Stack', range: '0x2000_3000 – 0x2000_31FF', ap: 'Priv RW / Unpriv RW', xn: true, tag: 'stack' },
      { id: 3, name: 'Shared Telemetry', range: '0x2000_4000 – 0x2000_43FF', ap: 'Priv RW / Unpriv RO', xn: true, tag: 'shared' }
    ];

    function setMpuMode(mode) {
      mpuPriv = mode;
      ['unpriv', 'priv'].forEach(m => {
        const btn = document.getElementById(`mpu-mode-${m}`);
        if (m === mode) {
          btn.setAttribute('aria-selected', 'true');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change';
        } else {
          btn.setAttribute('aria-selected', 'false');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
        }
      });
      document.getElementById('mpu-priv-badge').textContent = mode === 'unpriv' ? 'CONTROL.nPRIV = 1' : 'CONTROL.nPRIV = 0';
      probeMpu('stack');
    }

    function probeMpu(target) {
      let granted = true;
      let faultCode = 'CFSR = 0x00';
      let rbar = '0x2000_3012';
      let rasr = 'AP=011 · XN=1';
      let log = '';

      if (target === 'flash') {
        mpuActiveRegion = 0;
        rbar = '0x0800_0010';
        rasr = 'AP=110 · XN=0';
        granted = true;
        log = 'Instruction fetch from Flash 0x0800_1200 permitted (RO, XN=0).';
      } else if (target === 'stack') {
        mpuActiveRegion = 2;
        rbar = '0x2000_3012';
        rasr = 'AP=011 · XN=1';
        granted = true;
        log = 'Write to Task_Sensor stack 0x2000_31C0 permitted (Priv/Unpriv RW).';
      } else if (target === 'kernel') {
        mpuActiveRegion = 1;
        rbar = '0x2000_0011';
        rasr = 'AP=001 · XN=1';
        if (mpuPriv === 'unpriv') {
          granted = false;
          faultCode = 'CFSR = 0x82 (DACCVIOL)';
          log = 'TRAP! Unprivileged write to Kernel TCB 0x2000_0400 blocked by Region 1 (AP=001).';
        } else {
          granted = true;
          log = 'Privileged kernel write to TCB 0x2000_0400 permitted (nPRIV=0).';
        }
      } else if (target === 'xn') {
        mpuActiveRegion = 2;
        rbar = '0x2000_3012';
        rasr = 'AP=011 · XN=1';
        granted = false;
        faultCode = 'CFSR = 0x01 (IACCVIOL)';
        log = 'TRAP! Instruction fetch from SRAM stack blocked by Execute-Never (XN=1) bit.';
      }

      document.getElementById('mpu-region-list').innerHTML = mpuRegions.map(r => {
        const active = r.id === mpuActiveRegion;
        return `
          <div class="p-gutter-sm rounded-sm border flex flex-wrap items-center justify-between gap-gutter-sm font-mono text-label-sm ${active ? 'bg-light-surface-variant border-light-primary text-light-on-surface' : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant'}">
            <div class="flex items-center gap-gutter-sm">
              <span class="font-bold text-light-on-surface">R${r.id}</span>
              <span class="font-bold">${r.name}</span>
            </div>
            <div class="flex items-center gap-gutter-md tabular-nums">
              <span>${r.range}</span>
              <span class="${active ? 'text-light-primary font-bold' : ''}">${r.ap}${r.xn ? ' · XN' : ''}</span>
            </div>
          </div>
        `;
      }).join('');

      const verdictEl = document.getElementById('mpu-verdict-badge');
      verdictEl.textContent = granted ? 'ACCESS GRANTED' : 'MemManage FAULT';
      verdictEl.className = granted ? 'font-mono text-label-sm text-success font-bold' : 'font-mono text-label-sm text-light-error font-bold';

      document.getElementById('mpu-fault-code').textContent = faultCode;
      document.getElementById('mpu-log').textContent = log;
      document.getElementById('mpu-reg-grid').innerHTML = `
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">MPU_RBAR</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">${rbar}</span>
        </div>
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">MPU_RASR</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold">${rasr}</span>
        </div>
      `;
    }

    // 2. Stack Watermark & Canary Overflow Visualizer
    let stackFrames = [{ name: 'Task_Control()', size: 128 }];
    const stackTotal = 512;

    function pushStackFrame(name, size) {
      stackFrames.push({ name, size });
      renderStack();
    }

    function resetStack() {
      stackFrames = [{ name: 'Task_Control()', size: 128 }];
      renderStack();
    }

    function renderStack() {
      const used = stackFrames.reduce((a, f) => a + f.size, 0);
      const overflow = used > stackTotal;
      const free = Math.max(0, stackTotal - used);

      document.getElementById('stack-hwm-badge').textContent = overflow
        ? `OVERFLOW (+${used - stackTotal} B)`
        : `High-Water Mark: ${free} B free`;
      document.getElementById('stack-hwm-badge').className = overflow
        ? 'font-mono text-label-sm text-light-error bg-light-error-container border border-light-error px-gutter-sm py-gutter-xs rounded-sm tabular-nums font-bold'
        : 'font-mono text-label-sm text-light-primary bg-light-surface-container-low border border-light-outline-variant px-gutter-sm py-gutter-xs rounded-sm tabular-nums';

      const canaryPill = document.getElementById('stack-canary-pill');
      canaryPill.textContent = overflow ? 'CANARY CORRUPTED!' : 'CANARY INTACT';
      canaryPill.className = overflow ? 'font-mono text-label-sm text-light-error font-bold' : 'font-mono text-label-sm text-success font-bold';

      const barEl = document.getElementById('stack-bar-container');
      const freePct = (free / stackTotal) * 100;
      const usedCapped = Math.min(used, stackTotal);
      const usedPct = (usedCapped / stackTotal) * 100;

      barEl.innerHTML = `
        <div class="h-full rounded-sm font-mono text-label-sm flex items-center justify-center px-2 ${overflow ? 'bg-light-error text-light-on-error' : 'bg-light-secondary text-light-on-secondary'}" style="width:10%">${overflow ? 'TRAP' : '0xA5'}</div>
        ${free > 0 ? `<div class="h-full rounded-sm bg-light-surface-container-low text-light-on-surface-variant font-mono text-label-sm flex items-center justify-center overflow-hidden" style="width:${freePct * 0.9}%"><span>${free}B 0xA5A5</span></div>` : ''}
        <div class="h-full rounded-sm ${overflow ? 'bg-light-error text-light-on-error' : 'bg-light-primary text-light-on-primary'} font-mono text-label-sm flex items-center justify-center overflow-hidden" style="width:${usedPct * 0.9}%"><span class="truncate px-1">${used}B Active</span></div>
      `;

      document.getElementById('stack-frame-legend').innerHTML = stackFrames.map(f =>
        `<span class="px-gutter-xs py-0.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant">${f.name}</span>`
      ).join('');

      document.getElementById('stack-telemetry-grid').innerHTML = `
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">Peak Stack Used</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">${used} / ${stackTotal} B</span>
        </div>
        <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">Canary Word [0..3]</span>
          <span class="font-mono text-mono-md ${overflow ? 'text-light-error' : 'text-light-on-surface'} font-bold">${overflow ? '0xDEAD_BEEF' : '0xA5A5_A5A5'}</span>
        </div>
      `;

      document.getElementById('stack-hook-status').textContent = overflow ? 'FAULT' : 'OK';
      document.getElementById('stack-log').textContent = overflow
        ? `vApplicationStackOverflowHook(xTask, "Task_Control") triggered! Overran limit by ${used - stackTotal} bytes.`
        : `uxTaskGetStackHighWaterMark() = ${free} bytes untouched (${((used / stackTotal) * 100).toFixed(0)}% depth).`;
    }

    // 3. Fixed-Block Pool vs Dynamic Heap Allocator
    let allocMode = 'pool';
    let poolBlocks = [true, true, false, false, false, false, false, false];
    let heapBlocks = [
      { id: 1, size: 64, free: false },
      { id: 2, size: 64, free: true },
      { id: 3, size: 64, free: false },
      { id: 4, size: 64, free: true },
      { id: 5, size: 256, free: true }
    ];
    let allocLog = 'Static block pool initialized (8 × 64B blocks).';

    function setAllocMode(mode) {
      allocMode = mode;
      ['pool', 'heap'].forEach(m => {
        const btn = document.getElementById(`alloc-tab-${m}`);
        if (m === mode) {
          btn.setAttribute('aria-selected', 'true');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change';
        } else {
          btn.setAttribute('aria-selected', 'false');
          btn.className = 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
        }
      });
      resetAlloc();
    }

    function resetAlloc() {
      poolBlocks = [true, true, false, false, false, false, false, false];
      heapBlocks = [
        { id: 1, size: 64, free: false },
        { id: 2, size: 64, free: true },
        { id: 3, size: 64, free: false },
        { id: 4, size: 64, free: true },
        { id: 5, size: 256, free: true }
      ];
      allocLog = allocMode === 'pool'
        ? 'Static block pool ready: 2 / 8 blocks allocated (O(1) free-list).'
        : 'heap_4 arena ready: 384B free across 3 non-contiguous holes.';
      renderAlloc();
    }

    function allocAction(act) {
      if (allocMode === 'pool') {
        if (act === 'alloc32' || act === 'alloc96') {
          const idx = poolBlocks.indexOf(false);
          if (idx === -1) {
            allocLog = 'Pool_Alloc() -> NULL (all 8 static blocks in use).';
          } else if (act === 'alloc96') {
            allocLog = 'Pool_Alloc(96B) -> rejected at compile time (> 64B block size).';
          } else {
            poolBlocks[idx] = true;
            allocLog = `Pool_Alloc(32B) -> popped Block #${idx} in 14 cycles (O(1)).`;
          }
        } else if (act === 'freeEven') {
          poolBlocks = poolBlocks.map((used, idx) => (idx % 2 === 0 ? false : used));
          allocLog = 'Pool_Free() -> returned even blocks to free-list (0 fragmentation).';
        }
      } else {
        if (act === 'alloc32' || act === 'alloc96') {
          const need = act === 'alloc32' ? 32 : 96;
          const holeIdx = heapBlocks.findIndex(b => b.free && b.size >= need);
          if (holeIdx === -1) {
            allocLog = `pvPortMalloc(${need}B) -> NULL! External fragmentation blocked allocation.`;
          } else {
            const hole = heapBlocks[holeIdx];
            const rem = hole.size - need;
            const newSegs = [{ id: Date.now(), size: need, free: false }];
            if (rem > 0) newSegs.push({ id: Date.now() + 1, size: rem, free: true });
            heapBlocks.splice(holeIdx, 1, ...newSegs);
            allocLog = `pvPortMalloc(${need}B) -> walked free list & split ${hole.size}B hole.`;
          }
        } else if (act === 'freeEven') {
          let toggled = 0;
          heapBlocks.forEach((b, i) => {
            if (!b.free && i % 2 === 0) {
              b.free = true;
              toggled++;
            }
          });
          allocLog = `vPortFree() -> freed ${toggled} block(s), leaving scattered holes.`;
        }
      }
      renderAlloc();
    }

    function renderAlloc() {
      const badge = document.getElementById('alloc-badge');
      const title = document.getElementById('alloc-title');
      const status = document.getElementById('alloc-status-badge');
      const arena = document.getElementById('alloc-arena');
      const note = document.getElementById('alloc-note');
      const wcet = document.getElementById('alloc-wcet-badge');
      const metrics = document.getElementById('alloc-metrics');
      const isrBadge = document.getElementById('alloc-isr-badge');

      if (allocMode === 'pool') {
        const usedCount = poolBlocks.filter(Boolean).length;
        badge.textContent = 'Static Pool';
        title.textContent = '512 B Arena (8 Fixed 64B Blocks)';
        status.textContent = '0% fragmented';
        status.className = 'font-mono text-label-sm text-success font-bold tabular-nums';
        wcet.textContent = 'O(1) · 14 cycles';
        isrBadge.textContent = 'ISR-safe';
        note.textContent = 'Fixed-block pools pop a pointer from a singly-linked free list in constant time—immune to external fragmentation and safe for safety-critical systems.';

        arena.innerHTML = `
          <div class="grid grid-cols-4 gap-gutter-xs">
            ${poolBlocks.map((used, idx) => `
              <div class="h-12 rounded-sm border font-mono text-label-sm flex flex-col items-center justify-center ${used ? 'bg-light-primary text-light-on-primary border-light-primary' : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant'}">
                <span class="font-bold">BLK ${idx}</span>
                <span>${used ? 'USED (64B)' : 'FREE'}</span>
              </div>
            `).join('')}
          </div>
        `;

        metrics.innerHTML = `
          <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
            <span class="font-mono text-label-sm text-light-on-surface-variant">Blocks Free</span>
            <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">${8 - usedCount} / 8</span>
          </div>
          <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
            <span class="font-mono text-label-sm text-light-on-surface-variant">Largest Contiguous</span>
            <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">64 B (Fixed)</span>
          </div>
        `;
      } else {
        const freeTotal = heapBlocks.filter(b => b.free).reduce((a, b) => a + b.size, 0);
        const maxHole = Math.max(0, ...heapBlocks.filter(b => b.free).map(b => b.size));
        const fragPct = freeTotal > 0 ? Math.round((1 - maxHole / freeTotal) * 100) : 0;

        badge.textContent = 'heap_4';
        title.textContent = '512 B Dynamic Heap (Variable Splits)';
        status.textContent = `${fragPct}% fragmented`;
        status.className = fragPct > 30 ? 'font-mono text-label-sm text-light-error font-bold tabular-nums' : 'font-mono text-label-sm text-light-secondary font-bold tabular-nums';
        wcet.textContent = 'O(N) · Unbounded';
        isrBadge.textContent = 'Not ISR-safe';
        note.textContent = 'Dynamic heaps split and coalesce variable blocks. Even with plenty of total free RAM, a large request fails if no single contiguous hole fits.';

        arena.innerHTML = `
          <div class="h-12 w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-1 flex items-center gap-0.5 overflow-hidden">
            ${heapBlocks.map(b => {
              const pct = (b.size / 512) * 100;
              return `<div class="h-full rounded-sm font-mono text-label-sm flex items-center justify-center overflow-hidden ${b.free ? 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant' : 'bg-light-secondary text-light-on-secondary'}" style="width:${pct}%"><span class="truncate px-1">${b.size}B</span></div>`;
            }).join('')}
          </div>
        `;

        metrics.innerHTML = `
          <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
            <span class="font-mono text-label-sm text-light-on-surface-variant">Total Free RAM</span>
            <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">${freeTotal} B</span>
          </div>
          <div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
            <span class="font-mono text-label-sm text-light-on-surface-variant">Largest Free Hole</span>
            <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">${maxHole} B</span>
          </div>
        `;
      }

      document.getElementById('alloc-log').textContent = allocLog;
    }

    setMpuMode('unpriv');
    renderStack();
    setAllocMode('pool');

    // 4. FreeRTOS heap schemes (heap_1 -> heap_5)
    const heapPolicies = {
      h1: {
        label: 'heap_1', title: 'Allocate only', complexity: 'O(1)',
        canFree: false, coalesce: false, strategy: 'bump', regions: [512],
        tagline: 'bump pointer · no free',
        note: 'The simplest allocator: a pointer only moves forward and nothing is ever freed. Zero fragmentation risk and fully deterministic - ideal for objects created once at startup.',
        useWhen: 'Create-once tasks & kernel objects'
      },
      h2: {
        label: 'heap_2', title: 'Best fit, no coalescing', complexity: 'O(N)',
        canFree: true, coalesce: false, strategy: 'best', regions: [512],
        tagline: 'best fit · holes remain',
        note: 'Freed blocks go back on a list and the smallest hole that fits is chosen. Adjacent holes are never merged, so the heap fragments under mixed allocation sizes.',
        useWhen: 'Legacy code with fixed-size frees'
      },
      h3: {
        label: 'heap_3', title: 'Wraps malloc / free', complexity: 'libc',
        canFree: true, coalesce: true, strategy: 'best', regions: [512],
        tagline: 'C library + mutex',
        note: 'Adds a kernel mutex around the toolchain malloc/free. Coalescing and fragmentation depend entirely on the C library, so timing is not fully under your control.',
        useWhen: 'Trusted toolchain heap, low determinism needs'
      },
      h4: {
        label: 'heap_4', title: 'First fit with coalescing', complexity: 'O(N)',
        canFree: true, coalesce: true, strategy: 'first', regions: [512],
        tagline: 'first fit · merges holes',
        note: 'First fit plus merging of adjacent free blocks keeps large contiguous holes available. The default choice for most dynamic RTOS projects.',
        useWhen: 'General-purpose dynamic allocation'
      },
      h5: {
        label: 'heap_5', title: 'heap_4 across regions', complexity: 'O(N)',
        canFree: true, coalesce: true, strategy: 'first', regions: [320, 192],
        tagline: 'multi-region heap_4',
        note: 'Identical policy to heap_4, but the heap spans multiple non-contiguous memory regions - internal SRAM plus external SDRAM, for example.',
        useWhen: 'RAM scattered across several banks'
      }
    };

    let heapScheme = 'h4';
    let heapRegions = [];
    let heapNextId = 1;
    let heapLog = '';

    function resetHeap() {
      const policy = heapPolicies[heapScheme];
      heapRegions = policy.regions.map(size => [{ size, used: false, id: null }]);
      heapNextId = 1;
      heapLog = `${policy.label} initialised: ${policy.regions.join(' B + ')} B arena.`;
      renderHeap();
    }

    function setHeapScheme(scheme) {
      heapScheme = scheme;
      resetHeap();
    }

    function heapAlloc(bytes) {
      const policy = heapPolicies[heapScheme];
      let best = null;

      heapRegions.forEach((segments, ri) => {
        segments.forEach((segment, si) => {
          if (segment.used || segment.size < bytes) return;
          const score = policy.strategy === 'best' ? segment.size : ri * 1000 + si;
          if (!best || score < best.score) best = { ri, si, score };
        });
      });

      if (!best) {
        heapLog = `pvPortMalloc(${bytes}B) → NULL: no single free block is large enough.`;
        renderHeap();
        return;
      }

      const segment = heapRegions[best.ri][best.si];
      const remainder = segment.size - bytes;
      const used = { size: bytes, used: true, id: heapNextId++ };
      const replacement = [used];
      if (remainder > 0) replacement.push({ size: remainder, used: false, id: null });
      heapRegions[best.ri].splice(best.si, 1, ...replacement);

      heapLog = `pvPortMalloc(${bytes}B) → block #${used.id} from region ${best.ri} (${policy.strategy === 'best' ? 'best fit' : 'first fit'}).`;
      renderHeap();
    }

    function heapFree() {
      const policy = heapPolicies[heapScheme];
      if (!policy.canFree) {
        heapLog = `${policy.label} has no vPortFree(): allocation is permanent by design.`;
        renderHeap();
        return;
      }

      let target = null;
      heapRegions.forEach((segments, ri) => {
        segments.forEach((segment, si) => {
          if (segment.used && (!target || segment.id > target.segment.id)) target = { ri, si, segment };
        });
      });

      if (!target) {
        heapLog = 'vPortFree() ignored: nothing is allocated.';
        renderHeap();
        return;
      }

      target.segment.used = false;
      target.segment.id = null;

      if (policy.coalesce) {
        const segments = heapRegions[target.ri];
        for (let i = segments.length - 1; i > 0; i--) {
          if (!segments[i].used && !segments[i - 1].used) {
            segments[i - 1].size += segments[i].size;
            segments.splice(i, 1);
          }
        }
      }

      heapLog = `vPortFree() → block released${policy.coalesce ? ' and adjacent holes merged' : ' (the hole stays in place)'}.`;
      renderHeap();
    }

    function renderHeap() {
      const policy = heapPolicies[heapScheme];
      const total = policy.regions.reduce((a, b) => a + b, 0);
      const allSegments = heapRegions.flat();
      const usedBytes = allSegments.filter(s => s.used).reduce((a, s) => a + s.size, 0);
      const freeSegments = allSegments.filter(s => !s.used);
      const freeBytes = freeSegments.reduce((a, s) => a + s.size, 0);
      const largestHole = freeSegments.length ? Math.max(...freeSegments.map(s => s.size)) : 0;
      const fragmentation = freeBytes ? Math.round((1 - largestHole / freeBytes) * 100) : 0;

      document.getElementById('heap-badge').textContent = policy.label;
      document.getElementById('heap-title').textContent = policy.title;
      document.getElementById('heap-complexity').textContent = policy.complexity;
      document.getElementById('heap-usage').textContent = `${usedBytes} / ${total} B used`;
      document.getElementById('heap-region-label').textContent = policy.regions.length > 1
        ? `${policy.regions.length} regions · ${policy.regions.join(' + ')} B`
        : '1 contiguous region';
      document.getElementById('heap-note').textContent = policy.note;
      document.getElementById('heap-use-when').textContent = policy.useWhen;

      const entries = [];
      heapRegions.forEach((segments, ri) => {
        segments.forEach(segment => entries.push({ ...segment, ri }));
        if (ri < heapRegions.length - 1) entries.push({ boundary: true, ri });
      });

      document.getElementById('heap-arena').innerHTML = entries.map(entry => {
        if (entry.boundary) {
          return '<div class="w-1 shrink-0 border-l-2 border-dashed border-light-outline" title="Region boundary"></div>';
        }
        const pct = (entry.size / total) * 100;
        return entry.used
          ? `<div class="h-full rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm flex items-center justify-center overflow-hidden" style="width:${pct}%" title="Block #${entry.id} · ${entry.size} B used"><span class="truncate px-1">${entry.size}B</span></div>`
          : `<div class="h-full rounded-sm border border-dashed border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant font-mono text-label-sm flex items-center justify-center overflow-hidden" style="width:${pct}%" title="Free hole · ${entry.size} B"><span class="truncate px-1">${entry.size}B free</span></div>`;
      }).join('');

      document.getElementById('heap-metrics').innerHTML = [
        ['Free', `${freeBytes} B`],
        ['Largest hole', `${largestHole} B`],
        ['Fragmented', `${fragmentation}%`],
        ['Can free', policy.canFree ? 'Yes' : 'No']
      ].map(([k, v]) => `<div class="p-gutter-sm rounded-sm bg-light-surface-container-low border border-light-outline-variant flex flex-col">
          <span class="font-mono text-label-sm text-light-on-surface-variant">${k}</span>
          <span class="font-mono text-mono-md text-light-on-surface font-bold tabular-nums">${v}</span>
        </div>`).join('');

      document.getElementById('heap-tabs').innerHTML = Object.entries(heapPolicies).map(([id, p]) => `
        <button type="button" onclick="setHeapScheme('${id}')" aria-pressed="${id === heapScheme}" class="text-left px-gutter-sm py-gutter-xs rounded-sm border flex flex-col gap-0.5 transition-colors duration-state-change ${id === heapScheme ? 'border-light-primary bg-light-surface-variant' : 'border-light-outline-variant bg-light-surface-container-low hover:border-light-primary'}">
          <span class="font-mono text-label-sm font-bold text-light-on-surface">${p.label} · ${p.title}</span>
          <span class="font-mono text-label-sm text-light-on-surface-variant">${p.tagline}</span>
        </button>`).join('');

      document.getElementById('heap-log').textContent = heapLog;
    }

    resetHeap();
