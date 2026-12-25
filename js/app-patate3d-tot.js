/* ============================================================
   app-patate3d-tot.js — la patate commence à se charger dès l'ouverture, pendant que le reste de l'appli se lit (avant : après tout le reste).
   Chargé dans <head>. Résultat pris UNE fois par activer() (js/app-patate3d.js) ; échec ou fichier différent : elle charge normalement.
   ============================================================ */
(function () {
  'use strict';
  if (typeof DecompressionStream === 'undefined') return;
  var U = 'assets/patate3d/patate-v7f.glb.gz', d = window.yamP3dTot = { url: U, gz: 0 };
  d.brut = fetch(U).then(function (r) { if (!r.ok) throw new Error('modèle introuvable'); return r.arrayBuffer(); })
    .then(function (gz) { d.gz = gz.byteLength; return new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); })
    .catch(function () { return null; });
  import('./vendor/three.module.js').catch(function () {}); import('./vendor/GLTFLoader.js').catch(function () {});
})();
