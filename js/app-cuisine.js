/* ============================================================
   app-cuisine.js — la cuisine de la patate (onglet « Cuisine » du salon, js/app-maison-labo.js)
   Faim, repas, pièces, meubles à emplacements fixes, phrases de l'IA gardées en réserve.
   Serveur : fonctions patate_etat / patate_nourrir, tables patate_meubles / patate_besoins (backend-prive/cuisine-*.sql).
   Positions de la scène : celles des maquettes validées (écran 393 x 852).
   ============================================================ */
(function () {
  'use strict';
  var IMG = 'assets/cuisine/';
  var PLATS = [
    { id: 'bouillie', nom: 'Bouillie', img: 'repas-base', prix: 0 },
    { id: 'soupe', nom: 'Soupe', img: 'soupe-douce', prix: 3 },
    { id: 'puree', nom: 'Purée', niv: 2 },
    { id: 'riz', nom: 'Riz au lait', niv: 5 },
    { id: 'crepe', nom: 'Crêpe', niv: 8 }
  ];
  /* meubles : image, taille (tri de l'édition), largeur et hauteur à l'écran */
  var MEUBLES = {
    horloge: { nom: 'Horloge', img: 'horloge', t: 'petit', w: 50, h: 50 },
    tabouret: { nom: 'Tabouret', img: 'tabouret', t: 'petit', w: 56, h: 62 },
    miel: { nom: 'Miel', img: 'pot-miel', t: 'petit', w: 33, h: 46 },
    etagere: { nom: 'Étagère', img: 'etagere', t: 'moyen', w: 105, h: 51 },
    panier: { nom: 'Panier', img: 'panier', t: 'moyen', w: 86, h: 82 },
    lampe: { nom: 'Lampe', img: 'lampe', t: 'moyen', w: 60, h: 111 },
    table: { nom: 'Table', img: 'table', t: 'grand', w: 215, h: 102 },
    plan: { nom: 'Plan', img: 'plan-travail', t: 'grand', w: 130, h: 93 }
  };
  /* places : centre x, bas y (repère 393 x 852) et meubles acceptés */
  var PLACES = {
    'mur-petit': { x: 181, y: 288, ok: ['horloge'] },
    'mur-moyen-1': { x: 83, y: 372, ok: ['etagere'] },
    'mur-moyen-2': { x: 312, y: 383, ok: ['etagere'] },
    'plafond': { x: 276, y: 320, ok: ['lampe'] },
    'sol-grand-1': { x: 83, y: 496, ok: ['table', 'plan'] },
    'sol-grand-2': { x: 276, y: 498, ok: ['table', 'plan'] },
    'sur-meuble': { x: 55, y: 418, ok: ['miel'] },   /* suit le plan de travail */
    'sol-petit': { x: 48, y: 624, ok: ['tabouret'] },
    'sol-moyen': { x: 332, y: 625, ok: ['panier'] }
  };
  var W = 393, YAM_X = 185, YAM_PIEDS = 616;

  var I = {
    crayon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 20l1.2-4.6L15.6 5l3.4 3.4L8.6 18.8z"/><path d="M16.8 3.8a1.6 1.6 0 0 1 2.3 0l1.1 1.1a1.6 1.6 0 0 1 0 2.3l-.3.3-3.4-3.4z"/></svg>',
    piece: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#fac446" stroke="#be821e" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="none" stroke="#be821e" stroke-width="1.6"/></svg>',
    faim: '<svg class="cui-ico" viewBox="0 0 32 32" aria-hidden="true">' +   /* pilon de poulet : os en bas à gauche, viande en haut à droite */
      '<g stroke="#7a3f28" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">' +
      '<path d="M12.5 17.5 8 22c-2-1-4.6.2-4.6 2.600 0 1.600 1.200 2.600 2.800 2.600 0 1.700 1.100 2.800 2.600 2.800 2.400 0 3.500-2.600 2.500-4.600l4.400-4.400z" fill="#fff3df"/>' +
      '<path d="M19.500 3c5.200 0 9.500 4.100 9.500 9.300 0 6.200-6.300 10.200-11.200 9.900-2-.1-2.900-.6-4.200-1.900l-1.900-1.900c-1.300-1.300-1.800-2.300-1.900-4.200C9.500 9.300 13.300 3 19.500 3z" fill="#d9823f"/>' +
      '</g><path d="M14 11.500c1-2.800 3-4.600 5.800-4.900" fill="none" stroke="#f6b878" stroke-width="2.400" stroke-linecap="round"/></svg>',
    cadenas: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 10V8a5 5 0 0 1 10 0v2h.5A1.5 1.5 0 0 1 19 11.500v7a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 5 18.500v-7A1.500 1.500 0 0 1 6.500 10zm2.200 0h5.600V8a2.800 2.800 0 0 0-5.600 0z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    croix: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    coche: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l4.500 4.500L19 7"/></svg>'
  };

  var el = null, secours = null;
  var ouverte = false, edition = false, taille = 'moyen', choisi = null, plat = null, occupe = false;
  var etat = null;        /* {faim, t (heure serveur), pieces, fuseau} */
  var decal = 0;          /* heure serveur - heure du téléphone */
  var poses = {};         /* place -> meuble */
  var tick = null, rt = false, bulleT = null;

  function user() { return typeof yamGetUser === 'function' ? yamGetUser() : null; }
  function cid() { var u = user(); return u ? u.couple_id : null; }
  function q(s) { return el.querySelector(s); }
  function toast(t) { if (window.showToast) window.showToast(t, 'soon', 2200); }
  function maintenant() { return Date.now() + decal; }

  /* ---------- heure de la patate (son fuseau) ---------- */
  var fmt = null, fmtTz = '';
  function heure(t) {
    var tz = (etat && etat.fuseau) || 'Europe/Paris';
    if (tz !== fmtTz) { fmtTz = tz; fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: tz }); }
    return parseInt(fmt.format(new Date(t)), 10);
  }
  function nuit() { var h = heure(maintenant()); return h >= 22 || h < 8; }
  function faim() {   /* faim du serveur, vidée depuis : 100 en 12 h éveillées, gelée la nuit */
    if (!etat) return 0;
    var fin = maintenant(), pas = 300000, t = etat.t, eveil = 0;
    if (fin - t > 3 * 86400000) return 0;
    while (t < fin) { var d = Math.min(pas, fin - t), h = heure(t); if (h >= 8 && h < 22) eveil += d; t += d; }
    return Math.max(0, etat.faim - eveil / 3600000 * 100 / 12);
  }

  /* ---------- serveur ---------- */
  function rpc(nom, corps) {
    return yamFetchOk(SB_URL + '/rest/v1/rpc/' + nom, { method: 'POST', headers: sb2Headers(), body: JSON.stringify(corps || {}) })
      .then(function (r) { return r.json(); });
  }
  function charger() {
    var c = cid(); if (!c) return;
    var tz = null; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
    rpc('patate_etat', { p_fuseau: tz }).then(function (d) {
      var t = Date.parse(d.maintenant); decal = t - Date.now();
      etat = { faim: d.faim, t: t, pieces: d.pieces, fuseau: d.fuseau };
      if (!plat) plat = d.pieces >= 3 ? 'soupe' : 'bouillie';
      return sb2Fetch('patate_meubles', 'couple_id=eq.' + encodeURIComponent(c) + '&select=place,meuble');
    }).then(function (rows) {
      if (Array.isArray(rows)) { poses = {}; rows.forEach(function (r) { if (PLACES[r.place] && MEUBLES[r.meuble]) poses[r.place] = r.meuble; }); }
      rendre();
    }).catch(function (e) { console.warn('[cuisine]', e && e.message); if (ouverte) toast('Cuisine indisponible'); });
  }
  function ecouter() {
    var c = cid(); if (rt || !c || !window._yamRT) return; rt = true;
    var maj = function () { if (ouverte && !occupe) charger(); };
    try {
      var ch = window._yamRT.channel('cuisine_' + c);
      ['patate_besoins', 'patate_meubles'].forEach(function (t) {
        ch.on('postgres_changes', { event: '*', schema: 'public', table: t, filter: 'couple_id=eq.' + c }, maj);
      });
      ch.subscribe();
    } catch (e) { rt = false; }
  }

  /* ---------- meubles ---------- */
  function placeDe(m) { for (var p in poses) if (poses[p] === m) return p; return null; }
  function placesPour(m) {
    return Object.keys(PLACES).filter(function (p) { return PLACES[p].ok.indexOf(m) >= 0 && (p !== 'sur-meuble' || placeDe('plan')); });
  }
  function boite(place, m) {   /* rectangle du meuble posé à cette place, gardé dans l'écran */
    var o = MEUBLES[m], x = PLACES[place].x, y = PLACES[place].y;
    if (place === 'sur-meuble') {
      var pp = placeDe('plan'); if (pp) { var b = boite(pp, 'plan'); x = b.x + b.w / 2 - 28; y = b.y + 15; }
    }
    x = Math.max(o.w / 2 + 4, Math.min(W - o.w / 2 - 4, x));
    return { x: x - o.w / 2, y: y - o.h, w: o.w, h: o.h };
  }
  function enregistrer(retires, ajouts) {
    var c = 'couple_id=eq.' + encodeURIComponent(cid());
    var suite = Promise.all(retires.map(function (m) { return sb2Delete('patate_meubles', c + '&meuble=eq.' + m); }));
    ajouts.forEach(function (a) {
      suite = suite.then(function () { return sb2Delete('patate_meubles', c + '&place=eq.' + a.place); })
        .then(function () { return sb2Post('patate_meubles', { couple_id: cid(), place: a.place, meuble: a.meuble }); })
        .then(function (r) { if (!Array.isArray(r)) throw new Error('refus'); });
    });
    suite.catch(function () { toast('Changement non enregistré'); charger(); });
  }
  function poser(place, m) {
    var avant = placeDe(m), dessous = poses[place], retires = [m], ajouts = [{ place: place, meuble: m }];
    if (avant === place) return;
    if (avant) delete poses[avant];
    if (dessous) retires.push(dessous);
    poses[place] = m;
    if (!placeDe('plan') && placeDe('miel')) { delete poses['sur-meuble']; retires.push('miel'); }
    enregistrer(retires, ajouts);
  }
  function retirer(m) {
    var p = placeDe(m); if (!p) return;
    delete poses[p];
    var r = [m];
    if (m === 'plan' && placeDe('miel')) { delete poses['sur-meuble']; r.push('miel'); }
    enregistrer(r, []);
  }

  /* ---------- écran ---------- */
  function construire(hote) {
    el = document.createElement('div'); el.id = 'cuiPage';
    el.innerHTML =
      '<div class="cui-fond"></div>' +
      '<div class="cui-scene">' +
        '<img class="cui-fen" alt="">' +
        '<div class="cui-meubles"></div>' +
        '<img class="cui-plat" alt="">' +
        '<div class="cui-slot"></div>' +
      '</div>' +
      '<div class="cui-nuit"></div>' +
      '<div class="cui-scene">' +
        '<img class="cui-fen cui-fen-n" alt="">' +
        '<div class="cui-dessus"></div>' +
      '</div>' +
      '<div class="cui-bulle" hidden></div>' +
      '<div class="cui-haut">' +
        '<div class="cui-solde" aria-label="Pièces">' + I.piece + '<b></b></div>' +
        '<button type="button" class="cui-rond cui-crayon" data-a="edition" aria-label="Modifier la pièce">' + I.crayon + '</button>' +
      '</div>' +
      '<div class="cui-bas"></div>';
    el.addEventListener('click', clic);
    if ('MutationObserver' in window) new MutationObserver(function () { if (ouverte) rendreScene(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    hote.appendChild(el);
    window.addEventListener('resize', ajuster);
  }

  function rendreScene() {
    var n = nuit(), m = q('.cui-meubles'), html = '', p;
    var sombre = n || document.documentElement.getAttribute('data-theme') === 'dark';
    el.classList.toggle('nuit', sombre);
    var page = el.closest('.mzl-page'); if (page) page.classList.toggle('cui-sombre', sombre);   /* entête et barre du haut assortis */
    var fen = el.querySelectorAll('.cui-fen');
    fen[0].src = fen[1].src = IMG + (n ? 'fenetre-nuit' : 'fenetre-jour') + '.webp';
    var ordre = Object.keys(PLACES);
    ordre.forEach(function (pl) {
      var me = poses[pl]; if (!me || !etat) return;
      var b = boite(pl, me);
      if (/^sol/.test(pl)) html += '<i class="cui-ombre" style="left:' + b.x + 'px;top:' + (b.y + b.h - 8) + 'px;width:' + b.w + 'px"></i>';
      html += '<img class="cui-m" data-m="' + me + '" alt="' + MEUBLES[me].nom + '" src="' + IMG + MEUBLES[me].img + '.webp" style="left:' + b.x + 'px;top:' + b.y + 'px;width:' + b.w + 'px;height:' + b.h + 'px">';
    });
    m.innerHTML = html;
    /* le plat choisi attend sur la table (par terre devant Yam si elle est rangée) */
    var img = q('.cui-plat'), d = PLATS.filter(function (x) { return x.id === plat; })[0];
    if (d && d.img && !occupe) {
      var t = placeDe('table'), bt = t ? boite(t, 'table') : null;
      img.src = IMG + d.img + '.webp'; img.hidden = false;
      var cx = bt ? bt.x + bt.w / 2 - 1 : 260, bas = bt ? bt.y + 17 : 616;
      img.style.left = (cx - 20) + 'px'; img.style.top = (bas - 42) + 'px';
    } else img.hidden = true;
    q('.cui-nuit').classList.toggle('sans-lampe', !placeDe('lampe'));
    /* édition : voile, places allumées, croix */
    var dessus = q('.cui-dessus'); html = '';
    if (edition && choisi) {
      html += '<div class="cui-voile" data-a="lacher"></div>';
      var ici = placeDe(choisi);
      placesPour(choisi).forEach(function (pl) {
        if (pl === ici) return;
        var b = boite(pl, choisi);
        html += '<button type="button" class="cui-place' + (ici ? ' autre' : '') + '" data-a="place" data-p="' + pl + '" aria-label="Poser ici" style="' + rect(b, 6) + '">' + (ici ? '' : '<i>' + I.plus + '</i>') + '</button>';
      });
      if (ici) {
        var bi = boite(ici, choisi), o = MEUBLES[choisi];
        html += '<div class="cui-lu" style="' + rect(bi, 6) + '"></div>' +
          '<img class="cui-m" alt="" src="' + IMG + o.img + '.webp" style="left:' + bi.x + 'px;top:' + bi.y + 'px;width:' + bi.w + 'px;height:' + bi.h + 'px">' +
          '<button type="button" class="cui-x" data-a="retirer" aria-label="Retirer" style="left:' + Math.min(W - 34, bi.x + bi.w - 10) + 'px;top:' + (bi.y - 22) + 'px">' + I.croix + '</button>';
      }
    } else if (edition) {   /* rien d'assombri : on peut toucher un meuble posé */
      for (p in poses) html += '<button type="button" class="cui-zone" data-a="objet" data-m="' + poses[p] + '" aria-label="' + MEUBLES[poses[p]].nom + '" style="' + rect(boite(p, poses[p]), 0) + '"></button>';
    }
    dessus.innerHTML = html;
  }
  function rect(b, plus) {   /* au moins 44 px pour le doigt */
    var w = Math.max(44, b.w + plus * 2), h = Math.max(44, b.h + plus * 2);
    var g = b.x + b.w / 2 - w / 2, d = Math.min(W - 3, g + w);   /* le cadre reste dans la pièce */
    g = Math.max(3, g); w = d - g;
    return 'left:' + g + 'px;top:' + (b.y + b.h / 2 - h / 2) + 'px;width:' + w + 'px;height:' + h + 'px';
  }

  function rendreBas() {
    var bas = q('.cui-bas'), html = '';
    if (!edition) {
      var f = Math.round(faim());
      html = '<div class="cui-rang">' +
          '<div class="cui-jauge" role="meter" aria-label="Faim" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + f + '">' + I.faim + '<span><i style="width:' + f + '%"></i></span></div>' +
          '<button type="button" class="cui-nourrir" data-a="nourrir"' + (occupe || !etat ? ' disabled' : '') + '>Nourrir</button>' +
        '</div><div class="cui-panneau cui-plats">';
      PLATS.forEach(function (d) {
        html += '<button type="button" class="cui-d' + (d.id === plat ? ' on' : '') + (d.niv ? ' ferme' : '') + '" data-a="plat" data-d="' + d.id + '">' +
          '<span class="rd">' + (d.img ? '<img alt="" src="' + IMG + d.img + '.webp">' : I.cadenas) + '</span>' +
          '<span class="nm">' + d.nom + '</span>' +
          '<span class="px">' + (d.niv ? 'Niv. ' + d.niv : d.prix ? d.prix + ' ' + I.piece : 'Gratuit') + '</span></button>';
      });
      html += '</div>';
    } else {
      html = '<div class="cui-panneau cui-objets"><div class="cui-tris">';
      ['petit', 'moyen', 'grand'].forEach(function (t) {
        html += '<button type="button" class="' + (t === taille ? 'on' : '') + '" data-a="taille" data-t="' + t + '">' + t.charAt(0).toUpperCase() + t.slice(1) + '</button>';
      });
      html += '</div><div class="cui-liste">';
      Object.keys(MEUBLES).forEach(function (m) {
        var o = MEUBLES[m]; if (o.t !== taille) return;
        var gris = !placesPour(m).length;
        html += '<button type="button" class="cui-o' + (m === choisi ? ' on' : '') + '" data-a="objet" data-m="' + m + '"' + (gris ? ' disabled' : '') + '>' +
          '<span class="rd"><img alt="" src="' + IMG + o.img + '.webp">' + (placeDe(m) ? '<i>' + I.coche + '</i>' : '') + '</span><span class="nm">' + o.nom + '</span></button>';
      });
      html += '</div></div>';
    }
    bas.innerHTML = html;
  }
  function rendre() {
    if (!el || !ouverte) return;
    el.classList.toggle('edition', edition);
    q('.cui-solde b').textContent = etat ? etat.pieces : '';
    var c = q('.cui-crayon');
    c.classList.toggle('ok', edition);
    c.innerHTML = edition ? 'OK' : I.crayon;
    c.setAttribute('aria-label', edition ? 'Terminer' : 'Modifier la pièce');
    rendreScene(); rendreBas(); ajuster();
  }
  function ajuster() {   /* la scène garde les proportions des maquettes ; tout est placé depuis le haut (piège iOS) */
    if (!el || !ouverte) return;
    var sb = parseFloat(getComputedStyle(el).paddingBottom) || 0;
    var w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    var haut = h - sb - 160, k = Math.max(0.55, Math.min(w / W, (haut - 44) / 443, 1.4));   /* 205 (haut des objets) à 648 */
    var x = (w - W * k) / 2, y = haut - 648 * k;
    [].forEach.call(el.querySelectorAll('.cui-scene'), function (sc) { sc.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')'; });
    el.style.setProperty('--sol', Math.round(y + 450 * k) + 'px');
    el.style.setProperty('--plinthe', Math.round(7 * k) + 'px');
    el.style.setProperty('--latte', Math.round(40 * k) + 'px');
    var lp = placeDe('lampe');   /* halo de nuit : sous la lampe */
    el.style.setProperty('--hx', Math.round(x + (lp ? PLACES[lp].x : 196) * k) + 'px');
    el.style.setProperty('--hy', Math.round(y + 380 * k) + 'px');
    el.style.setProperty('--hr', Math.round(360 * k) + 'px');
    q('.cui-bas').style.top = (edition ? h - sb - 162 : haut) + 'px';
    q('.cui-bulle').style.top = Math.round(y + 448 * k) + 'px';
  }

  /* ---------- actions ---------- */
  function clic(e) {
    var b = e.target.closest ? e.target.closest('[data-a]') : null;
    e.stopPropagation();
    if (!b || !el.contains(b)) return;
    var a = b.getAttribute('data-a');
    if (a === 'edition') { edition = !edition; choisi = null; bulle(''); rendre(); return; }
    if (a === 'plat') {
      var d = PLATS.filter(function (x) { return x.id === b.getAttribute('data-d'); })[0];
      if (d.niv) { toast('Au niveau ' + d.niv); return; }
      plat = d.id; rendre(); return;
    }
    if (a === 'nourrir') { nourrir(); return; }
    if (a === 'taille') { taille = b.getAttribute('data-t'); choisi = null; rendre(); return; }
    if (a === 'objet') {
      var m = b.getAttribute('data-m');
      choisi = choisi === m ? null : m;
      if (choisi) taille = MEUBLES[m].t;
      rendre(); return;
    }
    if (a === 'lacher') { choisi = null; rendre(); return; }
    if (a === 'place') { poser(b.getAttribute('data-p'), choisi); rendre(); return; }
    if (a === 'retirer') { retirer(choisi); choisi = null; rendre(); }
  }
  function nourrir() {
    var d = PLATS.filter(function (x) { return x.id === plat; })[0];
    if (occupe || !etat || !d || d.niv) return;
    occupe = true; bulle(''); rendreBas();
    var depart = q('.cui-plat');
    rpc('patate_nourrir', { p_plat: d.id }).then(function (r) {
      etat.faim = r.faim; etat.t = maintenant(); etat.pieces = r.pieces;
      if (!r.ok) {
        occupe = false; rendre();
        if (r.raison === 'pieces') toast('Pas assez de pièces');
        else { var p = phrase('rassasiee'); if (p) bulle(p); else toast('Yam n’a plus faim'); }
        return;
      }
      manger(depart, function () {
        occupe = false;
        reagir(d.id);
        if (r.gagne > 0) gain(r.gagne);
        rendre();
      });
      rendreBas(); q('.cui-solde b').textContent = r.pieces;
    }).catch(function (e) {
      occupe = false; rendre(); toast((e && e.message) || 'Connexion impossible');
    });
  }
  function manger(img, fin) {   /* le plat va à la bouche, trois bouchées */
    if (!img.animate || img.hidden) { fin(); return; }
    var dx = YAM_X - 20 - parseFloat(img.style.left), dy = YAM_PIEDS - 66 - parseFloat(img.style.top);
    var pos = function (s, o) { return { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')', opacity: o }; };
    img.classList.add('devant');
    var a = img.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 0 },
      Object.assign(pos(1.15, 1), { offset: 0.3 }), Object.assign(pos(0.95, 1), { offset: 0.45 }),
      Object.assign(pos(1, 1), { offset: 0.55 }), Object.assign(pos(0.65, 1), { offset: 0.67 }),
      Object.assign(pos(0.7, 1), { offset: 0.76 }), Object.assign(pos(0.35, 1), { offset: 0.88 }),
      Object.assign(pos(0.1, 0), { offset: 1 })
    ], { duration: 1500, easing: 'ease-in-out' });
    var s = q('.cui-slot');
    s.classList.add('mache');
    a.onfinish = function () { s.classList.remove('mache'); img.classList.remove('devant'); img.hidden = true; fin(); };
  }
  function reagir(id) {
    var p3 = window.yamP3d;
    if (p3) {
      if (id === 'bouillie' && p3.jouer) { p3.jouer('regard_bas'); setTimeout(function () { p3.jouer('expr_sourire'); }, 1100); }
      else if (p3.joie) p3.joie();
    }
    var t = phrase(id); if (t) bulle(t);
  }
  function bulle(t) {
    if (!el) return;
    var b = q('.cui-bulle'); clearTimeout(bulleT);
    b.textContent = t; b.hidden = !t;
    if (t) bulleT = setTimeout(function () { b.hidden = true; }, 5000);
  }
  function gain(n) {
    var s = q('.cui-solde'), g = document.createElement('em');
    g.textContent = '+' + n; s.appendChild(g);
    setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 1600);
  }

  /* ---------- phrases de l'IA : réserve par situation, chaque phrase servie UNE fois ---------- */
  var SITU = ['bouillie', 'soupe', 'rassasiee'], enCours = false, dernier = 0;
  function cle() { return 'yam_cui_phrases_' + cid(); }
  function reserve() {
    var r = null; try { r = JSON.parse(localStorage.getItem(cle()) || 'null'); } catch (e) {}
    r = r || {}; SITU.concat('dites').forEach(function (k) { if (!Array.isArray(r[k])) r[k] = []; });
    return r;
  }
  function garder(r) { try { localStorage.setItem(cle(), JSON.stringify(r)); } catch (e) {} }
  function phrase(s) {
    var r = reserve(), t = r[s].shift() || '';
    if (t) { r.dites.push(t); r.dites = r.dites.slice(-30); garder(r); }
    remplir();
    return t;
  }
  function debut(t) { return String(t).toLowerCase().replace(/[^a-z0-9à-ÿ ]+/g, ' ').trim().split(/\s+/).slice(0, 3).join(' '); }
  function caractere() {   /* petit ADN du couple : le même d'un jour à l'autre, différent d'un couple à l'autre */
    var c = String(cid()), h = 0, i;
    for (i = 0; i < c.length; i++) h = (h * 31 + c.charCodeAt(i)) >>> 0;
    var t = ['espiègle', 'rêveuse', 'théâtrale', 'câline', 'curieuse', 'gourmande et un peu fière'];
    var o = ['les nuages', 'les cailloux ronds', 'les chaussettes', 'les escargots', 'la pluie', 'les boutons', 'les cabanes', 'la lune'];
    return { trait: t[h % t.length], manie: o[(h >>> 4) % o.length] };
  }
  function remplir() {
    var r = reserve();
    if (enCours || !cid() || Date.now() - dernier < 600000 || SITU.every(function (s) { return r[s].length > 1; })) return;
    enCours = true; dernier = Date.now();
    var c = caractere();
    var prompt = 'Tu écris les répliques de Yam, une petite patate vivante élevée par un couple. Yam est une jeune enfant : phrases très courtes, simples, à la première personne, adressées à la personne qui la nourrit (sans dire son prénom).\n' +
      'Caractère : ' + c.trait + '. Petite manie, à évoquer rarement : ' + c.manie + '.\n' +
      'Situations :\n- "bouillie" : on lui donne sa bouillie toute simple, elle remercie, un peu déçue (6 répliques).\n' +
      '- "soupe" : on lui donne une soupe douce à la courge, elle se régale (6 répliques).\n' +
      '- "rassasiee" : on veut la nourrir mais elle n\'a plus faim (4 répliques).\n' +
      'Règles : 3 à 10 mots par réplique, aucun emoji, aucun reproche, aucun fait inventé sur le couple, chaque réplique commence différemment.\n' +
      (r.dites.length ? 'Ne reprends ni les débuts ni les mots forts de ces répliques déjà dites : ' + r.dites.join(' | ') + '\n' : '') +
      'Réponds UNIQUEMENT avec un objet JSON valide : {"bouillie":[...],"soupe":[...],"rassasiee":[...]}';
    yamFetchOk(SB_URL + '/functions/v1/gemini-suggest', { method: 'POST', headers: sb2Headers(), body: JSON.stringify({ prompt: prompt }) }, 30000)
      .then(function (x) { return x.json(); })
      .then(function (d) {
        var m = String(d.text || '').match(/\{[\s\S]*\}/); if (!m) return;
        var j = JSON.parse(m[0]), res = reserve(), vus = {};
        res.dites.forEach(function (t) { vus[debut(t)] = 1; });
        SITU.forEach(function (s) {
          (Array.isArray(j[s]) ? j[s] : []).forEach(function (t) {
            if (typeof t !== 'string' || !t.trim() || t.length > 90 || vus[debut(t)]) return;
            vus[debut(t)] = 1; res[s].push(t.trim());
          });
          res[s] = res[s].slice(-8);
        });
        garder(res);
      }).catch(function () {}).then(function () { enCours = false; });
  }

  /* ---------- ouverture / fermeture ---------- */
  function ouvrir(o) {   /* o : hote (la vue du salon), placer3d(el), secours (patate dessinée) */
    if (!el) construire(o.hote);
    ouverte = true; edition = false; choisi = null; occupe = false;
    el.classList.add('active');
    var s = q('.cui-slot');
    if (secours && secours.parentNode === s) s.removeChild(secours);
    if (!(o.placer3d && o.placer3d(s))) { secours = o.secours || null; if (secours) s.appendChild(secours); }
    rendre(); charger(); ecouter(); remplir();
    clearInterval(tick);
    tick = setInterval(function () { if (ouverte && !occupe && !document.hidden) { rendreScene(); if (!edition) rendreBas(); } }, 60000);
  }
  function fermer() {
    if (!ouverte) return;
    ouverte = false; clearInterval(tick); bulle('');
    el.classList.remove('active');
    var page = el.closest('.mzl-page'); if (page) page.classList.remove('cui-sombre');
  }
  window.yamCuisine = { ouvrir: ouvrir, fermer: fermer };
})();
