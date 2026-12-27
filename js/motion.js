/**
 * Compact 4-Section Motion Choreography + Adaptive Navbar Theme Observer
 * Preserves GSAP + ScrollTrigger without redundant smooth-scroll engines.
 */
export function initMotion() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = document.querySelector('[data-nav]');
  const themedSections = [...document.querySelectorAll('[data-theme]')];

  const updateNav = () => {
    if (!nav) return;
    nav.classList.toggle('is-scrolled', window.scrollY > 36);
    const probeY = Math.min(40, window.innerHeight * 0.07);
    let activeTheme = 'dark';
    for (const sec of themedSections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom > probeY) {
        activeTheme = sec.dataset.theme || 'dark';
        break;
      }
    }
    nav.setAttribute('data-nav-theme', activeTheme);
  };

  window.addEventListener('scroll', updateNav, { passive: true });
  window.addEventListener('resize', updateNav, { passive: true });
  updateNav();

  // Active nav indicator
  const navLinks = [...document.querySelectorAll('.site-nav__link[href^="#"]')];
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
        });
      });
    },
    { rootMargin: '-38% 0px -45% 0px', threshold: 0 }
  );
  navLinks.forEach((l) => {
    const target = document.getElementById(l.getAttribute('href').slice(1));
    if (target) spy.observe(target);
  });

  if (!window.gsap || !window.ScrollTrigger || prefersReduced) return;

  gsap.registerPlugin(ScrollTrigger);

  // Crisp hero settle (immediately readable at landing)
  gsap.from('[data-hero-reveal]', {
    y: 14,
    duration: 0.62,
    stagger: 0.06,
    ease: 'power3.out',
    clearProps: 'transform',
  });

  // Parallax showcase gentle entrance
  gsap.from('.showcase-copy > *', {
    y: 18,
    duration: 0.65,
    stagger: 0.07,
    ease: 'power3.out',
    clearProps: 'transform',
    scrollTrigger: { trigger: '#showcase', start: 'top 82%', once: true },
  });

  // Selected Works compact stagger
  gsap.from('.work-card', {
    y: 16,
    duration: 0.55,
    stagger: { amount: 0.24, from: 'start' },
    ease: 'power3.out',
    clearProps: 'transform',
    scrollTrigger: { trigger: '#selected-works', start: 'top 84%', once: true },
  });

  // Creative Playground gentle reveal
  gsap.from('.playground-header > *, .playground-stage', {
    y: 18,
    duration: 0.65,
    stagger: 0.08,
    ease: 'power3.out',
    clearProps: 'transform',
    scrollTrigger: { trigger: '#playground', start: 'top 82%', once: true },
  });

  // Closing About & Contact settle
  gsap.from('.closing-about, .closing-contact', {
    y: 18,
    duration: 0.65,
    stagger: 0.08,
    ease: 'power3.out',
    clearProps: 'transform',
    scrollTrigger: { trigger: '#about-contact', start: 'top 85%', once: true },
  });

  ScrollTrigger.refresh();
}
