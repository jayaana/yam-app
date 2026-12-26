/* Menu Tenue de la Maison (26 déc) : rayons à gauche, habits en photos au centre, couleurs à droite ; la patate se tourne au doigt, loupe, animations.
   Appelé par js/app-mascotte.js (window.yamTenue). Habits : window.yamP3dCatalogue (js/app-patate3d.js). Photos : assets/tenue/<habit>_<rang de la couleur>.webp,
   gardées pour de bon sur l'appareil (service-worker.js) : photo modifiée = nouveau nom. Styles : css/mascotte.css (.dr-…). */
(function () {
'use strict';
var api = null;
window.yamTenue = {
  ouvrir: function () { if (!api) { if (!window.yamP3dCatalogue || !window.yamP3d || !document.getElementById('mzPage')) return; api = monter(); } api.ouvrir(); },
  fermer: function () { if (api) api.fermer(); }, ouvert: function () { return !!api && api.ouvert(); }, actualiser: function () { if (api) api.actualiser(); }, photo: photo, essai: function () { return api && api.essai; } };
function photo(k, c) { var K = window.yamP3dCatalogue, l = K.ORDRE.filter(function (x) { return (K.CAT[k].pal || {})[x]; }); return '<img alt="" draggable="false" src="assets/tenue/' + k + '_' + Math.max(0, l.indexOf(c)) + (k === 'bon' || k === 'cas' && c === 'sauge' ? 'b' : '') /* photo refaite = nouveau nom (cache durable) */ + '.webp"' + (/^(hau|pol|sho|jea|noe)$/.test(k) ? ' class="cadre"' : '') + '>'; }
function monter() {
var W = window, D = document, K = W.yamP3dCatalogue, pg = D.getElementById('mzPage'), sc = pg.querySelector('.mz-scene'), st = D.getElementById('mzStage');
function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
var ENDROIT = '<path d="M5 14.5C5 9.700 8 6.500 12 6.500s7 3.200 7 8"/><path d="M3.500 15.500c2.600-1.300 5.500-1.800 8.500-1.800s5.900.5 8.500 1.800c-1.700 1.900-4.900 2.800-8.500 2.800s-6.800-.9-8.500-2.800z"/><path d="M12 6.500V5"/>', ENVERS = '<path d="M8 17.500H4.500v-2.300c0-5 3.200-8.700 7.500-8.700s7.500 3.700 7.500 8.700v2.300H16v-1.700c0-2.500-1.700-4.200-4-4.200s-4 1.700-4 4.200z"/><path d="M8 16h8"/><path d="M12 6.500V5"/>',
    INF = '<path d="M12 12c-2-2.700-3.600-4-5.400-4a4 4 0 0 0 0 8c1.800 0 3.400-1.300 5.400-4zm0 0c2 2.700 3.600 4 5.400 4a4 4 0 0 0 0-8c-1.800 0-3.400 1.300-5.400 4z"/>', NOTE = '<path d="M9 18V5.500l10-2V16"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>';
/* rayons : [nom, familles du catalogue] ; collections : filtre d'un rayon bien rempli */
var RAY = [['Chapeaux', ['chapeau']], ['Hauts', ['hauts']], ['Bas', ['bas']], ['Chaussures', ['chaussures']], ['Gants', ['gants']], ['Combis', ['combi']], ['Bébé', ['doudou', 'tetine', 'bavoir']], ['Accessoires', ['casque', 'lunettes', 'poignet']]];
var COL = { pol: 'Jean', jea: 'Jean', bsk: 'Jean', cas: 'Animaux', our: 'Animaux', dou: 'Animaux', del: 'Animaux', noe: 'Noël', bno: 'Noël', gno: 'Noël', cno: 'Noël' };
var su = '';   /* dernière tenue écrite ou lue ici : autre chose reçu = venu de l'autre téléphone */
var ray = 0, col = 'Tout', hist = [], sel = null;
function coul(k) { return K.ORDRE.filter(function (c) { return (K.CAT[k].pal || {})[c]; }); }
var img = photo;
function clos(k) { return !!(K.permis && !K.permis(k)); }
function objs(r) { return Object.keys(K.CAT).filter(function (k) { return r[1].indexOf(K.CAT[k].fam) >= 0; }); }
function rayons() { return RAY; }
function liste(r) {   /* habits d'un rayon : { k, c, nom, col } */
  var t = K.lire(), l = objs(r).map(function (k) { return { k: k, c: t[k] || t[k + 'C'] || K.CAT[k].def, nom: K.CAT[k].nom, col: COL[k] || 'Basiques' }; });
  return l;
}
var f = D.createElement('div'); f.className = 'dr-f dr'; f.innerHTML = '<div class="dr-rail"></div><div class="dr-m"><div class="dr-t"></div><div class="dr-g"></div></div><div class="dr-v"><button class="dr-fl" data-fl="-1" aria-label="Monter">' + svg('<path d="M6 15l6-6 6 6"/>') + '</button><div class="dr-c"></div><button class="dr-fl" data-fl="1" aria-label="Descendre">' + svg('<path d="M6 9l6 6 6-6"/>') + '</button></div>'; pg.appendChild(f);
var hg = D.createElement('div'), hd = D.createElement('div'); hg.className = 'dr-h dr g'; hd.className = 'dr-h dr d';
hg.innerHTML = '<button data-a="fin" aria-label="Terminer">' + svg('<path d="M15 5l-7 7 7 7"/>') + '</button>';
hd.innerHTML = '<button data-a="annuler" aria-label="Annuler">' + svg('<path d="M8.500 5L4.500 9l4 4"/><path d="M4.500 9H14a5 5 0 0 1 0 10h-4"/>') + '</button><button data-a="nue" aria-label="Tout enlever">' + svg('<path d="M12 9V7.700c1.300-.3 2-1.100 2-2.200a2 2 0 0 0-4 0"/><path d="M12 9l8.300 6.200c.9.700.5 2-.6 2H4.300c-1.100 0-1.500-1.300-.6-2z"/><path d="M4.500 4L20 21" stroke="var(--gu-card)" stroke-width="6"/><path d="M4.500 4L20 21" stroke="var(--gu-accent)" stroke-width="2.400"/>') + '</button>';
sc.appendChild(hg); sc.appendChild(hd); var Se = D.createElement('div'); Se.className = 'dr-sens dr'; sc.appendChild(Se);
var Bg = D.createElement('div'); Bg.className = 'dr-b dr'; Bg.innerHTML = '<button data-a="zoom" aria-label="Zoom">' + svg('<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L20.500 20.500M7.700 10.500h5.600"/><path class="plus" d="M10.500 7.700v5.600"/>') + '</button><button data-a="tour" aria-label="Tourner">' + svg('<path d="M8 15.300C5 14.600 3 13.200 3 11.500 3 9 7 7 12 7s9 2 9 4.500c0 2.300-3.400 4.200-8 4.500"/><path d="M15.500 13.200L12.700 16l2.800 2.800"/>') + '</button>'; sc.appendChild(Bg);
var Ab = D.createElement('div'); Ab.className = 'dr-an dr'; Ab.innerHTML = '<button data-a="anim"></button><svg class="dr-jg" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="22" pathLength="100"/></svg>'; sc.appendChild(Ab);
var Qu = D.createElement('div'); Qu.className = 'dr-q dr'; Qu.innerHTML = 'Tout enlever ?<div><button data-a="non" aria-label="Non">' + svg('<path d="M7 7l10 10M17 7L7 17"/>') + '</button><button data-a="oui" aria-label="Oui">' + svg('<path d="M5.500 12.500l4.300 4.300 8.700-9.300"/>') + '</button></div>'; sc.appendChild(Qu);
var Fo = D.createElement('i'); Fo.className = 'dr-fon'; sc.appendChild(Fo);
var Om = D.createElement('i'); Om.className = 'dr-omb'; sc.querySelector('.mz-facade').appendChild(Om);   /* ombre sous ses pieds, liée au décor */
var R = f.querySelector('.dr-rail'), Cc = f.querySelector('.dr-c'), Vv = f.querySelector('.dr-v'), Tt = f.querySelector('.dr-t'), G = f.querySelector('.dr-g');
function ecrire(t) { K.ecrire(t); su = JSON.stringify(K.lire()); }
function vide() { var t = K.lire(); hd.querySelector('[data-a="nue"]').disabled = !Object.keys(K.CAT).some(function (k) { return t[k]; }); }
function rail() { vide(); var t = K.lire(); R.innerHTML = rayons().map(function (r, i) { var ks = objs(r), p = ks.filter(function (k) { return t[k]; })[0], k = p || ks[0]; return '<button class="dr-r' + (i === ray ? ' on' : '') + (p ? ' porte' : '') + '" data-ray="' + i + '">' + (r[0] === 'Accessoires' ? '<img alt="" draggable="false" src="assets/tenue/accessoires.webp" style="object-fit:contain' + (p ? '' : ';filter:none;opacity:.6') + '">' : img(k, p ? t[p] : K.CAT[k].def)) + r[0] + '</button>'; }).join(''); }
var AN = { noe: { rouge: '2026' } };   /* tenue de fête : une version par année au lieu d'une couleur (nouvelle année = une variante de plus dans sa palette, nommée ici) */
/* packs à venir, par rayon : [nom, silhouette] ; cadenas, non cliquables */
var CADENAS = '<u>' + svg('<rect x="5.500" y="11" width="13" height="9" rx="2.200"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>') + '</u>';
var FUTUR = { Combis: [['Printemps', '<svg class="silh" viewBox="0 0 42 38" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M13.500 3.500c0-1.200.9-2 2-2s2 .8 2 2V10h7V3.500c0-1.200.9-2 2-2s2 .8 2 2v11.300c2.700 1.500 4.500 4.300 5 8.200l1 9.500c.2 1.900-.9 3-2.700 3h-7.300c-1.400 0-2.200-.8-2.400-2.200l-.6-3.800c-.1-.7-.9-.7-1 0l-.6 3.800c-.2 1.400-1 2.200-2.400 2.200h-7.300c-1.800 0-2.900-1.100-2.700-3l1-9.500c.5-3.900 2.300-6.700 5-8.200zM21 14.200a2.300 2.300 0 0 0-2.200 2.900 2.300 2.300 0 0 0-.6 4.200 2.300 2.300 0 0 0 2.800 2.500 2.300 2.300 0 0 0 2.800-2.500 2.300 2.300 0 0 0-.6-4.200A2.300 2.300 0 0 0 21 14.200zm0 3.600a1.600 1.600 0 1 1 0 3.200 1.600 1.600 0 0 1 0-3.200z"/></svg>']] };
var FORME = { cas: 1 };   /* la variante change aussi la forme : photos ; sinon simples pastilles */
function fleches() { var b = Vv.querySelectorAll('.dr-fl'); b[0].disabled = Cc.scrollTop < 4; b[1].disabled = Cc.scrollTop > Cc.scrollHeight - Cc.clientHeight - 4; }
Cc.addEventListener('scroll', fleches);
function couleurs() {   /* colonne de droite : variantes du vêtement porté ; rien de porté : celles du premier modèle, à toucher pour l'enfiler */
  var t = K.lire(), r = rayons()[ray], ks = objs(r); if (!sel || ks.indexOf(sel) < 0) sel = ks.filter(function (k) { return t[k]; })[0] || ks.filter(function (k) { return !clos(k); })[0] || null;
  var h = '', m = function (a, on, ic, n) { return '<button data-' + a + '" class="' + (on ? 'on' : '') + '" aria-label="' + n + '">' + svg(ic) + '</button>'; };
  if (sel === 'cas' && t.cas) h = m('sens="0', !t.casE, ENDROIT, 'À l\'endroit') + m('sens="1', t.casE, ENVERS, 'À l\'envers');
  if (sel === 'cqe' && t.cqe) h = m('mode="0', !t.cqeMus, INF, 'Toujours') + m('mode="1', t.cqeMus, NOTE, 'Avec la musique');
  Se.innerHTML = h; Se.classList.toggle('vis', !!h);
  var ph = !!FORME[sel]; Vv.classList.toggle('ph', ph); Vv.classList.toggle('peu', !!sel && coul(sel).length < 7); Vv.style.visibility = sel ? '' : 'hidden';
  Cc.innerHTML = sel ? coul(sel).map(function (c) { return '<button class="' + (ph ? 'dr-s' : 'dr-p') + (t[sel] === c ? ' on' : '') + '" data-c="' + c + '" aria-label="' + (AN[sel] ? AN[sel][c] : c) + '">' + (AN[sel] ? '<b>' + AN[sel][c] + '</b>' : ph ? img(sel, c) : '<i style="background:' + K.fond(K.CAT[sel].pal[c], c) + '"></i>') + '</button>'; }).join('') : ''; fleches();
}
function grille() {
  var t = K.lire(), l = liste(rayons()[ray]), cs = ['Tout']; l.forEach(function (o) { if (cs.indexOf(o.col) < 0) cs.push(o.col); }); if (cs.indexOf(col) < 0) col = 'Tout';
  Tt.style.display = l.length > 9 ? '' : 'none'; Tt.innerHTML = cs.map(function (c) { return '<button data-col="' + c + '" class="' + (c === col ? 'on' : '') + '">' + c + '</button>'; }).join('');
  G.innerHTML = l.filter(function (o) { return col === 'Tout' || o.col === col; }).map(function (o) { var x = clos(o.k); return '<button class="dr-o' + (t[o.k] ? ' on' : '') + (o.k === sel ? ' sel' : '') + (x ? ' ferme' : '') + (FORME[o.k] ? ' forme' : '') + '" data-k="' + o.k + '"' + (x ? ' disabled' : '') + '>' + img(o.k, o.c) + (x ? 'Niv. ' + K.niv(o.k) : o.nom) + '</button>'; }).join('') + (FUTUR[rayons()[ray][0]] || []).map(function (p) { return '<button class="dr-o futur" disabled aria-label="' + p[0] + ', bientôt">' + p[1] + CADENAS + p[0] + '</button>'; }).join('');
}
function centrer() { var i = [].indexOf.call(Cc.children, Cc.querySelector('.dr-s.on')); Cc.scrollTop = Math.max(0, (i - 2) * 52); fleches(); }
function tout() { rail(); couleurs(); grille(); centrer(); hd.querySelector('[data-a="annuler"]').disabled = !hist.length; }
function change(fn) { var t = K.lire(); hist.push(JSON.stringify(t)); if (hist.length > 30) hist.shift(); fn(t); ecrire(t); var y = G.scrollTop, x = Cc.scrollTop, s = sel; rail(); couleurs(); grille(); G.scrollTop = y; if (s === sel) Cc.scrollTop = x; else centrer(); hd.querySelector('[data-a="annuler"]').disabled = false; suivre(); }
function clic(e) {
  var b = e.target.closest('button'); if (!b) return; var a = b.dataset;
  if (a.fl) Cc.scrollBy({ top: a.fl * 208, behavior: 'smooth' });
  else if (a.ray) { ray = +a.ray; col = 'Tout'; sel = null; tout(); G.scrollTop = 0; suivre(); }
  else if (a.col) { col = a.col; grille(); G.scrollTop = 0; }
  else if (a.c) change(function (t) { K.enfiler(t, sel, a.c); });
  else if (a.sens) change(function (t) { if (a.sens === '1') t.casE = 1; else delete t.casE; });
  else if (a.mode) change(function (t) { if (a.mode === '1') t.cqeMus = 1; else delete t.cqeMus; });
  else if (a.k && K.lire()[a.k] && sel !== a.k) { sel = a.k; var g = G.scrollTop; couleurs(); centrer(); grille(); G.scrollTop = g; suivre(); }   /* déjà porté : on le choisit seulement */
  else if (a.k) change(function (t) { if (t[a.k]) K.enlever(t, a.k); else { K.enfiler(t, a.k); sel = a.k; } });
}
f.addEventListener('click', clic); Se.addEventListener('click', clic);
sc.addEventListener('click', function (e) { var b = e.target.closest('.dr-h button,.dr-b button,.dr-q button,.dr-an button'); if (!b) return; var a = b.dataset.a; Qu.classList.toggle('vis', a === 'nue' && !Qu.classList.contains('vis')); if (a === 'nue' || a === 'non') return;
  if (a === 'fin') { fermer(); if (W.yamTenueFermee) W.yamTenueFermee(); } else if (a === 'anim') animer(); else if (a === 'zoom') { suivi = !suivi; Bg.classList.toggle('zoom', suivi); suivre(); if (!suivi) viser(null); } else if (a === 'tour') { essai = 0; mettre(true); v = 5.03; go(); }   /* un quart de tour */ else if (a === 'oui') change(function (t) { Object.keys(K.CAT).forEach(function (k) { if (t[k]) K.enlever(t, k); }); }); else if (a === 'annuler' && hist.length) { ecrire(JSON.parse(hist.pop())); tout(); } });
['touchmove', 'wheel'].forEach(function (n) { f.addEventListener(n, function (e) { e.stopPropagation(); var r = e.target.closest('.dr-t'); if (n === 'wheel' && r) { r.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false }); });
/* tourner : même mécanisme que le salon ; de face et immobile, il est coupé (rendu d'origine exact) */
var vue = { libre: true, cap: 0, penche: 0, jeux: false, net: 1, mains: null }, act = false, pris = null, v = 0, tm = 0, der = 0;
function mettre(on) { if (!on && An) return; if (on !== act) { act = on; W.yamP3d.salon(on ? vue : null); } }
function pas(n) { var dt = Math.min(0.05, (n - der) / 1000); der = n;
  if (pris) { tm = requestAnimationFrame(pas); return; }
  vue.cap += v * dt; v *= Math.exp(-3.2 * dt); var c = Math.atan2(Math.sin(vue.cap), Math.cos(vue.cap));
  if (!An && Math.abs(v) < 0.5 && Math.abs(c) < 0.3) { vue.cap = c * Math.exp(-7 * dt); v = 0; if (Math.abs(vue.cap) < 0.004) { vue.cap = 0; mettre(false); tm = 0; return; } }   /* presque de face : elle s'y remet */
  else if (Math.abs(v) < 0.02) { v = 0; tm = 0; return; }
  tm = requestAnimationFrame(pas); }
function go() { if (!tm) { der = performance.now(); tm = requestAnimationFrame(pas); } }
sc.addEventListener('pointerdown', function (e) { if (!pg.classList.contains('dr') || e.target.closest('button,.dr-q')) return; Qu.classList.remove('vis'); essai = 0; pris = { x: e.clientX, t: performance.now(), x0: e.clientX, y0: e.clientY, t0: performance.now(), loin: 0 }; v = 0; sc.classList.add('pris'); try { sc.setPointerCapture(e.pointerId); } catch (x) {} });
sc.addEventListener('pointermove', function (e) { if (!pris) return; var n = performance.now(), d = (e.clientX - pris.x) * 0.0125, dt = Math.max(0.004, (n - pris.t) / 1000); if (Math.abs(e.clientX - pris.x0) > 7) pris.loin = 1; if (!d || !pris.loin) return; mettre(true); vue.cap += d; v = v * 0.6 + Math.max(-9, Math.min(9, d / dt)) * 0.4; pris.x = e.clientX; pris.t = n; });
['pointerup', 'pointercancel'].forEach(function (n) { sc.addEventListener(n, function () { if (!pris) return; var tape = n === 'pointerup' && !pris.loin && performance.now() - pris.t0 < 400 ? pris : null; if (performance.now() - pris.t > 90 || tape) v = 0; pris = null; sc.classList.remove('pris'); if (act) go(); if (tape) toucher(tape.x0, tape.y0); }); });
/* ZOOM : on touche une partie d'elle, la caméra s'en approche (cadrage de la vraie caméra : net, pas un pixel de plus) et le menu ouvre le rayon. 
   Repères u, v = place dans l'image entière de la patate, de 0 à 1 */
var ECH = 1.8, ECZ = 1.8, fac = sc.querySelector('.mz-facade'), zo = { u: 0.5, v: 0.53, z: 1 }, but = { n: '', u: 0.5, v: 0.53, z: 1 }, tz = 0, dz = 0, essai = 0, MIL = 0.53;
var ZONES = { Chapeaux: [0.43, 1.9], Accessoires: [0.46, 1.75], Hauts: [0.63, 2], Bas: [0.755, 2], Combis: [0.68, 1.75], Chaussures: [0.755, 2], Gants: [0.67, 1.65], bav: [0.64, 2], tet: [0.6, 1.75] };
function main(i) { return W.yamP3d.mainVue(i, act ? vue.cap : 0) || [i ? 0.7 : 0.3, 0.67, 0]; }
function coin() { return { u: Math.max(0, Math.min(1 - 1 / zo.z, zo.u - 0.5 / zo.z)), v: Math.max(0, Math.min(1 - 1 / zo.z, zo.v - MIL / zo.z)) }; }
function grand() { var x = Math.max(0, Math.min(1, (zo.z - 1) / 0.5)); return ECH + (ECZ - ECH) * x * x * (3 - 2 * x); }   /* taille de son image : en zoom, elle s'élargit jusqu'aux bords de l'écran (sinon ses mains seraient coupées) */
function bas(e) { return 0.15 * (st.offsetHeight || 240) * e - 23; }   /* ses pieds restent 23 px au-dessus du menu */
function cadrer() { var c = coin(), e = grand(), w0 = st.offsetWidth, h0 = st.offsetHeight, L = w0 * ECH, H = h0 * ECH, k = zo.z * e / ECH, y = sc.clientHeight, m = sc.clientWidth;
  st.style.transition = zo.z < 1.002 ? '' : 'none'; Fo.style.opacity = Math.min(1, (zo.z - 1) * 3).toFixed(2); st.style.setProperty('--dr-e', e.toFixed(4)); st.style.setProperty('--dr-b', -bas(e).toFixed(2) + 'px');
  if (zo.z < 1.002) { W.yamP3d.cadre(null); fac.style.transform = ''; return; }
  W.yamP3d.cadre(c.u, c.v, zo.z); fac.style.transform = 'translate(' + ((m - w0 * e) / 2 - c.u * k * L - (m - L) / 2 * k).toFixed(2) + 'px,' + (y + bas(e) - h0 * e - c.v * k * H - (y + bas(ECH) - H) * k).toFixed(2) + 'px) scale(' + k.toFixed(4) + ')'; }   /* décor lié à elle : même agrandissement, le sol reste sous ses pieds */
function pasZ(n) { var k = 1 - Math.exp(-8.5 * Math.min(0.05, (n - dz) / 1000)); dz = n; ['u', 'v', 'z'].forEach(function (a) { zo[a] += (but[a] - zo[a]) * k; });
  if (Math.abs(zo.z - but.z) < 0.003 && Math.abs(zo.v - but.v) < 0.001 && Math.abs(zo.u - but.u) < 0.001) { zo.u = but.u; zo.v = but.v; zo.z = but.z; cadrer(); tz = 0; return; } cadrer(); tz = requestAnimationFrame(pasZ); }
function viser(b) { if (b) b.z = 1 + (b.z - 1) * Math.max(0.88, Math.min(1, sc.clientHeight / 377));   /* scène basse : un peu moins près */ but = b || { n: '', u: 0.5, v: MIL, z: 1 }; if (!tz) { dz = performance.now(); tz = requestAnimationFrame(pasZ); } }
function zone(n, i) { if (i !== undefined) { var m = main(i); return { n: n, u: 0.5 + (m[0] - 0.5) * 0.6, v: m[1], z: 1.9 }; } var q = ZONES[n]; return q ? { n: n, u: 0.5, v: q[0], z: q[1] } : null; }
function zoneRay() { var n = rayons()[ray][0], t = K.lire(); if (n === 'Bébé') return sel === 'tet' && t.tet ? zone('tet') : (sel === 'dou' || sel === 'del') && t[sel] ? zone('dou', 0) : zone('bav'); return zone(n); }
function touche(x, y) {   /* partie touchée : [rayon, habit, cadrage] */
  var b = st.getBoundingClientRect(), c = coin(), u = c.u + (x - b.left) / b.width / zo.z, v = c.v + (y - b.top) / b.height / zo.z, t = K.lire(), d = t.dou ? 'dou' : t.del ? 'del' : '', dx = Math.abs(u - 0.5), a = main(0), m = main(1), pr = function (h, q) { return Math.hypot(u - h[0], (v - h[1]) * 1.1) < q && (h[2] > -0.05 || Math.abs(h[0] - 0.5) > 0.16); };
  if (d && pr([a[0], a[1] + 0.01, a[2]], 0.1)) return ['Bébé', d, zone('dou', 0)]; if (t.tet && (pr(m, 0.085) || Math.hypot(u - 0.5, v - 0.56) < 0.06)) return ['Bébé', 'tet', zone('tet')];
  if (pr(a, 0.05) || pr(m, 0.05)) return ['Gants', null, zone('Gants')];
  if (v < 0.2 || v > 0.89 || dx > 0.24) return null;
  if (v < 0.585) { if (t.cqe && v > 0.4 && dx > 0.13) return ['Accessoires', 'cqe', zone('Accessoires')]; return dx < 0.21 ? ['Chapeaux', null, zone('Chapeaux')] : null; }
  if (v < 0.775) { if (t.noe) return ['Combis', 'noe', zone('Combis')]; if (v < 0.7) return t.bav ? ['Bébé', 'bav', zone('bav')] : ['Hauts', null, zone('Hauts')]; return ['Bas', null, zone('Bas')]; }
  return ['Chaussures', null, zone('Chaussures')]; }
function toucher(x, y) { var q = touche(x, y); if (!q) return; rayons().forEach(function (o, i) { if (o[0] === q[0]) ray = i; }); col = 'Tout'; sel = q[1]; tout(); G.scrollTop = 0; suivre(); }   /* toucher une partie d'elle ouvre son rayon */
/* bouton loupe : allumé, la caméra suit le rayon et l'habit choisis ; doudou et tétine : on revise quand la main a bougé */
var suivi = false, tS = [];
function suivre() { tS.forEach(clearTimeout); tS = []; if (!suivi) return; var f1 = function () { var z = zoneRay(); if (z) viser(z); else viser(null); }; f1(); if (rayons()[ray][0] === 'Bébé') tS = [600, 1300, 2200].map(function (d) { return setTimeout(f1, d); }); }
/* à l'ouverture : elle se tourne un peu à gauche et à droite, pour montrer qu'on peut la faire tourner */
function montrer() { var t0 = 0; essai = 1; setTimeout(function () { if (!essai) return; mettre(true); (function f2(n) { if (!essai) return; t0 = t0 || n; var x = (n - t0) / 1500; if (x >= 1) { essai = 0; vue.cap = 0; if (!but.n) mettre(false); return; } vue.cap = 0.5 * Math.sin(x * 2 * Math.PI) * Math.sin(x * Math.PI); requestAnimationFrame(f2); })(performance.now()); }, 700); }
/* animations : un appui joue celle de l'icône, l'icône passe à la suivante */
var An = null, na = 0, ANIMS = [
  ['Marcher', '<circle cx="12.500" cy="4" r="2"/><path d="M12.300 8.500l-1.300 5.500 3.500 3 .8 4.500M11 14l-1.500 3.500L6.500 21M12.300 8.500L8.500 10.500 7.500 13.500M12.300 8.500l2.700 3.500 3 .8"/>'],
  ['Danser', '<circle cx="11" cy="4.500" r="2"/><path d="M11 8.800l1.500 5.200-3.500 3 .5 4.500M12.500 14l4 2.500-1.500 4M11 8.800L6.500 7.500 4.500 4M11 8.800l5-.8 2.500-3.500"/><path d="M20.500 10.500v4M3 11.500v3"/>'],
  ['Applaudir', '<path d="M10.500 20.500l-5-5.300c-1-1.100.5-2.600 1.600-1.600l1.600 1.500-4-5c-.9-1.200.8-2.500 1.700-1.400l3.700 4.300-3-5c-.7-1.300 1.100-2.300 1.900-1.100l4 6.200.2-2.600c.1-1.500 2.200-1.500 2.300 0l.3 5c.1 4.500-3 6.500-5.300 5z"/><path d="M14 3v2.500M18.500 4.500L17 6.500M21 8.500l-2.300 1"/>']];
function icoAnim() { var b = Ab.firstChild; b.innerHTML = svg(ANIMS[na][1]); b.setAttribute('aria-label', ANIMS[na][0]); }
/* jauge autour du bouton : avance jusqu'à la fin de l'animation, puis s'efface. jauge(null) = éteinte */
var Jg = Ab.lastChild, jgC = Jg.firstChild, tj = 0;
function jauge(x) { Jg.classList.toggle('vis', x !== null); if (x !== null) jgC.style.strokeDashoffset = (100 - 100 * Math.min(1, x)).toFixed(1); }
function jaugeB() { var t0 = performance.now(), m = ++tj, vu = 0; (function f3() { if (m !== tj) return; var x = W.yamP3d.bravoPart(); if (x === null && (vu || performance.now() - t0 > 9500)) { jauge(null); return; } if (x !== null) { vu = 1; jauge(x); } requestAnimationFrame(f3); })(); }   /* applaudir : joué par la patate elle-même, dès que ses mains sont libres */
function dou(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
function finAnim() { var a = An; An = null; if (!a) return; jauge(null); vue.cap = Math.atan2(Math.sin(vue.cap), Math.cos(vue.cap)); if (Math.abs(vue.cap) < 1e-6) vue.cap = 0; vue.mar = 0; vue.roule = 0; vue.sq = 1; vue.bouge = false; vue.danse = null; if (a.puis) { vue.cap = 0; mettre(false); a.puis(); } else if (act && !pris) go(); }
function pasA(n) { var a = An; if (!a) return; var dt = Math.min(0.05, (n - a.d) / 1000), o = 0, e; a.d = n; a.t += dt; e = dou(a.t / 0.4) * dou((a.T - a.t) / 0.5); if (a.n !== 'face') jauge(a.fin ? null : a.t / a.T);
  if (a.fin) { var g = 1 - dou((a.t - a.fin) / 0.3); vue.mar = a.v[0] * g; vue.roule = a.v[1] * g; vue.sq = 1 + (a.v[2] - 1) * g; if (vue.danse) vue.danse.w = a.v[3] * g; vue.pas += dt * 6 * g; vue.cap -= a.oF * (a.g - g); a.g = g; if (g <= 0) { var suite = a.apres; a.puis = null; finAnim(); suite(); return; } requestAnimationFrame(pasA); return; }   /* appui pendant une animation : elle s'éteint en douceur, puis la suivante part */
  if (a.n === 'face') { o = -a.c0 * dou(a.t / a.T); }
  else if (a.n === 'Marcher') { vue.mar = 0.95 * e; vue.pas += dt * 7.5; }
  else {   /* danse : la pose visée change à chaque temps (choreo), le corps la rejoint en souplesse */
    var b = a.t * DANSE.bpm / 60, p = choreo(b), k = 1 - Math.exp(-dt * 13), dz = vue.danse;
    [0, 1].forEach(function (c) { p.b[c].forEach(function (x, i) { dz.b[c][i] += (x - dz.b[c][i]) * k; }); p.j[c].forEach(function (x, i) { dz.j[c][i] += (x - dz.j[c][i]) * k; }); });
    dz.h += (p.h - dz.h) * k; a.r = (a.r || 0) + (p.r - (a.r || 0)) * k; a.q = (a.q || 0) + (p.c - (a.q || 0)) * k; dz.w = dou(a.t / 0.25) * dou((a.T - a.t) / 0.45); e = dz.w;
    vue.roule = a.r * e; vue.sq = 1 - p.s * (0.5 + 0.5 * Math.cos(2 * Math.PI * b)) * e; o = a.q * e + 2 * Math.PI * dou((b - 12.1) / 1.9);
    if (!a.v1 && b > 3.6) { a.v1 = 1; W.yamP3d.jouer('expr_joie'); }
    if (!a.v2 && b > 14) { a.v2 = 1; W.yamP3d.joie(); } }
  vue.cap += o - a.o; a.o = o; if (a.t >= a.T) { finAnim(); return; } requestAnimationFrame(pasA); }
/* choreo : bras [bras avant, bras côté, avant-bras avant, avant-bras côté, main, main], jambe [avant, côté, genou, pied] ; g = 0 ou 1, le côté du temps */
var DANSE = { bpm: 116, T: 8.3 }, BR = { haut: [0, 2.05, 0, 0.25, 0, 0], aile: [0, 1.35, 0, 0.1, 0, 0], basse: [0.1, 0.55, -0.5, 0, 0, 0], coude: [0, 0.65, 0, 1.2, 0, 0], joueH: [-1.25, 0.35, -1.2, 0, 0, 0], joueB: [-0.55, 0.3, -1.1, 0, 0, 0], plane: [0, 1, 0, -0.35, 0, 0] },
  JA = { sol: [0, 0, 0, 0], plie: [-0.25, 0.14, 0.45, -0.18], cote: [-0.12, 0.42, 0, -0.25], talon: [-0.4, 0.22, 0, -0.45], lance: [-0.75, 0.08, 0.1, 0], pointe: [0, 0, 0, 0.35] };
function choreo(b) {
  var n = Math.floor(b), g = n % 2, d = g ? 1 : -1, B = [0, 0], J = [0, 0], o = { h: 0, r: 0, c: 0, s: 0.05 };
  if (n < 4) { B[g] = BR.haut; B[1 - g] = BR.basse; J[1 - g] = JA.cote; J[g] = JA.plie; o.r = -0.1 * d; o.c = 0.22 * d; }   /* pas de côté, un bras montre le ciel */
  else if (n < 8) { var m = Math.floor(b * 2) % 2; B[m] = BR.joueH; B[1 - m] = BR.joueB; J = [JA.plie, JA.plie]; J[g] = JA.talon; o.r = 0.07 * d; o.c = -0.18 * d; o.s = 0.065; }   /* petits poings l'un après l'autre, talon devant */
  else if (n < 12) { B[g] = BR.aile; B[1 - g] = n < 10 ? BR.plane : BR.coude; J[g] = JA.lance; J[1 - g] = JA.sol; o.r = 0.13 * d; o.s = 0.05; }   /* coups de pied, bras en vague */
  else if (n < 14) { B = [BR.haut, BR.haut]; J = [JA.pointe, JA.pointe]; o.h = 0.024; o.s = 0.01; }   /* pirouette sur la pointe des pieds */
  else { B = [BR.haut, BR.haut]; J = [JA.sol, JA.sol]; o.s = 0; }   /* petit saut, bras en l'air */
  o.b = B; o.j = J; return o; }
function lance(n, T, puis) { vue.danse = n === 'Danser' ? { w: 0, b: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]], j: [[0, 0, 0, 0], [0, 0, 0, 0]], h: 0 } : null; An = { n: n, t: 0, T: T, o: 0, c0: Math.atan2(Math.sin(vue.cap), Math.cos(vue.cap)), d: performance.now(), puis: puis }; mettre(true); vue.bouge = n !== 'face'; vue.pas = 0; requestAnimationFrame(pasA); }
function animer() { var n = ANIMS[na][0]; na = (na + 1) % ANIMS.length; icoAnim(); essai = 0; tj++; jauge(null); v = 0; vue.sq = vue.sq || 1; if (An && An.n !== 'face') { if (!An.fin) { An.fin = An.t; An.g = 1; An.oF = Math.atan2(Math.sin(An.o), Math.cos(An.o)); An.v = [vue.mar || 0, vue.roule || 0, vue.sq, vue.danse ? vue.danse.w : 0]; } An.apres = function () { joue(n); }; } else { if (An) { An.puis = null; finAnim(); } joue(n); } }
function joue(n) {
  if (n === 'Marcher') lance(n, 12); else if (n === 'Danser') lance(n, DANSE.T);
  else { W.yamP3d.applaudir(); jaugeB(); } }
icoAnim();
/* taille d'elle : 1.8 au moins, plus sur un écran large (sinon ses bras seraient coupés au bord de son image pendant le zoom), moins si la place manque (tête entière, en-tête de l'appli gardé) ; pieds toujours 23 px au-dessus du menu */
function taille() { var H = sc.clientHeight, W2 = sc.clientWidth, h = st.offsetHeight || 240; if (!H || !ouvert()) return; ECH = Math.min(Math.max(1.8, W2 / (st.offsetWidth || 220)), (H - 24) / (h * 0.75)); ECZ = Math.max(ECH, W2 / (st.offsetWidth || 220));
  MIL = (h * ECZ - bas(ECZ) - 0.43 * H) / (h * ECZ); Om.style.top = (H - 45) + 'px'; Om.style.transform = 'scale(' + (ECH / 1.8).toFixed(3) + ')'; cadrer(); if (suivi) suivre(); }
W.addEventListener('resize', taille);
function ouvert() { return pg.classList.contains('dr'); }
function actualiser() { if (!ouvert()) return; var n = JSON.stringify(K.lire()); if (n !== su) { su = n; hist = []; } var y = G.scrollTop, x = Cc.scrollTop; rail(); couleurs(); grille(); G.scrollTop = y; Cc.scrollTop = x; hd.querySelector('[data-a="annuler"]').disabled = !hist.length; }   /* tenue reçue de l'autre téléphone : plus rien à annuler */
function ouvrir() { if (ouvert()) return; pg.classList.add('dr'); hist = []; su = JSON.stringify(K.lire()); taille(); W.yamP3dEdition(true); tout(); var vu = 1; try { vu = localStorage.yam_tenue_vu; localStorage.yam_tenue_vu = 1; } catch (e) {} if (!vu) montrer(); }
function fermer() { if (!ouvert()) return; pg.classList.remove('dr'); essai = 0; tj++; jauge(null); v = 0; if (An) { An.puis = null; finAnim(); } vue.cap = 0; mettre(false); but = { n: '', u: 0.5, v: MIL, z: 1 }; zo = { u: 0.5, v: MIL, z: 1 }; suivi = false; tS.forEach(clearTimeout); Bg.classList.remove('zoom'); Qu.classList.remove('vis'); cadrer(); W.yamP3dEdition(false); }
return { ouvrir: ouvrir, fermer: fermer, ouvert: ouvert, actualiser: actualiser,
  essai: { vue: vue, touche: touche, etat: function () { return { ray: rayons()[ray][0], sel: sel, anim: An && An.n, zoom: but.n, z: +zo.z.toFixed(2), ech: ECH, img: grand() }; } } };   /* essai : bancs locaux */
}
})();
