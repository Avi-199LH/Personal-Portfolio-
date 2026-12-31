// The portrait: thousands of A, C, G and T letters drawn as WebGL points.
// Hovering pushes and swirls them, a click sends a wave through them, and progress(0..1) flies through the face.
function createPortrait({ canvas, src, still }) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true });
  const img = new Image(); let progress = 0;
  if (!gl) { // no WebGL: show the picture itself
    const x = canvas.getContext('2d'); img.onload = () => { if (!x) return; canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; const h = canvas.height * .8, w = h * img.width / img.height; x.drawImage(img, (canvas.width - w) / 2, canvas.height - h, w, h); };
    img.src = src; return { progress() {} };
  }
  const shader = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, `
    precision highp float;
    attribute vec4 a; attribute vec3 seed; // a = x, y, brightness, letter
    uniform vec2 view, mouse, tap, face; uniform float total, cell, dpr, time, hold, age, fly, reach;
    varying float lum, letter, heat, fade;
    void main(){
      vec2 p=a.xy; float t=time;
      p+=vec2(sin(t*1.3+seed.x*40.),cos(t*1.1+seed.y*40.))*cell*.12;
      vec2 d=p-mouse; float r=length(d)+.001, f=exp(-r*r/(reach*reach*.5))*hold;
      vec2 n=d/r, side=vec2(-n.y,n.x);
      p+=(n*(.34*seed.x-.06)+side*(.42*sin(t*1.7+seed.y*6.283)+.3))*f*reach*.62;
      p+=vec2(sin(t*5.+seed.z*30.),cos(t*4.+seed.x*30.))*f*cell*1.6;
      vec2 k=a.xy-tap; float kr=length(k)+.001, w=exp(-pow((kr-age*760.)/85.,2.))*exp(-age*1.3)*step(0.,age);
      p+=k/kr*w*(46.+60.*seed.y);
      float e=fly*fly, z=1.+e*(2.+9.*seed.x*seed.x), an=e*(seed.y-.5)*2.4; // depth: near letters rush past first
      vec2 q=(p-face)*z; q=mat2(cos(an),sin(an),-sin(an),cos(an))*q;
      p=face+q+(seed.yz-.5)*view*e*.7;
      heat=clamp(f*1.3+w*1.4,0.,1.)*(1.-smoothstep(.5,.8,fly)); lum=a.z; fade=1.-smoothstep(.45,.95,fly*(.8+.4*seed.z));
      // A few letters stay behind and drift slowly across the next section.
      float stay=step(1.-min(.05,260./total),fract(seed.x*91.7+seed.y*53.3)), m=stay*smoothstep(.55,1.,fly), big=0.;
      if(stay>.5){
        vec2 h=fract(vec2(seed.y*7.13,seed.z*5.77)+vec2(sin(t*.05+seed.x*6.283)*.06,-t*(.006+.012*seed.x)))*(view+60.)-30.;
        vec2 g=h-mouse; float gr=length(g)+.001, gf=exp(-gr*gr/(reach*reach*1.6))*hold;
        h+=g/gr*gf*46.; p=mix(p,h,m); heat=mix(heat,gf,m); lum=mix(lum,.75,m); fade=mix(fade,.13+.12*seed.z+.75*gf,m); big=m*(1.+1.6*seed.x);
      }
      float rate=.25+heat*9.; letter=floor(mod(a.w+floor(t*rate+seed.z*4.),4.));
      gl_Position=vec4(p.x/view.x*2.-1.,1.-p.y/view.y*2.,0.,1.);
      gl_PointSize=cell*dpr*(1.+heat*.75)*mix(mix(1.,min(z,4.),step(.001,e)),2.+big,m);
    }`));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `
    precision mediump float; uniform sampler2D atlas; uniform float solid; varying float lum, letter, heat, fade;
    void main(){
      float g=texture2D(atlas,vec2((letter+gl_PointCoord.x)/4.,gl_PointCoord.y)).a;
      float ink=g*(.08+.92*lum), back=.46*pow(lum,1.4)*solid*(1.-heat);
      float o=max(ink,back); o=mix(o,g*max(.35,o),heat)*fade;
      vec3 c=mix(vec3(.957,.941,.894),vec3(.95,.74,.24),heat); gl_FragColor=vec4(c*o,o);
    }`));
  gl.linkProgram(prog); gl.useProgram(prog);
  const U = {}; for (const n of ['total', 'view', 'mouse', 'tap', 'face', 'cell', 'dpr', 'time', 'hold', 'age', 'fly', 'reach', 'solid']) U[n] = gl.getUniformLocation(prog, n);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const A = gl.getAttribLocation(prog, 'a'), S = gl.getAttribLocation(prog, 'seed'); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.enableVertexAttribArray(A); gl.enableVertexAttribArray(S); gl.vertexAttribPointer(A, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(S, 3, gl.FLOAT, false, 28, 16);

  let W, H, cell, count = 0, dpr, face = [0, 0], reach = 100;
  function build() {
    W = canvas.clientWidth; H = canvas.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = W * dpr; canvas.height = H * dpr; gl.viewport(0, 0, canvas.width, canvas.height);
    const phone = W < 760, ph = phone ? Math.min(H * .62, W * 1.05) : Math.min(H * .9, W * .66), pw = ph * img.width / img.height, top = phone ? Math.max(76, H * .7 - ph) : H - ph, left = (W - pw) / 2;
    cell = Math.max(4, Math.round(ph / (phone ? 108 : 122))); const cols = Math.floor(pw / cell), rows = Math.floor(ph / cell);
    const c = document.createElement('canvas'); c.width = cols; c.height = rows; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, cols, rows);
    const px = x.getImageData(0, 0, cols, rows).data, out = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const o = (j * cols + i) * 4, al = px[o + 3] / 255, y = j / rows; if (al < .2) continue;
      const fade = y < .62 ? 1 : 1 - (y - .62) / .38 * (phone ? 1 : .85), l = Math.max(.06, Math.pow(px[o] / 255, 1.15) * fade * al);
      out.push(left + (i + .5) * cell, top + (j + .5) * cell, l, Math.random() * 4 | 0, Math.random(), Math.random(), Math.random());
    }
    count = out.length / 7; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW); face = [W / 2, top + ph * .3]; reach = Math.max(70, ph * .17);
  }
  function atlas() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.font = '700 72px "JetBrains Mono",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    [...'ACGT'].forEach((b, i) => { x.save(); x.beginPath(); x.rect(i * 64, 0, 64, 64); x.clip(); x.fillText(b, i * 64 + 32, 36); x.restore(); });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }

  let mouse = [0, 0], goal = null, hold = 0, tap = [0, 0], tapAt = -9, time = 0, last = 0, start = 0, seen = false, raf = 0, lastTouch = 0;
  function frame(now) {
    raf = 0; const dt = Math.min(50, now - last) / 1000; last = now; time += dt * (still() ? .35 : 1); if (!start) start = now;
    if (goal) { const k = 1 - Math.pow(.0008, dt); mouse[0] += (goal[0] - mouse[0]) * k; mouse[1] += (goal[1] - mouse[1]) * k; }
    hold += ((goal ? 1 : 0) - hold) * (1 - Math.pow(goal ? .004 : .08, dt));
    // With nobody touching it, a soft wave still runs through the face now and then.
    if (!goal && !still() && now - lastTouch > 4500 && now - start > 3500) { tap = [face[0] + (Math.random() - .5) * reach, face[1]]; tapAt = now; lastTouch = now; }
    const intro = still() ? 0 : Math.pow(Math.max(0, 1 - (now - start) / 1500), 2) * .8, fly = Math.max(progress, intro);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.view, W, H); gl.uniform2fv(U.mouse, mouse); gl.uniform2fv(U.tap, tap); gl.uniform2fv(U.face, face);
    gl.uniform1f(U.total, count); gl.uniform1f(U.cell, cell); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.time, time); gl.uniform1f(U.hold, hold); gl.uniform1f(U.age, (now - tapAt) / 1000); gl.uniform1f(U.fly, fly); gl.uniform1f(U.reach, reach); gl.uniform1f(U.solid, Math.max(0, 1 - fly * 5));
    gl.drawArrays(gl.POINTS, 0, count);
    run();
  }
  const run = () => { if (!raf && seen && count) raf = requestAnimationFrame(frame); };
  const at = e => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, area = document; let let_go = 0; // the whole page, because the next section sits on top of the letters
  area.addEventListener('pointermove', e => { if (!seen) return; clearTimeout(let_go); if (!goal && hold < .05) mouse = at(e); goal = at(e); lastTouch = performance.now(); });
  area.addEventListener('pointerdown', e => { if (!seen) return; clearTimeout(let_go); tap = at(e); tapAt = lastTouch = performance.now(); if (hold < .05) mouse = at(e); goal = at(e); if (e.pointerType !== 'mouse') let_go = setTimeout(() => goal = null, 1400); });
  area.documentElement.addEventListener('pointerleave', () => goal = null);
  area.addEventListener('pointercancel', () => { clearTimeout(let_go); let_go = setTimeout(() => goal = null, 700); });
  img.onload = () => document.fonts.load('700 10px "JetBrains Mono"').finally(() => {
    atlas(); build(); let w = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== w || innerWidth > 760) { w = innerWidth; build(); } });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = performance.now(); run(); }).observe(canvas);
  });
  img.src = src;
  return { progress(p) { progress = p; } };
}
