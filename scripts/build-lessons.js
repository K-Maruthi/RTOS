/**
 * Builds the lesson pages from the curriculum content in content/module-*.js.
 * Run with: node scripts/build-lessons.js
 */
const fs = require('fs');
const path = require('path');
const { buildHeader, buildFooter } = require('./assemble');
const QUIZ_CHOICES = require('../content/quiz-choices');

const ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT, 'content');
const LESSONS_DIR = path.join(ROOT, 'lessons');

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Rewrites root-relative href/src values for pages nested in lessons/module-XX/. */
function rebase(markup, prefix) {
  return markup.replace(/(href|src)="(?!https?:|#|mailto:|data:)([^"]+)"/g, (match, attr, url) => `${attr}="${prefix}${url}"`);
}

function themeInitScript() {
  return `  <script>
    (function () {
      try {
        var theme = localStorage.getItem('tickzero.theme');
        if (theme && theme !== 'default') document.documentElement.setAttribute('data-theme', theme);
      } catch (e) {}
    })();
  </script>`;
}

function head(lesson) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TickZero - ${lesson.id}: ${lesson.title}</title>
  <meta name="description" content="${lesson.subtitle.replace(/"/g, '&quot;')}">
  <meta name="theme-color" content="#005C55">
${themeInitScript()}
  <link rel="icon" type="image/svg+xml" href="../../assets/favicon.svg">
  <link rel="stylesheet" href="../../assets/css/fonts.css">
  <link rel="stylesheet" href="../../assets/css/site.css">
