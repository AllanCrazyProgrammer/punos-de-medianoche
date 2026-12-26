// Arena: panorama trazado por rayos, luz ambiental tomada del mismo lugar, ring con cuerdas, publico y atmosfera
import * as THREE from 'three';
import { loadTex, U } from './look.js';
import { cuadra } from './caballo.js';
const g_ = a => a.scene;
export const ARENAS = {
  momia: { nombre: 'La cripta de arena', key: '#ffd9a0', ki: 78, r1: '#ff9a4a', r1i: 3.0, r2: '#2fd9b0', r2i: 1.5, fill: '#ffb070', fi: .45, env: 1.15, gain: 1.05, rope: ['#c9932f', '#1d4f8c', '#c9932f'], post: '#b8862e', pm: 1, eyes: '#ffb648', dust: ['#e8b56a', 0], fog: '#7a5330', cap: '#ffae4a', exp: 1.04 },
  galvano: { nombre: 'El taller galvánico', key: '#e4eeff', ki: 74, r1: '#58a8ff', r1i: 3.6, r2: '#4dffb8', r2i: 1.5, fill: '#8fb8ff', fi: .45, env: 1.2, gain: 1.05, rope: ['#8c98a5', '#b8632a', '#8c98a5'], post: '#5a6068', pm: 1, eyes: '#8fd0ff', dust: ['#bcdcff', 0], fog: '#2f4664', cap: '#7cc8ff', exp: 1.04 },
  farol: { nombre: 'El pecio hundido', key: '#b5f0ea', ki: 66, r1: '#25d0d8', r1i: 3.2, r2: '#ffb45a', r2i: 1.5, fill: '#4fb8c0', fi: .60, env: 1.5, gain: 1.15, rope: ['#8d7a4c', '#8d7a4c', '#8d7a4c'], post: '#5a4a34', pm: 0, eyes: '#5dffe0', dust: ['#c8fff4', 1], fog: '#0f5560', cap: '#ffc25a', exp: 1.08 },
  vesperia: { nombre: 'La capilla carmesí', key: '#ffe3cc', ki: 72, r1: '#ff3a4a', r1i: 3.6, r2: '#ffb060', r2i: 1.9, fill: '#ff8a7a', fi: .40, env: 1.35, gain: 1.05, rope: ['#7a1024', '#b98a3c', '#7a1024'], post: '#b08436', pm: 1, eyes: '#ff4a4a', dust: ['#ffb070', 2], fog: '#4a1a2c', cap: '#ffb35a', exp: 1.05 },
  umbra: { nombre: 'El teatro del último acto', key: '#eee2ff', ki: 74, r1: '#9a5cff', r1i: 3.8, r2: '#ffb870', r2i: 1.7, fill: '#a890ff', fi: .42, env: 1.35, gain: 1.05, rope: ['#5a3a9a', '#c0a060', '#5a3a9a'], post: '#a8833c', pm: 1, eyes: '#c79aff', dust: ['#d8c8ff', 0], fog: '#33245a', cap: '#c79aff', exp: 1.05 },
  lobo: { nombre: 'El claro de la luna rota', key: '#dfe9ff', ki: 74, r1: '#7fb0ff', r1i: 3.6, r2: '#ff9448', r2i: 2.0, fill: '#8fa8d8', fi: .50, env: 1.4, gain: 1.08, rope: ['#c9c4b8', '#8c1f22', '#c9c4b8'], post: '#4a3c30', pm: 0, eyes: '#ffcf5a', dust: ['#cfe0ff', 3], fog: '#40587a', cap: '#ff9a48', exp: 1.05 },
  tizon: { nombre: 'El camposanto del puente viejo', key: '#ffe0bc', ki: 76, r1: '#52c4b6', r1i: 3.0, r2: '#ff8a34', r2i: 3.2, fill: '#86b4ac', fi: .55, env: 1.45, gain: 1.06, rope: ['#7a5632', '#a8501c', '#7a5632'], post: '#4a3524', pm: 0, eyes: '#ff9a3a', dust: ['#ff9a4a', 2], fog: '#2f5450', cap: '#ff9a3c', exp: 1.05, ln: 'lona_tizon_n', caballo: 1 }
};
const R = Math.PI / 180, TC = new THREE.Color();
// Sombras de contacto sobre la lona. Con luz de frente o sombras de baja
// resolución se pierde la referencia del suelo bajo una espalda horizontal.
const apoyos = [
  ['pelvis', .47], ['spine1', .49], ['spine3', .52], ['head', .37],
  ['handL', .32], ['handR', .32], ['calfL', .34], ['calfR', .34],
  ['footL', .30], ['footR', .30]
];
function sombraLona() {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2));
  g.setAttribute('huella', new THREE.InstancedBufferAttribute(new Float32Array(4 * apoyos.length), 4));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 huella; varying vec2 d; varying float fuerza;
      void main() {
        d = position.xy; fuerza = huella.w;
        vec3 p = vec3(huella.x + d.x * huella.z, .003, huella.y - d.y * huella.z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `varying vec2 d; varying float fuerza;
      void main() {
        float s = max(0., 1. - dot(d,d));
        gl_FragColor = vec4(0.002, 0.001, 0.003, s*s*s*fuerza);
      }`
  });
  const sombra = new THREE.Mesh(g, m);
  sombra.visible = sombra.frustumCulled = false;
  sombra.renderOrder = -1;
  return sombra;
}
export class Arena {
  constructor(pipe) { this.red = 1; this.fk = 0; this.fT = 0; this.ray = 0; this.fu = null; this.pipe = pipe; this.g = new THREE.Group(); this.scene = new THREE.Scene(); this.scene.add(this.g); this.t = 0; this.shake = 0; this.dark = 0; this.pm = new THREE.PMREMGenerator(pipe.r); this.build(); }
  build() {
    const S = this.scene, g = this.g;
    // cupula parcial centrada en la camara del render
    const nx = 56, ny = 28, P = [], UV = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const lo = (-70 + 140 * i / nx) * R, la = (-30 + 72 * j / ny) * R, r = 26; P.push(r * Math.cos(la) * Math.sin(lo), r * Math.sin(la), -r * Math.cos(la) * Math.cos(lo)); UV.push(i / nx, j / ny); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; I.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); dg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); dg.setIndex(I);
    this.dm = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, gain: { value: 1 }, dark: { value: 0 }, fog: { value: new THREE.Color() }, time: { value: 0 }, fk: { value: 0 }, fc: { value: new THREE.Color() }, fg: { value: 1 }, ff: { value: 0 }, llam: { value: 0 }, ray: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', depthWrite: false,
      fragmentShader: `uniform sampler2D t;uniform float gain,dark,time,fk,fg,ff,llam,ray;uniform vec3 fog,fc;varying vec2 v;float h(float n){return fract(sin(n)*43758.5);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 c=texture2D(t,v).rgb;c=pow(c,vec3(2.2));float l=max(c.r,max(c.g,c.b));float fl=.92+.08*sin(time*9.+v.x*40.)*sin(time*13.7+v.y*31.);c*=gain*(1.+smoothstep(.62,1.,l)*1.25*fl);float e=smoothstep(0.,.10,v.x)*smoothstep(1.,.90,v.x)*smoothstep(1.,.86,v.y);if(fk>0.){float L=dot(c,vec3(.32,.52,.16)),q=1.+ff*(.5*sin(time*7.3+v.x*9.)*sin(time*11.1)+.35*sin(time*17.+v.y*23.));c=mix(c,(fc*L*1.55+c*fc*.45)*fg*q,fk);
        if(llam>0.){float y=v.y-.30,ta=time*1.9,w0=n2(vec2(v.x*34.,v.y*13.-ta*.9)),x=v.x*88.+(w0-.5)*(3.+22.*max(y,0.)),n=n2(vec2(x,v.y*24.-ta*2.1))*.55+n2(vec2(x*2.3+7.,v.y*52.-ta*4.2))*.30+n2(vec2(x*5.1,v.y*110.-ta*7.))*.15,al=.10+.20*n2(vec2(v.x*15.+3.,time*.45)),f=clamp(1.-y/al,0.,1.)*step(-.06,y),e=smoothstep(.30,.86,n+f*.55-.18)*smoothstep(0.,.16,f);
          c+=(vec3(1.05,.20,.018)*e+vec3(1.25,.62,.12)*pow(e,4.)*f*f+vec3(.10,.022,.0)*smoothstep(.45,.0,y))*llam*fk;}}
      c=mix(fog*.10,c,e);c*=1.+ray*vec3(2.0,2.3,2.8);gl_FragColor=vec4(c*(1.-dark*.93),1.);}` });
    this.dome = new THREE.Mesh(dg, this.dm); this.dome.position.set(0, 1.9, 2.4); this.dome.renderOrder = -10; this.dome.frustumCulled = false; g.add(this.dome);
    // luces
    const k = this.key = new THREE.SpotLight('#fff', 70, 16, .74, .75, 2); k.position.set(.5, 5.6, 1.7); k.target.position.set(0, .9, -.45); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -.0006; k.shadow.normalBias = .025; k.shadow.camera.near = 1.5; k.shadow.camera.far = 9; k.shadow.radius = 4; g.add(k, k.target);
    this.r1 = new THREE.DirectionalLight('#fff', 3); this.r1.position.set(-3.2, 2.7, -3.4); this.r2 = new THREE.DirectionalLight('#fff', 1.5); this.r2.position.set(3.4, 1.9, -2.8); this.fill = new THREE.DirectionalLight('#fff', .5); this.fill.position.set(.6, 1.6, 5); g.add(this.r1, this.r2, this.fill);
    this.pt = new THREE.PointLight('#fff', 0, 6, 2); g.add(this.pt); this.ptE = 0;
    // lona
    this.sombraLona = sombraLona(); this.pApoyo = new THREE.Vector3(); g.add(this.sombraLona);
    this.mat = new THREE.MeshStandardMaterial({ roughness: .82, metalness: 0, envMapIntensity: .6 }); const m = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 6.3), this.mat); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; g.add(m); this.floor = m;
    const ap = new THREE.Mesh(new THREE.BoxGeometry(6.6, .9, 6.6), new THREE.MeshStandardMaterial({ color: '#0c0a0c', roughness: .9 })); ap.position.y = -.462; g.add(ap); this.apron = ap;
    const bd = new THREE.MeshStandardMaterial({ color: '#241a16', roughness: .7 }); this.edge = bd; for (const [x, z, w, d] of [[0, -3.2, 6.6, .16], [0, 3.2, 6.6, .16], [-3.2, 0, .16, 6.6], [3.2, 0, .16, 6.6]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(w, .06, d), bd); e.position.set(x, .01, z); e.receiveShadow = true; g.add(e); }
    // postes y cuerdas
    this.pmat = new THREE.MeshStandardMaterial({ roughness: .38, metalness: .9, envMapIntensity: 1.2 }); this.pad = new THREE.MeshStandardMaterial({ roughness: .55, envMapIntensity: .7 }); this.cap = new THREE.MeshBasicMaterial({ color: '#fff' });
    const prof = [[.10, 0], [.10, .06], [.062, .10], [.055, 1.36], [.085, 1.40], [.095, 1.46], [.05, 1.52], [.075, 1.58], [.075, 1.60]].map(p => new THREE.Vector2(...p)), pg = new THREE.LatheGeometry(prof, 18);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const p = new THREE.Mesh(pg, this.pmat); p.position.set(x * 3.05, 0, z * 3.05); p.castShadow = false; g.add(p); const b = new THREE.Mesh(new THREE.SphereGeometry(.075, 14, 10), this.cap); b.position.set(x * 3.05, 1.67, z * 3.05); g.add(b); for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(new THREE.CapsuleGeometry(.075, .16, 4, 10), this.pad); q.position.set(x * 2.93, .52 + i * .36, z * 2.93); g.add(q); } }
    this.ropes = []; this.ropeM = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ roughness: .5, envMapIntensity: .8 }));
    for (let i = 0; i < 3; i++) for (const [a, b] of [[[-1, -1], [1, -1]], [[-1, -1], [-1, 1]], [[1, -1], [1, 1]]]) {
      const y = .52 + i * .36, A = new THREE.Vector3(a[0] * 2.98, y, a[1] * 2.98), B = new THREE.Vector3(b[0] * 2.98, y, b[1] * 2.98), c = new THREE.QuadraticBezierCurve3(A, A.clone().lerp(B, .5).setY(y - .035), B); const t = new THREE.Mesh(new THREE.TubeGeometry(c, 20, .021, 7), this.ropeM[i]); g.add(t); this.ropes.push(t);
      const p = t.geometry.attributes.position;
      t.userData.cuerda = { base: p.array.slice(), ondas: [], impulso: 0, suelta: true };
    }
    // publico: ojos en la oscuridad
    const n = 150, ep = [], es = []; let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const a = (rnd() - .5) * 2.5, r = 5.4 + rnd() * 6.5; const x = Math.sin(a) * r, z = -Math.cos(a) * r; if (Math.abs(x) < 3.4 && z > -3.6) continue; const y = -.55 + rnd() * .75 + (r - 5) * .05, q = rnd(), w = .045 + rnd() * .035; ep.push(x - w, y, z, x + w, y, z); es.push(q, 1, q, 1); }
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3)); eg.setAttribute('s', new THREE.Float32BufferAttribute(es, 2)); this.eyeM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 }, c: { value: new THREE.Color() }, ex: { value: 0 }, sz: { value: 1 } }, vertexShader: 'attribute vec2 s;uniform float time,ex,sz;varying float a;void main(){vec3 p=position;p.y+=ex*.10*abs(sin(time*9.+s.x*40.));p.x+=.04*sin(time*.7+s.x*30.);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float b=fract(time*(.11+.10*s.x)+s.x*17.);a=smoothstep(0.,.02,b)*smoothstep(0.,.02,abs(b-.5)+.004)*(.55+.45*s.x);gl_PointSize=sz*(30.+18.*s.x)/-m.z*2.2;}', fragmentShader: 'uniform vec3 c;varying float a;void main(){vec2 q=(gl_PointCoord-.5)*vec2(1.,1.7);float d=length(q);float i=exp(-d*d*90.)+.25*exp(-d*d*16.);gl_FragColor=vec4(c*i*a*2.4,1.);}' });
    this.eyes = new THREE.Points(eg, this.eyeM); this.eyes.frustumCulled = false; g.add(this.eyes);
    // particulas de ambiente
    const N = 150, dp = new Float32Array(N * 3), ds = new Float32Array(N * 2); for (let i = 0; i < N; i++) { dp[i * 3] = (rnd() - .5) * 7; dp[i * 3 + 1] = rnd() * 3.6; dp[i * 3 + 2] = -3.6 + rnd() * 5.6; ds[i * 2] = rnd(); ds[i * 2 + 1] = rnd(); }
    const pgm = new THREE.BufferGeometry(); pgm.setAttribute('position', new THREE.BufferAttribute(dp, 3)); pgm.setAttribute('s', new THREE.BufferAttribute(ds, 2));
    this.dustM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 }, c: { value: new THREE.Color() }, k: { value: 0 }, sz: { value: 1 } }, vertexShader: `attribute vec2 s;uniform float time,k,sz;varying float a;varying float b;void main(){vec3 p=position;float t=time*(.06+.10*s.x);
      float up=k<.5?.25:(k<1.5?1.:(k<2.5?.9:-.55));p.y=mod(p.y+t*up*2.4,3.7);p.x+=sin(time*.35+s.y*30.)*.30;p.z+=cos(time*.28+s.x*24.)*.30;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;a=smoothstep(0.,.5,p.y)*smoothstep(3.7,2.8,p.y)*(.3+.7*s.x)*smoothstep(.5,1.4,-m.z);b=k;gl_PointSize=sz*(k<.5?7.:(k<1.5?13.:9.))*(.4+s.y)/-m.z*2.2;}`, fragmentShader: `uniform vec3 c;varying float a,b;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);float i=b>.5&&b<1.5?smoothstep(.5,.44,d)*smoothstep(.28,.46,d)*.7+exp(-dot(q+.16,q+.16)*160.):exp(-d*d*22.);gl_FragColor=vec4(c*i*a*(b>1.5&&b<2.5?1.6:.42),1.);}` });
    this.dust = new THREE.Points(pgm, this.dustM); this.dust.frustumCulled = false; g.add(this.dust);
    // haces de luz
    this.shaftM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color() }, time: { value: 0 }, k: { value: 1 } }, vertexShader: 'varying vec2 v;varying vec3 n,e;void main(){v=uv;vec4 m=modelViewMatrix*vec4(position,1.);e=normalize(-m.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 c;uniform float time,k;varying vec2 v;varying vec3 n,e;void main(){float f=pow(abs(dot(n,e)),2.2);float a=f*smoothstep(0.,.35,v.y)*smoothstep(1.,.75,v.y);a*=.75+.25*sin(v.x*25.+time*.4)*sin(v.x*41.-time*.27);gl_FragColor=vec4(c*a*k,1.);}' });
    for (const [x, z, r] of [[.35, -.5, 1.5], [-1.9, -2.6, .8], [2.0, -2.7, .8]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.16, r, 5.4, 40, 1, true), this.shaftM); c.position.set(x, 2.75, z); c.rotation.z = -x * .05; c.renderOrder = 5; g.add(c); }
    // niebla baja
    this.fogM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color() }, time: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 c;uniform float time;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 p=v*vec2(7.,2.)+vec2(time*.10,0.);float a=n(p)*.5+n(p*2.1+3.)*.3+n(p*4.3-time*.1)*.2;a=smoothstep(.28,.85,a)*smoothstep(0.,.25,v.y)*smoothstep(1.,.25,v.y)*smoothstep(0.,.12,v.x)*smoothstep(1.,.88,v.x);gl_FragColor=vec4(c,a*.55);}` });
    for (const [z, y, w, hh] of [[-3.75, .15, 13, 1.7], [-5.6, .4, 18, 2.4]]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), this.fogM); f.position.set(0, y, z); f.renderOrder = 2; g.add(f); }
  }
  async load(id, base = 'assets/', max = 0) {
    this.id = id; const c = this.c = ARENAS[id]; const [plate, env, lona, ln] = await Promise.all([loadTex(base + 'arena_' + id + '.webp', { max: max ? 1600 : 0 }), loadTex(base + 'env_' + id + '.webp', { srgb: true }), loadTex(base + 'lona_' + id + '.webp', { srgb: true }), loadTex(base + (c.ln || 'lona_n') + '.webp'), c.caballo ? cuadra.trae({ base, texMax: max }) : null]);
    if (this.id !== id) return; if (c.caballo) cuadra.c.enFondo(g_(this)); else if (cuadra.c) cuadra.c.g.visible = false; this.dm.uniforms.t.value = plate; this.dm.uniforms.gain.value = c.gain; this.dm.uniforms.fog.value.set(c.fog); env.mapping = THREE.EquirectangularReflectionMapping; this.scene.environment && this.scene.environment.dispose && this.envRT && this.envRT.dispose(); this.envRT = this.pm.fromEquirectangular(env); this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = c.env; this.scene.background = new THREE.Color(c.fog).multiplyScalar(.04);
    this.mat.map = lona; this.mat.normalMap = ln; this.mat.normalScale.set(.8, .8); this.mat.needsUpdate = true; this.key.color.set(c.key); this.r1.color.set(c.r1); this.r2.color.set(c.r2); this.fill.color.set(c.fill); this.ropeM.forEach((m, i) => { m.color.set(c.rope[i]); }); this.pmat.color.set(c.post); this.pmat.metalness = c.pm ? .95 : .1; this.pmat.roughness = c.pm ? .34 : .75; this.pad.color.set(c.rope[1]).multiplyScalar(.7); this.edge.color.set(c.rope[1]).multiplyScalar(.28); this.cap.color.set(c.cap).multiplyScalar(5);
    this.eyeM.uniforms.c.value.set(c.eyes); this.dustM.uniforms.c.value.set(c.dust[0]); this.dustM.uniforms.k.value = c.dust[1]; this.shaftM.uniforms.c.value.set(c.key).multiplyScalar(.085); this.fogM.uniforms.c.value.set(c.fog).multiplyScalar(.42); this.pipe.fx.exp = c.exp; const C = x => new THREE.Color(x); this.cb = { key: C(c.key), r1: C(c.r1), r2: C(c.r2), fill: C(c.fill), eyes: C(c.eyes), dust: C(c.dust[0]), fog: C(c.fog).multiplyScalar(.42), shaft: C(c.key).multiplyScalar(.085), dome: C(c.fog) }; this.furia(null, 1); this.apply();
  }
  // el lugar se contagia de la furia del rival: d = colores y ambiente (js/furia.js); null lo regresa a la calma
  furia(d, ya = 0) {
    if (d) { const C = (x, k = 1) => new THREE.Color(x).multiplyScalar(k); this.fu = { ...d, c: { key: C(d.key), r1: C(d.r1), r2: C(d.r2), fill: C(d.fill), eyes: C(d.ojos), dust: C(d.polvo[0]), fog: C(d.niebla, .55), shaft: C(d.key, .10), dome: C(d.niebla) } }; const u = this.dm.uniforms; u.fc.value.set(d.cupula[0]); u.fg.value = d.cupula[1]; u.ff.value = (d.parpadeo || 0) * this.red; u.llam.value = d.llamas || 0; }
    this.fT = d ? 1 : 0; if (ya) this.fk = this.fT; this.fsuc = 1;
  }
  rayo(k = 1) { this.ray = Math.max(this.ray, k * this.red); }
  tine() { // mezcla los colores del lugar con los de la furia
    const k = this.fk, f = this.fu, b = this.cb, m = k > .002 && f; if (!b || (!m && !this.fsuc)) return; const q = n => m ? TC.copy(b[n]).lerp(f.c[n], k) : TC.copy(b[n]);
    this.key.color.copy(q('key')); this.r1.color.copy(q('r1')); this.r2.color.copy(q('r2')); this.fill.color.copy(q('fill')); this.eyeM.uniforms.c.value.copy(q('eyes')); this.dustM.uniforms.c.value.copy(q('dust')); this.dustM.uniforms.k.value = m && k > .35 ? f.polvo[1] : this.c.dust[1]; this.shaftM.uniforms.c.value.copy(q('shaft')); this.fogM.uniforms.c.value.copy(q('fog')); this.dm.uniforms.fog.value.copy(q('dome')); this.dm.uniforms.fk.value = m ? k : 0; this.fsuc = m ? 1 : 0;
  }
  setShadow(n) { if (this.key.shadow.mapSize.x !== n) { this.key.shadow.mapSize.set(n, n); this.key.shadow.map && this.key.shadow.map.dispose(); this.key.shadow.map = null; } this.key.castShadow = n > 0; }
  apply() { const c = this.c, d = 1 - this.dark * .93, f = this.fu, k = f ? this.fk : 0, z = n => 1 + ((f && f[n] !== undefined ? f[n] : 1) - 1) * k, y = this.ray, fl = f && f.parpadeo ? 1 + f.parpadeo * this.red * k * (.5 * Math.sin(this.t * 7.3) * Math.sin(this.t * 11.1) + .3 * Math.sin(this.t * 17.3)) : 1; this.tine(); this.key.intensity = c.ki * d * z('ki') * (1 + y * .5); this.r1.intensity = c.r1i * (1 - this.dark * .80) * z('r1i') * fl + y * 7; this.r2.intensity = c.r2i * (1 - this.dark * .85) * z('r2i') * fl + y * 4; this.fill.intensity = c.fi * 1.7 * d * z('fi'); this.scene.environmentIntensity = c.env * (1 - this.dark * .92) * z('env'); this.dm.uniforms.ray.value = y; this.dm.uniforms.dark.value = this.dark; this.shaftM.uniforms.k.value = d; }
  light(p, col, e) { this.pt.position.copy(p); this.pt.color.set(col); this.ptE = e; }
  finImpacto() {
    this.ptE = this.pt.intensity = this.shake = 0;
    for (const r of this.ropes) r.userData.cuerda.impulso = 0;
    this.cuerdas();
  }
  golpeLona(p, peso) {
    this.shake = Math.max(this.shake, .72 * peso);
    // La vibración llega antes a la cuerda más cercana y pierde fuerza al subir.
    for (const r of this.ropes) {
      const d = r.userData.cuerda;
      d.ondas = Array.from({ length: 21 }, (_, i) => {
        const k = i * 8 * 3;
        return Math.hypot(d.base[k] - p.x, d.base[k + 1], d.base[k + 2] - p.z) / 19;
      });
      d.impulso = peso; d.inicio = this.t;
    }
  }
  cuerdas() {
    this.ropes.forEach((r, i) => {
      const d = r.userData.cuerda, t = this.t - d.inicio;
      if (t > 1.28) d.impulso = 0;
      if (!this.shake && !d.impulso && d.suelta) return;
      d.suelta = !this.shake && !d.impulso;
      const pos = r.geometry.attributes.position;
      const k = Math.sin(this.t * 38 + i) * this.shake * .018;
      // Los extremos quedan fijos en los postes. Cada sección del tubo
      // se mueve entera para conservar el grosor.
      for (let j = 1; j < 20; j++) {
        const u = t - d.ondas[j];
        const golpe = d.impulso && u > 0 ? .085 * d.impulso * Math.exp(-u * 4.9) * Math.sin(32 * u) / (1 + 3 * d.ondas[j]) : 0;
        const y = Math.sin(j * Math.PI / 20) * (k - golpe) * this.red;
        for (let b = j * 8; b < j * 8 + 8; b++) pos.setY(b, d.base[3 * b + 1] + y);
      }
      pos.needsUpdate = true;
    });
  }
  apoyo(a) {
    const sombra = this.sombraLona;
    sombra.visible = !!a && a.root.visible;
    if (!sombra.visible) return;
    const geo = sombra.geometry, huellas = geo.attributes.huella, k = a.rig.k * a.rig.s;
    let n = 0;
    for (const [nombre, r] of apoyos) {
      const p = a.world(nombre, this.pApoyo);
      const altura = Math.max(0, p.y / k - r * .43), fuerza = 1 - altura / .57;
      if (fuerza > 0) huellas.setXYZW(n++, p.x, p.z, (r + altura * .55) * k, .60 * fuerza * fuerza);
    }
    geo.instanceCount = n;
    huellas.needsUpdate = true;
  }
  update(dt, H, caido) {
    this.apoyo(caido);
    this.t += dt; const t = this.t; if (Math.abs(this.fT - this.fk) > .0005) this.fk += (this.fT - this.fk) * (1 - Math.exp(-dt * (this.fT ? 3.2 : 2.0))); else this.fk = this.fT; if (this.ray > .001) this.ray *= Math.exp(-dt * 7); else this.ray = 0; for (const m of [this.dm, this.eyeM, this.dustM, this.shaftM, this.fogM]) m.uniforms.time.value = t; this.eyeM.uniforms.ex.value += ((this.excite || 0) - this.eyeM.uniforms.ex.value) * Math.min(1, dt * 5); this.excite = Math.max(0, (this.excite || 0) - dt * .6); const s = H / 900; this.eyeM.uniforms.sz.value = s; this.dustM.uniforms.sz.value = s; this.ptE *= Math.exp(-dt * 8); this.pt.intensity = this.ptE; U.time.value = t;
    if (cuadra.c) cuadra.c.update(dt, 1 - this.dark * .5); if (this.c) this.apply(); this.shake = Math.max(0, this.shake - dt * 2.2); this.cuerdas();
  }
}
