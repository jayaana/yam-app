/* ============================================================
   app-papiers.js — papiers peints du salon et de la cuisine (dessinés d'après reference-gemini/papiers-peints-planche-1.png).
   Un motif = quelques dessins centrés sur 0 (unités du mur), répétés sur un réseau exact ; l'appelant donne la projection du mur.
   yamPapiers.plus : ceux de la boutique, dans l'ordre des NUMÉROS enregistrés pour le couple, à la suite des couleurs d'origine de chaque pièce ; ajouter à la fin, ne jamais changer l'ordre.
   ============================================================ */
(function () {
  'use strict';
  function rd(x, y, r) { return 'M' + (x - r).toFixed(2) + ' ' + y.toFixed(2) + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0z'; }
  function p(d, c, x) { return '<path d="' + d + '" fill="' + c + '"' + (x || '') + '/>'; }
  function fleur(c, coeur, k) { var d = '', i, a; for (i = 0; i < 5; i++) { a = (i * 72 - 90) * Math.PI / 180; d += rd(6.1 * k * Math.cos(a), 6.1 * k * Math.sin(a), +(4.7 * k).toFixed(2)); } return p(d, c) + p(rd(0, 0, +(3.3 * k).toFixed(2)), coeur); }
  function coeur(c, a) { return p('M0 9.2C-3.200 6.800-10 2.200-10-3.200C-10-6.600-7.600-8.600-5-8.600C-2.800-8.600-.900-7.300 0-5.400C.900-7.300 2.800-8.600 5-8.600C7.600-8.600 10-6.600 10-3.200C10 2.200 3.200 6.800 0 9.200z', c, ' transform="rotate(' + a + ')"'); }
  function feuille(x, y, a, k) { return '<path transform="translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + k + ')" d="M0 0C-3.800-2.200-4-7.600 0-10.500C4-7.600 3.800-2.200 0 0z"/>'; }
  function branche(c, a) { return '<g fill="' + c + '" transform="rotate(' + a + ')"><path d="M-.700 14.500Q.500 5-.450-6L.450-6Q1.600 5 .700 14.500z"/>' + feuille(0, -5, 0, .95) + feuille(.2, 0, -52, .85) + feuille(.2, -1.5, 52, .85) + feuille(.4, 6, -58, .9) + feuille(.4, 4.5, 58, .9) + '</g>'; }
  var NUAGE = p('M-13 7.500A5.200 5.200 0 0 1-13.200-2.900A6 6 0 0 1-6.200-6.300A7.600 7.600 0 0 1 7.200-5.200A5.300 5.300 0 0 1 13.200-1.800A4.700 4.700 0 0 1 13 7.500z', '#fffdf8');
  var GOUTTE = p('M0-4.600C1.500-2 2.900-.300 2.900 1.500A2.900 2.900 0 0 1-2.900 1.500C-2.900-.300-1.500-2 0-4.600z', '#b7d3e1');
  /* pas : [largeur, hauteur de rangée] ; une rangée sur deux est décalée d'un demi-pas ; q(i, j) : numéro du dessin, ou -1 */
  var L = [
    { id: 'fleurs', nom: 'Fleurs', fond: '#fbe3dc', pas: [60, 30], d: [fleur('#fffaf4', '#f9d79a', 1), fleur('#f6b3a5', '#f9d79a', 1)], q: function (i, j) { return (i + (j >> 1)) & 1; } },
    { id: 'pois', nom: 'Pois', fond: '#fbecd8', pas: [52, 26], d: [p(rd(0, 0, 5.4), '#f8cfb4'), p(rd(0, 0, 3.1), '#fffaf2')], q: function (i, j) { return j & 1; } },
    { id: 'coeurs', nom: 'Cœurs', fond: '#fde2de', pas: [60, 30], d: [coeur('#f8b5ae', 0), coeur('#fffaf6', 14)], q: function (i, j) { return (i + (j >> 1)) & 1; } },
    { id: 'feuilles', nom: 'Feuilles', fond: '#e6ecd8', pas: [64, 34], d: [branche('#b9cba4', 24), branche('#fafbf3', -24)], q: function (i, j) { return j & 1; } },
    { id: 'nuages', nom: 'Nuages', fond: '#dfe8ec', pas: [84, 38], d: [NUAGE, GOUTTE], q: function () { return 0; }, plus: function (i, j) { return j & 1 ? -1 : 1; } },   /* gouttes : une rangée sur deux, à mi-chemin de deux nuages */
    { id: 'vichy', nom: 'Vichy', fond: '#fff3e3', pas: [44, 44], bande: ['#f8c9ae', .5, 22], d: [fleur('#fffaf4', '#f8c9ae', .62)] }
  ];
  /* unis (30 déc, sa demande) : une couleur, sans motif ; eu : couleurs déjà gratuites dans l'appli */
  [['miel', 'Miel', '#fae2ad'], ['terre', 'Terre cuite', '#e9ad96'], ['cerise', 'Cerise', '#c93a48'], ['turquoise', 'Turquoise', '#2fa9a4'], ['bleu', 'Bleu doux', '#cfe0e6'],
    ['rose', 'Rose', '#ffcbc7', 1], ['creme', 'Crème', '#fde8d6', 1], ['vert', 'Vert doux', '#d3e4d0', 1]].forEach(function (c) { L.push({ id: c[0], nom: c[1], fond: c[2], uni: 1, eu: c[3], d: [] }); });
  L.push({ id: 'raye', nom: 'Rayures', fond: '#ffd6d2', raie: '#ffcbc7', uni: 1, d: [] });   /* celles du salon d'origine */
  function mod(m) { return ((m % 2) + 2) % 2; }
  /* f(u, h) : point du mur à l'écran, h vers le haut ; z : [u0, u1, h0, h1] ; vu(x, y) : utile à l'écran ? ; pre : préfixe des dessins partagés (sinon recopiés) */
  function dessine(m, f, z, vu, pre) {
    var h = '', P = m.pas, i, j, dec = !m.bande, n = [0, 0];
    function q4(a, b, c, d) { return 'M' + [f(a, d), f(b, d), f(b, c), f(a, c)].map(function (t) { return t[0].toFixed(1) + ' ' + t[1].toFixed(1); }).join('L') + 'z'; }
    if (m.raie) { for (i = Math.floor(z[0] / 28) * 28; i < z[1]; i += 28) if (i + 14 > z[0]) h += q4(Math.max(z[0], i), Math.min(z[1], i + 14), z[2], z[3]); return p(h, m.raie); }
    if (m.uni) return '';
    function pose(k, u, v) {
      var O = f(u, v); if (k < 0 || (vu && !vu(O[0], O[1]))) return;
      var A = f(u + 1, v), B = f(u, v - 1), t = 'matrix(' + [A[0] - O[0], A[1] - O[1], B[0] - O[0], B[1] - O[1]].map(function (x) { return x.toFixed(3); }).join(' ') + ' ' + O[0].toFixed(1) + ' ' + O[1].toFixed(1) + ')';
      h += pre ? '<use href="#' + pre + k + '" transform="' + t + '"/>' : '<g transform="' + t + '">' + m.d[k] + '</g>'; n[0]++;
    }
    if (m.bande) { var e = m.bande[2] / 2, dv = '', dh = '';
      for (i = Math.floor((z[0] - e) / P[0]); i * P[0] - e < z[1]; i++) if (i * P[0] + e > z[0]) dv += q4(Math.max(z[0], i * P[0] - e), Math.min(z[1], i * P[0] + e), z[2], z[3]);
      for (j = Math.floor((z[2] - e) / P[1]); j * P[1] - e < z[3]; j++) if (j * P[1] + e > z[2]) dh += q4(z[0], z[1], Math.max(z[2], j * P[1] - e), Math.min(z[3], j * P[1] + e));
      h += [dv, dh].map(function (d) { return p(d, m.bande[0], ' opacity="' + m.bande[1] + '"'); }).join('');
    }
    for (j = Math.floor(z[2] / P[1]) - 1; j * P[1] < z[3] + P[1]; j++) for (i = Math.floor(z[0] / P[0]) - 1; i * P[0] < z[1] + P[0]; i++) {
      var u = (i + (dec && mod(j) ? .5 : 0)) * P[0], v = j * P[1];
      pose(m.q ? m.q(i, j) : 0, u, v); if (m.plus) pose(m.plus(i, j), u + P[0] / 2, v);
    }
    return h;
  }
  function defs(m, pre) { return m.d.map(function (x, k) { return '<g id="' + pre + k + '">' + x + '</g>'; }).join(''); }
  /* carré de 72 pour la boutique */
  var nv = 0;
  function vignette(m) { var id = 'ppv' + nv++, k = .5; return '<svg viewBox="0 0 100 80"><clipPath id="' + id + '"><rect x="14" y="4" width="72" height="72" rx="10"/></clipPath><g clip-path="url(#' + id + ')"><rect x="14" y="4" width="72" height="72" fill="' + m.fond + '"/>' + dessine(m, function (u, v) { return [50 + u * k, 40 - v * k]; }, [-74, 74, -74, 74], function (x, y) { return x > 4 && x < 96 && y > -6 && y < 86; }) + '</g></svg>'; }
  /* pastille ronde du choix, en mode Modifier */
  function pastille(m) { return '<svg viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" fill="' + m.fond + '"/>' + dessine(m, function (u, v) { return [18 + u * 0.4, 18 - v * 0.4]; }, [-60, 60, -60, 60], function (x, y) { return x > -6 && x < 42 && y > -6 && y < 42; }) + '</svg>'; }
  var o = window.yamPapiers = { liste: L, dessine: dessine, defs: defs, vignette: vignette, pastille: pastille, par: {} };
  L.forEach(function (m) { o.par[m.id] = m; });
  o.plus = ['miel', 'terre', 'cerise', 'turquoise', 'bleu', 'fleurs', 'pois', 'coeurs', 'feuilles', 'nuages', 'vichy', 'raye'].map(function (i) { return o.par[i]; });
})();
