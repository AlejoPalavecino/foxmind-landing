import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** «Adaptar»: elegir qué necesita el estudiante cambia el formato (clic, flechas, Inicio y Fin). */
export function initAdapt() {
  const root = document.querySelector<HTMLElement>('[data-adapt]');
  if (!root) return;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[role="tabpanel"]')];

  const select = (index: number) => {
    const height = root.offsetHeight;
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].classList.toggle('is-on', i === index);
    });
    // En celular cada formato tiene su alto: las animaciones de más abajo se vuelven a medir.
    if (root.offsetHeight !== height) ScrollTrigger.refresh();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', (e) => {
      const after = (i + 1) % tabs.length;
      const before = (i - 1 + tabs.length) % tabs.length;
      const next = { ArrowDown: after, ArrowRight: after, ArrowUp: before, ArrowLeft: before, Home: 0, End: tabs.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(next);
      tabs[next].focus();
    });
  });

  root.dataset.ready = '';
}
