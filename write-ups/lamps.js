// The lamps of a write-up. The page is complete without this file.
(function () {
  const root = document.documentElement,
    lamp = document.querySelector('.switch');

  // the big lamp is the reading light. click it, or press L, and you read by night. it stays off until you switch it on again
  const show = () => lamp.setAttribute('aria-pressed', !root.classList.contains('night'));
  const flip = () => {
    const off = root.classList.toggle('night');
    root.classList.add('by-hand');
    show();
    try {
      if (off) localStorage.setItem('lamp', 'off');
      else localStorage.removeItem('lamp');
    } catch {}
  };
  show();
  lamp.hidden = false;
  lamp.addEventListener('click', flip);
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'l' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) flip();
  });

  // the small lamps: one at every heading, and the same ones as a path beside the text. each comes on when you get there, and stays on
  const heads = [...document.querySelectorAll('h2')],
    path = heads.map(h => document.querySelector(`.path a[href="#${h.id}"]`));
  let lit = 0,
    waiting = false;
  const look = () => {
    waiting = false;
    const end = scrollY + innerHeight >= root.scrollHeight - 2,
      passed = line => (end ? heads : heads.filter(h => h.getBoundingClientRect().top < innerHeight * line)).length,
      from = lit,
      here = passed(0.4) - 1;
    for (const to = passed(0.75); lit < to; lit++) {
      const [small, step] = [heads[lit].firstElementChild, path[lit]];
      setTimeout(() => [small, step].forEach(x => x.classList.add('lit')), (lit - from) * 90);
    }
    path.forEach((a, i) => (i === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  const soon = () => {
    if (!waiting) requestAnimationFrame(look);
    waiting = true;
  };
  root.classList.add('unlit');
  look();
  for (const e of ['scroll', 'resize', 'load']) addEventListener(e, soon, { passive: true });
})();
