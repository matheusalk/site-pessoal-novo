// Motor do pó de metal. As formas (logo e símbolos) são renders reais do Blender.
// O pó de uma forma viaja e monta a próxima; o cursor empurra os grãos, que voltam por mola.
import * as THREE from './vendor/three.module.min.js';
const lim = v => Math.min(1, Math.max(0, v)), suave = t => t * t * (3 - 2 * t);
const MEIO = .68;                                  // quanto a forma se desfaz no meio de uma troca

const COMUM = /* glsl */`
float h21(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
// idade > 0: este ponto já virou pó. h = posição na forma (x 0..1, y na mesma escala)
float idade(vec2 h,float p,float inv){ return p*1.92 - mix(h.x,1.-h.x,inv)*.74 - .02 - vn(h*7.)*.17 - vn(h*23.)*.07 - h21(floor(h*700.))*.05; }
uniform vec2 uLuz, uTela; uniform float uAzul, uT; uniform sampler2D tCampo;
vec2 campo(vec2 px){ return texture2D(tCampo,px/uTela).xy; }
vec3 metal(sampler2D tb,sampler2D te,sampler2D td,sampler2D tz,vec2 uv,float cor){
  if(cor>.5) return texture2D(tb,uv).rgb;                         // foto: a cor original, sem as luzes do metal
  float b=pow(texture2D(tb,uv).r,2.2), e=pow(texture2D(te,uv).r,2.2), d=pow(texture2D(td,uv).r,2.2), z=pow(texture2D(tz,uv).r,2.2);
  float c = b*1.02 + e*uLuz.x*1.5 + d*uLuz.y*1.5; c = c*mix(.62,1.12,smoothstep(.05,.75,c));
  vec3 col = c*vec3(.97,.98,1.02) + z*vec3(.10,.34,1.15)*uAzul;
  col = col/(1.+col*.32);
  return pow(clamp(col,0.,1.), vec3(1./2.2));
}
vec4 naTela(vec2 p){ return vec4(p.x/uTela.x*2.-1., 1.-p.y/uTela.y*2., 0., 1.); }`;
const MISTURA = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const PASSES = ['Base', 'Esq', 'Dir', 'Azul', 'Alfa'];

const guardadas = {};
const imagens = (nome, cel) => guardadas[nome] ||= Promise.all(PASSES.map(p => { const u = `assets/${nome}${p.toLowerCase()}${cel ? '-cel' : ''}.webp`, pega = () => new THREE.ImageLoader().loadAsync(u); return pega().catch(() => new Promise(r => setTimeout(r, 700)).then(pega)); }));

