import * as THREE from './three.module.min.js';
const canvas = document.getElementById('gl');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { document.documentElement.classList.add('no-gl'); }
if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 5000);
  camera.position.z = 1600;

  const img = new Image(); img.src = 'img/noxwarden-illuminated-900.webp';
  await img.decode();
  const H = 360, W = Math.round(H * img.width / img.height);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, W, H);
  const px = cx.getImageData(0, 0, W, H).data;
  const pos = [], col = [], rnd = [], tgt = [];
  const lap = new THREE.Color('#3F5BF0'), lap2 = new THREE.Color('#7C92FF'), vel = new THREE.Color('#2A3266'), ver = new THREE.Color('#FF6A4A'), ink = new THREE.Color('#F6EEDF');
  const scale = 2.15, per = 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, a = px[i + 3] / 255; if (a < .45) continue;
    const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255, l = .3 * r + .59 * g + .11 * b;
    let c, n = per;
    if (b > r + .12) { c = lap.clone().lerp(lap2, Math.random() * .45); n = Math.random() < .55 ? 1 : 0; }
    else if (r > g + .2 && r > .5 && l > .38) { c = ver; n = 2; }
    else if (l > .55) { c = vel; n = Math.random() < .5 ? 1 : 0; }
    else { c = ink; n = 2; }
    for (let k = 0; k < n; k++) {
      const tx = (x - W / 2 + Math.random()) * scale, ty = -(y - H / 2 + Math.random()) * scale, tz = (Math.random() - .5) * 40;
      tgt.push(tx, ty, tz);
      const ang = Math.random() * Math.PI * 2, rad = 250 + Math.pow(Math.random(), .7) * 1100;
      pos.push(Math.cos(ang) * rad * 1.5, Math.sin(ang) * rad, -200 - Math.random() * 900);
      col.push(c.r, c.g, c.b); rnd.push(Math.random());
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aTarget', new THREE.Float32BufferAttribute(tgt, 3));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aRnd', new THREE.Float32BufferAttribute(rnd, 1));
  const uni = { uTime: { value: 0 }, uIntro: { value: reduce ? 1 : 0 }, uMouse: { value: new THREE.Vector3(9999, 9999, 0) }, uScatter: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uSize: { value: 2.3 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aTarget; attribute vec3 aColor; attribute float aRnd;
      uniform float uTime,uIntro,uScatter,uPR,uSize; uniform vec3 uMouse;
      varying vec3 vC; varying float vA;
      void main(){
        float d = clamp((uIntro*1.6 - aRnd*.6), 0., 1.);
        float e = 1. - pow(1. - d, 3.);
        vec3 p = mix(position, aTarget, e);
        float t = uTime*.35 + aRnd*6.2831;
        p += vec3(sin(t+p.y*.004), cos(t*.9+p.x*.004), sin(t*1.3))*(1.2+3.5*aRnd);
        vec3 dm = p - uMouse; float dl = length(dm.xy);
        float f = smoothstep(220., 0., dl);
        p.xy += normalize(dm.xy+.0001)*f*120.*(.4+aRnd);
        p.z += f*160.*aRnd;
        vec3 dir = normalize(aTarget + vec3(aRnd-.5, fract(aRnd*7.3)-.5, fract(aRnd*3.1)-.5)*400.);
        p += dir * uScatter * (400. + 1400.*aRnd);
        vec4 mv = modelViewMatrix * vec4(p,1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * uPR * (1. + aRnd*.9) * (1600./-mv.z);
        vC = aColor; vA = (.55 + .45*sin(uTime*1.7 + aRnd*40.)) * (1. - uScatter*.85) * (.5 + .5*e);
      }`,
    fragmentShader: `
      varying vec3 vC; varying float vA;
      void main(){ vec2 q = gl_PointCoord - .5; float r = length(q); if(r>.5) discard;
        float a = smoothstep(.5, .0, r); gl_FragColor = vec4(vC, a*a*vA); }`
  });
  const pts = new THREE.Points(geo, mat);
  const group = new THREE.Group(); group.add(pts); scene.add(group);

  // faint dust field
  const dn = 2400, dp = new Float32Array(dn * 3); for (let i = 0; i < dn * 3; i++) dp[i] = (Math.random() - .5) * 3600;
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x6f7bb5, size: 2, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const wide = w > 860;
    if (wide) { group.position.set(w * .2, 128, 0); group.scale.setScalar(Math.min(.8, w / 1900)); }
    else {
      // narrow screens: fit the mark between the header and the headline
      const upp = 2 * 1600 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / h;
      const cr = canvas.getBoundingClientRect(), hr = document.getElementById('h1').getBoundingClientRect();
      const hud = document.querySelector('.hud'), top = hud ? hud.getBoundingClientRect().bottom - cr.top + 6 : 84, bottom = Math.max(top + 160, hr.top - cr.top - 14);
      const markW = W * scale, markH = H * scale;
      const sc = Math.min((w * .9 * upp) / markW, ((bottom - top) * upp) / markH);
      const cyPx = (top + bottom) / 2;
      group.position.set(0, (h / 2 - cyPx) * upp, 0); group.scale.setScalar(sc);
    }
  };
  new ResizeObserver(resize).observe(canvas); resize();
  document.fonts && document.fonts.ready.then(resize);

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
  let tx = 0, ty = 0;
  addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); ray.ray.intersectPlane(plane, hit);
    const local = group.worldToLocal(hit.clone()); uni.uMouse.value.copy(local);
    tx = ndc.x; ty = ndc.y;
  }, { passive: true });
  addEventListener('pointerleave', () => uni.uMouse.value.set(9999, 9999, 0));

  let visible = true;
  new IntersectionObserver(([en]) => visible = en.isIntersecting).observe(canvas);
  const clock = new THREE.Clock();
  const t0 = performance.now();
  const frame = () => {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime();
    uni.uTime.value = reduce ? 0 : t;
    if (!reduce) uni.uIntro.value = Math.min(1, (performance.now() - t0) / 3600);
    const sc = Math.min(1, scrollY / (innerHeight * .9)); uni.uScatter.value = reduce ? 0 : sc * sc;
    group.rotation.y += ((tx * .16) - group.rotation.y) * .04;
    group.rotation.x += ((-ty * .1) - group.rotation.x) * .04;
    dust.rotation.y = t * .01;
    renderer.render(scene, camera);
  };
  frame();
}
