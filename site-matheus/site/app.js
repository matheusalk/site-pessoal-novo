// Site do Matheus Falkoski: a rolagem conduz os palcos presos, as fotos e o pó.
import { criarPo } from './po.js?v=26';

const q = (s, r = document) => r.querySelector(s), qa = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches, cel = matchMedia('(max-width: 899px)').matches;
const leve = /Instagram|FBAN|FBAV/.test(navigator.userAgent);   // navegador de dentro do Instagram e do Facebook: tem menos memória
const lim = v => Math.min(1, Math.max(0, v)), suave = t => t * t * (3 - 2 * t), faixa = (v, a, b) => lim((v - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;

// WhatsApp do site (55 + DDD + número)
const WHATS = '5551991048158';
const zap = t => `https://wa.me/${WHATS}?text=${encodeURIComponent(t)}`, OI = 'Olá, Matheus! Vim pelo seu site e quero o diagnóstico gratuito.';
for (const l of qa('[data-whats]')) { l.target = '_blank'; l.rel = 'noopener'; l.href = zap(OI); }

// "Seu caso": conta os sinais marcados e mostra o resultado logo abaixo
const casos = qa('.casos button'), resultado = q('.resultado');
const NIVEIS = [
  ['Seu resultado aparece aqui.', 'Marque acima o que acontece no seu negócio hoje.'],
  ['Ponto de atenção.', 'É um sinal isolado. Vale corrigir agora, antes que ele comece a custar venda.'],
  ['Sinal de alerta.', 'Mais de um ponto do caminho até a venda está falhando ao mesmo tempo. Um acaba escondendo o outro.'],
  ['Problema grave.', 'Anúncio, atendimento e números não estão trabalhando juntos. Investir mais agora só aumenta o desperdício.']];
const AREAS = { anuncio: 'os anúncios', atendimento: 'o atendimento', site: 'o site', numeros: 'os números' };
function avaliar() {
  const m = casos.filter(b => b.getAttribute('aria-pressed') === 'true'), n = m.length, nivel = !n ? 0 : n < 3 ? 1 : n < 5 ? 2 : 3, soma = {};
  for (const b of m) soma[b.dataset.area] = (soma[b.dataset.area] || 0) + 1;
  const area = Object.keys(soma).sort((x, y) => soma[y] - soma[x])[0];
  resultado.dataset.nivel = nivel; q('.r-num b').textContent = n; q('.r-num span').textContent = 'de 8 sinais';
  qa('.medidor i').forEach((i, k) => i.classList.toggle('cheio', k < n));
  q('h3', resultado).textContent = NIVEIS[nivel][0]; q('.r-diz').textContent = NIVEIS[nivel][1]; q('.r-area').textContent = n ? `Eu começaria por: ${AREAS[area]}.` : '';
  q('.conta').textContent = !n ? 'Nada marcado ainda' : n > 1 ? `${n} marcados. Role para ver o resultado.` : '1 marcado. Role para ver o resultado.'; q('.conta').classList.toggle('tem', n > 0);
}
casos.forEach(b => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); avaliar(); })); avaliar();

// convite: um motivo só, que libera o botão com a mensagem certa
const motivos = qa('.motivos button'), libera = q('.libera'); libera.tabIndex = -1;
function escolher(b) {
  motivos.forEach(o => { o.setAttribute('aria-checked', o === b); o.tabIndex = o === b ? 0 : -1; });
  libera.href = zap(`${OI}\n\n${b.dataset.msg}`); q('span', libera).textContent = `Falar sobre ${b.dataset.botao}`; libera.classList.add('pronto'); libera.tabIndex = 0;
}
motivos.forEach((b, i) => {
  b.addEventListener('click', () => escolher(b));
  b.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const o = motivos[(i + d + motivos.length) % motivos.length]; o.focus({ preventScroll: true }); escolher(o); } });
});

