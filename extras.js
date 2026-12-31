{
const $ = s => document.querySelector(s);
const make = (tag, text, props) => { const n = Object.assign(document.createElement(tag), props); if (text != null) n.textContent = text; return n; };

/* Glycolysis, one reaction at a time. ATP and NADH are counted per molecule of glucose. */
{
  const NS = 'http://www.w3.org/2000/svg', svg = $('#mol');
  const STEPS = [ // compound, enzyme, what happens, ATP change, NADH change
    ['Glucose', '', 'A sugar with six carbons. It costs energy to get it started.', 0, 0],
    ['Glucose 6-phosphate', 'Hexokinase, EC 2.7.1.1', 'One ATP is spent to attach a phosphate, which traps the sugar in the cell.', -1, 0],
    ['Fructose 6-phosphate', 'Glucose-6-phosphate isomerase, EC 5.3.1.9', 'The same atoms are rearranged into a different sugar.', 0, 0],
    ['Fructose 1,6-bisphosphate', 'Phosphofructokinase, EC 2.7.1.11', 'A second ATP is spent, so both ends now carry a phosphate.', -1, 0],
    ['Two glyceraldehyde 3-phosphates', 'Aldolase, EC 4.1.2.13', 'The six-carbon sugar splits in two. One half needs a second enzyme, triose-phosphate isomerase, to match the other.', 0, 0],
    ['Two 1,3-bisphosphoglycerates', 'GAPDH, EC 1.2.1.12', 'Each half gains a phosphate and hands electrons to NAD+, making two NADH.', 0, 2],
    ['Two 3-phosphoglycerates', 'Phosphoglycerate kinase, EC 2.7.2.3', 'Each half gives a phosphate to ADP. The two ATP spent earlier are paid back.', 2, 0],
    ['Two 2-phosphoglycerates', 'Phosphoglycerate mutase, EC 5.4.2.11', 'The phosphate moves to the middle carbon.', 0, 0],
    ['Two phosphoenolpyruvates', 'Enolase, EC 4.2.1.11', 'Water is removed, leaving a phosphate that is ready to be passed on.', 0, 0],
    ['Two pyruvates', 'Pyruvate kinase, EC 2.7.1.40', 'The last phosphates make two more ATP. Net gain: 2 ATP and 2 NADH.', 2, 0]
  ];
  const group = (...kids) => { const g = document.createElementNS(NS, 'g'); g.append(...kids); svg.append(g); return g; };
  const node = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text) n.textContent = text; return n; };
  const put = (g, x, y, on = 1, sx = 1) => { g.style.transform = `translate(${x}px,${y}px) scaleX(${sx})`; g.style.opacity = on; };
  const bonds = [0, 1, 2, 3, 4].map(() => group(node('rect', { x: -60, y: -7, width: 120, height: 14, fill: '#9db4ff' })));
  const phos = [0, 1, 2, 3].map(() => group(node('circle', { r: 28, fill: '#f2b632' }), node('text', { fill: '#17130a' }, 'P')));
  const carbons = [0, 1, 2, 3, 4, 5].map(() => group(node('circle', { r: 38, fill: '#fff' }), node('text', { fill: '#1d3fb8' }, 'C')));
  // Splitting turns carbon 1 and carbon 6 into carbon 3 of each half, so both phosphates end up on the same side.
  const SLOT = [[2, 0], [1, 0], [0, 0], [0, 1], [1, 1], [2, 1]];
  let at = 0, timer = 0;
  const track = STEPS.map((s, i) => { const b = make('button', null, { type: 'button' }); b.setAttribute('aria-label', `Step ${i}: ${s[0]}`); b.append(make('i')); b.onclick = () => { stop(); go(i); }; const li = make('li'); li.append(b); $('#mol-track').append(li); return b; });
  const go = i => {
    at = i; const split = i >= 4, P = [160, 380, 600], Y = [96, 252];
    const c = carbons.map((g, k) => { const p = split ? [P[SLOT[k][0]], Y[SLOT[k][1]]] : [80 + k * 120, 174]; put(g, ...p); return p; });
    bonds.forEach((g, k) => { const a = c[k], b = c[k + 1]; put(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, split && k === 2 ? 0 : 1, split && k !== 2 ? 220 / 120 : 1); });
    const mid = i >= 7, hold = (g, k, on, up) => put(g, c[k][0], c[k][1] + (up ? -1 : 1) * (on ? 62 : 150), on ? 1 : 0);
    hold(phos[0], mid ? 1 : 0, i >= 3 && i < 9, true); hold(phos[1], mid ? 4 : 5, i >= 1 && i < 9, !split);
    hold(phos[2], 2, i === 5, true); hold(phos[3], 3, i === 5, false);
    const [name, enzyme, note] = STEPS[i], sum = n => STEPS.slice(0, i + 1).reduce((t, s) => t + s[n], 0), sign = n => n > 0 ? '+' + n : String(n).replace('-', '−');
    $('#mol-name').textContent = name; $('#mol-enzyme').textContent = enzyme || 'Start'; $('#mol-note').textContent = note; $('#atp').textContent = sign(sum(3)); $('#nadh').textContent = sign(sum(4));
    track.forEach((b, k) => { b.classList.toggle('on', k <= i); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    $('#mol-back').disabled = i === 0; $('#mol-next').textContent = i === 9 ? 'Start again' : 'Next reaction';
  };
  const stop = () => { clearInterval(timer); timer = 0; $('#mol-play').textContent = 'Play all'; };
  $('#mol-back').onclick = () => { stop(); go(Math.max(0, at - 1)); }; $('#mol-next').onclick = () => { stop(); go((at + 1) % 10); };
  $('#mol-play').onclick = () => { if (timer) return stop(); go(at === 9 ? 0 : at + 1); $('#mol-play').textContent = 'Pause'; timer = setInterval(() => { if (at >= 9) return stop(); go(at + 1); if (at === 9) stop(); }, 2600); };
  go(0);
}

/* Latest public repositories, straight from GitHub each time the page opens */
{
  const list = $('#repos'), ago = iso => { const d = Math.floor((Date.now() - new Date(iso)) / 864e5); return d < 1 ? 'Updated today' : d === 1 ? 'Updated yesterday' : d < 60 ? `Updated ${d} days ago` : `Updated ${Math.round(d / 30)} months ago`; };
  const row = (a, b, c) => { const li = make('li'); li.append(make('span', a), b, make('span', c)); return li; };
  const load = async () => {
    try {
      const r = await fetch('https://api.github.com/users/Avi-199LH/repos?sort=pushed&per_page=30'); if (!r.ok) throw 0;
      const repos = (await r.json()).filter(p => !p.fork && !p.private && !['Avi-199LH', 'Personal-Portfolio-'].includes(p.name)).slice(0, 5); if (!repos.length) throw 0;
      list.replaceChildren(...repos.map(p => { const b = make('b'); b.append(make('a', p.name, { href: 'https://github.com/Avi-199LH/' + encodeURIComponent(p.name) })); if (p.description) b.append(make('small', p.description)); return row(ago(p.pushed_at), b, p.language || ''); }));
    } catch { const b = make('b'); b.append(make('a', 'See all my repositories on GitHub', { href: 'https://github.com/Avi-199LH?tab=repositories' })); list.replaceChildren(row('GitHub is not answering', b, '')); }
  };
  const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { watch.disconnect(); load(); } }, { rootMargin: '600px' }); watch.observe(list);
}

