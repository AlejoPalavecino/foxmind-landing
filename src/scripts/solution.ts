import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * «La solución». Escritorio (≥1000 px): la vista queda fija y cambia según el paso que cruza
 * el centro de la pantalla. Móvil: cada vista en línea se "enciende" al entrar en pantalla
 * (dispara sus micro-animaciones CSS). Sin JS se ve todo en línea y estático.
 */
export function initSolution() {
  const section = document.querySelector<HTMLElement>('[data-solution]');
  if (!section) return;
  const steps = [...section.querySelectorAll<HTMLElement>('[data-step]')];
  const stageViews = [...section.querySelectorAll<HTMLElement>('.stage-view, [data-slide]')];
  const list = section.querySelector<HTMLElement>('.steps');
  const root = document.documentElement;
  const mm = gsap.matchMedia();

  // Hay una vista y una slide por paso: el índice dentro de su propio grupo decide.
  const slides = stageViews.filter((el) => el.hasAttribute('data-slide'));
  const views = stageViews.filter((el) => !el.hasAttribute('data-slide'));
  const setActive = (i: number) => {
    steps.forEach((s, j) => s.classList.toggle('is-active', i === j));
    slides.forEach((v, j) => v.classList.toggle('is-active', i === j));
    views.forEach((v, j) => v.classList.toggle('is-active', i === j));
  };

  mm.add('(min-width: 1000px)', () => {
    root.classList.add('solution-sticky');
    setActive(0);
    const triggers = steps.map((step, i) =>
      ScrollTrigger.create({
        trigger: step,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => { if (self.isActive) setActive(i); },
      }),
    );
    if (list) {
      triggers.push(ScrollTrigger.create({
        trigger: list, start: 'top 55%', end: 'bottom 70%',
        onUpdate: (self) => list.style.setProperty('--fill', self.progress.toFixed(3)),
      }));
    }
    ScrollTrigger.refresh();
    return () => {
      list?.style.removeProperty('--fill');
      triggers.forEach((tr) => tr.kill());
      root.classList.remove('solution-sticky');
    };
  });

  mm.add('(max-width: 999px)', () => {
    section.querySelectorAll<HTMLElement>('.inline-view').forEach((view) => {
      ScrollTrigger.create({
        trigger: view, start: 'top 82%', once: true,
        onEnter: () => view.classList.add('is-active'),
      });
    });
  });
}
