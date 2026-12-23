/* Yeetzo — cliente conectado al servidor propio (yeetzo.apps.skynetgenesis.com).
   La cuenta es la de SkyFanz: se entra en SkyFanz y ese permiso se cambia por una sesión de Yeetzo. */
{
document.addEventListener('error',function(e){var t=e.target,v='https://skynet-red.onrender.com/m/';if(t&&t.src&&String(t.src).indexOf(v)===0)t.src=t.src.replace(v,'https://skyfanz.apps.skynetgenesis.com/m/')},true);
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const API = LOCAL ? 'http://127.0.0.1:3999' : 'https://yeetzo.apps.skynetgenesis.com';
const SKY = LOCAL ? 'http://127.0.0.1:3998' : 'https://skyfanz.apps.skynetgenesis.com';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => { n = +n || 0; return n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' M' : n >= 1e4 ? Math.round(n / 1e3) + ' mil' : n >= 1e3 ? (n / 1e3).toFixed(1).replace('.', ',') + ' mil' : String(n); };
const pesos = n => '$' + (+n).toLocaleString('es-CO');
const hace = f => { const s = (Date.now() - new Date(f)) / 1000; return s < 60 ? 'ahora' : s < 3600 ? 'hace ' + Math.floor(s / 60) + ' min' : s < 86400 ? 'hace ' + Math.floor(s / 3600) + ' h' : 'hace ' + Math.floor(s / 86400) + ' d'; };
const guarda = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
let TOK = lee('zk_tok'), YO = null, COINS = null;
let cfgL = {}; try { cfgL = JSON.parse(lee('zk_cfg') || '{}'); } catch (e) {}
cfgL = { vel: 1, autoscroll: false, ...cfgL };
const guardaCfg = () => guarda('zk_cfg', JSON.stringify(cfgL));

async function api(ruta, cuerpo, metodo) {
  const r = await fetch(API + ruta, { method: metodo || (cuerpo !== undefined ? 'POST' : 'GET'), headers: { 'content-type': 'application/json', ...(TOK ? { authorization: 'Bearer ' + TOK } : {}) }, body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && TOK && !/^\/api\/entrar/.test(ruta)) { const pa = lee('zk_tok_padre'); guarda('zk_tok_padre', null); if (pa && pa !== TOK) { TOK = pa; guarda('zk_tok', TOK); location.reload(); } else { TOK = null; guarda('zk_tok', null); YO = null; pedirEntrada(); } }
  if (!r.ok) { const e = new Error(j.error || 'No pudimos completar la acción.'); e.status = r.status; e.datos = j; throw e; }
  return j;
}
const intenta = fn => async (...a) => { try { return await fn(...a); } catch (e) { toast(e.message); } };
function toast(t) { const e = $('#toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(e._t); e._t = setTimeout(() => e.style.display = 'none', 2600); }
const bg = $('#sheetBg'), sh = $('#sheet');
function abrir(h) { sh.innerHTML = h; bg.classList.add('on'); sh.scrollTop = 0; sh.onclick = null; sh.onchange = null; guardaAtras(); }
function cerrar() { bg.classList.remove('on'); sh.innerHTML = ''; soltarAtras(); }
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
const av = (u, cls = '') => u ? `<span class="av ${cls}" style="background:linear-gradient(135deg,${colDe(u.id)})">${u.foto ? `<img src="${esc(u.foto)}" alt="">` : (window.siluetaURL ? `<img src="${siluetaURL(u.id || u.u, 'yeetzo')}" alt="">` : esc((u.nombre || u.u || '?')[0].toUpperCase()))}</span>` : '';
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
function pedirEntrada() { $$('video').forEach(v => { try { v.pause(); } catch (e) {} }); $('#entrada').classList.add('on'); }
$('#entrada').addEventListener('click', e => { const b = e.target.closest('[data-ent]'); if (!b) return; $$('[data-ent]').forEach(x => x.classList.toggle('on', x === b)); $('#fEntrar').style.display = b.dataset.ent === 'entrar' ? '' : 'none'; $('#fCrear').style.display = b.dataset.ent === 'crear' ? '' : 'none'; $('#fQr').style.display = b.dataset.ent === 'qr' ? '' : 'none'; if (b.dataset.ent === 'qr') qrIniciar(); else qrParar(); $('#eMsg').textContent = ''; if (b.dataset.ent === 'crear') irACrear('crear'); const fs = $('#fSky'); if (fs) fs.style.display = 'none'; });
async function sky(ruta, cuerpo) {
  const r = await fetch(SKY + ruta, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'No pudimos conectar con su cuenta.'); return j;
}
function entrarListo(r) {
  TOK = r.token; guarda('zk_tok', TOK); YO = r.yo; COINS = r.coins;
  $('#entrada').classList.remove('on');
  if (r.nuevo && r.sugeridos && r.sugeridos.length) bienvenida(r.sugeridos); else toast('Hola, ' + YO.nombre.split(' ')[0]);
  const ir = lee('zk_ir'); guarda('zk_ir', null);
  marcarLive(); renderFeed().then(() => { if (ir && /^#v=/.test(ir)) verVideo(ir.slice(3)); else if (ir && /^#u=/.test(ir)) verPerfil(decodeURIComponent(ir.slice(3))); }); contador();
  const vin = lee('zk_vin'); if (vin) { guarda('zk_vin', null); setTimeout(() => confirmarVinculo(vin), 600); }
}
async function cambiarSesion(tokenSky) { entrarListo(await api('/api/entrar', { token: tokenSky })); }
const eMsg = (t, ok) => { $('#eMsg').textContent = t || ''; $('#eMsg').style.color = ok ? 'var(--cl)' : '#FFB4C2'; };
$('#fEntrar').onsubmit = async e => {
  e.preventDefault(); eMsg('');
  try { entrarListo(await api('/api/entrar', { correo: $('#eCorreo').value.trim(), clave: $('#eClave').value })); }
  catch (er) { eMsg(er.message); }
};
let modoCuenta = 'crear';
function irACrear(modo) { modoCuenta = modo; $$('[data-ent]').forEach(x => x.classList.toggle('on', x.dataset.ent === 'crear')); $('#fEntrar').style.display = 'none'; $('#fCrear').style.display = '';
  $('#cPaso2').style.display = 'none'; $('#cEnviar').style.display = ''; $('#cListo').textContent = modo === 'recuperar' ? 'Guardar contraseña nueva' : 'Crear mi cuenta'; }
$('#eOlvido').onclick = () => { const c = $('#eCorreo').value.trim(); irACrear('recuperar'); if (c) $('#cCorreo').value = c; eMsg('Escriba su correo y le enviamos un código para crear una contraseña nueva.', true); };
$('#fCrear').onsubmit = async e => {
  e.preventDefault(); eMsg('');
  try {
    const r = await api('/api/cuenta/codigo', { correo: $('#cCorreo').value.trim() });
    $('#cAviso').textContent = ''; $('#cResto').style.display = 'none'; $('#cVer').style.display = ''; $('#cCodigo').value = '';
    $('#cPaso2').style.display = ''; $('#cEnviar').style.display = 'none';
    eMsg(r.enviado === false ? 'No pudimos enviar el correo. Intente de nuevo en un momento.' : 'Le enviamos un código al correo. Revise también la carpeta de spam.', r.enviado !== false);
    if (r.codigo) $('#cCodigo').value = r.codigo; // solo en pruebas locales
  } catch (er) { eMsg(er.message); }
};
// Con el código ya confirmado, el servidor dice si el correo tiene cuenta (así nadie puede averiguar correos ajenos)
$('#cVer').onclick = async () => {
  eMsg(''); const codigo = $('#cCodigo').value.trim(); if (!/^\d{6}$/.test(codigo)) { eMsg('Escriba los 6 números del código.'); $('#cCodigo').focus(); return; }
  try {
    const r = await api('/api/cuenta/estado', { correo: $('#cCorreo').value.trim(), codigo });
    if (modoCuenta === 'crear' && r.tieneYeetzo) modoCuenta = 'recuperar';
    if (modoCuenta === 'recuperar' && !r.tieneYeetzo) modoCuenta = 'crear';
    const unir = modoCuenta === 'crear' && r.enSkyfanz;
    $('#cDatos').style.display = modoCuenta === 'crear' && !r.enSkyfanz ? '' : 'none';
    $('#cAviso').textContent = modoCuenta === 'recuperar' ? 'Su correo ya tiene cuenta de Yeetzo. Escriba su contraseña nueva.' : unir ? 'Ese correo ya tiene cuenta en SkyFanz: conservará su perfil y sus SkyCoins. Solo cree su contraseña de Yeetzo.' : '';
    $('#cClaveL').textContent = modoCuenta === 'recuperar' ? 'Contraseña nueva de Yeetzo (mínimo 8 caracteres)' : 'Cree su contraseña de Yeetzo (mínimo 8 caracteres)';
    $('#cListo').textContent = modoCuenta === 'recuperar' ? 'Guardar contraseña nueva' : 'Crear mi cuenta';
    $('#cResto').style.display = ''; $('#cVer').style.display = 'none'; eMsg('');
  } catch (er) { eMsg(er.message); }
};
$('#cListo').onclick = async () => {
  eMsg('');
  const falta = [['#cCodigo', 'Escriba el código que le llegó al correo.']].concat(modoCuenta === 'recuperar' ? [] : [['#cNombre', 'Escriba su nombre.'], ['#cU', 'Escoja un nombre de usuario.'], ['#cNac', 'Escriba su fecha de nacimiento.']])
    .concat([['#cClave', 'Cree su contraseña de Yeetzo (mínimo 8 caracteres).']]).find(([s]) => !$(s).value.trim());
  if (falta) { eMsg(falta[1]); $(falta[0]).focus(); return; }
  const base = { correo: $('#cCorreo').value.trim(), codigo: $('#cCodigo').value.trim(), clave: $('#cClave').value };
  try {
    const r = modoCuenta === 'recuperar' ? await api('/api/cuenta/recuperar', base)
      : await api('/api/cuenta/crear', { ...base, nombre: $('#cNombre').value.trim(), u: $('#cU').value.trim().toLowerCase(), nac: $('#cNac').value, ciudad: $('#cCiudad').value.trim() });
    entrarListo(r);
  } catch (er) { eMsg(er.message); }
};
$('#eSky').onclick = () => {
  $$('[data-ent]').forEach(x => x.classList.remove('on')); $('#fEntrar').style.display = 'none'; $('#fCrear').style.display = 'none'; eMsg('');
  let f = $('#fSky'); if (!f) { f = document.createElement('form'); f.id = 'fSky';
    f.innerHTML = `<p class="mini">Use el correo y la contraseña de su cuenta de SkyFanz.</p><label>Correo de SkyFanz</label><input id="sCorreo" type="email" autocomplete="username" required><label>Contraseña de SkyFanz</label><input id="sClave" type="password" autocomplete="current-password" required><button class="btn" style="width:100%;margin-top:16px">Entrar con SkyFanz</button>`;
    $('#eMsg').before(f);
    f.onsubmit = async e => { e.preventDefault(); eMsg(''); try { const r = await sky('/api/entrar', { correo: $('#sCorreo').value.trim(), clave: $('#sClave').value }); await cambiarSesion(r.token); } catch (er) { eMsg(er.message); } }; }
  f.style.display = '';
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
// Enlace compartido #v=<id>: ese video va primero aunque el inicio vuelva a pintar el feed (v34)
let vPend = /^#v=/.test(location.hash) ? location.hash.slice(3) : null; if (vPend) setTimeout(() => { vPend = null; }, 20000);
async function renderFeed() {
  const f = $('#feed');
  if ((filtro !== 'parati') && !YO) { f.innerHTML = vacio('Entre con su cuenta para ver a quienes sigue.<br><br><button class="btn" data-entrar>Entrar</button>'); return; }
  try { await cargarFeed(false); } catch (e) { f.innerHTML = vacio(esc(e.message) + '<br><br><button class="btn" data-ir="parati">Reintentar</button>'); return; }
  if (vPend && filtro === 'parati') { const i = lista.findIndex(x => x.id === vPend); if (i > 0) lista.unshift(lista.splice(i, 1)[0]); else if (i < 0) { try { lista.unshift((await api('/api/videos/' + vPend)).video); } catch (e) { vPend = null; } } }
  f.innerHTML = (filtro === 'amigos' ? '<div id="histFila"></div>' : '') + (lista.length ? lista.map(clipHTML).join('') :
    vacio(filtro === 'parati' ? 'Todavía no hay videos. ¡Sea el primero en publicar!<br><br><button class="btn" data-crear>Publicar un video</button>' : 'Aquí aparecerán los videos de quienes sigue.<br><br><button class="btn" data-ir="parati">Ver «Para ti»</button>'));
  if (filtro === 'amigos') pintarHistorias();
  f.scrollTop = 0; observar();
}
const infoSon = v => v.sonidoInfo ? [v.sonidoInfo.nombre, colDe(v.sonidoInfo.id)] : SON[v.sonido];
function clipHTML(v) {
  const s = infoSon(v), p = v.producto;
  const media = v.tipo === 'foto' ? `<img class="ph" src="${esc(urlVer(v.url))}" alt="" style="filter:${esc(v.filtro)}">` : `<video src="${esc(urlVer(v.url))}" ${v.poster ? `poster="${esc(urlVer(v.poster))}"` : ''} loop playsinline muted preload="metadata" style="filter:${esc(v.filtro)}"></video>`;
  return `<article class="clip" data-id="${esc(v.id)}"${v.promo ? ` data-promo="${esc(v.promo)}"` : ''}>${media}<div class="shade"></div>
  ${v.audio_sonido && v.sonidoInfo && v.sonidoInfo.url ? `<audio class="pista" src="${esc(urlVer(v.sonidoInfo.url))}" loop preload="none" data-desde="${+v.sonidoInfo.desde || 0}"></audio>` : ''}
  ${v.subs && v.subs.length ? '<div class="subt" aria-live="off"></div>' : ''}
  ${v.overlay ? `<div class="overlay">${esc(v.overlay)}</div>` : ''}
  <button class="mudo" data-a="sonar" aria-label="Activar sonido" ${sonido ? 'hidden' : ''}><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg></button>
  ${cfgL.vel !== 1 ? `<span class="pill speed">${cfgL.vel}x</span>` : ''}
  <div class="meta">
   ${v.promo ? '<span class="tag patro">Patrocinado</span>' : ''}${v.yoRepost ? '<div class="mini" style="color:#fff">↻ Usted lo reposteó</div>' : ''}${v.duo_de ? '<span class="tag lista">Dúo</span>' : ''}${v.union_de ? '<span class="tag lista">Unido</span>' : ''}
   <div class="u" data-perfil="${esc(v.autor.id)}">${uname(v.autor)} <small class="mini">· ${hace(v.creado)}</small></div>
   <p>${rich(v.texto)}</p>
   ${s ? `<div class="snd" data-sonido="${esc(v.sonido)}">♪ <span>${esc(s[0])}</span></div>` : v.tipo === 'video' ? `<div class="snd" data-sonido="${esc('v:' + v.id)}">♪ <span>Sonido original — @${esc(v.autor.u)}</span></div>` : ''}
   
  </div>
  <div class="rail">
   <button data-a="seguir" aria-label="Perfil">${av(v.autor)}${v.yoSigo || v.mio ? '' : '<span class="plus">+</span>'}</button>
   <button data-a="like" class="${v.yoLike ? 'liked' : ''}" aria-label="Me gusta">${I.heart}<span>${fmt(v.likes)}</span></button>
   <button data-a="com" aria-label="Comentarios">${I.com}<span>${fmt(v.coms)}</span></button>
   <button data-a="save" class="${v.yoGuardo ? 'saved' : ''}" aria-label="Favoritos">${I.save}<span>${v.yoGuardo ? 'Guardado' : 'Guardar'}</span></button>
   ${v.mio ? '' : `<button data-a="regalo" aria-label="Regalar SkyCoins">${I.gift}<span>Regalo</span></button>`}
   <button data-a="share" aria-label="Compartir">${I.share}<span>${fmt(v.shares)}</span></button>
   ${s || v.tipo === 'video' ? `<button data-sonido="${esc(s ? v.sonido : 'v:' + v.id)}" aria-label="Sonido"><span class="disc"><i style="background:${s ? s[1] : colDe(v.id)}"></i></span></button>` : ''}
  </div><div class="prog"><i></i></div></article>`;
}
let io, actual = null, sonido = lee('zk_sonido') !== '0';
// Sonido encendido de fábrica, como TikTok. Si el teléfono no deja sonar antes del primer toque, suena en silencio y el primer toque lo enciende.
let esperaToque = false, toqueSonido = 0;
const ponMudos = () => $$('[data-a="sonar"]').forEach(x => x.hidden = sonido);
function reproducir(c) {
  const vd = c.querySelector('video'), pa = c.querySelector('audio.pista');
  if (vd) { vd.muted = !sonido || !!pa; vd.playbackRate = cfgL.vel; }
  if (pa) { pa.muted = !sonido; pa.currentTime = +pa.dataset.desde || 0; }
  const quien = pa || vd; if (!quien) return;
  const p = quien.play(); if (pa && vd) vd.play().catch(() => {});
  if (p && p.catch) p.catch(err => {
    if (!sonido || !err || err.name !== 'NotAllowedError') return;
    // el teléfono bloqueó el sonido sin un toque: seguimos en silencio y esperamos el primer toque
    quien.muted = true; quien.play().catch(() => {});
    if (!esperaToque) { esperaToque = true; sonido = false; ponMudos();
      const activar = ev => { document.removeEventListener('pointerdown', activar, true); esperaToque = false; if (ev && ev.target && ev.target.closest && ev.target.closest('[data-a="sonar"]')) return; sonido = true; ponMudos(); toqueSonido = Date.now();
        if (actual) { const v2 = actual.querySelector('video'), p2 = actual.querySelector('audio.pista'); if (p2) { p2.muted = false; p2.play().catch(() => {}); } else if (v2) { v2.muted = false; v2.play().catch(() => {}); } } };
      document.addEventListener('pointerdown', activar, true); }
  });
}
// Aviso cuando el video no trae audio (p. ej. videos de archivo sin pista)
const avisarMudo = c => setTimeout(() => { const vd = c && c.querySelector('video'); if (!sonido || !vd || c.querySelector('audio.pista') || actual !== c || vd.paused) return;
  if (vd.webkitAudioDecodedByteCount === 0 || vd.mozHasAudio === false) toast('Este video no tiene sonido'); }, 1500);
function observar() {
  if (io) io.disconnect();
  io = new IntersectionObserver(es => es.forEach(e => {
    const c = e.target, vd = c.querySelector('video');
    const pa = c.querySelector('audio.pista');
    if (e.isIntersecting) { actual = c; c._t0 = performance.now(); avisarMudo(c); reproducir(c); api('/api/videos/' + c.dataset.id + '/vista', {}).catch(() => {});
      if (c === $$('#feed .clip').slice(-3)[0] && filtro === 'parati' && !fin) cargarFeed(true).then(agregarNuevos).catch(() => {}); }
    else { if (vd) vd.pause(); if (pa) pa.pause(); if (actual === c) actual = null; }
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
      const st = actual.querySelector('.subt'); if (st && v && v.subs) { const tt = vd.currentTime - a, sb = v.subs.find(x => tt >= x.t0 && tt <= x.t1 + .3); const tx = (cfgL.subs !== false && sb) ? sb.txt : ''; if (st.textContent !== tx) st.textContent = tx; st.style.display = tx ? '' : 'none'; }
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
  if (clip.dataset.promo && !clip._clic) { clip._clic = 1; api('/api/promos/' + clip.dataset.promo + '/clic', {}).catch(() => {}); }
  const b = e.target.closest('button[data-a]');
  if (!b) {
    if (e.target.closest('a,[data-perfil],[data-sonido],[data-prod]')) return;
    const now = Date.now();
    if (clip._last && now - clip._last < 300) { clearTimeout(clip._tm); like(id, true); const r = clip.getBoundingClientRect(), p = document.createElement('span'); p.className = 'pop'; p.textContent = '❤'; p.style.left = (e.clientX - r.left - 45) + 'px'; p.style.top = (e.clientY - r.top - 60) + 'px'; clip.appendChild(p); setTimeout(() => p.remove(), 800); }
    else if (Date.now() - toqueSonido < 700) { /* ese toque solo encendió el sonido */ }
    else clip._tm = setTimeout(() => { const vd = clip.querySelector('video'), pa = clip.querySelector('audio.pista'); if (vd) { vd.paused ? vd.play() : vd.pause(); if (pa) vd.paused ? pa.pause() : pa.play().catch(() => {}); clip.classList.toggle('paused', vd.paused); } }, 300);
    clip._last = now; return;
  }
  const a = b.dataset.a;
  if (a === 'sonar') { sonido = !sonido; guarda('zk_sonido', sonido ? '1' : '0'); esperaToque = false; avisarMudo(clip); $$('#feed video, #feed audio').forEach(x => x.muted = true); const vd = clip.querySelector('video'), pa = clip.querySelector('audio.pista'); if (pa) { pa.muted = !sonido; pa.play().catch(() => {}); } else if (vd) vd.muted = !sonido; $$('[data-a="sonar"]').forEach(x => x.hidden = sonido); }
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
/* Rueda del mouse y touchpad: un video por gesto, siempre encajado (como TikTok en el computador) */
(() => {
  const f = $('#feed'); let bloqueo = 0, acum = 0;
  const ir = dir => { const h = f.clientHeight, i = Math.round(f.scrollTop / h) + dir, max = f.querySelectorAll('.clip').length - 1;
    f.scrollTo({ top: Math.max(0, Math.min(max, i)) * h, behavior: 'smooth' }); };
  f.addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    const ahora = Date.now(); if (ahora < bloqueo) { bloqueo = Math.max(bloqueo, ahora + 220); return; } // la inercia del touchpad no salta otro video
    acum += e.deltaY; if (Math.abs(acum) < 30) return;
    ir(acum > 0 ? 1 : -1); acum = 0; bloqueo = ahora + 650;
  }, { passive: false });
  window.__irClip = ir;
})();
addEventListener('keydown', e => { if (e.key === 'Escape') { cerrar(); cerrarStory(); } if (!$('#feed').classList.contains('on') || bg.classList.contains('on') || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); window.__irClip(e.key === 'ArrowDown' ? 1 : -1); } });

/* clics globales */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tag]'); if (t) { e.preventDefault(); cerrar(); return verTag(t.dataset.tag); }
  const at = e.target.closest('[data-at]'); if (at) { e.preventDefault(); cerrar(); return verPerfil(at.dataset.at); }
  const pf = e.target.closest('[data-perfil]'); if (pf) { cerrar(); return verPerfil(pf.dataset.perfil); }
  const so = e.target.closest('[data-sonido]'); if (so) { cerrar(); return verSonido(so.dataset.sonido); }
  const vv = e.target.closest('[data-ver]'); if (vv) { cerrar(); return verVideo(vv.dataset.ver); }
  if (e.target.closest('[data-back]')) { const f = atras; atras = null; f ? f() : go(prev); }
});
const verVideo = intenta(async id => { let v = vDe(id); if (!v) { v = (await api('/api/videos/' + id)).video; lista.unshift(v); } go('feed'); if (!$(`.clip[data-id="${CSS.escape(id)}"]`)) { const d = document.createElement('div'); d.innerHTML = clipHTML(v); $('#feed').prepend(d.firstElementChild); observar(); } $(`.clip[data-id="${CSS.escape(id)}"]`).scrollIntoView(); });

/* opciones del video */
function abrirOpciones(v) {
  if (!v) return;
  abrir(`<h3>Opciones</h3>
  <div class="row" style="justify-content:space-between"><span>Velocidad</span><div class="chips" style="margin:0">${[0.5, 1, 1.5, 2].map(x => `<button class="chip ${cfgL.vel === x ? 'on' : ''}" data-vel="${x}">${x}x</button>`).join('')}</div></div>
  <label class="toggle"><span class="grow">Pasar al siguiente video solo</span><input type="checkbox" class="sw" id="oAuto" ${cfgL.autoscroll ? 'checked' : ''}></label>
  ${v.subs && v.subs.length ? `<label class="toggle"><span class="grow">Subtítulos</span><input type="checkbox" class="sw" id="oSubs" ${cfgL.subs !== false ? 'checked' : ''}></label>` : ''}
  <button class="opt" data-o="noint"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg> No me interesa</button><button class="opt" data-o="guardar"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg> Guardar en una colección</button>
  ${v.tipo === 'video' ? `<button class="opt" data-o="usar"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg> Usar este sonido</button>${v.descargable || v.mio ? '<button class="opt" data-o="desc"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v13M7 11l5 5 5-5M4 21h16"/></svg> Descargar con marca Yeetzo</button>' : ''}` : ''}
  ${v.mio && v.priv === 'todos' ? '<button class="opt" data-o="promo"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg> Promocionar este video</button>' : ''}
  ${v.promo ? `<button class="opt" data-o="silen"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.7 3.6A6 6 0 0 1 18 8c0 3.5.8 5.6 1.6 7M6 8c0 7-3 9-3 9h11"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0M3 3l18 18"/></svg> No mostrar anuncios de @${esc(v.autor.u)}</button>` : ''}<button class="opt" data-o="den"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg> Denunciar</button>
  ${v.mio ? '<button class="opt" data-o="borrar"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg> Eliminar mi video</button>' : `<button class="opt" data-o="bloq"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg> Bloquear a @${esc(v.autor.u)}</button>`}`);
  sh.onclick = intenta(async e => {
    const x = e.target.closest('[data-vel]'); if (x) { cfgL.vel = +x.dataset.vel; guardaCfg(); $$('#sheet [data-vel]').forEach(c => c.classList.toggle('on', c === x)); $$('#feed video').forEach(y => y.playbackRate = cfgL.vel); return; }
    const o = e.target.closest('[data-o]'); if (!o) return; const w = o.dataset.o;
    if (w === 'noint') { lista = lista.filter(y => y.id !== v.id); $(`.clip[data-id="${CSS.escape(v.id)}"]`)?.remove(); cerrar(); toast('Le mostraremos menos videos como este'); }
    if (w === 'guardar') guardarEn(v, true);
    if (w === 'desc') { cerrar(); descargarConMarca(v); }
    if (w === 'usar') { cerrar(); crear.son = v.sonido && v.audio_sonido ? v.sonido : 'v:' + v.id; crear.sonNombre = (infoSon(v) || ['Sonido original — @' + v.autor.u])[0]; go('crear'); }
    if (w === 'promo') { cerrar(); promocionar(v); }
    if (w === 'silen') { if (necesitaCuenta()) return; const sil = [...new Set([...((YO.cfg || {}).silenciados || []), v.autor.id])]; YO = (await api('/api/perfil', { cfg: { silenciados: sil } })).yo; cerrar(); toast('No verá más anuncios de @' + v.autor.u); }
    if (w === 'den') denunciar(v);
    if (w === 'bloq') { if (necesitaCuenta()) return; await api(`/api/usuarios/${v.autor.id}/bloquear`, {}); cerrar(); toast('Bloqueó a @' + v.autor.u); renderFeed(); }
    if (w === 'borrar') { await api(`/api/videos/${v.id}/borrar`, {}); cerrar(); toast('Video eliminado'); renderFeed(); }
  });
  $('#oAuto').onchange = e => { cfgL.autoscroll = e.target.checked; guardaCfg(); };
  const os = $('#oSubs'); if (os) os.onchange = e => { cfgL.subs = e.target.checked; guardaCfg(); };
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
  abrir(`<h3>Guardar en favoritos</h3>${cols.map(n => `<button class="opt" data-col="${esc(n)}"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg> ${esc(n)}</button>`).join('')}
  <form id="fCol" class="row" style="margin-top:10px"><input id="nCol" placeholder="Nueva colección" maxlength="40" aria-label="Nueva colección"><button class="btn">Crear</button></form>`);
  const g = intenta(async n => { await api(`/api/videos/${v.id}/guardar`, { coleccion: n }); cerrar(); reemplazar({ ...v, yoGuardo: true }); toast('Guardado en «' + n + '»'); });
  sh.onclick = e => { const c = e.target.closest('[data-col]'); if (c) g(c.dataset.col); };
  $('#fCol').onsubmit = ev => { ev.preventDefault(); const n = $('#nCol').value.trim(); if (!n) return; guarda('zk_cols', JSON.stringify([...cols.filter(x => x !== 'Favoritos'), n])); g(n); };
}
const seguir = async id => { if (necesitaCuenta()) return null; try { const r = await api(`/api/usuarios/${id}/seguir`, {}); toast(r.pendiente ? 'Solicitud enviada. Esta cuenta es privada.' : r.yoSigo ? 'Ahora lo sigue' : r.pendiente === false ? 'Solicitud cancelada' : 'Dejó de seguirlo'); return r.yoSigo; } catch (e) { toast(e.message); return null; } };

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
const VAL_DIAMANTE = 10; // pesos por diamante (lo confirma el servidor)
async function abrirRegalo(u, ctx, alEnviar) {
  if (necesitaCuenta()) return;
  if (COINS == null) try { COINS = (await api('/api/yo')).coins; } catch (e) {}
  let sel = 0;
  const pint = () => {
    abrir(`<h3>Regalar a ${uname(u)}</h3><p class="mini" style="text-align:center">Saldo: <span class="coin"></span> <b>${(COINS ?? 0).toLocaleString('es-CO')}</b> SkyCoins (los mismos de SkyFanz)</p>
    <div class="gifts">${REG.map((g, i) => `<button class="gift ${i === sel ? 'on' : ''}" data-g="${i}"><b>${g[1]}</b>${g[2]}<div class="mini">${g[3]} SC</div></button>`).join('')}</div>
    <p class="mini" style="text-align:center;margin:10px 0 0">${uname(u)} recibe ${REG[sel][3].toLocaleString('es-CO')} ${REG[sel][3] === 1 ? 'diamante' : 'diamantes'} (${pesos(REG[sel][3] * VAL_DIAMANTE)})</p>
    <div class="row" style="margin-top:14px"><button class="btn ghost" data-rec>Recargar</button><button class="btn grow" id="enviarRegalo">Enviar ${REG[sel][2]}</button></div>`);
    sh.onclick = intenta(async e => {
      const g = e.target.closest('[data-g]'); if (g) { sel = +g.dataset.g; return pint(); }
      if (e.target.closest('[data-rec]')) return recargar();
      if (e.target.id === 'enviarRegalo') { const r = await api('/api/regalo', { para: u.id, regalo: REG[sel][0], ...ctx }); COINS = r.saldo; cerrar(); toast('Envió ' + REG[sel][1] + ' ' + REG[sel][2]); alEnviar && alEnviar(REG[sel]); }
    });
  }; pint();
}
/* App de Google Play (14 dic 2026): Google exige su propio cobro para compras digitales; mientras se conecta,
   en la app de Play no se ofrecen compras (recargas, promociones, sello, pago de prueba). En la web sigue Bold. */
const PLAY = (() => { try { const q = new URLSearchParams(location.search).get('app') === 'play' || document.referrer.startsWith('android-app://'); if (q) sessionStorage.setItem('yz_play', '1'); return q || sessionStorage.getItem('yz_play') === '1'; } catch (e) { return false; } })();
if (PLAY) document.documentElement.classList.add('play');
const NO_PLAY = 'Esta opción no está disponible en esta versión de la app.';
async function recargar() {
  if (PLAY) return toast(NO_PLAY);
  if (necesitaCuenta()) return;
  if (YO.teen) return toast('Las compras son para mayores de 18 años.');
  const r = await api('/api/billetera').catch(e => (toast(e.message), null)); if (!r) return;
  abrir(`<h3>Recargar SkyCoins</h3><p class="mini" style="text-align:center">Se suman a su saldo de SkyFanz y Yeetzo. Pago seguro con Bold (PSE, Nequi, tarjeta).</p>
  <div class="gifts">${r.paquetes.map(p => `<button class="gift" data-r="${p.k}"><b><span class="coin" style="width:26px;height:26px"></span></b>${p.coins.toLocaleString('es-CO')}<div class="mini">${pesos(p.valor)}</div></button>`).join('')}</div>`);
  sh.onclick = intenta(async e => { const b = e.target.closest('[data-r]'); if (!b) return; const p = await api('/api/recarga', { paquete: b.dataset.r }); pagarBold(p); });
}
function pagarBold(p) {
  if (PLAY) return toast(NO_PLAY);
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
   ${v.duo ? '<button data-s="duo"><i><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="8" height="16" rx="2"/><rect x="13" y="4" width="8" height="16" rx="2"/></svg></i>Dúo</button><button data-s="unir"><i><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/></svg></i>Unir</button>' : ''}
   <button data-s="copiar"><i><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg></i>Copiar enlace</button>
   <button data-s="dm"><i><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg></i>Enviar</button>
   <a href="https://vokkia.com/?compartir=${encodeURIComponent(link)}" target="_blank" rel="noopener" data-s="fuera" style="display:flex;flex-direction:column;align-items:center;gap:6px;color:inherit;text-decoration:none"><i style="width:50px;height:50px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:22px;background:var(--sur2);border:1px solid var(--line)"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/></svg></i>Vokkia</a>
   <a href="https://skyfanz.com/?compartir=${encodeURIComponent(link)}" target="_blank" rel="noopener" data-s="fuera" style="display:flex;flex-direction:column;align-items:center;gap:6px;color:inherit;text-decoration:none"><i style="width:50px;height:50px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:22px;background:var(--sur2);border:1px solid var(--line)"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/></svg></i>SkyFanz</a>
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
function verStory(i) { sv = { i, j: 0 }; $('#storyV').classList.add('on'); pintaStory(); guardaAtras(); }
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

/* ---------- Botón «atrás» del teléfono (v32) ----------
   Antes el atrás del celular sacaba de la app. Ahora, mientras haya algo abierto
   (pantalla distinta del inicio, hoja, historia, cámara), se guarda una marca en el
   historial: el atrás del teléfono hace lo mismo que la flecha «Volver» de la app. */
let saltarPop = false;
function hayAbierto() { return bg.classList.contains('on') || $('#storyV')?.classList.contains('on') || $('#camara')?.classList.contains('on') || vistaAct !== 'feed'; }
function guardaAtras() { if (!(history.state && history.state.yz)) history.pushState({ yz: 1 }, ''); }
function soltarAtras() { setTimeout(() => { if (!hayAbierto() && history.state && history.state.yz) { saltarPop = true; history.back(); } }, 0); }
function atrasApp() {
  if (bg.classList.contains('on')) return cerrar();
  if ($('#storyV')?.classList.contains('on')) return cerrarStory();
  if ($('#camara')?.classList.contains('on')) { if (est.panel) { est.panel = ''; return pintarEstudio(); } return cerrarCam(); }
  if (vistaAct === 'live') { const fin = $('[data-lfin]'); if (fin) return fin.click(); const lx = $('[data-lx]'); if (lx) return lx.click(); }
  if (vistaAct !== 'feed') { const f = atras; atras = null; return f ? f() : go(prev); }
}
window.addEventListener('popstate', () => {
  if (saltarPop) { saltarPop = false; return; }
  atrasApp();
  setTimeout(() => { if (hayAbierto()) guardaAtras(); }, 50);
});
/* ---------- Navegación ---------- */
let prev = 'feed', atras = null, vistaAct = 'feed';
function go(v) {
  if (v !== 'extra') atras = null;
  if (['crear', 'bandeja', 'perfil'].includes(v) && necesitaCuenta()) return;
  // «Volver» regresa a la pantalla principal anterior (nunca a la misma)
  if (v !== vistaAct && !['extra', 'live'].includes(vistaAct) && vistaAct !== v) prev = vistaAct;
  if (prev === v) prev = 'feed';
  vistaAct = v;
  $$('.view').forEach(x => x.classList.toggle('on', x.id === v));
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $('#top').style.display = v === 'feed' ? 'flex' : 'none';
  $$('#feed video').forEach(x => { if (v !== 'feed') x.pause(); });
  if (v !== 'live') salirLive();
  if (v === 'feed') observar();
  ({ perfil: pintarPerfil, crear: pintarCrear, bandeja: pintarBandeja, buscar: pintarBuscar })[v]?.();
  $('#' + v).scrollTop = 0;
  if (v === 'feed') soltarAtras(); else guardaAtras();
}
$('#nav').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v === 'amigos') { if (necesitaCuenta()) return; setFiltro('amigos'); $$('#nav button').forEach(x => x.classList.toggle('on', x === b)); return; } if (b.dataset.v === 'crear' && !crear.blob) { if (necesitaCuenta()) return; crear.modo = 'post'; crear.de = null; return abrirEstudio('camara'); } go(b.dataset.v); };
function setFiltro(f) { filtro = f; $$('#feedTabs button').forEach(b => b.classList.toggle('on', b.dataset.f === f)); go('feed'); renderFeed(); }
$('#feedTabs').onclick = e => { const b = e.target.closest('button'); if (b) setFiltro(b.dataset.f); };
$('#btnBuscar').onclick = () => go('buscar');
$('#btnLive').onclick = () => verLives();
async function marcarLive() { if (!YO) return; try { const r = await api('/api/lives'); $('#btnLive').classList.toggle('al-aire', !!(r.lives && r.lives.length)); } catch (e) {} }
setInterval(marcarLive, 60000);
function extra(h) { const x = $('#extra'); x.innerHTML = h; x.onclick = null; x.onchange = null; x.onsubmit = null; go('extra'); }

/* ---------- Buscar, etiquetas, sonidos ---------- */
let bq = '', btab = 'principal', bres = null;
async function pintarBuscar() {
  const hist = JSON.parse(lee('zk_hb') || '[]');
  $('#buscar').innerHTML = `${backBar('Buscar')}<form id="fBus"><input id="qBus" type="search" placeholder="Buscar personas, videos, sonidos, #etiquetas" value="${esc(bq)}" aria-label="Buscar"></form><div id="bCuerpo"></div>`;
  $('#fBus').onsubmit = e => { e.preventDefault(); bq = $('#qBus').value.trim(); if (bq) guarda('zk_hb', JSON.stringify([bq, ...hist.filter(x => x !== bq)].slice(0, 8))); btab = 'principal'; bres = null; pintarBuscar(); };
  const cu = $('#bCuerpo');
  if (!bq) {
    const t = await api('/api/tendencias').catch(() => ({ etiquetas: [] }));
    cu.innerHTML = `${hist.length ? `<h3>Recientes <button class="mini" style="float:right" data-borrah>Borrar todo</button></h3><div class="chips" style="flex-wrap:wrap">${hist.map(h => `<button class="chip" data-q="${esc(h)}"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg> ${esc(h)}</button>`).join('')}</div>` : ''}
    <h3>Tendencias</h3>${t.etiquetas.map((x, i) => `<button class="opt" data-tag="${esc(x.t)}"><b style="color:var(--cl)">${i + 1}</b> #${esc(x.t)}<span class="mini grow" style="text-align:right">${fmt(x.n)} ${+x.n === 1 ? 'video' : 'videos'}</span></button>`).join('') || '<p class="mini">Aún no hay tendencias.</p>'}
    <h3>Sonidos</h3><div id="bSon"><div class="giro"></div></div>`;
    api('/api/sonidos').then(r => { const b = $('#bSon'); if (b) b.innerHTML = r.sonidos.slice(0, 12).map(x => `<button class="opt" data-sonido="${esc(x.id)}"><span class="disc" style="animation:none;width:36px;height:36px"><i style="background:${colDe(x.id)}"></i></span><span class="grow">${esc(x.nombre)}</span><span class="mini">${fmt(x.videos)} videos</span></button>`).join('') || '<p class="mini">Aún no hay sonidos. Suba el suyo al crear un video.</p>'; }).catch(() => {});
  } else {
    if (!bres) { cu.innerHTML = '<div class="giro"></div>'; try { bres = await api('/api/buscar?q=' + encodeURIComponent(bq)); } catch (e) { cu.innerHTML = vacio(esc(e.message)); return; } }
    const r = bres, vac = '<p class="mini">Sin resultados.</p>';
    const U_ = r.usuarios.map(u => `<div class="urow" data-perfil="${esc(u.id)}">${av(u, 's')}<div class="grow"><b>${uname(u)}</b><div class="mini">${esc(u.nombre)} · ${fmt(u.seguidores)} seguidores</div></div></div>`).join('');
    const out = { principal: (U_ ? U_ : '') + (r.videos.length ? '<h3>Videos</h3><div class="grid3">' + r.videos.map(v => tile(v)).join('') + '</div>' : '') || vac, usuarios: U_ || vac,
      videos: r.videos.length ? '<div class="grid3">' + r.videos.map(v => tile(v)).join('') + '</div>' : vac,
      sonidos: r.sonidos.map(s => `<button class="opt" data-sonido="${s.id}"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg> ${esc(s.nombre)}</button>`).join('') || vac,
      etiquetas: r.etiquetas.map(t => `<button class="opt" data-tag="${esc(t.t)}"># ${esc(t.t)}<span class="mini grow" style="text-align:right">${fmt(t.n)} ${+t.n === 1 ? 'video' : 'videos'}</span></button>`).join('') || vac,
      live: r.lives.map(l => `<button class="opt" data-live="${esc(l.id)}"><span class="tag ad" style="background:var(--hot);color:#fff">LIVE</span>${esc(l.titulo)} · ${uname(l.autor)}</button>`).join('') || vac,
      tienda: vac }[btab];
    cu.innerHTML = `<div class="subtabs">${[['principal', 'Principal'], ['usuarios', 'Usuarios'], ['videos', 'Videos'], ['sonidos', 'Sonidos'], ['live', 'LIVE'], ['etiquetas', 'Etiquetas']].map(([k, n]) => `<button class="${btab === k ? 'on' : ''}" data-bt="${k}">${n}</button>`).join('')}</div>${out}`;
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
  const r = await api('/api/sonido/' + encodeURIComponent(id)), s = r.sonido;
  extra(`${backBar('Sonido')}<div class="row"><span class="disc" style="width:86px;height:86px"><i style="background:${colDe(s.id)};width:30px;height:30px"></i></span><div class="grow"><h2 style="margin:0;font-size:20px">${esc(s.nombre)}</h2><div class="mini">${fmt(r.videos.length)} videos</div>${s.url ? '<button class="btn sm ghost" data-oir style="margin-top:6px">▶ Escuchar</button>' : ''}</div></div>
  <button class="btn" style="width:100%;margin:14px 0" data-usar>Usar este sonido</button><div class="grid3">${r.videos.map(v => tile(v)).join('')}</div>`);
  let au = null;
  $('#extra').onclick = e => { if (e.target.closest('[data-usar]')) { if (au) au.pause(); crear.son = s.id; crear.sonNombre = s.nombre; go('crear'); }
    const o = e.target.closest('[data-oir]'); if (o) { if (!au) { au = new Audio(urlVer(s.url)); au.currentTime = +s.desde || 0; } if (au.paused) { au.play().catch(() => {}); o.innerHTML = '<svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/></svg> Pausar'; } else { au.pause(); o.textContent = '▶ Escuchar'; } } };
});

/* ---------- Perfil de otras personas ---------- */
const verPerfil = intenta(async k => {
  if (YO && (k === YO.id || k === YO.u)) return go('perfil');
  const r = await api('/api/usuarios/' + encodeURIComponent(k)), p = r.perfil;
  let tab = 'videos';
  const pint = () => extra(`${backBar(p.nombre)}<div style="text-align:center"><div style="display:flex;justify-content:center">${av(p, 'l')}</div>
  <h2 style="margin:10px 0 2px">${uname(p)}</h2><p class="mini" style="margin:0">${esc(p.bio)}</p>${p.link ? `<a class="mini" style="color:var(--cl)" href="${esc(/^https?:/.test(p.link) ? p.link : 'https://' + p.link)}" target="_blank" rel="noopener nofollow"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg> ${esc(p.link)}</a>` : ''}
  <div class="row" style="justify-content:center;gap:28px;margin:14px 0"><button data-lst="siguiendo"><b>${fmt(p.siguiendo)}</b><div class="mini">Siguiendo</div></button><button data-lst="seguidores"><b>${fmt(p.seguidores)}</b><div class="mini">Seguidores</div></button><div><b>${fmt(p.likes)}</b><div class="mini">Me gusta</div></div></div>
  <div class="row" style="justify-content:center">${r.bloqueado ? `<button class="btn" data-desbloq>Desbloquear</button>` : `<button class="btn ${r.yoSigo || r.pendiente ? 'ghost' : ''}" data-fol>${r.yoSigo ? (r.meSigue ? 'Amigos' : 'Siguiendo') : r.pendiente ? 'Solicitado' : r.meSigue ? 'Seguir también' : 'Seguir'}</button><button class="btn ghost" data-dm>Mensaje</button>${p.teen ? '' : '<button class="btn ghost" data-reg aria-label="Regalar">' + IC('<rect x="3" y="8" width="18" height="13" rx="1.5"/><path d="M3 12h18M12 8v13"/><path d="M12 8c-2-4-6-4-6-1.5S10 8 12 8zm0 0c2-4 6-4 6-1.5S14 8 12 8z"/>', 22) + '</button>'}<button class="btn ghost" data-mas aria-label="Más">⋯</button>`}</div></div>
  ${r.privada ? vacio('<svg class="li" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg> Esta cuenta es privada. Envíe una solicitud para ver sus videos.') : `<div class="subtabs"><button class="${tab === 'videos' ? 'on' : ''}" data-pt="videos">Videos</button><button class="${tab === 'reposts' ? 'on' : ''}" data-pt="reposts">Reposts</button><button class="${tab === 'preg' ? 'on' : ''}" data-pt="preg">Preguntas</button></div>
  ${tab === 'preg' ? '<div id="pregCaja"><div class="giro"></div></div>' : `<div class="grid3">${(tab === 'videos' ? r.videos : r.reposts).map(v => tile(v)).join('') || '<p class="mini">Sin videos.</p>'}</div>`}`}`);
  const pint2 = () => { pint(); const c = $('#pregCaja'); if (c) pintarPreguntas(c, p).catch(er => c.innerHTML = vacio(esc(er.message))); };
  pint2();
  const manejar = intenta(async e => {
    const pt = e.target.closest('[data-pt]'); if (pt) { tab = pt.dataset.pt; pint2(); $('#extra').onclick = manejar; return; }
    if (e.target.closest('[data-fol]')) { const s = await seguir(p.id); if (s != null) verPerfil(p.id); }
    if (e.target.closest('[data-dm]')) { if (!necesitaCuenta()) abrirChat(p.id); }
    if (e.target.closest('[data-reg]')) abrirRegalo(p, {});
    if (e.target.closest('[data-desbloq]')) { await api(`/api/usuarios/${p.id}/bloquear`, {}); verPerfil(p.id); }
    if (e.target.closest('[data-mas]')) { abrir(`<h3>${uname(p)}</h3><button class="opt" data-cop><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg> Copiar enlace del perfil</button><button class="opt" data-bl><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg> Bloquear</button>`);
      sh.onclick = intenta(async ev => { if (ev.target.closest('[data-cop]')) { try { await navigator.clipboard.writeText(location.origin + location.pathname + '#u=' + p.u); toast('Copiado'); } catch (er) {} cerrar(); }
        if (ev.target.closest('[data-bl]')) { if (necesitaCuenta()) return; await api(`/api/usuarios/${p.id}/bloquear`, {}); cerrar(); toast('Bloqueado'); verPerfil(p.id); } }); }
    const l = e.target.closest('[data-lst]'); if (l) listaSeg(p.id, l.dataset.lst);
  });
  $('#extra').onclick = manejar;
});
const listaSeg = intenta(async (id, t) => {
  const r = await api(`/api/usuarios/${id}/lista?t=${t}`);
  abrir(`<h3>${t === 'seguidores' ? 'Seguidores' : 'Siguiendo'}</h3>${r.lista.map(u => `<div class="urow">${av(u, 's')}<div class="grow" data-perfil="${esc(u.id)}"><b>${uname(u)}</b><div class="mini">${esc(u.nombre)}</div></div>${YO && u.id !== YO.id ? `<button class="btn sm ${u.yoSigo ? 'ghost' : ''}" data-fl="${esc(u.id)}">${u.yoSigo ? 'Siguiendo' : 'Seguir'}</button>` : ''}</div>`).join('') || `<p class="mini" style="text-align:center">${r.privada ? 'Esta cuenta es privada.' : 'Nadie todavía.'}</p>`}`);
  sh.onclick = async e => { const f = e.target.closest('[data-fl]'); if (f) { await seguir(f.dataset.fl); listaSeg(id, t); } };
});

/* ---------- LIVE ---------- */
let lvPoll = null, lvSala = null, lvActual = null, lvRivalSala = null, lvEstadoT = null;
const verLives = intenta(async () => {
  const r = await api('/api/lives');
  extra(`${backBar('LIVE')}${YO && YO.teen ? '' : `<button class="btn" style="width:100%;margin-bottom:12px" data-golive><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="currentColor" stroke="none"/></svg> Iniciar mi LIVE</button>`}
  ${r.lives.length ? `<div class="grid2">${r.lives.map(l => `<button class="pcard" data-live="${esc(l.id)}"><div class="im" style="background:radial-gradient(120% 90% at 50% 20%,#1B3A66,#040D1A 75%);font:800 16px Sora;padding:10px;position:relative"><span class="tag ad" style="background:var(--hot);color:#fff;position:absolute;top:8px;left:8px">LIVE</span>${esc(l.titulo)}</div><div class="t">${uname(l.autor)}<div class="mini"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg> ${fmt(l.espectadores)}</div></div></button>`).join('')}</div>` : vacio('No hay nadie en LIVE ahora mismo.')}`);
  $('#extra').onclick = intenta(async e => { const l = e.target.closest('[data-live]'); if (e.target.closest('[data-golive]')) return miLive();
    if (!l) return; const lv = r.lives.find(x => x.id === l.dataset.live);
    if (YO && lv && lv.autor.id === YO.id) { abrir(`<h3>Su LIVE sigue abierto</h3><p style="text-align:center">«${esc(lv.titulo)}»</p><div class="row"><button class="btn ghost grow" id="lvTerm" style="color:#FF8A8A">Terminarlo</button><button class="btn grow" id="lvVolver">Volver a transmitir</button></div>`);
      $('#lvVolver').onclick = () => { cerrar(); entrarLive(lv.id); }; $('#lvTerm').onclick = intenta(async () => { await api(`/api/live/${lv.id}/terminar`, {}); cerrar(); toast('LIVE terminado'); verLives(); }); return; }
    entrarLive(l.dataset.live); });
});
function miLive() { if (necesitaCuenta()) return; abrirEstudio('live'); }
async function cargarLiveKit() { if (window.LivekitClient) return window.LivekitClient; await new Promise((ok, mal) => { const s = document.createElement('script'); s.src = 'lib/livekit-client.umd.js?v=2.26.3'; s.onload = ok; s.onerror = mal; document.head.appendChild(s); }); return window.LivekitClient; }
const entrarLive = intenta(async (id, videoPropio, lookInicial) => {
  const r = await api(`/api/live/${id}/entrar`, {}), l = r.live, mio = YO && l.autor.id === YO.id, vid = videoPropio || r.video;
  lvActual = id;
  $('#live').innerHTML = `<div class="lv"><div class="scene" style="background:radial-gradient(120% 80% at 50% 30%,#13284A,#040D1A 70%)"><div class="big" id="lvAviso">${vid ? 'Conectando…' : esc(l.titulo)}</div></div><video id="lvVideo" playsinline autoplay ${mio ? 'muted' : ''}></video><video id="lvRival" playsinline autoplay></video><div class="lvguests" id="lvGuests"></div>
  <div class="lvtop">${av(l.autor, 's')}<div class="grow"><b>${esc(l.autor.u)}</b><div class="mini" id="lvVis"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg> ${fmt(l.espectadores)}</div>${mio ? '<div class="mini lvest" id="lvEstado">Conectando…</div>' : ''}</div><span class="lvbadge">LIVE</span>${mio ? '<button class="btn-fin" data-lfin aria-label="Terminar el LIVE">■ Terminar</button>' : '<button class="ico lvx" data-lx aria-label="Salir">✕</button>'}</div>
  <div id="lvBat"></div><div id="lvEnc"></div>${mio ? '<div class="efectos lvefx" id="lvEf" style="display:none"></div>' : ''}
  <div class="lvpanel">${mio ? `<button data-lefx aria-label="Belleza y efectos">${ICO.mejorar}<span>Mejorar</span></button><button data-lenc aria-label="Encuesta">${IC('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>')}<span>Encuesta</span></button><button data-linv aria-label="Invitados">${IC('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>')}<span>Invitados</span></button><button data-lbat aria-label="Batalla">${IC('<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6M16 16l4 4M19 21l2-2"/><path d="M9.5 6.5 14 2h3v3l-4.5 4.5"/><path d="m5 14 4 4M7 17l-3 3M3 19l2 2"/>')}<span>Batalla</span></button>` : `<button data-luni aria-label="Pedir unirme">${IC('<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20a6.5 6.5 0 0 1 13 0"/><path d="M19 8v6M16 11h6"/>')}<span>Unirme</span></button>`}</div>
  <div class="lvchat" id="lvChat"></div>
  <form class="lvbar" id="lvF"><input id="lvT" placeholder="Escriba un comentario…" maxlength="200" aria-label="Comentario en vivo"><button type="submit" class="btn lvsend" aria-label="Enviar comentario">${IC('<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/>')}</button>${mio ? '' : `<button type="button" class="btn ghost" data-lg aria-label="Regalo">${IC('<rect x="3" y="8" width="18" height="13" rx="1.5"/><path d="M3 12h18M12 8v13"/><path d="M12 8c-2-4-6-4-6-1.5S10 8 12 8zm0 0c2-4 6-4 6-1.5S14 8 12 8z"/>')}</button>`}<button type="button" class="btn ghost" data-lh aria-label="Me gusta">${IC('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>')}</button></form></div>`;
  go('live');
  const chat = $('#lvChat'); let desde = 0;
  const poner = m => { const d = document.createElement('div'); d.innerHTML = `<b style="color:${m.regalo ? 'var(--gold)' : 'var(--cl)'}">${esc(m.u)}</b> ${esc(m.texto)}`; chat.appendChild(d); while (chat.children.length > 40) chat.firstChild.remove(); if (m.regalo) { const f = document.createElement('div'); f.className = 'giftfly'; f.style.top = (35 + Math.random() * 15) + '%'; f.innerHTML = `<b>${esc(m.u)}</b> ${esc(m.texto)}`; $('#live .lv').appendChild(f); setTimeout(() => f.remove(), 2600); } };
  let ext = {};
  const pintarExtras = () => {
    const e = ext.encuesta, eb = $('#lvEnc'), bb = $('#lvBat'); if (!eb) return;
    if (e) { const tot = e.opciones.reduce((a, o) => a + o.votos, 0) || 1; eb.innerHTML = `<div class="enc-live"><b>${esc(e.pregunta)}</b>${e.opciones.map((o, i) => `<button data-voto="${i}" style="display:block;width:100%;text-align:left;margin-top:6px"><span class="row"><span class="grow">${e.miVoto === i ? '✓ ' : ''}${esc(o.texto)}</span><span class="mini">${Math.round(o.votos / tot * 100)}%</span></span><span class="barra-enc"><i style="width:${o.votos / tot * 100}%"></i></span></button>`).join('')}${mio ? '<button class="btn sm ghost" data-encx style="margin-top:6px">Cerrar encuesta</button>' : ''}</div>`; } else eb.innerHTML = '';
    const b = ext.batalla;
    if (b) { const yoSoyRetado = mio && b.soyRival && b.estado === 'invitada';
      if (b.estado === 'invitada') bb.innerHTML = yoSoyRetado ? `<div class="batalla"><b><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg> @${esc(b.a.autor.u)} lo reta a una batalla de 5 minutos</b><div class="row" style="margin-top:6px"><button class="btn sm" data-bres="1">Aceptar</button><button class="btn sm ghost" data-bres="0">No</button></div></div>` : mio ? `<div class="batalla mini"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg> Esperando que @${esc(b.b.autor.u)} acepte la batalla…</div>` : '';
      else { const t = b.a.puntos + b.b.puntos || 1, seg = Math.max(0, Math.round((new Date(b.fin) - Date.now()) / 1000));
        bb.innerHTML = `<div class="batalla"><div class="row mini"><b class="grow">@${esc(b.a.autor.u)} · ${fmt(b.a.puntos)}</b><span><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg> ${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}</span><b class="grow" style="text-align:right">${fmt(b.b.puntos)} · @${esc(b.b.autor.u)}</b></div><div class="vs"><i style="width:${b.a.puntos / t * 100 || 50}%"></i><i style="flex:1"></i></div><div class="mini" style="margin-top:4px">Los regalos suman puntos</div></div>`; }
    } else bb.innerHTML = '';
  };
  const leer = async () => { try { const c = await api(`/api/live/${id}/chat?desde=${desde}`); c.mensajes.forEach(m => { desde = Math.max(desde, m.id); poner(m); }); ext = { encuesta: c.encuesta, invitados: c.invitados || [], batalla: c.batalla, soyInvitado: c.soyInvitado }; pintarExtras(); revisarVideo(); $('#lvVis').innerHTML = '<svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg> ' + fmt(c.espectadores); if (!c.activo && !mio) { $('#lvAviso') && ($('#lvAviso').textContent = 'El LIVE terminó'); clearInterval(lvPoll); } } catch (e) {} };
  clearInterval(lvPoll); leer(); lvPoll = setInterval(leer, 2500);
  $('#lvF').onsubmit = intenta(async e => { e.preventDefault(); if (necesitaCuenta()) return; const t = $('#lvT').value.trim(); if (!t) return; $('#lvT').value = ''; await api(`/api/live/${id}/chat`, { texto: t }); leer(); });
  $('#live').onclick = intenta(async e => {
    if (e.target.closest('[data-lfin]')) { abrir(`<h3>¿Terminar el LIVE?</h3><p style="text-align:center">La transmisión se cierra para todos los que la están viendo.</p><div class="row"><button class="btn ghost grow" id="finNo">Seguir en vivo</button><button class="btn grow" id="finSi" style="background:#E5484D">Terminar</button></div>`);
      $('#finNo').onclick = cerrar; $('#finSi').onclick = intenta(async () => { cerrar(); await api(`/api/live/${id}/terminar`, {}); toast('LIVE terminado'); go(prev); }); return; }
    if (e.target.closest('[data-lx]')) { if (mio) { await api(`/api/live/${id}/terminar`, {}); toast('LIVE terminado'); } go(prev); }
    if (e.target.closest('[data-lg]')) abrirRegalo(l.autor, { live: id }, () => leer());
    const vt = e.target.closest('[data-voto]'); if (vt && ext.encuesta) { if (necesitaCuenta()) return; await api(`/api/encuestas/${ext.encuesta.id}/votar`, { opcion: +vt.dataset.voto }); return leer(); }
    if (e.target.closest('[data-encx]')) { await api(`/api/live/${id}/encuesta/cerrar`, {}); return leer(); }
    const br = e.target.closest('[data-bres]'); if (br && ext.batalla) { await api(`/api/batallas/${ext.batalla.id}/responder`, { aceptar: br.dataset.bres === '1' }); return leer(); }
    if (e.target.closest('[data-luni]')) { if (necesitaCuenta()) return; await api(`/api/live/${id}/unirme`, {}); toast('Le pidió unirse. Espere a que lo acepte.'); return leer(); }
    if (e.target.closest('[data-lenc]')) { abrir(`<h3>Nueva encuesta</h3><form id="fEnc"><input id="eP" maxlength="100" placeholder="Pregunta" aria-label="Pregunta">${[1, 2, 3, 4].map(i => `<input class="eO" maxlength="40" placeholder="Opción ${i}${i > 2 ? ' (opcional)' : ''}" aria-label="Opción ${i}" style="margin-top:8px">`).join('')}<button class="btn" style="width:100%;margin-top:12px">Publicar encuesta</button></form>`);
      $('#fEnc').onsubmit = intenta(async ev => { ev.preventDefault(); await api(`/api/live/${id}/encuesta`, { pregunta: $('#eP').value, opciones: $$('.eO').map(x => x.value) }); cerrar(); leer(); }); }
    if (e.target.closest('[data-linv]')) { const lista = ext.invitados || [];
      abrir(`<h3>Invitados</h3><p class="mini" style="text-align:center">Hasta 4 personas pueden salir con usted.</p>${lista.map(u => `<div class="urow">${av(u, 's')}<b class="grow">${uname(u)}</b>${u.estado === 'pedido' ? `<button class="btn sm" data-iac="${esc(u.id)}">Aceptar</button>` : '<span class="mini">En el LIVE</span>'}<button class="btn sm ghost" data-ino="${esc(u.id)}">Quitar</button></div>`).join('') || '<p class="mini" style="text-align:center">Nadie ha pedido unirse todavía. Sus espectadores pueden tocar 🙋.</p>'}`);
      sh.onclick = intenta(async ev => { const a = ev.target.closest('[data-iac]'), n = ev.target.closest('[data-ino]'); if (a || n) { await api(`/api/live/${id}/invitados/${(a || n).dataset[a ? 'iac' : 'ino']}`, { aceptar: !!a }); cerrar(); toast(a ? 'Invitado aceptado' : 'Invitado quitado'); leer(); } }); }
    if (e.target.closest('[data-lbat]')) { abrir(`<h3>Batalla en LIVE</h3><p class="mini">Rete a alguien que esté en LIVE ahora. Durante 5 minutos, gana quien reciba más regalos.</p><form id="fBat" class="row"><input id="bR" placeholder="@usuario" aria-label="Usuario a retar"><button class="btn">Retar</button></form>`);
      $('#fBat').onsubmit = intenta(async ev => { ev.preventDefault(); await api(`/api/live/${id}/batalla`, { rival: $('#bR').value.trim() }); cerrar(); toast('Reto enviado'); leer(); }); }
    if (e.target.closest('[data-lefx]')) { const b = $('#lvEf'); b.style.display = b.style.display === 'none' ? 'block' : 'none'; pintarEfectosLive(); return; }
    if (e.target.closest('[data-lh]')) { const h = document.createElement('span'); h.className = 'pop'; h.textContent = '♥'; h.style.right = '20px'; h.style.bottom = '70px'; h.style.fontSize = '40px'; $('#live .lv').appendChild(h); setTimeout(() => h.remove(), 800); }
  });
  /* video: anfitrión en grande, invitados en recuadros, rival de la batalla a la mitad */
  const aviso = t => { const a = $('#lvAviso'); if (a) a.textContent = t; };
  const cuadro = (ident, nombre) => { let f = document.querySelector(`#lvGuests figure[data-p="${CSS.escape(ident)}"]`); if (!f && $('#lvGuests')) { f = document.createElement('figure'); f.dataset.p = ident; f.innerHTML = `<video playsinline autoplay ${YO && ident === YO.id ? 'muted' : ''}></video><figcaption>${esc(nombre || '')}</figcaption>`; $('#lvGuests').appendChild(f); } return f; };
  const quitarCuadro = ident => { const f = document.querySelector(`#lvGuests figure[data-p="${CSS.escape(ident)}"]`); if (f) f.remove(); };
  async function conectar(v, publicar) {
    const LK = await cargarLiveKit(); const sala = new LK.Room({ adaptiveStream: true, dynacast: true });
    sala.on(LK.RoomEvent.TrackSubscribed, (t, pub, part) => { if (t.kind === 'audio') { t.attach(); return; } if (part.identity === l.autor.id) { t.attach($('#lvVideo')); aviso(''); } else { const f = cuadro(part.identity, part.name); if (f) t.attach(f.querySelector('video')); } });
    sala.on(LK.RoomEvent.TrackUnsubscribed, (t, pub, part) => { t.detach().forEach(el => { if (el.tagName === 'AUDIO') el.remove(); }); if (part.identity !== l.autor.id && t.kind === 'video') quitarCuadro(part.identity); });
    sala.on(LK.RoomEvent.ParticipantDisconnected, part => quitarCuadro(part.identity));
    await sala.connect(v.url, v.token);
    if (publicar) { await sala.localParticipant.enableCameraAndMicrophone(); const vt = [...sala.localParticipant.videoTrackPublications.values()][0];
      if (vt && vt.track) { if (mio) { vt.track.attach($('#lvVideo')); aviso(''); } else { const f = cuadro(YO.id, 'Usted'); if (f) vt.track.attach(f.querySelector('video')); } } }
    return sala;
  }
  let publicando = false, cambiando = false, rivalDe = null;
  /* estado de transmisión del anfitrión: en vivo, micrófono y conexión */
  function estadoHost(sala) {
    const LK = window.LivekitClient; let calidad = 'buena';
    sala.on(LK.RoomEvent.ConnectionQualityChanged, (q, p) => { if (p && p.isLocal) calidad = q; });
    clearInterval(lvEstadoT); lvEstadoT = setInterval(() => {
      const e = $('#lvEstado'); if (!e) return clearInterval(lvEstadoT);
      const lp = sala.localParticipant, conectado = sala.state === 'connected';
      const vid = [...lp.videoTrackPublications.values()].some(x => x.track && !x.isMuted), aud = [...lp.audioTrackPublications.values()].find(x => x.track);
      const nivel = aud && !aud.isMuted ? Math.min(5, Math.round((lp.audioLevel || 0) * 14)) : 0;
      const barras = [1, 2, 3, 4, 5].map(i => `<i style="height:${4 + i * 2}px;background:${i <= nivel ? '#3DDC97' : '#ffffff40'}"></i>`).join('');
      e.innerHTML = !conectado ? '<b style="color:#FFC24D">● Reconectando…</b>' : `<b style="color:#3DDC97">● Transmitiendo</b> ${vid ? '· 🎥' : '· <span style="color:#FF8A8A">sin cámara</span>'} · <svg class="li" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/></svg> <span class="nivel">${barras}</span>${aud && aud.isMuted ? ' <span style="color:#FF8A8A">silenciado</span>' : ''}${calidad === 'poor' ? ' · <span style="color:#FFC24D">señal débil</span>' : ''}`;
    }, 300);
  }
  /* filtros y efectos en vivo: la cámara pasa por un lienzo y eso es lo que ven todos */
  const lvLook = { ...LOOK0 }; let lvCam = null, lvLienzo = null, lvLazo = null, lvVidEl = null;
  async function aplicarEfectoLive() {
    const pub = lvSala && [...lvSala.localParticipant.videoTrackPublications.values()][0]; if (!pub || !pub.track) return toast('Primero debe estar transmitiendo');
    const sinNada = !lookActivo(lvLook);
    if (!lvCam) lvCam = pub.track.mediaStreamTrack.clone();
    cancelAnimationFrame(lvLazo);
    if (sinNada) { await pub.track.replaceTrack(lvCam.clone(), true); pub.track.attach($('#lvVideo')); return; }
    if (!lvVidEl) { lvVidEl = document.createElement('video'); lvVidEl.muted = true; lvVidEl.playsInline = true; lvVidEl.srcObject = new MediaStream([lvCam]); await lvVidEl.play().catch(() => {}); }
    if (!lvLienzo) { lvLienzo = document.createElement('canvas'); }
    const ctx = lvLienzo.getContext('2d');
    const paso = () => { if (lvVidEl.videoWidth) { if (lvLienzo.width !== lvVidEl.videoWidth) { lvLienzo.width = lvVidEl.videoWidth; lvLienzo.height = lvVidEl.videoHeight; } try { dibujarEfecto(ctx, lvVidEl, lvLienzo.width, lvLienzo.height, performance.now(), lvLook, false); } catch (e) {} } lvLazo = requestAnimationFrame(paso); };
    paso();
    const t = lvLienzo.captureStream(30).getVideoTracks()[0];
    await pub.track.replaceTrack(t, true); pub.track.attach($('#lvVideo'));
  }
  function pintarEfectosLive() { const b = $('#lvEf'); if (!b) return; b.className = 'est-panel lv-panel'; panelLook(b, lvLook, () => aplicarEfectoLive().catch(() => {})); }

  async function revisarVideo() {
    if (!vid || cambiando || lvActual !== id) return;
    try {
      if (!mio && !!ext.soyInvitado !== publicando) { cambiando = true; const quiere = !!ext.soyInvitado;
        const t = await api(`/api/live/${id}/token`, {}); if (t.video) { if (lvSala) lvSala.disconnect(); $('#lvGuests').innerHTML = ''; lvSala = await conectar(t.video, quiere && t.publicar); publicando = quiere && !!t.publicar; toast(publicando ? '¡Usted ya está en el LIVE!' : 'Salió del LIVE'); } }
      const b = ext.batalla, activa = b && b.estado === 'activa', otro = activa ? (b.a.live === id ? b.b.live : b.a.live) : null;
      if (otro && rivalDe !== otro) { cambiando = true; if (lvRivalSala) lvRivalSala.disconnect(); rivalDe = otro;
        const t = await api(`/api/live/${otro}/token`, {}); if (t.video) { const LK = await cargarLiveKit(), r = new LK.Room({ adaptiveStream: true }); lvRivalSala = r;
          r.on(LK.RoomEvent.TrackSubscribed, (tr, pub, part) => { if (part.identity !== (b.a.live === otro ? b.a.autor.id : b.b.autor.id)) return; if (tr.kind === 'video') tr.attach($('#lvRival')); else tr.attach(); });
          await r.connect(t.video.url, t.video.token); $('#live .lv').classList.add('bat'); } }
      if (!otro && rivalDe) { rivalDe = null; if (lvRivalSala) { lvRivalSala.disconnect(); lvRivalSala = null; } const lv = $('#live .lv'); if (lv) lv.classList.remove('bat'); }
    } catch (e) { } finally { cambiando = false; }
  }
  if (vid) {
    try { lvSala = await conectar(vid, mio); if (mio) { estadoHost(lvSala); if (lookInicial && lookActivo(lookInicial)) { Object.assign(lvLook, lookInicial); aplicarEfectoLive().catch(() => {}); } } }
    catch (e) { aviso(mio ? (window.isSecureContext && navigator.mediaDevices ? 'Permita la cámara y el micrófono para transmitir' : 'Abra Yeetzo en https://yeetzo.com para usar la cámara') : 'No se pudo conectar el video'); }
  } else if (mio) {
    try { const st = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); if (lvActual !== id) { st.getTracks().forEach(t => t.stop()); return; } $('#lvVideo').srcObject = st; $('#lvVideo')._st = st; $('#lvAviso').textContent = ''; toast('El video en vivo se activa al conectar el servicio de transmisión. El chat y los regalos ya funcionan.'); } catch (e) {}
  }
});
function salirLive() { clearInterval(lvPoll); clearInterval(lvEstadoT); if (lvSala) { lvSala.disconnect(); lvSala = null; } if (lvRivalSala) { lvRivalSala.disconnect(); lvRivalSala = null; } const v = $('#lvVideo'); if (v && v._st) v._st.getTracks().forEach(t => t.stop()); lvActual = null; }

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
const crear = { modo: 'post', son: null, sonNombre: '', texto: '', file: null, blob: '', tipo: '', fil: 'none', txt: '', ini: 0, fin: 0, vel: 1, priv: 'todos', de: null, dur: 0, subs: [], prog: '' };
const FILTROS = [['Normal', 'none'], ['Brillo', 'brightness(1.15) saturate(1.2)'], ['Cálido', 'sepia(.35) saturate(1.3)'], ['Frío', 'hue-rotate(-15deg) saturate(1.2)'], ['B/N', 'grayscale(1)'], ['Contraste', 'contrast(1.3)']];
function pintarCrear() {
  const de = crear.de;
  const titulo = crear.modo === 'duo' ? 'Dúo con @' + de.autor.u : crear.modo === 'unir' ? 'Unir con @' + de.autor.u : crear.modo === 'historia' ? 'Nueva historia' : 'Nueva publicación';
  $('#crear').innerHTML = `${backBar(titulo)}
  <div class="chips" style="justify-content:center">${[['post', 'Video'], ['foto', 'Foto'], ['historia', 'Historia']].map(([k, n]) => `<button class="chip ${(crear.modo === k || (k === 'post' && /duo|unir/.test(crear.modo))) ? 'on' : ''}" data-modo="${k}">${n}</button>`).join('')}</div>
  <div class="card">
   ${de ? `<div class="row" style="margin-bottom:10px"><div style="width:70px">${tile(de)}</div><span class="mini grow">${crear.modo === 'duo' ? 'Su video saldrá al lado de este' : 'Su video empezará después de un fragmento de este'}</span></div>` : ''}
   <div class="row">${crear.modo !== 'foto' ? '<button class="btn grow" id="abrirCam"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="currentColor" stroke="none"/></svg> Grabar</button>' : ''}<label class="btn ghost grow" style="text-align:center" for="archivo">${crear.file ? 'Cambiar archivo' : 'Subir de la galería'}</label></div>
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
   <p class="mini" style="margin:8px 0 4px">Sonido</p><div class="chips"><button class="chip ${!crear.son ? 'on' : ''}" data-s="">Original</button>${crear.son ? `<button class="chip on" data-s="${esc(crear.son)}">♪ ${esc((crear.sonNombre || '').slice(0, 40))}</button>` : ''}<button class="chip" data-elegirson><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg> Elegir sonido</button><button class="chip" data-subirson><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg> Subir mi sonido</button></div><input type="file" id="sonFile" accept="audio/*" hidden>
   ${crear.tipo === 'video' ? `<p class="mini" style="margin:10px 0 4px">Subtítulos ${crear.subs.length ? '(creados al grabar; puede corregirlos)' : '(escriba una frase por línea)'}</p><textarea id="cSubs" rows="3" maxlength="3000" placeholder="Una frase por línea; se reparten a lo largo del video" aria-label="Subtítulos">${esc(crear.subs.map(x => x.txt).join('\n'))}</textarea>` : ''}
   <label class="toggle"><span class="grow">Programar publicación</span><input type="checkbox" class="sw" id="cProgOn" ${crear.prog ? 'checked' : ''}></label><input type="datetime-local" id="cProg" value="${esc(crear.prog)}" style="display:${crear.prog ? '' : 'none'}" aria-label="Fecha y hora">
   <label class="row" style="margin-top:10px"><span class="grow">Quién puede verlo</span><select id="cPriv" style="width:auto">${[['todos', 'Todos'], ['amigos', 'Amigos'], ['yo', 'Solo yo']].map(([v, n]) => `<option value="${v}" ${crear.priv === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label><p class="mini" style="margin:6px 0 0">Si es para «Todos», otras personas y Yeetzo podrán reutilizarlo, también con fines comerciales (<a href="terminos.html" target="_blank" style="color:var(--cl)">términos</a>).</p>
   <label class="toggle"><span class="grow">Permitir comentarios</span><input type="checkbox" class="sw" id="cCom" checked></label>
   <label class="toggle"><span class="grow">Permitir dúo y unir</span><input type="checkbox" class="sw" id="cDuo" checked></label>
  </div>`}
  <div class="subiendo" id="barra" style="display:none"><i></i></div>
  <button class="btn" style="width:100%" id="publicar">Publicar</button><p class="mini" id="crearMsg"></p>`;
  const v = $('#vista');
  if (v) { v.playbackRate = crear.vel; v.onloadedmetadata = () => { const d = v.duration; crear.dur = d; if (!crear.fin) crear.fin = Math.min(d, 600); ['#rIni', '#rFin'].forEach(s => $(s).max = d); $('#rIni').value = crear.ini; $('#rFin').value = crear.fin; $('#rec').textContent = crear.ini.toFixed(1) + ' s – ' + crear.fin.toFixed(1) + ' s'; if (d > 600) $('#crearMsg').textContent = 'El video dura más de 10 minutos: se usarán los primeros 10.'; };
    v.ontimeupdate = () => { if (crear.fin && (v.currentTime > crear.fin || v.currentTime < crear.ini - .2)) v.currentTime = crear.ini; };
    const rr = () => { let a = +$('#rIni').value, b = +$('#rFin').value; if (b <= a + .5) b = Math.min(+$('#rFin').max, a + .5); crear.ini = a; crear.fin = b; $('#rec').textContent = a.toFixed(1) + ' s – ' + b.toFixed(1) + ' s'; }; $('#rIni').oninput = rr; $('#rFin').oninput = rr; }
  const keep = () => { const t = $('#texto'); if (t) crear.texto = t.value; const c = $('#cTxt'); if (c) crear.txt = c.value; const p = $('#cPriv'); if (p) crear.priv = p.value;
    const su = $('#cSubs'); if (su) { const ls = su.value.split('\n').map(x => x.trim()).filter(Boolean); const viejos = crear.subs; if (ls.join('\n') !== viejos.map(x => x.txt).join('\n')) { const d = (crear.fin || crear.dur || 10) - crear.ini, paso = d / Math.max(1, ls.length); crear.subs = ls.map((x, i) => viejos[i] && viejos.length === ls.length ? { ...viejos[i], txt: x } : { t0: i * paso, t1: (i + 1) * paso, txt: x }); } }
    const po = $('#cProgOn'), pv = $('#cProg'); if (po) crear.prog = po.checked && pv.value ? pv.value : ''; };
  const usarArchivo = (f, subs) => { if (!/^(video|image)\//.test(f.type)) return toast('Elija un video o una foto'); keep(); if (crear.blob) URL.revokeObjectURL(crear.blob); crear.file = f; crear.blob = URL.createObjectURL(f); crear.tipo = f.type.startsWith('image/') ? 'foto' : 'video'; crear.ini = 0; crear.fin = 0; crear.subs = Array.isArray(subs) ? subs : []; pintarCrear(); };
  $('#archivo').onchange = e => { const f = e.target.files[0]; if (f) usarArchivo(f); };
  const ac = $('#abrirCam'); if (ac) ac.onclick = () => { keep(); abrirEstudio('camara'); };
  $('#crear').onclick = e => {
    const m = e.target.closest('[data-modo]'); if (m) { keep(); crear.modo = m.dataset.modo; crear.de = null; return pintarCrear(); }
    const f = e.target.closest('[data-fil]'); if (f) { keep(); crear.fil = f.dataset.fil; return pintarCrear(); }
    const cv = e.target.closest('[data-cvel]'); if (cv) { keep(); crear.vel = +cv.dataset.cvel; return pintarCrear(); }
    const s = e.target.closest('[data-s]'); if (s) { keep(); if (!s.dataset.s) { crear.son = null; crear.sonNombre = ''; } return pintarCrear(); }
    if (e.target.closest('[data-elegirson]')) { keep(); return elegirSonido(); }
    if (e.target.closest('[data-subirson]')) { keep(); return $('#sonFile').click(); }
    const a = e.target.closest('[data-add]'); if (a) { const t = $('#texto'); t.value += (t.value && !/\s$/.test(t.value) ? ' ' : '') + a.dataset.add + ' '; t.focus(); }
  };
  const ct = $('#cTxt'); if (ct) ct.onchange = () => { keep(); pintarCrear(); };
  const po = $('#cProgOn'); if (po) po.onchange = () => { const pv = $('#cProg'); pv.style.display = po.checked ? '' : 'none'; if (po.checked && !pv.value) { const d = new Date(Date.now() + 3600e3); d.setMinutes(0); pv.value = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); } };
  const sf = $('#sonFile'); if (sf) sf.onchange = intenta(async e => { const f = e.target.files[0]; if (!f) return; if (f.size > 20 * 1024 * 1024) return toast('El audio pesa más de 20 MB'); const nombre = prompt('Nombre de su sonido', f.name.replace(/\.[^.]+$/, '').slice(0, 60)); if (!nombre) return; toast('Subiendo sonido…');
    const url = await subirArchivo(f.type ? f : new File([f], f.name, { type: 'audio/mpeg' })); const r = await api('/api/sonidos', { url, nombre }); crear.son = r.sonido.id; crear.sonNombre = r.sonido.nombre; toast('Sonido listo'); pintarCrear(); });
  $('#publicar').onclick = intenta(async () => {
    keep(); if (!crear.file) return toast('Primero grabe o elija un archivo');
    const btn = $('#publicar'); btn.disabled = true; btn.textContent = 'Subiendo…'; $('#barra').style.display = 'block';
    try {
      const url = await subirArchivo(crear.file, p => { $('#barra i').style.width = Math.round(p * 100) + '%'; });
      let poster = null;
      if (crear.tipo === 'video') try { const pf = await portada(crear.blob, crear.ini); if (pf) poster = await subirArchivo(pf); } catch (e) {}
      if (crear.modo === 'historia') { await api('/api/historias', { url, tipo: crear.tipo === 'foto' ? 'foto' : 'video', texto: crear.txt }); toast('Historia publicada por 24 horas'); reset(); return setFiltro('amigos'); }
      const r = await api('/api/videos', { url, poster, tipo: crear.tipo, texto: crear.texto, sonido: crear.son, audio_sonido: !!crear.son, subs: crear.subs, publicar_en: crear.prog ? new Date(crear.prog).toISOString() : null, dur: crear.dur, ini: crear.ini, fin: crear.fin, filtro: crear.fil, overlay: crear.txt, vel: crear.vel, priv: crear.priv,
        coments: $('#cCom').checked, duo: $('#cDuo').checked, duo_de: crear.modo === 'duo' ? crear.de.id : null, union_de: crear.modo === 'unir' ? crear.de.id : null });
      const prog = crear.prog; reset(); if (prog) { toast('Quedó programado para ' + new Date(prog).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })); return go('perfil'); } toast('¡Publicado!'); go('feed'); lista.unshift(r.video); renderFeedLocal();
    } finally { btn.disabled = false; btn.textContent = 'Publicar'; }
  });
  function reset() { if (crear.blob) URL.revokeObjectURL(crear.blob); Object.assign(crear, { modo: 'post', son: null, sonNombre: '', texto: '', file: null, blob: '', tipo: '', fil: 'none', txt: '', ini: 0, fin: 0, vel: 1, priv: 'todos', de: null, dur: 0, subs: [], prog: '' }); }
}
function renderFeedLocal() { const f = $('#feed'); f.innerHTML = lista.map(clipHTML).join(''); f.scrollTop = 0; observar(); }
function portada(src, t) {
  return new Promise(ok => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.src = src; v.onloadeddata = () => { v.currentTime = Math.min((t || 0) + .3, (v.duration || 1) - .1); };
    v.onseeked = () => { const c = document.createElement('canvas'), k = Math.min(1, 720 / v.videoWidth); c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.toBlob(b => ok(b ? new File([b], 'portada.jpg', { type: 'image/jpeg' }) : null), 'image/jpeg', .8); };
    v.onerror = () => ok(null); setTimeout(() => ok(null), 8000); });
}
/* cámara del celular o del computador, con efectos y subtítulos automáticos */
let camSt = null, camRec = null, camFrente = 'user', camT0 = 0, camTimer = null, camLoop = null, camVoz = null, camSubs = [];
const EFECTOS = [['ninguno', '🚫', 'Sin efecto'], ['gafas', '😎', 'Gafas'], ['orejas', '🐶', 'Perrito'], ['gato', '🐱', 'Gatico'], ['conejo', '🐰', 'Conejo'], ['bigote', '🥸', 'Bigote'], ['corona', '👑', 'Corona'], ['corazones', '😍', 'Corazones'], ['brillos', '✨', 'Brillos'], ['borroso', '🌫', 'Fondo borroso']];
const FILTROS_CAM = [['', 'Normal'], ['sepia(.3) saturate(1.3) brightness(1.05)', 'Cálido'], ['hue-rotate(12deg) saturate(1.15) brightness(1.05)', 'Frío'], ['brightness(1.18) contrast(1.05) saturate(1.1)', 'Brillo'], ['saturate(1.5) contrast(1.1)', 'Vivo'], ['contrast(1.25) saturate(.9)', 'Cine'], ['sepia(.6) contrast(1.1) brightness(.95)', 'Retro'], ['grayscale(1) contrast(1.1)', 'B/N']];
const BELLEZA = [[0, 'Natural'], [1, 'Suave'], [2, 'Media'], [3, 'Alta']];
const LABIALES = [['', 'Sin'], ['#B3123A', 'Rojo'], ['#C2185B', 'Fucsia'], ['#7B1E3A', 'Vino'], ['#E57373', 'Coral'], ['#A0522D', 'Nude']];
const SOMBRAS = [['', 'Sin'], ['#5D4037', 'Café'], ['#6A1B9A', 'Morada'], ['#1E3A8A', 'Azul'], ['#C9A227', 'Dorada']];
const LOOK0 = { ef: 'ninguno', fil: '', bel: 0, ilu: 0, lab: '', rub: 0, som: '' };
let camLook = { ...LOOK0 };
const CARA_EF = ['gafas', 'orejas', 'gato', 'conejo', 'bigote', 'corona', 'corazones', 'brillos'];
const lookActivo = L => L.ef !== 'ninguno' || !!L.fil || L.bel > 0 || L.ilu > 0 || !!L.lab || L.rub > 0 || !!L.som;
const usaCara = L => L.bel > 0 || !!L.lab || L.rub > 0 || !!L.som || CARA_EF.includes(L.ef);
let faceLm = null, segm = null;
async function cargarVision(cual) {
  const V = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
  const fs = await V.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
  if (cual === 'cara' && !faceLm) faceLm = await V.FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task', delegate: 'GPU' }, runningMode: 'VIDEO', numFaces: 2 });
  if (cual === 'fondo' && !segm) segm = await V.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite', delegate: 'GPU' }, runningMode: 'VIDEO', outputCategoryMask: true });
}
const OVALO = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const LABIO_EXT = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
const LABIO_INT = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
const PARPADO = [[[33, 246, 161, 160, 159, 158, 157, 173, 133], [70, 63, 105, 66, 107]], [[263, 466, 388, 387, 386, 385, 384, 398, 362], [300, 293, 334, 296, 336]]];
const OJOS = [[33, 160, 158, 133, 153, 144], [263, 387, 385, 362, 380, 373]];
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
/* dibuja un cuadro con belleza, maquillaje, efecto y filtro (sirve para grabar y para LIVE) */
function dibujarEfecto(ctx, v, W, H, t, L = camLook, espejo = camFrente === 'user') {
  const fil = [L.fil, L.ilu ? `brightness(${1 + .1 * L.ilu}) contrast(${1 - .04 * L.ilu}) saturate(${1 + .06 * L.ilu})` : ''].filter(Boolean).join(' ') || 'none';
  ctx.save(); if (espejo) { ctx.translate(W, 0); ctx.scale(-1, 1); }
  if (L.ef === 'borroso' && segm) {
    const r = segm.segmentForVideo(v, t); const m = r.categoryMask; ctx.filter = 'blur(14px) ' + (fil === 'none' ? '' : fil); ctx.drawImage(v, 0, 0, W, H); ctx.filter = 'none';
    if (m) { const mw = m.width, mh = m.height, d = m.getAsUint8Array(); const tmp = dibujarEfecto._c || (dibujarEfecto._c = document.createElement('canvas')); tmp.width = mw; tmp.height = mh; const tc = tmp.getContext('2d'); const img = tc.createImageData(mw, mh); for (let i = 0; i < d.length; i++) { img.data[i * 4 + 3] = d[i] ? 0 : 255; } tc.putImageData(img, 0, 0);
      const pc = dibujarEfecto._p || (dibujarEfecto._p = document.createElement('canvas')); pc.width = W; pc.height = H; const p2 = pc.getContext('2d'); p2.filter = fil; p2.drawImage(v, 0, 0, W, H); p2.filter = 'none'; p2.globalCompositeOperation = 'destination-in'; p2.drawImage(tmp, 0, 0, W, H); p2.globalCompositeOperation = 'source-over'; ctx.drawImage(pc, 0, 0); m.close(); }
  } else { ctx.filter = fil; ctx.drawImage(v, 0, 0, W, H); ctx.filter = 'none'; }
  if (faceLm && usaCara(L)) {
    const r = dibujarEfecto._r && dibujarEfecto._v === v && t - dibujarEfecto._rt < 30 ? dibujarEfecto._r : (dibujarEfecto._v = v, dibujarEfecto._rt = t, dibujarEfecto._r = faceLm.detectForVideo(v, t));
    for (const lm of r.faceLandmarks || []) {
      const P = i => [lm[i].x * W, lm[i].y * H], camino = (ids, cerrar = true) => { ids.forEach((k, n) => { const p = P(k); n ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); if (cerrar) ctx.closePath(); };
      const oi = P(33), od = P(263), fr = P(10), ancho = Math.hypot(od[0] - oi[0], od[1] - oi[1]), ang = Math.atan2(od[1] - oi[1], od[0] - oi[0]);
      /* belleza: piel más suave e iluminada, sin borrar ojos ni boca */
      if (L.bel > 0) {
        ctx.save(); ctx.beginPath(); camino(OVALO); OJOS.forEach(o => camino(o)); camino(LABIO_EXT); ctx.clip('evenodd');
        ctx.globalAlpha = .18 + .11 * L.bel; ctx.filter = `blur(${Math.max(1, ancho * (.006 + .004 * L.bel))}px) brightness(${1.03 + .02 * L.bel})`; ctx.drawImage(v, 0, 0, W, H); ctx.filter = 'none'; ctx.restore();
      }
      /* maquillaje */
      if (L.som) PARPADO.forEach(([pa, ce]) => { ctx.save(); ctx.beginPath(); const lid = pa.map(P), br = ce.map(P).reverse(); lid.forEach((p, n) => n ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
        br.forEach((q, n) => { const p = lid[Math.round(n / (br.length - 1) * (lid.length - 1))]; ctx.lineTo(p[0] + (q[0] - p[0]) * .55, p[1] + (q[1] - p[1]) * .55); }); ctx.closePath();
        ctx.filter = `blur(${Math.max(2, ancho * .03)}px)`; ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba(L.som, .55); ctx.fill(); ctx.restore(); });
      if (L.rub > 0) [50, 280].forEach(k => { const [x, y] = P(k), rr = ancho * .38, g = ctx.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `rgba(232,96,118,${.34 * Math.min(1, L.rub)})`); g.addColorStop(1, 'rgba(232,96,118,0)'); ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill(); ctx.restore(); });
      if (L.lab) { ctx.save(); ctx.beginPath(); camino(LABIO_EXT); camino(LABIO_INT); ctx.filter = `blur(${Math.max(1, ancho * .012)}px)`;
        ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba(L.lab, .6); ctx.fill('evenodd'); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = rgba(L.lab, .22); ctx.fill('evenodd'); ctx.restore(); }
      /* efectos divertidos */
      const ef = L.ef, cx = (oi[0] + od[0]) / 2, cy = (oi[1] + od[1]) / 2;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (ef === 'gafas') { ctx.fillStyle = '#111'; ctx.strokeStyle = '#111'; ctx.lineWidth = ancho * .05; const rx = ancho * .27, ry = ancho * .2, dx = ancho * .33; [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * dx, ancho * .02, rx, ry, 0, 0, 7); ctx.fill(); }); ctx.beginPath(); ctx.moveTo(-dx + rx * .9, -ry * .2); ctx.quadraticCurveTo(0, -ry * .6, dx - rx * .9, -ry * .2); ctx.stroke(); ctx.fillStyle = '#fff3'; [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * dx - rx * .3, -ry * .3, rx * .25, ry * .15, -.4, 0, 7); ctx.fill(); }); }
      ctx.restore();
      const top = ancho * 1.25; ctx.save(); ctx.translate(fr[0], fr[1]); ctx.rotate(ang); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (ef === 'orejas') { ctx.fillStyle = '#8B5A2B'; [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * ancho * .95, -ancho * .35, ancho * .32, ancho * .6, s * .5, 0, 7); ctx.fill(); }); ctx.fillStyle = '#E8A0B0'; [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * ancho * .95, -ancho * .3, ancho * .16, ancho * .38, s * .5, 0, 7); ctx.fill(); }); }
      if (ef === 'gato') [-1, 1].forEach(s => { ctx.fillStyle = '#3A3A3A'; ctx.beginPath(); ctx.moveTo(s * ancho * .3, -ancho * .12); ctx.lineTo(s * ancho * .72, -ancho * .78); ctx.lineTo(s * ancho * .9, -ancho * .02); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#F2A7B8'; ctx.beginPath(); ctx.moveTo(s * ancho * .45, -ancho * .14); ctx.lineTo(s * ancho * .7, -ancho * .58); ctx.lineTo(s * ancho * .8, -ancho * .1); ctx.closePath(); ctx.fill(); });
      if (ef === 'conejo') [-1, 1].forEach(s => { ctx.fillStyle = '#F5F5F5'; ctx.beginPath(); ctx.ellipse(s * ancho * .45, -ancho * 1.0, ancho * .22, ancho * .85, s * .15, 0, 7); ctx.fill(); ctx.fillStyle = '#F2A7B8'; ctx.beginPath(); ctx.ellipse(s * ancho * .45, -ancho * .95, ancho * .1, ancho * .62, s * .15, 0, 7); ctx.fill(); });
      if (ef === 'corona') { ctx.font = `${top}px serif`; ctx.fillText('👑', 0, -top * .55); }
      if (ef === 'corazones' || ef === 'brillos') { ctx.font = `${ancho * .45}px serif`; const k = t / 400; for (let i = 0; i < 6; i++) { const a = k + i * 1.047; ctx.globalAlpha = ef === 'brillos' ? .6 + .4 * Math.sin(k * 3 + i) : 1; ctx.fillText(ef === 'brillos' ? '✨' : '❤', Math.cos(a) * ancho * 1.3, -ancho * .6 + Math.sin(a) * ancho * .35); } ctx.globalAlpha = 1; }
      ctx.restore();
      if (ef === 'orejas' || ef === 'gato') { const n = P(1); ctx.save(); ctx.fillStyle = ef === 'gato' ? '#F2A7B8' : '#222'; ctx.beginPath(); ctx.ellipse(n[0], n[1], ancho * (ef === 'gato' ? .08 : .13), ancho * (ef === 'gato' ? .06 : .09), ang, 0, 7); ctx.fill();
        if (ef === 'gato') { ctx.strokeStyle = '#222'; ctx.lineWidth = Math.max(1.5, ancho * .02); ctx.translate(n[0], n[1] + ancho * .12); ctx.rotate(ang); [-1, 1].forEach(s => [-.12, 0, .12].forEach(dy => { ctx.beginPath(); ctx.moveTo(s * ancho * .18, dy * ancho); ctx.lineTo(s * ancho * .75, dy * ancho * 2.2); ctx.stroke(); })); }
        ctx.restore(); }
      if (ef === 'bigote') { const a = P(164), nb = P(2); ctx.save(); ctx.translate((a[0] + nb[0]) / 2, (a[1] + nb[1]) / 2); ctx.rotate(ang); ctx.fillStyle = '#2B1B14';
        [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(0, -ancho * .02); ctx.bezierCurveTo(s * ancho * .2, -ancho * .14, s * ancho * .45, -ancho * .1, s * ancho * .55, ancho * .06); ctx.bezierCurveTo(s * ancho * .4, ancho * .02, s * ancho * .2, ancho * .08, 0, ancho * .04); ctx.fill(); }); ctx.restore(); }
    }
  }
  ctx.restore();
}
/* panel fino de belleza, maquillaje, efectos y filtros para el LIVE (mismo estilo del estudio) */
function panelLook(cont, L, alCambiar) {
  const tab = cont.dataset.tab || 'belleza';
  const pils = (lista, k, val) => `<div class="lv-pils">${lista.map(([v, n]) => `<button class="${val === v ? 'on' : ''}" data-lk="${k}" data-v="${esc(v)}">${n}</button>`).join('')}</div>`;
  const cuerpo = tab === 'belleza' ? deslizador('bel', 'Suavizar', L.bel / 3) + deslizador('ilu', 'Iluminar', L.ilu) + deslizador('rub', 'Rubor', L.rub)
    : tab === 'maquillaje' ? `<div class="est-col"><span>Labios</span><div>${LABIALES.map(([c, n]) => `<button class="est-sw ${L.lab === c ? 'on' : ''}" data-lk="lab" data-v="${c}" aria-label="Labial ${n}" style="background:${c || 'transparent'}">${c ? '' : '⦸'}</button>`).join('')}</div></div>
       <div class="est-col"><span>Ojos</span><div>${SOMBRAS.map(([c, n]) => `<button class="est-sw ${L.som === c ? 'on' : ''}" data-lk="som" data-v="${c}" aria-label="Sombra ${n}" style="background:${c || 'transparent'}">${c ? '' : '⦸'}</button>`).join('')}</div></div>`
    : tab === 'efectos' ? pils(EFECTOS.map(([k, , n]) => [k, n]), 'ef', L.ef) : pils(FILTROS_CAM, 'fil', L.fil);
  cont.innerHTML = `<div class="est-pt">${[['belleza', 'Belleza'], ['maquillaje', 'Maquillaje'], ['efectos', 'Efectos'], ['filtros', 'Filtros']].map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-lt="${k}">${n}</button>`).join('')}<button class="est-rest" data-lrest>Quitar todo</button><button class="est-listo" data-lcerrar>Listo</button></div>${cuerpo}`;
  const aplicar = async cambio => { const nuevo = { ...L, ...cambio };
    if ((usaCara(nuevo) && !faceLm) || (nuevo.ef === 'borroso' && !segm)) { toast('Cargando…'); try { if (usaCara(nuevo)) await cargarVision('cara'); if (nuevo.ef === 'borroso') await cargarVision('fondo'); } catch (er) { return toast('Este equipo no pudo cargar esta opción.'); } }
    Object.assign(L, nuevo); alCambiar(); };
  cont.oninput = e => { const s = e.target.dataset.sl; if (!s) return; e.target.nextElementSibling.textContent = e.target.value; const v = +e.target.value / 100; aplicar({ [s]: s === 'bel' ? v * 3 : v }); };
  cont.onclick = async e => {
    e.stopPropagation();
    const t = e.target.closest('[data-lt]'); if (t) { cont.dataset.tab = t.dataset.lt; return panelLook(cont, L, alCambiar); }
    if (e.target.closest('[data-lcerrar]')) { cont.style.display = 'none'; return; }
    if (e.target.closest('[data-lrest]')) { await aplicar({ ...LOOK0 }); return panelLook(cont, L, alCambiar); }
    const b = e.target.closest('[data-lk]'); if (!b) return;
    await aplicar({ [b.dataset.lk]: b.dataset.v }); panelLook(cont, L, alCambiar);
  };
}
function lazoCamara() {
  const v = $('#camV'), c = $('#camC'); cancelAnimationFrame(camLoop);
  if (!lookActivo(camLook)) { c.style.display = 'none'; v.style.opacity = 1; return; }
  c.style.display = 'block'; v.style.opacity = 0;
  const paso = () => { if (v.videoWidth) { if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; } try { dibujarEfecto(c.getContext('2d'), v, c.width, c.height, performance.now()); } catch (e) {} } camLoop = requestAnimationFrame(paso); };
  paso();
}
function iniciarVoz() {
  camSubs = []; const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
  try { const r = new SR(); r.lang = 'es-CO'; r.continuous = true; r.interimResults = true; let t0 = 0;
    r.onresult = ev => { for (let i = ev.resultIndex; i < ev.results.length; i++) { const res = ev.results[i], t = (Date.now() - camT0) / 1000; if (!res.isFinal) { if (!t0) t0 = t; $('#camSub').textContent = res[0].transcript; } else { const tx = res[0].transcript.trim(); if (tx) camSubs.push({ t0: Math.max(0, (t0 || t) - .3), t1: t + .2, txt: tx.slice(0, 120) }); t0 = 0; $('#camSub').textContent = ''; } } };
    r.onend = () => { if (camRec && camVoz === r) try { r.start(); } catch (e) {} }; r.start(); camVoz = r; } catch (e) {}
}
/* ---------- Estudio de cámara (CÁMARA · CREAR · LIVE), al estilo de las apps grandes ---------- */
const IC = (d, w = 26) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICO = {
  x: IC('<path d="M6 6l12 12M18 6 6 18"/>'), girar: IC('<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>'),
  reloj: IC('<circle cx="12" cy="13.5" r="7.5"/><path d="M10 2.5h4M12 13.5l3-3"/>'), mejorar: IC('<path d="m3 21 12-12"/><path d="m13.5 7.5 3 3"/><path d="M18 2v3M16.5 3.5h3M20 9v2M19 10h2M8 3v2M7 4h2"/>'),
  filtros: IC('<circle cx="9" cy="10" r="5.5"/><circle cx="15" cy="10" r="5.5"/><circle cx="12" cy="15" r="5.5"/>'), efectos: IC('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.3 1.8 3.5 1.8 3.5-1.8 3.5-1.8"/><path d="M9 9.5h.01M15 9.5h.01"/>'),
  son: IC('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>', 18), galeria: IC('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.8"/><path d="m21 15-4-4L6 21"/>'),
  compartir: IC('<path d="m15 17 5-5-5-5"/><path d="M4 18v-2a4 4 0 0 1 4-4h12"/>'), vel: IC('<path d="M12 14l4-4"/><path d="M3.3 17a9 9 0 1 1 17.4 0"/>'),
  foto: IC('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', 30), video: IC('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>', 30),
  historia: IC('<circle cx="12" cy="12" r="9" stroke-dasharray="3 2.5"/><path d="M12 8v8M8 12h8"/>', 30), sonido2: IC('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>', 30),
  mas: IC('<path d="M12 5v14M5 12h14"/>', 30)
};
const est = { modo: 'camara', dur: 60, reloj: 0, vel: 1, panel: '', titulo: '' };
let estMini = null, estMiniT = null, estSon = null;
function tomarArchivo(f, subs) {
  if (!f || !/^(video|image)\//.test(f.type)) return toast('Elija un video o una foto');
  if (crear.blob) URL.revokeObjectURL(crear.blob);
  Object.assign(crear, { file: f, blob: URL.createObjectURL(f), tipo: f.type.startsWith('image/') ? 'foto' : 'video', ini: 0, fin: 0, subs: Array.isArray(subs) ? subs : [] });
  if (crear.modo !== 'historia') crear.modo = crear.tipo === 'foto' ? 'foto' : (/duo|unir/.test(crear.modo) ? crear.modo : 'post');
  cerrarCam(); go('crear');
}
async function abrirCamara() { return abrirEstudio('camara'); }
async function abrirEstudio(modo) {
  if (necesitaCuenta()) return;
  est.modo = modo || 'camara'; est.panel = '';
  $('#camara').classList.add('on'); pintarEstudio(); guardaAtras();
  if (est.modo !== 'crear') await prenderCamara();
  cargarVision('cara').then(() => pintarMinis()).catch(() => {});
}
async function prenderCamara() {
  if (camSt) camSt.getTracks().forEach(t => t.stop());
  try { camSt = await navigator.mediaDevices.getUserMedia({ video: { facingMode: camFrente, width: { ideal: 1080 }, height: { ideal: 1920 } }, audio: true }); $('#camV').srcObject = camSt; $('#camV').classList.toggle('espejo', camFrente === 'user'); lazoCamara(); pintarMinis(); }
  catch (e) { toast(window.isSecureContext ? 'Permita la cámara y el micrófono.' : 'Abra Yeetzo en https://yeetzo.com para usar la cámara.'); }
}
function apagarCamara() { cancelAnimationFrame(camLoop); clearInterval(estMiniT); if (camSt) camSt.getTracks().forEach(t => t.stop()); camSt = null; $('#camV').srcObject = null; }
function herramienta(k, ico, n, extra) { return `<button class="est-h ${est.panel === k ? 'on' : ''}" data-eh="${k}" aria-label="${n}">${ico}<span>${n}${extra ? ` <b>${extra}</b>` : ''}</span></button>`; }
function pintarEstudio() {
  const E = $('#estudio'), grabando = !!camRec, m = est.modo;
  const tabs = `<nav class="est-tabs">${m === 'camara' ? `<button class="est-gal" data-ea="galeria" aria-label="Galería">${ICO.galeria}</button>` : '<span class="est-gal-v"></span>'}<div>${[['camara', 'CÁMARA'], ['crear', 'CREAR'], ['live', 'LIVE']].map(([k, n]) => `<button class="${m === k ? 'on' : ''}" data-em="${k}">${n}</button>`).join('')}</div><span class="est-gal-v"></span></nav>`;
  const arriba = `<div class="est-top"><button class="est-ic" data-ea="cerrar" aria-label="Cerrar">${ICO.x}</button>
    ${m === 'camara' && grabando ? '<span></span>' : m === 'camara' ? `<button class="est-son" data-ea="sonido">${ICO.son}<span>${esc(estSon ? estSon.nombre : 'Agregar sonido')}</span></button>` : m === 'live' ? '<span class="est-tit-live">LIVE</span>' : '<span class="est-tit">CREAR</span>'}
    ${m !== 'crear' ? `<button class="est-ic" data-eh="girar" aria-label="Girar cámara">${ICO.girar}</button>` : '<span style="width:44px"></span>'}</div>`;
  let cuerpo = '';
  if (m === 'camara') {
    cuerpo = `${grabando ? `<div class="est-tiempo" id="estTiempo">0:00</div>` : `<div class="est-der">${herramienta('girar', ICO.girar, 'Girar')}${herramienta('reloj', ICO.reloj, 'Temporizador', est.reloj ? est.reloj + ' s' : '')}${herramienta('vel', ICO.vel, 'Velocidad', est.vel !== 1 ? est.vel + 'x' : '')}${herramienta('mejorar', ICO.mejorar, 'Mejorar')}${herramienta('filtros', ICO.filtros, 'Filtros')}</div>`}
      ${grabando || est.panel ? '' : `<div class="est-dur">${[[600, '10 min'], [60, '60 s'], [15, '15 s'], [0, 'FOTO']].map(([d, n]) => `<button class="${est.dur === d ? 'on' : ''}" data-ed="${d}">${n}</button>`).join('')}</div>`}
      <div class="est-fila ${grabando ? 'grabando' : ''}"><div class="est-car" id="estCar">${grabando ? '' : EFECTOS.slice(0, 3).map(minEf).join('') + '<span class="est-hueco"></span>' + EFECTOS.slice(3).map(minEf).join('')}</div>
        <button class="est-disparo ${est.dur === 0 ? 'foto' : ''} ${grabando ? 'on' : ''}" data-ea="disparo" aria-label="${est.dur === 0 ? 'Tomar foto' : grabando ? 'Detener' : 'Grabar'}"><i id="estAnillo"></i><b></b></button></div>`;
  } else if (m === 'crear') {
    cuerpo = `<div class="est-crear"><div class="est-crear-h">${[['video', ICO.video, 'Subir video'], ['foto', ICO.foto, 'Subir foto'], ['historia', ICO.historia, 'Historia'], ['sonido', ICO.sonido2, 'Mi sonido']].map(([k, ic, n]) => `<button data-ec="${k}">${ic}<span>${n}</span></button>`).join('')}</div>
      <button class="est-nuevo" data-ec="video"><span>${ICO.mas}</span>Video nuevo</button>
      <p class="est-nota">Videos de hasta 10 minutos. Puede recortar, poner texto, filtros, sonido y subtítulos antes de publicar.</p></div>
      <input type="file" id="estArch" hidden>`;
  } else {
    cuerpo = `<div class="est-live">${est.panel ? '' : `<input id="estTitLive" maxlength="80" placeholder="Agregue un título para su LIVE" value="${esc(est.titulo)}" aria-label="Título del LIVE">`}
      <div class="est-rejilla">${herramienta('girar', ICO.girar, 'Girar')}${herramienta('mejorar', ICO.mejorar, 'Mejorar')}${herramienta('efectos', ICO.efectos, 'Efectos')}${herramienta('filtros', ICO.filtros, 'Filtros')}${herramienta('compartir', ICO.compartir, 'Compartir')}</div>
      ${YO && YO.teen ? '<p class="est-nota">Transmitir en LIVE es para mayores de 18 años. Puede ver los LIVE de otras personas.</p>' : '<button class="est-emitir" data-ea="emitir">Emitir LIVE</button>'}</div>`;
  }
  E.className = 'estudio modo-' + m + (est.panel ? ' con-panel' : '');
  E.innerHTML = arriba + cuerpo + (est.panel && !grabando ? `<div class="est-velo" data-ea="cerrarpanel"></div><div class="est-panel-c"><div class="est-asa" data-ea="cerrarpanel"></div><div class="est-panel" id="estPanel"></div></div>` : '') + (grabando ? '' : tabs) + '<div class="est-cuenta" id="estCuenta"></div>';
  if (est.panel && !grabando) pintarPanel();
  const car = $('#estCar'), hu = car && car.querySelector('.est-hueco'); if (hu) car.scrollLeft = hu.offsetLeft + hu.offsetWidth / 2 - car.clientWidth / 2;
  pintarMinis();
}
function minEf([k, e, n]) { return `<button class="est-ef ${camLook.ef === k ? 'on' : ''}" data-ef="${k}" aria-label="${n}"><canvas width="112" height="112" data-min="${k}"></canvas>${k === 'ninguno' ? '' : `<em>${e}</em>`}<span>${n}</span></button>`; }
/* miniaturas: la cámara en vivo con cada efecto, como en las apps grandes */
function pintarMinis() {
  clearInterval(estMiniT);
  const v = $('#camV'), cs = $$('#estudio canvas[data-min]'); if (!cs.length) return;
  if (!estMini) { estMini = document.createElement('canvas'); }
  const paso = () => {
    if (!v.videoWidth || !$('#camara.on')) return;
    const W = 180, H = Math.round(180 * v.videoHeight / v.videoWidth); estMini.width = W; estMini.height = H; const x = estMini.getContext('2d'), t = performance.now();
    $$('#estudio canvas[data-min]').forEach(c => { const k = c.dataset.min, L = { ...camLook, ef: k === 'borroso' && !segm ? 'ninguno' : k };
      try { dibujarEfecto(x, v, W, H, t, L, camFrente === 'user'); } catch (e) { x.drawImage(v, 0, 0, W, H); }
      const q = c.getContext('2d'), lado = Math.min(W, H), sx = (W - lado) / 2, sy = Math.max(0, (H - lado) * .35); q.clearRect(0, 0, 112, 112); q.drawImage(estMini, sx, sy, lado, lado, 0, 0, 112, 112); });
  };
  paso(); estMiniT = setInterval(paso, 1200);
}
function deslizador(k, n, v) { return `<label class="est-sl"><span>${n}</span><input type="range" min="0" max="100" value="${Math.round(v * 100)}" data-sl="${k}"><b>${Math.round(v * 100)}</b></label>`; }
function pintarPanel() {
  const P = $('#estPanel'), L = camLook, p = est.panel; if (!P) return;
  if (p === 'mejorar') {
    P.dataset.tab = P.dataset.tab || 'belleza'; const tab = P.dataset.tab;
    P.innerHTML = `<div class="est-pt"><button class="${tab === 'belleza' ? 'on' : ''}" data-pt="belleza">Belleza</button><button class="${tab === 'maquillaje' ? 'on' : ''}" data-pt="maquillaje">Maquillaje</button><button class="est-rest" data-ea="restablecer">Restablecer</button><button class="est-listo" data-ea="cerrarpanel">Listo</button></div>
      ${tab === 'belleza' ? deslizador('bel', 'Suavizar', L.bel / 3) + deslizador('ilu', 'Iluminar', L.ilu) + deslizador('rub', 'Rubor', L.rub)
      : `<div class="est-col"><span>Labios</span><div>${LABIALES.map(([c, n]) => `<button class="est-sw ${L.lab === c ? 'on' : ''}" data-lab="${c}" aria-label="Labial ${n}" style="background:${c || 'transparent'}">${c ? '' : '⦸'}</button>`).join('')}</div></div>
         <div class="est-col"><span>Ojos</span><div>${SOMBRAS.map(([c, n]) => `<button class="est-sw ${L.som === c ? 'on' : ''}" data-som="${c}" aria-label="Sombra ${n}" style="background:${c || 'transparent'}">${c ? '' : '⦸'}</button>`).join('')}</div></div>`}`;
  } else if (p === 'filtros') {
    const v = $('#camV'); let foto = ''; try { const c = document.createElement('canvas'); c.width = 96; c.height = 128; const x = c.getContext('2d'); const k = Math.max(96 / v.videoWidth, 128 / v.videoHeight); x.drawImage(v, (96 - v.videoWidth * k) / 2, (128 - v.videoHeight * k) / 2, v.videoWidth * k, v.videoHeight * k); foto = c.toDataURL('image/jpeg', .7); } catch (e) {}
    P.innerHTML = `<div class="est-pt"><button class="on">Filtros</button><button class="est-listo" data-ea="cerrarpanel">Listo</button></div><div class="est-fils">${FILTROS_CAM.map(([f, n]) => `<button class="${L.fil === f ? 'on' : ''}" data-fl="${esc(f)}"><i style="background-image:url(${foto});filter:${f || 'none'}"></i><span>${n}</span></button>`).join('')}</div>`;
  } else if (p === 'efectos') {
    P.innerHTML = `<div class="est-pt"><button class="on">Efectos</button><button class="est-listo" data-ea="cerrarpanel">Listo</button></div><div class="est-car est-car-p">${EFECTOS.map(minEf).join('')}</div>`;
  }
}
async function cambiarLook(cambio) {
  const nuevo = { ...camLook, ...cambio };
  if ((usaCara(nuevo) && !faceLm) || (nuevo.ef === 'borroso' && !segm)) { toast('Cargando…'); try { if (usaCara(nuevo)) await cargarVision('cara'); if (nuevo.ef === 'borroso') await cargarVision('fondo'); } catch (e) { return toast('Este equipo no pudo cargar esta opción.'); } }
  Object.assign(camLook, nuevo); lazoCamara();
}
function grabarAhora() {
  const tipo = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
  const fuente = !lookActivo(camLook) ? camSt : new MediaStream([...$('#camC').captureStream(30).getVideoTracks(), ...camSt.getAudioTracks()]);
  const partes = []; camRec = new MediaRecorder(fuente, tipo ? { mimeType: tipo, videoBitsPerSecond: 5e6 } : {});
  camRec.ondataavailable = e => e.data.size && partes.push(e.data);
  camRec.onstop = () => { const mt = (camRec.mimeType || 'video/webm').split(';')[0]; const f = new File(partes, 'yeetzo.' + (mt.includes('mp4') ? 'mp4' : 'webm'), { type: mt }); camRec = null; if (camVoz) { try { camVoz.stop(); } catch (e) {} camVoz = null; } clearInterval(camTimer); if (estSon && estSon.au) estSon.au.pause(); const subs = camSubs.slice(); crear.vel = est.vel; tomarArchivo(f, subs); };
  camRec.start(500); camT0 = Date.now(); iniciarVoz(); pintarEstudio();
  if (estSon && estSon.url) { estSon.au = estSon.au || new Audio(urlVer(estSon.url)); estSon.au.currentTime = estSon.desde || 0; estSon.au.play().catch(() => {}); }
  const lim = est.dur || 60;
  camTimer = setInterval(() => { const s = (Date.now() - camT0) / 1000, el = $('#estTiempo'), an = $('#estAnillo'); if (el) el.textContent = Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); if (an) an.style.setProperty('--p', Math.min(100, s / lim * 100) + '%'); if (s >= lim && camRec) camRec.stop(); }, 100);
}
function tomarFoto() {
  const v = $('#camV'), usa = lookActivo(camLook), src = usa ? $('#camC') : v, W = usa ? src.width : v.videoWidth, H = usa ? src.height : v.videoHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); if (!usa && camFrente === 'user') { x.translate(W, 0); x.scale(-1, 1); } x.drawImage(src, 0, 0, W, H);
  $('#camara').classList.add('flash'); setTimeout(() => $('#camara').classList.remove('flash'), 180);
  c.toBlob(b => b && tomarArchivo(new File([b], 'yeetzo.jpg', { type: 'image/jpeg' })), 'image/jpeg', .92);
}
async function cuentaAtras(n) { const c = $('#estCuenta'); for (let i = n; i > 0; i--) { c.textContent = i; c.classList.add('on'); await new Promise(r => setTimeout(r, 1000)); } c.classList.remove('on'); }
$('#estudio').addEventListener('input', e => { const s = e.target.dataset.sl; if (!s) return; const v = +e.target.value / 100; e.target.nextElementSibling.textContent = e.target.value; cambiarLook({ [s]: s === 'bel' ? v * 3 : v }); });
$('#estudio').addEventListener('click', intenta(async e => {
  if (e.target.closest('[data-ea="cerrarpanel"]')) { est.panel = ''; return pintarEstudio(); }
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.em && !camRec) { const viejo = est.modo; est.modo = b.dataset.em; est.panel = ''; pintarEstudio(); if (est.modo === 'crear') apagarCamara(); else if (viejo === 'crear' || !camSt) prenderCamara(); return; }
  if (b.dataset.ed !== undefined) { est.dur = +b.dataset.ed; return pintarEstudio(); }
  if (b.dataset.ef) { await cambiarLook({ ef: b.dataset.ef }); $$('#estudio .est-ef').forEach(x => x.classList.toggle('on', x.dataset.ef === camLook.ef)); return; }
  if (b.dataset.pt) { $('#estPanel').dataset.tab = b.dataset.pt; return pintarPanel(); }
  if (b.dataset.lab !== undefined) { await cambiarLook({ lab: b.dataset.lab }); return pintarPanel(); }
  if (b.dataset.som !== undefined) { await cambiarLook({ som: b.dataset.som }); return pintarPanel(); }
  if (b.dataset.fl !== undefined) { await cambiarLook({ fil: b.dataset.fl }); return pintarPanel(); }
  const h = b.dataset.eh;
  if (h === 'girar') { if (camRec) return; camFrente = camFrente === 'user' ? 'environment' : 'user'; return prenderCamara(); }
  if (h === 'reloj') { est.reloj = est.reloj === 0 ? 3 : est.reloj === 3 ? 10 : 0; toast(est.reloj ? `Temporizador: ${est.reloj} segundos` : 'Temporizador apagado'); return pintarEstudio(); }
  if (h === 'vel') { est.vel = est.vel === 1 ? 2 : est.vel === 2 ? .5 : 1; toast(`Velocidad del video: ${est.vel}x`); return pintarEstudio(); }
  if (h === 'mejorar' || h === 'filtros' || h === 'efectos') { est.panel = est.panel === h ? '' : h; return pintarEstudio(); }
  if (h === 'compartir') { const l = location.origin + '/#u=' + YO.u; try { await navigator.clipboard.writeText(l); toast('Enlace de su perfil copiado para compartir su LIVE'); } catch (er) { toast(l); } return; }
  const a = b.dataset.ea;
  if (a === 'cerrar') { if (est.panel) { est.panel = ''; return pintarEstudio(); } return cerrarCam(); }
  if (a === 'restablecer') { Object.assign(camLook, { bel: 0, ilu: 0, rub: 0, lab: '', som: '' }); lazoCamara(); return pintarPanel(); }
  if (a === 'galeria') { const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/*,image/*'; i.onchange = () => i.files[0] && tomarArchivo(i.files[0]); i.click(); return; }
  if (a === 'sonido') { return elegirSonidoEstudio(); }
  if (a === 'disparo') {
    if (!camSt) return prenderCamara();
    if (camRec) return camRec.stop();
    if (est.reloj) await cuentaAtras(est.reloj);
    return est.dur === 0 ? tomarFoto() : grabarAhora();
  }
  if (a === 'emitir') {
    const titulo = (($('#estTitLive') || {}).value || est.titulo || '').trim(); const look = { ...camLook };
    const r = await api('/api/live/iniciar', { titulo }); apagarCamara(); $('#camara').classList.remove('on'); entrarLive(r.id, r.video, look); return;
  }
  const c = b.dataset.ec;
  if (c) { if (c === 'sonido') { cerrarCam(); go('crear'); setTimeout(() => { const s = $('#sonFile'); if (s) s.click(); }, 300); return; }
    const i = $('#estArch'); crear.modo = c === 'historia' ? 'historia' : c === 'foto' ? 'foto' : 'post'; i.accept = c === 'foto' ? 'image/*' : c === 'historia' ? 'image/*,video/*' : 'video/*'; i.click(); }
}));
$('#estudio').addEventListener('change', e => { if (e.target.id === 'estTitLive') est.titulo = e.target.value; if (e.target.id === 'estArch' && e.target.files[0]) tomarArchivo(e.target.files[0]); });
const elegirSonidoEstudio = intenta(async () => {
  const r = await api('/api/sonidos'); let au = null;
  abrir(`<h3>Agregar sonido</h3><input id="bsS" placeholder="Buscar sonido" aria-label="Buscar sonido"><div id="lsS" style="max-height:52vh;overflow:auto"></div>${estSon ? '<button class="btn ghost" style="width:100%;margin-top:10px" id="quitaSon">Quitar sonido</button>' : ''}`);
  const pint = f => { $('#lsS').innerHTML = r.sonidos.filter(x => !f || x.nombre.toLowerCase().includes(f)).map(x => `<div class="urow"><span class="disc" style="animation:none;width:38px;height:38px"><i style="background:${colDe(x.id)}"></i></span><div class="grow"><b>${esc(x.nombre)}</b><div class="mini">${fmt(x.videos)} videos</div></div>${x.url ? `<button class="btn sm ghost" data-oir="${esc(x.id)}" aria-label="Escuchar">▶</button>` : ''}<button class="btn sm" data-usa="${esc(x.id)}">Usar</button></div>`).join('') || '<p class="mini" style="text-align:center">No hay sonidos todavía. Suba el suyo desde CREAR.</p>'; };
  pint(''); $('#bsS').oninput = e => pint(e.target.value.trim().toLowerCase());
  const q = $('#quitaSon'); if (q) q.onclick = () => { estSon = null; crear.son = null; crear.sonNombre = ''; cerrar(); pintarEstudio(); };
  sh.onclick = e => { const o = e.target.closest('[data-oir]'), u = e.target.closest('[data-usa]'), S = id => r.sonidos.find(x => x.id === id);
    if (o) { const s = S(o.dataset.oir); if (au) { au.pause(); if (au._id === s.id) { au = null; return; } } au = new Audio(urlVer(s.url)); au._id = s.id; au.currentTime = +s.desde || 0; au.play().catch(() => {}); }
    if (u) { if (au) au.pause(); const s = S(u.dataset.usa); estSon = { ...s }; crear.son = s.id; crear.sonNombre = s.nombre; cerrar(); pintarEstudio(); } };
});
function cerrarCam() { cancelAnimationFrame(camLoop); clearInterval(estMiniT); if (camVoz) { try { camVoz.stop(); } catch (e) {} camVoz = null; } $('#camSub').textContent = ''; if (camRec) { camRec.onstop = null; camRec.stop(); camRec = null; } clearInterval(camTimer); if (estSon && estSon.au) estSon.au.pause(); apagarCamara(); $('#camara').classList.remove('on'); est.panel = ''; soltarAtras(); }

/* ---------- Bandeja ---------- */
let btabB = 'actividad', bfil = '';
async function pintarBandeja() {
  $('#bandeja').innerHTML = `<h2>Bandeja</h2><div class="subtabs"><button class="${btabB === 'actividad' ? 'on' : ''}" data-bb="actividad">Actividad</button><button class="${btabB === 'mensajes' ? 'on' : ''}" data-bb="mensajes">Mensajes</button></div><div id="bC"><div class="giro"></div></div>`;
  $('#bandeja').onclick = e => { const b = e.target.closest('[data-bb]'); if (b) { btabB = b.dataset.bb; pintarBandeja(); } const f = e.target.closest('[data-bf]'); if (f) { bfil = f.dataset.bf; pintarBandeja(); } const c = e.target.closest('[data-chat]'); if (c) abrirChat(c.dataset.chat);
    const so = e.target.closest('[data-sol]'); if (so) { so.disabled = true; api(`/api/solicitudes/${so.dataset.sid}/${so.dataset.sol}`, {}).then(() => { toast(so.dataset.sol === 'aceptar' ? 'Solicitud aceptada' : 'Solicitud rechazada'); pintarBandeja(); }).catch(er => toast(er.message)); } };
  try {
    if (btabB === 'actividad') {
      const r = await api('/api/notis' + (bfil ? '?tipo=' + bfil : '')); api('/api/notis/leidas', {}).then(contador).catch(() => {});
      const sol = !bfil || bfil === 'seguidores' ? (await api('/api/solicitudes').catch(() => ({ lista: [] }))).lista : [];
      $('#bC').innerHTML = (sol.length ? `<h4 style="margin:6px 0">Solicitudes para seguirlo</h4>${sol.map(u => `<div class="urow">${av(u, 's')}<div class="grow" data-perfil="${esc(u.id)}"><b>${uname(u)}</b><div class="mini">${esc(u.nombre)}</div></div><button class="btn sm" data-sol="aceptar" data-sid="${esc(u.id)}">Aceptar</button><button class="btn sm ghost" data-sol="rechazar" data-sid="${esc(u.id)}">Rechazar</button></div>`).join('')}` : '') + `<div class="chips">${[['', 'Todo'], ['megusta', 'Me gusta'], ['comentarios', 'Comentarios'], ['menciones', 'Menciones'], ['seguidores', 'Seguidores'], ['regalos', 'Regalos'], ['live', 'LIVE'], ['pedido', 'Pedidos']].map(([k, n]) => `<button class="chip ${bfil === k ? 'on' : ''}" data-bf="${k}">${n}</button>`).join('')}</div>
      ${r.notis.map(n => `<div class="urow" ${n.video ? `data-ver="${esc(n.video)}"` : n.de ? `data-perfil="${esc(n.de.id)}"` : ''} style="${n.leida ? '' : 'background:#4A9BE814;border-radius:12px;padding-inline:8px'}">${n.de ? av(n.de, 's') : '<span class="av s" style="background:linear-gradient(135deg,#8FCBFF,#0B508B)">Y</span>'}<div class="grow">${esc(n.texto)}<div class="mini">${hace(n.creado)}</div></div></div>`).join('') || vacio('Aquí verá los me gusta, comentarios y seguidores nuevos.')}`;
    } else {
      const r = await api('/api/chats');
      $('#bC').innerHTML = r.chats.map(c => `<button class="urow" style="width:100%;text-align:left" data-chat="${esc(c.con.id)}">${av(c.con, 's')}<div class="grow"><b>${esc(c.con.nombre)}</b><div class="mini">${esc(c.ultimo)}</div></div>${c.noLeidos ? `<b class="dot" style="position:static">${c.noLeidos}</b>` : ''}</button>`).join('') || vacio('Escriba a alguien desde su perfil.');
    }
  } catch (e) { $('#bC').innerHTML = vacio(esc(e.message)); }
}
const abrirChat = intenta(async id => {
  const r = await api('/api/chats/' + id);
  extra(`${backBar(r.con ? r.con.nombre : 'Mensajes')}<div id="chatBox" style="min-height:50vh">${r.mensajes.map(m => `<div class="msg ${m.yo ? 'yo' : ''}" ${m.video ? `data-ver="${esc(m.video)}" style="cursor:pointer"` : ''}>${m.video ? '<svg class="li" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 8l2-5 16 0-2 5M8 3l-2 5M14 3l-2 5"/></svg> Video compartido' + (m.texto ? '<br>' : '') : ''}${esc(m.texto || '')}</div>`).join('') || '<p class="mini" style="text-align:center">Escriba el primer mensaje</p>'}</div>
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
  try { r = await api('/api/yo'); YO = r.yo; COINS = r.coins; vs = pTab === 'preg' ? { videos: [] } : await api('/api/mis-videos?t=' + pTab); } catch (e) { p.innerHTML = vacio(esc(e.message)); return; }
  const y = YO;
  p.innerHTML = `<div class="row" style="justify-content:flex-end;gap:6px"><button class="ico" data-studio aria-label="Estadísticas"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg></button><button class="ico" data-cfg aria-label="Configuración"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button></div>
  <div style="text-align:center"><div style="display:flex;justify-content:center">${av(y, 'l')}</div>
  <h2 style="margin:10px 0 0">${uname(y)}</h2><div class="mini">${esc(y.nombre)} ${y.privada ? '· <svg class="li" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg> privada' : ''}</div>
  <div class="row" style="justify-content:center;gap:28px;margin:14px 0"><button data-lst="siguiendo"><b>${fmt(y.siguiendo)}</b><div class="mini">Siguiendo</div></button><button data-lst="seguidores"><b>${fmt(y.seguidores)}</b><div class="mini">Seguidores</div></button><div><b>${fmt(y.likes)}</b><div class="mini">Me gusta</div></div></div>
  <div class="row" style="justify-content:center;flex-wrap:wrap"><button class="btn ghost" data-edit>Editar perfil</button><button class="btn ghost" data-wallet><span class="coin"></span> ${(COINS ?? 0).toLocaleString('es-CO')}</button><button class="btn ghost" data-sharep>Compartir perfil</button></div>
  <p style="margin:12px 0 2px">${esc(y.bio)}</p>${y.link ? `<div class="mini"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg> ${esc(y.link)}</div>` : ''}</div>
  <div class="subtabs">${[['mios', 'Videos'], ['reposts', 'Reposts'], ['guardados', 'Favoritos'], ['megusta', 'Me gusta <svg class="li" style="width:14px;height:14px" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'], ['preg', 'Preguntas']].map(([k, n]) => `<button class="${pTab === k ? 'on' : ''}" data-p="${k}">${n}</button>`).join('')}</div>
  ${pTab === 'guardados' && vs.videos.length ? `<div class="chips">${[...new Set(vs.videos.map(v => v.coleccion))].map(n => `<span class="chip"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg> ${esc(n)}</span>`).join('')}</div>` : ''}
  ${pTab === 'preg' ? '<div id="pregCaja"><div class="giro"></div></div>' : `<div class="grid3">${vs.videos.map(v => tile(v) + (v.publicar_en && new Date(v.publicar_en) > new Date() ? '' : '')).join('')}</div>${vs.videos.length ? '' : vacio(pTab === 'mios' ? 'Aún no ha publicado. Toque + para subir su primer video.' : 'Nada por aquí todavía.')}`}
  <p class="firma">Yeetzo · de SkyNet Genesis</p>`;
  const pc = $('#pregCaja'); if (pc) pintarPreguntas(pc, y).catch(er => pc.innerHTML = vacio(esc(er.message)));
  p.onclick = intenta(async e => {
    if (e.target.closest('#pregCaja')) return;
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
  <div class="card row"><span style="font-size:30px">💎</span><div class="grow"><b style="font-size:22px">${(+r.diamantes).toLocaleString('es-CO')}</b> ${+r.diamantes === 1 ? 'diamante' : 'diamantes'}<div class="mini">Valen ${pesos((+r.diamantes) * (r.valorDiamante || VAL_DIAMANTE))} · 1 diamante = ${pesos(r.valorDiamante || VAL_DIAMANTE)}</div></div>${YO.teen ? '' : '<button class="btn sm ghost" data-ret>Cobrar</button>'}</div>
  <h3 style="text-align:left">Movimientos</h3>${r.historial.map(h => `<div class="urow"><span style="font-size:22px">${(R[h.regalo] || [])[1] || '🎁'}</span><div class="grow">${h.t === 'enviado' ? 'Regalo enviado' : 'Regalo recibido'}<div class="mini">${hace(h.creado)}</div></div><b>${h.t === 'enviado' ? '−' : '+'}${h.sc}</b></div>`).join('') || '<p class="mini">Sin movimientos.</p>'}`);
  sh.onclick = intenta(async e => { if (e.target.closest('[data-rec]')) recargar();
    if (e.target.closest('[data-ret]')) cobrar(); });
  function cobrar() { const vd = r.valorDiamante || VAL_DIAMANTE; abrir(`<h3>Cobrar diamantes</h3><p class="mini">Cada diamante vale ${pesos(vd)}. Mínimo 10.000 diamantes (${pesos(10000 * vd)}). SkyNet Genesis le escribe para hacer el pago.</p><form id="fRet" class="row"><input id="nRet" type="number" min="10000" max="${+r.diamantes}" placeholder="Cantidad" aria-label="Cantidad"><button class="btn">Solicitar</button></form><p class="mini" id="vRet" style="text-align:center"></p>`);
    $('#nRet').oninput = () => { $('#vRet').textContent = 'Recibirá ' + pesos((+$('#nRet').value || 0) * vd); };
    $('#fRet').onsubmit = intenta(async ev => { ev.preventDefault(); const r2 = await api('/api/retiro', { diamantes: +$('#nRet').value }); cerrar(); toast(r2.mensaje); }); }
});
const studio = intenta(async () => {
  atras = null;
  const r = await api('/api/estudio'), max = Math.max(1, ...r.dias.map(d => d.n)), dn = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  extra(`${backBar('Estudio del creador')}<div class="grid2"><div class="card"><div class="mini">Visualizaciones (7 días)</div><b style="font-size:24px">${fmt(r.dias.reduce((a, d) => a + d.n, 0))}</b></div><div class="card"><div class="mini">Seguidores nuevos (7 días)</div><b style="font-size:24px">${fmt(r.seguidoresNuevos)}</b></div><div class="card"><div class="mini">Me gusta</div><b style="font-size:24px">${fmt(r.totales.likes)}</b></div><div class="card"><div class="mini">Comentarios</div><b style="font-size:24px">${fmt(r.totales.coms)}</b></div></div>
  <div class="card"><b>Visualizaciones por día</b><div class="bars">${r.dias.map(d => `<div style="height:${Math.max(2, d.n / max * 100)}%" title="${d.n}"><span>${dn[new Date(d.dia + 'T12:00').getDay()]}</span></div>`).join('')}</div></div>
  <button class="opt" data-prog><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1 1.7 3 2 3 1 3 2.2-1.3 1.8-3 1.8c-1.5 0-2.6-.6-3-1.6M12 6v2M12 16v2"/></svg> Programa de creadores: gane por sus vistas</button><button class="opt" data-mpr><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg> Mis promociones</button>
  <h3>Sus videos más vistos</h3><div class="grid3">${r.top.map(v => tile(v)).join('') || '<p class="mini">Publique su primer video.</p>'}</div>`);
  $('#extra').onclick = e => { if (e.target.closest('[data-prog]')) { atras = studio; programaCreadores(); } if (e.target.closest('[data-mpr]')) { atras = studio; misPromos(); } };
});
function config() {
  atras = null;
  const c = YO.cfg || {}, sel = (id, v, ops) => `<select id="${id}" style="width:auto">${ops.map(([k, n]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  extra(`${backBar('Configuración y privacidad')}
  <h3>Cuenta</h3><label class="toggle"><span class="grow">Cuenta privada<div class="mini">Solo sus seguidores ven sus videos</div></span><input type="checkbox" class="sw" id="cPrivada" ${YO.privada ? 'checked' : ''}></label>
  <h3>Privacidad</h3><label class="toggle"><span class="grow">Quién puede comentar</span>${sel('cfCom', c.comentarios || 'todos', [['todos', 'Todos'], ['amigos', 'Amigos'], ['nadie', 'Nadie']])}</label>
  <label class="toggle"><span class="grow">Quién puede escribirme</span>${sel('cfMsg', c.mensajes || 'todos', [['todos', 'Todos'], ['seguidos', 'Quienes sigo'], ['nadie', 'Nadie']])}</label>
  <label class="toggle"><span class="grow">Quién puede hacerme preguntas</span>${sel('cfPreg', c.preguntas || 'todos', [['todos', 'Todos'], ['nadie', 'Nadie']])}</label>
  <label class="toggle"><span class="grow">Permitir descargar mis videos</span><input type="checkbox" class="sw" id="cDesc" ${c.descargas !== 'no' ? 'checked' : ''}></label>
  <button class="opt" data-bloq><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg> Cuentas bloqueadas</button>
  <button class="opt" data-filtros><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 9 5l5 15M6 15h6M15 20v-6a3 3 0 0 1 6 0v6M15 17h6"/></svg> Filtrar palabras de videos${(c.filtros || []).length ? ` <span class="mini">(${c.filtros.length})</span>` : ''}</button>
  <button class="opt" data-verif>${YO.creador ? '<svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg> Creador de Yeetzo' : YO.verif ? '<svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg> Cuenta verificada' : '<svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg> Solicitar verificación'}</button>
  <h3>Notificaciones</h3><button class="opt" data-push><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg> Notificaciones del teléfono</button>
  <h3>Bienestar digital</h3><button class="opt" data-tiempo><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M10 2.5h4M12 13.5l3-3"/></svg> Tiempo en pantalla</button><button class="opt" data-familia><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17.5" cy="10" r="2.5"/><path d="M16 20h6a4.5 4.5 0 0 0-5-4.5"/></svg> Control familiar</button>
  <h3>Anuncios</h3><button class="opt" data-anuncios><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11v2a1 1 0 0 0 1 1h3l8 5V5L7 10H4a1 1 0 0 0-1 1z"/><path d="M19 9a4 4 0 0 1 0 6"/></svg> Preferencias de anuncios</button><button class="opt" data-mispromos><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg> Mis promociones</button>
  <h3>Pantalla</h3><label class="toggle"><span class="grow">Fondo<div class="mini">Oscuro o claro, como prefiera</div></span>${sel('cTema', cfgL.tema === 'claro' ? 'claro' : 'oscuro', [['oscuro', 'Oscuro'], ['claro', 'Claro']])}</label>
  <h3>Accesibilidad e idioma</h3><label class="toggle"><span class="grow">Alto contraste</span><input type="checkbox" class="sw" id="cContraste" ${cfgL.contraste ? 'checked' : ''}></label>
  <label class="toggle"><span class="grow">Letra más grande</span><input type="checkbox" class="sw" id="cLetra" ${cfgL.letra ? 'checked' : ''}></label>
  <label class="toggle"><span class="grow">Mostrar subtítulos</span><input type="checkbox" class="sw" id="cSubsG" ${cfgL.subs !== false ? 'checked' : ''}></label>
  <label class="toggle"><span class="grow">Idioma</span>${sel('cIdioma', 'es', [['es', 'Español']])}</label>
  <h3>Reproducción</h3><label class="toggle"><span class="grow">Pasar al siguiente video solo</span><input type="checkbox" class="sw" id="cAuto" ${cfgL.autoscroll ? 'checked' : ''}></label>
  <h3>Dispositivos</h3><button class="opt" data-dispos><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="14" height="10" rx="1.5"/><path d="M6 18h6M9 14v4"/><rect x="17" y="8" width="5" height="12" rx="1.2"/></svg> Dispositivos vinculados</button>
  ${YO.super || YO.administrada ? '<h3>Cuentas</h3><button class="opt" data-cuentasadm><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/></svg> Cuentas que administro</button>' : ''}${YO.super ? '<h3>Administración</h3><button class="opt" data-mod><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg> Denuncias por revisar</button><button class="opt" data-vadm><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg> Verificaciones por revisar</button><button class="opt" data-tarifa><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1 1.7 3 2 3 1 3 2.2-1.3 1.8-3 1.8c-1.5 0-2.6-.6-3-1.6M12 6v2M12 16v2"/></svg> Pago a creadores por vistas</button><button class="opt" data-retadm><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h18v10H3z"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/></svg> Retiros por pagar</button><button class="opt" data-prueba><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg> Pago de prueba de $1.000</button>' : ''}
  <button class="opt" data-inst><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v13M7 11l5 5 5-5M4 21h16"/></svg> Instalar Yeetzo</button>
  <h3>Sus datos</h3><button class="opt" data-datos><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v13M7 11l5 5 5-5M4 21h16"/></svg> Descargar mis datos</button><button class="opt" data-desact><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/></svg> Desactivar mi cuenta</button><button class="opt" data-elim style="color:#FFB4C2"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg> Eliminar mi cuenta de Yeetzo</button>
  <a class="opt" href="terminos.html" style="color:inherit;text-decoration:none"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 13h6M9 17h6"/></svg> Términos de uso</a><a class="opt" href="privacidad.html" style="color:inherit;text-decoration:none"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg> Política de privacidad</a>
  <button class="opt" data-salir style="color:#FFB4C2"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5V3h4M16 17l5-5-5-5M21 12H9"/></svg> Cerrar sesión</button>
  <p class="firma">Yeetzo · de SkyNet Genesis · soporte@skynetgenesis.com</p>`);
  $('#extra').onchange = intenta(async e => {
    const id = e.target.id;
    if (id === 'cAuto') { cfgL.autoscroll = e.target.checked; guardaCfg(); return toast('Guardado'); }
    if (id === 'cContraste' || id === 'cLetra' || id === 'cSubsG') { cfgL[{ cContraste: 'contraste', cLetra: 'letra', cSubsG: 'subs' }[id]] = e.target.checked; guardaCfg(); aplicarAcceso(); return toast('Guardado'); }
    if (id === 'cTema') { cfgL.tema = e.target.value; guardaCfg(); aplicarAcceso(); return toast(cfgL.tema === 'claro' ? 'Fondo claro activado' : 'Fondo oscuro activado'); }
    if (id === 'cIdioma') return toast('Por ahora Yeetzo está en español');
    const body = id === 'cPrivada' ? { privada: e.target.checked } : { cfg: id === 'cfCom' ? { comentarios: e.target.value } : id === 'cfPreg' ? { preguntas: e.target.value } : id === 'cDesc' ? { descargas: e.target.checked ? 'todos' : 'no' } : { mensajes: e.target.value } };
    const r = await api('/api/perfil', body); YO = r.yo; toast('Guardado');
  });
  $('#extra').onclick = intenta(async e => {
    if (e.target.closest('[data-tiempo],[data-familia],[data-mispromos],[data-mod],[data-verif],[data-vadm],[data-cuentasadm],[data-dispos]')) atras = config;
    if (e.target.closest('[data-salir]')) { await api('/api/salir', {}).catch(() => {}); TOK = null; YO = null; guarda('zk_tok', null); go('feed'); pedirEntrada(); toast('Sesión cerrada'); }
    if (e.target.closest('[data-inst]')) instalar();
    if (e.target.closest('[data-prueba]')) pagarBold(await api('/api/pago-prueba', {}));
    if (e.target.closest('[data-mod]')) moderar();
    if (e.target.closest('[data-verif]')) verificacion();
    if (e.target.closest('[data-vadm]')) revisarVerif();
    if (e.target.closest('[data-cuentasadm]')) cuentasAdm();
    if (e.target.closest('[data-retadm]')) retirosAdm();
    if (e.target.closest('[data-dispos]')) dispositivos();
    if (e.target.closest('[data-filtros]')) filtrosPalabras();
    if (e.target.closest('[data-push]')) ajustesPush();
    if (e.target.closest('[data-tiempo]')) tiempoPantalla();
    if (e.target.closest('[data-familia]')) controlFamiliar();
    if (e.target.closest('[data-anuncios]')) prefAnuncios();
    if (e.target.closest('[data-mispromos]')) misPromos();
    if (e.target.closest('[data-tarifa]')) tarifaCreadores();
    if (e.target.closest('[data-datos]')) descargarDatos();
    if (e.target.closest('[data-desact]')) { abrir(`<h3>Desactivar cuenta</h3><p>Sus videos y su perfil se ocultan en Yeetzo. Para volver, solo inicie sesión otra vez. Su cuenta de SkyFanz no cambia.</p><button class="btn" style="width:100%" id="okDes">Desactivar</button>`);
      $('#okDes').onclick = intenta(async () => { const r = await api('/api/cuenta/desactivar', {}); cerrar(); TOK = null; YO = null; guarda('zk_tok', null); go('feed'); pedirEntrada(); toast(r.mensaje); }); }
    if (e.target.closest('[data-elim]')) { abrir(`<h3>Eliminar cuenta de Yeetzo</h3><p>Se borran para siempre sus videos, comentarios, mensajes y seguidores en Yeetzo. <b>No se puede deshacer.</b> Su cuenta y sus SkyCoins de SkyFanz siguen igual.</p><p class="mini">Le recomendamos descargar sus datos antes.</p><input id="txElim" placeholder="Escriba ELIMINAR" aria-label="Confirmación" autocomplete="off"><button class="btn" style="width:100%;margin-top:10px;background:#C8102E" id="okElim">Eliminar para siempre</button>`);
      $('#okElim').onclick = intenta(async () => { const r = await api('/api/cuenta/eliminar', { confirmar: $('#txElim').value.trim() }); cerrar(); TOK = null; YO = null; guarda('zk_tok', null); go('feed'); pedirEntrada(); toast(r.mensaje); }); }
    if (e.target.closest('[data-bloq]')) { const r = await api('/api/bloqueados'); abrir(`<h3>Cuentas bloqueadas</h3>${r.lista.map(u => `<div class="urow">${av(u, 's')}<b class="grow">${uname(u)}</b><button class="btn sm ghost" data-ub="${esc(u.id)}">Desbloquear</button></div>`).join('') || '<p class="mini" style="text-align:center">No ha bloqueado a nadie.</p>'}`);
      sh.onclick = intenta(async ev => { const u = ev.target.closest('[data-ub]'); if (u) { await api(`/api/usuarios/${u.dataset.ub}/bloquear`, {}); cerrar(); toast('Desbloqueado'); } }); }
  });
}
const moderar = intenta(async () => {
  const r = await api('/api/admin/denuncias'), V = Object.fromEntries(r.videos.map(v => [v.id, v]));
  extra(`${backBar('Denuncias')}${r.denuncias.map(d => { const v = V[d.video]; return v ? `<div class="card row"><div style="width:70px">${tile(v)}</div><div class="grow"><b>${d.n} denuncias</b><div class="mini">${esc(d.motivos.join(', '))}</div><div class="mini">${uname(v.autor)}</div></div><div><button class="btn sm" data-oc="${esc(v.id)}">Ocultar</button><button class="btn sm ghost" data-ok="${esc(v.id)}" style="margin-top:6px">Está bien</button></div></div>` : ''; }).join('') || vacio('No hay denuncias pendientes.')}`);
  $('#extra').onclick = intenta(async e => { const o = e.target.closest('[data-oc]'), k = e.target.closest('[data-ok]'); if (o || k) { await api('/api/admin/videos/' + (o || k).dataset[o ? 'oc' : 'ok'], { ocultar: !!o }); moderar(); } });
});

/* ---------- Bienestar, privacidad, anuncios y datos ---------- */
function aplicarAcceso() { document.body.classList.toggle('contraste', !!cfgL.contraste); document.body.classList.toggle('letra-grande', !!cfgL.letra); const cl = cfgL.tema === 'claro'; document.documentElement.classList.toggle('claro', cl); const m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', cl ? '#FFFFFF' : '#040D1A'); }
aplicarAcceso();
const guardarCfgServidor = async cfg => { const r = await api('/api/perfil', { cfg }); YO = r.yo; return r; };
function filtrosPalabras() {
  const pint = () => { const f = (YO.cfg || {}).filtros || [];
    abrir(`<h3>Filtrar palabras</h3><p class="mini">No verá en Para ti ni en Siguiendo los videos cuya descripción o etiquetas tengan estas palabras.</p><form id="fFil" class="row"><input id="tFil" maxlength="40" placeholder="Palabra o #etiqueta" aria-label="Palabra"><button class="btn">Agregar</button></form>
    <div class="chips" style="flex-wrap:wrap;mask:none;-webkit-mask:none">${f.map(w => `<button class="chip" data-qf="${esc(w)}">${esc(w)} ✕</button>`).join('') || '<p class="mini">Aún no ha agregado palabras.</p>'}</div>`);
    $('#fFil').onsubmit = intenta(async e => { e.preventDefault(); const w = $('#tFil').value.trim().toLowerCase(); if (!w) return; if (f.length >= 50) return toast('Máximo 50 palabras'); await guardarCfgServidor({ filtros: [...new Set([...f, w])] }); pint(); });
    sh.onclick = intenta(async e => { const b = e.target.closest('[data-qf]'); if (b) { await guardarCfgServidor({ filtros: f.filter(x => x !== b.dataset.qf) }); pint(); } }); };
  pint();
}
const b64aBytes = b => { const p = '='.repeat((4 - b.length % 4) % 4), r = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };
async function activarPush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('Este navegador no permite notificaciones. En iPhone, instale Yeetzo en la pantalla de inicio primero.');
  const per = await Notification.requestPermission(); if (per !== 'granted') throw new Error('Debe permitir las notificaciones en el navegador.');
  const reg = await navigator.serviceWorker.ready, { clave } = await api('/api/push/clave');
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64aBytes(clave) });
  await api('/api/push/suscribir', { sub: sub.toJSON() });
}
async function ajustesPush() {
  const tipos = [['megusta', 'Me gusta'], ['comentarios', 'Comentarios'], ['seguidores', 'Nuevos seguidores'], ['menciones', 'Menciones y preguntas'], ['mensajes', 'Mensajes'], ['live', 'LIVE de quienes sigo'], ['regalos', 'Regalos']];
  let activo = false; try { activo = 'Notification' in window && Notification.permission === 'granted' && !!(await (await navigator.serviceWorker.ready).pushManager.getSubscription()); } catch (e) {}
  const p = (YO.cfg || {}).push || {};
  abrir(`<h3>Notificaciones</h3>${activo ? '<p class="mini" style="text-align:center">✓ Activas en este dispositivo</p>' : '<button class="btn" style="width:100%" id="pushOn">Activar en este dispositivo</button>'}
  ${tipos.map(([k, n]) => `<label class="toggle"><span class="grow">${n}</span><input type="checkbox" class="sw" data-pt="${k}" ${p[k] !== false ? 'checked' : ''}></label>`).join('')}`);
  const b = $('#pushOn'); if (b) b.onclick = intenta(async () => { await activarPush(); toast('Notificaciones activadas'); ajustesPush(); });
  sh.onchange = intenta(async e => { const k = e.target.dataset.pt; if (!k) return; await guardarCfgServidor({ push: { ...((YO.cfg || {}).push || {}), [k]: e.target.checked } }); toast('Guardado'); });
}
/* tiempo en pantalla: se cuenta en este dispositivo */
const hoyK = () => new Date().toLocaleDateString('en-CA');
let uso = {}; try { uso = JSON.parse(lee('zk_uso') || '{}'); } catch (e) {}
setInterval(() => { if (document.hidden || !YO) return; const k = hoyK(); uso[k] = (uso[k] || 0) + 15; const llaves = Object.keys(uso).sort(); while (llaves.length > 30) delete uso[llaves.shift()]; guarda('zk_uso', JSON.stringify(uso)); revisarTiempo(); }, 15000);
function limiteMin() { const fam = ((YO && YO.cfg) || {}).familia || {}; return fam.tiempo ? fam.tiempo : (cfgL.limite || 0); }
function revisarTiempo() {
  if ($('.bloqueo-tiempo')) return;
  const lim = limiteMin(), usado = (uso[hoyK()] || 0) / 60, fam = !!(((YO && YO.cfg) || {}).familia || {}).tiempo;
  if (lim && usado >= lim && lee('zk_extra') !== hoyK()) {
    const d = document.createElement('div'); d.className = 'bloqueo-tiempo';
    d.innerHTML = `<div><div style="font-size:46px"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M10 2.5h4M12 13.5l3-3"/></svg></div><h2>Llegó a su límite de hoy</h2><p>Lleva ${Math.round(usado)} minutos en Yeetzo. ${fam ? 'Su supervisor de Control familiar fijó este límite.' : 'Es buen momento para descansar.'}</p>${fam ? '' : '<button class="btn" id="tmMas">Seguir 15 minutos más</button>'}</div>`;
    document.body.appendChild(d); $$('video').forEach(v => v.pause());
    const m = $('#tmMas'); if (m) m.onclick = () => { guarda('zk_extra', hoyK()); cfgL.limite = Math.ceil(usado) + 15; guardaCfg(); d.remove(); };
    return;
  }
  if (cfgL.dormir) { const [h, mi] = cfgL.dormir.split(':').map(Number), n = new Date(), t = n.getHours() * 60 + n.getMinutes(), ini = h * 60 + mi; if (t >= ini && t < ini + 1 && lee('zk_dormido') !== hoyK()) { guarda('zk_dormido', hoyK()); toast('Es su hora de dormir. Mañana sigue.'); } }
}
function tiempoPantalla() {
  const dias = [...Array(7)].map((_, i) => { const d = new Date(Date.now() - (6 - i) * 864e5), k = d.toLocaleDateString('en-CA'); return { k, n: Math.round((uso[k] || 0) / 60), l: 'DLMMJVS'[d.getDay()] }; });
  const total = dias.reduce((a, d) => a + d.n, 0), max = Math.max(1, ...dias.map(d => d.n)), fam = ((YO.cfg || {}).familia || {}).tiempo;
  extra(`${backBar('Tiempo en pantalla')}<div class="grid2"><div class="card"><div class="mini">Hoy</div><b style="font-size:24px">${dias[6].n} min</b></div><div class="card"><div class="mini">Promedio diario (7 días)</div><b style="font-size:24px">${Math.round(total / 7)} min</b></div></div>
  <div class="card"><b>Resumen semanal</b><div class="bars">${dias.map(d => `<div style="height:${Math.max(2, d.n / max * 100)}%" title="${d.n} min"><span>${d.l}</span></div>`).join('')}</div></div>
  <h3>Límite diario</h3>${fam ? `<p class="mini">Control familiar fijó ${fam} minutos al día.</p>` : `<label class="toggle"><span class="grow">Avisarme y pausar al llegar a</span><select id="tmLim" style="width:auto">${[[0, 'Sin límite'], [40, '40 min'], [60, '1 hora'], [90, '1 h 30'], [120, '2 horas']].map(([v, n]) => `<option value="${v}" ${(cfgL.limite || 0) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`}
  <h3>Hora de dormir</h3><label class="toggle"><span class="grow">Recordarme a las</span><input type="time" id="tmDor" value="${esc(cfgL.dormir || '')}" style="width:auto"></label>
  <p class="mini">El tiempo se cuenta en este dispositivo.</p>`);
  $('#extra').onchange = e => { if (e.target.id === 'tmLim') { cfgL.limite = +e.target.value; guarda('zk_extra', null); } if (e.target.id === 'tmDor') cfgL.dormir = e.target.value; guardaCfg(); toast('Guardado'); };
}
const controlFamiliar = intenta(async () => {
  const r = await api('/api/familia');
  extra(`${backBar('Control familiar')}<div class="card"><p style="margin-top:0">Un adulto de confianza puede supervisar la cuenta de un adolescente: tiempo diario, modo restringido, quién le escribe y quién comenta.</p></div>
  <h3>Soy el adolescente</h3>${r.padres.length ? r.padres.map(u => `<div class="urow">${av(u, 's')}<b class="grow">${uname(u)} supervisa su cuenta</b>${YO.teen ? '' : `<button class="btn sm ghost" data-fq="${esc(u.id)}">Quitar</button>`}</div>`).join('') : '<button class="opt" data-fcod><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/></svg> Generar código para mi supervisor</button>'}
  ${YO.teen ? '' : `<h3>Soy el adulto</h3><form id="fVin" class="row"><input id="tVin" inputmode="numeric" maxlength="6" placeholder="Código de 6 números" aria-label="Código"><button class="btn">Vincular</button></form>
  ${r.hijos.map(h => `<div class="card"><div class="row">${av(h, 's')}<b class="grow">${uname(h)}</b><button class="btn sm ghost" data-fq="${esc(h.id)}">Desvincular</button></div>
   <label class="toggle"><span class="grow">Tiempo diario</span><select data-fa="${esc(h.id)}" data-k="tiempo" style="width:auto">${[[0, 'Sin límite'], [40, '40 min'], [60, '1 hora'], [90, '1 h 30'], [120, '2 horas']].map(([v, n]) => `<option value="${v}" ${(h.familia.tiempo || 0) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
   <label class="toggle"><span class="grow">Modo restringido</span><input type="checkbox" class="sw" data-fa="${esc(h.id)}" data-k="restringido" ${h.familia.restringido ? 'checked' : ''}></label>
   <label class="toggle"><span class="grow">Cuenta privada</span><input type="checkbox" class="sw" data-fa="${esc(h.id)}" data-k="privada" ${h.familia.privada || h.privada ? 'checked' : ''}></label>
   <label class="toggle"><span class="grow">No permitir vincular otros dispositivos</span><input type="checkbox" class="sw" data-fa="${esc(h.id)}" data-k="sinVincular" ${h.familia.sinVincular ? 'checked' : ''}></label>
   <label class="toggle"><span class="grow">Quién le escribe</span><select data-fa="${esc(h.id)}" data-k="mensajes" style="width:auto">${[['todos', 'Todos'], ['seguidos', 'Quienes sigue'], ['nadie', 'Nadie']].map(([v, n]) => `<option value="${v}" ${(h.familia.mensajes || 'seguidos') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
   <label class="toggle"><span class="grow">Quién le comenta</span><select data-fa="${esc(h.id)}" data-k="comentarios" style="width:auto">${[['todos', 'Todos'], ['amigos', 'Amigos'], ['nadie', 'Nadie']].map(([v, n]) => `<option value="${v}" ${(h.familia.comentarios || 'amigos') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>`).join('')}`}`);
  const f = $('#fVin'); if (f) f.onsubmit = intenta(async e => { e.preventDefault(); await api('/api/familia/vincular', { codigo: $('#tVin').value.trim() }); toast('Cuenta vinculada'); controlFamiliar(); });
  $('#extra').onclick = intenta(async e => {
    if (e.target.closest('[data-fcod]')) { const c = await api('/api/familia/codigo', {}); abrir(`<h3>Su código</h3><p style="text-align:center;font:800 40px Sora;letter-spacing:6px">${c.codigo}</p><p class="mini" style="text-align:center">Dígaselo al adulto que lo va a supervisar. Vence en ${c.minutos} minutos.</p>`); }
    const q = e.target.closest('[data-fq]'); if (q) { await api(`/api/familia/${q.dataset.fq}/quitar`, {}); toast('Vínculo quitado'); controlFamiliar(); }
  });
  $('#extra').onchange = intenta(async e => { const h = e.target.dataset.fa; if (!h) return; const caja = e.target.closest('.card'), v = k => { const x = caja.querySelector(`[data-k="${k}"]`); return x.type === 'checkbox' ? x.checked : x.value; };
    await api(`/api/familia/${h}/ajustes`, { tiempo: +v('tiempo'), restringido: v('restringido'), privada: v('privada'), sinVincular: v('sinVincular'), mensajes: v('mensajes'), comentarios: v('comentarios') }); toast('Guardado'); });
});
const TEMAS_AD = ['Moda', 'Belleza', 'Comida', 'Deportes', 'Tecnología', 'Música', 'Viajes', 'Educación', 'Salud', 'Negocios', 'Humor', 'Mascotas', 'Hogar', 'Autos', 'Juegos'];
function prefAnuncios() {
  const a = (YO.cfg || {}).anuncios || {}, t = new Set(a.temas || []), sil = (YO.cfg || {}).silenciados || [];
  abrir(`<h3>Preferencias de anuncios</h3><p class="mini">Escoja los temas que le interesan. Los anuncios de esos temas se le muestran primero.</p>
  <div class="chips" style="flex-wrap:wrap;mask:none;-webkit-mask:none">${TEMAS_AD.map(x => `<button class="chip ${t.has(x) ? 'on' : ''}" data-tm="${esc(x)}">${esc(x)}</button>`).join('')}</div>
  <h3 style="text-align:left">Anunciantes silenciados</h3><p class="mini">${sil.length ? sil.length + ' cuenta(s). ' : 'Ninguno. '}Para silenciar a un anunciante, toque ⋯ en su anuncio.</p>${sil.length ? '<button class="btn ghost sm" data-limpsil>Volver a mostrarlos todos</button>' : ''}`);
  sh.onclick = intenta(async e => { const b = e.target.closest('[data-tm]'); if (b) { t.has(b.dataset.tm) ? t.delete(b.dataset.tm) : t.add(b.dataset.tm); await guardarCfgServidor({ anuncios: { ...a, temas: [...t] } }); prefAnuncios(); }
    if (e.target.closest('[data-limpsil]')) { await guardarCfgServidor({ silenciados: [] }); prefAnuncios(); } });
}
const promocionar = intenta(async v => {
  if (YO.teen) return toast('Promocionar es para mayores de 18 años.');
  const r = await api('/api/promos'); let dias = 3, tema = '';
  const pint = () => { abrir(`<h3>Promocionar video</h3><p class="mini" style="text-align:center">Su video aparece como «Patrocinado» en Para ti de Yeetzo y también en SkyFanz.</p>
    <div class="gifts cinco">${r.planes.map(p => `<button class="gift ${p.dias === dias ? 'on' : ''}" data-pd="${p.dias}"><b>${p.dias}</b>${p.dias === 1 ? 'día' : 'días'}<div class="mini">${pesos(p.valor)}</div></button>`).join('')}</div>
    <label class="mini">Tema del anuncio (opcional)</label><select id="pTema"><option value="">Sin tema</option>${r.temas.map(x => `<option ${x === tema ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
    <button class="btn" style="width:100%;margin-top:12px" id="pPagar">Pagar ${pesos(r.planes.find(p => p.dias === dias).valor)} con Bold</button>`);
    sh.onclick = intenta(async e => { const b = e.target.closest('[data-pd]'); if (b) { tema = $('#pTema').value; dias = +b.dataset.pd; return pint(); }
      if (e.target.id === 'pPagar') pagarBold(await api('/api/promos', { video: v.id, dias, tema: $('#pTema').value })); }); };
  pint();
});
const misPromos = intenta(async () => {
  const r = await api('/api/promos'), E = { pendiente: 'Esperando pago', activa: 'Activa', terminada: 'Terminada' };
  extra(`${backBar('Mis promociones')}${r.promos.map(p => `<div class="card row"><div class="grow"><b>${esc((p.texto || 'Video').slice(0, 60))}</b><div class="mini">${p.dias} día(s) · ${pesos(p.valor)} · ${E[p.estado] || esc(p.estado)}${p.hasta ? ' · hasta ' + fecha(p.hasta) : ''}</div></div><div style="text-align:right"><b>${fmt(p.impresiones)}</b><div class="mini">vistas</div><b>${fmt(p.clics)}</b><div class="mini">toques</div></div></div>`).join('') || vacio('Aún no ha promocionado videos. En uno de sus videos toque ⋯ › Promocionar.')}`);
});
const descargarDatos = intenta(async () => {
  const r = await fetch(API + '/api/mis-datos', { headers: { Authorization: 'Bearer ' + TOK } }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'No se pudo descargar');
  const b = await r.blob(), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'mis-datos-yeetzo.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Sus datos se descargaron');
});
/* descargar video con la marca de Yeetzo */
async function descargarConMarca(v) {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { const a = document.createElement('a'); a.href = urlVer(v.url); a.download = 'yeetzo-' + v.id + '.mp4'; a.click(); return; }
  abrir(`<h3>Preparando su video…</h3><div class="subiendo"><i id="dmBar"></i></div><p class="mini" style="text-align:center">Le ponemos la marca de Yeetzo. No cierre esta ventana.</p>`);
  try {
    const vd = document.createElement('video'); vd.crossOrigin = 'anonymous'; vd.src = urlVer(v.url); vd.playsInline = true; vd.preload = 'auto';
    await new Promise((ok, mal) => { vd.onloadeddata = ok; vd.onerror = () => mal(new Error('No se pudo leer el video')); });
    const c = document.createElement('canvas'), W = c.width = vd.videoWidth, H = c.height = vd.videoHeight, x = c.getContext('2d');
    const ac = new (window.AudioContext || window.webkitAudioContext)(), src = ac.createMediaElementSource(vd), dst = ac.createMediaStreamDestination(); src.connect(dst);
    const st = new MediaStream([...c.captureStream(30).getVideoTracks(), ...dst.stream.getAudioTracks()]);
    const tipo = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
    const rec = new MediaRecorder(st, tipo ? { mimeType: tipo, videoBitsPerSecond: 5e6 } : {}), partes = [];
    rec.ondataavailable = e => e.data.size && partes.push(e.data);
    const fin = new Promise(ok => rec.onstop = ok);
    const tam = Math.round(Math.min(W, H) * .055), marca = () => { x.drawImage(vd, 0, 0, W, H); const y = vd.currentTime < vd.duration / 2 ? tam * 1.6 : H - tam * 1.6;
      x.font = `800 ${tam}px Sora, system-ui, sans-serif`; x.textBaseline = 'middle'; x.shadowColor = '#000a'; x.shadowBlur = tam / 3; x.fillStyle = '#fff'; x.fillText('Yeetzo', tam * .8, y); x.font = `600 ${tam * .6}px system-ui, sans-serif`; x.fillText('@' + v.autor.u, tam * .8, y + tam * .95); x.shadowBlur = 0;
      const b = $('#dmBar'); if (b) b.style.width = (vd.currentTime / vd.duration * 100) + '%'; };
    let lazo; const paso = () => { marca(); if (!vd.ended) lazo = requestAnimationFrame(paso); };
    rec.start(500); await vd.play(); paso(); await new Promise(ok => vd.onended = ok); cancelAnimationFrame(lazo); marca(); rec.stop(); await fin; ac.close();
    const m = (rec.mimeType || 'video/webm').split(';')[0], b = new Blob(partes, { type: m }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'yeetzo-' + v.id + (m.includes('mp4') ? '.mp4' : '.webm'); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
    api(`/api/videos/${v.id}/compartido`, {}).catch(() => {}); cerrar(); toast('Video descargado');
  } catch (e) { cerrar(); toast(e.message || 'No se pudo descargar'); }
}
/* elegir sonido de la biblioteca */
const elegirSonido = intenta(async () => {
  const r = await api('/api/sonidos'); let au = null;
  abrir(`<h3>Sonidos</h3><input id="bsS" placeholder="Buscar sonido" aria-label="Buscar sonido"><div id="lsS" style="max-height:50vh;overflow:auto"></div>`);
  const pint = f => { $('#lsS').innerHTML = r.sonidos.filter(x => !f || x.nombre.toLowerCase().includes(f)).map(x => `<div class="urow"><span class="disc" style="animation:none;width:36px;height:36px"><i style="background:${colDe(x.id)}"></i></span><div class="grow"><b>${esc(x.nombre)}</b><div class="mini">${fmt(x.videos)} videos</div></div>${x.url ? `<button class="btn sm ghost" data-oir="${esc(x.id)}" aria-label="Escuchar">▶</button>` : ''}<button class="btn sm" data-usa="${esc(x.id)}">Usar</button></div>`).join('') || '<p class="mini">No hay sonidos con ese nombre.</p>'; };
  pint(''); $('#bsS').oninput = e => pint(e.target.value.trim().toLowerCase());
  sh.onclick = e => { const o = e.target.closest('[data-oir]'), u = e.target.closest('[data-usa]'), S = id => r.sonidos.find(x => x.id === id);
    if (o) { const s = S(o.dataset.oir); if (au) { au.pause(); if (au._id === s.id) { au = null; return; } } au = new Audio(urlVer(s.url)); au._id = s.id; au.currentTime = +s.desde || 0; au.play().catch(() => {}); }
    if (u) { if (au) au.pause(); const s = S(u.dataset.usa); crear.son = s.id; crear.sonNombre = s.nombre; cerrar(); pintarCrear(); } };
  sh.parentNode.addEventListener('click', function f(e) { if (e.target === sh.parentNode) { if (au) au.pause(); sh.parentNode.removeEventListener('click', f); } });
});
/* preguntas y respuestas del perfil */
async function pintarPreguntas(cont, perfil) {
  const mio = YO && YO.id === perfil.id;
  const r = await api(`/api/usuarios/${perfil.id}/preguntas`);
  cont.innerHTML = `${!mio ? (YO ? `<form class="row" data-fpreg><input maxlength="150" placeholder="Hágale una pregunta a @${esc(perfil.u)}" aria-label="Pregunta"><button class="btn">Preguntar</button></form>` : '<p class="mini">Inicie sesión para preguntar.</p>') : '<p class="mini">Aquí llegan las preguntas que le hacen. Solo se publican las que usted responda.</p>'}
  ${r.preguntas.map(p => `<div class="card"><div class="mini">@${esc(p.de)} preguntó</div><b>${esc(p.texto)}</b>${p.respuesta ? `<p style="margin:6px 0 0">${esc(p.respuesta)}</p>` : mio ? `<form class="row" data-fresp="${esc(p.id)}" style="margin-top:6px"><input maxlength="300" placeholder="Su respuesta" aria-label="Respuesta"><button class="btn sm">Responder</button></form>` : ''}${mio ? `<button class="mini" data-qocul="${esc(p.id)}" style="color:var(--soft);margin-top:4px">Ocultar</button>` : ''}</div>`).join('') || `<p class="mini">${mio ? 'Aún no le han hecho preguntas.' : 'Aún no hay preguntas respondidas.'}</p>`}`;
  cont.onsubmit = intenta(async e => { e.preventDefault(); const f = e.target, i = f.querySelector('input'), t = i.value.trim(); if (!t) return;
    if (f.hasAttribute('data-fpreg')) { await api(`/api/usuarios/${perfil.id}/preguntas`, { texto: t }); i.value = ''; toast('Pregunta enviada'); }
    else { await api(`/api/preguntas/${f.dataset.fresp}/responder`, { texto: t }); pintarPreguntas(cont, perfil); } });
  cont.onclick = intenta(async e => { const o = e.target.closest('[data-qocul]'); if (o) { await api(`/api/preguntas/${o.dataset.qocul}/ocultar`, {}); pintarPreguntas(cont, perfil); } });
}
/* programa de creadores */
const programaCreadores = intenta(async () => {
  const r = await api('/api/creadores'), pct = (a, b) => Math.min(100, Math.round(a / b * 100));
  extra(`${backBar('Programa de creadores')}<div class="card"><p style="margin-top:0">Yeetzo le paga por las vistas de sus videos, hasta <b>${pesos(r.tarifaMil)} por cada 1.000 vistas</b>. Se liquida cada mes.</p><p class="mini" style="margin-bottom:0">El pago sale del dinero que Yeetzo recibe por anuncios. Si un mes entra menos, el valor por vista baja para todos por igual.</p></div>
  ${r.miembro ? `<div class="grid2"><div class="card"><div class="mini">Vistas de ${esc(r.mes)}</div><b style="font-size:22px">${fmt(r.vistasMes)}</b></div><div class="card"><div class="mini">Estimado del mes</div><b style="font-size:22px">${pesos(r.estimadoMes)}</b></div></div>
   <div class="card row"><div class="grow"><div class="mini">Saldo para cobrar</div><b style="font-size:22px">${pesos(r.saldo)}</b></div><button class="btn sm" data-cret ${r.saldo < 50000 ? 'disabled' : ''}>Cobrar</button></div><p class="mini">Retiro mínimo $50.000.</p>
   <h3>Meses anteriores</h3>${r.historial.map(h => `<div class="urow"><b class="grow">${esc(h.mes)}</b><span class="mini">${fmt(h.vistas)} vistas</span><b>${pesos(h.valor)}</b></div>`).join('') || '<p class="mini">Su primer pago llega al cerrar este mes.</p>'}`
  : `<h3>Requisitos</h3>
   <div class="card"><div class="row"><span class="grow">1.000 seguidores</span><b>${fmt(r.actual.seguidores)}</b></div><div class="barra-enc"><i style="width:${pct(r.actual.seguidores, r.requisitos.seguidores)}%"></i></div>
   <div class="row"><span class="grow">10.000 vistas en 30 días</span><b>${fmt(r.actual.vistas30)}</b></div><div class="barra-enc"><i style="width:${pct(r.actual.vistas30, r.requisitos.vistas)}%"></i></div>
   <div class="row"><span class="grow">Ser mayor de 18 años</span><b>${r.requisitos.mayor ? '✓' : '✗'}</b></div></div>
   <button class="btn" style="width:100%" data-cuni ${r.cumple ? '' : 'disabled'}>${r.cumple ? 'Unirme al programa' : 'Aún no cumple los requisitos'}</button>`}`);
  $('#extra').onclick = intenta(async e => { if (e.target.closest('[data-cuni]')) { await api('/api/creadores/unirme', {}); toast('¡Bienvenido al programa!'); programaCreadores(); }
    if (e.target.closest('[data-cret]')) { abrir(`<h3>Cobrar</h3><form id="fCr" class="row"><input id="nCr" type="number" min="50000" max="${r.saldo}" value="${r.saldo}" aria-label="Valor"><button class="btn">Solicitar</button></form>`);
      $('#fCr').onsubmit = intenta(async ev => { ev.preventDefault(); const x = await api('/api/creadores/retiro', { valor: +$('#nCr').value }); cerrar(); toast(x.mensaje); programaCreadores(); }); } });
});
const tarifaCreadores = intenta(async () => {
  const r = await api('/api/creadores');
  const f = r.fondo || {};
  abrir(`<h3>Pago a creadores</h3><p class="mini">El dinero sale de un fondo: un porcentaje de lo que Yeetzo cobra por anuncios cada mes. Nunca se paga más de lo que entra.</p>
  <div class="card"><div class="row"><span class="grow">Anuncios cobrados este mes</span><b>${pesos(f.ingresos || 0)}</b></div><div class="row"><span class="grow">Fondo para creadores (${f.pct ?? 50}%)</span><b>${pesos(f.fondo || 0)}</b></div><div class="row"><span class="grow">Lo que piden las vistas</span><b>${pesos(f.pedido || 0)}</b></div><div class="row"><span class="grow">Valor real por 1.000 vistas</span><b>${pesos(Math.floor((f.tarifa || r.tarifaMil) * (f.factor ?? 1)))}</b></div></div>
  <form id="fTar"><label class="mini">Máximo por cada 1.000 vistas (pesos)</label><input id="nTar" type="number" min="0" max="100000" value="${r.tarifaMil}"><label class="mini">Porcentaje de los anuncios para el fondo</label><input id="nPct" type="number" min="0" max="90" value="${f.pct ?? 50}"><button class="btn" style="width:100%;margin-top:10px">Guardar</button></form>`);
  $('#fTar').onsubmit = intenta(async e => { e.preventDefault(); const x = await api('/api/admin/tarifa', { tarifaMil: +$('#nTar').value, fondoPct: +$('#nPct').value }); cerrar(); toast(`Guardado: hasta ${pesos(x.tarifaMil)} por 1.000 vistas, fondo ${x.fondoPct}%`); });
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
const retirosAdm = intenta(async () => {
  const r = await api('/api/admin/retiros');
  extra(`${backBar('Retiros por pagar')}<p class="mini" style="margin:0 0 12px">1 diamante = ${pesos(r.valorDiamante)}. Pague por fuera (transferencia o Nequi) y luego márquelo como pagado.</p>
  ${r.retiros.map(x => `<div class="card"><div class="row"><div class="grow"><b>@${esc(x.u)}</b> · ${esc(x.nombre || '')}<div class="mini">${esc(x.correo || '')} · ${hace(x.creado)} · ${x.tipo === 'creador' ? 'Pago por vistas' : (+x.diamantes).toLocaleString('es-CO') + (+x.diamantes === 1 ? ' diamante' : ' diamantes')}</div></div><b>${pesos(x.valor)}</b></div>
  ${x.estado === 'solicitado' ? `<div class="row" style="margin-top:10px"><button class="btn sm ghost" data-rr="${x.id}">Rechazar</button><button class="btn sm grow" data-rp="${x.id}">Marcar pagado</button></div>` : `<div class="mini" style="margin-top:6px">${x.estado === 'pagado' ? 'Pagado' : 'Rechazado'}</div>`}</div>`).join('') || '<p class="mini" style="text-align:center">No hay solicitudes.</p>'}`);
  $('#extra').onclick = intenta(async e => { const p = e.target.closest('[data-rp]'), q = e.target.closest('[data-rr]'); if (!p && !q) return;
    await api('/api/admin/retiros/' + (p || q).dataset[p ? 'rp' : 'rr'], { estado: p ? 'pagado' : 'rechazado' }); toast(p ? 'Marcado como pagado' : 'Rechazado; los diamantes vuelven a la persona'); retirosAdm(); });
});
const cuentasAdm = intenta(async () => {
  const r = await api('/api/admin/cuentas'), todas = [r.principal, ...r.cuentas].filter(Boolean);
  extra(`${backBar('Cuentas que administro')}<p class="mini" style="margin:0 0 12px">Cuentas de marca que usted maneja desde su cuenta principal, sin otra contraseña.</p>
    ${todas.map(c => `<div class="card row">${av(c, 's')}<div class="grow"><b>${esc(c.nombre)}</b><div class="mini">@${esc(c.u)}${c.id === r.principal?.id ? ' · principal' : ''}</div></div>${c.id === YO.id ? '<span class="mini">En uso</span>' : `<button class="btn ghost" data-usar="${esc(c.id)}">Usar</button>`}</div>`).join('')}
    ${YO.super ? `<h3 style="margin-top:22px">Crear cuenta</h3><input id="caNom" placeholder="Nombre (ej. Firmes por la Patria)" maxlength="50"><input id="caU" placeholder="Usuario (ej. firmesporlapatria)" maxlength="24" style="margin-top:8px"><textarea id="caBio" placeholder="Descripción corta" maxlength="80" style="margin-top:8px"></textarea><button class="btn" id="caOk" style="width:100%;margin-top:10px">Crear cuenta</button>` : ''}`);
  $('#extra').onclick = intenta(async e => {
    const b = e.target.closest('[data-usar]');
    if (b) {
      if (b.dataset.usar === r.principal?.id) { const p = lee('zk_tok_padre'); if (p) { TOK = p; guarda('zk_tok', TOK); guarda('zk_tok_padre', null); location.reload(); } else { toast('Entre de nuevo con su cuenta principal.'); } return; }
      const t = await api('/api/admin/cuentas/' + b.dataset.usar + '/entrar', {}); if (YO.super) guarda('zk_tok_padre', TOK); TOK = t.token; guarda('zk_tok', TOK); location.reload(); return; }
    if (e.target.closest('#caOk')) { await api('/api/admin/cuentas', { nombre: $('#caNom').value, u: $('#caU').value, bio: $('#caBio').value }); toast('Cuenta creada'); cuentasAdm(); }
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


/* ---------- Vincular con código QR (como WhatsApp Web) ---------- */
let qrT = null;
function qrParar() { clearTimeout(qrT); qrT = null; }
async function qrIniciar() {
  qrParar(); const caja = $('#qrCaja'); caja.innerHTML = '<div class="qr-carga"></div>'; $('#qrEstado').textContent = 'El código se renueva solo cada 2 minutos.';
  let q; try { q = await api('/api/qr/nuevo', {}); } catch (e) { $('#qrEstado').textContent = e.message; return; }
  const enlace = location.origin + '/?vincular=' + q.id, g = qrcode(0, 'M'); g.addData(enlace); g.make();
  caja.innerHTML = g.createSvgTag({ cellSize: 6, margin: 2, scalable: true }) + '<img class="qr-logo" src="icono-192.png" alt="">';
  const fin = Date.now() + 115e3;
  const mirar = async () => {
    if (!$('#entrada').classList.contains('on') || $('#fQr').style.display === 'none') return qrParar();
    if (Date.now() > fin) return qrIniciar();
    try { const r = await api('/api/qr/' + q.id + '/estado', { secreto: q.secreto });
      if (r.estado === 'aprobado') { qrParar(); entrarListo({ token: r.token, yo: r.yo }); return; }
      if (r.estado === 'vencido') return qrIniciar(); } catch (e) {}
    qrT = setTimeout(mirar, 2000);
  };
  qrT = setTimeout(mirar, 2000);
}
async function confirmarVinculo(id) {
  try { const r = await api('/api/qr/' + id);
    abrir(`<h3>Vincular dispositivo</h3><p style="text-align:center">¿Abrir la cuenta <b>@${esc(r.cuenta ? r.cuenta.u : YO.u)}</b> en <b>${esc(r.disp)}</b>?</p><p class="mini" style="text-align:center">Código pedido ${hace(r.creado)}. Si usted no lo pidió en este momento, toque «No».</p><p class="mini" style="text-align:center">Hágalo solo si usted está frente a ese computador. Puede cerrarlo cuando quiera en Dispositivos vinculados.</p><button class="btn" id="vinSi" style="width:100%;margin-top:12px">Vincular</button><button class="btn ghost" id="vinNo" style="width:100%;margin-top:8px">Cancelar</button>`);
    $('#vinNo').onclick = cerrar;
    $('#vinSi').onclick = intenta(async () => { await api('/api/qr/' + id + '/aprobar', {}); cerrar(); toast('Listo: ' + r.disp + ' quedó vinculado'); });
  } catch (e) { toast(e.message); }
}
const dispositivos = intenta(async () => {
  const r = await api('/api/dispositivos');
  extra(`${backBar('Dispositivos vinculados')}
    <button class="btn" id="dEsc" style="width:100%;margin-bottom:8px">Escanear código QR</button>
    <p class="mini" style="margin:0 0 16px">En el computador abra <b>yeetzo.com</b>, toque «Código QR» y escanéelo desde aquí o con la cámara del celular.</p>
    ${r.dispositivos.map(d => `<div class="card row"><div class="grow"><b>${esc(d.disp)}</b><div class="mini">${d.este ? 'Este dispositivo' : 'Desde ' + fecha(d.creada)}</div></div>${d.este ? '' : `<button class="btn ghost" data-dcer="${esc(d.id)}">Cerrar</button>`}</div>`).join('')}
    ${r.dispositivos.length > 1 ? '<button class="btn ghost" data-dcer="todos" style="width:100%;margin-top:12px">Cerrar sesión en todos los demás</button>' : ''}`);
  $('#extra').onclick = intenta(async e => {
    const c = e.target.closest('[data-dcer]'); if (c) { await api('/api/dispositivos/' + c.dataset.dcer + '/cerrar', {}); toast('Sesión cerrada'); dispositivos(); return; }
    if (e.target.closest('#dEsc')) escanearQr();
  });
});
async function escanearQr() {
  if (!('BarcodeDetector' in window)) { toast('Use la cámara del celular para escanear el código'); return; }
  let st; try { st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch (e) { toast('Permita la cámara para escanear'); return; }
  abrir('<h3>Escanear código</h3><video id="escV" playsinline muted style="width:100%;border-radius:16px;background:#000"></video><p class="mini" style="text-align:center">Apunte al código QR que muestra el computador.</p>');
  const v = $('#escV'); v.srcObject = st; await v.play().catch(() => {});
  const det = new BarcodeDetector({ formats: ['qr_code'] }); let vivo = true;
  const parar = () => { vivo = false; st.getTracks().forEach(t => t.stop()); };
  const obs = new MutationObserver(() => { if (!$('#escV')) { parar(); obs.disconnect(); } }); obs.observe(document.body, { childList: true, subtree: true });
  const ciclo = async () => { if (!vivo) return; try { const c = await det.detect(v); const m = c[0] && /[?&]vincular=([\w-]+)/.exec(c[0].rawValue); if (m) { parar(); cerrar(); return confirmarVinculo(m[1]); } } catch (e) {} setTimeout(ciclo, 300); };
  ciclo();
}
/* ---------- Arranque: despierta el servidor y abre ---------- */
(async () => {
  const msgs = ['Preparando su universo…', 'Encendiendo los reflectores…', 'Casi listo…'];
  let i = 0; const tm = setInterval(() => { $('#esperaTxt').textContent = msgs[++i % msgs.length]; }, 4000);
  let vivo = false;
  for (let n = 0; n < 25 && !vivo; n++) { try { const r = await fetch(API + '/health', { signal: AbortSignal.timeout(4000) }); vivo = r.ok; } catch (e) {} if (!vivo) await new Promise(r => setTimeout(r, 1500)); }
  if (!vivo) { clearInterval(tm); $('#esperaTxt').innerHTML = 'Yeetzo está terminando de encenderse.<br>Intente de nuevo en unos minutos.<br><br><button class="btn" onclick="location.reload()">Intentar de nuevo</button>'; return; }
  clearInterval(tm);
  if (TOK) { try { const r = await api('/api/yo'); YO = r.yo; COINS = r.coins; } catch (e) {} }
  $('#espera').classList.add('no');
  const h = location.hash;
  if (!YO) { if (/^#[vu]=/.test(h)) guarda('zk_ir', h); pedirEntrada(); }
  else if (/^#v=/.test(h)) { await renderFeed(); verVideo(h.slice(3)); }
  else if (/^#u=/.test(h)) { await renderFeed(); verPerfil(decodeURIComponent(h.slice(3))); }
  else await renderFeed();
  marcarLive();
  const vin = new URLSearchParams(location.search).get('vincular') || lee('zk_vin');
  if (vin) { history.replaceState(null, '', location.pathname); if (YO) { guarda('zk_vin', null); confirmarVinculo(vin); } else { guarda('zk_vin', vin); pedirEntrada(); } }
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
