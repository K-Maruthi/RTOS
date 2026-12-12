(() => {
  'use strict';

  const root = document.getElementById('stats-console');
  if (!root) return;

  // [name, absolute time, %CPU, stack high-water mark (words)]
  const SAMPLES = [
    {
      clock: 5,
      rows: [['ctrl', 830214, 18, 212], ['logger', 201155, 9, 118], ['sensors', 130064, 5, 96], ['IDLE', 841338, 68, 110]],
      note: 'Steady state: IDLE owns most of the CPU.'
    },
    {
      clock: 10,
      rows: [['ctrl', 860512, 20, 210], ['logger', 214300, 10, 116], ['sensors', 140210, 6, 94], ['IDLE', 860100, 64, 108]],
      note: 'Numbers wobble a little - that is normal.'
    },
    {
      clock: 15,
      rows: [['ctrl', 922400, 34, 208], ['logger', 226100, 8, 116], ['sensors', 148900, 5, 94], ['IDLE', 890200, 53, 106]],
      note: 'ctrl is climbing and IDLE is shrinking. Watch them.'
    },
    {
      clock: 20,
      rows: [['ctrl', 1045100, 62, 200], ['logger', 238000, 7, 114], ['sensors', 156400, 5, 92], ['IDLE', 910400, 26, 104]],
      note: 'ctrl doubled again. The stack watermark is healthy - not an overflow. A busy-wait or a runaway loop?'
    },
    {
      clock: 25,
      rows: [['ctrl', 1208400, 86, 196], ['logger', 249900, 6, 114], ['sensors', 164800, 5, 90], ['IDLE', 930100, 3, 102]],
      note: 'IDLE at 3%: no headroom left. The runaway task is ctrl - and it is not a stack problem.'
    }
  ];

  let index = 0;
  const output = document.getElementById('stats-output');
  const idleBar = document.getElementById('stats-idle-bar');
  const idleLabel = document.getElementById('stats-idle-label');
  const clock = document.getElementById('stats-clock');
  const note = document.getElementById('stats-note');
  const nextBtn = document.getElementById('stats-next');

  function render() {
    const sample = SAMPLES[index];
    const header = 'Task          AbsTime      %CPU    Stack(words)';
    const divider = '-'.repeat(header.length);
    const rows = sample.rows.map(([name, time, cpu, stack]) =>
      `${name.padEnd(12)}${String(time).padStart(9)}${(cpu + '%').padStart(10)}${String(stack).padStart(9)}`);

    output.textContent = `${header}\n${divider}\n${rows.join('\n')}`;
    clock.textContent = `t = ${sample.clock} s`;

    const idle = sample.rows.find((row) => row[0] === 'IDLE')[2];
    idleBar.style.width = idle + '%';
    idleBar.className = idle < 10
      ? 'h-full bg-light-error transition-all duration-surface-enter'
      : idle < 30
        ? 'h-full bg-light-secondary transition-all duration-surface-enter'
        : 'h-full bg-light-primary transition-all duration-surface-enter';
    idleLabel.textContent = `${idle}% idle`;
    note.textContent = sample.note;

    nextBtn.disabled = index >= SAMPLES.length - 1;
    nextBtn.className = index >= SAMPLES.length - 1
      ? 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm opacity-40'
      : 'px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-mono text-label-sm hover:bg-light-primary-container transition-colors duration-state-change';
  }

  nextBtn.addEventListener('click', () => {
    index = Math.min(index + 1, SAMPLES.length - 1);
    render();
  });

  document.getElementById('stats-reset').addEventListener('click', () => {
    index = 0;
    render();
  });

  render();
})();
