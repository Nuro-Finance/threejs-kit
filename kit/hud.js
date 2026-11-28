// Glass cards for the screen: a controls hint, an objective card and a centred message with buttons.
// Styles live in kit/kit.css. Text is set with textContent, never innerHTML.

export function createHud() {
  const root = document.createElement('div');
  root.className = 'kit-hud';
  document.body.appendChild(root);

  const objective = el('div', 'kit-card kit-objective', root);
  objective.hidden = true;
  const eyebrow = el('div', 'kit-eyebrow', objective);
  const title = el('div', 'kit-title', objective);
  const sub = el('div', 'kit-sub', objective);

  const hint = el('div', 'kit-card kit-hint', root);
  const touch = matchMedia('(pointer: coarse)').matches;
  hint.textContent = touch
    ? 'Left thumb moves · drag right to look · tap right to jump'
    : 'WASD move · Shift walk · Space jump · drag to look';
  setTimeout(() => hint.classList.add('kit-fade'), 6000);

  return {
    objective(text, { kicker = '', detail = '' } = {}) {
      objective.hidden = !text;
      eyebrow.textContent = kicker; title.textContent = text || ''; sub.textContent = detail;
      eyebrow.hidden = !kicker; sub.hidden = !detail;
    },
    // A centred card. Buttons: [{ label, primary, onClick }]
    message(heading, body, buttons = []) {
      const back = el('div', 'kit-modal', document.body);
      const card = el('div', 'kit-card kit-message', back);
      el('div', 'kit-title', card).textContent = heading;
      if (body) el('div', 'kit-sub', card).textContent = body;
      const row = el('div', 'kit-buttons', card);
      const close = () => back.remove();
      for (const b of buttons) {
        const btn = el('button', b.primary ? 'kit-button kit-primary' : 'kit-button', row);
        btn.textContent = b.label;
        btn.onclick = () => { close(); b.onClick?.(); };
      }
      requestAnimationFrame(() => back.classList.add('kit-in'));
      return close;
    },
  };
}

function el(tag, className, parent) {
  const n = document.createElement(tag);
  n.className = className;
  parent.appendChild(n);
  return n;
}
