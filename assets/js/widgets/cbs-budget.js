(() => {
  'use strict';

  const root = document.getElementById('cbs-budget');
  if (!root) return;

  const PERIODIC_LOAD = 0.45;
  const JOB = 5;

  let qs = 3;
  let ts = 12;

  const slidersEl = document.getElementById('cbs-sliders');
  const bandwidthEl = document.getElementById('cbs-bandwidth');
  const barEl = document.getElementById('cbs-bar');
  const metricsEl = document.getElementById('cbs-metrics');
  const noteEl = document.getElementById('cbs-note');

  const bandwidth = () => qs / ts;

  function render() {
    slidersEl.innerHTML = [
      { id: 'qs', label: 'Server budget Qs', value: qs, min: 1, max: 6, unit: ' ms' },
      { id: 'ts', label: 'Server period Ts', value: ts, min: 8, max: 20, unit: ' ms' }
    ].map((slider) => `
      <label class="flex flex-col gap-gutter-xs font-mono text-label-sm text-light-on-surface-variant">
        <span class="flex justify-between"><span>${slider.label}</span><span class="font-bold text-light-on-surface tabular-nums">${slider.value}${slider.unit}</span></span>
        <input type="range" min="${slider.min}" max="${slider.max}" step="1" value="${slider.value}" data-cbs="${slider.id}" class="accent-light-primary" aria-label="${slider.label}">
      </label>`).join('');

    slidersEl.querySelectorAll('[data-cbs]').forEach((input) => {
      input.addEventListener('input', () => {
        if (input.dataset.cbs === 'qs') qs = Number(input.value);
        else ts = Number(input.value);
        render();
      });
    });

    const bw = bandwidth();
    const periods = Math.ceil(JOB / qs);
    const response = (periods - 1) * ts + JOB;
    const fits = PERIODIC_LOAD + bw <= 1;

    bandwidthEl.textContent = `${(bw * 100).toFixed(1)}%`;
    bandwidthEl.className = fits
      ? 'font-bold text-light-primary tabular-nums'
      : 'font-bold text-light-error tabular-nums';

    barEl.innerHTML = `
      <div class="flex items-center justify-center bg-light-surface-container-high font-mono text-label-sm text-light-on-surface-variant" style="width:${PERIODIC_LOAD * 100}%">periodic</div>
      <div class="flex items-center justify-center ${fits ? 'bg-light-primary text-light-on-primary' : 'bg-light-error text-light-on-error'} font-mono text-label-sm" style="width:${Math.min(bw, 1 - PERIODIC_LOAD) * 100}%">${(bw * 100).toFixed(1)}%</div>
      ${!fits ? `<div class="flex items-center justify-center bg-light-error text-light-on-error font-mono text-label-sm" style="width:${(PERIODIC_LOAD + bw - 1) * 100}%">OVER</div>` : ''}`;

    metricsEl.innerHTML = [
      ['Bandwidth', `${(bw * 100).toFixed(1)}%`],
      ['Budget / period', `${qs} / ${ts} ms`],
      [`${JOB} ms job bound`, `${response} ms`],
      ['CPU left', `${((1 - PERIODIC_LOAD - bw) * 100).toFixed(0)}%`]
    ].map(([key, value], i) => `<div class="flex flex-col rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">${key}</span>
      <span class="font-mono text-mono-md font-bold tabular-nums ${i === 3 && !fits ? 'text-light-error' : 'text-light-on-surface'}">${value}</span>
    </div>`).join('');

    noteEl.textContent = fits
      ? `Reserving ${qs} ms every ${ts} ms caps aperiodic work at ${(bw * 100).toFixed(1)}% of the CPU; the ${JOB} ms job completes within ${response} ms even under a full burst. The guarantee holds because the budget cannot be exceeded - work queues for the next period instead.`
      : `That reservation leaves nothing for the periodic set: ${(PERIODIC_LOAD * 100).toFixed(0)}% periodic + ${(bw * 100).toFixed(1)}% server exceeds 100%. Shrink Qs, lengthen Ts, or reduce the periodic load before the schedule is unsound.`;
  }

  render();
})();
