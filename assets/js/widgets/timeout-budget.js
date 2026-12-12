(() => {
  'use strict';

  const root = document.getElementById('timeout-budget');
  if (!root) return;

  const BUDGET = 100;
  const HANDLE = 8;
  const ITEMS = 4;

  const slider = document.getElementById('timeout-interval');
  const sliderLabel = document.getElementById('timeout-interval-label');
  const lanesEl = document.getElementById('timeout-lanes');
  const axisEl = document.getElementById('timeout-axis');
  const summaryEl = document.getElementById('timeout-summary');
  const metricsEl = document.getElementById('timeout-metrics');
  const noteEl = document.getElementById('timeout-note');

  let interval = Number(slider.value);

  function simulate() {
    const naive = [];
    let now = 0;
    for (let i = 0; i < ITEMS; i++) {
      const arrival = (i + 1) * interval;
      const waitEnd = Math.max(now, arrival);
      naive.push({ waitStart: now, waitEnd, handleStart: waitEnd, handleEnd: waitEnd + HANDLE });
      now = waitEnd + HANDLE;
    }

    const budgeted = [];
    now = 0;
    let timedOut = false;
    for (let i = 0; i < ITEMS; i++) {
      const remaining = BUDGET - now;
      if (remaining <= 0) { timedOut = true; break; }
      const arrival = (i + 1) * interval;
      const deadline = now + remaining;
      const hit = arrival <= deadline;
      const waitEnd = hit ? Math.max(now, arrival) : deadline;
      budgeted.push({ waitStart: now, waitEnd, handleStart: waitEnd, handleEnd: waitEnd + (hit ? HANDLE : 0), timeout: !hit });
      now = waitEnd + (hit ? HANDLE : 0);
      if (!hit) { timedOut = true; break; }
    }

    return { naive, budgeted, naiveEnd: naive[naive.length - 1].handleEnd, budgetedEnd: now, timedOut };
  }

  function render() {
    const { naive, budgeted, naiveEnd, budgetedEnd, timedOut } = simulate();
    const maxTime = Math.max(naiveEnd, BUDGET + 20);
    const pct = (ms) => (ms / maxTime) * 100;

    sliderLabel.textContent = `${interval} ms`;
    summaryEl.textContent = `naive ${naiveEnd} ms · budgeted ${budgetedEnd} ms`;

    axisEl.innerHTML = [0, 1, 2, 3, 4].map((i) => `<span>${Math.round((maxTime / 4) * i)}${i === 4 ? ' ms' : ''}</span>`).join('');

    const laneRow = (name, tone, blocks) => `<div class="grid grid-cols-[100px_1fr] items-center gap-gutter-sm">
      <span class="truncate font-mono text-label-sm ${tone}">${name}</span>
      <div class="relative h-8 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest">
        <div class="absolute top-0 bottom-0 border-l border-dashed border-light-error opacity-70" style="left:${pct(BUDGET)}%" title="100 ms budget"></div>
        ${blocks}
      </div>
    </div>`;

    const waitBlock = (start, end) => `<div class="absolute top-1 bottom-1 rounded-sm border border-light-outline-variant bg-light-surface-container-high" style="left:${pct(start)}%;width:${pct(end - start)}%" title="waiting ${start}-${end} ms"></div>`;
    const handleBlock = (start, end, tone) => `<div class="absolute top-1 bottom-1 rounded-sm border flex items-center justify-center overflow-hidden font-mono text-label-sm ${tone}" style="left:${pct(start)}%;width:${pct(end - start)}%" title="handling ${start}-${end} ms"></div>`;
    const timeoutBlock = (start, end) => `<div class="absolute top-1 bottom-1 rounded-sm border border-light-error bg-light-error text-light-on-error flex items-center justify-center overflow-hidden font-mono text-label-sm" style="left:${pct(start)}%;width:${Math.max(pct(end - start), 1)}%" title="timeout">T/O</div>`;

    lanesEl.innerHTML = [
      laneRow('Naive loop', 'text-light-secondary', naive.map((block) => waitBlock(block.waitStart, block.waitEnd) + handleBlock(block.handleStart, block.handleEnd, 'border-light-secondary bg-light-secondary text-light-on-secondary')).join('')),
      laneRow('Budgeted loop', 'text-light-primary', budgeted.map((block) => waitBlock(block.waitStart, block.waitEnd) + (block.timeout ? timeoutBlock(block.handleStart, block.handleEnd) : handleBlock(block.handleStart, block.handleEnd, 'border-light-primary bg-light-primary text-light-on-primary'))).join(''))
    ].join('');

    const overBudget = naiveEnd > BUDGET;
    metricsEl.innerHTML = [
      ['Naive items', String(naive.length)],
      ['Naive time', `${naiveEnd} ms`],
      ['Budgeted items', String(budgeted.length)],
      ['Budget verdict', overBudget ? (timedOut ? 'held (stopped)' : 'overrun') : 'comfortable']
    ].map(([key, value], i) => `<div class="flex flex-col rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">${key}</span>
      <span class="font-mono text-mono-md font-bold tabular-nums ${i === 3 && overBudget ? 'text-light-error' : 'text-light-on-surface'}">${value}</span>
    </div>`).join('');

    noteEl.textContent = overBudget
      ? `At ${interval} ms between arrivals, the naive loop spends ${naiveEnd} ms for a "100 ms" budget - each receive got a fresh timeout. The budgeted loop stops at ${budgetedEnd} ms with ${budgeted.length} of ${ITEMS} items processed: predictable under stress.`
      : `At ${interval} ms between arrivals both loops finish inside the budget - the difference between them only appears under stress, which is exactly when you designed the budget for.`;
  }

  slider.addEventListener('input', () => {
    interval = Number(slider.value);
    render();
  });

  render();
})();
