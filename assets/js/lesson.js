(() => {
  'use strict';

  // Self-check quizzes: choose an answer, get immediate feedback.
  document.querySelectorAll('[data-quiz-section]').forEach((section) => {
    const items = Array.from(section.querySelectorAll('[data-quiz-item]'));
    const progress = section.querySelector('[data-quiz-progress]');

    const updateProgress = () => {
      if (!progress) return;
      const correct = items.filter((item) => item.dataset.result === 'correct').length;
      progress.textContent = `${correct} / ${items.length} correct`;
    };

    items.forEach((item) => {
      const correct = Number(item.dataset.correct);
      const feedback = item.querySelector('[data-quiz-feedback]');
      const verdict = item.querySelector('[data-quiz-verdict]');
      const labels = Array.from(item.querySelectorAll('.quiz-choice'));

      item.querySelectorAll('input[type="radio"]').forEach((input) => {
        input.addEventListener('change', () => {
          const chosen = Number(input.value);
          const isCorrect = chosen === correct;

          labels.forEach((label, index) => {
            label.classList.remove('quiz-choice-selected', 'quiz-choice-correct', 'quiz-choice-wrong');
            if (index === chosen) label.classList.add('quiz-choice-selected');
            if (index === correct) label.classList.add('quiz-choice-correct');
            if (index === chosen && !isCorrect) label.classList.add('quiz-choice-wrong');
          });

          item.dataset.answered = 'true';
          item.dataset.result = isCorrect ? 'correct' : 'incorrect';
          feedback.classList.remove('hidden');
          verdict.textContent = isCorrect ? 'Correct' : 'Not quite - the correct choice is highlighted';
          verdict.className = isCorrect
            ? 'font-mono text-label-sm font-bold text-success'
            : 'font-mono text-label-sm font-bold text-light-error';
          updateProgress();
        });
      });
    });

    updateProgress();
  });

  // Copy-to-clipboard for code blocks.
  document.querySelectorAll('.copy-code').forEach((button) => {
    button.addEventListener('click', async () => {
      const code = button.closest('figure').querySelector('code');
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code.innerText);
        button.textContent = 'Copied';
      } catch {
        button.textContent = 'Copy failed';
      }
      setTimeout(() => {
        button.textContent = 'Copy';
      }, 1600);
    });
  });
})();
