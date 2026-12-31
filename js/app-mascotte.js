/* ============================================================
   app-mascotte.js — mascotte (patate) de l'Accueil + page « Maison »
   Rendu : UNE seule patate, la 3D de js/app-patate3d.js, à l'Accueil comme dans la Maison. Ce fichier décide de l'humeur
   (fête / musique avec casque / triste / repos), lit et envoie la tenue 3D commune au couple,
   de la jauge de cœurs et de la page Maison.
   ============================================================ */
(function () {
  'use strict';
  function coupleId() { var u = (typeof yamGetUser === 'function') ? yamGetUser() : null; return u ? u.couple_id : null; }
  var lastFetch = 0;
  function pull(force) {
    var cid = coupleId();
    if (!cid || typeof sb2Fetch !== 'function') return;
    /* copie locale rangée par couple : si un autre couple se connecte sur le même appareil, on oublie la tenue/casque/jauge de l'ancien */
    try {
      var lc = localStorage.getItem('yam_mascotte_couple');
      if (lc && lc !== cid) { localStorage.removeItem('yam_patate3d_tenue'); if (window.yamP3dTenue) window.yamP3dTenue({}, true); }
      localStorage.removeItem('yam_mascotte_tenue'); localStorage.removeItem('yam_mascotte_casque');   /* ancienne patate en images */
      if (lc !== cid) localStorage.setItem('yam_mascotte_couple', cid);
    } catch (e) {}
    if (!force && Date.now() - lastFetch < 30000) return;
    lastFetch = Date.now();
    var q = 'couple_id=eq.' + encodeURIComponent(cid) + '&select=tenue3d';
    if (window.yamCoeurs) window.yamCoeurs.lire(force);   /* jauge à deux (js/app-coeurs.js) */
    sb2Fetch('patate', q).then(function (rows) {
      var r = Array.isArray(rows) && rows[0];
      if (!window.yamP3dTenue) lastFetch = 0;   /* réponse arrivée avant js/app-patate3d.js : relue tout de suite après */
      else if (Array.isArray(rows)) window.yamTenueLue = true;   /* tenue du serveur connue : la demande de doudou peut s'afficher (js/app-cuisine.js) */
      if (!r) return;
      if ('tenue3d' in r && window.yamP3dTenue) window.yamP3dTenue(r.tenue3d);   /* patate 3D : tenue commune (casquette...) */
      sync(); if (pageOpen()) renderPage();
      if (window.yamDoudouMaj) window.yamDoudouMaj();
    });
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

  /* Humeur de l'Accueil : fête > musique > triste > repos */
  function moodNow() {
    if (Date.now() < feteUntil || Date.now() < rappelUntil) return 'content';
    if (isPlaying()) return 'ecoute';
    return niveau() < SEUIL_TRISTE || (window.yamHumeur && window.yamHumeur.triste()) || (window.yamDoudou && window.yamDoudou()) ? 'triste' : 'repos';   /* yamHumeur : l'autre va mal (js/app-humeur.js) ; yamDoudou : bébé réclame son doudou (js/app-cuisine.js) */
  }
  window.mascotteHumeur = moodNow;

  function sync() {
    var vis = homeVisible();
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
    if (window.yamP3d) window.yamP3d.humeur(moodNow());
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
  document.addEventListener('yam:reprise', function () { pull(true); });   /* tenue et jauge changées par l'autre pendant l'absence */

  /* ---- page Maison ---- */
  /* 12 déc : page Maison = EXTÉRIEUR. La patate 3D (la même que l'Accueil, js/app-patate3d.js) devant une façade simple,
     carte Tenue (une photo par emplacement porté) + « Modifier » (menu Tenue : js/app-tenue.js), autocollants Entrer et Boutique.
     Tenue 3D par emplacements : catalogue window.yamP3dCatalogue. */
  function catal() { return window.yamP3dCatalogue || null; }
  function objsFam(K, f) { return Object.keys(K.CAT).filter(function (k) { return K.CAT[k].fam === f; }); }
  function objsOng(K, o) { var r = []; o[3].forEach(function (f) { r = r.concat(objsFam(K, f)); }); return r; }
  function bloque(K, t, o) {   /* objet porté d'un autre onglet qui occupe les emplacements de celui-ci (combi -> Haut, Bas) */
    var a = objsOng(K, o), r = null;
    Object.keys(K.CAT).forEach(function (k) { if (t[k] && a.indexOf(k) < 0 && K.CAT[k].empl.some(function (e) { return o[2].indexOf(e) >= 0; })) r = k; });
    return r;
  }
  function renderPage() {   /* carte Tenue : objets portés ; emplacement principal vide = photo grise de son vêtement (on voit ce qui manque) */
    var K = catal(), box = document.getElementById('mzTenueIcos');
    if (!box) return;
    if (!K) { box.innerHTML = ''; return; }
    var t = K.lire(), vus = {}, h = '';
    function ico(k) { if (vus[k]) return; vus[k] = 1; h += '<span class="mz-tp" title="' + escHtml(K.CAT[k].nom) + '">' + window.yamTenue.photo(k, t[k]) + '</span>'; }
    K.ONGLETS.forEach(function (o) {
      var portes = objsFam(K, o[3][0]).filter(function (k) { return t[k]; }), b = bloque(K, t, o);   /* 16 déc : seulement la famille principale de la zone (Tête = chapeau) : casque, lunettes, poignet ne s'affichent jamais ici */
      if (b) portes.unshift(b);   /* combi : une seule photo, à la place du haut et du bas */
      if (portes.length) ico(portes[0]);   /* 16 déc : UNE icône par zone (Tête, Haut, Bas, Mains, Pieds) */
      var ks = objsOng(K, o);
      if (!portes.length && o[0] !== 'autre' && ks.length) h += '<span class="mz-tp vide" title="' + escHtml(o[1]) + ' : rien">' + window.yamTenue.photo(ks[0], K.CAT[ks[0]].def) + '</span>';
    });
    box.innerHTML = h;
    window.yamTenue.actualiser();
  }
  document.addEventListener('yam-stade', function () { if (pageOpen()) renderPage(); });   /* stade bébé / enfant connu : menu refait */
  /* façade (gros plan : mur, fenêtre, porte), le haut s'efface dans le fond de la page (masque CSS) ; à refaire proprement plus tard */
  /* 25 déc : façade = une image cuite par thème (css/mascotte.css .mz-facade ; montage h-facade.js) */
  var FACADE = '<div class="mz-facade" aria-hidden="true"></div>';
  function facadePrete() { var i = new Image(); i.src = 'assets/facade/facade-' + (document.documentElement.getAttribute('data-theme') === 'dark' ? 'nuit' : 'jour') + '.webp'; return i.decode().catch(function () {}); }
  var SOON = '<span class="gu-badge-wip" aria-hidden="true">🚧</span>';
  var attente = 0;
  function poser() {   /* la patate 3D devant la façade ; pas encore prête : dès qu'elle l'est */
    clearTimeout(attente); var st = document.getElementById('mzStage'); if (!st || !pageOpen()) return;
    if (!(window.yamP3dPlacer && window.yamP3dPlacer(st))) attente = setTimeout(poser, 300);
  }
  function entrerDans(maison) {   /* la MÊME patate 3D y est déplacée, puis revient devant la façade */
    clearTimeout(attente); maison.ouvrir(poser, function (el) { return !!(window.yamP3dPlacer && window.yamP3dPlacer(el)); });
  }
  function buildPage() {
    if (document.getElementById('mzPage')) return;
    var d = document.createElement('div');
    d.id = 'mzPage'; d.className = 'mz-page';
    d.innerHTML =
      '<div class="mz-top"><div class="mz-back" id="mzBack" role="button" tabindex="0" aria-label="Retour"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></div><div class="mz-title">Maison</div></div>' +
      '<div class="mz-scene">' + FACADE + '<div class="mz-stage" id="mzStage"></div>' +
        '<div class="mz-actions">' +
        '<button type="button" class="mz-stk" id="mzEntrer" aria-label="Entrer"><img alt="" src="assets/images/game-ui/entrer.png"></button>' +
        '<button type="button" class="mz-stk" id="mzBoutique" aria-label="Boutique"><svg class="mz-bq" aria-hidden="true" viewBox="0 0 192 192"><defs><linearGradient id="mb3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a7c"/><stop offset="1" stop-color="#e22c58"/></linearGradient><clipPath id="mb4"><path d="M946 636L1026 641L1021 750L942 741Q933 740 934 731z"/><path d="M1026 641L1048 632L1043 733Q1043 738 1038 741L1021 750z"/></clipPath></defs><g transform="translate(-498.600 -341) scale(.6)" stroke-linejoin="round" stroke-linecap="round"><g class="sac"><g fill="#fff" stroke="#fff" stroke-width="25"><path d="M946 636L966 629L1048 632L1026 641z"/><path d="M1026 641L1048 632L1043 733Q1043 738 1038 741L1021 750z"/><path d="M946 636L1026 641L1021 750L942 741Q933 740 934 731z"/><path d="M984 634V617a18.500 18.500 0 0 1 37 0V636" fill="none"/><path d="M967 657V624a18.500 18.500 0 0 1 37 0V659" fill="none"/></g><g stroke="#963463" stroke-width="4"><path d="M984 634V617a18.500 18.500 0 0 1 37 0V636" fill="none" stroke="#963463" stroke-width="13"/><path d="M984 634V617a18.500 18.500 0 0 1 37 0V636" fill="none" stroke="#e58a9c" stroke-width="4.5"/><path d="M946 636L966 629L1048 632L1026 641z" fill="#a81f45"/><path d="M1026 641L1048 632L1043 733Q1043 738 1038 741L1021 750z" fill="#c4244f"/><path d="M946 636L1026 641L1021 750L942 741Q933 740 934 731z" fill="url(#mb3)"/><path d="M967 657V624a18.500 18.500 0 0 1 37 0V659" fill="none" stroke="#963463" stroke-width="13"/><path d="M967 657V624a18.500 18.500 0 0 1 37 0V659" fill="none" stroke="#ffc4c4" stroke-width="4.5"/></g><circle cx="980" cy="699" r="24" fill="#fac446" stroke="#be821e" stroke-width="5"/><circle cx="980" cy="699" r="11.500" fill="none" stroke="#be821e" stroke-width="4"/><g class="sac-b"><g clip-path="url(#mb4)"><path class="sac-r" d="M904 610H944L900 770H860z" fill="#fff" opacity=".7"/></g><path class="sac-e" d="M1050 588Q1055.4 616.6 1084 622Q1055.4 627.4 1050 656Q1044.6 627.4 1016 622Q1044.6 616.6 1050 588z" fill="#fff" stroke="#f2ae1c" stroke-width="5" stroke-linejoin="round"/><path class="sac-e" d="M946 616Q949.8 636.2 970 640Q949.8 643.8 946 664Q942.2 643.8 922 640Q942.2 636.2 946 616z" fill="#fff" stroke="#f2ae1c" stroke-width="5" stroke-linejoin="round"/></g></g></g><path d="M44.4 127.4Q44.4 130.9 41.4 132.7Q43 133.3 44.2 134.8Q45.3 136.3 45.3 139.1Q45.3 141.8 43.3 143.4Q41.2 145 37.5 145L29.4 145Q28.9 145 28.5 144.6Q28.1 144.2 28.1 143.6L28.1 121.8Q28.1 121.4 28.2 121.3Q28.4 121.2 28.7 121.2L36.5 121.2Q44.4 121.2 44.4 127.4zM34.6 126.7L34.6 131.2L34.8 131.2Q38.1 131.2 38.1 129Q38.1 127.8 37.4 127.3Q36.8 126.7 35.4 126.7L34.6 126.7zM34.6 135.2L34.6 139.6L35.3 139.6Q36.7 139.6 37.4 139.1Q38.1 138.5 38.1 137.3Q38.1 136.1 37.4 135.7Q36.8 135.2 35.4 135.2L34.6 135.2zM50.4 143Q48.3 140.6 48.3 136.5Q48.3 132.4 50.4 130Q52.6 127.7 56.2 127.7Q59.8 127.7 61.9 130Q64 132.4 64 136.5Q64 140.6 61.9 143Q59.8 145.3 56.2 145.3Q52.6 145.3 50.4 143zM56.2 133.3Q54.3 133.3 54.3 136.5Q54.3 139.6 56.2 139.6Q58.1 139.6 58.1 136.5Q58.1 133.3 56.2 133.3zM67.4 128.2Q67.4 127.8 70.4 127.8Q73.3 127.8 73.3 128.2L73.3 138.1Q73.3 139.8 74.4 139.8Q75.2 139.8 76.2 139.1L76.2 128.2Q76.2 127.9 79.1 127.9Q82 127.9 82 128.2L82 139.4L82.9 139.4Q84 139.4 84 141.6Q84 142.7 83.6 143.8Q82.9 145.3 81.7 145.3Q79.4 145.3 78.4 143.5L78.3 143.5Q76.2 145.3 73.9 145.3Q70.6 145.3 69 143.7Q67.4 142 67.4 138.2L67.4 128.2zM95.1 144.8Q95.1 145.2 92.3 145.2Q88.9 145.1 88.9 144.8L88.9 132.7L87.1 132.7Q86.5 132.7 86.5 130.4Q86.5 129.8 86.6 128.9Q86.7 128 87.1 128L88.9 128L88.9 125Q88.9 124.3 91.7 124.3Q94.6 124.3 94.6 124.9L94.6 127L94.6 128L97.5 128Q98.1 128 98.1 130.4Q98.1 132.8 97.5 132.8L95.1 132.8L95.1 144.8zM107.2 144.8Q107.2 145.1 104.1 145.1Q101 145.1 101 144.8L101 128.1Q101 127.9 104.1 127.9Q107.2 127.9 107.2 128.1L107.2 144.8zM107.2 126.1Q107.2 126.3 104.1 126.3Q101 126.3 101 126.1L101 121.2Q101 120.9 104.1 120.9Q107.2 120.9 107.2 121.1L107.2 126.1zM117.6 145.1Q114.5 145.1 112.7 142.7Q110.8 140.3 110.8 136.3Q110.8 132.2 113.1 129.9Q115.3 127.7 119.2 127.7Q123.2 127.7 125.8 129.5L125.8 151.1Q125.8 151.6 122.9 151.6Q120 151.6 120 151.1L120 144.9Q118.6 145.1 117.6 145.1zM117.7 133.6Q116.9 134.3 116.9 136.6Q116.9 138.8 117.8 139.5Q118.4 139.8 118.9 139.8Q119.4 139.8 120 139.6L120 133.3Q119.4 133.2 118.8 133.2Q118.2 133.2 117.7 133.6zM129.9 128.2Q129.9 127.8 132.8 127.8Q135.7 127.8 135.7 128.2L135.7 138.1Q135.7 139.8 136.8 139.8Q137.7 139.8 138.7 139.1L138.7 128.2Q138.7 127.9 141.6 127.9Q144.5 127.9 144.5 128.2L144.5 139.4L145.3 139.4Q146.5 139.4 146.5 141.6Q146.5 142.7 146 143.8Q145.3 145.3 144.2 145.3Q141.9 145.3 140.8 143.5L140.8 143.5Q138.7 145.3 136.3 145.3Q133 145.3 131.5 143.7Q129.9 142 129.9 138.2L129.9 128.2zM162.6 144.1Q160.5 145.3 157.1 145.3Q153.7 145.3 151.4 143Q149.1 140.8 149.1 136.7Q149.1 132.6 151.3 130.1Q153.6 127.7 157 127.7Q160.4 127.7 162.2 129.4Q164.1 131.1 164.1 133.6Q164.1 139.1 157.8 139.1L155.4 139.1Q155.4 140.1 156 140.5Q156.5 140.9 157.6 140.9Q160 140.9 162.1 139.8Q162.2 139.8 162.4 140.3Q163.3 141.8 163.3 142.8Q163.3 143.8 162.6 144.1zM158.4 134.3Q158.4 132.8 157 132.8Q156.3 132.8 155.9 133.2Q155.4 133.6 155.4 134.4L155.4 135.4L157.2 135.4Q158.4 135.4 158.4 134.3z" fill="#fff" stroke="#fff" stroke-width="17" stroke-linejoin="round"/><path d="M44.4 127.4Q44.4 130.9 41.4 132.7Q43 133.3 44.2 134.8Q45.3 136.3 45.3 139.1Q45.3 141.8 43.3 143.4Q41.2 145 37.5 145L29.4 145Q28.9 145 28.5 144.6Q28.1 144.2 28.1 143.6L28.1 121.8Q28.1 121.4 28.2 121.3Q28.4 121.2 28.7 121.2L36.5 121.2Q44.4 121.2 44.4 127.4zM34.6 126.7L34.6 131.2L34.8 131.2Q38.1 131.2 38.1 129Q38.1 127.8 37.4 127.3Q36.8 126.7 35.4 126.7L34.6 126.7zM34.6 135.2L34.6 139.6L35.3 139.6Q36.7 139.6 37.4 139.1Q38.1 138.5 38.1 137.3Q38.1 136.1 37.4 135.7Q36.8 135.2 35.4 135.2L34.6 135.2zM50.4 143Q48.3 140.6 48.3 136.5Q48.3 132.4 50.4 130Q52.6 127.7 56.2 127.7Q59.8 127.7 61.9 130Q64 132.4 64 136.5Q64 140.6 61.9 143Q59.8 145.3 56.2 145.3Q52.6 145.3 50.4 143zM56.2 133.3Q54.3 133.3 54.3 136.5Q54.3 139.6 56.2 139.6Q58.1 139.6 58.1 136.5Q58.1 133.3 56.2 133.3zM67.4 128.2Q67.4 127.8 70.4 127.8Q73.3 127.8 73.3 128.2L73.3 138.1Q73.3 139.8 74.4 139.8Q75.2 139.8 76.2 139.1L76.2 128.2Q76.2 127.9 79.1 127.9Q82 127.9 82 128.2L82 139.4L82.9 139.4Q84 139.4 84 141.6Q84 142.7 83.6 143.8Q82.9 145.3 81.7 145.3Q79.4 145.3 78.4 143.5L78.3 143.5Q76.2 145.3 73.9 145.3Q70.6 145.3 69 143.7Q67.4 142 67.4 138.2L67.4 128.2zM95.1 144.8Q95.1 145.2 92.3 145.2Q88.9 145.1 88.9 144.8L88.9 132.7L87.1 132.7Q86.5 132.7 86.5 130.4Q86.5 129.8 86.6 128.9Q86.7 128 87.1 128L88.9 128L88.9 125Q88.9 124.3 91.7 124.3Q94.6 124.3 94.6 124.9L94.6 127L94.6 128L97.5 128Q98.1 128 98.1 130.4Q98.1 132.8 97.5 132.8L95.1 132.8L95.1 144.8zM107.2 144.8Q107.2 145.1 104.1 145.1Q101 145.1 101 144.8L101 128.1Q101 127.9 104.1 127.9Q107.2 127.9 107.2 128.1L107.2 144.8zM107.2 126.1Q107.2 126.3 104.1 126.3Q101 126.3 101 126.1L101 121.2Q101 120.9 104.1 120.9Q107.2 120.9 107.2 121.1L107.2 126.1zM117.6 145.1Q114.5 145.1 112.7 142.7Q110.8 140.3 110.8 136.3Q110.8 132.2 113.1 129.9Q115.3 127.7 119.2 127.7Q123.2 127.7 125.8 129.5L125.8 151.1Q125.8 151.6 122.9 151.6Q120 151.6 120 151.1L120 144.9Q118.6 145.1 117.6 145.1zM117.7 133.6Q116.9 134.3 116.9 136.6Q116.9 138.8 117.8 139.5Q118.4 139.8 118.9 139.8Q119.4 139.8 120 139.6L120 133.3Q119.4 133.2 118.8 133.2Q118.2 133.2 117.7 133.6zM129.9 128.2Q129.9 127.8 132.8 127.8Q135.7 127.8 135.7 128.2L135.7 138.1Q135.7 139.8 136.8 139.8Q137.7 139.8 138.7 139.1L138.7 128.2Q138.7 127.9 141.6 127.9Q144.5 127.9 144.5 128.2L144.5 139.4L145.3 139.4Q146.5 139.4 146.5 141.6Q146.5 142.7 146 143.8Q145.3 145.3 144.2 145.3Q141.9 145.3 140.8 143.5L140.8 143.5Q138.7 145.3 136.3 145.3Q133 145.3 131.5 143.7Q129.9 142 129.9 138.2L129.9 128.2zM162.6 144.1Q160.5 145.3 157.1 145.3Q153.7 145.3 151.4 143Q149.1 140.8 149.1 136.7Q149.1 132.6 151.3 130.1Q153.6 127.7 157 127.7Q160.4 127.7 162.2 129.4Q164.1 131.1 164.1 133.6Q164.1 139.1 157.8 139.1L155.4 139.1Q155.4 140.1 156 140.5Q156.5 140.9 157.6 140.9Q160 140.9 162.1 139.8Q162.2 139.8 162.4 140.3Q163.3 141.8 163.3 142.8Q163.3 143.8 162.6 144.1zM158.4 134.3Q158.4 132.8 157 132.8Q156.3 132.8 155.9 133.2Q155.4 133.6 155.4 134.4L155.4 135.4L157.2 135.4Q158.4 135.4 158.4 134.3z" fill="#711544"/></svg></button>' +
        '</div></div>' +
      '<div class="mz-tenue"><div class="mz-tenue-g"><div class="mz-tenue-t">Tenue</div><div class="mz-tenue-icos" id="mzTenueIcos"></div></div><button type="button" class="mz-modif" id="mzModif"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 5.5a2 2 0 1 1 2 2c-.6 0-1 .5-1 1v.9"/><path d="M11 9.4 3.4 15.3c-.8.6-.4 1.7.6 1.7h16c1 0 1.4-1.1.6-1.7L13 9.4"/></svg>Modifier</button></div>';
    d.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });   /* page Maison non défilable (le menu Tenue gère ses propres listes) */
    document.body.appendChild(d);
  }
  /* 25 déc (demande utilisateur) : première entrée depuis l'ouverture de l'appli = écran de chargement, le temps de préparer habits, salon et cuisine ; ensuite, entrée directe */
  /* Session fraîche iOS : même parade que Jeux/Messages/Musique (app-nav.js), 2 allers-retours internes sous voile, avant d'ouvrir la Maison. Inutile si un autre onglet l'a déjà faite depuis le démarrage. */
  function paradeDue() { var w = window; return !w._yamHomeBounced && !w._yamJeuxBounced && !w._yamMsgBounced && !w._yamMusBounced && !w._yamBouncing && !!w.yamSwitchTab; }
  function parade() {
    var w = window, faire = paradeDue();
    w._yamHomeBounced = true;
    if (!faire) return null;
    return new Promise(function (ok) { w.yamSwitchTab('home'); (function attendre() { if (w._yamBouncing) setTimeout(attendre, 50); else ok(); })(); });
  }
  function allerMaison() {
    var p;
    if (!window.yamOuverture || !window.yamOuverture.maison || !window.yamP3dPreparer || window.yamP3dGardeRobe()) { p = parade(); if (p) p.then(openMaison); else openMaison(); return; }
    window.yamOuverture.maison(function (av) {
      return Promise.all([window.yamP3dPreparer(av), facadePrete(), window.yamSalon && window.yamSalon.precharger && window.yamSalon.precharger(), window.yamCuisinePiece && window.yamCuisinePiece.precharger && window.yamCuisinePiece.precharger()]);
    }, function () { openMaison(); return window.yamP3dDessinee && window.yamP3dDessinee(document.getElementById('mzStage')); }, paradeDue() && parade);   /* l'écran reste tant que la patate n'est pas habillée et dessinée */
  }
  window.yamTenueFermee = function () { if (pageOpen()) renderPage(); };
  function openMaison() {
    buildPage(); if (window.yamSalon && window.yamSalon.precharger) window.yamSalon.precharger();   /* devant la façade : le salon se prépare */
    var hd = document.getElementById('yamMainHeader'), pg = document.getElementById('mzPage');
    if (hd) pg.style.setProperty('--mz-top', Math.round(hd.getBoundingClientRect().bottom) + 'px');
    document.documentElement.setAttribute('data-yam-maison', '1'); if (window.yamBoutique) window.yamBoutique.briller();   /* le sac du bouton Boutique, comme celui de l'icône Maison */
    pg.classList.add('active');
    renderPage();
    poser();
    sync();
  }
  function closeMaison() {
    var p = document.getElementById('mzPage');
    clearTimeout(attente);
    if (p) p.classList.remove('active');
    window.yamTenue.fermer();
    if (window.yamMaisonLabo) window.yamMaisonLabo.fermer();
    if (window.yamBoutique) window.yamBoutique.fermer();
    document.documentElement.removeAttribute('data-yam-maison');
    if (window.yamP3dRendre) window.yamP3dRendre();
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
    if (t.closest('#homeMaisonBtn')) { allerMaison(); return; }
    if (t.closest('#mzBack')) { closeMaison(); return; }
    if (t.closest('#mzEntrer')) {   /* Entrer : le salon */
      if (window.yamMaisonLabo) entrerDans(window.yamMaisonLabo);
      return;
    }
    if (t.closest('#mzBoutique')) {   /* la MÊME patate y essaie les habits, puis revient devant la façade */
      if (window.yamBoutique) { clearTimeout(attente); window.yamBoutique.ouvrir(poser); }
      return;
    }
    if (t.closest('#mzModif')) { window.yamTenue.ouvrir(); return; }
    if (t.closest('#mzPage .mz-soon')) {   /* Entrer, Boutique : bientôt (même retour que les cartes « bientôt » de l'Accueil) */
      var so = t.closest('.mz-soon'); so.classList.remove('soon-tap'); void so.offsetWidth; so.classList.add('soon-tap');
      setTimeout(function () { so.classList.remove('soon-tap'); }, 380);
      if (window.showToast) window.showToast('Bientôt disponible 🚧', 'soon', 1800);
      return;
    }
  });

  document.addEventListener('DOMContentLoaded', function () { sync(); setInterval(sync, 1000); });
})();