/* ---------- roteiro da rolagem, em telas ---------- */
const PASSO = 1.05;                                 // quanto cada serviço dura
const AB = { ini: 1.15, get fim() { return this.ini + PASSO * 3 + .55; } };          // chegada da 1ª foto; saída da última
const VI = { frase: i => [.85 + i * .85, 1.45 + i * .85], some: [2.4, 2.95], volta: [3.65, 4.05], abre: [4.45, 5.4], foca: [4.95, 6], troca: [[6.5, 7.2], [7.85, 8.55]], fim: 9.4 };
const NE = qa('.etapas li').length, JO = { passo: .85, lado: [NE * .85 + .05, NE * .85 + 1.05], fim: NE * .85 + 1.7 };

const nav = q('.nav');
const abertura = q('.abertura'), palco = q('.palco'), texto = q('.texto'), role = q('.rolar'), sCena = q('.s-cena'), servicos = qa('.servico'), tracos = qa('.tracos i'), fotos = q('.fotos'), quadros = qa('.fotos picture'), retrato = q('.retrato'), halo = q('.halo');
const viagem = q('.viagem'), vPalco = q('.v-palco'), frestas = qa('.fresta'), mFundo = q('.m-fundo'), dito = q('.dito'), cima = q('.cima'), baixo = q('.baixo'), lCena = q('.l-cena'), lTopo = q('.l-topo'), estacoes = qa('.estacoes li'), lLinha = q('.l-cena .linha-etapas');
const paraquem = q('.paraquem'), jornada = q('.jornada'), eCena = q('.e-cena'), etapas = qa('.etapas li'), eLinha = q('.e-cena .linha-etapas'), convite = q('.convite'), cCena = q('.c-cena'), num = q('.num');
const bPessoa = q('#b-pessoa'), pessoa = q('.pessoa'), gigante = q('.gigante'), final = q('.final'), fPalco = q('.f-palco'), fTexto = q('.f-texto');

const altura = (el, n) => { el.style.height = n * 100 + 'vh'; el.style.height = n * 100 + 'lvh'; };
altura(abertura, AB.fim + 2); altura(viagem, VI.fim + 2); altura(jornada, JO.fim + 2);
const posicao = (el, n) => { el.style.top = n * 100 + 'vh'; el.style.top = n * 100 + 'lvh'; };
posicao(q('#solucoes'), AB.ini); posicao(q('#convite'), JO.lado[1] + .08); posicao(q('#funil'), VI.foca[1]);

let VH = innerHeight, LARG = innerWidth;
function medirTudo() {
  VH = palco.offsetHeight; LARG = palco.offsetWidth;
  bPessoa.style.setProperty('--topo-prende', Math.min(0, innerHeight - bPessoa.offsetHeight) + 'px');
  pos?.medir(); poCaminho?.medir(); poMetodo?.medir(); rolar();
}

// as fotos dos serviços: cada uma vem da direita, para, e sai por baixo enquanto a próxima chega
const chega = t => 1 - Math.pow(1 - t, 3), cai = t => t * t * (.4 + .6 * t); let alvoF = [-1, 0], fS = null, rodando = false;
function moverFotos(b, v) {
  quadros.forEach((el, i) => {
    const e = faixa(b, i - .44, i - .02), s = i === quadros.length - 1 ? faixa(v, .02, .44) : faixa(b, i + .5, i + .9), x = 1 - chega(e), y = cai(s);
    el.style.visibility = e > 0 && s < 1 ? 'visible' : 'hidden';
    if (reduzido) el.style.opacity = +(e > .5 && s < .5); else el.style.transform = `translate3d(${(x * LARG).toFixed(1)}px,${(y * VH).toFixed(1)}px,0) rotate(${(x * 5 - y * 4).toFixed(2)}deg)`;
  });
}
// um leve atraso deixa o movimento macio mesmo na roda do mouse
let relogio = 0;
function deslizar(t) {
  const k = 1 - Math.exp(-11 * Math.min(.05, (t - relogio) / 1000 || .016)); relogio = t;
  fS = fS.map((x, i) => Math.abs(alvoF[i] - x) < .0008 ? alvoF[i] : x + (alvoF[i] - x) * k); moverFotos(...fS);
  rodando = fS.some((x, i) => x !== alvoF[i]); if (rodando) requestAnimationFrame(deslizar);
}
function trocarFotos(b, v) {
  alvoF = [lim((b + .5) / 5) * 5 - .5, lim(v)]; if (reduzido || !fS) { fS = [...alvoF]; moverFotos(...fS); return; }
  if (!rodando && fS.some((x, i) => x !== alvoF[i])) { rodando = true; relogio = performance.now(); requestAnimationFrame(deslizar); }
}

