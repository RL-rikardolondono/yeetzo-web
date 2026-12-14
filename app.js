/* Yeetzo — cliente conectado al servidor propio (yeetzo.onrender.com).
   La cuenta es la de SkyFanz: se entra en SkyFanz y ese permiso se cambia por una sesión de Yeetzo. */
{
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const API = LOCAL ? 'http://127.0.0.1:3999' : 'https://yeetzo.onrender.com';
const SKY = LOCAL ? 'http://127.0.0.1:3998' : 'https://skynet-red.onrender.com';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => { n = +n || 0; return n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' M' : n >= 1e4 ? Math.round(n / 1e3) + ' mil' : n >= 1e3 ? (n / 1e3).toFixed(1).replace('.', ',') + ' mil' : String(n); };
const pesos = n => '$' + (+n).toLocaleString('es-CO');
const hace = f => { const s = (Date.now() - new Date(f)) / 1000; return s < 60 ? 'ahora' : s < 3600 ? 'hace ' + Math.floor(s / 60) + ' min' : s < 86400 ? 'hace ' + Math.floor(s / 3600) + ' h' : 'hace ' + Math.floor(s / 86400) + ' d'; };
const guarda = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
let TOK = lee('zk_tok'), YO = null, COINS = null;
let cfgL = {}; try { cfgL = JSON.parse(lee('zk_cfg') || '{}'); } catch (e) {}
cfgL = { vel: 1, subs: false, autoscroll: false, ...cfgL };
const guardaCfg = () => guarda('zk_cfg', JSON.stringify(cfgL));

async function api(ruta, cuerpo, metodo) {
  const r = await fetch(API + ruta, { method: metodo || (cuerpo !== undefined ? 'POST' : 'GET'), headers: { 'content-type': 'application/json', ...(TOK ? { authorization: 'Bearer ' + TOK } : {}) }, body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && TOK && !/^\/api\/entrar/.test(ruta)) { TOK = null; guarda('zk_tok', null); YO = null; pedirEntrada(); }
  if (!r.ok) { const e = new Error(j.error || 'No pudimos completar la acción.'); e.status = r.status; e.datos = j; throw e; }
  return j;
}
const intenta = fn => async (...a) => { try { return await fn(...a); } catch (e) { toast(e.message); } };
function toast(t) { const e = $('#toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(e._t); e._t = setTimeout(() => e.style.display = 'none', 2600); }
const bg = $('#sheetBg'), sh = $('#sheet');
function abrir(h) { sh.innerHTML = h; bg.classList.add('on'); sh.scrollTop = 0; sh.onclick = null; }
function cerrar() { bg.classList.remove('on'); sh.innerHTML = ''; }
bg.addEventListener('click', e => { if (e.target === bg) cerrar(); });
const necesitaCuenta = () => { if (!YO) { pedirEntrada(); return true; } return false; };

/* ---------- Íconos y piezas ---------- */
const I = {
  heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" fill="#fff" stroke="#fff"/></svg>',
  com: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" fill="#fff"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z" fill="#fff" stroke="#fff"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M14 4l7 7-7 7v-4c-5 0-8 1-11 5 1-6 4-10 11-11z" fill="#fff"/></svg>',
  gift: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#E0A21A"/><text x="12" y="16.3" font-size="10.5" text-anchor="middle" fill="#201400" font-weight="800">SC</text></svg>',
  back: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg>'
};
const SON = { s1: ['Ritmo caribe — Sonido original', '#FF5A7A'], s2: ['Champeta 2027 — DJ Bahía', '#E0A21A'], s3: ['Lo-fi para estudiar', '#8FCBFF'], s4: ['Vallenato remix', '#4A9BE8'], s5: ['Aplausos y risas', '#9BE88F'], s6: ['Cumbia del mar', '#C69BFF'] };
const COL = ['#FF5A7A,#7A1FA2', '#E0A21A,#B2400B', '#8FCBFF,#0B508B', '#4AE8B5,#0B508B', '#C69BFF,#0B508B', '#4A9BE8,#041021'];
const colDe = id => COL[[...String(id || 'x')].reduce((a, c) => a + c.charCodeAt(0), 0) % COL.length];
const av = (u, cls = '') => u ? `<span class="av ${cls}" style="background:linear-gradient(135deg,${colDe(u.id)})">${u.foto ? `<img src="${esc(u.foto)}" alt="">` : esc((u.nombre || u.u || '?')[0].toUpperCase())}</span>` : '';
// Insignias: el creador de Yeetzo lleva marca DORADA + corona (solo él, lo decide el servidor); los verificados pagados, marca azul
const sello = u => !u ? '' : u.creador ? '<span class="ver oro" title="Creador de Yeetzo">✓</span><span class="corona" title="Creador de Yeetzo">👑</span><span class="uno" title="Cuenta número 1 de Yeetzo">1</span>' : u.verif ? '<span class="ver" title="Cuenta verificada">✓</span>' : '';
const uname = u => u ? '@' + esc(u.u) + sello(u) : '';
const rich = t => esc(t).replace(/#([\p{L}\p{N}_]+)/gu, '<a href="#" data-tag="$1">#$1</a>').replace(/@([a-z0-9_.]{3,24})/gi, '<a href="#" data-at="$1">@$1</a>');
const urlVer = u => !u || /^(https?:|blob:|data:)/.test(u) ? u : API + u;
const backBar = t => `<div class="back"><button class="backb" data-back aria-label="Volver">${I.back}</button><span>${esc(t)}</span></div>`;
const vacio = t => `<div class="vacio">${t}</div>`;
function tile(v, extra = '') {
  const m = v.tipo === 'foto' ? `<img src="${esc(urlVer(v.poster || v.url))}" alt="" loading="lazy">` : v.poster ? `<img src="${esc(urlVer(v.poster))}" alt="" loading="lazy">` : `<video src="${esc(urlVer(v.url))}#t=0.5" muted preload="metadata"></video>`;
  return `<button class="tile" data-ver="${esc(v.id)}" style="background:linear-gradient(160deg,${colDe(v.id)})">${m}${extra}<span class="t">${esc((v.texto || '').slice(0, 40))}</span><small>▷ ${fmt(v.vistas)}</small></button>`;
}

/* ---------- Entrar con la cuenta de SkyFanz ---------- */
function pedirEntrada() { $('#entrada').classList.add('on'); }
$('#eMirar').onclick = () => $('#entrada').classList.remove('on');
$('#entrada').addEventListener('click', e => { const b = e.target.closest('[data-ent]'); if (!b) return; $$('[data-ent]').forEach(x => x.classList.toggle('on', x === b)); $('#fEntrar').style.display = b.dataset.ent === 'entrar' ? '' : 'none'; $('#fCrear').style.display = b.dataset.ent === 'crear' ? '' : 'none'; $('#eMsg').textContent = ''; });
async function sky(ruta, cuerpo) {
  const r = await fetch(SKY + ruta, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'No pudimos conectar con su cuenta.'); return j;
}
async function cambiarSesion(tokenSky) {
  const r = await api('/api/entrar', { token: tokenSky });
  TOK = r.token; guarda('zk_tok', TOK); YO = r.yo; COINS = r.coins;
  $('#entrada').classList.remove('on');
  if (r.nuevo && r.sugeridos && r.sugeridos.length) bienvenida(r.sugeridos); else toast('Hola, ' + YO.nombre.split(' ')[0]);
  renderFeed(); contador();
}
$('#fEntrar').onsubmit = async e => {
  e.preventDefault(); $('#eMsg').textContent = '';
  try { const r = await sky('/api/entrar', { correo: $('#eCorreo').value.trim(), clave: $('#eClave').value }); await cambiarSesion(r.token); }
  catch (er) { $('#eMsg').textContent = er.message; }
};
$('#fCrear').onsubmit = async e => {
  e.preventDefault(); $('#eMsg').textContent = '';
  try { await sky('/api/registro/codigo', { correo: $('#cCorreo').value.trim(), u: $('#cU').value.trim().toLowerCase() }); $('#cPaso2').style.display = ''; $('#cEnviar').style.display = 'none'; $('#eMsg').textContent = 'Le enviamos un código al correo.'; }
  catch (er) { $('#eMsg').textContent = er.message; }
};
$('#cListo').onclick = async () => {
  $('#eMsg').textContent = '';
  try {
    const r = await sky('/api/registro', { correo: $('#cCorreo').value.trim(), codigo: $('#cCodigo').value.trim(), clave: $('#cClave').value,
      datos: { nombre: $('#cNombre').value.trim(), u: $('#cU').value.trim().toLowerCase(), nac: $('#cNac').value, ciudad: $('#cCiudad').value.trim(), tipo: 'persona' } });
    await cambiarSesion(r.token);
  } catch (er) { $('#eMsg').textContent = er.message; }
};
function bienvenida(sug) {
  abrir(`<h3>Bienvenido a Yeetzo</h3><p style="text-align:center">Estas personas que usted sigue en SkyFanz ya están aquí. ¿Quiere seguirlas también?</p>
  ${sug.slice(0, 8).map(u => `<div class="urow">${av(u, 's')}<div class="grow"><b>${uname(u)}</b><div class="mini">${esc(u.nombre)}</div></div></div>`).join('')}
  <div class="row"><button class="btn ghost grow" id="obNo">Ahora no</button><button class="btn grow" id="obSi">Seguir a todas</button></div>`);
  sh.onclick = intenta(async e => {
    if (e.target.id === 'obSi') { await api('/api/seguir-varios', { ids: sug.map(u => u.id) }); toast('Listo'); }
    if (e.target.id === 'obSi' || e.target.id === 'obNo') { cerrar(); renderFeed(); }
  });
}

/* ---------- Inicio (feed) ---------- */
let filtro = 'parati', lista = [], vistos = [], cargando = false, fin = false;
async function cargarFeed(mas) {
  if (cargando) return; cargando = true;
  try {
    if (!mas) vistos = [];
    const r = await api('/api/feed?tipo=' + filtro + (filtro === 'parati' ? '&vistos=' + vistos.slice(-150).join(',') : ''));
    const nuevos = r.videos.filter(v => !lista.some(x => x.id === v.id));
    if (!mas) lista = nuevos; else lista.push(...nuevos);
    nuevos.forEach(v => vistos.push(v.id)); fin = !nuevos.length || filtro !== 'parati';
  } finally { cargando = false; }
}
async function renderFeed() {
  const f = $('#feed');
  if ((filtro !== 'parati') && !YO) { f.innerHTML = vacio('Entre con su cuenta para ver a quienes sigue.<br><br><button class="btn" data-entrar>Entrar</button>'); return; }
  try { await cargarFeed(false); } catch (e) { f.innerHTML = vacio(esc(e.message) + '<br><br><button class="btn" data-ir="parati">Reintentar</button>'); return; }
  f.innerHTML = (filtro === 'amigos' ? '<div id="histFila"></div>' : '') + (lista.length ? lista.map(clipHTML).join('') :
    vacio(filtro === 'parati' ? 'Todavía no hay videos. ¡Sea el primero en publicar!<br><br><button class="btn" data-crear>Publicar un video</button>' : 'Aquí aparecerán los videos de quienes sigue.<br><br><button class="btn" data-ir="parati">Ver «Para ti»</button>'));
  if (filtro === 'amigos') pintarHistorias();
  f.scrollTop = 0; observar();
}
function clipHTML(v) {
  const s = SON[v.sonido], p = v.producto;
  const media = v.tipo === 'foto' ? `<img class="ph" src="${esc(urlVer(v.url))}" alt="" style="filter:${esc(v.filtro)}">` : `<video src="${esc(urlVer(v.url))}" ${v.poster ? `poster="${esc(urlVer(v.poster))}"` : ''} loop playsinline muted preload="metadata" style="filter:${esc(v.filtro)}"></video>`;
  return `<article class="clip" data-id="${esc(v.id)}">${media}<div class="shade"></div>
  ${v.overlay ? `<div class="overlay">${esc(v.overlay)}</div>` : ''}
  <button class="pill" data-a="sonar" style="position:absolute;top:100px;left:14px;z-index:3">🔇 Sonido</button>
  ${cfgL.vel !== 1 ? `<span class="pill speed">${cfgL.vel}x</span>` : ''}
  <div class="meta">
   ${v.yoRepost ? '<div class="mini" style="color:#fff">↻ Usted lo reposteó</div>' : ''}${v.duo_de ? '<span class="tag lista">Dúo</span>' : ''}${v.union_de ? '<span class="tag lista">Unido</span>' : ''}
   <div class="u" data-perfil="${esc(v.autor.id)}">${uname(v.autor)} <small class="mini">· ${hace(v.creado)}</small></div>
   <p>${rich(v.texto)}</p>
   ${s ? `<div class="snd" data-sonido="${v.sonido}">♪ <span>${esc(s[0])}</span></div>` : ''}
   ${p ? `<button class="prod" data-prod="${esc(p.id)}">🛍 ${esc(p.nombre)} · <b>${pesos(p.precio)}</b></button>` : ''}
  </div>
  <div class="rail">
   <button data-a="seguir" aria-label="Perfil">${av(v.autor)}${v.yoSigo || v.mio ? '' : '<span class="plus">+</span>'}</button>
   <button data-a="like" class="${v.yoLike ? 'liked' : ''}" aria-label="Me gusta">${I.heart}<span>${fmt(v.likes)}</span></button>
   <button data-a="com" aria-label="Comentarios">${I.com}<span>${fmt(v.coms)}</span></button>
   <button data-a="save" class="${v.yoGuardo ? 'saved' : ''}" aria-label="Favoritos">${I.save}<span>${v.yoGuardo ? 'Guardado' : 'Guardar'}</span></button>
   ${v.mio ? '' : `<button data-a="regalo" aria-label="Regalar SkyCoins">${I.gift}<span>Regalo</span></button>`}
   <button data-a="share" aria-label="Compartir">${I.share}<span>${fmt(v.shares)}</span></button>
   ${s ? `<button data-sonido="${v.sonido}" aria-label="Sonido"><span class="disc"><i style="background:${s[1]}"></i></span></button>` : ''}
  </div><div class="prog"><i></i></div></article>`;
}
let io, actual = null, sonido = false;
function observar() {
  if (io) io.disconnect();
  io = new IntersectionObserver(es => es.forEach(e => {
    const c = e.target, vd = c.querySelector('video');
    if (e.isIntersecting) { actual = c; c._t0 = performance.now(); if (vd) { vd.muted = !sonido; vd.playbackRate = cfgL.vel; vd.play().catch(() => {}); } api('/api/videos/' + c.dataset.id + '/vista', {}).catch(() => {});
      if (c === $$('#feed .clip').slice(-3)[0] && filtro === 'parati' && !fin) cargarFeed(true).then(agregarNuevos).catch(() => {}); }
    else { if (vd) vd.pause(); if (actual === c) actual = null; }
  }), { threshold: .6 });
  $$('#feed .clip').forEach(c => io.observe(c));
}
function agregarNuevos() { const ya = new Set($$('#feed .clip').map(c => c.dataset.id)); const f = $('#feed'); lista.filter(v => !ya.has(v.id)).forEach(v => { const d = document.createElement('div'); d.innerHTML = clipHTML(v); const n = d.firstElementChild; f.appendChild(n); io.observe(n); }); }
(function tick() {
  if (actual && $('#feed').classList.contains('on') && !bg.classList.contains('on')) {
    const vd = actual.querySelector('video'), bar = actual.querySelector('.prog i'), v = lista.find(x => x.id === actual.dataset.id);
    if (vd && vd.duration) {
      const a = v && v.ini || 0, b = v && v.fin > a ? v.fin : vd.duration;
      if (vd.currentTime < a - .2 || vd.currentTime > b) { vd.currentTime = a; if (cfgL.autoscroll && !vd.paused) $('#feed').scrollBy({ top: $('#feed').clientHeight, behavior: 'smooth' }); }
      if (bar) bar.style.width = ((vd.currentTime - a) / (b - a) * 100) + '%';
    }
  }
  requestAnimationFrame(tick);
})();
function reemplazar(v) { const i = lista.findIndex(x => x.id === v.id); if (i >= 0) lista[i] = v; const el = $(`.clip[data-id="${CSS.escape(v.id)}"]`); if (!el) return; const d = document.createElement('div'); d.innerHTML = clipHTML(v); const n = d.firstElementChild; const vo = el.querySelector('video'), vn = n.querySelector('video'); if (vo && vn) { vn.currentTime = vo.currentTime; } el.replaceWith(n); io.observe(n); if (vn && actual === el) { actual = n; vn.muted = !sonido; vn.play().catch(() => {}); } }
const vDe = id => lista.find(x => x.id === id);
const like = intenta(async (id, on) => { const v = vDe(id); if (!v || necesitaCuenta()) return; const r = await api(`/api/videos/${id}/like`, on ? { on: true } : {}); reemplazar({ ...v, likes: r.likes, yoLike: r.yoLike }); });
$('#feed').addEventListener('click', e => {
  if (e.target.closest('[data-entrar]')) return pedirEntrada();
  if (e.target.closest('[data-crear]')) return go('crear');
  const ir = e.target.closest('[data-ir]'); if (ir) return setFiltro(ir.dataset.ir);
  const clip = e.target.closest('.clip'); if (!clip) return; const id = clip.dataset.id, v = vDe(id);
  const b = e.target.closest('button[data-a]');
  if (!b) {
    if (e.target.closest('a,[data-perfil],[data-sonido],[data-prod]')) return;
    const now = Date.now();
    if (clip._last && now - clip._last < 300) { clearTimeout(clip._tm); like(id, true); const r = clip.getBoundingClientRect(), p = document.createElement('span'); p.className = 'pop'; p.textContent = '❤'; p.style.left = (e.clientX - r.left - 45) + 'px'; p.style.top = (e.clientY - r.top - 60) + 'px'; clip.appendChild(p); setTimeout(() => p.remove(), 800); }
    else clip._tm = setTimeout(() => { const vd = clip.querySelector('video'); if (vd) { vd.paused ? vd.play() : vd.pause(); clip.classList.toggle('paused', vd.paused); } }, 300);
    clip._last = now; return;
  }
  const a = b.dataset.a;
  if (a === 'sonar') { sonido = !sonido; $$('#feed video').forEach(x => x.muted = true); const vd = clip.querySelector('video'); if (vd) vd.muted = !sonido; $$('[data-a="sonar"]').forEach(x => x.textContent = sonido ? '🔊 Sonido' : '🔇 Sonido'); }
  if (a === 'like') like(id);
  if (a === 'save') guardarEn(v);
  if (a === 'seguir') { if (v.mio) return go('perfil'); if (!v.yoSigo) seguir(v.autor.id).then(s => { if (s != null) lista.filter(x => x.autor.id === v.autor.id).forEach(x => reemplazar({ ...x, yoSigo: s })); }); else verPerfil(v.autor.id); }
  if (a === 'com') abrirComentarios(v);
  if (a === 'regalo') abrirRegalo(v.autor, { video: v.id });
  if (a === 'share') abrirShare(v);
});
let lp; $('#feed').addEventListener('pointerdown', e => { const c = e.target.closest('.clip'); if (!c || e.button !== 0 || e.target.closest('button,a')) return; clearTimeout(lp); lp = setTimeout(() => { lp = null; if (!bg.classList.contains('on') && $('#feed').classList.contains('on')) abrirOpciones(vDe(c.dataset.id)); }, 600); });
['pointerup', 'pointercancel', 'pointermove'].forEach(t => $('#feed').addEventListener(t, () => { if (lp) clearTimeout(lp); }));
$('#feed').addEventListener('contextmenu', e => { const c = e.target.closest('.clip'); if (c) { e.preventDefault(); abrirOpciones(vDe(c.dataset.id)); } });
addEventListener('keydown', e => { if (e.key === 'Escape') { cerrar(); cerrarStory(); } if (!$('#feed').classList.contains('on') || bg.classList.contains('on') || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); $('#feed').scrollBy({ top: (e.key === 'ArrowDown' ? 1 : -1) * $('#feed').clientHeight, behavior: 'smooth' }); } });

/* clics globales */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tag]'); if (t) { e.preventDefault(); cerrar(); return verTag(t.dataset.tag); }
  const at = e.target.closest('[data-at]'); if (at) { e.preventDefault(); cerrar(); return verPerfil(at.dataset.at); }
  const pf = e.target.closest('[data-perfil]'); if (pf) { cerrar(); return verPerfil(pf.dataset.perfil); }
  const so = e.target.closest('[data-sonido]'); if (so) { cerrar(); return verSonido(so.dataset.sonido); }
  const pr = e.target.closest('[data-prod]'); if (pr) return verProducto(pr.dataset.prod);
  const vv = e.target.closest('[data-ver]'); if (vv) { cerrar(); return verVideo(vv.dataset.ver); }
  if (e.target.closest('[data-back]')) go(prev);
});
const verVideo = intenta(async id => { let v = vDe(id); if (!v) { v = (await api('/api/videos/' + id)).video; lista.unshift(v); } go('feed'); if (!$(`.clip[data-id="${CSS.escape(id)}"]`)) { const d = document.createElement('div'); d.innerHTML = clipHTML(v); $('#feed').prepend(d.firstElementChild); observar(); } $(`.clip[data-id="${CSS.escape(id)}"]`).scrollIntoView(); });

/* opciones del video */
function abrirOpciones(v) {
  if (!v) return;
  abrir(`<h3>Opciones</h3>
  <div class="row" style="justify-content:space-between"><span>Velocidad</span><div class="chips" style="margin:0">${[0.5, 1, 1.5, 2].map(x => `<button class="chip ${cfgL.vel === x ? 'on' : ''}" data-vel="${x}">${x}x</button>`).join('')}</div></div>
  <label class="toggle"><span class="grow">Pasar al siguiente video solo</span><input type="checkbox" class="sw" id="oAuto" ${cfgL.autoscroll ? 'checked' : ''}></label>
  <button class="opt" data-o="noint">🚫 No me interesa</button><button class="opt" data-o="guardar">▤ Guardar en una colección</button>
  ${v.tipo === 'video' ? '<button class="opt" data-o="desc">⬇ Descargar</button>' : ''}<button class="opt" data-o="den">⚑ Denunciar</button>
  ${v.mio ? '<button class="opt" data-o="borrar">🗑 Eliminar mi video</button>' : `<button class="opt" data-o="bloq">⛔ Bloquear a @${esc(v.autor.u)}</button>`}`);
  sh.onclick = intenta(async e => {
    const x = e.target.closest('[data-vel]'); if (x) { cfgL.vel = +x.dataset.vel; guardaCfg(); $$('#sheet [data-vel]').forEach(c => c.classList.toggle('on', c === x)); $$('#feed video').forEach(y => y.playbackRate = cfgL.vel); return; }
    const o = e.target.closest('[data-o]'); if (!o) return; const w = o.dataset.o;
    if (w === 'noint') { lista = lista.filter(y => y.id !== v.id); $(`.clip[data-id="${CSS.escape(v.id)}"]`)?.remove(); cerrar(); toast('Le mostraremos menos videos como este'); }
    if (w === 'guardar') guardarEn(v, true);
    if (w === 'desc') { const a = document.createElement('a'); a.href = urlVer(v.url); a.download = 'yeetzo-' + v.id + '.mp4'; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); cerrar(); }
    if (w === 'den') denunciar(v);
    if (w === 'bloq') { if (necesitaCuenta()) return; await api(`/api/usuarios/${v.autor.id}/bloquear`, {}); cerrar(); toast('Bloqueó a @' + v.autor.u); renderFeed(); }
    if (w === 'borrar') { await api(`/api/videos/${v.id}/borrar`, {}); cerrar(); toast('Video eliminado'); renderFeed(); }
  });
  $('#oAuto').onchange = e => { cfgL.autoscroll = e.target.checked; guardaCfg(); };
}
function denunciar(v) {
  if (necesitaCuenta()) return;
  abrir(`<h3>Denunciar</h3>${['Contenido violento', 'Acoso o bullying', 'Información falsa', 'Desnudos o contenido sexual', 'Involucra a menores', 'Estafa o fraude', 'Discurso de odio', 'Otro'].map(r => `<button class="opt" data-den="${r}">${r}</button>`).join('')}`);
  sh.onclick = intenta(async e => { const d = e.target.closest('[data-den]'); if (d) { await api(`/api/videos/${v.id}/denunciar`, { motivo: d.dataset.den }); cerrar(); toast('Gracias. Revisaremos su denuncia'); } });
}
function guardarEn(v, forzar) {
  if (!v || necesitaCuenta()) return;
  if (v.yoGuardo && !forzar) { api(`/api/videos/${v.id}/guardar`, {}).then(() => { reemplazar({ ...v, yoGuardo: false }); toast('Quitado de favoritos'); }).catch(e => toast(e.message)); return; }
  const cols = [...new Set(['Favoritos', ...(JSON.parse(lee('zk_cols') || '[]'))])];
  abrir(`<h3>Guardar en favoritos</h3>${cols.map(n => `<button class="opt" data-col="${esc(n)}">▤ ${esc(n)}</button>`).join('')}
  <form id="fCol" class="row" style="margin-top:10px"><input id="nCol" placeholder="Nueva colección" maxlength="40" aria-label="Nueva colección"><button class="btn">Crear</button></form>`);
  const g = intenta(async n => { await api(`/api/videos/${v.id}/guardar`, { coleccion: n }); cerrar(); reemplazar({ ...v, yoGuardo: true }); toast('Guardado en «' + n + '»'); });
  sh.onclick = e => { const c = e.target.closest('[data-col]'); if (c) g(c.dataset.col); };
  $('#fCol').onsubmit = ev => { ev.preventDefault(); const n = $('#nCol').value.trim(); if (!n) return; guarda('zk_cols', JSON.stringify([...cols.filter(x => x !== 'Favoritos'), n])); g(n); };
}
const seguir = async id => { if (necesitaCuenta()) return null; try { const r = await api(`/api/usuarios/${id}/seguir`, {}); toast(r.yoSigo ? 'Ahora lo sigue' : 'Dejó de seguirlo'); return r.yoSigo; } catch (e) { toast(e.message); return null; } };

