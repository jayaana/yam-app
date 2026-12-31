/* ============================================================
   app-objets.js — catalogue des objets de la boutique posés dans la maison (salon : js/app-salon.js, cuisine : js/app-cuisine-piece.js).
   Ajoutés À LA SUITE des modèles d'origine : le NUMÉRO d'un modèle est ce qui est enregistré pour le couple (patate_meubles). Ne jamais changer l'ordre ni retirer une ligne, ajouter seulement à la fin.
   Images : assets/salon (de biais) et assets/objets (de face). Contours du mode Modifier : outils-patate/contours-boutique.py, à relancer après tout ajout.
   ============================================================ */
(function () {
  'use strict';
  var O = '../objets/';
  function bas(cx, y, l, r) { return [cx - l / 2, y - l / r, l, l / r]; }   /* posé au sol : milieu, bas, largeur, proportion */
  function rgb(t) { return t.map(function (x) { return +x.toFixed(2); }); }

  /* objets muraux, dans les deux pièces : une seule image de face ; [nom, image, largeur, hauteur] */
  var MURAUX = [['Collines', 'tableau-collines', 108, 84.4], ['Lac', 'tableau-lac', 108, 84.7], ['Champs', 'tableau-champs', 108, 84.4], ['Miroir', 'miroir-bois', 80, 80.3], ['Fleur', 'miroir-fleur', 88, 88], ['Bleue', 'horloge-bleue', 74, 74], ['Sauge', 'horloge-sauge', 74, 74], ['Carrée', 'horloge-carree', 70, 69.7],
    ['Octogone', 'cui-horloge-campagne', 74, 74.7], ['Blanche', 'cui-horloge-blanche', 74, 74], ['Chat', 'cui-horloge-chat', 76, 78.5], ['Soleil', 'cui-horloge-soleil', 84, 84], ['Cœur', 'cui-horloge-coeur', 78, 74], ['Marguerites', 'cui-tableau-fleurs', 76, 94.1], ['Mer', 'cui-tableau-paysage', 78, 93.9], ['Patate', 'cui-tableau-patate', 78, 93.9], ['Oiseaux', 'cui-tableau-coeurs', 77, 93.7], ['Gâteau', 'cui-tableau-gateau', 80, 80], ['Citron', 'cui-affiche', 84, 84]];
  /* lampes, dans les deux pièces : [image, largeur en cuisine, proportion, point d'accroche dans l'image (0 à 1)] ; le fil s'arrête à leur sommet */
  var LAMPES = [['cage', 96, 517 / 481, 0.5], ['boules', 62, 210 / 481, 0.4952], ['contemporain-nue', 88, 336 / 281, 0.4985], ['globes', 84, 287 / 478, 0.5017], ['corolle-nue', 92, 298 / 261, 0.5007], ['opale-nue', 66, 215 / 267, 0.4986], ['dome-nue', 92, 303 / 248, 0.499]];
  function lampes(axe, haut, k) { return LAMPES.map(function (l) { return { i: O + 'cui-lampe-' + l[0], b: rgb([axe - l[1] * l[3] * k, haut, l[1] * k, l[1] / l[2] * k]) }; }); }
  /* posés au sol, dans les deux pièces : [image, largeur / hauteur] */
  var SOL = { robot: [O + 'cui-robot-aspirateur', 241 / 165], sapin: [O + 'cui-sapin', 543 / 891], cadeaux: [O + 'cui-cadeaux', 190 / 232] };
  function sol(n, cx, y, l) { return { i: SOL[n][0], b: rgb(bas(cx, y, l, SOL[n][1])) }; }

  /* ---------- salon : i image, b place ; ecr, mat : écran peint ; eau : repère des poissons ---------- */
  var SALON = {
    canape: [{ i: 'canape5', b: [106.07, 293.56, 177.79, 157.44] }, { i: 'canape6', b: [104.57, 292.06, 181, 158.73] }, { i: 'canape7', b: [98.79, 295.7, 185.07, 155.3] }, { i: 'canape8', b: [97.93, 300.85, 193.64, 145.22] }, { i: 'canape9', b: [97.07, 300.42, 193, 145.86] }],
    tele: [{ i: 'tele3', b: [-17.93, 251.16, 113.3, 221.54], ecr: '21.77,318.94 23.29,313.12 24.81,310.34 26.32,308.31 28.09,306.29 29.61,304.52 31.13,303.26 32.65,301.74 34.42,299.72 35.93,298.20 37.45,296.43 39.22,294.66 40.74,293.14 42.26,292.13 43.77,290.11 45.55,288.08 47.06,286.82 48.58,285.30 50.35,283.53 51.87,282.01 53.39,280.50 54.90,279.23 56.67,277.71 58.19,276.20 59.71,276.45 61.48,293.14 61.48,309.83 59.71,328.55 58.19,331.58 56.67,332.85 54.90,334.62 53.39,336.39 51.87,338.41 50.35,340.43 48.58,342.46 47.06,344.48 45.55,346.00 43.77,347.77 42.26,349.03 40.74,350.30 39.22,352.07 37.45,353.58 35.93,355.10 34.42,357.12 32.65,358.64 31.13,360.41 29.61,361.68 28.09,362.69 26.32,364.71 24.81,365.72 23.29,366.23 21.77,349.54', mat: '0.5366 -0.5471 0.0000 1.3594 21.7724 312.5552' }, { i: 'tele4', b: [-20.29, 247.86, 113.3, 224.84], ecr: '9.17,314.58 11.44,313.83 13.70,310.80 15.97,308.79 18.24,306.02 20.50,303.50 22.77,301.49 25.03,299.73 27.30,296.71 29.57,295.19 31.83,292.68 34.10,289.91 36.36,287.64 38.63,285.88 40.90,282.61 43.16,280.34 45.43,278.07 47.69,275.56 49.96,274.05 52.23,271.53 54.49,268.76 56.76,267.00 59.02,264.73 61.29,262.97 63.56,260.20 66.07,259.19 66.07,303.75 63.56,326.92 61.29,329.44 59.02,331.70 56.76,333.97 54.49,336.49 52.23,338.75 49.96,340.77 47.69,343.54 45.43,346.05 43.16,348.57 40.90,350.84 38.63,353.10 36.36,355.62 34.10,357.89 31.83,360.40 29.57,362.67 27.30,365.19 25.03,367.45 22.77,369.97 20.50,372.24 18.24,374.76 15.97,377.27 13.70,379.54 11.44,381.81 9.17,315.08', mat: '0.7689 -0.7937 0.0000 1.6130 9.1722 315.8810' }, { i: 'tele5', b: [-19.87, 248.37, 113.3, 224.33], ecr: '9.65,317.51 11.93,314.48 14.20,311.96 16.47,310.19 18.74,307.42 21.01,304.89 23.28,302.12 25.55,299.85 27.82,297.58 30.09,294.80 32.36,292.78 34.64,290.76 36.91,287.99 39.18,286.47 41.45,283.95 43.72,280.67 45.99,279.41 48.26,276.88 50.53,274.61 52.80,272.09 55.08,269.82 57.35,267.30 59.62,265.02 61.89,262.75 64.16,259.98 66.43,258.97 66.43,287.99 64.16,326.85 61.89,328.87 59.62,331.14 57.35,333.66 55.08,336.18 52.80,338.71 50.53,341.23 48.26,343.25 45.99,346.03 43.72,348.30 41.45,350.57 39.18,353.09 36.91,355.61 34.64,357.89 32.36,360.41 30.09,362.93 27.82,364.95 25.55,367.73 23.28,370.50 21.01,372.52 18.74,375.04 16.47,377.32 14.20,379.84 11.93,382.36 9.65,370.50', mat: '0.7672 -0.7864 0.0000 1.5995 9.6545 316.2967' }],
    lampe: lampes(196, 10, 0.71),
    aqua: [{ i: 'aquarium2', b: [295.13, 265.32, 117.37, 177.0], eau: '1.084 0.208 0.000 0.895 304.941 300.796' }, { i: 'aquarium3', b: [299.76, 265.41, 112.74, 177.0], eau: '1.132 0.207 0.000 0.884 305.774 302.236' }, { i: 'aquarium4', b: [296.75, 265.64, 115.75, 177.0], eau: '1.089 0.207 0.000 0.870 305.022 302.465' }, { i: 'aquarium5', b: [294.63, 265.71, 117.87, 177.0], eau: '1.139 0.212 0.000 0.858 302.534 301.482' }],
    etagere: [{ i: 'etagere1', b: [297.99, 209.42, 114.14, 47.44] }, { i: 'etagere2', b: [297.99, 209.42, 113.9, 47.91] }, { i: 'etagere3', b: [297.99, 209.42, 114.14, 48.38] }, { i: 'etagere4', b: [297.99, 209.42, 113.9, 47.67] }],
    tapis: [{ i: 'tapis-tresse-origine', b: [31.95, 524.45, 321.54, 186.15] }, { i: 'tapis-tresse', b: [31.99, 524.49, 321.54, 186.15] }, { i: 'tapis1', b: [19.59, 518.44, 345, 200.77] }, { i: 'tapis2', b: [18.07, 516.77, 347.31, 204.62] }, { i: 'tapis3', b: [18.18, 516.9, 347.31, 204.62] }, { i: 'tapis4', b: [18.18, 516.9, 347.31, 204.62] }, { i: 'tapis5', b: [4.91, 499.69, 365.38, 247.69] }, { i: 'tapis6', b: [18.52, 523.88, 350.38, 187.69] }],
    cadre: MURAUX.map(function (m) { return { i: O + m[1], w: m[2], h: m[3] }; }),
    droite: [sol('robot', 345, 664, 84), sol('cadeaux', 350, 664, 60)],   /* à la place des cubes */
    gauche: [sol('sapin', 45, 690, 140)]   /* à la place de l'ours, des anneaux et du ballon */
  };

  /* ---------- cuisine : [image, x, y, largeur, hauteur, ombre] ; ombre absente = celle de l'objet d'origine ---------- */
  function copie(i, b, dx, dy, f) { return '<image href="assets/cuisine-da/' + i + '.webp" x="' + (b[0] + dx) + '" y="' + (b[1] + dy) + '" width="' + b[2] + '" height="' + b[3] + '" preserveAspectRatio="none" filter="url(#' + f + ')"/>'; }
  function bande(x, y, l, h, o) { return '<path d="M' + x.toFixed(1) + ' ' + y + 'h' + l.toFixed(1) + 'v' + h + 'h' + -l.toFixed(1) + 'z" fill="#5b2c1e" opacity="' + o + '" filter="url(#kFlou)"/>'; }
  function tache(b, k) { return '<ellipse cx="' + (b[0] + b[2] / 2).toFixed(1) + '" cy="' + (b[1] + b[3] - 4).toFixed(1) + '" rx="' + (b[2] * k).toFixed(1) + '" ry="11" fill="#5b2c1e" opacity=".22" filter="url(#kFlou)"/>'; }
  function piece(i, b, om) { b = rgb(b); return [i].concat(b, om(i, b)); }
  function etageres(x, k) {   /* même place que celle d'origine, à gauche (x 46, k 0,8) ou à droite (x 334, k 0,88) */
    return [[116.02, 37.58], [116.02, 37.58], [115.78, 37.34], [116.02, 36.87]].map(function (t, n) { return piece(O + 'etagere' + (n + 1) + '-face', [x - t[0] * k / 2, 239.5, t[0] * k, t[1] * k], function (i, b) { return bande(b[0] + 4, 247.7, b[2], 12.9, 0.2); }); });
  }
  function dessus(x, k, L) {   /* tasses et bocaux posés sur une étagère de la boutique */
    k /= 0.88; return L.map(function (o) { var l = o[1] * k, h = o[2] * k; return piece(O + o[0], [x - l / 2, 239.5 + 8.5 * k - h, l, h], function (i, b) { return bande(b[0] + 2, 244.5, b[2], 4.5, 0.3); }); });
  }
  var TASSES = ['cui-tasses', 74.6, 38.6], BOCAUX = ['cui-bocaux', 96, 42.5];
  /* poufs de la cuisine : largeur, hauteur, x, y (mêmes calculs que poserPouf, js/app-cuisine-piece.js) ; 0 = origine */
  var POUFS = [[128.6, 122.61, -29.64, 528.58]].concat([[296, 283], [294, 282], [296, 283], [300, 287], [282, 288], [284, 288], [284, 224], [328, 325], [328, 324]].map(function (o) { return [o[0] * 0.4345, o[1] * 0.4345, 34.66 - o[0] * 0.21725, 651.2 - o[1] * 0.4345]; }));
  var CUISINE = {
    lampe: lampes(196.5, 104.87, 1).map(function (l) { return [l.i].concat(l.b); }),
    fenetre: [['campagne', 252 / 242], ['moderne', 250 / 238], ['contemporain', 224 / 252]].map(function (f) { var h = 123.82, l = h * f[1]; return [O + 'cui-fenetre-' + f[0] + '-jour'].concat(rgb([58.24 - l / 2, 81.33, l, h])); }),
    cadre: MURAUX.map(function (m) { return piece(O + m[1], [333 - m[2] * 0.42, 124 - m[3] * 0.42, m[2] * 0.84, m[3] * 0.84], function (i, b) { return copie(i, b, 2.5, 5, 'kOmM'); }); })
      .concat([piece(O + 'cui-plante-suspendue', [307, 78, 53, 53 * 239 / 127], function (i, b) { return copie(i, b, 2, 4, 'kOmP'); })]),
    tasses: etageres(46, 0.8),
    bocaux: etageres(334, 0.88).concat([piece(O + 'cui-aromates', [280, 209, 104, 104 * 170 / 313], function (i, b) { return copie(i, b, 2, 4, 'kOmP'); }), piece(O + 'cui-casseroles', [288, 204, 92, 65.3], function (i, b) { return copie(i, b, 2, 4, 'kOmP'); })]),
    desG: dessus(46, 0.8, [TASSES, BOCAUX]), desD: dessus(334, 0.88, [BOCAUX, TASSES]),
    vase: [['farine', 27.4, 45], ['miel', 27.5, 38], ['ustensiles', 26.3, 50], ['mixeur', 32.2, 55], ['corbeille', 50, 36.4], ['pommes', 47.4, 45], ['planche', 54, 12.6], ['tasses', 59, 30.6], ['bocaux', 62, 27.3]].map(function (o) { return piece(O + 'cui-' + o[0], [119 - o[1] / 2, 310 - o[2], o[1], o[2]], function (i, b) { return bande(b[0] + 2, 306.5, b[2], 5, 0.28); }); }),
    plan: [['campagne', 160, 588 / 429], ['contemporain', 176, 579 / 318], ['four', 172, 582 / 360]].map(function (p) { return piece(O + 'cui-plan-' + p[0], bas(63.6, 401, p[1], p[2]), function (i, b) { return tache(b, 0.46); }); }),
    tapis: [['tapis-rond', 116.32, 521.68, 160.38, 101.54], ['tapis-tresse', 97.95, 524.6, 197.31, 87.31], ['tapis1', 93.58, 525.85, 206.15, 92.31], ['tapis2', 93.44, 524.58, 206.15, 95.38], ['tapis3', 93.45, 524.68, 206.15, 95], ['tapis4', 93.45, 524.68, 206.15, 95], ['tapis5', 114.2, 520.86, 164.62, 103.46], ['tapis6', 87.38, 530.89, 218.46, 81.54]].map(function (t) { return piece(O + t[0], t.slice(1), function (i, b) { return copie(i, b, 0, 2, 'kOmT'); }); }),
    objet: [['robot', 90], ['sapin', 134], ['cadeaux', 72]].map(function (s) { var o = sol(s[0], 330, s[0] === 'cadeaux' ? 655 : 640, s[1]); return [o.i].concat(o.b, tache(o.b, 0.4)); }).concat(POUFS.map(function (p, n) {   /* 4 à 13 : un second pouf, en face du premier (même taille, même place en miroir) */
        var w = p[0] * 0.88, h = p[1] * 0.88, b = rgb([358.4 + (p[2] - 34.6) * 0.88, 627.64 + (p[3] - 627.64) * 0.88, w, h]); return [n ? O + 'pouf' + n : 'pouf'].concat(b, '<ellipse cx="358.4" cy="631" rx="57" ry="13" fill="#5b2c1e" opacity=".22" filter="url(#kFlou)"/>'); })),
    table: ['cui-table-campagne', 'cui-table-contemporain', 'cui-ilot', 'cui-table-moderne-creme'].map(function (i) { return [O + i]; }),   /* pastille ; places : TABLES, BEBES et POUFS de js/app-cuisine-piece.js */
    bebe: ['bebe1', 'bebe2', 'bebe3'].map(function (i) { return [O + i]; }),
    pouf: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return [O + 'pouf' + n]; }).concat(['robot', 'sapin', 'cadeaux'].map(function (n) { return [SOL[n][0]]; }))   /* 11 à 13 : à la place du pouf */
  };
  /* objets posés à plusieurs tailles : largeur pour laquelle leur contour a été fait */
  var REF = { 'cui-tasses': 74.6, 'cui-bocaux': 96, 'etagere1-face': 102.1, 'etagere2-face': 102.1, 'etagere3-face': 101.89, 'etagere4-face': 102.1, 'cui-robot-aspirateur': 90, 'cui-sapin': 134, 'cui-cadeaux': 72 };
  POUFS.forEach(function (p, n) { REF[n ? 'pouf' + n : 'pouf'] = p[0]; });
  window.yamObjets = { salon: SALON, cuisine: CUISINE, ref: REF };
})();
