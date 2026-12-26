// Materiales PBR, pelaje por capas y armado de personajes con esqueleto
import * as THREE from 'three';
import { fetchBin, parseMon, decodeMon } from './mon.js';
import { DANO, DAN_V, DAN_F, DAN_BULTO, conDano, uniDano, iniciaUni } from './dano.js';
import { CARAS, uniCara, conCara, conDientes, conOjo, conLuz, conCrin, conAletas, pesosCara, armaCara } from './cara.js';

export const U = { time: { value: 0 }, furTex: { value: null } };   // uniformes compartidos
const texCache = new Map();
export const loadStats = { bytes: 0, on: null };

export async function loadTex(url, { srgb = false, repeat = false, max = 0 } = {}) {
  const key = url + '|' + srgb + '|' + repeat + '|' + max;
  if (texCache.has(key)) return texCache.get(key);
  const pr = (async () => {
    const buf = await fetchBin(url, n => { loadStats.bytes += n; loadStats.on && loadStats.on(); });
    const blob = new Blob([buf], { type: 'image/webp' }); let im, w, h;
    try { im = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); w = im.width; h = im.height; }
    catch (e) { im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(blob); }); w = im.naturalWidth; h = im.naturalHeight; }
    const s = max && w > max ? max / w : 1, cv = document.createElement('canvas'); cv.width = Math.round(w * s); cv.height = Math.round(h * s);
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); im.close && im.close();
    const t = new THREE.Texture(cv);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
    return t;
  })();
  texCache.set(key, pr); return pr;
}
export function dropTex(prefixes) {           // libera texturas de personajes que ya no se usan
  for (const [k, p] of texCache) if (prefixes.some(x => k.includes(x))) { texCache.delete(k); p.then(t => t.dispose()).catch(() => {}); }
}

// Textura de hebras: R altura de la hebra, G tono, B mechon
export function makeFurTexture(n = 256, cells = 30) {
  const d = new Uint8Array(n * n * 4); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pts = []; for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([(i + .5 + (rnd() - .5) * .9) / cells, (j + .5 + (rnd() - .5) * .9) / cells, .45 + .55 * rnd(), rnd()]);
  const cs = 1 / cells;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + .5) / n, v = (y + .5) / n, ci = Math.floor(u * cells), cj = Math.floor(v * cells); let best = 0, tone = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const p = pts[((cj + b + cells) % cells) * cells + ((ci + a + cells) % cells)];
      let dx = Math.abs(p[0] - u), dy = Math.abs(p[1] - v); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy);
      const r = Math.hypot(dx, dy) / (cs * .78), h = p[2] * Math.max(0, 1 - r * r); if (h > best) { best = h; tone = p[3]; }
    }
    const k = (y * n + x) * 4, cl = .5 + .25 * Math.sin(u * 6.283 * 2 + 2 * Math.sin(v * 6.283)) + .25 * Math.sin(v * 6.283 * 3 + 1.7 * Math.sin(u * 6.283 * 2));
    d[k] = best * 255; d[k + 1] = tone * 255; d[k + 2] = cl * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const VCOL_V = '#include <common>\nattribute vec4 vcol; varying vec4 vC;';
// En los bordes con MSAA el color interpolado puede salir del intervalo de los
// vértices. Una base negativa en pow deja puntos negros bajo la llama de Tizón.
const srgbFn = 'vec3 s2l(vec3 c){c=clamp(c,0.,1.);return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}';