/* ---------- Comentarios ---------- */
async function abrirComentarios(v, orden = 'relevantes') {
  let r; try { r = await api(`/api/videos/${v.id}/comentarios?orden=${orden}`); } catch (e) { return toast(e.message); }
  const cm = (c, raiz) => `<div class="com ${raiz ? '' : 'rep'}">${av(c.autor, 'xs')}<div class="txt"><b class="mini" data-perfil="${esc(c.autor.id)}">${esc(c.autor.u)}${c.esCreador ? ' · Creador' : ''}</b><div>${rich(c.texto)}</div><div class="mini">${hace(c.creado)} ${raiz ? `· <button class="mini" data-resp="${esc(c.id)}" data-u="${esc(c.autor.u)}">Responder</button>` : ''} ${c.mio || v.mio ? `· <button class="mini" data-bcom="${esc(c.id)}">Eliminar</button>` : ''}</div></div><button class="lk ${c.yoLike ? 'on' : ''}" data-cl="${esc(c.id)}">♥<span>${c.likes}</span></button></div>`;
  abrir(`<h3>${fmt(r.total)} comentarios</h3>
  <div class="chips" style="justify-content:center;margin-top:-4px"><button class="chip ${orden === 'relevantes' ? 'on' : ''}" data-ord="relevantes">Relevantes</button><button class="chip ${orden === 'recientes' ? 'on' : ''}" data-ord="recientes">Recientes</button></div>
  <div>${r.comentarios.map(c => cm(c, 1) + c.respuestas.map(x => cm(x)).join('')).join('') || '<p class="mini" style="text-align:center">Sea el primero en comentar</p>'}</div>
  ${r.cerrados ? '<p class="mini" style="text-align:center">Los comentarios están desactivados.</p>' : r.soloAmigos ? `<p class="mini" style="text-align:center">Solo los amigos de ${uname(v.autor)} pueden comentar.</p>` : `<form id="fCom" class="row" style="margin-top:10px;position:sticky;bottom:0;background:var(--sur);padding-top:6px"><input id="tCom" placeholder="Agregue un comentario…" maxlength="500" aria-label="Comentario" autocomplete="off"><button class="btn">Enviar</button></form>`}`);
  let padre = null;
  sh.onclick = intenta(async e => {
    const o = e.target.closest('[data-ord]'); if (o) return abrirComentarios(v, o.dataset.ord);
    const rp = e.target.closest('[data-resp]'); if (rp) { padre = rp.dataset.resp; $('#tCom').placeholder = 'Respondiendo a @' + rp.dataset.u; $('#tCom').focus(); return; }
    const l = e.target.closest('[data-cl]'); if (l) { if (necesitaCuenta()) return; await api(`/api/comentarios/${l.dataset.cl}/like`, {}); return abrirComentarios(v, orden); }
    const bc = e.target.closest('[data-bcom]'); if (bc) { await api(`/api/comentarios/${bc.dataset.bcom}/borrar`, {}); reemplazar({ ...v, coms: Math.max(0, v.coms - 1) }); v = vDe(v.id) || v; return abrirComentarios(v, orden); }
  });
  const f = $('#fCom'); if (f) f.onsubmit = intenta(async ev => { ev.preventDefault(); if (necesitaCuenta()) return; const t = $('#tCom').value.trim(); if (!t) return; await api(`/api/videos/${v.id}/comentarios`, { texto: t, padre }); reemplazar({ ...v, coms: v.coms + 1 }); v = vDe(v.id) || v; abrirComentarios(v, orden); });
}

