// The particle field of the secondary pages: the home page's mark, drawn with other subjects. Plain WebGL, no library.
// <figure class="art" data-field="field/x.webp"> samples a small picture; data-dots="n,found,live" draws one dot per file.
(async () => {
  const hero = document.querySelector('.hero'), fig = hero && hero.querySelector('figure.art');
  if (!fig || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas'); canvas.className = 'gl'; canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return;

  const data = [], rand = Math.random, S = 1000;                      // targets in a 1000-unit square around 0,0
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const LAP = hex('#3F5BF0'), LAP2 = hex('#7C92FF'), VEL = hex('#2A3266'), VER = hex('#FF6A4A'), INK = hex('#F6EEDF');
  const add = (x, y, z, c, size) => {
    const a = rand() * 6.2832, r = 500 + Math.pow(rand(), .7) * 1500;
    data.push(Math.cos(a) * r * 1.5, Math.sin(a) * r, -200 - rand() * 900, x, y, z, c[0], c[1], c[2], rand(), size);
  };
  if (fig.dataset.dots) {
    const [n, found, live] = fig.dataset.dots.split(',').map(Number), g = Math.PI * (3 - Math.sqrt(5)), r0 = 70, R = 470;
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt(r0 * r0 + (R * R - r0 * r0) * i / n);
      add(r * Math.cos(i * g), r * Math.sin(i * g), 0, i < live ? VER : i < found ? INK : LAP2, i < live ? 4.6 : 3.7);
    }
  } else {
    try {
      const img = new Image(); img.src = fig.dataset.field; await img.decode();
      const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0); const px = cx.getImageData(0, 0, W, H).data, k = S / Math.max(W, H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4; if (px[i + 3] < 115) continue;
        const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255, l = .3 * r + .59 * g + .11 * b;
        let c, n;
        if (b > r + .12) { c = mix(LAP, LAP2, rand() * .45); n = rand() < .55 ? 1 : 0; }
        else if (r > g + .16 && r > .4) { c = VER; n = 1; }
        else if (l > .55) { c = VEL; n = rand() < .5 ? 1 : 0; }
        else { c = INK; n = 2; }
        while (n--) add((x - W / 2 + rand()) * k, (y - H / 2 + rand()) * k, (rand() - .5) * 40, c, 1);
      }
    } catch (e) { return; }
  }
  const dust = 900, count = data.length / 11, dim = hex('#6f7bb5').map(v => v * .4);
  for (let i = 0; i < dust; i++) { const x = (rand() - .5) * 5200, y = (rand() - .5) * 2600, z = -rand() * 700; data.push(x, y, z, x, y, z, ...dim, rand(), 1); }

  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, `
    attribute vec3 aFrom, aTo, aColor; attribute vec2 aR; uniform float uData;   // uData: every dot is a file, so all are the same size and none fades out
    uniform float uTime, uIntro, uScatter, uPR, uK; uniform vec2 uRes, uC, uMouse, uTilt; varying vec3 vC; varying float vA;
    void main(){
      float r = aR.x, d = clamp(uIntro*1.6 - r*.6, 0., 1.), e = 1. - pow(1. - d, 3.);
      vec3 p = mix(aFrom, aTo, e) * vec3(uK, uK, 1.);
      float t = uTime*.35 + r*6.2831;
      p += vec3(sin(t + p.y*.004), cos(t*.9 + p.x*.004), sin(t*1.3)) * (.6 + 1.6*r);
      vec2 dm = p.xy - uMouse; float f = smoothstep(130., 0., length(dm));
      p.xy += normalize(dm + .0001) * f * 60. * (.4 + r); p.z += f*160.*r;
      p += normalize(aTo + vec3(r-.5, fract(r*7.3)-.5, fract(r*3.1)-.5)*400.) * uScatter * (300. + 1000.*r);
      p.z += p.x*uTilt.x + p.y*uTilt.y;
      float s = 1600. / (1600. - p.z);
      vec2 q = (uC + p.xy*s) / uRes * 2. - 1.;
      gl_Position = vec4(q.x, -q.y, 0., 1.);
      gl_PointSize = aR.y * uPR * (1.7 + mix(r, .5, uData)*1.5) * s;
      vC = aColor; vA = (mix(.55, .88, uData) + mix(.45, .12, uData)*sin(uTime*1.7 + r*40.)) * (1. - uScatter*.85) * (.5 + .5*e);
    }`));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision mediump float; varying vec3 vC; varying float vA; uniform float uHard;
    void main(){ float r = length(gl_PointCoord - .5); if (r > .5) discard; float a = smoothstep(.5, uHard, r); gl_FragColor = vec4(vC, a*a*vA); }`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return; gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  [['aFrom', 3, 0], ['aTo', 3, 3], ['aColor', 3, 6], ['aR', 2, 9]].forEach(([n, z, o]) => { const l = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, z, gl.FLOAT, false, 44, o * 4); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.clearColor(0, 0, 0, 0);
  const u = n => gl.getUniformLocation(p, n), U = {}; ['uTime', 'uIntro', 'uScatter', 'uPR', 'uK', 'uRes', 'uC', 'uMouse', 'uTilt', 'uHard', 'uData'].forEach(n => U[n] = u(n));
  hero.prepend(canvas); document.documentElement.classList.add('gl');

  let c = [0, 0], w = 1, h = 1, mouse = [9999, 9999], tilt = [0, 0], want = [0, 0], seen = true;
  const PR = Math.min(devicePixelRatio || 1, 2);
  const size = () => {
    const a = hero.getBoundingClientRect(), b = fig.querySelector('.box').getBoundingClientRect(); w = a.width; h = a.height;
    canvas.width = w * PR; canvas.height = h * PR; gl.viewport(0, 0, canvas.width, canvas.height);
    c = [b.left - a.left + b.width / 2, b.top - a.top + b.height / 2]; gl.uniform2f(U.uRes, w, h); gl.uniform2f(U.uC, c[0], c[1]);
    gl.uniform1f(U.uK, b.width / S); gl.uniform1f(U.uPR, PR * (fig.dataset.dots ? b.width / 560 : 1));
  };
  new ResizeObserver(size).observe(hero); size(); gl.uniform1f(U.uHard, fig.dataset.dots ? .3 : 0); gl.uniform1f(U.uData, fig.dataset.dots ? 1 : 0);
  addEventListener('pointermove', e => { const a = hero.getBoundingClientRect(); mouse = [e.clientX - a.left - c[0], e.clientY - a.top - c[1]]; want = [(e.clientX / innerWidth - .5) * .22, (e.clientY / innerHeight - .5) * .14]; }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse = [9999, 9999]; });
  new IntersectionObserver(([e]) => seen = e.isIntersecting).observe(hero);
  const t0 = performance.now();
  const frame = now => {
    requestAnimationFrame(frame); if (!seen) return;
    const t = (now - t0) / 1000, s = Math.min(1, scrollY / (h * .9));
    tilt = tilt.map((v, i) => v + (want[i] - v) * .05);
    gl.uniform1f(U.uTime, t); gl.uniform1f(U.uIntro, Math.min(1, Math.max(0, t / 2.6))); gl.uniform1f(U.uScatter, s * s);
    gl.uniform2f(U.uMouse, mouse[0], mouse[1]); gl.uniform2f(U.uTilt, tilt[0], tilt[1]);
    gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, count + dust);
  };
  requestAnimationFrame(frame);
})();
