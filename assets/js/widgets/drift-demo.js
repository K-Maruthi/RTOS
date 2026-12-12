(() => {
  'use strict';

  const root = document.getElementById('drift-demo');
  if (!root) return;

  const ITERATIONS = 50;
  const PERIOD = 10;
  const X0 = 10;
  const X1 = 312;
  const Y0 = 106;
  const Y1 = 10;

  const chart = document.getElementById('drift-chart');
  const workInput = document.getElementById('drift-work');
  const workLabel = document.getElementById('drift-work-label');
  const delayMetric = document.getElementById('drift-delay-metric');
  const untilMetric = document.getElementById('drift-until-metric');
  const note = document.getElementById('drift-note');

  let work = Number(workInput.value);

  function simulate() {
    const delay = [];
    const until = [];
    let delayRelease = 0;
    let untilRelease = 0;

    for (let i = 0; i < ITERATIONS; i++) {
      delay.push(delayRelease);
      until.push(untilRelease);

      // vTaskDelay: next release = this release + work + period
      delayRelease += work + PERIOD;

      // vTaskDelayUntil: next release is the absolute grid, unless the work
      // overran it - then it returns immediately and can only drift forward.
      const completion = untilRelease + work;
      untilRelease = Math.max(untilRelease + PERIOD, completion);
    }

    return { delay, until };
  }

  function render() {
    const { delay, until } = simulate();
    const max = Math.max(...delay, ...until, 1);

    const x = (i) => X0 + (i / (ITERATIONS - 1)) * (X1 - X0);
    const y = (value) => Y0 - (value / max) * (Y0 - Y1);
    const path = (values) => 'M' + values.map((value, i) => `${x(i).toFixed(1)},${y(value).toFixed(1)}`).join(' L');

    chart.innerHTML = `
      <line x1="${X0}" y1="${Y0}" x2="${X1}" y2="${Y0}" class="text-light-outline-variant" stroke="currentColor" stroke-width="1"></line>
      <line x1="${X0}" y1="${Y0}" x2="${X0}" y2="${Y1}" class="text-light-outline-variant" stroke="currentColor" stroke-width="1"></line>
      <line x1="${X0}" y1="${y(0)}" x2="${X1}" y2="${y(0)}" class="text-light-outline" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3"></line>
      <path d="${path(delay)}" fill="none" stroke="currentColor" class="text-light-secondary" stroke-width="2"></path>
      <path d="${path(until)}" fill="none" stroke="currentColor" class="text-light-primary" stroke-width="2"></path>
      <text x="${X1}" y="${Y0 + 14}" text-anchor="end" class="fill-light-on-surface-variant font-mono" font-size="8">iteration 50 →</text>
      <text x="${X0 + 2}" y="${Y1}" class="fill-light-on-surface-variant font-mono" font-size="8">lateness ${Math.round(max)} ms</text>`;

    const delayPeriod = work + PERIOD;
    const untilPeriod = work <= PERIOD ? PERIOD : work;
    delayMetric.textContent = `period ${delayPeriod.toFixed(1)} ms`;
    untilMetric.textContent = `period ${untilPeriod.toFixed(1)} ms`;

    note.textContent = work <= PERIOD
      ? `vTaskDelay adds work time to every period (${delayPeriod} ms instead of ${PERIOD} ms) and the error accumulates. vTaskDelayUntil keeps releases on the absolute grid.`
      : 'Work exceeds the period: even vTaskDelayUntil cannot recover - it returns immediately, the release drifts, and the deadline is missed. The fix is a shorter task, not a different delay call.';
  }

  workInput.addEventListener('input', () => {
    work = Number(workInput.value);
    workLabel.textContent = `${work} ms`;
    render();
  });

  render();
})();
