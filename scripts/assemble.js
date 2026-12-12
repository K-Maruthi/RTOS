/**
 * One-time migration: turns the design mockups in design/ into the production
 * pages at the project root. Each page keeps its content and interactive
 * widgets, but gets a shared header/footer, fixed links and external assets.
 *
 * Run with: node scripts/assemble.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DESIGN_DIR = path.join(ROOT, 'design');
const PAGES_JS_DIR = path.join(ROOT, 'assets', 'js', 'pages');

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', href: 'index.html' },
  { id: 'scheduling', label: 'Scheduling', href: 'scheduling.html' },
  { id: 'interrupts', label: 'Interrupts', href: 'interrupts.html' },
  { id: 'sync', label: 'Sync &amp; IPC', href: 'module-03-synchronization.html' },
  { id: 'memory', label: 'Memory', href: 'memory.html' },
  { id: 'multicore', label: 'Multi-Core', href: 'multicore.html' },
];

const PAGES = [
  {
    source: 'code.html',
    output: 'index.html',
    script: 'overview.js',
    active: 'overview',
    cta: 'start',
    title: 'TickZero — RTOS Internals, Scheduling & Real-Time Systems',
    description:
      'Learn RTOS internals with interactive labs: deterministic scheduling, interrupt latency, priority inversion, MPU memory protection, spinlocks and multi-core kernels.',
  },
  {
    source: 'Track01.html',
    output: 'scheduling.html',
    script: 'scheduling.js',
    active: 'scheduling',
    cta: 'tracks',
    title: 'TickZero — Track 01: Scheduling & Task Lifecycle',
    description:
      'Explore RTOS task states, kernel ready lists and a 16-tick fixed-priority scheduler simulator with rate-monotonic and EDF analysis.',
  },
  {
    source: 'Track02.html',
    output: 'interrupts.html',
    script: 'interrupts.js',
    active: 'interrupts',
    cta: 'tracks',
    title: 'TickZero — Track 02: Interrupts & Context Switching',
    description:
      'Step through a Cortex-M PendSV context switch, NVIC nesting and tail-chaining, and safe deferred ISR handling with FromISR APIs.',
  },
  {
    source: 'Tracks03And05.html',
    output: 'sync-ipc.html',
    script: 'sync-ipc.js',
    active: 'sync',
    cta: 'tracks',
    title: 'TickZero — Tracks 03 & 05: Synchronization & IPC',
    description:
      'Audit priority inversion and inheritance, compare mutexes, semaphores and notifications, and inspect queue ring buffers versus message buffers.',
  },
  {
    source: 'track4.html',
    output: 'memory.html',
    script: 'memory.js',
    active: 'memory',
    cta: 'tracks',
    title: 'TickZero — Track 04: Static Memory & Stack Safety',
    description:
      'Probe ARMv7-M MPU regions and fault registers, measure stack high-water marks against canaries, and compare fixed block pools with dynamic heaps.',
  },
  {
    source: 'Track06.html',
    output: 'multicore.html',
    script: 'multicore.js',
    active: 'multicore',
    cta: 'tracks',
    title: 'TickZero — Track 06: AMP & SMP Multi-Core Kernels',
    description:
      'Compare SMP, core-pinned and AMP scheduling, trace MESI cache-line invalidation during spinlock contention, and follow inter-processor interrupt pipelines.',
  },
];

const LINK_MAP = {
  '../rtos-landing/RtosLanding.html': 'index.html',
  '../rtos-scheduling/RtosScheduling.html': 'scheduling.html',
  '../rtos-interrupts/RtosInterrupts.html': 'interrupts.html',
  '../rtos-sync-ipc/RtosSyncIpc.html': 'sync-ipc.html',
  '../rtos-memory/RtosMemory.html': 'memory.html',
  '../rtos-multicore/RtosMulticore.html': 'multicore.html',
};

const CTA_CLASSES =
  'inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2';
const SECONDARY_CLASSES =
  'inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2';

const SIGN_IN_NOTICE =
  'Sign-in is not part of this local build yet - every lab runs offline in your browser.';

const THEMES = [
  { id: 'default', name: 'Signal Teal', colors: ['#F7FAF8', '#005C55', '#FE932C'] },
  { id: 'editorial', name: 'Datasheet Editorial', colors: ['#F8F3E9', '#1E3A8A', '#B3261E'] },
  { id: 'terminal', name: 'High-Contrast Terminal', colors: ['#0B0B0C', '#FFA028', '#EDEAE2'] },
  { id: 'oscilloscope', name: 'Logic Analyzer Dark', colors: ['#0E1318', '#2DD4C6', '#FFAD1F'] },
  { id: 'pcb', name: 'PCB Soldermask', colors: ['#0A2E24', '#D9A05B', '#E9EFE4'] },
];

function buildThemeMenu() {
  const choices = THEMES.map(
    (theme) => `              <button type="button" data-theme-choice="${theme.id}" aria-pressed="${
      theme.id === 'default'
    }" class="theme-choice">
                <span class="flex items-center gap-gutter-sm">
                  <span class="flex items-center gap-1" aria-hidden="true">
${theme.colors
  .map(
    (color) =>
      `                    <span class="w-3.5 h-3.5 rounded-full border border-light-outline-variant" style="background:${color}"></span>`
  )
  .join('\n')}
                  </span>
                  <span>${theme.name}</span>
                </span>
                <span class="material-symbols-outlined theme-check text-[18px] text-light-primary ${
                  theme.id === 'default' ? '' : 'hidden'
                }" aria-hidden="true">check</span>
              </button>`
  ).join('\n');

  return `        <div class="relative">
          <button id="theme-toggle" type="button" aria-expanded="false" aria-controls="theme-menu" aria-label="Change color theme" class="inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant transition-colors duration-state-change hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">palette</span>
          </button>
          <div id="theme-menu" class="hidden absolute right-0 top-full mt-gutter-sm w-72 max-w-[calc(100vw-48px)] rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-sm shadow-lg z-40">
            <p class="px-gutter-sm pt-gutter-xs pb-gutter-sm font-mono text-label-sm text-light-on-surface-variant">Color theme</p>
            <div class="flex flex-col gap-gutter-xs" role="group" aria-label="Color theme">
${choices}
            </div>
          </div>
        </div>`;
}

function navLinkDesktop(item, activeId) {
  const base = 'font-label text-label-lg transition-colors duration-state-change';
  if (item.id === activeId) {
    return `            <a href="${item.href}" aria-current="page" class="${base} text-light-primary border-b-2 border-light-primary py-1">${item.label}</a>`;
  }
  return `            <a href="${item.href}" class="${base} text-light-on-surface-variant hover:text-light-on-surface">${item.label}</a>`;
}

function navLinkMobile(item, activeId) {
  const current = item.id === activeId ? ' aria-current="page"' : '';
  return `          <a href="${item.href}" class="mobile-nav-link"${current}>${item.label}<span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span></a>`;
}

function buildHeader(activeId, cta) {
  const desktopLinks = NAV_ITEMS.map((item) => navLinkDesktop(item, activeId)).join('\n');
  const mobileLinks = NAV_ITEMS.map((item) => navLinkMobile(item, activeId)).join('\n');

  const primaryCta =
    cta === 'start'
      ? `          <a href="#curriculum" class="max-sm:hidden ${CTA_CLASSES}"><span>Start learning free</span></a>`
      : `          <a href="index.html#curriculum" class="max-sm:hidden ${CTA_CLASSES}"><span>All tracks</span></a>`;

  return `    <header class="sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant">
      <div class="max-w-[1200px] mx-auto px-page-margin h-16 flex items-center justify-between gap-gutter-lg">
        <div class="flex items-center gap-gutter-xl">
          <a href="index.html" aria-label="TickZero home" class="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" class="text-light-primary">
              <rect x="2" y="2" width="20" height="20" rx="4" stroke="currentColor" stroke-width="2"></rect>
              <path d="M5 15H9L11 8L14 16L16 11H19" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>
            </svg>
            <span class="font-headline text-headline-md text-light-on-surface">tickzero</span>
            <span class="font-mono text-label-sm text-light-primary bg-light-surface-container-low border border-light-outline-variant px-gutter-sm py-0.5 rounded-sm">v2.4</span>
          </a>

          <nav aria-label="Primary" class="hidden md:flex items-center gap-gutter-lg">
${desktopLinks}
          </nav>
        </div>

        <div class="flex items-center gap-gutter-sm">
${buildThemeMenu()}
          <button type="button" data-local-notice="${SIGN_IN_NOTICE}" class="max-sm:hidden ${SECONDARY_CLASSES}">
            <span>Sign in</span>
          </button>

${primaryCta}

          <button id="nav-toggle" type="button" aria-expanded="false" aria-controls="mobile-nav" aria-label="Open menu" class="md:hidden inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant transition-colors duration-state-change hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
            <span id="nav-toggle-icon" class="material-symbols-outlined text-[20px]" aria-hidden="true">menu</span>
          </button>
        </div>
      </div>

      <div id="mobile-nav" class="mobile-nav-panel hidden md:hidden">
        <nav aria-label="Mobile" class="flex flex-col gap-gutter-xs">
${mobileLinks}
          <div class="pt-gutter-sm mt-gutter-xs border-t border-light-outline-variant flex items-center gap-gutter-sm">
            <a href="index.html#curriculum" class="flex-1 inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container">
              <span>All tracks</span>
            </a>
            <button type="button" data-local-notice="${SIGN_IN_NOTICE}" class="${SECONDARY_CLASSES}">
              <span>Sign in</span>
            </button>
          </div>
        </nav>
      </div>
    </header>`;
}

function buildFooter(activeId) {
  const links = NAV_ITEMS.map((item) => {
    if (item.id === activeId) {
      return `          <a href="${item.href}" aria-current="page" class="text-light-primary font-bold">${item.label}</a>`;
    }
    return `          <a href="${item.href}" class="hover:text-light-on-surface transition-colors duration-state-change">${item.label}</a>`;
  }).join('\n');

  return `    <footer class="border-t border-light-outline-variant bg-light-surface">
      <div class="max-w-[1200px] mx-auto px-page-margin py-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
        <div class="flex items-center gap-gutter-sm">
          <span class="font-headline text-title-md text-light-on-surface">tickzero</span>
          <span class="font-mono text-label-sm text-light-on-surface-variant">· Built for embedded firmware engineers</span>
        </div>
        <div class="flex flex-wrap items-center justify-center gap-gutter-md sm:gap-gutter-lg font-mono text-label-sm text-light-on-surface-variant">
${links}
        </div>
      </div>
    </footer>`;
}

function extractBody(source) {
  const match = source.match(/<body[^>]*>([\s\S]*?)<\/body>/);
  if (!match) throw new Error('No body found');
  return match[1];
}

function extractMain(body) {
  const match = body.match(/<main[^>]*>([\s\S]*?)<\/main>/);
  if (!match) throw new Error('No main found');
  return match[1];
}

function extractPageScript(body) {
  const scripts = [...body.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)];
  if (scripts.length === 0) throw new Error('No inline script found');
  return scripts[scripts.length - 1][1].trim();
}

function rewriteLinks(html) {
  let out = html;
  for (const [from, to] of Object.entries(LINK_MAP)) {
    out = out.split(from).join(to);
  }
  return out;
}

function cleanContent(html) {
  return html
    .replace(/\sdata-(?:component-id|component-type|component-variant|design-text-token|stitch-vh)="[^"]*"/g, '')
    .trim();
}

/**
 * The task-state SVG in Track 01 is the only markup with literal colors.
 * Point them at theme tokens so the diagram follows the active palette.
 */
