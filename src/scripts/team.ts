import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * «Equipo»: las tarjetas entran en cascada y, con mouse, se inclinan un poco hacia el puntero
 * (el medallón y Foxy tienen translateZ, así que "flotan" sobre la tarjeta).
 */
export function initTeam() {
  const section = document.querySelector<HTMLElement>('[data-team]');
  if (!section) return;
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from(section.querySelectorAll('[data-team-card]'), {
      y: 48, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.12,
      scrollTrigger: { trigger: section.querySelector('.cards'), start: 'top 80%' },
    });
  });

  mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
    const cards = [...section.querySelectorAll<HTMLElement>('[data-tilt]')];
    const offs = cards.map((card) => {
      const rx = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3.out' });
      const ry = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3.out' });
      const move = (e: PointerEvent) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        ry(px * 10);
        rx(-py * 8);
      };
      const leave = () => { rx(0); ry(0); };
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerleave', leave);
      return () => {
        card.removeEventListener('pointermove', move);
        card.removeEventListener('pointerleave', leave);
        gsap.set(card, { clearProps: 'transform' });
      };
    });
    return () => offs.forEach((off) => off());
  });
}