/* ---------- Regalos y billetera ---------- */
const REG = [['rosa', '🌹', 'Rosa', 1], ['aplauso', '👏', 'Aplauso', 5], ['fiesta', '🎉', 'Fiesta', 10], ['cafe', '☕', 'Café', 30], ['leon', '🦁', 'León', 50], ['cohete', '🚀', 'Cohete', 100], ['copa', '🏆', 'Copa', 300], ['diamante', '💎', 'Diamante', 1000]];
async function abrirRegalo(u, ctx, alEnviar) {
  if (necesitaCuenta()) return;
  if (COINS == null) try { COINS = (await api('/api/yo')).coins; } catch (e) {}
  let sel = 0;
  const pint = () => {
    abrir(`<h3>Regalar a ${uname(u)}</h3><p class="mini" style="text-align:center">Saldo: <span class="coin"></span> <b>${(COINS ?? 0).toLocaleString('es-CO')}</b> SkyCoins (los mismos de SkyFanz)</p>
    <div class="gifts">${REG.map((g, i) => `<button class="gift ${i === sel ? 'on' : ''}" data-g="${i}"><b>${g[1]}</b>${g[2]}<div class="mini">${g[3]} SC</div></button>`).join('')}</div>
    <div class="row" style="margin-top:14px"><button class="btn ghost" data-rec>Recargar</button><button class="btn grow" id="enviarRegalo">Enviar ${REG[sel][2]}</button></div>`);
    sh.onclick = intenta(async e => {
      const g = e.target.closest('[data-g]'); if (g) { sel = +g.dataset.g; return pint(); }
      if (e.target.closest('[data-rec]')) return recargar();
      if (e.target.id === 'enviarRegalo') { const r = await api('/api/regalo', { para: u.id, regalo: REG[sel][0], ...ctx }); COINS = r.saldo; cerrar(); toast('Envió ' + REG[sel][1] + ' ' + REG[sel][2]); alEnviar && alEnviar(REG[sel]); }
    });
  }; pint();
}
async function recargar() {
  if (necesitaCuenta()) return;
  if (YO.teen) return toast('Las compras son para mayores de 18 años.');
  const r = await api('/api/billetera').catch(e => (toast(e.message), null)); if (!r) return;
  abrir(`<h3>Recargar SkyCoins</h3><p class="mini" style="text-align:center">Se suman a su saldo de SkyFanz y Yeetzo. Pago seguro con Bold (PSE, Nequi, tarjeta).</p>
  <div class="gifts">${r.paquetes.map(p => `<button class="gift" data-r="${p.k}"><b><span class="coin" style="width:26px;height:26px"></span></b>${p.coins.toLocaleString('es-CO')}<div class="mini">${pesos(p.valor)}</div></button>`).join('')}</div>`);
  sh.onclick = intenta(async e => { const b = e.target.closest('[data-r]'); if (!b) return; const p = await api('/api/recarga', { paquete: b.dataset.r }); pagarBold(p); });
}
function pagarBold(p) {
  guarda('zk_ped', p.id);
  abrir(`<h3>Pagar con Bold</h3><p style="text-align:center">Valor: <b>${pesos(p.firma.amount)}</b></p><p class="mini" style="text-align:center">${esc(p.firma.description)}</p><div class="giro" id="bGiro"></div>`);
  const s = document.createElement('script'); s.src = 'https://checkout.bold.co/library/boldPaymentButton.js';
  s.onload = () => { try { const f = p.firma; const b = new window.BoldCheckout({ orderId: f.orderId, currency: f.currency, amount: f.amount, apiKey: f.apiKey, integritySignature: f.signature, description: f.description, redirectionUrl: f.redirectionUrl }); b.open(); } catch (e) { toast('No se pudo abrir Bold'); } };
  s.onerror = () => toast('No se pudo cargar Bold. Revise su conexión.');
  document.head.appendChild(s);
}
async function revisarRegresoBold() {
  const ref = new URLSearchParams(location.search).get('bold-order-id'); const pid = lee('zk_ped');
  if (!ref && !pid) return;
  history.replaceState(null, '', location.pathname);
  abrir(`<h3>Confirmando su pago…</h3><div class="giro"></div><p class="mini" style="text-align:center">Bold nos está avisando. No cierre esta ventana.</p>`);
  for (let i = 0; i < 30; i++) {
    try { const r = ref ? await api('/api/bold/volver?ref=' + encodeURIComponent(ref)) : await api('/api/pedido/' + pid);
      if (r.estado === 'aplicado') { guarda('zk_ped', null); cerrar(); toast('¡Pago confirmado!'); COINS = null; return; }
      if (r.estado === 'revisar') { guarda('zk_ped', null); cerrar(); return toast('Su pago quedó en revisión. Escríbanos por Vokkia.'); } } catch (e) {}
    await new Promise(r => setTimeout(r, 4000));
  }
  cerrar(); toast('Bold aún no confirma. Si pagó, se aplicará solo en unos minutos.');
}

/* ---------- Compartir ---------- */
function abrirShare(v) {
  const link = location.origin + location.pathname + '#v=' + v.id;
  abrir(`<h3>Compartir</h3>
  <div class="share">
   <button data-s="rep"><i>${v.yoRepost ? '✓' : '↻'}</i>${v.yoRepost ? 'Quitar repost' : 'Repostear'}</button>
   ${v.duo ? '<button data-s="duo"><i>◫</i>Dúo</button><button data-s="unir"><i>✂</i>Unir</button>' : ''}
   <button data-s="copiar"><i>🔗</i>Copiar enlace</button>
   <button data-s="dm"><i>✉</i>Enviar</button>
   <a href="https://vokkia.com/?compartir=${encodeURIComponent(link)}" target="_blank" rel="noopener" data-s="fuera" style="display:flex;flex-direction:column;align-items:center;gap:6px;color:inherit;text-decoration:none"><i style="width:50px;height:50px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:22px;background:var(--sur2);border:1px solid var(--line)">💬</i>Vokkia</a>
   <a href="https://skyfanz.com/?compartir=${encodeURIComponent(link)}" target="_blank" rel="noopener" data-s="fuera" style="display:flex;flex-direction:column;align-items:center;gap:6px;color:inherit;text-decoration:none"><i style="width:50px;height:50px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:22px;background:var(--sur2);border:1px solid var(--line)">✦</i>SkyFanz</a>
  </div>`);
  sh.onclick = intenta(async e => {
    const b = e.target.closest('[data-s]'); if (!b) return; const s = b.dataset.s;
    if (s !== 'copiar' && s !== 'fuera' && necesitaCuenta()) return;
    if (s === 'fuera') { api(`/api/videos/${v.id}/compartido`, {}).catch(() => {}); return; }
    if (s === 'rep') { const r = await api(`/api/videos/${v.id}/repost`, {}); cerrar(); reemplazar({ ...v, yoRepost: r.yoRepost }); toast(r.yoRepost ? 'Reposteado' : 'Repost quitado'); }
    if (s === 'duo' || s === 'unir') { cerrar(); crear.modo = s; crear.de = v; go('crear'); }
    if (s === 'copiar') { api(`/api/videos/${v.id}/compartido`, {}).catch(() => {}); try { await navigator.clipboard.writeText(link); toast('Enlace copiado'); } catch (er) { toast(link); } }
    if (s === 'dm') { const r = await api('/api/chats'); abrir(`<h3>Enviar a</h3>${r.chats.map(c => `<button class="urow" style="width:100%;text-align:left" data-env="${esc(c.con.id)}">${av(c.con, 's')}<b class="grow">${uname(c.con)}</b></button>`).join('') || '<p class="mini" style="text-align:center">Aún no tiene conversaciones. Escriba desde el perfil de una persona.</p>'}`);
      sh.onclick = intenta(async ev => { const en = ev.target.closest('[data-env]'); if (en) { await api('/api/chats/' + en.dataset.env, { video: v.id, texto: '' }); cerrar(); toast('Enviado'); } }); }
  });
}