/* ---------- as frases: cada palavra acende com a rolagem ---------- */
const frases = qa('.dito p').map(p => { const l = []; for (const n of [...p.childNodes]) { if (n.nodeType !== 3) { l.push(n); continue; } const f = document.createDocumentFragment(); for (const t of n.textContent.split(/(\s+)/)) { if (!t.trim()) { f.append(t); continue; } const s = document.createElement('span'); s.textContent = t; f.append(s); l.push(s); } n.replaceWith(f); } return l; }), some = q('.some');
function acender(v) {
  frases.forEach((ps, i) => { const k = faixa(v, ...VI.frase(i)) * (ps.length + 1); ps.forEach((s, n) => { s.style.opacity = (.1 + .9 * suave(lim((k - n) / 1.6))).toFixed(3); }); });
  const fora = suave(faixa(v, ...VI.some)) * (1 - suave(faixa(v, ...VI.volta)));           // "some" some, e volta quando eu vou atrás
  if (fora > 0) some.style.opacity = (1 - fora * .97).toFixed(3); some.style.filter = fora > 0 && !reduzido ? `blur(${(fora * 9).toFixed(1)}px)` : '';
}
const marcar = (lista, k) => lista.forEach((li, i) => { li.classList.toggle('agora', i === k); li.classList.toggle('passou', i < k); });

