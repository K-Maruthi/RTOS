(() => {
  'use strict';

  const root = document.getElementById('secure-boot');
  if (!root) return;

  const STAGES = [
    { name: 'ROM bootloader', sub: 'immutable root of trust' },
    { name: 'Bootloader (BL2)', sub: 'verified by ROM' },
    { name: 'Application', sub: 'verified by BL2' }
  ];

  let stage = 0; // 0 = nothing verified yet, 1 = BL2 verified, 2 = app attempted
  let tampered = false;

  const chainEl = document.getElementById('boot-chain');
  const statusEl = document.getElementById('boot-status');
  const detailEl = document.getElementById('boot-detail');
  const stepBtn = document.getElementById('boot-step');
  const tamperBtn = document.getElementById('boot-tamper');

  function statusOf(index) {
    if (index === 0) return 'trusted';
    if (index === 1) return stage >= 1 ? 'verified' : 'pending';
    if (stage < 2) return 'pending';
    return tampered ? 'failed' : 'verified';
  }

  function render() {
    chainEl.innerHTML = STAGES.map((item, index) => {
      const state = statusOf(index);
      const tone = state === 'trusted' || state === 'verified'
        ? 'border-light-primary bg-light-surface-variant'
        : state === 'failed'
          ? 'border-light-error bg-light-error-container'
          : 'border-light-outline-variant bg-light-surface-container-lowest';
      const badgeTone = state === 'failed' ? 'text-light-error' : state === 'pending' ? 'text-light-on-surface-variant' : 'text-light-primary';
      const arrow = index < STAGES.length - 1
        ? '<span class="hidden items-center px-1 font-mono text-label-sm text-light-outline-variant sm:flex" aria-hidden="true">→</span>'
        : '';
      return `<div class="flex flex-1 items-center gap-gutter-xs">
        <div class="flex flex-1 flex-col gap-gutter-xs rounded border p-gutter-sm ${tone}">
          <div class="flex items-center justify-between gap-gutter-xs font-mono text-label-sm">
            <span class="font-bold text-light-on-surface">${item.name}</span>
            <span class="${badgeTone} font-bold">${state.toUpperCase()}</span>
          </div>
          <span class="font-body text-body-md text-light-on-surface-variant">${item.sub}</span>
        </div>${arrow}
      </div>`;
    }).join('');

    if (stage >= 2 && tampered) {
      statusEl.textContent = 'BOOT ABORTED · RECOVERY';
      statusEl.className = 'font-mono text-label-sm font-bold text-light-error';
    } else if (stage >= 2) {
      statusEl.textContent = 'CHAIN INTACT';
      statusEl.className = 'font-mono text-label-sm font-bold text-success';
    } else if (stage === 1) {
      statusEl.textContent = 'BL2 VERIFIED';
      statusEl.className = 'font-mono text-label-sm font-bold text-light-primary';
    } else {
      statusEl.textContent = 'WAITING FOR ROM';
      statusEl.className = 'font-mono text-label-sm font-bold text-light-on-surface-variant';
    }

    detailEl.textContent = stage === 0
      ? 'ROM code holds the root public-key hash. It can verify, but it cannot be modified.'
      : stage === 1
        ? 'ROM verified BL2’s signature against the fused key hash. Control passes to BL2.'
        : tampered
          ? 'Signature mismatch at the application boundary. BL2 refuses to jump and boots the recovery slot instead.'
          : 'BL2 verified the application signature. The chain of trust is intact end to end.';

    stepBtn.disabled = stage >= 2;
    stepBtn.className = stage >= 2
      ? 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm opacity-40'
      : 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change';

    tamperBtn.setAttribute('aria-pressed', String(tampered));
    tamperBtn.className = tampered
      ? 'px-gutter-sm py-gutter-xs rounded bg-light-error text-light-on-error font-mono text-label-sm transition-colors duration-state-change'
      : 'px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary transition-colors duration-state-change';
  }

  stepBtn.addEventListener('click', () => {
    stage = Math.min(stage + 1, 2);
    render();
  });

  tamperBtn.addEventListener('click', () => {
    tampered = !tampered;
    render();
  });

  document.getElementById('boot-reset').addEventListener('click', () => {
    stage = 0;
    tampered = false;
    render();
  });

  render();
})();
