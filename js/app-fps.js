/* ============================================================
   app-fps.js — mini fenêtre de mesure des images par seconde (FPS)
   Activation / désactivation : 1 appui sur le logo YAM de l'Accueil (mémorisé sur l'appareil).
   Une fois active, la fenêtre reste affichée sur n'importe quelle page. iOS ne donne pas la température :
   on mesure les FPS, qui chutent (60 → 30) quand le téléphone chauffe et se bride.
   Un appui sur la fenêtre lance le TEST (45 s environ, sans quitter la page) : une cause possible est retirée à chaque étape,
   les images par seconde de chacune s'affichent à la fin. « normal » est mesuré au début et à la fin (chauffe du téléphone).
   ============================================================ */
(function () {
  'use strict';
  var KEY = 'yam_fps', box = null, raf = 0, on = false;
  function stored() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function save(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} }

  function start() {
    if (box) return;
    box = document.createElement('div'); box.id = 'yamFps';
    box.style.cssText = 'position:fixed;left:6px;bottom:84px;z-index:2147483000;pointer-events:auto;cursor:pointer;background:rgba(0,0,0,.72);color:#fff;font:600 11px/1.35 ui-monospace,Menlo,monospace;padding:5px 8px;border-radius:8px;white-space:pre';
    document.body.appendChild(box); box.addEventListener('click', test);
    var frames = 0, last = performance.now(), t0 = last, lastFrame = last, min = 999, sum = 0, n = 0, jank = 0;
    (function loop(t) {
      if (!box) return;
      frames++;
      if (t - lastFrame > 50) jank++;   /* image qui a mis plus de 50 ms */
      lastFrame = t;
      if (t - last >= 1000) {
        var fps = Math.round(frames * 1000 / (t - last));
        frames = 0; last = t;
        if (t - t0 > 3000) { n++; sum += fps; if (fps < min) min = fps; }   /* on ignore les 3 premières secondes */
        if (essai) { raf = requestAnimationFrame(loop); return; }   /* le test écrit lui-même dans la fenêtre */
        var anims = 0;
        try { anims = document.getAnimations().filter(function (a) { return a.playState === 'running'; }).length; } catch (e) {}
        box.textContent = 'FPS ' + fps + '   moy ' + (n ? Math.round(sum / n) : '-') + '   min ' + (n ? min : '-') +
          '\nsaccades ' + jank + '   animations ' + anims +
          (resultat ? '\n' + resultat : '\ntoucher pour tester') +
          '\néléments ' + document.getElementsByTagName('*').length +
          (window.mascotteNiveau ? '\nbonheur ' + window.mascotteNiveau().toFixed(2) + ' %' : '') +
          (performance.memory ? '\nmémoire ' + Math.round(performance.memory.usedJSHeapSize / 1048576) + ' Mo' : '');
      }
      raf = requestAnimationFrame(loop);
    })(last);
  }
  /* ---------- test ---------- */
  var essai = false, resultat = '';
  function regle(css) { var e = document.createElement('style'); e.textContent = css; document.head.appendChild(e); return function () { e.remove(); }; }
  function rendu() { var P = window.__p3d; return P && P.T && P.T.renderer; }
  var ETAPES = [
    ['normal', function () { return null; }],
    ['sans patate', function () { var r = rendu(); if (!r) return null; var f = r.render; r.render = function () {}; return function () { r.render = f; }; }],
    ['patate petite', function () { var r = rendu(); if (!r) return null; var n = r.getPixelRatio(); r.setPixelRatio(1); return function () { r.setPixelRatio(n); }; }],
    ['sans filtres', function () { return regle('*{filter:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;-webkit-mask-image:none!important;mask-image:none!important}'); }],
    ['sans animations', function () { return regle('*,*::before,*::after{animation:none!important;transition:none!important}'); }],
    ['point animé', function () {   /* petite animation rapide, comme les poissons du salon : l'écran garde-t-il son rythme ? */
      var e = document.createElement('div'); e.style.cssText = 'position:fixed;left:0;bottom:0;width:4px;height:4px;z-index:2147482999;pointer-events:none;background:#fff;opacity:.02;will-change:transform'; document.body.appendChild(e);
      if (e.animate) e.animate([{ transform: 'none' }, { transform: 'translateX(6px)' }], { duration: 400, iterations: Infinity, direction: 'alternate' }); return function () { e.remove(); }; }],
    ['normal, fin', function () { return null; }]
  ];
  function test() {
    if (essai || !box) return; essai = true; resultat = ''; var L = [], i = 0;
    (function suivante() {
      if (!box || i >= ETAPES.length) { essai = false; resultat = L.join('\n'); return; }
      var E = ETAPES[i++], rend = E[1](); box.textContent = 'Test ' + i + '/' + ETAPES.length + '\n' + E[0];
      setTimeout(function () {   /* 1,5 s pour s'installer, puis 5 s de mesure */
        var n = 0, t0 = performance.now(), fini = false;
        (function compte(t) { if (fini) return; if (t - t0 >= 5000) { fini = true; L.push(E[0] + ' : ' + Math.round((n - 1) * 1000 / (t - t0))); if (rend) rend(); suivante(); return; } n++; requestAnimationFrame(compte); })(t0);
      }, 1500);
    })();
  }

  function stop() { cancelAnimationFrame(raf); if (box && box.parentNode) box.parentNode.removeChild(box); box = null; }
  function set(v) { on = !!v; save(on); document.documentElement.classList.toggle('yam-fps-on', on); if (on) start(); else stop(); }   /* yam-fps-on : affiche le bouton « 3D » (app-patate3d.js) */
  window.yamFps = set;

  document.addEventListener('DOMContentLoaded', function () {
    if (stored()) set(true);
    document.addEventListener('click', function (e) {
      if (!e.target || !e.target.closest || !e.target.closest('#yamLogoHome')) return;
      set(!on);   /* un seul appui sur le logo */
    });
  });
})();
