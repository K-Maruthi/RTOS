(() => {
  'use strict';

  const root = document.getElementById('dvfs-explorer');
  if (!root) return;

  const F_MIN = 24;
  const F_MAX = 168;
  const X0 = 12, X1 = 310, Y0 = 104, Y1 = 10;

  const chart = document.getElementById('dvfs-chart');
  const freqInput = document.getElementById('dvfs-freq');
  const freqLabel = document.getElementById('dvfs-freq-label');
  const leakageInput = document.getElementById('dvfs-leakage');
  const metricsEl = document.getElementById('dvfs-metrics');
  const noteEl = document.getElementById('dvfs-note');

  const energyAt = (f, leak) => {
    const x = f / F_MAX;
    const L = leak ? 0.75 : 0.15;
    return x * x + L / x;
  };
  const optimalFreq = (leak) => {
    const L = leak ? 0.75 : 0.15;
    return Math.min(F_MAX, Math.max(F_MIN, Math.cbrt(L / 2) * F_MAX));
  };

  function render() {
    const freq = Number(freqInput.value);
    const leak = leakageInput.checked;
    const x = freq / F_MAX;
    const energy = energyAt(freq, leak);
    const optimal = optimalFreq(leak);
    const optimalEnergy = energyAt(optimal, leak);

    const samples = [];
    for (let f = F_MIN; f <= F_MAX; f += 2) samples.push({ f, e: energyAt(f, leak) });
    const maxE = Math.max(...samples.map((s) => s.e));
    const minE = Math.min(...samples.map((s) => s.e));
    const lo = minE * 0.92;
    const span = maxE - lo;
    const sx = (f) => X0 + ((f - F_MIN) / (F_MAX - F_MIN)) * (X1 - X0);
    const sy = (e) => Y0 - ((e - lo) / span) * (Y0 - Y1);
    const path = 'M' + samples.map((s) => `${sx(s.f).toFixed(1)},${sy(s.e).toFixed(1)}`).join(' L');

    chart.innerHTML = `
      <line x1="${X0}" y1="${Y0}" x2="${X1}" y2="${Y0}" class="text-light-outline-variant" stroke="currentColor" stroke-width="1"></line>
      <line x1="${sx(optimal)}" y1="${Y1}" x2="${sx(optimal)}" y2="${Y0}" class="text-light-outline" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3"></line>
      <line x1="${X0}" y1="${sy(optimalEnergy)}" x2="${X1}" y2="${sy(optimalEnergy)}" class="text-light-outline" stroke="currentColor" stroke-width="1" stroke-dasharray="2 4" opacity="0.6"></line>
      <line x1="${sx(freq)}" y1="${Y1}" x2="${sx(freq)}" y2="${Y0}" class="text-light-secondary" stroke="currentColor" stroke-width="1.5"></line>
      <path d="${path}" fill="none" stroke="currentColor" class="text-light-primary" stroke-width="2"></path>
      <circle cx="${sx(freq)}" cy="${sy(energy)}" r="4" class="fill-light-secondary"></circle>
      <text x="${sx(optimal) + 3}" y="${Y1 + 8}" class="fill-light-on-surface-variant font-mono" font-size="8">optimum ${Math.round(optimal)} MHz</text>
      <text x="${X0 + 2}" y="${Y0 - 4}" class="fill-light-on-surface-variant font-mono" font-size="8">relative energy</text>`;

    freqLabel.textContent = `${freq} MHz`;

    const ratio = energy / optimalEnergy;
    const verdict = freq < optimal * 0.97 ? 'Too slow - leakage dominates' : freq > optimal * 1.03 ? 'Above optimum - race-to-halt could win' : 'At the optimum';

    metricsEl.innerHTML = [
      ['Dynamic power', `${Math.round(x * x * x * 100)}%`],
      ['Execution time', `${(1 / x).toFixed(2)}×`],
      ['Energy vs best', `${ratio.toFixed(2)}×`],
      ['Verdict', verdict]
    ].map(([key, value], i) => `<div class="flex flex-col rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm">
      <span class="font-mono text-label-sm text-light-on-surface-variant">${key}</span>
      <span class="font-mono text-mono-md font-bold tabular-nums ${i === 3 ? (ratio < 1.3 ? 'text-success' : 'text-light-error') : 'text-light-on-surface'}">${value}</span>
    </div>`).join('');

    noteEl.textContent = `P ∝ f³ and time ∝ 1/f, so energy is f² + L/f: a bathtub with its minimum at f³ = L/2. With ${leak ? 'high' : 'low'} leakage the optimum sits at ${Math.round(optimal)} MHz. Below it, slowing down costs energy; above it, you pay for speed you may not need.`;
  }

  freqInput.addEventListener('input', render);
  leakageInput.addEventListener('change', render);
  render();
})();
