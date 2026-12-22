// Perro 3D interactivo: pelo por capas (shell texturing) sobre WebGL2.
// Cada vértice guarda largo, dirección de peinado y espuma, y las herramientas los modifican en vivo.
import * as THREE from 'three';
import M from './perro-malla.js';

export const PELAJES = {
  crema:     { raiz: '#d6ab86', punta: '#fff3e2', brillo: '#ffffff' },
  canela:    { raiz: '#a75f2b', punta: '#ffc684', brillo: '#ffe0b0' },
  chocolate: { raiz: '#3a1b10', punta: '#96583a', brillo: '#e8b48f' },
  gris:      { raiz: '#3b3d49', punta: '#b9bcc8', brillo: '#ffffff' },
  negro:     { raiz: '#07080d', punta: '#34374a', brillo: '#aebbe8' },
};

const b64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };

const VERT = /* glsl */`
precision highp float;
in vec4 aData;   // largo, oclusión, oreja, lado
in vec3 aPeine;  // hacia dónde quedó peinado
in vec3 aEstado; // largo relativo, espuma, peinado 0..1
uniform float uCapas, uT, uViento, uOreja, uErizo;
uniform vec3 uGrav, uInercia, uSopla;
out vec3 vB, vN, vV, vS, vO; out float vH, vAO, vEsp, vPei, vL;
float n3(vec3 p){ return sin(p.x*3.1+p.y*1.7)*sin(p.y*2.9-p.z*2.3)*sin(p.z*3.7+p.x*1.3); }
void main(){
  float h = float(gl_InstanceID) / uCapas;
  float L = aData.x * .5 * aEstado.x;
  vec3 N = normalize(normal), B = position;
  vec3 lio = vec3(n3(B*2.1), n3(B.yzx*2.3+4.), n3(B.zxy*1.9+9.)) * 1.8;
  vec3 dob = uGrav * .42 + aPeine * 1.15 + lio * (1. - aEstado.z) + uInercia * (.6 + aData.z);
  vec3 hp = B - uSopla; float dv = length(hp);
  float w = uViento * exp(-dv*dv*1.5);
  dob += (normalize(hp - N*dot(hp,N) + 1e-4) * 1.7 + vec3(sin(uT*31.+B.x*9.), sin(uT*27.+B.y*8.), 0.) * .35) * w;
  dob += .035 * vec3(sin(uT*1.3+B.y*2.), 0., cos(uT*1.1+B.x*2.));
  dob -= N * min(dot(dob, N), 0.) * .85;
  vec3 dir = normalize(N * (1. + uErizo) + dob * h * 1.25);
  dob *= 1. - .9*aEstado.y; dir = normalize(mix(dir, N, aEstado.y)); L = mix(L, .13 + L*.35, aEstado.y);
  L *= 1. + lio.x * .10 * (1. - aEstado.z);
  vec3 p = B + dir * h * L;
  // vaivén de orejas
  float s = aData.w * 2. - 1.; vec3 pv = vec3(s*.95, .5, -.05); float a = uOreja * s * aData.z; 
  vec3 q = p - pv; float c = cos(a), z = sin(a); p = mix(p, pv + vec3(c*q.x - z*q.y, z*q.x + c*q.y, q.z), step(.001, aData.z));
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vO = N; vB = B; vH = h; vAO = aData.y; vEsp = aEstado.y; vPei = aEstado.z; vL = L;
  vN = normalize(normalMatrix * N); vS = normalize(normalMatrix * normalize(N*(1.-h*.4) + dob*h)); vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */`
