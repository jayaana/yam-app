/* Road map des mises à jour, ouverte depuis l'en-tête du Journal. Détail de travail : ../ROADMAP.md (hors dépôt). */
(function () {
  'use strict';

  /* Liste de départ (+ = fait), utilisée tant que rien n'a été enregistré dans la table yam_roadmap
     (backend-prive/roadmap-1.sql). Ensuite la table fait foi : modifiée dans l'appli par les comptes autorisés. */
  var DEPART = [
    ['★', 'Retouches de la cuisine', ['Fenêtre et lampe interchangeables', 'Retirer la lampe verte', 'Horloge ronde blanche', 'Plus d\'horloges et de tableaux', 'Fauteuil bébé à table', 'Nouvelle icône de faim']],
    ['0', 'Présence en ligne', ['Voir l\'autre partout, en haut', 'Mode discret']],
    ['1', 'Bébé', ['+La patate bébé et ses tenues', '+Casque pour la musique', 'Doudou ours', 'Doudou âne', 'Doudou éléphant', 'Premier mot', 'Ses goûts : plats et chanson']],
    ['2', 'Les pièces', ['+La cuisine', '+Le ménage', '+Niveaux et envies', 'Le salon', 'La chambre et le sommeil', 'La salle de bain']],
    ['3', 'Quêtes', ['Quêtes du jour', 'Quêtes de la semaine', 'Quêtes spéciales et saisons', 'Succès']],
    ['4', 'Jeux du salon', ['Jeux seul avec la patate', 'Jeux à deux avec la patate']],
    ['5', 'Boutique', ['La boutique', 'Doudous', 'Vêtements', 'Meubles et équipements', 'Formes du compte à rebours']],
    ['6', 'Surprises', ['Capsules temporelles', 'Idées cadeaux', 'Idées de rendez-vous']],
    ['7', 'Humeurs', ['Bien visibles à l\'ouverture', 'La patate réagit']],
    ['8', 'Bêtises', ['Trier les anciennes', 'Nouvelles bêtises', 'Nouveau menu']],
    ['9', 'Jeux', ['Plus beaux et plus fluides', 'Correctifs Ocho', 'Correctifs Skyjo']],
    ['10', 'Messages', ['Notification des réactions', 'Partager un souvenir ou une page']],
    ['11', 'Musique', ['Nouveaux titres', 'Paroles']],
    ['12', 'Nous', ['Nouveau visuel complet']]
  ];
  var COCHE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  var CSS = '.rm-btn{margin-left:auto;flex:none;width:36px;height:36px;padding:0;border-radius:50%;border:0;background:var(--gu-card);color:var(--gu-accent);box-shadow:var(--gu-sticker-shadow);display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.rm-btn svg{width:19px;height:19px}' +
    '#rmView{position:fixed;inset:0;z-index:9100;box-sizing:border-box;padding-top:var(--mz-top,54px);display:flex;flex-direction:column;background:#ffeaf0;color:var(--gu-text)}' +
    'html[data-theme="dark"] #rmView{background:#1f171b}' +
    '.rm-liste{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:0 16px calc(env(safe-area-inset-bottom,0px) + 24px)}' +
    '.rm-maj{font-size:12px;opacity:.6;margin:0 4px 8px}' +
    '.rm-page{background:var(--gu-card);border-radius:20px;box-shadow:var(--gu-sticker-shadow);padding:0 16px 8px}' +
    '.rm-page h3{display:flex;align-items:center;gap:10px;margin:0;padding:16px 0 6px;font-size:16px}' +
    '.rm-page section+section{border-top:1px solid rgba(128,128,128,.16)}' +
    '.rm-page section:last-child{padding-bottom:6px}' +
    '.rm-no{flex:none;width:24px;height:24px;border-radius:50%;background:var(--gu-accent);color:var(--gu-card);display:flex;align-items:center;justify-content:center;font-size:12px}' +
    '.rm-nb{margin-left:auto;font-size:12px;font-weight:600;opacity:.55}' +
    '.rm-page ul{list-style:none;margin:0;padding:0 0 8px}' +
    '.rm-page li{display:flex;align-items:center;gap:12px;padding:3px 0 3px 4px;font-size:14px;line-height:1.35}' +
    '.rm-page li i{flex:none;width:16px;height:16px;box-sizing:border-box;border-radius:50%;border:2px solid rgba(128,128,128,.35);display:flex;align-items:center;justify-content:center;color:var(--gu-card)}' +
    '.rm-page li.ok i{border:0;background:var(--gu-accent)}' +
    '.rm-page li.ok i svg{width:10px;height:10px}' +
    '.rm-page li.ok span{text-decoration:line-through;opacity:.5}' +
    '.rm-edit{margin-left:auto;flex:none;height:34px;padding:0 14px;border:0;border-radius:999px;background:var(--gu-card);color:var(--gu-accent);box-shadow:var(--gu-sticker-shadow);font:700 13px inherit;font-family:inherit;cursor:pointer}' +
    '.rm-page input{flex:1;min-width:0;border:0;border-bottom:1px solid rgba(128,128,128,.25);background:none;color:inherit;font-family:inherit;font-size:16px;padding:4px 0;border-radius:0}' +
    '.rm-page h3 input{font-weight:700}' +
    '.rm-page input.rm-num{flex:none;width:30px;text-align:center}' +
    '.rm-page li button{flex:none;border:0;background:none;padding:0;cursor:pointer;color:inherit;display:flex;align-items:center;justify-content:center}' +
    '.rm-page li .rm-rond{width:30px;height:30px}' +
    '.rm-page li .rm-rond i{width:20px;height:20px}' +
    '.rm-page li .rm-x{width:30px;height:30px;opacity:.4}' +
    '.rm-page li .rm-x svg{width:16px;height:16px}' +
    '.rm-page .rm-plus{border:0;background:none;color:var(--gu-accent);font-family:inherit;font-size:13px;font-weight:700;padding:6px 0 10px;cursor:pointer}';

  var CROIX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var donnees, maj = null, peut = false, edition = false;

  function depart() {
    return DEPART.map(function (e) {
      return { n: e[0], t: e[1], l: e[2].map(function (x) { var f = x.charAt(0) === '+'; return { x: f ? x.slice(1) : x, f: f }; }) };
    });
  }

  function rond(f) { return '<i>' + (f ? COCHE : '') + '</i>'; }

  /* les textes saisis sont posés par .value / textContent, jamais dans le HTML */
  function rendre() {
    var v = document.getElementById('rmView');
    if (!v) return;
    var page = v.querySelector('.rm-page'), liste = v.querySelector('.rm-liste'), y = liste.scrollTop;
    page.innerHTML = donnees.map(function (e, i) {
      var lignes = e.l.map(function (t, j) {
        return '<li class="' + (t.f ? 'ok' : '') + '" data-j="' + j + '">' + (edition
          ? '<button type="button" class="rm-rond" data-a="coche" aria-label="Fait">' + rond(t.f) + '</button><input data-c="x" maxlength="120" aria-label="Tâche"><button type="button" class="rm-x" data-a="retire" aria-label="Retirer">' + CROIX + '</button>'
          : rond(t.f) + '<span></span>') + '</li>';
      }).join('');
      var titre = edition
        ? '<input class="rm-num" data-c="n" maxlength="3" aria-label="Numéro"><input data-c="t" maxlength="60" aria-label="Étape">'
        : '<span class="rm-no"></span><span class="rm-t"></span><span class="rm-nb">' + e.l.filter(function (t) { return t.f; }).length + ' / ' + e.l.length + '</span>';
      return '<section data-i="' + i + '"><h3>' + titre + '</h3><ul>' + lignes + '</ul>' +
        (edition ? '<button type="button" class="rm-plus" data-a="ajoute">Ajouter une tâche</button>' : '') + '</section>';
    }).join('') + (edition ? '<section><button type="button" class="rm-plus" data-a="etape">Ajouter une étape</button></section>' : '');
    donnees.forEach(function (e, i) {
      var s = page.querySelector('section[data-i="' + i + '"]');
      if (edition) {
        s.querySelector('[data-c="n"]').value = e.n;
        s.querySelector('[data-c="t"]').value = e.t;
        s.querySelectorAll('[data-c="x"]').forEach(function (c, j) { c.value = e.l[j].x; });
      } else {
        s.querySelector('.rm-no').textContent = e.n;
        s.querySelector('.rm-t').textContent = e.t;
        s.querySelectorAll('li span').forEach(function (c, j) { c.textContent = e.l[j].x; });
      }
    });
    liste.scrollTop = y;
    var b = v.querySelector('.rm-edit');
    b.hidden = !peut;
    b.textContent = edition ? 'Enregistrer' : 'Modifier';
    v.querySelector('.rm-maj').textContent = maj ? 'À jour au ' + new Date(maj).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '';
  }

  function toast(m) { if (typeof window.showToast === 'function') window.showToast(m); else alert(m); }

  function charger() {
    fetch(SB_URL + '/rest/v1/yam_roadmap?id=eq.1&select=contenu,maj', { headers: sb2Headers() })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (l) {
        if (!l[0] || edition) return;
        maj = l[0].maj;
        if (l[0].contenu) donnees = l[0].contenu;
        rendre();
        return fetch(SB_URL + '/rest/v1/rpc/yam_roadmap_editeur', { method: 'POST', headers: sb2Headers(), body: '{}' })
          .then(function (r) { return r.ok ? r.json() : false; })
          .then(function (ok) { peut = ok === true; rendre(); });
      })
      .catch(function () {});
  }

  function enregistrer(bouton) {
    var propre = donnees.map(function (e) {
      return { n: e.n.trim(), t: e.t.trim(), l: e.l.filter(function (t) { return t.x.trim(); }) };
    }).filter(function (e) { return e.t || e.l.length; });
    var date = new Date().toISOString();
    bouton.disabled = true;
    /* maj=eq : n'écrase pas une modification faite entre-temps par quelqu'un d'autre */
    fetch(SB_URL + '/rest/v1/yam_roadmap?id=eq.1&maj=eq.' + encodeURIComponent(maj), {
      method: 'PATCH', headers: sb2Headers({ Prefer: 'return=representation' }),
      body: JSON.stringify({ contenu: propre, maj: date })
    })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (l) {
        if (!l.length) { toast('Modifiée entre-temps : rouvre la page'); return; }
        donnees = propre; maj = l[0].maj; edition = false; rendre();
      })
      .catch(function () { toast('Enregistrement impossible'); })
      .then(function () { bouton.disabled = false; });
  }

  function clic(e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('mz-back')) { fermer(); return; }
    if (b.classList.contains('rm-edit')) {
      if (edition) enregistrer(b); else { edition = true; rendre(); }
      return;
    }
    var a = b.getAttribute('data-a');
    if (!a) return;
    if (a === 'etape') donnees.push({ n: '', t: '', l: [] });
    else {
      var et = donnees[+b.closest('section').getAttribute('data-i')];
      if (a === 'ajoute') et.l.push({ x: '', f: false });
      else {
        var j = +b.closest('li').getAttribute('data-j');
        if (a === 'retire') et.l.splice(j, 1); else et.l[j].f = !et.l[j].f;
      }
    }
    rendre();
  }

  function saisie(e) {
    var c = e.target.getAttribute('data-c');
    if (!c) return;
    var et = donnees[+e.target.closest('section').getAttribute('data-i')];
    if (c === 'x') et.l[+e.target.closest('li').getAttribute('data-j')].x = e.target.value;
    else et[c] = e.target.value;
  }

  function fermer() {
    var v = document.getElementById('rmView');
    if (v) v.remove();
    edition = false;
  }

  function ouvrir() {
    fermer();
    donnees = depart(); maj = null; peut = false;
    var v = document.createElement('div');
    v.id = 'rmView';
    v.innerHTML = '<div class="mz-top"><button type="button" class="mz-back" aria-label="Retour" style="padding:0;flex:none;">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<div class="mz-title">Road map</div><button type="button" class="rm-edit" hidden></button></div>' +
      '<div class="rm-liste"><p class="rm-maj"></p><div class="rm-page"></div></div>';
    v.addEventListener('click', clic);
    v.addEventListener('input', saisie);
    document.body.appendChild(v);
    rendre();
    charger();
  }

  var style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  /* bouton à droite du titre : ajouté par app-diary.js dans l'en-tête, clic capté ici */
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('#rmOpen')) ouvrir();
  });
})();
