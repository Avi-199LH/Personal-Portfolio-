// The project globe: curved picture tiles on a sphere, drawn with plain WebGL.
// One "fly" value moves every tile from its place on the sphere (0) to its card in the grid (1).
function createGlobe({ canvas, images, rects, onOpen, onHover, still }) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const COUNT = images.length * 4, SEG = 14, TW = .56, TH = .42; // tile size in radians
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, `
    attribute vec2 p; uniform vec3 c,u,v; uniform vec4 rect; uniform vec3 view; uniform float R,e;
    varying vec2 uv; varying float lit;
    void main(){
      float a=p.x*${TW.toFixed(3)}, b=p.y*${TH.toFixed(3)};
      vec3 d=normalize(c*cos(a)*cos(b)+u*sin(a)*cos(b)+v*sin(b));
      vec3 ball=d*R-vec3(0.,0.,R);
      vec3 card=vec3(rect.xy+p*rect.zw,0.);
      vec3 q=mix(ball,card,e); q.z+=sin(e*3.14159)*R*.25;
      float w=view.z-q.z;
      gl_Position=vec4(q.xy*view.z/view.xy*2.,0.,w);
      uv=p+.5; lit=mix(d.z>0.?.35+.65*d.z:.1+.1*(1.+d.z),1.,e);
    }`));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `
    precision mediump float; varying vec2 uv; varying float lit; uniform sampler2D t; uniform float alpha;
    void main(){
      vec2 s=vec2(4.,3.), k=abs(uv-.5)*s-s*.5+.13; float r=length(max(k,0.))-.13;
      float m=(1.-smoothstep(-.012,.004,r))*alpha;
      gl_FragColor=vec4(texture2D(t,uv).rgb*lit*m,m);
    }`));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const U = {}; for (const n of ['c', 'u', 'v', 'rect', 'view', 'R', 'e', 'alpha']) U[n] = gl.getUniformLocation(prog, n);
  const pts = [], idx = [];
  for (let y = 0; y <= SEG; y++) for (let x = 0; x <= SEG; x++) pts.push(x / SEG - .5, y / SEG - .5);
  for (let y = 0; y < SEG; y++) for (let x = 0; x < SEG; x++) { const i = y * (SEG + 1) + x, j = i + SEG + 1; idx.push(i, i + 1, j, j, i + 1, j + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const tex = images.map(src => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([28, 28, 27, 255]));
    const im = new Image();
    im.onload = () => { // power-of-two copy so mipmaps keep distant tiles smooth
      const c = document.createElement('canvas'); c.width = 1024; c.height = 512; c.getContext('2d').drawImage(im, 0, 0, 1024, 512);
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); draw();
    };
    im.src = src; return t;
  });

  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a) || 1; return a.map(n => n / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // Tiles are spread evenly with a golden-angle spiral.
  const tiles = Array.from({ length: COUNT }, (_, i) => {
    const y = 1 - (i + .5) * 2 / COUNT, r = Math.sqrt(1 - y * y), a = i * 2.399963;
    const c = [r * Math.cos(a), y, r * Math.sin(a)], u = norm(cross([0, 1, 0], c)), v = cross(c, u);
    const roll = ((i * 7) % 5 - 2) * .07, C = Math.cos(roll), S = Math.sin(roll);
    return { item: i % images.length, first: i < images.length, c, u: u.map((n, k) => n * C + v[k] * S), v: v.map((n, k) => n * C - u[k] * S) };
  });

  let yaw = .5, pitch = .16, vy = 0, vx = 0, fly = 0, W = 1, H = 1, R = 1, view = 1, cx = 0, cy = 0, target = [], seen = false, raf = 0, down = null, mouse = null, last = 0, hover = -1;
  const turn = a => { // yaw around Y, then pitch around X
    const x = a[0] * Math.cos(yaw) + a[2] * Math.sin(yaw), z = -a[0] * Math.sin(yaw) + a[2] * Math.cos(yaw);
    return [x, a[1] * Math.cos(pitch) - z * Math.sin(pitch), a[1] * Math.sin(pitch) + z * Math.cos(pitch)];
  };
  function resize() {
    const b = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    W = b.width; H = b.height; canvas.width = W * d; canvas.height = H * d; gl.viewport(0, 0, canvas.width, canvas.height);
    const vh = Math.min(innerHeight, H); R = Math.min(vh * .52, W * .62); view = R * 3.4;
    cx = W / 2; cy = vh / 2; target = rects().map(r => [r.left - b.left + r.width / 2 - W / 2, H / 2 - (r.top - b.top + r.height / 2), r.width, r.height]);
    draw();
  }
  function draw() {
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    // The globe sits in the first screen of the section; the grid uses the whole section.
    const lift = H / 2 - cy;
    const list = tiles.map(t => ({ t, c: turn(t.c) })).sort((a, b) => a.c[2] - b.c[2]);
    gl.uniform1f(U.R, R);
    for (const { t, c } of list) {
      const f = Math.min(1, Math.max(0, fly * 1.45 - (1 - (c[2] + 1) / 2) * .45)), e = f * f * (3 - 2 * f);
      gl.uniform3f(U.view, W, H, view); gl.uniform3fv(U.c, c); gl.uniform3fv(U.u, turn(t.u)); gl.uniform3fv(U.v, turn(t.v));
      gl.uniform4fv(U.rect, target[t.item] || [0, 0, 1, 1]); gl.uniform1f(U.e, e);
      gl.uniform1f(U.alpha, t.first ? 1 : 1 - Math.max(0, e - .6) / .4);
      gl.viewport(0, lift * (1 - e) * canvas.height / H, canvas.width, canvas.height);
      gl.bindTexture(gl.TEXTURE_2D, tex[t.item]); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }
  }
  function pick(mx, my) {
    const o = [0, 0, view + R], d = norm([mx - cx, cy - my, -view]); // ray in globe space
    const b = dot(o, d), disc = b * b - (dot(o, o) - R * R); if (disc < 0) return -1;
    const s = -b - Math.sqrt(disc), h = [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s].map(n => n / R);
    for (const t of tiles) {
      const c = turn(t.c), z = dot(h, c); if (z < .5) continue;
      if (Math.abs(Math.atan2(dot(h, turn(t.u)), z)) < TW / 2 && Math.abs(Math.asin(dot(h, turn(t.v)))) < TH / 2) return t.item;
    }
    return -1;
  }
  function tick(now) {
    raf = 0; const dt = Math.min(40, now - last || 16); last = now;
    if (!down) { vy *= .95; vx *= .95; yaw += vy + (hover >= 0 ? 0 : dt * (still() ? .00006 : .00016)); pitch += vx + (.16 - pitch) * .01; }
    pitch = Math.max(-1, Math.min(1, pitch));
    if (mouse && !down) { const h = pick(...mouse); if (h !== hover) { hover = h; canvas.classList.toggle('hit', h >= 0); onHover(h); } }
    draw(); run();
  }
  const run = () => { if (!raf && seen && fly === 0) raf = requestAnimationFrame(tick); };
  const at = e => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.addEventListener('pointerdown', e => { if (fly) return; down = { x: e.clientX, y: e.clientY, moved: 0 }; vx = vy = 0; canvas.setPointerCapture(e.pointerId); canvas.classList.add('drag'); });
  canvas.addEventListener('pointermove', e => {
    mouse = e.pointerType === 'mouse' ? at(e) : null; if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y; down.x = e.clientX; down.y = e.clientY; down.moved += Math.abs(dx) + Math.abs(dy);
    vy = dx / R; vx = e.pointerType === 'mouse' ? dy / R : 0; yaw += vy; pitch += vx;
  });
  const up = click => () => { canvas.classList.remove('drag'); const d = down; down = null; if (click && d && d.moved < 8) onOpen(); };
  canvas.addEventListener('pointerup', up(true)); canvas.addEventListener('pointercancel', up(false));
  canvas.addEventListener('pointerleave', () => { mouse = null; if (hover >= 0) { hover = -1; onHover(-1); } });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(canvas);
  new ResizeObserver(resize).observe(canvas);
  return {
    // Animates to the grid (1) or back to the globe (0).
    flyTo(to) {
      resize(); const from = fly, t0 = performance.now(), ms = still() ? 1 : 1300;
      return new Promise(done => { const step = now => {
        const k = Math.max(0, Math.min(1, (now - t0) / ms)); fly = from + (to - from) * k; if (k === 0) fly = from || .0001;
        draw(); if (k < 1) requestAnimationFrame(step); else { hover = -1; mouse = null; done(); run(); }
      }; requestAnimationFrame(step); });
    }
  };
}