precision highp float;
in vec3 vB, vN, vV, vS, vO; in float vH, vAO, vEsp, vPei, vL;
uniform vec3 uRaiz, uPunta, uBrillo, uFondo; uniform float uDens;
out vec4 o;
float h1(vec3 p){ p = fract(p*.3183099+vec3(.1,.7,.3)); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
vec3 h3(vec3 p){ return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453); }
void main(){
  vec3 N = normalize(vN), V = normalize(vV);
  // mechones: las puntas se juntan hacia el centro de cada mechón
  float DM = 6.5; vec3 mc = vB*DM, mi = floor(mc); float best = 9.; vec3 cen = vec3(0.);
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=mi+vec3(x,y,z); vec3 c=g+h3(g); float d=dot(c-mc,c-mc); if(d<best){best=d;cen=c;} }
  float junta = mix(.85, .32, vPei) * (1.-vEsp);
  vec3 p = vB + (vB - cen/DM) * vH * vH * junta;
  float rz = 3.5 + 2. * h1(cen); p += .011 * vec3(sin(vH*rz+cen.x*7.), cos(vH*rz+cen.y*5.), sin(vH*rz+cen.z*9.)) * (1.-vEsp);
  // hebras
  const mat3 G = mat3(.36,.48,-.8, -.8,.6,0., .48,.64,.6);
  vec3 q = G*p*uDens, ci = floor(q), f = fract(q) - .5; float r = h1(ci+7.);
  f += (h3(ci)-.5)*.4; vec3 no = G*normalize(vO); f -= no*dot(f,no)*.75;
  float d = length(f);
  float alto = .55 + .45*r; float gr = mix(.74, .62, vPei) * (1. - pow(vH/alto, 1.9));
  gr = mix(gr, .95 - vH*.55, vEsp);
  float b1 = 9.;
  if (vEsp > .01) { vec3 bq = vB*13., bi = floor(bq); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=bi+vec3(x,y,z); b1=min(b1,length(g+h3(g)-bq)*(.8+.5*h1(g+3.))); } }
  float domo = 1. - b1*b1*.95, esp = smoothstep(.05,.45,vEsp + (r-.5)*.25);
  float aa = max(fwidth(d), .02);
  float al = vH < .02 ? 1. : smoothstep(gr + aa, gr - aa, d) * step(vH, mix(alto, 1., vEsp));
  al = mix(al, smoothstep(-.03,.03, domo*min(1.,vEsp*1.4) - vH), step(.5,esp)); if (vH < .02) al = 1.;
  if (al < .08) discard;
  // luz
  vec3 Lk = normalize(vec3(-.55,.75,.62)), S = normalize(vS);
  float dl = dot(normalize(N + S*.35), Lk)*.5+.5; dl *= dl;
  float somb = mix(.62, 1., pow(vH, .7)) * mix(.40, 1., smoothstep(.05,.95,vAO));
  float mech = mix(1., .72, smoothstep(.05,.42,best)*(.35+.65*vH));
  vec3 col = mix(uRaiz, uPunta, smoothstep(.0,.62, vH*.72 + r*.12 + vAO*.18));
  col *= .92 + .16*r;
  float th = dot(S, normalize(Lk+V)); float sp = pow(max(1.-th*th,0.), 26.) * smoothstep(.25,.9,vH);
  vec3 c = col * (somb*mech*(dl*.98 + .27)) + col * uFondo * .20 * (1.-dl) * (.4+.6*vAO);
  c += uBrillo * sp * .17 * mix(.35,1.,vPei) * dl;
  float rim = pow(1.-max(dot(N,V),0.), 3.); c += mix(uFondo, uPunta, .55) * rim * .30 * vH;
  // espuma
  if (vEsp > .01) {
    float bor = clamp(vH / max(domo,.05), 0., 1.);
    vec3 e = mix(vec3(.80,.87,1.), vec3(1.), smoothstep(.1,.8,vH)) * (.66 + .40*dl) * mix(.80,1.,vAO);
    e = mix(e*.93, e, smoothstep(.2,.9,bor)); e += .10*smoothstep(.16,.05,b1);
    c = mix(c, e, step(.5,esp));
  }
  o = vec4(c, al);
}`;

export function crearPerro({ canvas, alPeinar, alTocar, alRendirse, reducido }) {
  const R = new THREE.WebGLRenderer({ canvas, context: canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' }) });
  R.setClearColor('#ffb1c4', 1); R.toneMapping = THREE.NoToneMapping;
  const movil = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  let dpr = Math.min(devicePixelRatio || 1, movil ? 1.6 : 1.75), capas = movil ? 22 : 36;
  const E = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 60); cam.position.set(0, 0, 11);
  const g = new THREE.Group(); E.add(g);

  // --- entorno chico para reflejos de ojos, nariz y chapita
  { const s = new THREE.Scene(); s.background = new THREE.Color('#ffc2cf');
    const p = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    p('#ffffff', 9, -4, 5, 4, 3, 3); p('#ffffff', 3, 5, 2, 4, 1.2, 4); p('#1a4ea1', .8, 0, -6, 0, 12, 12);
    const pm = new THREE.PMREMGenerator(R); E.environment = pm.fromScene(s, .03).texture; pm.dispose(); }
  E.add(new THREE.HemisphereLight('#fff', '#ff9db5', 1.1)); const luz = new THREE.DirectionalLight('#fff', 2.2); luz.position.set(-4, 6, 6); E.add(luz);

  // --- malla
  const n = M.n, pq = b64(M.p, Uint16Array), P = new Float32Array(n * 3), N = new Float32Array(n * 3), nq = b64(M.nn, Int8Array), D = b64(M.a, Uint8Array);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { P[i*3+k] = M.lo[k] + pq[i*3+k] / 65535 * (M.hi[k] - M.lo[k]); N[i*3+k] = nq[i*4+k] / 127; }
  const idx = new THREE.BufferAttribute(b64(M.i, Uint16Array), 1);
  const base = new THREE.BufferGeometry(); base.setAttribute('position', new THREE.BufferAttribute(P, 3)); base.setIndex(idx); base.computeBoundingSphere();
  const toque = new THREE.Mesh(base, new THREE.MeshBasicMaterial()); toque.visible = false; g.add(toque);
  const geo = new THREE.InstancedBufferGeometry(); geo.setIndex(idx); geo.setAttribute('position', base.attributes.position); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('aData', new THREE.BufferAttribute(D, 4, true));
  const pei = new Float32Array(n * 3), est = new Float32Array(n * 3); for (let i = 0; i < n; i++) est[i*3] = 1;
  const aP = new THREE.BufferAttribute(pei, 3).setUsage(THREE.DynamicDrawUsage), aE = new THREE.BufferAttribute(est, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aPeine', aP); geo.setAttribute('aEstado', aE); geo.instanceCount = capas;
  const col = c => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); // el shader trabaja directo en sRGB
  const U = { uCapas: { value: capas }, uT: { value: 0 }, uViento: { value: 0 }, uOreja: { value: 0 }, uErizo: { value: 0 }, uGrav: { value: new THREE.Vector3(0, -1, 0) }, uInercia: { value: new THREE.Vector3() }, uSopla: { value: new THREE.Vector3(9, 9, 9) },
    uRaiz: { value: col(PELAJES.canela.raiz) }, uPunta: { value: col(PELAJES.canela.punta) }, uBrillo: { value: col(PELAJES.canela.brillo) }, uFondo: { value: col('#ffb1c4') }, uDens: { value: movil ? 25 : 30 } };
  const pelo = new THREE.Mesh(geo, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: U, alphaToCoverage: true }));
  pelo.frustumCulled = false; g.add(pelo);

  // --- cara
  const mat = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .35, envMap: E.environment, envMapIntensity: .8, ...o });
  const esf = new THREE.SphereGeometry(1, 40, 28), pon = (geo, m, p, s, pa = g) => { const x = new THREE.Mesh(geo, m); x.position.set(...p); if (s) x.scale.set(...s); pa.add(x); return x; };
  const ojos = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * .37, .1, .84); g.add(o);
    const bola = pon(esf, mat('#1c0f0b', { roughness: .06, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: .28 }), [0, 0, 0], [.158, .168, .13], o);
    pon(esf, new THREE.MeshBasicMaterial({ color: '#fff' }), [-.05, .065, .115], [.034, .038, .02], o); pon(esf, new THREE.MeshBasicMaterial({ color: '#fff' }), [.05, -.05, .115], [.015, .015, .01], o);
    const arco = new THREE.Mesh(new THREE.TorusGeometry(.155, .033, 12, 32, Math.PI * .86), mat('#1b2036', { roughness: .5 })); arco.position.set(s * .37, .02, 1.0); arco.rotation.z = Math.PI * .07; arco.scale.setScalar(.001); g.add(arco);
    return { o, bola, arco }; });
  const nariz = pon(esf, mat('#191c2b', { roughness: .3, clearcoat: .7, clearcoatRoughness: .3, envMapIntensity: .45 }), [0, -.17, 1.42], [.2, .14, .13]);
  [-1, 1].forEach(s => pon(esf, mat('#05060b', { roughness: .9 }), [s * .085, -.205, 1.515], [.035, .024, .03]));
  pon(esf, mat('#471623', { roughness: .8 }), [0, -.6, 1.17], [.21, .1, .12]);
  const leng = new THREE.Group(); leng.position.set(0, -.6, 1.22); g.add(leng);
  pon(esf, mat('#f2718f', { roughness: .32, clearcoat: .5 }), [0, -.13, .05], [.165, .205, .055], leng); pon(new THREE.CapsuleGeometry(.009, .15, 4, 8), mat('#c94466', { roughness: .6 }), [0, -.08, .105], null, leng);

  // --- collar y chapita con el nombre
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.9, .085, 16, 80), mat('#1a4ea1', { roughness: .45, clearcoat: .4 })); collar.rotation.x = Math.PI / 2 - .12; collar.scale.set(1, .97, 1.25); collar.position.set(0, -1.2, -.26); g.add(collar);
  const chapa = new THREE.Group(); chapa.position.set(0, -1.27, .90); g.add(chapa);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(.07, .016, 10, 28), mat('#f4f6fa', { metalness: 1, roughness: .2 })); aro.position.y = -.05; aro.rotation.y = .5; chapa.add(aro);
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const borde = new THREE.Mesh(new THREE.CylinderGeometry(.29, .29, .05, 56), mat('#c4d422', { roughness: .4, envMapIntensity: .4 })); borde.rotation.x = Math.PI / 2; borde.position.set(0, -.39, .02); chapa.add(borde);
  const cara = new THREE.Mesh(new THREE.CircleGeometry(.283, 56), new THREE.MeshBasicMaterial({ map: tex })); cara.position.set(0, -.39, .047); chapa.add(cara);
  function ponerNombre(t) { const c = cv.getContext('2d'); c.fillStyle = '#e3f04a'; c.fillRect(0, 0, 512, 512); c.strokeStyle = '#1a4ea1'; c.lineWidth = 12; c.beginPath(); c.arc(256, 256, 226, 0, 7); c.stroke();
    c.fillStyle = '#1a4ea1'; c.textAlign = 'center'; c.textBaseline = 'middle'; t = (t || 'Toto').slice(0, 12); let f = 150; do { c.font = `800 ${f}px "Unbounded Variable", sans-serif`; f -= 6; } while (c.measureText(t).width > 380 && f > 30); c.fillText(t, 256, 264); tex.needsUpdate = true; }
  ponerNombre();

  // --- burbujas y recortes
  const NB = 46, burb = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: `varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); n=normalize(normalMatrix*mat3(instanceMatrix)*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`,
    fragmentShader: `varying vec3 n,v; void main(){ float f=1.-abs(dot(normalize(n),normalize(v))); vec3 i=.6+.4*cos(6.28*(f*1.3+vec3(0.,.33,.67))); float s=smoothstep(.93,.98,dot(normalize(n),normalize(vec3(-.5,.6,.65)))); gl_FragColor=vec4(mix(vec3(1.),i,.55)+s, .10+pow(f,2.2)*.75+s); }` }), NB); burb.frustumCulled = false; E.add(burb);
  const NR = 150, reco = new THREE.InstancedMesh(new THREE.TorusGeometry(.05, .011, 5, 9, 2.4), new THREE.MeshStandardMaterial({ color: PELAJES.canela.punta, roughness: .9 }), NR); reco.frustumCulled = false; E.add(reco);
  const part = k => Array.from({ length: k }, () => ({ v: 0, p: new THREE.Vector3(), d: new THREE.Vector3(), r: new THREE.Euler(), s: 0 })), PB = part(NB), PR = part(NR); let ib = 0, ir = 0;
  const mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), sv = new THREE.Vector3();

  // --- estado
  let W = 1, H = 1, enc = { x: .5, y: .5, e: 1 }, util = 'cepillo', feliz = 0, felizM = 0, creciendo = false, erizo = 0, visible = true, vivo = true, abajo = false, listo = false;
  const raton = new THREE.Vector2(), obj = { x: 0, y: 0 }, rot = { x: 0, y: 0, vx: 0, vy: 0 }, ray = new THREE.Raycaster(); let prev = null, golpe = null, hay = false, vel = 0, parpa = 2.5, orej = 0, orejV = 0;
  function medir() { W = canvas.clientWidth; H = canvas.clientHeight; R.setPixelRatio(dpr); R.setSize(W, H, false); 
    enc = W > 900 ? { x: .715, y: .478, e: Math.min(1.04, W / H / 1.45) } : { x: .5, y: .455, e: Math.min(.92, W / H * 1.22) };
    const mundo = 2 * 11 * Math.tan(13 * Math.PI / 180); cam.aspect = W / H; cam.setViewOffset(W, H, (.5 - enc.x) * W, 0, W, H); cam.updateProjectionMatrix(); g.scale.setScalar(enc.e); g.position.set(0, (.5 - enc.y) * mundo + .30 * enc.e, 0); }
  function apuntar(cx, cy) { const b = canvas.getBoundingClientRect(); raton.set((cx - b.left) / b.width * 2 - 1, -(cy - b.top) / b.height * 2 + 1); obj.y = THREE.MathUtils.clamp(raton.x - (enc.x * 2 - 1), -1, 1) * .34; obj.x = THREE.MathUtils.clamp(-raton.y, -1, 1) * .16; }
  function tocar() { ray.setFromCamera(raton, cam); toque.visible = true; const r = ray.intersectObject(toque, false)[0]; toque.visible = false; return r ? { l: g.worldToLocal(r.point.clone()), m: r.point, nr: r.face.normal.clone() } : null; }
  const RAD = { cepillo: .44, espuma: .42, secador: .8, tijera: .34 };
  function aplicar(a, b, dt) { const r = RAD[util], r2 = r * r, dx = b.l.x - a.l.x, dy = b.l.y - a.l.y, dz = b.l.z - a.l.z, m = Math.hypot(dx, dy, dz) || 1e-6, f = Math.min(1, m / .035); vel = Math.min(1, m / Math.max(dt, .008) / 5);
    let corto = 0;
    for (let i = 0; i < n; i++) { const j = i * 3, x = P[j] - b.l.x, y = P[j+1] - b.l.y, z = P[j+2] - b.l.z, d2 = x*x + y*y + z*z; if (d2 > r2) continue; const w = (1 - d2 / r2);
      if (util === 'cepillo') { const k = Math.min(1, w * f * .55); pei[j] += (dx / m * .85 - pei[j]) * k; pei[j+1] += (dy / m * .85 - pei[j+1]) * k; pei[j+2] += (dz / m * .85 - pei[j+2]) * k; est[j+2] = Math.min(1, est[j+2] + w * f * .5); }
      else if (util === 'espuma') { est[j+1] = Math.min(1, est[j+1] + w * dt * 5); est[j+2] *= 1 - w * dt * 2; }
      else if (util === 'secador') { const k = Math.min(1, w * dt * 5), l = Math.hypot(x, y, z) + .05; est[j+1] = Math.max(0, est[j+1] - w * dt * 3.2); pei[j] += (x / l * .75 - pei[j]) * k; pei[j+1] += (y / l * .75 - pei[j+1]) * k; pei[j+2] += (z / l * .75 - pei[j+2]) * k; est[j+2] = Math.min(1, est[j+2] + w * dt * .8); }
      else if (util === 'tijera') { const q = est[j], t = Math.max(.42, q - w * f * .16); if (t < q - .01) corto++; est[j] = t; } }
    aP.needsUpdate = aE.needsUpdate = true;
    if (util === 'tijera' && corto > 6) for (let k = 0; k < 4; k++) { const p = PR[ir++ % NR]; p.v = 1; p.p.copy(b.m).add(sv.set((Math.random()-.5)*.4, (Math.random()-.5)*.3, .3)); p.d.set((Math.random()-.5)*1.4, Math.random()*1.2, Math.random()*1.2); p.r.set(Math.random()*6, Math.random()*6, 0); p.s = .7 + Math.random(); }
    if (util === 'espuma' && Math.random() < dt * 16) { const p = PB[ib++ % NB]; p.v = 1; p.p.copy(b.m).add(sv.set((Math.random()-.5)*.5, .1, .35)); p.d.set((Math.random()-.5)*.5, .5 + Math.random()*.6, .2); p.s = .04 + Math.random() ** 2 * .15; }
    if (util === 'cepillo') contar(); }
  const frente = []; for (let i = 0; i < n; i++) if (N[i*3+2] > .05 && D[i*4] > 60 && P[i*3+1] > -1.0) frente.push(i * 3 + 2);
  let ult = 0; function contar() { let s = 0; for (const j of frente) s += est[j] > .4 ? 1 : est[j]; const v = Math.min(1, s / frente.length / .82); if (Math.abs(v - ult) > .004 || (v >= 1 && ult < 1)) { ult = v; alPeinar?.(v); } if (v >= 1 && !feliz) feliz = 1; }

  function paso(dt) { U.uT.value += dt; const t = U.uT.value;
    const golpeN = hay ? tocar() : null; if (golpeN && !listo) { listo = true; alTocar?.(); }
    const act = golpeN && (abajo || util === 'secador' || (util === 'cepillo' && !movil)); 
    if (act) { if (prev) { const d = prev.l.distanceTo(golpeN.l), k = Math.min(6, Math.ceil(d / .16)); for (let i = 1; i <= k; i++) { const f0 = (i-1)/k, f1 = i/k; aplicar({ l: prev.l.clone().lerp(golpeN.l, f0) }, { l: prev.l.clone().lerp(golpeN.l, f1), m: golpeN.m }, dt / k); } if (!k) aplicar(prev, golpeN, dt); } } else vel = 0;
    prev = act ? golpeN : null; golpe = golpeN;
    const vi = golpeN && util === 'secador' ? 1 : 0; U.uViento.value += (vi - U.uViento.value) * Math.min(1, dt * 9); if (golpeN) U.uSopla.value.copy(golpeN.l);
    if (creciendo) { let q = 0; for (let i = 0; i < n; i++) { const j = i*3; est[j] += (1 - est[j]) * dt * 3; est[j+1] *= 1 - dt * 4; est[j+2] *= 1 - dt * 3; pei[j] *= 1 - dt*3; pei[j+1] *= 1 - dt*3; pei[j+2] *= 1 - dt*3; q = Math.max(q, 1 - est[j], est[j+2]); } aP.needsUpdate = aE.needsUpdate = true; if (q < .02) creciendo = false; }
    erizo *= 1 - Math.min(1, dt * 3); U.uErizo.value = erizo;
    // cabeza: resorte sin rebote hacia el puntero
    const mz = act ? .55 : 1, tx = obj.x * mz + (reducido ? 0 : Math.sin(t * .8) * .012), ty = obj.y * mz + (reducido ? 0 : Math.sin(t * .5) * .02); const ox = rot.x, oy = rot.y; rot.x += (tx - rot.x) * Math.min(1, dt * 4); rot.y += (ty - rot.y) * Math.min(1, dt * 4);
    const wx = (rot.x - ox) / dt, wy = (rot.y - oy) / dt; g.rotation.set(rot.x, rot.y, -rot.y * .12 + (feliz ? Math.sin(t * 2.2) * .02 : 0));
    U.uInercia.value.lerp(sv.set(-wy * .5, wx * .4, 0), Math.min(1, dt * 7)); const fz = (-orej * 60) + wy * 7 + U.uViento.value * Math.sin(t * 19) * 5; orejV += (fz - orejV * 7) * dt; orej += orejV * dt; U.uOreja.value = THREE.MathUtils.clamp(orej, -.4, .4); chapa.rotation.z = -orej * 1.4; chapa.rotation.x = -.08;
    qt.copy(g.quaternion).invert(); U.uGrav.value.set(0, -1, 0).applyQuaternion(qt);
    // ojos: parpadeo y, si quedó peinado, la sonrisa del logo
    felizM += (feliz - felizM) * Math.min(1, dt * 6); parpa -= dt; let ab = 1; if (parpa < .16) ab = Math.abs(parpa - .08) / .08; if (parpa < 0) parpa = 2.2 + Math.random() * 3.5;
    ab = Math.max(.06, ab * (1 - felizM)); ojos.forEach(({ o, arco }) => { o.scale.y = ab; o.visible = felizM < .9; arco.scale.setScalar(Math.max(.001, felizM)); });
    leng.scale.set(1, 0.8 + .3 * felizM + (reducido ? 0 : Math.sin(t * (feliz ? 9 : 3)) * .03), 1); leng.rotation.x = -.12;
    PB.forEach((p, i) => { if (p.v > 0) { p.v -= dt * .28; p.d.x += Math.sin(t * 2 + i) * dt * .3; p.p.addScaledVector(p.d, dt); } const s = p.v > 0 ? p.s * Math.min(1, (1 - p.v) * 12) * (p.v < .04 ? 0 : 1) : 0; burb.setMatrixAt(i, mt.compose(p.p, qt.identity(), sv.setScalar(s))); }); burb.instanceMatrix.needsUpdate = true;
    PR.forEach((p, i) => { if (p.v > 0) { p.v -= dt * .4; p.d.y -= dt * 4.5; p.d.multiplyScalar(1 - dt * .9); p.p.addScaledVector(p.d, dt); p.r.x += dt * 3; p.r.y += dt * 2; } reco.setMatrixAt(i, mt.compose(p.p, qt.setFromEuler(p.r), sv.setScalar(p.v > 0 ? p.s : 0))); }); reco.instanceMatrix.needsUpdate = true;
  }
  function pintar() { R.render(E, cam); }
  // --- bucle con ajuste automático de calidad
  let ant = 0, cuenta = 0, suma = 0, cuadro = 0; function ciclo(ts) { if (!vivo) return; cuadro = requestAnimationFrame(ciclo); if (!visible) { ant = 0; return; } const dt = Math.min(.04, (ts - (ant || ts - 16)) / 1000), real = ts - ant; paso(Math.max(.004, dt)); pintar();
    if (ant) { cuenta++; suma += real; const tanda = suma > 1200 ? 6 : 45; if (cuenta >= tanda) { const m = suma / cuenta; cuenta = suma = 0;
      if (m > 90 && capas <= 14) { vivo = false; alRendirse?.(); return; } // equipo sin placa gráfica: queda la foto fija
      if (m > 23 && (capas > 14 || dpr > 1)) { const k = m > 60 ? .5 : .74; capas = Math.max(14, Math.round(capas * k)); dpr = Math.max(1, dpr * (m > 60 ? .7 : .85)); geo.instanceCount = capas; U.uCapas.value = capas; medir(); } } } ant = ts; }
  medir();
  return {
    iniciar() { cuadro = requestAnimationFrame(ciclo); }, detener() { cancelAnimationFrame(cuadro); }, paso, pintar, medir, ponerNombre,
    ver(v) { visible = v; }, herramienta(u) { util = u; prev = null; }, puntero(x, y) { hay = true; apuntar(x, y); }, fuera() { hay = false; prev = null; obj.x = obj.y = 0; }, apretar(v) { abajo = v; prev = null; },
    toca(x, y) { apuntar(x, y); return !!tocar(); }, estado: () => ({ sobre: !!golpe, vel, util }), 
    pelaje(k) { const c = PELAJES[k]; U.uRaiz.value.copy(col(c.raiz)); U.uPunta.value.copy(col(c.punta)); U.uBrillo.value.copy(col(c.brillo)); reco.material.color.set(c.punta); },
    deNuevo() { creciendo = true; feliz = 0; ult = 0; alPeinar?.(0); }, festejar() { feliz = 1; }, info: () => ({ capas, dpr, tri: R.info.render.triangles }),
    peinarTodo() { for (let i = 0; i < n; i++) { const j = i*3, s = Math.sign(P[j]) || 1, ar = P[j+1] > .3; pei[j] = s * (ar ? .5 : .25); pei[j+1] = ar ? .25 : -.7; pei[j+2] = ar ? .2 : .1; est[j+2] = 1; } aP.needsUpdate = aE.needsUpdate = true; }, _est: est, _P: P, _sucio() { aE.needsUpdate = aP.needsUpdate = true; }
  };
}
