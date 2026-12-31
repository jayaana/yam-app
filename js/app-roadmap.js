/* Road map des mises à jour, ouverte depuis la page Nouveautés du Journal. Détail de travail : ../ROADMAP.md (hors dépôt). */
(function () {
  'use strict';

  /* Liste de départ (+ = fait), utilisée tant que rien n'a été enregistré dans la table yam_roadmap
     (backend-prive/roadmap-1.sql). Ensuite la table fait foi : modifiée dans l'appli par les comptes autorisés. */
  var DEPART = [
    ['★', 'Retouches de la cuisine', ['Fenêtre et lampe interchangeables', 'Retirer la lampe verte', 'Horloge ronde blanche', 'Plus d\'horloges et de tableaux', 'Fauteuil bébé à table', 'Nouvelle icône de faim']],
    ['0', 'Présence en ligne', ['Voir l\'autre partout, en haut', 'Mode discret']],
    ['1', 'Bébé', ['+La patate bébé et ses tenues', '+Casque pour la musique', '+Doudou ours', 'Doudou âne', '+Doudou éléphant', 'Premier mot', 'Ses goûts : plats et chanson']],
    ['2', 'Les pièces', ['+La cuisine', '+Le ménage', '+Niveaux et envies', 'Le salon et ses jeux', 'La chambre, le dodo et l\'histoire du soir', 'La salle de bain et le soin']],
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

  var CSS = '#rmView{position:fixed;inset:0;z-index:9100;box-sizing:border-box;padding-top:var(--mz-top,54px);display:flex;flex-direction:column;background:linear-gradient(#ffc2bb 0,#ffeaf0 230px,#ffeaf0) no-repeat #ffeaf0;color:var(--gu-text)}' +
    'html[data-theme="dark"] #rmView{background:linear-gradient(#191215 0,#372b32 230px,#372b32 40%,#1f171b) no-repeat #1f171b}' +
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
    '.rm-annule{color:var(--gu-text)}' +
    '.rm-annule:not([hidden])+.rm-edit{margin-left:0}' +
    '.rm-page input{flex:1;min-width:0;border:0;background:none;color:inherit;font-family:inherit;font-size:16px;padding:6px 0;border-radius:0}' +
    '.rm-page textarea{flex:1;min-width:0;border:0;background:none;color:inherit;font-family:inherit;font-size:16px;line-height:1.3;padding:6px 0;resize:none;overflow:hidden;border-radius:0}' +
    '.rm-page button{border:0;background:none;padding:0;cursor:pointer;color:inherit;font-family:inherit;display:flex;align-items:center;justify-content:center;flex:none}' +
    '.rm-page button svg{width:17px;height:17px}' +
    '.rm-page .rm-prise{width:28px;height:34px;opacity:.4;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none}' +
    '.rm-page .rm-rond{width:30px;height:34px}' +
    '.rm-page .rm-rond i{width:20px;height:20px}' +
    '.rm-page .rm-x{width:30px;height:34px;opacity:.4}' +
    '.rm-page.ed{padding:12px 10px}' +
    '.rm-page.ed section+section{border-top:0}' +
    '.rm-page.ed h3{gap:6px;padding:2px 4px;border-radius:12px;background:rgba(128,128,128,.14)}' +
    '.rm-page.ed h3 input{font-weight:700;text-transform:uppercase;font-size:16px}' +
    '.rm-page.ed section{padding-bottom:10px}' +
    '.rm-page.ed ul{padding:0 4px;min-height:6px}' +
    '.rm-page.ed li{gap:6px;padding:0;border-bottom:1px solid rgba(128,128,128,.14)}' +
    '.rm-page .rm-plus{justify-content:flex-start;gap:6px;color:var(--gu-accent);font-size:13px;font-weight:600;padding:8px 0 4px 40px}' +
    '.rm-page .rm-etape{width:100%;height:44px;gap:8px;margin-bottom:12px;border-radius:14px;background:var(--gu-accent);color:var(--gu-card);font-size:15px;font-weight:700}' +
    '.rm-page .rm-porte{opacity:.55;outline:2px dashed var(--gu-accent);outline-offset:-2px;border-radius:12px}' +
    '.rm-page.tri ul,.rm-page.tri .rm-plus{display:none}' +
    '.rm-page.tri section{padding-bottom:6px}';

  function svg(d, l) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (l || 2.4) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; }
  var CROIX = svg('M6 6l12 12M18 6L6 18'), POIGNEE = svg('M5 8h14M5 12h14M5 16h14', 2), PLUS = svg('M12 5v14M5 12h14'),
      POUBELLE = svg('M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', 2);
  var lu = null, donnees, maj = null, peut = false, edition = false, avant = '';

  function depart() {
    return DEPART.map(function (e) {
      return { n: e[0], t: e[1], l: e[2].map(function (x) { var f = x.charAt(0) === '+'; return { x: f ? x.slice(1) : x, f: f }; }) };
    });
  }

  function rond(f) { return '<i>' + (f ? COCHE : '') + '</i>'; }

  /* numéros donnés par l'ordre (0, 1, 2…) ; l'étape « ★ » garde son étoile */
  function numeros() { var k = 0; return donnees.map(function (e) { return e.n === '★' ? '★' : String(k++); }); }

  /* les textes saisis sont posés par .value / textContent, jamais dans le HTML */
  function rendre() {
    var v = document.getElementById('rmView');
    if (!v) return;
    var page = v.querySelector('.rm-page'), liste = v.querySelector('.rm-liste'), y = liste.scrollTop, no = numeros();
    var poignee = '<button type="button" class="rm-prise" aria-label="Déplacer">' + POIGNEE + '</button>';
    page.classList.toggle('ed', edition);
    page.innerHTML = (edition ? '<button type="button" class="rm-etape" data-a="etape">' + PLUS + 'Nouvelle étape</button>' : '') +
      donnees.map(function (e) {
        var lignes = e.l.map(function (t) {
          return '<li class="' + (t.f ? 'ok' : '') + '">' + (edition
            ? poignee + '<button type="button" class="rm-rond" data-a="coche" aria-label="Fait">' + rond(t.f) + '</button><textarea rows="1" maxlength="120" aria-label="Tâche" placeholder="Tâche"></textarea><button type="button" class="rm-x" data-a="retire" aria-label="Retirer">' + CROIX + '</button>'
            : rond(t.f) + '<span></span>') + '</li>';
        }).join('');
        var titre = edition
          ? poignee + '<span class="rm-no"></span><input maxlength="60" aria-label="Étape" placeholder="Nom de l\'étape"><button type="button" class="rm-x" data-a="jette" aria-label="Supprimer l\'étape">' + POUBELLE + '</button>'
          : '<span class="rm-no"></span><span class="rm-t"></span><span class="rm-nb">' + e.l.filter(function (t) { return t.f; }).length + ' / ' + e.l.length + '</span>';
        return '<section><h3>' + titre + '</h3><ul>' + lignes + '</ul>' +
          (edition ? '<button type="button" class="rm-plus" data-a="ajoute">' + PLUS + 'Tâche</button>' : '') + '</section>';
      }).join('');
    page.querySelectorAll('section').forEach(function (s, i) {
      var e = donnees[i];
      s._o = e;
      s.querySelector('.rm-no').textContent = no[i];
      if (edition) s.querySelector('h3 input').value = e.t;
      else s.querySelector('.rm-t').textContent = e.t;
      s.querySelectorAll('li').forEach(function (li, j) {
        li._o = e.l[j];
        if (edition) { var c = li.querySelector('textarea'); c.value = e.l[j].x; ajuster(c); }
        else li.querySelector('span').textContent = e.l[j].x;
      });
    });
    liste.scrollTop = y;
    v.querySelector('.rm-annule').hidden = !edition;
    var b = v.querySelector('.rm-ok');
    b.hidden = !peut;
    b.textContent = edition ? 'Enregistrer' : 'Modifier';
    v.querySelector('.rm-maj').textContent = maj ? 'À jour au ' + new Date(maj).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '';
  }

  function toast(m) { if (typeof window.showToast === 'function') window.showToast(m); else alert(m); }

  /* avancement montré sur le bouton de la page Nouveautés (app-nouveautes.js) */
  function dire(l) { document.dispatchEvent(new CustomEvent('yam-roadmap', { detail: l })); }
  window.yamRoadmapLire = function () {
    dire(lu || depart());
    fetch(SB_URL + '/rest/v1/yam_roadmap?id=eq.1&select=contenu', { headers: sb2Headers() })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (l) { if (l[0] && l[0].contenu) dire(lu = l[0].contenu); })
      .catch(function () {});
  };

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
    var no = numeros();
    var propre = donnees.map(function (e, i) {
      return { n: no[i], t: e.t.trim(), l: e.l.filter(function (t) { return t.x.trim(); }) };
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
        donnees = propre; maj = l[0].maj; edition = false; rendre(); dire(lu = JSON.parse(JSON.stringify(propre)));
      })
      .catch(function () { toast('Enregistrement impossible'); })
      .then(function () { bouton.disabled = false; });
  }

  function clic(e) {
    var b = e.target.closest('button');
    if (!b) return;
    var annule = b.classList.contains('rm-annule');
    if (annule || b.classList.contains('mz-back')) {
      if (!edition) { fermer(); return; }
      if (JSON.stringify(donnees) !== avant && !confirm('Quitter sans enregistrer ?')) return;
      donnees = JSON.parse(avant); edition = false; rendre();
      return;
    }
    if (b.classList.contains('rm-ok')) {
      if (edition) enregistrer(b); else { avant = JSON.stringify(donnees); edition = true; rendre(); }
      return;
    }
    var a = b.getAttribute('data-a'), s = b.closest('section');
    if (!a) return;
    if (a === 'etape') {
      donnees.splice(donnees[0] && donnees[0].n === '★' ? 1 : 0, 0, { n: '', t: '', l: [] });
      rendre(); viser([].filter.call(document.querySelectorAll('#rmView h3 input'), function (c) { return !c.value; })[0]);
      return;
    }
    var et = s._o;
    if (a === 'ajoute') {
      et.l.push({ x: '', f: false });
      rendre(); viser(document.querySelectorAll('#rmView section')[donnees.indexOf(et)].querySelector('li:last-child textarea'));
      return;
    }
    if (a === 'jette') {
      if (et.l.length && !confirm('Supprimer « ' + (et.t || 'cette étape') + ' » et ses tâches ?')) return;
      donnees.splice(donnees.indexOf(et), 1);
    } else {
      var t = b.closest('li')._o;
      if (a === 'retire') et.l.splice(et.l.indexOf(t), 1); else t.f = !t.f;
    }
    rendre();
  }

  function ajuster(c) { c.style.height = 'auto'; c.style.height = c.scrollHeight + 'px'; }

  function viser(c) { if (c) { c.focus(); c.scrollIntoView({ block: 'center' }); } }

  function saisie(e) {
    var li = e.target.closest('li'), s = e.target.closest('section');
    if (li) { li._o.x = e.target.value.replace(/\n/g, ' '); ajuster(e.target); }
    else if (s) s._o.t = e.target.value;
  }

  /* glisser par la poignée : l'élément suit le doigt, les données sont relues à la fin */
  function prendre(ev) {
    var p = ev.target.closest('.rm-prise');
    if (!p) return;
    ev.preventDefault();
    var v = document.getElementById('rmView'), page = v.querySelector('.rm-page'), liste = v.querySelector('.rm-liste');
    var el = p.closest('li') || p.closest('section'), etape = el.tagName === 'SECTION';
    if (document.activeElement) document.activeElement.blur();
    var haut = el.getBoundingClientRect().top;
    if (etape) { page.classList.add('tri'); liste.scrollTop += el.getBoundingClientRect().top - haut; }
    el.classList.add('rm-porte');
    var y = ev.clientY, image = 0;

    function placer() {
      var secs = [].slice.call(page.querySelectorAll('section'));
      if (etape) {
        var apres = secs.filter(function (s) { var r = s.getBoundingClientRect(); return s !== el && y < r.top + r.height / 2; })[0];
        if (apres) page.insertBefore(el, apres); else page.appendChild(el);
        return;
      }
      var cible = secs.filter(function (s) { return y < s.getBoundingClientRect().bottom; })[0] || secs[secs.length - 1];
      var ul = cible.querySelector('ul');
      var suivant = [].filter.call(ul.children, function (li) { var r = li.getBoundingClientRect(); return li !== el && y < r.top + r.height / 2; })[0];
      ul.insertBefore(el, suivant || null);
    }
    function defiler() {
      var r = liste.getBoundingClientRect(), d = y < r.top + 60 ? -9 : y > r.bottom - 60 ? 9 : 0;
      if (d) { liste.scrollTop += d; placer(); }
      image = requestAnimationFrame(defiler);
    }
    function bouger(e) { y = e.clientY; placer(); }
    function lacher() {
      cancelAnimationFrame(image);
      window.removeEventListener('pointermove', bouger);
      window.removeEventListener('pointerup', lacher);
      window.removeEventListener('pointercancel', lacher);
      donnees = [].map.call(page.querySelectorAll('section'), function (s) {
        s._o.l = [].map.call(s.querySelectorAll('li'), function (li) { return li._o; });
        return s._o;
      });
      page.classList.remove('tri');
      rendre();
    }
    window.addEventListener('pointermove', bouger);
    window.addEventListener('pointerup', lacher);
    window.addEventListener('pointercancel', lacher);
    image = requestAnimationFrame(defiler);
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
    /* comme le Journal : la page commence sous l'en-tête réel (iOS en session fraîche le décale d'environ 59 px) */
    var hd = document.getElementById('yamMainHeader');
    if (hd) v.style.setProperty('--mz-top', Math.round(hd.getBoundingClientRect().bottom) + 'px');
    v.innerHTML = '<div class="mz-top"><button type="button" class="mz-back" aria-label="Retour" style="padding:0;flex:none;">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<div class="mz-title">Road map</div><button type="button" class="rm-edit rm-annule" hidden>Annuler</button><button type="button" class="rm-edit rm-ok" hidden></button></div>' +
      '<div class="rm-liste"><p class="rm-maj"></p><div class="rm-page"></div></div>';
    v.addEventListener('click', clic);
    v.addEventListener('input', saisie);
    v.addEventListener('pointerdown', prendre);
    v.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); e.target.blur(); } });
    document.body.appendChild(v);
    rendre();
    charger();
  }

  var style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  /* bouton « Road map » de la page Nouveautés (app-nouveautes.js), clic capté ici */
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('#rmOpen')) ouvrir();
  });
  /* Paramètres ou autre onglet ouverts depuis l'en-tête : la page se ferme, sinon elle les recouvre */
  new MutationObserver(function () {
    var h = document.documentElement;
    if (document.getElementById('rmView') && (h.hasAttribute('data-yam-settings') || (h.getAttribute('data-yam-tab') || 'home') !== 'home')) fermer();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-yam-settings', 'data-yam-tab'] });
})();
