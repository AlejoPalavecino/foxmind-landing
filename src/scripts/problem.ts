import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * «El problema»: las hojas caen sobre la mesa a medida que se baja (scrub, se puede rebobinar)
 * y su garabato se dibuja al apoyarse. Con movimiento reducido todo queda estático.
 */
export function initProblem() {
  const section = document.querySelector<HTMLElement>('[data-problem]');
  const papers = [...(section?.querySelectorAll<HTMLElement>('[data-paper]') ?? [])];
  if (!section || !papers.length) return;

  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from(section.querySelector('[data-problem-head]'), {
      y: 30, opacity: 0, duration: 0.8, ease: 'power2.out',
      scrollTrigger: { trigger: section, start: 'top 70%' },
    });

    // Colinas del borde superior: las de atrás suben más lento (profundidad).
    section.querySelectorAll<SVGPathElement>('[data-hill]').forEach((hill) => {
      const k = Number(hill.dataset.hill) || 0.5;
      gsap.fromTo(hill, { y: 36 * k }, {
        y: -10 * k, ease: 'none',
        scrollTrigger: { trigger: section, start: 'top bottom', end: 'top 30%', scrub: true },
      });
    });

    // Parallax de los objetos de mesa: los más "cercanos" se desplazan más.
    section.querySelectorAll<HTMLElement>('[data-desk]').forEach((img) => {
      const speed = Number(img.dataset.desk) || 0.5;
      gsap.fromTo(img, { yPercent: 40 * speed, rotation: -6 * speed }, {
        yPercent: -40 * speed, rotation: 6 * speed, ease: 'none',
        scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    // Una línea de tiempo por hoja: funciona igual en la grilla 2×2 y en la columna del móvil.
    papers.forEach((paper, i) => {
      const paths = paper.querySelectorAll('.doodle path');
      const side = i % 2 ? 1 : -1;
      gsap.set(paths, { strokeDasharray: 1, strokeDashoffset: 1 });
      gsap.timeline({
        defaults: { ease: 'power2.out' },
        scrollTrigger: { trigger: paper.parentElement, start: 'top 98%', end: 'top 58%', scrub: 0.7 },
      })
        .fromTo(paper,
          { y: -120, x: side * 36, rotation: side * 12, opacity: 0, scale: 1.06 },
          { y: 0, x: 0, rotation: 0, opacity: 1, scale: 1, duration: 1 })
        .to(paths, { strokeDashoffset: 0, duration: 0.5, stagger: 0.1, ease: 'none' }, 0.6);
    });
  });
}