// Efectos comunes a todas las piezas de un monstruo: destello al ser golpeado, borde de luz, disolucion
export function charUniforms() {
  return { uFlash: { value: new THREE.Color(0, 0, 0) }, uRim: { value: new THREE.Color(0, 0, 0) }, uRimP: { value: 3 }, uFade: { value: 1 }, uWind: { value: new THREE.Vector3() }, uWet: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uDiss: { value: 0 }, uDissC: { value: new THREE.Color(1, .4, .1) }, uLum: { value: new THREE.Color(0, 0, 0) }, uGolP: { value: new THREE.Vector3(0, -9, 0) }, uGolD: { value: new THREE.Vector3() }, uGolA: { value: 0 }, uGolR: { value: .16 }, uGolF: { value: new THREE.Color(0, 0, 0) }, uIra: { value: 0 }, uIraC: { value: new THREE.Color(1, .2, .1) }, uMit: { value: 0 }, uPie: { value: 0 }, ...uniDano(), ...uniCara() };
}
const FX_HEAD = `
uniform vec3 uFlash,uRim,uTint,uDissC,uIraC;uniform float uRimP,uFade,uWet,uDiss,uT,uIra,uPie;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
varying vec3 vRest;varying float vGol;uniform vec3 uGolF;`;
export function addFx(sh, cu, pelo = 0) {
  Object.assign(sh.uniforms, cu); sh.uniforms.uT = U.time;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;varying float vGol;uniform vec3 uGolP,uGolD;uniform float uGolA,uGolR;' + DAN_V).replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;' + DAN_BULTO)
    .replace('#include <skinning_vertex>', `#include <skinning_vertex>
      {vec3 gq=transformed-uGolP;float d2=dot(gq,gq)/(uGolR*uGolR);vGol=exp(-d2*1.7);transformed+=uGolD*(uGolA*vGol)+normalize(gq+vec3(1e-4))*(abs(uGolA)*.6*d2*exp(-d2*1.2));}`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FX_HEAD)
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if(uFade<.999&&ign(gl_FragCoord.xy+floor(fract(uT*3.)*24.)*5.588)>uFade)discard;
      float dEdge=0.;if(uDiss>0.){float dn=vn(vRest*9.)*.65+vn(vRest*24.)*.35;if(dn<uDiss*1.05-.02)discard;dEdge=smoothstep(uDiss*1.05+.09,uDiss*1.05-.02,dn);}`)
    .replace('#include <opaque_fragment>', `
      float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),uRimP);
      outgoingLight=outgoingLight*uTint+uRim*fr+uFlash*(.35+.65*fr)+uGolF*vGol*vGol+uDissC*dEdge*6.;
      if(uPie>0.){float pl=dot(outgoingLight,vec3(.30,.55,.15)),pn=vn(vRest*31.)*.5+vn(vRest*70.)*.5;outgoingLight=mix(outgoingLight,vec3(.74,.70,.63)*(pl*.95+.012)*(.62+.62*pn),uPie);}
      if(uIra>0.){${pelo ? 'outgoingLight+=uIraC*uIra*fr*.42;' : 'vec3 iq=vRest*vec3(17.,10.,17.);iq+=(vn(vRest*6.+vec3(0.,-uT*.25,0.))-.5)*2.6;float i1=1.-abs(2.*vn(iq)-1.),i2=1.-abs(2.*vn(iq*2.4+5.)-1.),iz=smoothstep(.40,.70,vn(vRest*3.6+vec3(4.,-uT*.35,1.)))*(.55+.45*sin(vRest.y*8.-uT*4.5));outgoingLight+=uIraC*uIra*(fr*.42+(pow(i1,15.)*1.5+pow(i2,13.)*i1*i1*.8)*iz);'}}
      #include <opaque_fragment>`);
}
export function pbr({ map, normalMap, orm, cu, liso = 0, side = THREE.FrontSide, nscale = 1, env = 1, sss = 0, lum = null, dan = null, pieza = 0, luzBorde = 0, venas = 0, cara = null }) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap, aoMap: orm, roughnessMap: orm, metalnessMap: lum ? null : orm, roughness: 1, metalness: lum ? 0 : 1, side, envMapIntensity: env });
  m.normalScale.set(nscale, nscale); m.aoMapIntensity = 1;
  m.onBeforeCompile = sh => {
    addFx(sh, cu, liso); if (dan) conDano(sh, cu, dan, pieza, luzBorde, venas); if (cara) conCara(sh, cu, cara);
    if (sss) { // dispersion aproximada: la sombra se tiñe de rojo
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.25,.14)*${sss.toFixed(2)}*pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.)*.35;`);
    }
  };
  if (lum) { const old = m.onBeforeCompile; m.onBeforeCompile = sh => { old(sh); sh.uniforms.uLum = cu.uLum; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLum;').replace('#include <emissivemap_fragment>', 'float lm=texture2D(roughnessMap,vRoughnessMapUv).b;totalEmissiveRadiance+=uLum*lm*lm;'); }; }
  m.customProgramCacheKey = () => 'pbr' + (liso ? 'L' : '') + sss + (lum ? 'l' : '') + (dan ? 'd' + pieza + luzBorde + venas : '') + (cara ? 'c' + cara.id + (cara.mitad || '') : ''); return m;
}
export function vcolMat({ cu, metal = 0, rough = 0, side = THREE.FrontSide, emissive = 0, env = 1, rompe = 0, liso = 1 }) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: metal, side, envMapIntensity: env });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VCOL_V).replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=vcol;');
    addFx(sh, cu, liso);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC;' + (rompe ? 'uniform vec4 uDan;uniform float uRoto;' : '') + srgbFn)
      .replace('#include <map_fragment>', 'diffuseColor.rgb*=s2l(vC.rgb);' + (rompe ? 'if(uDan.w>.05){float rt=vn(vRest*19.)*.62+vn(vRest*47.)*.38,rl=uDan.w*uRoto*mix(.45,1.4,smoothstep(.10,.27,length(vRest.xz)));if(rt<rl)discard;diffuseColor.rgb*=mix(.35,1.,smoothstep(rl,rl+.07,rt));}' : '')).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vC.a+' + rough.toFixed(2) + ',.05,1.);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=s2l(vC.rgb)*' + emissive.toFixed(2) + ';');
  };
  m.customProgramCacheKey = () => 'vc' + rough + emissive + (rompe ? 'r' : '') + (liso ? 'l' : ''); return m;
}
// Pintura de Blender sobre el albedo. En la piel con pelo, el alfa de Tono
// indica la cobertura del pigmento y la textura conserva su relieve.
function pigmento(mat) {
  const original = mat.onBeforeCompile, clave = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, renderer) => {
    original.call(mat, sh, renderer);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VCOL_V)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=vcol;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC;' + srgbFn)
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,s2l(vC.rgb),vC.a);');
  };
  mat.customProgramCacheKey = () => clave + 'Pigmento';
}
// Mechones (tarjetas): alfa por textura, tono por vertice
export function hairMat({ cu, tex, a2c, shine = .25 }) {
  const m = new THREE.MeshStandardMaterial({ roughness: .72, metalness: 0, side: THREE.DoubleSide, alphaTest: .42, envMapIntensity: .8, map: tex });
  m.alphaToCoverage = a2c;
  m.onBeforeCompile = sh => {
    sh.uniforms.uWind = cu.uWind; sh.uniforms.uTime = U.time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VCOL_V + 'uniform vec3 uWind;uniform float uTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=vcol;float tip=1.-uv.y;transformed+=(uWind+vec3(sin(uTime*1.7+position.y*9.),0.,cos(uTime*1.3+position.x*11.))*.004)*tip*tip;');
    addFx(sh, cu, 1);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC;' + srgbFn)
      .replace('#include <map_fragment>', 'vec4 hx=texture2D(map,vMapUv);diffuseColor.a=hx.g*1.25;diffuseColor.rgb=s2l(vC.rgb)*(.35+hx.r*1.05)*mix(.45,1.25,1.-vMapUv.y);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);geometryNormal=normal;'.replace('geometryNormal=normal;', ''));
  };
  m.customProgramCacheKey = () => 'hair' + a2c; return m;
}
// Capas de pelo: una sola malla instanciada, la capa sale de gl_InstanceID
export function furMat({ map, cu, layers, len, dens, a2c, bright = 1, nl, dan = null, cara = null }) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: .82, metalness: 0, alphaTest: .5, envMapIntensity: .75 });
  m.alphaToCoverage = a2c;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uLen: { value: len }, uNL: nl || { value: layers }, uDens: { value: dens }, uFur: U.furTex, uWind: cu.uWind });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 fur;uniform float uLen,uNL;uniform vec3 uWind;varying float vH,vL;varying vec2 vFuv;uniform float uDens;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float h=1.-float(gl_InstanceID)/uNL;vH=h;vL=fur.w;vFuv=uv*uDens;
        vec3 cb=fur.xyz+uWind*8.;transformed+=(normal*h*(1.-.42*h)+cb*h*h*.80)*fur.w*uLen;`);
    addFx(sh, cu, 1);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH,vL;varying vec2 vFuv;uniform sampler2D uFur;' + (dan ? DAN_F : ''))
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec4 fx=texture2D(uFur,vFuv);float th=vH*(.90+.25*fx.b);diffuseColor.a=vL<.02?0.:(fx.r-th*.80)*2.2+.5;
        diffuseColor.rgb*=${bright.toFixed(2)}*mix(.30,1.30,vH*vH*.6+vH*.4)*(.62+.76*fx.g);` + (dan ? `if(uDan.x+uDan.y+uDan.z>.002){float dn;vec3 dm;vec4 dq=danos(vMapUv,vRest,dn,dm);diffuseColor.a-=dq.x*1.7*smoothstep(.02,.22,vH)+dq.y*.5*vH+dq.z*.62*vH*vH;diffuseColor.rgb*=mix(1.,.46,dq.z);diffuseColor.rgb=mix(diffuseColor.rgb,uDanC*1.1,clamp(dq.y*.75+dq.x,0.,1.));}` : ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(vec3(fx.g,fx.b,fract(fx.g*7.3))-.5)*.75);');
  };
  m.customProgramCacheKey = () => 'fur' + a2c + bright + (dan ? 'd' : '') + (cara ? 'c' : ''); if (cara) { const o = m.onBeforeCompile; m.onBeforeCompile = sh => { o(sh); conCara(sh, cu, {}); }; } if (dan) { const o = m.onBeforeCompile; m.onBeforeCompile = sh => { o(sh); sh.uniforms.uDanT = { value: dan }; for (const k of ['uDanY', 'uDanC', 'uDanO', 'uDanB', 'uDanE', 'uDanR', 'uDanH']) sh.uniforms[k] = cu[k]; }; } return m;
}
export function eyeMat({ cu, tex, glow = 1 }) {
  const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: glow, roughness: .08, metalness: 0, envMapIntensity: 1.4 });
  cu.eyeMats = cu.eyeMats || []; m.onBeforeCompile = sh => addFx(sh, { ...cu, eyeMats: undefined }); m.customProgramCacheKey = () => 'eye'; return m;
}

// Cuerpo de sombra: humo oscuro con borde violeta que se deshace hacia las piernas
export function shadowMat({ cu }) {
  const m = new THREE.MeshStandardMaterial({ color: 0x07040d, roughness: .55, metalness: 0, envMapIntensity: .5 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.time; addFx(sh, cu);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <map_fragment>', `float nz=vn(vRest*vec3(7.,4.,7.)-vec3(0.,uTime*.9,0.))*.6+vn(vRest*vec3(19.,11.,19.)-vec3(0.,uTime*1.7,uTime*.3))*.4;
        float al=smoothstep(.02,.75,vRest.y+.25*(nz-.5))*.75+.25*nz;if(ign(gl_FragCoord.xy+fract(uTime*7.)*61.)>al*1.25)discard;`)
      .replace('#include <emissivemap_fragment>', `float fz=pow(1.-saturate(dot(normalize(vViewPosition),normalize(vNormal))),2.2);
        totalEmissiveRadiance+=vec3(.16,.05,.46)*fz*fz*(.25+1.2*nz)+vec3(.5,.18,1.)*smoothstep(.70,.95,nz)*.55;`);
  };
  m.customProgramCacheKey = () => 'sombra'; return m;
}

// Aspectos: cada pieza se repinta con un degradado segun su brillo; tambien puede volverse metal, dar luz o llenarse de estrellas
const AS_HEAD = `uniform vec3 uAsA,uAsB,uAsC,uAsE,uAsN;uniform vec4 uAsK,uAsM;uniform float uAsS,uAsW,uAsV;
vec3 asCol(vec3 c){if(uAsK.x<=0.)return c;float l=pow(clamp((dot(c,vec3(.2126,.7152,.0722))-uAsK.y)/max(uAsK.z-uAsK.y,1e-4),0.,1.),uAsK.w);return mix(c,l<.5?mix(uAsA,uAsB,l*2.):mix(uAsB,uAsC,l*2.-1.),uAsK.x);}
float asEst(vec3 p,float u){vec3 i=floor(p),f=fract(p)-.5;float h=h31(i+7.3);if(h<u)return 0.;vec3 d=f-(vec3(h31(i+1.3),h31(i+2.7),h31(i+4.1))-.5)*.56;return smoothstep(.10+.15*fract(h*37.1),.0,length(d))*(.40+.60*sin(uT*(1.2+4.*fract(h*91.7))+h*210.));}
vec3 asLuz(vec3 q,float fr){vec3 o=uAsE*uAsW*(fr*.9+.05);if(uAsV>0.){vec3 v=q*vec3(21.,14.,21.);v+=(vn(q*7.)-.5)*2.6;float a=1.-abs(2.*vn(v)-1.),b=1.-abs(2.*vn(v*2.4+5.)-1.);o+=uAsE*uAsV*(pow(a,12.)*2.4+pow(b,12.)*a*a*1.4)*(.78+.22*sin(uT*2.2+q.y*9.));}if(uAsS>0.)o+=uAsS*(uAsN*(asEst(q*32.,.85)*5.+asEst(q*61.+3.7,.90)*2.6)+uAsN*vec3(.50,.66,1.)*fr*.30+vec3(.010,.020,.075)*smoothstep(.45,.80,vn(q*3.1+vec3(0.,uT*.05,0.))));return o;}`;
export function conAspecto(m, emi = 0) {
  if (m.userData.as) return m; const u = m.userData.as = { uAsA: { value: new THREE.Color() }, uAsB: { value: new THREE.Color() }, uAsC: { value: new THREE.Color() }, uAsE: { value: new THREE.Color() }, uAsN: { value: new THREE.Color(1, 1, 1) }, uAsK: { value: new THREE.Vector4(0, 0, 1, 1) }, uAsM: { value: new THREE.Vector4(0, 0, 0, 0) }, uAsS: { value: 0 }, uAsW: { value: 0 }, uAsV: { value: 0 } };
  const old = m.onBeforeCompile, k0 = m.customProgramCacheKey(); m.onBeforeCompile = (sh, g) => {
    old.call(m, sh, g); Object.assign(sh.uniforms, u); let f = sh.fragmentShader; const pega = (a, b) => { f = f.replace(a, a + '\n' + b); }, antes = (a, b) => { f = f.replace(a, b + '\n' + a); };
    pega(f.includes('#include <map_fragment>') ? '#include <map_fragment>' : '#include <color_fragment>', 'diffuseColor.rgb=asCol(diffuseColor.rgb);'); pega('#include <metalnessmap_fragment>', 'metalnessFactor=mix(metalnessFactor,uAsM.x,uAsM.z);roughnessFactor=mix(roughnessFactor,uAsM.y,uAsM.z);');
    if (emi) antes('#include <lights_physical_fragment>', 'if(uAsM.w>0.)totalEmissiveRadiance=mix(totalEmissiveRadiance,uAsE*max(totalEmissiveRadiance.r,max(totalEmissiveRadiance.g,totalEmissiveRadiance.b)),uAsM.w);');
    antes('#include <opaque_fragment>', 'if(uAsS+uAsW+uAsV>0.)outgoingLight+=asLuz(vRest,fr);'); sh.fragmentShader = f.replace('varying vec3 vRest;varying float vGol;uniform vec3 uGolF;', 'varying vec3 vRest;varying float vGol;uniform vec3 uGolF;\n' + AS_HEAD);
  }; m.customProgramCacheKey = () => k0 + (emi ? 'Ae' : 'A'); return m;
}

// densidad de hebras: metros por unidad de UV
function uvMetric(g) {
  const p = g.attributes.position, u = g.attributes.uv, ix = g.index; let a3 = 0, a2 = 0; const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < ix.count; i += 9) {
    const [a, b, c] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; A.fromBufferAttribute(p, a); B.fromBufferAttribute(p, b).sub(A); C.fromBufferAttribute(p, c).sub(A); a3 += B.cross(C).length();
    a2 += Math.abs((u.getX(b) - u.getX(a)) * (u.getY(c) - u.getY(a)) - (u.getX(c) - u.getX(a)) * (u.getY(b) - u.getY(a)));
  }
  return Math.sqrt(a3 / Math.max(a2, 1e-9));
}
// de: otro igual ya cargado. El gemelo comparte malla y texturas, con su propio esqueleto, su cara y sus colores
export async function buildChar(name, { base = 'assets/', texMax = 0, layers = 18, a2c = true, cell = .0050, onPart, de = null } = {}) {
  const mon = de ? de.mon : parseMon(decodeMon(await fetchBin(base + name + '.json', n => { loadStats.bytes += n; loadStats.on && loadStats.on(); })));
  if (!de) pesosCara(mon, name); const CR = CARAS[name], eri = { value: 0 }, foco = { value: 1 }, miran = {};
  const root = new THREE.Group(), cu = charUniforms(), bones = [], byName = {};
  for (const b of mon.bones) { const o = new THREE.Bone(); o.name = b.n; byName[b.n] = o; o.userData.h = new THREE.Vector3(...b.h); o.userData.t = new THREE.Vector3(...b.t); bones.push(o); }
  for (const b of mon.bones) { const o = byName[b.n]; o.position.copy(o.userData.h); if (b.p) { o.position.sub(byName[b.p].userData.h); byName[b.p].add(o); } else root.add(o); }
  root.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(bones), T = f => loadTex(base + f + '.webp', { max: texMax }), Tc = f => loadTex(base + f + '.webp', { srgb: true, max: texMax });
  const meshes = {}, DN = DANO[name]; iniciaUni(cu, name); if (!U.furTex.value) U.furTex.value = makeFurTexture();
  await Promise.all(mon.parts.map(async p => {
    let mt;
    if (p.mat === 'hueso') { mt = vcolMat({ cu, env: 1, rough: p.name === 'lengua' ? .34 : 0, liso: 1 }); if (CR && CR.pesos && /^dientes/.test(p.name)) conDientes(mt, cu); }
    else if (p.mat === 'hierro') mt = vcolMat({ cu, metal: .85 });
    else if (p.mat === 'brillo') mt = vcolMat({ cu, emissive: p.glow || 3, liso: 1 });
    else if (p.mat === 'sombra') mt = shadowMat({ cu });
    else if (p.mat === 'tela') mt = vcolMat({ cu, side: THREE.DoubleSide, rompe: DN && DN.rotura });
    else if (p.mat === 'aleta') mt = vcolMat({ cu, emissive: .22, side: THREE.DoubleSide, rompe: DN && DN.rotura });
    else if (p.mat === 'mechon') mt = hairMat({ cu, tex: await loadTex(base + (p.tex || 'mechon') + '.webp'), a2c });
    else if (p.mat === 'ojo') mt = eyeMat({ cu, tex: await Tc(p.tex), glow: p.glow || 1.2 });
    else { const hd = DN && DN.tex.includes(p.name), [c, n, o, dt] = await Promise.all([Tc(p.tex + '_c'), T(p.tex + '_n'), T(p.tex + '_o'), hd ? loadTex(base + p.tex + '_d.webp', { max: texMax ? 512 : 0 }) : null]); mt = pbr({ liso: /^(cuerpo|cabeza|mandibula|casaca|faldon|mascara)/.test(p.name) ? 0 : 1, map: c, normalMap: n, orm: o, dan: dt, pieza: /^mascara/.test(p.name) ? 1 : 0, luzBorde: p.name === 'casaca' ? 1 : 0, venas: DN && DN.venas ? 1 : 0, cara: CR && CR.pesos && p.name === 'cuerpo' ? { id: 'cuello' } : CR && /^(cabeza|mandibula|mascara)/.test(p.name) ? { id: name + (p.name === 'mascara' ? 'm' : ''), boca: p.name === 'mascara' ? 0 : CR.boca, mascara: CR.mascara, mitad: p.name === 'mascara_risa' ? 1 : p.name === 'mascara_llanto' ? -1 : 0, hueco: /^mascara/.test(p.name) ? CR.hueco : 0 } : null, cu, side: p.doble ? THREE.DoubleSide : THREE.FrontSide, sss: p.sss || 0, lum: p.lum }); if (p.lum) cu.uLum.value.setRGB(...p.lum).multiplyScalar(3); mt.userData.dan = dt; }
    if (DN && DN.ojo && /^ojo[LR]$/.test(p.name) && (!DN.ojoSolo || DN.ojoSolo === p.name)) { const old = mt.onBeforeCompile, k0 = mt.customProgramCacheKey(); mt.onBeforeCompile = sh => { old(sh); sh.vertexShader = sh.vertexShader.replace('#include <morphtarget_vertex>', `#include <morphtarget_vertex>\ntransformed.y=mix(transformed.y,${(DN.ojo - .006).toFixed(4)},.66*smoothstep(.34,.86,${p.name === 'ojoL' ? 'uDan.x' : 'uDan.y'}));`); }; mt.customProgramCacheKey = () => k0 + name + p.name; }
    if (CR && /^ojo[LR]$/.test(p.name)) { const e = CR.ojos.find(o => o.m === p.name) || CR.ojos[0], u = miran[p.name] = { uOjQ: { value: new THREE.Vector4(0, 0, 0, 1) }, uOjC: { value: new THREE.Vector3(p.name === 'ojoL' || e.m === p.name ? e.c[0] : -e.c[0], e.c[1], e.c[2]) }, uOjT: { value: new THREE.Vector3() }, uOjE: { value: 1 }, uOjL: { value: 1 } }; conOjo(mt, u, 1); }
    if (CR && CR.crin && CR.crin.includes(p.name)) conCrin(mt, eri, CR.crinC, CR.crinA, CR.crinY); if (CR && CR.aletas && p.name === 'aletas') conAletas(mt, eri); if (/^(farolillo|filamentos)$/.test(p.name)) conLuz(mt, foco);
    const add = (geo, mat, nm) => { conAspecto(mat, /^(brillo|aleta|ojo|sombra)$/.test(p.mat) ? 1 : 0); const me = new THREE.SkinnedMesh(geo, mat); me.name = nm; me.frustumCulled = false; me.bind(skel, new THREE.Matrix4()); root.add(me); meshes[nm] = me; return me; };
    const pintado = p.fur !== undefined && p.col !== undefined;
    if (pintado) pigmento(mt);
    if (p.morphs) mt.morphTargets = true;
    const me = add(de && CR && CR.lengua && CR.lengua.malla === p.name ? p.geo.clone() : p.geo, mt, p.name); me.castShadow = p.mat !== 'mechon' && p.mat !== 'brillo'; me.receiveShadow = true; me.userData.p = p;
    if (p.fur !== undefined && layers > 0) {
      const g = new THREE.InstancedBufferGeometry(); g.index = p.geo.index; g.attributes = p.geo.attributes; g.instanceCount = layers; g.boundingSphere = p.geo.boundingSphere;
      // Cada capa sigue las mismas claves de forma que la piel bajo el pelaje.
      g.morphAttributes = p.geo.morphAttributes; g.morphTargetsRelative = p.geo.morphTargetsRelative;
      const dens = Math.max(1, Math.round(uvMetric(p.geo) / (cell * 30))), nl = { value: layers }, sh = add(g, furMat({ map: mt.map, cu, layers, len: p.furmax, dens, a2c, nl, dan: mt.userData.dan, cara: CR && /^(cabeza|mandibula)$/.test(p.name) ? 1 : null }), p.name + '_pelo'); sh.receiveShadow = true; sh.renderOrder = 1; sh.userData.nl = nl;
      if (p.morphs) sh.morphTargetInfluences = me.morphTargetInfluences;
      if (pintado) pigmento(sh.material);
    }
    onPart && onPart(p.name);
  }));
  const pieza = (geo, mat, nm) => { conAspecto(mat); const me = new THREE.SkinnedMesh(geo, mat); me.name = nm; me.frustumCulled = false; me.bind(skel, new THREE.Matrix4()); root.add(me); meshes[nm] = me; return me; }, caraK = armaCara(name, mon, cu, meshes, pieza, vcolMat, eri); if (caraK) { for (const e of caraK.ojos) e.u = miran[e.m]; caraK.farol = foco; }
  return { name, root, bones: byName, skel, meshes, cu, caraK, meta: mon.meta, mon, gemelo: !!de };
}
// quita un gemelo sin tocar la malla que comparte
export function sueltaGemelo(ch) { ch.root.parent && ch.root.parent.remove(ch.root); const suyas = new Set(ch.mon.parts.map(p => p.geo)); for (const k in ch.meshes) { const m = ch.meshes[k]; m.material.dispose(); const g = m.geometry; if (suyas.has(g)) continue; if (g.isInstancedBufferGeometry) { g.index = null; g.attributes = {}; } g.dispose(); } ch.skel.dispose(); }