/* Terminal */
{
  const log = $('#term-log'), input = $('#term-in'), past = []; let back = 0;
  const AA = 'KNKNTTTTRSRSIIMIQHQHPPPPRRRRLLLLEDEDAAAAGGGGVVVV*Y*YSSSS*CWCLFLF', B = 'ACGT'; // codons in alphabetical order, AAA to TTT
  const rows = sel => [...document.querySelectorAll(sel)].map(li => [...li.children].map(n => n.textContent).filter(Boolean).join('  ')).join('\n');
  const CMD = {
    help: () => 'about          who I am\nprojects       everything I have built or plan to build\nopen 1         details of one project\nskills         what I work with\neducation      where I study\ncourses        what I am learning now\ncertificates   conferences and awards\ncontact        how to reach me\ncv             open my CV\ndna hello      write any word as DNA\ntranslate ATG  turn DNA into a protein\nclear          empty the screen',
    about: () => [...document.querySelectorAll('.lead p')].map(p => p.textContent.trim()).join('\n'),
    projects: () => PROJECTS.map((p, i) => `${i + 1}  ${p.title}${p.upcoming ? ' (upcoming)' : ''}: ${p.kind}`).join('\n') + '\n\nType "open 1" for details.',
    open: a => { const p = PROJECTS[a - 1] || PROJECTS.find(q => a && q.title.toLowerCase().includes(a.toLowerCase())); return p ? [p.title + ', ' + p.when, ...p.text, p.tech.join(', '), ...p.links.map(l => l[1])].filter(Boolean).join('\n') : `Type a number from 1 to ${PROJECTS.length}.`; },
    skills: () => [...document.querySelectorAll('.cv-text dl:first-of-type div')].map(d => d.children[0].textContent + ': ' + d.children[1].textContent).join('\n'),
    education: () => 'B.Tech in Biotechnology, Lovely Professional University, Aug 2025 to present\nClass X and XII (PCB), Rotary Public School, Gurgaon',
    courses: () => rows('#courses li'),
    certificates: () => CERTIFICATES.map(c => `${c.title}: ${c.kind}, ${c.when}`).join('\n'),
    contact: () => 'avipan9288@gmail.com\nhttps://www.linkedin.com/in/avinash-pandey-95b8b4372\nhttps://github.com/Avi-199LH',
    cv: () => new URL('docs/Avinash-Pandey-Resume.pdf', location.href).href,
    dna: a => { if (!a) return 'Type a word after it, such as: dna hello'; const seq = [...new TextEncoder().encode(a)].map(n => [6, 4, 2, 0].map(s => B[n >> s & 3]).join('')); return seq.join(' ') + `\n${seq.length * 4} bases`; },
    translate: a => { const s = a.toUpperCase().replace(/U/g, 'T').replace(/\s/g, ''); if (!s || /[^ACGT]/.test(s)) return 'Type DNA letters after it, such as: translate ATGGCCTAA'; let out = ''; for (let i = 0; i + 2 < s.length; i += 3) out += AA[B.indexOf(s[i]) * 16 + B.indexOf(s[i + 1]) * 4 + B.indexOf(s[i + 2])]; return out ? out + (out.includes('*') ? '\n* is a stop codon' : '') : 'A codon needs three letters.'; }
  };
  const alias = { ls: 'projects', whoami: 'about', resume: 'cv', email: 'contact', achievements: 'certificates' };
  const print = (text, cls) => { const p = make('p', null, { className: cls || '' }); text.split(/(https:\/\/\S+|\S+@gmail\.com)/).forEach((t, i) => p.append(i % 2 ? make('a', t, { href: t.includes('@') ? 'mailto:' + t : t }) : t)); log.append(p); log.scrollTop = log.scrollHeight; };
  const exec = line => {
    const text = line.trim(); if (!text) return; past.push(text); back = past.length; const [word, ...rest] = text.split(/\s+/), key = word.toLowerCase(), name = Object.hasOwn(alias, key) ? alias[key] : key;
    if (name === 'clear') return log.replaceChildren();
    print('$ ' + text, 'in'); print(Object.hasOwn(CMD, name) ? CMD[name](rest.join(' ')) : `I don't know "${word}". Type help to see what works.`);
  };
  $('#term-form').onsubmit = e => { e.preventDefault(); exec(input.value); input.value = ''; };
  input.onkeydown = e => { if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; e.preventDefault(); back = Math.max(0, Math.min(past.length, back + (e.key === 'ArrowUp' ? -1 : 1))); input.value = past[back] || ''; };
  $('.term-box').onclick = e => { if (!e.target.closest('a') && !getSelection().toString()) input.focus({ preventScroll: true }); };
  ['help', 'projects', 'skills', 'courses', 'contact', 'dna Avinash', 'translate ATGGCCTGA'].forEach(c => { const b = make('button', c, { type: 'button' }); b.onclick = () => exec(c); $('#term-chips').append(b); });
  print('Hello. Type a command and press Enter, or tap one below.'); exec('projects');
}
}