/* ---------- rolagem ---------- */
let fAbertura = 0, fCaminho = -1, zCaminho = 1, fMetodo = -.99, fFinal = -1, gFinal = 0, cobreAbertura = false, metodoVivo = true, caminhoVivo = false, servico = -1;
function rolar() {
  const topos = [abertura, viagem, paraquem, jornada, bPessoa, final].map(e => e.getBoundingClientRect());

  // 1. topo: a foto está inteira; com a rolagem o texto sai e ela se desfaz em pó
  const a = -topos[0].top / VH, sai = lim(a / .42);
  if (!reduzido) { texto.style.opacity = (1 - sai).toFixed(3); texto.style.transform = `translateY(${(-sai * 46).toFixed(1)}px)`; }
  texto.style.visibility = a > .43 ? 'hidden' : ''; role.style.visibility = a > .05 ? 'hidden' : '';

  // 2. serviços: as fotos deslizam e o texto acompanha
  const v = -topos[1].top / VH, b = (a - AB.ini) / PASSO, k = Math.max(0, Math.min(servicos.length - 1, Math.floor(b + .27)));
  fAbertura = faixa(a, .04, .98); halo.style.opacity = (1 - faixa(a, .1, .7)).toFixed(3);
  retrato.style.opacity = palco.classList.contains('sem3d') ? (1 - faixa(a, .1, .6)).toFixed(3) : '';   // sem 3D a foto sai de cena por transparência
  trocarFotos(b, v);
  sCena.classList.toggle('viva', a > AB.ini - .38 && v < .45); sCena.style.opacity = (1 - faixa(v, .22, .5)).toFixed(3);
  if (k !== servico) { servico = k; servicos.forEach((li, i) => { li.classList.toggle('aberto', i === k); q('button', li).setAttribute('aria-current', i === k); }); }
  tracos.forEach((t, i) => t.style.setProperty('--p', lim(b + .27 - i).toFixed(3)));

  // 3. frases: acendem palavra por palavra; depois a tela se abre ao meio e mostra o funil
  const ab = suave(faixa(v, ...VI.abre)), me = suave(faixa(v, .4, .85)), meio = ab * VH / 2;
  lCena.style.clipPath = ab >= 1 ? 'none' : `inset(${((1 - ab) * 50).toFixed(2)}% 0)`;
  frestas.forEach((f, i) => { f.style.visibility = ab > 0 && ab < 1 ? 'visible' : 'hidden'; f.style.transform = `translate3d(0,${(VH / 2 + (i ? meio : -meio)).toFixed(1)}px,0)`; });
  cobreAbertura = v >= 1; abertura.style.visibility = cobreAbertura ? 'hidden' : ''; caminhoVivo = v > VI.abre[0] && topos[2].top > 0;
  vPalco.style.visibility = v > .02 && topos[2].top > 0 ? '' : 'hidden'; viagem.style.pointerEvents = v > .5 ? 'auto' : 'none';
  mFundo.style.opacity = faixa(v, .4, .9).toFixed(3); dito.style.opacity = (me * (1 - faixa(ab, .3, .85))).toFixed(3); dito.style.visibility = ab < 1 ? '' : 'hidden';
  if (ab < 1) { cima.style.transform = `translate3d(0,${((1 - me) * 50 - meio).toFixed(1)}px,0)`; baixo.style.transform = `translate3d(0,${((1 - me) * 50 + meio).toFixed(1)}px,0)`; acender(v); }

  // 4. um caminho: chega de perto, se afasta para ler e se aproxima de novo a cada troca
  const foca = faixa(v, ...VI.foca), t1 = faixa(v, ...VI.troca[0]), t2 = faixa(v, ...VI.troca[1]);
  fCaminho = foca < 1 ? foca - 1 : t1 + t2; zCaminho = 1 + (1 - suave(foca)) * 1.5 + (Math.sin(t1 * Math.PI) + Math.sin(t2 * Math.PI)) * .85;
  const perto = reduzido ? 0 : 1 - suave(faixa(v, ...VI.foca)); lTopo.style.transform = `scale(${(1 + perto * 1.6).toFixed(3)})`; lTopo.style.opacity = (1 - perto).toFixed(3);
  const est = v < VI.foca[1] - .15 ? -1 : t2 > .62 ? 2 : t1 > .62 ? 1 : 0; marcar(estacoes, est);
  const lp = (suave(t1) + suave(t2)) / 2; lLinha.style.setProperty('--p', lp.toFixed(3)); qa('i', lLinha).forEach((n, i) => n.classList.toggle('aceso', est >= 0 && lp >= i / 2 - .01));

  // 6. como funciona: a linha acende; no fim tudo sai para o lado e a tela azul entra pela direita
  const j = -topos[3].top / VH, et = Math.max(0, Math.min(NE - 1, Math.floor(j / JO.passo))), z = faixa(j, ...JO.lado), zs = suave(z);
  fMetodo = j < 0 ? -.99 * (1 - faixa(j, -.6, -.03)) : etapas.slice(1).map((_, i) => i + 1).reduce((t, i) => t + faixa(j, i * JO.passo - .24, i * JO.passo + .16), 0); metodoVivo = z < 1;
  marcar(etapas, et);
  const ep = Math.max(0, fMetodo) / (NE - 1); eLinha.style.setProperty('--p', ep.toFixed(3)); qa('i', eLinha).forEach((n, i) => n.classList.toggle('aceso', j > -.4 && ep >= i / (NE - 1) - .01));
  // cada parte sai um pouco depois da outra; o número (pó) e o texto dele saem juntos
  [[q('.e-topo'), .16], [q('.etapas'), 0], [q('.po', eCena), 0], [eLinha, .26]].forEach(([el, d]) => { el.style.transform = z && !reduzido ? `translate3d(${(-suave(faixa(z, d, d + .72)) * LARG).toFixed(1)}px,0,0)` : ''; });
  convite.style.visibility = z > 0 ? 'visible' : 'hidden'; convite.style.transform = z >= 1 ? 'none' : `translate3d(${((1 - zs) * 100).toFixed(2)}%,0,0)`;
  cCena.style.transform = reduzido || z >= 1 ? '' : `translate3d(${((1 - zs) * 24).toFixed(2)}%,0,0)`;

  // 8. o nome gigante corre atrás da foto
  const pr = pessoa.getBoundingClientRect();
  gigante.style.transform = `translate3d(${(-(1 - (pr.top + pr.height) / (VH + pr.height)) * gigante.offsetWidth * .35).toFixed(1)}px,0,0)`;
  q('.escurece', bPessoa).style.opacity = (lim(1 - topos[5].top / VH) * .55).toFixed(3);

  // 10. final: o pó volta e forma a logo
  const rf = -topos[5].top / VH; gFinal = faixa(rf, -1, 1.6);       // começa assim que a seção aponta embaixo
  fFinal = -.99 * (1 - suave(faixa(gFinal, .6, 1)));
  const ft = suave(faixa(rf, 1.3, 1.75)); fTexto.style.opacity = reduzido ? 1 : ft.toFixed(3); fTexto.style.transform = `translateY(${((1 - ft) * 24).toFixed(1)}px)`;

  const claro = topos[5].top <= 40 ? false : topos[4].top <= 40 ? true : topos[3].top <= 40 ? zs < .85 : topos[2].top <= 40 ? true : false;
  nav.classList.toggle('claro', claro); nav.classList.toggle('rolou', a > .5); nav.classList.toggle('limpo', z > 0 && topos[4].top > 40);
  nav.classList.toggle('fim', rf > 2.02);         // celular: no rodapé a logo grande sobe até o botão, e o do WhatsApp já está na tela
}
let pedido = 0; addEventListener('scroll', () => { pedido ||= requestAnimationFrame(() => { pedido = 0; rolar(); }); }, { passive: true });
servicos.forEach((li, i) => q('button', li).addEventListener('click', () => scrollTo({ top: abertura.offsetTop + (AB.ini + (i + .2) * PASSO) * VH, behavior: reduzido ? 'auto' : 'smooth' })));
for (const d of qa('details')) d.addEventListener('toggle', medirTudo);

