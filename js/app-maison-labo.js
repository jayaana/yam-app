/* ============================================================
   app-maison-labo.js — intérieur de la Maison : entête, onglets des pièces, passage du salon (js/app-salon.js) à la cuisine (js/app-cuisine.js).
   Une seule patate dans toute l'appli : la 3D de js/app-patate3d.js, déplacée de page en page. Pas encore chargée : la pièce s'ouvre sans elle,
   elle arrive dès qu'elle est prête. Jamais de patate de secours (anciennes versions : archives/patate-anciens-systemes-24dec).
   ============================================================ */
(function () {
  'use strict';
  var HTML = "<div class=\"mzl-top\"><div class=\"mzl-back\" id=\"mzlBack\" role=\"button\" tabindex=\"0\" aria-label=\"Retour\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M15 5l-7 7 7 7\"/></svg></div><div class=\"mzl-tabs\"><div class=\"mzl-tab on\" id=\"mzlTabS\" data-v=\"salon\" role=\"button\" tabindex=\"0\">Salon</div><div class=\"mzl-tab\" data-v=\"cuisine\" role=\"button\" tabindex=\"0\">Cuisine</div><div class=\"mzl-tab mzl-soon\" role=\"button\" tabindex=\"0\">Chambre</div><div class=\"mzl-tab mzl-soon\" role=\"button\" tabindex=\"0\">Bain</div></div></div><div class=\"mzl-view\" id=\"mzlView\"><div class=\"mzl-scene\" id=\"mzlScene\"><div class=\"mzl-slot\" id=\"mzlSlotS\"></div></div></div>";
  var page = null, view = 'salon', apresFermer = null, placer3d = null, attente = 0;
  function $(i) { return document.getElementById(i); }

  function build() {
    if (page) return;
    page = document.createElement('div'); page.id = 'mzlPage'; page.className = 'mzl-page';
    page.innerHTML = HTML;
    document.body.appendChild(page);
    window.yamSalon.monter(page);   /* décor, objets et boutons du salon : js/app-salon.js */
    page.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var el;
      if (t.closest('#mzlBack')) { fermer(); return; }
      if ((el = t.closest('.mzl-soon'))) {   /* Chambre, Bain : bientôt (même retour que la Maison) */
        var so = el; so.classList.remove('soon-tap'); void so.offsetWidth; so.classList.add('soon-tap');
        setTimeout(function () { so.classList.remove('soon-tap'); }, 380);
        if (window.showToast) window.showToast('Bientôt disponible 🚧', 'soon', 1800);
        return;
      }
      if ((el = t.closest('.mzl-tab'))) { show(el.getAttribute('data-v')); return; }
    });
    new MutationObserver(haut).observe(page, { attributes: true, attributeFilter: ['class', 'data-mur'] }); new MutationObserver(haut).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    page.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });   /* pages du Labo non défilables */
    window.addEventListener('resize', fit);
  }
  /* L'iPhone n'y accepte qu'une couleur UNIE, jamais le dessin (mesuré) : le mur en sort en fondu, .mzl-page::before. Zone sûre du haut (peinte par <html>) : la couleur du mur de la pièce, assombrie comme lui la nuit */
  function haut() {
    var h = document.documentElement, on = !!page && page.classList.contains('active'); h.toggleAttribute('data-yam-int', on); if (!on) return;
    var cui = view === 'cuisine', m = cui ? $('kMur') : null, c = m ? m.getAttribute('fill') : getComputedStyle(page).getPropertyValue('--sl-mur').trim(), n = page.classList.contains('cui-sombre') || h.getAttribute('data-theme') === 'dark';
    var v = [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }), o = cui ? [31, 19, 21, .7] : [36, 16, 26, .64]; if (isNaN(v[0] + v[1] + v[2])) return;
    if (n) v = v.map(function (x, i) { return Math.round(x * (1 - o[3]) + o[i] * o[3]); }); h.style.setProperty('--mzl-haut', 'rgb(' + v.join(',') + ')');
  }
  window.yamMurHaut = haut;
  function fit() {
    var s = $('mzlScene'), v = $('mzlView'); if (!s || !v || !v.clientWidth) return;
    var k = Math.min(v.clientWidth / 393, v.clientHeight / 793, 1.4);
    s.style.transform = 'scale(' + k + ')';
    var Y = Math.round(372 * k), H = Math.max(1, Math.round(10 * k));   /* fond plein écran : mur au-dessus de la ligne du sol, sol dessous, sur toute la largeur */
    v.style.background = 'linear-gradient(var(--mzl-wall) ' + Y + 'px, var(--mzl-floor) ' + Y + 'px)';
    s.style.left = ((v.clientWidth - 393 * k) / 2) + 'px';
    window.yamSalon.ajuster(k, (v.clientWidth - 393 * k) / 2);
  }
  function onglet(v) {
    page.classList.toggle('mzl-salon', v === 'salon');
    [].forEach.call(page.querySelectorAll('.mzl-tab[data-v]'), function (t) { t.classList.toggle('on', t.getAttribute('data-v') === v); });
  }
  function show(v) {
    clearTimeout(attente);
    if (v === 'cuisine') {
      if (!window.yamCuisine) return;
      window.yamSalon.sortir(); view = v;
      onglet(v);
      $('mzlScene').style.display = 'none';
      window.yamCuisine.ouvrir({ hote: $('mzlView'), placer3d: placer3d });
      haut(); guetter(); return;
    }
    if (window.yamCuisine) window.yamCuisine.fermer();
    var deCuisine = view === 'cuisine'; view = v;
    onglet(v);
    $('mzlScene').style.display = 'block';
    window.yamSalon.entrer(!!placer3d && !!placer3d($('mzlSlotS')), deCuisine);
    if (window.yamCuisine) window.yamCuisine.veiller($('mzlSlotS'));   /* ventre qui gargouille au salon */
    fit(); haut(); guetter();
  }
  function guetter() {   /* patate 3D pas encore prête : on rouvre la pièce avec elle dès qu'elle l'est */
    if (prete()) return;
    (function voir() { attente = setTimeout(function () { if (!prete()) { voir(); return; } if (view === 'cuisine') window.yamCuisine.fermer(); show(view); }, 300); })();
  }
  function prete() { return !!(window.yamP3dPrete && window.yamP3dPrete()); }
  function ouvrir(cb, p3d) {   /* cb : appelé à la fermeture (la Maison reprend sa patate 3D) ; p3d(el) : pose la patate 3D dans el, false si pas prête */
    build(); apresFermer = cb || null; placer3d = p3d || null;
    var hd = $('yamMainHeader');
    if (hd) page.style.setProperty('--mzl-top', Math.round(hd.getBoundingClientRect().bottom) + 'px');
    page.classList.add('active'); view = '';
    if (window.yamCuisinePiece) window.yamCuisinePiece.precharger();
    show('salon');
  }
  function fermer() {
    if (!page) return;
    clearTimeout(attente);
    window.yamSalon.sortir();
    if (window.yamCuisine) { window.yamCuisine.fermer(); window.yamCuisine.veiller(null); }
    page.classList.remove('active');
    var cb = apresFermer; apresFermer = null; placer3d = null; if (cb) cb();
  }
  window.yamMaisonLabo = { ouvrir: ouvrir, fermer: fermer };
})();
