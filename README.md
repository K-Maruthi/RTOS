# TickZero

An interactive, visual RTOS learning site: a hub, hands-on lab pages and a
complete course of individual lessons covering scheduling, interrupts,
synchronization, IPC, memory protection, multi-core kernels and automotive
RTOS porting. Everything runs locally in the browser with no backend.

## Project status

**Complete** as of 2026-12-12.

- 13 modules (00–12), 76 lessons
- 36 interactive widgets across lessons and lab pages
- 5 switchable themes
- 83 pages total, all generated locally
- 200 multiple-choice self-checks with instant feedback and explanations
- Final audit: lesson build and Tailwind build pass; 200 quiz choice sets validate; 131 internal targets resolve; every widget script and DOM id resolves; sampled pages load with zero console errors

Scope note: this is a teaching site, not a substitute for vendor documentation.
It explains AUTOSAR OS/RTA-OS concepts and porting obligations, but does not
reproduce a specific vendor's toolchain, MCAL, full AUTOSAR stack or
certification kit.

## Quick start

```powershell
npm install          # only needed for the CSS tooling
npm run serve        # http://localhost:4173
```

The compiled CSS and the fonts are committed, so `npm run serve` is all you need
to view the site. Opening `index.html` directly also works.

For development with automatic CSS rebuilds:

```powershell
npm run dev          # static server + Tailwind watch mode
```

To regenerate all derived files (lessons + minified CSS):

```powershell
npm run build
```

## Pages

| Page | Track | What you can play with |
| --- | --- | --- |
| `index.html` | Hub | Live RTOS logic analyzer, **Module 00 Jitter Visualizer (Linux vs RTOS)**, 13-module curriculum map with filters |
| `scheduling.html` | 01 & 02 · Kernel & Scheduling | Task state machine, ready-list explorer, 16-tick priority scheduler with RMS / EDF / round-robin, schedulability calculator (RM bound + exact RTA) |
| `interrupts.html` | 05 · Interrupts | 30-cycle PendSV context-switch stepper, PSP stack-frame viewer, ISR scenarios (deferred, nested, anti-pattern) |
| `module-03-synchronization.html` | 03 · Synchronization | Priority-inversion audit, mutex / semaphore / recursive-mutex state machine, deadlock detective, race-condition reproducer |
| `module-04-ipc.html` | 04 · IPC | Queue vs. message-buffer ring, event-flags playground, notification vs. queue race |
| `memory.html` | 06 · Memory | ARMv7-M MPU region probe with MemManage faults, stack watermark / canary overflow, block pool vs. heap, heap_1–heap_5 comparison |
| `multicore.html` | Advanced · Multi-Core | AMP / SMP / core-pinning simulator, MESI spinlock contention, inter-processor interrupt and mailbox traces |

The hub maps the full **Module 00–12** curriculum plus the Multi-Core advanced
track, with every card linking to its lesson sequence.

## Lessons

The curriculum is broken into individual, deep-linkable lessons under
`lessons/module-XX/`, generated from the content files in `content/`:

- Module 00 · Foundations (6 lessons)
- Module 01 · Tasks & the Kernel (7 lessons)
- Module 02 · Scheduling (6 lessons)
- Module 03 · Synchronization (8 lessons)
- Module 04 · Inter-Task Communication (6 lessons)
- Module 05 · Interrupts & ISRs (5 lessons)
- Module 06 · Memory Management (5 lessons)
- Module 07 · Time, Timers & Power (4 lessons)
- Module 08 · Real Kernels in the Real World (5 lessons)
- Module 09 · Debugging, Tracing & Analysis (4 lessons)
- Module 10 · Capstone Labs (4 labs)
- Module 11 · Advanced Topics, the graduate track (8 lessons)
- Module 12 · Boot, Ports & Automotive RTOS (8 lessons)

Each lesson page has objectives, a numbered teaching article, code blocks with
copy buttons, tables, callouts, multiple-choice self-checks with instant feedback
and an explanation, prev/next navigation and a module sidebar. Lessons whose labs
already exist link straight to the matching widget on the module lab page, so
there is one implementation of each lab. Quiz choices live in
`content/quiz-choices/`; the build rotates option order and fails if a lesson's
choice count does not match its questions.

To add or edit lessons, edit `content/module-XX.js` and run:

```powershell
npm run build:lessons
npm run build:css
```

## Project structure

```text
.
├── index.html                  # Landing page (Overview)
├── scheduling.html             # Modules 01 & 02
├── module-03-synchronization.html  # Module 03
├── module-04-ipc.html          # Module 04
├── interrupts.html             # Module 05
├── memory.html                 # Module 06
├── multicore.html              # Advanced multi-core track
├── assets/
│   ├── css/
│   │   ├── fonts.css           # Local @font-face rules
│   │   └── site.css            # Compiled Tailwind (do not edit by hand)
│   ├── fonts/                  # Self-hosted Space Grotesk, Lato, Space Mono, Material Symbols
│   ├── js/
│   │   ├── site.js             # Shared behavior (mobile nav, theme picker)
│   │   ├── lesson.js           # Self-check quizzes + code copy
│   │   ├── pages/              # One interactive-widget script per lab page
│   │   └── widgets/            # Reusable lesson widgets (deadline grapher, jitter, IPC flow...)
│   └── favicon.svg
├── content/                    # Lesson source: module-00.js ... module-12.js
├── lessons/                    # Generated lesson pages, one per lesson
├── design/                     # Your original HTML mockups, preserved
├── scripts/
│   ├── serve.js                # Zero-dependency static server
│   ├── dev.js                  # Server + Tailwind watch
│   ├── fetch-fonts.js          # Re-download the self-hosted fonts
│   ├── assemble.js             # One-time migration from design/ mockups
│   ├── build-lessons.js        # Render content/module-*.js into lessons/
│   └── check-links.js          # Verify every internal link and anchor
├── src/input.css               # Tailwind entry + custom component styles
├── tailwind.config.js          # Design tokens (colors, type scale, spacing)
└── package.json
```

## Design system

The visual language from the mockups is kept intact: a teal primary
(`#005C55`), amber signal accent, warm surface palette, Space Grotesk
headlines, Lato body text and Space Mono for code and telemetry.

### Themes

Five themes ship with the site, switchable from the palette button in the
header (the choice is saved in `localStorage`):

| Theme | Character |
| --- | --- |
| **Signal Teal** (default) | The original warm off-white surfaces with deep teal |
| **Datasheet Editorial** | Warm ivory paper, ink-black type, blueprint indigo, vermilion reserved for faults |
| **High-Contrast Terminal** | Obsidian matte, bone-white text, a single signal-amber accent |
| **Logic Analyzer Dark** | Charcoal slate, phosphor cyan for running tasks, amber for interrupts |
| **PCB Soldermask** | Deep soldermask green, silkscreen white, copper-gold traces |

All theme colors are CSS custom properties defined in `src/input.css` and
consumed through the `light-*` token namespace in `tailwind.config.js`. To add
a theme, add a `[data-theme='name']` block there and an entry in the header
picker (`scripts/assemble.js` holds the original generator markup).

- Theme tokens live in `tailwind.config.js`.
- After changing markup or tokens, rebuild the CSS with `npm run build:css`
  (or keep `npm run dev` running).
- Fonts are self-hosted in `assets/fonts`; `scripts/fetch-fonts.js` regenerates
  them from Google Fonts if needed.

## Notes

- Fully offline: no CDN, no external font requests, no analytics.
- `design/` contains the original mockups. `scripts/assemble.js` was the
  migration that produced the pages; the root pages are now the source of truth.