/* ---------- linhas soltas: cada volta nasce em outro lugar ---------- */
if (!reduzido) for (const i of qa('.riscos i')) {
  const sorteia = () => { const r = Math.random; i.style.cssText += `;--x:${(8 + r() * 66).toFixed(1)}%;--y:${(8 + r() * 84).toFixed(1)}%;--w:${(9 + r() * r() * 34).toFixed(1)}%;--o:${(.35 + r() * .65).toFixed(2)}`; };
  i.style.setProperty('--d', (4.5 + Math.random() * 6).toFixed(2) + 's'); i.style.setProperty('--a', (-Math.random() * 10).toFixed(2) + 's');
  sorteia(); i.addEventListener('animationiteration', e => { if (e.animationName === 'rastro') sorteia(); });
}
const riscos = q('.riscos');
if (!reduzido) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') riscos.style.translate = `${((e.clientX / innerWidth - .5) * -14).toFixed(1)}px ${((e.clientY / innerHeight - .5) * -10).toFixed(1)}px`; }, { passive: true });

if (!reduzido) html.classList.add('anima');
const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }, { rootMargin: '0px 0px -12% 0px' });
qa('[data-surge]').forEach(el => io.observe(el));

/* ---------- pó de metal ---------- */
let pos, poCaminho, poMetodo;
// maior quadrado que cabe na vaga reservada no desenho da página (offsets ignoram transformações)
function naVaga(vaga, ate, folga) {
  let x = 0, y = 0; for (let e = vaga; e && e !== ate; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
  const w = Math.min(vaga.offsetWidth, vaga.offsetHeight) * folga; return { x: x + (vaga.offsetWidth - w) / 2, y: y + (vaga.offsetHeight - w) / 2, w };
}
const simbolo = (nome, vaga, ate, folga) => ({ nome: `simbolos/${nome}-`, caixa: () => naVaga(vaga, ate, folga) });
const folha = (w, h, cor) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = cor || '#000'; g.fillRect(0, 0, w, h); return [c, g]; };
// números do método: o desenho da fonte vira metal escuro, e o pó troca um pelo outro
const pintarNumero = n => async () => {
  const F = 'italic 400 600px "Instrument Serif"'; await document.fonts.load(F, '1234');
  const w = 480, h = 640, [base, g] = folha(w, h), [azul, z] = folha(w, h), [nada] = folha(4, 4), [alfa, f] = folha(w, h);
  f.font = F; const m = f.measureText('4'), e = h * .96 / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent), u = f.measureText(n);
  f.fillStyle = '#fff'; f.setTransform(e, 0, 0, e, 6 + u.actualBoundingBoxLeft * e, h * .98 - Math.max(0, m.actualBoundingBoxDescent) * e); f.fillText(n, 0, 0);
  const d = g.createLinearGradient(0, 0, w * .5, h); [[0, '#a9aebb'], [.38, '#5a606d'], [.58, '#1e2126'], [.8, '#4a505c'], [1, '#8f96a4']].forEach(p => d.addColorStop(...p)); g.fillStyle = d; g.fillRect(0, 0, w, h);
  const b = z.createLinearGradient(0, h, w * .7, 0); b.addColorStop(0, '#a0a0a0'); b.addColorStop(.45, '#303030'); b.addColorStop(1, '#000'); z.fillStyle = b; z.fillRect(0, 0, w, h);
  return [base, nada, nada, azul, alfa];
};
const vagaL = q('.l-cena .vaga'), fl = cel ? 1 : .94;

