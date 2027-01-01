{
const $ = s => document.querySelector(s);
// Motion: full by default, calm when the visitor's device asks for less. The corner button switches it.
const root = document.documentElement; let saved = null; try { saved = localStorage.getItem('motion'); } catch {}
// Lite mode is for slow computers and old phones: no 3D and nothing that keeps moving. It starts by itself on weak devices and when data saving is on.
let liteSaved = null; try { liteSaved = localStorage.getItem('lite'); } catch {}
const lite = liteSaved ? liteSaved === 'on' : !!(navigator.connection?.saveData || navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2);
root.classList.toggle('lite', lite);
document.querySelectorAll('.lite-switch').forEach(b => { b.setAttribute('aria-checked', lite); b.onclick = () => { try { localStorage.setItem('lite', lite ? 'off' : 'on'); } catch {} location.reload(); }; });
let calm = lite || (saved ? saved === 'calm' : matchMedia('(prefers-reduced-motion: reduce)').matches);
const still = () => calm;
const setMotion = () => { root.classList.toggle('calm', calm); document.querySelectorAll('.motion').forEach(b => b.textContent = calm ? 'Turn on full motion' : 'Reduce motion'); };
document.querySelectorAll('.motion').forEach(b => b.onclick = () => { calm = !calm; try { localStorage.setItem('motion', calm ? 'calm' : 'full'); } catch {} setMotion(); dispatchEvent(new Event('scroll')); });
setMotion();
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
const BASES = 'ACGT';
const base = () => BASES[Math.random() * 4 | 0];
const fit = (c, max = 2) => { const d = Math.min(devicePixelRatio || 1, max), w = c.clientWidth, h = c.clientHeight; c.width = w * d; c.height = h * d; const x = c.getContext('2d'); x.scale(d, d); return [x, w, h]; };
const whileSeen = (node, frame) => { if (lite) { const once = () => requestAnimationFrame(frame); new IntersectionObserver(([e]) => { if (e.isIntersecting) once(); }).observe(node); addEventListener('resize', once); return; } let on = false, id = 0; const loop = t => { frame(t); id = on ? requestAnimationFrame(loop) : 0; }; new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !id) id = requestAnimationFrame(loop); }).observe(node); };

/* Portrait made of DNA letters (portrait.js), and the flight through it into the next section */
{
  const hero = $('.hero'), pin = $('.hero-pin'), face = lite ? { progress() {} } : createPortrait({ canvas: $('#portrait'), src: 'img/portrait.png', still });
  if (lite) $('#portrait').replaceWith(el('img', { id: 'portrait', src: 'img/portrait-lite.webp', alt: 'Portrait of Avinash Pandey drawn with the DNA letters A, C, G and T' }));
  const words = []; document.querySelectorAll('.lead p').forEach(p => { const parts = p.textContent.split(' '); p.replaceChildren(...parts.flatMap(w => { const n = el('span', { textContent: w }); words.push(n); return [n, ' ']; })); });
  const about = $('#about'), nums = [PROJECTS.filter(p => !p.upcoming).length, PROJECTS.filter(p => p.upcoming).length, CERTIFICATES.length, 1], cells = [...document.querySelectorAll('.facts b')]; let counted = false;
  cells.forEach((b, i) => b.textContent = nums[i]);
  const stats = go => { if (!go || counted) return; counted = true; if (!calm) cells.forEach((b, i) => { let n = 0; b.textContent = 0; const id = setInterval(() => { b.textContent = Math.min(++n, nums[i]); if (n >= nums[i]) clearInterval(id); }, 190); }); };
  let shown = -1, last = 0, raf = 0;
  const goal = () => calm ? 0 : Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / (hero.offsetHeight - innerHeight || 1)));
  // First the letters scatter and vanish, then the next section comes forward from inside the face. CSS holds it in place meanwhile.
  const paint = p => {
    const q = calm ? 1 : Math.min(1, Math.max(0, (p - .56) / .3)), ease = 1 - (1 - q) ** 3;
    pin.style.setProperty('--p', p.toFixed(4)); face.progress(Math.min(1, p / .7));
    about.style.transform = q >= 1 ? '' : `scale(${(.45 + .55 * ease).toFixed(4)})`; about.style.opacity = q >= 1 ? '' : Math.min(1, q * 1.8).toFixed(3);
    about.style.visibility = q > 0 ? '' : 'hidden'; stats(q >= 1);
    const lit = calm ? 1 : (p - .64) / .3;
    words.forEach((w, i) => { const o = i / words.length < lit ? '1' : '.16'; if (w.style.opacity !== o) w.style.opacity = o; });
  };
  // The animation glides after the scroll position, so a mouse wheel's steps do not show.
  const glide = now => {
    raf = 0; const to = goal(), dt = Math.min(50, now - last) / 1000; last = now;
    shown += (to - shown) * (1 - Math.exp(-dt * 9)); if (calm || Math.abs(to - shown) < .0005) shown = to;
    paint(shown); if (shown !== to) raf = requestAnimationFrame(glide);
  };
  const onScroll = () => { if (!raf && (calm || goal() !== shown)) { last = performance.now(); raf = requestAnimationFrame(glide); } };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); paint(shown = goal());
}

