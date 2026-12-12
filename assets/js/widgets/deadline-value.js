(() => {
  'use strict';

  const root = document.getElementById('deadline-grapher');
  if (!root) return;

  const DEADLINE = 10;
  const MAX_T = 12;
  const MIN_VALUE = -30;
  const MAX_VALUE = 100;
  const X0 = 12;
  const X1 = 308;
  const Y0 = 92;
  const Y1 = 8;

  const scaleX = (t) => X0 + (t / MAX_T) * (X1 - X0);
  const scaleY = (v) => Y0 - ((v - MIN_VALUE) / (MAX_VALUE - MIN_VALUE)) * (Y0 - Y1);

  const curves = {
    hard: (t) => (t <= DEADLINE ? 100 : MIN_VALUE),
    firm: (t) => (t <= DEADLINE ? 100 : 0),
    soft: (t) => (t <= DEADLINE ? 100 : Math.max(0, 100 * Math.exp(-(t - DEADLINE) / 1.6)))
  };

  const verdicts = {
    hard: { met: 'Deadline met', miss: 'System failure' },
    firm: { met: 'Result usable', miss: 'Result discarded' },
    soft: { met: 'Result usable', miss: 'Quality degrades' }
  };

  let mode = 'hard';
  let completion = 6;

  const curveEl = document.getElementById('dv-curve');
  const pointEl = document.getElementById('dv-point');
  const slider = document.getElementById('dv-slider');
  const readout = document.getElementById('dv-readout');
  const valueEl = document.getElementById('dv-value');
  const verdictEl = document.getElementById('dv-verdict');

  function curvePath(fn) {
    const points = [];
    for (let t = 0; t <= MAX_T + 0.001; t += 0.05) {
      points.push(`${scaleX(t).toFixed(1)},${scaleY(fn(t)).toFixed(1)}`);
    }
    return 'M' + points.join(' L');
  }

  function render() {
    const fn = curves[mode];
    const value = fn(completion);
    const missed = completion > DEADLINE;

    curveEl.setAttribute('d', curvePath(fn));
    pointEl.setAttribute('cx', scaleX(completion).toFixed(1));
    pointEl.setAttribute('cy', scaleY(value).toFixed(1));

    readout.textContent = `completion ${completion.toFixed(1)} ms · value ${Math.round(value)}`;
    valueEl.textContent = String(Math.round(value));
    valueEl.className = missed
      ? 'font-mono text-mono-md font-bold tabular-nums text-light-error'
      : 'font-mono text-mono-md font-bold tabular-nums text-light-on-surface';
    verdictEl.textContent = missed ? verdicts[mode].miss : verdicts[mode].met;
    verdictEl.className = missed
      ? 'font-mono text-label-sm font-bold text-light-error'
      : 'font-mono text-label-sm font-bold text-success';
  }

  function setMode(next) {
    mode = next;
    root.querySelectorAll('[data-dv-mode]').forEach((button) => {
      const active = button.dataset.dvMode === mode;
      button.setAttribute('aria-selected', String(active));
      button.className = active
        ? 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change'
        : 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
    });
    render();
  }

  root.querySelectorAll('[data-dv-mode]').forEach((button) => {
    button.addEventListener('click', () => setMode(button.dataset.dvMode));
  });

  slider.addEventListener('input', () => {
    completion = Number(slider.value);
    render();
  });

  render();
})();
