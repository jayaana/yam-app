/* ============================================================
   app-ouverture.js — écran d'ouverture (css/ouverture.css), chargé juste après #yamOuv, avant le reste de la page :
   connecté = barre de chargement jusqu'à l'accueil prêt et la patate habillée ; pas connecté = bouton Connexion.
   ============================================================ */
(function () {
  'use strict';
  var MIN = 1200, MAX = 8000, TENUE = 3500;   /* ms : durée minimale ; maximale (mauvaise connexion) ; attente de la tenue du serveur */
  var H = document.documentElement, plein = document.getElementById('yamOuvPlein'), etat = '', lien = /type=recovery|token_hash/.test(location.hash + location.search), t0 = 0, tour = null, suite = null;
  /* thème connu dès la première image (même règle que js/app-core.js, qui le repose ensuite) : dessin de jour ou de nuit */
  try { var th = localStorage.getItem('jayana_theme'), cl = th === 'auto' ? !(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) : th !== 'dark'; H.setAttribute('data-theme', cl ? 'warm' : 'dark'); } catch (e) {}
  function session() { try { var s = JSON.parse(localStorage.getItem('yam_session_v3') || 'null'); return !!(s && s.access_token && s.user); } catch (e) { return false; } }
  /* lien : « mot de passe oublié » reçu par email, le dessin reste derrière le formulaire que js/app-inline.js ouvre */
  function mettre(e) { etat = e; clearInterval(tour); clearTimeout(suite); H.classList.remove('ouv-vue', 'ouv-sort'); if (!e) H.classList.remove('ouv-haute', 'ouv-ma'); if (e) H.setAttribute('data-ouv', e); else H.removeAttribute('data-ouv'); }
  function pret(t) { return document.readyState !== 'loading' && !!window.yamP3dHabillee && window.yamP3dHabillee() && (window.yamTenueLue || t > TENUE); }
  /* sortie : la barre finit, l'accueil est montré SOUS la photo, et la photo ne s'efface qu'une fois l'accueil dessiné (téléphone occupé : on attend) */
  function sortir() {
    H.classList.add('ouv-vue'); var fait = false;
    function effacer() { if (fait || etat !== 'plein') return; fait = true; clearTimeout(suite); if (H.classList.contains('ouv-ma')) { mettre(''); return; } /* maison : d'un coup, sans fondu (sa demande) */ etat = 'fin'; H.setAttribute('data-ouv', 'fin'); H.classList.add('ouv-sort'); suite = setTimeout(function () { mettre(''); }, 800); }
    requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(effacer, 250); }); });
    suite = setTimeout(effacer, 1800);
  }
  function charger() {
    mettre('charge'); t0 = Date.now(); var bons = 0;
    plein.className = ''; void plein.offsetWidth; plein.className = 'va';
    tour = setInterval(function () {
      var t = Date.now() - t0; bons = pret(t) ? bons + 1 : 0;
      if (t < MAX && (t < MIN || bons < 2)) return;
      mettre('plein');
      suite = setTimeout(sortir, 400);   /* la barre finit d'abord */
    }, 80);
  }
  /* iPhone, appli installée : la page peut commencer 59 px SOUS le haut de l'écran (fenêtre de 793 au lieu de 852, marge du haut annoncée à 0), et changer en cours de route (parade des onglets) : la photo est remontée d'autant, --ouv-dy */
  function decalage() {
    if (navigator.standalone !== true) return 0;
    var d = Math.max(screen.width, screen.height) - window.innerHeight, m = /([\d.]+)px/.exec(getComputedStyle(H).getPropertyValue('--yam-safe-px'));
    return d >= 30 && d <= 80 && (!m || +m[1] < 10) ? d : 0;
  }
  function suivreDecalage() { if (!H.classList.contains('ouv-ma')) { H.style.removeProperty('--ouv-dy'); return; } var v = decalage() + 'px'; if (H.style.getPropertyValue('--ouv-dy') !== v) H.style.setProperty('--ouv-dy', v); requestAnimationFrame(suivreDecalage); }
  /* entrée dans la maison : sa propre scène (.ouv-ma), la salle de jeux de la patate. Elle arrive en fondu, la barre suit la vraie préparation, puis la maison est ouverte dessous et la photo s'efface. travail(av) : promesse ; montrer() : ouvre la page ; avant() : parade iPhone, faite sur un fond uni AVANT l'image (dessous, l'image sautait : v783) */
  function maison(travail, montrer, avant) {
    if (etat || H.classList.contains('ouv-entre')) return;
    var nuit = H.getAttribute('data-theme') === 'dark', parti = false, t0, pat = document.getElementById('yamOuvPat');
    if (!pat) { pat = document.createElement('div'); pat.id = 'yamOuvPat'; pat.innerHTML = '<img alt=""><i></i><img alt="">'; document.getElementById('yamOuvVie').parentNode.appendChild(pat); }
    var ims = [pat.firstChild, pat.lastChild]; ims.forEach(function (m, k) { m.src = SCENE[+nuit][k]; });
    plein.className = 'ma'; av(0); H.classList.add('ouv-ma', 'ouv-entre'); if (avant) { void getComputedStyle(plein.closest('#yamOuv')).opacity; H.classList.add('ouv-uni'); } suivreDecalage();   /* toute la scène est dessinée sur place, invisible ; montrée seulement une fois prête (sinon : fond uni, accueil, puis l'écran) */
    function av(p) { plein.style.transform = 'translateX(' + (-100 + 91 * p) + '%)'; }
    function entrer() {
      if (parti) return; parti = true; t0 = Date.now();
      H.classList.add('ouv-la');
      setTimeout(function () {
        mettre('charge'); H.classList.remove('ouv-entre', 'ouv-la', 'ouv-uni');
        var fini = false;
        function fin() {
          if (fini || etat !== 'charge') return; fini = true; clearTimeout(suite);
          suite = setTimeout(function () { plein.style.transform = ''; mettre('plein'); var t1 = Date.now(); Promise.resolve(montrer()).catch(function () {}).then(function () { suite = setTimeout(sortir, Math.max(0, 450 - (Date.now() - t1))); }); }, Math.max(0, 1300 - (Date.now() - t0)));
        }
        suite = setTimeout(fin, 32000);   /* jamais bloqué */
        travail(av).then(fin, fin);
      }, 420);
    }
    function peinte() { requestAnimationFrame(function () { requestAnimationFrame(entrer); }); }
    function pause(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
    var stable = avant ? pause(190).then(avant).then(function () { return pause(120); }).catch(function () {}) : null;   /* fond uni posé, parade, puis la fenêtre de l'iPhone se stabilise */
    Promise.all([stable].concat(ims.map(function (m) { return m.decode().catch(function () {}); }))).then(peinte);
    setTimeout(entrer, avant ? 2200 : 1500);
  }
  var GARDE = [], SCENE = ['jour', 'nuit'].map(function (n, k) { return ['assets/maison-chargement/piece-' + n + '.webp', 'assets/maison-chargement/patate-' + (k ? 'doudou' : 'jour') + '.webp']; });
  window.yamOuverture = {
    scenes: function () { SCENE[+(H.getAttribute('data-theme') === 'dark')].forEach(function (u, k) { var m = GARDE[k] = new Image(); m.src = u; if (m.decode) m.decode().catch(function () {}); }); },   /* accueil calme : prête avant le premier appui */
    maison: maison,
    connecte: function () { if (etat === 'co' && !(lien && document.readyState !== 'complete')) charger(); },            /* v2HideLogin */
    deconnecte: function () { if (etat !== 'co' && !session()) mettre('co'); },   /* v2ShowLogin */
    etat: function () { return etat; }
  };
  /* lampes, fenêtres, lanterne, fumée : positions en pixels du dessin (672 x 1456) ; puis la neige */
  function point(c, x, y, d, l) { return '<i class="' + c + '" style="left:' + x / 6.72 + '%;top:' + y / 14.56 + '%;animation-delay:-' + d + 's' + (l ? ';width:' + l + '%' : '') + '"></i>'; }
  var h = '', i, g;
  [[72, 606], [112, 610], [152, 608], [180, 594], [215, 612], [247, 619], [283, 611], [310, 592], [338, 607], [377, 610], [408, 597]].forEach(function (a, k) { h += point('ouv-lu', a[0], a[1], k * 0.83 % 2.4); });
  [[237, 496, 24], [325, 706, 24], [79, 692, 13]].forEach(function (a, k) { h += point('ouv-fe', a[0], a[1], k * 1.3, a[2]); });
  for (i = 0; i < 3; i++) h += point('ouv-fu', 88, 292, i * 1.67);
  document.getElementById('yamOuvVie').innerHTML = h;
  for (h = '', i = 0; i < 30; i++) { g = 3 + i % 5 * 1.6; h += '<b style="left:' + (i * 37 % 104 - 4) + '%;width:' + g + 'px;height:' + g + 'px;opacity:' + (0.55 + i % 4 * 0.13) + ';animation-duration:' + (13 - g * 0.7 + i % 3) + 's;animation-delay:-' + (i * 1.9 % 13) + 's"></b>'; }
  document.getElementById('yamOuvNeige').innerHTML = h;
  /* CLAVIER sur les formulaires de connexion : la carte se pose juste au-dessus. Elle monte dès l'appui (hauteur retenue de la dernière fois),
     pour que l'iPhone trouve le champ déjà visible et ne décale pas toute la page ; puis elle est calée sur la vraie hauteur. */
  var VV = window.visualViewport, CLE = 'yam_clavier_h', baisse = null, garde = null;
  function calque() { return document.getElementById('v2LoginOverlay'); }
  function champ() { var a = document.activeElement, c = calque(); return !!(a && a.tagName === 'INPUT' && c && c.contains(a)); }
  function poser(y, doux) { var c = calque(); if (!c) return; c.classList.toggle('kb-doux', !!doux); c.style.setProperty('--kb', Math.round(Math.min(0, y)) + 'px'); }
  function marge() { var b = document.getElementById('v2MfaBox') || document.getElementById('v2LoginBox'); return Math.max(0, parseFloat(getComputedStyle(b).paddingBottom) - 10); }   /* zone de la barre d'accueil : glisse sous le clavier */
  /* l'iPhone fait glisser la page quand on change de champ (le clavier des mots de passe est un autre clavier) : remise en place à chaque fois, en nombre limité */
  var remises = 0;
  function enPlace() { if (((VV && VV.offsetTop > 1) || window.scrollY > 0) && remises++ < 12) window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }
  function caler() {
    if (!VV || !champ()) return false;
    enPlace();
    var h = calque().offsetHeight - VV.height;
    if (h < 150) return false;   /* pas de clavier à l'écran */
    clearTimeout(garde); poser(marge() - h);   /* hauteur du clavier seulement : jamais offsetTop ni getBoundingClientRect, que l'iPhone décale tous les deux (la carte bougeait deux fois) */
    try { localStorage.setItem(CLE, Math.round(h)); } catch (e) {}
    return true;
  }
  if (VV) { VV.addEventListener('resize', caler); VV.addEventListener('scroll', caler); }
  document.addEventListener('focusin', function () {
    if (!champ()) return;
    clearTimeout(baisse); clearTimeout(garde); remises = 0; [120, 350, 700].forEach(function (ms) { setTimeout(caler, ms); });
    if (caler() || !/iP(hone|od)/.test(navigator.userAgent)) return;
    var h = 0; try { h = +localStorage.getItem(CLE); } catch (e) {}
    poser(marge() - (h || calque().clientHeight * 0.45));
    garde = setTimeout(function () { if (!caler()) poser(0, true); }, 1200);   /* aucun clavier (clavier externe) : la carte redescend */
  });
  /* bouton ou touche Entrée : le clavier se ferme tout de suite, pas pendant l'écran de chargement (petit à-coup) */
  function fermerClavier() { if (champ()) document.activeElement.blur(); }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#v2LoginOverlay .v2-btn')) fermerClavier(); });
  document.addEventListener('focusout', function (e) {
    var c = calque(); if (!c || !c.contains(e.target)) return;
    clearTimeout(baisse); baisse = setTimeout(function () { if (!champ()) { clearTimeout(garde); poser(0, true); remises = 0; enPlace(); } }, 150);
  });
  /* dessin net montré une fois prêt ; pas connecté : l'autre dessin est préparé pour le bouton de thème */
  var im = window.yamOuvImg, net = function () { H.classList.add('ouv-img'); };
  if (!im || im.complete) net(); else { im.onload = im.onerror = net; setTimeout(net, 3000); }
  setTimeout(function () { if (etat === 'co') ['', '-nuit'].forEach(function (n) { new Image().src = 'assets/images/ouverture-hiver' + n + '-2.webp'; }); }, 2500);
  var pol = function () { H.classList.add('ouv-pol'); };
  if (document.fonts && document.fonts.load) { document.fonts.load('21px "Lilita One"').then(pol, pol); setTimeout(pol, 1500); } else pol();
  if (session() && !lien) charger(); else mettre('co');
})();
