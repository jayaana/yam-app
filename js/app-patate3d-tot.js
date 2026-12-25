/* ============================================================
   app-patate3d-tot.js — la patate commence à se charger dès l'ouverture, pendant que le reste de l'appli se lit (avant : après tout le reste).
   Chargé dans <head>. Résultat pris UNE fois par activer() (js/app-patate3d.js) ; échec ou fichier différent : elle charge normalement.
   ============================================================ */
/* L'ancien rechargement du premier lancement (« yam_login_page_reloaded ») est retiré : testé sans sur son iPhone (v762), onglets propres. */
(function () {
  var H = document.documentElement, t = null; try { t = localStorage.getItem('jayana_theme'); } catch (e) {}
  var nuit = t === 'dark' || t === 'auto' && !!window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  try { history.scrollRestoration = 'manual'; } catch (e) {}   /* après une déconnexion, l'iPhone rouvrait la page à l'ancien défilement */
  /* Écran d'ouverture (js/app-ouverture.js) : photo demandée tout de suite, avant les feuilles de style ; page haute dès le début (piège iPhone, css/ouverture.css) */
  if (navigator.standalone === true) H.style.setProperty('--ouv-vh', Math.max(screen.width, screen.height) + 'px');   /* appli installée sur iPhone : plein écran, donc la vraie hauteur de l'écran */
  H.classList.add('ouv-haute');
  window.yamOuvImg = new Image(); window.yamOuvImg.src = 'assets/images/ouverture-hiver' + (nuit ? '-nuit' : '') + '-2.webp';
})();
(function () {
  'use strict';
  if (typeof DecompressionStream === 'undefined') return;
  var U = 'assets/patate3d/patate-v7f.glb.gz', d = window.yamP3dTot = { url: U, gz: 0 };
  d.brut = fetch(U).then(function (r) { if (!r.ok) throw new Error('modèle introuvable'); return r.arrayBuffer(); })
    .then(function (gz) { d.gz = gz.byteLength; return new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); })
    .catch(function () { return null; });
  /* ses habits de la dernière fois (liste tenue par majTenue), en même temps que le modèle : pris par charger() */
  d.habits = {}; try { (JSON.parse(localStorage.getItem('yam_patate3d_fich')) || []).forEach(function (u) { if (/^assets\/patate3d\/[\w-]+\.glb\.gz$/.test(u)) d.habits[u] = fetch(u).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).catch(function () { return null; }); }); } catch (e) {}
  import('./vendor/three.module.js').catch(function () {}); import('./vendor/GLTFLoader.js').catch(function () {});
})();
