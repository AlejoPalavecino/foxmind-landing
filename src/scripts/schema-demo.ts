import { ScrollTrigger } from 'gsap/ScrollTrigger';

const SVG = 'http://www.w3.org/2000/svg';
const PAD = 6; // separación entre la flecha y el borde del concepto

/**
 * Demo de «Conectar ideas».
 * 1) Dibuja las flechas en píxeles, de borde a borde de cada concepto, con su etiqueta en el medio.
 * 2) Explorar: cada concepto o flecha seleccionado muestra su explicación (aria-pressed + aria-live).
 * 3) Recorrido automático al entrar en pantalla: escribir → enviar → preparar → dibujar.
 *    Con movimiento reducido no hay recorrido: queda el esquema completo.
 */
export function initSchemaDemo() {
  const demo = document.querySelector<HTMLElement>('[data-demo]');
  if (!demo) return;
  const canvas = demo.querySelector<HTMLElement>('[data-canvas]')!;
  const svg = demo.querySelector<SVGSVGElement>('[data-edges]')!;
  const nodes = [...demo.querySelectorAll<HTMLButtonElement>('[data-node]')];
  const labels = [...demo.querySelectorAll<HTMLButtonElement>('[data-edge]')];
  const typed = demo.querySelector<HTMLElement>('[data-typed]')!;
  const prompt = demo.querySelector<HTMLElement>('[data-me]')!.lastChild?.textContent?.trim() ?? '';
  const info = {
    medals: demo.querySelector<HTMLElement>('[data-info-medals]')!,
    kind: demo.querySelector<HTMLElement>('[data-info-kind]')!,
    title: demo.querySelector<HTMLElement>('[data-info-title]')!,
    text: demo.querySelector<HTMLElement>('[data-info-text]')!,
  };
  const byId = new Map(nodes.map((n) => [n.dataset.node!, n]));

  // ---------- 1) Flechas ----------
  svg.querySelectorAll('line.fallback').forEach((l) => l.remove());
  const paths = labels.map((label, i) => {
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('class', 'edge');
    p.setAttribute('pathLength', '1');
    p.style.setProperty('--i', String(i));
    p.style.strokeDasharray = '1';
    svg.appendChild(p);
    return p;
  });
  const flows = labels.map(() => {
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('class', 'flow');
    p.setAttribute('pathLength', '1');
    svg.appendChild(p);
    return p;
  });

  const layout = () => {
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const rect = (el: HTMLElement) => {
      // offset* ignora transform/scale de la animación de entrada
      const w = el.offsetWidth, h = el.offsetHeight;
      const cx = el.offsetLeft, cy = el.offsetTop; // left/top apuntan al centro (translate -50%)
      return { cx, cy, hw: w / 2 + PAD, hh: h / 2 + PAD };
    };
    labels.forEach((label, i) => {
      const a = rect(byId.get(label.dataset.from!)!);
      const b = rect(byId.get(label.dataset.to!)!);
      const dx = b.cx - a.cx, dy = b.cy - a.cy;
      const exit = (r: typeof a) => Math.min(dx ? r.hw / Math.abs(dx) : Infinity, dy ? r.hh / Math.abs(dy) : Infinity);
      const s0 = exit(a), s1 = 1 - exit(b);
      const x0 = a.cx + dx * s0, y0 = a.cy + dy * s0;
      const x1 = a.cx + dx * s1, y1 = a.cy + dy * s1;
      // Curva suave: el punto de control se corre en perpendicular y la etiqueta va sobre la curva.
      const bend = Math.min(26, Math.hypot(x1 - x0, y1 - y0) * 0.16);
      const len = Math.hypot(dx, dy) || 1;
      const cx = (x0 + x1) / 2 + (dy / len) * bend * 2;
      const cy = (y0 + y1) / 2 - (dx / len) * bend * 2;
      const d = `M${x0.toFixed(1)} ${y0.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      paths[i].setAttribute('d', d);
      flows[i].setAttribute('d', d);
      label.style.left = `${(x0 + 2 * cx + x1) / 4}px`;
      label.style.top = `${(y0 + 2 * cy + y1) / 4}px`;
    });
  };
  layout();
  new ResizeObserver(layout).observe(canvas);
  document.fonts?.ready.then(layout);

  // ---------- 2) Explorar ----------
  const select = (el: HTMLButtonElement) => {
    [...nodes, ...labels].forEach((b) => {
      const on = b === el;
      b.classList.toggle('is-selected', on);
      b.setAttribute('aria-pressed', String(on));
    });
    // Un concepto enciende todas sus flechas; una flecha, solo la suya.
    labels.forEach((l, i) => {
      const linked = l.dataset.from === el.dataset.node || l.dataset.to === el.dataset.node;
      const on = l === el || (!!el.dataset.node && linked);
      paths[i].classList.toggle('is-on', on);
      flows[i].classList.toggle('is-on', on);
      l.classList.toggle('is-linked', on);
    });
    const shown = el.dataset.node ? [el] : [byId.get(el.dataset.from!)!, byId.get(el.dataset.to!)!];
    info.medals.replaceChildren(...shown.map((n) => n.querySelector('[data-medal]')!.cloneNode(true)));
    info.kind.textContent = el.dataset.kind ?? '';
    info.title.textContent = el.dataset.title ?? '';
    info.text.textContent = el.dataset.text ?? '';
  };
  [...nodes, ...labels].forEach((b) => b.addEventListener('click', () => select(b)));

  const reveal = demo.querySelector<HTMLButtonElement>('[data-answer-toggle]')!;
  const answer = document.getElementById(reveal.getAttribute('aria-controls')!)!;
  reveal.addEventListener('click', () => {
    const open = reveal.getAttribute('aria-expanded') !== 'true';
    reveal.setAttribute('aria-expanded', String(open));
    answer.hidden = !open;
    reveal.textContent = open ? reveal.dataset.hide! : reveal.dataset.show!;
  });

  // ---------- 3) Recorrido automático ----------
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let timers: number[] = [];
  const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
  const setState = (s: string) => { demo.dataset.state = s; };

  const play = () => {
    timers.forEach(clearTimeout);
    timers = [];
    select(nodes[0]);
    setState('idle');
    typed.textContent = '';
    later(350, () => {
      setState('typing');
      let n = 0;
      const step = () => {
        n += 2;
        typed.textContent = prompt.slice(0, n);
        if (n < prompt.length) later(28, step);
        else later(450, () => {
          setState('preparing');
          later(1500, () => {
            setState('drawing');
            later(2600, () => setState('done'));
          });
        });
      };
      step();
    });
  };

  setState('idle');
  ScrollTrigger.create({ trigger: demo, start: 'top 65%', once: true, onEnter: play });
  demo.querySelector('[data-replay]')?.addEventListener('click', play);
}