/* ---------- Historias ---------- */
let HIST = [], sv = { i: 0, j: 0, t: null };
async function pintarHistorias() {
  if (!YO) return; try { HIST = (await api('/api/historias')).historias; } catch (e) { return; }
  const vistas = new Set(JSON.parse(lee('zk_hv') || '[]'));
  const f = $('#histFila'); if (!f) return;
  f.outerHTML = `<div class="stories" id="histFila"><button class="story" data-nhist>${av(YO, 's')}Su historia</button>${HIST.map((h, i) => `<button class="story ${h.items.every(x => vistas.has(x.id)) ? 'vista' : ''}" data-story="${i}">${av(h.autor, 's')}${esc(h.autor.u.slice(0, 9))}</button>`).join('')}</div>`;
}
$('#feed').addEventListener('click', e => { const s = e.target.closest('[data-story]'); if (s) verStory(+s.dataset.story); if (e.target.closest('[data-nhist]')) { crear.modo = 'historia'; go('crear'); } });
function verStory(i) { sv = { i, j: 0 }; $('#storyV').classList.add('on'); pintaStory(); }
function pintaStory() {
  const s = HIST[sv.i]; if (!s) return cerrarStory(); const it = s.items[sv.j];
  const vistas = new Set(JSON.parse(lee('zk_hv') || '[]')); vistas.add(it.id); guarda('zk_hv', JSON.stringify([...vistas].slice(-500)));
  $('#storyV').innerHTML = `<div class="bars2">${s.items.map((_, j) => `<i><b style="width:${j < sv.j ? 100 : 0}%"></b></i>`).join('')}</div>
  ${it.tipo === 'video' ? `<video src="${esc(urlVer(it.url))}" autoplay playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></video>` : `<img src="${esc(urlVer(it.url))}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`}
  ${it.texto ? `<div class="overlay">${esc(it.texto)}</div>` : ''}
  <div class="row" style="position:absolute;top:22px;left:12px;right:12px;z-index:3">${av(s.autor, 'xs')}<b class="grow">${esc(s.autor.u)}</b><span class="mini">${hace(it.creado)}</span><button class="ico" id="svX" aria-label="Cerrar">✕</button></div>
  ${s.autor.id !== YO.id ? `<form id="svF" class="row" style="position:absolute;left:12px;right:12px;bottom:16px;z-index:3"><input id="svT" placeholder="Responder a ${esc(s.autor.u)}…" aria-label="Responder"><button class="btn">Enviar</button></form>` : ''}
  <button id="svP" aria-label="Anterior" style="position:absolute;left:0;top:70px;bottom:80px;width:30%"></button><button id="svN" aria-label="Siguiente" style="position:absolute;right:0;top:70px;bottom:80px;width:70%"></button>`;
  const b = $$('#storyV .bars2 b')[sv.j]; b.style.transition = 'width 6s linear'; requestAnimationFrame(() => requestAnimationFrame(() => b.style.width = '100%'));
  clearTimeout(sv.t); sv.t = setTimeout(sigStory, 6000);
  $('#svX').onclick = cerrarStory; $('#svN').onclick = sigStory; $('#svP').onclick = () => { if (sv.j > 0) sv.j--; else if (sv.i > 0) { sv.i--; sv.j = 0; } pintaStory(); };
  const f = $('#svF'); if (f) { $('#svT').onfocus = () => clearTimeout(sv.t); f.onsubmit = intenta(async e => { e.preventDefault(); const t = $('#svT').value.trim(); if (!t) return; await api('/api/chats/' + s.autor.id, { texto: 'Respondió a su historia: ' + t }); toast('Respuesta enviada'); sigStory(); }); }
}
function sigStory() { const s = HIST[sv.i]; if (!s) return cerrarStory(); if (sv.j < s.items.length - 1) sv.j++; else { sv.i++; sv.j = 0; } pintaStory(); }
function cerrarStory() { clearTimeout(sv.t); $('#storyV').classList.remove('on'); $('#storyV').innerHTML = ''; if ($('#histFila')) pintarHistorias(); }

/* ---------- Navegación ---------- */
let prev = 'feed';
function go(v) {
  if (v !== 'extra' && v !== 'live') prev = v;
  if (['crear', 'bandeja', 'perfil'].includes(v) && necesitaCuenta()) return;
  $$('.view').forEach(x => x.classList.toggle('on', x.id === v));
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $('#top').style.display = v === 'feed' ? 'flex' : 'none';
  $$('#feed video').forEach(x => { if (v !== 'feed') x.pause(); });
  if (v !== 'live') salirLive();
  if (v === 'feed') observar();
  ({ perfil: pintarPerfil, tienda: pintarTienda, crear: pintarCrear, bandeja: pintarBandeja, buscar: pintarBuscar })[v]?.();
  $('#' + v).scrollTop = 0;
}
$('#nav').onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.v); };
function setFiltro(f) { filtro = f; $$('#feedTabs button').forEach(b => b.classList.toggle('on', b.dataset.f === f)); go('feed'); renderFeed(); }
$('#feedTabs').onclick = e => { const b = e.target.closest('button'); if (b) setFiltro(b.dataset.f); };
$('#btnBuscar').onclick = () => go('buscar');
$('#btnLive').onclick = () => verLives();
function extra(h) { $('#extra').innerHTML = h; $('#extra').onclick = null; go('extra'); }

/* ---------- Buscar, etiquetas, sonidos ---------- */
let bq = '', btab = 'principal', bres = null;
async function pintarBuscar() {
  const hist = JSON.parse(lee('zk_hb') || '[]');
  $('#buscar').innerHTML = `${backBar('Buscar')}<form id="fBus"><input id="qBus" type="search" placeholder="Buscar personas, videos, sonidos, #etiquetas" value="${esc(bq)}" aria-label="Buscar"></form><div id="bCuerpo"></div>`;
  $('#fBus').onsubmit = e => { e.preventDefault(); bq = $('#qBus').value.trim(); if (bq) guarda('zk_hb', JSON.stringify([bq, ...hist.filter(x => x !== bq)].slice(0, 8))); btab = 'principal'; bres = null; pintarBuscar(); };
  const cu = $('#bCuerpo');
  if (!bq) {
    const t = await api('/api/tendencias').catch(() => ({ etiquetas: [] }));
    cu.innerHTML = `${hist.length ? `<h3>Recientes <button class="mini" style="float:right" data-borrah>Borrar todo</button></h3><div class="chips" style="flex-wrap:wrap">${hist.map(h => `<button class="chip" data-q="${esc(h)}">🕘 ${esc(h)}</button>`).join('')}</div>` : ''}
    <h3>Tendencias</h3>${t.etiquetas.map((x, i) => `<button class="opt" data-tag="${esc(x.t)}"><b style="color:var(--cl)">${i + 1}</b> #${esc(x.t)}<span class="mini grow" style="text-align:right">${fmt(x.n)} videos</span></button>`).join('') || '<p class="mini">Aún no hay tendencias.</p>'}
    <h3>Sonidos</h3>${Object.entries(SON).map(([k, s]) => `<button class="opt" data-sonido="${k}"><span class="disc" style="animation:none;width:36px;height:36px"><i style="background:${s[1]}"></i></span><span class="grow">${esc(s[0])}</span></button>`).join('')}`;
  } else {
    if (!bres) { cu.innerHTML = '<div class="giro"></div>'; try { bres = await api('/api/buscar?q=' + encodeURIComponent(bq)); } catch (e) { cu.innerHTML = vacio(esc(e.message)); return; } }
    const r = bres, vac = '<p class="mini">Sin resultados.</p>';
    const U_ = r.usuarios.map(u => `<div class="urow" data-perfil="${esc(u.id)}">${av(u, 's')}<div class="grow"><b>${uname(u)}</b><div class="mini">${esc(u.nombre)} · ${fmt(u.seguidores)} seguidores</div></div></div>`).join('');
    const out = { principal: (U_ ? U_ : '') + (r.videos.length ? '<h3>Videos</h3><div class="grid3">' + r.videos.map(v => tile(v)).join('') + '</div>' : '') || vac, usuarios: U_ || vac,
      videos: r.videos.length ? '<div class="grid3">' + r.videos.map(v => tile(v)).join('') + '</div>' : vac,
      sonidos: r.sonidos.map(s => `<button class="opt" data-sonido="${s.id}">♪ ${esc(s.nombre)}</button>`).join('') || vac,
      etiquetas: r.etiquetas.map(t => `<button class="opt" data-tag="${esc(t.t)}"># ${esc(t.t)}<span class="mini grow" style="text-align:right">${fmt(t.n)} videos</span></button>`).join('') || vac,
      live: r.lives.map(l => `<button class="opt" data-live="${esc(l.id)}"><span class="tag ad" style="background:var(--hot);color:#fff">LIVE</span>${esc(l.titulo)} · ${uname(l.autor)}</button>`).join('') || vac,
      tienda: r.productos.length ? '<div class="grid2">' + r.productos.map(pcard).join('') + '</div>' : vac }[btab];
    cu.innerHTML = `<div class="subtabs">${[['principal', 'Principal'], ['usuarios', 'Usuarios'], ['videos', 'Videos'], ['sonidos', 'Sonidos'], ['live', 'LIVE'], ['etiquetas', 'Etiquetas'], ['tienda', 'Tienda']].map(([k, n]) => `<button class="${btab === k ? 'on' : ''}" data-bt="${k}">${n}</button>`).join('')}</div>${out}`;
  }
  $('#buscar').onclick = e => { const q = e.target.closest('[data-q]'); if (q) { bq = q.dataset.q; bres = null; return pintarBuscar(); } if (e.target.closest('[data-borrah]')) { guarda('zk_hb', null); pintarBuscar(); } const t = e.target.closest('[data-bt]'); if (t) { btab = t.dataset.bt; pintarBuscar(); } const l = e.target.closest('[data-live]'); if (l) entrarLive(l.dataset.live); };
}
const verTag = intenta(async t => {
  const r = await api('/api/etiqueta/' + encodeURIComponent(t));
  extra(`${backBar(r.etiqueta)}<div class="row"><span class="av l" style="background:linear-gradient(135deg,#8FCBFF,#0B508B)">#</span><div><h2 style="margin:0">${esc(r.etiqueta)}</h2><div class="mini">${fmt(r.videos.reduce((a, v) => a + v.vistas, 0))} visualizaciones</div></div></div>
  <button class="btn" style="width:100%;margin:14px 0" data-crearcon>Grabar con ${esc(r.etiqueta)}</button><div class="grid3">${r.videos.map(v => tile(v)).join('') || '<p class="mini">Aún no hay videos.</p>'}</div>`);
  $('#extra').onclick = e => { if (e.target.closest('[data-crearcon]')) { crear.texto = r.etiqueta + ' '; go('crear'); } };
});
const verSonido = intenta(async id => {
  const r = await api('/api/sonido/' + id), s = SON[id];
  extra(`${backBar('Sonido')}<div class="row"><span class="disc" style="width:86px;height:86px"><i style="background:${s[1]};width:30px;height:30px"></i></span><div class="grow"><h2 style="margin:0;font-size:20px">${esc(s[0])}</h2><div class="mini">${fmt(r.videos.length)} videos</div></div></div>
  <button class="btn" style="width:100%;margin:14px 0" data-usar>Usar este sonido</button><div class="grid3">${r.videos.map(v => tile(v)).join('')}</div>`);
  $('#extra').onclick = e => { if (e.target.closest('[data-usar]')) { crear.son = id; go('crear'); } };
});

/* ---------- Perfil de otras personas ---------- */
const verPerfil = intenta(async k => {
  if (YO && (k === YO.id || k === YO.u)) return go('perfil');
  const r = await api('/api/usuarios/' + encodeURIComponent(k)), p = r.perfil;
  let tab = 'videos';
  const pint = () => extra(`${backBar(p.nombre)}<div style="text-align:center"><div style="display:flex;justify-content:center">${av(p, 'l')}</div>
  <h2 style="margin:10px 0 2px">${uname(p)}</h2><p class="mini" style="margin:0">${esc(p.bio)}</p>${p.link ? `<a class="mini" style="color:var(--cl)" href="${esc(/^https?:/.test(p.link) ? p.link : 'https://' + p.link)}" target="_blank" rel="noopener nofollow">🔗 ${esc(p.link)}</a>` : ''}
  <div class="row" style="justify-content:center;gap:28px;margin:14px 0"><button data-lst="siguiendo"><b>${fmt(p.siguiendo)}</b><div class="mini">Siguiendo</div></button><button data-lst="seguidores"><b>${fmt(p.seguidores)}</b><div class="mini">Seguidores</div></button><div><b>${fmt(p.likes)}</b><div class="mini">Me gusta</div></div></div>
  <div class="row" style="justify-content:center">${r.bloqueado ? `<button class="btn" data-desbloq>Desbloquear</button>` : `<button class="btn ${r.yoSigo ? 'ghost' : ''}" data-fol>${r.yoSigo ? (r.meSigue ? 'Amigos' : 'Siguiendo') : r.meSigue ? 'Seguir también' : 'Seguir'}</button><button class="btn ghost" data-dm>Mensaje</button>${p.teen ? '' : '<button class="btn ghost" data-reg aria-label="Regalar">🎁</button>'}<button class="btn ghost" data-mas aria-label="Más">⋯</button>`}</div></div>
  ${r.privada ? vacio('🔒 Esta cuenta es privada. Sígala para ver sus videos.') : `<div class="subtabs"><button class="${tab === 'videos' ? 'on' : ''}" data-pt="videos">Videos</button><button class="${tab === 'reposts' ? 'on' : ''}" data-pt="reposts">Reposts</button></div>
  <div class="grid3">${(tab === 'videos' ? r.videos : r.reposts).map(v => tile(v)).join('') || '<p class="mini">Sin videos.</p>'}</div>`}`);
  pint();
  const manejar = intenta(async e => {
    const pt = e.target.closest('[data-pt]'); if (pt) { tab = pt.dataset.pt; pint(); $('#extra').onclick = manejar; return; }
    if (e.target.closest('[data-fol]')) { const s = await seguir(p.id); if (s != null) verPerfil(p.id); }
    if (e.target.closest('[data-dm]')) { if (!necesitaCuenta()) abrirChat(p.id); }
    if (e.target.closest('[data-reg]')) abrirRegalo(p, {});
    if (e.target.closest('[data-desbloq]')) { await api(`/api/usuarios/${p.id}/bloquear`, {}); verPerfil(p.id); }
    if (e.target.closest('[data-mas]')) { abrir(`<h3>${uname(p)}</h3><button class="opt" data-cop>🔗 Copiar enlace del perfil</button><button class="opt" data-bl>⛔ Bloquear</button>`);
      sh.onclick = intenta(async ev => { if (ev.target.closest('[data-cop]')) { try { await navigator.clipboard.writeText(location.origin + location.pathname + '#u=' + p.u); toast('Copiado'); } catch (er) {} cerrar(); }
        if (ev.target.closest('[data-bl]')) { if (necesitaCuenta()) return; await api(`/api/usuarios/${p.id}/bloquear`, {}); cerrar(); toast('Bloqueado'); verPerfil(p.id); } }); }
    const l = e.target.closest('[data-lst]'); if (l) listaSeg(p.id, l.dataset.lst);
  });
  $('#extra').onclick = manejar;
});
const listaSeg = intenta(async (id, t) => {
  const r = await api(`/api/usuarios/${id}/lista?t=${t}`);
  abrir(`<h3>${t === 'seguidores' ? 'Seguidores' : 'Siguiendo'}</h3>${r.lista.map(u => `<div class="urow">${av(u, 's')}<div class="grow" data-perfil="${esc(u.id)}"><b>${uname(u)}</b><div class="mini">${esc(u.nombre)}</div></div>${YO && u.id !== YO.id ? `<button class="btn sm ${u.yoSigo ? 'ghost' : ''}" data-fl="${esc(u.id)}">${u.yoSigo ? 'Siguiendo' : 'Seguir'}</button>` : ''}</div>`).join('') || '<p class="mini" style="text-align:center">Nadie todavía.</p>'}`);
  sh.onclick = async e => { const f = e.target.closest('[data-fl]'); if (f) { await seguir(f.dataset.fl); listaSeg(id, t); } };
});

