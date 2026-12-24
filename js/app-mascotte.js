/* ============================================================
   app-mascotte.js — mascotte (patate) de l'Accueil + page « Maison »
   Rendu : Accueil = patate 3D (js/app-patate3d.js) ; Maison = images (js/app-photos.js). Ce fichier décide de l'humeur
   (fête / musique avec casque / triste / repos), de la tenue et du casque (communs au couple),
   de la jauge de cœurs et de la page Maison.
   ============================================================ */
(function () {
  'use strict';
  var KEY_TENUE = 'yam_mascotte_tenue', KEY_CASQUE = 'yam_mascotte_casque';
  var TENUES = [
    { id: 'rouge', name: 'Rouge Noël', col: '#d63a3a' },
    { id: 'jaune', name: 'Jaune', col: '#f5c542' },
    { id: 'vert',  name: 'Crème', col: '#cbb691' },
    { id: 'nu',    name: 'Aucun', col: '#e8c9a0' }
  ];
  var CASQUES = [
    { id: 'blanc', name: 'Casque blanc', col: '#ffffff' },
    { id: 'noir',  name: 'Casque noir', col: '#222222' }
  ];
  /* Listes de tenues et de casques = fichier assets/mascotte/img/index.json écrit par l'outil photos (ajouter une tenue = relancer l'outil, aucun code).
     Les listes ci-dessus restent seulement le secours si le fichier est absent. */
  fetch('assets/mascotte/img/index.json').then(function (r) { return r.json(); }).then(function (I) {
    if (!I || !I.tenues || !I.casques) return;
    function maj(dst, src) { dst.length = 0; src.forEach(function (o) { dst.push({ id: o.id, name: o.nom, col: o.col }); }); }
    maj(TENUES, I.tenues); maj(CASQUES, I.casques);
    try { if (typeof sync === 'function') sync(); if (pageOpen()) renderPage(); } catch (e) {}
  }).catch(function () {});

  function get(k, def, list) {
    try { var v = localStorage.getItem(k); for (var i = 0; i < list.length; i++) if (list[i].id === v) return v; } catch (e) {}
    return def;
  }
  /* Habillage COMMUN au couple : table Supabase « mascotte » (une ligne par couple), mise à jour en direct.
     Copie locale (localStorage) = affichage immédiat et secours si la table est absente. */
  var shared = { tenue: null, casque: null };
  function ok(v, list) { for (var i = 0; i < list.length; i++) if (list[i].id === v) return v; return null; }
  function tenue() { return ok(shared.tenue, TENUES) || get(KEY_TENUE, 'rouge', TENUES); }
  function casque() { return ok(shared.casque, CASQUES) || get(KEY_CASQUE, 'blanc', CASQUES); }
  function coupleId() { var u = (typeof yamGetUser === 'function') ? yamGetUser() : null; return u ? u.couple_id : null; }
  var lastFetch = 0;
  function pull(force) {
    var cid = coupleId();
    if (!cid || typeof sb2Fetch !== 'function') return;
    /* copie locale rangée par couple : si un autre couple se connecte sur le même appareil, on oublie la tenue/casque/jauge de l'ancien */
    try {
      var lc = localStorage.getItem('yam_mascotte_couple');
      if (lc && lc !== cid) { localStorage.removeItem(KEY_TENUE); localStorage.removeItem(KEY_CASQUE); localStorage.removeItem('yam_patate3d_tenue'); if (window.yamP3dTenue) window.yamP3dTenue({}, true); shared.tenue = null; shared.casque = null; }
      if (lc !== cid) localStorage.setItem('yam_mascotte_couple', cid);
    } catch (e) {}
    if (!force && Date.now() - lastFetch < 30000) return;
    lastFetch = Date.now();
    var q = 'couple_id=eq.' + encodeURIComponent(cid) + '&select=tenue,casque';
    if (window.yamCoeurs) window.yamCoeurs.lire(force);   /* jauge à deux (js/app-coeurs.js) */
    sb2Fetch('patate', q + ',tenue3d').then(function (rows) {
      /* colonne tenue3d (patate-5-tenue3d.sql) absente : on relit sans elle */
      return Array.isArray(rows) ? rows : sb2Fetch('patate', q);
    }).then(function (rows) {
      var r = Array.isArray(rows) && rows[0];
      if (!window.yamP3dTenue) lastFetch = 0;   /* réponse arrivée avant js/app-patate3d.js : relue tout de suite après */
      else if (Array.isArray(rows)) window.yamTenueLue = true;   /* tenue du serveur connue : la demande de doudou peut s'afficher (js/app-cuisine.js) */
      if (!r) return;
      shared.tenue = r.tenue; shared.casque = r.casque;
      if ('tenue3d' in r && window.yamP3dTenue) window.yamP3dTenue(r.tenue3d);   /* patate 3D : tenue commune (casquette...) */
      /* mode photos : la tenue de l'autre/du serveur est appliquée à chaud (images repointées, patate floue le temps du chargement) */
      if (ok(r.tenue, TENUES) && home) home.tenue(r.tenue);
      try { if (ok(r.tenue, TENUES)) localStorage.setItem(KEY_TENUE, r.tenue); if (ok(r.casque, CASQUES)) localStorage.setItem(KEY_CASQUE, r.casque); } catch (e) {}
      sync(); if (pageOpen()) renderPage();
      if (window.yamDoudouMaj) window.yamDoudouMaj();
    });
  }
  function push() {
    var cid = coupleId();
    if (!cid || typeof sb2Upsert !== 'function') return;
    return sb2Upsert('patate', { couple_id: cid, tenue: tenue(), casque: casque(), updated_at: new Date().toISOString() });
  }
  /* tenue de la patate 3D (js/app-patate3d.js) : commune au couple, l'autre la reçoit en direct (canal patate) */
  window.yamTenue3dPush = function (t) {
    var cid = coupleId();
    if (!cid || typeof sb2Upsert !== 'function') return;
    sb2Upsert('patate', { couple_id: cid, tenue3d: t || {}, updated_at: new Date().toISOString() });
  };
  /* ---- JAUGE DE CŒURS : deux moitiés, une par personne (js/app-coeurs.js). Ici, seulement ses effets sur la patate :
     fête 5 s (les deux moitiés réunies) > musique (casque) > triste (< 15 %) > repos. */
  var SEUIL_TRISTE = 15, FETE_MS = 5000;
  var rappelUntil = 0, rappelNext = 0;   /* zone Rayonnante : petit « content » de 3 s de temps en temps, sans cœurs */
  var feteUntil = 0, feteTimer = null;
  function niveau() { return window.yamCoeurs ? window.yamCoeurs.niveau() : 50; }
  window.mascotteNiveau = niveau;   /* lu par la fenêtre FPS (js/app-fps.js) */
  function fete() {
    if (!homeVisible() || Date.now() < feteUntil) return;   /* fête en cours : ni coupée ni relancée par les cœurs suivants */
    feteUntil = Date.now() + FETE_MS;
    if (home) home.calme();   /* la fête prend la place d'un saut en cours */
    sync();
    if (window.yamP3d && window.yamP3d.fete) window.yamP3d.fete();   /* patate 3D : 4 sauts, les deux bras levés */
    var btn = document.getElementById('p3dCanvas'), n = 0;   /* cœurs autour de la patate 3D */
    clearInterval(feteTimer);
    feteTimer = setInterval(function () {
      /* pluie de cœurs : on réutilise les cœurs flottants du bouton (.like-heart-btn) */
      if (btn && btn.isConnected) {
        var r = btn.getBoundingClientRect(), h = document.createElement('div');
        h.className = 'like-heart-btn'; h.textContent = '🩷';
        h.style.setProperty('--dx', ((Math.random() - 0.5) * 120) + 'px');
        h.style.left = (r.left + r.width * (0.2 + Math.random() * 0.6)) + 'px';
        h.style.top = (r.top + r.height * (0.3 + Math.random() * 0.4)) + 'px';
        document.body.appendChild(h);
        setTimeout(function () { h.remove(); }, 900);
      }
      if (++n >= 14) clearInterval(feteTimer);
    }, 350);
    setTimeout(sync, FETE_MS + 50);
  }
  /* Cœur du bouton : taille et couleur selon l'humeur. 1 Triste < 15 % · 2 Calme · 3 Contente ≥ 50 % · 4 Rayonnante ≥ 85 % */
  function paintRing() {
    if (window.yamCoeurs) window.yamCoeurs.rendre();
    var b = document.getElementById('homeSpamHeart');
    if (!b) return;
    var n = niveau(), l = n < SEUIL_TRISTE ? 1 : n < 50 ? 2 : n < 85 ? 3 : 4, c = 'lv' + l;
    if (!b.classList.contains(c)) { b.classList.remove('lv1', 'lv2', 'lv3', 'lv4'); b.classList.add(c); }
  }
  /* Appelée à chaque cœur envoyé (spawnHeart, app-nous.js) */
  window.mascotteJaugeTap = function () {
    if (window.yamCoeurs) window.yamCoeurs.toucher();
    sync();
  };
  window.mascotteReunis = function () { fete(); };   /* les deux morceaux de cœur viennent de se réunir */

  window.mascotteBravo = function () {   /* cœur envoyé, ma moitié pleine (js/app-coeurs.js) ; pendant la fête, rien : elle applaudit déjà à la fin (fete, js/app-patate3d.js) */
    if (Date.now() >= feteUntil && window.yamP3d && window.yamP3d.applaudir) window.yamP3d.applaudir(true);
  };

  var rtDone = false;
  function listen() {
    var cid = coupleId();
    if (rtDone || !cid || !window._yamRT) return;
    rtDone = true;
    try {
      window._yamRT.channel('patate_' + cid)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'patate', filter: 'couple_id=eq.' + cid }, function () { pull(true); })
        .subscribe();
      /* canal à part : une table absente ne doit pas couper la tenue en direct */
      window._yamRT.channel('patate_coeurs_' + cid)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'patate_coeurs', filter: 'couple_id=eq.' + cid }, function () { if (window.yamCoeurs) window.yamCoeurs.lire(true); })
        .subscribe();
    } catch (e) { rtDone = false; }
  }
  function pageOpen() { var p = document.getElementById('mzPage'); return !!(p && p.classList.contains('active')); }
  /* L'Accueil est-il réellement visible ? (sinon aucune animation, aucun travail) */
  function homeVisible() {
    return document.documentElement.getAttribute('data-yam-tab') === 'home' && !document.documentElement.hasAttribute('data-yam-settings') && !pageOpen() && !document.hidden;
  }

  /* Musique lancée par l'utilisateur lui-même (son propre lecteur) */
  function isPlaying() {
    var n = document.getElementById('navMusique');
    return !!((n && n.classList.contains('music-playing')) || (window._yamCurrentAudio && !window._yamCurrentAudio.paused));
  }

  var showCasque = false;   /* aperçu du casque dans la Maison après avoir touché un casque */
  var home = null, stage = null;   /* moteurs d'images (js/app-photos.js) : Accueil et aperçu de la Maison */
  /* Humeur de l'Accueil : fête > musique > triste > repos */
  function moodNow() {
    if (Date.now() < feteUntil || Date.now() < rappelUntil) return 'content';
    if (isPlaying()) return 'ecoute';
    return niveau() < SEUIL_TRISTE || (window.yamHumeur && window.yamHumeur.triste()) || (window.yamDoudou && window.yamDoudou()) ? 'triste' : 'repos';   /* yamHumeur : l'autre va mal (js/app-humeur.js) ; yamDoudou : bébé réclame son doudou (js/app-cuisine.js) */
  }
  window.mascotteHumeur = moodNow;

  function sync() {
    var h = document.getElementById('homeMascot');
    var vis = homeVisible();
    if (home && !h.isConnected) { home.detruire(); home = null; }
    if (home) home.pause(!vis);
    if (!vis && !pageOpen()) return;
    var playing = isPlaying();
    if (vis) {
      var now = Date.now();
      if (niveau() < 85 || (window.yamDoudou && window.yamDoudou())) rappelNext = 0;
      else if (!rappelNext) rappelNext = now + 15000;
      else if (now >= rappelNext && !playing && now >= feteUntil) { rappelUntil = now + 3000; rappelNext = now + 20000 + Math.random() * 20000; }
    }
    if (vis) { listen(); pull(false); paintRing(); }
    if (vis && window.yamHumeur && moodNow() === 'repos') window.yamHumeur.tour();
    if (window.yamP3d) window.yamP3d.humeur(moodNow());   /* Accueil : patate 3D (js/app-patate3d.js), plus de photos */
    if (stage && pageOpen()) stage.humeur(showCasque ? 'ecoute' : 'repos');
  }
  window.mascotteSync = sync;
  window.mascotteFete = fete;

  /* Joie au clic sur le cœur : saut + chewing-gum + yeux souriants (pose repos seulement) */
  function joie() {
    if (!window.yamP3d || Date.now() < feteUntil) return;   /* pendant la fête : on laisse voir l'animation */
    var m = moodNow();
    if (m !== 'repos' && m !== 'content') return;   /* en repos ou content, pas en triste/musique */
    window.yamP3d.joie();
  }

  document.addEventListener('visibilitychange', function () { sync(); });

  /* ---- page Maison (simple : changer la tenue) ---- */
  /* Petites icônes : petites images des vrais accessoires (assets/mascotte/img/icones/, faites par photos-outil/icones.py) ; « Aucun » = cercle barré */
  var ICO = { vert: 2, rouge: 2, jaune: 2, blanc: 1, noir: 1 };
  function cards(list, cur, attr, size) {
    return list.map(function (o) {
      var ic = '';
      for (var i = 1; i <= (ICO[o.id] || 0); i++) ic += '<img class="mz-ico" src="assets/mascotte/img/icones/ico-' + o.id + '-' + i + '.webp" width="' + size + '" height="' + size + '" alt="" draggable="false">';
      return '<div class="mz-card' + (o.id === cur ? ' on' : '') + '" data-' + attr + '="' + o.id + '" role="button" tabindex="0">' +
        '<span class="mz-icos">' + (ic || '<span class="mz-none"></span>') + '</span><span class="mz-nm">' + escHtml(o.name) + '</span></div>';
    }).join('');
  }
  /* 12 déc : page Maison = EXTÉRIEUR. La patate 3D (la même que l'Accueil, js/app-patate3d.js) devant une façade simple,
     carte Tenue (une icône par emplacement porté) + « Modifier » (tiroir sous la patate), autocollants Entrer et Boutique.
     Tenue 3D par emplacements : catalogue window.yamP3dCatalogue. Les anciennes listes 2D (tenue/casque) ne sont plus affichées. */
  /* Tiroir Modifier : ONGLET > FAMILLE (cartes, si l'onglet en a plusieurs) > objets + palette. Catalogue : window.yamP3dCatalogue (js/app-patate3d.js). */
  var tiroirOng = null, tiroirFam = null, tiroirSel = null;   /* onglet ouvert, famille ouverte (null = cartes des familles), objet dont la palette est affichée */
  function catal() { return window.yamP3dCatalogue || null; }
  function couleurDe(K, k, c) { var p = K.CAT[k].pal || {}, v = p[c] || p[Object.keys(p)[0]] || '#ccc'; return v.split(',')[0]; }
  function encreDe(c) {   /* 16 déc : trait de l'icône lisible sur sa pastille : blanc ou brun foncé, celui qui contraste le plus avec la couleur */
    var m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return '#4a2a24';
    var L = [0, 2, 4].map(function (i) { var v = parseInt(m[1].substr(i, 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    L = 0.2126 * L[0] + 0.7152 * L[1] + 0.0722 * L[2];
    return 1.05 / (L + 0.05) >= (L + 0.05) / 0.084 ? '#fff' : '#4a2a24';   /* 0,084 = luminance de #4a2a24 + 0,05 */
  }
  function objsFam(K, f) { return Object.keys(K.CAT).filter(function (k) { return K.CAT[k].fam === f; }); }
  function clos(K, k) { return !!(K.permis && !K.permis(k)); }   /* stade bébé : objet grisé, cadenas, « Niv. 2 » (comme les plats de la cuisine) */
  function famClose(K, f) { var ks = objsFam(K, f); return ks.length > 0 && ks.every(function (k) { return clos(K, k); }); }
  function objsOng(K, o) { var r = []; o[3].forEach(function (f) { r = r.concat(objsFam(K, f)); }); return r; }
  function onglet(K, id) { var r = K.ONGLETS[0]; K.ONGLETS.forEach(function (o) { if (o[0] === id) r = o; }); return r; }
  function bloque(K, t, o) {   /* objet porté d'un autre onglet qui occupe les emplacements de celui-ci (combi -> Haut, Bas) */
    var a = objsOng(K, o), r = null;
    Object.keys(K.CAT).forEach(function (k) { if (t[k] && a.indexOf(k) < 0 && K.CAT[k].empl.some(function (e) { return o[2].indexOf(e) >= 0; })) r = k; });
    return r;
  }
  function svgDe(ico) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ico || '') + '</svg>'; }
  function icoSvg(K, k) { return svgDe(K.CAT[k].ico); }
  function icoFam(K, f) { var F = K.FAMILLES[f] || {}, ks = objsFam(K, f); return svgDe(F.ico || (ks[0] ? K.CAT[ks[0]].ico : '')); }
  var CADENAS = '<u class="mz-cad" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 10V8a5 5 0 0 1 10 0v2h.5A1.5 1.5 0 0 1 19 11.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5v-7A1.5 1.5 0 0 1 6.5 10zm2.2 0h5.6V8a2.8 2.8 0 0 0-5.6 0z"/></svg></u>';
  var CHECK = '<span class="mz-ok" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
  var PLUS = '<svg class="mz-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';   /* carte de famille = ouvre une liste */
  var RETOUR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  function renderPage() {   /* carte Tenue : objets portés ; emplacement principal vide = icône pâle de son vêtement (on voit ce qui manque) */
    var K = catal(), box = document.getElementById('mzTenueIcos');
    if (!box) return;
    if (!K) { box.innerHTML = ''; return; }
    var t = K.lire(), vus = {}, h = '';
    function ico(k) { if (vus[k]) return; vus[k] = 1; var c = couleurDe(K, k, t[k]); h += '<span class="mz-tp' + (K.CAT[k].empl.length > 1 ? ' l' : '') + '" style="--c:' + c + ';--i:' + encreDe(c) + '" title="' + escHtml(K.CAT[k].nom) + '">' + icoSvg(K, k) + '</span>'; }
    K.ONGLETS.forEach(function (o) {
      var portes = objsFam(K, o[3][0]).filter(function (k) { return t[k]; }), b = bloque(K, t, o);   /* 16 déc : seulement la famille principale de la zone (Tête = chapeau) : casque, lunettes, poignet ne s'affichent jamais ici */
      if (b) portes.unshift(b);   /* combi : une seule icône large, à la place du haut et du bas */
      if (portes.length) ico(portes[0]);   /* 16 déc : UNE icône par zone (Tête, Haut, Bas, Mains, Pieds) */
      var ks = objsOng(K, o);
      if (!portes.length && o[0] !== 'autre' && ks.length) h += '<span class="mz-tp vide" title="' + escHtml(o[1]) + ' : rien">' + icoSvg(K, ks[0]) + '</span>';
    });
    box.innerHTML = h;
    if (tiroirOng) renderTiroir();
  }
  function renderTiroir() {
    var K = catal(), d = document.getElementById('mzTiroir');
    if (!K || !d) return;
    var t = K.lire(), o = onglet(K, tiroirOng);
    if (bloque(K, t, o)) { o = onglet(K, 'autre'); tiroirFam = null; }   /* onglet devenu grisé : on revient sur Autre */
    tiroirOng = o[0];
    if (!o[4]) tiroirFam = o[3][0];   /* une seule famille : ses objets directement */
    var h = '<div class="mz-ti-top"><div class="mz-tabs">';
    K.ONGLETS.forEach(function (x) { var off = !!bloque(K, t, x); h += '<button type="button" class="mz-tab' + (x[0] === o[0] ? ' on' : '') + (off ? ' off' : '') + '" data-ong="' + x[0] + '"' + (off ? ' disabled' : '') + '>' + escHtml(x[1]) + '</button>'; });
    h += '</div><button type="button" class="mz-ti-x" id="mzTiroirX" aria-label="Fermer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="mz-objs">';
    var ps = null, actif = false;
    if (!tiroirFam) {   /* cartes des familles : porté = coche ; vide = grisée */
      tiroirSel = null;
      o[3].forEach(function (f) {
        var ks = objsFam(K, f), porte = ks.some(function (k) { return t[k]; });
        var fc = famClose(K, f); h += '<button type="button" class="mz-obj' + (porte ? ' on' : '') + (ks.length ? '' : ' off') + (fc ? ' ferme' : '') + '" data-fam="' + f + '"' + (ks.length ? '' : ' disabled') + '><span class="mz-tp">' + icoFam(K, f) + (fc ? CADENAS : '') + '</span><span class="mz-nm">' + escHtml((K.FAMILLES[f] || {}).nom || f) + PLUS + '</span>' + (fc ? '<span class="mz-niv">Niv. ' + Math.min.apply(null, ks.map(K.niv)) + '</span>' : '') + (porte ? CHECK : '') + '</button>';
      });
    } else {
      var ks = objsFam(K, tiroirFam), aucun = !ks.some(function (k) { return t[k]; });
      if (ks.indexOf(tiroirSel) < 0) { tiroirSel = null; ks.some(function (k) { if (t[k]) { tiroirSel = k; return true; } }); if (!tiroirSel) tiroirSel = ks.filter(function (k) { return !clos(K, k); })[0] || null; }
      if (o[4]) h += '<button type="button" class="mz-back2" data-fam="" aria-label="Retour">' + RETOUR + '</button>';
      var imp = famClose(K, tiroirFam);   /* famille verrouillée : pas de « Rien » */
      if (!imp) h += '<button type="button" class="mz-obj' + (aucun ? ' on' : '') + '" data-obj=""><span class="mz-none"></span><span class="mz-nm">Rien</span></button>';
      ks.forEach(function (k) {
        var cc = couleurDe(K, k, t[k] || t[k + 'C'] || K.CAT[k].def);
        var fe = clos(K, k);
        h += '<button type="button" class="mz-obj' + (t[k] ? ' on' : '') + (fe ? ' ferme' : '') + '" data-obj="' + k + '"' + (fe ? ' disabled' : '') + ' style="--c:' + cc + ';--i:' + encreDe(cc) + '"><span class="mz-tp">' + icoSvg(K, k) + (fe ? CADENAS : '') + '</span><span class="mz-nm">' + escHtml(K.CAT[k].nom) + '</span>' + (fe ? '<span class="mz-niv">Niv. ' + K.niv(k) + '</span>' : '') + (t[k] ? CHECK : '') + '</button>';
      });
      if (tiroirSel) { ps = K.CAT[tiroirSel].pal; actif = !!t[tiroirSel]; }
    }
    ps = ps || K.CAT[Object.keys(K.CAT)[0]].pal || {};
    h += '</div><div class="mz-pal' + (actif ? '' : ' off') + (tiroirFam ? '' : ' cache') + '">';   /* cartes des familles : pas de palette (place gardée) */   /* palette toujours là, grise si rien n'est porté : le tiroir ne change pas de taille */
    K.ORDRE.forEach(function (c) { if (ps[c]) h += '<button type="button" class="mz-sw' + (actif && t[tiroirSel] === c ? ' on' : '') + '" data-coul="' + c + '" aria-label="' + c + '"' + (actif ? '' : ' disabled') + ' style="background:' + ps[c].split(',')[0] + '"></button>'; });
    if (tiroirSel === 'cqe') {   /* 16 déc : casque porté toujours (infini) ou seulement quand la musique de l'appli joue (note) ; commun au couple (tenue.cqeMus) */
      var mu = !!t.cqeMus, dis = actif ? '' : ' disabled';
      h += '<div class="mz-mode" role="group" aria-label="Quand porter le casque">' +
        '<button type="button" class="mz-md' + (mu ? '' : ' on') + '" data-mode="0" aria-label="Toujours" title="Toujours" aria-pressed="' + !mu + '"' + dis + '>' + svgDe('<path d="M12 12c-2-2.7-3.6-4-5.4-4a4 4 0 0 0 0 8c1.8 0 3.4-1.3 5.4-4zm0 0c2 2.7 3.6 4 5.4 4a4 4 0 0 0 0-8c-1.8 0-3.4 1.3-5.4 4z"/>') + '</button>' +
        '<button type="button" class="mz-md' + (mu ? ' on' : '') + '" data-mode="1" aria-label="Avec la musique" title="Avec la musique" aria-pressed="' + mu + '"' + dis + '>' + svgDe('<path d="M9 18V5.5l10-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>') + '</button></div>';
    }
    var av = d.querySelector('.mz-objs'), x = av && d.getAttribute('data-f') === (tiroirFam || '') ? av.scrollLeft : 0;   /* même famille : la ligne garde sa place après un choix */
    d.innerHTML = h + '</div>';
    d.setAttribute('data-f', tiroirFam || ''); d.querySelector('.mz-objs').scrollLeft = x;
  }
  document.addEventListener('yam-stade', function () { if (pageOpen()) renderPage(); });   /* stade bébé / enfant connu : menu refait */
  function tiroir(ouvrir) {
    var d = document.getElementById('mzTiroir'), pg = document.getElementById('mzPage');
    if (!d) return;
    if (ouvrir) { tiroirOng = tiroirOng || 'tete'; renderTiroir(); d.hidden = false; pg.classList.add('ti'); }
    else { d.hidden = true; pg.classList.remove('ti'); tiroirOng = tiroirFam = tiroirSel = null; }
    if (window.yamP3dEdition) window.yamP3dEdition(!!ouvrir);   /* mode édition : casque « avec la musique » visible quand même */
  }
  function tiroirClic(b) {   /* objet non porté -> porté ; porté -> enlevé ; Rien -> la famille enlevée ; couleur -> l'objet porté la prend */
    var K = catal(); if (!K || b.disabled) return;
    if (b.hasAttribute('data-ong')) { tiroirOng = b.getAttribute('data-ong'); tiroirFam = tiroirSel = null; renderTiroir(); return; }
    if (b.hasAttribute('data-fam')) { tiroirFam = b.getAttribute('data-fam') || null; tiroirSel = null; renderTiroir(); return; }
    var t = K.lire();
    if (b.hasAttribute('data-obj')) {
      var k = b.getAttribute('data-obj');
      if (!k) objsFam(K, tiroirFam).forEach(function (j) { K.enlever(t, j); });
      else if (!t[k]) { K.enfiler(t, k); tiroirSel = k; }
      else { K.enlever(t, k); tiroirSel = k; }
    } else if (b.hasAttribute('data-coul') && tiroirSel && t[tiroirSel]) K.enfiler(t, tiroirSel, b.getAttribute('data-coul'));
    else if (b.hasAttribute('data-mode') && t.cqe) { if (b.getAttribute('data-mode') === '1') t.cqeMus = 1; else delete t.cqeMus; }
    else return;
    K.ecrire(t); renderPage(); renderTiroir();
  }
  /* façade (gros plan : mur, fenêtre, porte), le haut s'efface dans le fond de la page (masque CSS) ; à refaire proprement plus tard */
  var FACADE = '<svg class="mz-facade" viewBox="0 0 400 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><radialGradient id="mzHalo"><stop offset="0" stop-color="#ffd98a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>' +   /* couleurs : css/mascotte.css (.f-*), clair et nuit */
    '<rect class="f-mur" width="400" height="400"/><path class="f-joint" stroke-width="2" d="M0 40H400M0 74H400M0 108H400M0 142H400M0 176H400M0 210H400M0 244H400M0 278H400M0 312H400M0 346H400"/><ellipse class="f-halo" cx="109" cy="196" rx="120" ry="100" fill="url(#mzHalo)"/>' +
    '<rect class="f-vitre f-trait" x="66" y="150" width="86" height="84" rx="10" stroke-width="4"/><path class="f-trait" d="M109 150v84M66 192h86" stroke-width="3.5"/><path class="f-reflet" d="M78 166l14-10" stroke-width="5" stroke-linecap="round" opacity=".8"/>' +
    '<rect class="f-rebord f-trait" x="58" y="236" width="102" height="16" rx="5" stroke-width="3.5"/>' +
    '<path class="f-porte f-trait" d="M238 372V214a44 44 0 0 1 88 0v158z" stroke-width="4" stroke-linejoin="round"/><path class="f-porte2" d="M250 372V216a32 32 0 0 1 64 0v156" fill="none" stroke-width="3"/>' +
    '<path class="f-trait" d="M282 214c-3-4.4-10-2.8-8.6 2.2.9 3.2 8.6 7.8 8.6 7.8s7.7-4.6 8.6-7.8c1.4-5-5.6-6.6-8.6-2.2z" fill="#ff86a8" stroke-width="2.5" stroke-linejoin="round"/><circle class="f-trait" cx="308" cy="300" r="5" fill="#ffd84a" stroke-width="2.5"/>' +
    '<rect class="f-sol" x="0" y="370" width="400" height="30"/><rect class="f-rebord f-trait" x="226" y="366" width="112" height="12" rx="4" stroke-width="3"/></svg>';
  var SOON = '<span class="gu-badge-wip" aria-hidden="true">🚧</span>';
  /* 24 déc (demande utilisateur) : fantôme = l'ancienne version du salon et de la cuisine, pour comparer. Copies figées, chargées au premier toucher.
     À supprimer plus tard : ce bouton, js/ancienne-maison.js, js/ancienne-cuisine.js, css/ancienne-maison.css */
  var CORPS_F = 'M56 128V66a40 40 0 0 1 80 0v62q0 7-6 4l-8-6q-5-4-9 1l-8 8q-9 8-18 0l-8-8q-4-5-9-1l-8 6q-6 3-6-4z';
  var FANTOME = '<svg viewBox="0 0 192 192" aria-hidden="true"><defs><linearGradient id="mzFa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#bfe3f2"/></linearGradient></defs>' +
    '<g fill="none" stroke="#fff" stroke-linejoin="round"><path d="' + CORPS_F + '" stroke-width="22" fill="#fff"/><text class="mz-fa-t" x="96" y="158" stroke-width="20">Ancienne</text></g>' +
    '<path d="' + CORPS_F + '" fill="url(#mzFa)" stroke="#a14a73" stroke-width="4" stroke-linejoin="round"/><path d="M67 92V68a29 29 0 0 1 7-19" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>' +
    '<ellipse cx="82" cy="72" rx="6" ry="8.500" fill="#7a1f52"/><ellipse cx="111" cy="72" rx="6" ry="8.500" fill="#7a1f52"/><circle cx="84" cy="69" r="2.200" fill="#fff"/><circle cx="113" cy="69" r="2.200" fill="#fff"/><ellipse cx="72" cy="87" rx="6" ry="4" fill="#ff9fb4"/><ellipse cx="121" cy="87" rx="6" ry="4" fill="#ff9fb4"/><path d="M90 87q6.500 9 13 0z" fill="#f0716f" stroke="#7a1f52" stroke-width="3" stroke-linejoin="round"/>' +
    '<text class="mz-fa-t" x="96" y="158" fill="#7a1f52" stroke="#fff" stroke-width="7" stroke-linejoin="round" paint-order="stroke">Ancienne</text></svg>';
  function ancienne(suite) {
    if (window.yamCuisineAncienne) { suite(); return; }
    if (ancienne.attend) return; ancienne.attend = true;
    var l = document.createElement('link'), rate = function () { ancienne.attend = false; if (window.showToast) window.showToast('Connexion impossible', 'soon', 1800); };
    function script(src, fin) { var s = document.createElement('script'); s.src = src; s.onload = fin; s.onerror = rate; document.head.appendChild(s); }
    l.rel = 'stylesheet'; l.href = 'css/ancienne-maison.css'; l.onerror = rate;
    l.onload = function () { script('js/ancienne-maison.js', function () { script('js/ancienne-cuisine.js', function () { ancienne.attend = false; suite(); }); }); };
    document.head.appendChild(l);
  }
  function entrerDans(maison) {   /* la MÊME patate 3D y est déplacée, puis revient devant la façade */
    var ms = document.getElementById('mzStage'), mis = false;
    maison.ouvrir(function () { if (mis && ms && window.yamP3dPlacer) window.yamP3dPlacer(ms); },
      function (el) { mis = !!(window.yamP3dPlacer && window.yamP3dPlacer(el)) || mis; return mis; });
  }
  function buildPage() {
    if (document.getElementById('mzPage')) return;
    var d = document.createElement('div');
    d.id = 'mzPage'; d.className = 'mz-page';
    d.innerHTML =
      '<div class="mz-top"><div class="mz-back" id="mzBack" role="button" tabindex="0" aria-label="Retour"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></div><div class="mz-title">Maison</div></div>' +
      '<div class="mz-scene">' + FACADE + '<div class="mz-stage" id="mzStage"></div>' +
        '<div class="mz-actions g"><button type="button" class="mz-stk" id="mzAncienne" aria-label="Ancienne version">' + FANTOME + '</button></div>' +
        '<div class="mz-actions">' +
        '<button type="button" class="mz-stk" id="mzEntrer" aria-label="Entrer"><img alt="" src="assets/images/game-ui/entrer.png"></button>' +
        '<button type="button" class="mz-stk mz-soon" id="mzBoutique" aria-label="Boutique (bientôt disponible)"><img alt="" src="assets/images/game-ui/boutique.png">' + SOON + '</button>' +
        '</div></div>' +
      '<div class="mz-tenue"><div class="mz-tenue-g"><div class="mz-tenue-t">Tenue</div><div class="mz-tenue-icos" id="mzTenueIcos"></div></div><button type="button" class="mz-modif" id="mzModif"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 5.5a2 2 0 1 1 2 2c-.6 0-1 .5-1 1v.9"/><path d="M11 9.4 3.4 15.3c-.8.6-.4 1.7.6 1.7h16c1 0 1.4-1.1.6-1.7L13 9.4"/></svg>Modifier</button></div>' +
      '<div class="mz-tiroir" id="mzTiroir" hidden></div>';
    /* page Maison non défilable, sauf les lignes du tiroir quand elles dépassent (22 déc : 3 chapeaux) */
    d.addEventListener('touchmove', function (e) { var r = e.target.closest && e.target.closest('.mz-objs, .mz-tabs'); if (!r || r.scrollWidth <= r.clientWidth) e.preventDefault(); }, { passive: false });
    d.addEventListener('wheel', function (e) { var r = e.target.closest && e.target.closest('.mz-objs, .mz-tabs'); if (r && e.deltaY) { r.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });   /* souris */
    document.body.appendChild(d);
  }
  function openMaison() {
    buildPage();
    var hd = document.getElementById('yamMainHeader'), pg = document.getElementById('mzPage');
    if (hd) pg.style.setProperty('--mz-top', Math.round(hd.getBoundingClientRect().bottom) + 'px');
    document.documentElement.setAttribute('data-yam-maison', '1');
    showCasque = false;
    pg.classList.add('active');
    renderPage();
    if (stage) { stage.detruire(); stage = null; }
    var st = document.getElementById('mzStage');
    /* la patate 3D de l'Accueil vient dans la scène ; si elle n'est pas prête (chargement, appareil sans WebGL) : patate simplifiée */
    if (!(window.yamP3dPlacer && window.yamP3dPlacer(st)) && window.yamPatate) stage = window.yamPatate(st, { size: 150, still: true, tenue: tenue, casque: casque });
    sync();
  }
  function closeMaison() {
    var p = document.getElementById('mzPage');
    if (p) p.classList.remove('active');
    tiroir(false);
    if (window.yamMaisonLabo) window.yamMaisonLabo.fermer();
    if (window.yamMaisonAncienne) window.yamMaisonAncienne.fermer();
    document.documentElement.removeAttribute('data-yam-maison');
    if (window.yamP3dRendre) window.yamP3dRendre();
    if (stage) { stage.detruire(); stage = null; }
    var e = document.getElementById('mzTenueIcos'); if (e) e.innerHTML = '';
  }

  // La page Maison se ferme des qu'on quitte l'Accueil (Parametres, autre onglet) : jamais de page ou de couleur de zone sure qui reste
  new MutationObserver(function () {
    var h = document.documentElement;
    if (h.hasAttribute('data-yam-maison') && (h.hasAttribute('data-yam-settings') || (h.getAttribute('data-yam-tab') || 'home') !== 'home')) closeMaison();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-yam-settings', 'data-yam-tab'] });

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#homeSpamHeart')) { joie(); return; }
    if (t.closest('#homeMaisonBtn')) {
      /* Session fraîche iOS : même parade que Jeux/Messages/Musique (app-nav.js), 2 allers-retours internes sous voile, puis on ouvre la Maison.
         Inutile si un autre onglet l'a déjà faite depuis le démarrage. */
      var w = window;
      if (!w._yamHomeBounced && !w._yamJeuxBounced && !w._yamMsgBounced && !w._yamMusBounced && !w._yamBouncing && w.yamSwitchTab) {
        w._yamHomeBounced = true;
        w.yamSwitchTab('home');
        var attendre = function () { if (w._yamBouncing) { setTimeout(attendre, 50); return; } openMaison(); };
        attendre();
        return;
      }
      w._yamHomeBounced = true;
      openMaison(); return;
    }
    if (t.closest('#mzBack')) { closeMaison(); return; }
    if (t.closest('#mzEntrer')) {   /* Entrer : le salon */
      if (window.yamMaisonLabo) entrerDans(window.yamMaisonLabo);
      return;
    }
    if (t.closest('#mzAncienne')) { ancienne(function () { var p = document.getElementById('mzPage'); if (p && p.classList.contains('active')) entrerDans(window.yamMaisonAncienne); }); return; }
    if (t.closest('#mzModif')) { tiroir(true); return; }
    if (t.closest('#mzTiroirX')) { tiroir(false); return; }
    var tb = t.closest('#mzTiroir button'); if (tb) { tiroirClic(tb); return; }
    if (t.closest('#mzPage .mz-soon')) {   /* Entrer, Boutique : bientôt (même retour que les cartes « bientôt » de l'Accueil) */
      var so = t.closest('.mz-soon'); so.classList.remove('soon-tap'); void so.offsetWidth; so.classList.add('soon-tap');
      setTimeout(function () { so.classList.remove('soon-tap'); }, 380);
      if (window.showToast) window.showToast('Bientôt disponible 🚧', 'soon', 1800);
      return;
    }
    var c = t.closest('#mzPage .mz-card');
    if (!c) return;
    try {
      if (c.getAttribute('data-tenue')) { shared.tenue = c.getAttribute('data-tenue'); localStorage.setItem(KEY_TENUE, shared.tenue); if (stage) stage.tenue(shared.tenue); if (home) home.tenue(shared.tenue); }
      if (c.getAttribute('data-casque')) { shared.casque = c.getAttribute('data-casque'); localStorage.setItem(KEY_CASQUE, shared.casque); showCasque = true; if (stage) stage.casque(); }
    } catch (x) {}
    push();
    renderPage();
    sync();
  });

  document.addEventListener('DOMContentLoaded', function () { sync(); setInterval(sync, 1000); });
})();
