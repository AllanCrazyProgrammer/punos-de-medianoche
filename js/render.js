// Canal de imagen: escena HDR con MSAA -> resplandor -> revelado (tono, color, grano, viñeta, efectos de poder)
import * as THREE from 'three';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
export class Pipe {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); const r = this.r;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = true; r.toneMapping = THREE.NoToneMapping;
    const gl = r.getContext(); this.hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); gl.getExtension('OES_texture_float_linear');
    this.q = { dpr: 1.5, msaa: 4, bloom: true, shadow: 1024 }; this.fx = { flash: new THREE.Color(0, 0, 0), dark: 0, sand: 0, water: 0, hurt: 0, chroma: 0, radial: 0, sat: 1, bars: 0, exp: 1, tint: new THREE.Color(1, 1, 1), fade: 0, slow: 0 };
    const sm = { type: this.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }; this.sm = sm;
    this.main = new THREE.WebGLRenderTarget(4, 4, { ...sm, depthBuffer: true, samples: 4 }); this.b = []; for (let i = 0; i < 4; i++) this.b.push(new THREE.WebGLRenderTarget(4, 4, sm)); this.u = []; for (let i = 0; i < 3; i++) this.u.push(new THREE.WebGLRenderTarget(4, 4, sm));
    this.mBright = mat('uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i%2==0?-1.:1.);vec3 s=min(texture2D(t,v+o*px).rgb,vec3(14.));float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(th,th*2.4,l)/(1.+l*.25);}gl_FragColor=vec4(c*.25,1.);}', { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: .85 } });
    this.mDown = mat('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=texture2D(t,v+px*vec2(1.,1.)).rgb*2.+texture2D(t,v+px*vec2(-1.,1.)).rgb*2.+texture2D(t,v+px*vec2(1.,-1.)).rgb*2.+texture2D(t,v+px*vec2(-1.,-1.)).rgb*2.;c+=texture2D(t,v+px*vec2(2.,0.)).rgb+texture2D(t,v+px*vec2(-2.,0.)).rgb+texture2D(t,v+px*vec2(0.,2.)).rgb+texture2D(t,v+px*vec2(0.,-2.)).rgb;gl_FragColor=vec4(c/16.,1.);}', { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.mUp = mat('uniform sampler2D t,l;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(t,v).rgb*2.;c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb;gl_FragColor=vec4(texture2D(l,v).rgb+c/6.*k,1.);}', { t: { value: null }, l: { value: null }, px: { value: new THREE.Vector2() }, k: { value: .85 } });
    const f = this.fx; this.uC = { t: { value: null }, bl: { value: null }, kb: { value: .55 }, time: { value: 0 }, asp: { value: 1 }, flash: { value: f.flash }, tint: { value: f.tint }, a: { value: new THREE.Vector4() }, b: { value: new THREE.Vector4() }, c: { value: new THREE.Vector4() }, d: { value: new THREE.Vector4() }, res: { value: new THREE.Vector2() } };
    this.mComp = mat(`uniform sampler2D t,bl;uniform float kb,time,asp;uniform vec3 flash,tint;uniform vec4 a,b,c,d;uniform vec2 res;
      // a: oscuridad, arena, agua, dolor | b: cromatica, radial, saturacion, bandas | c: exposicion, fundido, lento, -
      float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      vec3 aces(vec3 x){mat3 mi=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),mo=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=mi*(x/.6);x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(mo*x,0.,1.);}
      void main(){vec2 p=v,ct=v-vec2(.5,.56);
        if(a.z>0.){p+=a.z*.006*vec2(sin(v.y*26.+time*3.1),cos(v.x*21.+time*2.6));}
        if(a.y>0.){p.x+=a.y*.003*sin(v.y*60.+time*22.);}
        vec3 col;float ca=b.x*.012+dot(ct,ct)*.0022;
        if(b.y>.002){col=vec3(0.);for(int i=0;i<8;i++){float k=1.-b.y*.17*float(i)/8.;vec2 q=.5+vec2(0.,.06)+(p-vec2(.5,.56))*k;col+=vec3(texture2D(t,q+ct*ca).r,texture2D(t,q).g,texture2D(t,q-ct*ca).b);}col/=8.;}
        else col=vec3(texture2D(t,p+ct*ca).r,texture2D(t,p).g,texture2D(t,p-ct*ca).b);
        col+=texture2D(bl,p).rgb*kb;
        if(a.y>0.){float s=n2(vec2(v.x*7.*asp-time*9.,v.y*16.+sin(v.x*5.+time)*1.2))*.6+n2(vec2(v.x*18.*asp-time*21.,v.y*48.))*.4;float w=smoothstep(.42,1.05,s+a.y*.30)*a.y;col=mix(col,vec3(.52,.33,.16)*(.45+.6*s),w*.62);}
        if(a.z>0.){float cs=pow(abs(sin(v.x*18.*asp+sin(v.y*14.+time*1.4)*1.6+time)*sin(v.y*20.+sin(v.x*11.-time)*1.7)),6.);col=mix(col,col*vec3(.35,.92,1.15)+vec3(.0,.03,.05)+cs*vec3(.05,.16,.18),a.z);}
        col*=c.x*tint;col+=flash;
        float vg=smoothstep(1.05,.32,length(ct*vec2(min(asp,1.35),1.12)));col*=mix(.34,1.,vg);
        col=mix(col,col*vec3(1.25,.18,.14)+vec3(.10,.0,.0),clamp(a.w*(1.15-vg),0.,1.));
        col=aces(col);float l=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(l),col,b.z);col=mix(col,col*col*(3.-2.*col),.28);
        col=mix(col,col*vec3(.86,.96,1.12),(1.-smoothstep(0.,.5,l))*.35);
        col=pow(max(col,0.),vec3(1./2.2));
        col+=(h2(gl_FragCoord.xy+fract(time*13.)*91.)-.5)*.034*(1.-l*.6);
        col*=1.-c.y;col*=step(b.w*.115,v.y)*step(v.y,1.-b.w*.115);gl_FragColor=vec4(col,1.);}`, this.uC);
  }
  size(w, h) {
    const d = Math.min(window.devicePixelRatio || 1, this.q.dpr); this.W = Math.max(2, Math.round(w * d)); this.H = Math.max(2, Math.round(h * d)); this.r.setPixelRatio(1); this.r.setSize(this.W, this.H, false); this.r.domElement.style.width = w + 'px'; this.r.domElement.style.height = h + 'px';
    if (this.main.samples !== this.q.msaa) { this.main.dispose(); this.main = new THREE.WebGLRenderTarget(4, 4, { ...this.sm, depthBuffer: true, samples: this.q.msaa }); } this.main.setSize(this.W, this.H);
    let x = this.W / 4 | 0, y = this.H / 4 | 0; for (let i = 0; i < 4; i++) { this.b[i].setSize(Math.max(2, x), Math.max(2, y)); if (i < 3) this.u[i].setSize(Math.max(2, x), Math.max(2, y)); x = x / 2 | 0; y = y / 2 | 0; } this.uC.asp.value = w / h; this.uC.res.value.set(this.W, this.H);
  }
  // prepara shaders y texturas mientras se ve la carga, para que la pelea arranque sin tirones
  async calienta(scene, cam, roots) {
    const r = this.r, tx = new Set(), put = roots.filter(o => !o.parent), cede = () => new Promise(q => setTimeout(q, 0)); for (const o of roots) o.traverse(m => { const a = m.material; if (a) for (const t of [a.map, a.normalMap, a.aoMap, a.emissiveMap, a.userData.dan]) if (t && t.isTexture) tx.add(t); });
    let n = 0; for (const t of tx) { r.initTexture(t); if (++n % 3 === 0) await cede(); }
    for (const o of put) { o.visible = true; scene.add(o); } const old = r.getRenderTarget(); let ok = null; try { r.setRenderTarget(this.main); ok = r.compileAsync(scene, cam); } catch (e) { } r.setRenderTarget(old); for (const o of put) scene.remove(o);
    if (ok) await Promise.race([ok.catch(() => { }), new Promise(q => setTimeout(q, 5000))]);
  }
  pass(m, target) { quad.material = m; this.r.setRenderTarget(target); this.r.render(qs, qc); }
  render(scene, cam, time) {
    const r = this.r; if (this.q.corta) { r.shadowMap.autoUpdate = false; if (this.par = !this.par) r.shadowMap.needsUpdate = true; } else r.shadowMap.autoUpdate = true; // en mínimos la sombra se dibuja un cuadro sí y otro no
    r.setRenderTarget(this.main); r.render(scene, cam);
    if (this.q.bloom) {
      this.mBright.uniforms.t.value = this.main.texture; this.mBright.uniforms.px.value.set(1 / this.W, 1 / this.H); this.pass(this.mBright, this.b[0]);
      for (let i = 1; i < 4; i++) { this.mDown.uniforms.t.value = this.b[i - 1].texture; this.mDown.uniforms.px.value.set(1 / this.b[i - 1].width, 1 / this.b[i - 1].height); this.pass(this.mDown, this.b[i]); }
      let s = this.b[3]; for (let i = 2; i >= 0; i--) { this.mUp.uniforms.t.value = s.texture; this.mUp.uniforms.l.value = this.b[i].texture; this.mUp.uniforms.px.value.set(1 / s.width, 1 / s.height); this.pass(this.mUp, this.u[i]); s = this.u[i]; }
      this.uC.bl.value = this.u[0].texture; this.uC.kb.value = .60;
    } else { this.uC.bl.value = this.main.texture; this.uC.kb.value = 0; }
    const f = this.fx, u = this.uC; u.t.value = this.main.texture; u.time.value = time % 1000; u.a.value.set(f.dark, f.sand, f.water, f.hurt); u.b.value.set(f.chroma, f.radial, f.sat, f.bars); u.c.value.set(f.exp * (1 - f.dark * .72), f.fade, f.slow, 0); this.pass(this.mComp, null);
  }
}
