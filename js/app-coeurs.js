/* ============================================================
   app-coeurs.js — jauge d'humeur à deux autour de la patate de l'Accueil
   Gauche = carte de gauche (girl), droite = l'autre (boy). Un cœur = +10 % de SA moitié ; vide en 12 h éveillées (gelée 22 h - 8 h).
   Les deux moitiés pleines : cœur doré et bonus d'1 h au maximum ; à la fin il se brise et chacun repart de 90 %.
   Serveur : table patate_coeurs + fonction patate_coeurs_envoi (coeurs-1-jauge-a-deux.sql). Sans elle : jauge locale seulement.
   Humeur de la patate et fête : app-mascotte.js (window.yamCoeurs). Conception : maquette validée le 22 déc 2026.
   ============================================================ */
(function () {
  'use strict';
  var C = 100, R = 92, D0 = 26, K = .45, RETRAIT = 8, DEBUT = 50;   /* DEBUT : le morceau de cœur est invisible à 5/10, visible dès 6/10 */
  var PALIERS = [10, 50, 100, 200, 500], ROLES = ['girl', 'boy'];
  var HEURE = 3600000, VIDE = 12 * HEURE, BONUS = HEURE, APRES = 90, REVEIL = 25, REUNIS = 91, ALERTE = 10 * 60000, TOUS = 20000;
  /* REUNIS : 10 cœurs chacun suffisent même si l'autre a rempli sa moitié depuis un moment (elle baisse sans cesse, jamais 100 pile à deux) ; 9 cœurs ne suffisent pas */
  var $ = function (i) { return document.getElementById(i); };

  /* ---------- état : niveaux n[] au moment t, fin du bonus, cœurs du jour ---------- */
  var E = null, decal = 0, cle = '', attente = 0, envoi = false, minuteur = null, absent = false, dernierLu = 0, essaiApres = 0;
  function maintenant() { return Date.now() + decal; }
  function cid() { var u = (typeof yamGetUser === 'function') ? yamGetUser() : null; return u ? u.couple_id : null; }
  function role() { var u = (typeof yamGetUser === 'function') ? yamGetUser() : null; return u ? ROLES.indexOf(u.role) : -1; }
  function jour(t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function baisse(v, a, b) {   /* niveau v à l'instant a -> à l'instant b. Jour (8 h - 22 h) : de 100 à 0 en 12 h ; nuit : descend doucement jusqu'à REVEIL à 8 h, jamais plus bas. Même calcul que patate_baisse (serveur) et app-cuisine.js */
    if (b - a > 10 * 86400000) return 0;
    while (a < b) {
      var d = new Date(a), h = d.getHours(), jr = h >= 8 && h < 22, f = new Date(a); if (h >= 22) f.setDate(f.getDate() + 1); f.setHours(jr ? 22 : 8, 0, 0, 0);
      var s = Math.min(b, f.getTime());
      if (jr) v = Math.max(0, v - (s - a) / VIDE * 100); else if (v > REVEIL) v += (REVEIL - v) * (s - a) / (f.getTime() - a);
      a = s;
    }
    return Math.max(0, v);
  }
  function charge() {   /* copie locale, rangée par couple */
    var c = cid(); if (!c || cle === 'yam_coeurs_' + c) return !!c;
    cle = 'yam_coeurs_' + c; E = null; attente = 0; dernierLu = 0;
    try { E = JSON.parse(localStorage.getItem(cle) || 'null'); } catch (e) {}
    if (!E || !E.n || !E.nb) E = null;
    return true;
  }
  function garde() { try { if (cle && E) localStorage.setItem(cle, JSON.stringify(E)); } catch (e) {} }
  function calc() {   /* état à l'instant présent */
    var t = maintenant();
    if (!E) return { n: [50, 50], fin: 0, nb: [0, 0] };
    var nb = E.j === jour(t) ? E.nb : [0, 0];
    if (E.fin && E.fin > t) return { n: [100, 100], fin: E.fin, nb: nb };
    var n = E.fin ? [APRES, APRES] : E.n, de = E.fin || E.t;
    return { n: n.map(function (v) { return baisse(v, de, t); }), fin: 0, nb: nb };
  }
  function pose(s) { var t = maintenant(); E = { n: s.n, fin: s.fin, nb: s.nb, t: t, j: jour(t) }; garde(); }
  function ajoute(i, n) {
    var s = calc(); s.n = s.n.slice(); s.nb = s.nb.slice();
    s.n[i] = Math.min(100, s.n[i] + 10 * n); s.nb[i] += n;
    if (!s.fin && s.n[0] >= REUNIS && s.n[1] >= REUNIS) s.fin = maintenant() + BONUS;
    pose(s);
  }

  /* ---------- serveur ---------- */
  function rpc(n) {
    return yamFetchOk(SB_URL + '/rest/v1/rpc/patate_coeurs_envoi', { method: 'POST', keepalive: true, headers: sb2Headers(), body: JSON.stringify({ p_role: ROLES[role()] || null, p_n: n }) })
      .then(function (r) { return r.json(); });
  }
  function recoit(d) {
    if (!d || typeof d.girl !== 'number') return;
    var av = E && calc().nb, i = role();
    decal = Date.parse(d.maintenant) - Date.now();
    pose({ n: [d.girl, d.boy], fin: d.bonus_fin ? Date.parse(d.bonus_fin) : 0, nb: [d.nb_girl, d.nb_boy] });
    if (attente && i >= 0) ajoute(i, attente);
    /* mon compteur du jour suit le serveur, à la hausse (autre téléphone) comme à la baisse (remise à zéro) */
    if (i >= 0 && typeof _getDailyCount === 'function' && E.nb[i] !== _getDailyCount()) {
      try { localStorage.setItem(_heartTodayKey(), E.nb[i]); } catch (e) {}
      if (window._updateSpamBar) window._updateSpamBar(E.nb[i]);
    }
    if (av && i >= 0 && E.nb[1 - i] > av[1 - i]) bat(1 - i);
    if (window.mascotteSync) window.mascotteSync();
  }
  function erreur(e) { if (/\(404\)/.test(e && e.message)) absent = true; essaiApres = Date.now() + 15000; }
  function lire(force) {
    if (!charge() || absent || envoi || attente || typeof yamFetchOk !== 'function') return;
    if (!force && Date.now() - dernierLu < 30000) return;
    dernierLu = Date.now(); var k = cle;
    rpc(0).then(function (d) { if (k === cle && !envoi && !attente) recoit(d); }, erreur);
  }
  function envoyer() {
    clearTimeout(minuteur); minuteur = null;
    if (absent) { attente = 0; return; }
    if (envoi || !attente || role() < 0) return;
    var n = Math.min(200, attente), k = cle; attente -= n; envoi = true;
    rpc(n).then(function (d) { envoi = false; if (k === cle) recoit(d); if (attente) envoyer(); },
      function (e) { envoi = false; if (k === cle) attente += n; erreur(e); });
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) envoyer(); });

  /* ---------- dessin ---------- */
  var ZIG = 'L5.5-8L-5 2L4 13L0 29Z', DG = 'M0 29C-6 24-34 9-34-12C-34-24-26-31-17-31C-9-31-3-26 0-19' + ZIG, DD = 'M0 29C6 24 34 9 34-12C34-24 26-31 17-31C9-31 3-26 0-19' + ZIG;
  var HO = 'M0 29C-6 24-34 9-34-12C-34-24-26-31-17-31C-9-31-3-26 0-19C3-26 9-31 17-31C26-31 34-24 34-12C34 9 6 24 0 29Z';
  var ET = 'M0-9.2L2.7-3.2L9.2-2.6L4.3 1.8L5.7 8.2L0 4.9L-5.7 8.2L-4.3 1.8L-9.2-2.6L-2.7-3.2Z';
  var LONG = R * (180 - D0) * Math.PI / 180, T = null, halo = null;
  var vu = null, vit = [0, 0], cible = [0, 0], raf = 0, plein = false, union = 0, brise = 0, derniere = 0, passage = 0, dessinees = '';
  function pt(i, a, r) { a = a * Math.PI / 180; return [C + (i ? 1 : -1) * r * Math.sin(a), C + r * Math.cos(a)]; }   /* angle depuis le bas */
  function trait(i, p, w, op) { var a = pt(i, D0, R); return '<path class="ar-' + p + i + '" pathLength="100" d="M' + a[0].toFixed(2) + ' ' + a[1].toFixed(2) + 'A' + R + ' ' + R + ' 0 0 ' + (i ? 0 : 1) + ' ' + C + ' ' + (C - R) + '" fill="none" stroke="#fff" stroke-width="' + w + '" stroke-opacity="' + op + '" stroke-linecap="round" stroke-dasharray="0 300" style="display:none"/>'; }
  function ombre(d, w) { return '<path d="' + d + '" transform="translate(0 4)" fill="#961e50" fill-opacity=".28" stroke="#961e50" stroke-opacity=".28" stroke-width="' + w + '" stroke-linejoin="round"/>'; }
  var LUISANT = '<path d="M-26-12C-26-19-22-23.5-16-24" fill="none" stroke="#fff" stroke-opacity=".95" stroke-width="5" stroke-linecap="round"/>';
  function moitieOr(i) { var d = i ? DD : DG; return '<g id="arM' + i + '" opacity="0">' + ombre(d, 5) + '<path d="' + d + '" fill="url(#arOg)" stroke="#fff" stroke-width="3.6" stroke-linejoin="round"/>' + (i ? '' : LUISANT) + '</g>'; }
  function demi(i) {
    var d = i ? DD : DG;
    return '<g id="arD' + i + '" style="display:none"><g id="arS' + i + '"><path d="' + d + '" fill="#fff" fill-opacity=".5" stroke="#fff" stroke-opacity=".5" stroke-width="7" stroke-linejoin="round" style="filter:blur(3px)"/>' +
      '<path d="' + d + '" fill="url(#arDg)" stroke="#f3a3ba" stroke-width="2.8" stroke-linejoin="round"/></g></g>';
  }
  function construit() {
    halo = document.querySelector('.gh-halo'); if (!halo) return false;
    if (T) return true;
    var a0 = pt(0, D0, R), a1 = pt(1, D0, R), rayons = '';
    for (var r = 0; r < 12; r++) rayons += '<path d="M-4-44L0-92L4-44Z" transform="rotate(' + r * 30 + ')"/>';
    halo.insertAdjacentHTML('afterbegin', '<svg id="arArc" class="gh-arc" viewBox="0 0 200 200" aria-hidden="true"><path d="M' + a0 + 'A' + R + ' ' + R + ' 0 1 1 ' + a1 + '" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="8" stroke-linecap="round" style="filter:blur(1.2px)"/>' +
      '<g style="filter:blur(3.3px)">' + trait(0, 'o', 12.5, .45) + trait(1, 'o', 12.5, .45) + '</g>' + trait(0, 'f', 7.5, 1) + trait(1, 'f', 7.5, 1) + '</svg>');
    halo.insertAdjacentHTML('beforeend', '<svg id="arDevant" class="gh-arc" viewBox="0 0 200 200" aria-hidden="true"><defs>' +
      '<linearGradient id="arDg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff7f9"/><stop offset="1" stop-color="#ffd9e4"/></linearGradient>' +
      '<linearGradient id="arOg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffec85"/><stop offset=".5" stop-color="#ffcb2e"/><stop offset="1" stop-color="#f79f12"/></linearGradient>' +
      '<radialGradient id="arHalo"><stop offset="0" stop-color="#ffe27a" stop-opacity=".95"/><stop offset=".5" stop-color="#ffd95e" stop-opacity=".45"/><stop offset="1" stop-color="#ffd95e" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="arEg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe56a"/><stop offset="1" stop-color="#ffb400"/></linearGradient><clipPath id="arClip"><path d="' + HO + '"/></clipPath></defs>' +
      demi(0) + demi(1) + '<g transform="translate(100 ' + (C - R) + ') scale(' + K + ') translate(0 1)"><g id="arRay" fill="#ffe58a" opacity="0">' + rayons + '</g><circle id="arOnde" r="40" fill="none" stroke="#fff3c4" stroke-width="7" opacity="0"/>' +
      '<g id="arOr"><g class="ar-bat"><circle class="ar-lueur" r="64" fill="url(#arHalo)"/><g id="arEntier">' + ombre(HO, 7) + '<path class="ar-dore" d="' + HO + '" fill="url(#arOg)" stroke="#fff" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/>' +
      '<g clip-path="url(#arClip)"><path class="ar-reflet" d="M-9-40H7L-5 40H-21Z" fill="#fff" fill-opacity=".75"/></g>' + LUISANT + '</g>' + moitieOr(0) + moitieOr(1) + '</g></g>' +
      '<circle id="arFlash" r="46" fill="#fff" opacity="0" style="filter:blur(5px)"/></g><g id="arE"></g></svg>');
    T = {}; ['o', 'f'].forEach(function (p) { [0, 1].forEach(function (i) { T[p + i] = halo.querySelector('.ar-' + p + i); }); });
    return true;
  }
  function gagnes(n) { return PALIERS.filter(function (p) { return n >= p; }).length; }
  function etoiles(nb) {   /* une étoile par palier du jour, de chaque côté */
    var g = [gagnes(nb[0]), gagnes(nb[1])], k = g.join(), av = dessinees ? dessinees.split(',') : null, h = '';
    if (k === dessinees) return;
    [0, 1].forEach(function (i) { for (var n = 0; n < g[i]; n++) { var q = pt(i, 31 + n * 8, R + 15);
      h += '<g transform="translate(' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ') rotate(' + ((i ? 1 : -1) * (-14 + n * 4)) + ') scale(.7)"><g id="arE' + i + n + '"><path d="' + ET + '" transform="translate(0 2)" fill="#961e50" fill-opacity=".35" stroke="#961e50" stroke-opacity=".35" stroke-width="5" stroke-linejoin="round"/><path d="' + ET + '" fill="url(#arEg)" stroke="#fff" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/></g></g>'; } });
    $('arE').innerHTML = h; dessinees = k;
    if (av) [0, 1].forEach(function (i) { if (g[i] > +av[i]) an('arE' + i + (g[i] - 1), [{ transform: 'scale(0)' }, { transform: 'scale(1.8)', offset: .55 }, { transform: 'none' }], 600); });
  }
  function an(id, k, ms, retard, courbe) { var e = $(id); return e && e.animate ? e.animate(k, { duration: ms, delay: retard || 0, easing: courbe || 'ease-out' }) : null; }
  function bat(i) { an('arS' + i, [{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 380); }
  function peint() {   /* l'arc et son morceau de cœur avancent ensemble, le long de la courbe */
    [0, 1].forEach(function (i) {
      var v = Math.max(0, Math.min(100, vu[i])), on = v > .3, e = Math.max(0, Math.min(1, (v - DEBUT) / (100 - DEBUT)));
      ['o', 'f'].forEach(function (p) { T[p + i].style.display = on ? '' : 'none'; T[p + i].setAttribute('stroke-dasharray', Math.max(.01, v - e * RETRAIT / LONG * 100).toFixed(2) + ' 300'); });
      var a = D0 + (180 - D0) * v / 100, q = pt(i, a, R), g = $('arD' + i);
      g.setAttribute('transform', 'translate(' + q[0].toFixed(2) + ' ' + q[1].toFixed(2) + ') rotate(' + ((i ? 1 : -1) * (180 - a)).toFixed(2) + ') scale(' + (K * (.6 + .4 * e)).toFixed(3) + ') translate(0 1)');
      g.style.display = e > 0 && !plein ? '' : 'none'; g.style.opacity = e.toFixed(2);
    });
  }
  function anime() {
    raf = 0; if (!vu) return; var reste = false;
    [0, 1].forEach(function (i) { vit[i] = (vit[i] + (cible[i] - vu[i]) * .09) * .72; vu[i] += vit[i]; if (Math.abs(cible[i] - vu[i]) > .05 || Math.abs(vit[i]) > .05) reste = true; else { vu[i] = cible[i]; vit[i] = 0; } });
    peint();
    if (!plein && !union && calc().fin && vu[0] > 99 && vu[1] > 99) reunion();
    if (reste) raf = requestAnimationFrame(anime);
  }

  /* ---------- cœur doré ---------- */
  function dejaVue(fin) { try { return Math.abs((+localStorage.getItem('yam_coeur_reuni') || 0) - fin) < 15 * 60000; } catch (e) { return false; } }   /* mon heure et celle du serveur diffèrent un peu */
  function dore(on) { plein = on; $('arOr').classList.toggle('on', on); }
  function reunion() {   /* les morceaux s'écartent, se claquent, éclair, le cœur doré jaillit */
    try { localStorage.setItem('yam_coeur_reuni', calc().fin); } catch (e) {}
    [0, 1].forEach(function (i) { var s = i ? 1 : -1; an('arS' + i, [{ transform: 'none' }, { transform: 'translate(' + s * 13 + 'px,0) rotate(' + s * 9 + 'deg)', offset: .62, easing: 'cubic-bezier(.7,0,1,1)' }, { transform: 'none' }], 560, 0, 'ease-in-out'); });
    union = setTimeout(function () {
      union = 0; dore(true); peint();
      an('arFlash', [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.7)', opacity: 0 }], 420);
      an('arOr', [{ transform: 'scale(.7)' }, { transform: 'scale(2.1) rotate(-5deg)', offset: .3 }, { transform: 'scale(1.75) rotate(4deg)', offset: .5 }, { transform: 'scale(1.9)', offset: .66 }, { transform: 'scale(.92)', offset: .88 }, { transform: 'none' }], 1500, 0, 'ease-in-out');
      an('arOnde', [{ transform: 'scale(.6)', opacity: .95 }, { transform: 'scale(4.2)', opacity: 0 }], 1100, 60, 'cubic-bezier(.1,.6,.4,1)');
      an('arRay', [{ transform: 'scale(.5) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.7) rotate(18deg)', opacity: .85, offset: .25 }, { transform: 'scale(1.6) rotate(42deg)', opacity: .7, offset: .65 }, { transform: 'scale(.9) rotate(62deg)', opacity: 0 }], 1900, 0, 'linear');
      eclats(); if (window.mascotteReunis) window.mascotteReunis();
    }, 545);
  }
  function fissure() {   /* fin du bonus proche : il tremble, se fend, s'entrouvre, puis se recolle */
    derniere = Date.now(); var MS = 2000;
    an('arEntier', [{ opacity: 1 }, { opacity: 1, offset: .24 }, { opacity: 0, offset: .245 }, { opacity: 0, offset: .93 }, { opacity: 1, offset: .935 }, { opacity: 1 }], MS, 0, 'linear');
    an('arOr', [0, -5, 5, -6, 6, -4, 0, 0, -3, 3, -3, 3, 0, 0, 0].map(function (d) { return { transform: 'rotate(' + d + 'deg)' }; }), MS, 0, 'linear');
    [0, 1].forEach(function (i) {
      var s = i ? 1 : -1, t = function (x, d) { return 'translate(' + s * x + 'px,0) rotate(' + s * d + 'deg)'; };
      an('arM' + i, [{ opacity: 0, transform: t(0, 0) }, { opacity: 0, transform: t(0, 0), offset: .24 }, { opacity: 1, transform: t(0, 0), offset: .245 }, { opacity: 1, transform: t(1.5, 1), offset: .4 }, { opacity: 1, transform: t(6.5, 8), offset: .58 }, { opacity: 1, transform: t(7.5, 9), offset: .78, easing: 'cubic-bezier(.7,0,1,1)' }, { opacity: 1, transform: t(0, 0), offset: .93 }, { opacity: 0, transform: t(0, 0), offset: .935 }, { opacity: 0, transform: t(0, 0) }], MS, 0, 'linear');
    });
  }
  function casse() {   /* fin du bonus : il se brise, ses moitiés tombent, les morceaux blancs reviennent */
    var MS = 1300; ['arM0', 'arM1', 'arEntier', 'arOr'].forEach(function (id) { var e = $(id); if (e.getAnimations) e.getAnimations().forEach(function (a) { if (!a.animationName) a.cancel(); }); });
    an('arEntier', [{ opacity: 1 }, { opacity: 1, offset: .25 }, { opacity: 0, offset: .255 }, { opacity: 0 }], MS, 0, 'linear');
    an('arOr', [0, -7, 7, -8, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].map(function (d) { return { transform: 'rotate(' + d + 'deg)' }; }), MS, 0, 'linear');
    [0, 1].forEach(function (i) { var s = i ? 1 : -1;
      an('arM' + i, [{ opacity: 0, transform: 'none' }, { opacity: 0, transform: 'none', offset: .25 }, { opacity: 1, transform: 'none', offset: .255, easing: 'cubic-bezier(.1,.7,.4,1)' }, { opacity: 1, transform: 'translate(' + s * 15 + 'px,-7px) rotate(' + s * 16 + 'deg)', offset: .5, easing: 'cubic-bezier(.5,0,.9,.6)' }, { opacity: 0, transform: 'translate(' + s * 34 + 'px,34px) rotate(' + s * 48 + 'deg)' }], MS, 0, 'linear'); });
    setTimeout(miettes, MS * .26);
    brise = setTimeout(function () {
      brise = 0; dore(false); peint(); rendre(true);
      [0, 1].forEach(function (i) { an('arS' + i, [{ opacity: 0 }, { opacity: 1 }], 450); });
    }, MS - 20);
  }
  function volant(css, dedans, k, ms, courbe) {
    var e = document.createElement('div'); e.style.cssText = 'position:fixed;z-index:70;pointer-events:none;' + css; e.innerHTML = dedans;
    if (!e.animate) return;
    document.body.appendChild(e); e.animate(k, { duration: ms, easing: courbe }).onfinish = function () { e.remove(); };
  }
  function sommet() { var h = halo.getBoundingClientRect(), z = h.width / 200; return [h.left + h.width / 2, h.top + (C - R) * z]; }
  function eclats() {   /* petites étoiles et petits cœurs dorés, une seule fois */
    var o = sommet(), n;
    for (n = 0; n < 16; n++) {
      var a = n / 16 * 6.283 + Math.random() * .3, d = 62 + Math.random() * 58, t = 9 + Math.random() * 8;
      volant('left:' + (o[0] - t / 2) + 'px;top:' + (o[1] - t / 2) + 'px;width:' + t + 'px;height:' + t + 'px',
        '<svg viewBox="-40 -40 80 80" style="display:block;width:100%;height:100%;overflow:visible"><path d="' + (n % 2 ? HO : ET) + '"' + (n % 2 ? '' : ' transform="scale(3.8)"') + ' fill="#ffcf3a" stroke="#fff" stroke-width="' + (n % 2 ? 10 : 2.6) + '" stroke-linejoin="round" paint-order="stroke"/></svg>',
        [{ transform: 'scale(.2)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d * .85 + 'px,' + Math.sin(a) * d * .8 + 'px) scale(1.1) rotate(60deg)', opacity: 1, offset: .5 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + (Math.sin(a) * d + 26) + 'px) scale(.5) rotate(110deg)', opacity: 0 }],
        1100 + Math.random() * 500, 'cubic-bezier(.12,.7,.4,1)');
    }
  }
  function miettes() {   /* quelques éclats dorés qui tombent */
    var o = sommet(), n;
    for (n = 0; n < 9; n++) {
      var t = 3 + Math.random() * 4, dx = (Math.random() - .5) * 76, dy = 30 + Math.random() * 38;
      volant('left:' + o[0] + 'px;top:' + (o[1] - 8 + Math.random() * 16) + 'px;width:' + t + 'px;height:' + t + 'px;background:#ffd24a;clip-path:polygon(50% 0,100% 70%,20% 100%)', '',
        [{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx * .6 + 'px,-12px) rotate(120deg)', opacity: 1, offset: .3 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(320deg)', opacity: 0 }], 850 + Math.random() * 400, 'ease-in');
    }
  }

  /* ---------- appelée chaque seconde (et à chaque changement) quand l'Accueil est visible ---------- */
  function rendre(suite) {
    if (!construit()) return;
    charge(); var s = calc(), i = role(), t = Date.now(), nb = s.nb.slice(), arrive = !vu || (!suite && t - passage > 3000);
    passage = t;
    if (i >= 0 && typeof _getDailyCount === 'function') nb[i] = Math.max(nb[i], _getDailyCount());
    cible = s.n;
    if (arrive) {   /* on (re)vient sur l'Accueil : tout est en place, sauf la réunion pas encore vue, qui se joue */
      clearTimeout(union); clearTimeout(brise); union = brise = 0; vit = [0, 0]; dessinees = '';
      dore(!!s.fin && dejaVue(s.fin)); vu = s.fin && !plein ? [APRES, APRES] : s.n.slice(); peint();
    }
    etoiles(nb);
    if (plein && !brise) { if (!s.fin) casse(); else if (s.fin - maintenant() <= ALERTE && t - derniere >= TOUS) fissure(); }
    if (!raf && (Math.abs(cible[0] - vu[0]) > .05 || Math.abs(cible[1] - vu[1]) > .05 || (s.fin && !plein && !union))) raf = requestAnimationFrame(anime);
    if (attente && !envoi && !minuteur && t > essaiApres) envoyer();
  }

  window.yamCoeurs = {
    niveau: function () { charge(); var n = calc().n; return (n[0] + n[1]) / 2; },   /* humeur = moyenne des deux moitiés */
    toucher: function () {
      var i = role(); if (i < 0 || !charge()) return;
      ajoute(i, 1); var ap = calc();
      if (ap.n[i] >= 99.5 && (!ap.fin || (plein && !union)) && window.mascotteBravo) window.mascotteBravo();   /* ma moitié est pleine : saut puis applaudissements, à chaque cœur ; les deux se réunissent : la fête d'abord */
      if (!absent) attente++; if (T) bat(i);
      clearTimeout(minuteur); minuteur = setTimeout(envoyer, 1200);
    },
    rendre: rendre, lire: lire
  };
})();