/* Titles spell themselves out from DNA letters, once */
if (!calm) document.querySelectorAll('[data-dna]').forEach((n, k) => {
  const word = n.textContent; n.setAttribute('aria-label', word); let f = 0;
  const id = setInterval(() => { const done = (f++ - k * 3) / 2.4; n.textContent = [...word].map((ch, i) => i < done ? ch : base()).join(''); if (done >= word.length) { n.textContent = word; clearInterval(id); } }, 45);
});

/* Name as a double helix: each character is 8 bits, each base holds 2 bits */
{
  const c = $('#helix'), name = [...'AVINASH PANDEY'], code = name.map(ch => [6, 4, 2, 0].map(s => ch.charCodeAt(0) >> s & 3)), seq = code.flat();
  const COLOR = ['#efeee9', '#d8ab3c', '#a57f22', '#8f8c84'], N = seq.length; let x, W, H, over = -1, t = 0, last = 0;
  const size = () => { [x, W, H] = fit(c); };
  const draw = now => {
    t += Math.min(50, now - last) * (calm ? .3 : 1); last = now;
    const step = W / N, mid = H * .36, A = H * .27, letters = step > 13, active = over >= 0 ? over : Math.floor(t / 900) % name.length;
    x.clearRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle';
    const ph = i => i * (W < 700 ? .3 : .24) - t * .0013, X = i => (i + .5) * step;
    const strand = side => { for (let i = 0; i < N - 1; i++) { const front = side * Math.cos(ph(i + .5)); x.globalAlpha = .3 + .35 * (front + 1); x.lineWidth = 1.5 + 1.6 * (front + 1); x.strokeStyle = '#efeee9'; x.beginPath(); x.moveTo(X(i), mid + side * A * Math.sin(ph(i))); x.lineTo(X(i + 1), mid + side * A * Math.sin(ph(i + 1))); x.stroke(); } };
    x.lineCap = 'round'; strand(-1);
    for (let i = 0; i < N; i++) {
      const s = Math.sin(ph(i)), y = A * s, on = (i >> 2) === active, b = seq[i];
      x.lineWidth = on ? Math.max(4, step * .3) : Math.max(2, step * .16);
      [[1, b], [-1, 3 - b]].forEach(([side, base]) => { x.globalAlpha = on ? 1 : .5; x.strokeStyle = COLOR[base]; x.beginPath(); x.moveTo(X(i), mid); x.lineTo(X(i), mid + side * y * .94); x.stroke(); });
    }
    strand(1);
    if (letters) { x.font = `700 ${Math.min(15, step * .62)}px "JetBrains Mono",monospace`; for (let i = 0; i < N; i++) { const on = (i >> 2) === active, y = mid + A * Math.sin(ph(i)); x.globalAlpha = 1; x.fillStyle = on ? '#d8ab3c' : '#121212'; x.beginPath(); x.arc(X(i), y, step * .43, 0, 7); x.fill(); x.fillStyle = on ? '#121212' : COLOR[seq[i]]; x.fillText(BASES[seq[i]], X(i), y + 1); } }
    name.forEach((ch, k) => { const on = k === active, cx = (k * 4 + 2) * step; x.globalAlpha = 1; x.fillStyle = on ? '#d8ab3c' : '#efeee9'; x.font = `760 ${Math.min(34, step * 2.5) * (on ? 1.2 : 1)}px Archivo,sans-serif`; x.fillText(ch, cx, H * .8);
      x.font = `500 ${Math.max(9, Math.min(14, step * .95))}px "JetBrains Mono",monospace`; x.fillStyle = on ? '#d8ab3c' : '#8f8c84'; if (letters) x.fillText(code[k].map(b => BASES[b]).join(''), cx, H * .94); else if (on) { x.font = '700 16px "JetBrains Mono",monospace'; x.fillText(code[k].map(b => BASES[b]).join(''), Math.min(W - 22, Math.max(22, cx)), H * .94); } });
    x.globalAlpha = 1;
  };
  new ResizeObserver(() => { size(); draw(performance.now()); }).observe(c); whileSeen(c, draw);
  c.addEventListener('pointermove', e => over = Math.min(name.length - 1, Math.max(0, Math.floor(e.offsetX / W * name.length)))); c.addEventListener('pointerleave', () => over = -1);
}

