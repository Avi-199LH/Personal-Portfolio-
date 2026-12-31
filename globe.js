// The project globe: a sunlit Earth with curved picture tiles floating around it, drawn with plain WebGL.
// Earth pictures: NASA imagery as packaged by three-globe (MIT). earth-maps.jpg holds city lights (red), height (green) and clouds (blue).
// One "fly" value moves every tile from its place on the sphere (0) to its card in the grid (1).
function createGlobe({ canvas, images, rects, onOpen, onHover, still }) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const COUNT = images.length * 3, SEG = 14, TW = .48, TH = .36, CORE = .8; // tile size in radians, and the Earth's radius next to the tiles'
  const SUN = 'normalize(vec3(-.62,.5,.62))';
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const link = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p; };
  const prog = link(`
    attribute vec2 p; uniform vec3 c,u,v; uniform vec4 rect; uniform vec3 view; uniform float R,e,shade;
    varying vec2 uv; varying float lit,shine,front;
    void main(){
      float a=p.x*${TW.toFixed(3)}, b=p.y*${TH.toFixed(3)};
      vec3 d=normalize(c*cos(a)*cos(b)+u*sin(a)*cos(b)+v*sin(b));
      if(shade>0.) d=normalize(d*1.-${SUN}*.13); // the shadow falls away from the sun
      vec3 ball=d*R*mix(1.,${(CORE + .006).toFixed(3)},shade)-vec3(0.,0.,R);
      vec3 card=vec3(rect.xy+p*rect.zw,0.);
      vec3 q=mix(ball,card,e); q.z+=sin(e*3.14159)*R*.25;
      float w=view.z-q.z;
      gl_Position=vec4(q.xy*view.z/view.xy*2.,-q.z/(R*4.)*w,w);
      uv=p+.5; float sun=max(dot(d,${SUN}),0.); lit=mix(d.z>0.?.34+.82*sun+.12*d.z:.1+.12*(1.+d.z),1.,e);
      shine=pow(max(dot(d,normalize(${SUN}+vec3(0.,0.,1.))),0.),26.)*(1.-e); front=smoothstep(-.1,.25,d.z)*(1.-e);
    }`, `
    precision highp float; varying vec2 uv; varying float lit,shine,front; uniform sampler2D t; uniform float alpha,shade;
    void main(){
      vec2 s=vec2(4.,3.), k=abs(uv-.5)*s-s*.5+.13; float r=length(max(k,0.))-.13;
      if(shade>0.){ gl_FragColor=vec4(0.,0.,0.,(1.-smoothstep(-.42,.0,r+.0))*.8*alpha*front); return; }
      float m=(1.-smoothstep(-.012,.004,r))*alpha, rim=smoothstep(-.075,-.035,r)*front, up=clamp((uv.y-uv.x)*.8+.5,0.,1.);
      vec3 col=texture2D(t,uv).rgb*lit+vec3(1.,.96,.9)*(shine*.34+rim*(.06+.4*up)*lit); // a polished edge and a soft reflection of the sun
      gl_FragColor=vec4(col*m,m);
    }`);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const U = {}; for (const n of ['c', 'u', 'v', 'rect', 'view', 'R', 'e', 'alpha', 'shade']) U[n] = gl.getUniformLocation(prog, n);
  const pts = [], idx = [];
  for (let y = 0; y <= SEG; y++) for (let x = 0; x <= SEG; x++) pts.push(x / SEG - .5, y / SEG - .5);
  for (let y = 0; y < SEG; y++) for (let x = 0; x < SEG; x++) { const i = y * (SEG + 1) + x, j = i + SEG + 1; idx.push(i, i + 1, j, j, i + 1, j + 1); }
  const mesh = (points, index) => { const a = gl.createBuffer(), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
    return () => { gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }; };
  gl.enableVertexAttribArray(0); const useTile = mesh(pts, idx);

  // The Earth: day side, city lights at night, moving clouds, sun on the sea, and a thin blue atmosphere.
  const GX = 96, GY = 48, gp = [], gi = [];
  for (let y = 0; y <= GY; y++) for (let x = 0; x <= GX; x++) gp.push(x / GX, y / GY);
  for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) { const i = y * (GX + 1) + x, j = i + GX + 1; gi.push(i, i + 1, j, j, i + 1, j + 1); }
  const useBall = mesh(gp, gi), useQuad = mesh([-1, -1, 1, -1, -1, 1, 1, 1], [0, 1, 2, 2, 1, 3]);
  const earth = link(`
    attribute vec2 p; uniform vec3 view; uniform float R,core; uniform mat3 spin; varying vec2 uv; varying vec3 n,east,pos;
    void main(){
      float a=(p.x-.5)*6.2831853, b=(p.y-.5)*3.1415927; uv=p;
      n=spin*vec3(cos(b)*sin(a),sin(b),cos(b)*cos(a)); east=spin*vec3(cos(a),0.,-sin(a));
      vec3 q=n*R*core-vec3(0.,0.,R); pos=vec3(q.xy,q.z-view.z)/R; float w=view.z-q.z;
      gl_Position=vec4(q.xy*view.z/view.xy*2.,-q.z/(R*4.)*w,w);
    }`, `
    precision highp float; varying vec2 uv; varying vec3 n,east,pos; uniform sampler2D day,maps; uniform float drift,ready;
    void main(){
      vec3 N=normalize(n), E=normalize(east), T=cross(N,E), L=${SUN}, V=normalize(-pos); vec2 px=vec2(1./1024.,1./512.);
      vec3 c=texture2D(day,uv).rgb; vec4 m=texture2D(maps,uv);
      float hx=texture2D(maps,uv+vec2(px.x,0.)).g-texture2D(maps,uv-vec2(px.x,0.)).g, hy=texture2D(maps,uv+vec2(0.,px.y)).g-texture2D(maps,uv-vec2(0.,px.y)).g;
      vec3 B=normalize(N-(E*hx+T*hy)*1.6);
      float sea=smoothstep(.02,.14,c.b-c.r)*(1.-smoothstep(.35,.6,c.g)), sun=dot(N,L), lit=max(dot(B,L),0.), dayside=smoothstep(-.12,.22,sun);
      vec2 cu=vec2(uv.x+drift,uv.y); float cloud=smoothstep(.12,.85,texture2D(maps,cu).b), under=smoothstep(.12,.85,texture2D(maps,cu+vec2(-.004,.003)).b);
      c=pow(c,vec3(.86))*1.35; vec3 col=c*(.02+1.15*lit)*(1.-.45*under*dayside);
      vec3 H=normalize(L+V); float glint=pow(max(dot(N,H),0.),70.)*.75+pow(max(dot(N,H),0.),12.)*.13; col+=vec3(1.,.9,.72)*glint*sea*(1.-cloud);
      col+=vec3(1.,.72,.36)*pow(m.r,1.4)*2.2*(1.-dayside)*(1.-.6*cloud);
      col=mix(col,vec3(.98,.99,1.)*(.03+1.05*max(sun,0.))+vec3(.35,.12,.03)*exp(-pow(sun*7.,2.))*.5,cloud*.86);
      float edge=pow(1.-max(dot(N,V),0.),2.6); col=mix(col,vec3(.32,.58,1.)*(.05+1.05*smoothstep(-.25,.5,sun)),edge*.72);
      col=mix(vec3(.03,.06,.11)*(.3+lit)+edge*vec3(.05,.1,.2),col,ready);
      gl_FragColor=vec4(col,1.);
    }`);
  const sky = link(`attribute vec2 p; varying vec2 q; void main(){ q=p; gl_Position=vec4(p,.999,1.); }`, `
    precision highp float; varying vec2 q; uniform vec2 half_; uniform float r,show,yaw,cy;
    float h(vec2 v){ return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453); }
    void main(){
      vec2 s=vec2(q.x*half_.x,q.y*half_.y-cy); float d=length(s)/r; vec2 o=s/max(length(s),.001);
      float glow=exp(-max(d-1.,0.)*13.)*smoothstep(-.75,.8,dot(o,normalize(vec2(-.62,.5))))*step(.93,d); vec3 c=vec3(.24,.5,1.)*glow*.8;
      vec2 g=(s+vec2(yaw*60.,0.))/46., id=floor(g), f=fract(g)-vec2(h(id),h(id+7.))*.8-.1; float k=h(id+3.);
      c+=vec3(.9,.93,1.)*step(.45,k)*smoothstep(.034*k,.0,length(f))*k*.75*smoothstep(1.,1.12,d);
      gl_FragColor=vec4(c*show,glow*.3*show);
    }`);
  const at_ = (p, names) => Object.fromEntries(names.map(n => [n, gl.getUniformLocation(p, n)]));
  const E = at_(earth, ['view', 'R', 'core', 'spin', 'day', 'maps', 'drift', 'ready']), K = at_(sky, ['half_', 'r', 'show', 'yaw', 'cy']);
  let ready = 0, wanted = false, drift = 0; const big = [];
  const loadEarth = () => { if (wanted) return; wanted = true; ['img/earth-day.jpg', 'img/earth-maps.jpg'].forEach((src, i) => { const im = new Image(); im.onload = () => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); big[i] = t; draw(); }; im.src = src; }); };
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
    const vh = Math.min(innerHeight, H); R = Math.min(vh * .5, W * .6); view = R * 3.4;
    cx = W / 2; cy = vh / 2; target = rects().map(r => [r.left - b.left + r.width / 2 - W / 2, H / 2 - (r.top - b.top + r.height / 2), r.width, r.height]);
    draw();
  }
  function draw() {
    gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // The globe sits in the first screen of the section; the grid uses the whole section.
    const lift = H / 2 - cy;
    const left = Math.max(0, 1 - fly * 2.6), home = lift * canvas.height / H; // the Earth shrinks away as the tiles leave
    if (left > 0) {
      gl.disable(gl.DEPTH_TEST); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(sky); useQuad();
      const D = view + R, core = CORE * left * R; gl.uniform2f(K.half_, W / 2, H / 2); gl.uniform1f(K.cy, lift); gl.uniform1f(K.r, view * core / Math.sqrt(D * D - core * core)); gl.uniform1f(K.show, left); gl.uniform1f(K.yaw, yaw);
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      gl.enable(gl.DEPTH_TEST); gl.viewport(0, home, canvas.width, canvas.height); gl.useProgram(earth); useBall();
      const X = turn([1, 0, 0]), Y = turn([0, 1, 0]), Z = turn([0, 0, 1]); gl.uniformMatrix3fv(E.spin, false, [...X, ...Y, ...Z]);
      gl.uniform3f(E.view, W, H, view); gl.uniform1f(E.R, R); gl.uniform1f(E.core, CORE * left); gl.uniform1f(E.drift, drift); gl.uniform1i(E.day, 0); gl.uniform1i(E.maps, 1);
      ready = big[0] && big[1] ? 1 : 0; gl.uniform1f(E.ready, ready); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, big[1] || tex[0]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, big[0] || tex[0]);
      gl.enable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, gi.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE);
    }
    gl.useProgram(prog); useTile(); gl.depthMask(false);
    const list = tiles.map(t => ({ t, c: turn(t.c) })).sort((a, b) => a.c[2] - b.c[2]);
    gl.uniform1f(U.R, R);
    for (const shade of fly ? [0] : [1, 0]) for (const { t, c } of list) {
      if (shade && c[2] < -.1) continue; gl.uniform1f(U.shade, shade);
      const f = Math.min(1, Math.max(0, fly * 1.45 - (1 - (c[2] + 1) / 2) * .45)), e = f * f * (3 - 2 * f);
      gl.uniform3f(U.view, W, H, view); gl.uniform3fv(U.c, c); gl.uniform3fv(U.u, turn(t.u)); gl.uniform3fv(U.v, turn(t.v));
      gl.uniform4fv(U.rect, target[t.item] || [0, 0, 1, 1]); gl.uniform1f(U.e, e);
      gl.uniform1f(U.alpha, t.first ? 1 : 1 - Math.max(0, e - .6) / .4);
      gl.viewport(0, home * (1 - e), canvas.width, canvas.height);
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
    if (!down) { vy *= .95; vx *= .95; drift += dt * .0000016; yaw += vy + (hover >= 0 ? 0 : dt * (still() ? .00006 : .00016)); pitch += vx + (.16 - pitch) * .01; }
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
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { loadEarth(); o.disconnect(); } }, { rootMargin: '1200px' }).observe(canvas);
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
