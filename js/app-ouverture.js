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
  function mettre(e) { etat = e; clearInterval(tour); clearTimeout(suite); H.classList.remove('ouv-vue', 'ouv-sort'); H.classList.toggle('ouv-haute', !!e); if (e) H.setAttribute('data-ouv', e); else H.removeAttribute('data-ouv'); }
  function pret(t) { return document.readyState !== 'loading' && !!window.yamP3dHabillee && window.yamP3dHabillee() && (window.yamTenueLue || t > TENUE); }
  /* sortie : voile (0,4 s), accueil montré dessous, PUIS seulement une fois qu'il est dessiné le dessin s'efface (téléphone occupé : on attend, jamais de fond vide) */
  function sortir() {
    mettre('fin');
    suite = setTimeout(function () {
      H.classList.add('ouv-vue'); var fait = false;
      function effacer() { if (fait || etat !== 'fin') return; fait = true; clearTimeout(suite); H.classList.add('ouv-sort'); suite = setTimeout(function () { mettre(''); }, 650); }
      requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(effacer, 60); }); });
      suite = setTimeout(effacer, 1500);
    }, 450);
  }
  function charger() {
    mettre('charge'); t0 = Date.now(); var bons = 0;
    plein.className = ''; void plein.offsetWidth; plein.className = 'va';
    tour = setInterval(function () {
      var t = Date.now() - t0; bons = pret(t) ? bons + 1 : 0;
      if (t < MAX && (t < MIN || bons < 2)) return;
      mettre('plein');
      suite = setTimeout(sortir, 700);   /* 0,35 s pour finir la barre, 0,35 s pleine */
    }, 80);
  }
  window.yamOuverture = {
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
  function caler() {
    if (!VV || !champ()) return false;
    var bas = calque().getBoundingClientRect().bottom, h = bas - VV.height;
    if (h < 150) return false;   /* pas de clavier à l'écran */
    clearTimeout(garde); poser(VV.offsetTop + VV.height - bas + marge());
    try { localStorage.setItem(CLE, Math.round(h)); } catch (e) {}
    return true;
  }
  if (VV) { VV.addEventListener('resize', caler); VV.addEventListener('scroll', caler); }
  document.addEventListener('focusin', function () {
    if (!champ()) return;
    clearTimeout(baisse); clearTimeout(garde);
    if (caler() || !/iP(hone|od)/.test(navigator.userAgent)) return;
    var h = 0; try { h = +localStorage.getItem(CLE); } catch (e) {}
    poser(marge() - (h || calque().clientHeight * 0.45));
    garde = setTimeout(function () { if (!caler()) poser(0, true); }, 1200);   /* aucun clavier (clavier externe) : la carte redescend */
  });
  document.addEventListener('focusout', function (e) {
    var c = calque(); if (!c || !c.contains(e.target)) return;
    clearTimeout(baisse); baisse = setTimeout(function () { if (!champ()) { clearTimeout(garde); poser(0, true); } }, 150);
  });
  /* dessin net montré une fois prêt ; pas connecté : l'autre dessin est préparé pour le bouton de thème */
  var im = window.yamOuvImg, net = function () { H.classList.add('ouv-img'); };
  if (im && im.decode) im.decode().then(net, net); else net();
  setTimeout(function () { if (etat === 'co') ['', '-nuit'].forEach(function (n) { new Image().src = 'assets/images/ouverture-hiver' + n + '.webp'; }); }, 2500);
  if (session() && !lien) charger(); else mettre('co');
})();
