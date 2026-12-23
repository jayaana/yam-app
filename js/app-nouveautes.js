/* Journal : écran d'ouverture (Nouveautés / Journal intime) et page « Nouveautés » (historique des mises à jour, road map).
   Nouvelle mise à jour = une entrée ajoutée EN TÊTE de MAJ ; images dans assets/nouveautes/. Styles : css/nouveautes.css. */
(function () {
'use strict';

/* o(image, gauche %, bas px, largeur px) ; p(tenue, gauche %, bas px, largeur px) : centrés sur « gauche » */
function o(n, x, b, w, plus) { return '<img src="assets/cuisine/' + n + '.webp" alt="" style="left:' + x + '%;bottom:' + b + 'px;width:' + w + 'px;transform:translateX(-50%);' + (plus || '') + '">'; }
function p(t, x, b, w) { return pat(t, 'left:' + x + '%;bottom:' + (b + 14) + 'px;width:' + Math.round(w * .907) + 'px;transform:translateX(-50%)'); }
/* photo de la patate ; un nom suivi de * est animé : une seule par mise à jour, jamais dans la liste */
function pat(n, st) {
  var f = n.slice(-1) === '*', b = 'assets/nouveautes/' + (f ? n.slice(0, -1) : n), i = '<img class="pat" loading="lazy" src="' + b + (f ? '-film' : '') + '.webp" alt=""' + (st ? ' style="' + st + '"' : '') + '>';
  return f ? '<picture><source media="(prefers-reduced-motion:reduce)" srcset="' + b + '.webp">' + i + '</picture>' : i;
}
function pan(f, h) { return '<div class="pan ' + f + '">' + h + '</div>'; }
function sc(c, h) { return '<div class="sc ' + c + '">' + h + '</div>'; }
var flocons = ''; for (var i = 0; i < 22; i++) { var z = 3 + i % 4; flocons += '<i class="flocon" style="left:' + (i * 37 % 100) + '%;width:' + z + 'px;height:' + z + 'px;top:' + (i * 53 % 97) + '%"></i>'; }

/* meubles : [image, largeur, hauteur] ; k(...) pose [meuble, x, y du bas] à sa vraie place */
var M = { fenetre: ['fenetre-jour', 124, 118], fenC: ['fenetre-campagne-jour', 118, 121], fenK: ['fenetre-contemporain-jour', 99, 118], horloge: ['horloge-chat', 54, 56], tableau: ['tableau-patate', 48, 58], etagere: ['etagere', 105, 51], etaC: ['etagere-campagne', 100, 57], etaK: ['etagere-contemporain', 100, 61], lampe: ['lampe', 46, 84], lamK: ['lampe-contemporain', 52, 75],
  horC: ['horloge-campagne', 50, 50], boules: ['lampe-boules', 38, 86], tapT: ['tapis-tresse', 243, 94], tabC: ['table-campagne', 198, 95], mieC: ['miel-campagne', 27, 31], corb: ['corbeille', 46, 34], pan2: ['panier', 62, 59], tabouC: ['tabouret-campagne', 66, 72],
  plan: ['plan-travail', 114, 90], four: ['plan-four', 148, 90], table: ['table', 164, 93], planC: ['plan-campagne', 124, 90], planK: ['plan-contemporain', 165, 90], tapis: ['tapis-raye', 254, 94], miel: ['pot-miel', 27, 37], panier: ['panier-pommes', 62, 59], tabouret: ['tabouret', 66, 72], sapin: ['sapin', 140, 236], cadeaux: ['cadeaux', 80, 108], rose: ['fauteuil-rose', 118, 130], bois: ['fauteuil-bois', 118, 130], pouf: ['pouf-creme', 112, 95], soupe: ['soupe-douce', 40, 43] };
var TACHE = '<svg viewBox="0 0 48 24"><path d="M8 13c-2-4 3-7 9-6 4-4 13-4 15 0 7-1 12 2 10 6 3 4-3 8-9 6-4 4-14 4-17 0-6 1-11-2-8-6z" fill="#8a4f32" opacity=".6"/><circle cx="4" cy="19" r="2.2" fill="#c98a4b"/><circle cx="44" cy="6" r="2" fill="#c98a4b"/><circle cx="20" cy="12" r="2.6" fill="#e0a862"/><circle cx="31" cy="15" r="1.8" fill="#e0a862"/></svg>',
    TOILE = '<svg viewBox="0 0 72 72" fill="none" stroke="#7a4a3a" stroke-width="1.6" stroke-linecap="round" opacity=".6"><path d="M0 0L70 6M0 0L60 34M0 0L34 60M0 0L6 70M24 2Q18 7 21 12Q13 13 12 21Q7 18 2 24M46 4Q36 13 40 23Q26 27 23 40Q13 36 4 46M66 6Q52 18 57 32Q37 39 32 57Q18 52 6 66"/></svg>';
function kit(z, x, y, l) {   /* z : grossissement ; x, y : coin haut gauche montré */
  return '<div class="kit" style="transform:scale(' + z + ') translate(' + -x + 'px,' + -y + 'px)">' + l.map(function (a) {
    if (a[0] === 'yam' || a[0] === 'assis') {   /* même calcul que .cui-slot : pieds en y */
      var haut = a[0] === 'yam' ? a[3] - 179 : a[3] - 220;
      return (a[0] === 'yam' ? '<i class="omb" style="left:' + (a[2] - 44) + 'px;top:' + (a[3] - 8) + 'px;width:88px"></i>' : '') + pat(a[1], 'left:' + (a[2] - 72) + 'px;top:' + haut + 'px;width:144px');
    }
    if (a[0] === 'svg') return '<div style="left:' + a[2] + 'px;top:' + a[3] + 'px;width:' + a[4] + 'px">' + a[1] + '</div>';
    var m = M[a[0]];
    return '<img src="assets/cuisine/' + m[0] + '.webp" alt="" style="left:' + (a[1] - m[1] / 2) + 'px;top:' + (a[2] - m[2]) + 'px;width:' + m[1] + 'px;height:' + m[2] + 'px">';
  }).join('') + '</div>';
}
function haute(h, c, x) { return '<div class="sc ' + (c || '') + '" style="height:' + h + 'px">' + x + '</div>'; }

/* jauge à deux : même tracé que js/app-coeurs.js */
var ZIG = 'L5.5-8L-5 2L4 13L0 29Z', DG = 'M0 29C-6 24-34 9-34-12C-34-24-26-31-17-31C-9-31-3-26 0-19' + ZIG, DD = 'M0 29C6 24 34 9 34-12C34-24 26-31 17-31C9-31 3-26 0-19' + ZIG, HO = 'M0 29C-6 24-34 9-34-12C-34-24-26-31-17-31C-9-31-3-26 0-19C3-26 9-31 17-31C26-31 34-24 34-12C34 9 6 24 0 29Z';
function pt(i, a) { a = a * Math.PI / 180; return [100 + (i ? 1 : -1) * 92 * Math.sin(a), 100 + 92 * Math.cos(a)]; }
function jauge(g, d, pose, x) {
  var or = g + d === 200, h = '';
  [g, d].forEach(function (v, i) {
    var a = pt(i, 26), e = 26 + 154 * v / 100, b = pt(i, e);
    h += '<path d="M' + pt(i, 26) + 'A92 92 0 0 ' + (i ? 0 : 1) + ' ' + pt(i, 180) + '" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="8" stroke-linecap="round"/><path d="M' + a + 'A92 92 0 0 ' + (i ? 0 : 1) + ' ' + b + '" fill="none" stroke="#fff" stroke-width="7.5" stroke-linecap="round"/>';
    if (!or) h += '<path d="' + (i ? DD : DG) + '" transform="translate(' + b + ') scale(.45)" fill="#fff" stroke="#f3a3ba" stroke-width="3" stroke-linejoin="round"/>';
  });
  if (or) h += '<circle cx="100" cy="8" r="34" fill="#ffe27a" opacity=".55" style="filter:blur(6px)"/><path d="' + HO + '" transform="translate(100 8) scale(.6)" fill="#ffc92c" stroke="#fff" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/>';
  return '<div class="halo" style="left:' + x + '%;top:50%;transform:translate(-50%,-46%) scale(.86)"><svg viewBox="0 0 200 200" style="left:0;top:0;width:200px;overflow:visible">' + h + '</svg>' + pat(pose, 'left:28px;top:-13px;width:144px') + '</div>';
}
var OEIL = '<span class="oeil"><svg viewBox="0 0 24 24"><path d="M1.5 12S5.2 5 12 5s10.5 7 10.5 7S18.8 19 12 19 1.5 12 1.5 12z" fill="#fff" stroke="#8f7f8b" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.9" fill="#8f7f8b"/><circle cx="13.4" cy="10.6" r="1.2" fill="#fff"/></svg></span>';
var FICHES = '<div class="pan accueil"><div class="fiches"><div class="fiche"><div><img class="av" src="assets/images/profil_girl.png" alt="">Elle</div><q>Bonne journée</q><div>Contente</div></div><div class="fiche lui"><div><img class="av" src="assets/images/profil_boy.png" alt="">Lui' + OEIL + '</div><q>Longue journée</q><div>Fatigué</div></div></div></div>';
var DUO = '<div class="pan accueil"><div class="nv-duo"><svg width="70" height="58" viewBox="-4 -5 70 58" style="left:-4px;top:-5px"><circle cx="24" cy="24" r="27" fill="#f3c9b8"/><circle cx="48" cy="30" r="16" fill="#f3c9b8"/><circle cx="24" cy="24" r="24" fill="#fff"/><circle cx="48" cy="30" r="13" fill="#fff"/></svg><img src="assets/images/profil_girl.png" alt="" style="left:2px;top:2px;width:44px;height:44px"><img src="assets/images/profil_boy.png" alt="" style="left:33px;top:15px;width:30px;height:30px;box-sizing:border-box;border:2px solid #fff;box-shadow:0 0 0 3px rgba(60,205,136,.6)"></div></div>';
function vitrine(c, l) { return '<div class="vitrine ' + c + '">' + l.map(function (n) { var x = n.split('|'); return '<img class="' + (x[1] || '') + '" src="assets/' + x[0] + '" alt="">'; }).join('') + '</div>'; }
function cu(l) { return l.map(function (n) { var x = n.split('|'); return 'cuisine/' + x[0] + '.webp' + (x[1] ? '|' + x[1] : ''); }); }

/* un vêtement seul, sans la patate */
function seul(n) { return '<img loading="lazy" src="assets/nouveautes/h-' + n + '.webp" alt="">'; }
function etal(col, l) { return '<div class="etal" style="grid-template-columns:repeat(' + col + ',1fr)">' + l.map(function (n) { return '<div>' + seul(n) + '</div>'; }).join('') + '</div>'; }
/* deux écrans de l'appli côte à côte ; avap : la même page avant et maintenant (écrans d'un couple inventé) */
function ecrans(l) { return '<div class="ecrans">' + l.map(function (e) { return '<div><b>' + e[1] + '</b><img loading="lazy" src="assets/nouveautes/' + e[0] + '.webp" width="520" height="1049" alt=""></div>'; }).join('') + '</div>'; }
function avap(n) { return ecrans([['avant-' + n, 'Avant'], ['apres-' + n, 'Maintenant']]); }
function duo2(f, a, b) { return pan(f, p(a, 25, 0, 200)) + pan(f, p(b, 76, 0, 200)); }
function trio(l) { return '<div class="trio">' + l.map(function (n) { return '<div>' + pat(n) + '</div>'; }).join('') + '</div>'; }
var FL2 = '<svg class="fl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
function evol(n) { return '<div class="evol"><div><img class="des" loading="lazy" src="assets/nouveautes/dessin1.webp" alt="">' + FL2 + '<b>Dessin<small>5 novembre</small></b></div><div><img class="des" loading="lazy" src="assets/nouveautes/dessin2.webp" alt="">' + FL2 + '<b>SVG<small>7 novembre</small></b></div><div>' + pat(n) + '<b>3D<small>20 novembre</small></b></div></div>'; }

var PIECE2 = [['fenC', 84, 318], ['horC', 196, 288], ['boules', 310, 296], ['etaC', 83, 377], ['tapT', 196, 600], ['planC', 83, 497], ['mieC', 55, 418], ['tabC', 292, 497], ['corb', 292, 421], ['tabouC', 46, 625], ['pan2', 332, 625]];
var PIECE = [['fenetre', 84, 318], ['horloge', 196, 288], ['lampe', 310, 294], ['etagere', 83, 372], ['tapis', 196, 600], ['plan', 83, 497], ['miel', 55, 418], ['table', 310, 497]];
var MAJ = [
  { m: 'Décembre', d: '23 décembre', g: 1, t: 'La mise à jour de Noël', r: 'Tenue de Noël, doudous, sapin, sièges, jauge à deux et humeur de l\'autre.',
    img: pan('neige', flocons + o('sapin', 17, 34, 118) + o('cadeaux', 84, 22, 92) + p('noelSalut', 50, 6, 214)),
    intro: 'Noël arrive chez la patate, elle a ses doudous, elle peut enfin s\'asseoir, et l\'Accueil vous rapproche un peu plus.',
    blocs: [
      ['La tenue de Noël', 'Un ensemble rouge, des moufles, des bottes et un bonnet sont dans sa garde-robe. Quand elle porte l\'ensemble, il neige sur l\'Accueil. Disponible à partir du niveau 2.', haute(250, '', pan('neige', flocons + p('noelHabille*', 50, 6, 250))) + haute(110, '', etal(4, ['noe', 'gno', 'cno', 'bno']))],
      ['Les doudous', 'Un ourson et un éléphant, bleu ou rose. Elle serre son doudou contre elle, le berce et le garde quand elle s\'assoit. Son autre main peut tenir la tétine. Ils sont dans sa garde-robe, rubrique « Autre ».', haute(170, '', etal(3, ['douO', 'delB', 'delR'])) + haute(250, 'd2', pan('rose', p('doudouTetine', 25, 0, 232)) + pan('accueil', p('doudouAssis', 76, 0, 232)))],
      ['Le sapin et les cadeaux', 'Deux décorations à poser sur le sol de la cuisine. Les guirlandes du sapin clignotent. Elles sont dans « Objets », onglet Premium.', haute(300, '', kit(.905, 0, 325, PIECE.concat([['cadeaux', 62, 625], ['sapin', 326, 625], ['yam', 'noelSapin', 190, 612]])))],
      ['La patate s\'assoit', 'Pose un pouf, un fauteuil ou un tabouret dans la cuisine, puis touche-le : elle s\'y installe. Elle mange assise, et vous la voyez à la même place sur vos deux téléphones.', haute(240, '', kit(1.25, 55, 450, [['tapis', 196, 610], ['pouf', 62, 612], ['tabouret', 325, 612], ['rose', 196.5, 625], ['assis', 'noelAssis', 196.5, 625]]))],
      ['Décorer la cuisine', 'De nouveaux tapis, lampes, étagères, horloges et tableaux, et des petits objets à poser sur le plan de travail.', haute(230, '', vitrine('', cu(['tapis-berbere|l2', 'tapis-citron|l2', 'lampe-corolle', 'lampe-globes', 'horloge-coeur', 'tableau-fleurs', 'etagere-grande|l2', 'vase-fleurs', 'boite-biscuits'])))],
      ['La jauge à deux', 'Autour de la patate, chacun remplit sa moitié en envoyant des cœurs. Quand les deux sont pleines, elles forment un cœur doré pendant une heure et la patate fait la fête.', haute(220, 'd2', pan('accueil', jauge(80, 45, 'coeurVentre', 25)) + pan('accueil', jauge(100, 100, 'coeurFete', 76)))],
      ['L\'humeur de l\'autre', 'Quand l\'autre change d\'humeur, sa fiche bouge sur l\'Accueil. Touche l\'œil pour dire que tu l\'as vue : l\'autre verra un œil sur sa propre fiche.', haute(180, '', FICHES)],
      ['La patate te console', 'Si l\'autre ne va pas bien, la patate est triste à l\'ouverture de l\'appli. Ensuite, elle te sourit et t\'ouvre les bras.', haute(200, 'd2', pan('accueil', p('triste', 25, 0, 190)) + pan('accueil', p('console', 76, 0, 190)))],
      ['Voir l\'autre en ligne', 'Quand l\'autre est dans l\'appli, sa photo apparaît à côté de la tienne en haut de l\'écran, entourée de vert. Sur l\'Accueil, c\'est écrit sur sa fiche.', haute(170, '', DUO)]],
    plus: ['La fenêtre, l\'horloge et la lampe changent de place en les faisant glisser', 'La cuisine montre l\'XP et les pièces gagnées, et fête chaque niveau', 'La patate bouge les jambes et les mains, assise ou debout', 'Sa feuille est plus verte, se balance et retombe quand elle est triste', 'La patate respire, et ses yeux se remplissent de larmes quand elle est triste', 'Triste, elle se frotte aussi les yeux', 'Elle applaudit quand tu écris ton humeur, quand tu lis celle de l\'autre et quand ta moitié de jauge est pleine', 'Une road map montre la suite de l\'appli'],
    fix: ['La cuisine ne disparaît plus un instant quand la patate s\'assoit', 'Les contours des tables et des fauteuils sont plus propres', 'Les yeux de la patate ne débordent plus quand elle regarde de côté'] },
  { m: 'Décembre', d: '18 décembre', g: 1, t: 'La cuisine et bébé patate', r: 'Une pièce à décorer, des repas, le ménage et une patate toute petite.',
    img: kit(.92, 0, 375, PIECE2.concat([['yam', 'bebeSalut', 196.5, 616]])),
    mini: kit(.92, 0, 445, PIECE2.concat([['yam', 'bebeSalut', 196.5, 616]])),   /* carte de la liste, moins haute */
    intro: 'La maison de la patate a sa première pièce. À vous deux de nourrir la patate, de nettoyer et de décorer.',
    blocs: [
      ['La cuisine', 'Entre dans la Maison et choisis l\'onglet Cuisine. La patate y vit, le jour comme la nuit, et vous voyez la même pièce tous les deux.', haute(360, '', kit(.905, 0, 245, PIECE.concat([['panier', 332, 625], ['tabouret', 46, 625], ['yam', 'coeurVentre', 210, 612]])))],
      ['Les repas', 'La patate a faim au fil de la journée. Choisis un plat pour la nourrir : il y en a 18, qui se débloquent avec les niveaux. Si tu lui donnes le plat dont elle a envie, elle gagne plus.', haute(220, '', '<div class="pan rose">' + p('bebeMange', 24, 0, 206) + '</div><div class="vitrine" style="left:46%;background:none;grid-template-columns:repeat(3,1fr)">' + cu(['soupe-douce', 'puree', 'pizza', 'gateau', 'fraises', 'gaufres', 'lasagnes', 'pasteque', 'crepe']).map(function (n) { return '<img loading="lazy" src="assets/' + n + '" alt="">'; }).join('') + '</div>')],
      ['Le ménage', 'Des taches et des toiles d\'araignée apparaissent. Touche-les pour nettoyer : une tache rapporte 1 pièce, une toile 2 pièces.', haute(220, 'd2', pan('', kit(1.5, 40, 500, [['tabouret', 46, 625], ['svg', TACHE, 72, 555, 62], ['svg', TACHE, 98, 615, 52]])) + pan('', kit(1.5, 160, 225, [['svg', '<div style="transform:scaleX(-1)">' + TOILE + '</div>', 316, 228, 76], ['lampe', 342, 372]])))],
      ['Quatre styles de meubles', 'Classique, moderne, campagne ou contemporain. Touche le crayon pour changer chaque meuble.', haute(230, 'd2', pan('', kit(1.02, -2, 290, [['fenC', 84, 372], ['planC', 83, 497]])) + pan('', kit(1.02, 45, 290, [['fenK', 310, 368], ['planK', 310, 497]])))],
      ['Bébé patate', 'Aux niveaux 1 et 2, la patate est un bébé avec un bonnet et un bavoir, en plusieurs couleurs. Au niveau 3, elle grandit et toute la garde-robe s\'ouvre.', haute(220, 'd2', pan('rose', p('bebeTet2', 25, 0, 200)) + pan('', '<div class="etal" style="left:56%;grid-template-columns:1fr 1fr">' + ['bonC', 'bonB', 'bavC', 'bavR'].map(function (n) { return '<div>' + seul(n) + '</div>'; }).join('') + '</div>'))],
      ['La tétine', 'Bébé patate a toujours sa tétine à la main. De temps en temps, elle la porte à sa bouche et la tète. Vous choisissez sa couleur dans la garde-robe, rubrique « Autre ».', haute(230, '', '<div class="pan rose">' + p('bebeTet', 50, -6, 330) + '</div>') + haute(100, '', etal(4, ['tetR', 'tetB', 'tetJ', 'tetV']))],
      ['La musique', 'Mets-lui un casque blanc ou noir. Quand tu lances une chanson, elle pose les mains dessus et danse sur l\'Accueil.', haute(230, '', '<div class="pan accueil">' + p('casqueNoir*', 50, 0, 220) + '</div>') + haute(130, '', etal(2, ['cqeB', 'cqeN']))]] },
  { m: 'Décembre', d: '12 décembre', g: 1, t: 'La garde-robe', r: 'Des vêtements en 3D et une Maison redessinée.',
    img: pan('accueil', p('defile*', 50, 4, 230)), mini: pan('accueil', p('defile', 50, -4, 180)),
    blocs: [['Habiller la patate', 'Casquette, T-shirt, short, gants et chaussures, chacun en plusieurs couleurs. La tenue est commune : si l\'un la change, l\'autre la voit aussi.', haute(290, '', etal(3, ['casR', 'hauJ', 'shoC', 'ganR', 'chaJ', 'casB', 'hauR', 'shoB', 'ganJ']))],
      ['Toutes les couleurs', 'Mélange les couleurs comme tu veux : tout assorti, ou une couleur différente pour chaque vêtement.', haute(250, 'd2', duo2('rose', 'robeSaut', 'robeMains'))]],
    plus: ['La Maison et le Journal ont un nouveau look', 'Glisser le doigt depuis le bord permet de revenir en arrière', 'La patate se met en pause quand on ne la voit pas, pour économiser la batterie'] },
  { m: 'Novembre', d: '20 novembre', g: 1, t: 'La patate passe en 3D', r: 'Elle bouge et change d\'expression sur l\'Accueil.',
    intro: 'Elle a commencé en dessin animé, puis en SVG. Maintenant, c\'est un vrai personnage en 3D.',
    img: evol('nueSalut*'), mini: evol('nueSalut'),
    blocs: [['Une patate vivante', 'Sur l\'Accueil, elle rit, s\'étonne, se méfie et te regarde. Elle saute de joie quand elle est contente, et devient triste quand la jauge est vide.', haute(230, '', trio(['nueRire', 'nueSurprise', 'nueMefiant'])) + haute(250, 'd2', duo2('accueil', 'nueSaut', 'nueTriste'))]] },
  { m: 'Octobre', d: '31 octobre', g: 1, t: 'Le nouveau look', r: 'Accueil, Jeux, Messages, Musique et Paramètres redessinés.',
    intro: 'Toute l\'appli change de style : des couleurs douces, de grosses lettres rondes et des icônes dessinées à la place des emojis.',
    img: vitrine('trois', ['maison', 'journal', 'boutique', 'surprises', 'events', 'entrer'].map(function (n) { return 'images/game-ui/' + n + '.png'; })),
    blocs: [
      ['L\'Accueil', 'La patate est au centre, avec votre nombre de jours et de grandes icônes autour d\'elle. En dessous, vos deux fiches d\'humeur et le rappel du jour. Le gros bouton « Spam de cœurs » devient un cœur à toucher.', avap('home')],
      ['Les Jeux', 'Chaque jeu a son icône. Quand l\'autre t\'attend dans un jeu, sa tuile s\'illumine et affiche « Viens ! ». Tire la page vers le haut : une plage se cache derrière, de jour ou de nuit.', avap('jeux')],
      ['Les Messages', 'L\'onglet ouvre directement votre conversation, sans passer par une liste. Les bulles sont plus légères, vos deux réactions se regroupent, et l\'heure apparaît en glissant le doigt.', avap('messages')],
      ['La Musique', 'Même fond et mêmes lettres que l\'Accueil et les Jeux. Le lecteur en cours reste dans la carte du haut, et un petit lecteur te suit sur les autres pages.', avap('musique')],
      ['Les Paramètres', 'Une page plus calme, avec des icônes d\'une seule couleur. Touche ta photo en haut de l\'écran : un petit menu s\'ouvre pour aller aux Paramètres, changer de thème ou te déconnecter.', avap('param')],
      ['Le thème sombre', 'Il a été refait en même temps que le clair, page par page. Dans « Apparence », choisis Clair, Sombre ou Auto.', ecrans([['sombre-home', 'Accueil'], ['sombre-jeux', 'Jeux']])]],
    plus: ['Un décor de fond à choisir dans « Apparence » : été ou Noël', 'Une fenêtre d\'humeur plus simple : une catégorie, un visage, un mot', 'Les messages de l\'appli et les confirmations ont le même style partout', 'Le bandeau d\'un événement fait tomber des confettis'],
    fix: ['L\'Accueil ne défile plus dans le vide', 'La barre du bas ne tressaute plus en changeant d\'onglet', 'L\'en-tête est identique sur toutes les pages'] }
];

function ligne(u) { return '<div class="nv-l">' + (u.g ? '<span class="nv-type g">Grande mise à jour</span>' : '<span class="nv-type">Mise à jour</span>') + '<time>' + u.d + '</time></div>'; }
function puces(t, l) { return l ? '<h3>' + t + '</h3><ul>' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : ''; }
function carte(u, i, c) { return '<button type="button" class="nv ' + c + '" data-i="' + i + '">' + sc(c, u.mini || u.img) + '<div class="nv-txt">' + ligne(u) + '<h2>' + u.t + '</h2><p>' + u.r + '</p></div></button>'; }

/* la dernière grande mise à jour est à la une, puis la road map ; les autres suivent par mois */
function pageListe() {
  var une = MAJ.findIndex(function (u) { return u.g; }), mois = '';
  return carte(MAJ[une], une, 'une') +
    '<button type="button" class="route" id="rmOpen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/></svg><span>Road map</span>' + FL2 + '</button>' +
    MAJ.map(function (u, i) {
      if (i === une) return '';
      var m = u.m !== mois ? '<div class="mois">' + (mois = u.m) + '</div>' : '';
      return m + carte(u, i, u.g ? '' : 'petit');
    }).join('');
}
function pageChoix() {
  return '<button type="button" class="nv porte" data-v="appli">' + sc('', MAJ[0].img) + '<div class="nv-txt"><h2>Nouveautés</h2><p>Les mises à jour et la suite</p></div></button>' +
    '<button type="button" class="nv porte" data-v="intime">' + sc('', '<div class="pan rose"><img src="assets/images/game-ui/journal.png" alt="" style="left:50%;top:50%;height:112px;transform:translate(-50%,-50%)"></div>') + '<div class="nv-txt"><h2>Journal intime</h2><p>Vos pages à tous les deux</p></div></button>';
}
function pageMaj(u) {
  return sc('une', u.img) + '<div class="nd-tete">' + ligne(u) + '<h1>' + u.t + '</h1><p>' + (u.intro || u.r) + '</p></div>' +
    u.blocs.map(function (b) { return '<section class="bloc"><h2 class="titre">' + b[0] + '</h2><p>' + b[1] + '</p>' + b[2] + '</section>'; }).join('') +
    (u.plus || u.fix ? '<div class="aussi">' + puces('Et aussi', u.plus) + puces('Corrigé', u.fix) + '</div>' : '');
}

/* ---------- navigation : choix -> liste -> une mise à jour ; Retour remonte d'un cran ---------- */
var vue = null, ou = 'choix';
function montrer(n) {
  ou = n;
  ['choix', 'liste', 'maj'].forEach(function (k) { vue.querySelector('[data-p="' + k + '"]').hidden = k !== n; });
  vue.querySelector('.mz-title').textContent = n === 'choix' ? 'Journal' : 'Nouveautés';
  if (n !== 'maj') vue.querySelector('[data-p="maj"]').innerHTML = '';   /* l'image animée s'arrête */
}
function creer() {
  vue = document.createElement('div'); vue.id = 'nvView';
  vue.innerHTML = '<div class="mz-top"><button type="button" class="mz-back" id="nvBack" aria-label="Retour" style="padding:0;flex:none"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="mz-title"></div></div>' +
    '<div class="nv-liste" data-p="choix">' + pageChoix() + '</div><div class="nv-liste" data-p="liste" hidden></div><div class="nv-liste nd-page" data-p="maj" hidden></div>';
  vue.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'nvBack') { if (ou === 'choix') fermer(); else montrer(ou === 'maj' ? 'liste' : 'choix'); return; }
    if (b.dataset.v === 'intime') { if (window.diaryOpen) window.diaryOpen(); return; }
    if (b.dataset.v === 'appli') {
      var l = vue.querySelector('[data-p="liste"]'); if (!l.firstChild) l.innerHTML = pageListe();
      montrer('liste'); l.scrollTop = 0; return;
    }
    if (b.dataset.i) { var p = vue.querySelector('[data-p="maj"]'); p.innerHTML = pageMaj(MAJ[+b.dataset.i]); montrer('maj'); p.scrollTop = 0; }
  });
  document.body.appendChild(vue);
}
function ouvert() { return !!vue && vue.classList.contains('active'); }
function fermer() {
  if (!ouvert()) return;
  vue.classList.remove('active'); montrer('choix');
  document.documentElement.removeAttribute('data-yam-journal');
  if (typeof haptic === 'function') haptic('light');
}
window.yamJournal = {
  ouvert: ouvert,
  ouvrir: function () {
    if (!yamGetUser()) { showToast('Connecte-toi d\'abord 💕', 'error'); return; }
    if (!vue) creer();
    /* comme le Journal : la page commence sous l'en-tête réel */
    var hd = document.getElementById('yamMainHeader');
    if (hd) vue.style.setProperty('--mz-top', Math.round(hd.getBoundingClientRect().bottom) + 'px');
    document.documentElement.setAttribute('data-yam-journal', '1');
    montrer('choix'); vue.classList.add('active');
    if (typeof haptic === 'function') haptic('light');
  }
};
/* se ferme dès qu'on quitte l'Accueil (Paramètres, autre onglet), comme le Journal intime */
new MutationObserver(function () {
  var h = document.documentElement;
  if (ouvert() && (h.hasAttribute('data-yam-settings') || (h.getAttribute('data-yam-tab') || 'home') !== 'home')) fermer();
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-yam-settings', 'data-yam-tab'] });
})();