for (const im of qa('.fotos img')) im.decode().catch(() => {});
medirTudo();
document.fonts?.ready.then(medirTudo); addEventListener('load', medirTudo); addEventListener('resize', medirTudo);

// o retrato é uma imagem comum, inteira desde o carregamento. O pó só assume quando a rolagem começa, no mesmo lugar e com a mesma cor
let quadros0 = 0;
const abrir = async n => { const i = new Image(); i.src = `assets/retrato-${n}${cel ? '-cel' : ''}.webp?v=24`; await i.decode(); return i; };
criarPo({
  palco, cv: q('.po', palco), cel, leve, reduzido, N: cel ? 70000 : 200000,
  ativo() {
    const f = pos?.f ?? 0, solto = fAbertura > 0 || f > 0; palco.classList.toggle('solto', !!pos && solto && quadros0 > 3);
    return !cobreAbertura && (quadros0++ < 6 || solto && !(fAbertura >= 1 && f >= 1));
  },
  formas: [{ nome: 'retrato', cor: true, inverte: true, imagens: async () => { const [n] = folha(4, 4); return [await abrir('cor'), n, n, n, await abrir('alfa')]; }, caixa: () => ({ x: retrato.offsetLeft, y: retrato.offsetTop, w: retrato.offsetWidth }) }],
  estado: () => ({ f: fAbertura })
}).then(p => { pos = p; window.__po = p; }).catch(e => { console.warn('Topo sem 3D:', e); palco.classList.add('sem3d'); });
Promise.race([Promise.all([retrato.decode().catch(() => {}), document.fonts?.ready]), new Promise(r => setTimeout(r, 1500))]).then(() => requestAnimationFrame(() => html.classList.add('entrou')));

