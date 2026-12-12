(() => {
  'use strict';

  const root = document.getElementById('safety-evidence');
  if (!root) return;

  const ITEMS = [
    ['Configuration review', 'Tasks, ISRs, priorities, budgets, core assignments and OS-Applications reviewed as source.'],
    ['Timing evidence', 'Deadlines met on the production image with worst-case cross-core interference.'],
    ['Protection evidence', 'Every timing and memory violation triggers the intended hook behaviour on target.'],
    ['Tool confidence', 'Compiler and generator qualification or validated use documented for the ASIL.'],
    ['Structural coverage', 'Required statement or MC/DC coverage achieved and recorded on target.'],
    ['MCAL integration', 'OS behaviour verified with the actual MCAL drivers and interrupt sources.'],
    ['RTE / COM integration', 'Runnables, events and communication paths mapped and exercised end to end.'],
    ['Diagnostics non-interference', 'UDS/diagnostic requests cannot starve or block a safety task.'],
    ['Multicore interference', 'Shared caches, buses and memory controllers bounded and measured.'],
    ['Safety manual assumptions', 'Every assumption of use from the OS vendor is verified in the integration.'],
    ['Traceability', 'Each safety requirement maps to a test case and a recorded result.'],
    ['Release configuration hash', 'The exact OS configuration is tied to the released binary.'],
    ['Startup & vectors', 'Reset path, VTOR, per-core startup and boot barriers verified on hardware.'],
    ['Stress & soak', '24-hour interrupt/context-switch storm at production optimisation passed.']
  ];

  const done = new Set();
  const listEl = document.getElementById('evidence-list');
  const labelEl = document.getElementById('evidence-progress-label');
  const barEl = document.getElementById('evidence-bar');
  const noteEl = document.getElementById('evidence-note');

  function render() {
    listEl.innerHTML = ITEMS.map(([title, detail], index) => {
      const checked = done.has(index);
      return `<button type="button" data-evidence="${index}" aria-pressed="${checked}" class="flex h-full items-start gap-gutter-sm rounded border p-gutter-sm text-left transition-colors duration-state-change ${
        checked
          ? 'border-light-primary bg-light-surface-variant'
          : 'border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary'
      }">
        <span class="material-symbols-outlined text-[18px] ${checked ? 'text-light-primary' : 'text-light-on-surface-variant'}" aria-hidden="true">${checked ? 'check_box' : 'check_box_outline_blank'}</span>
        <span class="flex flex-col gap-gutter-xs">
          <span class="font-mono text-label-sm font-bold text-light-on-surface">${title}</span>
          <span class="font-body text-body-md text-light-on-surface-variant">${detail}</span>
        </span>
      </button>`;
    }).join('');

    labelEl.textContent = `${done.size} / ${ITEMS.length} evidence items`;
    barEl.style.width = `${(done.size / ITEMS.length) * 100}%`;
    barEl.className = done.size === ITEMS.length
      ? 'h-full bg-light-primary transition-all duration-surface-enter'
      : 'h-full bg-light-secondary transition-all duration-surface-enter';

    if (done.size === ITEMS.length) {
      noteEl.textContent = 'The project can show every item. That still does not mean the item is correct - it means the evidence exists and can be reviewed. The safety case argues that the evidence supports the safety goals.';
      noteEl.className = 'font-body text-body-md font-bold text-light-primary';
    } else if (done.size >= ITEMS.length / 2) {
      noteEl.textContent = 'A kernel certificate is not a system argument. Keep going: configuration, timing, tool confidence and multicore interference are the items that usually expose integration gaps.';
      noteEl.className = 'font-body text-body-md text-light-on-surface-variant';
    } else {
      noteEl.textContent = 'The OS vendor supplies a certified component and a safety manual. Your project still owns the configuration, the timing and protection evidence, the tool argument and the integration tests.';
      noteEl.className = 'font-body text-body-md text-light-on-surface-variant';
    }
  }

  listEl.addEventListener('click', (event) => {
    const button = event.target.closest('[data-evidence]');
    if (!button) return;
    const index = Number(button.dataset.evidence);
    if (done.has(index)) done.delete(index);
    else done.add(index);
    render();
  });

  document.getElementById('evidence-reset').addEventListener('click', () => {
    done.clear();
    render();
  });

  render();
})();