/* ---------- LIVE ---------- */
let lvPoll = null, lvSala = null, lvActual = null;
const verLives = intenta(async () => {
  const r = await api('/api/lives');
  extra(`${backBar('LIVE')}<button class="btn" style="width:100%;margin-bottom:12px" data-golive>● Iniciar mi LIVE</button>
  ${r.lives.length ? `<div class="grid2">${r.lives.map(l => `<button class="pcard" data-live="${esc(l.id)}"><div class="im" style="background:linear-gradient(160deg,${colDe(l.id)});font:800 16px Sora;padding:10px;position:relative"><span class="tag ad" style="background:var(--hot);color:#fff;position:absolute;top:8px;left:8px">LIVE</span>${esc(l.titulo)}</div><div class="t">${uname(l.autor)}<div class="mini">👁 ${fmt(l.espectadores)}</div></div></button>`).join('')}</div>` : vacio('No hay nadie en LIVE ahora mismo.')}`);
  $('#extra').onclick = e => { const l = e.target.closest('[data-live]'); if (l) entrarLive(l.dataset.live); if (e.target.closest('[data-golive]')) miLive(); };
});
function miLive() {
  if (necesitaCuenta()) return;
  abrir(`<h3>Iniciar LIVE</h3><input id="lvTit" placeholder="Título de su LIVE" maxlength="80" aria-label="Título"><p class="mini">Se avisará a sus seguidores. Necesita permitir la cámara y el micrófono.</p><button class="btn" style="width:100%" id="lvGo">Transmitir</button>`);
  $('#lvGo').onclick = intenta(async () => { const t = $('#lvTit').value.trim(); const r = await api('/api/live/iniciar', { titulo: t }); cerrar(); entrarLive(r.id, r.video); });
}
async function cargarLiveKit() { if (window.LivekitClient) return window.LivekitClient; await new Promise((ok, mal) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/livekit-client@2.5.7/dist/livekit-client.umd.min.js'; s.onload = ok; s.onerror = mal; document.head.appendChild(s); }); return window.LivekitClient; }
const entrarLive = intenta(async (id, videoPropio) => {
  const r = await api(`/api/live/${id}/entrar`, {}), l = r.live, mio = YO && l.autor.id === YO.id, vid = videoPropio || r.video;
  lvActual = id;
  $('#live').innerHTML = `<div class="lv"><div class="scene" style="background:linear-gradient(160deg,${colDe(l.id)})"><div class="big" id="lvAviso">${vid ? 'Conectando…' : esc(l.titulo)}</div></div><video id="lvVideo" playsinline autoplay ${mio ? 'muted' : ''}></video>
  <div class="lvtop">${av(l.autor, 's')}<div class="grow"><b>${esc(l.autor.u)}</b><div class="mini" id="lvVis">👁 ${fmt(l.espectadores)}</div></div><span class="lvbadge">LIVE</span><button class="ico" data-lx aria-label="${mio ? 'Terminar' : 'Salir'}">✕</button></div>
  ${l.producto ? `<button class="prod" data-prod="${esc(l.producto.id)}" style="position:absolute;left:12px;top:70px;z-index:3">🛍 ${esc(l.producto.nombre)} · <b>${pesos(l.producto.precio)}</b></button>` : ''}
  <div class="lvchat" id="lvChat"></div>
  <form class="lvbar" id="lvF"><input id="lvT" placeholder="Escriba un comentario…" maxlength="200" aria-label="Comentario en vivo">${mio ? '' : '<button type="button" class="btn ghost" data-lg aria-label="Regalo">🎁</button>'}<button type="button" class="btn ghost" data-lh aria-label="Me gusta">♥</button></form></div>`;
  go('live');
  const chat = $('#lvChat'); let desde = 0;
  const poner = m => { const d = document.createElement('div'); d.innerHTML = `<b style="color:${m.regalo ? 'var(--gold)' : 'var(--cl)'}">${esc(m.u)}</b> ${esc(m.texto)}`; chat.appendChild(d); while (chat.children.length > 40) chat.firstChild.remove(); if (m.regalo) { const f = document.createElement('div'); f.className = 'giftfly'; f.style.top = (35 + Math.random() * 15) + '%'; f.innerHTML = `<b>${esc(m.u)}</b> ${esc(m.texto)}`; $('#live .lv').appendChild(f); setTimeout(() => f.remove(), 2600); } };
  const leer = async () => { try { const c = await api(`/api/live/${id}/chat?desde=${desde}`); c.mensajes.forEach(m => { desde = Math.max(desde, m.id); poner(m); }); $('#lvVis').textContent = '👁 ' + fmt(c.espectadores); if (!c.activo && !mio) { $('#lvAviso') && ($('#lvAviso').textContent = 'El LIVE terminó'); clearInterval(lvPoll); } } catch (e) {} };
  clearInterval(lvPoll); leer(); lvPoll = setInterval(leer, 2500);
  $('#lvF').onsubmit = intenta(async e => { e.preventDefault(); if (necesitaCuenta()) return; const t = $('#lvT').value.trim(); if (!t) return; $('#lvT').value = ''; await api(`/api/live/${id}/chat`, { texto: t }); leer(); });
  $('#live').onclick = intenta(async e => {
    if (e.target.closest('[data-lx]')) { if (mio) { await api(`/api/live/${id}/terminar`, {}); toast('LIVE terminado'); } go(prev); }
    if (e.target.closest('[data-lg]')) abrirRegalo(l.autor, { live: id }, () => leer());
    if (e.target.closest('[data-lh]')) { const h = document.createElement('span'); h.className = 'pop'; h.textContent = '♥'; h.style.right = '20px'; h.style.bottom = '70px'; h.style.fontSize = '40px'; $('#live .lv').appendChild(h); setTimeout(() => h.remove(), 800); }
  });
  if (vid) {
    try {
      const LK = await cargarLiveKit(); const sala = new LK.Room(); lvSala = sala;
      sala.on(LK.RoomEvent.TrackSubscribed, t => { if (t.kind === 'video') { t.attach($('#lvVideo')); $('#lvAviso').textContent = ''; } if (t.kind === 'audio') t.attach(); });
      await sala.connect(vid.url, vid.token);
      if (mio) { await sala.localParticipant.enableCameraAndMicrophone(); const vt = [...sala.localParticipant.videoTrackPublications.values()][0]; if (vt && vt.track) { vt.track.attach($('#lvVideo')); $('#lvAviso').textContent = ''; } }
    } catch (e) { $('#lvAviso').textContent = mio ? 'Permita la cámara y el micrófono para transmitir' : 'No se pudo conectar el video'; }
  } else if (mio) {
    try { const st = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); if (lvActual !== id) { st.getTracks().forEach(t => t.stop()); return; } $('#lvVideo').srcObject = st; $('#lvVideo')._st = st; $('#lvAviso').textContent = ''; toast('El video en vivo se activa al conectar el servicio de transmisión. El chat y los regalos ya funcionan.'); } catch (e) {}
  }
});
function salirLive() { clearInterval(lvPoll); if (lvSala) { lvSala.disconnect(); lvSala = null; } const v = $('#lvVideo'); if (v && v._st) v._st.getTracks().forEach(t => t.stop()); lvActual = null; }

/* ---------- Tienda ---------- */
let carrito = []; try { carrito = JSON.parse(lee('zk_car') || '[]'); } catch (e) {}
const guardaCar = () => guarda('zk_car', JSON.stringify(carrito));
let PROD = [];
const pcard = p => `<button class="pcard" data-prod="${esc(p.id)}"><div class="im" style="background:linear-gradient(135deg,${colDe(p.id)})">${p.foto ? `<img src="${esc(urlVer(p.foto))}" alt="" style="width:100%;height:100%;object-fit:cover">` : '🛍'}</div><div class="t">${esc(p.nombre)}<div><b>${pesos(p.precio)}</b></div><div class="mini">${fmt(p.vendidos)} vendidos</div></div></button>`;
async function pintarTienda() {
  $('#tienda').innerHTML = '<h2>Tienda</h2><div class="giro"></div>';
  try { PROD = (await api('/api/productos')).productos; } catch (e) { $('#tienda').innerHTML = '<h2>Tienda</h2>' + vacio(esc(e.message)); return; }
  const n = carrito.reduce((a, c) => a + c.q, 0);
  $('#tienda').innerHTML = `<div class="row"><h2 class="grow" style="margin:0">Tienda</h2>${YO && !YO.teen ? '<button class="btn ghost sm" data-vender>Vender</button>' : ''}<button class="btn ghost sm" data-carrito>🛒 ${n}</button></div>
  <div class="card row" style="background:linear-gradient(120deg,#0B508B,#4A9BE8);border:0"><div class="grow"><b class="ttl" style="font-size:18px">Compre lo que ve en los videos</b><div style="font-size:13px">Pago seguro con Bold</div></div><span style="font-size:40px">🛍</span></div>
  ${PROD.length ? `<div class="grid2">${PROD.map(pcard).join('')}</div>` : vacio('Aún no hay productos. ¿Tiene algo para vender?')}`;
  $('#tienda').onclick = e => { if (e.target.closest('[data-carrito]')) verCarrito(); if (e.target.closest('[data-vender]')) vender(); };
}
function verProducto(id) {
  const p = PROD.find(x => x.id === id) || lista.map(v => v.producto).find(x => x && x.id === id);
  if (!p) { api('/api/productos').then(r => { PROD = r.productos; if (PROD.some(x => x.id === id)) verProducto(id); else toast('Producto no disponible'); }).catch(e => toast(e.message)); return; }
  abrir(`<div class="pcard" style="border:0"><div class="im" style="background:linear-gradient(135deg,${colDe(p.id)});border-radius:14px;font-size:90px">${p.foto ? `<img src="${esc(urlVer(p.foto))}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:14px">` : '🛍'}</div></div>
  <h3 style="text-align:left;margin-top:12px">${esc(p.nombre)}</h3><b style="color:var(--gold);font-size:22px">${pesos(p.precio)}</b>${p.vendedor ? `<div class="mini">Vendido por ${uname(p.vendedor)}</div>` : ''}
  <p>${esc(p.descr || '')}</p><div class="row"><button class="btn ghost grow" data-addc>Agregar al carrito</button><button class="btn grow" data-comprar>Comprar ahora</button></div>`);
  sh.onclick = e => { const add = () => { const c = carrito.find(x => x.id === id); c ? c.q++ : carrito.push({ id, q: 1, n: p.nombre, p: p.precio }); guardaCar(); };
    if (e.target.closest('[data-addc]')) { add(); cerrar(); toast('Agregado al carrito'); }
    if (e.target.closest('[data-comprar]')) { add(); verCarrito(); } };
}
function verCarrito() {
  const tot = carrito.reduce((a, c) => a + c.p * c.q, 0);
  abrir(`<h3>Carrito</h3>${carrito.map(c => `<div class="urow"><div class="grow">${esc(c.n)}<div><b style="color:var(--gold)">${pesos(c.p)}</b></div></div><button class="btn ghost sm" data-m="${esc(c.id)}">−</button><b>${c.q}</b><button class="btn ghost sm" data-p="${esc(c.id)}">+</button></div>`).join('') || '<p class="mini" style="text-align:center">Su carrito está vacío.</p>'}
  ${carrito.length ? `<div class="row" style="margin:12px 0"><span class="grow">Total</span><b style="font-size:20px">${pesos(tot)}</b></div><button class="btn" style="width:100%" data-pagar>Pagar con Bold</button>` : ''}`);
  sh.onclick = intenta(async e => { const m = e.target.closest('[data-m]'), p = e.target.closest('[data-p]');
    if (m || p) { const c = carrito.find(x => x.id === (m || p).dataset[m ? 'm' : 'p']); c.q += p ? 1 : -1; carrito = carrito.filter(x => x.q > 0); guardaCar(); verCarrito(); }
    if (e.target.closest('[data-pagar]')) { if (necesitaCuenta()) return; const r = await api('/api/compra', { items: carrito.map(c => ({ id: c.id, q: c.q })) }); carrito = []; guardaCar(); pagarBold(r); } });
}
function vender() {
  abrir(`<h3>Vender un producto</h3><form id="fVen"><input id="vN" placeholder="Nombre del producto" maxlength="80" required><input id="vP" type="number" min="1000" max="9999000" placeholder="Precio en pesos" required style="margin-top:8px"><textarea id="vD" rows="3" placeholder="Descripción" maxlength="500" style="margin-top:8px"></textarea>
  <label class="btn ghost" style="display:block;text-align:center;margin-top:8px" for="vF">Elegir foto</label><input type="file" id="vF" accept="image/*" hidden><p class="mini" id="vFn"></p><button class="btn" style="width:100%;margin-top:8px">Publicar producto</button></form>`);
  let foto = null; $('#vF').onchange = e => { foto = e.target.files[0]; $('#vFn').textContent = foto ? foto.name : ''; };
  $('#fVen').onsubmit = intenta(async e => { e.preventDefault(); let url = null; if (foto) url = await subirArchivo(foto); await api('/api/productos', { nombre: $('#vN').value, precio: +$('#vP').value, descr: $('#vD').value, foto: url }); cerrar(); toast('Producto publicado'); pintarTienda(); });
}

/* ---------- Subir archivos (directo a la nube) ---------- */
function subirArchivo(file, alAvance) {
  return new Promise(async (ok, mal) => {
    try {
      const mime = file.type || 'video/mp4';
      const s = await api('/api/subida', { mime, bytes: file.size });
      const x = new XMLHttpRequest(); x.open(s.metodo, /^https?:/.test(s.subir) ? s.subir : API + s.subir);
      x.setRequestHeader('content-type', mime); if (!/^https?:/.test(s.subir)) x.setRequestHeader('authorization', 'Bearer ' + TOK);
      x.upload.onprogress = e => alAvance && e.lengthComputable && alAvance(e.loaded / e.total);
      x.onload = () => x.status < 300 ? ok(/^https?:/.test(s.url) ? s.url : s.url) : mal(new Error('No se pudo subir el archivo (' + x.status + ').'));
      x.onerror = () => mal(new Error('Se cortó la conexión al subir. Intente de nuevo.'));
      x.send(file);
    } catch (e) { mal(e); }
  });
}

/* ---------- Crear: cámara, archivo, editor ---------- */
const crear = { modo: 'post', son: null, texto: '', file: null, blob: '', tipo: '', fil: 'none', txt: '', ini: 0, fin: 0, vel: 1, priv: 'todos', de: null, dur: 0 };
const FILTROS = [['Normal', 'none'], ['Brillo', 'brightness(1.15) saturate(1.2)'], ['Cálido', 'sepia(.35) saturate(1.3)'], ['Frío', 'hue-rotate(-15deg) saturate(1.2)'], ['B/N', 'grayscale(1)'], ['Contraste', 'contrast(1.3)']];
function pintarCrear() {
  const de = crear.de;
  const titulo = crear.modo === 'duo' ? 'Dúo con @' + de.autor.u : crear.modo === 'unir' ? 'Unir con @' + de.autor.u : crear.modo === 'historia' ? 'Nueva historia' : 'Nueva publicación';
  $('#crear').innerHTML = `${backBar(titulo)}
  <div class="chips" style="justify-content:center">${[['post', 'Video'], ['foto', 'Foto'], ['historia', 'Historia']].map(([k, n]) => `<button class="chip ${(crear.modo === k || (k === 'post' && /duo|unir/.test(crear.modo))) ? 'on' : ''}" data-modo="${k}">${n}</button>`).join('')}</div>
  <div class="card">
   ${de ? `<div class="row" style="margin-bottom:10px"><div style="width:70px">${tile(de)}</div><span class="mini grow">${crear.modo === 'duo' ? 'Su video saldrá al lado de este' : 'Su video empezará después de un fragmento de este'}</span></div>` : ''}
   <div class="row">${crear.modo !== 'foto' ? '<button class="btn grow" id="abrirCam">● Grabar</button>' : ''}<label class="btn ghost grow" style="text-align:center" for="archivo">${crear.file ? 'Cambiar archivo' : 'Subir de la galería'}</label></div>
   <input type="file" id="archivo" accept="${crear.modo === 'foto' ? 'image/*' : crear.modo === 'historia' ? 'image/*,video/*' : 'video/*'}" hidden>
   <p class="mini">Videos hasta 10 minutos y 300 MB.</p>
   <div style="position:relative;display:${crear.blob ? 'block' : 'none'}">${crear.blob ? (crear.tipo === 'foto' ? `<img src="${crear.blob}" alt="Vista previa" style="width:100%;max-height:320px;object-fit:contain;border-radius:12px;filter:${crear.fil}">` : `<video id="vista" src="${crear.blob}" controls playsinline style="width:100%;max-height:320px;border-radius:12px;background:#000;filter:${crear.fil}"></video>`) : ''}${crear.txt ? `<div class="overlay" style="font-size:18px">${esc(crear.txt)}</div>` : ''}</div>
  </div>
  ${crear.blob ? `<div class="card"><b>Editar</b>
   <p class="mini" style="margin:10px 0 4px">Filtros</p><div class="chips">${FILTROS.map(([n, f]) => `<button class="chip ${crear.fil === f ? 'on' : ''}" data-fil="${f}">${n}</button>`).join('')}</div>
   <p class="mini" style="margin:8px 0 4px">Texto sobre el video</p><input id="cTxt" value="${esc(crear.txt)}" maxlength="80" placeholder="Escriba un texto corto" aria-label="Texto sobre el video">
   ${crear.tipo === 'video' ? `<p class="mini" style="margin:12px 0 4px">Recortar: <span id="rec">${crear.ini.toFixed(1)} s – ${(crear.fin || 0).toFixed(1)} s</span></p><input type="range" id="rIni" min="0" step=".1" style="width:100%"><input type="range" id="rFin" min="0" step=".1" style="width:100%">
   <p class="mini" style="margin:8px 0 4px">Velocidad</p><div class="chips">${[0.5, 1, 2].map(v => `<button class="chip ${crear.vel === v ? 'on' : ''}" data-cvel="${v}">${v}x</button>`).join('')}</div>` : ''}</div>` : ''}
  ${crear.modo === 'historia' ? '' : `<div class="card">
   <textarea id="texto" rows="3" maxlength="2200" placeholder="Describa su publicación… #etiquetas @personas" aria-label="Descripción">${esc(crear.texto)}</textarea>
   <div class="chips">${['#humor', '#baile', '#cocina', '#viajes', '#fitness'].map(t => `<button class="chip" data-add="${t}">${t}</button>`).join('')}</div>
   <p class="mini" style="margin:8px 0 4px">Sonido</p><div class="chips"><button class="chip ${!crear.son ? 'on' : ''}" data-s="">Original</button>${Object.entries(SON).map(([k, s]) => `<button class="chip ${k === crear.son ? 'on' : ''}" data-s="${k}">♪ ${esc(s[0].split(' — ')[0])}</button>`).join('')}</div>
   <label class="row" style="margin-top:10px"><span class="grow">Quién puede verlo</span><select id="cPriv" style="width:auto">${[['todos', 'Todos'], ['amigos', 'Amigos'], ['yo', 'Solo yo']].map(([v, n]) => `<option value="${v}" ${crear.priv === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
   <label class="toggle"><span class="grow">Permitir comentarios</span><input type="checkbox" class="sw" id="cCom" checked></label>
   <label class="toggle"><span class="grow">Permitir dúo y unir</span><input type="checkbox" class="sw" id="cDuo" checked></label>
  </div>`}
  <div class="subiendo" id="barra" style="display:none"><i></i></div>
  <button class="btn" style="width:100%" id="publicar">Publicar</button><p class="mini" id="crearMsg"></p>`;
  const v = $('#vista');
  if (v) { v.playbackRate = crear.vel; v.onloadedmetadata = () => { const d = v.duration; crear.dur = d; if (!crear.fin) crear.fin = Math.min(d, 600); ['#rIni', '#rFin'].forEach(s => $(s).max = d); $('#rIni').value = crear.ini; $('#rFin').value = crear.fin; $('#rec').textContent = crear.ini.toFixed(1) + ' s – ' + crear.fin.toFixed(1) + ' s'; if (d > 600) $('#crearMsg').textContent = 'El video dura más de 10 minutos: se usarán los primeros 10.'; };
    v.ontimeupdate = () => { if (crear.fin && (v.currentTime > crear.fin || v.currentTime < crear.ini - .2)) v.currentTime = crear.ini; };
    const rr = () => { let a = +$('#rIni').value, b = +$('#rFin').value; if (b <= a + .5) b = Math.min(+$('#rFin').max, a + .5); crear.ini = a; crear.fin = b; $('#rec').textContent = a.toFixed(1) + ' s – ' + b.toFixed(1) + ' s'; }; $('#rIni').oninput = rr; $('#rFin').oninput = rr; }
  const keep = () => { const t = $('#texto'); if (t) crear.texto = t.value; const c = $('#cTxt'); if (c) crear.txt = c.value; const p = $('#cPriv'); if (p) crear.priv = p.value; };
  const usarArchivo = f => { if (!/^(video|image)\//.test(f.type)) return toast('Elija un video o una foto'); keep(); if (crear.blob) URL.revokeObjectURL(crear.blob); crear.file = f; crear.blob = URL.createObjectURL(f); crear.tipo = f.type.startsWith('image/') ? 'foto' : 'video'; crear.ini = 0; crear.fin = 0; pintarCrear(); };
  $('#archivo').onchange = e => { const f = e.target.files[0]; if (f) usarArchivo(f); };
  const ac = $('#abrirCam'); if (ac) ac.onclick = () => { keep(); abrirCamara(usarArchivo); };
  $('#crear').onclick = e => {
    const m = e.target.closest('[data-modo]'); if (m) { keep(); crear.modo = m.dataset.modo; crear.de = null; return pintarCrear(); }
    const f = e.target.closest('[data-fil]'); if (f) { keep(); crear.fil = f.dataset.fil; return pintarCrear(); }
    const cv = e.target.closest('[data-cvel]'); if (cv) { keep(); crear.vel = +cv.dataset.cvel; return pintarCrear(); }
    const s = e.target.closest('[data-s]'); if (s) { keep(); crear.son = s.dataset.s || null; return pintarCrear(); }
    const a = e.target.closest('[data-add]'); if (a) { const t = $('#texto'); t.value += (t.value && !/\s$/.test(t.value) ? ' ' : '') + a.dataset.add + ' '; t.focus(); }
  };
  const ct = $('#cTxt'); if (ct) ct.onchange = () => { keep(); pintarCrear(); };
  $('#publicar').onclick = intenta(async () => {
    keep(); if (!crear.file) return toast('Primero grabe o elija un archivo');
    const btn = $('#publicar'); btn.disabled = true; btn.textContent = 'Subiendo…'; $('#barra').style.display = 'block';
    try {
      const url = await subirArchivo(crear.file, p => { $('#barra i').style.width = Math.round(p * 100) + '%'; });
      let poster = null;
      if (crear.tipo === 'video') try { const pf = await portada(crear.blob, crear.ini); if (pf) poster = await subirArchivo(pf); } catch (e) {}
      if (crear.modo === 'historia') { await api('/api/historias', { url, tipo: crear.tipo === 'foto' ? 'foto' : 'video', texto: crear.txt }); toast('Historia publicada por 24 horas'); reset(); return setFiltro('amigos'); }
      const r = await api('/api/videos', { url, poster, tipo: crear.tipo, texto: crear.texto, sonido: crear.son, dur: crear.dur, ini: crear.ini, fin: crear.fin, filtro: crear.fil, overlay: crear.txt, vel: crear.vel, priv: crear.priv,
        coments: $('#cCom').checked, duo: $('#cDuo').checked, duo_de: crear.modo === 'duo' ? crear.de.id : null, union_de: crear.modo === 'unir' ? crear.de.id : null });
      reset(); toast('¡Publicado!'); go('feed'); lista.unshift(r.video); renderFeedLocal();
    } finally { btn.disabled = false; btn.textContent = 'Publicar'; }
  });
  function reset() { if (crear.blob) URL.revokeObjectURL(crear.blob); Object.assign(crear, { modo: 'post', son: null, texto: '', file: null, blob: '', tipo: '', fil: 'none', txt: '', ini: 0, fin: 0, vel: 1, priv: 'todos', de: null, dur: 0 }); }
}
function renderFeedLocal() { const f = $('#feed'); f.innerHTML = lista.map(clipHTML).join(''); f.scrollTop = 0; observar(); }
function portada(src, t) {
  return new Promise(ok => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.src = src; v.onloadeddata = () => { v.currentTime = Math.min((t || 0) + .3, (v.duration || 1) - .1); };
    v.onseeked = () => { const c = document.createElement('canvas'), k = Math.min(1, 720 / v.videoWidth); c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.toBlob(b => ok(b ? new File([b], 'portada.jpg', { type: 'image/jpeg' }) : null), 'image/jpeg', .8); };
    v.onerror = () => ok(null); setTimeout(() => ok(null), 8000); });
}
/* cámara del celular o del computador */
let camSt = null, camRec = null, camFrente = 'user', camT0 = 0, camTimer = null;
async function abrirCamara(alTerminar) {
  const c = $('#camara'); c.classList.add('on');
  const arrancar = async () => { if (camSt) camSt.getTracks().forEach(t => t.stop()); try { camSt = await navigator.mediaDevices.getUserMedia({ video: { facingMode: camFrente, width: { ideal: 1080 }, height: { ideal: 1920 } }, audio: true }); $('#camV').srcObject = camSt; } catch (e) { toast('Permita la cámara y el micrófono para grabar.'); cerrarCam(); } };
  await arrancar();
  $('#camGirar').onclick = () => { if (camRec) return; camFrente = camFrente === 'user' ? 'environment' : 'user'; arrancar(); };
  $('#camX').onclick = cerrarCam;
  $('#camRec').onclick = () => {
    if (!camSt) return;
    if (camRec) { camRec.stop(); return; }
    const tipo = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
    const partes = []; camRec = new MediaRecorder(camSt, tipo ? { mimeType: tipo, videoBitsPerSecond: 4e6 } : {});
    camRec.ondataavailable = e => e.data.size && partes.push(e.data);
    camRec.onstop = () => { const m = (camRec.mimeType || 'video/webm').split(';')[0]; const f = new File(partes, 'yeetzo.' + (m.includes('mp4') ? 'mp4' : 'webm'), { type: m }); camRec = null; clearInterval(camTimer); $('#camRec').classList.remove('on'); cerrarCam(); alTerminar(f); };
    camRec.start(500); camT0 = Date.now(); $('#camRec').classList.add('on');
    camTimer = setInterval(() => { const s = Math.floor((Date.now() - camT0) / 1000); $('#camT').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' / 1:00'; if (s >= 60 && camRec) camRec.stop(); }, 250);
  };
}
function cerrarCam() { if (camRec) { camRec.onstop = null; camRec.stop(); camRec = null; } clearInterval(camTimer); if (camSt) camSt.getTracks().forEach(t => t.stop()); camSt = null; $('#camara').classList.remove('on'); $('#camT').textContent = '0:00 / 1:00'; }

/* ---------- Bandeja ---------- */
let btabB = 'actividad', bfil = '';
async function pintarBandeja() {
  $('#bandeja').innerHTML = `<h2>Bandeja</h2><div class="subtabs"><button class="${btabB === 'actividad' ? 'on' : ''}" data-bb="actividad">Actividad</button><button class="${btabB === 'mensajes' ? 'on' : ''}" data-bb="mensajes">Mensajes</button></div><div id="bC"><div class="giro"></div></div>`;
  $('#bandeja').onclick = e => { const b = e.target.closest('[data-bb]'); if (b) { btabB = b.dataset.bb; pintarBandeja(); } const f = e.target.closest('[data-bf]'); if (f) { bfil = f.dataset.bf; pintarBandeja(); } const c = e.target.closest('[data-chat]'); if (c) abrirChat(c.dataset.chat); };
  try {
    if (btabB === 'actividad') {
      const r = await api('/api/notis' + (bfil ? '?tipo=' + bfil : '')); api('/api/notis/leidas', {}).then(contador).catch(() => {});
      $('#bC').innerHTML = `<div class="chips">${[['', 'Todo'], ['megusta', 'Me gusta'], ['comentarios', 'Comentarios'], ['menciones', 'Menciones'], ['seguidores', 'Seguidores'], ['regalos', 'Regalos'], ['live', 'LIVE'], ['pedido', 'Pedidos']].map(([k, n]) => `<button class="chip ${bfil === k ? 'on' : ''}" data-bf="${k}">${n}</button>`).join('')}</div>
      ${r.notis.map(n => `<div class="urow" ${n.video ? `data-ver="${esc(n.video)}"` : n.de ? `data-perfil="${esc(n.de.id)}"` : ''} style="${n.leida ? '' : 'background:#4A9BE814;border-radius:12px;padding-inline:8px'}">${n.de ? av(n.de, 's') : '<span class="av s" style="background:linear-gradient(135deg,#8FCBFF,#0B508B)">Y</span>'}<div class="grow">${esc(n.texto)}<div class="mini">${hace(n.creado)}</div></div></div>`).join('') || vacio('Aquí verá los me gusta, comentarios y seguidores nuevos.')}`;
    } else {
      const r = await api('/api/chats');
      $('#bC').innerHTML = r.chats.map(c => `<button class="urow" style="width:100%;text-align:left" data-chat="${esc(c.con.id)}">${av(c.con, 's')}<div class="grow"><b>${esc(c.con.nombre)}</b><div class="mini">${esc(c.ultimo)}</div></div>${c.noLeidos ? `<b class="dot" style="position:static">${c.noLeidos}</b>` : ''}</button>`).join('') || vacio('Escriba a alguien desde su perfil.');
    }
  } catch (e) { $('#bC').innerHTML = vacio(esc(e.message)); }
}
const abrirChat = intenta(async id => {
  const r = await api('/api/chats/' + id);
  extra(`${backBar(r.con ? r.con.nombre : 'Mensajes')}<div id="chatBox" style="min-height:50vh">${r.mensajes.map(m => `<div class="msg ${m.yo ? 'yo' : ''}" ${m.video ? `data-ver="${esc(m.video)}" style="cursor:pointer"` : ''}>${m.video ? '🎬 Video compartido' + (m.texto ? '<br>' : '') : ''}${esc(m.texto || '')}</div>`).join('') || '<p class="mini" style="text-align:center">Escriba el primer mensaje</p>'}</div>
  ${r.puedo ? `<form id="fChat" class="row" style="position:sticky;bottom:0;background:var(--bg);padding:8px 0"><input id="tChat" placeholder="Mensaje…" maxlength="1000" aria-label="Mensaje" autocomplete="off"><button class="btn">Enviar</button></form>` : '<p class="mini" style="text-align:center">Esta persona solo recibe mensajes de quienes sigue.</p>'}`);
  const f = $('#fChat'); if (f) f.onsubmit = intenta(async e => { e.preventDefault(); const t = $('#tChat').value.trim(); if (!t) return; await api('/api/chats/' + id, { texto: t }); abrirChat(id); });
  $('#extra').scrollTop = 1e6;
});
async function contador() { if (!YO) return; try { const r = await api('/api/contador'); const d = $('#dotB'); d.textContent = r.total > 99 ? '99+' : r.total; d.style.display = r.total ? '' : 'none'; } catch (e) {} }
setInterval(contador, 60000);

/* ---------- Mi perfil ---------- */
let pTab = 'mios';
async function pintarPerfil() {
  const p = $('#perfil'); p.innerHTML = '<div class="giro"></div>';
  let r, vs;
  try { r = await api('/api/yo'); YO = r.yo; COINS = r.coins; vs = await api('/api/mis-videos?t=' + pTab); } catch (e) { p.innerHTML = vacio(esc(e.message)); return; }
  const y = YO;
  p.innerHTML = `<div class="row" style="justify-content:flex-end;gap:6px"><button class="ico" data-studio aria-label="Estadísticas">📊</button><button class="ico" data-cfg aria-label="Configuración">☰</button></div>
  <div style="text-align:center"><div style="display:flex;justify-content:center">${av(y, 'l')}</div>
  <h2 style="margin:10px 0 0">${uname(y)}</h2><div class="mini">${esc(y.nombre)} ${y.privada ? '· 🔒 privada' : ''}</div>
  <div class="row" style="justify-content:center;gap:28px;margin:14px 0"><button data-lst="siguiendo"><b>${fmt(y.siguiendo)}</b><div class="mini">Siguiendo</div></button><button data-lst="seguidores"><b>${fmt(y.seguidores)}</b><div class="mini">Seguidores</div></button><div><b>${fmt(y.likes)}</b><div class="mini">Me gusta</div></div></div>
  <div class="row" style="justify-content:center;flex-wrap:wrap"><button class="btn ghost" data-edit>Editar perfil</button><button class="btn ghost" data-wallet><span class="coin"></span> ${(COINS ?? 0).toLocaleString('es-CO')}</button><button class="btn ghost" data-sharep>Compartir perfil</button></div>
  <p style="margin:12px 0 2px">${esc(y.bio)}</p>${y.link ? `<div class="mini">🔗 ${esc(y.link)}</div>` : ''}</div>
  <div class="subtabs">${[['mios', 'Videos'], ['reposts', 'Reposts'], ['guardados', 'Favoritos'], ['megusta', 'Me gusta 🔒']].map(([k, n]) => `<button class="${pTab === k ? 'on' : ''}" data-p="${k}">${n}</button>`).join('')}</div>
  ${pTab === 'guardados' && vs.videos.length ? `<div class="chips">${[...new Set(vs.videos.map(v => v.coleccion))].map(n => `<span class="chip">▤ ${esc(n)}</span>`).join('')}</div>` : ''}
  <div class="grid3">${vs.videos.map(v => tile(v)).join('')}</div>${vs.videos.length ? '' : vacio(pTab === 'mios' ? 'Aún no ha publicado. Toque + para subir su primer video.' : 'Nada por aquí todavía.')}
  <p class="firma">Yeetzo · de SkyNet Genesis</p>`;
  p.onclick = intenta(async e => {
    const t = e.target.closest('[data-p]'); if (t) { pTab = t.dataset.p; return pintarPerfil(); }
    if (e.target.closest('[data-edit]')) editarPerfil();
    if (e.target.closest('[data-wallet]')) billetera();
    if (e.target.closest('[data-cfg]')) config();
    if (e.target.closest('[data-studio]')) studio();
    if (e.target.closest('[data-sharep]')) { const l = location.origin + location.pathname + '#u=' + y.u; try { await navigator.clipboard.writeText(l); toast('Enlace del perfil copiado'); } catch (er) { toast(l); } }
    const l = e.target.closest('[data-lst]'); if (l) listaSeg(y.id, l.dataset.lst);
  });
}
function editarPerfil() {
  const y = YO;
  abrir(`<h3>Editar perfil</h3><div style="display:flex;justify-content:center;margin-bottom:6px">${av(y, 'l')}</div><p class="mini" style="text-align:center">La foto es la misma de su cuenta de SkyFanz.</p>
  <form id="fEd"><label class="mini">Nombre</label><input id="eN" value="${esc(y.nombre)}" maxlength="50"><label class="mini">Usuario en Yeetzo</label><input id="eU" value="${esc(y.u)}" maxlength="24"><label class="mini">Presentación</label><textarea id="eB" rows="2" maxlength="80">${esc(y.bio)}</textarea><label class="mini">Enlace</label><input id="eL" value="${esc(y.link)}" maxlength="120"><button class="btn" style="width:100%;margin-top:12px">Guardar</button></form>`);
  $('#fEd').onsubmit = intenta(async e => { e.preventDefault(); const r = await api('/api/perfil', { nombre: $('#eN').value, u: $('#eU').value, bio: $('#eB').value, link: $('#eL').value }); YO = r.yo; cerrar(); pintarPerfil(); toast('Perfil actualizado'); });
}
const billetera = intenta(async () => {
  const r = await api('/api/billetera'); COINS = r.coins;
  const R = Object.fromEntries(REG.map(g => [g[0], g]));
  abrir(`<h3>Billetera</h3><div class="card row"><span class="coin" style="width:34px;height:34px"></span><div class="grow"><b style="font-size:22px">${(r.coins ?? 0).toLocaleString('es-CO')}</b> SkyCoins<div class="mini">Saldo compartido con SkyFanz</div></div><button class="btn sm" data-rec>Recargar</button></div>
  <div class="card row"><span style="font-size:30px">💎</span><div class="grow"><b style="font-size:22px">${(+r.diamantes).toLocaleString('es-CO')}</b> diamantes<div class="mini">Lo que recibe en regalos.</div></div>${YO.teen ? '' : '<button class="btn sm ghost" data-ret>Cobrar</button>'}</div>
  <h3 style="text-align:left">Movimientos</h3>${r.historial.map(h => `<div class="urow"><span style="font-size:22px">${(R[h.regalo] || [])[1] || '🎁'}</span><div class="grow">${h.t === 'enviado' ? 'Regalo enviado' : 'Regalo recibido'}<div class="mini">${hace(h.creado)}</div></div><b>${h.t === 'enviado' ? '−' : '+'}${h.sc}</b></div>`).join('') || '<p class="mini">Sin movimientos.</p>'}`);
  sh.onclick = intenta(async e => { if (e.target.closest('[data-rec]')) recargar();
    if (e.target.closest('[data-ret]')) cobrar(); });
  function cobrar() { abrir(`<h3>Cobrar diamantes</h3><p class="mini">Mínimo 10.000 diamantes. SkyNet Genesis le escribe para hacer el pago.</p><form id="fRet" class="row"><input id="nRet" type="number" min="10000" placeholder="Cantidad" aria-label="Cantidad"><button class="btn">Solicitar</button></form>`);
    $('#fRet').onsubmit = intenta(async ev => { ev.preventDefault(); const r2 = await api('/api/retiro', { diamantes: +$('#nRet').value }); cerrar(); toast(r2.mensaje); }); }
});
const studio = intenta(async () => {
  const r = await api('/api/estudio'), max = Math.max(1, ...r.dias.map(d => d.n)), dn = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  extra(`${backBar('Estudio del creador')}<div class="grid2"><div class="card"><div class="mini">Visualizaciones (7 días)</div><b style="font-size:24px">${fmt(r.dias.reduce((a, d) => a + d.n, 0))}</b></div><div class="card"><div class="mini">Seguidores nuevos (7 días)</div><b style="font-size:24px">${fmt(r.seguidoresNuevos)}</b></div><div class="card"><div class="mini">Me gusta</div><b style="font-size:24px">${fmt(r.totales.likes)}</b></div><div class="card"><div class="mini">Comentarios</div><b style="font-size:24px">${fmt(r.totales.coms)}</b></div></div>
  <div class="card"><b>Visualizaciones por día</b><div class="bars">${r.dias.map(d => `<div style="height:${Math.max(2, d.n / max * 100)}%" title="${d.n}"><span>${dn[new Date(d.dia + 'T12:00').getDay()]}</span></div>`).join('')}</div></div>
  <h3>Sus videos más vistos</h3><div class="grid3">${r.top.map(v => tile(v)).join('') || '<p class="mini">Publique su primer video.</p>'}</div>`);
});
function config() {
  const c = YO.cfg || {}, sel = (id, v, ops) => `<select id="${id}" style="width:auto">${ops.map(([k, n]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  extra(`${backBar('Configuración y privacidad')}
  <h3>Cuenta</h3><label class="toggle"><span class="grow">Cuenta privada<div class="mini">Solo sus seguidores ven sus videos</div></span><input type="checkbox" class="sw" id="cPrivada" ${YO.privada ? 'checked' : ''}></label>
  <h3>Privacidad</h3><label class="toggle"><span class="grow">Quién puede comentar</span>${sel('cfCom', c.comentarios || 'todos', [['todos', 'Todos'], ['amigos', 'Amigos'], ['nadie', 'Nadie']])}</label>
  <label class="toggle"><span class="grow">Quién puede escribirme</span>${sel('cfMsg', c.mensajes || 'todos', [['todos', 'Todos'], ['seguidos', 'Quienes sigo'], ['nadie', 'Nadie']])}</label>
  <button class="opt" data-bloq>⛔ Cuentas bloqueadas</button>
  <button class="opt" data-verif>${YO.creador ? '👑 Creador de Yeetzo' : YO.verif ? '✓ Cuenta verificada' : '✓ Solicitar verificación'}</button>
  <h3>Reproducción</h3><label class="toggle"><span class="grow">Pasar al siguiente video solo</span><input type="checkbox" class="sw" id="cAuto" ${cfgL.autoscroll ? 'checked' : ''}></label>
  ${YO.super ? '<h3>Administración</h3><button class="opt" data-mod>⚑ Denuncias por revisar</button><button class="opt" data-vadm>✓ Verificaciones por revisar</button><button class="opt" data-prueba>💳 Pago de prueba de $1.000</button>' : ''}
  <button class="opt" data-inst>⬇ Instalar Yeetzo</button>
  <a class="opt" href="terminos.html" style="color:inherit;text-decoration:none">📄 Términos de uso</a><a class="opt" href="privacidad.html" style="color:inherit;text-decoration:none">🔐 Política de privacidad</a>
  <button class="opt" data-salir style="color:#FFB4C2">↩ Cerrar sesión</button>
  <p class="firma">Yeetzo · de SkyNet Genesis · contacto@skynetgenesis.com</p>`);
  $('#extra').onchange = intenta(async e => {
    const id = e.target.id;
    if (id === 'cAuto') { cfgL.autoscroll = e.target.checked; guardaCfg(); return toast('Guardado'); }
    const body = id === 'cPrivada' ? { privada: e.target.checked } : { cfg: id === 'cfCom' ? { comentarios: e.target.value } : { mensajes: e.target.value } };
    const r = await api('/api/perfil', body); YO = r.yo; toast('Guardado');
  });
  $('#extra').onclick = intenta(async e => {
    if (e.target.closest('[data-salir]')) { await api('/api/salir', {}).catch(() => {}); TOK = null; YO = null; guarda('zk_tok', null); go('feed'); renderFeed(); toast('Sesión cerrada'); }
    if (e.target.closest('[data-inst]')) instalar();
    if (e.target.closest('[data-prueba]')) pagarBold(await api('/api/pago-prueba', {}));
    if (e.target.closest('[data-mod]')) moderar();
    if (e.target.closest('[data-verif]')) verificacion();
    if (e.target.closest('[data-vadm]')) revisarVerif();
    if (e.target.closest('[data-bloq]')) { const r = await api('/api/bloqueados'); abrir(`<h3>Cuentas bloqueadas</h3>${r.lista.map(u => `<div class="urow">${av(u, 's')}<b class="grow">${uname(u)}</b><button class="btn sm ghost" data-ub="${esc(u.id)}">Desbloquear</button></div>`).join('') || '<p class="mini" style="text-align:center">No ha bloqueado a nadie.</p>'}`);
      sh.onclick = intenta(async ev => { const u = ev.target.closest('[data-ub]'); if (u) { await api(`/api/usuarios/${u.dataset.ub}/bloquear`, {}); cerrar(); toast('Desbloqueado'); } }); }
  });
}
const moderar = intenta(async () => {
  const r = await api('/api/admin/denuncias'), V = Object.fromEntries(r.videos.map(v => [v.id, v]));
  extra(`${backBar('Denuncias')}${r.denuncias.map(d => { const v = V[d.video]; return v ? `<div class="card row"><div style="width:70px">${tile(v)}</div><div class="grow"><b>${d.n} denuncias</b><div class="mini">${esc(d.motivos.join(', '))}</div><div class="mini">${uname(v.autor)}</div></div><div><button class="btn sm" data-oc="${esc(v.id)}">Ocultar</button><button class="btn sm ghost" data-ok="${esc(v.id)}" style="margin-top:6px">Está bien</button></div></div>` : ''; }).join('') || vacio('No hay denuncias pendientes.')}`);
  $('#extra').onclick = intenta(async e => { const o = e.target.closest('[data-oc]'), k = e.target.closest('[data-ok]'); if (o || k) { await api('/api/admin/videos/' + (o || k).dataset[o ? 'oc' : 'ok'], { ocultar: !!o }); moderar(); } });
});

/* ---------- Verificación ---------- */
const fecha = d => new Date(d).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
const verificacion = intenta(async () => {
  const r = await api('/api/verificacion');
  if (r.creador) return extra(`${backBar('Creador de Yeetzo')}<div class="card" style="text-align:center"><div style="font-size:46px">👑</div><h3>${uname(YO)}</h3><p>Usted es el creador de Yeetzo. Su cuenta lleva la <b>marca de verificación dorada</b> y la <b>corona</b>, que nadie más puede tener ni comprar.</p></div>`);
  const s = r.solicitud;
  let cuerpo;
  if (r.verificado) cuerpo = `<div class="card"><p><span class="ver">✓</span> <b>Su cuenta está verificada.</b></p>${r.hasta ? `<p class="mini">Vigente hasta el ${fecha(r.hasta)}. Renueve antes para no perder el sello.</p>` : ''}</div>`;
  else if (s && s.estado === 'pendiente') cuerpo = `<div class="card"><p><b>Pago recibido · en revisión.</b></p><p class="mini">Falta revisar su documento y una selfie. SkyNet Genesis le escribirá. El sello aparece apenas se apruebe.</p></div>`;
  else cuerpo = `<p>El sello azul confirma que la cuenta es de quien dice ser. Igual que en SkyFanz, <b>pagar no basta</b>: también revisamos su documento y una selfie.</p>${s && s.estado === 'rechazada' ? '<p class="mini" style="color:#FFB4C2">Su solicitud anterior no se aprobó; se le devuelve el pago.</p>' : ''}`;
  const puede = !YO.teen && !(s && s.estado === 'pendiente');
  extra(`${backBar('Verificación')}${cuerpo}${puede ? `<h3>${r.verificado ? 'Renovar' : 'Planes'}</h3>
    ${r.planes.map(p => `<label class="card row" style="gap:10px"><input type="radio" name="vplan" value="${p.k}" ${p.k === 'persona' ? 'checked' : ''}><span class="grow"><b>${esc(p.nombre)}</b><div class="mini">$${p.valor.toLocaleString('es-CO')} al mes</div></span></label>`).join('')}
    <input id="vNombre" placeholder="Nombre oficial (como en su documento o registro)" maxlength="80" value="${esc((s && s.nombre) || YO.nombre || '')}">
    <button class="btn" data-vpagar style="width:100%;margin-top:10px">Pagar con Bold</button>` : YO.teen ? '<p class="mini">La verificación es para mayores de 18 años.</p>' : ''}`);
  $('#extra').onclick = intenta(async e => {
    if (!e.target.closest('[data-vpagar]')) return;
    const tipo = ($('#extra input[name=vplan]:checked') || {}).value;
    pagarBold(await api('/api/verificacion', { tipo, nombre: $('#vNombre').value }));
  });
});
const revisarVerif = intenta(async () => {
  const r = await api('/api/admin/verificaciones');
  extra(`${backBar('Verificaciones')}${r.solicitudes.map(v => `<div class="card row">${av({ foto: v.foto, u: v.u, nombre: v.unombre }, 's')}<div class="grow"><b>@${esc(v.u)}</b><div class="mini">${esc(v.tipo)} · ${esc(v.nombre)} · pagó el ${fecha(v.creado)}</div></div><button class="btn sm" data-va="${esc(v.usuario)}">Aprobar</button><button class="btn sm ghost" data-vr="${esc(v.usuario)}">Rechazar</button></div>`).join('') || vacio('No hay solicitudes pagadas por revisar.')}`);
  $('#extra').onclick = intenta(async e => { const a = e.target.closest('[data-va]'), x = e.target.closest('[data-vr]'); if (a || x) { await api('/api/admin/verificaciones/' + (a ? a.dataset.va : x.dataset.vr), { aprobar: !!a }); toast(a ? 'Aprobada' : 'Rechazada'); revisarVerif(); } });
});

/* ---------- Instalar ---------- */
let dif = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); dif = e; });
function instalar() { if (dif) { dif.prompt(); dif = null; return; } abrir(`<h3>Instalar Yeetzo</h3><p><b>Computador (Chrome o Edge):</b> menú ⋮ › «Instalar Yeetzo».</p><p><b>Android:</b> menú ⋮ › «Agregar a la pantalla principal».</p><p><b>iPhone:</b> Compartir › «Agregar a inicio».</p>`); }
if ('serviceWorker' in navigator && !LOCAL) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- Arranque: despierta el servidor y abre ---------- */
(async () => {
  const msgs = ['Preparando sus videos…', 'Encendiendo los reflectores…', 'Casi listo…'];
  let i = 0; const tm = setInterval(() => { $('#esperaTxt').textContent = msgs[++i % msgs.length]; }, 4000);
  let vivo = false;
  for (let n = 0; n < 25 && !vivo; n++) { try { const r = await fetch(API + '/health', { signal: AbortSignal.timeout(4000) }); vivo = r.ok; } catch (e) {} if (!vivo) await new Promise(r => setTimeout(r, 1500)); }
  if (!vivo) { clearInterval(tm); $('#esperaTxt').innerHTML = 'Yeetzo está terminando de encenderse.<br>Intente de nuevo en unos minutos.<br><br><button class="btn" onclick="location.reload()">Intentar de nuevo</button>'; return; }
  clearInterval(tm);
  if (TOK) { try { const r = await api('/api/yo'); YO = r.yo; COINS = r.coins; } catch (e) {} }
  $('#espera').classList.add('no');
  const h = location.hash;
  if (/^#v=/.test(h)) { await renderFeed(); verVideo(h.slice(3)); }
  else if (/^#u=/.test(h)) { await renderFeed(); verPerfil(decodeURIComponent(h.slice(3))); }
  else { await renderFeed(); if (!YO) pedirEntrada(); }
  contador(); revisarRegresoBold();
})();
}

/* ---------- Ojito para ver la contraseña ---------- */
(() => {
  const ojo = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const tachado = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  document.querySelectorAll('input[type=password]').forEach(i => {
    const caja = document.createElement('div'); caja.className = 'clave-caja';
    i.parentNode.insertBefore(caja, i); caja.appendChild(i);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ojo'; b.setAttribute('aria-label', 'Ver contraseña'); b.innerHTML = ojo;
    b.onclick = () => { const ver = i.type === 'password'; i.type = ver ? 'text' : 'password'; b.innerHTML = ver ? tachado : ojo; b.setAttribute('aria-label', ver ? 'Ocultar contraseña' : 'Ver contraseña'); i.focus(); };
    caja.appendChild(b);
  });
})();