function themeifySvg(html) {
  return html.replace(/<svg viewBox="0 0 460 190"[\s\S]*?<\/svg>/, (svg) =>
    svg
      .replace(/(<rect[^>]*fill=")#FFFFFF(")/g, '$1var(--surface-container-lowest)$2')
      .replace(/(<text[^>]*fill=")#FFFFFF(")/g, '$1var(--on-primary)$2')
      .replaceAll('#BDC9C6', 'var(--outline-variant)')
      .replaceAll('#181C1C', 'var(--on-surface)')
      .replaceAll('#3E4947', 'var(--on-surface-variant)')
      .replaceAll('#005C55', 'var(--primary)')
      .replaceAll('#A3FAEF', 'var(--on-primary-container)')
      .replaceAll('#6E7977', 'var(--outline)')
  );
}

/** Same for the state machine script that repaints the SVG nodes. */
function themeifyScript(js) {
  return js
    .replaceAll("rect.setAttribute('fill', '#005C55')", "rect.setAttribute('fill', 'var(--primary)')")
    .replaceAll("rect.setAttribute('stroke', '#005C55')", "rect.setAttribute('stroke', 'var(--primary)')")
    .replaceAll("texts[0].setAttribute('fill', '#FFFFFF')", "texts[0].setAttribute('fill', 'var(--on-primary)')")
    .replaceAll("texts[1].setAttribute('fill', '#A3FAEF')", "texts[1].setAttribute('fill', 'var(--on-primary-container)')")
    .replaceAll("rect.setAttribute('fill', '#FFFFFF')", "rect.setAttribute('fill', 'var(--surface-container-lowest)')")
    .replaceAll("rect.setAttribute('stroke', '#BDC9C6')", "rect.setAttribute('stroke', 'var(--outline-variant)')")
    .replaceAll("texts[0].setAttribute('fill', '#181C1C')", "texts[0].setAttribute('fill', 'var(--on-surface)')")
    .replaceAll("texts[1].setAttribute('fill', '#3E4947')", "texts[1].setAttribute('fill', 'var(--on-surface-variant)')");
}

