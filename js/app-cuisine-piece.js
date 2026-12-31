/* ============================================================
   app-cuisine-piece.js — la pièce de la cuisine (nouvelle DA) : décor, objets, four, promenades de la patate.
   Le moteur (faim, repas, pièces, niveaux, ménage, phrases) reste dans js/app-cuisine.js, qui appelle window.yamCuisinePiece.
   Images : assets/cuisine-da ; styles : css/cuisine-piece.css. Repère de la pièce : 393 x 793.
   ============================================================ */
(function () {
  'use strict';
  var K = null, E = null;   /* K : la pièce ; E : ce que js/app-cuisine.js met à disposition */

/* ==================== 1. LA PIÈCE ET LA PATATE QUI S'Y DÉPLACE ==================== */
(function () {
  var DZ = 700, F = 1630, H = 800, Y0 = -470, TH = 0 * Math.PI / 180, co = Math.cos(TH), si = Math.sin(TH), CX = 0, CZ = 840, KO = 1.14 /* taille de TOUS les objets, patate comprise */, R0 = [co, -si], F0 = [-si, -co];
  function ech(Z) { return F / (Z + DZ); }   /* appareil photo reculé (DZ) : le devant n'est plus que 1,4 fois plus grand que le fond (1,9 avant) */
  function pr(X, h, Z) { var s = ech(Z); return [196.5 + X * s, Y0 + (H - h) * s]; }
  function sol(u, v) { return [CX + u * R0[0] + v * F0[0], CZ + u * R0[1] + v * F0[1]]; }
  function pu(u, h, v) { var q = sol(u, v); return pr(q[0], h, q[1]); }
  function ch(p) { return 'M' + p.map(function (a) { return a[0].toFixed(1) + ' ' + a[1].toFixed(1); }).join('L') + 'Z'; }
  function cl(c, k) { var n = parseInt(c.slice(1), 16); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(function (x) { x = Math.round(k > 1 ? x + (255 - x) * Math.min(1, k - 1) : x * k); return (x + 256).toString(16).slice(1); }).join(''); }
  function pa(d, f, x) { return '<path d="' + d + '" fill="' + f + '"' + (x || '') + '/>'; }
  var defs = {}, nd = 0;
  function deg(c, type) {   /* dégradé de volume : clair en haut à gauche, sombre à droite */
    var k = c + type; if (!defs[k]) defs[k] = { id: 'kg' + nd++, t: type === 'b' ? ['radialGradient', 'cx=".36" cy=".28" r=".8"', [1.38, 1.04, 0.74]] : ['linearGradient', 'x1="0" y1="0" x2="1" y2=".12"', [1.22, 1, 0.74]], c: c };
    return 'url(#' + defs[k].id + ')';
  }
  /* ombres des objets de la boutique : kOmM au mur, kOmP petits objets au mur, kOmT tapis */
  var OMBRES = '<filter id="kOmM" x="-20%" y="-20%" width="140%" height="140%"><feColorMatrix values="0 0 0 0 .36 0 0 0 0 .17 0 0 0 0 .12 0 0 0 .26 0"/><feGaussianBlur stdDeviation="2.5"/></filter><filter id="kOmP" x="-20%" y="-20%" width="140%" height="140%"><feColorMatrix values="0 0 0 0 .1 0 0 0 0 .05 0 0 0 0 .03 0 0 0 .25 0"/><feGaussianBlur stdDeviation="3"/></filter><filter id="kOmT" x="-5%" y="-5%" width="110%" height="112%" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 .357 0 0 0 0 .173 0 0 0 0 .118 0 0 0 .28 0"/><feGaussianBlur stdDeviation="2.5"/></filter>';
  function lesDefs() { return '<defs>' + OMBRES + '<filter id="kFlou" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter><radialGradient id="kOmb"><stop offset="0" stop-color="#5b2c1e"/><stop offset=".55" stop-color="#5b2c1e" stop-opacity=".8"/><stop offset="1" stop-color="#5b2c1e" stop-opacity="0"/></radialGradient>' + Object.keys(defs).map(function (k) { var d = defs[k]; return '<' + d.t[0] + ' id="' + d.id + '" ' + d.t[1] + '>' + d.t[2].map(function (m, i) { return '<stop offset="' + i / 2 + '" stop-color="' + cl(d.c, m) + '"/>'; }).join('') + '</' + d.t[0] + '>'; }).join('') + '</defs>'; }
  function rond(a0, h0, a1, h1, r) {
    if (!r.length) r = [r, r, r, r]; var t = [];
    [[a0, h0, 1, 1, 180, r[0]], [a1, h0, -1, 1, 270, r[1]], [a1, h1, -1, -1, 0, r[2]], [a0, h1, 1, -1, 90, r[3]]].forEach(function (c) { for (var i = 0; i <= 8; i++) { var g = (c[4] + i * 11.25) * Math.PI / 180; t.push([c[0] + c[2] * c[5] + c[5] * Math.cos(g), c[1] + c[3] * c[5] + c[5] * Math.sin(g)]); } });
    return t;
  }
  /* objet posé : place (X, Z) et direction où il regarde, en degrés (0 = face à nous, + = vers la droite) */
  function obj(X, Z, d) { var g = d * Math.PI / 180, f = [Math.sin(g), -Math.cos(g)]; return { x: X, z: Z, f: f, r: [-f[1], f[0]] }; }
  function pt(o, a, b, h) { if (o.k) { a *= o.k; b *= o.k; h *= o.k; } h += o.dh || 0; return pr(o.x + a * o.r[0] + b * o.f[0], h, o.z + a * o.r[1] + b * o.f[1]); }
  function volume(o, l, b0, b1, c, face) {
    var t = '', n = l.length;
    l.forEach(function (p, i) { var q = l[(i + 1) % n], da = q[0] - p[0], dh = q[1] - p[1], m = Math.hypot(da, dh); if (m < 0.01) return;
      var A = pt(o, p[0], b1, p[1]), B = pt(o, q[0], b1, q[1]), D = pt(o, p[0], b0, p[1]), E = pt(o, q[0], b0, q[1]);
      if ((D[0] - A[0]) * (B[1] - A[1]) - (D[1] - A[1]) * (B[0] - A[0]) >= 0) return;
      var up = Math.max(0, -da / m), cot = Math.abs(dh) / m, k = cl(c, 0.8 + 0.42 * up - 0.06 * cot * (dh > 0 ? 1 : 0.2)); t += pa(ch([A, B, E, D]), k, ' stroke="' + k + '" stroke-width=".8"'); });
    return t + pa(ch(l.map(function (p) { return pt(o, p[0], b1, p[1]); })), face || c, ' stroke="' + cl(c, 1.25) + '" stroke-width="1" stroke-linejoin="round"');
  }
  var PROF = 1;   /* profondeur des objets ronds : table et pouf sont ovales, sinon leur dessus semble plus incliné que le plan de travail */
  function cercle(X, Z, r, h) { var t = []; for (var i = 0; i < 120; i++) { var g = i * Math.PI / 60; t.push(pr(X + r * Math.cos(g), h, Z + r * PROF * Math.sin(g))); } return t; }
  function coque(p) { p = p.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); function m(l) { var h = []; l.forEach(function (q) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (q[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (q[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(q); }); h.pop(); return h; } return m(p).concat(m(p.slice().reverse())); }
  function tourne(X, Z, prof, c, dessus) { prof = prof.map(function (q) { return [q[0] * KO, q[1] * KO]; });   /* objet rond : profil [rayon, hauteur] de bas en haut */
    var t = '', i; for (i = 0; i + 1 < prof.length; i++) t += pa(ch(coque(cercle(X, Z, prof[i][0], prof[i][1]).concat(cercle(X, Z, prof[i + 1][0], prof[i + 1][1])))), deg(c, 'l'));
    var d = prof[prof.length - 1]; return t + pa(ch(cercle(X, Z, d[0], d[1])), dessus || cl(c, 1.25));
  }
  function ombre(p, o) { return pa(ch(p), '#5b2c1e', ' opacity="' + (o || 0.28) + '" filter="url(#kFlou)"'); }
  function pied(o, a0, a1, b0, b1) { return ombre([pt(o, a0, b0, 0), pt(o, a1, b0, 0), pt(o, a1, b1, 0), pt(o, a0, b1, 0)]); }
  /* repère plat (x vers la droite, y vers le bas) collé sur une face : dessins de l'écran, des poissons, des photos */
  function plan(o, b, a, h) { var O = pt(o, a, b, h), A = pt(o, a + 10, b, h), B = pt(o, a, b, h - 10); return 'matrix(' + [(A[0] - O[0]) / 10, (A[1] - O[1]) / 10, (B[0] - O[0]) / 10, (B[1] - O[1]) / 10, O[0], O[1]].map(function (x) { return x.toFixed(4); }).join(' ') + ')'; }
  var MUR = { x: CX, z: CZ, r: R0, f: F0, k: KO }, LS = F / 1430 * KO;

  function piece() {
    function fond(a, h0, b, h1) { return ch([pu(a, h1, 0), pu(b, h1, 0), pu(b, h0, 0), pu(a, h0, 0)]); }
    var W = 540, d = '', i, n, p = ['', ''], L = 60, c, l;
    for (n = 0; n < 6; n++) for (i = -W; i < W; i += 36) d += fond(i + (n % 2 ? 18 : 0), 10 + n * 18, i + 36 + (n % 2 ? 18 : 0), 28 + n * 18);
    for (c = -9; c < 9; c++) for (l = 0; l < 12; l++) p[(c + l) & 1] += ch([pu(c * L - 30, 0, l * L), pu(c * L + 30, 0, l * L), pu(c * L + 30, 0, l * L + L), pu(c * L - 30, 0, l * L + L)]);
    return '<g id="kPiece">' + pa(p[0], '#eec6a4', ' stroke="#e0b18c" stroke-width="1"') + pa(p[1], '#f6d9bf', ' stroke="#e0b18c" stroke-width="1"') + pa(fond(-W, 0, W, 700), '#fde8d6', ' id="kMur"') + pa(fond(-W, 0, W, 118), '#fffaf4') +
      '<path d="' + d + '" fill="none" stroke="#f1d5c5" stroke-width="1.200"/>' + pa(fond(-W, 117, W, 122.5), '#f4a08c') + pa(fond(-W, 121.5, W, 123), '#fbc4b4') + pa(fond(-W, 0, W, 11), '#f4a08c') + pa(fond(-W, 10, W, 11.5), '#fbc4b4') +
      ombre([pu(-W, 0, -4), pu(W, 0, -4), pu(W, 0, 14), pu(-W, 0, 14)], 0.2) + '</g>';
  }

  /* ================= TOUS LES OBJETS DE SA CUISINE ================= */
  var BOIS = '#d3a273', BOISF = '#b5875f', CLAIR = '#ecc79d', CREME = '#f7ead9', BLANC = '#fdf6ec', CORAIL = '#f0917f';
  function aplat(o, a0, h0, a1, h1, b, c, r) { return pa(ch(rond(a0, h0, a1, h1, r === undefined ? 2.5 : r).map(function (p) { return pt(o, p[0], b, p[1]); })), c); }
  function aSol(u, v, k, dh) { var s = sol(u, v); return { x: s[0], z: s[1], r: R0, f: F0, k: k || KO, dh: dh || 0 }; }
  function om(o, a0, h0, a1, h1) { return ombre([pt(o, a0 + 3, 1, h1 - 4), pt(o, a1 + 5, 1, h1 - 4), pt(o, a1 + 5, 1, h0 - 6), pt(o, a0 + 3, 1, h0 - 6)], 0.2); }
  function pt3(o, a, b) { return [o.x + o.k * (a * o.r[0] + b * o.f[0]), o.z + o.k * (a * o.r[1] + b * o.f[1])]; }
  function rondSur(o, a, b, h, prof, c, d) { var s = pt3(o, a, b), h0 = (h * o.k + (o.dh || 0)) / KO; return tourne(s[0], s[1], prof.map(function (q) { return [q[0], h0 + q[1]]; }), c, d); }   /* objet rond posé sur un meuble */
  function bocal(o, a, b, h, r, H, c, bou) { return rondSur(o, a, b, h, [[r * 0.9, 0], [r, 3], [r, H - 7], [r * 0.8, H - 4]], c) + rondSur(o, a, b, h, [[r * 0.9, H - 4], [r * 0.9, H]], bou || BOISF); }

  function fenetre() {
    var o = aSol(-130, 0, 1.14, 55), t = om(o, -47, 104, 47, 192) + volume(o, rond(-46, 106, 46, 192, 5), 0, 4, BOIS) + aplat(o, -40, 112, 40, 186, 4.2, '#bfe6ee');
    t += '<g transform="' + plan(o, 4.3, -40, 186) + '"><path d="M0 52q20-14 42-5t38-6v33H0z" fill="#a9d8a0"/><path d="M0 62q26-10 50-3t30-2v17H0z" fill="#86c58f"/><circle cx="60" cy="16" r="7" fill="#fff3b8"/><path d="M17 20q2-7 9-5 5-6 11 0 8 0 7 7H16z" fill="#fff" opacity=".9"/></g>';
    t += volume(o, rond(-2.5, 110, 2.5, 188, 0.5), 3, 6, BOIS) + volume(o, rond(-42, 151, 42, 155, 0.5), 3, 6, BOIS);
    t += '<g transform="' + plan(o, 7, -48, 194) + '"><path d="M2 3h30q-2 30-20 47-4 14-2 30H2z" fill="#f7a293"/><path d="M94 3H64q2 30 20 47 4 14 2 30h8z" fill="#ef8f80"/><path d="M4 51l9-2M83 49l10 2" stroke="#fff0dc" stroke-width="4" stroke-linecap="round"/></g>';
    return '<g id="kFenetre">' + t + volume(o, rond(-52, 191, 52, 196, 2.5), 0, 9, BOISF) + volume(o, rond(-51, 100, 51, 106, 2), 0, 13, BOIS) + '</g>';
  }
  function four() {   /* plan de travail avec four, boîte à biscuits et vase dessus */
    var o = aSol(-122, 0, 1.22), t = pied(o, -62, 66, 0, 45);
    t += volume(o, rond(-60, 0, 60, 7, 1), 4, 34, '#c9a88b') + volume(o, rond(-62, 6, 62, 58, 3), 2, 38, CREME);
    [[-59, -26], [26, 59]].forEach(function (d, j) { t += aplat(o, d[0], 10, d[1], 55, 38.3, '#e2cdb8') + aplat(o, d[0] + 1.4, 11.4, d[1] - 1.2, 54, 38.5, BLANC); var a = j ? d[0] + 6 : d[1] - 6; t += aplat(o, a - 1.3, 38, a + 1.3, 48, 39, BOISF, 1.2); });
    t += aplat(o, -23, 9, 23, 55, 38.6, '#5b5351', 4) + aplat(o, -19, 13, 19, 40, 38.8, '#3d3634', 3) + aplat(o, -17, 15, 17, 38, 38.9, '#f0a45c', 3) + aplat(o, -11, 19, 11, 27, 39, '#c9793f', 4) + aplat(o, -17, 42, 17, 44.5, 39, '#d9cfc8', 1.2);
    [-12, 0, 12].forEach(function (a) { var q = pt(o, a, 39, 50); t += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="2.200" fill="#d9cfc8"/>'; });
    t += volume(o, rond(-65, 57, 65, 64, 2.5), 0, 43, BOIS) + pa(ch(rond(-64, 1, 64, 42, 3).map(function (p) { return pt(o, p[0], p[1], 64.1); })), CLAIR);
    t += '<g id="kBiscuits">' + rondSur(o, -36, 20, 64, [[13, 0], [14, 3], [14, 19], [13, 21]], BLANC, '#c98a4b') + rondSur(o, -39, 18, 64, [[5, 21], [5, 25]], '#d99a58') + rondSur(o, -31, 21, 64, [[5, 21], [5, 24]], '#e0a566') + '</g>';
    var s = pt3(o, 41, 20), q = pr(s[0], (64 + 20) * o.k, s[1]), e = ech(s[1]) * 0.66;
    t += '<g id="kVase"><g transform="translate(' + q[0] + ' ' + q[1] + ') scale(' + e + ')"><path d="M0 4Q-3-12-14-22M0 4Q0-14 2-30M0 4Q6-10 16-20" stroke="#65ad7e" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M-7-10q-10 2-11-6 9-3 11 6zM8-8q9 3 12-4-8-5-12 4z" fill="#7fc294"/>' + [[-14, -24], [2, -32], [16, -22]].map(function (f) { return '<g transform="translate(' + f[0] + ' ' + f[1] + ')"><circle cy="-5" r="4.500" fill="#fff"/><circle cx="5" cy="-1" r="4.500" fill="#fff"/><circle cx="3" cy="5" r="4.500" fill="#fff"/><circle cx="-3" cy="5" r="4.500" fill="#fff"/><circle cx="-5" cy="-1" r="4.500" fill="#fff"/><circle r="3.500" fill="#f7b566"/></g>'; }).join('') + '</g>' +
      rondSur(o, 41, 20, 64, [[5, 0], [8, 5], [8, 10], [4, 18], [5, 21]], '#fff6ec') + '</g>';
    return '<g id="kFour">' + t + '</g>';
  }
  function planche(o, L) { return om(o, -L, 114, L, 124) + [-L + 11, L - 11].map(function (a) { return volume(o, rond(a - 2.5, 108, a + 2.5, 122, 1), 0, 14, BOISF); }).join('') + volume(o, rond(-L, 121, L, 126, 2), 0, 20, BOIS); }
  function tasses() {
    var o = aSol(-141, 0, 1.02, 0), t = planche(o, 37) + bocal(o, -22, 11, 126, 9, 25, '#f7e5cf', '#d6c5b4');
    [2, 23].forEach(function (a) { var q = pt(o, a + 8, 12, 132); t += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="4" fill="none" stroke="#e9a08f" stroke-width="2.400"/>' + rondSur(o, a, 11, 126, [[5, 0], [7.5, 5], [7.5, 11]], '#f6b7a6', '#a9694c'); });
    return '<g id="kTasses">' + t + '</g>';
  }
  function bocaux() {
    var o = aSol(129, 0, 1.02, 0), t = planche(o, 46);
    [[-35, 8, 23, '#fbe6cf'], [-17, 8, 27, '#f3cfa6'], [1, 8, 20, '#fbe6cf'], [18, 7.5, 29, '#d9a26c'], [35, 7.5, 23, '#efbd54']].forEach(function (b) { t += bocal(o, b[0], 11, 126, b[1], b[2], b[3], b[3] === '#fbe6cf' ? '#fff6ec' : BOISF); });
    return '<g id="kBocaux">' + t + '</g>';
  }
  function tableau() {   /* portrait de la patate */
    var o = aSol(129, 0, 1, -4), t = om(o, -24, 214, 24, 276) + volume(o, rond(-24, 214, 24, 276, 3), 0, 4, BOIS) + aplat(o, -19.5, 218.5, 19.5, 271.5, 4.2, '#fffaf2', 1.5);
    return '<g id="kTableau">' + t + '<g transform="' + plan(o, 4.4, -24, 276) + '"><path d="M24 17q-9-2-9-8 7-1 9 6 2-7 9-6 0 6-9 8z" fill="#7fc294"/><path d="M24 16c10 0 13 10 13 19s-6 14-13 14-13-5-13-14 3-19 13-19z" fill="#f29a5c"/><path d="M12 38h24q-1 11-12 11T12 38z" fill="#7cb7cf"/><circle cx="19" cy="29" r="2.200" fill="#4a332c"/><circle cx="29" cy="29" r="2.200" fill="#4a332c"/><path d="M21 33q3 3 6 0" stroke="#4a332c" stroke-width="1.500" fill="none" stroke-linecap="round"/></g></g>';
  }
  /* coin repas, au fond à droite : table de marbre, une chaise de chaque côté */
  var TA = sol(36, 172);
  function chaise(id, u, v, d) {   /* siège large : la patate assise fait 74 de large */
    var s = sol(u, v), o = obj(s[0], s[1], d), t, P1 = BOISF; o.k = 1.3; t = pied(o, -23, 25, -18, 20);
    (d > 0 ? [[18, -17], [-22, -17], [18, 13], [-22, 13]] : [[-22, -17], [18, -17], [-22, 13], [18, 13]]).forEach(function (p) { t += volume(o, rond(p[0], 0, p[0] + 4, 28, 1), p[1], p[1] + 4, P1); });
    return '<g id="' + id + '">' + t + (d > 0 ? [14, -18] : [-18, 14]).map(function (a) { return volume(o, rond(a, 30, a + 4, 52, 1), -19, -15, BOISF); }).join('') + volume(o, rond(-26, 45, 26, 71, 12), -21, -13, CREME) + volume(o, rond(-24, 26, 24, 31, 2), -18, 19, BOISF) + volume(o, rond(-24, 30, 24, 36, 3), -17, 19, BLANC) + '</g>';
  }
  function table() { PROF = 0.62; var t = '<g id="kTable">' + ombre(cercle(TA[0] + 3, TA[1] - 3, 25 * KO, 0), 0.32) + tourne(TA[0], TA[1], [[20, 0], [21, 2], [15, 52]], '#e6d6bf') + tourne(TA[0], TA[1], [[46.5, 52], [48, 53], [48, 56], [47, 57]], '#e9dcc6', '#f6ecdc'); PROF = 1; return t + bolTable() + '</g>'; }
  function lampe() {   /* grappe de boules */
    var X = 0, Z = TA[1], q = pr(X, 304, Z), t = '', e = ech(Z), h0 = pr(X, 640, Z); t = '<path d="M' + h0 + 'L' + q + 'v16" fill="none" stroke="#eab78b" stroke-width="2.400"/>';   /* câble : même couleur que ceux des ampoules, pour toutes les lampes */
    [[-19, 262], [2, 284], [21, 270], [8, 244], [-7, 226]].forEach(function (b, i) { var a = pr(X + b[0], b[1], Z), r = [10, 8, 11, 8, 9][i] * e; t += '<path d="M' + (q[0] + b[0] * 0.5) + ' ' + q[1] + 'L' + a[0] + ' ' + (a[1] - r) + '" stroke="#b5875f" stroke-width="1.600"/><circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + r * 1.5 + '" fill="#ffe9a8" opacity=".35"/><circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + r + '" fill="' + deg('#f3cf8a', 'b') + '"/>'; });
    return '<g id="kLampe">' + t + tourne(X, Z, [[24, 302 / KO], [24, 307 / KO], [21, 309 / KO]], BLANC) + '</g>';
  }
  function tapis() {   /* tressé */
    var o = aSol(0, 284, 1), t, i, A = 72, V = 50, B = rond(-A, -V, A, V, 8), I = rond(-A + 9, -V + 9, A - 9, V - 9, 5);
    function f(l, h) { return ch(l.map(function (p) { return pt(o, p[0], p[1], h); })); }
    t = ombre([pt(o, -A - 2, -V, 0), pt(o, A + 2, -V, 0), pt(o, A + 2, V + 2, 0), pt(o, -A - 2, V + 2, 0)], 0.16) + pa(f(B, 0), '#b98f5f') + pa(f(B, 2), '#d3a873') + pa(f(I, 2), '#ecd2a4');
    for (i = -3; i < 4; i++) t += '<path d="M' + pt(o, -A + 14, i * 11, 2) + 'L' + pt(o, A - 14, i * 11, 2) + '" stroke="#dcbb86" stroke-width="3.500" stroke-linecap="round" stroke-dasharray="11 7" stroke-dashoffset="' + (i & 1 ? 9 : 0) + '"/>';
    return '<g id="kTapis">' + t + '</g>';
  }
  /* chaise haute : c'est là qu'elle mange, tablette devant elle */
  var CH = obj(TA[0] + 74.5, TA[1] + 71.5, -45) /* tablette à 9 du plateau (elle le touchait) ; images et portillon décalés d'autant ; siège réduit de 12 % (« trop gros, trop haut par rapport aux autres chaises ») : CH.k, DA, BEBES, S du portillon et h de l'assise vont ensemble */; CH.k = 1.012;
  var sty = { p: BOISF, c: BOIS, s: BLANC, sf: BLANC, l: 2.4 };
  /* pied presque droit : à peine ouvert (2,5 en bas) des deux côtés pareil, les quatre se répondent */
  function patte(o, a, b) {
    var l = sty.l, A = a + (a > 0 ? 2.5 : -2.5), B = b + (b > 0 ? 2.5 : -2.5), H1 = 34;
    function f(p, q, c) { return pa(ch([pt(o, A + p[0], B + p[1], 0), pt(o, A + q[0], B + q[1], 0), pt(o, a + q[0], b + q[1], H1), pt(o, a + p[0], b + p[1], H1)]), c, ' stroke="' + c + '" stroke-width=".8" stroke-linejoin="round"'); }
    return f([l, l], [l, -l], cl(sty.p, 0.8)) + f([-l, l], [l, l], sty.p);
  }
  function chaiseHaute() {
    var o = CH, t = pied(o, -34, 36, -25, 29);
    t += patte(o, -30, -19) + patte(o, 30, -19) + volume(o, rond(-35, 34, 35, 92, [4, 4, 28, 28]), -26, -20, sty.c) + volume(o, rond(-28, 40, 28, 85, [4, 4, 22, 22]), -21, -15, sty.s, sty.sf) + patte(o, -30, 20) + volume(o, rond(-31, 12, 31, 15, 1.4), 20, 31, BOIS) + patte(o, 30, 20);
    return '<g id="kHaute">' + t + volume(o, rond(-34, 31, 34, 36, 2), -24, 25, sty.c) + volume(o, rond(-29, 35, 29, 39, 2), -20, 24, sty.s) + bras(-36) + '</g>';
  }
  function bras(a) { return volume(CH, rond(a, 52, a + 4, 56, 1.5), -22, 34, sty.c) + volume(CH, rond(a, 36, a + 4, 53, 1), 16, 20, sty.c); }
  function tablette() {   /* dessinée devant elle quand elle est assise */
    var o = CH; return '<g id="kTablette">' + volume(o, rond(-37, 53, 37, 57, 1.9), 26, 46, BOIS) + pa(ch(rond(-35, 27.5, 35, 44.5, 7).map(function (p) { return pt(o, p[0], p[1], 57.1); })), CLAIR) + bras(32) +
      '<g id="kBol" class="kBol">' + rondSur(o, 0, 36, 57, [[6, 0], [10, 5], [11, 9]], '#fff0dc', '#f0986a') + '</g></g>';
  }
  function bolTable() { return '<g id="kBolT" class="kBol">' + tourne(TA[0] - 22, TA[1] + 4, [[6, 57], [11, 63], [12, 67]], '#fff0dc', '#f0986a') + '</g>'; }
  var PF = sol(-118, 352);
  /* pouf de l'appli : large et bas, assise capitonnée, dossier rembourré qui l'entoure, liseré rose, socle en bois. Dessiné comme au milieu de la pièce (X = 0) : bien de face partout où elle le tire */
  function pouf() {
    var Z = PF[1], ROSE = '#eba7a2', COUT = '#dcc6ae', t = '', a0 = -0.1, a1 = Math.PI + 0.1, E = 0.66; PROF = E;
    function q(r, g, h) { return pr(r * KO * Math.cos(g), h * KO, Z + r * KO * E * Math.sin(g)); }
    function dos(r, g, h) { return pr(r * KO * Math.cos(g), h * KO, Z + KO * (17 + r * 0.42 * Math.sin(g))); }   /* dossier : plus étroit que l'assise, posé sur son bord arrière */
    function arc(r, h) { var l = []; for (var i = 0; i <= 80; i++) l.push(dos(r, a0 + (a1 - a0) * i / 80, h)); return l; }
    function trait(l, w, c, x) { return '<path d="M' + l.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + '" fill="none" stroke="' + (c || ROSE) + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"' + (x || '') + '/>'; }
    function ventre(h) { return 35 + 6 * Math.pow(Math.max(0, Math.sin(Math.PI * (h - 3) / 25)), 0.7); }
    function suite(n, f) { var l = []; for (var i = 0; i <= n; i++) l.push(f(i / n)); return l; }
    /* dossier : face intérieure, puis bourrelet du dessus, puis les deux bouts arrondis */
    var ex = arc(32, 43), xi = arc(25, 43), xb = arc(25, 26), eb = arc(32, 22);
    t += pa(ch(ex.concat(eb.slice().reverse())), deg('#f3e4d3', 'l')) + pa(ch(xi.concat(xb.slice().reverse())), '#eddfcb') + pa(ch(ex.concat(xi.slice().reverse())), '#fdf6ec', ' stroke="#fdf6ec" stroke-width="5" stroke-linejoin="round"');
    [1.1, Math.PI - 1.1].forEach(function (g) { t += trait([dos(25, g, 42), dos(25, g, 26)], 1, COUT); });
    [0, 80].forEach(function (i) { var x0 = Math.min(ex[i][0], xi[i][0]) - 1.5, x1 = Math.max(ex[i][0], xi[i][0]) + 1.5, w = (x1 - x0) / 2, y = ex[i][1] - 1, b = eb[i][1] + 2, d = 'M' + x0 + ' ' + b + 'V' + (y + w) + 'A' + w + ' ' + w + ' 0 0 1 ' + x1 + ' ' + (y + w) + 'V' + b; t += pa(d + 'Z', '#faf0e2') + '<path d="' + d + '" fill="none" stroke="' + ROSE + '" stroke-width="1.700"/>'; });
    /* corps bombé et socle */
    t += tourne(0, Z, [[33, 0], [34, 4]], '#d9ab72'); var corps = []; for (var h = 3; h <= 25; h += 2) corps = corps.concat(cercle(0, Z, ventre(h) * KO, h * KO)); t += pa(ch(coque(corps)), deg('#f5e8d8', 'l'));
    /* assise : coussin bombé, capiton au centre, quatre coutures piquées, liseré */
    t += pa(ch(coque(cercle(0, Z, 39 * KO, 25 * KO).concat(cercle(0, Z, 35 * KO, 30 * KO)))), '#fbf2e6'); var c = q(0, 0, 30); t += '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="9" ry="3.600" fill="#e6d5bf" opacity=".7"/>';
    [0.72, Math.PI - 0.72, Math.PI + 0.8, -0.8].forEach(function (g) {
      function lg(d) { return suite(14, function (u) { var r = 7 + u * 31; return q(r, g + d + 0.16 * Math.sin(u * Math.PI) * (Math.cos(g) > 0 ? 1 : -1) * (Math.sin(g) > 0 ? 1 : -1), 30 - 5 * u * u * u); }); }
      t += trait(lg(0), 1.1, COUT) + trait(lg(0.07), 0.8, '#e9d8c3', ' stroke-dasharray="2.200 2.400"');
    });
    t += trait(cercle(0, Z, 39.5 * KO, 24.5 * KO).concat([q(39.5, 0, 24.5)]), 1.9);
    [-1.05, -Math.PI + 1.05].forEach(function (g) { t += trait(suite(16, function (u) { var h = 24 - 20.5 * u; return q(ventre(h), g, h); }), 1.1, COUT); });
    var P0 = pr(0, 0, Z), P1 = pr(PF[0], 0, Z), om = ombre(cercle(PF[0] + 3, Z - 3, 39 * KO, 0), 0.32); PROF = 1;
    return '<g id="kPouf">' + om + '<g transform="translate(' + (P1[0] - P0[0]) + ' 0)">' + t + '</g></g>';
  }
  function aPouf(X, Z) { return { x: X, z: Z, r: R0, f: F0, k: KO }; }

  /* ================= MISE EN PLACE ================= */
  var $ = function (i) { return document.getElementById(i); }, trois = false, ici = false, slot = null, raf = 0, der = 0, Q = [], cp = null, ouvert = false, edite = false;
  var CENTRE = [0, 556], GAUCHE = [-215, 556], vue3 = { cap: 0, penche: 0.1, jeux: false, net: 1, mains: null, mar: 0, pas: 0, sq: 1, roule: 0, bouge: false, signe: function () {} };
  var M = { X: CENTRE[0], Z: CENTRE[1], h: 0, cap: 0, mar: 0, pas: 0, s: 0, sq: 1, roule: 0 }, P = { X: PF[0], Z: PF[1] }, MILIEU = [0, 545], PK = 0.88 /* taille du pouf */, TIRE = 50, X = {};   /* P : place du pouf ; TIRE : distance entre elle et le pouf quand elle le tire */
  /* assises : b = où elle est posée, h = hauteur, cap = où elle regarde, a = d'où elle saute */
  /* images de Gemini, découpées (assets/cuisine-da), à la place exacte des volumes ; les ombres au sol restent dessinées */
  var DA = { kPouf: ['pouf', -29.64, 528.58, 128.6, 122.61], kTable: ['table', 174.03, 384.87, 130.78, 108.45], kFenetre: ['fenetre', -5.67, 81.33, 127.81, 123.82], kFour: ['four', -24.86, 293.25, 176.88, 107.77], kBiscuits: ['biscuits', 0.57, 271.51, 35.02, 42.72], kVase: ['vase', 102.22, 250.47, 35.07, 59.01], kTasses: ['tasses', 4.02, 211.21, 83.79, 56.55], kBocaux: ['bocaux', 282.59, 206.98, 103.42, 60.81], kTableau: ['tableau', 306.98, 88.22, 52.67, 68.63],
    kLampe: ['lampe', 161.66, 104.87, 73.18, 120.07], kTapis: ['tapis', 99.42, 525.72, 194.17, 86.01], kGauche: ['chaise_g', 120.49, 330.17, 93.95, 150.1], kDroite: ['chaise_d', 191.43, 311.12, 76.86, 134.09], kHaute: ['bebe', 254.17, 315.26, 118.69, 149.06], kTablette: ['bebe-tablette', 253.47, 365.38, 82.15, 46.64] };
  var DA0 = JSON.parse(JSON.stringify(DA));   /* dessins d'origine : DA suit le modèle choisi */
  function im(id) { var a = DA[id]; return '<image href="assets/cuisine-da/' + a[0] + '.webp" x="' + a[1] + '" y="' + a[2] + '" width="' + a[3] + '" height="' + a[4] + '"/>'; }
  function habille(t) {
    return t.replace(/<g id="(kFenetre|kTasses|kBocaux|kTableau|kTapis|kLampe|kFour|kGauche|kDroite|kHaute|kTablette|kTable|kPouf)">[^]*/, function (g) {
      var id = /id="(\w+)"/.exec(g)[1], om = (g.match(/<path[^>]*filter="url\(#kFlou\)"\/>/g) || []).join(''), bol = /<g id="kBolT?" class="kBol">[^]*?<\/g>/.exec(g), fil = id === 'kLampe' ? /<path[^>]*>/.exec(g)[0] : '';
      return '<g id="' + id + '">' + om + fil + im(id) + (id === 'kFenetre' ? im(id).replace('fenetre.webp', 'fenetre-nuit.webp').replace('<image', '<image class="kFenN"') : '') + (id === 'kFour' ? '<g id="kFx"></g><g id="kBiscuits">' + im('kBiscuits') + '</g><g id="kVase">' + im('kVase') + '</g>' : '') + (bol ? bol[0] : '') + '</g>';
    });
  }
  function coin() { return [chaise('kDroite', 30, 92, 0), chaiseHaute(), tablette(), chaise('kGauche', -23, 132, 56), table()].map(habille); }
  var LG = sol(-23, 132), SIEGES = {
    haute: { id: 'kHaute', a: [TA[0] + 114, TA[1] + 14], b: [CH.x + 4 * CH.f[0], CH.z + 4 * CH.f[1]], h: 34 /* plus bas, la tablette cache sa bouche ; plus haut, elle vole */, cap: -0.74, pe: 0.34, par: [[112, 604]] },
    gauche: { id: 'kGauche', a: [-74, 664], b: [LG[0] + 3, LG[1] - 2], h: 43, cap: 0.86, pe: 0.34, par: [] },
    pouf: { id: 'kPouf', a: null, b: [MILIEU[0], MILIEU[1] - 28], h: 27, cap: 0, par: [] }
  }, sur = null, voulu = null, enJeu = null, loin = false;
  /* devant ou derrière elle : chaque objet suit sa profondeur ; l'assise occupée reste derrière, sa tablette devant */
  var OB = [['kDroite', TA[1] + 80], ['kHaute', CH.z], ['kTablette', CH.z - 24], ['kPorte', CH.z], ['kGauche', LG[1]], ['kTable', TA[1]], ['kPouf', 0]], ordre = '';
  function ranger() {
    var o = OB.map(function (e) { var z = e[0] === 'kPouf' ? P.Z : e[1], n = enJeu && M.s > 0.45 ? SIEGES[enJeu].id : ''; return e[0] === n ? 0 : e[0] === 'kPorte' && n === 'kHaute' ? (M.s > 0.98 ? 1 : 0) : e[0] === 'kTablette' ? (n === 'kHaute' ? 1 : 0) : z < M.Z - 3 ? 1 : 0; }), c = o.join('');
    if (c === ordre) return; ordre = c; OB.forEach(function (e, i) { var s = $('c' + e[0]); s.style.zIndex = (o[i] ? 14 : 2) + i; s.classList.toggle('av', !!o[i]); });   /* seul l'ordre des couches change : un meuble retiré puis remis dans la page clignote sur iPhone */
  }
  /* accoudoir de la chaise bébé : un portillon accroché au dossier. G.c = ouverture (0 fermé, 1 ouvert), G.v = voulue */
  var G = { c: 0, v: 0, max: 1.62 };
  function portillon() {
    var S = 0.17424, t = G.max * doux(G.c), c = Math.cos(t), s = Math.sin(t), vx = -241 * c + 250 * s, vy = 145 * c + 118 * s, l = Math.hypot(vx, vy), dx = vx / l, dy = vy / l, nx = dx < 0 ? -dy : dy, ny = dx < 0 ? dx : -dx, k = l / 281;
    var hx = DA0.kHaute[1] + (826 - 170) * S, hy = DA0.kHaute[2] + (445 - 82) * S, n = function (a) { return a.map(function (x) { return x.toFixed(4); }).join(' '); };
    $('kBarre').setAttribute('transform', 'matrix(' + n([dx * k * S, dy * k * S, -nx * S, -ny * S, hx - 13 * dx * S + 16 * nx * S, hy - 13 * dy * S + 16 * ny * S]) + ')');
    $('kPoteau').setAttribute('transform', 'matrix(' + n([S, 0, 0, S, hx + (0.705 * vx - 22) * S, hy + (0.705 * vy - 3) * S]) + ')');
  }
  function porte(o) { return fait(function () { G.v = o; }); }
  function porteFinie() { return function () { return G.c === G.v; }; }
  /* places changées en mode Modifier : r = 1 coin repas à droite, -1 à gauche (tout est retourné comme dans un miroir) ; sg = 1 pouf à gauche, -1 à droite */
  var PF0 = PF.slice(), sg = 1, S0 = JSON.parse(JSON.stringify(SIEGES));
  function cotes(r, g) {
    ['haute', 'gauche'].forEach(function (n) { var S = SIEGES[n], o = S0[n], m = function (q) { return [r * q[0], q[1]]; }; S.a = m(o.a); S.b = m(o.b); S.cap = r * o.cap; S.par = o.par.map(m); });
    sg = g; PF[0] = g * PF0[0]; TIRE = g * 50; if (poufN > 9) poserPouf(poufN); remettre();
  }
  function placerPouf() { var a = pr(PF0[0], 0, PF0[1]), b = pr(P.X, 0, P.Z), k = PK * ech(P.Z) / ech(PF[1]); $('kPouf').setAttribute('transform', 'translate(' + b[0].toFixed(2) + ' ' + b[1].toFixed(2) + ') scale(' + k.toFixed(4) + ') translate(' + -a[0] + ' ' + -a[1] + ')'); }
  function svg(id, z, t) { return '<svg id="' + id + '" width="1193" height="1200" viewBox="-400 -200 1193 1200" style="position:absolute;left:-400px;top:-200px;pointer-events:none;z-index:' + z + '">' + t + '</svg>'; }
  var BAS = 19;   /* ses pieds sont 13,5 plus haut que le bas de son cadre : on la descend jusqu'au sol, debout seulement */
  function dessiner() {
    var p = pr(M.X, M.h + 2 * (1 - M.s), M.Z), k = 0.53 * KO * ech(M.Z), f = Math.max(0, 1 - M.h / 34) * (1 - M.s);
    slot.style.transform = 'translate(' + p[0].toFixed(2) + 'px,' + (p[1] - 1 + 10 * M.s - (194 - 18 * M.s - (BAS + 12 * Math.abs(M.roule)) * (1 - M.s)) * k).toFixed(2) + 'px) scale(' + k.toFixed(4) + ')';
    var g0 = pr(M.X, 0, M.Z), si = Math.sin(M.cap), O = $('kOmbre').style;   /* ombre au sol, comme au salon : une tache nette sous les pieds, une plus large autour ; déplacée sans rien redessiner */
    O.transform = 'translate(' + (g0[0] + 7 * si * k).toFixed(2) + 'px,' + (g0[1] - 1.5 * k).toFixed(2) + 'px) scale(' + ((1 - 6 / 38 * Math.abs(si)) * k).toFixed(4) + ',' + k.toFixed(4) + ')'; O.opacity = f > 0.02 ? f.toFixed(3) : 0;
    var op = enJeu === 'pouf' && M.s > 0.8 ? '<g opacity="' + (5 * M.s - 4).toFixed(2) + '">' + (POUFS[poufN] && POUFS[poufN][3] ? [] : [[27, 0.3], [22, 0.45]]).map(function (n) { return pa(ch(cercle(M.X, M.Z + 4, n[0], 29 * KO * PK)), 'url(#kOmb)', ' opacity="' + n[1] + '"'); }).join('') + contact(p, k) + '</g>' : ''; if (op !== opAv) { opAv = op; $('kOmbP').innerHTML = op; } ombreBebe();
    vue3.penche = 0.1 + (enJeu && SIEGES[enJeu].pe ? (SIEGES[enJeu].pe - 0.1) * M.s : 0); vue3.cap = M.cap; vue3.mar = M.mar; vue3.pas = M.pas; vue3.sq = M.sq; vue3.roule = M.roule; vue3.tient = M.tient || 0; vue3.bouge = !!Q.length && !Q[0].calme; ranger();
  }
  function contact(p, k) {   /* assise sur le pouf : ombre serrée sous le corps, et légère derrière chaque jambe, comme au canapé du salon (sinon « on dirait qu'elle vole ») */
    return '<g transform="translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ') scale(' + (k / 0.7942).toFixed(3) + ')" fill="#8a6260" style="mix-blend-mode:multiply"><filter id="kFlouC" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="1.7"/></filter><g filter="url(#kFlouC)"><path d="M-44 -34C-42 -19 -33 -10 -17 -7.5C-6 -6.5 6 -6.5 17 -7.5C33 -10 42 -19 44 -34Z" opacity=".9"/>' + (POUFS[poufN] && POUFS[poufN][3] ? '' : '<ellipse cx="-22" cy="7" rx="13" ry="11" opacity=".38"/><ellipse cx="26" cy="7" rx="13" ry="11" opacity=".38"/>') + '</g></g>';
  }
  /* modèles de poufs (outils-patate/decoupe-poufs.py) : largeur, hauteur de l'image, place de la patate sur l'assise : corps près du bord avant du coussin, jambes qui pendent devant (pieds posés sur le bord : « on dirait qu'elle vole ») ; 0 = pouf d'origine */
  var POUFS = [null, [296, 283], [294, 282], [296, 283], [300, 287], [282, 288, 28.3], [284, 288, 28.3], [284, 224, 42.9, 1], [328, 325, 31.2, 1], [328, 324, 31.2, 1]], poufN = 0;   /* 7 tabouret, 8 et 9 fauteuils ; largeur, hauteur de l'image, hauteur d'assise (27 sinon), 1 = pas d'ombre de jambes. Même place au sol et même distance quand elle le tire pour TOUS : on en change même pendant une animation sans la décaler */
  function principale(g) { return [].filter.call($(g).children, function (e) { return e.tagName === 'image'; })[0]; }   /* l'image du meuble, jamais celle de son contour */
  /* 10 et plus : robot, sapin, cadeaux à la place du pouf (31 déc, sa demande : les deux places de devant prennent tout). Calculé dans le repère du pouf, pour tomber à la même place que de l'autre côté */
  function auSolPouf(n) { var L = window.yamObjets && window.yamObjets.cuisine.objet[n - 10], b = L && L.slice(1, 5); return b && [L[0], 34.6 + (sg * (63 - 34.6) - b[2] / 2) / PK, 627.64 + (b[1] - 627.64) / PK, b[2] / PK, b[3] / PK]; }
  function poserPouf(n) {
    var q = n > 9 && auSolPouf(n); if (q) { var e = principale('kPouf'); e.setAttribute('href', 'assets/cuisine-da/' + q[0] + '.webp'); ['x', 'y', 'width', 'height'].forEach(function (k, j) { e.setAttribute(k, q[j + 1]); }); DA.kPouf = q; poufN = n; opAv = '-'; dessiner(); return; }
    var o = POUFS[n], a = DA0.kPouf, i = principale('kPouf'), b = o ? [34.66 - o[0] * 0.21725, 651.2 - o[1] * 0.4345, o[0] * 0.4345, o[1] * 0.4345] : a.slice(1);
    i.setAttribute('href', o ? 'assets/objets/pouf' + n + '.webp' : 'assets/cuisine-da/pouf.webp'); ['x', 'y', 'width', 'height'].forEach(function (k, j) { i.setAttribute(k, b[j]); });
    DA.kPouf = o ? ['../objets/pouf' + n].concat(b) : a; poufN = o ? n : 0; SIEGES.pouf.h = o && o[2] || 27; if (enJeu === 'pouf' && M.s === 1) M.h = SIEGES.pouf.h; opAv = '-'; dessiner();
  }
  /* modèles de tables avec leurs deux chaises (outils-patate/decoupe-tables.py) : mêmes angles que l'origine, donc mêmes assises et même chaise bébé ; 0 = origine */
  var TABLES = [null, [[173.32, 384.7, 130.83, 110.34], [123.98, 331.38, 89.24, 151.12], [190.76, 305.83, 78.25, 142.16]], [[173.31, 385.13, 130.87, 109.34], [119.09, 331.74, 95.66, 149.3], [190.04, 310.94, 79.72, 136.86]], [[175.7, 384.55, 128.65, 109.53], [119.57, 335.91, 95.43, 145.93], [189.39, 310.42, 81.67, 136.24]], [[175.7, 384.55, 128.65, 109.53], [119.57, 335.91, 95.43, 145.93], [189.39, 310.42, 81.67, 136.24]]];
  function poserTable(n) {
    ['kTable', 'kGauche', 'kDroite'].forEach(function (id, m) {
      var o = TABLES[n], i = principale(id), b = o ? o[m] : DA0[id].slice(1);
      i.setAttribute('href', o ? 'assets/objets/table' + n + ['', '-g', '-d'][m] + '.webp' : 'assets/cuisine-da/' + DA0[id][0] + '.webp'); DA[id] = o ? ['../objets/table' + n + ['', '-g', '-d'][m]].concat(b) : DA0[id]; ['x', 'y', 'width', 'height'].forEach(function (k, j) { i.setAttribute(k, b[j]); });
    });
  }
  /* modèles de chaises bébé (outils-patate/decoupe-bebe-boutique.py) : chaise, puis ce qui passe devant elle ; 2 rose et 3 crème : pas de portillon, sa coque sert d'accoudoir ; 0 = origine */
  var BEBES = [null, [[254.14, 315.38, 117.78, 149.08], [254.41, 366.58, 80.12, 43.77]], [[254.14, 316.05, 117.11, 148.4], [254.94, 366.32, 115.77, 58.82]], [[254.14, 316.05, 117.11, 148.4], [254.94, 366.32, 115.77, 58.82]]];
  function poserBebe(n) {
    ['kHaute', 'kTablette'].forEach(function (id, m) {
      var o = BEBES[n], i = principale(id), b = o ? o[m] : DA0[id].slice(1);
      i.setAttribute('href', o ? 'assets/objets/bebe' + n + (m ? '-tablette' : '') + '.webp' : 'assets/cuisine-da/' + DA0[id][0] + '.webp'); DA[id] = o ? ['../objets/bebe' + n + (m ? '-tablette' : '')].concat(b) : DA0[id]; ['x', 'y', 'width', 'height'].forEach(function (k, j) { i.setAttribute(k, b[j]); });
    });
    $('kPorte').style.visibility = n >= 2 ? 'hidden' : '';
  }
  /* chaise bébé : ombre serrée sous le corps, sinon « on dirait qu'elle vole ». Dans le groupe de la chaise, donc retournée avec elle : place d'origine, jamais celle de SIEGES */
  function ombreBebe() {
    var g = $('kOmbH'), h = SIEGES.haute.h, o = enJeu === 'haute' ? Math.max(0, 5 * M.s - 4) : 0, c = o.toFixed(2) + h, q; if (!g) { $('kHaute').insertAdjacentHTML('beforeend', '<g id="kOmbH" pointer-events="none" style="mix-blend-mode:multiply"></g>'); g = $('kOmbH'); } if (g.__c === c) return; g.__c = c;
    q = pr(CH.x + 4 * CH.f[0], h, CH.z + 4 * CH.f[1]); g.innerHTML = o ? '<filter id="kFlouH" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="1.9"/></filter><path transform="translate(' + q[0].toFixed(1) + ' ' + (q[1] + 12).toFixed(1) + ') scale(.88 1.3)" d="M-44 -30C-42 -17 -33 -8 -17 -5.5C-6 -4.5 6 -4.5 17 -5.5C33 -8 42 -17 44 -30Z" fill="#8a6260" filter="url(#kFlouH)" opacity="' + (0.8 * o).toFixed(2) + '"/>' : '';
  }
  var opAv = '';
  function doux(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function ecart(a, b) { var d = (b - a) % (2 * Math.PI); return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d; }
  function tourner(c, dt) { var d = ecart(M.cap, c), m = 7 * dt, r = Math.max(-m, Math.min(m, d * (1 - Math.exp(-dt * 8)))); if (Math.abs(r) < 0.25 * dt) r = Math.max(-0.25 * dt, Math.min(0.25 * dt, d)); M.cap += r; M.pas += Math.abs(r) * 2.6; return Math.abs(r) / dt; }
  function marcher(X, Z) { var v = 0; return function (dt) {   /* mêmes pas que dans le salon */
    var x = X - M.X, z = M.Z - Z, d = Math.hypot(x, z); if (d < 0.8) { M.X = X; M.Z = Z; return true; }
    var c = Math.atan2(x, z), t = tourner(c, dt), g = Math.min(105 * Math.max(0, Math.cos(ecart(M.cap, c))), d * 8 + 12); v += Math.max(-420 * dt, Math.min(300 * dt, g - v)); var n = Math.min(d, v * dt);
    M.X += x / d * n; M.Z -= z / d * n; M.pas += n * Math.PI / 24; M.mar += (Math.min(1, v / 60 + t / 7) - M.mar) * (1 - Math.exp(-dt * 10)); }; }
  function face(c) { return function (dt) { var t = tourner(c, dt); M.mar += (Math.min(0.6, t / 5) - M.mar) * (1 - Math.exp(-dt * 10)); if (Math.abs(ecart(M.cap, c)) < 0.002 && M.mar < 0.06) { M.cap = c; M.mar = 0; return true; } }; }
  function image(now) { raf = 0; if (!ici || (!Q.length && G.c === G.v)) return; var dt = Math.min(0.05, Math.max(0.001, (now - (der || now - 16)) / 1000)); der = now; if (G.c !== G.v) { G.c = G.c < G.v ? Math.min(G.v, G.c + dt / 0.5) : Math.max(G.v, G.c - dt / 0.5); portillon(); } if (Q.length && Q[0](dt)) Q.shift(); dessiner(); if (Q.length) raf = requestAnimationFrame(image); else { suite(); if (!raf) { if (G.c !== G.v) raf = requestAnimationFrame(image); else der = 0; } } }
  function lancer() { der = 0; if (!raf) raf = requestAnimationFrame(image); }
  function saute(S, A, monte) {   /* même petit saut que pour le canapé du salon */
    var t = 0, c0 = null, parti = false, B = S.b, D = monte ? A : S.b, E = monte ? S.b : A; var f = function (dt) {
      t += dt; M.mar *= 0.8; var u = Math.max(0, Math.min(1, (t - 0.15) / 0.46)), e = doux(u), w = monte ? e : 1 - e, q = Math.max(0, t - 0.61); if (c0 === null) c0 = M.cap;
      if (u > 0 && !parti) { parti = true; if (trois) yamP3d.assise(monte); }
      M.X = D[0] + (E[0] - D[0]) * e; M.Z = D[1] + (E[1] - D[1]) * e; M.s = w; M.h = S.h * w + 22 * Math.sin(Math.PI * u); M.cap = c0 + ecart(c0, S.cap) * doux(t / 0.4);
      M.sq = t < 0.15 ? 1 - 0.09 * doux(t / 0.15) : u < 1 ? 0.91 + 0.09 * doux(u * 4) + 0.04 * Math.sin(Math.PI * u) : 1 - 0.1 * Math.sin(q * 15) * Math.exp(-q * 9);
      if (t > 1) { M.sq = 1; M.mar = 0; return true; }
    }; return f;
  }
  function trainer(X, Z, sens) {   /* elle tient le pouf, face à lui : sens 1 = elle recule et le tire, -1 = elle avance et le pousse */
    var v = 0; return function (dt) {
      var x = X - P.X, z = Z - P.Z, d = Math.hypot(x, z); if (d < 0.6) { P.X = X; P.Z = Z; M.X = P.X + TIRE; M.Z = P.Z; M.roule *= 0.8; M.mar *= 0.8; placerPouf(); if (Math.abs(M.roule) < 0.01) { M.roule = 0; M.mar = 0; return true; } return; }
      v += Math.max(-300 * dt, Math.min(160 * dt, Math.min(58, d * 6 + 8) - v)); var n = Math.min(d, v * dt); P.X += x / d * n; P.Z += z / d * n; M.X = P.X + TIRE; M.Z = P.Z;
      M.pas -= sens * n * Math.PI / 20; M.mar += (0.6 - M.mar) * (1 - Math.exp(-dt * 8)); M.roule += (ROULE * sens * sg - M.roule) * (1 - Math.exp(-dt * 6)); placerPouf();
    };
  }
  var ROULE = -0.2;
  /* mains posées sur le pouf : M.tient (0 à 1) donné à la patate (vue3.tient, prisesMaj de js/app-patate3d.js). Avant, les bras étaient tournés ici juste avant le dessin : perdu dès que le salon refaisait son branchement, elle balançait les bras */
  function tenir(oui) { var t = 0; return function (dt) { t += dt; M.mar *= 0.8; M.tient = Math.max(0, Math.min(1, oui ? t / 0.35 : 1 - t / 0.3)); if (t > (oui ? 0.5 : 0.32)) { M.tient = oui ? 1 : 0; M.mar = 0; return true; } }; }
  function fait(f) { return function () { f(); return true; }; }
  function suite() {   /* appelé quand elle a fini : ce qu'on lui a demandé entre-temps */
    if (!ici || Q.length) return; if (voulu !== 'haute' && sur !== 'haute') G.v = 0;
    if (voulu === sur && X.assis && (sur || Math.hypot(M.X - CENTRE[0], M.Z - CENTRE[1]) <= 2)) X.assis(sur);
    if (voulu === sur) { if (!sur && !loin && Math.hypot(M.X - CENTRE[0], M.Z - CENTRE[1]) > 2) { Q.push(marcher(CENTRE[0], CENTRE[1]), face(0)); lancer(); } return; }
    if (sur) {
      var S0 = SIEGES[sur], A0 = sur === 'pouf' ? [P.X + TIRE, P.Z] : S0.a; if (sur === 'haute') Q.push(porte(1), porteFinie()); Q.push(saute(S0, A0, false));
      if (sur === 'pouf') Q.push(face(-sg * Math.PI / 2), tenir(true), trainer(PF[0], PF[1], -1), tenir(false)); else S0.par.slice().reverse().forEach(function (w) { Q.push(marcher(w[0], w[1])); });
      Q.push(fait(function () { if (sur === 'haute' && voulu !== 'haute') G.v = 0; sur = enJeu = null; })); if (!voulu) Q.push(marcher(CENTRE[0], CENTRE[1]), face(0));
    } else if (voulu) {
      var n = voulu, S = SIEGES[n]; S.par.forEach(function (w) { Q.push(marcher(w[0], w[1])); });
      if (n === 'pouf') Q.push(marcher(PF[0] + TIRE + 30 * sg, PF[1] + 6), marcher(PF[0] + TIRE, PF[1]), face(-sg * Math.PI / 2), tenir(true), trainer(MILIEU[0], MILIEU[1], 1), tenir(false)); else { if (n === 'haute') Q.push(porte(1), porteFinie()); Q.push(marcher(S.a[0], S.a[1]), face(S.cap)); }
      Q.push(fait(function () { enJeu = n; Q.splice(1, 0, saute(S, [M.X, M.Z], true), porte(0), porteFinie(), fait(function () { sur = n; bout(); })); }));
    }
    lancer();
  }
  function bout() { if (cp) cp.classList.toggle('k2assis', !!sur && voulu === sur); }
  /* promenade : liste d'étapes (va, face, reste, beurk), puis retour au milieu ; toute demande l'interrompt */
  function reste(d, f) { var t = 0, ok = !f, g = function (dt) { t += dt; M.mar *= 0.8; M.roule = 0.05 * Math.sin(t * 2.6) * Math.min(1, t * 2) * Math.min(1, Math.max(0, (d - t) * 2.5)); if (!ok && t > 0.25) ok = f() || t > 1.6; if (t > d) { M.roule = 0; return true; } }; g.calme = true; return g; }
  function beurk() { var t = 0, c0 = null; return function (dt) { t += dt; if (c0 === null) c0 = M.cap; var e = Math.sin(Math.PI * Math.min(1, t / 0.9)); M.cap = c0 + 0.24 * e * Math.sin(t * 21); M.sq = 1 - 0.03 * e; if (t > 0.9) { M.cap = c0; M.sq = 1; return true; } }; }   /* elle secoue la tête et le corps */
  function promener(L) {
    if (!ici || !trois || Q.length || sur || voulu || enJeu) return false; loin = true;
    L.forEach(function (a) { Q.push(a[0] === 'va' ? marcher(a[1], a[2]) : a[0] === 'face' ? face(a[1]) : a[0] === 'beurk' ? beurk() : reste(a[1], a[2])); }); Q.push(fait(function () { loin = false; })); lancer(); return true;
  }
  function demander(n) { loin = false; M.roule = 0; M.sq = 1; voulu = n; bout(); if (!sur && !enJeu && libre()) Q = []; suite(); }
  function libre() { return Math.abs(P.X - PF[0]) < 0.6; }   /* le pouf n'est pas en route */
  function touche(x, y) {
    var r = null; [['pouf', 'kPouf'], ['haute', 'kHaute'], ['gauche', 'kGauche']].forEach(function (a) { if (r || X.siegeLa && !X.siegeLa(a[0])) return; [].forEach.call($(a[1]).querySelectorAll('path,image'), function (e) { if (r || e.getAttribute('filter')) return; var b = e.getBoundingClientRect(); if (x > b.left - 3 && x < b.right + 3 && y > b.top - 3 && y < b.bottom + 3) r = a[0]; }); }); return r;
  }
  /* menu des plats : fermé, il ne reste que la jauge et « Nourrir » ; ouvert, elle est sur sa chaise haute et la pièce se rapproche */
  function cadrer() {
    var sc = $('mzlScene').style, W = cp.clientWidth, k = Math.min(+(/scale\(([\d.]+)/.exec(sc.transform) || [0, 1])[1], 0.861 * W / 393) /* jamais plus grand que la maquette : les bords restent loin des objets, même sur un écran plus haut */, d = $('k2'), x = 0, y = 0, n = voulu || (X.siege ? X.siege() : 'haute'), q = n ? pr(SIEGES[n].b[0], 60, SIEGES[n].b[1]) : pr(CENTRE[0], 60, CENTRE[1]), z = k; d.style.left = '0px';
    if (ouvert) { z = k * 1.45; x = W / 2 - q[0] * z; y = 285 - q[1] * z; } else x = (W - 393 * k) / 2; var v = X.vue && X.vue(k, W, cp.clientHeight); if (v) { x = v[0]; y = v[1]; z = v[2]; }
    d.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + z + ')';
  }
  function menu(o) { ouvert = o; cp.classList.toggle('k2ouvert', o); if (o) { voulu = X.siege ? X.siege() : 'haute'; cp.classList.toggle('k2table', voulu === 'gauche'); } cadrer(); if (o) { demander(voulu); X.dire(voulu); } E.bas(); X.menu(o); }   /* fermé : elle reste assise, « Se lever » apparaît */
  var MURS = [['Crème', '#fde8d6'], ['Rose', '#ffcbc7'], ['Vert doux', '#d3e4d0'], ['Bleu doux', '#cfe0e6']].concat(window.yamPapiers ? window.yamPapiers.plus.filter(function (m) { return m.id !== 'bleu'; }).map(function (m) { return [m.nom, m.fond, m]; }) : []);   /* puis les papiers peints, js/app-papiers.js ; le carrelage et la bande corail ne changent pas */
  function peindre(n) { if (!MURS[n]) return; var pm = MURS[n][2], Y = window.yamPapiers, vieux = $('kPapier'); if (vieux) vieux.remove(); $('kMur').setAttribute('fill', MURS[n][1]); if (pm && (!pm.uni || pm.raie)) $('kMur').insertAdjacentHTML('afterend', '<g id="kPapier"><defs>' + Y.defs(pm, 'kPp') + '</defs>' + Y.dessine(pm, function (u, h) { return pu(u, h, 0); }, [-300, 300, 112, 640], function (x, y) { return x > -70 && x < 463 && y > -170 && y < 420; }, 'kPp') + '</g>'); if (window.yamMurHaut) window.yamMurHaut(); [].forEach.call($('kTeintes').children, function (x, i) { x.classList.toggle('on', i === n); }); }
  function remettre() { loin = false; Q = []; cancelAnimationFrame(raf); raf = 0; der = 0; sur = voulu = enJeu = null; bout(); M.s = M.h = M.roule = M.tient = M.mar = 0; M.sq = 1; M.X = CENTRE[0]; M.Z = CENTRE[1]; M.cap = 0; P.X = PF[0]; P.Z = PF[1]; placerPouf(); G.c = G.v = 0; portillon(); if (trois) yamP3d.assise(false, true); dessiner(); }   /* mode Modifier : tout le monde à sa place */
  function monter(el, traits) {   /* traits : ventre qui gargouille */
    cp = el; var d = document.createElement('div'); d.id = 'k2'; d.className = 'mzl-scene';
    d.innerHTML = svg('kFond', 0, lesDefs0 + fond) + couches + '<div class="mzl-slot" id="k2Slot" style="left:0;top:0;transform-origin:50% 0;z-index:13">' + traits + '</div>' + svg('kDevant', 21, devant);
    cp.insertBefore(d, cp.firstChild);
    cp.insertAdjacentHTML('beforeend', '<button type="button" id="kPeindre" class="kRond" aria-label="Couleur des murs"><svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><rect x="3" y="4" width="18" height="8" rx="2.600" fill="#f08c7a"/><path d="M5.800 6.500h9" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".6"/><path d="M21 8h2.500q1.500 0 1.500 1.500V14q0 1.500-1.500 1.500H14V18" fill="none" stroke="#d4306f" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/><rect x="11.800" y="17.500" width="4.400" height="8" rx="2.100" fill="#a8653f"/></svg></button><div id="kTeintes">' + MURS.map(function (m, i) { return '<button type="button" class="sTeinte' + (i ? '' : ' on') + '" data-t="' + i + '" style="background:' + m[1] + '" aria-label="' + m[0] + '">' + (m[2] ? window.yamPapiers.pastille(m[2]) : '') + '</button>'; }).join('') + '</div>');
    cp.insertAdjacentHTML('beforeend', '<button type="button" id="kLever" class="kRond" aria-label="Se lever"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 12.500V3.500M11.800 7.500L16 3.300l4.200 4.200" fill="none" stroke="#d4306f" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.500 19v-2.500a3 3 0 0 1 3-3h1M23.500 19v-2.500a3 3 0 0 0-3-3h-1" fill="none" stroke="#e8806f" stroke-width="2.800" stroke-linecap="round"/><path d="M4 19.500a2.700 2.700 0 0 1 5.400 0V21h13.200v-1.500a2.700 2.700 0 0 1 5.400 0V25a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#f08c7a"/><path d="M8 27v2M24 27v2" stroke="#a8653f" stroke-width="2.600" stroke-linecap="round"/></svg></button><button type="button" id="kFermer" class="kRond" aria-label="Fermer"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#d4306f" stroke-width="3.200" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'); slot = $('k2Slot');
    cp.addEventListener('click', function (e) {   /* avant js/app-cuisine.js, qui garde : ménage, niveaux, pièces, « Tous » et favoris */
      var b = e.target.closest('button'), a = b && b.dataset.a; function stop() { e.stopPropagation(); e.preventDefault(); }
      if (e.target.closest('.sFl')) return;   /* flèches des pastilles : js/app-salon.js */
      if (E.paliers()) { if (e.target.closest('.cui-paliers') || a === 'niveaux' || a === 'argent') return; stop(); E.fermerPaliers(); return; }
      if (E.menu()) { if (e.target.closest('.cui-grille') || a === 'menu') return; stop(); E.fermerMenu(); return; }
      if (!edite && /^(net|niveaux|argent|menu)$/.test(a || '')) return;
      stop(); if (X.clic(e, b)) return;
      if (b && a === 'nourrir') { menu(true); return; }
      if (b && a === 'edition') { modifier(!edite); return; }
      if (b && b.id === 'kPeindre') { if (cp.classList.toggle('k2peint')) window.yamPalette($('kTeintes'), cp, [].findIndex.call($('kTeintes').children, function (x) { return x.classList.contains('on'); }) + 1, MURS.map(function (m, i) { return m[2] || (i === 3 ? { id: 'bleu' } : null); })); return; } if (b && b.dataset.t) { peindre(+b.dataset.t); X.mur(+b.dataset.t); return; }
      if (edite) return;
      if (b && b.id === 'kLever') { demander(null); X.dire(null); return; } if (b && b.id === 'kFermer') { menu(false); return; }
      if (b || e.target.closest('.cui-bas')) return; if (ouvert) { menu(false); return; } var n = touche(e.clientX, e.clientY); if (n) { n = voulu === n ? null : n; demander(n); X.dire(n); }
    }, true);
    ['pointerdown', 'pointerup', 'pointermove', 'pointercancel'].forEach(function (n) { cp.addEventListener(n, function (e) { if (e.target.closest('.cui-paliers,.cui-bas')) return; e.stopPropagation(); X.doigt(n, e); }, true); });
    X.monter(cp);
  }
  function modifier(o) { if (edite === o) return; edite = o; cp.classList.toggle('k2edite', o); cp.classList.remove('k2peint'); if (o) { if (ouvert) menu(false); if (voulu) X.dire(null); remettre(); } E.editer(o); X.edite(o); }
  /* une couche par meuble : elle ne quitte jamais la page. 0 pièce, 1 four, 2-8 meubles derrière elle, 9 nuit, 10 feu, 11 ombres, 12 ménage, 13 la patate, 14-20 meubles devant elle, 21 plats et repères */
  function couche(id, z, y0, y1, t) { return '<svg id="' + id + '" class="kC" width="513" height="' + (y1 - y0) + '" viewBox="-60 ' + y0 + ' 513 ' + (y1 - y0) + '" style="left:-60px;top:' + y0 + 'px;z-index:' + z + '">' + t + '</svg>'; }
  /* portillon : dessiné, pas en images. Redessiné à chaque pas de l'ouverture, une image y disparaissait le temps d'être décodée (iPhone un peu lent) */
  var PORTE = '<defs><linearGradient id="kBoisB" x2="0" y2="1"><stop offset=".08" stop-color="#ecc59d"/><stop offset=".3" stop-color="#edc69f"/><stop offset=".5" stop-color="#e3b68c"/><stop offset=".75" stop-color="#cc986d"/><stop offset="1" stop-color="#b6825a"/></linearGradient><linearGradient id="kBoisG" x2=".2" y2="1"><stop offset="0" stop-color="#e2b083"/><stop offset="1" stop-color="#c98f62"/></linearGradient><linearGradient id="kBoisD" x2="0" y2="1"><stop offset="0" stop-color="#c08a60"/><stop offset="1" stop-color="#b57d55"/></linearGradient></defs>' +
    '<g id="kBarre"><rect x="1" y="1" width="304" height="30" rx="12" fill="url(#kBoisB)"/><ellipse cx="294" cy="16" rx="10.500" ry="13.500" fill="#d9a879"/></g>' +
    '<g id="kPoteau"><path d="M2 20Q3 9 23 3V137Q5 131 3 124Z" fill="url(#kBoisG)"/><path d="M22 3Q42 8 43 20V120Q42 130 23 137Z" fill="url(#kBoisD)"/><path d="M5 17Q9 6 22 3Q37 6 41 16Q30 13 22 24Q14 15 5 17Z" fill="#edc69f"/></g>';
  function meubles() {
    var L = {}; coin().concat(habille(pouf()), '<g id="kPorte">' + PORTE + '</g>').forEach(function (g) { L[/<g id="(\w+)"/.exec(g)[1]] = g; });
    return OB.map(function (e, i) { var b = DA[e[0]] || DA.kHaute; return couche('c' + e[0], 2 + i, e[0] === 'kPouf' ? 400 : Math.floor(b[2] - 75), Math.ceil(b[2] + b[4] + 40), L[e[0]]); }).join('');
  }
  var fond = piece() + [fenetre(), tasses(), bocaux(), tableau(), lampe(), tapis()].map(habille).join(''), devant = '<g id="kVides"></g><g id="kVol"></g>', OBJ = window.yamObjets ? window.yamObjets.cuisine.objet[0] : ['vase', 330, 640, 1, 1, ''],
    couches = couche('cFour', 1, 210, 450, habille(four())) + meubles() + '<svg id="kNuit" width="1193" height="1200" viewBox="-400 -200 1193 1200" style="left:-400px;top:-200px;z-index:9"></svg><div class="kFeu"></div>' +
      '<svg id="kOmbre" class="kC" width="120" height="40" viewBox="-60 -20 120 40" style="left:-60px;top:-20px;z-index:11"><ellipse rx="53.200" ry="16.800" fill="url(#kOmb)" opacity=".26"/><ellipse rx="38" ry="12" fill="url(#kOmb)" opacity=".5"/></svg>' + couche('kOmbP', 11, 480, 760, '') + couche('cObjet', 21, 400, 680, '<g id="kObjet"><image href="assets/cuisine-da/' + OBJ[0] + '.webp" x="' + OBJ[1] + '" y="' + OBJ[2] + '" width="' + OBJ[3] + '" height="' + OBJ[4] + '" preserveAspectRatio="none"/></g>'), lesDefs0 = lesDefs();   /* en dernier : les dessins ci-dessus remplissent les couleurs */
  function ouvrir(avec3d) {   /* elle arrive du salon, par la gauche */
    ici = true; trois = avec3d; ouvert = false; cp.classList.remove('k2ouvert'); X.ouvrir(); slot.style.opacity = 1; $('k2').style.transition = 'none'; cadrer(); $('k2').getBoundingClientRect(); $('k2').style.transition = '';
    M.s = M.h = M.roule = M.tient = 0; M.sq = 1; loin = false; sur = voulu = enJeu = null; bout(); P.X = PF[0]; P.Z = PF[1]; placerPouf(); G.c = G.v = 0; portillon(); M.X = GAUCHE[0]; M.Z = GAUCHE[1]; M.cap = Math.PI / 2; M.mar = 0; M.pas = 0; der = 0;
    if (trois) { yamP3d.assise(false, true); yamP3d.salon(vue3); }
    Q = [marcher(CENTRE[0], CENTRE[1]), face(0)]; dessiner(); lancer();
  }
  function fermer() { if (!ici) return; modifier(false); ici = false; X.fermer(); Q = []; cancelAnimationFrame(raf); raf = 0; if (trois) { yamP3d.salon(null); yamP3d.assise(false, true); } }
  function bouche() { var p = pr(M.X, M.h, M.Z), k = 0.53 * KO * ech(M.Z); return [p[0] + (24 + 10 * M.s) * k * Math.sin(M.cap), p[1] - 78 * k + 6 + 17 * M.s]; }
  function tete() { return [pr(M.X, 0, M.Z)[0], bouche()[1] - 1.15 * (78 * 0.53 * KO * ech(M.Z) - 6)]; }   /* sommet de sa tête, debout ou assise */
  K = { X: X, DA0: DA0, pouf: poserPouf, table: poserTable, bebe: poserBebe, promener: promener, CENTRE: CENTRE, pr: pr, DA: DA, cadrer: cadrer, bouche: bouche, tete: tete, cotes: cotes, ouvert: function () { return ouvert; }, M: M, peindre: peindre, demander: demander, etat: function () { return [sur, voulu, Q.length]; } };
  window.yamCuisinePiece = { monter: function (el, moteur, traits) { E = moteur; monter(el, traits); }, slot: function () { return slot; }, ouvrir: ouvrir, fermer: fermer, cadrer: cadrer, essai: K };
})();

/* ==================== 2. OBJETS, FOUR, REPAS, CURIOSITÉ ==================== */
(function () {
  var X = K.X, DA = K.DA, $ = function (i) { return document.getElementById(i); }, page = null, edite = false, choisi = '';

  /* ================= CHANGER LES PLACES (nouvelle DA seulement) ================= */
  /* rang : objets qui peuvent échanger leur place ; lieux : milieu de chaque place ; pris[rang][i] = objet posé à la place i */
  var RANGS = {
    haut: [[58.2, 143], [198.2, 165], [333.3, 122.5]], eta: [[45.9, 240], [334.3, 240]], sur: [[18.1, 293], [119.7, 281]], sol: [[63.6, 350], [329.4, 350]], pouf: [[34.6, 600], [358.4, 600]]
  };
  var OB = {   /* g : groupes dessinés ; r : rang ; o : place d'origine */
    fenetre: { r: 'haut', o: 0, g: ['kFenetre'] }, lampe: { r: 'haut', o: 1, g: ['kLampe'] }, cadre: { r: 'haut', o: 2, g: ['kTableau'] }, tasses: { r: 'eta', o: 0, g: ['kTasses'] }, bocaux: { r: 'eta', o: 1, g: ['kBocaux'] }, biscuits: { r: 'sur', o: 0, g: ['kBiscuits'] }, vase: { r: 'sur', o: 1, g: ['kVase'] },
    plan: { r: 'sol', o: 0, g: ['kFour'] }, repas: { r: 'sol', o: 1, g: ['kDroite', 'kHaute', 'kTablette', 'kPorte', 'kGauche', 'kTable'] }, pouf: { r: 'pouf', o: 0, g: ['kPouf'] }
  };
  var pris = { haut: ['fenetre', 'lampe', 'cadre'], eta: ['tasses', 'bocaux'], sur: ['biscuits', 'vase'], sol: ['plan', 'repas'], pouf: ['pouf', null] };
  /* pièces qu'on retire et remet : nom, objet déplacé avec elle (OB), dessins ; une pièce retirée garde sa place */
  var PI = { fenetre: ['fenetre', ['kFenetre']], lampe: ['lampe', ['kLampe']], cadre: ['cadre', ['kTableau']], tasses: ['tasses', ['kTasses']], bocaux: ['bocaux', ['kBocaux']], biscuits: ['biscuits', ['kBiscuits']], vase: ['vase', ['kVase']], plan: ['plan', ['kFour']], pouf: ['pouf', ['kPouf']],
    table: ['repas', ['kTable', 'kGauche', 'kDroite']] /* les deux chaises vont toujours avec la table */, bebe: ['repas', ['kHaute', 'kTablette', 'kPorte']], tapis: [null, ['kTapis']],
    desG: [null, ['kDesG']], desD: [null, ['kDesD']] /* posés sur une étagère de la boutique ; celle d'origine a les siens dans son image */, objet: [null, ['kObjet']] /* au sol, devant : robot, sapin, cadeaux ; aucun au départ */ };
  var ote = { objet: true, desG: true, desD: true };   /* une étagère de la boutique arrive VIDE : bocaux et tasses sont des articles à part (31 déc, sa remarque) */
  /* modèles au choix, par pièce : [groupe, [images et places]] ; un objet sans ligne ici n'a qu'un modèle. Mêmes suspensions au salon */
  var MODS = { lampe: ['kLampe', [['lampe', 161.66, 104.87, 73.18, 120.07], ['lampe-2', 148.5, 104.87, 96.00, 99.41], ['lampe-3', 154.5, 104.87, 84.00, 106.48], ['lampe-4', 152.5, 104.87, 88.00, 106.86], ['lampe-5', 148.5, 104.87, 96.00, 94.43], ['lampe-6', 148.5, 104.87, 96.00, 93.68], ['lampe-7', 148.5, 104.87, 96.00, 93.68]]] };
  /* n : numéro (0 = origine) ; lettre LMOD = ligne « cui2-x » enregistrée pour le couple. Objets de la boutique, à la suite : js/app-objets.js */
  var LMOD = { lampe: 'l', fenetre: 'w', cadre: 'c', tasses: 'g', bocaux: 'd', desG: 'i', desD: 'j', vase: 'v', plan: 'n', tapis: 't', objet: 's', table: 'r', bebe: 'h', pouf: 'u' }, mod = {};
  Object.keys(LMOD).forEach(function (n) { var L = window.yamObjets ? window.yamObjets.cuisine[n] : [], g = PI[n][1][0]; mod[n] = 0; if (MODS[n]) MODS[n][1] = MODS[n][1].concat(L); else MODS[n] = [g, (DA[g] ? [DA[g]] : []).concat(L)]; });
  ['desG', 'desD', 'objet'].forEach(function (n) { DA[MODS[n][0]] = MODS[n][1][0]; });
  function modele(n, i) {
    var a = MODS[n][1][i], g = MODS[n][0], e; if (!a) return; mod[n] = i;
    if (n === 'table' || n === 'bebe') return K[n](i);   /* plusieurs dessins, ou une assise : partie 1 */
    if (n === 'pouf') { K.pouf(i); var q = DA.kPouf; ombre(g, i > 9 ? '<ellipse cx="' + (q[1] + q[3] / 2).toFixed(1) + '" cy="' + (q[2] + q[4] - 4).toFixed(1) + '" rx="' + (q[3] * 0.4).toFixed(1) + '" ry="12" fill="#5b2c1e" opacity=".22" filter="url(#kFlou)"/>' : ''); if (i > 9 && !edite && (K.etat()[0] === 'pouf' || K.etat()[1] === 'pouf')) K.demander(null); return; }
    DA[g] = a; e = principale(g); e.setAttribute('href', 'assets/cuisine-da/' + a[0] + '.webp'); ['x', 'y', 'width', 'height'].forEach(function (k, j) { e.setAttribute(k, a[j + 1]); }); ombre(g, a[5]);
    if (n === 'fenetre') { var u = $(g).querySelector(':scope > .kFenN'); u.setAttribute('href', 'assets/cuisine-da/' + (i ? a[0].replace(/-jour$/, '-nuit') : 'fenetre-nuit') + '.webp'); ['x', 'y', 'width', 'height'].forEach(function (k, j) { u.setAttribute(k, a[j + 1]); }); }
    if (n === 'lampe') $(g).querySelector('path').setAttribute('d', $(g).querySelector('path').getAttribute('d').replace(/L([\d.]+),[\d.]+(v16)?$/, function (t, x) { return 'L' + x + ',' + (/objets/.test(a[0]) ? '107' : FIL); }));   /* lampes de la boutique : le fil s'arrête à leur sommet, sinon on le voit au travers */
    if (n === 'plan') { var lu = $(g).querySelector(':scope > .fContour'); if (lu) lu.remove(); /* lueur « four prêt » : à refaire à sa forme */ placer('biscuits', 0, 0); placer('vase', 0, 0); four.bati(); }
    if (n === 'objet') placerObjet();
    if (n === 'tasses' || n === 'bocaux') montrer();
    if (surPlan(n)) placer(n, 0, 0);   /* un objet large reste sur le plan */
  }
  var FIL = '137';
  function ombre(g, h) {   /* ombre du modèle ; sans elle, celle de l'objet d'origine */
    [].forEach.call($(g).children, function (e) { if (e.getAttribute('class') === 'kOmN') e.remove(); else if (e.tagName === 'path' && e.getAttribute('filter')) e.style.display = h ? 'none' : ''; });
    if (h) $(g).insertAdjacentHTML('afterbegin', '<g class="kOmN">' + h + '</g>');
  }
  function etagere(n) { return mod[n] > 0 && mod[n] < 5; }   /* étagère de la boutique : on choisit ce qu'elle porte */
  var PORTE_DE = { desG: 'tasses', desD: 'bocaux', biscuits: 'plan', vase: 'plan' };
  function possible(n) { var p = PORTE_DE[n]; return !p || !ote[p] && (p === 'plan' || etagere(p)); }   /* son support est là */
  var charge = null;
  function dejaChoisis() {   /* objets du couple, gardés sur ce téléphone par js/app-cuisine.js */
    var V = {}, L = []; try { V = JSON.parse(localStorage.getItem('yam_cui_piece_' + window.yamGetUser().couple_id)) || {}; } catch (e) {}
    Object.keys(LMOD).forEach(function (n) { var i = V[LMOD[n]] - 1, a = MODS[n][1][i]; if (!a || !i && n !== 'objet') return; if (n === 'table') ['', '-g', '-d'].forEach(function (x) { L.push('../objets/table' + i + x); }); else L.push(a[0]); if (n === 'bebe') L.push(a[0] + '-tablette'); if (n === 'fenetre') L.push(a[0].replace(/-jour$/, '-nuit')); }); return L;
  }
  window.yamCuisinePiece.precharger = function () {   /* dès l'entrée dans la maison : les images sont prêtes avant d'ouvrir la cuisine */
    if (charge) return charge.fin; charge = Object.keys(K.DA0).map(function (k) { return K.DA0[k][0]; }).concat(dejaChoisis(), 'fenetre-nuit', 'lumiere', 'aura-four').map(function (n) { var i = new Image(); i.src = 'assets/cuisine-da/' + n + '.webp'; if (i.decode) i.ok = i.decode().catch(function () {}); return i; });
    return charge.fin = Promise.all(charge.map(function (i) { return i.ok; }));
  };
  /* ---------- commun au couple : table patate_meubles, lignes cui2-* (ignorées par l'ancienne cuisine et par le salon) ----------
     p : places ; o : objets retirés ; m : couleur du mur ; f : four (plat, état, fin de cuisson) ; a : assise et minute où on l'a demandée */
  var LET = { fenetre: 'F', lampe: 'L', cadre: 'C', tasses: 'T', bocaux: 'B', biscuits: 'G', vase: 'V', plan: 'P', repas: 'R', pouf: 'O', table: 'R', bebe: 'H', tapis: 'S', desG: 'J', desD: 'K' }, vuAssis = '';
  function codePlaces(p) { return Object.keys(p).map(function (r) { return p[r].map(function (n) { return n ? LET[n] : '0'; }).join(''); }).join('-'); }
  function direPlaces() { E.dire('p', codePlaces(pris)); }
  function direOtes() { E.dire('o', Object.keys(ote).filter(function (n) { return LET[n]; }).map(function (n) { return LET[n]; }).join('') || '0'); }
  function direFour(s) { E.dire('f', PLATS.indexOf(F.plat) + s + Math.round(F.fin / 1000).toString(36)); }
  function hier() { return E.jour(F.fin - CUISSON) !== E.jour(E.maintenant()); }   /* plat lancé un autre jour : le four est de nouveau libre */
  X.mur = function (n) { E.dire('m', n); };
  X.dire = function (n) { vuAssis = (n || 'debout') + '-' + Math.floor(E.maintenant() / 60000).toString(36); E.dire('a', vuAssis); };
  window.yamCuisinePiece.lire = function (V) {   /* V : { p, o, m, f, a } reçus du serveur, ou gardés sur ce téléphone */
    if (!page || edite) return; var m;
    if (V.p && V.p !== codePlaces(pris)) {
      var L = V.p.split('-'), n2 = {}, ok = L.length === 5; Object.keys(pris).forEach(function (r, i) { n2[r] = (L[i] || '').split('').map(function (c) { return pris[r].filter(function (n) { return (n ? LET[n] : '0') === c; })[0]; }); if (n2[r].length !== pris[r].length || n2[r].indexOf(undefined) >= 0 || n2[r][0] === n2[r][1]) ok = false; });
      if (ok) { pris = n2; toutPlacer(); reposer(); }
    }
    if (V.o || V.i || V.j) { var av = Object.keys(ote).sort().join(), o2 = {}; if (ote.objet) o2.objet = true; Object.keys(PI).forEach(function (n) { if (LET[n] && (V.o || '').indexOf(LET[n]) >= 0 || /^des/.test(n) && !V[LMOD[n]]) o2[n] = true; }); if (Object.keys(o2).sort().join() !== av) { ote = o2; montrer(); reposer(); } }
    if (V.m) K.peindre(+V.m);
    Object.keys(MODS).forEach(function (n) { var i = +V[LMOD[n]] - 1; if (MODS[n][1][i] && i !== mod[n]) modele(n, i); });
    if (V.s && !(+V.s) !== !!ote.objet) { if (+V.s) delete ote.objet; else ote.objet = true; montrer(); }   /* « 0 » : rien au sol */
    if (!F.occupe && (m = /^([0-4])([csm])([0-9a-z]+)$/.exec(V.f || ''))) {   /* c : au four ; s : servi, pas encore mangé ; m : mangé */
      F.plat = PLATS[m[1]]; F.fin = parseInt(m[3], 36) * 1000; F.don = m[2] === 's' ? F.plat : null;
      F.e = m[2] === 'c' ? (E.maintenant() >= F.fin ? 'pret' : 'cuit') : m[2] === 'm' && hier() ? 'libre' : 'fini';
      if (F.don && !(T && T.don)) poserPlat(F.don, true); if (!F.don && T && T.don) { F.mange = false; enlever(); } four.etat(); barre();
    }
    if (V.a && V.a !== vuAssis && (m = /^(haute|gauche|pouf|debout)-([0-9a-z]+)$/.exec(V.a))) {   /* demandée il y a moins d'une demi-heure, ici ou sur l'autre téléphone */
      vuAssis = V.a; var s = m[1] === 'debout' ? null : m[1];
      if (E.maintenant() / 60000 - parseInt(m[2], 36) < 30 && !F.occupe && !F.mange && !F.zoom && !K.ouvert() && (!s || X.siegeLa(s)) && K.etat()[1] !== s) K.demander(s);
    }
  };
  function surPlan(n) { return n === 'biscuits' || n === 'vase'; }
  function la(n) { return !ote[n] && possible(n) && (!/^des/.test(n) || euDe(n) === mod[n]); }
  function montrer() { Object.keys(PI).forEach(function (n) { PI[n][1].forEach(function (g) { $(g).classList.toggle('kOte', surPlan(n) ? !!ote[n] : !la(n)); }); }); eclairer(); }
  function euDe(n) {   /* modèle à poser : celui en place, sinon le premier qu'ils ont ; -1 = aucun, donc pas de « + » */
    var A = window.yamArticles, L = MODS[n] ? MODS[n][1] : null; if (/^des/.test(n) && A && !A.connu()) return -1;   /* achats pas encore lus : étagère vide */
     if (!A || !L || !L[mod[n]] || A.libre(L[mod[n]][0])) return mod[n] || 0;
    return L.findIndex(function (a) { return A.libre(a[0]); });
  }
  document.addEventListener('yam-articles', function () { if (!page) return; montrer(); if (edite && !glisse) { halos(); pastilles(); } });
  function mettre(n, oui) { if (oui && MODS[n] && euDe(n) >= 0 && euDe(n) !== mod[n]) { modele(n, euDe(n)); if (n !== 'objet') E.dire(LMOD[n], mod[n] + 1); } else if (oui && /^des/.test(n)) E.dire(LMOD[n], mod[n] + 1);   /* cette ligne dit aussi qu'il y a quelque chose sur l'étagère */ if (oui) delete ote[n]; else ote[n] = true; if (n === 'objet') E.dire('s', oui ? mod.objet + 1 : '0'); else direOtes(); montrer(); if (oui) PI[n][1].forEach(function (g) { pop(principale(g)); }); reposer(); }
  function pop(e) { if (!e) return; e.classList.remove('kPop'); e.getBoundingClientRect(); e.classList.add('kPop'); }
  function ou(n) { return pris[OB[n].r].indexOf(n); }
  function miroir() { return ou('plan') === 1; }   /* plan à droite : plan et coin repas sont retournés, la perspective reste juste */
  var MIR = 'translate(393 0) scale(-1 1) ';
  /* dessus de chaque plan de travail : hauteur de pose à chaque place, par rapport à l'origine, et bord droit à ne pas dépasser. Mesuré sur l'image : le bas de l'objet reste 3 à 5 au-dessus du bord avant, sinon il semble tomber */
  var DESSUS = [[0, 0, 147], [-14.5, -12.1, 135], [3, 5.4, 143], [-10, -7.1, 137]];
  function base(n) {
    var o = OB[n], i = ou(n), L = RANGS[o.r], dx = L[i][0] - L[o.o][0], dy = 0; if (o.r === 'sol') return miroir() ? MIR : ''; if (n === 'pouf') return '';
    if (o.r === 'sur') { var D = DESSUS[mod.plan], b = DA[o.g[0]]; dy = (i === o.o ? 0 : i ? -4.7 : 2.5) + D[i]; if (i) dx = Math.min(dx, D[2] - b[1] - b[3]); else dx = Math.max(dx, Math.min(0.5, 2 - b[1])); }
    else if (i !== o.o && n === 'lampe') dy = -25;
    return dx || dy ? 'translate(' + dx.toFixed(1) + ' ' + dy.toFixed(1) + ') ' : '';
  }
  function placer(n, x, y, saute) {   /* x, y : déplacement sous le doigt */
    var t = (x || y ? 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') ' : '') + base(n);
    if (n === 'pouf') $('kPouf').style.translate = x || y ? x.toFixed(1) + 'px ' + y.toFixed(1) + 'px' : ''; else OB[n].g.forEach(function (g) { $(g).setAttribute('transform', t); });
    if (saute) images(n).forEach(pop);
  }
  function images(n) { return OB[n].g.map(function (g) { return [].filter.call($(g).children, function (e) { return e.tagName === 'image'; })[0]; }).filter(Boolean); }
  function placerObjet() { $('kObjet').setAttribute('transform', ou('pouf') ? 'translate(' + (mod.objet > 2 ? -323.8 : -267) + ' 0)' : ''); }   /* au sol : toujours du côté libre, à l'opposé du pouf ; un second pouf est au même endroit que le premier en face */
  function toutPlacer() { Object.keys(OB).forEach(function (n) { placer(n, 0, 0); }); placerObjet(); var c = (miroir() ? -1 : 1) + ',' + (ou('pouf') ? -1 : 1); if (c !== cote) { cote = c; K.cotes(miroir() ? -1 : 1, ou('pouf') ? -1 : 1); if (mod.pouf > 9) modele('pouf', mod.pouf); } eclairer(); }
  var cote = '1,1';   /* elle ne revient au milieu que si la table, le plan ou le pouf changent de côté */
  /* nuit : la pièce est sombre, la lampe éclaire là où elle est posée ; lampe et fenêtre redessinées au-dessus du voile */
  function nuitHtml() {   /* obscurité avec un cône découpé sous la lampe : assets/cuisine-da/lumiere.webp (outils-patate/lumieres.py) */
    return '<image class="kLum" href="assets/cuisine-da/lumiere.webp" y="-200" width="1602" height="1200" preserveAspectRatio="none"/><rect class="kNoir" x="-400" y="-200" width="1193" height="1200" fill="#1f1315" opacity=".66"/><use href="#kFenetre"/><use href="#kLampe"/>';
  }
  function clarte(x, y) { if (!la('lampe')) return 0.42; var t = (y - 205) / 585, u = (Math.abs(x - RANGS.haut[ou('lampe')][0]) / (135 + 305 * t) - 0.55) / 0.8; u = Math.max(0, Math.min(1, u)); return 1 - 0.56 * u * u * (3 - 2 * u); }   /* même cône, pour les meubles dessinés devant elle */
  function eclairer() {
    if (!document.querySelector('.kLum')) return; var m = miroir(); page.classList.toggle('k2noir', !la('lampe')); document.querySelector('.kLum').setAttribute('x', RANGS.haut[ou('lampe')][0] - 800); document.querySelector('.kFeu').style.left = (m ? 329.4 : 63.6) - 120 + 'px';
    [['kDroite', 235, 430], ['kHaute', 330, 440], ['kTablette', 300, 420], ['kPorte', 290, 430], ['kGauche', 160, 460], ['kTable', 239, 460], ['kPouf', 0, 590], ['kObjet', 0, 640]].forEach(function (a) { var x = a[0] === 'kPouf' ? RANGS.pouf[ou('pouf')][0] : a[0] === 'kObjet' ? (ou('pouf') ? 63 : 330) : m ? 393 - a[1] : a[1]; $(a[0]).style.setProperty('--lum', clarte(x, a[2]).toFixed(2)); });
  }
  function img(h, b) { return '<image href="' + h + '" x="' + b[0].toFixed(2) + '" y="' + b[1].toFixed(2) + '" width="' + b[2].toFixed(2) + '" height="' + b[3].toFixed(2) + '"/>'; }
  function voisin(i, m) { return 'assets/cuisine-da/' + i.replace(/([^\/]+)$/, m + '-$1') + '.webp'; }
  function contour(g, au) {   /* un objet posé à plusieurs tailles garde le même contour, à son échelle */
    var d = DA[g], r = window.yamObjets && window.yamObjets.ref[d[0].split('/').pop()], f = au ? 13.2 : 6.4 * (r ? d[3] / r : 1); return img(voisin(d[0], au ? 'aura' : 'contour'), [d[1] - f, d[2] - f, d[3] + 2 * f, d[4] + 2 * f]);
  }
  function principale(g) { return [].filter.call($(g).children, function (e) { return e.tagName === 'image'; })[0]; }
  /* où attend le plat : sur la table ; sans table, sur la tablette de la chaise bébé ; sinon par terre, devant elle */
  function endroit() {
    if (la('table')) return { g: 'kTable', p: [miroir() ? 393 - 239.4 : 239.4, 406.3], m: true };
    if (la('bebe')) { var t = K.DA0.kTablette, x = t[1] + t[3] * 0.5; return { g: 'kTablette', p: [miroir() ? 393 - x : x, t[2] + t[4] * 0.42], m: true }; }
    var c = K.pr(K.CENTRE[0], 0, K.CENTRE[1]); return { g: 'kSol', p: [c[0] + 40, c[1] + 12], m: false };
  }
  function pose(a) { var t = endroit().p, k = 46 / Math.max(a[2], a[3]); return [t[0] + (0.5 - a[4]) * a[2] * k, t[1] + (1 - a[5]) * a[3] * k]; }   /* bas du milieu de l'image pour que l'assiette soit au bon endroit */
  function siege() { return la('bebe') ? 'haute' : la('table') ? 'gauche' : null; }   /* où elle mange : chaise bébé d'abord, puis la chaise, sinon debout */
  function echanger(n, i) {
    var L = pris[OB[n].r], a = ou(n), b = L[i]; if (a === i) return placer(n, 0, 0); L[i] = n; L[a] = b; direPlaces();
    toutPlacer(); [n, b].forEach(function (m) { if (m) placer(m, 0, 0, true); }); reposer();
  }

  /* ---------- mode Modifier, comme la version en ligne : glisser-déposer ; toucher = croix pour retirer ; « + » ou la liste du bas pour remettre ---------- */
  var glisse = null;
  function dans(e, x, y, m) { var b = e.getBoundingClientRect(); return x > b.left - m && x < b.right + m && y > b.top - m && y < b.bottom + m; }
  function scene(x, y) { var m = $('kFond').getScreenCTM(); return [(x - m.e) / m.a, (y - m.f) / m.d]; }
  function cadre(l) {   /* cadre commun à plusieurs dessins, dans le repère de la pièce */
    var x = 1e9, y = 1e9, X1 = -1e9, Y1 = -1e9; l.forEach(function (g) { var b = principale(g).getBoundingClientRect(), a = scene(b.left, b.top), c = scene(b.right, b.bottom); x = Math.min(x, a[0]); y = Math.min(y, a[1]); X1 = Math.max(X1, c[0]); Y1 = Math.max(Y1, c[1]); }); return [x, y, X1 - x, Y1 - y];
  }
  function dessins(o) { return OB[o].g.filter(function (g) { return !/kTablette|kPorte/.test(g); }); }
  function vus(n) { return PI[n][1].filter(function (g) { return !/kTablette|kPorte/.test(g); }); }
  function cibles(n) {   /* places possibles pour la pièce n */
    var o = PI[n][0], r = [], i, L; if (!o) return ote[n] ? [{ b: cadre(PI[n][1]), i: -1 }] : []; if (o === 'repas' && ote[n]) return [{ b: cadre(vus(n)), i: -1 }];
    for (i = 0, L = pris[OB[o].r]; i < L.length; i++) { var b; if (L[i] === o && !ote[n]) continue; if (L[i]) b = cadre(dessins(L[i])); else { b = cadre(dessins(o)); b[0] = 393 - b[0] - b[2]; } b[0] = Math.max(3, b[0]); b[2] = Math.min(b[2], 390 - b[0]); r.push({ b: b, i: i }); } return r;
  }
  function rect(b, x) { return '<rect ' + x + ' x="' + b[0].toFixed(1) + '" y="' + b[1].toFixed(1) + '" width="' + b[2].toFixed(1) + '" height="' + b[3].toFixed(1) + '" rx="13"/>'; }
  function halos() {
    [].forEach.call(document.querySelectorAll('#k2 .kHalo'), function (e) { e.remove(); }); var V = $('kVides'), h = '', tire = !!glisse && glisse.actif, X0 = $('kX'); V.innerHTML = ''; X0.hidden = true; page.classList.toggle('k2glisse', tire); if (!edite) return;
    if (tire) { V.innerHTML = glisse.L.map(function (c) { return rect(c.b, 'class="kPlace"'); }).join(''); return; }
    Object.keys(PI).forEach(function (n) {
      if (la(n)) { if (!choisi || choisi === n) PI[n][1].forEach(function (g) { if (!/kTablette|kPorte/.test(g)) principale(g).insertAdjacentHTML('beforebegin', '<g class="kHalo' + (choisi ? ' fixe' : '') + '">' + contour(g) + '</g>'); }); return; }
      if (!ote[n] || choisi || !possible(n) || euDe(n) < 0) return; var b = cadre([PI[n][1][0]]), x = Math.max(28, Math.min(365, b[0] + b[2] / 2)), y = b[1] + b[3] / 2;
      h += '<g class="kPlus" data-n="' + n + '" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"><rect x="-22" y="-22" width="44" height="44" rx="13"/><path d="M-7 0H7M0-7V7"/></g>';
    }); V.innerHTML = h;
    if (choisi && zc) { var c = cadre(vus(choisi)), q = vueDe(page.clientWidth, page.clientHeight); X0.style.left = Math.min(page.clientWidth - 32, q[0] + (c[0] + c[2]) * q[2] + 6) + 'px'; X0.style.top = q[1] + c[1] * q[2] + 'px'; X0.hidden = false; $('kLoupe').style.left = Math.max(14, q[0] + c[0] * q[2] - 48) + 'px'; $('kLoupe').style.top = q[1] + c[1] * q[2] - 24 + 'px'; }   /* à côté de l'objet, une fois la vue rapprochée ; la loupe au coin opposé */
    liste();
  }
  function tailleDe(n) { var x = 1e9, y = 1e9, X1 = -1e9, Y1 = -1e9; PI[n][1].forEach(function (g) { var d = DA[g]; if (!d) return; x = Math.min(x, d[1]); y = Math.min(y, d[2]); X1 = Math.max(X1, d[1] + d[3]); Y1 = Math.max(Y1, d[2] + d[4]); }); return [x, y, X1 - x, Y1 - y]; }
  function vignette(n) { return '<svg viewBox="' + tailleDe(n).join(' ') + '" aria-hidden="true">' + PI[n][1].slice(n === 'table' ? 1 : 0).concat(n === 'table' ? 'kTable' : []).map(function (g) { var d = DA[g]; return d ? img('assets/cuisine-da/' + d[0] + '.webp', d.slice(1)) : ''; }).join('') + '</svg>'; }
  function liste() {
    var l = Object.keys(ote).filter(function (n) { if (!possible(n) || n === 'objet') return false; if (/^des/.test(n)) { var i = euDe(n); if (i < 0) return false; if (i !== mod[n]) modele(n, i); } return true; }); $('kAide').hidden = !edite || !!choisi || !!l.length; $('kListe').hidden = !edite || !!choisi || !l.length;
    $('kListe').innerHTML = l.map(function (n) { return '<button type="button" class="kMis" data-n="' + n + '" aria-label="Remettre">' + vignette(n) + '</button>'; }).join('');
  }
  /* même système qu'au salon : toucher un objet = il se rapproche, ses modèles en pastilles à droite (yamPastilles, js/app-salon.js), la croix à côté pour le retirer ; toucher un autre objet = on passe à lui ; le vide ou la loupe = toute la pièce */
  var zc = null;
  function choisir(n) { choisi = n; zc = n ? cadre(vus(n)) : null; page.classList.toggle('k2modif', !!n); K.cadrer(); halos(); pastilles(); if (!n) $('kLoupe').style.left = $('kLoupe').style.top = ''; }
  function vueDe(W, H) { var h = 70, b = H - 70, w = W - (MODS[choisi] ? 84 : 0), z = Math.min(2.4, (w - 76) / zc[2], (b - h) / zc[3]); return [w / 2 - (zc[0] + zc[2] / 2) * z, (h + b) / 2 - (zc[1] + zc[3] / 2) * z, z]; }
  function pastilles() {
    var L = choisi && MODS[choisi]; window.yamPastilles($('kMods'), page, L ? choisi : '', L ? L[1].map(function (a) { return 'assets/cuisine-da/' + a[0] + '.webp'; }) : [], L ? mod[choisi] + 1 : 0);
  }
  function vise(x, y) {   /* pièce sous le doigt : celle dont il est le plus près du milieu */
    var r = '', s = 1e9; Object.keys(PI).forEach(function (n) { if (!la(n)) return; PI[n][1].forEach(function (g) { if (/kTablette|kPorte/.test(g)) return; var e = principale(g), b, d; if (!dans(e, x, y, 4)) return; b = e.getBoundingClientRect(); d = Math.max(Math.abs(x - b.left - b.width / 2) / b.width, Math.abs(y - b.top - b.height / 2) / b.height) + (n === 'tapis' ? 0.3 : n === 'objet' ? -0.2 : 0); if (d < s) { s = d; r = n; } }); }); return r;
  }
  function sous(p) { var m = null, d0 = 1e9; glisse.L.forEach(function (c) { var b = c.b, d = Math.hypot(p[0] - b[0] - b[2] / 2, p[1] - b[1] - b[3] / 2); if (p[0] > b[0] - 10 && p[0] < b[0] + b[2] + 10 && p[1] > b[1] - 10 && p[1] < b[1] + b[3] + 10 && d < d0) { d0 = d; m = c; } }); return m; }
  /* le doigt montre le geste : il prend un objet et le pose à une autre place */
  var demo = null;
  function finDemo() { if (!demo) return; demo.forEach(function (e) { e.remove(); }); demo = null; halos(); }
  function montrerGeste() {
    finDemo(); var n = ['pouf', 'cadre', 'lampe', 'fenetre', 'plan', 'tasses'].filter(la)[0]; if (!edite || !n) return; choisi = ''; halos();
    var c = cibles(n)[0].b, b = cadre(vus(n)), z = $('kFond').getScreenCTM().a, a0 = aEcran([b[0] + b[2] / 2, b[1] + b[3] / 2]), a1 = aEcran([c[0] + c[2] / 2, c[1] + c[3] / 2]), o = document.createElement('div'), d = document.createElement('div'), k = [a1[0] - a0[0], a1[1] - a0[1]];
    o.className = 'kDemo'; o.innerHTML = vignette(n); o.style.width = tailleDe(n)[2] * z + 'px'; o.style.height = tailleDe(n)[3] * z + 'px'; d.className = 'kDoigt'; d.innerHTML = $('kAide').querySelector('svg').outerHTML; $('kVides').insertAdjacentHTML('beforeend', rect(c, 'class="kPlace"'));
    [o, d].forEach(function (e) { e.style.left = a0[0] + 'px'; e.style.top = a0[1] + 'px'; page.appendChild(e); }); demo = [o, d]; var T = 'translate(' + k[0] + 'px,' + k[1] + 'px)', t = { duration: 2300, iterations: 2, easing: 'ease-in-out' };
    o.animate([{ transform: 'none', opacity: 0 }, { transform: 'none', opacity: 0.8, offset: 0.24 }, { transform: T, opacity: 0.8, offset: 0.72 }, { transform: T, opacity: 0.8, offset: 0.86 }, { transform: T, opacity: 0 }], t);
    d.animate([{ transform: 'translate(14px,26px)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.14 }, { transform: 'scale(.86)', opacity: 1, offset: 0.24 }, { transform: T + ' scale(.86)', opacity: 1, offset: 0.72 }, { transform: T, opacity: 1, offset: 0.82 }, { transform: T + ' translate(10px,20px)', opacity: 0 }], t).onfinish = finDemo;
  }
  X.doigt = function (n, e) {
    if (n === 'pointerdown') finDemo();
    if (!edite || choisi || e.isPrimary === false) return; var x = e.clientX, y = e.clientY, k;
    if (n === 'pointerdown') {
      if ((k = e.target.closest('.kMis'))) { glisse = { n: k.dataset.n, liste: k, x: x, y: y, actif: false }; return; }
      if (e.target.closest('button,#kListe,#kAide,#kTeintes')) return; var v = vise(x, y); glisse = v ? { n: v, x: x, y: y, actif: false } : null; return;
    }
    if (!glisse) return; var o = PI[glisse.n][0], b = scene(x, y);
    if (n === 'pointermove') {
      if (!glisse.actif) {
        if (Math.hypot(x - glisse.x, y - glisse.y) < 8) return; if (glisse.liste && Math.abs(x - glisse.x) >= Math.abs(y - glisse.y) || !glisse.liste && !o) { glisse = null; return; }
        glisse.L = cibles(glisse.n); glisse.actif = true; choisi = '';
        if (glisse.liste) { var im = document.createElement('div'), d = tailleDe(glisse.n), z = $('kFond').getScreenCTM().a; im.id = 'kTire'; im.innerHTML = vignette(glisse.n); im.style.width = d[2] * z + 'px'; im.style.height = d[3] * z + 'px'; if (miroir() && o === 'repas') im.firstChild.style.transform = 'scaleX(-1)'; page.appendChild(im); glisse.im = im; glisse.liste.style.opacity = 0.35; }
        halos();
      }
      if (glisse.im) { var r = page.getBoundingClientRect(); glisse.im.style.left = x - r.left + 'px'; glisse.im.style.top = y - r.top + 'px'; } else { var a = scene(glisse.x, glisse.y); placer(o, b[0] - a[0], b[1] - a[1]); }
      var c = sous(b); [].forEach.call($('kVides').children, function (f, i) { f.classList.toggle('vise', glisse.L[i] === c); }); return;
    }
    if (!glisse.actif) { glisse = null; return; }
    var t = n === 'pointercancel' ? null : sous(b), f = glisse; glisse = null; page.dataset.fin = Date.now(); if (f.im) f.im.remove();
    if (f.liste) { if (t) { if (t.i >= 0) echanger(o, t.i); mettre(f.n, true); } } else if (t) echanger(o, t.i); else placer(o, 0, 0);
    halos();
  };
  function toucher(e, x, y) {
    if (Date.now() - (page.dataset.fin || 0) < 350) return; var k = e.target.closest('.kMis');
    if (k) { mettre(k.dataset.n, true); return choisir(''); }
    if ((k = e.target.closest('.sMod'))) { if (+k.dataset.n !== mod[choisi] + 1) { modele(choisi, +k.dataset.n - 1); E.dire(LMOD[choisi], k.dataset.n); halos(); pastilles(); pop(principale(MODS[choisi][0])); } return; }
    if (e.target.closest('#kX')) { var n = choisi, c = cadre([PI[n][1][0]]); mettre(n, false); etoiles([c[0] + c[2] / 2, c[1] + c[3] / 2], 6); return choisir(''); }
    if (choisi) { var w = vise(x, y); return choisir(w === choisi ? '' : w); }   /* un autre objet touché : on passe à lui ; le même ou le vide : toute la pièce */
    var p = [].filter.call($('kVides').children, function (g) { return dans(g, x, y, 2); })[0]; if (p) { mettre(p.dataset.n, true); return /^(objet|pouf)$/.test(p.dataset.n) ? choisir(p.dataset.n) : halos(); }   /* au sol : ouvre ses modèles */
    var v = vise(x, y); if (v) choisir(v);
  }

  /* ================= PLAT DU JOUR AU FOUR ================= */
  /* repères pris sur l'image du four : w largeur de l'image, v vitre [x, y, l, h, coin], led voyant, p porte [x, y, l, h, coin] */
  var FOURS = [{ w: 1500, h: 913.6, v: [553, 503, 389, 266, 36], led: [813, 372, 11], p: [489, 412, 517, 419, 40], fond: '#5b5250' }, null, null, { w: 1500, h: 927.8, v: [533, 340, 428, 263, 36], led: [840, 206, 11], p: [446, 268, 611, 430, 40], fond: '#5b5250' }];   /* un par plan de travail ; null : ce plan n'a pas de four, donc pas de plat du jour tant qu'il est posé */
  function avecFour() { return la('plan') && !!FOURS[mod.plan]; }
  /* plats : image, nom, largeur et hauteur de l'image, milieu de l'assiette dans l'image (0 à 1) */
  var PLATS = [['gratin', 'Gratin', 200, 125, 0.5, 0.6], ['tarte', 'Tarte', 200, 154, 0.5, 0.7], ['pizza', 'Pizza', 200, 152, 0.47, 0.64], ['lasagnes', 'Lasagnes', 200, 140, 0.5, 0.7], ['gateau', 'Gâteau', 200, 208, 0.5, 0.86]], PIED = { 'repas-base': [0.49, 0.84], 'soupe-douce': [0.48, 0.85], puree: [0.5, 0.74], tartine: [0.5, 0.66], riz: [0.5, 0.88], crepe: [0.5, 0.63], pomme: [0.5, 0.88], fraises: [0.48, 0.8], curry: [0.49, 0.84], banane: [0.45, 0.76], pasteque: [0.5, 0.8], gaufres: [0.5, 0.68], mangue: [0.5, 0.74] } /* où chaque plat touche la table */, CUISSON = 60000;   /* 1 minute pour les essais ; 30 minutes ensuite (décisions du 24 déc) */
  var F = { e: 'libre', fin: 0, plat: null, zoom: false, occupe: false, don: null, mange: false }, T = null, tic = 0;   /* don : plat offert pas encore mangé ; T : plat posé { a, don } */
  function anime(ms, f, fin) { var t0 = 0; function pas(t) { if (!t0) t0 = t; var u = Math.min(1, (t - t0) / ms); f(u); if (u < 1) requestAnimationFrame(pas); else if (fin) fin(); } requestAnimationFrame(pas); }
  function doux(x) { return x * x * (3 - 2 * x); }
  function rebond(x) { var c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
  function repere() { var c = FOURS[mod.plan], b = DA.kFour.slice(1); if (!c) return null; var u = b[2] / c.w; return { c: c, b: b, u: u, pt: function (x, y) { x = b[0] + x * u; return [miroir() ? 393 - x : x, b[1] + y * u]; } }; }
  var four = {
    bati: function () {
      var R = repere(), g = $('kFx'); if (!R) { g.innerHTML = ''; return this.etat(); } var c = R.c, v = c.v, p = c.p, h = 'assets/cuisine-da/' + DA.kFour[0] + '.webp', cx = v[0] + v[2] / 2, cy = v[1] + v[3] / 2, l = c.led;
      function re(a, x) { return '<rect x="' + a[0] + '" y="' + a[1] + '" width="' + a[2] + '" height="' + a[3] + '" rx="' + a[4] + '" ' + x + '/>'; }
      g.setAttribute('transform', 'translate(' + R.b[0] + ' ' + R.b[1] + ') scale(' + R.u + ')');
      g.innerHTML = '<defs><radialGradient id="fG1"><stop offset="0" stop-color="#ffdf8a"/><stop offset=".55" stop-color="#ffb14a" stop-opacity=".75"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient><linearGradient id="fG2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf73"/><stop offset="1" stop-color="#e08436"/></linearGradient><linearGradient id="fG3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a4a45"/><stop offset="1" stop-color="#2c211f"/></linearGradient></defs>' +
        '<ellipse class="fSol" cx="' + cx + '" cy="' + c.h * 1.03 + '" rx="' + v[2] * 0.95 + '" ry="' + v[3] * 0.32 + '" fill="url(#fG1)"/>' +
        '<g id="fDedans" style="display:none">' + re(p, 'fill="' + c.fond + '"') + re([v[0] - v[2] * 0.03, p[1] + p[3] * 0.09, v[2] * 1.06, p[3] * 0.82, p[4]], 'fill="url(#fG2)"') + [0.62, 0.7].map(function (a) { return '<path d="M' + (v[0] + v[2] * 0.02) + ' ' + (p[1] + p[3] * a) + 'h' + v[2] * 0.96 + '" stroke="#8d5630" stroke-width="' + c.w * 0.005 + '"/>'; }).join('') + '</g>' +
        '<g id="fPorte"><svg id="fVraie" style="display:none" x="' + p[0] + '" y="' + p[1] + '" width="' + p[2] + '" height="' + p[3] + '" viewBox="' + p.slice(0, 4).join(' ') + '"><image href="' + h + '" width="' + c.w + '" height="' + c.h + '"/></svg>' +
          re(v, 'class="fNoir" fill="url(#fG3)"') + '<path class="fReflet" d="M' + (v[0] + v[2] * 0.12) + ' ' + (v[1] + v[3] * 0.8) + 'L' + (v[0] + v[2] * 0.42) + ' ' + (v[1] + v[3] * 0.12) + 'h' + v[2] * 0.13 + 'L' + (v[0] + v[2] * 0.25) + ' ' + (v[1] + v[3] * 0.8) + 'z" fill="#fff" opacity=".1"/>' + '<ellipse class="fLueur" cx="' + cx + '" cy="' + (v[1] + v[3] * 0.3) + '" rx="' + v[2] * 0.5 + '" ry="' + v[3] * 0.5 + '" fill="url(#fG1)"/></g>' +
        '<g id="fDos" style="display:none">' + re(p, 'fill="' + c.fond + '"') + re([p[0] + p[2] * 0.1, p[1] + p[3] * 0.12, p[2] * 0.8, p[3] * 0.72, p[4]], 'fill="#c98a55" opacity=".55"') + '</g>' +
        '<circle class="fHaloL" cx="' + l[0] + '" cy="' + l[1] + '" r="' + l[2] * 2.8 + '"/><circle class="fLed" cx="' + l[0] + '" cy="' + l[1] + '" r="' + l[2] + '"/>' +
        '<g class="fFume" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="' + c.w * 0.012 + '">' + [-0.22, 0, 0.22].map(function (a, i) { var s = c.w * 0.02; return '<path style="animation-delay:-' + i * 0.75 + 's" d="M' + (cx + v[2] * a) + ' ' + (p[1] - p[3] * 0.02) + 'q' + s + ' ' + -s * 1.4 + ' 0 ' + -s * 2.8 + 't0 ' + -s * 2.8 + '"/>'; }).join('') + '</g>';
      this.etat();
    },
    etat: function () {   /* libre : à lancer ; cuit : ça cuit (rouge) ; pret : à servir (vert) ; fini : revient demain */
      $('kFour').setAttribute('data-four', F.e); var R = repere(), b = $('kCuire'), r = Math.max(0, F.fin - E.maintenant()), pc = 1 - r / CUISSON; if (!b) return;
      b.className = 'f-' + F.e; b.disabled = F.e === 'fini' || F.e === 'cuit' || F.occupe; b.style.setProperty('--p', (F.e === 'cuit' ? pc * 100 : 0).toFixed(1) + '%');
      var s = Math.ceil(r / 1000), t = { libre: 'Cuire', cuit: Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2), pret: 'Servir', fini: F.don ? 'Servi' : 'Demain' }[F.e]; if (b.textContent !== t) b.textContent = t;
      var hl = document.querySelector('#kFour>.fContour'), veut = !edite && !F.occupe && avecFour() && (F.e === 'pret' || F.e === 'libre'); if (hl && !veut) hl.remove(); else if (!hl && veut) principale('kFour').insertAdjacentHTML('beforebegin', '<g class="fContour">' + contour('kFour', 1) + '</g>');
      page.classList.toggle('k2cuit', F.e === 'cuit' && avecFour()); page.classList.toggle('k2four', F.zoom); page.classList.toggle('k2sert', F.occupe);
    },
    tic: function () { clearInterval(tic); tic = setInterval(function () { if (F.e === 'fini' && !F.don && !F.occupe && F.fin && hier()) { F.e = 'libre'; four.etat(); } if (F.e === 'cuit' && E.maintenant() >= F.fin) { F.e = 'pret'; if (F.zoom) { var R = repere(); if (R) etoiles(R.pt(R.c.led[0], R.c.led[1]), 5); secouer(); } } if (F.e === 'cuit' || F.e === 'pret') four.etat(); }, 250); },
    zoomer: function (o) { F.zoom = o; four.etat(); K.cadrer(); },
    agir: function () { if (F.occupe) return; if (F.e === 'libre') four.lancer(); else if (F.e === 'pret') four.servir(); else secouer(); },
    lancer: function () { F.plat = PLATS[Math.floor(Math.random() * PLATS.length)]; F.fin = E.maintenant() + CUISSON; F.e = 'cuit'; direFour('c'); secouer(); four.etat(); var R = repere(); etoiles(R.pt(R.c.led[0], R.c.led[1]), 6); },
    porte: function (u) {   /* 0 fermée, 1 rabattue vers nous : charnière en bas */
      var R = repere(), p = R.c.p, y = p[1] + p[3], k = Math.cos(u * Math.PI * 0.6), g = 'translate(0 ' + y + ') scale(' + (1 + 0.07 * Math.sin(u * Math.PI * 0.6)).toFixed(4) + ' ' + (Math.abs(k) < 0.01 ? 0.01 : k).toFixed(4) + ') translate(0 ' + -y + ')', c = p[0] + p[2] / 2; g = 'translate(' + c + ' 0) ' + g.replace(/scale/, 'scale') + ' translate(' + -c + ' 0)';
      $('fDedans').style.display = $('fVraie').style.display = u > 0 ? '' : 'none'; $('fPorte').style.display = k > 0 ? '' : 'none'; $('fDos').style.display = k > 0 ? 'none' : ''; $('fPorte').setAttribute('transform', u ? g : ''); $('fDos').setAttribute('transform', g);
    },
    servir: function () {
      var R = repere(); if (!R) return; F.occupe = true; direFour('s'); four.etat(); var v = R.c.v, d = R.pt(v[0] + v[2] / 2, R.c.p[1] + R.c.p[3] * 0.5), q = 'assets/cuisine/' + F.plat[0] + '.webp', W = $('kVol'), l0 = v[2] * R.u * 0.62, haut = [d[0], d[1] - 26];
      function plat(x, y, l, sx, sy) { var i = $('kPlatV'); i.setAttribute('width', l); i.setAttribute('height', l); i.setAttribute('x', -l / 2); i.setAttribute('y', -l); i.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ') scale(' + (sx || 1).toFixed(3) + ' ' + (sy || 1).toFixed(3) + ')'); }
      var rayons = ''; for (var i = 0; i < 12; i++) rayons += '<path transform="rotate(' + i * 30 + ')" d="M-3.500-20L-8-64H8L3.500-20z"/>';
      function sortir() {
        W.innerHTML = '<g id="kRayons" fill="#ffe08a" opacity="0">' + rayons + '</g><image id="kPlatV" href="' + q + '" preserveAspectRatio="xMidYMax meet"/><g id="kNom" opacity="0"><rect x="-38" y="-10" width="76" height="20" rx="10" fill="#fff"/><text text-anchor="middle" y="4.500" font-size="12.500" font-weight="700" fill="#8a3d2a">' + F.plat[1] + '</text></g>';
        plat(d[0], d[1] + 14, l0); etoiles(d, 8); vapeur(d);
        anime(620, function (u) { var e = rebond(u); plat(d[0] + (haut[0] - d[0]) * e, d[1] + 14 + (haut[1] + 34 - d[1] - 14) * e, l0 + (66 - l0) * e); rays(u, u); }, function () {
          etoiles([haut[0], haut[1] + 5], 14); if (window.yamP3d && yamP3d.joie) yamP3d.joie();
          anime(1250, function (u) { plat(haut[0], haut[1] + 34 - 2.5 * Math.sin(u * Math.PI * 3), 66); rays(1, 1 + u * 2); var n = $('kNom'); n.setAttribute('opacity', Math.min(1, u * 6)); n.setAttribute('transform', 'translate(' + haut[0] + ' ' + (haut[1] + 50) + ') scale(' + rebond(Math.min(1, u * 4)).toFixed(3) + ')'); }, voler);
        });
      }
      function rays(o, a) { var r = $('kRayons'); r.setAttribute('opacity', (o * 0.75).toFixed(2)); r.setAttribute('transform', 'translate(' + haut[0] + ' ' + haut[1] + ') rotate(' + (a * 28).toFixed(1) + ') scale(' + (0.5 + 0.5 * o).toFixed(3) + ')'); }
      function voler() {
        four.zoomer(false); $('kNom').remove(); var A = [haut[0], haut[1] + 34], B = pose(F.plat); anime(300, function (u) { rays(1 - u, 3 + u); }); anime(450, function (u) { four.porte(1 - doux(u)); }, function () { F.e = 'fini'; four.etat(); });
        anime(850, function (u) { var e = doux(u); plat(A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e - 95 * Math.sin(Math.PI * e), 66 - 20 * e); }, function () {
          W.innerHTML = ''; F.don = F.plat; poserPlat(F.plat, true); etoiles([B[0], B[1] - 14], 12);
          anime(480, function (u) { var s = Math.sin(u * 13) * Math.exp(-u * 4.5) * 0.24; plat(B[0], B[1], 46, 1 + s, 1 - s); }, function () { F.occupe = false; four.etat(); });
        });
      }
      anime(420, function (u) { four.porte(doux(u)); }, sortir);
    }
  };
  function poserPlat(a, don) {   /* dans le même groupe que son support (donc derrière ou devant la patate comme lui), jamais retourné */
    enlever(); T = { a: a, don: !!don }; var t = endroit(), p = t.p, B = pose(a);
    $(t.g).insertAdjacentHTML('beforeend', '<g id="kPlat" transform="' + (t.m && miroir() ? MIR : '') + '"><ellipse cx="' + (p[0] + 1.5) + '" cy="' + (p[1] + 3) + '" rx="22" ry="11" fill="url(#kOmb)" opacity=".5"/><image id="kPlatV" href="assets/cuisine/' + a[0] + '.webp" preserveAspectRatio="xMidYMax meet" width="46" height="46" x="-23" y="-46" transform="translate(' + B[0] + ' ' + B[1] + ')"/></g>');
  }
  function enlever() { var x = $('kPlat'); if (x) x.remove(); T = null; }
  function reposer() { if (T) poserPlat(T.a, T.don); }
  function secouer() { var e = $('kFour'); anime(420, function (u) { var a = Math.sin(u * 26) * (1 - u) * 1.1; e.setAttribute('transform', (u < 1 ? 'translate(' + a.toFixed(2) + ' 0) ' : '') + base('plan')); }); }
  function aEcran(p) { var r = $('kFond').getScreenCTM(), o = page.getBoundingClientRect(); return [r.a * p[0] + r.e - o.left, r.d * p[1] + r.f - o.top]; }
  function etoiles(p, n) {   /* anneau et étoiles, comme le ménage de la cuisine */
    var q = aEcran(p), c = $('kEclats'), i; function bout(cl, im, ms) { var e = document.createElement('i'); e.className = cl; e.style.left = q[0] + 'px'; e.style.top = q[1] + 'px'; c.appendChild(e); e.animate(im, { duration: ms, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }).onfinish = function () { e.remove(); }; }
    bout('cui-anneau', [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(' + (n > 8 ? 2.6 : 1.6) + ')', opacity: 0 }], 480);
    for (i = 0; i < n; i++) { var a = i * 2 * Math.PI / n + Math.random() * 0.4, d = (n > 8 ? 62 : 32) + Math.random() * 26, f = 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px)'; bout('cui-etoile' + (i % 2 ? ' p' : ''), [{ transform: 'translate(0,0) scale(.3) rotate(0deg)', opacity: 1 }, { transform: f + ' scale(1.3) rotate(90deg)', opacity: 1, offset: 0.6 }, { transform: f + ' scale(0) rotate(160deg)', opacity: 0 }], 760); }
  }
  function vapeur(p) { var q = aEcran(p), c = $('kEclats'); for (var i = 0; i < 6; i++) { var e = document.createElement('i'); e.className = 'kVapeur'; e.style.left = q[0] - 60 + i * 24 + 'px'; e.style.top = q[1] + 'px'; c.appendChild(e); e.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'translateY(-40px) scale(1)', opacity: 0.75, offset: 0.35 }, { transform: 'translateY(-120px) scale(1.7)', opacity: 0 }], { duration: 1100 + i * 90, easing: 'ease-out', fill: 'forwards' }).onfinish = function (v) { v.target.effect.target.remove(); }; } }
  function mangerPlat() {   /* le vrai repas est dans js/app-cuisine.js ; le plat du four est offert : il compte comme une bouillie, gratuite */
    F.mange = false; if (!T || !$('kPlatV') || F.occupe) return; E.nourrir(T.don ? 'bouillie' : T.id, T.don);
  }
  window.yamCuisinePiece.manger = function (fin) {   /* repas accepté : le plat va à sa bouche, trois bouchées */
    var i = $('kPlatV'), W = $('kVol'), don = T && T.don; if (!i || !T) { fin(); return; } var A = pose(T.a); F.occupe = true; var ap = $('kPlat'), im2 = i.cloneNode(); ap.removeAttribute('id'); i.removeAttribute('id'); T = null; W.appendChild(im2); i = im2; setTimeout(function () { ap.remove(); }, 80);   /* copie posée avant de retirer l'original : pas de clignotement */ if (window.yamP3d && yamP3d.manger) yamP3d.manger(); var B = K.bouche(), t = [[0, 0, 46], [0.28, 1, 46], [0.45, 1, 38], [0.55, 1, 40], [0.67, 1, 26], [0.76, 1, 28], [0.88, 1, 14], [1, 1, 2]];
    anime(1700, function (u) { var n = 1; while (n < t.length - 1 && t[n][0] < u) n++; var a = t[n - 1], b = t[n], e = doux((u - a[0]) / (b[0] - a[0])), m = a[1] + (b[1] - a[1]) * e, l = a[2] + (b[2] - a[2]) * e; i.setAttribute('width', l); i.setAttribute('height', l); i.setAttribute('x', -l / 2); i.setAttribute('y', -l); i.setAttribute('transform', 'translate(' + (A[0] + (B[0] - A[0]) * m).toFixed(2) + ' ' + (A[1] + (B[1] + l / 2 - A[1]) * m).toFixed(2) + ')'); }, function () { W.innerHTML = ''; F.occupe = false; if (don) { F.don = null; direFour('m'); F.e = hier() ? 'libre' : 'fini'; four.etat(); } etoiles(B, 10); fin(); });
  };

  function demanderRepas() { var n = siege(), e = K.etat(); if (!T || F.occupe || E.occupe()) return; F.mange = true; if (e[0] === n && !e[2]) mangerPlat(); else { K.demander(n); if (n) X.dire(n); } }
  /* menu « Nourrir » : le plat offert passe en premier, les autres attendent qu'il soit mangé */
  function barre() {
    var c = page.querySelector('.cui-plats'); if (!c) return; var d = c.querySelector('.kDon'); if (page.classList.contains('k2don') !== !!F.don) page.classList.toggle('k2don', !!F.don);
    if (d && (!F.don || d.dataset.d !== F.don[0])) { d.remove(); d = null; }
    if (F.don && !d) c.insertAdjacentHTML('afterbegin', '<button type="button" class="cui-d kDon" data-d="' + F.don[0] + '"><span class="rd"><img alt="" src="assets/cuisine/' + F.don[0] + '.webp"></span><span class="nm">' + F.don[1] + '</span><span class="px">Offert</span></button>');
    [].forEach.call(c.children, function (v) { var on = !!T && (T.don ? v.classList.contains('kDon') : v.dataset.d === T.id); if (v.classList.contains('on') !== on) v.classList.toggle('on', on); });
  }
  function bouge(e) { if (e && e.animate) e.animate([{ transform: 'none' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], 320); }
  function choisirPlat(v) {
    if (F.don) { bouge(page.querySelector('.kDon')); return; } if (E.ferme(v.dataset.d)) { bouge(v); return; }
    var im = v.querySelector('img'), f = /([\w-]+)\.webp/.exec(im ? im.getAttribute('src') : ''); if (!f) return; if (T && T.id === v.dataset.d) enlever(); else {
      var k = PLATS.filter(function (p) { return p[0] === f[1]; })[0]; poserPlat(k || [f[1], '', im.naturalWidth || 200, im.naturalHeight || 200].concat(PIED[f[1]] || [0.5, 0.75])); T.id = v.dataset.d; pop($('kPlat')); }
    E.choisir(T ? T.id : null);
  }

  /* ================= CURIOSITÉ : elle va voir ce qu'il y a dans la pièce ================= */
  var calme = 0, bientot = 6, vuDernier = '';
  function auSol(x, y) { var a = 200, b = 3000, i, m; for (i = 0; i < 40; i++) { m = (a + b) / 2; if (K.pr(0, 0, m)[1] > y) a = m; else b = m; } return [(x - 196.5) / (K.pr(1, 0, a)[0] - 196.5), a]; }   /* point du dessin -> place au sol */
  function bulle(t) {   /* petite bulle au-dessus de sa tête : « ? », « Ooh » ou l'image d'un plat ; jamais par-dessus une phrase */
    if (page.classList.contains('parle')) return;
    var M = K.M, p = K.pr(M.X, 0, M.Z), h = K.pr(M.X, 0, M.Z)[1] - K.bouche()[1], q = aEcran([p[0] + h * 0.55, p[1] - h * 2.15]), d = document.createElement('div'); d.className = 'kDit' + (t === 'Ooh' ? ' mot' : ''); d.innerHTML = t.length > 3 ? '<img alt="" src="' + t + '">' : '<b>' + t + '</b>'; d.style.left = q[0] + 'px'; d.style.top = q[1] + 'px'; page.appendChild(d); setTimeout(function () { d.remove(); }, 2300);
  }
  function fait(n) { return function () { return !window.yamP3d.geste || yamP3d.geste(n); }; }
  function dit(t, n) { var e = 0; return function () { if (n && !fait(n)()) { var P = window.__p3d; if (P && P.S && !P.S.acts[n] && P.S.actifs.some(function (x) { return /^expr_/.test(x); }) && !(P.S.tet && P.S.tet.t > 0)) P.jouer(n); else if (++e < 70) return false; } var s = window.__p3d && __p3d.S && __p3d.S.acts[n]; if (s && t === 'Ooh') [s, s._aide].forEach(function (x) { if (x) x.timeScale = 0.62; }); bulle(t); return true; }; }   /* la bulle part avec l'expression */
  var VOIR = {
    four: function () { if (!avecFour()) return; var s = miroir() ? -1 : 1, a = auSol(miroir() ? 303 : 90, 448), pl = F.plat && F.e !== 'libre' && F.e !== 'fini' ? imagePlat() : '';
      return [['va', a[0], a[1]], ['face', -2.65 * s], ['reste', 2.4, dit(pl || '?')], ['face', 0.25 * s], ['reste', 2.2, fait(pl ? 'joie' : F.e === 'fini' ? 'expr_sourire' : 'expr_malicieux')]]; },
    tache: function () { var L = page.querySelectorAll('#kSale .cui-tache:not(:disabled)'); if (!L.length) return; var b = L[Math.floor(Math.random() * L.length)].getBoundingClientRect(), c = scene(b.left + b.width / 2, b.top + b.height / 2), s = c[0] > 196 ? 1 : -1, a = auSol(c[0] - s * 58, Math.min(640, c[1] + 4));
      return [['va', a[0], a[1]], ['face', 0.95 * s], ['reste', 1.6, fait('regard_bas')], ['face', 0.45 * s], ['reste', 3.2, dit('Ooh', 'expr_surprise')], ['beurk'], ['face', 0], ['reste', 1.9, fait('expr_mefiant')]]; },
    toile: function () { var t = page.querySelector('#kSale .cui-toile:not(:disabled)'); if (!t) return; var s = t.classList.contains('t1') ? 1 : -1, a = auSol(s > 0 ? 300 : 93, 530);
      return [['va', a[0], a[1]], ['face', 2.2 * s], ['reste', 1.6], ['face', 0.45 * s], ['reste', 3.2, dit('Ooh', 'expr_surprise')]]; },
    fenetre: function () { if (!la('fenetre')) return; var x = RANGS.haut[ou('fenetre')][0], a = auSol(Math.max(85, Math.min(308, x)), 520), s = x > 196 ? 1 : -1;
      return [['va', a[0], a[1]], ['face', 2.75 * s], ['reste', 2.8], ['face', 0.3 * s], ['reste', 2, fait('expr_sourire')]]; },
    plat: function () { if (!T) return; var p = endroit().p, s = p[0] > 196 ? 1 : -1, a = auSol(p[0] - s * 30, 545); return [['va', a[0], a[1]], ['face', 2.3 * s], ['reste', 2.2, dit('assets/cuisine/' + T.a[0] + '.webp')], ['face', 0.2 * s], ['reste', 2.2, fait('joie')]]; },
    milieu: function () { return [['reste', 2.4, fait(['salut', 'joie', 'expr_rire', 'expr_malicieux', 'bravo'][Math.floor(Math.random() * 5)])]]; }
  };
  function imagePlat() { return 'assets/cuisine/' + F.plat[0] + '.webp'; }
  function curieux(n) { var L = n && VOIR[n](); if (!L || !K.promener(L)) return false; vuDernier = n; return true; }
  function envieDeVoir() {   /* chaque seconde ; après 9 à 16 s de calme, elle va voir quelque chose */
    var e = K.etat(), P3 = window.yamP3d; if (page && (page.classList.contains('parle') || E.occupe() || E.menu() || E.paliers())) return; if (!page || document.hidden || !P3 || !P3.pret || edite || K.ouvert() || F.occupe || F.zoom || F.mange || e[0] || e[1] || e[2]) { calme = 0; return; }
    if (++calme < bientot || !P3.pret() || window.matchMedia('(prefers-reduced-motion:reduce)').matches) return; calme = 0; bientot = 9 + Math.random() * 7;
    var L = ['four', 'tache', 'tache', 'toile', 'fenetre', 'plat', 'milieu'].filter(function (n) { return n !== vuDernier; }).sort(function () { return Math.random() - 0.5; }); L.some(curieux);
  }
  var veille = 0;

  /* ================= BRANCHEMENTS ================= */
  X.monter = function (cp) {
    page = cp; cp.insertAdjacentHTML('beforeend', '<div id="kEclats" aria-hidden="true"></div><div id="kMods"></div><div id="kAide" role="button" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11.500V4.300a1.750 1.750 0 0 1 3.500 0V10l5.200 1.100a2.400 2.400 0 0 1 1.900 2.700l-.8 4.700a3 3 0 0 1-3 2.500h-4.200a3.500 3.500 0 0 1-2.800-1.400L5 15a1.600 1.600 0 0 1 2.400-2.100L9 14.300z" fill="#fff" stroke="#7a4636" stroke-width="1.500" stroke-linejoin="round"/></svg>Glisse un objet</div><div id="kListe" hidden></div><button type="button" id="kX" aria-label="Retirer" hidden><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><button type="button" id="kCuire">Cuire</button><button type="button" id="kLoupe" aria-label="Dézoomer"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" aria-hidden="true"><circle cx="10.500" cy="10.500" r="7"/><path d="M15.800 15.800L21 21M7.500 10.500h6"/></svg></button>');
    $('kVides').insertAdjacentHTML('beforebegin', '<g id="kSol"></g>'); $('kNuit').innerHTML = nuitHtml(); var sa = document.createElement('div'); sa.id = 'kSale'; sa.appendChild(cp.querySelector('.cui-sol')); $('k2').appendChild(sa); sa.appendChild(cp.querySelector('.cui-coins')); ['kTasses', 'kBocaux'].forEach(function (g, i) { $(g).insertAdjacentHTML('beforeend', '<g id="' + (i ? 'kDesD' : 'kDesG') + '">' + img('', [0, 0, 1, 1]) + '</g>'); }); modele('desG', 0); modele('desD', 0); ombre('kObjet', DA.kObjet[5]); $('cObjet').classList.add('av'); toutPlacer(); montrer(); four.bati();
  };
  X.ouvrir = function () { F.zoom = false; choisi = ''; vuAssis = ''; four.tic(); four.etat(); clearInterval(veille); calme = 0; bientot = 6; veille = setInterval(envieDeVoir, 1000); };
  X.fermer = function () { clearInterval(tic); clearInterval(veille); F.mange = false; if (T && !T.don) enlever(); };
  X.edite = function (o) { edite = o; choisi = ''; zc = null; page.classList.remove('k2modif'); $('kLoupe').style.left = $('kLoupe').style.top = ''; pastilles(); glisse = null; F.zoom = false; $('kAide').hidden = $('kListe').hidden = !o; four.etat(); finDemo(); halos(); if (o) setTimeout(function () { if (edite && !glisse && !choisi) montrerGeste(); }, 700); K.cadrer(); };
  X.assis = function (s) { if (F.mange) { F.mange = false; if (s === siege()) setTimeout(mangerPlat, 350); } };
  X.siege = siege; X.siegeLa = function (s) { return !(s === 'pouf' && mod.pouf > 9) && la({ pouf: 'pouf', haute: 'bebe', gauche: 'table' }[s]); };
  window.yamCuisinePiece.bas = function (bas) {   /* la barre du bas vient d'être redessinée */
    if (!page) return; var n = bas.querySelector('.cui-nourrir'); if (n) { n.disabled = E.occupe(); if (!K.ouvert()) n.classList.remove('repu'); } barre();
  };
  window.yamCuisinePiece.tete = function () { return aEcran(K.tete()); };
  X.menu = function (o) { if (!o && T && !T.don && !F.mange && !E.occupe()) { enlever(); E.choisir(null); } barre(); };
  X.vue = function (k, W, H) { if ($('kSale')) $('kSale').style.setProperty('--dx', ((393 - W / k) / 2).toFixed(1) + 'px'); if (edite && choisi && zc) return vueDe(W, H); if (!F.zoom) return; var b = DA.kFour, z = Math.min(2.7, (W - 24) / b[3]), x = b[1] + b[3] / 2; return [W / 2 - (miroir() ? 393 - x : x) * z, H * 0.44 - (b[2] + b[4] / 2) * z, z]; };
  X.clic = function (e, b) {   /* vrai = traité ici */
    var x = e.clientX, y = e.clientY;
    if (b && b.id === 'kLoupe') { if (edite) choisir(''); else four.zoomer(false); return true; } if (b && b.id === 'kCuire') { four.agir(); return true; }
    if (edite && e.target.closest('#kAide')) { montrerGeste(); return true; }
    if (edite && (e.target.closest('.kMis,#kX,#kListe,#kMods'))) { toucher(e, x, y); return true; }
    if (!edite && K.ouvert() && b) { if (b.classList.contains('cui-d')) { if (!F.occupe && !F.mange && !E.occupe()) choisirPlat(b); return true; } if (b.classList.contains('cui-nourrir')) { if (T) demanderRepas(); else bouge(page.querySelector('.cui-plats')); return true; } }
    if (b) { if (b.id === 'kPeindre' || b.classList.contains('cui-crayon')) return false; return edite ? false : F.occupe || E.occupe(); }
    if (edite && e.target.closest('#kTeintes')) return true;   /* entre deux pastilles */
    if (edite) { page.classList.remove('k2peint'); toucher(e, x, y); return true; }
    if (F.occupe) return true;
    if (F.zoom) { if (dans(principale('kFour'), x, y, 0) && F.e !== 'fini' && F.e !== 'cuit') four.agir(); else four.zoomer(false); return true; }
    if (K.ouvert()) return false;
    var pl = $('kPlat'); if (pl && dans(pl, x, y, 6)) { demanderRepas(); return true; }
    if (avecFour() && dans(principale('kFour'), x, y, 0) && !e.target.closest('.cui-bas')) { four.zoomer(true); return true; }
    if (la('objet') && mod.objet > 2 && dans(principale('kObjet'), x, y, 3)) { second(); return true; }
    return false;
  };
  /* second pouf touché : les deux places s'échangent (rien ne bouge à l'écran), puis elle va s'y asseoir comme sur le premier */
  var attend = 0;
  function second() {
    var n = 0; clearInterval(attend); if (K.etat()[0] || K.etat()[1] || K.etat()[2]) { K.demander(null); X.dire(null); }
    attend = setInterval(function () {
      var e = K.etat(), M = K.M; if (edite || K.ouvert() || F.occupe || F.zoom || ++n > 80 || !la('objet') || mod.objet < 3) return clearInterval(attend);
      if (e[0] || e[1] || e[2] || Math.hypot(M.X - K.CENTRE[0], M.Z - K.CENTRE[1]) > 2) return; clearInterval(attend);
      var a = mod.pouf, b = mod.objet - 3, vide = !!ote.pouf; pris.pouf.reverse(); delete ote.pouf; if (vide) ote.objet = true;
      modele('pouf', b); modele('objet', a > 9 ? a - 10 : a + 3); toutPlacer(); montrer();
      direPlaces(); direOtes(); E.dire('u', b + 1); E.dire('s', vide ? '0' : mod.objet + 1); K.demander('pouf'); X.dire('pouf');
    }, 100);
  }
  K.F = F; K.curieux = curieux; K.plat = function () { return T; };
})();
})();
