{
const $ = s => document.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
const BASES = 'ACGT';
const base = () => BASES[Math.random() * 4 | 0];
const fit = (c, max = 2) => { const d = Math.min(devicePixelRatio || 1, max), w = c.clientWidth, h = c.clientHeight; c.width = w * d; c.height = h * d; const x = c.getContext('2d'); x.scale(d, d); return [x, w, h]; };
const whileSeen = (node, frame) => { let on = false, id = 0; const loop = t => { frame(t); id = on ? requestAnimationFrame(loop) : 0; }; new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !id) id = requestAnimationFrame(loop); }).observe(node); };

/* Portrait drawn in A, C, G and T */
{
  const c = $('#portrait'), src = new Image(); let x, W, H, cell, cols, rows, lum, chars, atlas, mouse = null, ready = false;
  const LEVELS = 14;
  const put = (i, hot) => {
    const l = lum[i]; if (!l) return; const cx = i % cols, cy = i / cols | 0, d = atlas.d, s = cell * d;
    x.clearRect(cx * cell, cy * cell, cell, cell);
    x.drawImage(atlas, chars[i] * s, (hot ? LEVELS : l) * s, s, s, cx * cell, cy * cell, cell, cell);
  };
  const build = () => {
    [x, W, H] = fit(c); const phone = W < 760;
    const ph = phone ? Math.min(H * .62, W * 1.05) : Math.min(H * .9, W * .66), pw = ph * src.width / src.height;
    cell = Math.max(4, Math.round(ph / (phone ? 108 : 122))); cols = Math.ceil(W / cell); rows = Math.ceil(H / cell);
    const s = document.createElement('canvas'); s.width = cols; s.height = rows; const q = s.getContext('2d', { willReadFrequently: true });
    q.imageSmoothingQuality = 'high'; const top = phone ? Math.max(76, H * .7 - ph) : H - ph; q.drawImage(src, (W - pw) / 2 / cell, top / cell, pw / cell, ph / cell);
    const px = q.getImageData(0, 0, cols, rows).data; lum = new Uint8Array(cols * rows); chars = new Uint8Array(cols * rows);
    for (let i = 0; i < lum.length; i++) {
      const a = px[i * 4 + 3] / 255, y = ((i / cols | 0) * cell - top) / ph, fade = y < .62 ? 1 : 1 - (y - .62) / .38 * (phone ? 1 : .85);
      lum[i] = a < .2 ? 0 : Math.max(1, Math.round(Math.pow(px[i * 4] / 255, 1.15) * fade * a * (LEVELS - 1))); chars[i] = Math.random() * 4;
    }
    const d = Math.min(devicePixelRatio || 1, 2); atlas = document.createElement('canvas'); atlas.d = d; atlas.width = cell * 4 * d; atlas.height = cell * (LEVELS + 1) * d;
    const g = atlas.getContext('2d'); g.scale(d, d); g.font = `700 ${cell * 1.12}px "JetBrains Mono",monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let l = 1; l <= LEVELS; l++) for (let b = 0; b < 4; b++) { g.fillStyle = l === LEVELS ? '#d8ab3c22' : `rgba(244,240,228,${.42 * (l / LEVELS) ** 1.4})`; g.fillRect(b * cell, l * cell, cell, cell); g.fillStyle = l === LEVELS ? '#d8ab3c' : `rgba(244,240,228,${.07 + .93 * l / (LEVELS - 1)})`; g.fillText(BASES[b], (b + .5) * cell, (l + .54) * cell); }
    for (let i = 0; i < lum.length; i++) put(i); ready = true;
  };
  let hot = [], tick = 0;
  src.onload = () => document.fonts.load('700 10px "JetBrains Mono"').finally(() => {
    build(); let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w || W > 760) { w = innerWidth; build(); } });
    if (!still) whileSeen(c, () => {
      if (!ready || tick++ % 3) return;
      for (let k = 0; k < cols * rows / 160; k++) { const i = Math.random() * lum.length | 0; if (lum[i]) { chars[i] = Math.random() * 4; put(i); } }
      hot.forEach(i => put(i)); hot = [];
      if (mouse) { const R = 9, mx = mouse[0] / cell | 0, my = mouse[1] / cell | 0;
        for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) { const X = mx + k, Y = my + j; if (X < 0 || Y < 0 || X >= cols || Y >= rows || k * k + j * j > R * R * (.4 + Math.random() * .6)) continue; const i = Y * cols + X; if (lum[i]) { chars[i] = Math.random() * 4; put(i, true); hot.push(i); } } }
    });
  });
  src.src = 'img/portrait.png';
  $('.hero').addEventListener('pointermove', e => { const b = c.getBoundingClientRect(); mouse = [e.clientX - b.left, e.clientY - b.top]; });
  $('.hero').addEventListener('pointerleave', () => mouse = null);
}

/* Titles spell themselves out from DNA letters, once */
if (!still) document.querySelectorAll('[data-dna]').forEach((n, k) => {
  const word = n.textContent; n.setAttribute('aria-label', word); let f = 0;
  const id = setInterval(() => { const done = (f++ - k * 3) / 2.4; n.textContent = [...word].map((ch, i) => i < done ? ch : base()).join(''); if (done >= word.length) { n.textContent = word; clearInterval(id); } }, 45);
});

/* Name as DNA: each character is 8 bits, each base holds 2 bits */
{
  const c = $('#barcode'), draw = () => { const [x, w, h] = fit(c); const seq = [...'AVINASH PANDEY'].flatMap(ch => [6, 4, 2, 0].map(s => ch.charCodeAt(0) >> s & 3)), s = w / seq.length;
    seq.forEach((b, i) => { x.fillStyle = ['#efeee9', '#d8ab3c', '#8d8a82', '#4b4943'][b]; x.fillRect(i * s, 0, s * .62, h); }); };
  new ResizeObserver(draw).observe(c);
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
  if (dir && !still) body.animate([{ transform: `translateX(${dir * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
};
const grow = async (img, from, back) => { // the picture grows from its card to its place in the viewer
  if (still || !img) return; try { await img.decode(); } catch { return; }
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
const globe = createGlobe({ canvas: $('#globe'), still, images: PROJECTS.map(p => p.img), rects: () => [...cards.querySelectorAll('img')].map(n => n.getBoundingClientRect()),
  onOpen: () => toGrid(), onHover: i => hint.textContent = i < 0 ? idle : `${PROJECTS[i].title}${PROJECTS[i].upcoming ? ' (upcoming)' : ''}` });
let busy = false;
async function toGrid(focus) { if (busy || stage.dataset.view !== 'globe') return; busy = true; stage.dataset.view = 'move'; stage.scrollIntoView({ block: 'start' }); await globe.flyTo(1); stage.dataset.view = 'grid'; busy = false; if (focus) cards.querySelector('button').focus({ preventScroll: true }); }
async function toGlobe() { if (busy) return; busy = true; stage.dataset.view = 'move'; stage.scrollIntoView({ block: 'start' }); await globe.flyTo(0); stage.dataset.view = 'globe'; busy = false; $('#open').focus({ preventScroll: true }); }
if (globe) { stage.dataset.view = 'globe'; $('#open').onclick = () => toGrid(true); $('#back').onclick = toGlobe; } else stage.classList.add('no-gl');

/* CV and certificates */
$('#cv-open').onclick = e => openViewer([{ title: 'Curriculum vitae', kind: 'Avinash Pandey', img: 'img/cv.webp', page: true }], 0, e.currentTarget);
CERTIFICATES.forEach((c, i) => { const b = el('button', { type: 'button' }, el('img', { src: c.img, alt: '', loading: 'lazy' }), el('b', { textContent: c.title }), el('span', { textContent: c.kind }), el('span', { textContent: c.when })); b.onclick = () => openViewer(CERTIFICATES, i, b); $('#certs').append(el('li', {}, b)); });

/* Rotating rings of text on the last page */
{
  const c = $('#rings'); let x, W, H, sprites = [];
  const build = () => { [x, W, H] = fit(c, 1.5); sprites = []; const text = 'AVINASH PANDEY / COMPUTATIONAL BIOLOGY / ', far = Math.hypot(W, H) / 2;
    for (let r = Math.min(W, H) * .2, k = 0; r < far; r *= 1.24, k++) { const size = Math.max(9, Math.min(19, r * .032)), reps = Math.max(1, Math.round(2 * Math.PI * r / (text.length * size * .86))); sprites.push({ r, k, size, s: text.repeat(reps), a: Math.min(.72, .06 + r / far * .7) * (k % 3 === 1 ? .5 : 1) }); } draw(0); };
  const draw = t => { x.clearRect(0, 0, W, H); x.fillStyle = '#efeee9'; x.textAlign = 'center';
    for (const { r, k, size, s, a } of sprites) { x.globalAlpha = a; x.font = `500 ${size}px "JetBrains Mono",monospace`; const turn = t * .00004 * (k % 2 ? -1 : 1) * (1 + 2 / (k + 1)), n = s.length;
      for (let i = 0; i < n; i++) { if (s[i] === ' ') continue; const g = turn + i / n * 2 * Math.PI, px = W / 2 + Math.sin(g) * r, py = H / 2 - Math.cos(g) * r; if (px < -20 || py < -20 || px > W + 20 || py > H + 20) continue; x.save(); x.translate(px, py); x.rotate(g); x.fillText(s[i], 0, 0); x.restore(); } } };
  document.fonts.load('500 12px "JetBrains Mono"').finally(() => { new ResizeObserver(build).observe(c); if (!still) whileSeen(c, draw); });
}
}
