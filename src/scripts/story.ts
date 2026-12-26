import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * «Cómo nació»: en escritorio la sección queda fijada y el recorrido avanza en horizontal
 * (de la mesa de noche al amanecer). En móvil y con movimiento reducido se lee en vertical.
 */
export function initStory() {
  const section = document.querySelector<HTMLElement>('[data-story]');
  const pin = section?.querySelector<HTMLElement>('[data-story-pin]');
  const track = section?.querySelector<HTMLElement>('[data-story-track]');
  if (!section || !pin || !track) return;

  const root = document.documentElement;
  const mm = gsap.matchMedia();

  mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
    root.classList.add('story-h');
    const distance = () => track.scrollWidth - window.innerWidth;
    const fill = section.querySelector<HTMLElement>('[data-progress-fill]');
    const steps = [...section.querySelectorAll<HTMLElement>('[data-progress-step]')];
    const chapters = [...section.querySelectorAll<HTMLElement>('[data-chapter]')];

    // Marca en la barra el capítulo que ocupa más ancho visible de la pantalla.
    const syncProgress = (progress: number) => {
      if (fill) fill.style.transform = `scaleX(${progress})`;
      let active = -1;
      let best = 0;
      chapters.forEach((ch, i) => {
        const r = ch.getBoundingClientRect();
        const visible = Math.min(r.right, window.innerWidth) - Math.max(r.left, 0);
        if (visible > best) { best = visible; active = i; }
      });
      steps.forEach((s, i) => s.classList.toggle('is-active', i === active));
    };

    // onUpdate del tween (no del ScrollTrigger): con scrub, el track sigue moviéndose después del scroll.
    const move = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      onUpdate() { syncProgress(this.progress()); },
      scrollTrigger: {
        trigger: pin,
        start: 'top top',
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    // El título entra antes que el resto: mientras la sección sube sobre el hero ya nocturno,
    // la introducción arranca más arriba y se acomoda. Así no queda una pantalla oscura sin nada que leer.
    const intro = section.querySelector<HTMLElement>('[data-story-intro]');
    if (intro) {
      gsap.fromTo(intro, { y: () => -window.innerHeight * 0.28 }, {
        y: 0, ease: 'none',
        scrollTrigger: { trigger: section, start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true },
      });
    }

    chapters.forEach((ch) => {
      const art = ch.querySelector('[data-art]');
      const text = ch.querySelector('[data-text]');
      // La ilustración se desplaza un poco más lento que la escena (profundidad).
      gsap.fromTo(art, { xPercent: 5, rotate: -1.5 }, {
        xPercent: -5, rotate: 1, ease: 'none',
        scrollTrigger: { trigger: ch, containerAnimation: move, start: 'left right', end: 'right left', scrub: true },
      });
      gsap.fromTo(text, { y: 36, opacity: 0 }, {
        y: 0, opacity: 1, ease: 'power2.out',
        scrollTrigger: { trigger: ch, containerAnimation: move, start: 'left 80%', end: 'left 40%', scrub: true },
      });
    });

    return () => root.classList.remove('story-h');
  });

  mm.add('(max-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    section.querySelectorAll<HTMLElement>('[data-chapter] .stage').forEach((el) => {
      gsap.from(el, { y: 40, opacity: 0, duration: 0.7, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
  });

}