// formas: [{nome, caixa(w,h,raz) -> {x,y,w}}] em pixels do palco.
// estado(s) -> {f, zoom, salto}: f inteiro = forma sólida; entre inteiros = troca; negativo = pó que ainda vai formar a primeira.
// f acima da última forma = ela se desfaz e o pó atravessa a tela inteira. volta: antes de formar a primeira, o pó vai e volta em onda e circula pela tela (giro, 0 a 1).
// cor: a primeira imagem da forma é uma foto colorida, mostrada sem luzes. inverte: a forma se desfaz a partir da direita.
// tinta: pó azul, para fundo claro.
export async function criarPo({ palco, cv, formas, estado, ativo = () => true, N, cel, leve = false, reduzido, volta = false, tinta = false }) {
  const R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, powerPreference: 'high-performance' });
  R.outputColorSpace = THREE.LinearSRGBColorSpace;
  const prontas = [];
  async function preparar(forma) {
    const im = await (forma.imagens ? forma.imagens() : imagens(forma.nome, cel)), a = im[4], raz = a.height / a.width;
    const tex = im.map((i, n) => { const t = new THREE.Texture(i); t.format = forma.cor && !n ? THREE.RGBAFormat : THREE.RedFormat; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; });
    const aw = 600, ah = Math.round(aw * raz), c2 = document.createElement('canvas'); c2.width = aw; c2.height = ah;
    const g = c2.getContext('2d', { willReadFrequently: true }); g.drawImage(a, 0, 0, aw, ah);
    const px = g.getImageData(0, 0, aw, ah).data, cheio = []; for (let i = 0; i < aw * ah; i++) if (px[i * 4] > 140) cheio.push(i);
    const casa = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const k = cheio[(Math.random() * cheio.length) | 0]; casa[i * 3] = ((k % aw) + Math.random()) / aw; casa[i * 3 + 1] = (Math.floor(k / aw) + Math.random()) / ah * raz; }
    return { tex, raz, casa: new THREE.BufferAttribute(casa, 3), caixa: null, def: forma };
  }
  prontas.push(await preparar(formas[0]));

  const v = x => ({ value: x }), U = { uT: v(0), uW: v(0), uMorf: v(0), uPx: v(1), uTela: v(new THREE.Vector2(1, 1)), uLuz: v(new THREE.Vector2(.5, .25)), uAzul: v(1), tCampo: v(null), uVolta: v(volta ? 1 : 0), uGiro: v(0), uSai: v(0), uInvA: v(0), uInvB: v(0), uCorA: v(0), uCorB: v(0), uPo: v(tinta ? new THREE.Vector3(.12, .30, .92) : new THREE.Vector3(.72, .80, .95)), uBri: v(tinta ? 0 : 1) };
  for (const l of ['A', 'B']) { U['uP' + l] = v(2); U['uCaixa' + l] = v(new THREE.Vector4()); U['uRaz' + l] = v(1); for (const p of PASSES) U['t' + p + l] = v(prontas[0].tex[0]); }

  const cena = new THREE.Scene(), cam = new THREE.Camera(), quad = new THREE.PlaneGeometry(1, 1);
  const planos = ['A', 'B'].map(l => {
    const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({
      uniforms: { ...U }, ...MISTURA,
      vertexShader: `precision highp float; uniform float uRaz${l}; uniform vec4 uCaixa${l}; varying vec2 vH,vPx; ${COMUM}
      void main(){ vH=vec2(uv.x,(1.-uv.y)*uRaz${l}); vPx=uCaixa${l}.xy+vH*uCaixa${l}.z; gl_Position=naTela(vPx); }`,
      fragmentShader: `precision highp float; varying vec2 vH,vPx; uniform float uRaz${l},uP${l},uInv${l},uCor${l}; uniform sampler2D ${PASSES.map(p => `t${p}${l}`).join(',')}; ${COMUM}
      void main(){ vec2 uv=vec2(vH.x,1.-vH.y/uRaz${l}); float a=texture2D(tAlfa${l},uv).r, i=idade(vH,uP${l},uInv${l});
        a*=1.-smoothstep(.0,.075,i);
        a*=1.-smoothstep(2.5,8.,length(campo(vPx))*(.55+.9*vn(vPx*.33)));     // onde o cursor empurra, o metal vira grão
        if(a<.004) discard;
        vec3 c=metal(tBase${l},tEsq${l},tDir${l},tAzul${l},uv,uCor${l}); c+=vec3(.35,.55,1.)*smoothstep(-.05,0.,i)*.35*smoothstep(0.,.06,uP${l});
        gl_FragColor=vec4(c*a,a); }`
    })); m.frustumCulled = false; cena.add(m); return m;
  });

  const geo = new THREE.BufferGeometry(), sorte = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) sorte[i] = Math.random();
  geo.setAttribute('position', prontas[0].casa); geo.setAttribute('casaB', prontas[0].casa); geo.setAttribute('sorte', new THREE.BufferAttribute(sorte, 4));
  const po = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: { ...U }, ...MISTURA,
    vertexShader: `precision highp float; attribute vec4 sorte; attribute vec3 casaB; varying vec4 vC; varying float vFoco;
    uniform float uPx,uW,uMorf,uPA,uPB,uInvA,uInvB,uCorA,uCorB,uRazA,uRazB,uVolta,uGiro,uSai,uBri; uniform vec3 uPo; uniform vec4 uCaixaA,uCaixaB; uniform sampler2D tBaseA,tEsqA,tDirA,tAzulA,tBaseB,tEsqB,tDirB,tAzulB; ${COMUM}
    // cada grão pertence a um fio; os fios correm na diagonal da marca e fios vizinhos ondulam juntos
    vec2 solta(vec2 h,float i,out float r){
      float t=clamp(i,0.,1.35), t2=t*t; vec2 dir=normalize(vec2(.80,-.60)), n=vec2(.60,.80), p=h;
      float larg=.0125, eixo=dot(h,n), id=floor(eixo/larg+(vn(h*3.)-.5)*5.+(sorte.y-.5)*1.4), r2=h21(vec2(id,8.1)); r=h21(vec2(id,3.7));
      float anda=t2*(.35+sorte.x*1.6)*(.65+r*.7)*mix(1.,.62,uMorf);
      p += n*((id+.5+(r2-.5)*2.6)*larg-eixo)*smoothstep(.04,.7,t)*mix(.25,.96,r);
      float onda=(vn(vec2(id*.045,anda*1.9-uT*.05))-.5)*1.15+(vn(vec2(id*.22+9.,anda*4.2-uT*.08))-.5)*.26;
      p += dir*anda + n*onda*min(anda*1.5,1.1);
      p += (sorte.zw-.5)*.22*t2*pow(sorte.x,7.);
      return p + vec2(sin(uT*.7+sorte.x*40.),cos(uT*.6+sorte.y*40.))*.0016*min(t*6.,1.);
    }
    void main(){
      float iA=idade(position.xy,uPA,uInvA), iB=idade(casaB.xy,uPB,uInvB), rA, rB=0.;
      vec2 p=uCaixaA.xy+solta(position.xy,iA,rA)*uCaixaA.z; float w=0., i=iA, r=rA;
      if(uW>0.){
        w=smoothstep(0.,1.,(uW-rA*.22-sorte.x*.16)/.62);
        vec2 pB=uCaixaB.xy+solta(casaB.xy,iB,rB)*uCaixaB.z, d=pB-p;
        p=mix(p,pB,w)+(vec2(-d.y,d.x)*.16+uCaixaB.z*vec2(.05,-.07)*(rA-.5))*sin(w*3.14159);
        i=mix(iA,iB,w); r=mix(rA,rB,w);
      }
      if(uVolta>.5&&iA>0.){                                         // uma onda de pó cruza a tela, volta, circula e fecha na logo
        float r1=h21(vec2(floor(sorte.y*64.),5.3)), u=.35+uGiro*3.9-sorte.x*1.05+.04*sin(uT*.45+r1*6.3), c=smoothstep(1.7,2.35,u);
        float x=.5-mix(.62,.40,smoothstep(0.,1.,u))*mix(1.,.72+.42*h21(vec2(floor(sorte.y*64.),1.9))+.10*sorte.z,smoothstep(.1,.8,u))*cos(3.14159*u);
        float onda=mix(.27,.56,smoothstep(.65,1.35,u))+.10*sin(x*8.5-uT*.35+r1*.9);
        float y=mix(onda,.46-.29*sin(3.14159*u),c);
        y+=(r1-.5)*(.17+.10*sin(u*4.2+r1*7.))+(sorte.z-.5)*.022; x+=(r1-.5)*.13*c+(sorte.w-.5)*.02;
        p=mix(p,vec2(x,y)*uTela,smoothstep(0.,.75,iA));
      }
      if(uSai>.5&&iA>0.){                                           // a última forma se desfaz e varre a tela, da direita para a esquerda
        float q=iA/.95, r1=h21(vec2(floor(sorte.y*90.),2.7));
        vec2 o=uCaixaA.xy+position.xy*uCaixaA.z, alvo=vec2(sorte.x*1.1-.05,r1*1.1-.05+(sorte.z-.5)*.09)*uTela;
        alvo.y+=(vn(vec2(alvo.x/uTela.x*2.4+r1*3.,uT*.08+r1*5.))-.5)*uTela.y*.34;
        vec2 dd=alvo-o; float e=smoothstep(0.,.85,q*(.72+.4*sorte.w));
        p=o+dd*e+vec2(-dd.y,dd.x)*.18*sin(e*3.14159)*(r1-.3); p.x-=uTela.x*.6*pow(max(q-.35,0.),1.6);
      }
      vec2 d=campo(p); float L=length(d), solto=step(.0,i);
      if(i<=0.&&L<2.){ gl_Position=vec4(9.,9.,9.,1.); gl_PointSize=0.; return; }
      p+=d*(.55+sorte.z*.95)+vec2(-d.y,d.x)*(sorte.w-.5)*.5;       // foge do cursor, cada grão um pouco diferente
      gl_Position=naTela(p);
      float t=clamp(i,0.,1.35), perto=pow(sorte.w,9.);
      vFoco=smoothstep(.0,.5,perto)*smoothstep(.1,.6,t);
      gl_PointSize=(mix(.62,1.6,pow(sorte.z,8.))*mix(2.,1.,smoothstep(0.,.2,max(i,L*.004)))+vFoco*7.)*uPx;
      vec3 c=w<.5?metal(tBaseA,tEsqA,tDirA,tAzulA,vec2(position.x,1.-position.y/uRazA),uCorA):metal(tBaseB,tEsqB,tDirB,tAzulB,vec2(casaB.x,1.-casaB.y/uRazB),uCorB);
      float lum=dot(c,vec3(.33)), brilho=pow(.5+.5*sin(uT*(1.2+sorte.x*2.2)+sorte.y*60.),18.)*step(.82,sorte.z);
      c=mix(c,uPo*(.35+lum*.8),smoothstep(0.,.5,t)*(1.-.22*uCorA))+uBri*brilho*.9*max(smoothstep(.05,.3,t),smoothstep(10.,50.,L)*.6);
      float q=i*(.75+sorte.y*.5), a=mix(1.-smoothstep(.55,1.28,q),1.-smoothstep(.9,2.3,q),uMorf);
      if(uVolta>.5) a=1.-smoothstep(1.35,1.85,i); if(uSai>.5) a=1.-smoothstep(.7,1.15,i/.95*(.8+.4*sorte.y));
      a*=mix(1.,.34+r*.5,smoothstep(.05,.5,t)); a*=mix(1.,.09,vFoco); a*=mix(smoothstep(2.,7.,L),1.,solto);
      vC=vec4(c,a);
    }`,
    fragmentShader: `precision highp float; varying vec4 vC; varying float vFoco;
    void main(){ float r=length(gl_PointCoord-.5)*2.; float a=vC.a*(1.-smoothstep(mix(.55,.2,vFoco),1.,r)); if(a<.003) discard; gl_FragColor=vec4(vC.rgb*a,a*.85); }`
  })); po.frustumCulled = false; cena.add(po);

  /* ---------- campo de repulsão: uma grade de molas em pixels do palco ---------- */
  const CEL = 14, RAIO = cel ? 46 : 62, rato = { x: 0, y: 0, ax: 0, ay: 0, on: false };
  let gw = 0, gh = 0, X, V, meia, tCampo, acordado = false;
  function criarCampo(w, h) {
    gw = Math.ceil(w / CEL); gh = Math.ceil(h / CEL); X = new Float32Array(gw * gh * 2); V = new Float32Array(gw * gh * 2); meia = new Uint16Array(gw * gh * 4);
    tCampo?.dispose(); tCampo = new THREE.DataTexture(meia, gw, gh, THREE.RGBAFormat, THREE.HalfFloatType);
    tCampo.minFilter = tCampo.magFilter = THREE.LinearFilter; tCampo.needsUpdate = true; U.tCampo.value = tCampo;
  }
  function molas(dt) {
    if (!rato.on && !acordado) return;
    rato.ax += (rato.x - rato.ax) * (1 - Math.exp(-16 * dt)); rato.ay += (rato.y - rato.ay) * (1 - Math.exp(-16 * dt));
    let maior = 0; const cx = W / gw, cy = H / gh, half = THREE.DataUtils.toHalfFloat;
    for (let j = 0, k = 0, m = 0; j < gh; j++) for (let i = 0; i < gw; i++, k += 2, m += 4) {
      let tx = 0, ty = 0, K = 34, C = 8.5;
      if (rato.on) {
        const dx = (i + .5) * cx - rato.ax, dy = (j + .5) * cy - rato.ay, d = Math.hypot(dx, dy) || 1;
        if (d < RAIO) { const f = (RAIO - d) * .92 / d; tx = dx * f; ty = dy * f; K = 150; C = 20; }
      }
      if (!tx && !ty && Math.abs(X[k]) + Math.abs(X[k + 1]) + Math.abs(V[k]) + Math.abs(V[k + 1]) < .05) { if (X[k] || X[k + 1]) { X[k] = X[k + 1] = V[k] = V[k + 1] = 0; meia[m] = meia[m + 1] = 0; } continue; }
      V[k] += ((tx - X[k]) * K - V[k] * C) * dt; V[k + 1] += ((ty - X[k + 1]) * K - V[k + 1] * C) * dt;
      X[k] += V[k] * dt; X[k + 1] += V[k + 1] * dt; maior = Math.max(maior, Math.abs(X[k]), Math.abs(X[k + 1]));
      meia[m] = half(X[k]); meia[m + 1] = half(X[k + 1]);
    }
    acordado = maior > .05; tCampo.needsUpdate = true;
  }
  function mover(x, y) {
    const r = palco.getBoundingClientRect(); x -= r.left; y -= r.top;
    if (!rato.on) { rato.ax = x; rato.ay = y; }
    rato.x = x; rato.y = y; rato.on = y > -RAIO && y < r.height + RAIO; luz.x = lim(x / r.width);
  }
  const luz = { x: .3, a: .3 }, soltar = () => { rato.on = false; };
  if (!reduzido) {
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mover(e.clientX, e.clientY); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', soltar);
    const dedo = e => mover(e.touches[0].clientX, e.touches[0].clientY);
    palco.addEventListener('touchstart', dedo, { passive: true }); palco.addEventListener('touchmove', dedo, { passive: true });
    palco.addEventListener('touchend', soltar, { passive: true }); palco.addEventListener('touchcancel', soltar, { passive: true });
  }

  /* ---------- tamanho ---------- */
  let W = 0, H = 0, dpr = 1;
  function medir(forca) {
    const w = palco.clientWidth, h = palco.clientHeight; if (!w) return;
    if (w !== W || h !== H) { W = w; H = h; dpr = Math.min(devicePixelRatio || 1, cel ? (leve ? 1.5 : 2) : 1.75); R.setPixelRatio(dpr); R.setSize(w, h, false); U.uTela.value.set(w, h); criarCampo(w, h); }
    else if (!forca) return;
    for (const p of prontas) p.caixa = p.def.caixa(w, h, p.raz);
    const c = prontas[0].caixa; palco.style.setProperty('--lw', c.w + 'px'); palco.style.setProperty('--cy', c.y + c.w * prontas[0].raz / 2 + 'px');
  }
  new ResizeObserver(() => medir()).observe(palco); medir();

  /* ---------- quadro a quadro ---------- */
  let iA = 0, iB = 0;
  function vestir(l, k) {
    const s = prontas[k]; PASSES.forEach((p, n) => { U['t' + p + l].value = s.tex[n]; }); U['uRaz' + l].value = s.raz; U['uInv' + l].value = s.def.inverte ? 1 : 0; U['uCor' + l].value = s.def.cor ? 1 : 0;
    geo.setAttribute(l === 'A' ? 'position' : 'casaB', s.casa);
  }
  vestir('A', 0); vestir('B', 0);
  if (R.compileAsync) await R.compileAsync(cena, cam); // compila em paralelo, sem segurar a página
  for (const t of prontas[0].tex) { R.initTexture(t); await new Promise(r => setTimeout(r)); }
  R.render(cena, cam);                              // desenho vazio: prepara os dois planos agora, e não no meio da rolagem
  function por(f, zoom) {
    const ult = formas.length - 1, sai = prontas.length > ult ? Math.max(0, f - ult) : 0; f = Math.min(f, prontas.length - 1);
    const a = Math.max(0, Math.floor(f)), m = f < 0 ? 0 : f - a, b = m > 0 ? a + 1 : a;
    if (a !== iA) vestir('A', iA = a); if (b !== iB) vestir('B', iB = b);
    U.uSai.value = sai > 0 ? 1 : 0; U.uPA.value = sai > 0 ? sai * 1.28 : f < 0 ? Math.min(.99, -f) : MEIO * suave(lim(m / .45)); U.uPB.value = m > 0 ? MEIO * suave(lim((1 - m) / .45)) : 2;
    U.uW.value = lim((m - .26) / .5); U.uMorf.value = suave(lim(m / .2));
    planos[1].visible = m > .5; planos[0].visible = m < .5;
    for (const [l, k] of [['A', a], ['B', b]]) { const c = prontas[k].caixa, z = c.w * zoom; U['uCaixa' + l].value.set(c.x - (z - c.w) / 2, c.y - (z - c.w) * prontas[k].raz / 2, z, 0); }
    const lw = prontas[a].caixa.w * (1 - m) + prontas[b].caixa.w * m;
    U.uPx.value = dpr * Math.max(.72, Math.min(1.15, lw / 900 + .2)) * Math.pow(zoom, .6);
  }
  let t0 = 0, antes = 0, f = null, zoom = 1, morto = false, visivel = true, pedido = 0;
  function quadro(agora) {
    if (morto) return; pedido = requestAnimationFrame(quadro);
    if (!visivel || document.hidden || !ativo()) { antes = agora; return; }
    if (!t0) { t0 = agora; antes = agora; }
    const dt = Math.min(.033, (agora - antes) / 1000), s = (agora - t0) / 1000; antes = agora;
    const e = estado(s), z = e.zoom ?? 1;
    if (reduzido) { f = Math.max(0, Math.round(e.f)); zoom = 1; U.uT.value = 4; }
    else {
      const k = 1 - Math.exp(-8 * dt); if (f === null || e.salto) { f = e.f; zoom = z; } else { f += (e.f - f) * k; zoom += (z - zoom) * k; if (Math.abs(e.f - f) < .0006) f = e.f; }
      if (e.giro !== undefined) U.uGiro.value += (e.giro - U.uGiro.value) * k;
      U.uT.value = s; molas(dt);
      const anda = cel ? .5 + .5 * Math.sin(s * .55) : luz.x * .75 + .25 * (.5 + .5 * Math.sin(s * .5)); luz.a += (anda - luz.a) * (1 - Math.exp(-3 * dt));
      U.uLuz.value.set(Math.pow(1 - luz.a, 1.4) * .95, Math.pow(luz.a, 1.4) * .95); U.uAzul.value = 1.05 + .25 * Math.sin(s * .8);
    }
    por(f, zoom); R.render(cena, cam);
  }
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(palco);
  pedido = requestAnimationFrame(quadro);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); morto = true; cancelAnimationFrame(pedido); palco.classList.add('sem3d'); dispatchEvent(new Event('scroll')); });
  // o celular pode desligar o 3D ao trocar de aplicativo e devolver depois: a cena volta de onde estava
  cv.addEventListener('webglcontextrestored', () => { morto = false; palco.classList.remove('sem3d'); medir(true); cancelAnimationFrame(pedido); pedido = requestAnimationFrame(quadro); dispatchEvent(new Event('scroll')); });
  (async () => { for (const fo of formas.slice(1)) { if (fo.espera) await new Promise(r => setTimeout(r, fo.espera)); const p = await preparar(fo); p.caixa = fo.caixa(W, H, p.raz); for (const t of p.tex) { R.initTexture(t); await new Promise(r => setTimeout(r, 30)); } prontas.push(p); } })().catch(e => console.warn('Símbolos:', e));
  return { medir: () => medir(true), get f() { return f; }, get campo() { return X; } };
}
