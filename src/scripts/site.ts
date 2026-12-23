/* Small, dependency-free behaviors shared by every page. */

// --- Email: assembled at runtime to keep it out of static markup -------------
document.querySelectorAll<HTMLAnchorElement>('[data-email]').forEach((a) => {
  const rev = (s: string) => s.split('').reverse().join('');
  const user = rev(a.dataset.u ?? '');
  const domain = rev(a.dataset.d ?? '');
  if (!user || !domain) return;
  const addr = `${user}@${domain}`;
  a.href = `mailto:${addr}`;
  const label = a.querySelector('[data-email-text]');
  if (label) label.textContent = addr;
});

// --- Scroll reveal -----------------------------------------------------------
const revealEls = document.querySelectorAll<HTMLElement>('[data-reveal]');
if ('IntersectionObserver' in window && revealEls.length) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
  );
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-visible'));
}

// Make sure nothing is hidden when printing / saving as PDF.
window.addEventListener('beforeprint', () => {
  revealEls.forEach((el) => el.classList.add('is-visible'));
});

// --- Print buttons -----------------------------------------------------------
document.querySelectorAll<HTMLButtonElement>('[data-print]').forEach((btn) => {
  btn.addEventListener('click', () => window.print());
});
