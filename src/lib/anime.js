// Apparition des blocs au défilement, sans bibliothèque.
// Rien ne bouge si le visiteur a demandé à réduire les animations, ni pour ce qui est déjà à l'écran au chargement.
const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!calme && 'IntersectionObserver' in window) {
  const groupes = 'main :is(.how__steps, .work, .posts, .faq-grid, .tm__list, .vals, .cards, .cat, .tools-grid, .also, .uses, .flow, .src__list, .tarifs__cols, .svc__cols, .read, .proches) > *';
  const seuls = 'main section :is(h2, .kicker), main .post, main .svc, main .plan__d, main .notice h2';
  const els = [...new Set([...document.querySelectorAll(groupes), ...document.querySelectorAll(seuls)])].filter((e) => !e.closest('.calc, .hero, .menu, form'));
  // Une fois le bloc affiché, la classe est retirée : ses propres effets de survol répondent alors sans délai
  const finir = (e) => { e.classList.remove('anime', 'vu'); e.style.removeProperty('--d'); };
  // La marge haute compte comme vus les blocs dépassés d'un coup (ancre, touche Fin) : ils ne restent jamais masqués.
  // La marge basse lance l'apparition juste avant l'entrée à l'écran.
  const vu = new IntersectionObserver((entrees) => entrees.forEach(({ isIntersecting, target, boundingClientRect: r }) => {
    if (!isIntersecting) return;
    vu.unobserve(target);
    if (r.bottom < 0) return finir(target);
    target.classList.add('vu');
    setTimeout(() => finir(target), 700);
  }), { rootMargin: '100000px 0px 40px 0px' });
  const bas = window.innerHeight * 0.92;
  // Mesures d'abord, écritures ensuite : une seule mise en page
  const caches = els.filter((e) => e.getBoundingClientRect().top >= bas);
  const connus = new Set(els);
  const rangs = caches.map((e) => [...(e.parentElement?.children ?? [])].filter((x) => connus.has(x)).indexOf(e));
  caches.forEach((e, i) => {
    e.style.setProperty('--d', `${Math.min(Math.max(0, rangs[i]), 3) * 45}ms`);
    e.classList.add('anime');
    vu.observe(e);
  });
}
