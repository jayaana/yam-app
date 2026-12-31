/* ============================================================
   app-articles.js — catalogue des articles de la boutique : un identifiant par objet, le même dans les deux pièces.
   LE PRIX ET LA LISTE SONT AUSSI CÔTÉ SERVEUR (tables boutique_articles et boutique_poses) : après tout changement, relancer
   outils-patate/sql-boutique.js, qui refait le fichier SQL. Le serveur décide ; ici, c'est pour l'affichage.
   ============================================================ */
(function () {
  'use strict';
  var L = [], par = {};
  /* rayon : meubles, deco, lampes, tapis, murs, ban ; ou : Salon, Cuisine, Partout ; img : image de la vignette */
  function a(id, nom, prix, rayon, ou, img, x) { var o = { id: id, nom: nom, prix: prix, rayon: rayon, ou: ou, img: img }; for (var k in x || {}) o[k] = x[k]; L.push(o); par[id] = o; }
  var S = 'salon/', O = 'objets/', n;
  for (n = 2; n <= 9; n++) a('canape' + n, 'Canapé', 90, 'meubles', 'Salon', S + 'canape' + n);
  for (n = 2; n <= 5; n++) a('tele' + n, 'Télé', 90, 'meubles', 'Salon', S + 'tele' + n);
  for (n = 1; n <= 4; n++) a('etagere' + n, 'Étagère', 90, 'meubles', 'Partout', O + 'etagere' + n + '-face');
  for (n = 1; n <= 6; n++) a('pouf' + n, 'Pouf', 50, 'meubles', 'Partout', O + 'pouf' + n);
  a('pouf7', 'Tabouret', 50, 'meubles', 'Partout', O + 'pouf7'); a('pouf8', 'Fauteuil', 90, 'meubles', 'Partout', O + 'pouf8'); a('pouf9', 'Fauteuil', 90, 'meubles', 'Partout', O + 'pouf9');
  [['table-campagne', 'Table'], ['table-contemporain', 'Table'], ['ilot', 'Table'], ['table-moderne-creme', 'Table'], ['plan-campagne', 'Plan'], ['plan-contemporain', 'Plan'], ['plan-four', 'Four'], ['aromates', 'Aromates']].forEach(function (x) { a(x[0], x[1], 90, 'meubles', 'Cuisine', O + 'cui-' + x[0]); });
  for (n = 1; n <= 3; n++) a('bebe' + n, 'Siège bébé', 90, 'meubles', 'Cuisine', O + 'bebe' + n);
  a('casseroles', 'Casseroles', 50, 'meubles', 'Cuisine', O + 'cui-casseroles');
  a('robot-aspirateur', 'Robot', 120, 'meubles', 'Partout', O + 'cui-robot-aspirateur');
  [['tableau-collines', 'Tableau'], ['tableau-lac', 'Tableau'], ['tableau-champs', 'Tableau'], ['miroir-bois', 'Miroir'], ['miroir-fleur', 'Miroir'], ['horloge-bleue', 'Horloge'], ['horloge-sauge', 'Horloge'], ['horloge-carree', 'Horloge']].forEach(function (x) { a(x[0], x[1], 20, 'deco', 'Partout', O + x[0]); });
  [['horloge-campagne', 'Horloge'], ['horloge-blanche', 'Horloge'], ['horloge-chat', 'Horloge'], ['horloge-soleil', 'Horloge'], ['horloge-coeur', 'Horloge'], ['tableau-fleurs', 'Tableau'], ['tableau-paysage', 'Tableau'], ['tableau-patate', 'Tableau'], ['tableau-coeurs', 'Tableau'], ['tableau-gateau', 'Tableau'], ['affiche', 'Affiche']].forEach(function (x) { a(x[0], x[1], 20, 'deco', 'Partout', O + 'cui-' + x[0]); });
  [['plante-suspendue', 'Plante'], ['farine', 'Farine'], ['miel', 'Miel'], ['ustensiles', 'Ustensiles'], ['mixeur', 'Mixeur'], ['corbeille', 'Corbeille'], ['pommes', 'Pommes'], ['planche', 'Planche'], ['tasses', 'Tasses'], ['bocaux', 'Bocaux']].forEach(function (x) { a(x[0], x[1], 20, 'deco', 'Cuisine', O + 'cui-' + x[0]); });
  for (n = 2; n <= 5; n++) a('aquarium' + n, 'Aquarium', 150, 'deco', 'Salon', S + 'aquarium' + n);
  a('sapin', 'Sapin', 150, 'deco', 'Partout', O + 'cui-sapin', { saison: 1 }); a('cadeaux', 'Cadeaux', 50, 'deco', 'Partout', O + 'cui-cadeaux', { saison: 1 });
  [['cage', 'Cage'], ['boules', 'Boules'], ['contemporain', 'Lampe'], ['globes', 'Globes'], ['corolle', 'Corolle'], ['opale', 'Opale'], ['dome', 'Dôme']].forEach(function (x) { a('lampe-' + x[0], x[1], 50, 'lampes', 'Partout', O + 'cui-lampe-' + x[0]); });
  ['Galets', 'Vagues', 'Arcs', 'Feuilles', 'Festonné', 'Bordé'].forEach(function (x, i) { a('tapis' + (i + 1), x, 50, 'tapis', 'Partout', O + 'tapis' + (i + 1)); });
  ['campagne', 'moderne', 'contemporain'].forEach(function (x) { a('fenetre-' + x, 'Fenêtre', 50, 'murs', 'Cuisine', O + 'cui-fenetre-' + x + '-jour'); });
  (window.yamPapiers ? window.yamPapiers.plus : []).forEach(function (m) { a('mur-' + m.id, m.nom, 50, 'murs', 'Partout', '', { mur: m.id, uni: m.uni }); });
  [['coeurs', 'Cœurs'], ['ruban', 'Ruban'], ['parchemin', 'Parchemin'], ['pancarte', 'Pancarte'], ['ailes', 'Ailes'], ['fleurs', 'Fleurs'], ['pattes', 'Pattes'], ['chien', 'Chien'], ['sieste', 'Chat couché'], ['fleuri', 'Chat fleuri']].forEach(function (x) { a('ban-' + x[0], x[1], 50, 'ban', '', '', { ban: x[0], libre: x[0] === 'coeurs' }); });
  /* tenues complètes : un seul article, toutes les couleurs ; pack : habit (CAT de app-patate3d.js) -> couleur, '*' = la couleur choisie ; plus : habits compris mais pas portés d'office ; kc : l'habit qui donne la liste des couleurs. Côté serveur : genre « tenue » (jamais de ticket) */
  a('tenue-chef', 'Chef', 200, 'tenue', 'Cuisine', '', { ten: 1, long: 'Tenue de chef', photo: 'tenue/tenue-chef', kc: 'vst', pack: { tqu: '*', vst: '*', pch: 'marine', cch: '*' }, plus: ['pcu'] });
  /* habit seul : k = l'habit (CAT), c = sa couleur montrée, toutes comprises ; avec = la tenue qui le contient déjà (l'avoir suffit) */
  a('pantalon-uni', 'Pantalon uni', 60, 'bas', '', '', { photo: 'tenue/pcu_8', k: 'pcu', c: 'marine', avec: 'tenue-chef' });
  /* lots : -20 % sur ce qui manque, en pièces seulement */
  var LOTS = [
    { id: 'lot-cuisine-campagne', nom: 'Cuisine campagne', ou: 'Cuisine', l: ['table-campagne', 'plan-campagne', 'etagere3', 'bebe1', 'pouf7', 'fenetre-campagne', 'lampe-cage', 'tapis6', 'horloge-campagne', 'tableau-paysage', 'miel'] },
    { id: 'lot-cuisine-moderne', nom: 'Cuisine moderne', ou: 'Cuisine', l: ['ilot', 'plan-four', 'aromates', 'bebe2', 'casseroles', 'fenetre-moderne', 'lampe-boules', 'tapis3', 'affiche', 'mixeur', 'plante-suspendue'] },
    { id: 'lot-cuisine-contemporaine', nom: 'Cuisine contemporaine', ou: 'Cuisine', l: ['table-contemporain', 'plan-contemporain', 'etagere2', 'bebe3', 'pouf3', 'fenetre-contemporain', 'lampe-contemporain', 'tapis2', 'horloge-blanche', 'corbeille'] },
    { id: 'lot-salon-campagne', nom: 'Salon campagne', ou: 'Salon', l: ['canape5', 'tele3', 'etagere1', 'tapis5', 'pouf1', 'tableau-champs'] },
    { id: 'lot-salon-moderne', nom: 'Salon moderne', ou: 'Salon', l: ['canape8', 'tele4', 'etagere4', 'tapis1', 'pouf4', 'miroir-bois'] }
  ];
  /* image posée -> article ; '' = gratuit (objets d'origine) */
  function deImage(i) { var k = String(i || '').replace(/^.*\//, '').replace(/\.webp$/, '').replace(/^cui-/, '').replace(/-(face|nue|jour)$/, ''); return par[k] && (/\/cui-[^\/]*$/.test(par[k].img) === /(^|\/)cui-[^\/]*$/.test(i)) ? k : ''; }   /* « cui- » compte : tasses.webp est l'étagère d'origine, cui-tasses.webp un article */
  /* objets possédés : posés par le serveur (js/app-boutique.js) ; tant qu'on ne sait pas, rien n'est caché ni bloqué */
  var eus = null, sur = '';
  function cle() { var u = typeof window.yamGetUser === 'function' && window.yamGetUser(); return u && u.couple_id ? 'yam_btq_eus_' + u.couple_id : ''; }
  function garde() { var k = cle(); if (k && k !== sur) { eus = null; sur = k; try { var t = JSON.parse(localStorage.getItem(k)); if (Array.isArray(t)) { eus = {}; t.forEach(function (x) { eus[x] = 1; }); } } catch (e) {} } return eus; }   /* gardé sur ce téléphone : juste même sans réseau, et jamais celui d'un autre couple */
  var HAB = {}; L.forEach(function (o) { Object.keys(o.pack || {}).concat(o.plus || [], o.k || []).forEach(function (k) { (HAB[k] = HAB[k] || []).push(o.id); }); });   /* habit -> articles qui le donnent */
  window.yamArticles = { liste: L, par: par, lots: LOTS, deImage: deImage,
    posseder: function (t) { sur = cle(); if (sur) try { localStorage.setItem(sur, JSON.stringify(t)); } catch (e) {} eus = {}; t.forEach(function (k) { eus[k] = 1; }); try { document.dispatchEvent(new Event('yam-articles')); } catch (e) {} },
    connu: function () { return !!garde(); },
    /* image d'un modèle -> peut-on le poser ? gratuit, ou acheté */
    libre: function (i) { return this.eu(deImage(i)); },
    habit: function (k) { return !HAB[k] || !!(garde() && HAB[k].some(function (i) { return eus[i]; })); },   /* habit vendu : montré dans le menu Tenue une fois acheté */
    eu: function (id) { return !id || !garde() || !!eus[id] || id === 'ban-coeurs'; } };
})();