/* Viewer: one project or certificate at a time */
const dlg = $('#viewer'), body = $('#v-body'); let list = [], at = 0, origin = null;
const link = ([label, href]) => el('a', { className: 'corner', href, textContent: label });
const project = p => { const box = el('div', {}, el('div', { className: 'v-top' }, el('img', { src: p.img, alt: '', width: 800, height: 600 }),
  el('div', {}, el('h2', { id: 'v-title', textContent: p.title }), el('p', { className: 'v-kind', textContent: p.kind }), el('p', { className: 'v-meta', textContent: p.upcoming ? 'Upcoming' : `${p.status}, ${p.when}` }),
    el('div', { className: 'v-text' }, ...p.text.map(t => el('p', { textContent: t }))), p.tech.length ? el('p', { className: 'v-tech', textContent: p.tech.join(', ') }) : null,
    p.links.length ? el('div', { className: 'v-links' }, ...p.links.map(link)) : null)));
  if (p.shots) box.append(el('div', { className: 'v-shots' }, ...p.shots.map(([src, alt]) => el('img', { src, alt, loading: 'lazy' })))); return box; };
const paper = p => el('div', { className: 'v-doc' + (p.page ? ' page' : '') }, el('img', { src: p.img, alt: `${p.title}: ${p.kind}` }), el('h2', { id: 'v-title', textContent: p.title }), el('p', { textContent: p.page ? '' : `${p.kind}. ${p.issuer}, ${p.when}.` }));
const show = dir => {
  const p = list[at]; body.replaceChildren(p.text ? project(p) : paper(p)); dlg.scrollTop = 0;
  $('#v-count').textContent = list.length > 1 ? `${at + 1} of ${list.length}` : ''; $('.v-nav').hidden = list.length < 2; $('.v-nav').style.display = list.length < 2 ? 'none' : '';
  if (dir && !calm) body.animate([{ transform: `translateX(${dir * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
};
const grow = async (img, from, back) => { // the picture grows from its card to its place in the viewer
  if (calm || !img) return; try { await img.decode(); } catch { return; }
  const a = from.getBoundingClientRect(), b = img.getBoundingClientRect(); if (!b.width) return;
  const f = [{ transformOrigin: '0 0', transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})` }, { transformOrigin: '0 0', transform: 'none' }];
  return img.animate(back ? f.reverse() : f, { duration: back ? 320 : 520, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished;
};
const openViewer = (items, i, from) => { list = items; at = i; origin = from; show(0); dlg.showModal(); document.documentElement.style.overflow = 'hidden'; grow(body.querySelector('img'), from.querySelector('img')); };
const step = d => { at = (at + d + list.length) % list.length; show(d); };
$('#v-prev').onclick = () => step(-1); $('#v-next').onclick = () => step(1); $('#v-close').onclick = () => dlg.close();
dlg.addEventListener('keydown', e => { if (list.length > 1 && e.key === 'ArrowRight') step(1); if (list.length > 1 && e.key === 'ArrowLeft') step(-1); });
dlg.addEventListener('close', () => { document.documentElement.style.overflow = ''; const group = origin.closest('ul'); (group ? group.children[at].querySelector('button') : origin).focus(); });

/* Project cards and the globe */
const stage = $('#projects'), cards = $('#cards');
PROJECTS.forEach((p, i) => { const b = el('button', { type: 'button' }, el('img', { src: p.img, alt: '', width: 800, height: 600 }), el('b', { textContent: p.title }), el('span', { textContent: p.kind }), el('span', { className: p.upcoming ? 'up' : '', textContent: p.when })); b.onclick = () => openViewer(PROJECTS, i, b); cards.append(el('li', {}, b)); });
const hint = $('#hint'), idle = hint.textContent;
const globe = lite ? null : createGlobe({ canvas: $('#globe'), still, images: PROJECTS.map(p => p.img), rects: () => [...cards.querySelectorAll('img')].map(n => n.getBoundingClientRect()),
  onOpen: () => toGrid(), onHover: i => hint.textContent = i < 0 ? idle : `${PROJECTS[i].title}${PROJECTS[i].upcoming ? ' (upcoming)' : ''}` });
let busy = false;
async function toGrid(focus) { if (busy || stage.dataset.view !== 'globe') return; busy = true; stage.dataset.view = 'move'; stage.scrollIntoView({ block: 'start' }); await globe.flyTo(1); stage.dataset.view = 'grid'; busy = false; if (focus) cards.querySelector('button').focus({ preventScroll: true }); }
async function toGlobe() { if (busy) return; busy = true; stage.dataset.view = 'move'; stage.scrollIntoView({ block: 'start' }); await globe.flyTo(0); stage.dataset.view = 'globe'; busy = false; $('#open').focus({ preventScroll: true }); }
if (globe) { stage.dataset.view = 'globe'; $('#open').onclick = () => toGrid(true); $('#back').onclick = toGlobe; } else stage.classList.add('no-gl');

/* CV and certificates */
$('#cv-open').onclick = e => openViewer([{ title: 'Curriculum vitae', kind: 'Avinash Pandey', img: 'img/cv.webp', page: true }], 0, e.currentTarget);
CERTIFICATES.forEach((c, i) => { const b = el('button', { type: 'button' }, el('img', { src: c.img, alt: '', loading: 'lazy' }), el('b', { textContent: c.title }), el('span', { textContent: c.kind }), el('span', { textContent: c.when })); b.onclick = () => openViewer(CERTIFICATES, i, b); $('#certs').append(el('li', {}, b)); });

/* Rings of text that keep turning on the last page. Moving the pointer or scrolling speeds them up gently.
   "Get in touch" pops out the contact buttons, and the letters melt into soft blurred lines behind them. */
{
  const c = $('#rings'), foot = $('footer'); let x, W, H, d, rings = [], a = 0, push = 0, pace = 1, last = 0, sy = scrollY, open = false, melt = 0;
  const TEXT = 'AVINASH PANDEY / COMPUTATIONAL BIOLOGY / ', FONT = px => `600 ${px}px "JetBrains Mono",monospace`;
  // Letters are drawn once into a small sheet per ring. Moving pictures glide, while text drawn anew each frame snaps to pixels and shakes.
  const sheet = size => { const set = [...new Set(TEXT.replaceAll(' ', ''))], cell = Math.ceil(size * 1.3), k = d * 2, n = document.createElement('canvas'); n.width = cell * k * set.length; n.height = cell * k; const g = n.getContext('2d'); g.scale(k, k); g.font = FONT(size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#efeee9'; set.forEach((ch, i) => g.fillText(ch, (i + .5) * cell, cell / 2)); return { n, cell, px: cell * k, at: Object.fromEntries(set.map((ch, i) => [ch, i])) }; };
  const build = () => {
    d = Math.min(devicePixelRatio || 1, 1.5); [x, W, H] = fit(c, 1.5); rings = []; const far = Math.hypot(W, H) / 2;
    for (let r = Math.min(W, H) * .24, k = 0; r < far; r *= 1.25, k++) { const size = Math.max(10, Math.min(20, r * .034)), reps = Math.max(1, Math.round(2 * Math.PI * r / (TEXT.length * size * .86)));
      rings.push({ r, s: TEXT.repeat(reps), art: sheet(size), alpha: Math.min(.85, .14 + r / far * .75), speed: (k % 2 ? -1 : 1) * Math.max(.07, .3 - k * .035) }); }
    draw(performance.now());
  };
  const draw = now => {
    const dt = Math.min(50, Math.max(0, now - last)) / 1000; last = now;
    push *= Math.exp(-dt * 2.2); pace += ((1 + push) * (open ? .25 : 1) - pace) * (1 - Math.exp(-dt * 3)); a += dt * (calm ? .35 : 1) * pace;
    melt = calm ? +open : Math.min(1, Math.max(0, melt + (open ? dt : -dt) / 1.3));
    const m = melt * melt * melt * (melt * (melt * 6 - 15) + 10), ink = Math.max(0, 1 - m * 1.5), line = Math.min(1, m * 1.25), smear = 1 + m * 7;
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); x.strokeStyle = '#fff';
    if (line > 0) rings.forEach(({ r, alpha }, k) => { // each ring is a stack of faint strokes that widen as it blurs
      const glow = calm ? 1 : .82 + .18 * Math.sin(now * .0011 - k * .8), wide = (4 + r * .055) * (.25 + .75 * m);
      for (let j = 1; j <= 9; j++) { x.globalAlpha = line * alpha * glow * .058; x.lineWidth = wide * (j / 9) ** 1.5 + 1; x.beginPath(); x.arc(W / 2, H / 2, r, 0, 7); x.stroke(); }
    });
    if (ink > 0) for (const { r, s, art, alpha, speed } of rings) {
      x.globalAlpha = alpha * ink; const n = s.length, { cell, px: q } = art;
      for (let i = 0; i < n; i++) { if (s[i] === ' ') continue; const g = a * speed + i / n * 2 * Math.PI, S = Math.sin(g), C = Math.cos(g), px = W / 2 + S * r, py = H / 2 - C * r; if (px < -20 || py < -20 || px > W + 20 || py > H + 20) continue;
        x.setTransform(d * C * smear, d * S * smear, -d * S, d * C, px * d, py * d); x.drawImage(art.n, art.at[s[i]] * q, 0, q, q, -cell / 2, -cell / 2, cell, cell); }
    }
  };
  const pops = $('#pops'), dot = $('.dot'), label = dot.textContent;
  const setOpen = on => { open = on; foot.classList.toggle('open', on); pops.inert = !on; dot.textContent = on ? 'Close' : label; dot.setAttribute('aria-expanded', on); if (lite) requestAnimationFrame(draw); };
  dot.setAttribute('role', 'button'); dot.setAttribute('aria-expanded', 'false'); dot.setAttribute('aria-controls', 'pops');
  dot.onclick = e => { e.preventDefault(); setOpen(!open); }; dot.onkeydown = e => { if (e.key === ' ') { e.preventDefault(); setOpen(!open); } };
  foot.addEventListener('keydown', e => { if (open && e.key === 'Escape') { setOpen(false); dot.focus({ preventScroll: true }); } });
  foot.addEventListener('click', e => { if (open && !e.target.closest('a,button')) setOpen(false); });
  foot.addEventListener('pointermove', e => { push = Math.min(2.5, push + Math.hypot(e.movementX, e.movementY) * .006); });
  addEventListener('scroll', () => { push = Math.min(2.5, push + Math.abs(scrollY - sy) * .004); sy = scrollY; }, { passive: true });
  document.fonts.load('600 12px "JetBrains Mono"').finally(() => { new ResizeObserver(build).observe(c); whileSeen(c, draw); });
}
}
