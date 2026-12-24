const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ===== Scroll reveal, staggered inside each group ===== */
const groups = [
  '.section-intro-block',
  '.apple-stats-grid > *',
  '.apple-timeline > *',
  '.apple-grid-two > *',
  '.apple-app-grid > *',
  '#support .apple-info-card',
  '.apple-contact-card',
  '.content-section .single-col-max',
];
const targets: HTMLElement[] = [];
for (const selector of groups) {
  document.querySelectorAll<HTMLElement>(selector).forEach((el, i) => {
    if (el.classList.contains('reveal')) return;
    el.classList.add('reveal');
    el.style.setProperty('--reveal-delay', `${(i % 3) * 0.09}s`);
    targets.push(el);
  });
}
if (reduceMotion) {
  targets.forEach((el) => el.classList.add('is-visible'));
} else {
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      const el = target as HTMLElement;
      el.classList.add('is-visible');
      observer.unobserve(el);
      // Drop the stagger delay once shown so hover feels instant
      setTimeout(() => el.style.removeProperty('--reveal-delay'), 1200);
      countUp(el);
    }
  }, { threshold: 0, rootMargin: '0px 0px -60px 0px' });
  targets.forEach((el) => observer.observe(el));
}

/* ===== Count up numbers in stat cards: "10+ years", "1,5 млн+" ===== */
function countUp(card: HTMLElement) {
  const value = card.querySelector('.stat-value');
  const text = value?.textContent ?? '';
  const match = text.match(/^(\d+(?:[.,]\d+)?)(.*)$/);
  if (!value || !match) return;
  const [, number, suffix] = match;
  const mark = number.includes(',') ? ',' : '.';
  const end = parseFloat(number.replace(',', '.'));
  const decimals = (number.split(/[.,]/)[1] ?? '').length;
  let start: number | undefined;
  const step = (now: number) => {
    start ??= now;
    const progress = Math.min((now - start) / 1400, 1);
    const eased = 1 - (1 - progress) ** 3;
    value.textContent = progress < 1 ? (end * eased).toFixed(decimals).replace('.', mark) + suffix : text;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ===== Gentle 3D tilt on device frames, mouse only ===== */
if (!reduceMotion && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll<HTMLElement>('.apple-device-frame').forEach((frame) => {
    frame.addEventListener('mousemove', (e) => {
      const r = frame.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      frame.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) scale(1.015)`;
    });
    frame.addEventListener('mouseleave', () => { frame.style.transform = ''; });
  });
}

function store(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch { /* storage blocked: the choice lasts for this page */ }
}

/* ===== Language links: remember the choice before leaving ===== */
document.querySelectorAll<HTMLElement>('.lang-switch a').forEach((link) => {
  link.addEventListener('click', () => store('lang', link.dataset.lang!));
});

/* ===== Theme: auto (default) / light / dark ===== */
const root = document.documentElement;
const themeButtons = document.querySelectorAll<HTMLButtonElement>('.theme-switch button');
function syncTheme() {
  const mode = root.dataset.theme ?? 'auto';
  themeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
}
themeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const mode = button.dataset.mode!;
    if (mode === 'auto') delete root.dataset.theme;
    else root.dataset.theme = mode;
    store('theme', mode === 'auto' ? null : mode);
    syncTheme();
  });
});
syncTheme();

/* ===== Back to top ===== */
const toTop = document.getElementById('topcontrol')!;
const syncTop = () => { toTop.hidden = scrollY < 100; };
addEventListener('scroll', syncTop, { passive: true });
toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
syncTop();
