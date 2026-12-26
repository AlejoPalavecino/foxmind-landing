type Msgs = { summary: string; required: string; email: string; consent: string; send: string; notConfigured: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Lista de espera: validación accesible y envío a Google Forms.
 * - Cada error queda junto a su campo (aria-invalid + aria-describedby) y el resumen se anuncia (role=alert).
 * - Después del primer intento, cada campo se revalida al salir de él.
 * - Google Forms no deja leer la respuesta desde otro dominio (no-cors): el éxito significa
 *   "la solicitud salió", no "Google la guardó".
 */
export function initWaitlist() {
  const section = document.querySelector<HTMLElement>('[data-waitlist]');
  const form = section?.querySelector<HTMLFormElement>('[data-form]');
  if (!section || !form) return;

  const msgs = JSON.parse(section.dataset.msg ?? '{}') as Msgs;
  const action = section.dataset.action ?? '';
  const summary = form.querySelector<HTMLElement>('[data-summary]')!;
  const submit = form.querySelector<HTMLButtonElement>('[data-submit]')!;
  const submitLabel = submit.querySelector<HTMLElement>('[data-submit-label]')!;
  const success = section.querySelector<HTMLElement>('[data-success]')!;
  const privacy = section.querySelector<HTMLDialogElement>('[data-privacy]')!;
  const consent = form.querySelector<HTMLInputElement>('[data-consent]')!;
  const fields = [...form.querySelectorAll<HTMLElement>('[data-field]')];
  let tried = false;

  // ---------- Validación ----------
  const check = (field: HTMLElement): boolean => {
    const err = field.querySelector<HTMLElement>('[data-err]');
    const ruleEl = field.matches('[data-rule]') ? field : field.querySelector<HTMLElement>('[data-rule]');
    if (!err || !ruleEl) return true;
    const rule = ruleEl.dataset.rule;
    let msg = '';
    if (rule === 'radio') {
      if (!field.querySelector('input:checked')) msg = msgs.required;
    } else {
      const input = ruleEl as HTMLInputElement;
      const value = input.value.trim();
      if (rule === 'consent' && !input.checked) msg = msgs.consent;
      else if (rule !== 'consent' && !value) msg = msgs.required;
      else if (rule === 'email' && !EMAIL.test(value)) msg = msgs.email;
    }
    err.textContent = msg;
    ruleEl.setAttribute('aria-invalid', String(Boolean(msg)));
    return !msg;
  };

  const firstFocusable = (field: HTMLElement) =>
    field.querySelector<HTMLInputElement>('input:not([type=hidden])');

  fields.forEach((field) => {
    field.addEventListener('focusout', (e) => {
      // En el grupo de roles, revalidar solo cuando el foco sale del grupo entero.
      if (!tried || field.contains(e.relatedTarget as Node)) return;
      check(field);
    });
    field.addEventListener('change', () => { if (tried) check(field); });
  });

  const showSummary = (text: string) => {
    summary.textContent = text;
    summary.hidden = false;
  };

  // ---------- «Cómo cuidamos tus datos» (ventana emergente) ----------
  // Cualquier enlace a #privacidad (checkbox del formulario o footer) abre la ventana.
  let opener: HTMLElement | null = null;
  const openPrivacy = (from: HTMLElement) => {
    opener = from;
    if (typeof privacy.showModal === 'function') privacy.showModal();
    else privacy.setAttribute('open', '');
    privacy.querySelector<HTMLElement>('.dlg-body')?.scrollTo(0, 0);
  };
  const closePrivacy = () => {
    if (typeof privacy.close === 'function') privacy.close();
    else privacy.removeAttribute('open');
  };
  document.querySelectorAll<HTMLAnchorElement>('a[href="#privacidad"]').forEach((a) =>
    a.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openPrivacy(a); }));
  privacy.querySelectorAll('[data-close-privacy]').forEach((b) => b.addEventListener('click', closePrivacy));
  // Clic en el fondo oscuro (fuera de la caja) también cierra.
  privacy.addEventListener('click', (e) => { if (e.target === privacy) closePrivacy(); });
  // «Entendido, acepto»: marca el consentimiento y vuelve al checkbox.
  privacy.querySelector('[data-accept-privacy]')?.addEventListener('click', () => {
    consent.checked = true;
    consent.dispatchEvent(new Event('change', { bubbles: true }));
    opener = consent;
    closePrivacy();
  });
  // Al cerrar (botón, Escape o fondo), el foco vuelve a donde estaba.
  privacy.addEventListener('close', () => { opener?.focus(); opener = null; });

  // ---------- Envío ----------
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    tried = true;
    summary.hidden = true;
    const invalid = fields.filter((field) => !check(field));
    if (invalid.length) {
      showSummary(msgs.summary);
      firstFocusable(invalid[0])?.focus();
      return;
    }

    const email = (form.querySelector<HTMLInputElement>('input[type=email]')?.value ?? '').trim();
    const done = () => {
      form.hidden = true;
      const msg = success.querySelector<HTMLElement>('[data-success-msg]')!;
      msg.textContent = (section.dataset.successText ?? '').replace('{email}', email);
      success.hidden = false;
      success.focus();
    };

    // Bot: el campo trampa vino completo. No enviamos nada, pero respondemos igual.
    if (form.querySelector<HTMLInputElement>('[data-hp]')?.value) return done();

    if (!action) {
      showSummary(msgs.notConfigured);
      summary.focus();
      return;
    }

    const data = new URLSearchParams();
    new FormData(form).forEach((value, key) => { if (key.startsWith('entry.')) data.append(key, String(value)); });
    submit.disabled = true;
    const label = submitLabel.textContent;
    submitLabel.textContent = submit.dataset.sending ?? label;
    try {
      await fetch(action, { method: 'POST', mode: 'no-cors', body: data });
      done();
    } catch {
      showSummary(msgs.send);
      summary.focus();
    } finally {
      submit.disabled = false;
      submitLabel.textContent = label;
    }
  });

  section.querySelector('[data-again]')?.addEventListener('click', () => {
    form.reset();
    tried = false;
    fields.forEach((field) => {
      const err = field.querySelector('[data-err]');
      if (err) err.textContent = '';
      field.querySelectorAll('[aria-invalid]').forEach((el) => el.setAttribute('aria-invalid', 'false'));
      if (field.matches('[aria-invalid]')) field.setAttribute('aria-invalid', 'false');
    });
    success.hidden = true;
    form.hidden = false;
    form.querySelector<HTMLInputElement>('input[type=text]')?.focus();
  });
}
