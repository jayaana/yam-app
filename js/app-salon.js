/* ============================================================
   app-salon.js — le salon de la patate (onglet « Salon », ouvert par js/app-maison-labo.js)
   Pièce tournée de 21°. Toucher un objet = sa vue (zooms FIXES, un par zone) ; la loupe ou un toucher à côté = toute la pièce.
   Objets : images assets/salon/*.webp, posées en unités de la scène (393 x 793). Le reste du décor (DESSINS) est du dessin fini.
   Commun au couple, table patate_meubles (la cuisine ignore ces lignes) : sal-<objet> = numéro du modèle (MODELES ; « r » devant = retiré), sal-mur = papier peint, sal-poissons, sal-plante (dernier soin). Objets de la boutique : js/app-objets.js.
   ============================================================ */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', IMG = 'assets/salon/';
  function $(i) { return document.getElementById(i); }

  /* ---------- perspective : une seule pour toute la pièce ---------- */
  var DZ = 700, F = 1630, H = 800, Y0 = -470, CX = -120, CZ = 889, KO = 1.14, KS = 1.02, TH = 21 * Math.PI / 180, co = Math.cos(TH), si = Math.sin(TH);
  function ech(Z) { return F / (Z + DZ); }
  /* taille de la patate : dépend SEULEMENT de sa profondeur (Z), debout, en marche, en saut ou assise. Perspective plus marquée que celle de la pièce : 0,815 au milieu, 0,665 au pouf, 0,58 au canapé (31 déc, sa demande) */
  function taille(Z) { return 0.5685 + 0.2465 * Math.exp((508 - Z) / 80); }
  function pr(X, h, Z) { var s = ech(Z); return [196.5 + X * s, Y0 + (H - h) * s]; }
  function sol(u, v) { return [CX + u * co - v * si, CZ - u * si - v * co]; }   /* u : le long du mur du fond, v : vers nous */
  function pu(u, h, v) { var q = sol(u, v); return pr(q[0], h, q[1]); }
  function ch(p) { return 'M' + p.map(function (a) { return a[0].toFixed(1) + ' ' + a[1].toFixed(1); }).join('L') + 'Z'; }
  function piece() {   /* murs, boiserie, parquet, soleil : couleurs --sl-* (css/maison-labo.css) */
    function fond(a, h0, b, h1) { return ch([pu(a, h1, 0), pu(b, h1, 0), pu(b, h0, 0), pu(a, h0, 0)]); }
    function cote(a, h0, b, h1) { return ch([pu(0, h1, a), pu(0, h1, b), pu(0, h0, b), pu(0, h0, a)]); }
    function mur(f, b) {
      var t = '<path class="sl-mur" d="' + f(0, 0, b, 640) + '"/>', r = '', c = '', i;
      for (i = 0; i < b; i += 28) r += f(i, 74, Math.min(b, i + 14), 640);
      for (i = 6; i < b; i += 44) c += f(i, 18, i + 36, 61);
      return t + '<path class="sl-raie" d="' + r + '"/><path class="sl-pan" d="' + f(0, 0, b, 72) + '"/><path d="' + c + '" class="sl-creux"/><path class="sl-clair" d="' + f(0, 70, b, 76) + '"/><path class="sl-plinthe" d="' + f(0, 0, b, 10) + '"/><path d="' + f(0, 9, b, 10.5) + '" style="fill:var(--sl-creux)"/>';
    }
    var p = ['', '', '', ''], L = 27, N = 150, c, r;
    for (c = 0; c < 34; c++) for (r = -1; r < 7; r++) {
      var v0 = Math.max(0, r * N + (c * 67) % N), v1 = Math.min(r * N + (c * 67) % N + N, (CZ - (c + 1) * L * si - 200) / co);
      if (v1 > v0) p[((c * 3 + r * 5) % 4 + 4) % 4] += ch([pu(c * L, 0, v0), pu(c * L + L, 0, v0), pu(c * L + L, 0, v1), pu(c * L, 0, v1)]);
    }
    return '<g id="slPiece"><rect x="-400" y="360" width="1193" height="640" style="fill:var(--sl-bois1)"/>' + p.map(function (d, i) { return '<path d="' + d + '" style="fill:var(--sl-bois' + i + ');stroke:var(--sl-joint)" stroke-width=".9" stroke-linejoin="round"/>'; }).join('') +
      mur(fond, 620) + mur(cote, 420) + '<path d="' + cote(0, 0, 420, 640) + '" fill="#8a4a3c" opacity=".1"/>' +
      '<g class="sl-soleil"><path d="' + ch([pu(335.2, 640, 0), pu(403.2, 640, 0), pu(270, 76, 0), pu(202, 76, 0)]) + ch([pu(418.2, 640, 0), pu(486.2, 640, 0), pu(353, 76, 0), pu(285, 76, 0)]) + '" fill="#fff" opacity=".2"/><path d="' + ch([pu(215, 0, 150), pu(330, 0, 150), pu(255, 0, 330), pu(120, 0, 330)]) + '" fill="#fff6d8" opacity=".22"/></g>' +
      '<path d="' + ch([pu(0, 0, -4), pu(620, 0, -4), pu(620, 0, 14), pu(14, 0, 14), pu(14, 0, 420), pu(-4, 0, 420)]) + '" fill="#5b2c1e" opacity=".22" filter="url(#sFlou)"/></g>';
  }

  /* ---------- objets ---------- */
  var GROUPE = { canape: 'gCanape', tele: 'gTele', lampe: 'gLampe', aqua: 'gAqua', etagere: 'gEta', tapis: 'gTapis', cadre: 'gPhotos', pouf: 'gPouf', droite: 'gDroite', gauche: 'gGauche' }, VUE = { gCanape: 'canape', gEcran: 'tele', sLampe: 'lampe', gAqua: 'aqua', gPlante: 'etagere', gTapis: 'tapis', gPhotos: 'cadre', gPouf: 'pouf', zJouetsD: 'droite', zJouetsG: 'gauche' };   /* meuble à modèles : son dessin, sa vue */
  var MODELES = {   /* c, m : contour et sa marge ; b : place de l'image ; ecr, mat : contour de l'écran peint et repère de son dessin */
    canape: [{ i: 'canape', b: [102, 294.63, 182.5, 154.87] }, { i: 'canape2', b: [104.14, 302.78, 179.5, 147.15] }, { i: 'canape3', b: [104.36, 302.78, 179.29, 147.15] }, { i: 'canape4', b: [100.93, 295.7, 184.0, 153.37] }],
    tele: [{ i: 'tele', b: [-22.3, 255, 113.3, 217.7], ecr: '8.86,322.05 9.12,318.77 9.37,317.76 9.62,317.00 10.13,315.74 11.13,313.97 17.44,307.66 42.42,283.41 57.82,268.51 59.58,267.00 60.85,265.99 62.36,265.99 62.86,266.49 63.12,267.00 63.37,272.30 63.37,322.56 63.12,327.61 62.36,329.88 62.11,330.39 61.35,331.65 31.07,363.72 13.91,381.65 12.65,382.92 11.64,383.68 11.13,383.93 9.87,383.93 9.62,383.68 9.37,383.17 9.12,382.41 8.86,368.02', mat: '0.7366 -0.7121 0.0000 1.6824 8.7376 316.0583' }, { i: 'tele2', b: [-22.3, 255.26, 113.3, 217.2], ecr: '16.18,337.72 16.43,328.63 16.69,325.85 16.94,324.08 17.19,322.82 17.95,319.79 18.96,317.77 21.48,313.47 25.52,308.93 28.55,305.65 51.00,283.17 54.03,280.64 56.56,278.62 57.82,278.62 58.57,279.38 59.08,280.64 59.33,281.40 59.58,282.66 59.84,285.44 60.09,290.24 60.09,316.76 59.84,324.33 59.58,327.11 59.33,329.64 58.83,331.91 57.57,335.19 57.06,336.20 56.30,337.47 55.29,338.98 47.47,347.82 34.35,361.46 24.26,371.56 20.98,374.34 19.21,375.60 18.71,375.86 18.45,375.86 17.95,375.60 17.44,375.10 16.94,373.84 16.69,372.57 16.43,369.04 16.18,357.92', mat: '0.5933 -0.5957 0.0000 1.4704 16.0555 318.0005' }],
    lampe: [{ i: '../cuisine-da/lampe', c: 'contour-lampe', b: [170, 10, 52, 85.3] }, { i: '../cuisine-da/lampe-2', c: 'contour-lampe-2', b: [157.6, 10, 76.8, 79.5] }, { i: '../cuisine-da/lampe-3', c: 'contour-lampe-3', b: [162.4, 10, 67.2, 85.2] }, { i: '../cuisine-da/lampe-4', c: 'contour-lampe-4', b: [160.8, 10, 70.4, 85.5] }, { i: '../cuisine-da/lampe-5', c: 'contour-lampe-5', b: [157.6, 10, 76.8, 75.5] }, { i: '../cuisine-da/lampe-6', c: 'contour-lampe-6', b: [157.6, 10, 76.8, 74.9] }, { i: '../cuisine-da/lampe-7', c: 'contour-lampe-7', b: [157.6, 10, 76.8, 74.9] }],   /* les mêmes suspensions que la cuisine (outils-patate/decoupe-lampes.py) */
    aqua: [{ i: 'aquarium', b: [295.8, 284, 115.2, 158.3], eau: '1.149 0.203 0.000 1.196 305.267 301.310', aura: [293.6, 281.8, 119.6, 162.71] }],
    etagere: [{ i: 'etagere', b: [297.3, 208.7, 115.5, 46.7] }],   /* la première, le premier tapis et les photos sont dessinés plus bas (DESSINS) : l'image ne sert qu'à la pastille */
    tapis: [{ i: 'tapis-rond', b: [59.8, 524.7, 273.4, 185.7] }], cadre: [{ i: 'photos', b: [92.7, 104.8, 178.5, 116.7] }],
    pouf: [], droite: [{ i: 'cubes' }], gauche: [{ i: 'ours' }]   /* droite et gauche : jouets de devant, ou l'objet posé à leur place */
  };
  var BOUTIQUE = window.yamObjets ? window.yamObjets.salon : {}; Object.keys(BOUTIQUE).forEach(function (q) { MODELES[q] = MODELES[q].concat(BOUTIQUE[q]); });
  var CONTOURS = { gAqua: ['contour-aquarium', [293.6, 281.8, 119.6, 162.71], 'gAqua'], gPlante: ['contour-plante', [294.24, 121.54, 84.91, 110.21], 'sPlante'] };
  var JOUETS = { zJouetsG: ['jOurs', 'jAnneaux', 'jBallon'], zJouetsD: ['jTrain', 'jCubes'] }, CEDE = { droite: ['jCubes'], gauche: ['jOurs', 'jAnneaux', 'jBallon'] };   /* CEDE : jouets qui laissent leur place */
  var DESSINS = {   /* ordre = du fond vers nous */
    defs: '<defs><filter id="sFlou" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter><radialGradient id="sg0" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#ffe397"/><stop offset="0.5" stop-color="#ffd45e"/><stop offset="1" stop-color="#bd9b40"/></radialGradient><radialGradient id="sg1" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#ffc0ad"/><stop offset="0.5" stop-color="#ff9e7f"/><stop offset="1" stop-color="#bd725a"/></radialGradient><radialGradient id="sg2" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#bae2da"/><stop offset="0.5" stop-color="#93d2c6"/><stop offset="1" stop-color="#6a9a91"/></radialGradient><radialGradient id="sg3" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#ffb687"/><stop offset="0.5" stop-color="#ff8f45"/><stop offset="1" stop-color="#bd662d"/></radialGradient><radialGradient id="sg4" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#ffe388"/><stop offset="0.5" stop-color="#ffd447"/><stop offset="1" stop-color="#bd9b2f"/></radialGradient><radialGradient id="sg5" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#f7a0ad"/><stop offset="0.5" stop-color="#f36b7f"/><stop offset="1" stop-color="#b34b5a"/></radialGradient><radialGradient id="sOmb"><stop offset="0" stop-color="#5b2c1e"/><stop offset=".55" stop-color="#5b2c1e" stop-opacity=".8"/><stop offset="1" stop-color="#5b2c1e" stop-opacity="0"/></radialGradient></defs>',
    lampe: '<g id="gLampe"><path d="M196 -200V23" fill="none" stroke="#eab78b" stroke-width="1.9"/><image id="sLampe" href="assets/salon/../cuisine-da/lampe.webp" x="170" y="10" width="52" height="85.3" preserveAspectRatio="none"/></g>',   /* même suspension que la cuisine */
    photos: '<g id="gPhotos"><path d="M99.2 111.5L151.7 118.9L151.7 193.2L99.2 184.9Z" fill="#5b2c1e" opacity="0.2" filter="url(#sFlou)"/><path d="M144.6 187.0L144.9 186.7L146.9 184.8L146.7 185.0Z" fill="#af8b6a" stroke="#af8b6a" stroke-width=".8"/><path d="M144.9 186.7L145.1 186.4L147.1 184.4L146.9 184.8Z" fill="#ad8a69" stroke="#ad8a69" stroke-width=".8"/><path d="M145.1 186.4L145.2 186.0L147.2 184.1L147.1 184.4Z" fill="#ac8968" stroke="#ac8968" stroke-width=".8"/><path d="M145.2 186.0L145.2 185.6L147.2 183.7L147.2 184.1Z" fill="#ac8968" stroke="#ac8968" stroke-width=".8"/><path d="M145.2 185.6L145.2 116.5L147.2 114.7L147.2 183.7Z" fill="#ac8968" stroke="#ac8968" stroke-width=".8"/><path d="M145.2 116.5L145.2 116.1L147.2 114.3L147.2 114.7Z" fill="#b5916d" stroke="#b5916d" stroke-width=".8"/><path d="M145.2 116.1L145.1 115.7L147.1 113.9L147.2 114.3Z" fill="#c9a079" stroke="#c9a079" stroke-width=".8"/><path d="M145.1 115.7L144.9 115.3L146.9 113.5L147.1 113.9Z" fill="#dbaf84" stroke="#dbaf84" stroke-width=".8"/><path d="M144.9 115.3L144.6 114.9L146.7 113.2L146.9 113.5Z" fill="#e8ba8e" stroke="#e8ba8e" stroke-width=".8"/><path d="M144.6 114.9L144.4 114.6L146.4 112.9L146.7 113.2Z" fill="#eabf96" stroke="#eabf96" stroke-width=".8"/><path d="M144.4 114.6L144.0 114.4L146.0 112.6L146.4 112.9Z" fill="#ebc39c" stroke="#ebc39c" stroke-width=".8"/><path d="M144.0 114.4L143.7 114.2L145.7 112.5L146.0 112.6Z" fill="#ecc6a1" stroke="#ecc6a1" stroke-width=".8"/><path d="M143.7 114.2L143.3 114.1L145.3 112.4L145.7 112.5Z" fill="#edc8a4" stroke="#edc8a4" stroke-width=".8"/><path d="M143.3 114.1L95.6 107.5L97.7 105.8L145.3 112.4Z" fill="#edc8a5" stroke="#edc8a5" stroke-width=".8"/><path d="M95.6 107.5L95.2 107.5L97.4 105.8L97.7 105.8Z" fill="#edc8a5" stroke="#edc8a5" stroke-width=".8"/><path d="M95.2 107.5L94.9 107.5L97.0 105.8L97.4 105.8Z" fill="#edc7a3" stroke="#edc7a3" stroke-width=".8"/><path d="M94.9 107.5L94.5 107.7L96.7 106.0L97.0 105.8Z" fill="#ecc59f" stroke="#ecc59f" stroke-width=".8"/><path d="M94.5 107.7L94.2 107.9L96.4 106.2L96.7 106.0Z" fill="#ebc199" stroke="#ebc199" stroke-width=".8"/><path d="M93.7 177.6L93.7 178.0L93.8 178.4L94.0 178.8L94.2 179.1L94.5 179.4L94.9 179.7L95.2 179.8L95.6 179.9L143.3 187.4L143.7 187.4L144.0 187.4L144.4 187.2L144.6 187.0L144.9 186.7L145.1 186.4L145.2 186.0L145.2 185.6L145.2 116.5L145.2 116.1L145.1 115.7L144.9 115.3L144.6 114.9L144.4 114.6L144.0 114.4L143.7 114.2L143.3 114.1L95.6 107.5L95.2 107.5L94.9 107.5L94.5 107.7L94.2 107.9L94.0 108.2L93.8 108.5L93.7 108.9L93.7 109.3Z" fill="#e8b98c" stroke="#eecba9" stroke-width="1" stroke-linejoin="round"/><path d="M97.5 175.6L97.5 175.7L97.5 175.8L97.5 175.9L97.6 175.9L97.7 176.0L97.8 176.1L97.8 176.1L97.9 176.2L140.9 182.8L141.0 182.8L141.1 182.8L141.1 182.8L141.2 182.7L141.3 182.7L141.3 182.6L141.3 182.5L141.4 182.4L141.4 118.6L141.3 118.5L141.3 118.4L141.3 118.3L141.2 118.2L141.1 118.1L141.1 118.0L141.0 118.0L140.9 118.0L97.9 112.0L97.8 111.9L97.8 112.0L97.7 112.0L97.6 112.1L97.5 112.1L97.5 112.2L97.5 112.3L97.5 112.4Z" fill="#fffaf3"/><g transform="matrix(0.948 0.134 0.000 1.036 101.244 116.560) scale(0.38 0.54)"><rect width="100" height="100" fill="#ffd9a0"/><circle cx="70" cy="34" r="15" fill="#fff3c4"/><path d="M0 100V72q26-26 52-6t48-12v46z" fill="#8cc6a0"/></g><path d="M158.4 113.6L216.4 121.6L216.4 171.5L158.4 162.8Z" fill="#5b2c1e" opacity="0.2" filter="url(#sFlou)"/><path d="M209.4 165.2L209.6 165.0L211.5 163.0L211.2 163.3Z" fill="#c0b7ad" stroke="#c0b7ad" stroke-width=".8"/><path d="M209.6 165.0L209.8 164.6L211.7 162.7L211.5 163.0Z" fill="#bfb6ac" stroke="#bfb6ac" stroke-width=".8"/><path d="M209.8 164.6L209.9 164.2L211.8 162.3L211.7 162.7Z" fill="#bdb4ab" stroke="#bdb4ab" stroke-width=".8"/><path d="M209.9 164.2L209.9 163.8L211.8 161.9L211.8 162.3Z" fill="#bdb4aa" stroke="#bdb4aa" stroke-width=".8"/><path d="M209.9 163.8L209.9 119.2L211.8 117.4L211.8 161.9Z" fill="#bdb4aa" stroke="#bdb4aa" stroke-width=".8"/><path d="M209.9 119.2L209.9 118.7L211.8 117.0L211.8 117.4Z" fill="#c7beb4" stroke="#c7beb4" stroke-width=".8"/><path d="M209.9 118.7L209.8 118.3L211.7 116.5L211.8 117.0Z" fill="#dcd2c7" stroke="#dcd2c7" stroke-width=".8"/><path d="M209.8 118.3L209.6 117.9L211.5 116.1L211.7 116.5Z" fill="#f1e6d9" stroke="#f1e6d9" stroke-width=".8"/><path d="M209.6 117.9L209.4 117.6L211.2 115.8L211.5 116.1Z" fill="#fff3e7" stroke="#fff3e7" stroke-width=".8"/><path d="M209.4 117.6L209.1 117.3L210.9 115.5L211.2 115.8Z" fill="#fff4e8" stroke="#fff4e8" stroke-width=".8"/><path d="M209.1 117.3L208.7 117.0L210.6 115.2L210.9 115.5Z" fill="#fff5ea" stroke="#fff5ea" stroke-width=".8"/><path d="M208.7 117.0L208.3 116.9L210.2 115.1L210.6 115.2Z" fill="#fff5eb" stroke="#fff5eb" stroke-width=".8"/><path d="M208.3 116.9L208.0 116.8L209.8 115.0L210.2 115.1Z" fill="#fff6eb" stroke="#fff6eb" stroke-width=".8"/><path d="M208.0 116.8L154.9 109.4L156.9 107.7L209.8 115.0Z" fill="#fff6ec" stroke="#fff6ec" stroke-width=".8"/><path d="M154.9 109.4L154.5 109.4L156.5 107.7L156.9 107.7Z" fill="#fff6eb" stroke="#fff6eb" stroke-width=".8"/><path d="M154.5 109.4L154.1 109.5L156.2 107.8L156.5 107.7Z" fill="#fff5eb" stroke="#fff5eb" stroke-width=".8"/><path d="M154.1 109.5L153.8 109.7L155.8 107.9L156.2 107.8Z" fill="#fff5ea" stroke="#fff5ea" stroke-width=".8"/><path d="M153.8 109.7L153.5 109.9L155.5 108.1L155.8 107.9Z" fill="#fff4e9" stroke="#fff4e9" stroke-width=".8"/><path d="M153.0 155.3L153.0 155.8L153.1 156.2L153.3 156.6L153.5 156.9L153.8 157.2L154.1 157.5L154.5 157.6L154.9 157.7L208.0 165.7L208.3 165.7L208.7 165.6L209.1 165.5L209.4 165.2L209.6 165.0L209.8 164.6L209.9 164.2L209.9 163.8L209.9 119.2L209.9 118.7L209.8 118.3L209.6 117.9L209.4 117.6L209.1 117.3L208.7 117.0L208.3 116.9L208.0 116.8L154.9 109.4L154.5 109.4L154.1 109.5L153.8 109.7L153.5 109.9L153.3 110.2L153.1 110.5L153.0 110.9L153.0 111.3Z" fill="#fff3e6" stroke="#fff6ec" stroke-width="1" stroke-linejoin="round"/><path d="M156.8 153.3L156.8 153.4L156.9 153.5L156.9 153.6L157.0 153.7L157.1 153.8L157.1 153.8L157.2 153.9L157.3 153.9L205.5 161.0L205.6 161.0L205.7 161.0L205.7 161.0L205.8 160.9L205.9 160.9L205.9 160.8L206.0 160.7L206.0 160.6L206.0 121.3L206.0 121.2L205.9 121.1L205.9 121.0L205.8 120.9L205.7 120.8L205.7 120.7L205.6 120.7L205.5 120.7L157.3 114.0L157.2 114.0L157.1 114.0L157.1 114.0L157.0 114.1L156.9 114.2L156.9 114.2L156.8 114.3L156.8 114.4Z" fill="#fffaf3"/><g transform="matrix(0.975 0.136 0.000 1.051 160.723 118.658) scale(0.42 0.3)"><rect width="100" height="100" fill="#f9c3bc"/><path d="M50 78C14 54 22 26 38 28q9 1 12 10 3-9 12-10c16-2 24 26-12 50z" fill="#d95a62"/></g><path d="M158.4 170.1L200.5 176.5L200.5 226.3L158.4 219.4Z" fill="#5b2c1e" opacity="0.2" filter="url(#sFlou)"/><path d="M193.5 220.1L193.7 219.8L195.6 217.7L195.4 218.0Z" fill="#b36557" stroke="#b36557" stroke-width=".8"/><path d="M193.7 219.8L193.9 219.5L195.8 217.4L195.6 217.7Z" fill="#b26456" stroke="#b26456" stroke-width=".8"/><path d="M193.9 219.5L194.0 219.1L195.9 217.0L195.8 217.4Z" fill="#b16455" stroke="#b16455" stroke-width=".8"/><path d="M194.0 219.1L194.1 218.7L196.0 216.6L195.9 217.0Z" fill="#b06355" stroke="#b06355" stroke-width=".8"/><path d="M194.1 218.7L194.1 174.2L196.0 172.2L196.0 216.6Z" fill="#b06355" stroke="#b06355" stroke-width=".8"/><path d="M194.1 174.2L194.0 173.8L195.9 171.8L196.0 172.2Z" fill="#ba695a" stroke="#ba695a" stroke-width=".8"/><path d="M194.0 173.8L193.9 173.3L195.8 171.4L195.9 171.8Z" fill="#ce7463" stroke="#ce7463" stroke-width=".8"/><path d="M193.9 173.3L193.7 172.9L195.6 171.0L195.8 171.4Z" fill="#e17f6d" stroke="#e17f6d" stroke-width=".8"/><path d="M193.7 172.9L193.5 172.6L195.4 170.6L195.6 171.0Z" fill="#ee8876" stroke="#ee8876" stroke-width=".8"/><path d="M193.5 172.6L193.2 172.3L195.1 170.3L195.4 170.6Z" fill="#ef907f" stroke="#ef907f" stroke-width=".8"/><path d="M193.2 172.3L192.8 172.0L194.8 170.1L195.1 170.3Z" fill="#f09787" stroke="#f09787" stroke-width=".8"/><path d="M192.8 172.0L192.5 171.9L194.4 169.9L194.8 170.1Z" fill="#f19c8d" stroke="#f19c8d" stroke-width=".8"/><path d="M192.5 171.9L192.1 171.8L194.0 169.8L194.4 169.9Z" fill="#f2a091" stroke="#f2a091" stroke-width=".8"/><path d="M192.1 171.8L154.9 166.1L156.9 164.2L194.0 169.8Z" fill="#f2a192" stroke="#f2a192" stroke-width=".8"/><path d="M154.9 166.1L154.5 166.1L156.5 164.2L156.9 164.2Z" fill="#f2a091" stroke="#f2a091" stroke-width=".8"/><path d="M154.5 166.1L154.1 166.2L156.2 164.3L156.5 164.2Z" fill="#f19e8f" stroke="#f19e8f" stroke-width=".8"/><path d="M154.1 166.2L153.8 166.3L155.8 164.4L156.2 164.3Z" fill="#f19a8a" stroke="#f19a8a" stroke-width=".8"/><path d="M153.8 166.3L153.5 166.5L155.5 164.6L155.8 164.4Z" fill="#f09483" stroke="#f09483" stroke-width=".8"/><path d="M153.0 212.0L153.0 212.4L153.1 212.8L153.3 213.2L153.5 213.6L153.8 213.9L154.1 214.1L154.5 214.3L154.9 214.4L192.1 220.5L192.5 220.5L192.8 220.4L193.2 220.3L193.5 220.1L193.7 219.8L193.9 219.5L194.0 219.1L194.1 218.7L194.1 174.2L194.0 173.8L193.9 173.3L193.7 172.9L193.5 172.6L193.2 172.3L192.8 172.0L192.5 171.9L192.1 171.8L154.9 166.1L154.5 166.1L154.1 166.2L153.8 166.3L153.5 166.5L153.3 166.8L153.1 167.2L153.0 167.5L153.0 167.9Z" fill="#ee8673" stroke="#f2a496" stroke-width="1" stroke-linejoin="round"/><path d="M156.8 210.0L156.8 210.1L156.9 210.2L156.9 210.3L157.0 210.4L157.1 210.5L157.1 210.5L157.2 210.6L157.3 210.6L189.6 215.8L189.7 215.8L189.8 215.8L189.9 215.8L190.0 215.7L190.0 215.7L190.1 215.6L190.1 215.5L190.1 215.4L190.1 176.2L190.1 176.1L190.1 176.0L190.0 175.9L190.0 175.8L189.9 175.7L189.8 175.7L189.7 175.6L189.6 175.6L157.3 170.7L157.2 170.7L157.1 170.7L157.1 170.7L157.0 170.8L156.9 170.9L156.9 171.0L156.8 171.0L156.8 171.1Z" fill="#fffaf3"/><g transform="matrix(0.975 0.149 0.000 1.051 160.723 175.422) scale(0.26 0.3)"><rect width="100" height="100" fill="#bfe3ea"/><path d="M0 74q25-12 50 0t50 0v26H0z" fill="#6db7c9"/><path d="M34 66h34l-8 12H42zM50 28v36M50 30l20 28H50z" fill="#fff" stroke="#fff" stroke-width="2"/></g><path d="M223.4 139.6L275.0 146.9L275.0 216.9L223.4 208.7Z" fill="#5b2c1e" opacity="0.2" filter="url(#sFlou)"/><path d="M268.2 210.3L268.4 210.0L270.1 207.9L269.9 208.2Z" fill="#ad8a69" stroke="#ad8a69" stroke-width=".8"/><path d="M268.4 210.0L268.5 209.6L270.2 207.5L270.1 207.9Z" fill="#ac8968" stroke="#ac8968" stroke-width=".8"/><path d="M268.5 209.6L268.5 209.2L270.2 207.1L270.2 207.5Z" fill="#ac8968" stroke="#ac8968" stroke-width=".8"/><path d="M268.5 209.2L268.5 144.5L270.2 142.6L270.2 207.1Z" fill="#ac8968" stroke="#ac8968" stroke-width=".8"/><path d="M268.5 144.5L268.5 144.1L270.2 142.2L270.2 142.6Z" fill="#b5916d" stroke="#b5916d" stroke-width=".8"/><path d="M268.5 144.1L268.4 143.7L270.1 141.8L270.2 142.2Z" fill="#c9a079" stroke="#c9a079" stroke-width=".8"/><path d="M268.4 143.7L268.2 143.3L269.9 141.4L270.1 141.8Z" fill="#dbaf84" stroke="#dbaf84" stroke-width=".8"/><path d="M268.2 143.3L267.9 142.9L269.6 141.0L269.9 141.4Z" fill="#e8ba8e" stroke="#e8ba8e" stroke-width=".8"/><path d="M267.9 142.9L267.6 142.6L269.3 140.7L269.6 141.0Z" fill="#eabf96" stroke="#eabf96" stroke-width=".8"/><path d="M267.6 142.6L267.2 142.3L269.0 140.5L269.3 140.7Z" fill="#ebc39c" stroke="#ebc39c" stroke-width=".8"/><path d="M267.2 142.3L266.9 142.2L268.6 140.3L269.0 140.5Z" fill="#ecc6a1" stroke="#ecc6a1" stroke-width=".8"/><path d="M266.9 142.2L266.5 142.1L268.2 140.2L268.6 140.3Z" fill="#edc8a4" stroke="#edc8a4" stroke-width=".8"/><path d="M266.5 142.1L219.9 135.5L221.8 133.6L268.2 140.2Z" fill="#edc8a5" stroke="#edc8a5" stroke-width=".8"/><path d="M219.9 135.5L219.5 135.4L221.4 133.6L221.8 133.6Z" fill="#edc8a5" stroke="#edc8a5" stroke-width=".8"/><path d="M219.5 135.4L219.2 135.5L221.0 133.7L221.4 133.6Z" fill="#edc7a3" stroke="#edc7a3" stroke-width=".8"/><path d="M219.2 135.5L218.8 135.7L220.7 133.8L221.0 133.7Z" fill="#ecc59f" stroke="#ecc59f" stroke-width=".8"/><path d="M218.8 135.7L218.5 135.9L220.4 134.0L220.7 133.8Z" fill="#ebc199" stroke="#ebc199" stroke-width=".8"/><path d="M217.9 201.2L218.0 201.7L218.1 202.1L218.3 202.5L218.5 202.8L218.8 203.1L219.2 203.4L219.5 203.6L219.9 203.7L266.5 211.0L266.9 211.0L267.2 211.0L267.6 210.8L267.9 210.6L268.2 210.3L268.4 210.0L268.5 209.6L268.5 209.2L268.5 144.5L268.5 144.1L268.4 143.7L268.2 143.3L267.9 142.9L267.6 142.6L267.2 142.3L266.9 142.2L266.5 142.1L219.9 135.5L219.5 135.4L219.2 135.5L218.8 135.7L218.5 135.9L218.3 136.2L218.1 136.5L218.0 136.9L217.9 137.3Z" fill="#e8b98c" stroke="#eecba9" stroke-width="1" stroke-linejoin="round"/><path d="M221.9 199.2L221.9 199.3L222.0 199.4L222.0 199.5L222.1 199.6L222.2 199.7L222.2 199.7L222.3 199.8L222.4 199.8L263.9 206.3L264.0 206.3L264.1 206.3L264.2 206.3L264.3 206.2L264.3 206.1L264.4 206.1L264.4 206.0L264.4 205.9L264.4 146.6L264.4 146.5L264.4 146.4L264.3 146.3L264.3 146.2L264.2 146.1L264.1 146.1L264.0 146.0L263.9 146.0L222.4 140.1L222.3 140.1L222.2 140.1L222.2 140.1L222.1 140.2L222.0 140.3L222.0 140.3L221.9 140.4L221.9 140.5Z" fill="#fffaf3"/><g transform="matrix(1.006 0.145 0.000 1.067 225.942 144.855) scale(0.34 0.48)"><rect width="100" height="100" fill="#f6e3c0"/><circle cx="36" cy="50" r="17" fill="#e9a777"/><circle cx="66" cy="50" r="17" fill="#d98c5f"/><path d="M8 100q10-32 28-32t24 32M42 100q8-32 26-32t26 32z" fill="#ee8673"/></g></g>',
    aqua: '<g id="gAqua"><path d="M307 399L415 421L404 446L292 423Z" fill="#5b2c1e" opacity="0.28" filter="url(#sFlou)"/><g><image href="assets/salon/aquarium.webp" x="295.8" y="284" width="115.2" height="158.3" preserveAspectRatio="none"/></g><g id="sEau" transform="matrix(1.149 0.203 0.000 1.196 305.267 301.310)"><g transform="translate(33 31)"><g class="sp" style="animation-duration:13s;--l:22px"><g class="spB" style="animation-duration:3.7s"><g transform="scale(0.72)"><g transform="translate(-9.8 0)"><image class="spQ" href="assets/salon/poisson-dore-q.webp" x="-18.2" y="-16.8" width="48" height="33.6"/></g><image href="assets/salon/poisson-dore.webp" x="-28" y="-16.8" width="48" height="33.6"/></g></g></g></g><g transform="translate(18 42)"><g class="sp" style="animation-duration:10s;--l:42px"><g class="spB" style="animation-duration:2.9s"><g transform="scale(0.74)"><g transform="translate(-9.8 0)"><image class="spQ" href="assets/salon/poisson-rose-q.webp" x="-18.2" y="-16.8" width="48" height="33.6"/></g><image href="assets/salon/poisson-rose.webp" x="-28" y="-16.8" width="48" height="33.6"/></g></g></g></g><g transform="translate(21 18)"><g class="sp" style="animation-duration:9s;--l:34px"><g class="spB" style="animation-duration:3.3s"><g transform="scale(0.86)"><g transform="translate(-9.8 0)"><image class="spQ" href="assets/salon/poisson-clown-q.webp" x="-18.2" y="-16.8" width="48" height="33.6"/></g><image href="assets/salon/poisson-clown.webp" x="-28" y="-16.8" width="48" height="33.6"/></g></g></g></g></g></g>',
    plante: '<g id="gPlante"><path d="M311.9 223.0L414.0 239.2L419.0 262.8L319.1 246.5Z" fill="#5b2c1e" opacity="0.24" filter="url(#sFlou)"/><path d="M323.8 242.8L323.9 242.6L328.9 235.6L328.8 235.7Z" fill="#895f3d" stroke="#895f3d" stroke-width=".8"/><path d="M323.9 242.6L324.0 242.4L328.9 235.3L328.9 235.6Z" fill="#885e3d" stroke="#885e3d" stroke-width=".8"/><path d="M324.0 242.4L324.0 242.2L329.0 235.1L328.9 235.3Z" fill="#875e3d" stroke="#875e3d" stroke-width=".8"/><path d="M324.0 242.2L324.0 228.4L329.0 221.4L329.0 235.1Z" fill="#875e3d" stroke="#875e3d" stroke-width=".8"/><path d="M324.0 228.4L324.0 228.1L328.9 221.2L329.0 221.4Z" fill="#8f6340" stroke="#8f6340" stroke-width=".8"/><path d="M324.0 228.1L323.9 227.9L328.9 220.9L328.9 221.2Z" fill="#9e6e47" stroke="#9e6e47" stroke-width=".8"/><path d="M323.9 227.9L323.8 227.7L328.8 220.7L328.9 220.9Z" fill="#ad784d" stroke="#ad784d" stroke-width=".8"/><path d="M323.8 227.7L323.6 227.4L328.6 220.5L328.8 220.7Z" fill="#b88255" stroke="#b88255" stroke-width=".8"/><path d="M323.6 227.4L323.5 227.3L328.4 220.3L328.6 220.5Z" fill="#bd8a61" stroke="#bd8a61" stroke-width=".8"/><path d="M323.5 227.3L323.3 227.1L328.2 220.2L328.4 220.3Z" fill="#c1916b" stroke="#c1916b" stroke-width=".8"/><path d="M323.3 227.1L323.0 227.0L328.0 220.1L328.2 220.2Z" fill="#c49772" stroke="#c49772" stroke-width=".8"/><path d="M323.0 227.0L322.8 226.9L327.8 220.0L328.0 220.1Z" fill="#c69a77" stroke="#c69a77" stroke-width=".8"/><path d="M322.8 226.9L320.4 226.6L325.4 219.6L327.8 220.0Z" fill="#c79b78" stroke="#c79b78" stroke-width=".8"/><path d="M320.4 226.6L320.1 226.5L325.1 219.6L325.4 219.6Z" fill="#c79b78" stroke="#c79b78" stroke-width=".8"/><path d="M320.1 226.5L319.9 226.6L324.9 219.6L325.1 219.6Z" fill="#c59874" stroke="#c59874" stroke-width=".8"/><path d="M319.9 226.6L319.7 226.7L324.7 219.7L324.9 219.6Z" fill="#c3946f" stroke="#c3946f" stroke-width=".8"/><path d="M319.7 226.7L319.5 226.8L324.5 219.9L324.7 219.7Z" fill="#bf8e66" stroke="#bf8e66" stroke-width=".8"/><path d="M319.5 226.8L319.4 227.0L324.4 220.0L324.5 219.9Z" fill="#bb865c" stroke="#bb865c" stroke-width=".8"/><path d="M319.2 241.4L319.2 241.6L319.3 241.9L319.4 242.1L319.5 242.3L319.7 242.5L319.9 242.7L320.1 242.8L320.4 242.8L322.8 243.2L323.0 243.3L323.3 243.2L323.5 243.1L323.6 243.0L323.8 242.8L323.9 242.6L324.0 242.4L324.0 242.2L324.0 228.4L324.0 228.1L323.9 227.9L323.8 227.7L323.6 227.4L323.5 227.3L323.3 227.1L323.0 227.0L322.8 226.9L320.4 226.6L320.1 226.5L319.9 226.6L319.7 226.7L319.5 226.8L319.4 227.0L319.3 227.2L319.2 227.4L319.2 227.6Z" fill="#b77f52" stroke="#c99f7d" stroke-width="1" stroke-linejoin="round"/><path d="M392.4 254.0L392.5 253.8L396.9 246.5L396.7 246.7Z" fill="#895f3d" stroke="#895f3d" stroke-width=".8"/><path d="M392.5 253.8L392.6 253.6L396.9 246.3L396.9 246.5Z" fill="#885e3d" stroke="#885e3d" stroke-width=".8"/><path d="M392.6 253.6L392.6 253.4L397.0 246.0L396.9 246.3Z" fill="#875e3d" stroke="#875e3d" stroke-width=".8"/><path d="M392.6 253.4L392.6 239.3L397.0 232.2L397.0 246.0Z" fill="#875e3d" stroke="#875e3d" stroke-width=".8"/><path d="M392.6 239.3L392.6 239.1L396.9 231.9L397.0 232.2Z" fill="#8f6340" stroke="#8f6340" stroke-width=".8"/><path d="M392.6 239.1L392.5 238.8L396.9 231.7L396.9 231.9Z" fill="#9e6e47" stroke="#9e6e47" stroke-width=".8"/><path d="M392.5 238.8L392.4 238.6L396.7 231.4L396.9 231.7Z" fill="#ad784d" stroke="#ad784d" stroke-width=".8"/><path d="M392.4 238.6L392.2 238.4L396.6 231.2L396.7 231.4Z" fill="#b88255" stroke="#b88255" stroke-width=".8"/><path d="M392.2 238.4L392.1 238.2L396.4 231.0L396.6 231.2Z" fill="#bd8a61" stroke="#bd8a61" stroke-width=".8"/><path d="M392.1 238.2L391.8 238.0L396.2 230.9L396.4 231.0Z" fill="#c1916b" stroke="#c1916b" stroke-width=".8"/><path d="M391.8 238.0L391.6 237.9L396.0 230.8L396.2 230.9Z" fill="#c49772" stroke="#c49772" stroke-width=".8"/><path d="M391.6 237.9L391.4 237.9L395.7 230.7L396.0 230.8Z" fill="#c69a77" stroke="#c69a77" stroke-width=".8"/><path d="M391.4 237.9L388.9 237.5L393.3 230.3L395.7 230.7Z" fill="#c79b78" stroke="#c79b78" stroke-width=".8"/><path d="M388.9 237.5L388.6 237.5L393.0 230.3L393.3 230.3Z" fill="#c79b78" stroke="#c79b78" stroke-width=".8"/><path d="M388.6 237.5L388.4 237.5L392.8 230.3L393.0 230.3Z" fill="#c59874" stroke="#c59874" stroke-width=".8"/><path d="M388.4 237.5L388.2 237.6L392.6 230.4L392.8 230.3Z" fill="#c3946f" stroke="#c3946f" stroke-width=".8"/><path d="M388.2 237.6L388.0 237.7L392.4 230.6L392.6 230.4Z" fill="#bf8e66" stroke="#bf8e66" stroke-width=".8"/><path d="M388.0 237.7L387.8 237.9L392.2 230.7L392.4 230.6Z" fill="#bb865c" stroke="#bb865c" stroke-width=".8"/><path d="M387.6 252.5L387.7 252.8L387.7 253.0L387.8 253.3L388.0 253.5L388.2 253.7L388.4 253.8L388.6 254.0L388.9 254.0L391.4 254.4L391.6 254.4L391.8 254.4L392.1 254.3L392.2 254.2L392.4 254.0L392.5 253.8L392.6 253.6L392.6 253.4L392.6 239.3L392.6 239.1L392.5 238.8L392.4 238.6L392.2 238.4L392.1 238.2L391.8 238.0L391.6 237.9L391.4 237.9L388.9 237.5L388.6 237.5L388.4 237.5L388.2 237.6L388.0 237.7L387.8 237.9L387.7 238.1L387.7 238.3L387.6 238.5Z" fill="#b77f52" stroke="#c99f7d" stroke-width="1" stroke-linejoin="round"/><path d="M403.8 245.0L404.0 244.6L411.6 231.7L411.4 232.1Z" fill="#a17e57" stroke="#a17e57" stroke-width=".8"/><path d="M404.0 244.6L404.2 244.1L411.7 231.2L411.6 231.7Z" fill="#a07d56" stroke="#a07d56" stroke-width=".8"/><path d="M404.2 244.1L404.2 243.6L411.8 230.7L411.7 231.2Z" fill="#a07c56" stroke="#a07c56" stroke-width=".8"/><path d="M404.2 243.6L404.2 241.1L411.8 228.2L411.8 230.7Z" fill="#a07c56" stroke="#a07c56" stroke-width=".8"/><path d="M404.2 241.1L404.2 240.6L411.7 227.7L411.8 228.2Z" fill="#a9835b" stroke="#a9835b" stroke-width=".8"/><path d="M404.2 240.6L404.0 240.1L411.6 227.2L411.7 227.7Z" fill="#bb9164" stroke="#bb9164" stroke-width=".8"/><path d="M404.0 240.1L403.8 239.6L411.4 226.7L411.6 227.2Z" fill="#cc9f6e" stroke="#cc9f6e" stroke-width=".8"/><path d="M403.8 239.6L403.5 239.1L411.1 226.3L411.4 226.7Z" fill="#d9aa77" stroke="#d9aa77" stroke-width=".8"/><path d="M403.5 239.1L403.1 238.7L410.7 225.9L411.1 226.3Z" fill="#dbb080" stroke="#dbb080" stroke-width=".8"/><path d="M403.1 238.7L402.7 238.4L410.3 225.6L410.7 225.9Z" fill="#deb488" stroke="#deb488" stroke-width=".8"/><path d="M402.7 238.4L402.2 238.2L409.8 225.4L410.3 225.6Z" fill="#dfb88e" stroke="#dfb88e" stroke-width=".8"/><path d="M402.2 238.2L401.7 238.1L409.3 225.3L409.8 225.4Z" fill="#e0ba91" stroke="#e0ba91" stroke-width=".8"/><path d="M401.7 238.1L300.7 222.0L309.9 209.8L409.3 225.3Z" fill="#e1bb93" stroke="#e1bb93" stroke-width=".8"/><path d="M300.7 222.0L300.2 222.0L309.5 209.7L309.9 209.8Z" fill="#e0bb92" stroke="#e0bb92" stroke-width=".8"/><path d="M300.2 222.0L299.8 222.1L309.0 209.8L309.5 209.7Z" fill="#e0b990" stroke="#e0b990" stroke-width=".8"/><path d="M299.8 222.1L299.3 222.2L308.6 210.0L309.0 209.8Z" fill="#deb68b" stroke="#deb68b" stroke-width=".8"/><path d="M299.3 222.2L299.0 222.5L308.2 210.2L308.6 210.0Z" fill="#ddb284" stroke="#ddb284" stroke-width=".8"/><path d="M299.0 222.5L298.7 222.8L307.9 210.6L308.2 210.2Z" fill="#daad7c" stroke="#daad7c" stroke-width=".8"/><path d="M298.3 226.7L298.3 227.2L298.5 227.7L298.7 228.1L299.0 228.6L299.3 228.9L299.8 229.2L300.2 229.4L300.7 229.6L401.7 245.8L402.2 245.8L402.7 245.8L403.1 245.6L403.5 245.3L403.8 245.0L404.0 244.6L404.2 244.1L404.2 243.6L404.2 241.1L404.2 240.6L404.0 240.1L403.8 239.6L403.5 239.1L403.1 238.7L402.7 238.4L402.2 238.2L401.7 238.1L300.7 222.0L300.2 222.0L299.8 222.1L299.3 222.2L299.0 222.5L298.7 222.8L298.5 223.2L298.3 223.7L298.3 224.2Z" fill="#d8a874" stroke="#e2be97" stroke-width="1" stroke-linejoin="round"/><image id="sPlante" href="assets/salon/plante-pot.webp" x="296.7" y="124" width="80" height="105.3"/><g id="sFeuil"><image href="assets/salon/plante-3.webp" x="296.7" y="124" width="80" height="105.3"/><image href="assets/salon/plante-2.webp" x="296.7" y="124" width="80" height="105.3"/><image href="assets/salon/plante-1.webp" x="296.7" y="124" width="80" height="105.3"/><image href="assets/salon/plante-0.webp" x="296.7" y="124" width="80" height="105.3"/></g><g id="sArro"><image href="assets/salon/arrosoir.webp" x="351.7" y="198.8" width="54" height="34.2" preserveAspectRatio="none"/></g></g><g id="sEnvie" style="display:none"><g class="sBul"><path d="M58 262l-6-9.500a15.500 15.500 0 1 1 12 0z" fill="#fff" stroke="#e8b9ae" stroke-width="1"/><g transform="translate(46.500 229.500) scale(.72)"><path d="M8 2h16q6 0 7 9 1 10-4 10-3 0-5-5H10q-2 5-5 5-5 0-4-10Q2 2 8 2z" fill="#d4306f"/><path d="M10 6.500v6M7 9.500h6" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/><circle cx="21" cy="11.500" r="1.900" fill="#fff"/><circle cx="25" cy="7.500" r="1.900" fill="#fff"/></g></g></g><g id="sFaim" style="display:none"><g class="sBul"><path d="M318 285l-6-9.500a15.500 15.500 0 1 1 12 0z" fill="#fff" stroke="#e8b9ae" stroke-width="1"/><image href="assets/salon/poisson-clown-q.webp" x="298.6" y="246.6" width="38.4" height="26.900"/><image href="assets/salon/poisson-clown.webp" x="298.6" y="246.6" width="38.4" height="26.900"/></g></g><g id="sSoif" style="display:none"><g class="sBul"><path d="M337 172l-6-9.500a15.500 15.500 0 1 1 12 0z" fill="#fff" stroke="#e8b9ae" stroke-width="1"/><path transform="translate(337 148) scale(1.25)" d="M0-7.500C3.600-3 5.600-.4 5.600 2.300A5.600 5.600 0 0 1-5.600 2.300C-5.600-.4-3.600-3 0-7.500z" fill="#4fb3d9"/><path d="M333.800 150.500q.3 3 3 3.900" fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round" opacity=".85"/></g></g>',
    canape: '<g id="gCanape"><path d="M140 380L281 408L249 457L102 425Z" fill="#5b2c1e" opacity="0.28" filter="url(#sFlou)"/><image href="assets/salon/canape.webp" x="102" y="294.630" width="182.5" height="154.870" preserveAspectRatio="none"/></g>',
    tele: '<g id="gTele"><path d="M-23 464L49 384L97 394L31 474Z" fill="#5b2c1e" opacity="0.28" filter="url(#sFlou)"/><image href="assets/salon/tele.webp" x="-22.3" y="255" width="113.3" height="217.7" preserveAspectRatio="none"/><clipPath id="sEcr"><polygon points="8.86,322.05 9.12,318.77 9.37,317.76 9.62,317.00 10.13,315.74 11.13,313.97 17.44,307.66 42.42,283.41 57.82,268.51 59.58,267.00 60.85,265.99 62.36,265.99 62.86,266.49 63.12,267.00 63.37,272.30 63.37,322.56 63.12,327.61 62.36,329.88 62.11,330.39 61.35,331.65 31.07,363.72 13.91,381.65 12.65,382.92 11.64,383.68 11.13,383.93 9.87,383.93 9.62,383.68 9.37,383.17 9.12,382.41 8.86,368.02"/></clipPath><g clip-path="url(#sEcr)"><g transform="matrix(0.737 -0.712 0.000 1.682 8.738 316.058)"><path d="M0 34q12-9 24 0t24 0 26-4v12H0z" fill="#69b890"/><circle cx="58" cy="11" r="5" fill="#fff3b8"/><path d="M12 14h10M17 9v10" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/><path d="M33 13l10 7-10 7z" fill="#fff"/><path d="M3 3h22L9 40H3z" fill="#fff" opacity=".14"/></g></g></g>',
    tapis: '<g id="gTapis"><path d="M335.4 613.1L331.9 598.8L325.2 585.3L315.7 572.7L303.5 561.4L289.1 551.5L272.9 543.2L255.1 536.6L236.2 531.9L216.5 529.0L196.5 528.0L176.5 529.0L156.8 531.9L137.9 536.6L120.1 543.2L103.9 551.5L89.5 561.4L77.3 572.7L67.8 585.3L61.1 598.8L57.6 613.1L57.5 627.7L60.8 642.3L67.8 656.6L78.2 670.2L92.0 682.5L108.8 693.3L128.3 702.0L149.8 708.6L172.8 712.6L196.5 713.9L220.2 712.6L243.2 708.6L264.7 702.0L284.2 693.3L301.0 682.5L314.8 670.2L325.2 656.6L332.2 642.3L335.5 627.7Z" fill="#5b2c1e" opacity="0.16" filter="url(#sFlou)"/><path d="M332.1 611.3L328.7 597.4L322.2 584.2L312.9 571.9L301.1 560.9L287.1 551.2L271.2 543.1L253.8 536.6L235.3 532.0L216.1 529.2L196.5 528.2L176.9 529.2L157.7 532.0L139.2 536.6L121.8 543.1L105.9 551.2L91.9 560.9L80.1 571.9L70.8 584.2L64.3 597.4L60.9 611.3L60.8 625.5L64.1 639.8L70.9 653.7L81.2 666.8L94.6 678.8L111.1 689.3L130.0 697.8L151.0 704.2L173.4 708.0L196.5 709.4L219.6 708.0L242.0 704.2L263.0 697.8L281.9 689.3L298.4 678.8L311.8 666.8L322.1 653.7L328.9 639.8L332.2 625.5Z" fill="#e7b691"/><path d="M332.1 608.6L328.7 594.7L322.2 581.5L312.9 569.3L301.1 558.3L287.1 548.6L271.2 540.5L253.8 534.1L235.3 529.5L216.1 526.7L196.5 525.7L176.9 526.7L157.7 529.5L139.2 534.1L121.8 540.5L105.9 548.6L91.9 558.3L80.1 569.3L70.8 581.5L64.3 594.7L60.9 608.6L60.8 622.8L64.1 637.0L70.9 650.9L81.2 664.0L94.6 676.0L111.1 686.4L130.0 694.9L151.0 701.2L173.4 705.1L196.5 706.4L219.6 705.1L242.0 701.2L263.0 694.9L281.9 686.4L298.4 676.0L311.8 664.0L322.1 650.9L328.9 637.0L332.2 622.8Z" fill="#fff0dc"/><path d="M315.1 608.6L312.4 596.4L306.9 584.8L298.8 574.1L288.5 564.3L276.3 555.8L262.4 548.6L247.1 542.9L230.8 538.7L213.8 536.2L196.5 535.4L179.2 536.2L162.2 538.7L145.9 542.9L130.6 548.6L116.7 555.8L104.5 564.3L94.2 574.1L86.1 584.8L80.6 596.4L77.9 608.6L78.0 621.0L81.1 633.4L87.2 645.4L96.2 656.8L108.1 667.1L122.4 676.0L138.9 683.4L157.1 688.8L176.5 692.1L196.5 693.2L216.5 692.1L235.9 688.8L254.1 683.4L270.6 676.0L284.9 667.1L296.8 656.8L305.8 645.4L311.9 633.4L315.0 621.0Z" fill="#f6b9a6"/><path d="M301.3 608.6L299.0 597.8L294.2 587.6L287.2 578.0L278.2 569.3L267.4 561.7L255.0 555.2L241.5 550.1L227.0 546.4L211.9 544.2L196.5 543.4L181.1 544.2L166.0 546.4L151.5 550.1L138.0 555.2L125.6 561.7L114.8 569.3L105.8 578.0L98.8 587.6L94.0 597.8L91.7 608.6L92.0 619.5L94.8 630.4L100.3 641.0L108.4 650.9L118.9 659.9L131.5 667.7L146.0 674.1L162.0 678.8L179.0 681.7L196.5 682.6L214.0 681.7L231.0 678.8L247.0 674.1L261.5 667.7L274.1 659.9L284.6 650.9L292.7 641.0L298.2 630.4L301.0 619.5Z" fill="#fff0dc"/><path d="M258.1 608.6L257.0 602.2L254.4 596.1L250.5 590.4L245.3 585.1L238.9 580.5L231.7 576.5L223.6 573.4L214.9 571.1L205.8 569.7L196.5 569.3L187.2 569.7L178.1 571.1L169.4 573.4L161.3 576.5L154.1 580.5L147.7 585.1L142.5 590.4L138.6 596.1L136.0 602.2L134.9 608.6L135.3 615.0L137.2 621.3L140.6 627.4L145.5 633.1L151.7 638.2L159.1 642.6L167.5 646.2L176.7 648.8L186.5 650.4L196.5 650.9L206.5 650.4L216.3 648.8L225.5 646.2L233.9 642.6L241.3 638.2L247.5 633.1L252.4 627.4L255.8 621.3L257.7 615.0Z" fill="#fbdccb"/></g>',
    jouets: '<g id="gJouets"><g id="jCubes"><image href="assets/salon/cubes.webp" x="330.84" y="596.92" width="50.32" height="64.38" preserveAspectRatio="none"/></g><g id="jOurs"><image href="assets/salon/ours.webp" x="1" y="540.66" width="49.6" height="62.64" preserveAspectRatio="none"/></g><g id="jAnneaux"><image href="assets/salon/anneaux.webp" x="10.79" y="625.868" width="35.52" height="61.632" preserveAspectRatio="none"/></g><g id="jTrain"><image href="assets/salon/train.webp" x="160.396" y="657.192" width="86.108" height="72.808" preserveAspectRatio="none"/></g><g id="jBallon"><image href="assets/salon/ballon.webp" x="79.103" y="619.575" width="32.895" height="32.725" preserveAspectRatio="none"/></g></g>'
  };
  /* ombres au sol : ovales plats au contact, relevés sur la base de chaque image [x, y, demi-largeur, demi-hauteur, angle] ; dégradé, pas de flou (coupé net sur les petites formes, et lourd) */
  var OMBRES = { jOurs: [[26, 599, 28, 6.5, 0]], jAnneaux: [[28, 680, 22, 11.5, 0]], jBallon: [[95, 650.5, 14, 4.5, 0]], jCubes: [[347, 655, 17, 8, -8], [369, 646, 15, 8, 5]], jTrain: [[204, 714, 46, 10, -21]], yam: [[195, 592, 38, 9, 0]] };
  function ombre(id) {   /* une tache nette au contact, une plus large et légère autour */
    return '<g id="o' + id + '">' + OMBRES[id].map(function (o) { return [[1.3, 0.28], [1, 0.5]].map(function (n) { return '<ellipse rx="' + (o[2] * n[0]).toFixed(1) + '" ry="' + (o[3] * n[0]).toFixed(1) + '" transform="translate(' + o[0] + ' ' + o[1] + ') rotate(' + o[4] + ')" fill="url(#sOmb)" opacity="' + n[1] + '"/>'; }).join(''); }).join('') + '</g>';
  }
  function image(n, b) { return '<image href="' + IMG + n + '.webp" x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] + '" preserveAspectRatio="none"/>'; }
  function svg(id, z, t) { return '<svg id="' + id + '" width="1193" height="1200" viewBox="-400 -200 1193 1200" style="z-index:' + z + '" aria-hidden="true">' + t + '</svg>'; }
  function assiseOmbre() {   /* patate assise : ombres dessinées dans le plan du coussin (u le long du canapé, v vers nous), coupées au bord avant */
    var o = pr(SIEGE[0], H1, SIEGE[1]), f = function (u, v) { var a = [SIEGE[0] + u * co - v * si, SIEGE[1] - u * si - v * co], q = pr(a[0], H1, a[1]); return [(q[0] - o[0]) / 10, (q[1] - o[1]) / 10]; }, U = f(10, 0), V = f(0, 10);
    return '<radialGradient id="sAss"><stop offset="0" stop-color="#7d5f62"/><stop offset=".45" stop-color="#7d5f62" stop-opacity=".72"/><stop offset=".75" stop-color="#7d5f62" stop-opacity=".25"/><stop offset="1" stop-color="#7d5f62" stop-opacity="0"/></radialGradient><clipPath id="slBord"><rect x="-60" y="-60" width="120" height="84"/></clipPath><g id="slAssise" style="mix-blend-mode:multiply" opacity="0" transform="matrix(' + U.concat(V, o).map(function (n) { return n.toFixed(4); }).join(' ') + ')"><g clip-path="url(#slBord)">' +
      [[4, -3, 33, 27, 0.8]].map(function (e) { return '<ellipse cx="' + e[0] + '" cy="' + e[1] + '" rx="' + e[2] + '" ry="' + e[3] + '" fill="url(#sAss)" opacity="' + e[4] + '"/>'; }).join('') + '</g></g>' +
      '<g id="slContact" style="mix-blend-mode:multiply" opacity="0" fill="#8a6260" filter="url(#slFlouC)"><filter id="slFlouC" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="1.7"/></filter><path d="M147 366C149 378 158 386 172 388.5C186 391 204 391 214 385C221 380 223 374 221 366Z" opacity=".8"/><ellipse cx="160" cy="400" rx="10" ry="3.5" opacity=".45"/><ellipse cx="196" cy="403.5" rx="10" ry="3.5" opacity=".45"/></g>';   /* contact serré sous le corps et les pieds (30 déc, « on dirait qu'elle vole ») : sans lui, un vide sous la hanche droite */
  }
  /* FLUIDITÉ (25 déc, 60 -> 22 images par seconde sur son iPhone) : tout ce qui bouge (poissons, halos, bulles, ombre de la patate) était dans le même dessin que la pièce, redessinée en entier à chaque image, flous compris. Comme la cuisine : une petite couche par objet (.sC), et les ombres floues restent dans le décor FIXE. Ne jamais remettre une animation dans #slDecor */
  /* ombres et tranche des objets de la boutique : filtres du dessin (ceux du CSS sont ignorés par l'iPhone à l'intérieur d'un SVG) */
  var FILTRES = '<defs><filter id="sOmM" x="-20%" y="-20%" width="140%" height="140%"><feColorMatrix values="0 0 0 0 .36 0 0 0 0 .17 0 0 0 0 .12 0 0 0 .26 0"/><feGaussianBlur stdDeviation="3"/></filter><filter id="sOmT" x="-5%" y="-5%" width="110%" height="112%" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 .357 0 0 0 0 .173 0 0 0 0 .118 0 0 0 .28 0"/><feGaussianBlur stdDeviation="2.5"/></filter><filter id="sTran" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope=".74"/><feFuncG type="linear" slope=".74"/><feFuncB type="linear" slope=".74"/></feComponentTransfer></filter></defs>';
  function couche(id, x, y, l, h, t) { return '<svg id="' + id + '" class="sC" width="' + l + '" height="' + h + '" viewBox="' + [x, y, l, h].join(' ') + '" style="left:' + x + 'px;top:' + y + 'px" aria-hidden="true">' + t + '</svg>'; }
  function plus(id, x, y) { return '<g id="' + id + '" class="kPlus" transform="translate(' + x + ' ' + y + ')"><rect x="-22" y="-22" width="44" height="44" rx="13"/><path d="M-7 0H7M0-7V7"/></g>'; }   /* « + » : remettre la lampe, poser un siège */
  function decor() {
    var D = {}, flou = '', eau = '';
    Object.keys(DESSINS).forEach(function (k) { D[k] = DESSINS[k]; });
    ['aqua', 'plante', 'canape', 'tele'].forEach(function (k) { D[k] = D[k].replace(/<path d="([^"]*)"[^>]*filter="url\(#sFlou\)"\/>/, function (o, d) { flou += o; return '<path d="' + d + '" fill="none"/>'; }); });   /* l'objet garde sa place (contour vide), l'ombre part dans le décor */
    D.aqua = D.aqua.replace(/<g id="sEau"[^]*(?=<\/g>$)/, function (e) { eau = e; return ''; });
    return svg('slDecor', 0, D.defs + FILTRES + piece() + flou) + couche('cCadre', 80, 90, 230, 190, D.photos) + couche('cTapis', 0, 480, 393, 280, D.tapis) + couche('cLampe', 130, -60, 133, 180, D.lampe) + couche('cAqua', 280, 270, 150, 190, D.aqua) + couche('cEau', 290, 285, 125, 145, eau) + couche('cPlante', 275, 100, 150, 175, D.plante) +
      couche('cCanape', 90, 280, 210, 185, D.canape + assiseOmbre()) + couche('cTele', -40, 240, 150, 245, D.tele) +
      svg('slNuit', 0, '<image class="sl-voile" href="assets/salon/lumiere.webp" x="-400" y="-200" width="1194" height="1200" preserveAspectRatio="none"/><rect class="sl-noir" x="-400" y="-200" width="1193" height="1200" fill="#24101a" opacity=".6"/><use class="sl-voile" href="#gLampe"/>') +
      couche('cOmbre', -30, 400, 455, 400, '<g id="slOmbre"></g>') + couche('cBulles', 20, 30, 370, 260, plus('sPlus', 196, 56) + plus('sPlusP', 352, 520));
  }

  /* ---------- boutons, menu des jeux ---------- */
  var ICO = {
    manette: '<svg viewBox="0 0 32 23" aria-hidden="true"><path d="M8 2h16q6 0 7 9 1 10-4 10-3 0-5-5H10q-2 5-5 5-5 0-4-10Q2 2 8 2z" fill="#fff"/><path d="M10 6.500v6M7 9.500h6" stroke="#d4306f" stroke-width="2.400" stroke-linecap="round"/><circle cx="21" cy="11.500" r="1.900" fill="#d4306f"/><circle cx="25" cy="7.500" r="1.900" fill="#d4306f"/></svg>',
    piece: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#e2952a"/><circle cx="12" cy="11.300" r="9.700" fill="#ffd257"/><path d="M12 17C5.500 12.700 7 7.500 10 7.800q1.400.2 2 1.700.6-1.500 2-1.700c3-.3 4.500 4.900-2 9.200z" fill="#f0a52f"/></svg>'
  };
  function boutonsHtml() {
    return '<button id="sLever" type="button" aria-label="Se lever"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 12.500V3.500M11.800 7.500L16 3.300l4.200 4.200" fill="none" stroke="#d4306f" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.500 19v-2.500a3 3 0 0 1 3-3h1M23.500 19v-2.500a3 3 0 0 0-3-3h-1" fill="none" stroke="#e8806f" stroke-width="2.800" stroke-linecap="round"/><path d="M4 19.500a2.700 2.700 0 0 1 5.400 0V21h13.200v-1.500a2.700 2.700 0 0 1 5.400 0V25a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#f08c7a"/><path d="M8 27v2M24 27v2" stroke="#a8653f" stroke-width="2.600" stroke-linecap="round"/></svg></button>' +
      '<button id="sJouer" type="button">' + ICO.manette + 'Jouer</button><button id="sSoin" type="button" hidden><svg class="po" width="42" height="28" viewBox="0 0 44 29" aria-hidden="true"><mask id="sPoi"><rect width="44" height="29" fill="#fff"/><circle cx="34.700" cy="11.900" r="1.800" fill="#000"/><path d="M29.200 9q-3 5 0 10.200" fill="none" stroke="#000" stroke-width="1.700" stroke-linecap="round"/></mask><g fill="currentColor" stroke="currentColor" stroke-width="1.200" stroke-linejoin="round" mask="url(#sPoi)"><path d="M10.500 14.200C15 6.800 24 4.300 31.500 6.300c5 1.400 8.700 4.700 10 7.900-1.300 3.200-5 6.500-10 7.900-7.500 2-16.500-.5-21-7.900z"/><path d="M12.500 14.200C9.500 9.500 6.500 6.300 3.600 5.300c-1.500-.5-2.300.6-1.900 2 1.300 4.600 1.300 9.200 0 13.800-.4 1.400.4 2.500 1.900 2 2.900-1 5.900-4.200 8.900-8.900z"/><path d="M17.500 7.500c2.300-3.800 6.500-6 11.800-6 1.200 0 1.500.9.900 1.800-.7 1.200-.6 2.200.3 3.200z"/><path d="M20 21.600c1.500 3 4 4.800 7 5 1.100.1 1.400-.7.900-1.600-.6-1.200-.4-2.300.6-3.400z"/></g></svg><svg class="go" width="20" height="24" viewBox="-7 -8.500 14 17" aria-hidden="true"><path d="M0-7.500C3.600-3 5.600-.4 5.600 2.300A5.600 5.600 0 0 1-5.600 2.300C-5.600-.4-3.600-3 0-7.500z" fill="currentColor"/></svg><span></span></button>' +
      '<button id="sRetour" type="button" aria-label="Retour"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<button type="button" id="sX" aria-label="Retirer" hidden><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><button id="sLoupe" type="button" aria-label="Dézoomer"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" aria-hidden="true"><circle cx="10.500" cy="10.500" r="7"/><path d="M15.800 15.800L21 21M7.300 10.500h6.400"/></svg></button><button id="sPeindre" type="button" aria-label="Couleur des murs" hidden><svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><rect x="3" y="4" width="18" height="8" rx="2.600" fill="#f08c7a"/><path d="M5.800 6.500h9" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".6"/><path d="M21 8h2.500q1.500 0 1.500 1.500V14q0 1.500-1.500 1.500H14V18" fill="none" stroke="#d4306f" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/><rect x="11.800" y="17.500" width="4.400" height="8" rx="2.100" fill="#a8653f"/></svg></button><div id="sTeintes" hidden></div><div id="sMods"></div><div id="sPts" hidden></div>';
  }
  function jeuxHtml() {
    function im(n, x, y, w, r) { return '<image href="assets/cuisine/' + n + '.webp" x="' + x + '" y="' + y + '" width="' + w + '" height="' + w + '"' + (r ? ' transform="rotate(' + r + ' ' + (x + w / 2) + ' ' + (y + w / 2) + ')"' : '') + '/>'; }
    function pot(id, tr, l) { return '<g transform="' + tr + '"><clipPath id="' + id + '"><path d="M4 20q0-8 8-10h26q8 2 8 10v52q0 9-9 9H13q-9 0-9-9z"/></clipPath><path d="M4 20q0-8 8-10h26q8 2 8 10v52q0 9-9 9H13q-9 0-9-9z" fill="#fff" opacity=".6"/><g clip-path="url(#' + id + ')">' + l.map(function (c, i) { return '<rect x="0" y="' + (66 - i * 16) + '" width="50" height="17" fill="' + c + '"/>'; }).join('') + '<path d="M36 0h14v90H36z" fill="#7a3a28" opacity=".13"/><path d="M9 22h6v50H9z" fill="#fff" opacity=".5"/></g><path d="M4 20q0-8 8-10h26q8 2 8 10v52q0 9-9 9H13q-9 0-9-9z" fill="none" stroke="#fff" stroke-width="3"/><rect x="7" y="3" width="36" height="9" rx="4.500" fill="#fff"/><rect x="7" y="8" width="36" height="4" rx="2" fill="#e6cfc2"/></g>'; }
    function cous(x, y, c, f, r) { var d = '<path d="M-30-9Q0-15 30-9 34 0 30 9 0 14-30 9-34 0-30-9z" fill="'; return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')">' + d + f + '" transform="translate(0 4)"/>' + d + c + '"/><path d="M-24-6Q-4-10 14-8" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".55"/></g>'; }
    function carte(t, art, fond, encre) { return '<div class="jx-c" style="background:linear-gradient(' + fond + ')"><div class="jx-a"><svg viewBox="0 0 150 122" aria-hidden="true">' + art + '</svg></div><b style="color:' + encre + '">' + t + '</b><button type="button" class="jx-b">Bientôt</button></div>'; }
    return '<div id="jx"><div class="jx-p">' + ICO.piece + '<span></span></div><h2>À quoi on joue ?</h2><div class="jx-l">' +
      carte('Fusion', im('pasteque', 28, 6, 96, -6) + im('pomme', 2, 62, 50, -10) + im('fraises', 100, 66, 46, 8) + im('banane', 104, 6, 42, 10), '#7fcf95,#d5f3c9', '#2f7d4d') +
      carte('Bocaux', '<path d="M72 26q-12 2-13 20" fill="none" stroke="#ffd257" stroke-width="9" stroke-linecap="round"/>' + pot('pB', 'translate(32 36)', ['#ee5a63', '#ff9d4d', '#ffd257']) + pot('pA', 'translate(76 4) rotate(-58 25 40) translate(6 14)', ['#4fb3bf', '#4fb3bf', '#ffd257']), '#7fcfe0,#d6f3f3', '#1f7488') +
      carte('Saute-patate', cous(44, 102, '#4fb3bf', '#41939d', -4) + cous(104, 74, '#ff9d4d', '#d1813f', 5) + cous(50, 46, '#ee5a63', '#c34a51', -6) + '<path d="M104 56Q98 18 66 28" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 10"/><path d="M104 0l5 10 11 1.500-8 8 2 11-10-5-10 5 2-11-8-8 11-1.500z" fill="#ffd257" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>', '#ffc766,#ffeebf', '#b4620f') +
      carte('Tour de gâteaux', im('gateau', 46, 66, 62) + im('gateau', 36, 34, 62, -4) + im('gateau', 50, 0, 62, 7), '#ff9fae,#ffe0df', '#c23a5c') + '</div></div>';
  }

  /* ---------- état ---------- */
  var page = null, scene = null, vue = null, slot = null, actif = false, trois = false, zone = '', base = { k: 1, x: 0 }, tick = null;
  var yam = { assis: false, avant: null, p: [0, 0], k: 1 }, choisi = { canape: 1, tele: 1, lampe: 1, aqua: 1, etagere: 1, tapis: 1, cadre: 1, pouf: 1, droite: 1, gauche: 1, mur: 1 }, sansLampe = false, sansPouf = true, soins = { poissons: '', plante: '' }, lecture = 0, ecrit = 0, repas = 0, arrose = false, joue = localStorage.getItem('yam_salon_joue') || '', edition = false, peint = false, bx = 0, by = 0;
  function p3() { return trois && window.yamP3d; }

  /* ---------- commun au couple ---------- */
  function cid() { var u = typeof yamGetUser === 'function' ? yamGetUser() : null; return u ? u.couple_id : null; }
  function lire() {
    var c = cid(), n, e = ecrit; if (!c || typeof sb2Fetch !== 'function') return; if (enVol) { manque = true; return; } n = ++lecture;
    sb2Fetch('patate_meubles', 'couple_id=eq.' + encodeURIComponent(c) + '&place=in.(' + Object.keys(MODELES).concat('mur', 'poissons', 'plante', 'assis', 'jeu-girl', 'jeu-boy').map(function (q) { return 'sal-' + q; }).join() + ')&select=place,meuble').then(function (rows) {
      if (!actif || n !== lecture || e !== ecrit || !Array.isArray(rows)) return;   /* une écriture d'ici a la priorité */
      var V = {}; rows.forEach(function (r) { if (r.meuble.indexOf(r.place + '-') === 0) V[r.place.slice(4)] = r.meuble.slice(r.place.length + 1); });
      garder(V); appliquer(V); choix(); var v1 = arrive; arrive = false; suivre(v1); contour();
    }).catch(function (x) { console.warn('[salon]', x && x.message); });
  }
  /* dernier décor connu, gardé sur ce téléphone : la pièce s'ouvre tout de suite avec les bons objets, sans attendre le serveur */
  function garder(V) { try { localStorage.setItem('yam_salon_' + cid(), JSON.stringify(V)); } catch (e) {} }
  function garde() { try { return JSON.parse(localStorage.getItem('yam_salon_' + cid())) || {}; } catch (e) { return {}; } }
  function appliquer(V) {   /* V : { canape: '3', lampe: 'r2' (retirée), mur: '5', poissons: jour du dernier soin... } */
    Object.keys(MODELES).forEach(function (q) {
      var m = /^(r?)(\d{1,2})$/.exec(V[q] || ''); if (!m || !MODELES[q][m[2] - 1]) return;
      if (q === 'pouf') { choisi.pouf = +m[2]; if (sansPouf !== !!m[1] || !m[1] && poufN !== +m[2]) siegeOte(!!m[1]); return; }
      if (choisi[q] !== +m[2]) modele(q, +m[2]); if (q === 'lampe') otee(!!m[1]);
    });
    if (MURS[V.mur - 1] && choisi.mur !== +V.mur) mur(+V.mur);
    ['poissons', 'plante'].forEach(function (q) { if (/^[\d-]+$/.test(V[q] || '')) soins[q] = V[q]; });
  }
  function ecrire(quoi, valeur) {
    var c = cid(), V; ecrit++; if (c) { V = garde(); V[quoi] = String(valeur); garder(V); } if (!c || typeof sb2Upsert !== 'function') return;
    enVol++; sb2Upsert('patate_meubles', { couple_id: c, place: 'sal-' + quoi, meuble: 'sal-' + quoi + '-' + valeur, updated_at: new Date().toISOString() })
      .then(function (ok) { if (!ok) throw new Error('refus'); })
      .catch(function () { if (window.showToast) window.showToast('Changement non enregistré', 'soon', 2200); })
      .then(function () { enVol--; if (!enVol && manque) { manque = false; if (actif) lire(); } });
  }
  /* patate commune (31 déc, demande utilisateur). sal-assis = canape, pouf ou debout. sal-jeu-<rôle> = heure du serveur (s), redite toutes les 25 s tant que l'écran des jeux est ouvert, 0 = quitté ;
     plus rien depuis 70 s = appli coupée, la patate se libère. Chacun n'écrit QUE sa ligne. */
  var commun = 'debout', autre = '', jeuT = 0, finT = 0, rt = false, rtT = 0, enVol = 0, manque = false, arrive = false, JEU_FIN = 70;
  function role() { var u = typeof yamGetUser === 'function' ? yamGetUser() : null; return u && u.role === 'boy' ? 'boy' : 'girl'; }
  function heureS() { return Math.round((window.yamCuisine && window.yamCuisine.maintenant ? window.yamCuisine.maintenant() : Date.now()) / 1000); }
  function direAssise() { var v = yam.assis ? veut : 'debout'; if (!trois || autre || zone === 'gTele' || v === commun) return; commun = v; ecrire('assis', v); }
  function direJeu(on) {
    clearInterval(jeuT); if (!on && !jeuT) return; jeuT = on ? setInterval(battre, 25000) : 0; battre(); if (on && trois && commun !== 'canape') { commun = 'canape'; ecrire('assis', 'canape'); }   /* dès le début : à la fin, elle ne se lève pas chez l'autre */
  }
  function battre() {
    var c = cid(), q = 'sal-jeu-' + role(); if (!c || typeof sb2Upsert !== 'function') return;
    sb2Upsert('patate_meubles', { couple_id: c, place: q, meuble: q + '-' + (jeuT ? heureS() : 0), updated_at: new Date().toISOString() }).catch(function (x) { console.warn('[salon] jeu', x && x.message); });
  }
  function suivre(vite) {   /* met la patate comme elle est pour le couple ; l'autre joue : au canapé, casque et console, on ne peut pas la lever */
    clearTimeout(finT); if (!actif) return; var V = garde(), r = role() === 'boy' ? 'girl' : 'boy', reste = JEU_FIN - Math.abs(heureS() - (+V['jeu-' + r] || 0)), av = autre, v, bouge;
    autre = reste > 0 ? r : ''; if (av !== autre) { aDire = !!autre; ditFin = 0; } if (autre) finT = setTimeout(suivre, reste * 1000 + 500);
    commun = /^(canape|pouf)$/.test(V.assis || '') ? V.assis : 'debout';
    if (!trois || zone === 'gTele') return; v = autre ? 'canape' : commun; if (v === 'pouf' && !poufN) v = 'debout';
    bouge = v === 'debout' ? yam.assis : !yam.assis || veut !== v;
    if (bouge) { yam.assis = v !== 'debout'; if (yam.assis) veut = v; but = CENTRE; if (/^(gCanape|gPouf|gPatate)$/.test(zone)) { zoom('', vite); } else placer(vite); }
    if (av !== autre && !bouge) poser(); if (bouge || av !== autre) { boutons(); contour(); }
  }
  function ecouter() {   /* temps réel : meubles, soins et patate du salon */
    var c = cid(), moi = 'sal-jeu-' + role(); if (rt || !c || !window._yamRT) return; rt = true;
    try {
      window._yamRT.channel('salon_' + c).on('postgres_changes', { event: '*', schema: 'public', table: 'patate_meubles', filter: 'couple_id=eq.' + c }, function (m) {
        var q = m && m.new && m.new.place || ''; if (!actif || q.indexOf('sal-') || q === moi) return; clearTimeout(rtT); rtT = setTimeout(lire, 120);
      }).subscribe();
    } catch (e) { rt = false; }
  }
  var aDire = false, ditFin = 0, ditT = 0;
  function bulleAvec() {   /* « Je joue avec Maman », au-dessus de sa tête : 5 s à l'arrivée ou quand l'autre commence, puis 5 s si on touche la patate (demande utilisateur) */
    var b = $('sAvec'), k = yam.k, x, la = autre && !zone && !edition && M.s === 1 && !Q.length; if (!b) return;
    if (la && aDire) { aDire = false; ditFin = Date.now() + 5000; clearTimeout(ditT); ditT = setTimeout(bulleAvec, 5050); } b.hidden = !(la && Date.now() < ditFin); if (b.hidden) return;
    b.textContent = 'Je joue avec ' + (autre === 'boy' ? 'Papa' : 'Maman'); x = Math.max(112, Math.min(281, yam.p[0])); b.style.left = x + 'px'; b.style.top = yam.p[1] - 172 * k + 'px'; b.style.setProperty('--queue', yam.p[0] - x + 'px');
  }
  /* poissons : deux repas par jour (8 h - 15 h, 15 h - 22 h) ; plante : une fois par jour ; la nuit, rien */
  function tour(quoi) {
    var m = window.yamCuisine && window.yamCuisine.moment ? window.yamCuisine.moment() : null; if (!m || m.h < 8 || m.h >= 22) return '';
    return quoi === 'poissons' ? m.jour + '-' + (m.h < 15 ? 1 : 2) : m.jour;
  }
  function pret(z) { var q = { gAqua: 'poissons', gPlante: 'plante' }[z], t = q && tour(q); return !!t && soins[q] !== t; }
  /* pastille du bouton Maison (js/app-cuisine.js, dehors) : 'plante', 'poissons' ou '' ; lireSoins : l'autre a pu s'en occuper */
  var soinsLus = false;   /* rien avant la première lecture : sinon la pastille clignote à l'ouverture */
  function aSoigner() { var V = garde(); return !soinsLus ? '' : ['plante', 'poissons'].filter(function (q) { var t = tour(q); return t && V[q] !== t; })[0] || ''; }
  function lireSoins() {
    var c = cid(), e = ecrit; if (!c || enVol || typeof sb2Fetch !== 'function') return;
    sb2Fetch('patate_meubles', 'couple_id=eq.' + encodeURIComponent(c) + '&place=in.(sal-plante,sal-poissons)&select=place,meuble').then(function (rows) {
      if (e !== ecrit || !Array.isArray(rows)) return; soinsLus = true; var V = garde();
      rows.forEach(function (r) { if (/^sal-(plante|poissons)$/.test(r.place)) V[r.place.slice(4)] = r.meuble.slice(r.place.length + 1); }); garder(V);
    }).catch(function () {});
  }
  function gagner(q, attente, id) { if (window.yamCuisine && window.yamCuisine.soin) window.yamCuisine.soin(q, attente, $(id)); }
  function fini(q) { soins[q] = tour(q) || soins[q]; ecrire(q, soins[q]); contour(); }

  /* ---------- modèles ---------- */
  function modele(q, n) {
    var m = MODELES[q][n - 1], g, i; choisi[q] = n; if (q === 'pouf') return pouf(n); if (POSE[q]) return POSE[q](m, n);
    g = $(GROUPE[q]); i = g.querySelector('image:not(.sHalo image)');
    ['x', 'y', 'width', 'height'].forEach(function (k, j) { i.setAttribute(k, m.b[j]); }); i.setAttribute('href', IMG + m.i + '.webp');
    if (q === 'tele') { g.querySelector('#sEcr polygon').setAttribute('points', m.ecr); g.querySelector('g[clip-path] > g').setAttribute('transform', 'matrix(' + m.mat + ')'); }
    if (q === 'lampe') g.querySelector('path').setAttribute('d', 'M196 -200V' + (/objets/.test(m.i) ? 12 : 23));   /* lampes de la boutique : le fil s'arrête au sommet, sinon on le voit au travers */
    if (q === 'aqua') { $('sEau').setAttribute('transform', 'matrix(' + m.eau + ')'); CONTOURS.gAqua = ['contour-' + m.i, m.aura || [m.b[0] - 3.2, m.b[1] - 3.2, m.b[2] + 6.4, m.b[3] + 6.4], 'gAqua']; }
  }
  /* objets redessinés en entier. FACE : le mur est de biais, l'image est de face ; elle est couchée dans le plan du mur, avec 5 d'épaisseur */
  var HM = 197, ORIGINE = {};
  function auMur(m, u, h, v) { var O = pu(124 + u, h, v), A = pu(134 + u, h, v), B = pu(124 + u, h - 10, v); return 'matrix(' + [(A[0] - O[0]) / 10, (A[1] - O[1]) / 10, (B[0] - O[0]) / 10, (B[1] - O[1]) / 10, O[0], O[1]].map(function (x) { return x.toFixed(4); }).join(' ') + ')'; }
  function murale(m, i, f) { return '<image href="' + IMG + i + '.webp" x="' + -f + '" y="' + -f + '" width="' + (m.w + 2 * f) + '" height="' + (m.h + 2 * f) + '" preserveAspectRatio="none"/>'; }
  function origine(id, n) { if (!(id in ORIGINE)) ORIGINE[id] = $(id).innerHTML; return n === 1 ? ORIGINE[id] : ''; }
  var POSE = {
    etagere: function (m, n) { $('gEta').innerHTML = origine('gEta', n) || image(m.i, m.b); },
    tapis: function (m, n) { $('gTapis').innerHTML = origine('gTapis', n) || '<g filter="url(#sOmT)" transform="translate(0 2)">' + image(m.i, m.b) + '</g>' + image(m.i, m.b); },
    cadre: function (m, n) {
      var t = origine('gPhotos', n), i; if (!t) {
        var P = function (v) { return '<g transform="' + auMur(m, -m.w / 2, HM + m.h / 2, v) + '">' + murale(m, m.i, 0) + '</g>'; };
        t = '<g transform="' + auMur(m, 4 - m.w / 2, HM + m.h / 2 - 6, 0) + '"><g filter="url(#sOmM)">' + murale(m, m.i, 0) + '</g></g><g filter="url(#sTran)">'; for (i = 0; i < 5; i += 0.5) t += P(i); t += '</g>' + P(5);
      } $('gPhotos').innerHTML = t;
    },
    droite: function (m, n) { devant('droite', m, n); }, gauche: function (m, n) { devant('gauche', m, n); }
  };
  function devant(q, m, n) {   /* jouets, ou l'objet posé à leur place (avec son ombre) */
    CEDE[q].forEach(function (id) { $(id).style.display = $('o' + id).style.display = n > 1 ? 'none' : ''; });
    $(GROUPE[q]).innerHTML = n > 1 ? '<ellipse cx="' + (m.b[0] + m.b[2] / 2) + '" cy="' + (m.b[1] + m.b[3] - 4) + '" rx="' + m.b[2] * 0.4 + '" ry="11" fill="#5b2c1e" opacity=".22" filter="url(#sFlou)"/>' + image(m.i, m.b) : '';
  }
  function visible(id) { var e = $(id); return !!e && e.style.display !== 'none'; }
  function jouetsLa(z) { return JOUETS[z].filter(visible); }
  function siegeOte(o) { sansPouf = o; pouf(o ? 0 : choisi.pouf); page.classList.toggle('sans-pouf', o); }
  function siegeEu() {   /* n° du siège à poser : le dernier choisi, sinon le premier qu'ils ont ; 0 = aucun, donc pas de « + » */
    var A = window.yamArticles, ok = function (i) { return !A || A.libre(MODELES.pouf[i - 1].i); }, n = ok(choisi.pouf) ? choisi.pouf : 0; for (var i = 1; !n && i <= MODELES.pouf.length; i++) if (ok(i)) n = i; return n;
  }
  function plusSiege() { $('sPlusP').style.display = siegeEu() ? '' : 'none'; }
  document.addEventListener('yam-articles', function () { if (!page) return; plusSiege(); if (edition) { choix(); teintes(); } });   /* pas de siège au départ ; « sal-pouf-r3 » : retiré, on garde le modèle */
  function otee(o) { sansLampe = o; $('gLampe').style.display = o ? 'none' : ''; page.classList.toggle('sans-lampe', o); }   /* lampe retirée (« sal-lampe-r3 » : on garde le modèle pour la remettre) */
  function lampe(o) { otee(o); ecrire('lampe', (o ? 'r' : '') + choisi.lampe); }
  var MURS = ['Rose rayé', 'Rose', 'Crème', 'Vert doux'], PAPIERS = window.yamPapiers ? window.yamPapiers.plus.filter(function (m) { return m.id !== 'raye'; }) : [];   /* couleurs d'origine : css/maison-labo.css, data-mur ; puis les papiers peints, js/app-papiers.js */
  MURS = MURS.concat(PAPIERS.map(function (m) { return m.nom; }));
  function mur(n) {
    var m = PAPIERS[n - 5], r = document.querySelectorAll('#slDecor .sl-raie'), Y = window.yamPapiers; choisi.mur = n; [].forEach.call(document.querySelectorAll('#slDecor .ppMur'), function (e) { e.remove(); });
    ['--sl-mur', '--sl-raie'].forEach(function (v) { if (m) page.style.setProperty(v, m.fond); else page.style.removeProperty(v); });
    if (m && !m.uni) {   /* motif dessiné dans le décor fixe ; mur de gauche : u négatif, le motif continue dans l'angle */
      var fo = function (u, h) { return pu(u, h, 0); }, ct = function (u, h) { return pu(0, h, -u); }, vu = function (x, y) { return x > -70 && x < 463 && y > -170 && y < 420; };
      [[fo, 0, 620, 'sPa'], [ct, -420, 0, 'sPb']].forEach(function (c, k) {
        var clip = '<clipPath id="' + c[3] + '"><path d="' + ch([c[0](c[1], 640), c[0](c[2], 640), c[0](c[2], 0), c[0](c[1], 0)]) + '"/></clipPath>';
        r[k].insertAdjacentHTML('afterend', '<g class="ppMur"><defs>' + (k ? '' : Y.defs(m, 'sPp')) + clip + '</defs><g clip-path="url(#' + c[3] + ')">' + Y.dessine(m, c[0], [c[1], c[2], 66, 640], vu, 'sPp') + '</g></g>');
      });
    }
    page.setAttribute('data-mur', n); teintes();
  }
  function teintes() {   /* bouton rouleau de peinture, en mode Modifier, pièce entière */
    var b = edition && !zone; if (!b) peint = false; $('sPeindre').hidden = !b; $('sTeintes').hidden = !peint;
    if (!peint) return; if (!$('sTeintes').firstChild) $('sTeintes').innerHTML = MURS.map(function (m, i) { return '<button type="button" class="sTeinte" data-mur="' + (i + 1) + '" aria-label="' + m + '">' + (PAPIERS[i - 4] ? window.yamPapiers.pastille(PAPIERS[i - 4]) : '') + '</button>'; }).join('');
    window.yamPalette($('sTeintes'), page, choisi.mur, MURS.map(function (m, i) { return PAPIERS[i - 4]; }));
  }
  /* pastilles des modèles (mode Modifier), les mêmes au salon et à la cuisine : une colonne à droite, sous le crayon, qui défile de haut en bas ; prévue pour beaucoup de modèles. L : adresses des images ; on : modèle choisi */
  window.yamPastilles = function (el, page, nom, L, on) {   /* tapis rond toujours en tête : même ordre dans les deux pièces, alors que le n° 1 est le tapis d'origine de chacune */
    if (!nom) { el.innerHTML = ''; el.dataset.q = ''; el.classList.remove('long'); return; }
    var A = window.yamArticles, vus = L.map(function (u, i) { return !A || i + 1 === on || A.libre(u) ? 1 : 0; }).join('');   /* gratuits et achetés seulement */
    if (el.dataset.q !== nom || el._vus !== vus) {
      el.dataset.q = nom; el.innerHTML = L.map(function (u, i) { return '<button type="button" class="sMod" data-q="' + nom + '" data-n="' + (i + 1) + '" aria-label="Modèle ' + (i + 1) + '"' + (/\/tapis-rond\./.test(u) ? ' style="order:-1"' : '') + '><img alt="" src="' + u + '"></button>'; }).join('');
      el._vus = vus; [].forEach.call(el.children, function (b, i) { if (vus[i] === '0') b.style.display = 'none'; }); el.scrollTop = 0; colonne(el, page);
    }
    montreChoisi(el, on);
  };
  /* couleurs et papiers peints : la même colonne, au-dessus du bouton rouleau ; à appeler une fois la palette visible */
  window.yamPalette = function (el, page, on, murs) {   /* murs : le papier peint de chaque pastille, ou rien = couleur gratuite */
    var A = window.yamArticles; if (A) [].forEach.call(el.children, function (b, i) { b.style.display = !murs[i] || i + 1 === on || A.eu('mur-' + murs[i].id) ? '' : 'none'; });
    colonne(el, page); montreChoisi(el, on); };
  function colonne(el, page) {   /* sous le crayon, à droite */
    var c = [].filter.call(page.querySelectorAll('.cui-crayon'), function (e) { return e.offsetWidth; })[0] || [].filter.call(document.querySelectorAll('.cui-crayon'), function (e) { return e.offsetWidth; })[0], y = el.scrollTop;
    el.style.top = (c ? c.getBoundingClientRect().bottom - page.getBoundingClientRect().top + 8 : 120) + 'px'; fleches(el); el.scrollTop = y;
    if (!el._defile) { el._defile = true; el.addEventListener('scroll', function () { bouts(el); }, { passive: true }); el.addEventListener('touchmove', function (e) { e.stopPropagation(); }, { passive: true }); }   /* la page bloque le défilement */
  }
  function montreChoisi(el, on) {
    [].forEach.call(el.children, function (b, i) { b.classList.toggle('on', i + 1 === on); });
    var b = el.children[on - 1]; if (b && (b.offsetTop < el.scrollTop || b.offsetTop + b.offsetHeight > el.scrollTop + el.clientHeight)) el.scrollTop = b.offsetTop - (el.clientHeight - b.offsetHeight) / 2; bouts(el);
  }
  /* liste plus longue que l'écran : une flèche en haut et une en bas disent qu'elle défile ; un appui avance d'une page, pâle = au bout */
  function fleches(el) {
    if (!el._fl) el._fl = [-1, 1].map(function (s) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.de = el.id; b.className = 'sFl ' + (s < 0 ? 'haut' : 'bas'); b.setAttribute('aria-label', s < 0 ? 'Modèles précédents' : 'Modèles suivants');
      b.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (s < 0 ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6') + '"/></svg>';
      ['pointerdown', 'pointerup', 'click'].forEach(function (t) { b.addEventListener(t, function (e) { e.stopPropagation(); if (t === 'click') defileMods(el, s); }); });   /* 70 : une pastille et son écart */
      el.insertAdjacentElement('afterend', b); return b;
    });
    el.classList.remove('long'); var haut = parseFloat(el.style.top); if (el.scrollHeight <= el.clientHeight + 4) return;
    el.classList.add('long'); el._fl[0].style.top = haut + 'px'; el.style.top = haut + 36 + 'px';
  }
  function defileMods(el, s) {   /* défilement doux ; s'il ne part pas (téléphone occupé), on y va d'un coup */
    var h = [].filter.call(el.children, function (b) { return b.offsetHeight; })[0].offsetHeight + 8, pas = Math.max(h, Math.floor((el.clientHeight - 34) / h) * h), de = el._but == null ? el.scrollTop : el._but, but = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, de + s * pas)), avant = el.scrollTop;
    el._but = but; clearTimeout(el._min); el.scrollTo({ top: but, behavior: 'smooth' });
    el._min = setTimeout(function () { el._but = null; if (Math.abs(el.scrollTop - avant) < 2) el.scrollTop = but; bouts(el); }, 450);
  }
  function bouts(el) { if (!el._fl) return; el._fl[0].classList.toggle('fin', el.scrollTop < 6); el._fl[1].classList.toggle('fin', el.scrollTop + el.clientHeight > el.scrollHeight - 6); }
  function choix() {   /* pendant la vue d'un meuble à modèles */
    var q = edition && VUE[zone];
    window.yamPastilles($('sMods'), page, q || '', q ? MODELES[q].map(function (m) { return IMG + m.i + '.webp'; }) : [], choisi[q]);
  }

  /* ---------- la patate : elle marche dans la pièce, se tourne, s'assoit au canapé et se relève ----------
     M = où elle est vraiment : X, Z au sol, h hauteur, cap (0 = face à nous), s (0 debout, 1 assise), mar / pas / sq = marche, phase des pas, écrasement (lus par js/app-patate3d.js).
     yam.assis = ce qu'on lui demande ; but = où elle va. File Q : marcher, tourner, asseoir, lever. */
  var CENTRE = [0, 508, 0], SIEGE = sol(153, 75 + 14 * KS), DEVANT = sol(152, 128), CAPS = -0.42, H1 = 39.5 * KS, K0 = taille(508);
  /* deux sièges : p = où elle est posée, d = d'où elle saute, cap, h = hauteur. veut = siège demandé, siege = celui où elle est (SIEGE, DEVANT, CAPS, H1 sont les siens) */
  var ASSISES = { canape: { p: SIEGE, d: DEVANT, cap: CAPS, h: H1 }, pouf: { p: [126, 583], d: [104, 539], cap: CAPS, h: 14 } }, siege = 'canape', veut = 'canape', poufN = 0;
  function sieger(n) { var a = ASSISES[n]; siege = n; SIEGE = a.p; DEVANT = a.d; CAPS = a.cap; H1 = a.h; }
  /* poufs (outils-patate/decoupe-poufs-salon.py) : place de l'image, puis X, Z et hauteur de la patate assise ; 1 = tabouret : plateau mince et vide dessous, donc corps SUR le plateau (sur un pouf plein il descend devant) et pas d'ombre de pieds */
  var POUFS = [null, [299.55, 473.05, 105.89, 98.81, 126, 583, 14], [299.55, 474.71, 105.52, 99.18, 126, 583, 14], [299.55, 474.54, 105.52, 96.94, 126, 583, 14], [299.18, 474.14, 106.26, 97.32, 126, 583, 12], [303.61, 472.26, 97.43, 96.4, 126, 583, 14], [304.01, 475.06, 97.37, 96.0, 126, 583, 19.9], [303.77, 494.05, 95.9, 77.67, 126, 583, 24.9, 1], [300.3, 434.2, 108, 137.8, 126, 583, 20.2], [300.3, 433.8, 108, 138.2, 126, 583, 20.2]];   /* 8 et 9 : fauteuils. X et Z sont LES MÊMES pour tous (126, 583) : on change de siège même pendant une animation sans la décaler ; seule la hauteur varie */
  MODELES.pouf = POUFS.slice(1).map(function (o, k) { return { i: 'pouf' + (k + 1), b: o.slice(0, 4) }; });
  function contactPouf() {   /* même ombre de contact qu'au canapé, amenée à sa place sur le pouf */
    var c = ASSISES.canape, a = ASSISES.pouf, q = pr(c.p[0], c.h, c.p[1]), p = pr(a.p[0], a.h, a.p[1]);
    return '<g id="slContactP" opacity="0" style="mix-blend-mode:multiply"><g fill="#8a6260" filter="url(#slFlouC)" transform="translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ') scale(' + (taille(a.p[1]) / (0.53 * KO * ech(c.p[1]))).toFixed(3) + ') translate(' + -q[0].toFixed(1) + ' ' + -q[1].toFixed(1) + ')">' + $('slContact').innerHTML.replace(POUFS[poufN][7] ? /<filter[^]*<\/filter>|<ellipse[^>]*>(<\/ellipse>)?/g : /<filter[^]*<\/filter>/, '') + '</g></g>';
  }
  function pouf(n) {   /* pose le pouf n à droite de la pièce, 0 = aucun */
    if (POUFS[n] && poufN === n && $('cPouf')) return;
    var o = POUFS[n], c = $('cPouf'); poufN = o ? n : 0; if (c) c.remove(); if (!o) { if (veut === 'pouf') { veut = 'canape'; if (yam.assis) { yam.assis = false; but = CENTRE; Q = []; placer(true); sieger('canape'); boutons(); } } return; }
    var a = ASSISES.pouf; a.p = [o[4], o[5]]; a.h = o[6]; if (siege === 'pouf') sieger('pouf');
    $('slNuit').insertAdjacentHTML('beforebegin', couche('cPouf', 270, 415, 165, 175, '<ellipse cx="' + (o[0] + o[2] / 2 + 3) + '" cy="' + (o[1] + o[3] - 24) + '" rx="' + o[2] / 2 + '" ry="27" fill="#5b2c1e" opacity=".3" filter="url(#sFlou)"/><g id="gPouf">' + image('pouf' + n, o) + '</g>' + contactPouf()));
    if (edition) $('slContactP').style.display = 'none';
    if (siege === 'pouf' && M.s === 1) { M.X = SIEGE[0]; M.Z = SIEGE[1]; M.h = H1; } dessiner();
  }
  /* balades : place, cap, puis ce qu'elle y fait (jamais deux fois de suite la même chose) : aquarium, télé, jouets de gauche, de droite */
  var COINS = [[70, 665, 2.3, ['salut', 'salut', 'joie', 'expr_surprise']], [-46, 622, -2.1, ['expr_surprise', 'joie', 'expr_rire']], [-50, 508, -1, ['jOurs', 'jBallon', 'jAnneaux', 'expr_rire', 'salut']], [55, 505, 0.9, ['jCubes', 'jTrain', 'expr_rire', 'salut']]];
  var CENTRES = ['tour', 'salut', 'joie', 'expr_malicieux', 'bravo'];   /* et au milieu, de face (applaudir : de face seulement, ses mains paraissent énormes de côté) */
  var M = { X: 0, Z: 508, h: 0, cap: 0, s: 0, mar: 0, pas: 0, sq: 1, roule: 0 }, Q = [], but = CENTRE, vue3 = null, net3 = 1, der = 0, raf = 0, balade = 0, chauffe = 0, dernier = '';
  function doux(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function calme() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches); }
  function ecart(a, b) { var d = (b - a) % (2 * Math.PI); return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d; }
  function dessiner() {
    var p = pr(M.X, M.h + 2 * (1 - M.s), M.Z), k = taille(M.Z), A = Math.max(0, 5 * M.s - 4), T = p[1] - 1 + 10 * M.s + 4 * A - (194 - 18 * M.s) * k, g = pr(M.X, 2, M.Z), o = $('slOmbre'), f = Math.max(0, 1 - M.h / 34) * (1 - M.s);
    yam.p = p; yam.k = k; slot.style.transform = 'translate(' + p[0].toFixed(2) + 'px,' + T.toFixed(2) + 'px) scale(' + k.toFixed(4) + ')';
    o.setAttribute('transform', 'translate(' + g[0].toFixed(2) + ' ' + g[1].toFixed(2) + ') scale(' + (k / K0).toFixed(3) + ') translate(-196.5 -606.600)'); o.setAttribute('opacity', f.toFixed(2));
    var B = siege === 'canape' ? A : 0, cp = $('cPouf'); $('slAssise').setAttribute('opacity', B.toFixed(2)); $('slContact').setAttribute('opacity', B.toFixed(2));
    if (B) { var z = taille(M.Z) / (0.53 * KO * ech(M.Z)), tz = 'translate(' + (p[0] * (1 - z)).toFixed(2) + ' ' + (p[1] * (1 - z)).toFixed(2) + ') scale(' + z.toFixed(3) + ')'; ['slAssise', 'slContact'].forEach(function (id) { var e = $(id); if (e._t == null) e._t = e.getAttribute('transform') || ''; e.setAttribute('transform', tz + ' ' + e._t); }); }   /* ombres du canapé, dessinées pour l'ancienne taille */
    if (cp) { $('slContactP').setAttribute('opacity', (A - B).toFixed(2)); cp.style.zIndex = M.s < 0.45 && M.Z > 591 ? 3 : ''; }   /* le pouf passe devant elle quand elle est derrière */
    if (vue3) { vue3.cap = M.cap; vue3.mar = M.mar; vue3.pas = M.pas; vue3.sq = M.sq; vue3.roule = M.roule; vue3.bouge = !!Q.length && !Q[0].calme; }
  }
  function tourner(cap, dt, max) { var d = ecart(M.cap, cap), r = d * (1 - Math.exp(-dt * 8)), m = max * dt; r = Math.max(-m, Math.min(m, r)); if (Math.abs(r) < 0.25 * dt) r = Math.max(-0.25 * dt, Math.min(0.25 * dt, d)); M.cap += r; M.pas += Math.abs(r) * 2.6; return Math.abs(r) / dt; }
  function pas(w, dt) { M.mar += (w - M.mar) * (1 - Math.exp(-dt * 10)); }
  function marcher(X, Z, V) {   /* elle se tourne vers où elle va, puis avance ; un pas = 24 (longueur de ses jambes), donc les pieds ne glissent pas */
    var v = 0; return function (dt) {
      var x = X - M.X, z = M.Z - Z, d = Math.hypot(x, z); if (d < 0.8) { M.X = X; M.Z = Z; return true; }
      var c = Math.atan2(x, z), t = tourner(c, dt, 7.5), g = Math.min(V * Math.max(0, Math.cos(ecart(M.cap, c))), d * 8 + 12); v += Math.max(-420 * dt, Math.min(300 * dt, g - v)); var n = Math.min(d, v * dt);
      M.X += x / d * n; M.Z -= z / d * n; M.pas += n * Math.PI / 24 * 0.53 * KO * ech(M.Z) / taille(M.Z); pas(Math.min(1, v / 60 + t / 7), dt);
    };
  }
  function face(cap) { return function (dt) { var t = tourner(cap, dt, 6.5); pas(Math.min(0.6, t / 5), dt); if (Math.abs(ecart(M.cap, cap)) < 0.002 && M.mar < 0.06) { M.cap = cap; M.mar = 0; return true; } }; }
  function saute(assis) {   /* petit saut pour monter sur le canapé (à reculons) ou en descendre : s'écrase, saute, se pose */
    var c0 = null, t = 0, parti = false, pose = false, A, B, f = function (dt) {
      if (!A) { A = assis ? DEVANT : SIEGE; B = assis ? SIEGE : DEVANT; }   /* lu au départ du saut : elle a pu changer de siège */
      t += dt; pas(0, dt); var u = Math.max(0, Math.min(1, (t - 0.15) / 0.42)), e = doux(u), w = assis ? e : 1 - e, q = Math.max(0, t - 0.57);
      if (u > 0 && !parti) { parti = true; window.yamP3d.assise(assis); if (!assis) secousse(); }
      M.roule *= 0.8; M.X = A[0] + (B[0] - A[0]) * e; M.Z = A[1] + (B[1] - A[1]) * e; M.s = w; M.h = H1 * w + 20 * Math.sin(Math.PI * u); if (c0 === null) c0 = M.cap; M.cap = c0 + (CAPS - c0) * doux(t / 0.3);
      M.sq = t < 0.15 ? 1 - 0.09 * doux(t / 0.15) : u < 1 ? 0.91 + 0.09 * doux(u * 4) + 0.04 * Math.sin(Math.PI * u) : 1 - 0.1 * Math.sin(q * 15) * Math.exp(-q * 9);
      if (u === 1 && !pose) { pose = true; if (assis) secousse(); }
      if (t > 1) { M.sq = 1; M.roule = 0; return true; }
    }; f.saut = true; return f;
  }
  function attendre() { return !window.yamP3d.pret || window.yamP3d.pret(true); }   /* un geste en cours se termine (vite) avant qu'elle parte */
  var tourneLe = 0;   /* au plus une fois par minute, sinon trop de rotations (demande utilisateur) */
  function regarder(d) {   /* assise : elle se tourne un peu vers nous pendant qu'elle nous regarde, puis revient dans l'axe du canapé */
    if (Q.length || !yam.assis || autre || zone === 'gTele' || Date.now() - tourneLe < 60000) return; tourneLe = Date.now(); var t = 0, va, vient, f = function (dt) { t += dt; if (t < 0.2) return; if (!va) va = dandiner(-0.18); if (t < d + 0.6) { va(dt); return; } if (!vient) vient = dandiner(CAPS); return vient(dt); }; f.calme = true; Q.push(f); lancer();
  }
  /* assise, se tourner = se dandiner : deux appuis, une fesse puis l'autre ; elle ne pivote que lorsqu'elle est allégée, penche du côté de l'appui et se tasse en se reposant (d'un bloc : « un piquet cloué au sol ») */
  function dandiner(cap) {
    var t = 0, c0 = M.cap, r0 = M.roule, h0 = M.h - H1, q0 = M.sq - 1, sens = ecart(c0, cap) < 0 ? -1 : 1; return function (dt) {
      t += dt; var g = 1 - doux(t / 0.12), n = Math.min(1, Math.floor(t / 0.42)), p = Math.min(1, t / 0.42 - n), b = Math.sin(Math.PI * p), k = n ? 0.7 : 1, z = Math.max(0, t - 0.84);
      M.cap = c0 + ecart(c0, cap) * (n + doux((p - 0.12) / 0.7)) / 2; M.roule = r0 * g + sens * (n ? -1 : 1) * 0.085 * k * b; M.h = H1 + h0 * g + 2.2 * k * b;
      M.sq = 1 + q0 * g + 0.02 * k * b - (n && p < 0.3 ? 0.03 * Math.sin(Math.PI * p / 0.3) : 0) - 0.04 * Math.sin(z * 16) * Math.exp(-z * 9);
      if (t > 1.3) { M.cap = cap; M.roule = 0; M.h = H1; M.sq = 1; return true; }
    };
  }
  function droite() { var f = null; return function (dt) { if (!f) f = dandiner(CAPS); return f(dt); }; }
  function surElle() { var t = 0, c0 = M.cap; return function (dt) { t += dt; M.cap = c0 + 2 * Math.PI * doux(t / 1.3); M.pas += dt * 9; pas(t < 1.1 ? 0.6 : 0, dt); if (t > 1.4) { M.cap = c0; M.mar = 0; return true; } }; }   /* un tour sur elle-même */
  function faire(L) {   /* une chose de la liste, différente de la précédente */
    var l = L.filter(function (n) { return n !== dernier && (!GESTES[n] || visible(n)); }), n = l[Math.floor(Math.random() * l.length)], P = window.yamP3d; if (!P.geste) return; dernier = n;
    if (n === 'tour') { if (P.pret()) { Q.push(surElle()); lancer(); } }
    else if (GESTES[n]) { montrer(n); setTimeout(function () { if (actif && !Q.length) P.geste(Math.random() < 0.5 ? 'expr_rire' : 'expr_surprise'); }, 350); }
    else P.geste(n);
  }
  function montrer(id) {   /* le jouet qu'elle regarde : contour blanc qui apparaît puis s'efface ; il ne bouge jamais tout seul (demande utilisateur : « ça fait peur ») */
    var i = $(id).querySelector('image:not(.sHalo image)'), b = ['x', 'y', 'width', 'height'].map(function (k) { return +i.getAttribute(k); }), g;
    i.insertAdjacentHTML('beforebegin', '<g class="sVu" opacity="0">' + image('contour-' + id.slice(1).toLowerCase(), [b[0] - 3.2, b[1] - 3.2, b[2] + 6.4, b[3] + 6.4]) + '</g>'); g = i.previousElementSibling;
    g.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 3200, easing: 'ease-in-out' }).onfinish = partir(g);
  }
  function secousse() { var g = $(siege === 'pouf' && $('gPouf') ? 'gPouf' : 'gCanape').querySelector('image:not(.sHalo image)'); if (g && g.animate) g.animate([{ transform: 'none' }, { transform: 'scale(1.012,.972)' }, { transform: 'scale(.996,1.01)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); }   /* le canapé s'enfonce un peu */
  function image3(now) {
    raf = 0; if (!actif || !Q.length) return; var dt = Math.min(0.05, Math.max(0.001, (now - (der || now - 16)) / 1000)); der = now;
    if (Q[0](dt)) Q.shift(); dessiner();
    if (Q.length) raf = requestAnimationFrame(image3); else { der = 0; M.pas = 0; poser(); bulleAvec(); flaner(); if (COINS.indexOf(but) >= 0 && !yam.assis && !zone && !edition) setTimeout(function () { if (actif && !zone && !Q.length && COINS.indexOf(but) >= 0) faire(but[3]); }, 600); }
  }
  function lancer() { der = 0; clearTimeout(balade); if (!raf) raf = requestAnimationFrame(image3); }
  function vider() { Q = Q[0] && Q[0].saut ? [Q[0]] : []; }   /* un saut commencé va toujours au bout */
  function placer(vite) {   /* vite : tout de suite, sans marcher (arrivée dans la pièce, sans 3D, « réduire les animations ») */
    var a = yam.assis, c = but, haut3 = Q[0] && Q[0].saut ? Q[0].fin : M.s > 0.5;
    if (vite || !trois || !p3() || calme()) {
      Q = []; if (a) sieger(veut); M.X = a ? SIEGE[0] : c[0]; M.Z = a ? SIEGE[1] : c[1]; M.h = a ? H1 : 0; M.s = a ? 1 : 0; M.cap = a ? CAPS : c[2]; M.mar = 0; M.sq = 1; M.roule = 0; M.pas = 0;
      if (p3()) window.yamP3d.assise(a, true);
    } else {
      var V = zone === 'gTele' ? 150 : zone || a ? 112 : haut3 ? 95 : 64;
      vider(); if (!Q.length) Q.push(attendre);
      var S = ASSISES[veut], change = a && haut3 && siege !== veut, tour = function (z0, z1, x) { if (poufN && (z0 > 565) !== (z1 > 565) && x > 20) Q.push(marcher(36, 560, V)); };   /* elle contourne le pouf */
      if (change) { saut(false); haut3 = false; }
      if (a && !haut3) { tour(change ? DEVANT[1] : M.Z, S.d[1], Math.max(change ? DEVANT[0] : M.X, S.d[0])); Q.push(marcher(S.d[0], S.d[1], V), face(S.cap), function () { sieger(veut); return true; }); saut(true); }
      if (a && haut3 && (Math.abs(ecart(M.cap, CAPS)) > 0.01 || M.roule)) Q.push(droite());   /* interrompue pendant un regard vers nous : elle se remet dans l'axe du canapé (sinon bloquée de travers, console en main) */
      if (!a) { if (haut3) saut(false); if (siege === 'pouf') tour(haut3 ? DEVANT[1] : M.Z, c[1], haut3 ? DEVANT[0] : M.X); Q.push(marcher(c[0], c[1], V), face(c[2])); }
    }
    poser(); dessiner(); if (Q.length) lancer(); else flaner();
  }
  function saut(assis) { var f = saute(assis); f.fin = assis; Q.push(f); }
  function flaner() {   /* debout et tranquille : de temps en temps, un petit tour dans la pièce, puis retour au milieu */
    clearTimeout(balade); if (!actif || !trois || yam.assis || calme()) return;
    function partir1() {
      if (!actif || yam.assis || Q.length) return;
      if (zone || edition || document.hidden) return flaner();
      if (window.yamP3d.pret && !window.yamP3d.pret()) { balade = setTimeout(partir1, 700); return; }   /* elle finit son geste d'abord */
      if (but === CENTRE && Math.random() < 0.4) { faire(CENTRES); if (!Q.length) flaner(); return; }
      var L = COINS.filter(function (c) { return c !== yam.der; }); if (but === CENTRE && veutJouer() && yam.der !== COINS[1]) yam.der = but = COINS[1]; else if (but === CENTRE) yam.der = but = L[Math.floor(Math.random() * L.length)]; else but = CENTRE;
      placer();
    }
    balade = setTimeout(partir1, but === CENTRE ? 9000 + Math.random() * 8000 : 4000 + Math.random() * 2500);
  }
  function arrivee() { var a = yam.assis, S = ASSISES[veut], c = a ? S.p : but; return { p: pr(c[0], a ? S.h : 2, c[1]), k: taille(c[1]) }; }   /* où elle sera : la vue s'y place tout de suite, elle y entre en marchant */
  function poser(net) {   /* ce que la patate 3D doit savoir (js/app-patate3d.js, salon) ; casque et console une fois assise */
    if (net) net3 = net; if (!p3() || !window.yamP3d.salon) return; var j = (zone === 'gTele' || !!autre) && siege === 'canape' && M.s === 1 && !Q.length;
    vue3 = { cap: M.cap, penche: 0.1, jeux: j, net: net3, mains: null, mar: M.mar, pas: M.pas, sq: M.sq, roule: M.roule, bouge: !!Q.length && !Q[0].calme, signe: regarder }; window.yamP3d.salon(vue3);
  }

  /* ---------- vues ---------- */
  function boite(id) {
    if (id === 'gEcran') id = 'gTele';
    if (JOUETS[id]) { var a = (edition ? CEDE[VUE[id]].filter(visible).concat(choisi[VUE[id]] > 1 ? GROUPE[VUE[id]] : []) : jouetsLa(id)).map(boite), x = 1e9, y = 1e9, X = -1e9, Y = -1e9; a.forEach(function (r) { x = Math.min(x, r[0]); y = Math.min(y, r[1]); X = Math.max(X, r[0] + r[2]); Y = Math.max(Y, r[1] + r[3]); }); return [x, y, X - x, Y - y]; }
    var o = scene.getBoundingClientRect(), k = o.width / 393, r = $(id).getBoundingClientRect(); return [(r.left - o.left) / k, (r.top - o.top) / k, r.width / k, r.height / k];
  }
  function loupe(b, x, y, k, dy) {   /* bouton dézoomer au coin de l'objet, comme au four : jamais sous l'en-tête, qui reste affiché */
    var sx = $('sX'); sx.hidden = !(edition && (zone === 'sLampe' || zone === 'gPouf')); sx.style.left = x + (b[0] + b[2]) * k + 6 + 'px'; sx.style.top = dy + y + b[1] * k + 'px';
    var l = $('sLoupe'), t = document.querySelector('#cuiSalon .cui-haut') || page.querySelector('.mzl-top'), h = t ? t.getBoundingClientRect().bottom - page.getBoundingClientRect().top + 8 : 100;
    l.style.left = Math.max(14, Math.min(page.clientWidth - 62, x + b[0] * k - 30)).toFixed(0) + 'px'; l.style.top = Math.max(h, Math.min(page.clientHeight - 170, dy + y + b[1] * k - 30)).toFixed(0) + 'px';
  }
  function poserVue(x, y, k) { scene.style.left = '0px'; scene.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + k.toFixed(3) + ')'; }
  function zoom(id, vite) {
    zone = id || ''; net3 = 1; page.classList.toggle('zoome', !!id); page.classList.toggle('jeux', id === 'gTele');
    if (id === 'gTele') { if (yam.avant == null) yam.avant = yam.assis; yam.assis = trois; veut = 'canape'; }
    else { if (yam.avant != null) yam.assis = yam.avant; yam.avant = null; }
    direJeu(id === 'gTele');
    if (autre) { if (id !== 'gTele') { yam.assis = trois; veut = 'canape'; but = CENTRE; } }   /* l'autre joue avec elle : elle reste au canapé */
    else if ((id === 'gCanape' || id === 'gPouf') && !edition) { yam.assis = trois; veut = id === 'gPouf' ? 'pouf' : 'canape'; }
    if (id === 'gPatate' && !autre) { but = yam.assis || M.s ? CENTRE : [M.X, M.Z, 0]; yam.assis = false; } else if (yam.assis || !id && but !== CENTRE && COINS.indexOf(but) < 0) but = CENTRE;   /* on la touche : elle s'arrête où elle est et se tourne vers nous */
    placer(vite); boutons(); ranger(); cadrer(); contour();
    if (id === 'gTele') { var n = window.yamCuisine && window.yamCuisine.pieces ? window.yamCuisine.pieces() : null; page.querySelector('.jx-p').hidden = n == null; page.querySelector('.jx-p span').textContent = n == null ? '' : n; }
  }
  function cadrer() {
    if (!zone) { $('sX').hidden = true; poserVue(base.x, 0, base.k); return; }
    var id = zone, haut = parseFloat(getComputedStyle(page).paddingTop) || 54, D = haut - 54, W = page.clientWidth, HT = page.clientHeight, dy = vue.getBoundingClientRect().top - page.getBoundingClientRect().top, a = arrivee(), b;
    b = id === 'gTele' ? [a.p[0] - 95 * a.k, a.p[1] - 161 * a.k, 190 * a.k, 197 * a.k] : id === 'gPatate' ? [a.p[0] - 73 * a.k, a.p[1] - 208 * a.k, 146 * a.k, 220 * a.k] : boite(id);
    if (id === 'gCanape') { b[1] -= 30; b[3] += 30; }
    if (id === 'gPouf' && !edition) { b[1] -= 62; b[3] += 72; }   /* place pour sa tête */
    if (JOUETS[id] && !edition) {   /* jouets : même intensité des deux côtés, posés en bas de l'écran, sans dépasser le bord gauche de la pièce */
      var kj = 1.394 * Math.max(1, base.k / 0.861); var xj = Math.min(base.x / base.k * kj, W / 2 - (b[0] + b[2] / 2) * kj), yj = HT - 56 - dy - (b[1] + b[3]) * kj; poserVue(xj, yj, kj); loupe(b, xj, yj, kj, dy); return;
    }
    var z0 = D + (id === 'gTele' ? 92 : 116), z1 = id === 'gTele' ? D + 316 : HT - 60, dr = edition ? 84 : 0, k = Math.min((W - dr - 28) / b[2], (z1 - z0) / b[3], { gAqua: 3.4, gPatate: 1.7, gEcran: 2.2 }[id] || 2.7);
    if (k > 1.6 && /gTele|gCanape|gPouf|gPatate/.test(id)) poser(2);   /* patate en gros plan : image deux fois plus fine */
    var xz = (W - dr) / 2 - (b[0] + b[2] / 2) * k, yz = (z0 + z1) / 2 - dy - (b[1] + b[3] / 2) * k; poserVue(xz, yz, k); loupe(b, xz, yz, k, dy);
  }
  function jeux() { joue = tourJeu() || joue; try { localStorage.setItem('yam_salon_joue', joue); } catch (e) {} zoom('gTele'); }
  function modifier(on) {   /* crayon du haut, comme dans la cuisine : la patate s'efface, un contour blanc clignote autour du canapé et de la télé ; « Valider » pour finir */
    edition = !!on; page.classList.toggle('edite', edition); $('slAssise').style.display = $('slContact').style.display = edition ? 'none' : ''; if ($('slContactP')) $('slContactP').style.display = edition ? 'none' : ''; if (window.yamCuisine && window.yamCuisine.crayon) window.yamCuisine.crayon(edition);
    if (edition && VUE[zone]) { boutons(); contour(); } else if (zone) zoom(''); else { boutons(); contour(); }
  }
  function finJeux() { yam.avant = null; yam.assis = trois; zoom(''); }   /* le retour montre toute la pièce, elle reste assise au canapé (demande utilisateur) */
  function boutons() { choix(); teintes(); $('sLever').hidden = edition || !!autre || !yam.assis || !!(zone && zone !== 'gCanape' && zone !== 'gPouf'); $('sJouer').hidden = edition || !!zone && zone !== 'gEcran' && zone !== 'gCanape'; }
  /* plante : 4 états (0 en forme, 3 soif) ; soif = feuilles tombantes et bulle « goutte » ; de près, bouton « Arroser », ou « Demain » quand c'est fait */
  function feuilles(n) { [].forEach.call($('sFeuil').children, function (e, i) { e.classList.toggle('la', 3 - i === n); }); }
  function veutJouer() { var t = tourJeu(); return !!t && joue !== t && !autre; }   /* elle a envie de jouer : 3 fois par jour (10 h, 14 h, 18 h), 2 heures ou jusqu'à l'ouverture des jeux */
  function tourJeu() { var m = window.yamCuisine && window.yamCuisine.moment ? window.yamCuisine.moment() : null; return m && [10, 14, 18].indexOf(m.h - m.h % 2) >= 0 ? m.jour + '-' + (m.h - m.h % 2) : ''; }
  function plante() {   /* et poissons : mêmes signes */
    var s = pret('gPlante'), b = $('sSoin'), aq = zone === 'gAqua', p = pret(zone), m = window.yamCuisine && window.yamCuisine.moment ? window.yamCuisine.moment() : null; if (!arrose) feuilles(s ? 3 : 0);
    $('sSoif').style.display = s && !zone && !edition && !arrose ? '' : 'none'; $('sFaim').style.display = pret('gAqua') && !zone && !edition ? '' : 'none'; $('sEnvie').style.display = veutJouer() && !zone && !edition ? '' : 'none';
    b.hidden = !(zone === 'gPlante' && !arrose || aq && !repas); b.disabled = !p; b.classList.toggle('aq', aq);
    b.lastChild.textContent = p ? (aq ? 'Nourrir' : 'Arroser') : m && m.h < 8 ? 'À 8 h' : aq && m && m.h < 15 ? 'À 15 h' : 'Demain';   /* sinon : quand revenir */
  }
  function doigt(oui) {   /* un doigt tape sur l'eau : « touche ici » */
    var d = page.querySelector('.sDoigt'); if (d) d.remove(); if (!oui) return; var b = $('gAqua').getBoundingClientRect(), r = page.getBoundingClientRect();
    d = document.createElement('div'); d.className = 'sDoigt'; d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11.500V4.300a1.750 1.750 0 0 1 3.500 0V10l5.200 1.100a2.400 2.400 0 0 1 1.900 2.700l-.8 4.700a3 3 0 0 1-3 2.500h-4.200a3.500 3.500 0 0 1-2.800-1.400L5 15a1.600 1.600 0 0 1 2.400-2.100L9 14.300z" fill="#fff" stroke="#7a4636" stroke-width="1.500" stroke-linejoin="round"/></svg>'; d.style.left = (b.left - r.left + b.width * 0.42) + 'px'; d.style.top = (b.top - r.top + b.height * 0.27) + 'px'; page.appendChild(d);
  }
  function aura(e, n, b) { (typeof e === 'string' ? $(e) : e).insertAdjacentHTML('beforebegin', '<g class="sHalo sAura">' + image('aura-' + n, [b[0] - 10, b[1] - 10, b[2] + 20, b[3] + 20]) + '</g>'); }   /* trait et lueur blancs (outils-patate/auras.py) */
  function bord(q) {   /* contour blanc d'un objet qu'on peut changer ; objet mural : couché dans le plan du mur, comme lui */
    if (q === 'lampe' && sansLampe || q === 'pouf' && sansPouf) return; var m = MODELES[q][choisi[q] - 1], g = $(GROUPE[q]), f = 6.4;
    function met(avant, t) { avant.insertAdjacentHTML('beforebegin', '<g class="sHalo">' + t + '</g>'); }
    if (CEDE[q] && choisi[q] === 1) return CEDE[q].forEach(function (id) { var i = $(id).querySelector('image:not(.sHalo image)'), b = ['x', 'y', 'width', 'height'].map(function (k) { return +i.getAttribute(k); }); met(i, image('contour-' + id.slice(1).toLowerCase(), [b[0] - 3.2, b[1] - 3.2, b[2] + 6.4, b[3] + 6.4])); });
    var c = m.c || (q === 'aqua' ? 'contour-modif-' : 'contour-') + m.i.split('/').pop(); if (m.w) return met(g.firstChild, '<g transform="' + auMur(m, -m.w / 2, HM + m.h / 2, 2.5) + '">' + murale(m, c, f) + '</g>');
    var b = m.b; f = m.m ? 2 * m.m : f; met(/^g(Eta|Tapis|Photos)$/.test(g.id) ? g.firstChild : g.querySelector('image'), image(c, [b[0] - f, b[1] - f, b[2] + 2 * f, b[3] + 2 * f]));
  }
  function contour() {   /* fin contour blanc = « touche ici » : l'écran, et l'aquarium ou la plante quand c'est le moment */
    [].forEach.call(page.querySelectorAll('.sHalo'), function (e) { e.remove(); }); plante(); bulleAvec();
    if (edition) {   /* mode Modifier : contour des meubles qu'on peut changer (images contour-*, marge doublée : bord d'ombre, outils-patate/bord-contours.py) */
if (!zone) Object.keys(GROUPE).forEach(bord);
      return;
    }
    if (zone === 'gEcran') { var e = '<polygon points="' + MODELES.tele[choisi.tele - 1].ecr + '" stroke-width="'; $('gTele').insertAdjacentHTML('beforeend', '<g class="sHalo" fill="none" stroke="#fff" stroke-linejoin="round">' + e + '5" opacity=".45"/>' + e + '2"/></g>'); return; }
    if (!repas && !arrose) Object.keys(CONTOURS).forEach(function (z) { if ((!zone || zone === z) && pret(z)) aura(CONTOURS[z][2], CONTOURS[z][0].slice(8), CONTOURS[z][1]); });
    if (!zone && veutJouer()) { var t = MODELES.tele[choisi.tele - 1], b2 = t.b; aura($('gTele').querySelector('image'), t.i, [b2[0] - 3.2, b2[1] - 3.2, b2[2] + 6.4, b2[3] + 6.4]); }
  }

  /* ---------- toucher ---------- */
  function touche(id, x, y, m) { var b = $(id).getBoundingClientRect(); return x > b.left - m && x < b.right + m && y > b.top - m && y < b.bottom + m; }
  function cible(x, y) {
    var r = scene.getBoundingClientRect(), k = r.width / 393, X = (x - r.left) / k, Y = (y - r.top) / k, a = yam, n = null, s = 1e9;
    if ((!a.assis || autre) && Math.abs(X - a.p[0]) < 69 * a.k && Y > a.p[1] - 203 * a.k && Y < a.p[1] + 7 * a.k) return 'gPatate';
    ['gAqua', 'gTele', 'gPhotos', 'gPlante', 'sSoif', 'sFaim', 'sEnvie', 'gCanape'].concat(poufN ? 'gPouf' : [], jouetsLa('zJouetsG'), jouetsLa('zJouetsD')).forEach(function (id) { var b = $(id).getBoundingClientRect(); if (touche(id, x, y, 4) && b.width * b.height < s) { s = b.width * b.height; n = id; } });
    return n === 'sSoif' ? 'gPlante' : n === 'sFaim' ? 'gAqua' : n === 'gTele' || n === 'sEnvie' ? 'gEcran' : JOUETS.zJouetsG.indexOf(n) >= 0 ? 'zJouetsG' : JOUETS.zJouetsD.indexOf(n) >= 0 ? 'zJouetsD' : n;
  }
  function aChanger(x, y) {   /* mode Modifier : l'objet touché, le plus petit d'abord (le tapis passe donc après tout ce qui est posé dessus) */
    var n = '', s = 1e9; Object.keys(VUE).forEach(function (z) {
      var q = VUE[z]; if (z === 'sLampe' && sansLampe || z === 'gPouf' && sansPouf) return;
      (CEDE[q] ? (choisi[q] > 1 ? [GROUPE[q]] : CEDE[q]) : [z === 'gEcran' ? 'gTele' : z]).forEach(function (id) { var b = $(id).getBoundingClientRect(), a = b.width * b.height; if (a < s && touche(id, x, y, z === 'sLampe' ? 8 : 4)) { s = a; n = z; } });
    }); return n;
  }
  function clic(e) { toucher(e); if (actif) direAssise(); }   /* assise changée au toucher : la même pour les deux */
  function toucher(e) {
    if (!actif) return; var t = e.target, x = e.clientX, y = e.clientY, m, c; if (!t.closest) return;
    if ((m = t.closest('.sMod'))) { if (choisi[m.dataset.q] !== +m.dataset.n) { modele(m.dataset.q, +m.dataset.n); ecrire(m.dataset.q, m.dataset.n); choix(); contour(); } return; }
    if (t.closest('#sPeindre')) { peint = !peint; return teintes(); }
    if ((m = t.closest('.sTeinte'))) { if (choisi.mur !== +m.dataset.mur) { mur(+m.dataset.mur); ecrire('mur', m.dataset.mur); } return; } if (t.closest('#sTeintes')) return;
    if (t.closest('.jx-b')) { if (window.showToast) window.showToast('Bientôt disponible 🚧', 'soon', 1800); return; }
    if (t.closest('.cui-crayon')) return modifier(!edition);
    if (t.closest('#sRetour')) return finJeux();
    if (t.closest('#sLoupe')) return zoom('');
    if (t.closest('#sX')) { if (zone === 'gPouf') { siegeOte(true); ecrire('pouf', 'r' + choisi.pouf); } else lampe(true); return zoom(''); }
    if (t.closest('#sJouer')) return jeux();
    if (t.closest('#sSoin')) { if (zone === 'gAqua') { if (!repas && pret(zone)) nourrir(); } else if (!arrose && pret('gPlante')) arroser(); return; }
    if (t.closest('#sLever')) { yam.assis = false; but = CENTRE; if (zone) zoom(''); else { placer(); boutons(); } return; }
    if (t.closest('.mzl-top') || t.closest('.cui-haut') || t.closest('.jx-l') || Math.hypot(x - bx, y - by) > 12) return;
    if (edition) {
      if (!zone && sansLampe && touche('sPlus', x, y, 6)) { lampe(false); return contour(); }
      if (!zone && sansPouf && siegeEu() && touche('sPlusP', x, y, 6)) { choisi.pouf = siegeEu(); siegeOte(false); ecrire('pouf', choisi.pouf); return zoom('gPouf'); }   /* ouvre ses modèles */
      c = aChanger(x, y); if (c === zone) c = ''; if (zone || c) zoom(c); return;   /* déjà rapproché : un autre objet touché prend la place, le même ou le vide ramène à la pièce */
    }
    if (!zone) { if ((c = cible(x, y)) === 'gPatate' && autre) { aDire = true; bulleAvec(); } else if (c) zoom(c); return; }
    if (zone === 'gTele') return finJeux();
    if (zone === 'gEcran' && touche('gTele', x, y, 4)) return jeux();
    /* en vue : seuls les jouets, et l'aquarium ou la plante si c'est le moment, agissent ; TOUT le reste ramène à la pièce */
    if (JOUETS[zone] && (c = jouetsLa(zone).filter(function (id) { return touche(id, x, y, 4); })[0])) return jouet(c);
    if (zone === 'gAqua' && (repas || pret(zone)) && touche(zone, x, y, 14)) return repas ? donner(x, y) : nourrir();
    if (zone === 'gPlante' && arrose) return;
    if (zone === 'gPlante' && pret(zone) && touche(zone, x, y, 14)) return arroser();
    zoom('');
  }

  /* ---------- actions ---------- */
  function partir(n) { return function () { n.remove(); }; }
  function coeurs(id) {
    var b = $(id).getBoundingClientRect(), r = page.getBoundingClientRect(), i, d;
    for (i = 0; i < 5; i++) {
      d = document.createElement('div'); d.className = 'sCoeur'; d.innerHTML = '<svg width="30" height="28" viewBox="0 0 30 28"><path d="M15 26C-4 14 1 1 9 2q4.500.5 6 5 1.500-4.500 6-5c8-1 13 12-6 24z" fill="#ee5a63" stroke="#fff" stroke-width="2.500"/></svg>';
      d.style.left = (b.left - r.left + b.width * (0.15 + i * 0.16)) + 'px'; d.style.top = (b.top - r.top + b.height * 0.3) + 'px'; page.appendChild(d);
      d.animate([{ transform: 'translateY(20px) scale(.4)', opacity: 0 }, { transform: 'translateY(-20px) scale(1)', opacity: 1, offset: 0.35 }, { transform: 'translateY(-90px) scale(1)', opacity: 0 }], { duration: 1500, delay: i * 110, easing: 'ease-out' }).onfinish = partir(d);
    }
  }
  function points() { $('sPts').hidden = !repas; $('sPts').innerHTML = [1, 2, 3].map(function (i) { return '<i' + (repas > i ? ' class="on"' : '') + '></i>'; }).join(''); }
  function ranger() { repas = 0; points(); doigt(false); var p = $('sPot'); if (p) p.remove(); }
  function nourrir() {   /* la boîte arrive ; ensuite chaque toucher dans l'eau donne à manger, trois fois */
    repas = 1; contour(); points(); doigt(true);
    $('sEau').insertAdjacentHTML('beforeend', '<g id="sPot"><g transform="translate(40 -11) rotate(150)"><rect x="-7" y="-9" width="14" height="18" rx="2.500" fill="#ee6a63"/><rect x="-7.500" y="-11" width="15" height="4.500" rx="1.800" fill="#fff6ec"/><g transform="rotate(180)"><image href="assets/salon/poisson-clown-q.webp" x="-9.300" y="-7.200" width="18.500" height="13"/><image href="assets/salon/poisson-clown.webp" x="-9.300" y="-7.200" width="18.500" height="13"/></g></g></g>');
    $('sPot').animate([{ transform: 'translateY(-25px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 350, easing: 'ease-out' });
  }
  function donner(X, Y) {
    if (repas > 3) return; doigt(false); var eau = $('sEau'), x = Math.max(10, Math.min(70, new DOMPoint(X, Y).matrixTransform(eau.getScreenCTM().inverse()).x)), i, c, y; repas++; points();
    $('sPot').firstChild.setAttribute('transform', 'translate(' + x.toFixed(1) + ' -11) rotate(150)'); $('sPot').animate([0, -3, 2, -3, 2, 0].map(function (v) { return { transform: 'translateY(' + v + 'px)' }; }), { duration: 420 });
    for (i = 0; i < 7; i++) {
      c = document.createElementNS(NS, 'circle'); y = 14 + Math.random() * 16; c.setAttribute('cx', x - 9 + i * 3); c.setAttribute('cy', y); c.setAttribute('r', 1.1); c.setAttribute('fill', ['#b8622e', '#e2954a', '#d9483f'][i % 3]); eau.appendChild(c);
      c.animate([{ transform: 'translateY(' + -y + 'px)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: 'translateY(0)', opacity: 1, offset: 0.75 }, { transform: 'translateY(2px)', opacity: 0 }], { duration: 1500 + i * 70, fill: 'both' }).onfinish = partir(c);
    }
    [].forEach.call(eau.querySelectorAll('.sp'), function (f, n) {   /* les poissons viennent manger, puis reprennent leur nage là où elle commence */
      var av = f.getAnimations().filter(function (a) { return a.id === 'mange'; })[0], t0 = getComputedStyle(f).transform, m = new DOMMatrix(t0 === 'none' ? '' : t0), p = f.parentNode.transform.baseVal.consolidate().matrix, dx = x - p.e + (n - 1) * 11, dy = 21 + n * 4 - p.f, s1 = dx < m.e ? -1 : 1, s2 = dx > 0 ? -1 : 1; if (av) av.cancel();
      function T(a, b, s) { return 'translate(' + a.toFixed(1) + 'px,' + b.toFixed(1) + 'px) scaleX(' + s + ')'; }
      var a = f.animate([{ transform: T(m.e, m.f, s1) }, { transform: T(dx, dy, s1), offset: 0.3 }, { transform: T(dx, dy + 1.5, s1), offset: 0.5 }, { transform: T(dx, dy, s1), offset: 0.68 }, { transform: T(dx, dy, s2), offset: 0.7 }, { transform: T(0, 0, s2) }], { duration: 2600, easing: 'ease-in-out' }); a.id = 'mange';
      a.onfinish = function () { f.getAnimations().forEach(function (o) { if (o !== a) o.currentTime = 0; }); };
    });
    if (repas > 3) { fini('poissons'); gagner('poissons', 1700, 'gAqua'); setTimeout(function () { if (zone !== 'gAqua') return; coeurs('gAqua'); ranger(); contour(); }, 1700); }
  }
  function arroser() {
    arrose = true; contour(); var A = $('sArro'), P = $('sFeuil'), b = P.getBBox(), h = 'translate(-12px,-84px)', i, c;
    A.animate([{ transform: 'none' }, { transform: h, offset: 0.22 }, { transform: h + ' rotate(-38deg)', offset: 0.34 }, { transform: h + ' rotate(-38deg)', offset: 0.75 }, { transform: h, offset: 0.84 }, { transform: 'none' }], { duration: 2800, easing: 'ease-in-out' });
    P.animate([{ transform: 'none' }, { transform: 'scale(1.05,.95)', offset: 0.45 }, { transform: 'scale(.96,1.1)', offset: 0.8 }, { transform: 'none' }], { duration: 3000 });
    for (i = 0; i < 14; i++) {
      c = document.createElementNS(NS, 'ellipse'); c.setAttribute('cx', b.x + b.width * (0.44 + 0.24 * ((i * 5) % 7) / 6)); c.setAttribute('cy', b.y + 12); c.setAttribute('rx', 1.5); c.setAttribute('ry', 2.6); c.setAttribute('fill', '#5fbfe0'); c.style.opacity = 0; P.parentNode.appendChild(c);
      c.animate([{ transform: 'translateY(-14px)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'translateY(' + b.height * 0.75 + 'px)', opacity: 0 }], { duration: 650, delay: 950 + i * 80, easing: 'ease-in' }).onfinish = partir(c);
    }
    [[2, 1150], [1, 1650], [0, 2150]].forEach(function (a) { setTimeout(feuilles, a[1], a[0]); });   /* les feuilles se redressent */
    fini('plante'); gagner('plante', 2900, 'gPlante'); setTimeout(function () { arrose = false; contour(); if (zone === 'gPlante') coeurs('gPlante'); }, 2900);
  }
  var GESTES = { jBallon: [1300, 'none', 'translateY(-46px)', 'none', 'translateY(-24px)', 'none', 'translateY(-9px)', 'none'], jTrain: [1600, 'none', 'translate(-24px,13px)', 'translate(-24px,13px)', 'none'], jOurs: [1100, 'none', 'rotate(-11deg)', 'rotate(10deg)', 'rotate(-7deg)', 'rotate(5deg)', 'none'],
    jAnneaux: [750, 'none', 'scale(1.1,.86)', 'translateY(-16px) scale(.95,1.07)', 'scale(1.06,.93)', 'none'], jCubes: [750, 'none', 'scale(1.08,.88)', 'translateY(-14px) rotate(5deg)', 'scale(1.05,.94)', 'none'] };
  function jouet(id) {
    var g = $(id), G = GESTES[id]; if (g.getAnimations().length) return;
    (id === 'jTrain' ? [g, $('ojTrain')] : [g]).forEach(function (e) { e.animate(G.slice(1).map(function (t) { return { transform: t, easing: 'ease-in-out' }; }), { duration: G[0] }); });   /* le train roule avec son ombre ; les autres sautent, l'ombre reste au sol */
  }

  /* ---------- entrée, sortie (js/app-maison-labo.js) ---------- */
  function monter(pg) {
    page = pg; scene = $('mzlScene'); vue = $('mzlView'); slot = $('mzlSlotS');
    scene.insertAdjacentHTML('afterbegin', decor()); ['sSoif', 'sFaim', 'sEnvie'].forEach(function (i) { $('cBulles').appendChild($(i)); });   /* bulles au-dessus de l'obscurité */ slot.insertAdjacentHTML('afterend', svg('slDevant', 4, ['jCubes', 'jOurs', 'jAnneaux', 'jTrain', 'jBallon'].map(ombre).join('') + DESSINS.jouets + '<g id="gGauche"></g><g id="gDroite"></g>'));
    var eta = document.createElementNS(NS, 'g'), gp = $('gPlante'), pl = [].filter.call(gp.children, function (e) { return e.tagName === 'path' && /^#/.test(e.getAttribute('fill') || ''); }); eta.id = 'gEta'; gp.insertBefore(eta, pl[0]); pl.forEach(function (e) { eta.appendChild(e); });   /* étagère d'origine, dessinée : regroupée pour pouvoir la changer */
    scene.insertAdjacentHTML('beforeend', '<div id="sAvec" class="cui-bulle" hidden></div>');
    page.classList.add('sans-pouf'); ['gEta', 'gTapis', 'gPhotos'].forEach(origine);
    page.insertAdjacentHTML('beforeend', jeuxHtml() + boutonsHtml());
    page.addEventListener('pointerdown', function (e) { bx = e.clientX; by = e.clientY; });
    page.addEventListener('click', clic);
    page.querySelector('.jx-l').addEventListener('touchmove', function (e) { e.stopPropagation(); }, { passive: true });   /* la page bloque le défilement : la liste des jeux, elle, défile */
    document.addEventListener('visibilitychange', function () { if (!actif) return; if (document.hidden) direJeu(false); else { if (zone === 'gTele') direJeu(true); lire(); } });   /* appli quittée : la patate est libérée */
  }
  function entrer(avec3d, deCuisine) {   /* deCuisine : elle arrive par la droite ; avec3d : la vraie patate 3D est dans la scène (sinon pas encore chargée : pièce sans elle) */
    actif = true; trois = !!avec3d; appliquer(garde()); yam.assis = false; yam.avant = null; arrose = false; modifier(false); but = CENTRE; M.s = 0; slot.style.left = slot.style.top = '0px'; slot.style.transformOrigin = '50% 0'; $('slOmbre').innerHTML = ombre('yam'); scene.classList.remove('anime'); zoom('', true); clearTimeout(chauffe); if (trois) chauffe = setTimeout(function () { if (actif && p3() && !yam.assis && !Q.length && M.s === 0) { window.yamP3d.assise(true, true); window.yamP3d.assise(false, true); } }, 900);   /* formes de la pose assise calculées d'avance (0,25 s la première fois), sinon l'image se bloquait quand elle s'assoit */
    scene.getBoundingClientRect(); scene.classList.add('anime');
    autre = ''; arrive = true; suivre(true); ecouter();
    if (deCuisine && !yam.assis && trois && p3() && !calme()) { M.X = 205; M.Z = CENTRE[1]; M.cap = -Math.PI / 2; Q = [marcher(CENTRE[0], CENTRE[1], 105), face(CENTRE[2])]; dessiner(); lancer(); }
    lire(); clearInterval(tick); tick = setInterval(function () { if (!document.hidden) { lire(); if (!repas) contour(); } }, 60000);
  }
  function sortir() {
    if (!actif) return; modifier(false); actif = false; direJeu(false); clearTimeout(finT); autre = ''; $('sAvec').hidden = true; Q = []; vue3 = null; cancelAnimationFrame(raf); raf = 0; clearTimeout(balade); clearTimeout(chauffe); clearInterval(tick); zone = ''; page.classList.remove('zoome', 'jeux'); ranger();
    if (p3()) { if (window.yamP3d.salon) window.yamP3d.salon(null); window.yamP3d.assise(false, true); }
  }
  function ajuster(k, x) { base = { k: k, x: x }; if (!actif) return; scene.classList.remove('anime'); cadrer(); scene.getBoundingClientRect(); scene.classList.add('anime'); }   /* taille de l'écran changée */
  var pretes = null;
  function dejaChoisis() { var V = garde(); return Object.keys(MODELES).map(function (q) { var m = MODELES[q][(V[q] || '') - 1]; return m && (V[q] > 1 || q === 'pouf') ? ' ' + IMG + m.i + '.webp' : ''; }).join(''); }   /* objets du couple */
  function precharger() {   /* 25 déc : images du décor prêtes avant d'entrer (les objets arrivaient un par un) ; gardées en mémoire */
    if (pretes) return pretes.fin; var L = (Object.keys(DESSINS).map(function (k) { return DESSINS[k]; }).join('') + ' assets/salon/lumiere.webp' + dejaChoisis()).match(/assets\/salon\/[\w./-]+?\.webp/g);
    pretes = L.filter(function (u, i) { return L.indexOf(u) === i; }).map(function (u) { var i = new Image(); i.src = u; if (i.decode) i.ok = i.decode().catch(function () {}); return i; });
    return pretes.fin = Promise.all(pretes.map(function (i) { return i.ok; }));   /* attendu par l'écran de chargement de la maison */
  }
  window.yamSalon = { precharger: precharger, monter: monter, entrer: entrer, sortir: sortir, ajuster: ajuster, pouf: pouf, aSoigner: aSoigner, lireSoins: lireSoins };
})();
