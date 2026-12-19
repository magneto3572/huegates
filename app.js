// HueGates website: a tiny playable version of the puzzle, plus small page effects.
(() => {
  'use strict';

  const COLORS = { red: '#F2484E', blue: '#2F7CF0', yellow: '#F5B400', green: '#22A866', purple: '#8A5CF5', orange: '#F57A1F', pink: '#E8458F', teal: '#139C9C' };
  const SYMBOL = { red: '●', blue: '■', yellow: '▲', green: '+', purple: '★', orange: '◆', pink: '♥', teal: '⬢' };
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const SIDE = { up: 'top', down: 'bottom', left: 'left', right: 'right' };

  // Levels checked with a solver (one drag = one move): best solutions are 2, 5 and 6 moves.
  // block: [color, x, y, w, h]   door: [side, start, length, color]
  const LEVELS = [
    { name: 'Level 1', best: 2, w: 4, h: 4, walls: [],
      blocks: [['red', 0, 1, 1, 1], ['blue', 2, 0, 1, 2]],
      doors: [['right', 1, 1, 'red'], ['bottom', 2, 1, 'blue']] },
    { name: 'Level 2', best: 5, w: 5, h: 5, walls: [],
      blocks: [['red', 0, 2, 3, 1], ['blue', 3, 1, 1, 3], ['green', 2, 4, 2, 1], ['purple', 4, 2, 1, 2], ['yellow', 0, 3, 2, 1]],
      doors: [['right', 2, 1, 'red'], ['bottom', 3, 1, 'blue'], ['left', 4, 1, 'green'], ['top', 4, 1, 'purple'], ['left', 3, 1, 'yellow']] },
    { name: 'Challenge', best: 6, w: 5, h: 5, walls: [[0, 4]],
      blocks: [['red', 1, 0, 3, 1], ['blue', 4, 0, 1, 3], ['green', 0, 1, 1, 3], ['yellow', 1, 1, 2, 1], ['purple', 1, 2, 1, 2], ['pink', 2, 2, 2, 1]],
      doors: [['bottom', 4, 1, 'blue'], ['top', 0, 1, 'green'], ['left', 1, 1, 'yellow'], ['bottom', 1, 1, 'purple'], ['right', 2, 1, 'pink'], ['right', 0, 1, 'red']] },
  ];

  const boardEl = document.getElementById('board');
  if (!boardEl) return;
  const movesEl = document.getElementById('moves');
  const nameEl = document.getElementById('lvlName');
  const dotsEl = document.getElementById('dots');
  const winEl = document.getElementById('win');
  const winTitle = document.getElementById('winTitle');
  const winText = document.getElementById('winText');
  const starsEl = document.getElementById('stars');
  const nextBtn = document.getElementById('nextBtn');

  let L = 0, state = null, history = [], moves = 0, blockEls = [];

  const cssNum = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  function sizes() {
    const lvl = LEVELS[L];
    const avail = Math.min(window.innerWidth - 110, 420);
    const cell = Math.max(44, Math.min(68, Math.floor(avail / lvl.w) - 6));
    document.documentElement.style.setProperty('--cellsize', cell + 'px');
    return { cell, gap: cssNum('--gap'), pad: 10 };
  }
  const pos = (n, s) => s.pad + n * (s.cell + s.gap);
  const span = (n, s) => n * s.cell + (n - 1) * s.gap;

  function load(i) {
    L = i;
    const lvl = LEVELS[L];
    state = lvl.blocks.map((b) => ({ c: b[0], x: b[1], y: b[2], w: b[3], h: b[4], out: false }));
    history = []; moves = 0;
    winEl.hidden = true;
    render(true);
  }

  function render(rebuild) {
    const lvl = LEVELS[L];
    const s = sizes();
    nameEl.textContent = lvl.name;
    movesEl.textContent = 'Moves ' + moves + ' · best ' + lvl.best;
    [...dotsEl.children].forEach((d, i) => d.setAttribute('aria-current', i === L ? 'true' : 'false'));
    if (rebuild) {
      boardEl.innerHTML = '';
      boardEl.style.width = (pos(lvl.w, s) - s.gap + s.pad) + 'px';
      boardEl.style.height = (pos(lvl.h, s) - s.gap + s.pad) + 'px';
      const walls = new Set(lvl.walls.map((p) => p.join(',')));
      for (let y = 0; y < lvl.h; y++) for (let x = 0; x < lvl.w; x++) {
        const c = document.createElement('div');
        c.className = 'cell' + (walls.has(x + ',' + y) ? ' wall' : '');
        c.style.left = pos(x, s) + 'px'; c.style.top = pos(y, s) + 'px';
        boardEl.appendChild(c);
      }
      for (const [side, st, len, col] of lvl.doors) {
        const d = document.createElement('div');
        d.className = 'door';
        d.style.background = COLORS[col];
        const along = span(len, s) - 8, off = pos(st, s) + 4, thick = 8;
        const W = pos(lvl.w, s) - s.gap + s.pad, H = pos(lvl.h, s) - s.gap + s.pad;
        if (side === 'top' || side === 'bottom') {
          d.style.left = off + 'px'; d.style.width = along + 'px'; d.style.height = thick + 'px';
          d.style.top = (side === 'top' ? -thick - 4 : H + 4) + 'px';
        } else {
          d.style.top = off + 'px'; d.style.height = along + 'px'; d.style.width = thick + 'px';
          d.style.left = (side === 'left' ? -thick - 4 : W + 4) + 'px';
        }
        boardEl.appendChild(d);
      }
      blockEls = state.map((b, i) => {
        const el = document.createElement('div');
        el.className = 'block';
        el.tabIndex = 0;
        el.style.background = COLORS[b.c];
        el.textContent = SYMBOL[b.c];
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', b.c + ' block. Use arrow keys to slide.');
        el.dataset.i = i;
        boardEl.appendChild(el);
        hook(el, i);
        return el;
      });
    }
    state.forEach((b, i) => {
      const el = blockEls[i];
      el.style.left = '0px'; el.style.top = '0px';
      el.style.width = span(b.w, s) + 'px'; el.style.height = span(b.h, s) + 'px';
      el.style.transform = `translate(${pos(b.x, s)}px, ${pos(b.y, s)}px)`;
      el.classList.toggle('gone', b.out);
      el.style.pointerEvents = b.out ? 'none' : '';
      if (b.out) el.tabIndex = -1; else el.tabIndex = 0;
    });
  }

  // One step of block i in a direction: 'move', 'exit' (through its own door) or null (blocked).
  function step(i, dir) {
    const lvl = LEVELS[L], b = state[i], [dx, dy] = DIRS[dir];
    const occ = new Set(lvl.walls.map((p) => p.join(',')));
    state.forEach((o, j) => { if (j !== i && !o.out) for (let a = 0; a < o.w; a++) for (let c = 0; c < o.h; c++) occ.add((o.x + a) + ',' + (o.y + c)); });
    const nx = b.x + dx, ny = b.y + dy;
    let outside = false;
    for (let a = 0; a < b.w; a++) for (let c = 0; c < b.h; c++) {
      const cx = nx + a, cy = ny + c;
      if (cx < 0 || cy < 0 || cx >= lvl.w || cy >= lvl.h) outside = true;
      else if (occ.has(cx + ',' + cy)) return null;
    }
    if (outside) {
      const vertical = dir === 'up' || dir === 'down';
      const lo = vertical ? b.x : b.y, hi = lo + (vertical ? b.w : b.h);
      const ok = lvl.doors.some(([side, st, len, col]) => side === SIDE[dir] && col === b.c && st <= lo && hi <= st + len);
      return ok ? 'exit' : null;
    }
    b.x = nx; b.y = ny;
    return 'move';
  }

  function exitBlock(i, dir) {
    const b = state[i], [dx, dy] = DIRS[dir], far = Math.max(b.w, b.h) + 1;
    b.x += dx * far; b.y += dy * far;
    render(false);
    setTimeout(() => { b.out = true; render(false); check(); }, 180);
  }

  function bump(i) { const el = blockEls[i]; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  // Keyboard: one square per arrow press (one move each).
  function act(i, dir) {
    if (state[i].out || !winEl.hidden) return;
    const snap = state.map((b) => ({ ...b }));
    const r = step(i, dir);
    if (!r) { bump(i); return; }
    history.push(snap); moves++;
    if (r === 'exit') exitBlock(i, dir); else render(false);
  }

  function check() {
    if (!state.every((b) => b.out)) return;
    const lvl = LEVELS[L];
    const stars = moves <= lvl.best ? 3 : moves <= lvl.best + 3 ? 2 : 1;
    starsEl.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    winTitle.textContent = stars === 3 ? 'Perfect clear!' : 'Cleared!';
    winText.textContent = `You cleared ${lvl.name} in ${moves} moves` + (stars < 3 ? ` (best is ${lvl.best}). Try again for 3 stars, or move on.` : '. That is the best possible!');
    nextBtn.textContent = L < LEVELS.length - 1 ? 'Next puzzle →' : 'Play again ↺';
    winEl.hidden = false;
    confetti();
  }

  // Drag: the block follows the pointer one square at a time and stops at anything in its way.
  // Pulled into its own door, it leaves the board. One drag counts as one move.
  function hook(el, i) {
    let drag = null;
    el.addEventListener('pointerdown', (e) => {
      if (state[i].out || !winEl.hidden) return;
      e.preventDefault();
      const s = sizes();
      drag = { sx: e.clientX, sy: e.clientY, ox: state[i].x, oy: state[i].y, pitch: s.cell + s.gap, snap: state.map((b) => ({ ...b })), moved: false };
      try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      el.focus({ preventScroll: true });
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const b = state[i];
      const tx = drag.ox + Math.round((e.clientX - drag.sx) / drag.pitch);
      const ty = drag.oy + Math.round((e.clientY - drag.sy) / drag.pitch);
      for (let guard = 0; guard < 20; guard++) {
        const wantX = Math.sign(tx - b.x), wantY = Math.sign(ty - b.y);
        if (!wantX && !wantY) break;
        const order = Math.abs(tx - b.x) >= Math.abs(ty - b.y) ? ['x', 'y'] : ['y', 'x'];
        let went = false;
        for (const axis of order) {
          const dir = axis === 'x' ? (wantX > 0 ? 'right' : wantX < 0 ? 'left' : null) : (wantY > 0 ? 'down' : wantY < 0 ? 'up' : null);
          if (!dir) continue;
          const r = step(i, dir);
          if (r === 'exit') { finish(true); exitBlock(i, dir); return; }
          if (r === 'move') { went = true; drag.moved = true; break; }
        }
        if (!went) break;
      }
      render(false);
    });
    const finish = (exited) => {
      if (!drag) return;
      if (exited || drag.moved || state[i].x !== drag.ox || state[i].y !== drag.oy) { history.push(drag.snap); moves++; render(false); }
      drag = null;
    };
    el.addEventListener('pointerup', () => finish(false));
    el.addEventListener('pointercancel', () => finish(false));
    el.addEventListener('keydown', (e) => {
      const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
      if (map[e.key]) { e.preventDefault(); act(i, map[e.key]); }
    });
  }

  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cols = Object.values(COLORS);
    for (let k = 0; k < 70; k++) {
      const p = document.createElement('span');
      p.className = 'confetti';
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = cols[k % cols.length];
      p.style.animationDuration = 1.6 + Math.random() * 1.6 + 's';
      p.style.animationDelay = Math.random() * 0.4 + 's';
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 3800);
    }
  }

  LEVELS.forEach((lvl, i) => {
    const d = document.createElement('button');
    d.type = 'button'; d.textContent = i + 1; d.setAttribute('aria-label', lvl.name);
    d.addEventListener('click', () => load(i));
    dotsEl.appendChild(d);
  });
  document.getElementById('resetBtn').addEventListener('click', () => load(L));
  document.getElementById('undoBtn').addEventListener('click', () => {
    if (!history.length) return;
    state = history.pop(); moves = Math.max(0, moves - 1); winEl.hidden = true; render(false);
  });
  nextBtn.addEventListener('click', () => load((L + 1) % LEVELS.length));
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => render(true), 120); });
  load(0);

  // Screenshot strip arrows
  const strip = document.getElementById('strip');
  const shotStep = () => (strip.querySelector('img')?.clientWidth || 240) + 18;
  document.getElementById('prevShot').addEventListener('click', () => strip.scrollBy({ left: -shotStep(), behavior: 'smooth' }));
  document.getElementById('nextShot').addEventListener('click', () => strip.scrollBy({ left: shotStep(), behavior: 'smooth' }));

  // Fade cards in as they scroll into view
  const cards = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
    cards.forEach((c, k) => { c.style.transitionDelay = (k % 3) * 80 + 'ms'; io.observe(c); });
  } else cards.forEach((c) => c.classList.add('in'));
})();