</head>`;
}

function renderCode(block) {
  return `<figure class="flex flex-col overflow-hidden rounded-md border border-light-outline-variant">
    <figcaption class="flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant bg-light-surface-container px-gutter-md py-gutter-xs">
      <span class="font-mono text-label-sm text-light-on-surface-variant">${block.lang || 'code'}${block.caption ? ' · ' + block.caption : ''}</span>
      <button type="button" class="copy-code font-mono text-label-sm text-light-primary hover:underline">Copy</button>
    </figcaption>
    <pre class="overflow-x-auto bg-light-inverse-surface p-gutter-md font-mono text-mono-md leading-relaxed text-light-inverse-on-surface"><code>${escapeHtml(block.code)}</code></pre>
  </figure>`;
}

function renderTable(block) {
  return `<figure class="flex flex-col gap-gutter-sm">
    ${block.title ? `<figcaption class="font-title text-title-md font-bold text-light-on-surface">${block.title}</figcaption>` : ''}
    <div class="overflow-x-auto rounded-md border border-light-outline-variant">
      <table class="w-full border-collapse text-left font-body text-body-md text-light-on-surface-variant">
        <thead class="bg-light-surface-container-low">
          <tr>${block.head.map((cell) => `<th scope="col" class="whitespace-nowrap border-b border-light-outline-variant px-gutter-sm py-gutter-xs font-mono text-label-sm text-light-primary">${cell}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${block.rows.map((row) => `<tr class="border-b border-light-outline-variant last:border-0">${row.map((cell, i) => `<td class="px-gutter-sm py-gutter-xs align-top ${i === 0 ? 'whitespace-nowrap font-mono text-label-sm font-bold text-light-on-surface' : ''}">${cell}</td>`).join('')}</tr>`).join('\n          ')}
        </tbody>
      </table>
    </div>
  </figure>`;
}

const CALLOUT_TONES = {
  warning: {
    box: 'border-light-secondary bg-light-surface-container-low text-light-on-surface',
    icon: 'text-light-secondary',
    symbol: 'warning'
  },
  danger: {
    box: 'border-light-error bg-light-error-container text-light-on-error-container',
    icon: 'text-light-error',
    symbol: 'warning'
  },
  insight: {
    box: 'border-light-primary bg-light-surface-container-low text-light-on-surface',
    icon: 'text-light-primary',
    symbol: 'lightbulb'
  }
};

function renderCallout(block) {
  const tone = CALLOUT_TONES[block.tone] || CALLOUT_TONES.insight;
  return `<aside class="flex gap-gutter-sm rounded-md border p-gutter-md ${tone.box}">
    <span class="material-symbols-outlined text-[20px] ${tone.icon}" aria-hidden="true">${tone.symbol}</span>
    <div class="flex flex-col gap-gutter-xs">
      ${block.title ? `<span class="font-title text-title-md font-bold">${block.title}</span>` : ''}
      <div class="flex flex-col gap-gutter-xs font-body text-body-md">${block.html}</div>
    </div>
  </aside>`;
}

function renderVisual(block) {
  return `<figure class="flex flex-col gap-gutter-sm">
    ${block.title ? `<figcaption class="flex items-center gap-gutter-sm"><span class="font-mono text-label-sm text-light-primary">Visual</span><span class="font-title text-title-md font-bold text-light-on-surface">${block.title}</span></figcaption>` : ''}
    ${block.html}
  </figure>`;
}

function renderWidget(block) {
  return `<section id="${block.id}" class="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm">
    <header class="flex flex-wrap items-center justify-between gap-gutter-sm">
      <div class="flex items-center gap-gutter-sm">
        <span class="rounded-sm bg-light-surface-variant px-gutter-sm py-0.5 font-mono text-label-sm text-light-primary">Interactive</span>
        <h2 class="font-title text-title-md text-light-on-surface">${block.title}</h2>
      </div>
      ${block.hint ? `<span class="font-mono text-label-sm text-light-on-surface-variant">${block.hint}</span>` : ''}
    </header>
    ${block.html}
  </section>`;
}

function renderLab(block) {
  return `<aside class="flex flex-col gap-gutter-md rounded-md border border-light-primary bg-light-surface-container-low p-gutter-lg sm:flex-row sm:items-center sm:justify-between">
    <div class="flex items-start gap-gutter-sm">
      <span class="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">science</span>
      <div class="flex flex-col gap-gutter-xs">
        <span class="font-mono text-label-sm font-bold text-light-primary">Lab · ${block.tag}</span>
        <span class="font-title text-title-md text-light-on-surface">${block.title}</span>
        <span class="font-body text-body-md text-light-on-surface-variant">${block.description}</span>
      </div>
    </div>
    <a href="${block.href}" class="inline-flex shrink-0 items-center gap-gutter-xs rounded bg-light-primary px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-primary transition-colors duration-state-change hover:bg-light-primary-container">${block.cta || 'Open the lab'} <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span></a>
  </aside>`;
}

/** Stable per-item rotation keeps the correct option from always appearing first. */
function choiceRotation(lessonId, itemIndex, count) {
  const seed = lessonId.split('').reduce((sum, char) => sum + char.charCodeAt(0), itemIndex);
  return (seed + itemIndex) % count;
}

function renderQuiz(block, lesson) {
  const bank = QUIZ_CHOICES[lesson.id];
  if (!Array.isArray(bank) || bank.length !== block.items.length) {
    throw new Error(
      `Quiz choices for ${lesson.id} must match its ${block.items.length} questions (found ${bank ? bank.length : 0}).`
    );
  }

  const items = block.items.map((item, i) => {
    const entry = bank[i];
    if (!Array.isArray(entry.choices) || entry.choices.length < 2) {
      throw new Error(`Quiz ${lesson.id} question ${i + 1} needs at least two choices.`);
    }

    const shift = choiceRotation(lesson.id, i, entry.choices.length);
    const choices = entry.choices.slice(shift).concat(entry.choices.slice(0, shift));
    const correct = (entry.choices.length - shift) % entry.choices.length;
    const group = `quiz-${lesson.id.replace(/\./g, '-')}-${i}`;
    const explanation = entry.why || item.a;

    const options = choices.map((choice, choiceIndex) => `<label class="quiz-choice">
          <input type="radio" name="${group}" value="${choiceIndex}" class="quiz-radio">
          <span>${escapeHtml(choice)}</span>
        </label>`).join('\n        ');

    return `<div class="quiz-item flex flex-col gap-gutter-sm border-t border-light-outline-variant pt-gutter-md first:border-t-0 first:pt-0" data-quiz-item data-correct="${correct}">
        <p class="font-body text-body-md font-bold text-light-on-surface">${i + 1}. ${item.q}</p>
        <fieldset class="flex flex-col gap-gutter-xs">
          <legend class="sr-only">Choose one answer for question ${i + 1}</legend>
        ${options}
        </fieldset>
        <div class="quiz-feedback hidden rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-sm" data-quiz-feedback role="status" aria-live="polite">
          <p class="font-mono text-label-sm font-bold" data-quiz-verdict></p>
          <p class="mt-gutter-xs font-body text-body-md text-light-on-surface-variant">${explanation}</p>
        </div>
      </div>`;
  }).join('\n      ');

  return `<section class="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm" data-quiz-section data-quiz-total="${block.items.length}">
    <header class="flex flex-wrap items-center justify-between gap-gutter-sm">
      <h2 class="font-headline text-headline-md text-light-on-surface">Check your understanding</h2>
      <span class="font-mono text-label-sm text-light-on-surface-variant tabular-nums">${block.items.length} question${block.items.length === 1 ? '' : 's'} · <span data-quiz-progress>0 / ${block.items.length} correct</span></span>
    </header>
    <div class="flex flex-col gap-gutter-md">
      ${items}
    </div>
  </section>`;
}

function renderBlock(block, sectionNumber, lesson) {
  switch (block.type) {
    case 'prose':
      return `<section class="flex flex-col gap-gutter-md">
        ${block.title ? `<div class="flex items-baseline gap-gutter-sm">
          <span class="font-mono text-label-sm text-light-primary tabular-nums">${String(sectionNumber).padStart(2, '0')}</span>
          <h2 class="font-headline text-headline-md text-light-on-surface">${block.title}</h2>
        </div>` : ''}
        <div class="lesson-prose">${block.html}</div>
      </section>`;
    case 'code':
      return renderCode(block);
    case 'table':
      return renderTable(block);
    case 'visual':
      return renderVisual(block);
    case 'widget':
      return renderWidget(block);
    case 'lab':
      return renderLab(block);
    case 'callout':
      return renderCallout(block);
    case 'quiz':
      return renderQuiz(block, lesson);
    default:
      throw new Error(`Unknown block type: ${block.type}`);
  }
}

function renderSidebar(module, lesson) {
  const links = module.lessons.map((item) => `<a href="${item.slug}.html" class="lesson-side-link"${item.id === lesson.id ? ' aria-current="page"' : ''}>
      <span class="font-mono text-label-sm text-light-primary tabular-nums">${item.id}</span>
      <span>${item.title}</span>
    </a>`).join('\n    ');

  return `<aside class="lg:col-span-3">
    <div class="flex flex-col gap-gutter-lg lg:sticky lg:top-20">
      <div class="flex flex-col gap-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm">
        <h2 class="font-title text-title-md font-bold text-light-on-surface">Objectives</h2>
        <ul class="flex flex-col gap-gutter-xs">
          ${lesson.objectives.map((objective) => `<li class="flex items-start gap-gutter-xs font-body text-body-md text-light-on-surface-variant">
            <span class="material-symbols-outlined mt-0.5 text-[16px] text-light-primary" aria-hidden="true">check</span>
            <span>${objective}</span>
          </li>`).join('\n          ')}
        </ul>
      </div>

      <nav aria-label="Module ${module.num} lessons" class="flex flex-col gap-gutter-xs rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-sm shadow-sm">
        <span class="px-gutter-sm py-gutter-xs font-mono text-label-sm text-light-on-surface-variant">Module ${module.num} · ${module.lessons.length} lessons</span>
    ${links}
      </nav>

      <a href="../../index.html#curriculum" class="inline-flex items-center gap-gutter-xs px-gutter-sm font-mono text-label-sm text-light-primary hover:underline">
        <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
        <span>All modules</span>
      </a>
      ${module.lab ? `<a href="${module.lab.href}" class="inline-flex items-center gap-gutter-xs px-gutter-sm font-mono text-label-sm text-light-primary hover:underline">
        <span class="material-symbols-outlined text-[16px]" aria-hidden="true">science</span>
        <span>${module.lab.label}</span>
      </a>` : ''}
    </div>
  </aside>`;
}

function renderLessonNav(module, lesson, index) {
  const prev = module.lessons[index - 1];
  const next = module.lessons[index + 1];
  const back = `<a href="../../index.html#curriculum" class="inline-flex items-center gap-gutter-xs font-mono text-label-sm text-light-on-surface-variant hover:text-light-on-surface">← Back to curriculum</a>`;

  return `<nav aria-label="Lesson navigation" class="flex flex-wrap items-center justify-between gap-gutter-md border-t border-light-outline-variant pt-gutter-lg">
    ${prev ? `<a href="${prev.slug}.html" class="flex flex-col gap-gutter-xs font-mono text-label-sm text-light-on-surface-variant hover:text-light-on-surface">
      <span class="text-light-on-surface-variant">← ${prev.id}</span>
      <span class="font-title text-title-md text-light-on-surface">${prev.title}</span>
    </a>` : back}
    ${next ? `<a href="${next.slug}.html" class="flex flex-col items-end gap-gutter-xs text-right font-mono text-label-sm text-light-on-surface-variant hover:text-light-on-surface">
      <span>${next.id} →</span>
      <span class="font-title text-title-md text-light-on-surface">${next.title}</span>
    </a>` : back}
  </nav>`;
}

function renderLesson(module, lesson, index) {
  let sectionNumber = 0;
  const blocks = lesson.blocks
    .map((block) => {
      if (block.type === 'prose') sectionNumber += 1;
      return renderBlock(block, sectionNumber, lesson);
    })
    .join('\n\n');

  const scripts = [
    ...(lesson.scripts || []),
    ...lesson.blocks.filter((block) => block.type === 'widget' && block.script).map((block) => block.script)
  ]
    .map((script) => `  <script src="../../assets/js/${script}"></script>`)
    .join('\n');

  const html = `${head(lesson)}
<body class="bg-light-surface text-light-on-surface font-body antialiased selection:bg-light-primary selection:text-light-on-primary">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="min-h-screen flex flex-col">
${rebase(buildHeader(null, 'tracks'), '../../')}

    <main id="main-content" class="flex-1 page-enter">
      <section class="border-b border-light-outline-variant bg-light-surface">
        <div class="max-w-[1200px] mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-md">
          <div class="flex flex-wrap items-center gap-gutter-sm font-mono text-label-sm">
            <a href="../../index.html" class="text-light-primary hover:underline">Curriculum</a>
            <span class="text-light-outline-variant">/</span>
            <a href="../../index.html#curriculum" class="text-light-primary hover:underline">Module ${module.num} · ${module.title}</a>
            <span class="text-light-outline-variant">/</span>
            <span class="text-light-on-surface-variant">Lesson ${lesson.id}</span>
          </div>
          <div class="flex flex-col gap-gutter-md md:flex-row md:items-end md:justify-between">
            <div class="flex flex-col gap-gutter-xs">
              <h1 class="font-display text-display-lg-mobile text-balance text-light-on-surface lg:text-display-lg">${lesson.title}</h1>
              <p class="max-w-prose text-pretty font-body text-body-lg text-light-on-surface-variant">${lesson.subtitle}</p>
            </div>
            <span class="self-start rounded-sm border border-light-outline-variant bg-light-surface-container-low px-gutter-sm py-gutter-xs font-mono text-label-sm text-light-primary md:self-auto">${lesson.minutes} min · Lesson ${String(index + 1).padStart(2, '0')} / ${module.lessons.length}</span>
          </div>
        </div>
      </section>

      <div class="max-w-[1200px] mx-auto px-page-margin py-section grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
${renderSidebar(module, lesson)}

        <article class="flex flex-col gap-gutter-xl lg:col-span-9">
${blocks}

${renderLessonNav(module, lesson, index)}
        </article>
      </div>
    </main>

${rebase(buildFooter(null), '../../')}
  </div>

  <script src="../../assets/js/site.js"></script>
  <script src="../../assets/js/lesson.js"></script>
${scripts}
</body>
</html>
`;

  const dir = path.join(LESSONS_DIR, `module-${module.num}`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${lesson.slug}.html`), html);
}

function main() {
  const files = fs.readdirSync(CONTENT_DIR).filter((file) => /^module-\d+\.js$/.test(file)).sort();
  if (files.length === 0) {
    console.log('No content modules found.');
    return;
  }

  for (const file of files) {
    const module = require(path.join(CONTENT_DIR, file));
    console.log(`Module ${module.num} · ${module.title}`);
    module.lessons.forEach((lesson, index) => {
      renderLesson(module, lesson, index);
      console.log(`  ${lesson.id} -> lessons/module-${module.num}/${lesson.slug}.html`);
    });
  }
}

main();