function buildPage(page, mainContent, pageScript) {
  fs.writeFileSync(
    path.join(PAGES_JS_DIR, page.script),
    `/* TickZero - ${page.title.split('—')[1] ? page.title.split('—')[1].trim() : page.title} */\n${pageScript}\n`
  );

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${page.title}</title>
  <meta name="description" content="${page.description}">
  <meta name="theme-color" content="#005C55">
  <script>
    (function () {
      try {
        var theme = localStorage.getItem('tickzero.theme');
        if (theme && theme !== 'default') document.documentElement.setAttribute('data-theme', theme);
      } catch (e) {}
    })();
  </script>
  <link rel="icon" type="image/svg+xml" href="assets/favicon.svg">
  <link rel="stylesheet" href="assets/css/fonts.css">
  <link rel="stylesheet" href="assets/css/site.css">
</head>
<body class="bg-light-surface text-light-on-surface font-body antialiased selection:bg-light-primary selection:text-light-on-primary">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="min-h-screen flex flex-col">
${buildHeader(page.active, page.cta)}

    <main id="main-content" class="flex-1 page-enter">
${mainContent}
    </main>

${buildFooter(page.active)}
  </div>

  <script src="assets/js/site.js"></script>
  <script src="assets/js/pages/${page.script}"></script>
</body>
</html>
`;

  fs.writeFileSync(path.join(ROOT, page.output), html);
  console.log(`  ${page.source} -> ${page.output} (widget JS -> assets/js/pages/${page.script})`);
}

function main() {
  fs.mkdirSync(PAGES_JS_DIR, { recursive: true });
  console.log('Assembling pages:');

  for (const page of PAGES) {
    const source = fs.readFileSync(path.join(DESIGN_DIR, page.source), 'utf8');
    const body = extractBody(source);
    const mainContent = themeifySvg(cleanContent(rewriteLinks(extractMain(body))));
    const pageScript = themeifyScript(extractPageScript(body));
    buildPage(page, mainContent, pageScript);
  }

  console.log('Done.');
}

module.exports = { buildHeader, buildFooter, THEMES };

if (require.main === module) main();
