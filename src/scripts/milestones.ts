import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

/** Busca en qué fracción del sendero (0–1) queda el punto más cercano a (x, y). */
function progressAt(path: SVGPathElement, x: number, y: number) {
  const total = path.getTotalLength();
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i <= 300; i++) {
    const p = path.getPointAtLength((i / 300) * total);
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) { bestD = d; best = i / 300; }
  }
  return best;
}

/**
 * «El camino hasta acá»: con el scroll se recorre el sendero; Foxy avanza
 * y cada parada se enciende cuando llega. Solo en escritorio y con movimiento permitido.
 */
export function initMilestones() {
  const section = document.querySelector<HTMLElement>('[data-road]');
  const wrap = section?.querySelector<HTMLElement>('[data-road-wrap]');
  const path = section?.querySelector<SVGPathElement>('[data-road-path]');
  const walked = section?.querySelector<SVGPathElement>('[data-road-walked]');
  const walker = section?.querySelector<HTMLElement>('[data-walker]');
  if (!section || !wrap || !path || !walked || !walker) return;

  const stops = [...section.querySelectorAll<HTMLElement>('[data-stop]')];
  const mm = gsap.matchMedia();

  mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: wrap, start: 'top 75%', end: 'center 42%', scrub: 0.8 },
    });

    tl.set(walker, { opacity: 1 }, 0)
      .fromTo(walked, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1 }, 0)
      .fromTo(walker, { x: 0, y: 0 }, {
        duration: 1,
        motionPath: { path, align: path, alignOrigin: [0.5, 0.95] },
      }, 0);

    stops.forEach((stop) => {
      const at = progressAt(path, Number(stop.dataset.x), Number(stop.dataset.y));
      const badge = stop.querySelector('.badge');
      const card = stop.querySelector('.card');
      gsap.set(badge, { scale: 0.55, opacity: 0.35 });
      gsap.set(card, { opacity: 0, y: 18 });
      tl.to(badge, { scale: 1, opacity: 1, duration: 0.06, ease: 'back.out(2)' }, Math.max(0, at - 0.04))
        .to(card, { opacity: 1, y: 0, duration: 0.07, ease: 'power2.out' }, at);
    });
  });

  mm.add('(max-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    stops.forEach((stop) => {
      gsap.from(stop, { x: -24, opacity: 0, duration: 0.6, ease: 'power2.out', scrollTrigger: { trigger: stop, start: 'top 88%' } });
    });
  });
}
