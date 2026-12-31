/* ============================================================
   app-cuisine.js — la cuisine de la patate (onglet « Cuisine » du salon, js/app-maison-labo.js)
   Faim, repas, pièces, meubles à emplacements fixes.
   Serveur : fonctions patate_etat / patate_nourrir, tables patate_meubles / patate_besoins (backend-prive/cuisine-*.sql).
   Positions de la scène : celles des maquettes validées (écran 393 x 852).
   ============================================================ */
(function () {
  'use strict';
  var IMG = 'assets/cuisine/';
  /* plats : niveau, prix et gain de faim (mêmes valeurs que patate_nourrir, backend-prive/cuisine-11).
     img : image de assets/cuisine ; sans img, une assiette dessinée en attendant */
  var PLATS = [];
  [ ['bouillie', 'Bouillie', 1, 0, 20, 'repas-base'], ['soupe', 'Soupe', 1, 3, 30, 'soupe-douce'],
    ['puree', 'Purée', 2, 3, 30, 'puree'], ['tartine', 'Tartine', 5, 0, 25, 'tartine'], ['riz', 'Riz au lait', 5, 3, 30, 'riz'],
    ['crepe', 'Crêpe', 8, 3, 30, 'crepe'], ['gratin', 'Gratin', 9, 5, 40, 'gratin'], ['pomme', 'Pomme', 10, 2, 15, 'pomme'],
    ['fraises', 'Fraises', 12, 2, 15, 'fraises'], ['tarte', 'Tarte', 15, 5, 40, 'tarte'], ['curry', 'Curry doux', 18, 5, 40, 'curry'],
    ['banane', 'Banane', 22, 2, 15, 'banane'], ['pizza', 'Pizza', 26, 8, 50, 'pizza'], ['pasteque', 'Pastèque', 30, 2, 15, 'pasteque'],
    ['lasagnes', 'Lasagnes', 35, 8, 50, 'lasagnes'], ['gaufres', 'Gaufres', 40, 8, 50, 'gaufres'], ['mangue', 'Mangue', 45, 2, 15, 'mangue'],
    ['gateau', 'Gâteau', 50, 8, 50, 'gateau']
  ].forEach(function (x) { PLATS.push({ id: x[0], nom: x[1], niv: x[2], prix: x[3], gain: x[4], img: x[5] }); });
  var ENFANT = 5;   /* 23 déc (demande utilisateur) : Bébé aux niveaux 1 à 4, Enfant à partir de ce niveau */
  function niveau() { return (etat && etat.niveau) || 1; }
  function ferme(d) { return d.niv > niveau(); }
  function platDe(id) { return PLATS.filter(function (x) { return x.id === id; })[0]; }
  /* envie (choisie par le serveur, commune au couple) : montrée seulement quand Yam a faim */
  var ENVIE_FAIM = 60, ENVIE_PLUS = 15;
  function envie() { var d = etat && etat.envie && platDe(etat.envie); return d && !ferme(d) && faim() < ENVIE_FAIM ? d : null; }
  /* objets à venir : silhouettes inventées (48 × 36), par ligne de « Mes objets » */
  var FUTURS = {
    Tables: ['M3 9q21-7 42 0v4H3zM11 13h5l-4 21H7zM32 13h5l4 21h-5z', 'M6 10h36q3 3 0 6H6q-3-3 0-6zM22 16h4v11q10 1 12 7H10q2-6 12-7z', 'M2 11h44v4H2zM7 15q8 4 0 19h6q10-15 0-19zM41 15q-8 4 0 19h-6q-10-15 0-19z', 'M24 5c12 0 21 3 21 7s-9 7-21 7S3 16 3 12s9-7 21-7zM13 18l4 1-3 15h-4zM35 18l-4 1 3 15h4zM22 19h4v15h-4z'],
    Meubles: ['M6 16h36v18H6zM4 12h40v4H4zM20 12V6q0-4 5-4t5 4h-3q0-2-2-2t-2 2v6z', 'M9 2h30q3 0 3 3v29H6V5q0-3 3-3zM10 19v2h28v-2z', 'M4 20h40v14H4zM8 20q0-12 16-12t16 12zM22 2h4v6h-4z', 'M3 13h42v5H3zM6 18h16v16H6zM28 18h3v16h-3zM40 18h3v16h-3zM28 27h15v3H28z'],
    Sol: ['M24 4c9 0 15 6 15 14 0 6-3 8-3 8l3 8h-5l-3-6H17l-3 6H9l3-8s-3-2-3-8c0-8 6-14 15-14z', 'M10 16h28l-4 18H14zM24 16C12 14 12 6 13 3c8 1 11 7 11 13 0-6 4-11 12-11-1 8-5 11-12 11z', 'M8 14h32q4 0 4 5v9q0 3-4 3l-2 3h-4l-2-3H16l-2 3h-4l-2-3q-4 0-4-3v-9q0-5 4-5zM14 5q10-6 20 0v9H14z', 'M15 34V12l-5-9 10 4q4-2 8 0l10-4-5 9v22h-5v-8h-8v8z'],
    Tapis: ['M24 6c12 0 22 5 22 12s-10 12-22 12S2 25 2 18 12 6 24 6zM24 11c-9 0-16 3-16 7s7 7 16 7 16-3 16-7-7-7-16-7zM24 15c5 0 9 1 9 3s-4 3-9 3-9-1-9-3 4-3 9-3z',
      'M8 7h32v22H8zM12 11v14h24V11zM24 13l8 5-8 5-8-5zM3 8h3v2H3zM3 13h3v2H3zM3 18h3v2H3zM3 23h3v2H3zM42 8h3v2h-3zM42 13h3v2h-3zM42 18h3v2h-3zM42 23h3v2h-3z',
      'M2 29C2 15 12 7 24 7s22 8 22 22zM8 25h32c-1-9-8-14-16-14S9 16 8 25zM15 25c0-6 4-9 9-9s9 3 9 9z',
      'M24 12c4-9 22-8 21 3-1 9-13 14-21 18C16 29 4 24 3 15 2 4 20 3 24 12zM24 17c-3-6-15-6-15-1 1 5 9 9 15 12 6-3 14-7 15-12 0-5-12-5-15 1z'],
    'Étagères': ['M2 24h44v4H2zM9 28h4v6H9zM35 28h4v6h-4zM8 24q-2-16 6-18 8 2 6 18zM28 24v-9h14v9z', 'M4 4h4v30H4zM40 4h4v30h-4zM8 14h32v3H8zM8 28h32v3H8zM13 14V7h7v7zM27 28v-8h9v8z', 'M2 8h20v4H2zM26 22h20v4H26zM7 8V3h9v5zM32 22q0-9 6-9t6 9z', 'M24 2a16 16 0 1 1-.1 0zM10 18h28v3H10zM17 18v-6h6v6z'],
    'Sur le plan': ['M13 14h20q8 0 8 9t-8 11H15q-8-2-8-11t6-9zM41 18l6-6v5l-6 6zM18 8h12v5H18z', 'M10 8h28v26H10zM15 3h6v5h-6zM27 3h6v5h-6zM38 14h6v4h-6z', 'M16 4h16l-3 14h4v16H15V18h4zM33 8q9 2 3 12l-4-1q6-7-1-7z', 'M6 20h36q-2 14-18 14T6 20zM16 18q-6-8 1-15 7 6 2 15zM26 18q0-10 11-11 1 9-8 11z'],
    Plafond: ['M23 0h2v14h-2zM24 12c10 0 16 8 16 16H8c0-8 6-16 16-16zM20 30h8q-1 5-4 5t-4-5z', 'M23 0h2v10h-2zM6 14h36v3H6zM9 17h6v9H9zM21 17h6v15h-6zM33 17h6v9h-6z', 'M23 0h2v6h-2zM24 6l5 10 11 2-8 8 2 10-10-5-10 5 2-10-8-8 11-2z', 'M14 0h2v16h-2zM32 0h2v10h-2zM15 14a9 9 0 1 1-.1 0zM33 8a7 7 0 1 1-.1 0z'],
    Mur: ['M24 2l19 10v16L24 36 5 28V12zM22 10v11l8 5 2-3-6-4v-9z', 'M5 4h38v28H5zM9 8v20h30V8zM11 26l9-12 6 7 4-4 7 9z', 'M24 3c8-6 20 3 14 13L24 33 10 16C4 6 16-3 24 3z', 'M10 2h28v22L24 34 10 24zM16 9v3h16V9zM16 16v3h16v-3z'],
    'Fenêtre': ['M24 1a17 17 0 1 1-.1 0zM22 4v13H8v3h14v13h4V20h14v-3H26V4zM4 34h40v2H4z', 'M6 34V16Q8 2 24 1q16 1 18 15v18zM11 30h11V6q-10 2-11 11zM26 30h11V17q-1-9-11-11z', 'M2 6h44v24H2zM6 10v16h10V10zM19 10v16h10V10zM32 10v16h10V10z', 'M13 2h22l11 16-11 16H13L2 18zM15 7L8 18l7 11h18l7-11-7-11z']
  };
  /* meubles : image, largeur et hauteur à l'écran ; comme : meuble dont il tient le rôle (table, plan, lampe) ;
     pose : où l'objet ou l'assiette repose (x depuis le centre, côté mur pour un plan ; y depuis le haut ; k taille de l'assiette) */
  var MEUBLES = {
    fenetre: { nom: 'Fenêtre', img: 'fenetre-jour', nuit: 'fenetre-nuit', w: 124, h: 118, fixe: true },
    fenetre2: { nom: 'Moderne', img: 'fenetre-moderne-jour', nuit: 'fenetre-moderne-nuit', w: 118, h: 118, fixe: true },
    horloge: { nom: 'Horloge', img: 'horloge', w: 50, h: 50 },
    affiche: { nom: 'Affiche', img: 'affiche', w: 64, h: 64 },
    tabouret: { nom: 'Tabouret', img: 'tabouret', w: 66, h: 72, assise: 38 },
    robot: { nom: 'Robot', img: 'robot-aspirateur', w: 54, h: 37 },
    miel: { nom: 'Miel', img: 'pot-miel', w: 27, h: 37 },
    mixeur: { nom: 'Mixeur', img: 'mixeur', w: 27, h: 47 },
    etagere: { nom: 'Étagère', img: 'etagere', w: 105, h: 51 },
    'etagere-bocaux': { nom: 'Bocaux', img: 'etagere-bocaux', w: 105, h: 52 },
    aromates: { nom: 'Aromates', img: 'aromates', w: 105, h: 56 },
    casseroles: { nom: 'Casseroles', img: 'porte-casseroles', w: 82, h: 58, dy: 4 },
    'tapis-raye': { nom: 'Rayé', img: 'tapis-raye', w: 254, h: 94 },
    'tapis-damier': { nom: 'Damier', img: 'tapis-damier', w: 237, h: 94 },
    'tapis-berbere': { nom: 'Berbère', img: 'tapis-berbere', w: 254, h: 94 },
    'tapis-tresse': { nom: 'Tressé', img: 'tapis-tresse', w: 243, h: 94 },
    'tapis-citron': { nom: 'Citron', img: 'tapis-citron', w: 256, h: 94 },
    panier: { nom: 'Panier', img: 'panier', w: 62, h: 59 },
    'panier-pommes': { nom: 'Pommes', img: 'panier-pommes', w: 62, h: 59 },
    chaise: { nom: 'Chaise', img: 'chaise-haute-3quarts', w: 68, h: 103 },
    'chaise-bois': { nom: 'Chaise', img: 'chaise-haute-bois', w: 63, h: 103, comme: 'chaise' },
    lampe: { nom: 'Lampe', img: 'lampe', w: 46, h: 84 },
    boules: { nom: 'Boules', img: 'lampe-boules', w: 38, h: 86, dy: 2, comme: 'lampe' },
    'lampe-cage': { nom: 'Cage', img: 'lampe-cage', w: 54, h: 50, dy: -34, comme: 'lampe' },
    'lampe-opale': { nom: 'Opale', img: 'lampe-opale', w: 36, h: 82, dy: -2, comme: 'lampe' },
    'lampe-dome': { nom: 'Dôme', img: 'lampe-dome', w: 50, h: 80, dy: -4, comme: 'lampe' },
    'lampe-corolle': { nom: 'Corolle', img: 'lampe-corolle', w: 50, h: 82, dy: -2, comme: 'lampe' },
    'lampe-globes': { nom: 'Globes', img: 'lampe-globes', w: 44, h: 74, dy: -10, comme: 'lampe' },
    plante: { nom: 'Plante', img: 'plante-suspendue', w: 35, h: 70, dy: 20 },
    table: { nom: 'Table', img: 'table', w: 164, h: 93, pose: { x: -1, y: 15, k: 0.57 } },
    ilot: { nom: 'Îlot', img: 'ilot', w: 215, h: 90, comme: 'table', pose: { x: 0, y: 7, k: 0.64 } },
    plan: { nom: 'Plan', img: 'plan-travail', w: 114, h: 90, pose: { x: 24, y: 13 } },
    four: { nom: 'Four', img: 'plan-four', w: 148, h: 90, comme: 'plan', pose: { x: 29, y: 7 } },
    /* séries « campagne » et « contemporain » (17 déc) */
    'fenetre-campagne': { nom: 'Fenêtre', img: 'fenetre-campagne-jour', nuit: 'fenetre-campagne-nuit', w: 118, h: 121, fixe: true },
    'fenetre-contemporain': { nom: 'Fenêtre', img: 'fenetre-contemporain-jour', nuit: 'fenetre-contemporain-nuit', w: 99, h: 118, fixe: true },
    'table-campagne': { nom: 'Table', img: 'table-campagne', w: 198, h: 95, comme: 'table', pose: { x: 0, y: 19, k: 0.58 } },
    'table-contemporain': { nom: 'Table', img: 'table-contemporain', w: 210, h: 92, comme: 'table', pose: { x: 0, y: 13, k: 0.60 } },
    'plan-campagne': { nom: 'Plan', img: 'plan-campagne', w: 124, h: 90, comme: 'plan', pose: { x: 27, y: 11 } },
    'plan-contemporain': { nom: 'Plan', img: 'plan-contemporain', w: 165, h: 90, comme: 'plan', pose: { x: 45, y: 8 } },
    'etagere-campagne': { nom: 'Étagère', img: 'etagere-campagne', w: 100, h: 57, dy: 5 },
    'etagere-contemporain': { nom: 'Étagère', img: 'etagere-contemporain', w: 100, h: 61, dy: 8 },
    'lampe-contemporain': { nom: 'Lampe', img: 'lampe-contemporain', w: 52, h: 75, dy: -9, comme: 'lampe' },
    'horloge-campagne': { nom: 'Horloge', img: 'horloge-campagne', w: 50, h: 50 },
    'miel-campagne': { nom: 'Miel', img: 'miel-campagne', w: 27, h: 31 },
    /* horloges et tableaux (19 déc) */
    'horloge-blanche': { nom: 'Horloge', img: 'horloge-blanche', w: 54, h: 54 },
    'horloge-chat': { nom: 'Horloge', img: 'horloge-chat', w: 54, h: 56 },
    'horloge-soleil': { nom: 'Horloge', img: 'horloge-soleil', w: 64, h: 64 },
    'horloge-coeur': { nom: 'Horloge', img: 'horloge-coeur', w: 58, h: 55 },
    'tableau-patate': { nom: 'Tableau', img: 'tableau-patate', w: 48, h: 58 },
    'tableau-paysage': { nom: 'Tableau', img: 'tableau-paysage', w: 48, h: 58 },
    'tableau-coeurs': { nom: 'Tableau', img: 'tableau-coeurs', w: 48, h: 59 },
    'tableau-fleurs': { nom: 'Tableau', img: 'tableau-fleurs', w: 48, h: 60 },
    'tableau-gateau': { nom: 'Tableau', img: 'tableau-gateau', w: 56, h: 56 },
    'corbeille': { nom: 'Corbeille', img: 'corbeille', w: 46, h: 34 },
    'tabouret-campagne': { nom: 'Tabouret', img: 'tabouret-campagne', w: 66, h: 72, assise: 41 },
    'etagere-grande': { nom: 'Grande étagère', img: 'etagere-grande', w: 230, h: 55, dy: 12 },   /* centrale : occupe les 2 places mur-moyen, rangée à mur-moyen-1 */
    'etagere-grande-moderne': { nom: 'Grande moderne', img: 'etagere-grande-moderne', w: 230, h: 61, dy: 18 },
    'planche': { nom: 'Planche', img: 'planche', w: 66, h: 15 },
    'pot-ustensiles': { nom: 'Ustensiles', img: 'pot-ustensiles', w: 25, h: 46 },
    'vase-fleurs': { nom: 'Fleurs', img: 'vase-fleurs', w: 26, h: 46 },
    'boite-biscuits': { nom: 'Biscuits', img: 'boite-biscuits', w: 41, h: 34 },
    'bocal-farine': { nom: 'Farine', img: 'bocal-farine', w: 24, h: 40 },
    /* assises (22 déc) : siège large, dossier bas en retrait, pour la patate assise */
    'pouf-creme': { nom: 'Pouf', img: 'pouf-creme', w: 112, h: 95 },
    'fauteuil-rose': { nom: 'Fauteuil', img: 'fauteuil-rose', w: 118, h: 130 },
    'fauteuil-bois': { nom: 'Fauteuil bois', img: 'fauteuil-bois', w: 118, h: 130 },
    'pouf-bois': { nom: 'Pouf bois', img: 'pouf-bois', w: 112, h: 112 },
    'cadeaux': { nom: 'Cadeaux', img: 'cadeaux', w: 80, h: 108 },
    'sapin': { nom: 'Sapin', img: 'sapin', w: 140, h: 236, petit: { w: 62, h: 105 } },   /* petit : taille pendant l'édition, pour ne pas cacher les autres places */
  };
  /* places : centre x, bas y (repère 393 x 852), meubles acceptés (vide : le premier donne la taille du cadre) */
  var OBJETS_PLAN = ['miel', 'mixeur', 'miel-campagne', 'corbeille', 'planche', 'pot-ustensiles', 'vase-fleurs', 'boite-biscuits', 'bocal-farine'];
  var PLACES = {
    'fenetre': { x: 84, y: 318, ok: ['fenetre', 'fenetre2', 'fenetre-campagne', 'fenetre-contemporain'], defaut: 'fenetre' },   /* dessinée à part (sous et sur la nuit), jamais vide */
    'mur-petit': { x: 196, y: 288, ok: ['horloge', 'affiche', 'horloge-campagne', 'horloge-blanche', 'horloge-chat', 'horloge-soleil', 'horloge-coeur', 'tableau-patate', 'tableau-paysage', 'tableau-coeurs', 'tableau-fleurs', 'tableau-gateau'] },
    'mur-moyen-1': { x: 83, y: 372, ok: ['etagere', 'aromates', 'casseroles', 'plante', 'etagere-campagne', 'etagere-contemporain', 'etagere-bocaux', 'etagere-grande', 'etagere-grande-moderne'] },
    'mur-moyen-2': { x: 310, y: 372, ok: ['etagere', 'aromates', 'casseroles', 'plante', 'etagere-campagne', 'etagere-contemporain', 'etagere-bocaux', 'etagere-grande', 'etagere-grande-moderne'] },
    'plafond': { x: 310, y: 294, ok: ['lampe', 'boules', 'lampe-contemporain', 'lampe-cage', 'lampe-globes', 'lampe-opale', 'lampe-dome', 'lampe-corolle'] },
    'tapis': { x: 196, y: 600, ok: ['tapis-raye', 'tapis-damier', 'tapis-berbere', 'tapis-tresse', 'tapis-citron'] },   /* au sol, sous la table : dessiné avant les meubles */
    'sol-grand-1': { x: 83, cote: -1, y: 497, ok: ['plan', 'four', 'table', 'ilot', 'plan-campagne', 'plan-contemporain', 'table-campagne', 'table-contemporain'] },   /* plan : dans la colonne de l'étagère et de la lampe ; table (large) : marge au mur */
    'sol-grand-2': { x: 310, cote: 1, y: 497, ok: ['plan', 'four', 'table', 'ilot', 'plan-campagne', 'plan-contemporain', 'table-campagne', 'table-contemporain'] },
    'chaise-table': { x: 215, y: 509, ok: ['chaise', 'chaise-bois'] },   /* suit la table (19 déc) */
    'sur-meuble': { x: 55, y: 418, ok: OBJETS_PLAN },   /* suit le plan de travail : côté mur */
    'sur-meuble-2': { x: 55, y: 418, ok: OBJETS_PLAN },   /* 2e objet, côté opposé du plan (22 déc) */
    'sol-petit': { x: 46, y: 625, ok: ['tabouret', 'panier', 'panier-pommes', 'robot', 'tabouret-campagne', 'pouf-creme', 'fauteuil-rose', 'fauteuil-bois', 'pouf-bois', 'cadeaux', 'sapin'] },
    'sol-moyen': { x: 332, y: 625, ok: ['panier', 'panier-pommes', 'tabouret', 'robot', 'tabouret-campagne', 'pouf-creme', 'fauteuil-rose', 'fauteuil-bois', 'pouf-bois', 'cadeaux', 'sapin'] }
  };
  /* « Mes objets » : icône de la zone (nom pour la lecture d'écran), et une place dont la liste donne ses objets ; une ligne par zone */
  var GROUPES = [
    ['Tables', 'sol-grand-1', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9h20M7 9l-2 10M17 9l2 10"/></svg>', 'table'],
    ['Meubles', 'sol-grand-1', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h18M5 7v13h14V7M12 7v13M9 12v2M15 12v2"/></svg>'],
    ['Sol', 'sol-petit', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8h12M8 8l-2 12M16 8l2 12M7 15h10"/></svg>'],
    ['Tapis', 'tapis', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 6h14l-4 11H3zM5 20h2M15 20h2"/></svg>'],
    ['Étagères', 'mur-moyen-1', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 15h18M6 15v3M18 15v3M6 15V8h4v7M14 15v-5h4v5"/></svg>'],
    ['Sur le plan', 'sur-meuble', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18h18M8 18v-7h8v7M9 11V8h6v3M12 8V6"/></svg>'],
    ['Plafond', 'plafond', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 3h16M12 3v8M6 18a6 6 0 0 1 12 0z"/></svg>'],
    ['Mur', 'mur-petit', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16v16H4zM7 16l4-5 3 3 2-2 2 4"/></svg>'],
    ['Fenêtre', 'fenetre', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h14v17H5zM12 3v17M5 11h14M3 20h18"/></svg>']];
  var W = 393, YAM_X = 196.5, YAM_PIEDS = 616;
  /* ménage : centres des taches au sol (repère 393 x 852), à côté de Yam et hors des meubles */
  var TACHES = [[98, 570], [266, 568], [128, 634]], TACHES_DEVANT = [[54, 636], [274, 637], [130, 637]];   /* DEVANT : ligne libre devant les meubles, si la place habituelle est prise */
  var TACHE = '<svg viewBox="0 0 48 24" aria-hidden="true"><path d="M8 13c-2-4 3-7 9-6 4-4 13-4 15 0 7-1 12 2 10 6 3 4-3 8-9 6-4 4-14 4-17 0-6 1-11-2-8-6z" fill="#8a4f32" opacity=".6"/>' +
    '<circle cx="4" cy="19" r="2.2" fill="#c98a4b"/><circle cx="44" cy="6" r="2" fill="#c98a4b"/><circle cx="20" cy="12" r="2.6" fill="#e0a862"/><circle cx="31" cy="15" r="1.8" fill="#e0a862"/></svg>';
  var TOILE = '<svg viewBox="0 0 72 72" aria-hidden="true"><path d="M0 0L70 6M0 0L60 34M0 0L34 60M0 0L6 70' +
    'M24 2Q18 7 21 12Q13 13 12 21Q7 18 2 24M46 4Q36 13 40 23Q26 27 23 40Q13 36 4 46M66 6Q52 18 57 32Q37 39 32 57Q18 52 6 66"/></svg>';

  var I = {
    crayon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 20l1.2-4.6L15.6 5l3.4 3.4L8.6 18.8z"/><path d="M16.8 3.8a1.6 1.6 0 0 1 2.3 0l1.1 1.1a1.6 1.6 0 0 1 0 2.3l-.3.3-3.4-3.4z"/></svg>',
    piece: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#fac446" stroke="#be821e" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="none" stroke="#be821e" stroke-width="1.6"/></svg>',
    faim: '<svg class="cui-ico" viewBox="171 111 915 915" aria-hidden="true">' +   /* assiette et couverts (19 déc) : contours tracés sur l'image fournie */
      '<path fill-rule="evenodd" style="fill:var(--corail)" d="M819 194C830 191 846 199 856 203C865 207 880 211 883 222C887 234 870 251 864 261C851 281 837 301 824 321C821 325 818 332 813 335C805 341 789 335 786 326C784 320 787 313 788 307C790 294 793 281 795 267C798 254 800 240 803 226C805 214 805 198 819 194ZM961 249C976 246 987 264 996 273C1004 283 1020 298 1009 311C1001 321 983 326 972 332C950 343 928 355 905 367C898 370 890 377 882 378C872 380 859 368 861 357C863 350 871 344 875 339C886 327 897 315 907 303C918 292 928 280 938 269C944 262 951 251 961 249ZM430 752C431 753 433 753 435 754C439 757 442 763 445 767C453 776 461 786 470 795C497 822 531 845 568 855C594 862 620 865 647 863C663 862 766 843 740 814C732 804 722 811 713 815C706 818 699 821 692 823C677 828 662 831 647 832C569 838 495 796 460 728C445 699 437 666 440 633C446 573 483 519 533 486C562 466 596 456 630 453C692 448 754 479 790 528C820 570 833 627 820 678C816 695 810 713 802 729C797 738 791 747 785 755C778 765 761 777 770 791C786 815 816 764 823 752C857 694 865 622 841 559C806 468 711 410 614 423C564 429 517 451 481 486C471 495 462 506 453 517C448 523 445 531 439 537C438 538 436 538 435 539C435 538 433 537 432 536C430 532 432 525 432 521C432 513 431 506 429 498C427 488 425 477 423 467C422 462 420 456 422 451C423 447 429 443 432 439C440 431 448 424 457 417C507 377 568 353 633 352C709 350 787 379 840 435C897 494 927 575 921 657C911 782 827 891 706 927C636 947 557 939 493 902C482 895 472 888 462 881C458 878 453 875 450 871C448 867 448 860 447 855C444 842 442 829 439 815C436 803 434 790 431 778C430 772 426 762 428 755C428 754 430 753 430 752ZM347 355C356 353 365 357 370 365C376 373 376 386 378 396C381 412 385 427 388 444C391 461 395 479 398 496C402 511 404 525 402 540C400 555 393 569 383 581C374 591 355 598 357 613C360 635 368 657 373 678C384 724 395 769 406 815C410 832 414 848 418 864C420 876 424 888 421 901C412 949 347 955 328 911C322 897 321 880 320 864C318 846 316 827 314 809C308 752 301 695 295 638C294 632 294 625 290 620C284 614 273 615 265 613C251 609 237 602 228 591C210 572 206 547 201 522C198 505 194 489 191 472C188 457 185 442 182 427C180 418 177 408 180 398C187 380 214 377 223 396C227 405 228 417 230 427C234 446 238 464 241 482C243 493 243 514 253 520C263 526 275 519 277 508C277 498 273 487 272 477C268 457 265 436 261 415C259 404 253 387 261 376C271 364 290 366 297 380C301 390 302 402 304 413C308 431 312 450 315 469C317 479 318 492 322 501C330 513 349 508 350 494C351 488 349 481 348 475C346 464 344 453 342 442C339 429 337 415 335 402C332 386 324 360 347 355ZM1058 377C1067 375 1077 379 1078 390C1080 401 1077 415 1076 426C1074 449 1072 472 1070 495C1064 558 1060 621 1054 684C1049 736 1046 788 1042 840C1040 863 1043 892 1033 913C1022 937 996 949 971 939C927 921 945 871 953 837C960 807 967 778 974 748C977 734 982 720 983 707C983 695 968 686 962 677C953 665 947 650 944 634C939 609 942 582 947 557C955 516 969 476 991 441C1006 417 1028 384 1058 377Z"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"><path d="M12 11v8M12 5v.01"/></svg>',
    cadenas: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 10V8a5 5 0 0 1 10 0v2h.5A1.5 1.5 0 0 1 19 11.500v7a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 5 18.500v-7A1.500 1.500 0 0 1 6.500 10zm2.200 0h5.600V8a2.800 2.800 0 0 0-5.600 0z"/></svg>',
    coeur: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5C6 16.500 2.500 13 2.500 8.800a4.800 4.800 0 0 1 9.500-1 4.800 4.800 0 0 1 9.500 1c0 4.200-3.500 7.700-9.500 11.700z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 14l6-6 6 6"/></svg>',
    assiette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="4.500"/></svg>',
    croix: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    coche: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l4.500 4.500L19 7"/></svg>'
  };

  /* ventre qui gargouille (faim basse) : traits tremblés de dessin animé de chaque côté (texte « grou » retiré le 17 déc) */
  var FAIM_BASSE = 40;   /* cuisine */
  var FAIM_AILLEURS = 20;   /* Accueil, façade, salon : seulement très basse */
  function onde(cote, i) { return '<svg class="cui-onde o' + i + ' ' + cote + '" viewBox="0 0 26 10"><path d="M2 6q3.5-6 7 0t7 0 7-1"/></svg>'; }
  var GARGOUILLIS = '<div class="cui-faim" aria-hidden="true">' + onde('g', 1) + onde('g', 2) +
    onde('d', 1) + onde('d', 2) + '</div>';
  function repu() { return !!etat && faim() > 90; }   /* le serveur refuserait le repas */
  function affame(oui) { el.classList.toggle('faim', oui); if (window.yamP3d && window.yamP3d.faim) window.yamP3d.faim(oui); }   /* traits + mains au ventre et grimace */

  /* araignée au bout de son fil : descend de temps en temps depuis chaque toile */
  var ARAIGNEE = '<span class="cui-arai" aria-hidden="true"><i></i><svg viewBox="0 0 26 22">' +
    '<path d="M9 9L3 5 1 9M9 12L2 12 1 17M10 15L5 17 5 21M17 9L23 5 25 9M17 12L24 12 25 17M16 15L21 17 21 21"/>' +
    '<circle class="c" cx="13" cy="12" r="6.5"/><circle class="o" cx="10.6" cy="13" r="1.7"/><circle class="o" cx="15.4" cy="13" r="1.7"/></svg></span>';

  var COURONNE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 7l5 4 4-7 4 7 5-4-2 11H5zM5 19h14v2H5z"/></svg>';
  var PREMIUM = ['plante', 'chaise', 'chaise-bois', 'etagere-contemporain', 'cadeaux', 'sapin'];   /* débloqués, rangés sous l'onglet Premium */
  var FAVORIS = 4, menu = false, premium = false;   /* premium : la vue des objets à venir de « Mes objets » */
  var el = null;
  var ouverte = false, edition = false, ou = null, choisi = null, plat = null, occupe = false;
  var etat = null;        /* {faim, t (heure serveur), pieces, fuseau} */
  var decal = 0;          /* heure serveur - heure du téléphone */
  var poses = {};         /* place -> meuble */
  var saletes = [];       /* {id, type: 'tache'|'toile', place} */
  var tick = null, rt = false, bulleT = null;

  function user() { return typeof yamGetUser === 'function' ? yamGetUser() : null; }
  function cid() { var u = user(); return u ? u.couple_id : null; }
  function q(s) { return el.querySelector(s); }
  function piece() { return window.yamCuisinePiece || null; }   /* nouvelle pièce (js/app-cuisine-piece.js) : elle dessine tout ; l'ancien décor d'ici ne sert plus que sans elle */
  function toast(t) { if (window.showToast) window.showToast(t, 'soon', 2200); }
  function maintenant() { return Date.now() + decal; }

  /* ---------- heure de la patate (son fuseau) ---------- */
  var fmt = null, fmtTz = '';
  function heure(t) {
    var tz = (etat && etat.fuseau) || 'Europe/Paris';
    if (tz !== fmtTz) { fmtTz = tz; fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz }); }
    return parseInt(fmt.format(new Date(t)), 10);
  }
  function nuit() { var h = heure(maintenant()); return h >= 22 || h < 8; }
  function moment() {   /* heure et jour de la patate, pour les soins du salon (js/app-salon.js) */
    return { h: heure(maintenant()), jour: new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: fmtTz }).format(new Date(maintenant())) };
  }
  var themeSuivi = false;
  function suivreTheme() {   /* cuisine et salon : une seule écoute */
    if (themeSuivi || !('MutationObserver' in window)) return; themeSuivi = true;
    new MutationObserver(function () { if (nuit()) choixNuit = true; if (ouverte) rendreScene(); else if (veille) assortir(sombreIci()); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }
  function sombreIci() {   /* nuit : sombre d'office, sauf si le thème a été changé à la main */
    var n = nuit(); if (!n) choixNuit = false;   /* le jour revient : la nuit suivante sera de nouveau sombre d'office */
    return (n && !choixNuit) || document.documentElement.getAttribute('data-theme') === 'dark';
  }
  var choixNuit = false;   /* vrai quand le thème a été changé à la main pendant la nuit : il l'emporte alors sur le sombre d'office */
  var REVEIL = 25;   /* faim au réveil (8 h) : la nuit, elle descend doucement jusque-là, jamais plus bas. Même calcul que patate_baisse (serveur) et app-coeurs.js */
  function faim() {   /* faim du serveur, vidée depuis : 100 en 12 h le jour (8 h - 22 h) */
    if (!etat) return 0;
    var fin = maintenant(), t = etat.t, v = etat.faim;
    if (fin - t > 3 * 86400000) return 0;
    while (t < fin) {   /* par bouts d'une heure au plus (changement d'heure) */
      var h = heure(t), m = h * 60 + parseInt(fmt.format(new Date(t)).slice(3), 10), jour = h >= 8 && h < 22;
      var reste = ((jour ? 1320 : h < 8 ? 480 : 1920) - m) * 60000 - t % 60000, d = Math.min(reste, 3600000, fin - t);
      if (jour) v = Math.max(0, v - d / 3600000 * 100 / 12); else if (v > REVEIL) v += (REVEIL - v) * d / reste;
      t += d;
    }
    return Math.max(0, v);
  }

  /* ---------- serveur ---------- */
  function rpc(nom, corps) {
    return yamFetchOk(SB_URL + '/rest/v1/rpc/' + nom, { method: 'POST', headers: sb2Headers(), body: JSON.stringify(corps || {}) })
      .then(function (r) { return r.text(); })
      .then(function (t) { return t ? JSON.parse(t) : null; });   /* fonction « void » (favoris) : réponse vide */
  }
  function charger() {
    var c = cid(), va = assisV, vp = pieceV; if (!c) return;
    var tz = null; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
    rpc('patate_etat', { p_fuseau: tz }).then(function (d) {
      var t = Date.parse(d.maintenant); decal = t - Date.now();
      etat = { faim: d.faim, t: t, pieces: d.pieces, fuseau: d.fuseau, xp: d.xp || 0, niveau: d.niveau || 1,
        xpDebut: d.xp_debut || 0, xpSuite: d.xp_suite, favoris: d.favoris, envie: d.envie };
      if (window.yamP3dStade) window.yamP3dStade();   /* stade bébé : tenue de la patate limitée */
      if (ouverte && xpVue !== null && etat.xp > xpVue) gainXp(etat.xp - xpVue, xpVue);   /* repas, envie... */
      xpVue = Math.max(etat.xp, xpVue || 0);
      return sb2Fetch('patate_meubles', 'couple_id=eq.' + encodeURIComponent(c) + '&select=place,meuble');
    }).then(function (rows) {
      if (Array.isArray(rows)) {
        poses = {}; inverse = false; chaiseAncienne = false; var hautRow = null, av = null;
        rows.forEach(function (r) {
          var p = r.place, m = r.meuble === 'lampe-campagne' ? 'lampe' : r.meuble;
          if (p === 'inverse') { inverse = true; return; }
          if (p === 'assis') { av = ASSISES.filter(function (x) { return m === 'assis-' + x; })[0] || null; return; }
          if (p === 'haut') { if (/^[FHL]{3}$/.test(m)) hautRow = m; return; }
          if (p === 'plafond-centre') { p = 'plafond'; hautRow = hautRow || 'FLH'; }   /* essai d'avant : lampe au centre */
          if (m === 'chaise' && p !== 'chaise-table') { p = 'chaise-table'; chaiseAncienne = true; }
          if (PLACES[p] && MEUBLES[m]) poses[p] = m;
        });
        haut = hautRow || (inverse ? 'LHF' : 'FHL');
        if (piece() && vp === pieceV && !pieceE) {   /* pas si on vient de changer quelque chose ici : l'enregistrement est en route */
          var V = {}; rows.forEach(function (r) { var k = /^cui2-([a-z])$/.exec(r.place); if (k && r.meuble.indexOf(r.place + '-') === 0) V[k[1]] = r.meuble.slice(7); });
          ecrire('piece', V); if (ouverte) piece().lire(V);
        }
        if (va === assisV && !assisE) assisM = av;   /* pas si on vient de toucher une assise ici : l'enregistrement est en route */
        if (assis && poses[assis] !== assisN) asseoir(null, true);   /* son assise a été retirée ou déplacée par l'autre */
      }
      rendre(); suivreAssise(premier); premier = false; menage(); monter();
      if (aVisiter) { aVisiter = false; visiter(); }
    }).catch(function (e) { console.warn('[cuisine]', e && e.message); if (ouverte) toast('Cuisine indisponible'); });
  }

  /* nouvelle pièce : lignes « cui2-* » de patate_meubles, communes au couple, à côté des anciens meubles (jamais modifiés) */
  var pieceV = 0, pieceE = 0;
  function direPiece(k, v) {
    var V = lire('piece') || {}; V[k] = String(v); ecrire('piece', V); pieceV++; pieceE++;
    sb2Upsert('patate_meubles', { couple_id: cid(), place: 'cui2-' + k, meuble: 'cui2-' + k + '-' + v, updated_at: new Date().toISOString() })
      .then(function (ok) { if (!ok) throw new Error('refus'); pieceE--; })
      .catch(function () { pieceE--; toast('Changement non enregistré'); if (ouverte && !occupe) charger(); });
  }
  var MOTEUR = {   /* ce que la nouvelle pièce demande ici */
    dire: direPiece, maintenant: maintenant, jour: jourDe,
    occupe: function () { return occupe || !etat; },
    menu: function () { return menu; }, fermerMenu: function () { menu = false; rendreBas(); },
    paliers: function () { return !q('.cui-paliers').hidden; }, fermerPaliers: function () { paliers(false); },
    bas: rendreBas, editer: function (oui) { menu = false; edition = oui; bulle(''); rendre(); },
    ferme: function (id) { var d = platDe(id); if (!d) return true; if (ferme(d)) toast('Au niveau ' + d.niv); return ferme(d); },
    choisir: function (id) { plat = id; rendreBas(); },
    nourrir: function (id, offert) { plat = id; nourrir(offert); }
  };

  /* ---------- passage du jour : XP, pièces et le bonjour de Yam (fonction patate_visite) ---------- */
  var aVisiter = false, passageT = null, passageFin = 0;
  function visiter() {
    var u = user();
    rpc('patate_visite').then(function (r) {
      if (!ouverte || !r) return;
      if (r.pieces > 0) gain(r.pieces);
      if (r.xp > 0 && etat) {   /* les pièces d'abord, l'XP ensuite */
        var depuis = etat.xp; xpAnim = depuis; xpVue = depuis + r.xp;
        setTimeout(function () { if (ouverte) gainXp(r.xp, depuis); else xpAnim = null; }, r.pieces > 0 ? 2300 : 0);
      }
      if (r.xp > 0 && u) passage('Coucou ' + (u.role === 'boy' ? 'Papa' : 'Maman') + ' 😄');   /* premier passage du jour */
      if (r.xp > 0 || r.pieces > 0) setTimeout(charger, 4500);
    }).catch(function (e) { console.warn('[cuisine] passage', e && e.message); });
  }
  function passage(t) {   /* dit par Yam, après la bulle en cours */
    clearTimeout(passageT); passageFin = 0;
    if (!t || !ouverte) return;
    if (!q('.cui-bulle').hidden || fetePrevue()) { passageT = setTimeout(passage, 500, t); return; }
    passageFin = Date.now() + 5000; bulle(t, 5000);
  }

  /* ---------- ménage : un toucher nettoie (fonctions patate_menage / patate_nettoyer) ---------- */
  function menage() {
    rpc('patate_menage').then(function (l) { if (Array.isArray(l)) { saletes = l; sale = l.length > 0; rendreSaletes(); } })
      .catch(function (e) { console.warn('[cuisine] ménage', e && e.message); });
  }
  function caseTache(n) {   /* 22 déc : jamais sur un meuble du sol, ni sur le milieu où vient l'assise occupée (compté même vide : la tache ne bouge pas quand Yam s'assoit) */
    var t = TACHES[n], pris = [];
    ['sol-petit', 'sol-moyen', 'chaise-table'].forEach(function (pl) {
      var m = poses[pl]; if (!m || !possible(pl)) return;
      var b = boite(pl, m); pris.push(b);
      if (ASSISES.indexOf(m) >= 0) pris.push({ x: YAM_X - b.w / 2, y: b.y, w: b.w, h: b.h });
    });
    return pris.some(function (b) { return t[0] + 27 > b.x && t[0] - 27 < b.x + b.w && t[1] + 13 > b.y && t[1] - 13 < b.y + b.h; }) ? TACHES_DEVANT[n] : t;
  }
  function placerTaches() {
    [].forEach.call(q('.cui-sol').children, function (e) { var c = caseTache(+e.getAttribute('data-t')); e.style.left = (c[0] - 28) + 'px'; e.style.top = (c[1] - 22) + 'px'; });
  }
  function rendreSaletes() {
    if (!el) return;
    var sol = '', coins = '';
    saletes.forEach(function (s) {
      var debut = '<button type="button" data-a="net" data-id="' + (+s.id) + '" aria-label="Nettoyer" class="';
      if (s.type === 'tache' && TACHES[s.place]) sol += debut + 'cui-tache" data-t="' + (+s.place) + '">' + TACHE + '</button>';
      else if (s.type === 'toile') coins += debut + 'cui-toile t' + (s.place ? 1 : 0) + '">' + TOILE + ARAIGNEE + '</button>';
    });
    q('.cui-sol').innerHTML = sol; placerTaches();
    q('.cui-coins').innerHTML = coins;
  }
  function lieu(b) { return salon && (b ? salon.contains(b) : !ouverte && !!veille) ? salon : el; }   /* où jouer un gain : le salon ou la cuisine */
  function eclats(b) {   /* petit « pouf » : un anneau et des étoiles qui partent du point nettoyé */
    var c = lieu(b).querySelector('.cui-eclats'), r = b.getBoundingClientRect(), p = c.getBoundingClientRect();
    var x = r.left + r.width / 2 - p.left, y = r.top + r.height / 2 - p.top, i;
    function bout(cl, images, duree) {
      var e = document.createElement('i'); e.className = cl; e.style.left = x + 'px'; e.style.top = y + 'px'; c.appendChild(e);
      if (!e.animate) { c.removeChild(e); return; }
      e.animate(images, { duration: duree, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }).onfinish = function () { if (e.parentNode) e.parentNode.removeChild(e); };
    }
    bout('cui-anneau', [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.6)', opacity: 0 }], 420);
    for (i = 0; i < 8; i++) {
      var an = i * Math.PI / 4 + Math.random() * 0.5, d = 30 + Math.random() * 18;
      var fin = 'translate(' + Math.cos(an) * d + 'px,' + Math.sin(an) * d + 'px)';
      bout('cui-etoile' + (i % 2 ? ' p' : ''), [{ transform: 'translate(0,0) scale(.3) rotate(0deg)', opacity: 1 },
        { transform: fin + ' scale(1.2) rotate(90deg)', opacity: 1, offset: 0.6 }, { transform: fin + ' scale(0) rotate(160deg)', opacity: 0 }], 650);
    }
  }
  function propre() {   /* étoiles dans toute la pièce, Yam saute de joie (ménage fini, nouveau niveau) */
    var c = q('.cui-eclats'), w = el.clientWidth, h = el.clientHeight, i;
    for (i = 0; i < 24; i++) {
      var e = document.createElement('i'); e.className = 'cui-etoile' + (i % 3 ? '' : ' p');
      e.style.left = (20 + Math.random() * (w - 40)) + 'px'; e.style.top = (h * 0.18 + Math.random() * h * 0.55) + 'px';
      c.appendChild(e);
      if (!e.animate) { c.removeChild(e); continue; }
      e.animate([{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.7) rotate(60deg)', opacity: 1, offset: 0.45 }, { transform: 'scale(0) translateY(-14px) rotate(140deg)', opacity: 0 }],
        { duration: 900, delay: 250 + Math.random() * 900, easing: 'ease-in-out', fill: 'both' }).onfinish = function (ev) { var n = ev.target.effect.target; if (n.parentNode) n.parentNode.removeChild(n); };
    }
    var p3 = window.yamP3d;
    if (p3) { if (p3.fete) p3.fete(); else if (p3.joie) p3.joie(); }
  }
  function grandeFete() {   /* niveau gagné : trois vagues d'étoiles et une pluie de confettis pendant une vingtaine de secondes */
    var c = q('.cui-eclats'), w = el.clientWidth, h = el.clientHeight, i, COUL = ['#f08269', '#fac446', '#7fbf6a', '#6ec3e0', '#ff9fb4', '#fff7ee'];
    propre(); setTimeout(function () { if (ouverte) propre(); }, 2300); setTimeout(function () { if (ouverte) propre(); }, 4600);
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    for (i = 0; i < 110; i++) {
      var e = document.createElement('i'), d = Math.random() * 90 - 45; e.className = 'cui-confetti';
      e.style.left = (Math.random() * w) + 'px'; e.style.background = COUL[i % COUL.length]; c.appendChild(e);
      if (!e.animate) { c.removeChild(e); continue; }
      e.animate([{ transform: 'translate(0,0) rotate(0deg) rotateX(0deg)', opacity: 1 }, { opacity: 1, offset: 0.85 },
        { transform: 'translate(' + d + 'px,' + (h * 0.9) + 'px) rotate(' + d * 12 + 'deg) rotateX(' + (720 + d * 8) + 'deg)', opacity: 0 }],
        { duration: 3000 + Math.random() * 1500, delay: Math.random() * 3800, iterations: 5, easing: 'cubic-bezier(.3,.4,.7,1)', fill: 'backwards' }).onfinish = function (ev) { var n = ev.target.effect.target; if (n.parentNode) n.parentNode.removeChild(n); };
    }
  }
  /* ---------- niveaux : une courte scène, une fois par téléphone, les montées multiples regroupées ---------- */
  function monter() {
    if (!ouverte || occupe || !etat) return;
    var k = 'yam_cui_niv_' + cid(), vu = 1, n = niveau();
    try { vu = +localStorage.getItem(k) || 1; } catch (e) {}
    if (n === vu) return;
    try { localStorage.setItem(k, n); } catch (e) {}
    if (n < vu) return;
    var nouveaux = PLATS.filter(function (d) { return d.niv > vu && d.niv <= n; }).map(function (d) { return d.nom; });
    var total = 0; for (var i = vu + 1; i <= n; i++) total += cadeauNiv(i);
    clearTimeout(gagneT); gagneT = 0;
    ecrire('gain_niv', { n: n, p: total, plats: nouveaux.join(', ') });
    ecrire('cadeaux', (lire('cadeaux') || []).concat({ t: maintenant(), n: n, p: total }).slice(-6));
    montrerNiveau(q('.cui-niv'));
    grandeFete();
    setTimeout(function () { if (ouverte) gain(total, null, true); }, 1500);   /* les pièces offertes par le niveau */
    var apres = Math.max(0, passageFin - Date.now());   /* ne pas couper le mot du passage */
    var moi = user() && user().pseudo, mots = ['Niv. ' + n + ' ! 🎉🥳'];
    if (nouveaux.length) mots.push('Nouveau : ' + nouveaux.join(', ') + ' 😋');
    if (vu < ENFANT && n >= ENFANT) mots.push((moi ? moi + ' ! ' : '') + 'Je sais parler ! 🥰');   /* passage Bébé → Enfant : le premier mot */
    reciter(mots.concat(mots), apres);   /* chaque phrase dite deux fois */
    if (nouveaux.length) ecrire('tousNeuf', 1);
    ecrire('neufs', (lire('neufs') || []).concat(PLATS.filter(function (d) { return d.niv > vu && d.niv <= n; }).map(function (d) { return d.id; })));
    rendreBas();
  }
  /* la parole de Yam se met en pause tant qu'un panneau est ouvert (liste des plats, modification, niveaux, gains) */
  var recit = [], courant = null, enAttente = null, suivant = 0, parole = 0;
  function panneau2() { return menu || edition || !q('.cui-paliers').hidden; }
  function fetePrevue() { return !!(courant || recit.length); }
  function taire() { recit = []; courant = enAttente = null; clearInterval(parole); parole = 0; }
  function veiller2() { if (!parole) parole = setInterval(tourParole, 200); }
  function tourParole() {
    if (!ouverte) { taire(); return; }
    var t = Date.now(), b = q('.cui-bulle');
    if (panneau2()) {   /* la phrase coupée sera redite en entier */
      if (courant) { if (t < suivant) recit.unshift(courant); courant = null; }
      if (!b.hidden) bulle('');
      suivant = t + 400; return;
    }
    if (t < suivant) return;
    courant = null;
    if (recit.length) { courant = recit.shift(); suivant = t + 3400; bulle(courant, 3000, true); }
    else if (enAttente) { var x = enAttente; enAttente = null; bulle(x[0], x[1]); }
    else { clearInterval(parole); parole = 0; }
  }
  function reciter(mots, attente) { taire(); recit = mots.slice(); suivant = Date.now() + attente; veiller2(); tourParole(); }
  function nettoyer(b) {
    var id = +b.getAttribute('data-id');
    if (b.disabled || !saletes.some(function (s) { return +s.id === id; })) return;
    b.disabled = true;
    var zr = b.getBoundingClientRect(), zp = el.getBoundingClientRect(), ici = [zr.left + zr.width / 2 - zp.left, zr.top + zr.height / 2 - zp.top];   /* les pièces partent d'ici */
    saletes = saletes.filter(function (s) { return +s.id !== id; });
    eclats(b);
    if (!saletes.length) { propre(); bulle('Tout propre ! ✨', 3500); }
    var oter = function () { if (b.parentNode) b.parentNode.removeChild(b); };
    if (b.animate) b.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 1, offset: 0.3 }, { transform: 'scale(0)', opacity: 0 }], { duration: 300, fill: 'forwards' }).onfinish = oter;
    else oter();
    rpc('patate_nettoyer', { p_id: id }).then(function (r) {
      sale = saletes.length > 0; if (etat) etat.pieces = r.pieces;
      q('.cui-solde b').textContent = r.pieces;
      if (r.gagne > 0) gain(r.gagne, null, true, ici);
    }).catch(function () { toast('Connexion impossible'); menage(); });
  }
  function ecouter() {
    var c = cid(); if (rt || !c || !window._yamRT) return; rt = true;
    var maj = function (m) { if (/^sal-/.test(m && m.new && m.new.place || '')) return; if (ouverte && !occupe) charger(); };   /* sal-* : le salon s'en occupe */
    try {
      var ch = window._yamRT.channel('cuisine_' + c);
      ['patate', 'patate_besoins', 'patate_meubles', 'patate_salissures'].forEach(function (t) {
        ch.on('postgres_changes', { event: '*', schema: 'public', table: t, filter: 'couple_id=eq.' + c }, maj);
      });
      ch.subscribe();
    } catch (e) { rt = false; }
  }

  /* ---------- meubles ---------- */
  /* listes rangées par thème : classique, campagne, moderne, contemporain */
  var MODERNE = ['fenetre2', 'affiche', 'robot', 'mixeur', 'aromates', 'casseroles', 'chaise', 'boules', 'plante', 'ilot', 'four'];
  function theme(m) { return /campagne/.test(m) ? 1 : /contemporain|corbeille/.test(m) ? 3 : MODERNE.indexOf(m) >= 0 ? 2 : 0; }
  function rangees(liste) { return liste.slice().sort(function (a, b) { return theme(a) - theme(b); }); }
  /* à la souris, les lignes se font défiler en les tirant ou à la molette (au doigt : défilement natif) */
  var RANGS = '.cui-gr > div, .cui-liste, .cui-frise, #kListe', defile = null;
  function saisirRang(e) {
    var r = e.pointerType === 'mouse' && e.button === 0 && e.target.closest(RANGS);
    defile = r ? { r: r, x: e.clientX, y: e.clientY, s: r.scrollLeft, actif: false } : null;
  }
  function tirerRang(e) {
    if (!defile || (g && g.actif)) return;
    if (!e.buttons) { defile = null; return; }
    var dx = e.clientX - defile.x;
    if (!defile.actif) { if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - defile.y)) return; defile.actif = true; g = null; }
    defile.r.scrollLeft = defile.s - dx;
  }
  function lacherRang() { if (defile && defile.actif) finGlisse = Date.now(); defile = null; }
  function molette(e) {
    var r = e.target.closest(RANGS); if (!r || !e.deltaY) return;
    r.scrollLeft += e.deltaY; e.preventDefault();
  }
  function placeDe(m) { for (var p in poses) if (poses[p] === m) return p; return null; }
  function role(m) { return MEUBLES[m] ? MEUBLES[m].comme || m : null; }
  var inverse = false, chaiseAncienne = false;
  /* haut du mur : de gauche à droite, F fenêtre, H horloge (place « mur-petit »), L lampe ; chacune peut être au centre (ligne « haut » de patate_meubles) */
  var haut = 'FHL', LETTRE = { 'fenetre': 'F', 'mur-petit': 'H', 'plafond': 'L' }, CASES = [84, 196, 310];
  function px(place) { var l = LETTRE[place]; return l ? CASES[haut.indexOf(l)] : PLACES[place].x; }
  function liee(place) { return /^sur-meuble/.test(place) ? 'plan' : place === 'chaise-table' ? 'table' : null; }   /* place qui n'existe qu'avec ce meuble */
  function possible(place) {
    if (place === 'mur-moyen-2' && /^etagere-grande/.test(poses['mur-moyen-1'])) return false;   /* la grande étagère prend les deux places */
    var r = liee(place); return !r || !!placeRole(r);
  }
  function echanger(a, b) {   /* deux des trois (fenêtre, horloge, lampe) échangent leur case */
    var la = LETTRE[a], lb = LETTRE[b]; if (!la || !lb) return;
    haut = haut.replace(la, '#').replace(lb, la).replace('#', lb);
    enregistrer(['inverse'], [{ place: 'haut', meuble: haut }]);
  }
  function placeRole(r) { for (var p in poses) if (role(poses[p]) === r) return p; return null; }
  function placesPour(m) {
    return Object.keys(PLACES).filter(function (p) { return PLACES[p].ok.indexOf(m) >= 0 && possible(p); });
  }
  function taille(m) { var o = MEUBLES[m]; return edition && o.petit ? o.petit : o; }
  function boite(place, m) {   /* rectangle du meuble posé à cette place, gardé dans l'écran */
    var o = taille(m), x = /^etagere-grande/.test(m) ? 196 : px(place), y = PLACES[place].y + (o.dy || 0);
    var cote = PLACES[place].cote; if (cote && role(m) === 'table') x = cote < 0 ? 8 + o.w / 2 : W - 8 - o.w / 2;
    var pt = place === 'chaise-table' && placeRole('table');
    if (pt) { var bt = boite(pt, poses[pt]); x = PLACES[pt].cote < 0 ? bt.x + 8 : bt.x + bt.w - 8; y = bt.y + bt.h + 32; }
    if (/^sur-meuble/.test(place)) {
      var pp = placeRole('plan'); if (pp) { var b = boite(pp, poses[pp]); var s = MEUBLES[poses[pp]].pose; var d = PLACES[pp].cote, u1 = s.x, u2 = -s.x, un = place === 'sur-meuble';
        var o2 = poses[un ? 'sur-meuble-2' : 'sur-meuble'], w1 = un ? o.w : o2 && MEUBLES[o2].w, w2 = un ? o2 && MEUBLES[o2].w : o.w;
        if (w1 && w2) {   /* deux objets : ils ne se touchent pas (le 1er peut se décaler vers le mur) */
          var need = (w1 + w2) / 2 + 3;
          u2 = Math.max(Math.min(u2, u1 - need), -b.w / 2 + w2 / 2);
          u1 = Math.min(b.w / 2 - w1 / 2, Math.max(u1, u2 + need));
        }
        var u = un ? u1 : u2;
        x = b.x + b.w / 2 + u * d; y = b.y + s.y; }
    }
    x = Math.max(o.w / 2 + 4, Math.min(W - o.w / 2 - 4, x));
    return { x: x - o.w / 2, y: y - o.h, w: o.w, h: o.h };
  }
  function miroir(place) {   /* chaise 3/4 côté bord d'écran : dessinée pour une table à sa gauche */
    var t = place === 'chaise-table' && placeRole('table');
    return t && PLACES[t].cote < 0 ? ';scale:-1 1' : '';
  }
  function mettre(m) {   /* depuis « Mes objets » : sa place libre, sinon la première ; la table remplace la table */
    var p = MEUBLES[m].fixe ? 'fenetre' : placeDe(m);
    if (!p) {
      var dispo = placesPour(m);
      p = (role(m) === 'table' && placeRole('table')) || dispo.filter(function (x) { return !poses[x]; })[0] || dispo[0];
    }
    if (!p) return;
    if (poses[p] !== m) poser(p, m);
    ou = p;
  }
  function enregistrer(retires, ajouts) {
    var c = 'couple_id=eq.' + encodeURIComponent(cid());
    if (chaiseAncienne && poses['chaise-table']) { retires = retires.concat('chaise'); ajouts = [{ place: 'chaise-table', meuble: 'chaise' }].concat(ajouts); }   /* chaise d'avant, posée au sol en base */
    chaiseAncienne = false;
    if (retires.indexOf('lampe') >= 0) retires = retires.concat('lampe-campagne');   /* lampe supprimée le 19 déc */
    var suite = Promise.all(retires.map(function (m) { return sb2Delete('patate_meubles', c + '&meuble=eq.' + m); }));
    ajouts.forEach(function (a) {
      suite = suite.then(function () { return sb2Delete('patate_meubles', c + '&place=eq.' + a.place); })
        .then(function () { return sb2Post('patate_meubles', { couple_id: cid(), place: a.place, meuble: a.meuble }); })
        .then(function (r) { if (!Array.isArray(r)) throw new Error('refus'); });
    });
    suite.catch(function () { toast('Changement non enregistré'); charger(); });
  }
  function poser(place, m) {
    if (/^etagere-grande/.test(m)) place = 'mur-moyen-1';   /* toujours rangée à gauche, dessinée au centre */
    var avant = placeDe(m), dessous = poses[place], retires = [m], ajouts = [{ place: place, meuble: m }];
    if (avant === place) return;
    var echange = avant && dessous && PLACES[avant].ok.indexOf(dessous) >= 0;   /* m déjà posé : les deux échangent leur place */
    var autre = role(m) === 'table' ? placeRole('table') : null;   /* une seule table : pas la place pour deux */
    if (autre && autre !== place && poses[autre] !== m) {
      retires.push(poses[autre]); delete poses[autre];
      if (dessous && role(dessous) !== 'table') { poses[autre] = dessous; ajouts.push({ place: autre, meuble: dessous }); }   /* le plan visé prend l'ancienne place */
    }
    if (avant) delete poses[avant];
    if (dessous) retires.push(dessous);
    poses[place] = m;
    if (echange) { poses[avant] = dessous; ajouts.push({ place: avant, meuble: dessous }); }
    ['sur-meuble', 'sur-meuble-2', 'chaise-table', 'mur-moyen-2'].forEach(function (p) { if (!possible(p) && poses[p]) { retires.push(poses[p]); delete poses[p]; } });
    enregistrer(retires, ajouts);
  }
  function retirer(m) {
    var p = placeDe(m); if (!p) return;
    delete poses[p];
    var r = [m];
    ['sur-meuble', 'sur-meuble-2', 'chaise-table', 'mur-moyen-2'].forEach(function (p) { if (!possible(p) && poses[p]) { r.push(poses[p]); delete poses[p]; } });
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
      '</div>' +
      '<div class="cui-nuit"></div>' +
      '<div class="cui-halo"></div>' +
      '<div class="cui-scene">' +
        '<img class="cui-fen cui-fen-n" alt="">' +
        '<div class="cui-lueurs" aria-hidden="true"></div>' +   /* sapin : au-dessus de la nuit, derrière Yam */
        '<div class="cui-sol"></div>' +
        '<div class="cui-slot">' + GARGOUILLIS + '</div>' +   /* Yam et son plat au-dessus de la nuit : jamais assombris */
        '<img class="cui-plat" alt="">' +
        '<div class="cui-pense" role="img" hidden><img alt=""></div>' +
        '<div class="cui-dessus"></div>' +
      '</div>' +
      '<div class="cui-coins"></div>' +
      '<div class="cui-eclats" aria-hidden="true"></div>' +
      '<div class="cui-bulle" hidden></div>' +
      '<div class="cui-haut">' +
        '<button type="button" class="cui-niv" data-a="niveaux" aria-expanded="false" hidden><b></b><span><i></i></span></button>' +
        '<button type="button" class="cui-solde" data-a="argent" aria-label="Pièces" aria-expanded="false">' + I.piece + '<b></b></button>' +
        '<button type="button" class="cui-rond cui-crayon" data-a="edition" aria-label="Modifier la pièce">' + I.crayon + '</button>' +
      '</div>' +
      '<div class="cui-paliers" role="dialog" aria-label="Niveaux" hidden></div>' +
      '<div class="cui-bas"></div>';
    el.addEventListener('click', clic);
    el.addEventListener('touchmove', function (e) {   /* les lignes de « Mes objets » défilent ; le reste de la page reste bloqué */
      if (e.target.closest && e.target.closest(RANGS)) e.stopPropagation();
    }, { passive: true });
    el.addEventListener('animationiteration', gargouille);
    el.addEventListener('pointerdown', prendre);
    el.addEventListener('pointerdown', saisirRang);
    el.addEventListener('pointermove', tirerRang);
    el.addEventListener('pointerup', lacherRang);
    el.addEventListener('wheel', molette, { passive: false });
    el.addEventListener('pointermove', tirer);
    el.addEventListener('pointerup', lacher);
    el.addEventListener('pointercancel', lacher);
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });   /* souris : pas le glissement d'image du navigateur */
    suivreTheme();
    hote.appendChild(el);
    if (piece()) { el.insertBefore(q('.cui-pense'), q('.cui-bulle')); piece().monter(el, MOTEUR, GARGOUILLIS); }
    window.addEventListener('resize', ajuster);
  }

  /* ---------- niveaux en grand : la bulle s'étire, les grands plats à égale distance, le stade écrit à côté de l'XP ---------- */
  var PAS = 72;   /* largeur d'un niveau sur la frise : la barre avance à vue d'œil avec l'XP */
  function frise() {
    var n = etat.niveau, f = etat.xpSuite ? Math.max(0, Math.min(1, (etat.xp - etat.xpDebut) / (etat.xpSuite - etat.xpDebut))) : 0;
    var html = '<div class="cui-frise"><div style="width:' + 50 * PAS + 'px"><span style="width:' + 49 * PAS + 'px"><i style="width:' + (n - 1 + f) * PAS + 'px"></i></span><ul>';
    for (var l = 1; l <= 50; l++) {
      var plats = PLATS.filter(function (d) { return d.niv === l; }), d = plats[plats.length - 1];
      html += '<li class="' + (n >= l ? 'ok' : '') + (n === l ? ' ici' : '') + '"><span class="rd">' + (d ? '<img alt="" src="' + IMG + d.img + '.webp">' : I.piece) + '</span><b>' + l + '</b>' +
        plats.map(function (x) { return '<em>' + x.nom + '</em>'; }).join('') + (l > 1 ? '<small>+' + cadeauNiv(l) + I.piece + '</small>' : '') + '</li>';
    }
    return html + '</ul></div></div>';
  }
  /* le « i » des niveaux : les façons de gagner de l'XP (celles du serveur, puis celles prévues) */
  var aide = false;
  var XP = [['Visiter la cuisine', '+5'], ['La nourrir quand elle a faim', '+1 à 3'], ['Combler son envie', '+2'], ['Arroser la plante', '+3'], ['Nourrir les poissons', '+2']];
  var XP_BIENTOT = [['Laver, jouer, soigner', '+1 à 6'], ['Quêtes du jour', '+5 à 20'], ['Quêtes de la semaine', '+30 à 80'],
    ['Chapitres de l’histoire', '+50'], ['Fêtes et anniversaires', '+20 à 50']];
  function facons(liste) { return '<ul>' + liste.map(function (x) { return '<li><span>' + x[0] + '</span><b>' + x[1] + ' XP</b></li>'; }).join('') + '</ul>'; }
  /* ---------- niveau gagné (la bulle clignote jusqu'au toucher) et derniers gains de pièces ---------- */
  var panneau = 'niv', fete = null, gains = null;
  function cadeauNiv(n) { return 10 + (n % 5 ? 0 : 20) + (n % 10 ? 0 : 30); }
  function lire(k) { try { return JSON.parse(localStorage.getItem('yam_cui_' + k + '_' + cid())); } catch (e) { return null; } }
  function ecrire(k, v) { try { localStorage.setItem('yam_cui_' + k + '_' + cid(), JSON.stringify(v)); } catch (e) {} }
  function jourDe(t) { return new Date(t).toLocaleDateString('en-CA', { timeZone: (etat && etat.fuseau) || 'Europe/Paris' }); }
  function quand(j) {
    if (j === jourDe(maintenant())) return 'Aujourd’hui';
    if (j === jourDe(maintenant() - 86400000)) return 'Hier';
    return new Date(j + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }
  function chargerGains() {   /* repas, ménage, passage du jour (base) et cadeaux de niveau (ce téléphone), groupés par jour */
    var f = 'couple_id=eq.' + encodeURIComponent(cid());
    function lignes(t, x) { return sb2Fetch(t, f + x).then(function (l) { return Array.isArray(l) ? l : []; }); }
    Promise.all([
      lignes('patate_soins', '&pieces=gt.0&select=pieces,created_at&order=created_at.desc&limit=30'),
      lignes('couple_actions', '&type=eq.menage&select=ref,created_at&order=created_at.desc&limit=30'),
      lignes('couple_actions', '&type=eq.soin&select=ref,created_at&order=created_at.desc&limit=30'),
      lignes('patate_visites', '&select=jour&order=jour.desc&limit=14')
    ]).then(function (l) {
      var g = {};
      function ajouter(nom, j, n, rang) { var k = j + nom; if (!g[k]) g[k] = { nom: nom, j: j, n: 0, rang: rang }; g[k].n += n; if (rang > g[k].rang) g[k].rang = rang; }
      l[0].forEach(function (x) { var t = Date.parse(x.created_at); ajouter('Repas', jourDe(t), x.pieces, t % 86400000 + 1); });
      l[1].forEach(function (x) { var t = Date.parse(x.created_at); ajouter('Ménage', jourDe(t), x.ref === 'toile' ? 2 : 1, t % 86400000 + 1); });
      l[2].forEach(function (x) { var t = Date.parse(x.created_at), pl = /^plante/.test(x.ref); ajouter(pl ? 'Plante' : 'Poissons', jourDe(t), pl ? 5 : 3, t % 86400000 + 1); });
      l[3].forEach(function (x) { var k = x.jour + 'Passage du jour'; if (!g[k]) g[k] = { nom: 'Passage du jour', j: x.jour, n: x.jour <= '2026-12-19' ? 20 : 10, rang: 0 }; });
      (lire('cadeaux') || []).forEach(function (x) { ajouter('Niv. ' + x.n, jourDe(x.t), x.p, x.t % 86400000 + 1); });
      gains = Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return a.j === b.j ? b.rang - a.rang : (a.j < b.j ? 1 : -1); }).slice(0, 6);
      rendrePaliers();
    });
  }
  function rendrePaliers(p) {
    p = p || q('.cui-paliers');
    if (p.hidden || !etat) return;
    p.classList.toggle('argent', panneau === 'argent');
    var fermer = '<button type="button" data-a="' + (panneau === 'argent' ? 'argent' : 'niveaux') + '" aria-label="Fermer">' + I.croix + '</button></div>';
    if (panneau === 'argent') {
      p.innerHTML = '<div class="cui-pal-tete"><b>' + etat.pieces + '</b><span>' + I.piece + '</span>' + fermer + '<div class="cui-pal-aide">' +
        (gains === null ? '' : gains.length ? '<ul>' + gains.map(function (x) { return '<li><span>' + x.nom + ' <small>' + quand(x.j) + '</small></span><b>+' + x.n + '</b></li>'; }).join('') + '</ul>' : '<h4>Aucun gain pour le moment</h4>') + '</div>';
      return;
    }
    var html = '<div class="cui-pal-tete"><b>Niv. ' + etat.niveau + '</b><span>' + (etat.xpSuite ? (etat.xp - etat.xpDebut) + ' / ' + (etat.xpSuite - etat.xpDebut) + ' XP' : 'Maximum') + ' - Stade : ' + (etat.niveau < ENFANT ? 'Bébé' : 'Enfant') + '</span>' +
      '<button type="button" data-a="aide" aria-label="Comment gagner de l’XP" aria-pressed="' + aide + '">' + I.info + '</button>' +
      fermer;
    if (fete) html += '<p class="cui-pal-mot fete"><b>Niv. ' + fete.n + ' atteint !</b><span>+' + fete.p + I.piece + (fete.plats ? ' - ' + fete.plats : '') + '</span></p>';
    if (aide) { p.innerHTML = html + '<div class="cui-pal-aide">' + facons(XP) + '<h4>Bientôt</h4>' + facons(XP_BIENTOT) + '</div>'; return; }
    var avant = p.querySelector('.cui-frise'), x = avant ? avant.scrollLeft : null;
    p.innerHTML = html + frise();
    var fr = p.querySelector('.cui-frise');   /* à l'ouverture : centrée sur l'avancée ; ensuite on garde la place */
    fr.scrollLeft = x === null ? fr.querySelector('i').offsetWidth + PAS / 2 - fr.clientWidth / 2 : x;
  }
  function paliers(oui, quoi) {
    var p = q('.cui-paliers'); if (oui && !etat) return;
    panneau = quoi || 'niv'; aide = false; fete = null; p.hidden = !oui;
    q('.cui-niv').setAttribute('aria-expanded', oui && panneau === 'niv' ? 'true' : 'false');
    q('.cui-solde').setAttribute('aria-expanded', oui && panneau === 'argent' ? 'true' : 'false');
    if (!oui) return;
    if (panneau === 'niv') { fete = lire('gain_niv'); if (fete) { ecrire('gain_niv', null); montrerNiveau(q('.cui-niv')); } }
    else { gains = null; chargerGains(); }
    bulle(''); p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; rendrePaliers();
    if (panneau !== 'niv') return;
    var i = p.querySelector('.cui-frise i'), w = i.style.width;   /* la barre se remplit après l'étirement */
    i.style.width = '0'; void i.offsetWidth; i.style.width = w;
  }

  var attenteN = 0;
  var pret = {};   /* images déjà chargées et décodées : la scène ne se redessine qu'une fois tout prêt (plus de sauts) */
  function charger1(src) {
    return new Promise(function (ok) {
      var i = new Image();
      function fin() { (i.decode ? i.decode() : Promise.resolve()).catch(function () {}).then(function () { pret[src] = i; ok(); }); }
      i.onload = fin; i.onerror = function () { pret[src] = i; ok(); };
      i.src = src;
    });
  }
  /* sapin de Noël : ses ampoules clignotent en 4 groupes (un calque chacun), l'étoile rayonne, les boules brillent ; rien pendant l'édition. Positions en % de sapin.webp */
  var AMPOULES = [53, 16.8, 48.4, 20.1, 57.5, 20.1, 53.2, 22.1, 40.5, 24.5, 38.7, 28.9, 60.2, 30.3, 65, 30.6, 53, 31, 38.6, 35.9, 55.3, 36.5, 47.4, 38.2, 28.1, 43.7, 33.5, 46.9, 56.8, 47.9, 70.6, 49.4, 28.9, 50.9, 53.8, 51.4,
    68.8, 52.4, 78.4, 52.2, 34, 53.5, 46, 53.9, 72.8, 54.5, 70, 59.2, 32.7, 59.8, 63.3, 62.2, 39, 63.9, 54.4, 64.4, 14.7, 65.9, 30.7, 69.9, 75.4, 69.8, 58.3, 72.1, 49, 72.2, 24.6, 72.7, 72.4, 73.3, 65.8, 74.5];
  var BOULES = [63.5, 38, 44.9, 33, 25.6, 59.6, 42.2, 48.8, 83.8, 68.4, 56.9, 57.9];
  function lueurs() {
    var c = q('.cui-lueurs'), pl = !edition && placeDe('sapin'), b = pl && boiteVue(pl, 'sapin'), cle = b ? b.x + ' ' + b.y : '', html = '', i, k;
    if (c.getAttribute('data-c') === cle) return;   /* déjà en place : l'animation ne repart pas de zéro */
    c.setAttribute('data-c', cle);
    if (b) {
      c.style.cssText = 'left:' + b.x + 'px;top:' + b.y + 'px;width:' + b.w + 'px;height:' + b.h + 'px';
      html = '<u></u>';
      for (k = 0; k < 4; k++) {
        var f = [];
        for (i = k * 2; i < AMPOULES.length; i += 8) f.push('radial-gradient(circle at ' + AMPOULES[i] + '% ' + AMPOULES[i + 1] + '%,#fffbe0 0,#ffe27a 1.6px,rgba(255,206,84,.45) 3px,rgba(255,206,84,0) 7px)');
        html += '<i style="background:' + f.join(',') + ';animation-delay:-' + k * .8 + 's"></i>';
      }
      html += '<b></b><em></em>';
      for (i = 0; i < BOULES.length; i += 2) html += '<s style="left:' + BOULES[i] + '%;top:' + BOULES[i + 1] + '%;animation-delay:' + i * .55 + 's"></s>';
    }
    c.innerHTML = html;
  }
  function rendreScene() {
    if (g && g.actif) return;   /* on ne redessine pas sous le doigt */
    if (piece()) {
      var so = sombreIci(); el.classList.toggle('nuit', so); assortir(so);
      affame(!!etat && !occupe && !edition && faim() < FAIM_BASSE); rendrePense(); return;
    }
    var attente = [];
    function veut(m) { if (m && MEUBLES[m]) [MEUBLES[m].img, MEUBLES[m].nuit].forEach(function (n) { var u = n && IMG + n + '.webp'; if (u && !pret[u] && attente.indexOf(u) < 0) attente.push(u); }); }
    Object.keys(poses).forEach(function (pl) { veut(poses[pl]); });
    veut(poses.fenetre || 'fenetre'); veut(choisi);
    if (attente.length) { var vu = ++attenteN; Promise.all(attente.map(charger1)).then(function () { if (vu === attenteN) rendreScene(); }); return; }
    var n = nuit(), m = q('.cui-meubles'), html = '', p;
    var sombre = sombreIci();
    el.classList.toggle('nuit', sombre);
    assortir(sombre);
    affame(!!etat && !occupe && !edition && faim() < FAIM_BASSE);
    var fen = el.querySelectorAll('.cui-fen');
    var f = poses.fenetre || 'fenetre', bf = boite('fenetre', f);
    [].forEach.call(fen, function (im) {
      var fs = IMG + MEUBLES[f][sombre ? 'nuit' : 'img'] + '.webp'; if (im.getAttribute('src') !== fs) im.src = fs;
      im.style.cssText = rect(bf, 0);
      var gr = /^etagere-grande/.test(poses['mur-moyen-1']) ? boite('mur-moyen-1', poses['mur-moyen-1']) : null;
      if (gr) {   /* la grande étagère passe devant la fenêtre (même de nuit, où la fenêtre est dessinée au-dessus) : la fenêtre est découpée selon sa forme */
        var ms = 'linear-gradient(#000,#000),url(' + IMG + MEUBLES[poses['mur-moyen-1']].img + '.webp)';
        im.style.setProperty('-webkit-mask-image', ms); im.style.setProperty('mask-image', ms);
        im.style.setProperty('-webkit-mask-size', '100% 100%,' + gr.w + 'px ' + gr.h + 'px'); im.style.setProperty('mask-size', '100% 100%,' + gr.w + 'px ' + gr.h + 'px');
        var mp = '0 0,' + (gr.x - bf.x) + 'px ' + (gr.y - bf.y) + 'px';
        im.style.setProperty('-webkit-mask-position', mp); im.style.setProperty('mask-position', mp);
        im.style.setProperty('-webkit-mask-repeat', 'no-repeat'); im.style.setProperty('mask-repeat', 'no-repeat');
        im.style.setProperty('-webkit-mask-composite', 'xor'); im.style.setProperty('mask-composite', 'exclude');
      }
      im.classList.toggle('moderne', f !== 'fenetre'); im.classList.toggle('sel', edition && ou === 'fenetre');
    });
    /* 22 déc (bug signalé) : les images restent en place d'un rendu à l'autre. Les recréer vidait la pièce le temps de les redessiner. */
    var ordre = Object.keys(PLACES), avant = {}, rang = m.firstChild;
    [].forEach.call(m.children, function (e) { var k = e.getAttribute('data-k'); if (k) avant[k] = e; });
    function garde(k, balise) {   /* l'élément déjà là, sinon un neuf ; mis à son rang seulement s'il n'y est pas */
      var e = avant[k]; delete avant[k];
      if (!e) { e = document.createElement(balise); e.setAttribute('data-k', k); }
      if (e === rang) rang = e.nextSibling; else m.insertBefore(e, rang);
      return e;
    }
    ordre.forEach(function (pl) {
      var me = poses[pl]; if (!me || !etat || pl === 'fenetre' || !possible(pl)) return;
      var b = boiteVue(pl, me);
      if (/^sol|^chaise/.test(pl)) { var om = garde('o-' + me, 'i'); om.className = 'cui-ombre'; om.style.cssText = 'left:' + b.x + 'px;top:' + (b.y + b.h - 8) + 'px;width:' + b.w + 'px'; }
      var im = garde('m-' + me, 'img'), src = IMG + MEUBLES[me].img + '.webp';
      im.className = 'cui-m' + (edition && !choisi && pl === ou ? ' sel' : ''); im.setAttribute('data-m', me); im.alt = MEUBLES[me].nom;
      if (im.getAttribute('src') !== src) im.src = src;
      im.style.cssText = 'left:' + b.x + 'px;top:' + b.y + 'px;width:' + b.w + 'px;height:' + b.h + 'px' + miroir(pl);
    });
    while (rang) { var suite = rang.nextSibling; m.removeChild(rang); rang = suite; }
    placerTaches(); lueurs();
    /* le plat choisi attend sur la table (par terre devant Yam si elle est rangée) */
    var img = q('.cui-plat'), d = PLATS.filter(function (x) { return x.id === plat; })[0];
    if (d && d.img && !occupe) {
      var t = placeRole('table'), bt = t ? boite(t, poses[t]) : null;
      var neuf = img.hasAttribute('data-d') && img.getAttribute('data-d') !== d.id;
      img.src = IMG + d.img + '.webp'; img.hidden = false; img.setAttribute('data-d', d.id);
      if (neuf && img.animate) img.animate([{ transform: 'translateY(-16px) scale(1.35)', opacity: 0 }, { transform: 'translateY(0) scale(.92)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'ease-out' });
      var so = bt ? MEUBLES[poses[t]].pose : { k: 0.62 };
      var cx = bt ? bt.x + bt.w / 2 + so.x : 260, bas = bt ? bt.y + so.y : 616;
      img.style.width = (54 * so.k) + 'px'; img.style.height = (56 * so.k) + 'px';
      img.style.left = (cx - 27 * so.k) + 'px'; img.style.top = (bas - 56 * so.k) + 'px';
    } else { img.hidden = true; if (!d) img.setAttribute('data-d', ''); }
    q('.cui-nuit').classList.toggle('sans-lampe', !placeRole('lampe'));
    /* édition : toucher une place (vides marquées +) ; en glissant, voile et places possibles */
    var dessus = q('.cui-dessus'); html = '';
    if (edition && choisi) {
      html += '<div class="cui-voile"></div>';
      placesPour(choisi).forEach(function (pl) {
        if (pl === placeDe(choisi) || (g && pl === g.cote)) return;
        var b = boite(pl, poses[pl] || choisi);   /* place occupée : le cadre entoure le meuble qui y est */
        html += '<button type="button" class="cui-place" data-p="' + pl + '" aria-label="Poser ici" style="' + rect(b, 6) + '"></button>';
      });
      if (g && g.cote) autresCotes(g.cote).forEach(function (x) { html += '<button type="button" class="cui-place" data-p="' + x + '" aria-label="Échanger" style="' + rect(boiteCote(x), 6) + '"></button>'; });
      var ici = placeDe(choisi);
      if (ici) html += '<img class="cui-m cui-choisi" alt="" src="' + IMG + MEUBLES[choisi].img + '.webp" style="' + rect(boite(ici, choisi), 0) + miroir(ici) + '">';
    } else if (edition) {
      if (ou && !possible(ou)) ou = null;
      ordre.forEach(function (pl) {
        if (!possible(pl)) return;
        var me = poses[pl] || PLACES[pl].defaut, b = boite(pl, me || PLACES[pl].ok[0]);
        if (!me && /^sol-(petit|moyen)$/.test(pl)) b = { x: PLACES[pl].x - 31, y: PLACES[pl].y - 62, w: 62, h: 62 };
        html += '<button type="button" class="cui-zone' + (me ? '' : ' vide') + (pl === ou ? ' sel' : '') + '" data-a="zone" data-p="' + pl + '" aria-label="' + (me ? MEUBLES[me].nom : 'Place vide') + '" style="' + rect(b, 0) + '">' + (me ? '' : '+') + '</button>';
      });
      if (ou && ou !== 'fenetre' && poses[ou]) {
        var bi = boite(ou, poses[ou]);
        html += '<button type="button" class="cui-x" data-a="retirer" aria-label="Retirer" style="left:' + Math.min(W - 34, bi.x + bi.w - 10) + 'px;top:' + Math.max(bi.y - 22, (48 - vue.y) / vue.k) + 'px">' + I.croix + '</button>';
      }
    }
    if (!edition && !choisi) ordre.forEach(function (pl) {   /* hors édition : toucher une assise y fait asseoir Yam (re-toucher : elle se relève) */
      var me = poses[pl]; if (!me || ASSISES.indexOf(me) < 0 || !possible(pl)) return;
      html += '<button type="button" class="cui-siege" data-a="assoir" data-p="' + pl + '" aria-label="' + (assis === pl ? 'Se lever' : 'S\'asseoir') + '" style="' + rect(boiteVue(pl, me), 0) + '"></button>';
    });
    dessus.innerHTML = html;
    rendrePense();
  }
  /* envie d'un plat absent de la barre : Yam y pense, en bulle de BD (dans la barre, le plat porte déjà son cœur) */
  var penseT = 0, penseN = 0;
  function penser(p) {   /* par moments seulement (5 s toutes les 30 s) ; le temps où Yam parle ne compte pas */
    p.hidden = penseN >= 10;
    if (!el.classList.contains('parle')) penseN = (penseN + 1) % 60;
    suivre();
    penseT = setTimeout(penser, 500, p);
  }
  function rendrePense() {
    var p = q('.cui-pense'), d = !edition && envie();
    if (!d || favoris().indexOf(d.id) >= 0) { clearTimeout(penseT); penseT = 0; p.hidden = true; return; }
    p.firstChild.src = IMG + d.img + '.webp'; p.setAttribute('aria-label', 'Envie de ' + d.nom);
    if (!penseT) { penseN = 0; penser(p); }
  }
  var vue = { y: 0, k: 1 };   /* placement de la scène (ajuster) : la croix reste sous la barre du haut */
  function rect(b, plus) {   /* au moins 44 px pour le doigt */
    var w = Math.max(44, b.w + plus * 2), h = Math.max(44, b.h + plus * 2);
    var g = b.x + b.w / 2 - w / 2, d = Math.min(W - 3, g + w);   /* le cadre reste dans la pièce */
    g = Math.max(3, g); w = d - g;
    return 'left:' + g + 'px;top:' + (b.y + b.h / 2 - h / 2) + 'px;width:' + w + 'px;height:' + h + 'px';
  }

  /* entête, barre du haut et zone sûre de l'iPhone (peinte par <html>) de la même couleur */
  function assortir(sombre) {
    var page = document.getElementById('mzlPage'); if (page) page.classList.toggle('cui-sombre', sombre);
    document.documentElement.toggleAttribute('data-yam-cui', sombre);
  }

  function vignette(d, action, plus) {
    var clos = d.id && ferme(d), veut = envie();
    if (veut && veut.id === d.id) plus += ' envie';
    return '<button type="button" class="cui-d' + plus + (clos ? ' ferme' : '') + '" data-a="' + action + '" data-d="' + d.id + '">' +
      '<span class="rd">' + (d.img ? '<img alt="" src="' + IMG + d.img + '.webp">' : I.assiette) + (clos ? '<u>' + I.cadenas + '</u>' : '') + (/ fav/.test(plus) ? '<i>' + I.coche + '</i>' : '') + (/ envie/.test(plus) ? '<b>' + I.coeur + '</b>' : '') + '</span>' +
      '<span class="nm">' + d.nom + '</span>' +
      '<span class="px">' + (clos ? 'Niv. ' + d.niv : d.prix ? d.prix + ' ' + I.piece : 'Gratuit') + '</span></button>';
  }
  /* plats mis en avant (4 au plus), communs au couple (l'ancienne liste du téléphone sert tant que rien n'est enregistré) */
  function favoris() {
    var f = etat && etat.favoris;
    if (!Array.isArray(f)) { try { f = JSON.parse(localStorage.getItem('yam_cui_favoris_' + cid()) || 'null'); } catch (e) {} }
    f = (Array.isArray(f) ? f : ['bouillie', 'soupe']).filter(function (id) { var d = platDe(id); return d && !ferme(d); });
    return f.slice(0, FAVORIS);   /* aucun favori : la barre montre les prochains plats */
  }
  function basculer(d) {
    if (!etat) return;
    var f = favoris(), i = f.indexOf(d.id);
    if (ferme(d)) { toast('Au niveau ' + d.niv); return; }
    if (i >= 0) f.splice(i, 1);
    else { if (f.length >= FAVORIS) { toast(FAVORIS + ' favoris au plus'); return; } f.push(d.id); }
    etat.favoris = f;
    rpc('patate_favoris', { p_liste: f }).catch(function () { toast('Changement non enregistré'); charger(); });
    if (f.indexOf(plat) < 0) plat = null;
    rendre();
  }

  function rendreBas() {
    var bas = q('.cui-bas'), html = '', ouvert = !!q('.cui-grille');   /* déjà là : pas de nouvelle entrée (ça clignotait) */
    if (!edition || piece()) {
      var f = Math.round(faim());
      /* ce que rapportera le plat choisi (gain : mêmes valeurs que patate_nourrir) ; rien au-dessus de 90, le repas serait refusé */
      var choix = platDe(plat);
      var apercu = etat && !occupe && choix && !ferme(choix) && !repu() ? Math.min(choix.gain + (envie() === choix ? ENVIE_PLUS : 0), 100 - f) : 0;
      html = '<div class="cui-rang">' +
          '<div class="cui-jauge ' + (f >= 60 ? 'plein' : f < FAIM_AILLEURS ? 'bas' : 'moyen') + '" role="meter" aria-label="Faim" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + f + '">' + I.faim + '<span><i style="width:' + f + '%"></i>' + (apercu ? '<u style="left:' + f + '%;width:' + apercu + '%"></u>' : '') + '</span></div>' +
          '<button type="button" class="cui-nourrir' + (repu() ? ' repu" aria-disabled="true' : '') + '" data-a="nourrir"' + (occupe || !etat || (!plat && !repu()) ? ' disabled' : '') + '>Nourrir</button>' +
        '</div><div class="cui-panneau cui-plats">';
      var fav = favoris(), avant = PLATS.filter(function (d) { return fav.indexOf(d.id) >= 0; });
      /* toujours 4 places : les places libres montrent les prochains plats à débloquer */
      avant = avant.concat(PLATS.filter(ferme).sort(function (a, b) { return a.niv - b.niv; }).slice(0, FAVORIS - avant.length));
      avant.forEach(function (d) { html += vignette(d, 'plat', d.id === plat ? ' on' : ''); });
      /* plat tout juste débloqué : « Tous » clignote avec NEW, puis le plat dans la grille */
      var neufs = lire('neufs') || [];
      if (menu) ecrire('tousNeuf', 0);   /* « Tous » : vu dès la liste ouverte ; le plat garde NEW jusqu'à ce qu'on le touche */
      html += '<button type="button" class="cui-d' + (lire('tousNeuf') ? ' neuf tous' : '') + '" data-a="menu"><span class="rd">' + I.plus + '</span><span class="nm">Tous</span></button></div>';
      if (menu) {
        html += '<div class="cui-panneau cui-grille' + (ouvert ? ' deja' : '') + '"><div class="cui-tete"><b>Mes favoris</b><button type="button" data-a="menu">OK</button></div><div class="cui-tous">';
        PLATS.forEach(function (d) { html += vignette(d, 'favori', (fav.indexOf(d.id) >= 0 ? ' fav' : '') + (neufs.indexOf(d.id) >= 0 ? ' neuf' : '')); });
        html += '</div></div>';
      }
    } else {
      html = '<div class="cui-panneau cui-objets">';
      html += '<div class="cui-barre"><span>' + (ou ? '' : 'Touche l’objet à changer') + '</span><button type="button" data-a="menu" class="cui-tout"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z"/></svg>Tous les objets</button></div>';
      if (ou) {
        var bouton = function (m) {
          var o = MEUBLES[m], ici = (poses[ou] || PLACES[ou].defaut) === m;
          var table = role(m) === 'table' ? placeRole('table') : null;
          var pris = !ici && (!!placeDe(m) || (!!table && table !== ou));   /* posé ailleurs, ou une table déjà dans la pièce */
          return '<button type="button" class="cui-o' + (ici ? ' on' : '') + '" data-a="objet" data-m="' + m + '"' + (pris ? ' disabled' : '') + ' aria-label="' + (pris ? 'Déjà posé' : o.nom) + '">' +
            '<span class="rd"><img alt="" src="' + IMG + o.img + '.webp">' + (ici ? '<i>' + I.coche + '</i>' : '') + (PREMIUM.indexOf(m) >= 0 ? '<u class="cui-cour">' + COURONNE + '</u>' : '') + '</span></button>';
        };
        var objets = rangees(PLACES[ou].ok);
        if (PLACES[ou].ok.indexOf('table') < 0) html += '<div class="cui-liste" data-z="' + ou + '">' + objets.map(bouton).join('') + '</div>';
        else {   /* au sol : les tables et les plans sur deux lignes, comme dans « Mes objets » */
          html += '<div class="cui-mes">';
          GROUPES.filter(function (gr) { return gr[1] === 'sol-grand-1'; }).forEach(function (gr) {
            html += '<div class="cui-gr"><em role="img" aria-label="' + gr[0] + '">' + gr[2] + '</em><div data-z="' + ou + gr[0] + '">' +
              objets.filter(function (m) { return (role(m) === 'table') === (gr[3] === 'table'); }).map(bouton).join('') + '</div></div>';
          });
          html += '</div>';
        }
      }
      html += '</div>';
      if (menu) {   /* tous les objets d'un coup : toucher en met un dans la pièce */
        html += '<div class="cui-panneau cui-grille' + (ouvert ? ' deja' : '') + '"><div class="cui-tete"><b>Objets</b><span class="cui-onglets">' + [['', 'Standard'], ['or', COURONNE + 'Premium']].map(function (t) { return '<button type="button" class="' + t[0] + '" data-a="onglet" data-v="' + t[0] + '" aria-pressed="' + (premium === !!t[0]) + '">' + t[1] + '</button>'; }).join('') + '</span><button type="button" data-a="menu">OK</button></div><div class="cui-mes">';
        GROUPES.forEach(function (gr) {   /* par zone de pose */
          var liste = gr[1] === 'sol-petit' ? PLACES[gr[1]].ok.concat('chaise', 'chaise-bois') : PLACES[gr[1]].ok;
          html += '<div class="cui-gr"><em role="img" aria-label="' + gr[0] + '" title="' + gr[0] + '">' + gr[2] + '</em><div data-z="' + (premium ? 'p' : '') + gr[0] + '">';
          /* rien à vendre ni à débloquer pour l'instant : des silhouettes cadenassées tiennent la place */
          if (gr[1] === 'sol-grand-1') liste = liste.filter(function (m) { return (role(m) === 'table') === (gr[3] === 'table'); });
          liste = liste.filter(function (m) { return (PREMIUM.indexOf(m) >= 0) === premium; });
          rangees(liste).forEach(function (m) {
          var o = MEUBLES[m], ici = !!placeDe(m) || (m === 'fenetre' && !poses.fenetre), sans = !ici && !placesPour(m).length;
          html += '<button type="button" class="cui-o' + (ici ? ' on' : '') + '" data-a="mettre" data-m="' + m + '"' + (sans ? ' disabled' : '') + ' aria-label="' + (sans ? (role(m) === 'chaise' ? 'Sans table' : 'Sans plan') : o.nom) + '">' +
            '<span class="rd"><img alt="" src="' + IMG + o.img + '.webp">' + (ici ? '<i>' + I.coche + '</i>' : '') + '</span></button>';
          });
          if (premium) html += (FUTURS[gr[0]] || FUTURS.Sol).slice(liste.length).map(function (d) { return '<span class="cui-o cui-futur" role="img" aria-label="Bientôt"><span class="rd"><svg viewBox="0 0 48 36" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="' + d + '"/></svg><u>' + I.cadenas + '</u></span></span>'; }).join('');
          html += '</div></div>';
        });
        html += '</div></div>';
      }
    }
    var places = {};   /* les lignes gardent leur défilement d'un rendu à l'autre */
    [].forEach.call(bas.querySelectorAll('[data-z]'), function (r) { places[r.className + r.getAttribute('data-z')] = r.scrollLeft; });
    bas.innerHTML = html;
    [].forEach.call(bas.querySelectorAll('[data-z]'), function (r) { r.scrollLeft = places[r.className + r.getAttribute('data-z')] || 0; });
    if (piece()) piece().bas(bas);
  }
  function rendre() {
    if (!el || !ouverte || (g && g.actif)) return;
    el.classList.toggle('edition', edition);
    q('.cui-solde b').textContent = etat ? etat.pieces : '';
    montrerNiveau(q('.cui-niv'));
    var c = q('.cui-crayon');
    c.classList.toggle('ok', edition);
    c.innerHTML = edition ? I.coche + 'Valider' : I.crayon;
    c.setAttribute('aria-label', edition ? 'Terminer' : 'Modifier la pièce');
    rendreScene(); rendreBas(); rendrePaliers(); ajuster(); direEnvie();
  }
  function proche() { return !!etat.xpSuite && (etat.xp - etat.xpDebut) / (etat.xpSuite - etat.xpDebut) >= 0.8; }
  function montrerNiveau(nv) {
    nv.hidden = !etat;
    if (!etat) return;
    var g = el && el.contains(nv) && !xpJoue ? lire('gain_niv') : null;   /* au salon, la bulle ne s'ouvre pas : pas de clignotement */
    if (g && ouverte && !gagneT) gagneT = setTimeout(function () { gagneT = 0; if (!ouverte) return; ecrire('gain_niv', null); if (etat) montrerNiveau(q('.cui-niv')); }, GAGNE_DUREE);
    nv.classList.toggle('gagne', !!g);
    nv.classList.toggle('proche', !g && proche());
    nv.querySelector('b').innerHTML = g ? 'Niv. ' + (+g.n) + ' : +' + (+g.p) + I.piece : 'Niv. ' + etat.niveau;
    nv.querySelector('i').style.width = (etat.xpSuite ? Math.max(0, Math.min(100, ((xpAnim === null ? etat.xp : xpAnim) - etat.xpDebut) / (etat.xpSuite - etat.xpDebut) * 100)) : 100) + '%';
  }
  var envieDite = '';
  function direEnvie() {   /* une bulle quand l'envie apparaît (et à chaque retour dans la cuisine) */
    var d = !occupe && !edition && !menu && q('.cui-paliers').hidden && envie();
    if (!d || envieDite === d.id || !q('.cui-bulle').hidden || favoris().indexOf(d.id) < 0) return;   /* hors barre : la pensée suffit */
    envieDite = d.id;
    bulle(niveau() < ENFANT ? d.nom + '… miam ! 😋' : 'Envie de ' + d.nom.toLowerCase() + ' ! 🤤', 4500);
  }
  function ajuster() {   /* la scène garde les proportions des maquettes ; tout est placé depuis le haut (piège iOS) */
    if (!el || !ouverte) return;
    if (piece()) { piece().cadrer(); placerBulle(); return; }
    var sb = parseFloat(getComputedStyle(el).paddingBottom) || 0;
    var w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    var haut = h - sb - 160, k = Math.max(0.55, Math.min(w / W, (haut - 44) / 443, 1.4));   /* 205 (haut des objets) à 648 */
    var x = (w - W * k) / 2, y = haut - 648 * k;
    vue.y = y; vue.k = k;
    [].forEach.call(el.querySelectorAll('.cui-scene'), function (sc) { sc.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')'; });
    el.style.setProperty('--sol', Math.round(y + 450 * k) + 'px');
    el.style.setProperty('--plinthe', Math.round(7 * k) + 'px');
    el.style.setProperty('--latte', Math.round(40 * k) + 'px');
    var lp = placeRole('lampe');   /* halo de nuit : sous la lampe */
    el.style.setProperty('--hx', Math.round(x + (lp ? px(lp) : 196) * k) + 'px');
    el.style.setProperty('--hy', Math.round(y + 380 * k) + 'px');
    el.style.setProperty('--hr', Math.round(360 * k) + 'px');
    q('.cui-bas').style.top = (edition ? h - sb - 162 : haut) + 'px';
    placerBulle();
  }
  /* 22 déc (demande utilisateur) : la bulle suit Yam assise (même décalage que son emplacement), sans sortir de l'écran ; la queue reste au-dessus de sa tête */
  var bulleDx = 0, bulleDy = 0;
  /* nouvelle pièce : la bulle et la pensée suivent sa tête à chaque image, tant qu'elles sont là */
  var suivi = 0;
  function suivre() { if (piece() && !suivi) suivi = requestAnimationFrame(pasSuivi); }
  function pasSuivi() {
    suivi = 0; var p = q('.cui-pense'); if (!ouverte || (q('.cui-bulle').hidden && p.hidden)) return;
    placerBulle(); suivre();
  }
  function placerBulle() {
    var tete = piece() && piece().tete(), b = q('.cui-bulle');
    if (tete) { var p = q('.cui-pense'); p.style.transform = 'translate(' + Math.min(el.clientWidth - 92, tete[0]).toFixed(1) + 'px,' + tete[1].toFixed(1) + 'px)'; if (b.hidden) return; }
    var w = el.clientWidth, but = tete ? tete[0] : w / 2 + bulleDx * vue.k, m = b.offsetWidth / 2 + 8, x = Math.max(m, Math.min(w - m, but));
    b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(tete ? Math.max(b.offsetHeight + 70, tete[1] - 14) : vue.y + (448 + bulleDy) * vue.k) + 'px';
    b.style.setProperty('--queue', Math.round(but - x) + 'px');
  }

  /* ---------- glisser-déposer (édition) : un meuble de la pièce ou de la liste, lâché sur une place ---------- */
  var g = null, finGlisse = 0;
  /* fenêtre, horloge et lampe : glissées sur la case d'une autre, elles échangent leur place */
  function autresCotes(pl) { return ['fenetre', 'mur-petit', 'plafond'].filter(function (x) { return x !== pl; }); }
  function boiteCote(pl) { return boite(pl, poses[pl] || PLACES[pl].defaut || PLACES[pl].ok[0]); }
  function point(e) {   /* position du doigt dans le repère 393 x 852 */
    var r = q('.cui-dessus').parentNode.getBoundingClientRect(), k = r.width / W || 1;
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
  }
  function dans(p, b, m) { return p.x >= b.x - m && p.x <= b.x + b.w + m && p.y >= b.y - m && p.y <= b.y + b.h + m; }
  function prendre(e) {
    if (piece()) return;
    if (g && g.actif) return;
    g = null; if (!edition || e.isPrimary === false) return;
    var t = e.target, c = t.closest ? t.closest('.cui-o, .cui-x, .cui-haut, .cui-bas') : null, m = null, p = point(e), pl, ici = null;
    if (c) { if (c.classList.contains('cui-o') && !c.disabled && !t.closest('.cui-grille')) m = c.getAttribute('data-m'); }
    else for (pl in PLACES) { var me = poses[pl] || PLACES[pl].defaut; if (me && dans(p, boite(pl, me), 0)) { m = me; ici = pl; } }   /* le dernier = le plus devant (miel sur le plan) */
    if (m && !(c && MEUBLES[m].fixe)) g = { m: m, id: e.pointerId, x: e.clientX, y: e.clientY, p: p, liste: !!c, actif: false, cote: ici === 'fenetre' || ici === 'plafond' || (ici === 'mur-petit' && !c) ? ici : null };
  }
  function cibleSous(p) {   /* place visée : celle dont le cadre contient le doigt, la plus proche */
    if (g.cote) return autresCotes(g.cote).filter(function (x) { return dans(p, boiteCote(x), 10); })[0] || null;
    var mieux = null, dist = 1e9, ici = placeDe(g.m);
    placesPour(g.m).forEach(function (pl) {
      if (pl === ici) return;
      var b = boite(pl, poses[pl] || g.m), d = Math.hypot(p.x - b.x - b.w / 2, p.y - b.y - b.h / 2);
      if (dans(p, b, 10) && d < dist) { dist = d; mieux = pl; }
    });
    return mieux;
  }
  function tirer(e) {
    if (!g || e.pointerId !== g.id) return;
    var p = point(e), o = MEUBLES[g.m], tl = taille(g.m);
    if (!g.actif) {
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 8) return;   /* simple toucher : le clic habituel */
      /* depuis la liste rapide : de côté on la fait défiler, vers le haut on tire l'objet */
      if (g.liste && Math.abs(e.clientX - g.x) >= Math.abs(e.clientY - g.y)) { g = null; return; }
      try { el.setPointerCapture(g.id); } catch (x) {}
      var ici = g.cote || placeDe(g.m), b = ici && !g.liste ? boite(ici, g.m) : null;
      g.dx = b ? g.p.x - b.x : tl.w / 2; g.dy = b ? g.p.y - b.y : tl.h / 2;
      choisi = g.m; rendre(); g.actif = true;
      var avant = q('.cui-choisi'); if (avant) avant.style.opacity = '.35';
      var x = q('.cui-x'); if (x) x.hidden = true;
      g.img = document.createElement('img'); g.img.className = 'cui-m cui-glisse'; g.img.alt = '';
      g.img.src = IMG + o.img + '.webp'; g.img.style.width = tl.w + 'px'; g.img.style.height = tl.h + 'px';
      q('.cui-dessus').appendChild(g.img);
    }
    g.img.style.left = (p.x - g.dx) + 'px'; g.img.style.top = (p.y - g.dy) + 'px';
    var vise = cibleSous(p);
    [].forEach.call(el.querySelectorAll('.cui-place'), function (z) { z.classList.toggle('vise', z.getAttribute('data-p') === vise); });
  }
  function lacher(e) {
    if (!g || e.pointerId !== g.id) return;
    var fait = g.actif, vise = fait && e.type === 'pointerup' ? cibleSous(point(e)) : null, m = g.m, cote = g.cote;
    g = null; if (!fait) return;
    finGlisse = Date.now();
    if (vise && cote) { echanger(cote, vise); ou = null; }
    else if (vise) { poser(vise, m); ou = vise; }
    choisi = null; rendre();
  }

  /* ---------- actions ---------- */
  function clic(e) {
    var b = e.target.closest ? e.target.closest('[data-a]') : null;
    e.stopPropagation();
    if (Date.now() - finGlisse < 350) return;   /* le clic qui suit un glissement */
    if (menu && !e.target.closest('.cui-grille') && !(b && b.getAttribute('data-a') === 'menu')) { menu = false; rendreBas(); }   /* toucher ailleurs referme */
    var pal = q('.cui-paliers');
    if (!pal.hidden && !e.target.closest('.cui-paliers') && !(b && /^(niveaux|argent)$/.test(b.getAttribute('data-a')))) paliers(false);
    if (!b && edition && ou && !e.target.closest('.cui-bas')) { ou = null; rendre(); return; }   /* toucher ailleurs referme */
    if (!b || !el.contains(b)) return;
    var a = b.getAttribute('data-a');
    if (a === 'niveaux' || a === 'argent') { var v = a === 'argent' ? 'argent' : 'niv'; menu = false; rendreBas(); paliers(pal.hidden || panneau !== v, v); return; }
    if (a === 'aide') { aide = !aide; rendrePaliers(); return; }
    if (a === 'onglet') { premium = !!b.getAttribute('data-v'); rendreBas(); return; }
    if (a === 'menu') { menu = !menu; premium = false; bulle(''); rendreBas(); return; }
    if (a === 'favori') { var id = b.getAttribute('data-d'); ecrire('neufs', (lire('neufs') || []).filter(function (x) { return x !== id; })); basculer(platDe(id)); rendreBas(); return; }
    if (a === 'assoir') { if (occupe || edition) return; var pa = b.getAttribute('data-p'); var ma = assis === pa ? null : poses[pa]; direAssise(ma); asseoir(ma ? pa : null); return; }
    if (a === 'edition') { if (assis) asseoir(null, true); menu = false; edition = !edition; choisi = null; ou = null; bulle(''); rendre(); if (!edition) { finEdition(); suivreAssise(true); } return; }
    if (a === 'plat') {
      var d = platDe(b.getAttribute('data-d'));
      if (ferme(d)) { toast('Au niveau ' + d.niv); return; }
      plat = plat === d.id ? null : d.id; rendre(); return;
    }
    if (a === 'nourrir') { nourrir(); return; }
    if (a === 'net') { nettoyer(b); return; }
    if (a === 'zone') { var z = b.getAttribute('data-p'); ou = ou === z ? null : z; rendre(); return; }
    if (a === 'objet') { var mo = b.getAttribute('data-m'); if (ou) poser(ou, mo); if (/^etagere-grande/.test(mo)) ou = 'mur-moyen-1'; rendre(); return; }   /* la grande étagère prend la 1re place : le menu reste ouvert sur elle */
    if (a === 'mettre') { mettre(b.getAttribute('data-m')); rendre(); return; }
    if (a === 'retirer') { if (ou && poses[ou]) retirer(poses[ou]); rendre(); }
  }
  /* ---------- assise (22 déc) : toucher une assise, Yam y est posée en fondu (pas de déplacement) ; hauteur fixe pour toutes ---------- */
  var ASSISES = ['pouf-creme', 'fauteuil-rose', 'fauteuil-bois', 'pouf-bois', 'tabouret', 'tabouret-campagne'], assis = null, assiseVue = null, assisT = 0, ASSIS_BAS = 42;   /* ASSIS_BAS : ligne des pieds au-dessus du bas de l'assise ; « assise » dans MEUBLES = la sienne (tabourets, plus hauts) */
  /* 22 déc (demande utilisateur) : assise COMMUNE au couple, comme les meubles : ligne « assis » de patate_meubles = 'assis-' + l'assise, ou 'assis-debout'.
     Toujours réécrite, jamais supprimée : le temps réel prévient l'autre. assisM : assise enregistrée ; assisN : celle affichée ; assisV, assisE : écritures faites, en cours. */
  var assisM = null, assisN = null, assisV = 0, assisE = 0, premier = false, fondus = [];
  function direAssise(m) {
    assisM = m || null; assisV++; assisE++;
    sb2Upsert('patate_meubles', { couple_id: cid(), place: 'assis', meuble: 'assis-' + (m || 'debout'), updated_at: new Date().toISOString() })
      .then(function (ok) { if (!ok) throw new Error('refus'); assisE--; })
      .catch(function () { assisE--; toast('Changement non enregistré'); if (ouverte && !occupe) charger(); });
  }
  function suivreAssise(vite) {   /* met Yam comme enregistré */
    if (!ouverte || edition || occupe || !etat || !q('.cui-slot #p3dCanvas')) return;
    asseoir(assisM ? placeDe(assisM) : null, vite);
  }
  function finEdition() { if (assisM && etat && !placeDe(assisM)) direAssise(null); }   /* assise retirée de la pièce : debout pour les deux */
  function boiteVue(pl, m) {   /* 22 déc (demande utilisateur) : l'assise occupée vient au milieu de l'écran avec Yam, et retourne à sa place quand elle se lève */
    var b = boite(pl, m); if (pl === assiseVue) b.x = YAM_X - b.w / 2;
    return b;
  }
  function posteAssise(pl) {
    var s = q('.cui-slot'), b = pl && poses[pl] ? boiteVue(pl, poses[pl]) : null;
    s.classList.toggle('assise', !!b); s.style.left = s.style.top = '';
    var x0 = s.offsetLeft, y0 = s.offsetTop;
    s.style.left = b ? (b.x + b.w / 2) + 'px' : ''; s.style.top = b ? (b.y + b.h - (MEUBLES[poses[pl]].assise || ASSIS_BAS) - 199 + 0.5) + 'px' : '';
    bulleDx = b ? s.offsetLeft - x0 : 0; bulleDy = b ? s.offsetTop - y0 : 0; placerBulle();
  }
  function asseoir(pl) {   /* pl : place de l'assise, ou null pour se lever. vite : sans fondu */
    var vite = arguments[1], p3 = window.yamP3d, s = q('.cui-slot');
    if (pl === assis) return;
    assis = pl; assisN = pl ? poses[pl] : null; clearTimeout(assisT);
    var bouge = [assiseVue, pl];   /* les assises qui changent de place : même fondu que Yam */
    function fondu(vers) { bouge.forEach(function (x) { var im = x && poses[x] && q('.cui-meubles [data-m="' + poses[x] + '"]'); if (im && im.animate) [im, im.previousElementSibling].forEach(function (e) { fondus.push(e.animate([{ opacity: 1 - vers }, { opacity: vers }], { duration: 220, fill: vers ? 'none' : 'forwards' })); }); }); }
    function fait() { fondus.forEach(function (a) { a.cancel(); }); fondus = []; assiseVue = pl; posteAssise(pl); if (p3 && p3.assise) p3.assise(!!pl, true); s.style.opacity = ''; rendreScene(); }
    if (vite || !s) { s.style.transition = ''; fait(); return; }
    s.style.transition = 'opacity .22s'; s.style.opacity = '0'; fondu(0);
    assisT = setTimeout(function () { fait(); s.style.opacity = '0'; void s.offsetWidth; s.style.opacity = '1'; fondu(1); assisT = setTimeout(function () { s.style.transition = ''; s.style.opacity = ''; }, 260); }, 240);
  }
  function nourrir(offert) {   /* offert : plat du jour du four (nouvelle pièce) */
    if (assis !== assiseVue) { setTimeout(nourrir, 260, offert); return; }   /* elle s'assoit ou se lève : attendre la fin du fondu ; assise, elle mange assise */
    var d = platDe(plat);
    if (occupe || !etat || !d || ferme(d)) return;
    if (repu()) { bulle(phraseRepas('plein'), 2500); return; }
    occupe = true; affame(false); bulle(''); rendreBas();
    var depart = q('.cui-plat');
    rpc('patate_nourrir', { p_plat: d.id }).then(function (r) {
      etat.faim = r.faim; etat.t = maintenant(); etat.pieces = r.pieces;
      if (r.envie) { etat.envie = null; envieDite = ''; if (favoris().indexOf(d.id) < 0) plat = null; }   /* le plat de l'envie quitte la barre */
      if (!r.ok) {
        occupe = false; rendre();
        if (r.raison === 'pieces') toast('Pas assez de pièces');
        else if (r.raison === 'niveau') toast('Au niveau ' + d.niv);
        else bulle(phraseRepas('plein'), 2500);
        return;
      }
      (piece() ? piece().manger : manger.bind(null, depart))(function () {
        occupe = false; if (piece()) plat = null;
        reagir(d, r.envie || offert);
        if (r.gagne > 0) gain(r.gagne, null, true);
        rendre(); setTimeout(charger, 2500);   /* XP, niveau et cadeau de pièces */
      });
      rendreBas(); q('.cui-solde b').textContent = r.pieces;
    }).catch(function (e) {
      occupe = false; rendre(); toast((e && e.message) || 'Connexion impossible');
    });
  }
  function manger(img, fin) {   /* le plat va à la bouche, trois bouchées */
    if (!img.animate || img.hidden) { fin(); return; }
    var dx = YAM_X - 27 - parseFloat(img.style.left), dy = YAM_PIEDS - 52 + bulleDy - parseFloat(img.style.top);   /* bulleDy : assise, la bouche est plus haut */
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
    if (window.yamP3d && window.yamP3d.manger) window.yamP3d.manger();
    a.onfinish = function () { s.classList.remove('mache'); img.classList.remove('devant'); img.hidden = true; fin(); };
  }
  function reagir(d, comble) {
    var p3 = window.yamP3d;
    if (p3) {
      if (comble && p3.joie) p3.joie();
      else if (!d.prix && p3.jouer) { p3.jouer('regard_bas'); setTimeout(function () { p3.jouer('expr_sourire'); }, 1100); }
      else if (p3.joie) p3.joie();
    }
    bulle(phraseRepas(d.prix || comble ? 'bon' : 'simple'));
  }
  /* réactions aux repas : repas simple, bon plat, plus faim. Jamais deux fois de suite la même */
  var REPAS_BEBE = {
    simple: ['Miam… 🙂', 'Mmh… miam 😊', 'Areu ! 🥰', 'Gou gou 🙂', 'Ba… miam 😋', 'Mmh… merci 🥰'],
    bon: ['Miam miam ! 😍', 'Mmmh ! 🤤', 'Encore ! 😋', 'Ouiii miam ! 🥳', 'Areu areu ! 🥰', 'Bon bon ! 😍'],
    plein: ['Pouf… 😌', 'Non non 🙂', 'Dodo… 😴', 'Ventre plein 😌'] };
  var REPAS_ENFANT = {
    simple: ['Merci ! 🙂', 'Ça cale un peu 😊', 'Merci pour le repas 🥰', 'C’est déjà ça 😌', 'Mon ventre dit merci 😊', 'Petit repas, gros merci 🥰', 'Ça fait du bien 🙂'],
    bon: ['Trop bon ! 🤤', 'Je me régale ! 😍', 'Tu cuisines trop bien 🥰', 'C’est délicieux ! 😋', 'Mon ventre est content 😊', 'Encore meilleur que prévu ! 🤩', 'Merci, j’adore ! 🥰', 'Miam, quel festin ! 🥳'],
    plein: ['Je n’ai plus faim 😌', 'Mon ventre est plein 😊', 'Plus une miette ! 😌', 'Je vais exploser ! 😅'] };
  var repasDit = '';
  function phraseRepas(s) {
    var l = (niveau() < ENFANT ? REPAS_BEBE : REPAS_ENFANT)[s].filter(function (t) { return t !== repasDit; });
    return (repasDit = l[Math.floor(Math.random() * l.length)]);
  }
  /* phrases de faim (écrites ici) : jamais deux fois de suite la même */
  var FAIM_BEBE = ['Miam… mmh ! 😢', 'Faim… 😢', 'Miam miam ? 🥺', 'Ventre… ouin 😢', 'Mmh… miam ! 🥺', 'Areu… miam ? 😢',
    'Gou… miam ? 🥺', 'Ba… faim 😢', 'Ouin… miam 😢', 'Mimi miam ? 🥺'];
  var FAIM_ENFANT = ['J’ai faim 😢', 'J’ai trop faim… 😩', 'Mon ventre gargouille ! 🥺', 'On mange bientôt ? 🥺', 'Je meurs de faim 😭',
    'Mon ventre est tout vide 😢', 'C’est l’heure du repas ? 🍽️',
    'J’ai un petit creux 😋', 'Tu me fais à manger ? 🥺'];
  var faimDite = '';
  function phraseFaim() {
    var l = (niveau() < ENFANT ? FAIM_BEBE : FAIM_ENFANT).filter(function (t) { return t !== faimDite; });
    faimDite = l[Math.floor(Math.random() * l.length)];
    return faimDite;
  }
  /* pendant le gargouillis, Yam le dit de temps en temps : au 2e, puis tous les 3 à 5 (un toutes les 5 s) */
  var avantFaim = 1;
  function gargouille(e) {
    if (e.animationName !== 'cui-onde' || !e.target.matches('.o1.g')) return;
    if (--avantFaim > 0 || !q('.cui-bulle').hidden) return;
    avantFaim = 3 + Math.floor(Math.random() * 3);
    var veut = envie();
    if (veut && favoris().indexOf(veut.id) >= 0) { envieDite = ''; direEnvie(); return; }
    bulle(phraseFaim(), 2800);
  }
  function bulle(t, duree, fete) {
    if (!el) return;
    if (t && !fete) { if (fetePrevue()) return; if (panneau2()) { enAttente = [t, duree]; veiller2(); return; } }
    var b = q('.cui-bulle'); clearTimeout(bulleT);
    b.textContent = t; b.hidden = !t; if (t) { placerBulle(); suivre(); } el.classList.toggle('parle', !!t);   /* la pensée s'efface tant que Yam parle */
    if (t) bulleT = setTimeout(function () { b.hidden = true; el.classList.remove('parle'); }, duree || 5000);
  }
  /* XP : une grosse étoile « +n XP » surgit, file en arc avec une traînée, éclate sur la bulle dont la barre s'allonge et se remplit */
  var xpAnim = null, xpVue = null, remplitT = 0, xpJoue = false, gagneT = 0;
  var GAGNE_DUREE = 60000;   /* la bulle « niveau gagné » s'éteint seule, même sans toucher */
  function gainXp(n, depuis) {
    var ici = lieu(), nv = ici.querySelector('.cui-niv'), c = ici.querySelector('.cui-eclats'), i;
    if (!c.animate || (window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches)) { xpAnim = null; montrerNiveau(nv); return; }
    xpAnim = depuis; xpJoue = true; clearTimeout(remplitT); montrerNiveau(nv);   /* l'XP passe devant « niveau gagné » le temps de l'animation */
    var p = c.getBoundingClientRect(), r = nv.getBoundingClientRect();
    var tx = r.left + r.width / 2 - p.left, ty = r.top + r.height / 2 - p.top, sx = p.width / 2, sy = p.height * 0.48;
    function pos(x, y, e, a) { return 'translate(' + x + 'px,' + y + 'px) scale(' + e + ') rotate(' + a + 'deg)'; }
    function vol(cl, texte, retard, taille, fini) {
      var e = document.createElement('i'); e.className = cl; e.textContent = texte; c.appendChild(e);
      e.animate([{ transform: pos(sx, sy, 0, -40), opacity: 0 }, { transform: pos(sx, sy, 1.25 * taille, 8), opacity: 1, offset: 0.2 },
        { transform: pos(sx, sy, taille, 0), opacity: 1, offset: 0.5 }, { transform: pos(sx - 100, sy - 20, 0.8 * taille, -12), opacity: 1, offset: 0.72 },
        { transform: pos(tx, ty, 0.3 * taille, 0), opacity: 1 }], { duration: 1900, delay: retard, easing: 'ease-in-out', fill: 'both' })
        .onfinish = function () { if (e.parentNode) e.parentNode.removeChild(e); if (fini) fini(); };
    }
    for (i = 1; i <= 10; i++) vol('cui-etoile' + (i % 2 ? ' p' : ''), '', 45 * i, 1.6 - i * 0.1);
    vol('cui-xp', '+' + n + ' XP', 0, 1, function () {
      eclats(nv); xpAnim = null; nv.classList.add('remplit'); clearTimeout(remplitT);
      setTimeout(function () { if (etat) montrerNiveau(nv); }, 250);
      remplitT = setTimeout(function () { nv.classList.remove('remplit'); xpJoue = false; if (etat) montrerNiveau(nv); }, 2400);
    });
  }
  /* gain : pièces qui jaillissent puis filent dans la bulle, le compte monte à chaque arrivée.
     deja : le montant affiché compte déjà le gain */
  function gain(n, ou, deja, depart) {
    var ici = lieu(), cible = ici.querySelector(ou || '.cui-solde'), xp = ou === '.cui-niv', c = ici.querySelector('.cui-eclats'), txt = xp ? null : cible.querySelector('b');
    var fin = txt ? (+txt.textContent || 0) + (deja ? 0 : n) : 0, k = Math.min(Math.max(n, 1), 12), arrives = 0, i;
    if (!c.animate || (window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches)) { if (txt) txt.textContent = fin; return; }
    if (txt) txt.textContent = fin - n;
    var p = c.getBoundingClientRect(), r = (cible.querySelector('svg') || cible).getBoundingClientRect();
    var tx = r.left + r.width / 2 - p.left, ty = r.top + r.height / 2 - p.top, sx = depart ? depart[0] : p.width / 2, sy = depart ? depart[1] : p.height * 0.5;
    function pos(x, y, e) { return 'translate(' + x + 'px,' + y + 'px) scale(' + e + ')'; }
    for (i = 0; i < k; i++) {
      var e = document.createElement('i'); e.className = 'cui-vole' + (xp ? ' xp' : ''); if (!xp) e.innerHTML = I.piece; c.appendChild(e);
      var mx = sx + Math.random() * 140 - 70, my = sy + Math.random() * 90 - 45;
      e.animate([{ transform: pos(sx, sy, 0.2), opacity: 0 }, { transform: pos(mx, my, 1.25), opacity: 1, offset: 0.3 },
        { transform: pos(mx, my - 8, 1.1), opacity: 1, offset: 0.45 }, { transform: pos(tx, ty, 0.75), opacity: 1 }],
        { duration: 1100, delay: i * 90, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'both' }).onfinish = function (ev) {
          var m = ev.target.effect.target; if (m.parentNode) m.parentNode.removeChild(m);
          arrives++; if (txt) txt.textContent = fin - n + Math.round(n * arrives / k);
          cible.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' });
        };
    }
  }

  /* ---------- salon : même barre du haut (niveau, pièces, « Modifier » : js/app-salon.js) ---------- */
  var salon = null;
  function barreSalon(hote) {
    if (!salon) {
      salon = document.createElement('div'); salon.id = 'cuiSalon';
      salon.innerHTML =
        '<div class="cui-haut">' +
          '<div class="cui-niv" hidden><b></b><span><i></i></span></div>' +
          '<div class="cui-solde" aria-label="Pièces">' + I.piece + '<b></b></div>' +
          '<button type="button" class="cui-rond cui-crayon" aria-label="Modifier la pièce">' + I.crayon + '</button>' +
        '</div><div class="cui-eclats" aria-hidden="true"></div>';   /* le niveau n'ouvre rien ici : les paliers du salon montreront les objets de décoration */
    }
    if (salon.parentNode !== hote) hote.appendChild(salon);
    salon.hidden = false;
    rendreSalon();
  }
  /* plante arrosée, poissons nourris (js/app-salon.js) : le serveur compte le soin une seule fois pour le couple ; les pièces partent de l'objet, puis l'XP */
  function soin(quoi, attente, objet) {
    var fin = Date.now() + attente;
    rpc('patate_soin', { p_quoi: quoi }).then(function (r) {
      if (!r || !r.ok) return;
      setTimeout(function () {
        if (!veille || !salon || !etat) return;   /* parti du salon : tout est relu à l'écran suivant */
        var c = salon.querySelector('.cui-eclats').getBoundingClientRect(), b = objet.getBoundingClientRect(), depuis = r.xp - r.gagne_xp;
        etat.pieces = r.pieces; etat.xp = r.xp; etat.niveau = r.niveau; etat.xpDebut = r.xp_debut; etat.xpSuite = r.xp_suite; xpAnim = Math.max(depuis, r.xp_debut);
        rendreSalon(); gain(r.gagne, null, true, [b.left + b.width / 2 - c.left, b.top + b.height / 2 - c.top]);
        setTimeout(function () { if (veille) gainXp(r.gagne_xp, xpAnim); else xpAnim = null; }, 1700);
      }, Math.max(0, fin - Date.now()));
    }).catch(function (e) { console.warn('[salon] soin', e && e.message); });
  }
  function crayonSalon(on) {
    var c = salon && salon.querySelector('.cui-crayon'); if (!c) return;
    c.classList.toggle('ok', on); c.innerHTML = on ? I.coche + 'Valider' : I.crayon; c.setAttribute('aria-label', on ? 'Terminer' : 'Modifier la pièce');
  }
  function rendreSalon() {
    if (!salon) return;
    salon.querySelector('.cui-solde b').textContent = etat ? etat.pieces : '';
    montrerNiveau(salon.querySelector('.cui-niv'));
  }

  /* ---------- salon : le ventre gargouille aussi (mêmes traits, mains et grimace), sans ouvrir la cuisine ---------- */
  var veille = null, veilleT = null;
  function veiller(slot) {   /* slot : où est Yam dans le salon ; null = arrêter */
    clearInterval(veilleT);
    if (veille) { veille.classList.remove('faim'); if (window.yamP3d && window.yamP3d.faim) window.yamP3d.faim(false); }
    veille = slot || null;
    if (salon) salon.hidden = true;
    if (!ouverte) assortir(!!veille && sombreIci());
    if (!veille) return;
    suivreTheme();
    barreSalon(veille.closest('.mzl-view'));
    if (!veille.querySelector('.cui-faim')) veille.insertAdjacentHTML('beforeend', GARGOUILLIS);
    regarder();
    veilleT = setInterval(function () { if (!document.hidden) { assortir(sombreIci()); regarder(); } }, 60000);
  }
  function regarder() {   /* la faim vient du serveur : l'autre a pu nourrir Yam */
    var slot = veille; if (!cid()) return;
    rpc('patate_etat').then(function (d) {
      if (veille !== slot) return;
      var t = Date.parse(d.maintenant); decal = t - Date.now();
      etat = { faim: d.faim, t: t, pieces: d.pieces, fuseau: d.fuseau, xp: d.xp || 0, niveau: d.niveau || 1,
        xpDebut: d.xp_debut || 0, xpSuite: d.xp_suite, favoris: d.favoris, envie: d.envie };
      if (window.yamP3dStade) window.yamP3dStade();   /* stade bébé : tenue de la patate limitée */
      var oui = faim() < FAIM_AILLEURS;
      slot.classList.toggle('faim', oui);
      rendreSalon();
      if (window.yamP3d && window.yamP3d.faim) window.yamP3d.faim(oui);
    }).catch(function (e) { console.warn('[cuisine] salon', e && e.message); });
  }

  /* ---------- hors cuisine (Accueil, façade) : mains au ventre, traits, et la faim dite dans la bulle « message du Yam » ---------- */
  var dehorsVu = 0, traits = null, dite = '', diteA = 0, envieTour = false;
  /* 23 déc : bébé sans doudou : le réclame 3 fois par jour au plus (matin, après-midi, soir), à un moment tiré au sort, le même pour les deux téléphones.
     La demande reste (bulle + boutons de l'Accueil) jusqu'à la réponse de l'un des deux : doudou donné, ou refusé.
     Réponse rangée dans la tenue commune (tenue3d, temps réel) : douR = dernière demande réglée, douG = dernière demande où on l'a donné, douJ = journée (de 6 h à 6 h) où le doudou a été mis : à 6 h il est perdu. */
  var DOUDOU = { plages: [[510, 180], [900, 120], [1140, 120]], reveil: 360, pause: 60000, merci: 6000, vol: 720, saut: 500 };   /* plages : [début, durée] en minutes : 8 h 30 - 11 h 30, 15 h - 17 h, 19 h - 21 h ; reveil : 6 h, doudou perdu ; pause : phrase suivante ; le reste en ms */
  var DOU_DEMANDE = ['Doudou ? 🥺', 'Veux doudou… gros câlin doudou ! 🥺', 'Dou… dou ! 😢', 'Ouin… doudou parti ! Veux doudou 😢', 'Areu… doudou ? 🥺'], douDit = '', douProch = 0, douMatin = '', douMerci = 0;
  function douHasard(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; }
  function douJour(ms) { return new Date(ms).toLocaleDateString('sv-SE', { timeZone: etat.fuseau || 'Europe/Paris' }); }   /* AAAA-MM-JJ, à l'heure de la patate */
  function douMn() { var h = new Date(maintenant()).toLocaleTimeString('en-GB', { timeZone: etat.fuseau || 'Europe/Paris', hour12: false }).split(':'); return (+h[0] % 24) * 60 + +h[1]; }
  function douVeille(j) { return new Date(Date.parse(j + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10); }
  function douReveil() { var j = douJour(maintenant()); return douMn() >= DOUDOU.reveil ? j : douVeille(j); }   /* journée de la patate, de 6 h à 6 h */
  window.yamDoudouNuit = function (t) {   /* bébé : doudou d'une journée passée = perdu au réveil ; la demande attend le tirage du matin (tenue lue par js/app-patate3d.js) */
    if (!etat || niveau() >= ENFANT) return t;
    var K = window.yamP3dCatalogue, k = K && douPorte(t), w = k && douReveil(); if (!k || (t.douJ || '') >= w) return t;
    K.enlever(t, k); w = douVeille(w) + '-' + DOUDOU.plages.length; if ((t.douR || '') < w) t.douR = w;
    return t;
  };
  function douTour() {   /* dernière demande dont l'heure est passée : « AAAA-MM-JJ-n » */
    var j = douJour(maintenant()), mn = douMn();
    for (var i = DOUDOU.plages.length - 1; i >= 0; i--) if (mn >= DOUDOU.plages[i][0] + Math.floor(douHasard(cid() + j + i) * DOUDOU.plages[i][1])) return j + '-' + (i + 1);
    return douVeille(j) + '-' + DOUDOU.plages.length;
  }
  function douPorte(t) { var K = window.yamP3dCatalogue; return Object.keys(K.CAT).filter(function (k) { return K.CAT[k].fam === 'doudou' && t[k]; })[0] || null; }
  function douReclame() {   /* la demande en cours, ou null */
    var K = window.yamP3dCatalogue; if (!K || !etat || !window.yamTenueLue || niveau() >= ENFANT) return null;
    var t = K.lire(), n = douTour(); return douPorte(t) || (t.douR || '') >= n ? null : n;
  }
  function douLequel(n) { return [['dou', 'beige'], ['del', 'bleu'], ['del', 'rose']][Math.floor(douHasard(cid() + n + (window.yamP3dCatalogue.lire().douR || '')) * 3)]; }   /* un des trois, au hasard à chaque demande, le même sur les deux téléphones */
  window.yamDoudou = function () { return !!douReclame() && faim() >= FAIM_AILLEURS; };   /* triste tant que personne n'a répondu (js/app-mascotte.js) */
  window.yamDoudouNote = function (av, t) {   /* tenue changée dans la Maison : doudou mis ou enlevé = demande en cours réglée */
    if (!etat || !window.yamP3dCatalogue) return;
    var a = douPorte(av), b = douPorte(t), n;
    if (!a === !b) return;
    if (b) t.douJ = douReveil();
    n = douTour(); if (b && niveau() < ENFANT && window.yamTenueLue && (av.douR || '') < n) t.douG = n;
    if ((t.douR || '') < n) t.douR = n;
  };
  function douRepond(oui) {
    var K = window.yamP3dCatalogue, n = douReclame(); if (!n) return;
    var t = K.lire(), d = douLequel(n); if (oui) K.enfiler(t, d[0], d[1]); else t.douR = n;
    K.ecrire(t); dehors();
  }
  function douMain() {   /* sa main du doudou (à gauche de l'écran) */
    var c = document.getElementById('p3dCanvas'), r = c && c.getBoundingClientRect(); return r && r.width ? [r.left + r.width * .34, r.top + r.height * .64] : null;
  }
  function douCoeurs(x, y, n, d) {   /* petits cœurs qui jaillissent */
    if (!document.body.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (var i = 0; i < n; i++) {
      var a = i / n * 6.283 + Math.random() * .5, l = d * (.65 + Math.random() * .5), t = 11 + Math.random() * 9, e = document.createElement('div');
      e.className = 'dd-coeur'; e.style.cssText = 'left:' + (x - t / 2) + 'px;top:' + (y - t / 2) + 'px;width:' + t + 'px;height:' + t + 'px';
      e.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2 12 2 8a5.300 5.300 0 0 1 10-2.500A5.300 5.300 0 0 1 22 8c0 4-3 7.500-10 13z" fill="' + ['#ff4f7b', '#ff8fa9', '#ffc531'][i % 3] + '" stroke="#fff" stroke-width="2.500" paint-order="stroke"/></svg>';
      document.body.appendChild(e);
      e.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * l + 'px,' + Math.sin(a) * l + 'px) scale(1.1)', opacity: 1, offset: .55 }, { transform: 'translate(' + Math.cos(a) * l * 1.1 + 'px,' + (Math.sin(a) * l + 18) + 'px) scale(.4)', opacity: 0 }], { duration: 750 + Math.random() * 300, easing: 'cubic-bezier(.12,.7,.4,1)' }).onfinish = (function (z) { return function () { z.remove(); }; })(e);
    }
  }
  function douVole(b) {   /* touché : la peluche gonfle, puis saute dans la main de la patate */
    var im = b.querySelector('img'), r = im.getBoundingClientRect(), m = douMain();
    if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
    if (!m || !im.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { douRepond(true); return; }
    var v = im.cloneNode(); v.className = 'dd-vol'; v.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px'; document.body.appendChild(v); b.style.visibility = 'hidden';
    var x = m[0] - r.left - r.width / 2, y = m[1] - r.top - r.height / 2;
    douCoeurs(r.left + r.width / 2, r.top + r.height / 2, 8, 46);
    v.animate([{ transform: 'scale(.86)' }, { transform: 'translateY(-6px) scale(1.45) rotate(-8deg)', offset: .28, easing: 'ease-in-out' }, { transform: 'translate(' + x * .5 + 'px,' + (y * .3 - 14) + 'px) scale(1.25) rotate(-190deg)', offset: .64, easing: 'ease-in' }, { transform: 'translate(' + x + 'px,' + y + 'px) scale(.85) rotate(-360deg)', opacity: 1, offset: .96 }, { transform: 'translate(' + x + 'px,' + y + 'px) scale(.8) rotate(-360deg)', opacity: 0 }], { duration: DOUDOU.vol, easing: 'ease-out' }).onfinish = function () { v.remove(); };
    setTimeout(function () { douRepond(true); }, DOUDOU.vol * .8);
  }
  function douBoutons(on) {
    var b = document.getElementById('homeDoudou'), h = document.querySelector('.gh-bubble'); if (!h) return;
    h.classList.toggle('dd', !!on);
    if (!on) { if (b) b.remove(); return; }
    var d = on && douLequel(on), cle = on + d;
    if (b && (b.dataset.n === cle || b.classList.contains('fait'))) return;   /* demande suivante : autre peluche */
    var im = '<img alt="" draggable="false" src="assets/images/doudou-' + (d[0] === 'del' ? 'del-' + d[1] : 'dou') + '.webp">';   /* la vraie peluche */
    if (b) b.remove(); b = document.createElement('div'); b.id = 'homeDoudou'; b.dataset.n = cle;
    b.innerHTML = '<button type="button" class="dd-oui" aria-label="Donner le doudou">' + im + '</button>' +
      '<button type="button" class="dd-non" aria-label="Pas maintenant">' + im + '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 33L33 7" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M7 33L33 7" stroke="#d8324f" stroke-width="4.200" stroke-linecap="round"/></svg></button>';
    b.addEventListener('click', function (e) {
      var x = e.target.closest('button'); if (!x || b.classList.contains('fait')) return;
      b.classList.add('fait'); if (x.classList.contains('dd-oui')) douVole(x); else { x.classList.add('part'); b.firstChild.classList.add('triste'); setTimeout(function () { douRepond(false); }, 520); }
    });
    h.appendChild(b);
  }
  function douFete() {   /* doudou donné (par moi, ou par l'autre) : joie une fois sur chaque téléphone, le jour même */
    var K = window.yamP3dCatalogue; if (!K || !window.yamTenueLue) return;
    var t = K.lire(), g = t.douG, vu = null; if (!g) return;
    try { vu = localStorage.getItem('yam_doudou_vu'); if (vu === g) return; localStorage.setItem('yam_doudou_vu', g); } catch (e) { return; }
    if (!douPorte(t) || niveau() >= ENFANT || (g.slice(0, 10) !== douJour(maintenant()) && g !== douTour())) return;
    douMerci = Date.now() + DOUDOU.merci; if (window.mascotteSync) window.mascotteSync();
    setTimeout(function () { var m = douMain(); if (m) douCoeurs(m[0], m[1], 12, 70); }, 150);
    setTimeout(function () { if (window.yamP3d && window.yamP3d.joie && window.mascotteHumeur && window.mascotteHumeur() === 'repos') window.yamP3d.joie(); }, DOUDOU.saut);   /* le temps que le doudou arrive dans sa main */
  }
  function doudou(faimOui) {   /* toutes les 3 s sur l'Accueil visible, et à chaque réponse ; rend le texte de la bulle, ou null */
    var n = Date.now(); if (!faimOui) douFete();
    var r = faimOui ? null : douReclame(); douBoutons(r);   /* la faim passe avant */
    if (!r) { douProch = 0; douDit = ''; return !faimOui && n < douMerci ? 'Doudou ! 🥰' : null; }
    if (n >= douProch) {   /* une autre phrase chaque minute */
      var l = DOU_DEMANDE.filter(function (t) { return t !== douDit; }); douDit = l[Math.floor(Math.random() * l.length)]; douProch = n + DOUDOU.pause;
      if (window.mascotteSync) window.mascotteSync();
    }
    return douDit;
  }
  window.yamDoudouMaj = function () { dehors(); };   /* tenue reçue du serveur (js/app-mascotte.js) */
  var sale = false;   /* ménage à faire : pastille du bouton Maison */
  function dehors() {
    if (ouverte || veille || document.hidden || !cid()) { traitsDehors(false); return; }   /* cuisine et salon s'en occupent eux-mêmes */
    var h = document.documentElement, accueil = (h.getAttribute('data-yam-tab') || 'home') === 'home' && !h.hasAttribute('data-yam-settings');
    if (!accueil) return;
    if (Date.now() - dehorsVu > 60000) {
      dehorsVu = Date.now(); if (window.yamSalon && window.yamSalon.lireSoins) window.yamSalon.lireSoins();
      rpc('patate_etat').then(function (d) {
        var t = Date.parse(d.maintenant); decal = t - Date.now();
        etat = { faim: d.faim, t: t, pieces: d.pieces, fuseau: d.fuseau, xp: d.xp || 0, niveau: d.niveau || 1,
          xpDebut: d.xp_debut || 0, xpSuite: d.xp_suite, favoris: d.favoris, envie: d.envie };
        if (window.yamP3dStade) window.yamP3dStade();
        dehors();
      }).then(function () { return rpc('patate_menage'); }).then(function (l) { sale = Array.isArray(l) && l.length > 0; dehors(); }).catch(function (e) { console.warn('[cuisine] accueil', e && e.message); });
    }
    if (!etat) return;
    var mat = douReveil(); if (douMatin && mat !== douMatin && window.yamP3dStade) window.yamP3dStade();   /* 6 h, appli ouverte : le doudou disparaît */
    douMatin = mat;
    var oui = faim() < FAIM_AILLEURS, veut = oui && envie();
    if (window.yamP3d && window.yamP3d.faim) window.yamP3d.faim(oui);
    traitsDehors(oui);
    if (!oui) diteA = 0;
    else if (Date.now() - diteA > 60000) {   /* nouvelle phrase chaque minute ; l'envie d'un plat une fois sur deux */
      diteA = Date.now(); envieTour = !envieTour;
      dite = veut && envieTour ? (niveau() < ENFANT ? veut.nom + '… miam ! 😋' : 'Envie de ' + veut.nom.toLowerCase() + ' ! 🤤') : phraseFaim();
    }
    var dd = doudou(oui), qt = window.yamQuetes ? window.yamQuetes.bulle(!oui && !dd) : null;   /* la faim, le doudou, puis les quêtes */
    if (window.yamQuetes) window.yamQuetes.besoin(oui ? 'manger' : sale ? 'menage' : window.yamSalon && window.yamSalon.aSoigner ? window.yamSalon.aSoigner() : '');
    if (window.yamMsgFaim) window.yamMsgFaim(oui ? dite : dd || qt);
  }
  function traitsDehors(oui) {   /* les traits suivent le canvas de la patate 3D (Accueil ou façade) */
    var c = document.getElementById('p3dCanvas'), p = c && c.parentNode;
    if (traits && (!oui || traits.parentNode !== p)) { if (traits.parentNode) traits.parentNode.classList.remove('faim-dehors'); traits.remove(); traits = null; }
    if (!oui || !p) return;
    if (!traits) { p.insertAdjacentHTML('beforeend', GARGOUILLIS); traits = p.lastChild; traits.classList.add('dehors'); p.classList.add('faim-dehors'); }
    traits.style.left = (c.offsetLeft + c.offsetWidth / 2) + 'px';
    traits.style.top = (c.offsetTop + c.offsetHeight * 0.66) + 'px';
  }
  setInterval(dehors, 3000);

  /* ---------- ouverture / fermeture ---------- */
  function ouvrir(o) {   /* o : hote (la vue du salon), placer3d(el) : pose la patate 3D, false si pas prête */
    veiller(null);
    if (!el) construire(o.hote);
    g = null;
    ouverte = true; plat = null; menu = false; edition = false; choisi = null; ou = null; occupe = false;
    el.classList.add('active'); paliers(false); passage(''); aVisiter = true; xpVue = xpAnim = null; xpJoue = false; clearTimeout(remplitT); clearTimeout(gagneT); gagneT = 0; q('.cui-niv').classList.remove('remplit'); if (salon) salon.querySelector('.cui-niv').classList.remove('remplit');
    var s = piece() ? piece().slot() : q('.cui-slot'), avec3d;
    avec3d = !!(o.placer3d && o.placer3d(s));
    if (piece()) { piece().ouvrir(avec3d); piece().lire(lire('piece') || {}); }
    premier = true; rendre(); suivreAssise(true); charger(); ecouter();
    clearInterval(tick);
    tick = setInterval(function () { if (ouverte && !occupe && !document.hidden) { if (etat && !etat.envie && etat.faim >= ENVIE_FAIM && faim() < ENVIE_FAIM) charger();   /* la faim vient d'arriver : le serveur choisit l'envie */ rendreScene(); suivreAssise(); if (!edition) rendreBas(); } }, 60000);
  }
  function fermer() {
    if (!ouverte) return;
    if (piece()) piece().fermer();
    if (edition) finEdition();
    if (assis) asseoir(null, true);   /* à l'écran seulement : elle sera assise au retour */
    ouverte = false; dehorsVu = 0; clearInterval(tick); taire(); passage(''); bulle(''); clearTimeout(penseT); penseT = 0; avantFaim = 1; envieDite = '';
    el.classList.remove('active'); affame(false);
    assortir(false);
  }
  (function stadeInit(n) {   /* 18 déc : niveau lu au démarrage (Accueil) pour la tenue du stade bébé ; ensuite tenu à jour par charger/regarder */
    if (etat) return; if (!cid()) { if (n < 60) setTimeout(function () { stadeInit(n + 1); }, 2000); return; }
    rpc('patate_etat').then(function (d) { if (etat || !d) return; var t = Date.parse(d.maintenant); decal = t - Date.now();
      etat = { faim: d.faim, t: t, pieces: d.pieces, fuseau: d.fuseau, xp: d.xp || 0, niveau: d.niveau || 1, xpDebut: d.xp_debut || 0, xpSuite: d.xp_suite, favoris: d.favoris, envie: d.envie };
      if (window.yamP3dStade) window.yamP3dStade(); }).catch(function () {});
  })(0);
  window.yamCuisine = { crayon: crayonSalon, soin: soin, maintenant: maintenant, moment: moment, pieces: function () { return etat ? etat.pieces : null; }, ouvrir: ouvrir, fermer: fermer, veiller: veiller, enfant: ENFANT, niveau: niveau, bebe: function () { return !!etat && niveau() < ENFANT; } };
})();
