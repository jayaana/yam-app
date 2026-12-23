/* Humeur de l'autre (Accueil) : sa fiche s'anime tant qu'on n'a pas touché l'œil ; l'œil apparaît sur MA fiche quand l'autre a vu la mienne.
   L'autre va mal : à l'ouverture, la patate est triste un moment puis console (sourire, bras ouverts : yamP3d.consoler).
   Données : table moods, colonne vu_le (lue par js/app-account.js), fonction humeur_vue. Sans elles, rien ne s'affiche. Styles : da-accueil.css. */
(function () {
  'use strict';
  var MAL = ['😔', '🥺', '😴', '😤'];
  var TEMPS = { attente: 800, triste: 4000, moi: 7500 };   /* ms ; moi : attente au plus, si elle ne se frotte pas les yeux */
  var OEIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 12S5.2 5 12 5s10.5 7 10.5 7S18.8 19 12 19 1.5 12 1.5 12z"/><circle class="hu-iris" cx="12" cy="12" r="3.9"/><circle class="hu-point" cx="13.4" cy="10.6" r="1.2"/><path class="hu-coche" d="M5 12.5l4.8 4.8L19 7.5"/></svg>';
  var vue = '', envoi = 0, enCours = false, jouee = '', triste = false, avecMoi = false, minuteur = 0;

  function role() { var u = (typeof yamGetUser === 'function') ? yamGetUser() : null; return u ? u.role : null; }
  function carte(r) { return document.getElementById(r === 'girl' ? 'homeMoodElle' : 'homeMoodLui'); }
  function cle(r) { return [r.id || r.created_at || '', r.mood_date, r.emoji, r.message || ''].join('|'); }
  function aVoir() {   /* humeur de l'autre pas encore vue ; vu_le absent = requête SQL pas lancée */
    var r = window._otherMoodRow;
    return r && r.emoji && r.vu_le === null && cle(r) !== vue ? r : null;
  }
  function oeil(c, bouton) {
    var h = c.querySelector('.home-mood-topbar'), o = h.querySelector('.hu-vu:not(.part)');
    if (o) return;
    o = document.createElement(bouton ? 'button' : 'span'); o.className = 'hu-vu' + (bouton ? '' : ' hu-moi'); o.innerHTML = OEIL;
    if (bouton) o.type = 'button'; else o.setAttribute('role', 'img');
    o.setAttribute('aria-label', bouton ? 'J’ai vu son humeur' : 'Humeur vue');
    h.insertBefore(o, h.querySelector('.home-mood-edit-btn'));
  }
  function sansOeil(c) {
    var o = c.querySelector('.hu-vu:not(.part)'); if (!o) return;
    o.classList.add('part'); setTimeout(function () { o.remove(); }, 200);
  }
  function valider(c) {   /* petit effet au toucher (da-accueil.css), puis le bouton disparaît */
    var o = c.querySelector('.hu-vu:not(.part)'); if (!o) return;
    o.classList.add('part', 'ok'); c.classList.add('hu-ok');
    setTimeout(function () { o.remove(); }, 1000); setTimeout(function () { c.classList.remove('hu-ok'); }, 650);
  }
  function envoyer() {   /* échec (réseau) : réessayé au prochain passage, au plus toutes les 15 s */
    var r = window._otherMoodRow;
    if (enCours || !r || r.vu_le !== null || cle(r) !== vue || Date.now() - envoi < 15000) return;
    enCours = true; envoi = Date.now();
    yamFetchOk(SB_URL + '/rest/v1/rpc/humeur_vue', { method: 'POST', headers: sb2Headers(), body: JSON.stringify({ p_role: r.role, p_jour: r.mood_date, p_emoji: r.emoji, p_message: r.message || null }) })
      .catch(function (e) { console.warn('Humeur vue : ' + (e && e.message || e)); })
      .then(function () { enCours = false; });
  }
  function voir(c) {
    var r = aVoir(); if (!r) return;
    vue = cle(r); envoi = 0; valider(c); maj(); envoyer();
    if (window.yamP3d && window.yamP3d.applaudir) window.yamP3d.applaudir();   /* la patate applaudit */
  }
  function maj() {   /* appelée par homeSyncMood (js/app-home.js) */
    var m = role(); if (!m) return;
    var moi = carte(m), lui = carte(m === 'girl' ? 'boy' : 'girl'); if (!moi || !lui) return;
    var neuf = !!aVoir();
    lui.classList.toggle('hu-neuf', neuf);
    if (neuf) oeil(lui, true); else sansOeil(lui);
    moi.classList.remove('hu-neuf');
    if (window._myMood && window._myMoodVu) oeil(moi, false); else sansOeil(moi);
    envoyer();
  }
  function tour() {   /* chaque seconde sur l'Accueil visible, patate au repos (js/app-mascotte.js) : une fois par ouverture */
    var r = aVoir(); if (!r || MAL.indexOf(r.emoji) < 0 || jouee === cle(r) || !window.yamP3d || !window.yamP3d.consoler) return;
    jouee = cle(r);
    setTimeout(function () { triste = true; mascotteSync(); }, TEMPS.attente);
    setTimeout(function fin() {   /* elle finit de se frotter les yeux avant de sourire et d'ouvrir les bras */
      if (window.yamP3d.frotte && window.yamP3d.frotte()) { setTimeout(fin, 100); return; }
      triste = false; mascotteSync(); window.yamP3d.consoler();
    }, TEMPS.attente + TEMPS.triste);
  }
  function ecrite(e) {   /* je viens d'enregistrer MON humeur (js/app-account.js) : elle applaudit, ou elle est triste avec moi puis me console (même suite que tour) */
    clearTimeout(minuteur); var P = window.yamP3d, t0 = Date.now(), vu = false; avecMoi = MAL.indexOf(e) >= 0; mascotteSync();
    if (!avecMoi) { if (P && P.applaudir) P.applaudir(); return; }
    (function fin() {   /* après s'être frotté les yeux une fois : sourire et câlin */
      var f = !!(P && P.frotte && P.frotte()), t = Date.now() - t0; vu = vu || f;
      if (f || t < (vu ? TEMPS.triste : TEMPS.moi)) { minuteur = setTimeout(fin, 100); return; }
      avecMoi = false; mascotteSync(); if (!triste && P && P.consoler) P.consoler();
    })();
  }
  window.yamHumeur = { maj: maj, tour: tour, ecrite: ecrite, triste: function () {
    return triste || avecMoi;
  } };

  document.addEventListener('visibilitychange', function () { if (document.hidden) jouee = ''; });   /* retour dans l'appli = nouvelle ouverture */
  document.addEventListener('DOMContentLoaded', function () {
    ['homeMoodElle', 'homeMoodLui'].forEach(function (id) {
      var c = document.getElementById(id); if (c) c.addEventListener('click', function () { if (c.classList.contains('hu-neuf')) voir(c); });
    });
  });
})();
