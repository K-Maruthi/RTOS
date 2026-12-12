(() => {
  'use strict';

  const root = document.getElementById('trace-viewer');
  if (!root) return;

  const TONES = {
    normal: 'bg-light-primary text-light-on-primary border-light-primary',
    alt: 'bg-light-primary-container text-light-on-primary-container border-light-primary-container',
    muted: 'bg-light-surface-container-high text-light-on-surface-variant border-light-outline-variant',
    warning: 'bg-light-secondary text-light-on-secondary border-light-secondary',
    error: 'bg-light-error text-light-on-error border-light-error'
  };

  const SCENARIOS = {
    logger: {
      note: 'The logger runs late once per second. Zoom in, then read backwards from the symptom: late task → why blocked → who should have woken it → what preempted that task.',
      lanes: [
        {
          name: 'Timer daemon',
          blocks: [
            { s: 0, w: 1, l: 'tick', tone: 'muted', d: '1 ms tick - nothing due.' },
            { s: 10, w: 1, l: 'tick', tone: 'muted', d: '1 ms tick - nothing due.' },
            { s: 20, w: 1, l: 'tick', tone: 'muted', d: '1 ms tick - nothing due.' },
            { s: 30, w: 12, l: '12 ms callback', tone: 'error', d: 'A timer callback runs a 12 ms job inside the daemon task. Every timer behind it waits.' },
            { s: 42, w: 1, l: 'tick', tone: 'muted', d: 'Tick resumes after the long callback.' },
            { s: 52, w: 1, l: 'tick', tone: 'muted', d: 'Tick.' },
            { s: 62, w: 1, l: 'tick', tone: 'muted', d: 'Tick.' },
            { s: 72, w: 1, l: 'tick', tone: 'muted', d: 'Tick.' },
            { s: 82, w: 1, l: 'tick', tone: 'muted', d: 'Tick.' },
            { s: 92, w: 1, l: 'tick', tone: 'muted', d: 'Tick.' }
          ]
        },
        {
          name: 'Task_Sender',
          blocks: [
            { s: 0, w: 30, l: 'produce', tone: 'normal', d: 'Builds samples and fills the queue.' },
            { s: 30, w: 12, l: 'preempted', tone: 'muted', d: 'Preempted by the timer daemon - its 12 ms callback runs first.' },
            { s: 42, w: 10, l: 'send', tone: 'normal', d: 'Finally posts the item that wakes Task_Logger.' },
            { s: 52, w: 20, l: 'produce', tone: 'normal', d: 'Next batch.' },
            { s: 72, w: 20, l: 'blocked', tone: 'muted', d: 'Queue full - blocked on send.' }
          ]
        },
        {
          name: 'Task_Logger',
          blocks: [
            { s: 0, w: 8, l: 'run', tone: 'normal', d: 'Draining the queue.' },
            { s: 8, w: 34, l: 'BLOCKED', tone: 'muted', d: 'Waiting for the next queue item.' },
            { s: 42, w: 10, l: 'run', tone: 'normal', d: 'Item arrived at 42 ms - 12 ms later than expected.' },
            { s: 52, w: 30, l: 'BLOCKED', tone: 'muted', d: 'Waiting again.' },
            { s: 82, w: 10, l: 'run (late)', tone: 'warning', d: 'The visible symptom: released ~20 ms late, once per second.' },
            { s: 92, w: 8, l: 'run', tone: 'normal', d: 'Back on schedule.' }
          ]
        },
        {
          name: 'IDLE',
          blocks: [
            { s: 8, w: 22, l: 'idle', tone: 'alt', d: 'CPU headroom.' },
            { s: 72, w: 10, l: 'idle', tone: 'alt', d: 'CPU headroom.' }
          ]
        }
      ]
    },
    inversion: {
      note: 'No narration - just evidence. Task_H is blocked far longer than the critical section it waits for. Who ran in the gap?',
      lanes: [
        {
          name: 'Task_H (P3)',
          blocks: [
            { s: 0, w: 6, l: 'run', tone: 'normal', d: 'High-priority work.' },
            { s: 6, w: 50, l: 'BLOCKED on mutex', tone: 'muted', d: 'Blocked on I2C_Mutex, held by Task_L.' },
            { s: 56, w: 12, l: 'run', tone: 'normal', d: 'Finally runs - 50 ms late.' }
          ]
        },
        {
          name: 'Task_M (P2)',
          blocks: [
            { s: 8, w: 42, l: 'medium-priority work', tone: 'warning', d: 'Does not touch the mutex - but preempts Task_L for 42 ms.' },
            { s: 50, w: 6, l: 'run', tone: 'warning', d: 'Continues.' }
          ]
        },
        {
          name: 'Task_L (P1)',
          blocks: [
            { s: 0, w: 6, l: 'holds mutex', tone: 'alt', d: 'Took I2C_Mutex.' },
            { s: 6, w: 4, l: 'run', tone: 'alt', d: 'Continues.' },
            { s: 10, w: 40, l: 'preempted', tone: 'muted', d: 'Holds the mutex but cannot run: Task_M is higher priority. Priority inversion.' },
            { s: 50, w: 6, l: 'run', tone: 'alt', d: 'Resumes.' },
            { s: 56, w: 4, l: 'release', tone: 'alt', d: 'Gives the mutex; Task_H unblocks.' }
          ]
        },
        {
          name: 'IDLE',
          blocks: [
            { s: 56, w: 44, l: 'idle', tone: 'alt', d: 'CPU headroom.' }
          ]
        }
      ]
    }
  };

  let scenario = 'logger';
  let zoom = 1;

  const lanesEl = document.getElementById('trace-lanes');
  const canvas = document.getElementById('trace-canvas');
  const detailEl = document.getElementById('trace-detail');
  const noteEl = document.getElementById('trace-note');

  function render() {
    const data = SCENARIOS[scenario];
    noteEl.textContent = data.note;
    canvas.style.width = `${zoom * 100}%`;

    lanesEl.innerHTML = data.lanes.map((lane, laneIndex) => `
      <div class="grid grid-cols-[100px_1fr] items-center gap-gutter-sm">
        <span class="sticky left-0 z-10 truncate bg-light-surface-container-low font-mono text-label-sm text-light-on-surface">${lane.name}</span>
        <div class="relative h-7 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest">
          ${lane.blocks.map((block, blockIndex) => `
            <button type="button" data-lane="${laneIndex}" data-block="${blockIndex}" title="${block.l}"
              class="absolute top-1 bottom-1 flex items-center justify-center overflow-hidden rounded-sm border font-mono text-label-sm transition-opacity duration-state-change hover:opacity-80 ${TONES[block.tone] || TONES.normal}"
              style="left:${block.s}%;width:${block.w}%">
              <span class="truncate px-1">${block.l}</span>
            </button>`).join('')}
        </div>
      </div>`).join('');

    lanesEl.querySelectorAll('[data-lane]').forEach((button) => {
      button.addEventListener('click', () => {
        const lane = data.lanes[Number(button.dataset.lane)];
        const block = lane.blocks[Number(button.dataset.block)];
        detailEl.textContent = `${lane.name} · ${block.s}–${block.s + block.w} ms · ${block.d}`;
      });
    });
  }

  root.querySelectorAll('[data-trace-scenario]').forEach((button) => {
    button.addEventListener('click', () => {
      scenario = button.dataset.traceScenario;
      root.querySelectorAll('[data-trace-scenario]').forEach((other) => {
        const active = other.dataset.traceScenario === scenario;
        other.setAttribute('aria-selected', String(active));
        other.className = active
          ? 'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary font-mono text-label-sm transition-colors duration-state-change'
          : 'px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant font-mono text-label-sm transition-colors duration-state-change hover:text-light-on-surface';
      });
      detailEl.textContent = 'Click any block to inspect the event.';
      render();
    });
  });

  root.querySelectorAll('[data-trace-zoom]').forEach((button) => {
    button.addEventListener('click', () => {
      zoom = Number(button.dataset.traceZoom);
      root.querySelectorAll('[data-trace-zoom]').forEach((other) => {
        const active = other.dataset.traceZoom === String(zoom);
        other.className = active
          ? 'px-gutter-sm py-gutter-xs rounded-sm border border-light-primary bg-light-primary text-light-on-primary font-mono text-label-sm'
          : 'px-gutter-sm py-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-sm hover:border-light-primary';
      });
      render();
    });
  });

  render();
})();
