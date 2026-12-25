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
  function mettre(e) { etat = e; clearInterval(tour); clearTimeout(suite); if (e !== 'fin') H.classList.remove('ouv-vue'); if (e) H.setAttribute('data-ouv', e); else H.removeAttribute('data-ouv'); }
  function pret(t) { return document.readyState !== 'loading' && !!window.yamP3dHabillee && window.yamP3dHabillee() && (window.yamTenueLue || t > TENUE); }
  function charger() {
    mettre('charge'); t0 = Date.now(); var bons = 0;
    plein.className = ''; void plein.offsetWidth; plein.className = 'va';
    tour = setInterval(function () {
      var t = Date.now() - t0; bons = pret(t) ? bons + 1 : 0;
      if (t < MAX && (t < MIN || bons < 2)) return;
      mettre('plein');
      suite = setTimeout(function () { mettre('fin'); suite = setTimeout(function () { H.classList.add('ouv-vue'); suite = setTimeout(function () { mettre(''); }, 600); }, 400); }, 700);   /* 0,35 s pour finir la barre, 0,35 s pleine */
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
  if (session() && !lien) charger(); else mettre('co');
})();