// os outros só nascem quando a pessoa chega perto
const perto = (el, f) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); f().catch(err => console.warn('Sem 3D:', err)); } }, { rootMargin: '100% 0px' }).observe(el);
// o de "Um caminho" nasce com a página parada, logo depois da abertura; se a pessoa correr, nasce ao chegar perto
let nasceu; const nascer = () => nasceu ||= (async () => { poCaminho = await criarPo({
  palco: lCena, cv: q('.po', lCena), cel, leve, reduzido, N: cel ? 60000 : 170000, ativo: () => caminhoVivo,
  formas: ['funil', 'lupa', 'barras'].map(n => simbolo(n, vagaL, lCena, fl)), estado: () => ({ f: fCaminho, zoom: zCaminho })
}); })();
perto(vPalco, nascer);
let comNumeros; const numeros = () => comNumeros ||= (async () => { poMetodo = await criarPo({
  palco: eCena, cv: q('.po', eCena), cel, leve, reduzido, tinta: true, N: cel ? 32000 : 80000, ativo: () => metodoVivo,
  formas: ['1', '2', '3'].map(n => ({ nome: n, imagens: pintarNumero(n), caixa: (w, h, raz) => { let x = 0, y = 0; for (let e = num; e && e !== eCena; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } const nh = Math.min(num.offsetHeight * .94, num.offsetWidth * raz); return { x, y: y + (num.offsetHeight - nh) / 2, w: nh / raz }; } })),
  estado: () => ({ f: fMetodo })
}); eCena.classList.add('compo'); })();
perto(jornada, numeros);
// logo do final: sempre entre o cabeçalho e o texto. Se faltar altura, ela diminui em vez de encostar na frase
function caixaFinal(w, h, raz) {
  const est = w < 900, teto = 78, piso = fTexto.offsetTop - Math.max(16, h * .035), livre = Math.max(40, piso - teto);
  const lw = Math.min(w * (est ? .7 : .4), 680, livre / raz), meia = lw * raz / 2;
  return { x: (w - lw) / 2, y: Math.max(teto, Math.min(h * (est ? .3 : .34) - meia, piso - meia * 2)), w: lw };
}
function medirFinal() {                              // a imagem parada (sem 3D) segue a mesma medida
  const i = q('.logo-parada', fPalco), c = caixaFinal(fPalco.offsetWidth, fPalco.offsetHeight, i.getAttribute('height') / i.getAttribute('width'));
  fPalco.style.setProperty('--lw', c.w + 'px'); fPalco.style.setProperty('--cy', c.y + c.w * i.getAttribute('height') / i.getAttribute('width') / 2 + 'px');
}
let fechou; const fechar = () => fechou ||= criarPo({
  palco: fPalco, cv: q('.po', fPalco), cel, leve, reduzido, volta: true, N: cel ? 50000 : 160000,
  formas: [{ nome: '', caixa: caixaFinal }],
  estado: () => ({ f: fFinal, giro: gFinal })
});
perto(final, fechar);
const vigiaFinal = new ResizeObserver(() => { medirFinal(); fechou?.then(p => p?.medir()).catch(() => {}); }); vigiaFinal.observe(fTexto); vigiaFinal.observe(fPalco); medirFinal();
// com a abertura pronta, as próximas cenas nascem uma de cada vez, nas folgas
const folga = () => new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 1500 }));
if (!leve) setTimeout(async () => { for (const f of [nascer, numeros, fechar]) { await folga(); await f().catch(() => {}); } }, 1800);

// botões de diagnóstico: vão direto para a tela da pergunta e acendem as opções, mesmo para quem já está nela
const lista = q('.motivos'), ancora = q('#convite'); motivos.forEach((b, i) => b.style.setProperty('--i', i));
for (const l of qa('a[href="#convite"]')) l.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); scrollTo({ top: Math.ceil(ancora.getBoundingClientRect().top + scrollY), behavior: 'auto' }); rolar();
  (motivos.find(b => b.getAttribute('aria-checked') === 'true') || motivos[0]).focus({ preventScroll: true });
  lista.classList.remove('chama'); void lista.offsetWidth; lista.classList.add('chama'); setTimeout(() => lista.classList.remove('chama'), 1500);
});

// links internos rolam sem escrever o #trecho no endereço: assim o link copiado ou recarregado abre no topo
for (const l of qa('a[href^="#"]:not([href="#convite"])')) l.addEventListener('click', e => {
  const h = l.getAttribute('href'); if (h.length < 2 || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); scrollTo({ top: Math.ceil(q(h).getBoundingClientRect().top + scrollY), behavior: 'auto' }); rolar();
});
