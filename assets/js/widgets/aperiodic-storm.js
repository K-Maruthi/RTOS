(() => {
  'use strict';

  const root = document.getElementById('aperiodic-storm');
  if (!root) return;

  const DEADLINE = 15;
  const WINDOW = 60;
  const TS = 10;
  const QS = 3;
  const JOBS = [
    { t: 2, c: 1 },
    { t: 5, c: 2 },
    { t: 9, c: 4 },
    { t: 18, c: 2 },
    { t: 30, c: 3 },
    { t: 44, c: 1 }
  ];

  let serverOn = false;

  const jobsEl = document.getElementById('storm-jobs');
  const metricsEl = document.getElementById('storm-metrics');
  const noteEl = document.getElementById('storm-note');
  const verdictEl = document.getElementById('storm-verdict');
  const toggleBtn = document.getElementById('storm-toggle');

  const periodicBusy = (t) => (t % 20) < 14;
  const pct = (ms) => (ms / WINDOW) * 100;

  function backgroundCompletion(job, cursor) {
    let t = Math.max(job.t, cursor);
    while (t < 400) {
      let free = true;
      for (let i = 0; i < job.c; i += 1) {
        if (periodicBusy(t + i)) { free = false; break; }
      }
      if (free) return t + job.c;
      t += 1;
    }
    return t;
  }

  function serverCompletion(job, cursor) {
    let remaining = job.c;
    let t = Math.max(job.t, cursor);
    while (t < 400 && remaining > 0) {
      const inWindow = (t % TS) < QS;
      if (inWindow) remaining -= 1;
      t += 1;
    }
    return t;
  }

  function simulate() {
    let cursor = 0;
    return JOBS.map((job) => {
      const completion = serverOn ? serverCompletion(job, cursor) : backgroundCompletion(job, cursor);
      cursor = completion;
      const latency = completion - job.t;
      return { ...job, completion, latency, pass: latency <= DEADLINE };
    });
  }

  function render() {
    const runs = simulate();
    const maxLatency = Math.max(...runs.map((run) => run.latency));
    const avg = runs.reduce((sum, run) => sum + run.latency, 0) / runs.length;
    const misses = runs.filter((run) => !run.pass).length;

    jobsEl.innerHTML = runs.map((run) => `
      <div class="grid grid-cols-[52px_1fr_52px] items-center gap-gutter-sm font-mono text-label-sm">
        <span class="text-light-on-surface-variant tabular-nums">${run.t} ms</span>
        <div class="relative h-6 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest">
          <div class="absolute top-1 bottom-1 rounded-sm border ${run.pass ? 'border-light-primary bg-light-primary' : 'border-light-error bg-light-error'}" style="left:${pct(run.t)}%;width:${pct(run.latency)}%" title="job at ${run.t} ms, done at ${run.completion} ms"></div>
          <div class="absolute top-0 bottom-0 border-l border-dashed border-light-error opacity-70" style="left:${pct(run.t + DEADLINE)}%"></div>
        </div>
        <span class="text-right tabular-nums ${run.pass ? 'text-light-on-surface' : 'text-light-error font-bold'}">${run.latency} ms</span>
      </div>`).join('');

    metricsEl.innerHTML = [
      ['Max latency', `${maxLatency} ms`],
      ['Average', `${avg.toFixed(1)} ms`],
      ['Deadline misses', `${misses} / ${runs.length}`],
      ['Server budget', serverOn ? `${QS} ms / ${TS} ms` : 'none']
    ].map(([key, value], i) => `<div class="flex flex-col rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">${key}</span>
      <span class="font-mono text-mono-md font-bold tabular-nums ${i === 2 && misses > 0 ? 'text-light-error' : 'text-light-on-surface'}">${value}</span>
    </div>`).join('');

    verdictEl.textContent = misses === 0 ? 'all deadlines met' : `${misses} deadline${misses > 1 ? 's' : ''} missed`;
    verdictEl.className = misses === 0
      ? 'font-mono text-label-sm font-bold text-success tabular-nums'
      : 'font-mono text-label-sm font-bold text-light-error tabular-nums';

    toggleBtn.setAttribute('aria-pressed', String(serverOn));
    toggleBtn.textContent = `Polling server: ${serverOn ? 'ON' : 'OFF'}`;
    toggleBtn.className = serverOn
      ? 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change'
      : 'px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change';

    noteEl.textContent = serverOn
      ? `A ${QS} ms budget every ${TS} ms caps the aperiodic latency at roughly one period plus queueing. The cost is ${((QS / TS) * 100).toFixed(0)}% of the CPU, reserved whether or not a job arrives.`
      : 'With no server, aperiodic work only runs in the gaps left by periodic tasks - and under a burst those gaps are exactly what disappears. A bounded server trades a fixed slice of CPU for a deadline you can state.';
  }

  toggleBtn.addEventListener('click', () => {
    serverOn = !serverOn;
    render();
  });

  render();
})();
