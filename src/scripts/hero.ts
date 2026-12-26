import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

// Mientras está la cortina de entrada, la página no tiene barra de scroll (overflow: hidden) y los pines
// de ScrollTrigger se miden con el ancho completo. Al quitarla aparece la barra: hay que volver a medir,
// si no los pines quedan ~15 px más anchos que la página y aparece scroll horizontal.
window.addEventListener('foxmind:ready', () => ScrollTrigger.refresh(), { once: true });

declare global {
  interface Window { __heroReady?: boolean; __fmOpen?: boolean }
}

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Scroll suave sincronizado con ScrollTrigger. No se activa con movimiento reducido. */
function initSmoothScroll() {
  if (reduceMotion()) return;
  const lenis = new Lenis({ anchors: { offset: -80 }, lerp: 0.12 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

/** Botón levemente magnético. */
function initMagnet(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('[data-magnet]').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' });
    const y = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - (r.left + r.width / 2)) * 0.18);
      y((e.clientY - (r.top + r.height / 2)) * 0.3);
    });
    el.addEventListener('pointerleave', () => { x(0); y(0); });
  });
}

/** Parallax de capas según la posición del puntero (profundidad 2.5D). */
function initPointerParallax(hero: HTMLElement) {
  const depth: Record<string, number> = { sky: 4, mountains: 9, hills: 16, front: 26 };
  const movers = [...hero.querySelectorAll<HTMLElement>('[data-layer]')].map((el) => ({
    d: depth[el.dataset.layer!] ?? 0,
    x: gsap.quickTo(el, 'x', { duration: 1.1, ease: 'power3' }),
    y: gsap.quickTo(el, 'y', { duration: 1.1, ease: 'power3' }),
  }));
  // Foxy está junto a la ventana del producto: solo se inclina hacia el cursor.
  const foxy = hero.querySelector<HTMLElement>('[data-foxy]');
  const foxR = foxy && gsap.quickTo(foxy, 'rotation', { duration: 1, ease: 'power3' });

  hero.addEventListener('pointermove', (e) => {
    const nx = e.clientX / innerWidth - 0.5;
    const ny = e.clientY / innerHeight - 0.5;
    movers.forEach((m) => { m.x(-nx * m.d); m.y(-ny * m.d * 0.5); });
    foxR?.(nx * 5);
  });
  hero.addEventListener('pointerleave', () => {
    movers.forEach((m) => { m.x(0); m.y(0); });
    foxR?.(0);
  });
}

/** Entrada: palabras del título y Foxy. */
function playIntro(hero: HTMLElement) {
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.to(hero.querySelectorAll('.w > span'), { y: 0, duration: 0.9, stagger: 0.06 })
    .to(hero.querySelectorAll('.lead, .ctas'), { opacity: 1, duration: 0.7, stagger: 0.1 }, '-=0.6')
    .to(hero.querySelector('.window'), { opacity: 1, duration: 0.8 }, 0.25)
    .fromTo(hero.querySelector('[data-foxy-pop]'), { opacity: 0, y: 60, scale: 0.9 },
      { opacity: 1, y: 0, scale: 1, duration: 1, ease: 'back.out(1.6)' }, 0.35)
    .to(hero.querySelector('.scroll-hint'), { opacity: 1, duration: 0.6 }, '-=0.4');
  return tl;
}

/** Recorrido con scroll: la cámara "entra" al paisaje y el texto se despide. */
function initScrollScene(hero: HTMLElement) {
  const q = (s: string) => hero.querySelectorAll<HTMLElement>(s);
  const mm = gsap.matchMedia();

  // La pista de scroll se oculta con una clase apenas se empieza a bajar (la entrada anima su opacidad
  // y competiría con un tween de salida).
  ScrollTrigger.create({
    trigger: hero,
    start: 'top+=40 top',
    end: 'max',
    toggleClass: { targets: hero.querySelector('.scroll-hint')!, className: 'is-gone' },
  });

  // Escritorio: hero fijado durante un tramo corto con empuje de cámara.
  mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: hero, start: 'top top', end: '+=70%', scrub: 0.6, pin: true, anticipatePin: 1 },
      defaults: { ease: 'none' },
    });
    tl.to(q('[data-copy], [data-product]'), { y: -90, opacity: 0, duration: 0.5 }, 0)
      .to(q('[data-layer="sky"]'), { yPercent: 4, duration: 1 }, 0)
      .to(q('[data-layer="mountains"]'), { scale: 1.06, yPercent: 3, duration: 1 }, 0)
      .to(q('[data-layer="hills"]'), { scale: 1.14, yPercent: 6, duration: 1 }, 0)
      .to(q('[data-layer="front"]'), { scale: 1.3, yPercent: 12, duration: 1 }, 0)
      // Del día a la noche. La noche se completa antes del final del pin (≈46 %) porque
      // «Cómo nació» sube encima del hero mientras sigue fijado (margin-top negativo en Story).
      .to(q('[data-dusk]'), { opacity: 1, duration: 0.22 }, 0.06)
      .to(q('[data-night]'), { opacity: 1, duration: 0.26 }, 0.2)
      .to(q('[data-dusk]'), { opacity: 0, duration: 0.12 }, 0.44);
  });

  // Tablet y móvil: parallax simple sin fijar la sección.
  mm.add('(max-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    const st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
    gsap.to(q('[data-layer="mountains"]'), { yPercent: 6, ease: 'none', scrollTrigger: st });
    gsap.to(q('[data-layer="hills"]'), { yPercent: 12, ease: 'none', scrollTrigger: st });
    gsap.to(q('[data-layer="front"]'), { yPercent: 20, ease: 'none', scrollTrigger: st });
    gsap.to(q('[data-copy]'), { yPercent: -15, opacity: 0.2, ease: 'none', scrollTrigger: { ...st, end: '60% top' } });
    // El hero mide más que la pantalla: el día se queda mientras se mira el producto y la noche
    // llega cuando su pie entra en pantalla, para fundirse con «Cómo nació».
    const foot = (from: string, to: string) => ({ trigger: hero, start: from, end: to, scrub: true });
    gsap.to(q('[data-foot-fade]'), { opacity: 1, ease: 'power3.out', scrollTrigger: foot('bottom bottom', 'bottom 90%') });
    gsap.to(q('[data-dusk]'), { opacity: 1, ease: 'none', scrollTrigger: foot('bottom bottom', 'bottom 75%') });
    gsap.to(q('[data-night]'), { opacity: 1, ease: 'none', scrollTrigger: foot('bottom 88%', 'bottom 50%') });
    gsap.to(q('[data-product]'), { opacity: 0, ease: 'none', scrollTrigger: foot('bottom 70%', 'bottom 35%') });
  });
}

export function initHero() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return;
  if (reduceMotion()) {
    document.documentElement.classList.remove('js-anim');
    return;
  }

  window.__heroReady = true;
  initSmoothScroll();
  // La entrada arranca cuando la cortina (Loader.astro) empieza a abrirse, así se ve detrás de las hojas.
  const root = document.documentElement;
  if (!root.classList.contains('fm-loading') || window.__fmOpen) playIntro(hero);
  else window.addEventListener('foxmind:open', () => gsap.delayedCall(0.4, () => playIntro(hero)), { once: true });
  initScrollScene(hero);

  if (finePointer()) {
    initPointerParallax(hero);
    initMagnet(hero);
  }
}
