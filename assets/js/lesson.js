(() => {
  'use strict';

  // Quiz answers: reveal / hide.
  document.querySelectorAll('.quiz-reveal').forEach((button) => {
    button.addEventListener('click', () => {
      const answer = button.nextElementSibling;
      const open = !answer.classList.toggle('hidden');
      button.setAttribute('aria-expanded', String(open));
      button.textContent = open ? 'Hide answer' : 'Show answer';
    });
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
