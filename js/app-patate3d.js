/* ============================================================
   app-patate3d.js — patate en 3D de l'Accueil (seule patate de l'Accueil, les photos n'y sont plus)
   Chargée au démarrage : three.js + modèle (assets/patate3d/patate-v8.glb.gz).
   Humeur décidée par js/app-mascotte.js (window.yamP3d.humeur / joie). Bouton « 3D » : panneau de test (un bouton par clip + mesures).
   ============================================================ */
(function () {
  'use strict';
  var KEY = 'yam_patate3d', GLB = 'assets/patate3d/patate-v8.glb.gz';
  var host = null, T = null, S = null, on = false, loading = false, panelOpen = false;
  var M = { gz: 0, raw: 0, tFetch: 0, tUnzip: 0, tParse: 0, tFirst: 0, fps: 0, worst: 0, frames: 0, heap: 0 };
  var btn, panel, stats, canvas, clipBox;
  function lsGet() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function lsSet(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} }
  /* Tenue (9 déc) : accessoires modelés dans Blender (mascotte/patate-blender/accessoires/), un petit fichier chacun, chargé seulement s'il est porté */
  var TENUE_KEY = 'yam_patate3d_tenue', ACC = { cas: 'assets/patate3d/casquette-ourson-v1-l1.glb.gz', casE: 'assets/patate3d/casquette-ourson-envers-v1-l1.glb.gz', gan: 'assets/patate3d/gants.glb.gz', cha: 'assets/patate3d/chaussures-l1.glb.gz', hau: 'assets/patate3d/tshirt-rentre-v1-l1.glb.gz', sho: 'assets/patate3d/short-bouffant-v1-l1.glb.gz', shoN: 'assets/patate3d/short-bouffant-nu-v1-l1.glb.gz', cqe: 'assets/patate3d/casque-l2.glb.gz', bon: 'assets/patate3d/bonnet-pompon-v1.glb.gz', bav: 'assets/patate3d/bavoir-l2.glb.gz', tet: 'assets/patate3d/tetine-l1.glb.gz', noe: 'assets/patate3d/noel-v1-l1.glb.gz', pol: 'assets/patate3d/polo-v1-l1.glb.gz', jea: 'assets/patate3d/jean-v1-l1.glb.gz', jeaN: 'assets/patate3d/jean-nu-v1-l1.glb.gz', jeaT: 'assets/patate3d/jean-ts-v1-l1.glb.gz', hauS: 'assets/patate3d/tshirt-v1-l1.glb.gz', bsk: 'assets/patate3d/basket-v1-l1.glb.gz', cch: 'assets/patate3d/sabot-v1-l1.glb.gz', our: 'assets/patate3d/bonnet-ourson-v1-l1.glb.gz', tqu: 'assets/patate3d/toque-v1-l1.glb.gz', vst: 'assets/patate3d/veste-chef-v1-l1.glb.gz', gno: 'assets/patate3d/gants-noel-v1.glb.gz', bno: 'assets/patate3d/bonnet-noel-v1-l1.glb.gz', cno: 'assets/patate3d/chaussures-noel-v1-l1.glb.gz', dou: 'assets/patate3d/ourson-v1-l2.glb.gz', del: 'assets/patate3d/elephant-v1-l2.glb.gz', deR: 'assets/patate3d/elephant-rose-v1-l2.glb.gz' }, GLTF = null, accObj = {}, accLoad = {}, bruitH = null;
  /* GAMME UNIQUE (26 déc, demande utilisateur) : une seule table de couleurs pour TOUS les objets ; chaque palette en est tirée (nuance : -10 = 10 % plus foncé, 25 = 25 % vers le blanc). Ajouter une couleur = une ligne ici, dans ORDRE, et dans COUL_J / COUL_B / COUL_O. Hors gamme : doudous (couleur dans le fichier), Noël. */
  var GAMME = { blanc: '#ffffff', 'crème': '#f3dcae', jaune: '#ffca2b', rouge: '#ee3a3c', rose: '#ff8db2', sauge: '#92cbca', ciel: '#8cc2f2', bleu: '#3c76c2', marine: '#27457f', vert: '#58b463', kaki: '#99a577' /* t-shirt du modèle d'origine */, gris: '#98a0ad', noir: '#25272f' };
  function nuance(h, k) { return '#' + [1, 3, 5].map(function (i) { var v = parseInt(h.substr(i, 2), 16); v = Math.round(k < 0 ? v * (1 + k / 100) : v + (255 - v) * k / 100); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function gamme(K, plus) { var P = {}; Object.keys(GAMME).forEach(function (c) { P[c] = K.map(function (k) { return typeof k === 'string' ? k : k ? nuance(GAMME[c], k) : GAMME[c]; }).join(','); }); return Object.assign(P, plus); }
  var COUL = gamme([0, -10, 25, -18, -45, -14, 28, '#6b4a1e'], { blanc: '#ffffff,#d8d2c5,#ffffff,#d5d0c6,#8a8378,#dcc293,#e8d3aa,#6b4a1e', noir: '#25272f,#1c1e25,#3a3d48,#16171c,#000000,#5a5e6b,#7d8290,#141414', multi: '#ffc61a,#e0a90f,#ee3a3c,#c92c30,#8c1d22,#1f6fd1,#5f9ae3,#1f6fd1' });   /* casquette : haut, couture, visière, dessous, trait, logo, logo clair, bouton */
  var COUL_GC = gamme([0]), COUL_CH = gamme([0], { multi: '#ffc61a' }); COUL_GC.multi = '#ee3a3c';   /* moufles, chaussures ; poignet, pastille, revers, semelle : DETAIL */
  var COUL_BO = gamme([-1, 7, -14, 10], { multi: '#ffc61a,#ee3a3c,#c92c30,#1f6fd1' });   /* bonnet pompon : corps, revers (plus clair, pour bien le détacher), doublure, pompon */
  var COUL_TE = gamme([0, 25, -8], { blanc: '#ffffff,#ffffff,#e6e3dd', multi: '#1f6fd1,#ffc61a,#ee3a3c' });   /* tétine : bouclier, bouton, anneau */
  var COUL_BV = gamme([0, -6, -6, -22, 12], { blanc: '#ffffff,#f4f1ea,#f4f1ea,#cfcac1,#cfcac1', 'crème': '#f3dcae,#e6c88f,#e6c88f,#c9a766,#d9bd86', noir: '#25272f,#25272f,#25272f,#16171c,#25272f', multi: '#ffffff,#ee3a3c,#1f6fd1,#ffc61a,#1f6fd1' });   /* bavoir : corps, bord cousu, liens, piqûre, imprimé de la bavette */
  var COUL_DO = { beige: '#e3c6a4' }, COUL_DE = { bleu: '#a9bccd', rose: '#eeb7c2' };   /* doudous (23 déc) : couleur portée par la texture du fichier ; éléphant rose = son propre fichier (fC) */
  var COUL_CQ = gamme([0, -13], { blanc: '#f7f5f0,#e2ded5', noir: '#25272f,#3a3d48', multi: '#1f6fd1,#ffc61a' });   /* casque audio : coque, coussinets ; plastique lisse mat */
  var ORDRE = ['blanc', 'crème', 'beige', 'jaune', 'rouge', 'rose', 'sauge', 'ciel', 'bleu', 'marine', 'vert', 'kaki', 'gris', 'noir', 'multi'];   /* menu de la tenue : même ordre de couleurs pour tous */
  /* 12 déc : SYSTÈME DE TENUE par EMPLACEMENTS. Chaque objet du catalogue occupe un ou plusieurs emplacements ; enfiler un objet retire
     seulement ceux qui partagent un de ses emplacements (ex. une salopette ['haut','bas'] retire T-shirt et short, garde casquette, gants...).
     Nouvel objet = une ligne ici (id court, jamais réutilisé ; nouveau fichier = nouvel id ou nouveau nom de fichier). Tenue enregistrée : { id: couleur portée, idC: dernière couleur }. */
  var EMPL = [['tete', 'Tête'], ['oreilles', 'Oreilles'], ['yeux', 'Yeux'], ['haut', 'Haut'], ['bas', 'Bas'], ['poignets', 'Poignets'], ['mains', 'Mains'], ['pieds', 'Pieds']];
  /* menu (js/app-mascotte.js) : ONGLET [id, nom, emplacements qu'il couvre, familles, cartes de familles ?] > FAMILLE (Chapeau, Gants...) > objets.
     Un onglet est grisé quand un objet d'un AUTRE onglet occupe ses emplacements (combi portée -> Haut et Bas grisés). */
  var ONGLETS = [['tete', 'Tête', ['tete', 'yeux', 'oreilles'], ['chapeau', 'lunettes', 'casque'], true], ['haut', 'Haut', ['haut'], ['hauts']], ['bas', 'Bas', ['bas'], ['bas']],
    ['mains', 'Mains', ['mains', 'poignets'], ['gants', 'poignet'], true], ['pieds', 'Pieds', ['pieds'], ['chaussures']], ['autre', 'Autre', [], ['combi', 'bavoir', 'tetine', 'doudou'], true]];
  var FAMILLES = {
    chapeau: { nom: 'Chapeau' }, lunettes: { nom: 'Lunettes', ico: '<circle cx="7" cy="14" r="3.5"/><circle cx="17" cy="14" r="3.5"/><path d="M10.5 14h3M3.6 12.5 5 8.5M20.4 12.5 19 8.5"/>' },
    casque: { nom: 'Casque', ico: '<path d="M4.5 15v-3a7.5 7.5 0 0 1 15 0v3"/><rect x="3" y="14" width="4.5" height="6.5" rx="1.8"/><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.8"/>' },
    hauts: { nom: 'Haut' }, bas: { nom: 'Bas' }, gants: { nom: 'Gants' },
    poignet: { nom: 'Poignet', ico: '<rect x="8" y="7.5" width="8" height="9" rx="2.5"/><path d="M9.6 7.5 10.2 3h3.6l.6 4.5M9.6 16.5l.6 4.5h3.6l.6-4.5M12 10v2.4l1.5 1"/>' },
    chaussures: { nom: 'Chaussures' }, bavoir: { nom: 'Bavoir' }, tetine: { nom: 'Tétine' }, doudou: { nom: 'Doudou' }, combi: { nom: 'Combi', ico: '<path d="M8 3v6.5H6.2L5 21h5.6L12 14l1.4 7H19L17.8 9.5H16V3"/><path d="M8 6.5h8"/>' }
  };
  /* tenue en jean : UNE gamme pour les trois pièces (demande utilisateur, 26 déc : « pas assorties ni rangées dans le bon ordre »). Mêmes noms, même ordre, même teinte : toute couleur a son pareil sur le polo, le jean et les baskets */
  /* bonnet ourson (26 déc) : dôme, revers, doublure, oreilles, nœud ; même gamme que la tenue en jean, plus le sauge de l'image modèle */
  /* casquette ourson (casquette-ourson.py) : tissu, fil, visière et languette, doublure, intérieur des oreilles, museau, nez et yeux, bouton, rayure (vide = uni), oreilles */
  var COUL_CA = {   /* visière toujours d'une autre couleur que le tissu (demande, 26 déc) ; dernier champ : animal = fichier cas-<animal> */
    blanc: '#ffffff,#b9b4aa,#2b2c33,#e4e0d8,#484953,#ffffff,#1c1d22,#2b2c33,,#2b2c33,panda',
    'crème': '#f5dfb2,#b89468,#b98a5c,#d9c08e,#c79d72,#ffffff,#1c1d22,#b98a5c,,#b98a5c,ourson-o',
    jaune: '#f7cf5e,#c99a3c,#e6e4e1,#e3c06a,#ffffff,#ffffff,#5c3826,#e6e4e1,,#f3c550,ourson-j',
    rouge: '#ea4a34,#a82a1c,#e6e4e1,#c93c29,#ffffff,#ffffff,#1c1d22,#e6e4e1,,#d93d2a,renard',
    rose: '#f4b3c4,#d97f99,#ee8fab,#e296ac,#f7c3d0,#ffffff,#1c1d22,#ee8fab,#fdeef2,#f09db5,ourson-o',
    sauge: '#92cbca,#559b9a,#e6e4e1,#74b1b0,#ffffff,#ffffff,#1c1d22,#e6e4e1,,#5fb0ae,koala',
    ciel: '#8fa9cb,#56749f,#2f4870,#6f88ab,#2f4870,#ffffff,#1c1d22,#2f4870,#e6edf6,#2f4870,ourson-o',
    bleu: '#3c76c2,#9cc4f2,#ffca2b,#2c5a98,#3c76c2,#ffffff,#1c1d22,#ffca2b,,#2f66b0,manchot',
    marine: '#27457f,#6f8dc8,#e6e4e1,#1d3463,#e6e4e1,#5674b4,#1c1d22,#e6e4e1,,#27457f,elephant',
    vert: '#58b463,#2f7d43,#e6e4e1,#449e50,#58b463,#ffffff,#1c1d22,#e6e4e1,,#58b463,grenouille',
    kaki: '#a9b486,#6d7850,#7a4f34,#8a9568,#8f6246,#ffffff,#1c1d22,#7a4f34,,#7a4f34,chien',
    gris: '#b9bfc9,#7d8490,#4a4e59,#98a0ad,#f3c3cb,#1d1e23,#3a3d45,#4a4e59,,#adb4bf,souris',
    noir: '#33353e,#6c727d,#e3b550,#25272f,#f2a3b0,#a9afb9,#e3b550,#e3b550,,#33353e,chat',
    multi: '#ee3a3c,#a82226,#1f6fd1,#c92c30,#ffc61a,#ffffff,#1c1d22,#1f6fd1,,#1f6fd1,perroquet' };
  function casAnim(c) { return (COUL_CA[c] || COUL_CA.ciel).split(',')[10]; }
  var casBase = {};   /* casquette nue, une par sens, partagée par tous les animaux */
  var COUL_O = {}; [['blanc', '#ffffff', '#ead9bd'], ['crème', '#f3dcae', '#ffffff'], ['jaune', '#ffca2b', '#ffffff'], ['rouge', '#ee3a3c', '#ffffff'], ['rose', '#ff8db2', '#ffffff'], ['sauge', '#92cbca', '#fff3e0'], ['ciel', '#8cc2f2', '#ffffff'], ['bleu', '#3c76c2', '#ffffff'], ['marine', '#27457f', '#ffffff'], ['vert', '#58b463', '#ffffff'], ['kaki', GAMME.kaki, '#ffffff'], ['gris', '#98a0ad', '#ffffff'], ['noir', '#25272f', '#ffffff']].forEach(function (x) { COUL_O[x[0]] = [x[1], x[1], x[1], x[1], x[2]].join(','); }); COUL_O.multi = '#ffffff,#ffc61a,#ffffff,#1f6fd1,#ee3a3c';
  var COUL_P = gamme([0], { multi: '#ffffff' }),
    COUL_J = { blanc: '#ffffff,#f1ede5', 'crème': '#f3dcae,#e6c88f', jaune: '#ffca2b,#ffdb70', rouge: '#ee3a3c,#f56a69', rose: '#ff8db2,#ffb0ca', sauge: '#92cbca,#b8dfdd', ciel: '#8cc2f2,#b4d8f8', bleu: '#3c76c2,#5b90d4', marine: '#27457f,#3b5c9b', vert: '#58b463,#82ca8a', kaki: GAMME.kaki + ',' + nuance(GAMME.kaki, 25), gris: '#98a0ad,#b7bdc7', noir: '#25272f,#3a3d48', multi: '#1f6fd1,#ffc61a' },
    /* baskets : dessus, empiècement, bord ; puis, si besoin, couture, semelle, bout, chaussette, dessous (tout blanc, tout noir) */
    COUL_B = { blanc: '#ffffff,#f6f4f0,#e6e3dd,#cfcac1,#ffffff,#ffffff,#ffffff', 'crème': '#f3dcae,#e3c186,#b98950', jaune: '#ffca2b,#f7b51c,#ffffff', rouge: '#ee3a3c,#d42a30,#ffffff', rose: '#ff8db2,#f4709c,#ffffff', sauge: '#9ed5d6,#88c8ca,#ffffff', ciel: '#8cc2f2,#6caeea,#ffffff', bleu: '#3c76c2,#2f66b0,#ffca2b', marine: '#27457f,#1f386b,#ffffff', vert: '#58b463,#449e50,#ffffff', kaki: GAMME.kaki + ',' + nuance(GAMME.kaki, -12) + ',#ffffff', gris: '#98a0ad,#828b99,#ffffff', noir: '#2b2c32,#232429,#454852,#8a8e99,#26272c,#2f3037,#25262b,#3a3b42', multi: '#ffc61a,#ee3a3c,#1f6fd1' };
  /* multi : plusieurs couleurs vives sur la même pièce. Polo (choix utilisateur) : corps et manches blancs, col et bande du bas jaunes ; jean : une jambe de chaque couleur */
  var COUL_S = Object.assign({}, COUL_J, { 'crème': '#f3dcae,#f8e7c8', multi: '#1f6fd1,#ffc61a' });   /* short bouffant (26 déc) : même gamme que la tenue en jean, revers un peu plus clair */
  var MULTI = { pol: ['#ffffff', '#ffc61a', '#ffc61a'], jea: ['#1f6fd1', '#ee3a3c', '#ee3a3c'] }, mulU = {};
  function fondPastille(v, c) { return c === 'multi' ? 'conic-gradient(#ee3a3c 0 33.3%,#1f6fd1 0 66.6%,#ffc61a 0)' : /^#ffffff,/.test(v) && GAMME[c] ? GAMME[c] /* tenue de chef : fond blanc, la couleur est celle des détails */ : v.split(',')[0]; }
  function multiMat(m, q) {   /* couleur choisie au pixel près : bords nets, aucun fichier en plus */
    var U = mulU[q] || (mulU[q] = { on: { value: 0 }, c: { value: MULTI[q].map(function (h) { return new T.THREE.Color(h); }) } }), f = m.onBeforeCompile, k = m.customProgramCacheKey, pol = q === 'pol';
    /* patte des boutons (_zone 3) : assise, elle descend sur la bande jaune ; son bas devient jaune aussi */
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uMulK = U.on; sh.uniforms.uMulA = SHORT.k; sh.uniforms.uMulC = U.c;
      sh.vertexShader = (pol ? 'attribute float _zone;uniform float uMulA;' : '') + 'varying float vMul;varying vec3 vMuP;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vMul=' + (pol ? '_zone' : 'position.x-0.0055') + ';vMuP=position;' + (pol ? 'if(_zone>2.5)vMuP.y-=0.0208*uMulA;' : '') + '\n#include <begin_vertex>');
      sh.fragmentShader = 'uniform float uMulK;varying vec3 vMuP;uniform vec3 uMulC[3];varying float vMul;\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse, opacity );\nif(uMulK>0.5)diffuseColor.rgb=' + (pol ? '(vMul<0.5||vMul>2.5)&&vMuP.y<-0.232?uMulC[1]:uMulC[0]' : 'vMul<0.0?uMulC[0]:uMulC[1]') + ';');
      f.call(this, sh);
    };
    m.customProgramCacheKey = function () { return k.call(this) + '|multi' + q; }; m.needsUpdate = true;
  }   /* tenue en jean (25 déc) */
  function ombreCol(m) {   /* 26 déc (« le col arrondi avait plus d'ombre, mieux travaillé ») : ombres peintes du col plat ; _zone = 0.3 au bord du col, 0 à 25 mm (polo.py) */
    var f = m.onBeforeCompile, k = m.customProgramCacheKey, col = m.name === 'hau_col';
    m.onBeforeCompile = function (sh) {
      f.call(this, sh); sh.uniforms.uOmC = SHORT.omb;   /* après le tissu : il recalcule la lumière et effacerait l'ombre */
      sh.vertexShader = (col ? 'attribute float _zone;' : '') + 'varying float vOmC;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vOmC=_zone;\n#include <begin_vertex>');
      sh.fragmentShader = 'uniform float uOmC;varying float vOmC;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '{float z=vOmC>2.5?vOmC-3.0:vOmC,d=(0.3-z)/0.012;' + (col ? 'float o=d<-0.02?0.0:0.56*exp(-max(d,0.0)*0.20)+0.16*exp(-max(d,0.0)*1.6);' : 'float o=z>0.46?0.0:0.95*exp(-max(d,0.0)*0.17);') + 'outgoingLight*=mix(vec3(1.0),vec3(0.36,0.30,0.32),o*uOmC);}\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = function () { return k.call(this) + '|omcol' + col; }; m.needsUpdate = true;
  }
  var COUL_N = { rouge: '#b3101c' };   /* ensemble de Noël (22 déc) : rouge seulement (choix utilisateur) ; blanc, noir et doré viennent du fichier */
  /* 22 déc : accessoires de Noël (demande utilisateur : objets à part, couleur unique). Portés à la place des moufles, chaussures et bonnet (« base », accObj.gan / cha / bon), donc mêmes gestes et mêmes corrections.
     f : fichier à lui (accV) ; sans f, celui de la base recoloré. det : couleur des petites pièces. */
  var N_BL = '#fdfaf7', COUL_NC = { noir: '#211f21' }, COUL_NB = { rouge: '#b3101c,#fdfaf7,#8f0d17,#fdfaf7' };
  var COUL_TQ = gamme(['#ffffff', '#ffffff', '#ebe6de', '#ffffff', 0], { blanc: '#ffffff,#ffffff,#ebe6de,#ffffff,#e6dfd2' }), COUL_VC = gamme(['#ffffff', 0], { blanc: '#ffffff,#e6dfd2' }), COUL_PC = Object.assign({}, COUL_S, { blanc: '#cfc7b9,#cfc7b9', marine: '#2b3a5e,#2b3a5e' }), COUL_CC = gamme([0, -12, -12]); delete COUL_PC.multi; var COUL_PU = Object.assign({}, COUL_PC, { blanc: '#faf9f7,#faf9f7' });   /* tenue de chef */
  var CAT = {   /* nom, emplacements, couleur par défaut, palette, os (vêtement à os raccroché au squelette ; sinon posé sur le corps) */
    cas: { fam: 'chapeau', nom: 'Casquette', empl: ['tete'], def: 'ciel', pal: COUL_CA, f: ACC.cas, fE: ACC.casE, ico: '<path d="M4 15.5C4 10.8 7.6 7 12 7s8 3.8 8 8.5z"/><path d="M12 15.5h8.6c.9 0 1.2 1 .5 1.5-1.1.8-2.9 1.5-4.9 1.5H12"/><path d="M12 7V5.2"/><path d="M12 7c-1.6 2.2-2 5.5-1.6 8.5"/>' },
    hau: { fam: 'hauts', nom: 'T-shirt', empl: ['haut'], def: 'vert', pal: COUL_P /* 26 déc : même gamme que la tenue en jean */, f: ACC.hau, ico: '<path d="M9 4 4 6.5l1.5 4.5 2.5-1V20h8V10l2.5 1L20 6.5 15 4c-.5 1.6-1.6 2.5-3 2.5S9.5 5.6 9 4z"/>', os: 'haut' },
    sho: { fam: 'bas', nom: 'Pantalon' /* « Short » jusqu'au 26 déc */, empl: ['bas'], def: 'crème', pal: COUL_S, f: ACC.sho, fN: ACC.shoN, ico: '<path d="M6.500 3h11c1.700 4.500 2.300 9 1.700 14H13.600L12 9.500 10.400 17H4.800C4.200 12 4.800 7.500 6.500 3z"/><path d="M4.500 17h6.200v3.500H4.500zM13.300 17h6.200v3.500h-6.200zM6 6h12"/>', os: 'short' },
    gan: { fam: 'gants', nom: 'Moufles', empl: ['mains'], def: 'jaune', pal: COUL_GC, f: ACC.gan, ico: '<path d="M9.5 20.5v-2.2C7.3 17 5 14.4 5 12.4c0-1.2 1.3-1.9 2.3-1l1.7 1.6V7a3.5 3.5 0 0 1 7 0v7.4c0 1.6-.8 3-2 3.9v2.2z"/><path d="M9.5 18.3h4.5"/>', os: 'gants' },
    cqe: { fam: 'casque', nom: 'Casque', empl: ['oreilles'], def: 'blanc', pal: COUL_CQ, f: ACC.cqe, ico: '<path d="M4.5 15v-3a7.5 7.5 0 0 1 15 0v3"/><rect x="3" y="14" width="4.5" height="6.5" rx="1.8"/><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.8"/>' },   /* 16 déc : casque-v6, porté tel quel par-dessus la casquette */
    bon: { fam: 'chapeau', nom: 'Bonnet pompon', empl: ['tete'], def: 'crème', pal: COUL_BO, f: ACC.bon, ico: '<path d="M5 16.5c0-5 3.1-8.5 7-8.5s7 3.5 7 8.5z"/><rect x="4" y="16.5" width="16" height="3.5" rx="1.2"/><circle cx="12" cy="5.5" r="2.2"/>' },   /* 18 déc : bonnet du stade bébé (bonnet.py v5) ; famille « bebe » absente des onglets : pas dans le tiroir, porté par la tenue imposée du stade bébé */
    bav: { fam: 'bavoir', nom: 'Bavoir', empl: ['cou'], exclut: ['hau', 'sho'], def: 'crème', pal: COUL_BV, f: ACC.bav, ico: '<path d="M7 4.5v6a5 5 0 0 0 10 0v-6"/><path d="M7 4.5c1 3 2.6 4.5 5 4.5s4-1.5 5-4.5"/>' },   /* 18 déc : bavoir du stade bébé (bavoir.py) ; emplacement « cou » propre, famille « bebe » absente du tiroir */
    tet: { fam: 'tetine', nom: 'Tétine', empl: ['tetine'], def: 'crème', pal: COUL_TE, f: ACC.tet, ico: '<circle cx="12" cy="7.5" r="3"/><path d="M5 13h14"/><path d="M12 13v2.5"/><circle cx="12" cy="18.5" r="2.5"/>' },   /* 18 déc : tétine du stade bébé (tetine.py v5), tenue dans la main droite, couleur choisie à part (choix utilisateur) ; posée par tetPrep, animée par tetMaj */
    dou: { fam: 'doudou', nom: 'Ourson', empl: ['doudou'], def: 'beige', pal: COUL_DO, f: ACC.dou, ico: '<circle cx="7" cy="6.5" r="2.6"/><circle cx="17" cy="6.5" r="2.6"/><path d="M12 5.2c4.4 0 7.4 3 7.4 6.9S16.400 19.500 12 19.500s-7.400-3.500-7.400-7.400S7.600 5.200 12 5.200z"/><path d="M8.300 11.300c.5.6 1.300.6 1.800 0M13.900 11.300c.5.6 1.300.6 1.800 0"/><path d="M10.900 14.200h2.200L12 15.400zM12 15.400v1"/>' },   /* 23 déc : doudous (doudous/ourson.py, elephant.py), tenus dans la main 0 (à gauche de l'écran), couleurs du modèle */
    del: { fam: 'doudou', nom: 'Éléphant', empl: ['doudou'], def: 'bleu', pal: COUL_DE, f: ACC.del, fC: { rose: ACC.deR }, ico: '<path d="M8 6.500C5.500 4 2.500 5.500 2.500 9s2.500 6 5 5M16 6.500c2.500-2.500 5.500-1 5.500 2.500s-2.500 6-5 5"/><path d="M12 5c3.300 0 5.300 2.500 5.300 5.500 0 2.400-1.300 4-3.300 4.700v2.300c0 1.300 1.700 1.300 2.200.3M12 5c-3.300 0-5.300 2.500-5.300 5.500 0 2.400 1.300 4 3.300 4.700v2.300c0 3 3.500 3.800 5.300 2"/><path d="M8.800 10.500c.4.5 1 .5 1.400 0M13.800 10.500c.4.5 1 .5 1.400 0"/>' },
    cha: { fam: 'chaussures', nom: 'Bottines', empl: ['pieds'], def: 'jaune', pal: COUL_CH, f: ACC.cha, ico: '<path d="M5 4h7.5v7.2l5.6 2.3c1.8.7 2.9 2 2.9 3.8V19.5H5z"/><path d="M5 7.2h7.5"/><path d="M5 16.8h16"/><circle cx="14.6" cy="12.6" r="1.2"/>', os: 'chaussures' },
    gno: { fam: 'gants', nom: 'Moufles Noël', empl: ['mains'], def: 'rouge', pal: COUL_N, base: 'gan', f: ACC.gno, det: { gan_poignet: N_BL, gan_pastille: N_BL } },
    cno: { fam: 'chaussures', nom: 'Bottes Noël', empl: ['pieds'], def: 'noir', pal: COUL_NC, base: 'cha', f: ACC.cno, det: { cha_revers: N_BL, cha_semelle: '#2c2a2c', cha_fil: '#3b393b' } },
    /* 25 déc : tenue en jean (modèle reference-gemini/tenue-jean-polo.webp). Portés à la place du T-shirt, du short et des chaussures (« base ») ; le polo tombe PAR-DESSUS le bas */
    pol: { fam: 'hauts', nom: 'Polo', ico: '<path d="M9 4 4 6.500l1.500 4.500 2.500-1V20h8V10l2.500 1L20 6.500 15 4z"/><path d="M9 4l-.6 3.600L12 7l3.600.6L15 4M12 7v5"/>', empl: ['haut'], exclut: ['bav'], def: 'blanc', pal: COUL_P, base: 'hau', os: 'haut', f: ACC.pol, det: { hau_col: '#fdfbf8', hau_bouton: '#ffc42e', hau_trou: '#8a6224', hau_fil: '#d8d3c8' } },
    jea: { fam: 'bas', nom: 'Short' /* en jean ; « Jean » jusqu'au 26 déc */, ico: '<path d="M5 5.500h14l1.800 12h-7.300L12 12l-1.500 5.500H3.200z"/><path d="M4.600 8.500h14.800M12 8.500V12"/>', empl: ['bas'], exclut: ['bav'], def: 'bleu', pal: COUL_J, base: 'sho', os: 'short', f: ACC.jea, fN: ACC.jeaN, fT: ACC.jeaT },
    bsk: { fam: 'chaussures', nom: 'Baskets', ico: '<path d="M3 8.500c1.600 1 3.700.9 5.200-.7l5.300 4.300c1.300 1 2.900 1.400 4.600 1.600 1.900.2 2.900 1.300 2.900 3.300H3z"/><path d="M3 14.500h18M9.600 11.500l1.500-1.500M11.900 13.200l1.500-1.500"/>', empl: ['pieds'], def: 'multi', pal: COUL_B, base: 'cha', os: 'chaussures', f: ACC.bsk, det: { cha_semelle: '#fbf9f4', cha_revers: '#ffffff', cha_fil: '#fff6e6', cha_bout: '#ffffff' } },
    our: { fam: 'chapeau', nom: 'Bonnet ourson', ico: '<path d="M5 16c0-5 3.100-8 7-8s7 3 7 8z"/><rect x="4" y="16" width="16" height="3.500" rx="1.200"/><path d="M6.300 10.800A2.700 2.700 0 1 1 9.600 8.300M17.700 10.800A2.700 2.700 0 1 0 14.400 8.300"/>', empl: ['tete'], def: 'sauge', pal: COUL_O, base: 'bon', f: ACC.our },   /* bonnet-ourson.py */
    bno: { fam: 'chapeau', nom: 'Bonnet Noël', ico: '<path d="M5 16c.3-6.500 3.700-10.500 8.500-10.500 3.200 0 5.200 2 5.800 5.200l-3.300-1.200c1.200 1.800 1.900 4 2 6.500z"/><rect x="4" y="16" width="16" height="3.500" rx="1.700"/><circle cx="19.500" cy="12.300" r="1.700"/>', empl: ['tete'], def: 'rouge', pal: COUL_NB, base: 'bon', f: ACC.bno },
/* TENUE DE CHEF (30 déc, chef-planche.webp n° 1), chaque pièce portée à la place de sa base ; toute la palette : la couleur est celle du foulard, du tablier et des liserés, la veste et la toque restent blanches (acc : matière -> rang dans la palette) */
    tqu: { fam: 'chapeau', nom: 'Toque', empl: ['tete'], def: 'rouge', pal: COUL_TQ, base: 'bon', f: ACC.tqu },   /* toque.py */
    vst: { fam: 'hauts', nom: 'Veste de chef', empl: ['haut'], exclut: ['bav'], def: 'rouge', pal: COUL_VC, base: 'hau', os: 'haut', f: ACC.vst, acc: { hau_col: 1, hau_bouton: 1 } },   /* veste-chef.py : foulard et tablier compris, tombe par-dessus le bas comme le polo */
    pch: { fam: 'bas', nom: 'Pantalon à carreaux', empl: ['bas'], exclut: ['bav'], def: 'marine', pal: COUL_PC, base: 'sho', os: 'short', f: ACC.sho, fN: ACC.shoN },
    pcu: { fam: 'bas', nom: 'Pantalon de chef', empl: ['bas'], exclut: ['bav'], def: 'marine', pal: COUL_PU, base: 'sho', os: 'short', f: ACC.sho, fN: ACC.shoN },   /* le même, uni */
    cch: { fam: 'chaussures', nom: 'Sabots de chef', empl: ['pieds'], def: 'rouge', pal: COUL_CC, base: 'cha', os: 'chaussures', f: ACC.cch, det: { cha_semelle: '#ffffff', cha_fil: '#ffffff', cha_revers: '#ffffff' } },   /* sabot.py : lisse, bride au talon et bord un peu plus foncés, chaussette et boutons blancs */
    noe: { fam: 'combi', nom: 'Noël', empl: ['haut', 'bas'], exclut: ['bav'], def: 'rouge', pal: COUL_N, f: ACC.noe, ico: '<path d="M8.5 3.5 3.5 7l1.8 4L8 9.8V21h3.2l.8-3.5.8 3.5H16V9.8l2.7 1.2 1.8-4-5-3.5c-.6 1.4-1.8 2.2-3.5 2.2S9.1 4.9 8.5 3.5z"/><path d="M8 13.5h8"/><rect x="10.6" y="12.2" width="2.8" height="2.6" rx=".5"/>', os: 'noel' }   /* 22 déc : tunique à manches longues + bas court (noel.py), un seul objet */
  };
  Object.keys(CAT).forEach(function (k) { if (CAT[k].base && !CAT[k].ico) CAT[k].ico = CAT[CAT[k].base].ico; });
  function variante(t, k) { return Object.keys(CAT).filter(function (j) { return CAT[j].base === k && t[j]; })[0] || null; }   /* objet de Noël porté à la place de k */
  var OBJ = Object.keys(CAT).map(function (k) { return [k, CAT[k].nom, CAT[k].def]; });
  function palDe(k) { return (CAT[k] && CAT[k].pal) || COUL; }
  function enfiler(tn, k, c) {   /* porte k (couleur c, sinon sa dernière couleur, sinon celle par défaut) et retire ce qui occupe un de ses emplacements */
    var o = CAT[k]; if (!o) return tn;
    Object.keys(CAT).forEach(function (j) {
      if (j === k || !tn[j]) return;
      if (CAT[j].empl.some(function (e) { return o.empl.indexOf(e) >= 0; }) || (o.exclut || []).indexOf(j) >= 0 || (CAT[j].exclut || []).indexOf(k) >= 0) { tn[j + 'C'] = tn[j]; tn[j] = null; }   /* exclut : jamais portés ensemble (18 déc : bavoir jamais sur le T-shirt, demande utilisateur) */
    });
    tn[k] = c || tn[k + 'C'] || o.def; tn[k + 'C'] = tn[k];
    return tn;
  }
  function enlever(tn, k) { if (tn[k]) { tn[k + 'C'] = tn[k]; tn[k] = null; } return tn; }
  /* 23 déc (demande utilisateur) : toute la garde-robe actuelle = vêtements de bébé, dès le niveau 1 ; tétine libre */
  function bebe() { var c = window.yamCuisine; return !!(c && c.bebe && c.bebe()); }
  /* CAT[k].niv = futur objet débloqué à ce niveau (cadenas avant) ; sans niv : libre */
  function permis(k) { return !bebe() || (CAT[k].niv || 1) <= window.yamCuisine.niveau(); }
  function stade(t) { if (!bebe()) return t; Object.keys(CAT).forEach(function (k) { if (t[k] && !permis(k)) enlever(t, k); }); return window.yamDoudouNuit ? window.yamDoudouNuit(t) : t; }
  window.yamP3dStade = function () { majTenue(); if (panelOpen) renderPanel(); try { document.dispatchEvent(new Event('yam-stade')); } catch (e) {} };   /* niveau connu ou changé (app-cuisine.js) */
  window.yamP3dCatalogue = { EMPL: EMPL, ONGLETS: ONGLETS, FAMILLES: FAMILLES, CAT: CAT, ORDRE: ORDRE, fond: fondPastille, enfiler: enfiler, enlever: enlever, permis: permis, niv: function (k) { return (CAT[k] && CAT[k].niv) || (window.yamCuisine && window.yamCuisine.enfant) || 5; },
    lire: function () { return stade(tenueGet()); },
    ecrire: function (t) { if (window.yamDoudouNote) window.yamDoudouNote(stade(tenueGet()), t); tenueSet(t); majTenue(); if (panelOpen) renderPanel(); } };   /* menu de la Maison (js/app-mascotte.js) */
  var MAT_K = { cas_tissu: 0, cas_fil: 1, cas_visiere: 2, cas_patte: 2, cas_dessous: 3, cas_orint: 4, cas_museau: 5, cas_nez: 6, cas_oeil: 6, cas_bouton: 7, cas_oreille: 9, cas_pompon_s: 5, cas_brod_s: 6, gan_main: 0, cha_dessus: 0, cha_talon: 1, cha_bord: 2, hau_corps: 0, sho_corps: 0, sho_revers: 1, cqe_coque: 0, cqe_coussin: 1, bon_corps: 0, bon_revers: 1, bon_dessous: 2, bon_pompon: 3, bon_oreille: 3, bon_noeud: 4, bav_bord: 1, bav_lien: 2, bav_piq: 3, tet_corps: 0, tet_bouton: 1, tet_anneau: 2, noe_corps: 0 };   /* bavoir (18 déc) : bavette crème et imprimé fixes, seuls biais et sangle prennent la couleur */   /* gants : poignet et pastille gardent le crème du fichier ; chaussures : seul le dessus prend la couleur */
  /* Tenue COMMUNE au couple (colonne tenue3d de la table patate, synchro et temps réel dans js/app-mascotte.js) ; copie locale = affichage immédiat.
     Par défaut la patate est nue. */
  var tenueLoc = 0;
  function tenueGet() { try { var t = JSON.parse(localStorage.getItem(TENUE_KEY)); if (!t || typeof t !== 'object') return {}; Object.keys(t).forEach(function (k) { var o = CAT[k.replace(/C$/, '')]; if (t[k] === 'beige' && o && !o.pal.beige) t[k] = 'crème'; }); /* beige retiré le 26 déc */ return t; } catch (e) { return {}; } }
  function tenueSet(t) { try { localStorage.setItem(TENUE_KEY, JSON.stringify(t)); } catch (e) {} tenueLoc = Date.now(); if (window.yamTenue3dPush) window.yamTenue3dPush(t); }
  window.yamP3dTenue = function (t, force) {   /* tenue reçue du serveur (l'autre l'a changée, ou chargement) */
    if (!force && Date.now() - tenueLoc < 2500) return;   /* notre propre clic pas encore relu : on ne revient pas en arrière */
    t = t && typeof t === 'object' ? t : {};
    if (JSON.stringify(t) === JSON.stringify(tenueGet())) return;
    try { localStorage.setItem(TENUE_KEY, JSON.stringify(t)); } catch (e) {}
    majTenue(); if (panelOpen) renderPanel();
  };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- interface : bouton + panneau ---------- */
  function css() {
    var s = document.createElement('style');
    s.textContent =
      '#homeMascot{display:none!important}' +   /* seulement un repère de place : la patate est le canvas */
      '#p3dBtn{position:absolute;left:-6px;top:-6px;z-index:5;min-width:44px;height:36px;padding:0 12px;border:0;border-radius:18px;background:#ff6f61;color:#fff;font:700 15px/36px "Lilita One","Fredoka",sans-serif;letter-spacing:.5px;box-shadow:0 2px 6px rgba(0,0,0,.25)}' +
      '#p3dBtn.on{background:#c4352a}' +
      'html:not(.yam-fps-on) #p3dBtn,html:not(.yam-fps-on) #p3dPanel{display:none!important}' +   /* bouton « 3D » visible seulement en mode suivi des perf (appui sur le logo, app-fps.js) */
      '#p3dCanvas{position:absolute;left:50%;top:50%;width:220px;height:240px;margin:-120px 0 0 -110px;pointer-events:none;z-index:2;transition:opacity .25s}#p3dCanvas.attend{opacity:0}' +
      '#p3dPanel{position:fixed;left:8px;right:8px;top:380px;bottom:84px;overflow:auto;-webkit-overflow-scrolling:touch;z-index:9990;background:rgba(255,248,244,.97);color:#4a2a24;border-radius:16px;padding:12px;box-shadow:0 6px 24px rgba(0,0,0,.35);font:600 13px/1.35 "Fredoka",sans-serif}' +
      '#p3dPanel[hidden]{display:none}' +
      '#p3dPanel h4{margin:8px 0 6px;font:700 14px "Lilita One","Fredoka",sans-serif;color:#c4352a}' +
      '#p3dPanel .cl{display:flex;flex-wrap:wrap;gap:6px}' +
      '#p3dPanel button.c{min-height:40px;padding:0 12px;border:0;border-radius:12px;background:#ffd9d0;color:#7a2418;font:700 13px "Fredoka",sans-serif}' +
      '#p3dPanel button.c.act{background:#ff6f61;color:#fff}' +
      '#p3dPanel pre{margin:0;white-space:pre-wrap;font:600 12px/1.45 ui-monospace,Menlo,monospace}' +
      '#p3dPanel label{display:flex;gap:8px;align-items:center;min-height:36px}' +
      '#p3dPanel button.sec{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:44px;margin-top:8px;padding:0 12px;border:0;border-radius:12px;background:#ffe9e2;color:#c4352a;font:700 15px "Lilita One","Fredoka",sans-serif}' +
      '#p3dPanel button.sec svg{width:18px;height:18px;transition:transform .2s}#p3dPanel button.sec.ouv svg{transform:rotate(180deg)}' +
      '#p3dPanel .corps{padding:4px 2px 2px}#p3dPanel button.c:disabled{opacity:.45}' +
      '#p3dPanel .obs{display:flex;gap:5px}' +   /* menu de la tenue (11 déc) : une rangée d'objets, une seule palette pour l'objet choisi */
      '#p3dPanel button.ob{position:relative;flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 0 6px;border:0;border-radius:12px;background:#ffe9e2;color:#b4685c;font:700 11px/1.1 "Fredoka",sans-serif;letter-spacing:-.2px;box-shadow:inset 0 0 0 2px transparent}' +
      '#p3dPanel button.ob svg{width:26px;height:26px}' +
      '#p3dPanel button.ob.port{background:#ff6f61;color:#fff}' +
      '#p3dPanel button.ob.sel{box-shadow:inset 0 0 0 2px #c4352a}#p3dPanel button.ob.port.sel{box-shadow:inset 0 0 0 2px #fff,0 0 0 2px #c4352a}' +
      '#p3dPanel .ob .pt{position:absolute;top:5px;right:5px;width:10px;height:10px;margin:0;box-shadow:0 0 0 1.5px #fff}' +
      '#p3dPanel .pal{display:flex;justify-content:space-between;margin:12px 2px 4px;transition:opacity .2s}' +
      '#p3dPanel .pal.off{opacity:.35;filter:grayscale(1)}' +
      '#p3dPanel button.sw{width:38px;height:38px;padding:0;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.18)}' +
      '#p3dPanel button.sw.act{box-shadow:0 0 0 3px #c4352a}' +
      '#p3dPanel .pt{display:inline-block;width:12px;height:12px;margin-right:6px;border-radius:50%;vertical-align:-1px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}';
    document.head.appendChild(s);
  }
  function build() {
    host = document.getElementById('homeMascot'); if (!host) return false;
    css();
    var par = host.parentNode;
    btn = document.createElement('button'); btn.id = 'p3dBtn'; btn.type = 'button'; btn.textContent = '3D'; btn.setAttribute('aria-label', 'Patate en 3D (test)');
    par.appendChild(btn);
    panel = document.createElement('div'); panel.id = 'p3dPanel'; panel.hidden = true; document.body.appendChild(panel);
    btn.addEventListener('click', function () { if (!on) activer(); else if (!panelOpen) { panelOpen = true; ouvert = { tenue: false, anim: false }; placePanel(); panel.hidden = false; renderPanel(); } else fermer(); });
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    /* le panneau se ferme dès qu'on ouvre autre chose (Maison, musique, onglet, réglages, appli en arrière-plan) */
    document.addEventListener('click', function (e) {
      if (!panelOpen) return; var t = e.target;
      if (t && t.closest && (t.closest('#p3dPanel') || t.closest('#p3dBtn') || t.closest('#p3dCanvas'))) return;
      fermer();
    }, true);
    if ('MutationObserver' in window) new MutationObserver(function () {
      var h = document.documentElement; if (panelOpen && (h.getAttribute('data-yam-tab') !== 'home' || h.hasAttribute('data-yam-settings'))) fermer();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-yam-tab', 'data-yam-settings'] });
    document.addEventListener('visibilitychange', function () { if (document.hidden) fermer(); });
    return true;
  }
  function fermer() { if (!panelOpen) return; panelOpen = false; panel.hidden = true; }
  function placePanel() {   /* le panneau se pose SOUS la patate pour qu'on la voie bouger, et AU-DESSUS du bloc noir des perf (app-fps.js, en bas à gauche) */
    var b = canvas ? canvas.getBoundingClientRect().bottom : 380; panel.style.top = Math.round(b + 4) + 'px';
    var f = document.getElementById('yamFps'), r = f ? f.getBoundingClientRect() : null;
    panel.style.bottom = (r && r.height ? Math.round(window.innerHeight - r.top + 6) : 84) + 'px';
  }
  var ouvert = { tenue: false, anim: false }, sel = null;   /* catégories fermées à l'ouverture ; sel = objet de la tenue dont la palette est affichée */
  function renderPanel() {
    var CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
    function sec(id, nom) { return '<button class="sec' + (ouvert[id] ? ' ouv' : '') + '" data-sec="' + id + '">' + nom + CHEV + '</button>'; }
    var h = '<div class="cl"><button class="c" data-a="close">Fermer</button></div>';
    var tn = tenueGet();
    h += sec('tenue', 'Tenue');
    if (ouvert.tenue) {
      /* 11 déc : rangée d'objets (fond plein = porté, cadre = choisi, pastille = sa couleur), une seule palette dessous pour l'objet choisi, grisée s'il est enlevé */
      var ICO = {}; Object.keys(CAT).forEach(function (k) { ICO[k] = CAT[k].ico || ''; });   /* icônes : dans le catalogue (CAT) */
      if (!sel) { sel = 'cas'; OBJ.some(function (o) { if (tn[o[0]]) { sel = o[0]; return true; } }); }
      h += '<div class="corps"><div class="obs">';
      OBJ.forEach(function (o) {
        var k = o[0], c = tn[k], p = palDe(k);
        h += '<button class="ob' + (c ? ' port' : '') + (sel === k ? ' sel' : '') + '" data-ob="' + k + '" aria-pressed="' + (c ? 'true' : 'false') + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + ICO[k] + '</svg>' + o[1] + (c && p[c] ? '<span class="pt" style="background:' + p[c].split(',')[0] + '"></span>' : '') + '</button>';
      });
      var ps = palDe(sel), cs = tn[sel] || tn[sel + 'C'];
      h += '</div><div class="pal' + (tn[sel] ? '' : ' off') + '">';
      ORDRE.forEach(function (c) { if (ps[c]) h += '<button class="sw' + (cs === c ? ' act' : '') + '" data-sw="' + c + '" aria-label="' + c + '" style="background:' + fondPastille(ps[c], c) + '"></button>'; });
      h += '</div></div>';
    }
    h += sec('anim', 'Animation');
    if (ouvert.anim) {
      h += '<div class="corps"><div class="cl" id="p3dClips">';
      var NOMS = { accroupi: 'plier pied gauche', expr_rire: 'content' };   /* libellés du panneau (le nom du clip ne change pas) */
      if (T) T.names.forEach(function (n) { h += '<button class="c" data-clip="' + n + '">' + (NOMS[n] || n.replace('expr_', '').replace('_', ' ')) + '</button>'; });
      h += '<button class="c" data-a="saut">saut</button><button class="c" data-a="fete">fête</button><button class="c" data-a="ecoute">écoute</button></div>';
      h += '<label><input type="checkbox" id="p3dRout"' + (S && S.routine ? ' checked' : '') + '> routine</label>';
      h += '<label><input type="checkbox" id="p3dGrain"' + (S && S.grain ? ' checked' : '') + '> grain de feutre</label>';
      h += '<h4>Mesures</h4><pre id="p3dStats"></pre></div>';
    }
    panel.innerHTML = h; stats = document.getElementById('p3dStats'); majStats();
  }
  panel_events();
  function panel_events() {
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest || !panel || !panel.contains(t)) return;
      var b = t.closest('button'); if (!b) return;
      if (b.dataset.clip) jouer(b.dataset.clip, true);
      else if (b.dataset.a === 'saut') { if (S && !S.acts.bras_haut) { if (S.saut === -1) S.saut = 0; visageJoie(); } }   /* saut + visage de joie, quelle que soit l'humeur */
      else if (b.dataset.a === 'fete') { if (window.mascotteFete) window.mascotteFete(); else fete(); }   /* vraie fête : cœurs, visage de joie tenu 5 s, 4 sauts bras levés */   /* saut seul, quelle que soit l'humeur */
      else if (b.dataset.a === 'ecoute') { if (S) ecoute(!S.ecoute); }   /* essai de la pose écoute (la musique la pilotera) */
      else if (b.dataset.a === 'close') fermer();
      else if (b.dataset.sec) { ouvert[b.dataset.sec] = !ouvert[b.dataset.sec]; renderPanel(); }
      else if (b.dataset.ob || b.dataset.sw) {   /* tenue : objet pas encore choisi -> choisi (et porté s'il ne l'était pas) ; objet déjà choisi -> enlevé / remis ; couleur -> l'objet choisi la prend (et il est porté) */
        var tn = tenueGet(), k = b.dataset.ob;   /* couleurs par défaut : casquette rouge, haut vert, short crème (image modèle), gants et chaussures jaunes (Labo) */
        if (b.dataset.sw) enfiler(tn, sel, b.dataset.sw);
        else if (k !== sel) { sel = k; if (!tn[k]) enfiler(tn, k); }
        else if (tn[k]) enlever(tn, k);
        else enfiler(tn, k);
        tenueSet(tn); majTenue(); renderPanel();
      }
    });
    document.addEventListener('change', function (e) {
      if (!e.target) return;
      if (e.target.id === 'p3dRout') { S.routine = e.target.checked; if (S.routine) planning(); }
      if (e.target.id === 'p3dGrain') { S.grain = e.target.checked; if (S.grainU) S.grainU.value = S.grain ? 1 : 0; }
    });
  }
  /* 16 déc : casque « avec la musique » (tenue.cqeMus) : visible seulement quand la musique de l'appli joue, ou en mode édition (tiroir de la Maison ouvert) */
  var edition = false, musPrec = false;
  function musiqueChargee() { return musiqueOn() || !!window._currentSong; }   /* 16 déc : musique en pause (morceau gardé, js/app-music.js) : le casque « avec la musique » reste, mains en bas ; « Arrêter » le retire */
  function musiqueOn() { var n = document.getElementById('navMusique'); return !!((n && n.classList.contains('music-playing')) || (window._yamCurrentAudio && !window._yamCurrentAudio.paused)); }
  var essaiT = null; window.yamP3dEssai = function (t) { essaiT = t ? Object.assign({}, t) : null; majTenue(); };   /* essayage de la boutique (js/app-boutique.js) : montré, jamais enregistré ; null = sa vraie tenue */
  window.yamP3dEdition = function (on) { edition = !!on; majTenue(); };
  /* 22 déc (demande utilisateur) : le short a deux fichiers : « sho » par-dessus le t-shirt, « shoN » sans t-shirt (taille haute, contre la peau : short.py SANS_HAUT=1).
     accObj.sho = celui qui est montré. Tant que l'autre se charge, l'ancien reste ; le t-shirt n'apparaît qu'avec le short fait pour lui. */
  var shoV = {}, shoKO = false;
  function shoFichier(t) {   /* renvoie le fichier voulu, et met dans accObj.sho celui à montrer maintenant */
    var v = t.jea ? (t.pol || t.vst ? 'jea' : t.hau ? 'jeaT' : 'jeaN') : t.pch || t.pcu ? (t.hau ? 'pchT' : 'pchN') : t.hau ? 'sho' : 'shoN', a = ['sho', 'shoN', 'pchT', 'pchN', 'jea', 'jeaN', 'jeaT'].filter(function (n) { return n !== v && shoV[n]; })[0], m = shoV[v] && !((v === 'sho' || v === 'pchT') && !accObj.hau && a) ? v : a || v;   /* jean porté seul : taille haute (jeaN) ; sur le t-shirt rentré : ceinture au milieu du 2e bouton, comme le short (jeaT) */
    Object.keys(shoV).forEach(function (n) { shoV[n].visible = false; });
    if (shoV[m]) shoV[m].traverse(function (o) { if (o.isMesh && o.material.name === 'sho_corde') o.visible = !t.pol && !t.vst; });   /* polo par-dessus : cordon caché dessous */
    accObj.sho = shoV[m]; SHORT.ren.value = !shoV[m] ? 0 : m === 'jeaT' ? 1 : m === 'sho' || m === 'pchT' ? 0.6 : 0; SHORT.lev.value = SHORT.ren.value && !t.pol ? SHORT.levH : 0;   /* t-shirt rentré : resserré à la ceinture ; moins avec le short, pour une seule courbe */
    return v;
  }
  var accV = {};   /* moufles, bonnet et chaussures : fichier normal ou de Noël */
  /* 25 déc (demande utilisateur) : la patate ne se montre que déjà habillée. accN = habits en cours de chargement ; pretH = montrée une première fois */
  var totHab = {}, accN = 0, pretH = false;
  function attendreHabits() {
    var t0 = performance.now(), n = 0; canvas.classList.add('attend');
    var iv = setInterval(function () {
      var t = performance.now() - t0, lu = window.yamTenueLue || t > (Object.keys(tenueGet()).length ? 1000 : 3000);   /* tenue du serveur : attendue un peu, davantage si ce téléphone n'en connaît aucune */
      n = lu && !accN ? n + 1 : 0; if (n < 3 && t < 7000) return;
      clearInterval(iv); pretH = true; canvas.classList.remove('attend'); setTimeout(prechargerHabits, 5000);
    }, 50);
  }
  /* 25 déc (demande utilisateur) : GARDE-ROBE PRÊTE avant d'entrer dans la maison. Le premier essai d'un habit figeait l'image (fichier à lire, puis programmes et textures envoyés à la carte graphique).
     Derrière l'écran de chargement (js/app-ouverture.js), chaque habit est mis une fois et dessiné une fois ; la tenue enregistrée n'est jamais touchée. prepT = tenue d'essai en cours. Nouvel habit du catalogue : pris tout seul. */
  var prepT = null, prepP = null, prepFin = false, prepKO = 0, prepApres = 0, PREP_MAX = 15000;   /* prepKO : fichier non reçu (connexion coupée) : on entre tout de suite, nouvel essai à une prochaine entrée */
  function prepListe() {   /* les doudous, les plus lourds, en dernier */
    var L = [], D = [];
    var A = window.yamArticles; Object.keys(CAT).forEach(function (k) { if (A && !A.habit(k)) return; var d = CAT[k].fam === 'doudou' ? D : L; d.push(enfiler({}, k)); Object.keys(CAT[k].fC || {}).forEach(function (c) { d.push(enfiler({}, k, c)); }); });
    L.push(enfiler(enfiler({}, 'hau'), 'sho'), enfiler(enfiler({}, 'pol'), 'jea'), enfiler(enfiler({}, 'hau'), 'jea')); if (!A || A.habit('vst')) L.push(enfiler(enfiler({}, 'vst'), 'pch')); return L.concat(D);   /* short et jean : un autre fichier selon le haut porté */
  }
  function attends(f, max) { return new Promise(function (ok) { var t = performance.now(); (function v() { if (f() || performance.now() - t > max) ok(); else setTimeout(v, 25); })(); }); }
  window.yamP3dPreparer = function (av) {   /* av(part de 0 à 1) */
    if (prepP) return prepP; prepKO = 0; var t0 = performance.now(), L = prepListe(), n = L.length;
    function un(i) {
      if (i >= n || !T || prepKO || performance.now() - t0 > PREP_MAX) return;
      prepT = L[i]; majTenue();
      return attends(function () { return !accN; }, Math.max(500, PREP_MAX - (performance.now() - t0)))
        .then(function () { return T.renderer.compileAsync ? Promise.race([T.renderer.compileAsync(T.scene, T.cam), attends(function () {}, 3000)]) : 0; })
        .then(function () {
          var G = []; Object.keys(accObj).forEach(function (k) { if (accObj[k] && accObj[k].visible) accObj[k].traverse(function (m) { if (m.isMesh && m.frustumCulled) { m.frustumCulled = false; G.push(m); } }); });
          T.renderer.shadowMap.autoUpdate = true; T.renderer.render(T.scene, T.cam); G.forEach(function (m) { m.frustumCulled = true; });
        }).catch(function (e) { console.warn('Préparation : ' + (e && e.message || e)); })
        .then(function () { if (av) av((i + 1) / n); return new Promise(function (ok) { setTimeout(ok, 0); }); }).then(function () { return un(i + 1); });
    }
    return prepP = attends(function () { return pretH && !accN; }, 9000).then(function () { return un(0); }).then(function () { prepT = null; if (prepKO) { prepP = null; prepApres = Date.now() + 60000; } else prepFin = true; majTenue(); });
  };
  /* 25 déc (demande utilisateur) : décor visible avant la patate, puis avant ses habits. Recouverte par l'écran de chargement, elle ne se dessinait plus (réveil toutes les 0,4 s). Ici : promesse tenue quand elle est habillée ET dessinée plusieurs fois à sa place, même recouverte (S.force) */
  window.yamP3dDessinee = function (el) {
    var fin = performance.now() + 6000, n = -1, s0 = null;
    return new Promise(function (ok) { (function v() {
      if (performance.now() > fin) return ok();
      if (T && S && !S.dead && pretH && !accN && el && el.contains(canvas)) {
        if (s0 !== S) { s0 = S; n = S.dessins || 0; S.force = true; if (S.reveil) S.reveil(); }
        else if ((S.dessins || 0) - n >= 3) { setTimeout(function () { s0.force = false; }, 1500); return ok(); }
      } else s0 = null;
      setTimeout(v, 25);
    })(); });
  };
  window.yamP3dGardeRobe = function () { return prepFin || Date.now() < prepApres; };
  function prechargerHabits() {   /* accueil calme : les fichiers sont rangés sur l'appareil, un par un, sans rien préparer (aucune gêne) */
    if (window.yamOuverture && window.yamOuverture.scenes) window.yamOuverture.scenes();
    var A = window.yamArticles, L = Object.keys(ACC).filter(function (k) { return !A || A.habit(k); }).map(function (k) { return ACC[k]; });
    (function suivant() { if (prepP || !L.length) return; if (document.hidden) { setTimeout(suivant, 3000); return; } fetch(L.shift()).then(function (r) { return r.arrayBuffer(); }).catch(function () {}).then(function () { setTimeout(suivant, 250); }); })();
  }
  window.yamP3dHabillee = function () { return pretH && !accN; };   /* lu par js/app-ouverture.js */
  function majTenue() {   /* accessoires portés : chargés à la demande, posés dans la scène de la patate (suivent sauts et écrasements), teintés */
    if (!T) return; var t = prepT ? Object.assign({}, prepT) : essaiT ? Object.assign({}, essaiT) : stade(tenueGet()), fich = [];
    if (SAL && SAL.jeux) { delete t.dou; delete t.del; delete t.tet; t.cqe = t.cqe || 'blanc'; t.cqeMus = false; }   /* salon, écran des jeux : casque sur les oreilles, mains libres pour la console (tenue enregistrée inchangée) */
    Object.keys(CAT).forEach(function (k) {
      if (CAT[k].base) return; var vn = variante(t, k), c = vn ? t[vn] : t[k], q = k === 'cas' && !vn ? 'cas-' + casAnim(c) + (t.casE ? '-envers' : '') : k === 'sho' && c ? shoFichier(t) : k === 'hau' && !vn && c && !t.sho && !t.jea && !t.pch && !t.pcu ? 'hauS' /* t-shirt porté seul : coupe droite ; avec un short ou un jean : rentré dedans */ : vn && CAT[vn].f ? vn : CAT[k].fC && CAT[k].fC[c] ? k + '_' + c : k, o = accObj[k], dbl = k === 'gan' || k === 'bon' || k === 'cas' || k === 'cha' || k === 'hau' || !!CAT[k].fC;   /* q : nom du fichier à charger */
      if (!c) { if (o) o.visible = false; return; }
      var ani = k === 'cas' && !vn ? 'assets/patate3d/' + q + '-v1-l1.glb.gz' : null; if (ani) fich.push(ani);
      var fic = ani ? (t.casE ? CAT.cas.fE : CAT.cas.f) : q === 'shoN' || q === 'pchN' ? CAT[k].fN : q === 'jeaN' ? CAT.jea.fN : q === 'jeaT' ? CAT.jea.fT : q === 'hauS' ? ACC.hauS : q === k + '_' + c ? CAT[k].fC[c] : CAT[q === vn ? vn : k].f; fich.push(fic);
      if (dbl && accV[q]) { if (o) o.visible = false; o = accObj[k] = accV[q]; }   /* deux fichiers pour le même emplacement : l'ancien reste montré tant que l'autre se charge */
      if (o && (!dbl || accV[q])) { o.visible = k !== 'cqe' || !t.cqeMus || edition || musiqueChargee() || !!(S && S.eT); if (k === 'hau' && !vn && (t.sho && !shoV.sho || (t.pch || t.pcu) && !shoV.pchT) && !shoKO) o.visible = false; /* t-shirt seulement : le polo et la veste se portent par-dessus et n'attendent pas ce bas-là (ils restaient cachés) */ teinte(o, c, palDe(vn || k), vn && CAT[vn]); if (k !== 'sho' || shoV[q]) return; }   /* casque gardé tant que les mains de la pose écoute ne sont pas redescendues */
      if (accLoad[q]) return; accLoad[q] = 1; accN++;
      var lire = function (u) { return charger(u, 3).then(function (gz) { return new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); })
        .then(function (raw) { return new Promise(function (ok, ko) { var ch = new GLTF(); ch.register(function (ps) { ps.textureLoader = new T.THREE.TextureLoader(ps.options.manager); return { name: 'yam_img' }; }); ch.parse(raw, '', ok, ko); }); })   /* textures du fichier lues par <img> : le chargeur d'origine passe par fetch(blob:), refusé par la CSP de l'appli (connect-src), et le doudou n'apparaissait pas */
      ; };
      (ani ? Promise.all([casBase[fic] || (casBase[fic] = lire(fic)), lire(ani)]).then(function (d) { var sc = d[0].scene.clone(true); d[1].scene.children.slice().forEach(function (x) { sc.add(x); }); return { scene: sc }; }, function (e) { delete casBase[fic]; throw e; }) : lire(fic))
        .then(function (g) {
          if (CAT[k].fam === 'doudou') { var pel = []; g.scene.traverse(function (m) { if (m.isMesh) pel.push(m); }); pel.forEach(function (m) { m.renderOrder = DOU.ordre; peluche(m); }); if (dbl) { if (accObj[k]) accObj[k].visible = false; accV[q] = g.scene; } accObj[k] = g.scene; T.root.add(g.scene); douPrep(); majTenue(); return; }   /* doudou : suit la main (douMaj), couleurs du fichier */
          if (k === 'tet') { g.scene.traverse(function (m) { if (m.isMesh) { m.frustumCulled = false; m.material = m.material.clone(); m.renderOrder = 2; } }); accObj[k] = g.scene; tetPrep(g.scene); majTenue(); return; }   /* tétine : matières du fichier (plastique, silicone), toujours devant le bavoir */
          if (CAT[k].fam === 'chapeau') g.scene.traverse(function (m) { if (m.isMesh) centreTete(m.geometry, false, /pompon/.test(m.material.name)); });
          g.scene.traverse(function (m) { if (m.isMesh && m.material.name === 'cas_ombre') { m.material = new T.THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.THREE.MultiplyBlending, premultipliedAlpha: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -40 }); m.material.color.setRGB(1, 1, 1); m.material.onBeforeCompile = function (sh) { sh.uniforms.uSouf = { value: SOUF }; }; /* sinon le voile ne respire pas avec la tête : ombre qui glisse sous la casquette (visible à l'envers) */ m.name = 'cas_ombre'; m.frustumCulled = false; m.renderOrder = 1; return; }   /* ombre de la casquette : voile multiplié, peau inchangée */
            if (m.isMesh) { var vel = m.material.name === 'gan_main' || m.material.name === 'hau_corps' || m.material.name === 'hau_col' || m.material.name === 'sho_corps' || m.material.name === 'sho_revers' || m.material.name === 'sho_corde'; m.frustumCulled = false; ombre(m); m.material = m.material.clone(); m.material.roughness = vel ? 1 : 0.85; m.material.metalness = 0; if (/^(pol|jea[NT]?|our|tqu|vst)$/.test(q)) m.material.userData.lisse = true; if (/^hauS?$/.test(q)) m.material.userData.jersey = true; if (/^(shoN?|pch[TN])$/.test(q)) m.material.userData.lisse = true; var mai = { bon_corps: 1, bon_revers: 2, bon_pompon: 3, cas_pompon_s: 3 }[m.material.name] || 0; if (q === 'our') mai = m.material.name === 'bon_noeud' ? 0 : 5; if (q === 'bon' || q === 'tqu') { mai = 0; m.material.userData.lisse = true; }   /* bonnet pompon (26 déc) : maille dans les images du fichier (tricot.py) */ if (k === 'bon') vel = true; if (/^(gno|cno|bno)$/.test(q) && /^(gan_poignet|bon_revers|bon_pompon|cha_revers)$/.test(m.material.name)) { mai = 4; vel = true; m.material.roughness = 1; } if (q === 'cch') { m.material.userData.lisse = true; if (m.material.name !== 'cha_revers') m.material.roughness = 0.6; } if (q === 'cno' && !mai) { vel = true; m.material.userData.noel = true; } if (k === 'bav' || k === 'cas') vel = true; if (k === 'cas') m.material.userData.lisse = true; if (k === 'noe') { vel = m.material.name !== 'noe_boucl'; mai = { noe_corps: 1, noe_four: 4 }[m.material.name] || 0; if (!vel) m.material.roughness = 0.42; } tissu(m.material, vel, mai === 5 ? (polT || (polT = polaire(T.THREE))) : mai === 4 ? (boucT || (boucT = bouclettes(T.THREE))) : (k === 'hau' && vel) || (k === 'cas' && /^cas_(tissu|visiere|patte|oreille|orint|bouton|museau)$/.test(m.material.name)) || (/^jea/.test(q) && vel) || q === 'our' || mai === 3 ? (bruitH || (bruitH = bruit(T.THREE))) : null, m.material.name === 'sho_corps' && !/^(jea|pch)/.test(q) ? (m.geometry.attributes.uv ? 2 : 1) : 0, mai); if (m.material.name === 'cas_tissu') raies(m.material); if (q === 'bon') duvet(m.material); if (q === 'pol' && m.material.name === 'hau_corps') multiMat(m.material, 'pol'); if (q === 'pol' && /^hau_(corps|col)$/.test(m.material.name)) ombreCol(m.material); if (/^jea/.test(q) && m.material.name === 'sho_corps') multiMat(m.material, 'jea'); if (m.material.name === 'bav_corps') { m.material.color.set('#ffffff'); m.material.map = imprimeBavoir(T.THREE); } } });
          if (k === 'cqe' || k === 'gan') g.scene.traverse(function (m) { if (m.isMesh) (k === 'cqe' ? pochoirCasque : pochoirBras)(m); if (m.isMesh && k === 'gan') m.material.stencilRef = m.material.stencilWriteMask = 10; });
          if (k === 'sho') g.scene.traverse(function (o) { var m = o.material; if (!o.isMesh || m.name !== 'sho_corde') return; o.renderOrder = 1.07; m.stencilWrite = true; m.stencilRef = 8; m.stencilWriteMask = 0; m.stencilFuncMask = 8; m.stencilFunc = 517; });   /* ceinture dessinée après les gants, jamais par-dessus (bit 8 = gants) ; la manchette reste derrière le T-shirt et le short (demande utilisateur : ne pas avancer tout le gant) */
          if (/^pch/.test(q)) pantalonChef(g.scene);
          if (q === 'cch' || q === 'bsk') g.scene.traverse(function (o) { if (o.isMesh && !/^cha_(semelle|dessous)$/.test(o.material.name)) sabotDevant(o.material); });
          if (CAT[k].os === 'haut') manchesDevant(g.scene); if (k === 'noe') noelPieces(g.scene);
          if (dbl && accObj[k]) accObj[k].visible = false;
          if (CAT[k].os) {
            accObj[k] = lierOs(g.scene, CAT[k].os); if (q === 'pol' || q === 'hauS' || q === 'vst') accObj[k].traverse(function (o) { if (o.isMesh) hautAssis(o); }); if (q === 'hau') accObj[k].traverse(function (o) { if (o.isSkinnedMesh) hautRentre(o); }); if (k === 'sho') { shoV[q] = accObj[k]; var mS = function (n) { var L = []; accObj.sho.traverse(function (o) { if (o.isSkinnedMesh && o.material.name === n) L.push(o); }); return L; }; mS('sho_corde').forEach(cordeAssise); basAssis(mS('sho_corps'), mS('sho_revers'), mS('sho_fil').concat(mS('sho_badge'), mS('sho_trait')), /^jea/.test(q) ? 1 : 2); if (/^pch/.test(q)) carreauxAssis(mS('sho_corps')[0], mS('sho_revers')); }
            if (k === 'gan') { gantPrep(); accObj[k].traverse(function (o) { manchette(o); }); var mfE = []; accObj[k].traverse(function (m) { if (m.isSkinnedMesh) mfE.push(m); if (m.isMesh) m.renderOrder = 1.06; }); formeEcoute(T.THREE, T.scene, mfE, []); mfE.forEach(function (m) { if (/^gan_(poignet|fil)$/.test(m.material.name)) gantDevant(m); }); }   /* moufles : dos bombé de la pose écoute ; dessinées après la manche redessinée (1.05, sans profondeur), sinon le gant rentrait dedans quand l'avant-bras se lève */
          } else { accObj[k] = g.scene; T.root.children[0].add(g.scene); }
          if (dbl) accV[q] = accObj[k];   /* 16 déc : le « else » s'était raccroché au test des moufles -> haut, short, chaussures impossibles à enlever ou recolorer */
          majTenue();
        })
        .catch(function (e) { accLoad[q] = 0; prepKO++; if (q === 'sho' || q === 'pchT') { shoKO = true; if (accObj.hau && tenueGet().hau) accObj.hau.visible = true; } console.warn('Accessoire ' + k + ' : ' + (e && e.message || e)); })
        .then(function () { accN--; });
    });
    if (!prepT && !(SAL && SAL.jeux)) try { localStorage.setItem('yam_patate3d_fich', JSON.stringify(fich)); } catch (e) {}   /* chargés dès la prochaine ouverture */
    if (accObj.gan) accObj.gan.traverse(function (m) { if (m.isMesh && m.material.name === 'gan_poignet') m.visible = !(accObj.noe && accObj.noe.visible) || CACHE.poiN > 0; });   /* Noël : la fourrure du poignet remplace la manchette du gant */
    ordreBavoir(); if (TP) TP.geos = null; if (DP) DP.geos = null; ALL[0].geos = ALL[1].geos = null;   /* nouvel habit chargé : les manches et moufles suivent aussi l'allongement du bras de la tétine */
  }
  function ordreBavoir() {   /* 18 déc (demande utilisateur) : tétine portée = TOUJOURS devant le bavoir : bavoir dessiné après le corps sans écrire sa profondeur, puis la tétine */
    var on = !!(accObj.tet && accObj.tet.visible), b = accObj.bav; bavoirDevant(); if (!b) return;
    b.traverse(function (m) { if (!m.isMesh || !/^bav_/.test(m.material.name)) return; m.material.depthWrite = !on; m.renderOrder = on ? ({ bav_corps: 1, bav_bord: 1.1, bav_lien: 1.1, bav_piq: 1.2 }[m.material.name] || 1) : 0; });
  }
  function bavoirDevant() {   /* 22 déc (demande utilisateur) : assise, le bavoir passe devant l'attache des jambes. Il marque ses pixels (bit 4 du pochoir) et les jambes, dessinées après lui, n'écrivent pas dessus. Debout : rien ne change. */
    if (!T || !S) return; var on = !!S.assis, b = accObj.bav;
    if (b) b.traverse(function (o) { var m = o.material; if (!o.isMesh || !/^bav_/.test(m.name)) return; m.stencilWrite = on; m.stencilRef = 4; m.stencilWriteMask = 4; m.stencilFunc = 519; m.stencilZPass = 7681; });
    T.root.traverse(function (o) { if (!o.isMesh || !/^jambe[01]$/.test(o.name)) return; var m = o.material; o.renderOrder = on ? 1.5 : 0; m.stencilWrite = on && !!(b && b.visible); m.stencilRef = 4; m.stencilWriteMask = 0; m.stencilFuncMask = 4; m.stencilFunc = 517; });
  }
  function lierOs(sc, nom) {   /* gants, chaussures : maillage à os (copie des mains de bras0/bras1, des pieds de jambe0/jambe1), raccroché au squelette de la patate par le nom des os -> il plie avec les doigts, suit les pieds */
    var pm = null; T.root.traverse(function (m) { if (!pm && m.isSkinnedMesh && m.name === 'bras0') pm = m; });
    var ix = {}; pm.skeleton.bones.forEach(function (b, i) { ix[b.name] = i; });
    var gr = sc.getObjectByName(nom), ms = [];
    gr.traverse(function (m) { if (m.isSkinnedMesh) ms.push(m); });
    ms.forEach(function (m) {
      var os = m.skeleton.bones.map(function (b) { return pm.skeleton.bones[ix[b.name]]; });
      var inv = m.skeleton.bones.map(function (b) { return pm.skeleton.boneInverses[ix[b.name]]; });
      m.bind(new T.THREE.Skeleton(os, inv), pm.bindMatrix);
    });
    gr.position.copy(pm.position); gr.quaternion.copy(pm.quaternion); gr.scale.copy(pm.scale);
    pm.parent.add(gr); return gr;
  }
  var OMB = { dir: [-0.8, 3, 1.4], taille: 1024, flou: 4, biais: -0.0005, force: 0.7, fade: [0.0, 0.15] }, OMB_C = /^(hau_col)$/, OMB_R = /^(hau_corps)$/;   /* ombres portées (11 déc) : qui projette (OMB_C), qui reçoit (OMB_R), par nom de pièce ou de matériau ; force = part de la lumière retirée au plus noir de l'ombre ; seulement le col sur le haut (11 déc : ombre de la corde sur le short essayée puis refusée, les autres ombres abandonnées) */
  /* 16 déc : casque audio. Le bras levé (coucou, fête) passe derrière l'écouteur : au lieu de changer l'animation, bras et moufles marquent
     leurs pixels visibles (bit 2 du pochoir ; la paupière utilise la valeur 1) et le casque, dessiné après eux, ne se dessine pas sur ces pixels.
     Un bras caché par la tête ne marque rien : le casque reste devant lui. */
  function pochoirBras(o) { var m = o.material; m.stencilWrite = true; m.stencilRef = 2; m.stencilWriteMask = 2; m.stencilFunc = 519; m.stencilZPass = 7681; o.renderOrder = 1; }   /* 519 = Always, 7681 = Replace */
  var SERRE = { fin: 0, h: 0.06, f: 0.2, k: [{ value: 0 }, { value: 0 }] };   /* manche courte : l'ourlet se resserre en APPLAUDISSANT seulement (creux entre les deux) ; ailleurs il est déjà au plus près : la peau traversait la manche (pouf, fête) ; f : part du rayon */
  function manchesDevant(sc) {   /* 16 déc : manches du haut (triangles liés aux os du bras) séparées en un 2e maillage dessiné comme le bras, par-dessus le casque ; le corps du T-shirt reste derrière l'écouteur (au repos, l'épaule du T-shirt est en partie sous l'écouteur) */
    var TH = T.THREE, L = []; sc.traverse(function (m) { if (m.isSkinnedMesh) L.push(m); });
    L.forEach(function (m) {
      var g = m.geometry, ix = g.index, si = g.attributes.skinIndex, sw = g.attributes.skinWeight; if (!ix || !si || !sw) return;
      var B = m.skeleton.bones.map(function (b) { return /^os_(bras|avant|main|doigt|pouce)/.test(b.name); }), a = new Float32Array(si.count), i, j;
      for (i = 0; i < si.count; i++) for (j = 0; j < 4; j++) if (B[si.getComponent(i, j)]) a[i] += sw.getComponent(i, j);
      var c = [], s = [[], []], P = g.attributes.position; for (i = 0; i < ix.count; i += 3) { var p = ix.getX(i), q = ix.getX(i + 1), r = ix.getX(i + 2); (a[p] + a[q] + a[r] > 1.5 ? s[P.getX(p) < 0.0055 ? 0 : 1] : c).push(p, q, r); }
      if (!s[0].length && !s[1].length) return;
      g.setIndex(c);
      var f0 = m.material.onBeforeCompile, k0 = m.material.customProgramCacheKey;
      s.forEach(function (t, d) {   /* une manche par bras */
        if (!t.length) return;
        var X = axeOs(m, 'os_bras' + d, 'os_avant' + d), vx = new TH.Vector3(); t.forEach(function (i) { SERRE.fin = Math.max(SERRE.fin, vx.fromBufferAttribute(P, i).sub(X.A).dot(X.d)); });
        var g2 = new TH.BufferGeometry(); Object.keys(g.attributes).forEach(function (n) { g2.setAttribute(n, g.attributes[n]); }); g2.setIndex(t);

        var m2 = m.material.clone(); m2.userData.manche = d + 1;
        m2.onBeforeCompile = function (sh) { f0.call(this, sh); sh.uniforms.uSeA = { value: X.A }; sh.uniforms.uSeD = { value: X.d }; sh.uniforms.uSeK = SERRE.k[d]; sh.vertexShader = 'uniform vec3 uSeA;uniform vec3 uSeD;uniform float uSeK;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 seR=position-uSeA;float seL=dot(seR,uSeD);seR-=uSeD*seL;transformed-=seR*uSeK*smoothstep(' + (SERRE.fin - SERRE.h).toFixed(4) + ',' + SERRE.fin.toFixed(4) + ',seL);'); };
        m2.customProgramCacheKey = function () { return k0.call(this) + '|manche'; };
        var o = new TH.SkinnedMesh(g2, m2); o.name = m.name + '_manche' + d; o.frustumCulled = false; o.castShadow = m.castShadow; o.receiveShadow = m.receiveShadow;
        o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.scale.copy(m.scale); o.bind(m.skeleton, m.bindMatrix); m.parent.add(o); pochoirBras(o);
      });
    });
  }
  /* 22 déc : ensemble de Noël (noe). Découpé par os : tunique (fixe), manches (dessinées avec les bras).
     Manche longue : la peau du bras est cachée jusqu'au milieu de la fourrure du poignet (cacheMaj) ; cette fourrure prend la place de la manchette des gants (gan_poignet cachée) et suit la main comme elle (uGaE). */
  var noeP = { tun: [], man: [], jam: [], ent: [], mar: [] };
  /* RÈGLE D'OR : la peau n'est jamais coupée, amincie ni renvoyée ; c'est la manche qui suit le bras. Chaque point du tissu reprend les attaches (os) de la peau juste en dessous de lui : le tissu se plie exactement comme le bras, dans tous les gestes. Doigts et pouce comptent comme la main ; de la main, le tissu prend la place du poignet (il s'allonge avec le bras) mais pas la rotation (suitMain), sinon elle le tordait en papier de bonbon. Réutilisable pour toute manche */
  var SUIT = { n: 4, f: [0.2, 0.215], mg: 0.012 }, POIM = { y: [-0.245, -0.15], ep: 0.0055, m: [] };   /* n : points de peau lus autour ; f : hauteurs où le bout de manche rejoint la fourrure ; mg : écart peau-tissu */
  function suitMain(o, d) {
    var m = o.material, f = m.onBeforeCompile, k = m.customProgramCacheKey, B = o.skeleton, x = function (n) { return B.bones.findIndex(function (b) { return b.name === n + d; }); }, a = x('os_avant'), h = x('os_main'), W = new T.THREE.Vector3().setFromMatrixPosition(B.boneInverses[h].clone().invert());
    m.onBeforeCompile = function (sh) { f.call(this, sh); if (m.name !== 'noe_four') netTissu(sh, o, d); sh.uniforms.uSuW = { value: W }; sh.vertexShader = 'uniform vec3 uSuW;\n' + sh.vertexShader.replace('#include <skinbase_vertex>', '#include <skinbase_vertex>\n#ifdef USE_SKINNING\n{mat4 sA=getBoneMatrix(' + a + '.0),sH=getBoneMatrix(' + h + '.0);vec4 sW=vec4(uSuW,1.0);sA[3].xyz+=(sH*sW).xyz-(sA*sW).xyz;' + ['x', 'y', 'z', 'w'].map(function (c) { return 'if(abs(skinIndex.' + c + '-' + h + '.0)<0.5)boneMat' + c.toUpperCase() + '=sA;'; }).join('') + '}\n#endif'); };
    m.customProgramCacheKey = function () { return k.call(this) + '|suit7' + d; }; m.needsUpdate = true;
  }
  function suitBras(g, sk, t, d, mg) {   /* mg : marge minimale entre la peau et le tissu ; trop étroit, le tissu est élargi */
    var b = T.root.getObjectByName('bras' + d); if (!b) return; var A = b.geometry.attributes, bi = {}, N = b.skeleton.bones.map(function (x) { return x.name.replace(/os_(doigt\d_|pouce)/, 'os_main'); }), P = g.attributes.position, TH = T.THREE, J0 = g.attributes.skinIndex, W0 = g.attributes.skinWeight, J = new TH.Uint16BufferAttribute(new Uint16Array(P.count * 4), 4), W = new TH.Float32BufferAttribute(new Float32Array(P.count * 4), 4), R = P.clone(), ax = axeOs({ skeleton: sk, bindMatrixInverse: b.bindMatrixInverse }, 'os_bras' + d, 'os_avant' + d), nv = new TH.Vector3(), nq = new TH.Vector3(), Q = [], i, j, k;
    sk.bones.forEach(function (x, n) { bi[x.name] = n; }); for (i = 0; i < A.position.count; i += 2) { k = Math.floor(A.position.getY(i) / 0.02); (Q[k + 100] = Q[k + 100] || []).push(i); }
    for (i = 0; i < P.count; i++) for (k = 0; k < 4; k++) { J.setComponent(i, k, J0.getComponent(i, k)); W.setComponent(i, k, W0.getComponent(i, k)); } var vu = {}, X = A.position, nb = SUIT.n;
    t.forEach(function (v) {
      if (vu[v]) return; vu[v] = 1; if (!mg) { for (k = 0; k < 4; k++) { J.setComponent(v, k, k ? 0 : bi['os_main' + d]); W.setComponent(v, k, k ? 0 : 1); } return; }   /* fourrure du poignet : d'un bloc, elle garde toujours sa taille (partagée entre avant-bras et main, elle s'étirait : refusé) */
      var x = P.getX(v), y = P.getY(v), z = P.getZ(v), m = [], s = {};
      for (var iy = Math.floor(y / 0.02) + 97; iy < Math.floor(y / 0.02) + 104; iy++) for (i = 0; i < (Q[iy] ? Q[iy].length : 0); i++) { var q = Q[iy][i], e = X.getX(q) - x, f = X.getY(q) - y, h = X.getZ(q) - z, D = e * e + f * f + h * h; if (m.length < nb || D < m[nb - 1][0]) { for (j = m.length; j > 0 && m[j - 1][0] > D; j--); m.splice(j, 0, [D, q]); if (m.length > nb) m.pop(); } }
      m.forEach(function (o) { var p = 1 / (o[0] + 1e-5); for (k = 0; k < 4; k++) { var w = A.skinWeight.getComponent(o[1], k); if (w) { var n = N[A.skinIndex.getComponent(o[1], k)]; s[n] = (s[n] || 0) + w * p; } } });
      if (!m.length) return; var fi = lisseE(SUIT.f[0], SUIT.f[1], -y), to = 0; if (fi) { Object.keys(s).forEach(function (n) { to += s[n]; s[n] *= 1 - fi; }); s['os_main' + d] = (s['os_main' + d] || 0) + to * fi; }   /* le bout de la manche rejoint la fourrure */ var L = Object.keys(s).filter(function (n) { return bi[n] !== undefined; }).sort(function (a, c) { return s[c] - s[a]; }).slice(0, 4), S0 = 0; L.forEach(function (n) { S0 += s[n]; });
      for (k = 0; k < 4; k++) { J.setComponent(v, k, L[k] ? bi[L[k]] : 0); W.setComponent(v, k, L[k] ? s[L[k]] / S0 : 0); }
      if (mg) { nv.set(x, y, z).sub(ax.A); nv.addScaledVector(ax.d, -nv.dot(ax.d)); var ra = nv.length(), rp = 0; if (ra < 1e-4) return; nv.divideScalar(ra); m.forEach(function (o) { nq.fromBufferAttribute(X, o[1]).sub(ax.A); rp = Math.max(rp, nq.dot(nv)); }); if (ra < rp + mg) R.setXYZ(v, x + nv.x * (rp + mg - ra), y + nv.y * (rp + mg - ra), z + nv.z * (rp + mg - ra)); }
    });
    g.setAttribute('skinIndex', J); g.setAttribute('skinWeight', W); g.setAttribute('position', R);
  }
  /* poignet de la moufle sous la manche de Noël (sa manchette blanche y est cachée) : un tissu de la couleur de la moufle, posé sur la peau du bras à ep d'écart ; la peau se voyait entre la moufle et la fourrure. Il partage la forme du bras, donc il suit tous les gestes */
  function poignetMoufle(on) {
    if (on && !POIM.m.length) { var TH = T.THREE, cou = null; accObj.gan.traverse(function (m) { if (m.isMesh && m.material.name === 'gan_main') cou = m.material; }); if (!cou) return; POIM.c = cou.color.clone();
      [0, 1].forEach(function (d) {
        var b = T.root.getObjectByName('bras' + d), g = new TH.BufferGeometry(), P = b.geometry.attributes.position, I = b.geometry.index.array, t = [], i, ok = function (v) { var y = P.getY(v); return y > POIM.y[0] && y < POIM.y[1]; };
        Object.keys(b.geometry.attributes).forEach(function (k) { g.setAttribute(k, b.geometry.attributes[k]); }); g.morphAttributes = b.geometry.morphAttributes; g.morphTargetsRelative = b.geometry.morphTargetsRelative;
        for (i = 0; i < I.length; i += 3) if (ok(I[i]) && ok(I[i + 1]) && ok(I[i + 2])) t.push(I[i], I[i + 1], I[i + 2]); g.setIndex(t);
        var m = b.material.clone(), f = b.material.onBeforeCompile, k = b.material.customProgramCacheKey; m.name = 'poignet_moufle';
        m.onBeforeCompile = function (sh) { f.call(this, sh); sh.uniforms.uPoC = { value: POIM.c }; sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', 'transformed+=normal*' + POIM.ep.toFixed(4) + ';\n#include <skinning_vertex>'); sh.fragmentShader = 'uniform vec3 uPoC;\n' + sh.fragmentShader.replace('#include <lights_physical_fragment>', 'diffuseColor.rgb=uPoC;\n#include <lights_physical_fragment>').replace('#include <opaque_fragment>', 'outgoingLight=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;\n#include <opaque_fragment>'); };
        m.customProgramCacheKey = function () { return k.call(this) + '|poim2'; };
        var o = new TH.SkinnedMesh(g, m); o.name = 'poignet_moufle' + d; o.frustumCulled = false; o.renderOrder = b.renderOrder; o.position.copy(b.position); o.quaternion.copy(b.quaternion); o.scale.copy(b.scale); o.bind(b.skeleton, b.bindMatrix); o.morphTargetInfluences = b.morphTargetInfluences; o.morphTargetDictionary = b.morphTargetDictionary; b.parent.add(o); POIM.m.push(o);
      }); }
    if (on) accObj.gan.traverse(function (m) { if (m.isMesh && m.material.name === 'gan_main') POIM.c.copy(m.material.color); });
    POIM.m.forEach(function (o, d) { o.visible = !!on && GANT.cp.value[d] > 0.5; });
  }
  function noelPieces(sc) {
    var TH = T.THREE, L = []; noeP = { tun: [], man: [], jam: [], ent: [], mar: [] }; sc.traverse(function (m) { if (m.isSkinnedMesh) L.push(m); });
    L.forEach(function (m) {
      var g = m.geometry, ix = g.index, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, P = g.attributes.position, i, j, q = [[], [], [], [], []];   /* tunique, manche 0, manche 1, jambes, entrejambe */
      var B = m.skeleton.bones.map(function (b) { return /^os_(bras|avant|main)/.test(b.name) ? 1 : /^os_(cuisse|jambe|pied)/.test(b.name) ? 2 : 0; }), a = [new Float32Array(si.count), new Float32Array(si.count), new Float32Array(si.count)];
      for (i = 0; i < si.count; i++) for (j = 0; j < 4; j++) a[B[si.getComponent(i, j)]][i] += sw.getComponent(i, j);
      for (i = 0; i < ix.count; i += 3) { var x = ix.getX(i), y = ix.getX(i + 1), z = ix.getX(i + 2), s = function (k) { return a[k][x] + a[k][y] + a[k][z] > 1.5; }; q[s(1) ? (P.getX(x) < 0.0055 ? 1 : 2) : s(2) ? 3 : 0].push(x, y, z); }
      if (q[3].length && m.material.name === 'noe_corps') {   /* entrejambe : le reste du morceau relié aux jambes (il a le même os que la tunique) */
        var li = new Uint8Array(P.count), en = true, t0 = q[0]; q[3].forEach(function (v) { li[v] = 1; });
        while (en) { en = false; for (i = 0; i < t0.length; i += 3) { var nb = li[t0[i]] + li[t0[i + 1]] + li[t0[i + 2]]; if (nb && nb < 3) { li[t0[i]] = li[t0[i + 1]] = li[t0[i + 2]] = 1; en = true; } } }
        q[0] = []; for (i = 0; i < t0.length; i += 3) q[li[t0[i]] ? 4 : 0].push(t0[i], t0[i + 1], t0[i + 2]);
      }
      g.setIndex(q[0]); noeP.tun.push(m); if (m.material.name === 'noe_corps') noelFond(TH, m); if (/^noe_(corps|floc)$/.test(m.material.name)) colTissu(m);
      if (m.material.name === 'noe_four') { colLigne(m);   /* col : avancé de CONTACT.col vers nous, la manche posée contre lui passe dessous ; un bras vraiment devant reste devant */
        m.userData.four = [m.material.onBeforeCompile, m.material.customProgramCacheKey]; var fc = m.material.onBeforeCompile, kc = m.material.customProgramCacheKey, mc = m.material = m.material.clone(); mc.name = 'noe_four';
        mc.onBeforeCompile = function (sh) { fc.call(this, sh); sh.uniforms.uCol = CACHE.col; sh.uniforms.uEcC = COLB.c; sh.uniforms.uTet = COLB.tet; sh.uniforms.uTeR = COLB.teR; colUni(sh); sh.uniforms.uEmK0 = EMM.kc[0]; sh.uniforms.uEmK1 = EMM.kc[1];
          sh.vertexShader = COLF + 'uniform float uEmK0;uniform float uEmK1;uniform vec2 uCol;uniform float uEcC;uniform vec4 uTet;uniform vec2 uTeR;\n' + sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\nif(position.y>-0.2){float cK=transformed.x<0.0055?uEmK0:uEmK1;vec3 cA=colA(transformed,cK);float cH=colH(transformed,cK);transformed.y=cA.x-(cA.x-transformed.y)*cA.z+uEmA2[0]*cH;transformed.xz+=normalize(transformed.xz-vec2(0.0055,0.033))*uEmA2[5]*cH;}').replace('#include <project_vertex>', '#include <project_vertex>\nif(position.y>-0.2){vec3 pE=mvPosition.xyz;float mE=smoothstep(-uEcC,uEcC,position.x-0.0055);vec3 pT=(modelViewMatrix*vec4(uTet.xyz,1.0)).xyz;float tE=1.0-uTet.w*(1.0-smoothstep(uTeR.x,uTeR.y,length(pE.xy/pE.z-pT.xy/pT.z)*abs(pT.z)));vec4 pC=projectionMatrix*vec4(pE*(1.0-tE*mix(uCol.x,uCol.y,mE)/length(pE)),1.0);gl_Position.z=pC.z/pC.w*gl_Position.w;}'); };
        mc.customProgramCacheKey = function () { return kc.call(this) + '|col7'; };
      }
      q.forEach(function (t, n) {
        if (!n || !t.length) return;
        var g2 = new TH.BufferGeometry(); Object.keys(g.attributes).forEach(function (k) { g2.setAttribute(k, g.attributes[k]); }); g2.setIndex(t); if (n < 3 && m.material.name !== 'noe_floc') g2 = (m.material.name === 'noe_four' ? boudin : epauleFermee)(m, g2, t, n - 1); else if (n < 3) floconsTournes(m, g2, t, n - 1); if (n < 3) suitBras(g2, m.skeleton, Array.from(g2.index.array), n - 1, m.material.name === 'noe_corps' ? SUIT.mg : m.material.name === 'noe_floc' ? SUIT.mg + 0.0015 : 0);
        var m2 = m.material.clone(), o; var F0 = m.userData.four || [m.material.onBeforeCompile, m.material.customProgramCacheKey]; m2.onBeforeCompile = F0[0]; m2.customProgramCacheKey = F0[1];   /* poignets et jambes : sans le réglage du col (il tirait le haut du boudin vers le corps) */
        o = new TH.SkinnedMesh(g2, m2); o.name = 'noel_' + n + m.material.name; o.frustumCulled = false; o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.scale.copy(m.scale); o.bind(m.skeleton, m.bindMatrix); m.parent.add(o);
        if (n === 4) { noeP.ent.push(o); return; }
        if (n === 3) {
          noeP.jam.push(o);
          if (m2.name === 'noe_corps') {   /* genou assis : ombre dans le pli où il touche le pull (rouge sur rouge, on ne le voyait pas) */
            var f3 = m2.onBeforeCompile, k3 = m2.customProgramCacheKey;
            m2.onBeforeCompile = function (sh) { f3.call(this, sh); sh.uniforms.uOmG = CACHE.omG; sh.fragmentShader = 'uniform vec4 uOmG;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=1.0-uOmG.w*uOmG.z*(1.0-smoothstep(uOmG.x,uOmG.y,abs(dot(normalize(vNormal),normalize(vViewPosition)))));\n#include <opaque_fragment>'); };
            m2.customProgramCacheKey = function () { return k3.call(this) + '|genou'; };
          }
          return;
        }
        pochoirBras(o); if (m2.name !== 'noe_four') { m2.stencilFuncMask = 16; o.userData.d = n - 1; noeP.man.push(o); }   /* la manche ne passe jamais sur le col (bit 16) : elle le mordait, mains sur le ventre */
        o.userData.d = n - 1; (noeP.mar = noeP.mar || []).push(o); m2.stencilWriteMask = 34;   /* bit 32 : manche d'un bras levé ou replié, le col s'arrête à son bord (colMaj) */
        suitMain(o, n - 1);
        var k = m2.customProgramCacheKey;
        if (m2.name === 'noe_corps') {   /* doublure : l'intérieur et le bout de la manche sont blancs, comme la fourrure (le rouge dépassait entre elle et la main) */
          var f5 = m2.onBeforeCompile;
          m2.onBeforeCompile = function (sh) { f5.call(this, sh); sh.vertexShader = 'varying float vDoY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDoY=position.y;'); sh.uniforms.uDoB = CACHE.doB; sh.fragmentShader = 'uniform float uDoB;varying float vDoY;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'if(!gl_FrontFacing&&vDoY<uDoB)outgoingLight=vec3(0.62,0.58,0.56);\n#include <opaque_fragment>'); };
        }
        else if (m2.name === 'noe_floc') {   /* flocon vu par la tranche : il ne laissait qu'un trait blanc au bord de la manche */
          var f6 = m2.onBeforeCompile;
          m2.onBeforeCompile = function (sh) { f6.call(this, sh); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'if(abs(dot(normalize(vNormal),normalize(vViewPosition)))<0.5)discard;\n#include <opaque_fragment>'); };
        }
        m2.customProgramCacheKey = function () { return k.call(this) + '|noel2' + m2.name; }; if (m2.name !== 'noe_four') emmanchure(o, n - 1); if (n === 1 && m2.name === 'noe_corps') gantDevant(o, true); if (n === 1 && m2.name === 'noe_floc') GANT.floc = o;
      });
    });
    noelAssise();
  }
  /* col de Noël : dessiné APRÈS les manches, il s'arrête exactement à leur bord (pochoir : colPochoir) ; bras au repos, il les recouvre. Plus jamais écrasé ni déformé (il disparaissait en applaudissant). w : force par bras (0 repos, 1 bras levé, replié ou tenant quelque chose), c : raccord doux des deux moitiés au milieu (sinon fente), haut, hs : bras levé très haut, av : avance du bord */
  var COLB = { tet: { value: { x: 0, y: 0, z: 0, w: 0 } } /* centre de la tétine, force : autour d'elle le col n'est plus avancé vers nous, sinon il passait devant */, teR: { value: [0.12, 0.2] }, obj: 0 /* tétine, doudou en main : le col reste devant la manche */, w: { value: [0, 0] }, c: { value: 0.06 }, haut: [0, 0], hs: [0, 0.2], av: { value: 0.01 } };
  /* bras levé : l'épaule de la manche rentre dans le pull, le bout du col restait posé en rond sur elle. Une copie invisible de la manche, un peu avancée, prolonge le vrai bord : le col s'y arrête des deux côtés */
  function colBord() {
    noeP.bord = []; noeP.mar.forEach(function (o) {
      if (o.material.name !== 'noe_corps') return; var d = o.userData.d, m = o.material.clone(), f = o.material.onBeforeCompile, k = o.material.customProgramCacheKey;
      m.colorWrite = false; m.depthWrite = false; m.stencilWrite = true; m.stencilRef = 32; m.stencilWriteMask = 32; m.stencilFunc = 514; m.stencilFuncMask = 16; m.stencilZPass = 7681;   /* sur le tissu seulement (bit 16 = peau) : sur la peau, il laissait un vide */
      m.onBeforeCompile = function (sh) { f.call(this, sh); sh.uniforms.uAvB = COLB.av; sh.vertexShader = 'uniform float uAvB;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 pA=projectionMatrix*vec4(mvPosition.xyz*(1.0-uAvB/length(mvPosition.xyz)),1.0);gl_Position.z=pA.z/pA.w*gl_Position.w;}'); };
      m.customProgramCacheKey = function () { return k.call(this) + '|bord'; };
      var c = new T.THREE.SkinnedMesh(o.geometry, m); c.name = 'noel_bord' + d; c.userData.d = d; c.frustumCulled = false; c.castShadow = c.receiveShadow = false; c.renderOrder = 1.01; c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.bind(o.skeleton, o.bindMatrix); o.parent.add(c); noeP.bord.push(c);
    });
  }
  function colPochoir() { if (!noeP.bord && noeP.mar.length) colBord(); (noeP.bord || []).forEach(function (o) { o.visible = COLB.haut[o.userData.d] > 0.5; });

    (noeP.mar || []).forEach(function (o) { o.material.stencilRef = COLB.w.value[o.userData.d] > 0.5 && !(EMM.sous && EMM.kc[o.userData.d].value > 0.3) ? 34 : 2; });   /* col levé en arche (console, pouf) : la manche est SOUS lui, pas de découpe (lambeaux) */
  }
  function colMaj() {   /* force par bras : 0 au repos, 1 bras levé, replié ou tenant quelque chose */
    if (!CACHE.man.value) return; T.root.updateMatrixWorld(true); var V = T.THREE.Vector3, a = new V(), b = new V(), q = new T.THREE.Vector3(0, 1, 0).transformDirection(T.root.matrixWorld);
    [0, 1].forEach(function (c) { var h = T.root.getObjectByName('os_bras' + c), e = T.root.getObjectByName('os_avant' + c); if (!h || !e) return; a.setFromMatrixPosition(h.matrixWorld); b.setFromMatrixPosition(e.matrixWorld).sub(a).normalize(); var w = lisseE(-0.6, -0.3, b.dot(q)); COLB.haut[c] = S.yE && S.yE[c] > 0 ? 0 : lisseE(COLB.hs[0], COLB.hs[1], b.dot(q));   /* mains aux yeux : la manche a son vrai bord devant le col, la copie laissait un éclat de peau */
      COLB.dot = COLB.dot || []; COLB.dot[c] = b.dot(q); var mn = T.root.getObjectByName('os_main' + c); emmMaj(c, b.dot(q), mn ? a.setFromMatrixPosition(mn.matrixWorld).sub(new V().setFromMatrixPosition(e.matrixWorld)).normalize().dot(q) : 0); var O = c ? S.tet : S.dou;
      COLB.w.value[c] = Math.max(w, S.vE && S.jo ? S.vE[c] : 0, S.yE ? Math.min(1, 2 * S.yE[c]) : 0, S.prU ? S.prU[c] : 0, O && O.on ? COLB.obj * lisse(O.W) : 0); CACHE.col.value[c] = CACHE.colD[0] * (1 - COLB.w.value[c]); SERRE.k[c].value = S.bU ? SERRE.f * S.bU[c] : 0; }); if (accObj.noe && accObj.noe.visible) { colTetine(); colPochoir(); }
  }
  function colTetine() {
    var X = S.tet, t = COLB.tet.value, m = noeP.tun.filter(function (o) { return o.material.name === 'noe_four'; })[0], c = X && X.on && m && accObj.tet; t.w = 0; if (!c) return;
    var v = tetCentre(); m.worldToLocal(v); t.x = v.x; t.y = v.y; t.z = v.z; t.w = lisse(X.t);
  }
  function tetCentre() { var ob = accObj.tet, u = ob.userData, V = T.THREE.Vector3; ob.updateWorldMatrix(true, true); if (!u.centre) { var c = null; ob.traverse(function (o) { if (!c && o.isMesh && /^tet_corps/.test(o.material.name || '')) c = o; }); c = c || ob; u.centre = [c, c.geometry ? (c.geometry.computeBoundingBox(), c.geometry.boundingBox.getCenter(new V())) : new V()]; } return u.centre[0].localToWorld(u.centre[1].clone()); }
  function axeOs(m, n0, n1) { var V = T.THREE.Vector3, sk = m.skeleton, p = function (n) { return new V().setFromMatrixPosition(sk.boneInverses[sk.bones.findIndex(function (b) { return b.name === n; })].clone().invert()).applyMatrix4(m.bindMatrixInverse); }, A = p(n0), d = p(n1).sub(A).normalize(), u = new V(0, 0, 1).addScaledVector(d, -d.z).normalize(); return { A: A, d: d, u: u, v: new V().crossVectors(d, u), l: p(n1).distanceTo(A) }; }
  function tours(m, t, X, garder) {   /* rayon mini et maxi autour de l'os, par secteur, lissés */
    var P = m.geometry.attributes.position, NS = 64, v = new T.THREE.Vector3(), q = [], a0 = 9, a1 = -9, k;
    for (k = 0; k < NS; k++) q.push([9, 0]);
    Array.from(new Set(t)).forEach(function (i) { v.fromBufferAttribute(P, i).sub(X.A); var a = v.dot(X.d); if (garder && !garder(a, i)) return; a0 = Math.min(a0, a); a1 = Math.max(a1, a); v.addScaledVector(X.d, -a); var rr = v.length(), s = Math.floor((Math.atan2(v.dot(X.v), v.dot(X.u)) / (2 * Math.PI) + 1) * NS) % NS; q[s][0] = Math.min(q[s][0], rr); q[s][1] = Math.max(q[s][1], rr); });
    var L = q.map(function (e, s) { var x = 0, y = 0, n = 0, j; for (j = -4; j <= 4; j++) { var w = q[(s + j + NS) % NS]; if (w[1]) { x += w[0]; y += w[1]; n++; } } return n ? [x / n, y / n] : [0.05, 0.06]; });
    return { n: NS, r: L, a0: a0, a1: a1 };
  }
  function pieceOs(m, base, pts, tri, os) {   /* maillage neuf, lié à un seul os (base : morceau à garder avec, ou rien) */
    var TH = T.THREE, g = new TH.BufferGeometry(), n0 = base ? base.attributes.position.count : 0, n = pts.length, b = m.skeleton.bones.findIndex(function (x) { return x.name === os; }), p = new Float32Array(n * 3);
    pts.forEach(function (v, i) { p[3 * i] = v.x; p[3 * i + 1] = v.y; p[3 * i + 2] = v.z; }); var h = new TH.BufferGeometry(); h.setAttribute('position', new TH.BufferAttribute(p, 3)); h.setIndex(tri); h.computeVertexNormals();
    Object.keys(m.geometry.attributes).forEach(function (k) {
      var A = m.geometry.attributes[k], z = A.itemSize, C = A.array.constructor, r = new C((n0 + n) * z), i; if (base) r.set(A.array);
      for (i = 0; i < n; i++) { var o = (n0 + i) * z; if (k === 'position') r.set(p.subarray(3 * i, 3 * i + 3), o); else if (k === 'normal') r.set(h.attributes.normal.array.subarray(3 * i, 3 * i + 3), o); else if (k === 'skinIndex') r[o] = b; else if (k === 'skinWeight') r[o] = A.normalized ? 255 : 1; }
      g.setAttribute(k, new TH.BufferAttribute(r, z, A.normalized));
    });
    g.setIndex((base ? Array.from(base.index.array) : []).concat(tri.map(function (i) { return i + n0; }))); return g;
  }
  function floconsTournes(m, g, t, c) {   /* flocons des manches : normale = sens opposé au bras (leur tranche regardait vers nous : longs traits blancs au bord de la manche) */
    var X = axeOs(m, 'os_bras' + c, 'os_avant' + c), Y = axeOs(m, 'os_avant' + c, 'os_main' + c), P = m.geometry.attributes.position, A = m.geometry.attributes.normal.clone(), v = new T.THREE.Vector3();
    Array.from(new Set(t)).forEach(function (i) { v.fromBufferAttribute(P, i).sub(Y.A); var D = v.dot(Y.d) > 0 ? Y : X; if (D === X) v.fromBufferAttribute(P, i).sub(X.A); v.addScaledVector(D.d, -v.dot(D.d)).normalize(); A.setXYZ(i, v.x, v.y, v.z); }); g.setAttribute('normal', A);
  }
  var BOUD = { ep: 1, fond: 0.6, bos: 0.0009 };   /* épaisseur, hauteur du fond, bosses */
  function boudin(m, g, t, c) {   /* fourrure du poignet : l'anneau d'origine est ouvert et déchiré (on voyait le ventre à travers) ; boudin fermé de même taille, avec un fond que la main traverse */
    var X = axeOs(m, 'os_avant' + c, 'os_main' + c), Q = tours(m, t, X), NS = Q.n, NT = 20, pts = [], tri = [], s, k, am = (Q.a0 + Q.a1) / 2, ha = (Q.a1 - Q.a0) / 2;
    var pt = function (s, r, a) { var th = (s + 0.5) / NS * 2 * Math.PI; return X.A.clone().addScaledVector(X.d, a).addScaledVector(X.u, r * Math.cos(th)).addScaledVector(X.v, r * Math.sin(th)); };
    for (s = 0; s < NS; s++) for (k = 0; k < NT; k++) { var f = k / NT * 2 * Math.PI, e = Q.r[s], rm = (e[0] + e[1]) / 2, hr = (e[1] - e[0]) / 2 * BOUD.ep, b = BOUD.bos * (Math.sin(s * 1.7 + k * 0.9) + Math.sin(s * 0.8 - k * 1.9)); pts.push(pt(s, rm + (hr + b) * Math.cos(f), am + (Math.min(ha, 0.03) + b) * Math.sin(f))); }
    for (s = 0; s < NS; s++) for (k = 0; k < NT; k++) { var a = s * NT + k, b1 = s * NT + (k + 1) % NT, c1 = ((s + 1) % NS) * NT + k, d1 = ((s + 1) % NS) * NT + (k + 1) % NT; tri.push(a, c1, b1, b1, c1, d1); }
    var o = pts.length; [1, 0.6, 0.25].forEach(function (x) { for (s = 0; s < NS; s++) pts.push(pt(s, (Q.r[s][0] + Q.r[s][1]) / 2 * x, am + BOUD.fond * ha)); });
    for (k = 0; k < 2; k++) for (s = 0; s < NS; s++) { var s2 = (s + 1) % NS, i0 = o + k * NS; tri.push(i0 + s, i0 + s2, i0 + NS + s, i0 + NS + s, i0 + s2, i0 + NS + s2); }
    var ce = pts.length; pts.push(X.A.clone().addScaledVector(X.d, am + BOUD.fond * ha)); for (s = 0; s < NS; s++) tri.push(o + 2 * NS + s, o + 2 * NS + (s + 1) % NS, ce);
    return pieceOs(m, null, pts, tri, 'os_avant' + c);
  }
  /* EMMANCHURE d'une manche longue (règle d'or : c'est la manche qui s'adapte, l'épaule de la patate ne bouge pas) : bras levé ou tendu, le haut de la manche descend sous le col, sinon il le recouvre. Plein à l'épaule, nul au coude. d : vers le corps, haut, avant ; m : montée du bras, début et fin ; f : part du bras où cela s'éteint. Réutilisable : emmanchure(pièce, bras) */
  var EMM = { s: { value: [-0.2, 0.6] } /* seul le dessous de l'emmanchure descend : elle s'élargit, le dessus reste sur le bras */, d: [0.01, -0.075, 0], m: [-0.85, -0.45], f: [0, 1], u: [{ value: null }, { value: null }], col: { value: null }, haut: { value: null }, fin: { value: [0.5, 0.3, 0.7, 1.9, 2.5] }, arc: { value: [0.042, 0.25, 0.95, 1.3, 2.3, -0.004] }, k: [{ value: 0 }, { value: 0 }], kc: [{ value: 0 }, { value: 0 }] /* col lui-même (arche, affiné) : console et pouf SEULEMENT ; ailleurs il reste à sa place (levé à chaque geste, il faisait bizarre de face : refusé) */, p: [{ value: [0.15, 0.012, 1, 1.5] }, { value: [0.15, 0.012, 1, 1.5] }], z: [0.85, 1.35], zc: [1, 1.45], g: [-0.015, -0.018], zh: [0.3, 0.95], av: [0.1, 0.6], lv: [-0.05, 0.35], fa: [1, 1] /* hauteur de l'arche : pouf, console (1 = VALIDÉ, ne pas baisser) */, ve: 0.66, gc: -0.015, sous: true, fixe: 0.2 /* yeux, une main tapote, bras ouverts : le col reste à sa place (l'épaule bouge à chaque battement : il montait et descendait avec) */, y2: [0, 0], y1: [0, 0] };
  /* la manche sort SOUS le col : bord bas du col tout autour du corps (colLigne) ; bras en avant, ce qui dépasse au-dessus est rabattu dessous. p : rabat maximum (un bras vraiment levé passe devant), marge sous le bord, part du bras où cela s'éteint (1 : coude, 2 : poignet) : z avant-bras en avant, zc console tenue (g : marge ailleurs, console), zh avant-bras vertical (av : début et fin), sinon la manche quittait la fourrure ; lv : bras lui-même levé, plus de rabat */
  /* col affiné au passage du bras (idée de l'utilisateur, 25 déc) : son bord bas remonte, la manche garde son volume. fin : part de hauteur gardée, puis angles (radians depuis le devant) où cela commence et finit. arc : le col monte en arche au-dessus du bras (trait vert de l'utilisateur) : hauteur, 4 angles, écart au corps ; le tissu rouge dessous suit (colTissu) */
  var COLF = 'uniform float uEmC[32];uniform float uEmH[32];uniform float uEmN[5];uniform float uEmA2[6];\nfloat colH(vec3 p,float k){float a=abs(atan(p.x-0.0055,p.z-0.033));return k*smoothstep(uEmA2[1],uEmA2[2],a)*(1.0-smoothstep(uEmA2[3],uEmA2[4],a));}\nvec3 colA(vec3 p,float k){float a=atan(p.x-0.0055,p.z-0.033),t=(a/6.2831853+1.0)*32.0-0.5;int i=int(floor(t));float h=mix(uEmH[i%32],uEmH[(i+1)%32],fract(t)),b=mix(uEmC[i%32],uEmC[(i+1)%32],fract(t));a=abs(a);float f=mix(1.0,uEmN[0],k*smoothstep(uEmN[1],uEmN[2],a)*(1.0-smoothstep(uEmN[3],uEmN[4],a)));return vec3(h,h-(h-b)*f+uEmA2[0]*colH(p,k),f);}\n';
  function colUni(sh) { sh.uniforms.uEmC = EMM.col; sh.uniforms.uEmH = EMM.haut; sh.uniforms.uEmN = EMM.fin; sh.uniforms.uEmA2 = EMM.arc; }
  function colTissu(m) {
    var f = m.material.onBeforeCompile, k = m.material.customProgramCacheKey, c; m.userData.four = [f, k]; c = m.material = m.material.clone();
    c.onBeforeCompile = function (sh) { f.call(this, sh); colUni(sh); sh.uniforms.uEmK0 = EMM.kc[0]; sh.uniforms.uEmK1 = EMM.kc[1]; sh.vertexShader = COLF + 'uniform float uEmK0;uniform float uEmK1;\n' + sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n{float cK=transformed.x<0.0055?uEmK0:uEmK1;vec3 cA=colA(transformed,cK);float cH=colH(transformed,cK),cB=cA.y-uEmA2[0]*cH;transformed.y+=uEmA2[0]*cH*smoothstep(cB-0.1,cB,transformed.y);transformed.y=mix(transformed.y,min(transformed.y,cA.y+0.05*(cA.x-cB)),min(1.0,cH*1.5));}'); };
    c.customProgramCacheKey = function () { return k.call(this) + '|colT'; };
  }
  function colLigne(m) {
    var P = m.geometry.attributes.position, N = 32, b = [], g = [], s; for (s = 0; s < N; s++) { b.push(9); g.push(-9); }
    new Set(m.geometry.index.array).forEach(function (i) { if (P.getY(i) <= -0.2) return; s = Math.floor((Math.atan2(P.getX(i) - 0.0055, P.getZ(i) - 0.033) / (2 * Math.PI) + 1) * N) % N; b[s] = Math.min(b[s], P.getY(i)); g[s] = Math.max(g[s], P.getY(i)); });
    EMM.col.value = b.map(function (x, j) { var a = 0, n = 0; for (var h = -1; h <= 1; h++) { var y = b[(j + h + N) % N]; if (y < 9) { a += y; n++; } } return n ? a / n : 9; }); EMM.haut.value = g.map(function (x, j) { return (g[(j + N - 1) % N] + x + g[(j + 1) % N]) / 3; });
  }
  function emmanchure(o, c) {
    var X = axeOs(o, 'os_bras' + c, 'os_avant' + c), m = o.material, f = m.onBeforeCompile, k = m.customProgramCacheKey; if (!EMM.u[c].value) EMM.u[c].value = new T.THREE.Vector3(); EMM.o = o;
    m.onBeforeCompile = function (sh) { f.call(this, sh); sh.uniforms.uEm = EMM.u[c]; sh.uniforms.uEmA = { value: X.A }; sh.uniforms.uEmD = { value: X.d.clone().divideScalar(X.l) }; sh.uniforms.uEmF = { value: EMM.f }; sh.uniforms.uEmS = EMM.s; if (EMM.col.value) { colUni(sh); sh.uniforms.uEmK = EMM.k[c]; sh.uniforms.uEmL = EMM.kc[c]; sh.uniforms.uEmP = EMM.p[c]; } sh.vertexShader = (EMM.col.value ? COLF + 'uniform float uEmK;uniform float uEmL;uniform vec4 uEmP;\n' : '') + 'uniform vec3 uEm;uniform vec3 uEmA;uniform vec3 uEmD;uniform vec2 uEmF;uniform vec2 uEmS;\n' + sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n{float emL=length(uEm);if(emL>0.0001)transformed+=uEm*smoothstep(uEmS.x,uEmS.y,dot(normalize(objectNormal),uEm/emL))*(1.0-smoothstep(uEmF.x,uEmF.y,dot(position-uEmA,uEmD)));}' + (EMM.col.value ? '\nif(uEmK>0.0){float emY=colA(transformed,uEmL).y-uEmP.y;float emO=max(0.0,transformed.y-emY);transformed.y-=uEmK*uEmP.x*(1.0-exp(-emO/uEmP.x))*(1.0-smoothstep(uEmP.z,uEmP.w,dot(position-uEmA,uEmD)));}' : '')); };
    m.customProgramCacheKey = function () { return k.call(this) + '|emm3' + (EMM.col.value ? 'E' : ''); };
  }
  function emmMaj(c, y, y2) { EMM.y1[c] = y; EMM.y2[c] = y2; var hz = lisseE(EMM.av[0], EMM.av[1], y2), pz = EMM.p[c].value, kc = S.prU ? S.prU[c] : 0; [0, 1].forEach(function (i) { var z = EMM.z[i] + (EMM.zc[i] - EMM.z[i]) * kc; pz[2 + i] = z + (EMM.zh[i] - z) * hz; }); pz[1] = EMM.g[0] + (EMM.g[1] - EMM.g[0]) * kc; EMM.k[c].value = lisseE(EMM.m[0], EMM.m[1], y) * (1 - lisseE(EMM.lv[0], EMM.lv[1], y)); var ve = S.vE ? S.vE[c] : 0, jo = S.jo ? ve : 0; EMM.kc[c].value = EMM.k[c].value * Math.max(kc * EMM.fa[0], jo * EMM.fa[1]); EMM.k[c].value = Math.max(EMM.k[c].value, (jo ? 1 : EMM.ve) * lisseE(0.2, 0.55, ve)); pz[1] += (EMM.gc - pz[1]) * jo;   /* mains au ventre, console : la manche reste sous le col jusqu'au bout du geste */ var mJ = S.mb, mO = mJ && MAINS[mJ.k]; if (mO && (mO.yeux || mJ.k === 1 || mJ.k === 3)) EMM.k[c].value *= 1 - lisseE(0, EMM.fixe, mO.yeux ? S.yE ? S.yE[c] : 0 : mainsU(mJ, mO)); var u = EMM.u[c].value, o = EMM.o; if (!u || !o) return; u.fromArray(EMM.d); u.x *= c ? -1 : 1; u.multiplyScalar(lisseE(EMM.m[0], EMM.m[1], y)).applyMatrix4(T.root.matrixWorld).applyMatrix4(o.matrixWorld.clone().invert()).sub(T.root.position.clone().set(0, 0, 0).applyMatrix4(T.root.matrixWorld).applyMatrix4(o.matrixWorld.clone().invert())); }
  function epauleFermee(m, g, t, c) {   /* haut de la manche : tube ouvert à l'épaule (trou vu de dos, bras avancé) ; on le ferme d'un petit dôme */
    var X = axeOs(m, 'os_bras' + c, 'os_avant' + c), P = m.geometry.attributes.position, bas = 9, v = new T.THREE.Vector3(); t.forEach(function (i) { bas = Math.min(bas, v.fromBufferAttribute(P, i).sub(X.A).dot(X.d)); });
    var Q = tours(m, t, X, function (a) { return a < bas + 0.015; }), NS = Q.n, pts = [], tri = [], s, k, NK = 5;
    for (k = 0; k < NK; k++) for (s = 0; s < NS; s++) { var f = k / NK * Math.PI / 2, th = (s + 0.5) / NS * 2 * Math.PI, r = Q.r[s][1] * Math.cos(f); pts.push(X.A.clone().addScaledVector(X.d, bas + 0.012 - 0.025 * Math.sin(f)).addScaledVector(X.u, r * Math.cos(th)).addScaledVector(X.v, r * Math.sin(th))); }
    pts.push(X.A.clone().addScaledVector(X.d, bas - 0.013));
    for (k = 0; k < NK; k++) for (s = 0; s < NS; s++) { var a = k * NS + s, b = k * NS + (s + 1) % NS; if (k === NK - 1) tri.push(a, NK * NS, b); else tri.push(a, a + NS, b, b, a + NS, b + NS); }
    return pieceOs(m, g, pts, tri, 'os_bras' + c);
  }
  function noelFond(TH, m) {   /* le fond du bas de Noël s'arrêtait à mi-fesses (peau visible sous le pull) : son bord est prolongé le long du corps, jusque sous le pull */
    var g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index.array, co = T.root.getObjectByName('patate'), X = 0.0055, Z = 0.033, NB = 3, PAS = 0.02, cle = {}, w = [], E = {}, i, j; if (!co) return;
    for (i = 0; i < P.count; i++) { var s = P.getX(i).toFixed(5) + ',' + P.getY(i).toFixed(5) + ',' + P.getZ(i).toFixed(5); w[i] = cle[s] === undefined ? (cle[s] = i) : cle[s]; }
    for (i = 0; i < I.length; i += 3) for (j = 0; j < 3; j++) { var a = I[i + j], b = I[i + (j + 1) % 3], x = w[a], y = w[b], k = x < y ? x + '_' + y : y + '_' + x; (E[k] || (E[k] = [])).push([a, b, I[i + (j + 2) % 3]]); }
    var bo = Object.keys(E).filter(function (k) { return E[k].length === 1; }).map(function (k) { return E[k][0]; }), pe0 = {}, rac = function (x) { while (pe0[x] !== undefined && pe0[x] !== x) x = pe0[x]; return x; }, G = {};
    bo.forEach(function (e) { var a = rac(w[e[0]]), b = rac(w[e[1]]); if (a !== b) pe0[a] = b; }); bo.forEach(function (e) { var k = rac(w[e[0]]), s = G[k] || (G[k] = { e: [], x: 0, y: -9 }); s.e.push(e); s.x = Math.max(s.x, Math.abs(P.getX(e[0]) - X)); s.y = Math.max(s.y, P.getY(e[0])); });
    var fo = Object.keys(G).map(function (k) { return G[k]; }).filter(function (s) { return s.y < -0.27 && s.x < 0.2; })[0]; if (!fo) return; var bord = fo.e;   /* le tour du fond (le bas du pull est plus large) */
    var C = [], cp = co.geometry.attributes.position; for (i = 0; i < cp.count; i++) if (cp.getY(i) < -0.18) C.push([Math.atan2(cp.getZ(i) - Z, cp.getX(i) - X), cp.getY(i), Math.hypot(cp.getX(i) - X, cp.getZ(i) - Z)]);
    var ray = function (t, y) { var d = 9, r = 0; C.forEach(function (c) { var u = Math.abs(c[0] - t); u = Math.min(u, 2 * Math.PI - u); var e = Math.hypot(u * 0.15, c[1] - y); if (e < d) { d = e; r = c[2]; } }); return r; };
    var V = {}, pos = [], nor = [], uv = [], si = [], sw = [], T3 = [], n = 0;
    var col = function (v, inn) { var q = w[v]; if (V[q] !== undefined) return V[q]; V[q] = n; var x = P.getX(v) - X, y = P.getY(v), z = P.getZ(v) - Z, t = Math.atan2(z, x), r0 = Math.hypot(x, z), ec = Math.max(0.003, r0 - ray(t, y)), l = Math.hypot(P.getX(v) - P.getX(inn), y - P.getY(inn), P.getZ(v) - P.getZ(inn)) || 1, rp = r0;
      for (var h = 0; h <= NB; h++) { var yh = y + h * PAS, r = h ? ray(t, yh) + ec : r0, pe = (ray(t, yh + 0.01) - ray(t, yh - 0.01)) / 0.02, f = h * PAS * Math.hypot(1, h ? (r - rp) / PAS : 0) / l; rp = r;
        pos.push(X + r * Math.cos(t), yh, Z + r * Math.sin(t)); if (h) { var nn = new TH.Vector3(Math.cos(t), -pe, Math.sin(t)).normalize(); nor.push(nn.x, nn.y, nn.z); } else nor.push(N.getX(v), N.getY(v), N.getZ(v));
        uv.push(U.getX(v) + (U.getX(v) - U.getX(inn)) * f, U.getY(v) + (U.getY(v) - U.getY(inn)) * f); for (var o = 0; o < 4; o++) { si.push(g.attributes.skinIndex.getComponent(v, o)); sw.push(g.attributes.skinWeight.getComponent(v, o)); } n++; }
      return V[q]; };
    bord.forEach(function (e) { var a = col(e[0], e[2]), b = col(e[1], e[2]); for (var h = 0; h < NB; h++) T3.push(b + h, a + h, a + h + 1, b + h, a + h + 1, b + h + 1); });
    var g2 = new TH.BufferGeometry(); [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['skinWeight', sw, 4]].forEach(function (d) { g2.setAttribute(d[0], new TH.Float32BufferAttribute(d[1], d[2])); }); g2.setAttribute('skinIndex', new TH.Uint16BufferAttribute(si, 4)); g2.setIndex(T3);
    var o2 = new TH.SkinnedMesh(g2, m.material); o2.name = 'noel_fond'; o2.frustumCulled = false; o2.receiveShadow = m.receiveShadow; o2.position.copy(m.position); o2.quaternion.copy(m.quaternion); o2.scale.copy(m.scale); o2.bind(m.skeleton, m.bindMatrix); m.parent.add(o2); noeP.tun.push(o2);
  }
  function noelAssise() {   /* bas de Noël : tissu en deux morceaux (jambe, entrejambe), ourlet blanc */
    var mN = function (n) { return noeP.jam.filter(function (o) { return o.material.name === n; }); }; basAssis(mN('noe_corps').concat(noeP.ent), mN('noe_four'));
  }
  function brasCote(d) { return !!SAL && ((d ? -1 : 1) * Math.sin(SAL.cap) > 0.5 || Math.cos(SAL.cap) < 0); }   /* salon et cuisine : bras de notre côté, ou elle de dos : la manche passe vraiment devant le corps (effacée, la moufle flottait pendant le coucou) */
  function vueFace() { return SAL ? lisse((Math.cos(SAL.cap) - 0.8) / 0.17) : 1; }   /* orientation seule, habillée ou non (tétine) */   /* mains sur le ventre : la pose est faite pour la vue de face (bras à moitié DANS le ventre, avancé à l'affichage). Tournée ou de dos, l'avance montrait la doublure et la main écrasée, ou le bras sur le dos : plus d'avance, le bras sort vraiment du corps (membresMaj) */
  function noelPochoir() {   /* bit 16 = col et visage. Bras LEVÉ (coude à hauteur d'épaule : coucou, fête, musique) ou main sur le ventre : la manche passe derrière les deux ; sinon (marionnettes, une main tapote) toute la manche passe devant, comme sa fourrure. Le reste de la tunique efface la marque du corps. */
    var V3 = T.THREE.Vector3, a = noeP.a || (noeP.a = new V3()), b = noeP.b || (noeP.b = new V3()), der = [0, 1].map(function (d) { var h = T.root.getObjectByName('os_bras' + d), e = T.root.getObjectByName('os_avant' + d); if (!h || !e || (S.yE && S.yE[d] > 0)) return false; a.setFromMatrixPosition(h.matrixWorld); b.setFromMatrixPosition(e.matrixWorld); var h2 = b.y - a.y, avant = noeP.der && noeP.der[d]; return h2 > (avant ? CACHE.reposN : CACHE.leveN) || (!d && !!(S.aG > 0 || S.acts.salut)) || !!(S.vE && S.vE[d] > 0); }); noeP.der = der;   /* une fois derrière, elle y reste jusqu'au bras revenu au repos : à la fin du coucou, elle repassait devant le col */
    noeP.man.forEach(function (o) { o.material.stencilFunc = !CACHE.man.value && der[o.userData.d] && !brasCote(o.userData.d) && !(S.vE && S.vE[o.userData.d] > 0) ? 514 : 519; });
    var no = !!(accObj.noe && accObj.noe.visible), ve = no && (der[0] || der[1]), c = noeP.corps || (noeP.corps = T.root.getObjectByName('patate'));
    noeP.tun.forEach(function (o) { var m = o.material; m.stencilWrite = true; m.stencilRef = (m.name === 'noe_four' ? 16 : 0) + (/^noe_(cein|boucl)$/.test(m.name) ? 4 : 0);   /* bit 4 = ceinture : elle passe devant le tissu ajouté à côté du genou (noel_3cote) */
      m.stencilWriteMask = 20; m.stencilFunc = 519; m.stencilZPass = 7681; if (m.name === 'noe_four') { o.renderOrder = 1.02; m.stencilFunc = 514; m.stencilFuncMask = 32; } });   /* le col s'arrête au bord d'une manche levée ou repliée (bit 32, colPochoir) */
    noeP.jam.forEach(function (o) { var m = o.material; if (m.name === 'noe_four') { m.polygonOffset = !!(S.assis && accObj.cha && accObj.cha.visible); m.polygonOffsetFactor = 0; m.polygonOffsetUnits = -3500; return; } o.renderOrder = S.assis ? 1.5 : 0; m.stencilWrite = !!S.assis; m.stencilRef = 4; m.stencilWriteMask = 0; m.stencilFuncMask = 4; m.stencilFunc = 519; });
    CACHE.omG.value.w = lisse(S.aT || 0);
    if (c && c.material && noeP.ve !== ve) { noeP.ve = ve; var m = c.material; m.stencilWrite = ve; m.stencilRef = m.stencilWriteMask = 16; m.stencilFunc = 519; m.stencilZPass = 7681; }
  }
  function pochoirCasque(o) { var m = o.material; m.stencilWrite = true; m.stencilRef = 2; m.stencilWriteMask = 0; m.stencilFuncMask = 2; m.stencilFunc = 517; o.renderOrder = 2; }   /* 517 = NotEqual */
  function duvet(m) {   /* laine du bonnet pompon : bords adoucis et éclaircis comme un duvet, calculé avec la lumière (rien de plus à dessiner) */
    var f = m.onBeforeCompile, k = m.customProgramCacheKey(); m.customProgramCacheKey = function () { return k + '|duvet'; };
    m.onBeforeCompile = function (sh) { f.call(this, sh); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'float dvt=1.0-abs(dot(normalize(vNormal),normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*(0.05+0.42*dvt*dvt*dvt);\n#include <opaque_fragment>'); };
  }
  function ombre(m) { var n = m.material && m.material.name; if (OMB_C.test(m.name) || OMB_C.test(n)) m.castShadow = true; if (OMB_R.test(m.name) || OMB_R.test(n)) m.receiveShadow = true; }
  function tissu(m, vel, feut, cot, mai) {   /* mai (bonnet, 18 déc) : 1 = jersey du dôme (petits V en colonnes, UV du fichier : U = tour, V = 1 - longueur d'arc depuis le bas du revers), 2 = petits V fins sur les côtes du revers, 3 = bouclettes du pompon (bruit) */   /* cot (short, 10 déc) : velours côtelé, côtes verticales autour de l'axe du corps (relief dessiné, pas de sommets en plus) */   /* feut (haut, 10 déc) : grain de feutrine (teinte et léger relief), sur le vêtement seulement, la peau reste lisse */   /* vel (gant, 9 déc) : tricot mat, léger reflet velouté sur les bords. 9 déc : lumières de la casquette ramenées au blanc chaud de la lumière principale (même intensité) : la lueur orangée faite pour la peau donnait aux tissus foncés un reflet rouge, comme si la peau se voyait au travers */
    var C = T.THREE.ShaderChunk.lights_fragment_begin, B = 'vec3(1.0,0.913,0.855)', L = 'vec3(0.2126,0.7152,0.0722)';
    var hab = /^(hau_|sho_|bon_|bav_|noe_|cas_)/.test(m.name) || !!m.userData.noel;   /* 11 déc : haut et short sans couleur brute (36 %) ni lueur des bords (elles faisaient « ballon de baudruche ») ; grain de feutrine en marbrures visibles, côtes plus marquées ; gants inchangés */
    var env = /^(sho_(corps|revers)|cas_(visiere|oreille|orint|patte|bouton))$/.test(m.name);
    var noe = /^noe_/.test(m.name) || mai === 4 || !!m.userData.noel, blanc = /^noe_(four|floc)$/.test(m.name) || mai === 4;   /* Noël : maille plus douce que le bonnet ; blancs éclairés sans le jaune du tricot */
    var jer = !!m.userData.jersey, lis = !!m.userData.lisse || jer;   /* tenue en jean : coton lisse et toile, grain léger, blanc sans le jaune du tricot */
    var den = lis && env, gc = m.name === 'hau_col' || lis;   /* den : grain du denim (croisé en biais, s'efface de loin) */   /* 11 déc : col blanc moins granuleux (avis utilisateur) : grain de feutrine à 40 % (teinte et relief) */   /* 11 déc : short éclairé « enveloppant » (forme de bol tournée vers le bas, la lumière venue d'en haut à gauche le laissait sombre) ; crème rapproché du beige pêche du modèle (mesuré) */
    m.onBeforeCompile = function (sh) {
      if (env || jer) /* t-shirt : même lumière que le jean, sinon son blanc paraît plus gris */ sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', T.THREE.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + 0.6 ) / 1.6 );'));
      if (cot) {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOPc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOPc = ' + (cot === 2 ? 'vec3(uv, 0.0)' : 'position') + ';');   /* 12 déc : cot 2 = rayures portées par le fichier du short (UV « rayures » de short.py : U = numéro de côte), 1 = ancien dessin autour du ventre */
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOPc;float hCo,dCo;vec2 gCo;')
          .replace('#include <color_fragment>', '#include <color_fragment>\n{float a=' + (cot === 2 ? 'vOPc.x' : 'atan(vOPc.x-0.0055,vOPc.z-0.0345)*17.5') + ';vec2 ga=vec2(dFdx(a),dFdy(a));if(abs(ga.x)+abs(ga.y)>8.0){vec2 g1=vec2(dFdx(fract(a)),dFdy(fract(a))),g2=vec2(dFdx(fract(a+0.5)),dFdy(fract(a+0.5)));ga=abs(g1.x)+abs(g1.y)<abs(g2.x)+abs(g2.y)?g1:g2;}gCo=ga;float w=max((abs(ga.x)+abs(ga.y))*1.2,1e-4);float x0=a-0.5*w,x1=a+0.5*w;float t0=2.0*fract(x0)-1.0,t1=2.0*fract(x1)-1.0;float fm=(floor(x1)*0.2+t1*t1*t1*t1*t1*0.1-floor(x0)*0.2-t0*t0*t0*t0*t0*0.1)/w;hCo=1.0-fm;dCo=-(t1*t1*t1*t1-t0*t0*t0*t0)/w;diffuseColor.rgb*=1.0-0.22*fm;}')   /* 12 déc : côtes lissées (moyenne exacte de la rainure sur la largeur du pixel, comme les échantillons de Blender ; à la couture des rayures, largeur lue sur fract pour ne pas voir de trait) : plus de pointillés là où les côtes deviennent fines, elles se fondent en velours */
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*dCo*(gCo.x*r1+gCo.y*r2);normal=normalize(abs(dt)*normal-gr*0.0022);}');
      }
      if (mai === 1 || mai === 2) {
        var NC = mai === 1 ? '24.0' : '40.0', RH = mai === 1 ? '0.024' : '0.006', KM = noe ? '0.0019' : mai === 1 ? '0.004' : '0.00015', AO = noe ? '0.2' : mai === 1 ? '0.12' : '0.015', BR = mai === 1 ? '0.55' : '0.3';
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUm = uv;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vUm;float hMa;vec2 gMa;float maiH(float a,float y){float x=abs(fract(a+0.5)-0.5),yr=fract(y);float dl=(x-0.08-0.2*yr)/0.19;float q=max(0.0,1.0-dl*dl);return q*q*(1.0-' + BR + '*(1.0-pow(max(sin(3.14159*yr),0.0),0.5)));}float maiL(float a,float y,float l0,float t){return mix(maiH(a*exp2(-l0),y*exp2(-l0)),maiH(a*exp2(-l0-1.0),y*exp2(-l0-1.0)),t);}')
          .replace('#include <color_fragment>', '#include <color_fragment>\n{float a=vUm.x*' + NC + ',y=(1.0-vUm.y)/' + RH + ';float fc=length(vec2(dFdx(a),dFdy(a))),fr=length(vec2(dFdx(y),dFdy(y)));float L=' + (mai === 1 ? 'clamp(log2(max(max(fc,fr),1e-4)/0.12),0.0,3.0)' : '0.0') + ',l0=floor(L),t=L-l0;vec2 ax=vec2(dFdx(a),dFdy(a))*0.25,ay=vec2(dFdx(y),dFdy(y))*0.25;float h1=maiL(a-ax.x-ax.y,y-ay.x-ay.y,l0,t),h2=maiL(a+ax.x-ax.y,y+ay.x-ay.y,l0,t),h3=maiL(a-ax.x+ax.y,y-ay.x+ay.y,l0,t),h4=maiL(a+ax.x+ax.y,y+ay.x+ay.y,l0,t);float h=0.25*(h1+h2+h3+h4);float fa=1.0-smoothstep(0.3,0.6,(fc+fr)*exp2(-L));hMa=h*fa;gMa=vec2(h2+h4-h1-h3,h3+h4-h1-h2)*fa;diffuseColor.rgb*=1.0-' + AO + '*(1.0-h)*fa;}')   /* jambes du V en colonnes ; creux plus sombres ; « diminutions » : quand les colonnes se serrent (vers le sommet, sur les côtés), mailles deux, quatre puis huit fois plus grandes (colonnes et rangées) au lieu d'effacer le relief ; motif moyenné sur 4 points par pixel (sinon grain) (zones lisses refusées le 18 déc) */
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(gMa.x*r1+gMa.y*r2);normal=normalize(abs(dt)*normal-gr*' + KM + ');}');   /* pente lue sur les 4 points du pixel (dFdx faisait des escaliers par blocs de 2x2) */
      }
      if (mai === 3) {
        sh.uniforms.uGrainP = { value: feut };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOPp;varying vec3 vONp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOPp = position;vONp = normal;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOPp;varying vec3 vONp;uniform sampler2D uGrainP;float gPo;')
          .replace('#include <color_fragment>', '#include <color_fragment>\n{vec3 w=pow(abs(normalize(vONp)),vec3(4.0));w/=w.x+w.y+w.z;vec3 q=vOPp*2.0;float g=texture2D(uGrainP,q.yz).r*w.x+texture2D(uGrainP,q.xz).r*w.y+texture2D(uGrainP,q.xy).r*w.z-0.5;vec3 q2=vOPp*4.5;float g2=texture2D(uGrainP,q2.yz+0.37).r*w.x+texture2D(uGrainP,q2.xz+0.61).r*w.y+texture2D(uGrainP,q2.xy+0.13).r*w.z-0.5;gPo=g*1.4+g2*0.8;diffuseColor.rgb*=1.0+min(gPo,0.25)*0.35;}')   /* bouclettes de laine : bosses ~4 mm, creux sombres */
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(gPo)*r1+dFdy(gPo)*r2);normal=normalize(abs(dt)*normal-gr*0.004);}');
      }
      if (mai === 4 || mai === 5) {   /* 5 = polaire du bonnet ourson : mêmes boucles, plus petites et très douces ; 4 = fourrure de Noël : petites boucles rondes (texture : hauteur + pente), posées sur les trois axes */
        sh.uniforms.uBouc = { value: feut };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOPp;varying vec3 vONp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOPp = position;vONp = normal;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOPp;varying vec3 vONp;uniform sampler2D uBouc;vec3 gBo;')
          .replace('#include <color_fragment>', '#include <color_fragment>\n{vec3 w=pow(abs(normalize(vONp)),vec3(4.0));w/=w.x+w.y+w.z;vec3 q=vOPp*' + (mai === 5 ? '9.0' : '16.0') + ';vec3 a=texture2D(uBouc,q.yz).rgb,b=texture2D(uBouc,q.xz+0.37).rgb,c=texture2D(uBouc,q.xy+0.71).rgb;float h=a.r*w.x+b.r*w.y+c.r*w.z;a=a*2.0-1.0;b=b*2.0-1.0;c=c*2.0-1.0;gBo=vec3(0.0,a.g,a.b)*w.x+vec3(b.g,0.0,b.b)*w.y+vec3(c.g,c.b,0.0)*w.z;diffuseColor.rgb*=mix(' + (mai === 5 ? 'vec3(0.93),vec3(1.07)' : 'vec3(0.80,0.775,0.76),vec3(1.04)') + ',smoothstep(0.1,0.75,h));}')
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dot(gBo,dFdx(vOPp))*r1+dot(gBo,dFdy(vOPp))*r2);normal=normalize(abs(dt)*normal-gr*' + (mai === 5 ? '0.045' : '1.1') + ');}');
      }
      if (jer) {   /* t-shirt (26 déc, feutrine bosselée refusée) : coton lisse, maille fine en petits V, colonnes verticales autour du corps, s'efface de loin ; aucune bosse */
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOPj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOPj = position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOPj;')
          .replace('#include <color_fragment>', '#include <color_fragment>\n{float a=atan(vOPj.x-0.0055,vOPj.z-0.0345)*330.0,y=vOPj.y*2300.0,fa=fwidth(a);if(fa>3.0)fa=0.0;float k=1.0-smoothstep(0.7,1.7,max(fa,fwidth(y)*0.6)),v=abs(sin(a));diffuseColor.rgb*=1.0+k*(0.10*(v-0.64)+0.06*sin(y+v*3.0));}');
      }
      if (feut && !mai && !jer) {
        sh.uniforms.uGrainH = { value: feut };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOPh;varying vec3 vONh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOPh = position;vONh = normal;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOPh;varying vec3 vONh;uniform sampler2D uGrainH;float gFe;')
          .replace('#include <color_fragment>', '#include <color_fragment>\n{vec3 w=pow(abs(normalize(vONh)),vec3(4.0));w/=w.x+w.y+w.z;vec3 q=vOPh*9.0;float g=texture2D(uGrainH,q.yz).r*w.x+texture2D(uGrainH,q.xz).r*w.y+texture2D(uGrainH,q.xy).r*w.z-0.5;vec3 q2=vOPh*23.0;float g2=texture2D(uGrainH,q2.yz+0.37).r*w.x+texture2D(uGrainH,q2.xz+0.61).r*w.y+texture2D(uGrainH,q2.xy+0.13).r*w.z-0.5;vec3 q0=vOPh*0.5;float g0=texture2D(uGrainH,q0.yz+0.21).r*w.x+texture2D(uGrainH,q0.xz+0.47).r*w.y+texture2D(uGrainH,q0.xy+0.83).r*w.z-0.5;vec3 q1=vOPh*1.6;float g1=texture2D(uGrainH,q1.yz+0.71).r*w.x+texture2D(uGrainH,q1.xz+0.29).r*w.y+texture2D(uGrainH,q1.xy+0.53).r*w.z-0.5;gFe=g0*0.9+g1*0.6+(g*0.6+g2*0.55)*0.3;diffuseColor.rgb*=1.0+gFe*' + (den ? '0.75' : gc ? '0.2' : '0.5') + ';' + (den ? '{float an=abs(vONh.x)>abs(vONh.z)?vOPh.z:vOPh.x,tw=(an+vOPh.y)*1450.0,fw=fwidth(tw);if(fw>3.0)fw=0.0;float fa=1.0-smoothstep(1.2,2.8,fw);diffuseColor.rgb*=1.0+fa*(0.15*sin(tw)+0.10*sin((an-vOPh.y)*830.0)*sin(vOPh.y*610.0));}' : '') + '}')
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(gFe)*r1+dFdy(gFe)*r2);normal=normalize(abs(dt)*normal-gr*' + (gc ? '0.0028' : '0.007') + ');}');
      }
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', C
        .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color =' + B + ' * dot( directLight.color, ' + L + ' ) / dot( ' + B + ', ' + L + ' );')
        .replace('irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );', '{ vec3 hI = getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal ); irradiance += ' + B + ' * dot( hI, ' + L + ' ) / dot( ' + B + ', ' + L + ' ); }'));
      if (vel) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
        /* tricot : pas de reflet blanc (il ternissait le jaune), ombres adoucies par une lumière diffuse dans la laine (les petites ondulations ne font plus de taches), bords veloutés */
        'outgoingLight = mix( totalDiffuse * vec3( ' + (lis ? '1.02, 1.01, 0.98' : blanc ? '1.0, 1.03, 1.04' : '1.06, 1.0, 0.86') + ' ) + totalEmissiveRadiance, diffuseColor.rgb, ' + (blanc ? '0.36' : lis ? '0.3' : hab ? '0.08' : '0.36') + ' ) + diffuseColor.rgb * ' + (mai === 5 ? '0.16' : hab ? '0.0' : '0.15') + ' * pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 2.2 );\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = function () { return (vel ? 'tissu-vel' : 'tissu') + (jer ? '-jersey' : lis ? '-lisse' : '') + (hab ? '-hab' : '') + (env ? '-env' : '') + (feut ? '-feutre' + (gc ? '-col' : '') : '') + (cot ? '-cotes' + cot : '') + (mai ? '-mailles' + mai : '') + (noe ? '-noe' + (blanc ? 'b' : '') : ''); };
  }
  /* 23 déc : DOUDOUS (peluche) : couleur et hauteur du poil viennent du fichier (doudous/ourson.py) ; lumière enveloppante sans lueur orange, relief du poil, bords duveteux */
  var PELU = { bump: 0.32, n: 4, l: 0.0016, wrap: 0.35, plat: 0.28, bord: 0.16, sat: 'vec3(1.02,1.0,0.97)' };
  function peluche(o) {   /* le poil dépasse : n copies de la forme, un peu plus grandes, où il ne reste que la pointe des mèches */
    pelucheMat(o, 0); for (var i = 1; i <= PELU.n; i++) { var c = new T.THREE.Mesh(o.geometry, o.userData.mat0); c.renderOrder = o.renderOrder - i * 1e-4; /* la couche du dehors d'abord : ce qu'elle cache n'est plus calculé */ c.name = 'poil' + i; o.add(c); pelucheMat(c, i / PELU.n); }
  }
  function pelucheMat(o, co) {
    if (!co) o.userData.mat0 = o.material;
    var TH = T.THREE, m = o.material = o.material.clone(); m.roughness = 1; m.metalness = 0; o.frustumCulled = false; if (co) m.alphaToCoverage = true;
    m.bumpMap = m.aoMap; m.aoMap = null; m.bumpScale = PELU.bump; m.bumpMap.channel = 0; m.map.anisotropy = m.bumpMap.anisotropy = 4;
    var B = 'vec3(1.0,0.945,0.895)', L = 'vec3(0.2126,0.7152,0.0722)';
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uTis = DOU.tis; sh.uniforms.uTisA = DOU.dev;   /* tissu souple : sous la main, il traîne derrière le mouvement (x, z), ondule (amplitude, phase) */
      sh.vertexShader = 'uniform vec4 uTis;uniform float uTisA;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * ' + (PELU.l * co).toFixed(5) + ';\nfloat tB = clamp( ( -0.015 - position.y ) / 0.18, 0.0, 1.0 ), tW = tB * tB * ( 1.5 - 0.5 * tB );\ntransformed.x += tW * ( uTis.x + 0.35 * uTis.z * sin( position.y * 30.0 + uTis.w ) );\ntransformed.z += tW * ( uTis.y + uTis.z * sin( position.x * 38.0 + position.y * 22.0 + uTis.w ) );\ntransformed.y += tW * 2.2 * dot( uTis.xy, uTis.xy );').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 qD=projectionMatrix*(mvPosition+vec4(0.0,0.0,uTisA*smoothstep(0.3,0.7,tB),0.0));gl_Position.z=qD.z/qD.w*gl_Position.w;}');
      if (co) {
        sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat hPo = texture2D( bumpMap, vBumpMapUv ).r - ' + (0.34 + 0.32 * co).toFixed(3) + '; diffuseColor.a = clamp( hPo / max( fwidth( hPo ), 0.02 ) + 0.5, 0.0, 1.0 ); if ( diffuseColor.a < 0.05 ) discard; diffuseColor.rgb *= ' + (1 + 0.05 * co).toFixed(3) + ';');
      }
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', TH.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + ' + PELU.wrap.toFixed(2) + ' ) / ' + (1 + PELU.wrap).toFixed(2) + ' );'))
        .replace('#include <lights_fragment_begin>', TH.ShaderChunk.lights_fragment_begin
          .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color =' + B + ' * dot( directLight.color, ' + L + ' ) / dot( ' + B + ', ' + L + ' );')
          .replace('irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );', '{ vec3 hI = getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal ); irradiance += ' + B + ' * dot( hI, ' + L + ' ) / dot( ' + B + ', ' + L + ' ); }'))
        .replace('#include <opaque_fragment>', 'outgoingLight = mix( totalDiffuse * ' + PELU.sat + ', diffuseColor.rgb, ' + PELU.plat.toFixed(2) + ' ) + diffuseColor.rgb * ' + PELU.bord.toFixed(2) + ' * pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 2.0 );\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = function () { return 'peluche' + co + JSON.stringify(PELU); };
  }
  var polT = null;
  function polaire(TH) {   /* bonnet ourson : duvet de polaire : fibres courtes et douces en tous sens (pas de boules ni de relief dur : « crépi » refusé) ; R = hauteur, V et B = pente */
    var N = 256, H = new Float32Array(N * N), D = new Uint8Array(N * N * 4), g = 11, x, y, i, j, mo = 0, et = 0; function al() { g = (g * 16807) % 2147483647; return g / 2147483647; }
    for (var n = 0; n < 5200; n++) { var cx = al() * N, cy = al() * N, an = al() * 6.2832, co = 0.05 * (al() - 0.5), l = 9 + al() * 11, h = al() < 0.5 ? -1 : 1; for (var q = 0; q < l; q++) { cx += Math.cos(an); cy += Math.sin(an); an += co; var am = h * Math.sin(3.1416 * (q + 0.5) / l), ix = Math.floor(cx), iy = Math.floor(cy); for (y = -2; y <= 2; y++) for (x = -2; x <= 2; x++) { var dx = ix + x - cx, dy = iy + y - cy; H[((iy + y) % N + N) % N * N + ((ix + x) % N + N) % N] += am * Math.exp(-(dx * dx + dy * dy) / 1.9); } } }
    for (i = 0; i < N * N; i++) mo += H[i] / N / N; for (i = 0; i < N * N; i++) et += (H[i] - mo) * (H[i] - mo) / N / N; et = Math.sqrt(et); for (i = 0; i < N * N; i++) H[i] = (H[i] - mo) / et;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) { i = y * N + x; j = i * 4; D[j] = Math.max(0, Math.min(255, 127.5 + H[i] * 50)); D[j + 1] = Math.max(0, Math.min(255, 127.5 + 150 * (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]))); D[j + 2] = Math.max(0, Math.min(255, 127.5 + 150 * (H[(y + 1) % N * N + x] - H[(y + N - 1) % N * N + x]))); D[j + 3] = 255; }
    var t = new TH.DataTexture(D, N, N); t.wrapS = t.wrapT = TH.RepeatWrapping; t.magFilter = TH.LinearFilter; t.minFilter = TH.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  var boucT = null;
  function bouclettes(TH) {   /* texture qui se répète : boules serrées, chacune avec un petit creux au milieu (boucle de laine) ; R = hauteur, V et B = pente */
    var N = 256, H = new Float32Array(N * N), D = new Uint8Array(N * N * 4), g = 7, x, y, i, j; function al() { g = (g * 16807) % 2147483647; return g / 2147483647; }
    for (var n = 0; n < 620; n++) {
      var cx = al() * N, cy = al() * N, R = 9 + al() * 5, z = al() * 0.25;
      for (y = -14; y <= 14; y++) for (x = -14; x <= 14; x++) { var px = Math.floor(cx) + x, py = Math.floor(cy) + y, d = Math.hypot(px - cx, py - cy) / R; if (d >= 1) continue; var h = Math.sqrt(1 - d * d) * (1 - 0.35 * Math.exp(-d * d * 14)) * 0.8 + z - 0.05; i = ((py % N + N) % N) * N + (px % N + N) % N; if (h > H[i]) H[i] = h; }
    }
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) { i = y * N + x; j = i * 4; D[j] = Math.min(1, H[i]) * 255; D[j + 1] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * 3)); D[j + 2] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (H[(y + 1) % N * N + x] - H[(y + N - 1) % N * N + x]) * 3)); D[j + 3] = 255; }
    var t = new TH.DataTexture(D, N, N); t.wrapS = t.wrapT = TH.RepeatWrapping; t.magFilter = TH.LinearFilter; t.minFilter = TH.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  var DETAIL = /^(hau_col|gan_poignet|gan_pastille|cha_semelle|cha_revers)$/;   /* 19 déc : détails crème du fichier, beige plus marqué sur l'objet blanc */
  function habitNoel(o, V) {   /* objet de Noël (V) : petites pièces recolorées ; sinon couleurs du fichier */
    o.traverse(function (m) {
      if (!m.isMesh) return; var u = m.userData, n = m.material.name;
      if (MAT_K[n] !== undefined || DETAIL.test(n)) { if (V && V.det && V.det[n]) m.material.color.set(V.det[n]); return; }
      if (u.cN === undefined) { if (!V || !V.det || !V.det[n]) return; u.cN = m.material.color.getHex(); }
      m.material.color.set(V && V.det && V.det[n] ? V.det[n] : u.cN);
    });
  }
  var MULTI_D = { gan_poignet: '#1f6fd1', gan_pastille: '#ffc61a', cha_semelle: '#ee3a3c', cha_revers: '#1f6fd1' };   /* moufles et chaussures multi */
  function raies(m) {   /* casquette : rayures dessinées d'après le fichier (UV : numéro de rayure, en cercles autour du bouton), nettes de près, fondues de loin */
    var f = m.onBeforeCompile, cle = m.customProgramCacheKey(), u = m.userData.raie = { on: { value: 0 }, c: { value: new T.THREE.Color('#ffffff') } };
    m.onBeforeCompile = function (sh) {
      f.call(m, sh); sh.uniforms.uRaO = u.on; sh.uniforms.uRaC = u.c;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vRa;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRa = uv.y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRa;uniform float uRaO;uniform vec3 uRaC;float raP(float x){float t=fract(x);return floor(x)*0.42+min(t,0.42);}')
        .replace('#include <color_fragment>', '{float w=max(fwidth(vRa)*1.1,0.03);diffuseColor.rgb=mix(diffuseColor.rgb,uRaC,uRaO*(raP(vRa+0.5*w)-raP(vRa-0.5*w))/w);}\n#include <color_fragment>');
    };
    m.customProgramCacheKey = function () { return cle + '-raies'; };
  }
  function sabotDevant(m) {   /* sabots et baskets (chaussette comprise), assise : quand la cheville se plie beaucoup (un pied tapote), le bord de l'ouverture entrait dans la peau ; il est dessiné en avant (SHORT.avC), devant seulement */
    var f = m.onBeforeCompile, k = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh) { f.call(this, sh); sh.uniforms.uSaK = SHORT.k; sh.uniforms.uSaA = SHORT.avC; sh.vertexShader = 'uniform float uSaK;uniform float uSaA;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{float sd=uSaA*uSaK*smoothstep(-0.436,-0.426,position.y)*smoothstep(0.020,0.040,position.z);vec4 sA=projectionMatrix*(mvPosition+vec4(0.0,0.0,sd,0.0)),sB=projectionMatrix*mvPosition;gl_Position.z+=(sA.z/sA.w-sB.z/sB.w)*gl_Position.w;}'); };
    m.customProgramCacheKey = function () { return k.call(this) + '|sabot'; };
  }
  /* PANTALON DE CHEF (30 déc, demande utilisateur : le distinguer du pantalon) : même fichier, transformé au chargement : ni corde ni côtes, revers presque plat (7 -> 2 mm, sans côtes, même hauteur), petits carreaux.
     Revers : rangs de 168 points autour de l'axe de la jambe, côtes de période 4 -> moyenne sur 4 colonnes ; rang 0 = bord du haut posé sur le tissu. */
  function pantalonChef(sc) {
    var corps = null, corde = null; sc.traverse(function (o) { if (!o.isMesh) return; if (o.material.name === 'sho_corps') corps = o; if (o.material.name === 'sho_corde') corde = o; }); if (corps && corde) ceintureChef(corps, corde);
    sc.traverse(function (o) {
      if (!o.isMesh || !/^sho_(corps|revers)$/.test(o.material.name)) return; carreaux(o.material); if (o.material.name !== 'sho_revers') return;
      var P = o.geometry.attributes.position, N = 168, R = P.count / N / 2, s, r, k, d; if (R % 1) return;
      for (s = 0; s < 2; s++) { var o0 = s * R * N, mx = 0; for (k = 0; k < N; k++) mx += P.getX(o0 + k) / N; var cx = 0.0055 + (mx > 0.0055 ? 0.0895 : -0.0895), cz = 0.034, ht = [];
        for (r = 0; r < R; r++) { var L = [], M = []; for (k = 0; k < N; k++) L.push(Math.hypot(P.getX(o0 + r * N + k) - cx, P.getZ(o0 + r * N + k) - cz)); for (k = 0; k < N; k++) { d = 0; for (var j = -2; j <= 2; j++) d += L[(k + j + N) % N] * (Math.abs(j) === 2 ? 0.125 : 0.25); M.push(d); } if (!r) ht = M;
          for (k = 0; k < N; k++) { var i = o0 + r * N + k, x = P.getX(i) - cx, z = P.getZ(i) - cz, y = P.getY(i), b = Math.min(0.0808, ht[k]), rb = b + (ht[k] - b) * Math.max(0, Math.min(1, (y + 0.3468) / 0.0068)), q = M[k] > rb ? rb + (M[k] - rb) * 0.28 : M[k], f = q / L[k]; P.setX(i, cx + x * f); P.setZ(i, cz + z * f); } } }
      P.needsUpdate = true; o.geometry.computeVertexNormals();
    });
  }
  /* vraie ceinture (cuir, boucle, passants de la couleur du pantalon) à la place de la corde : même maillage « sho_corde », donc mêmes réglages (assise, moufles, cachée sous un haut long).
     Posée sur les rangs de 168 colonnes du tissu (colonne 0 = devant), à partir du rang 3 = bord du haut */
  function ceintureChef(corps, o) {
    var TH = T.THREE, C = corps.geometry.attributes.position, N = 168, V = [], F = [], K = [], haut = -9, NO = corps.geometry.attributes.normal, RG = {}, YS, cuir = new TH.Color('#7b4a2f'), metal = new TH.Color('#dcb765'), tissuP = [];
    var i, X = 0.0055, Z = 0.034; for (i = 0; i < C.count; i++) haut = Math.max(haut, C.getY(i)); var ym = haut - 0.0165;
    for (i = 0; i < C.count; i++) { var y0 = C.getY(i), dx = C.getX(i) - X, dz = C.getZ(i) - Z, l0 = Math.hypot(dx, dz), ky = Math.round(y0 * 5000); if (y0 < haut - 0.050 || y0 > haut - 0.0008 || (NO.getX(i) * dx + NO.getZ(i) * dz) / l0 < 0.5) continue; (RG[ky] = RG[ky] || []).push([(Math.atan2(dx, dz) + 6.2831853) % 6.2831853, l0]); }
    YS = Object.keys(RG).map(Number).filter(function (q) { return RG[q].length > 150; }).sort(function (p, q) { return q - p; }); if (YS.length < 3) return; YS.forEach(function (q) { RG[q].sort(function (p, r) { return p[0] - r[0]; }); });   /* rangs du tissu : même hauteur, rangés par angle */
    function ray(q, t) { var L = RG[q], n = L.length, h = 0, b = n; while (h < b) { var m = (h + b) >> 1; if (L[m][0] < t) h = m + 1; else b = m; } var p = L[(h + n - 1) % n], r = L[h % n], w = (r[0] - p[0] + 6.2831853) % 6.2831853; return w < 1e-6 ? r[1] : p[1] + (r[1] - p[1]) * ((t - p[0] + 6.2831853) % 6.2831853) / w; }
    function col(k, y) { var t = (k / N * 6.2831853 + 6.2831853) % 6.2831853, r = 1; while (r < YS.length - 1 && YS[r] / 5000 > y) r++; var a = YS[r - 1], b = YS[r], u = Math.max(0, Math.min(1, (a / 5000 - y) / ((a - b) / 5000))), R = ray(a, t) * (1 - u) + ray(b, t) * u; return [X + R * Math.sin(t), Z + R * Math.cos(t)]; }
    function pt(kf, y, e) { var i = Math.floor(kf), u = kf - i, a = col(i, y), b = col(i + 1, y), p = col(i - 1, y), q = col(i + 2, y), tx = q[0] - p[0], tz = q[1] - p[1], l = Math.hypot(tx, tz) || 1; return [a[0] + (b[0] - a[0]) * u - tz / l * e, y, a[1] + (b[1] - a[1]) * u + tx / l * e]; }
    var g0 = col(-2, ym), g1 = col(2, ym), pas = Math.hypot(g1[0] - g0[0], g1[1] - g0[1]) / 4, sens = pt(0, ym, 0.01)[2] > pt(0, ym, 0)[2] ? 1 : -1;
    function piece(rangs, ferme, coul) {   /* rangs : sections fermées de même taille */
      var o0 = V.length / 3, n = rangs[0].length, m = rangs.length, i, j, f0 = F.length, vol = 0, c = [0, 0, 0]; rangs.forEach(function (R) { R.forEach(function (p) { var q = pt(p[0], p[1], p[2] * sens); V.push(q[0], q[1], q[2]); var om = p[3] || 1; K.push(coul.r * om, coul.g * om, coul.b * om); }); });
      for (i = o0 * 3; i < V.length; i++) c[i % 3] += V[i] / (m * n);
      for (i = 0; i < (ferme ? m : m - 1); i++) for (j = 0; j < n; j++) { var a = o0 + i * n + j, b = o0 + i * n + (j + 1) % n, d = o0 + (i + 1) % m * n + j, e = o0 + (i + 1) % m * n + (j + 1) % n; F.push(a, b, e, a, e, d); }
      for (i = f0; i < F.length; i += 3) { var w = [0, 1, 2].map(function (t) { return new TH.Vector3(V[F[i + t] * 3] - c[0], V[F[i + t] * 3 + 1] - c[1], V[F[i + t] * 3 + 2] - c[2]); }); vol += w[0].dot(w[1].cross(w[2])); }
      if (vol < 0) for (i = f0; i < F.length; i += 3) { j = F[i + 1]; F[i + 1] = F[i + 2]; F[i + 2] = j; }
      return [o0, V.length / 3];
    }
    function section(kf, h, e0, e1, f) { var R = []; for (var i = 0; i < 14; i++) { var a = 2 * Math.PI * i / 14, c = Math.cos(a), s = Math.sin(a), r = function (x) { return (x < 0 ? -1 : 1) * Math.pow(Math.abs(x), 0.55); }; R.push([kf, ym + h * r(s), (e0 + e1) / 2 * f + (e1 - e0) / 2 * r(c) * (f < 1 ? 0.35 : 1), Math.abs(s) > 0.75 ? 0.66 : 1]); } return R; }
    var L = []; for (i = 0; i < N; i += 2) L.push(section(i, 0.0145, -0.0015, 0.0062, 1)); piece(L, true, cuir);
    function droit(P) {   /* devant : vertical vu de face (sinon il suit la rondeur du ventre et paraît penché) */
      return P.map(function (p) { var x0 = col(p[0], ym)[0] - X, k = p[0], j, c, t; for (j = 0; j < 4; j++) { c = col(k, p[1]); t = k / N * 6.2831853; k += (x0 - (c[0] - X)) / (Math.hypot(c[0] - X, c[1] - Z) * Math.cos(t)) / 6.2831853 * N; } return [k, p[1], p[2], p[3]]; });
    }
    function passant(kf, l, h, coul, dv) { return piece([-1, -0.94, -0.5, 0, 0.5, 0.94, 1].map(function (x) { var S = section(kf + x * l / pas, h, 0.0005, 0.0092, Math.abs(x) === 1 ? 0.4 : 1); return dv ? droit(S) : S; }), false, coul); }
    [13, 44, 84, 124, 155].forEach(function (k) { tissuP.push(passant(k, 0.0055, 0.0163, metal, k < 20 || k > 150)); }); passant(0.034 / pas, 0.0040, 0.0157, cuir, true);
    function tube(P, r, ferme) { piece(P.map(function (p, i) { var n = P.length, a = P[ferme ? (i + n - 1) % n : Math.max(0, i - 1)], b = P[ferme ? (i + 1) % n : Math.min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, R = []; for (var j = 0; j < 8; j++) { var w = 2 * Math.PI * j / 8; R.push([(p[0] - ty / l * r * Math.cos(w)) / pas, ym + p[1] + tx / l * r * Math.cos(w), p[2] + r * Math.sin(w)]); } return R; }), ferme, metal); }
    var B = []; for (i = 0; i < 32; i++) { var a = 2 * Math.PI * i / 32, q = function (x) { return (x < 0 ? -1 : 1) * Math.pow(Math.abs(x), 0.45); }; B.push([0.0225 * q(Math.cos(a)), 0.0190 * q(Math.sin(a)), 0.0085]); } tube(B, 0.0032, true);
    tube([[-0.0225, 0, 0.0085], [-0.0120, 0, 0.0094], [0.0080, 0, 0.0094], [0.0232, 0, 0.0112]], 0.0021, false);
    var g = new TH.BufferGeometry(), n = V.length / 3, sk = new Uint8Array(n * 4), sw = new Float32Array(n * 4), uv = new Float32Array(n * 2).fill(0.5); for (i = 0; i < n; i++) sw[i * 4] = 1;
    g.setAttribute('position', new TH.BufferAttribute(new Float32Array(V), 3)); g.setAttribute('color', new TH.BufferAttribute(new Float32Array(K), 3)); g.setAttribute('uv', new TH.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new TH.BufferAttribute(sk, 4)); g.setAttribute('skinWeight', new TH.BufferAttribute(sw, 4)); g.setIndex(F); g.computeVertexNormals(); g.userData.passants = tissuP; o.geometry = g;
  }
  function carreaux(m) {   /* calculés sur la forme au repos (ils suivent la jambe) ; 32 tours autour du corps, resserrés vers le bas comme le tissu ; fondus de loin */
    var f = m.onBeforeCompile, k = m.customProgramCacheKey, uni = m.userData.carUni = { value: 0 };   /* 1 = sans carreaux */
    m.onBeforeCompile = function (sh) {
      f.call(this, sh);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCar;attribute vec3 aCar;varying vec3 vCas;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar=position;vCas=aCar;'); sh.uniforms.uCaK = SHORT.k; sh.uniforms.uCaU = uni;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCar;varying vec3 vCas;uniform float uCaK;uniform float uCaU;float caP(float x){return floor(x)*0.5+min(fract(x),0.5);}float caB(float x,float w){return (caP(x+0.5*w)-caP(x-0.5*w))/w;}')
        .replace('#include <color_fragment>', '#include <color_fragment>\n{float t=1.0-clamp((vCar.y+0.3468)/0.11,0.0,1.0);t=1.0-t*t;float A=mix(0.172,0.250,t),B=mix(0.095,0.190,t),h=atan((vCar.x-0.0055)/A,(vCar.z-0.034)/B);h+=0.5*(A-B)/(A+B)*sin(2.0*h);float a=h*5.0929582,b=vCar.y*22.0;float wa=max(min(fwidth(a),fwidth(fract(a/32.0+1.0)*32.0)),0.02),wb=max(fwidth(b),0.02);float ca=0.5*(caB(a,min(wa,4.0))+caB(b,min(wb,4.0)));vec2 q=vCas.xy*22.0,wq=clamp(fwidth(q),0.02,4.0);float cs=0.5*(caB(q.x,wq.x)+caB(q.y,wq.y));diffuseColor.rgb=mix(vec3(0.96,0.95,0.93),diffuseColor.rgb,max(uCaU,mix(ca,cs,step(0.5,vCas.z)*smoothstep(0.33,0.43,uCaK))));}');
    };
    m.customProgramCacheKey = function () { return k.call(this) + '|carreaux'; };
  }
  /* assise : le tissu s'allonge de 3 à 4 fois sur le genou, les carreaux aussi. Second dessin, mesuré en mètres sur la forme assise (aShJ) : tour de jambe depuis le devant, longueur depuis le bas ; il prend le relais pendant qu'elle s'assoit */
  function carreauxAssis(corps, revers) {
    var TH = T.THREE, g = corps.geometry, P = g.attributes.position, J = g.attributes.aShJ, I = g.index, n = P.count, A = new Float32Array(n * 3), i, k, W = {}, w = new Int32Array(n), pere, PAS = 0.0968 / 21, tour = [0.5, 0.5]; if (!J) return;
    for (i = 0; i < n; i++) { k = [P.getX(i), P.getY(i), P.getZ(i)].map(function (x) { return Math.round(x * 2e4); }).join(); w[i] = W[k] === undefined ? (W[k] = i) : W[k]; }
    pere = w.slice(); function rac(x) { while (pere[x] !== x) x = pere[x] = pere[pere[x]]; return x; }
    for (i = 0; i < I.count; i += 3) { var a = rac(w[I.getX(i)]), b = rac(w[I.getX(i + 1)]), c = rac(w[I.getX(i + 2)]); pere[b] = a; pere[rac(c)] = a; }
    var G = {}; for (i = 0; i < n; i++) if (w[i] === i) (G[rac(i)] = G[rac(i)] || []).push(i);
    function dJ(a, b) { return Math.hypot(J.getX(a) - J.getX(b), J.getY(a) - J.getY(b), J.getZ(a) - J.getZ(b)); }
    Object.keys(G).forEach(function (r) {
      var L = G[r], mi = 9, ma = -9, h = -9; L.forEach(function (i) { mi = Math.min(mi, P.getX(i)); ma = Math.max(ma, P.getX(i)); h = Math.max(h, P.getY(i)); }); if (h > -0.245 || L.length < 500) return;   /* le ventre garde le dessin debout */
      var cote = mi + ma > 0.011 ? 1 : 0, cx = 0.0055 + (cote ? 0.0895 : -0.0895), R = [], an = {}; L.forEach(function (i) { var q = Math.round((-0.250 - P.getY(i)) / PAS); (R[q] = R[q] || []).push(i); an[i] = Math.atan2(P.getX(i) - cx, P.getZ(i) - 0.034); });
      R.forEach(function (Q, q) { Q.sort(function (x, y) { return an[x] - an[y]; }); var s = [0], z = 0; for (var e = 1; e < Q.length; e++) s.push(s[e - 1] + dJ(Q[e], Q[e - 1])); for (e = 1; e < Q.length; e++) if (an[Q[e - 1]] <= 0 && an[Q[e]] > 0) z = s[e - 1] + (s[e] - s[e - 1]) * -an[Q[e - 1]] / (an[Q[e]] - an[Q[e - 1]]); Q.forEach(function (i, e) { A[i * 3] = s[e] - z; A[i * 3 + 2] = 1; }); if (q === R.length - 1) tour[cote] = s[s.length - 1] + dJ(Q[0], Q[Q.length - 1]); });
      for (var q = R.length - 2; q >= 0; q--) if (R[q] && R[q + 1]) R[q].forEach(function (i) { var m = 9, v = 0; R[q + 1].forEach(function (j) { var d = Math.hypot(P.getX(i) - P.getX(j), P.getZ(i) - P.getZ(j)); if (d < m) { m = d; v = j; } }); A[i * 3 + 1] = A[v * 3 + 1] + dJ(i, v); });
    });
    for (i = 0; i < n; i++) if (w[i] !== i) for (k = 0; k < 3; k++) A[i * 3 + k] = A[w[i] * 3 + k];
    g.setAttribute('aCar', new TH.BufferAttribute(A, 3));
    revers.forEach(function (o) { var Q = o.geometry.attributes.position, B = new Float32Array(Q.count * 3); for (var i = 0; i < Q.count; i++) { var d = Q.getX(i) > 0.0055 ? 1 : 0; B[i * 3] = Math.atan2(Q.getX(i) - 0.0055 - (d ? 0.0895 : -0.0895), Q.getZ(i) - 0.034) / 6.2831853 * tour[d]; B[i * 3 + 1] = Q.getY(i) + 0.3468; B[i * 3 + 2] = 1; } o.geometry.setAttribute('aCar', new TH.BufferAttribute(B, 3)); });
  }
  function teinte(o, c, pal, V) {
    pal = pal || COUL; if (c === 'beige' && !pal.beige) c = 'crème';   /* ancienne couleur */ var v = (pal[c] || pal[Object.keys(pal)[0]]).split(',');
    o.traverse(function (m) {
      if (!m.isMesh) return; var n = m.material.name;
      if (DETAIL.test(n)) { var u = m.material.userData; if (u.c0 === undefined) u.c0 = m.material.color.getHex(); m.material.color.set(c === 'blanc' ? '#dcc293' : c === 'crème' ? '#ffffff' : c === 'multi' && MULTI_D[n] || (/^(gan|cha)_/.test(n) ? '#ffffff' : u.c0));   /* moufles et bottines : revers, pastille, semelle blancs (26 déc), beiges sur l'objet blanc seulement */  }
      if (n === 'bav_corps') m.material.color.set('#ffffff');   /* bavette imprimée */
    });
    o.traverse(function (m) { if (m.isMesh && MAT_K[m.material.name] !== undefined) m.material.color.set(v[MAT_K[m.material.name]]); if (m.isMesh && m.material.name === 'bav_corps' && v[4] && T) { var tx = imprBav[v[4]] || (imprBav[v[4]] = imprimeBavoir(T.THREE, v[4])); if (m.material.map !== tx) { m.material.map = tx; m.material.needsUpdate = true; } } });
    if (pal === COUL_CA) o.traverse(function (m) { var u = m.isMesh && m.material.userData.raie; if (u) { u.on.value = v[8] ? 1 : 0; if (v[8]) u.c.value.set(v[8]); } });
    var qM = V && (V === CAT.pol ? 'pol' : V === CAT.jea ? 'jea' : ''); if (qM && mulU[qM]) mulU[qM].on.value = c === 'multi' ? 1 : 0;
    if (pal === COUL_P && !V) o.traverse(function (m) { if (m.isMesh && m.material.name === 'hau_col') m.material.color.set(c === 'blanc' ? '#dcc293' : c !== 'multi' ? '#ffffff' : ['#ffc61a', '#ee3a3c', '#1f6fd1'][m.material.userData.manche || 0]); });   /* t-shirt : bandes blanches (« non beige », 26 déc), beiges sur le blanc seulement, sinon invisibles ; multi : cou jaune, une manche rouge, une bleue */
    if (V && (V === CAT.pch || V === CAT.pcu)) o.traverse(function (m) { if (!m.isMesh) return; if (m.material.userData.carUni) m.material.userData.carUni.value = V === CAT.pcu ? 1 : 0; if (m.material.name === 'sho_revers') m.material.color.set(v[0]); var ps = m.geometry.userData.passants; if (ps) { m.material.color.set('#ffffff'); var kc = m.geometry.attributes.color, cp = new T.THREE.Color(v[0]); ps.forEach(function (r) { for (var i = r[0]; i < r[1]; i++) kc.setXYZ(i, cp.r, cp.g, cp.b); }); kc.needsUpdate = true; } });   /* bas de jambe de la même couleur que le reste */
    habitNoel(o, V); if (V && V.acc) o.traverse(function (m) { var i = m.isMesh ? V.acc[m.material.name] : undefined; if (i !== undefined) m.material.color.set(v[i]); });
    if (V && V === CAT.bsk && v[3]) o.traverse(function (m) { var i = { cha_fil: 3, cha_semelle: 4, cha_bout: 5, cha_revers: 6, cha_dessous: 7 }[m.isMesh && m.material.name]; if (i && v[i]) m.material.color.set(v[i]); });
    if (V && V === CAT.bsk) o.traverse(function (m) { if (!m.isMesh || m.material.name !== 'cha_dessous') return; var u = m.material.userData; if (!u.em) { u.em = m.material.emissive.clone(); u.co = m.material.color.clone(); } if (c === 'noir') m.material.emissive.set('#1b1c20'); else { m.material.emissive.copy(u.em); m.material.color.copy(u.co); } });
    if (V && V === CAT.pol && c === 'multi') o.traverse(function (m) { if (m.isMesh && m.material.name === 'hau_col') m.material.color.set(MULTI.pol[1]); });   /* col jaune comme la bande du bas */
    if (V && V === CAT.pol && c === 'jaune') o.traverse(function (m) { if (m.isMesh && m.material.name === 'hau_bouton') m.material.color.set('#ffffff'); });   /* étoile et boutons jaunes invisibles sur le polo jaune */
  }
  var imprBav = {};   /* 19 déc : bavette imprimée par couleur de couture */
  function mo(x) { return (x / 1048576).toFixed(1) + ' Mo'; }
  function majStats() {
    if (!stats || !T) return;
    var r = T.renderer.info, hp = (performance && performance.memory) ? mo(performance.memory.usedJSHeapSize) : 'n/d (Safari)';
    stats.textContent =
      'images/s      ' + M.fps.toFixed(0) + '  (pire image ' + M.worst.toFixed(0) + ' ms)\n' +
      'modèle        ' + mo(M.gz) + ' transmis, ' + mo(M.raw) + ' décompressé\n' +
      'chargement    ' + M.tFetch.toFixed(0) + ' ms réseau, ' + M.tUnzip.toFixed(0) + ' décompression,\n' +
      '              ' + M.tParse.toFixed(0) + ' lecture, première image à ' + M.tFirst.toFixed(0) + ' ms, pose écoute ' + (M.tEcoute || 0).toFixed(0) + ' ms\n' +
      'mémoire JS    ' + hp + '\n' +
      'GPU           ' + r.memory.geometries + ' formes, ' + r.memory.textures + ' textures\n' +
      'par image     ' + r.render.calls + ' appels, ' + (r.render.triangles / 1000).toFixed(0) + ' k triangles\n' +
      'résolution    ' + canvas.width + 'x' + canvas.height + ' (ratio ' + T.renderer.getPixelRatio().toFixed(1) + ')\n' +
      'clips actifs  ' + (S.actifs.length ? S.actifs.join(', ') : 'aucun');
  }

  /* ---------- chargement ---------- */
  function activer() {
    if (loading) return; loading = true; lsSet(true);
    btn.textContent = '...'; var t0 = performance.now();
    Promise.all([import('./vendor/three.module.js'), import('./vendor/GLTFLoader.js')]).then(function (mods) {
      var THREE = mods[0], GLTFLoader = GLTF = mods[1].GLTFLoader;
      var tot = window.yamP3dTot; window.yamP3dTot = null; if (tot && tot.habits) totHab = tot.habits;   /* modèle déjà en route depuis l'ouverture : js/app-patate3d-tot.js */
      return Promise.resolve(tot && tot.url === GLB ? tot.brut : null).then(function (pret) {
        if (pret) { M.gz = tot.gz; M.raw = pret.byteLength; M.tFetch = performance.now() - t0; return pret; }
        return charger(GLB, 3).then(function (gz) {
        M.gz = gz.byteLength; M.tFetch = performance.now() - t0; var t1 = performance.now();
        if (typeof DecompressionStream === 'undefined') throw new Error('décompression non supportée');
        var ds = new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip')));
        return ds.arrayBuffer().then(function (raw) { M.raw = raw.byteLength; M.tUnzip = performance.now() - t1; return raw; });
        });
      }).then(function (raw) {
        var t2 = performance.now();
        return new Promise(function (ok, ko) { new GLTFLoader().parse(raw, '', function (g) { M.tParse = performance.now() - t2; ok(g); }, ko); });
      }).then(function (gltf) { demarrer(THREE, gltf, t0); });
    }).catch(function (e) { loading = false; pretH = true; btn.textContent = '3D'; console.warn('Patate 3D : ' + (e && e.message || e)); });   /* le bouton 3D relance le chargement */
  }
  function charger(u, n) {   /* habit déjà en route depuis l'ouverture (js/app-patate3d-tot.js), sinon téléchargé */
    var p = totHab[u]; if (p) { delete totHab[u]; return p.then(function (b) { return b || charger(u, n); }); }
    return telecharger(u, n);
  }
  function telecharger(u, n) {   /* nouvel essai si la connexion est coupée */
    return fetch(u).then(function (r) { if (!r.ok) throw new Error('modèle introuvable'); return r.arrayBuffer(); }).catch(function (e) { if (n > 1) return new Promise(function (ok) { setTimeout(ok, 800); }).then(function () { return telecharger(u, n - 1); }); throw e; });
  }

  /* ---------- scène ---------- */
  function demarrer(THREE, gltf, t0) {
    canvas = document.createElement('canvas'); canvas.id = 'p3dCanvas'; host.parentNode.appendChild(canvas);
    var W = 220, H = 240, dpr = Math.min(window.devicePixelRatio || 1, 3);
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;   /* 11 déc : ombres portées douces : une lumière sans éclat (omb, venue d'en haut, devant, un peu à gauche) projette OMB_C ; sur OMB_R, son ombre atténue TOUTE la lumière (comme le modèle : ombre de contact sous le col, la corde, le short, les bras) */
    souffleMat(THREE);
    var LB = THREE.ShaderChunk.lights_fragment_begin, OF = OMB.force.toFixed(3);
    if (LB.indexOf('ombC') < 0) THREE.ShaderChunk.lights_fragment_begin = LB
      .replace('IncidentLight directLight;', 'IncidentLight directLight;\nfloat ombC = 1.0;\n#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\nif ( receiveShadow ) ombC = 1.0 - ' + OF + ' * smoothstep( ' + OMB.fade[0].toFixed(3) + ', ' + OMB.fade[1].toFixed(3) + ', dot( nonPerturbedNormal, directionalLights[ 0 ].direction ) ) * ( 1.0 - getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] ) );\n#endif')
      .replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*;/, '')
      .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= ombC;')
      .replace('#if defined( RE_IndirectSpecular )', '#if defined( RE_IndirectDiffuse )\n\tirradiance *= ombC;\n#endif\n#if defined( RE_IndirectSpecular )');   /* une seule fois (le module three est partagé) ; omb = 1re lumière à ombre -> indice 0 ; effacée là où sa direction est rasante (sinon grain) */
    var scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff0e0, 0xb04a28, 0.48));   /* 9 déc : éclairage plus contrasté sans pâlir (ombres chaudes, liseré orangé) */
    var key = new THREE.DirectionalLight(0xfff6ee, 3.0); key.position.set(-3, 2.1, 1.6); scene.add(key);   /* 11 déc : lumière venue de la gauche, côté droit dans l'ombre (comme le modèle ref1) */
    var omb = new THREE.DirectionalLight(0xffffff, 0); omb.position.fromArray(OMB.dir); omb.castShadow = true; omb.shadow.mapSize.set(OMB.taille, OMB.taille); omb.shadow.radius = OMB.flou; omb.shadow.bias = OMB.biais; omb.shadow.normalBias = 0.003; scene.add(omb);
    var sc = omb.shadow.camera; sc.left = sc.bottom = -0.7; sc.right = sc.top = 0.7; sc.near = 1.5; sc.far = 6.5; sc.updateProjectionMatrix();
    var fill = new THREE.DirectionalLight(0xfff0e4, 0.8); fill.position.set(2.2, 0.2, 1.5); scene.add(fill);   /* 11 déc : remplissage plus neutre et plus fort : ombre orangée, pas brune */
    var rim = new THREE.DirectionalLight(0xff8a60, 1.6); rim.position.set(1.5, 1.2, -2.5); scene.add(rim);
    var root = new THREE.Group(); root.add(gltf.scene); scene.add(root);
    ombreAssise(THREE, scene);
    gltf.scene.traverse(function (o) { if (o.isMesh && /^jambe[01]$/.test(o.name)) plateDroit(THREE, o.geometry); if (o.isMesh && o.name === 'patate') fondCorps(THREE, o.geometry); });   /* 18 déc : centre du plat du pied enroulé à l'envers dans le fichier (trou sous le pied) */
    var grainU = { value: 1 }, skinU = { we: { value: 0 }, wm: { value: 0 }, ws: { value: 0 }, wb: { value: 0 } }, corps = null;
    var noise = bruit(THREE), blancs = [];
    gltf.scene.traverse(function (o) {
      if (!o.isMesh) return; o.frustumCulled = false; ombre(o);
      var mn =o.geometry.morphAttributes.normal;   /* export : certaines formes (corps : bouche_neutre, bouche_ouv1..10) ont pour « écart de normale » la normale de base elle-même
         → relief de l'œil fermé éclairé à moitié dès qu'une de ces bouches est active (effet panda à 0,25 s et 1,6 s de la joie). Écart nul à la place. */
      if (mn) for (var ni = 0; ni < mn.length; ni++) if (mn[ni] === o.geometry.attributes.normal || mn[ni].array === o.geometry.attributes.normal.array) mn[ni] = new THREE.Float32BufferAttribute(new Float32Array(mn[ni].count * 3), 3);
      var m = o.material; if (!m) return;
      if (m.name && m.name.indexOf('oeil_cornee') === 0) { o.material = verre(THREE); o.renderOrder = 3; return; }   /* verre de l'œil : exporté en noir opaque, remplacé par un vrai verre transparent + voile de reflet gris chaud en haut */
      if (m.name && m.name.indexOf('oeil_') === 0) { m.side = THREE.FrontSide; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = m.name === 'oeil_pupille' || m.name === 'oeil_reflet' ? -16 : m.name === 'oeil_iris' ? -8 : 0; m.polygonOffset = m.polygonOffsetUnits !== 0;   /* 23 déc (demande utilisateur) : avance fixe et minuscule ; selon la pente (facteurs -1 et -2), l'iris débordait sur la peau quand elle regarde de côté */
        if (!m.userData.lum) { m.userData.lum = 1; if (m.name === 'oeil_iris') irisMat(THREE, m); if (m.name === 'oeil_blanc') m.emissive.setRGB(0.208, 0.208, 0.208); } }   /* matériau partagé par les 2 yeux : réglé UNE fois (avant, ×0,35 appliqué par œil = blanc droit plus sombre). Iris : couleur calculée par pixel (irisMat) ; blanc éclairci au niveau Blender (gauche 242 / droite 220 à l'Accueil). Reflet avancé comme la pupille (-2) : sinon l'iris (-1) le cachait à la taille Accueil ; reculer le blanc le faisait passer derrière la peau. Vérifié : coupé par la paupière (méfiant, colère, clignement) */
      if (m.name === 'oeil_iris') irisRep(THREE, o);   /* repères de l'iris recalculés par pixel (voir irisMat) */
      if (m.name === 'oeil_blanc' && o.geometry.attributes.color) { o.material = m = m.clone(); blancs.push(blancFixe(THREE, o)); }
      if (m.name === 'peau' && o.name === 'patate') { crane(THREE, o); centreTete(o.geometry, true); }
      if (m.name === 'peau' && o.geometry.attributes._skin && o.morphTargetDictionary) { m = o.material = m.clone(); corps = o; }
      if (m.name === 'peau' && /^bras[01]$/.test(o.name)) { m = o.material = m.clone(); pochoirBras(o); }   /* 16 déc : bras dessinés par-dessus le casque (voir pochoirBras) */
      if (m.name === 'peau' && /^jambe[01]$/.test(o.name)) { m = o.material = m.clone(); m.userData.jam = 1; }   /* ombre entre les jambes, assise */
      if (m.name === 'paupiere_joie') normalesFormes(THREE, o, gltf.scene);
      if (m.name === 'peau' || m.name === 'paupiere' || m.name === 'paupiere_joie') { m.side = THREE.FrontSide; feutre(m, noise, grainU, o === corps ? skinU : null); if (/^bras[01]$/.test(o.name)) epaule(m, o); if (/^(bras|jambe)[01]$/.test(o.name)) cachePeau(m, o.name); if (o === corps) cachePousse(m); }
    });
    larmesPrep(THREE, gltf.scene);
    if (corps) paupieresPeau(THREE, gltf.scene, corps);
    var yeuxM = []; gltf.scene.traverse(function (o) { if (o.isMesh && /^oeil/.test(o.name)) yeuxM.push(o); });
    var avK = [];   /* paupière haute en avance sur le cil (avancePaupiere), posée après le repos */
    var pliK = []; gltf.scene.traverse(function (o) { var d = o.isMesh && o.morphTargetDictionary; if (d && d.plisse !== undefined && /^(paupiere|paupiere_bas|cils_ouv)\d$/.test(o.name)) pliK.push([o.morphTargetInfluences, d.plisse]); });   /* plissé (malicieux) en saut : sous la moitié = repos ; les images de passage (globe visible entre peau et cil) sont sautées, comme la joie et le clignement */
    var fermes = []; gltf.scene.traverse(function (o) { if (o.isMesh && o.morphTargetDictionary && o.morphTargetDictionary.ferme !== undefined) fermes.push([o, o.morphTargetDictionary.ferme, o.morphTargetDictionary.plisse]); });
    var jyK = [], jpK = [], pbK = [], eyK = []; gltf.scene.traverse(function (o) { var d = o.isMesh && o.morphTargetDictionary; if (!d) return; if (/^oeil\d/.test(o.name) && d.joie !== undefined) eyK.push([o, d.joie]); if (d.jy_pre !== undefined) jyK.push([o, d.jy_pre]); if (d.jy_in !== undefined) jyK.push([o, d.jy_in]); if (/^paupiere\d$/.test(o.name) && d.joie !== undefined) jpK.push([o, d.joie]); if (/^paupiere_bas\d$/.test(o.name) && d.joie !== undefined) pbK.push([o, d.joie]); });
    /* Joie : l'œil se fermait en 6 étapes (paupière jpaup qui descend + traits cil0/1_haut/bas) → bourrelet autour de l'œil (« cernes »).
       Œil de joie tout-ou-rien (comme le clignement) : ces pièces sont cachées, l'arc de l'œil fermé est posé dès la mi-fermeture. */
    var arcK = [], cilK = [];
    gltf.scene.traverse(function (o) { if (!o.isMesh) return; if (/^(jpaup\d|cil\d_(haut|bas))$/.test(o.name)) o.visible = false; if (/^arcjoie\d$/.test(o.name) && o.morphTargetDictionary) arcK.push([o.morphTargetInfluences, o.morphTargetDictionary]); if (/^cils_ouv\d$/.test(o.name) && o.morphTargetDictionary && o.morphTargetDictionary.joie !== undefined) cilK.push([o.morphTargetInfluences, o.morphTargetDictionary.joie]); });   /* cils de l'œil ouvert : gardés jusqu'à la fermeture */
    var dic = corps ? corps.morphTargetDictionary : null, nOuv = [];
    if (dic) for (var q = 1; q <= 10; q++) nOuv.push(dic['bouche_ouv' + q]);
    var mSour = gltf.scene.getObjectByName('sourcils'), mBou = gltf.scene.getObjectByName('bouche'), iNeutre = mBou && mBou.morphTargetDictionary ? mBou.morphTargetDictionary.bouche_neutre : -1;
    if (corps) { fantomes(THREE, corps, mSour, mBou, iNeutre); points(THREE, corps, skinU); }
    function majPeau() {   /* poids « yeux fermés » et « bouche ouverte » du corps, pour la peau propre */
      for (var fi = 0; fi < fermes.length; fi++) { var fw = fermes[fi][0].morphTargetInfluences, fk = fermes[fi][1]; fw[fk] = fw[fk] >= 0.5 ? 1 : 0; if (fw[fk] && fermes[fi][2] !== undefined) fw[fermes[fi][2]] = 0; }
      for (fi = 0; fi < pliK.length; fi++) if (pliK[fi][0][pliK[fi][1]] < 0.5) pliK[fi][0][pliK[fi][1]] = 0;
      for (fi = 0; fi < avK.length; fi++) { var aw0 = avK[fi][0], ac = aw0[avK[fi][1]], as = Math.min(1, ac / 0.1); aw0[avK[fi][2]] = as * as * (3 - 2 * as) * (1 - ac); aw0[avK[fi][3]] = 0.12 * aw0[avK[fi][2]] + 0.025 * ac; aw0[avK[fi][4]] = aw0[avK[fi][2]]; }   /* forme « avance » : rejoint le cil dès le début du plissé, nulle au repos et en fin de plissé */   /* œil fermé : le plissé (méfiant) est retiré, sinon les deux formes s'additionnaient (paupière 585 px au lieu de 412, sous l'œil) ; clignement net : à mi-chemin, l'iris et la peau qui ferme l'œil passaient DANS le globe (formes linéaires) → œil blanc vide 2 images */
      for (var bi = 0; bi < blancs.length; bi++) blancs[bi].u.value.setFromMatrix4(blancs[bi].m4.makeRotationFromQuaternion(blancs[bi].o.quaternion));   /* ombre du creux de l'œil : suit l'orbite, pas le globe */
      if (!dic) return;
      var wj = corps.morphTargetInfluences, jo = wj[dic.joie] || 0, pj = jo + (wj[dic.jy_pre] || 0), ji, tj, tp;   /* joie nette : entre ouvert et plissé (0 < p < 0,9), l'iris et la paupière (formes linéaires) passaient DANS le globe → œil blanc sans pupille ~0,1 s au début et à la fin ; tout-ou-rien à mi-chemin, comme le clignement */
      if (pj > 0) {   /* œil fermé = exactement l'état du milieu de la joie (corps « joie » à 1, sans la forme jy_pre qui faisait un autre relief bombé à 0,25 s et 1,6 s) */
        tp = pj < 0.5 ? 0 : 1;
        for (ji = 0; ji < jyK.length; ji++) jyK[ji][0].morphTargetInfluences[jyK[ji][1]] = 0;
        for (ji = 0; ji < jpK.length; ji++) jpK[ji][0].morphTargetInfluences[jpK[ji][1]] = tp;
        for (ji = 0; ji < eyK.length; ji++) eyK[ji][0].morphTargetInfluences[eyK[ji][1]] = tp;   /* iris, cornée, reflets : recul tout-ou-rien avec la paupière (9 déc : joie lancée en fondu depuis la tristesse = clé linéaire, iris rentré dans le globe paupières ouvertes → yeux blancs ~0,15 s) */
        if (tp) { wj[dic.joie] = 1; for (ji = 0; ji < pbK.length; ji++) pbK[ji][0].morphTargetInfluences[pbK[ji][1]] = 1; }
      }
      for (ji = 0; ji < arcK.length; ji++) { var aw = arcK[ji][0], ad = arcK[ji][1]; aw[ad.joie] = pj >= 0.5 ? 1 : 0; aw[ad.jy_sous] = 0; aw[ad.jy_sur] = 0; }
      for (ji = 0; ji < cilK.length; ji++) cilK[ji][0][cilK[ji][1]] = pj >= 0.5 ? 1 : 0;
      var w = corps.morphTargetInfluences, e =(w[dic.ferme] || 0) + (w[dic.joie] || 0) + (w[dic.jy_pre] || 0), b = w[dic.bouche_rire] || 0, i;
      for (i = 0; i < 10; i++) if (nOuv[i] !== undefined) b += (w[nOuv[i]] || 0) * (i + 1) / 10;
      skinU.we.value = Math.min(1, e); skinU.wm.value = Math.min(1, b);
      var ws = 0, wb = 0, wi;   /* sourcil ou bouche qui quittent leur place de repos : la peinture de repos dessous passe en peau propre */
      if (mSour && mSour.morphTargetInfluences) for (wi = 0; wi < mSour.morphTargetInfluences.length; wi++) ws += mSour.morphTargetInfluences[wi];
      if (mBou && mBou.morphTargetInfluences) for (wi = 0; wi < mBou.morphTargetInfluences.length; wi++) if (wi !== iNeutre) wb += mBou.morphTargetInfluences[wi];
      skinU.ws.value = Math.min(1, ws * 1.5); skinU.wb.value = Math.min(1, wb * 1.5);
      var ouv = e < 0.9; for (i = 0; i < yeuxM.length; i++) if (yeuxM[i].visible !== ouv) yeuxM[i].visible = ouv;   /* yeux fermés : la paupière les couvre, on les masque (le globe traversait la paupière) */
    }
    var box = new THREE.Box3().setFromObject(gltf.scene), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    var cam = new THREE.PerspectiveCamera(22, W / H, 0.1, 20);
    var dist = (sz.y * 0.80) / Math.tan(22 * Math.PI / 360);
    cam.position.set(c.x, c.y, c.z + dist); cam.lookAt(c.x, c.y, c.z);
    var mixer = new THREE.AnimationMixer(gltf.scene), clips = {}, names = [];
    /* GLTFLoader applique aussi les poids de formes d'un nœud (ex. oeil0, 1 clé) à tous ses enfants (iris, reflets… 3 clés) : pistes de mauvaise taille → poids NaN, iris invisible.
       On retire toute piste de formes dont la taille ne correspond pas au nombre de clés de la pièce. */
    gltf.animations.forEach(function (a) {
      a.tracks = a.tracks.filter(function (tr) {
        var mm = /^(.*)\.morphTargetInfluences$/.exec(tr.name); if (!mm) return true;
        var ob = gltf.scene.getObjectByName(mm[1]); return !ob || !ob.morphTargetInfluences || tr.values.length / tr.times.length === ob.morphTargetInfluences.length;
      });
    });
    /* L'export écrit TOUTES les clés de forme d'une pièce dans chaque clip (un tableau par pièce), y compris celles que le clip n'anime pas.
       Deux clips qui se chevauchent étaient alors moyennés à 50/50 (clignement pendant le sourire : paupière fermée à moitié ; joie + clignement :
       sillon du sourire de repos à moitié sous la bouche qui rit = bouche en double). On découpe chaque piste en une piste par clé, et un clip
       ne garde que les clés qu'il fait varier : les autres viennent du « repos » (baseMaj ne lui retire que les clés prises). */
    gltf.animations.forEach(function (a) {
      var out = [];
      a.tracks.forEach(function (tr) {
        if (!/\.morphTargetInfluences$/.test(tr.name)) { out.push(tr); return; }
        var n = tr.times.length, vs = tr.values.length / n, it = tr.getInterpolation();
        for (var i = 0; i < vs; i++) {
          var v = new Float32Array(n), lo = Infinity, hi = -Infinity, k;
          for (k = 0; k < n; k++) { v[k] = tr.values[k * vs + i]; if (v[k] < lo) lo = v[k]; if (v[k] > hi) hi = v[k]; }
          if (a.name !== 'repos' && hi - lo < 1e-5) continue;
          out.push(new THREE.NumberKeyframeTrack(tr.name + '[' + i + ']', tr.times, v, it));
        }
      });
      a.tracks = out;
    });
    gltf.animations.forEach(function (a) { clips[a.name] = a; if (a.name !== 'repos') names.push(a.name); });
    /* Clips faits à partir des existants (routine plus variée) :
       « expr_rire » = la joie yeux OUVERTS : seulement la bouche (formes bouche*) de la joie, avec les sourcils du sourire ;
       regards en diagonale = rotation haut/bas puis gauche/droite composées image par image (×0,85 chacune, sinon ~14° : trop loin). */
    function cleDe(tr) { var m = /^(.+)\.morphTargetInfluences\[(\d+)\]$/.exec(tr.name), o = m && gltf.scene.getObjectByName(m[1]), d = o && o.morphTargetDictionary; if (!d) return null; for (var k in d) if (d[k] === +m[2]) return [m[1], k]; return null; }
    if (clips.expr_joie) { clips.expr_rire = new THREE.AnimationClip('expr_rire', clips.expr_joie.duration, clips.expr_joie.tracks.filter(function (tr) { var c = cleDe(tr); return c && /^bouche/.test(c[1]); }).concat(clips.expr_sourire ? clips.expr_sourire.tracks.filter(function (tr) { return /^sourcils\./.test(tr.name); }) : [])); names.push('expr_rire'); }
    /* « expr_bravo » (applaudir) : la bouche de son image, plus petite = expr_rire arrêtée en chemin (0,188 s, par ses vraies bouches intermédiaires), tenue, puis refermée ; dents cachées par frotMaj */
    if (clips.expr_rire) (function () { var K = [], M = [], i; for (i = 0; i <= 12; i++) { K.push(i * 0.025); M.push(0.188 * i / 12); } for (i = 0; i <= 12; i++) { K.push(2.1 + i * 0.025); M.push(0.188 * (1 - i / 12)); }
      clips.expr_bravo = new THREE.AnimationClip('expr_bravo', 2.4, clips.expr_rire.tracks.map(function (tr) { var ip = tr.createInterpolant(), v = []; M.forEach(function (m) { Array.prototype.push.apply(v, Array.from(ip.evaluate(m))); }); return new tr.constructor(tr.name, K, v); })); })();
    /* 16 déc : visage TENU de l'écoute (musique), fait de morceaux de clips pris à un instant : montée 0,3 s, palier, descente 0,3 s.
       Validé : yeux de la joie (arc) sans sa bouche, sourcils du sourire, bouche de repos (les yeux fermés du clignement ont été écartés). */
    function clipTenu(nom, morceaux) {
      var vu = {}, L = [], K = [0, 0.1, 0.2, 0.3, 0.6, 0.7, 0.8, 0.9], A = [0, 0.259, 0.741, 1, 1, 0.741, 0.259, 0];
      morceaux.forEach(function (m) { var c = clips[m[0]]; if (!c) return; c.tracks.forEach(function (tr) {
        if (vu[tr.name] || (m[2] && !m[2](tr))) return; vu[tr.name] = 1;
        var ip = tr.createInterpolant(), v0 = Array.from(ip.evaluate(0)), v1 = Array.from(ip.evaluate(m[1])), n = v0.length, vals = [];
        A.forEach(function (x) { var o = vals.length; for (var j = 0; j < n; j++) vals.push(v0[j] + (v1[j] - v0[j]) * x); if (n === 4 && /quaternion$/.test(tr.name)) { var l = Math.hypot(vals[o], vals[o + 1], vals[o + 2], vals[o + 3]) || 1; for (j = 0; j < 4; j++) vals[o + j] /= l; } });
        L.push(new tr.constructor(tr.name, K, vals));
      }); });
      clips[nom] = new THREE.AnimationClip(nom, 0.9, L);
    }
    var sansBouche = function (tr) { var c = cleDe(tr); return !/^(bouche|sourcils)/.test(tr.name) && !(c && /^bouche/.test(c[1])); };
    if (clips.expr_joie) clipTenu('expr_ecoute_arc', [['expr_sourire', plateau(clips.expr_sourire || clips.expr_joie)], ['expr_joie', plateau(clips.expr_joie), sansBouche]]);
    if (clips.expr_joie) clipTenu('expr_ecoute_bon', [['expr_sourire', plateau(clips.expr_sourire || clips.expr_joie), function (tr) { return !/^sourcils\./.test(tr.name); }], ['expr_joie', plateau(clips.expr_joie), sansBouche]]);   /* 22 déc (demande utilisateur) : bonnet porté, sourcils normaux (ceux du sourire montent sous le bonnet) */
    if (clips.expr_joie) clips.ecoute_bouche = new THREE.AnimationClip('ecoute_bouche', clips.expr_joie.duration, clips.expr_joie.tracks.filter(function (tr) { var c = cleDe(tr); return /^bouche/.test(tr.name) || (c && /^bouche/.test(c[1])); }));   /* écoute : la bouche de la joie avec sa vraie montée et sa vraie descente (boucheEcoute) */
    ['haut', 'bas'].forEach(function (v) { ['gauche', 'droite'].forEach(function (h) {
      var cv = clips['regard_' + v], ch = clips['regard_' + h]; if (!cv || !ch) return;
      var id = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), tr = [];
      ch.tracks.forEach(function (th) {
        var tv = cv.tracks.filter(function (x) { return x.name === th.name; })[0]; if (!tv || !/\.quaternion$/.test(th.name)) return;
        var iv = tv.createInterpolant(), out = new Float32Array(th.times.length * 4);
        for (var k = 0; k < th.times.length; k++) { qa.fromArray(th.values, k * 4); id.set(0, 0, 0, 1).slerp(qa, 0.85); qa.copy(id); qb.fromArray(iv.evaluate(th.times[k])); id.set(0, 0, 0, 1).slerp(qb, 0.85); qa.multiply(id).toArray(out, k * 4); }
        tr.push(new THREE.QuaternionKeyframeTrack(th.name, th.times, out));
      });
      if (tr.length) { var nm = 'regard_' + v + '_' + h; clips[nm] = new THREE.AnimationClip(nm, ch.duration, tr); names.push(nm); }
    }); });
    /* « bras_haut » (fête) : les DEUX bras levés = pose du bras levé du salut (t = BRAS_T), recopiée en miroir (x, -y, -z, w) sur l'autre bras ; montée 0,15 s, tenue pendant les sauts, descente 0,3 s */
    if (clips.salut) (function () {
      var t0 = clips.salut.tracks.filter(function (x) { return /os_bras0\.quaternion$/.test(x.name); })[0], t1 = clips.salut.tracks.filter(function (x) { return /os_bras1\.quaternion$/.test(x.name); })[0]; if (!t0 || !t1) return;
      var r0 = Array.from(t0.values.slice(0, 4)), r1 = Array.from(t1.values.slice(0, 4)), q = t0.createInterpolant().evaluate(BRAS_T), up0 = [q[0], q[1], q[2], q[3]], up1 = [q[0], -q[1], -q[2], q[3]], D = SAUTS * SAUT_FIN + (SAUTS - 1) * SAUT_PAUSE, tk = [0, 0.15, D - 0.05, D + 0.25];
      clips.bras_haut = new THREE.AnimationClip('bras_haut', D + 0.25, [new THREE.QuaternionKeyframeTrack(t0.name, tk, [].concat(r0, up0, up0, r0)), new THREE.QuaternionKeyframeTrack(t1.name, tk, [].concat(r1, up1, up1, r1))]);
    })();
    T = { THREE: THREE, renderer: renderer, scene: scene, cam: cam, mixer: mixer, clips: clips, names: names, root: root, baseY: 0, lum: { key: key, fill: fill, rim: rim, k: [key.intensity, fill.intensity, rim.intensity], p: key.position.clone(), c: key.color.clone() } };
    root.traverse(function (o) { if (o.isSkinnedMesh && /^jambe[01]$/.test(o.name)) { jamB[o.name] = o.geometry.clone(); jambeForme(o.geometry); jambeDroite(o.geometry); jambeAssise(o); } });
    S = { routine: true, grain: true, grainU: grainU, actifs: [], sortants: [], acts: {}, timers: [], dead: false, raf: 0, base: null, baseKey: '', visible: true, hum: 'repos', tenir: null, saut: -1, sautN: 0, ecoute: false, musE: false, eT: 0, bT: 0 };
    on = true; loading = false; btn.classList.add('on'); btn.textContent = '3D'; document.body.classList.add('p3d-on'); window.__p3d = { SUIT: SUIT, T: T, COLB: COLB, EMM: EMM, SERRE: SERRE, GANT: GANT, SHORT: SHORT, TIS: TIS, jambeForme: jambeForme, jambeDroite: jambeDroite, JDR: JDR, JNU: JNU, TIS: TIS, DOU: DOU, BOUD: BOUD, BRASC: BRASC, HORS: HORS, CONTACT: CONTACT, LEVE: LEVE, MB: MB, TETP: TETP, CONS: CONS, POUF: POUF, FAIM: FAIM, CACHE: CACHE, PELU: PELU, CORPS: CORPS, peluche: peluche, GLTF: function () { return GLTF; }, S: S, jouer: jouer, majPeau: majPeau, fondus: fondus, finir: function () { finir(); }, GRAIN_F: GRAIN_F, ecoute: ecoute, ECOUTE: ECOUTE, ASSISE: function () { return ASSISE; }, CACHE: CACHE, FROT: FROT, frotPrep: frotPrep, NET: NET, NET: NET, BRAVO: BRAVO, CHOC: CHOC, FEUILLE: FEUILLE, SOUFFLE: SOUFFLE, LARME: LARME, LARMES: LARMES, LARD: LARD, LARB: LARB, PEAUJ: PEAUJ, procheJ: procheJ, SUCC: function () { return SUCC; }, DEBOUT: function () { return DEBOUT; }, JAMBES: function () { return JAMBES; }, MAINS: function () { return MAINS; },  DOU: function (r) { if (r) douPrep(); return DOU; }, TET: function (r) { if (r) tetPrep(accObj.tet); return TETP; } };
    tetRest = {}; TET_OS.forEach(function (n) { var b = gltf.scene.getObjectByName(n); if (b) tetRest[n] = { b: b, p: b.position.clone(), q: b.quaternion.clone() }; });   /* pose d'origine du fichier (celle des réglages de la tétine) */
    douRest = {}; DOU_OS.forEach(function (n) { var b = gltf.scene.getObjectByName(n); if (b) douRest[n] = { b: b, p: b.position.clone(), q: b.quaternion.clone() }; });
    aRest = ASSISE_OS.map(function (n) { var b = gltf.scene.getObjectByName(n); return b && { b: b, p: b.position.clone(), q: b.quaternion.clone(), n: n }; }).filter(Boolean);   /* os de la pose assise : pose d'origine du fichier */
    baseMaj(); mixer.update(0); avK =avancePaupiere(THREE, gltf.scene) || [];
    poseRefE = etatOs(root); var brasE = [], tE = performance.now(); gltf.scene.traverse(function (o) { if (o.isSkinnedMesh && /^bras[01]$/.test(o.name)) brasE.push(o); }); formeEcoute(THREE, scene, brasE, brasE); M.tEcoute = performance.now() - tE; ecoutePrep(scene); faimPrep(scene);   /* forme correctrice de la pose écoute (poids 0) */
    majTenue(); attendreHabits();
    /* Fin d'un clip traitée APRÈS mixer.update : arrêter une action (et changer le repos) pendant la mise à jour réordonne la liste des actions
       en cours → une autre action (ex. la joie, quand un regard finit pendant elle) était sautée une image : yeux rouverts 1 image (« clignement parasite »). */
    var finis = [];
    mixer.addEventListener('finished', function (e) { finis.push(e.action); });
    function finir() {
      if (!finis.length) return; var l = finis; finis = [];
      l.forEach(function (a) { var n = a._nom; a.stop(); if (S.acts[n] !== a) return; delete S.acts[n]; S.actifs = S.actifs.filter(function (x) { return x !== n; }); });   /* expression remplacée : déjà retirée */
      baseMaj();
    }
    function aLEcran() {   /* dans l'écran ET pas recouverte par une page (Events, Paramètres…) : élément le plus haut au centre de sa partie visible */
      var rc = canvas.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
      if (!(rc.width > 0 && rc.bottom > 0 && rc.right > 0 && rc.top < H && rc.left < W)) return false;
      var e = document.elementFromPoint((Math.max(rc.left, 0) + Math.min(rc.right, W)) / 2, (Math.max(rc.top, 0) + Math.min(rc.bottom, H)) / 2), p = canvas.parentNode;
      var cui = canvas.closest('#cuiPage,#cuaPage');   /* cuisine : le décor est « au-dessus » pour le doigt, pas pour l'œil */
      return !e || !p || p.contains(e) || e.contains(canvas) || !!(cui && cui.contains(e));
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { S.visible = en[0].isIntersecting; }).observe(canvas);
    var last = performance.now(), acc = 0, nfr = 0, first = true, chk = 0, ph = 0;
    window.yamP3d = { humeur: humeur, joie: joie, fete: fete, ecoute: ecoute, jouer: jouer, consoler: consoler, manger: manger, faim: faim, assise: assise, salon: salon, geste: geste, pret: pret, frotter: frotter, frotte: function () { return !!(S && !S.dead && S.mb && S.mb.k === 5); }, applaudir: applaudir, bravoPart: function () { return !S || S.dead ? null : S.mb && S.mb.k === 6 ? S.mb.t / MAINS[6].d : S.dou && S.dou.on && S.dou.s > 0 ? 1 - S.dou.s / 2.2 : null; } /* jauge du menu Tenue : 0 à 1 */, cadre: cadre, mainVue: mainVue };   /* piloté par js/app-mascotte.js (humeur de la jauge de cœurs, tapotage du cœur) */
    (function boucle(now) {
      if (S.dead) return;
      var dt = Math.min((now - last) / 1000, 0.1); last = now;
      if (!canvas.isConnected || !btn.isConnected) rattache();
      if (++chk >= 30 || S.pause) { chk = 0; S.visible = S.force || aLEcran(); var mu = musiqueOn() + '' + musiqueChargee(); if (mu !== musPrec) { musPrec = mu; majTenue(); } }   /* musique lancée / arrêtée : casque « avec la musique » */   /* toutes les ~0,5 s : vraie place à l'écran (l'observateur restait parfois bloqué sur « caché » après la connexion ou une reconstruction de l'Accueil → patate figée) */
      if (document.hidden || !S.visible || document.documentElement.hasAttribute('data-yam-journal') || document.documentElement.hasAttribute('data-yam-quetes')) {   /* cachée (autre onglet, page par-dessus, Journal) : pas de rendu, et la boucle ne se réveille que toutes les 0,4 s */
        S.pause = true; S.dodo = setTimeout(function () { S.dodo = 0; S.raf = requestAnimationFrame(boucle); }, 400); S.reveil = function () { if (S.dodo) { clearTimeout(S.dodo); S.dodo = 0; S.raf = requestAnimationFrame(boucle); } }; return;
      }
      S.pause = false; S.raf = requestAnimationFrame(boucle);
      mixer.timeScale = S.hum === 'triste' && S.saut === -1 && !S.acts.bras_haut ? 0.6 : 1;   /* triste = ralenti, SAUF pendant un saut ou la fête : le saut (S.saut) n'est pas ralenti, bras et visage à 0,6 le rendaient saccadé */
      priseRepos(); if (S.eT || S.fT || S.vT || S.yT) ecouteRepos();
      if (S.aT || S.assis || S.dG) assiseRepos();
      if (S.l1) { main1Repos(); S.l1 = false; }
      S.libre = true; mangeMaj(dt); S.neuf = false; mixer.update(dt); finir(); fondus(); tenir(); if (S.neuf) { S.neuf = false; mixer.update(0); } /* repos relancé à la fin d'une mimique : calculé TOUT DE SUITE, sinon les bras reprenaient une image la pose brute du fichier (« la main sursaute » à chaque clignement) */ regardTenu(dt); S.libre = false; assiseMaj(dt); ecouteMaj(dt); faimMaj(dt); jeuxPose(); frotMaj(); coucou1Maj(); tetMaj(dt); douMaj(dt); prisesMaj(); membresMaj(); allongeMaj(); tetFin(); colMaj(); majPeau();
      ph += dt * mixer.timeScale;   /* respiration légère, ralentie avec le reste quand elle est triste */
      var js = 1, jy = 0;
      if (S.saut >= 0) { var sp = sautPose(S.saut); js = sp.sy; jy = sp.y * sz.y; S.saut += dt; if (S.saut > SAUT_FIN) { if (S.sautN > 0) { S.sautN--; S.saut = -SAUT_PAUSE; } else S.saut = -1; } }
      else if (S.saut > -1) S.saut = Math.min(0, S.saut + dt);   /* pause au sol entre deux sauts de la fête */
      var bal = 0; if (S.eT) {   /* écoute : balancement un côté par temps, écrasement sur le temps et petit rebond entre deux ; pivot sous les pieds */
        S.bT += dt; var eb = S.eT * S.eT * (3 - 2 * S.eT), bp = S.bT * ECOUTE.bpm / 60, bk = Math.floor(bp), bf = bp - bk, sd = bk % 2 ? -1 : 1, bt = Math.min(1, bf / ECOUTE.acc);
        bal = sd * (2 * bt * bt * (3 - 2 * bt) - 1) * ECOUTE.bal * eb;   /* bascule douce (accélère puis ralentit, sans à-coup) sur acc du temps, puis courte pause */
        var pa = Math.min(1, bf / 0.2), pu = bf < 0.2 ? pa * pa * (3 - 2 * pa) : Math.exp(-(bf - 0.2) * 6), bo = Math.sin(Math.PI * bf); js *= 1 - (pu - 0.4 * bo * bo) * ECOUTE.ecr * eb;
        piedsTape(sd, bf, eb); if (S.tet && S.tet.on && S.tet.sol) tetBouche(S.tet, true);   /* la danse du bras vient d'être ajoutée : la tétine est recalée sur la bouche (sinon elle suivait la main) */
      } else S.bT = 0;
      if (SAL) { js *= SAL.sq || 1; if (marche()) bal -= MARCHE.dandine * Math.cos(SAL.pas) * marche(); }   /* salon : écrasement du saut, dandinement de la marche */
      var jx = 1 / Math.sqrt(js);   /* volume gardé : écrasée = plus large, étirée = plus fine ; pieds fixes (box.min.y) */
      root.scale.set(jx, js, jx); root.position.y = jy + box.min.y * (1 - js);
      if (omA) { omA.visible = !!S.aT && !SAL; /* au salon : l'ombre est dans l'axe du canapé (js/app-salon.js, assiseOmbre) */ omA.material.opacity = OMBRE_A.value; }
      cacheMaj(); if (S.aT || piedM.length) piedsMaj();
      consMaj(); if (S.dH) root.position.y += S.dH;   /* debout, sur la pointe des pieds */
      if (S.aT) root.position.y -= ASSISE.baisse * S.aT * S.aT * (3 - 2 * S.aT);   /* assise : le corps descend jusqu'au sol */
      root.rotation.z = bal; root.position.x = box.min.y * Math.sin(bal); root.position.y += box.min.y * (1 - Math.cos(bal));
      SOUF.x = souffle(ph); SOUF.z = souffle(ph + SOUFFLE.p - SOUFFLE.ret); SOUF.y = root.position.y;
      feuilleMaj(dt, root.position.y); larmesMaj(dt);
      renderer.shadowMap.autoUpdate = !omb.shadow.map || !!(accObj.hau && accObj.hau.visible);   /* 25 déc : l'ombre du col ne sert qu'au haut ; sans lui, la carte d'ombre n'est plus redessinée à chaque image */
      renderer.render(scene, cam); S.dessins = (S.dessins || 0) + 1;
      if (first) { first = false; M.tFirst = performance.now() - t0; }
      var ms = dt * 1000; if (ms > M.worst || nfr === 0) M.worst = ms;
      acc += dt; nfr++; if (acc >= 1) { M.fps = nfr / acc; acc = 0; nfr = 0; M.worst = ms; if (panelOpen) majStats(); }
    })(performance.now());
    planning();
  }
  /* 12 déc : la page Maison emprunte LA MÊME patate (un seul canvas WebGL, même tenue) : elle la pose dans sa scène, puis la rend à l'Accueil */
  window.yamP3dPrete = function () { return !!(canvas && T); };
  window.yamP3dPlacer = function (el) { if (!canvas || !T || !el) return false; el.appendChild(canvas); S.visible = true; return true; };
  /* Salon (js/app-salon.js) : la pièce est tournée, la patate aussi. o = { cap, penche : angles ; jeux : casque et console ; net : 1 ou 2 (gros plan) ; mains(ax, ay, bx, by) : place des deux mains dans l'image, de 0 à 1 ; mar, pas, sq : marche, phase des pas, écrasement, bouge : elle se déplace, changés à chaque image par le salon ; signe(d) : elle nous regarde d secondes } ; null = retour normal.
     La rotation n'existe que le temps du dessin : tous les calculs des gestes gardent la vue de face. */
  var SAL = null, salNet = 0;
  /* 24 déc (demande utilisateur) : lumière fixe venue de la gauche = dos presque blanc quand elle se tourne à droite. Les lumières changent un peu avec le cap pour garder les tons de la vue de face (réglé par mesure de la peau ET du haut).
     cap : [force principale, angle ajouté, remplissage, arrière, vert, bleu de la principale] ; de face = réglage d'origine exact. */
  var LUMC = [[-3.1416, 2.6, 0.5, 1.2, 1.2, 0.97, 1], [-2.1, 2.7, 0.35, 1.2, 1.2, 1, 1.02], [-1.57, 2.7, 0.35, 1.2, 1.2, 1, 1.02], [-0.42, 2.95, 0.05, 0.9, 1.5, 1, 1], [0, 3, 0, 0.8, 1.6, 1, 1],
    [0.9, 2.75, 0.15, 0.95, 1.4, 0.98, 0.99], [1.57, 2.5, 0.25, 1, 1.4, 0.97, 0.98], [2.3, 2.5, 0.25, 1, 1.5, 0.97, 0.98], [3.1416, 2.6, 0.5, 1.2, 1.2, 0.97, 1]];
  function lumiere(cap) {   /* null = réglage d'origine */
    var L = T.lum, v = [L.k[0], 0, L.k[1], L.k[2], 1, 1], i = 1, C, Z;
    if (cap !== null) { cap = Math.atan2(Math.sin(cap), Math.cos(cap)); while (i < LUMC.length - 1 && LUMC[i][0] < cap) i++; var a = LUMC[i - 1], b = LUMC[i], u = Math.max(0, Math.min(1, (cap - a[0]) / (b[0] - a[0]))); u = u * u * (3 - 2 * u); v = v.map(function (x, k) { return a[k + 1] + (b[k + 1] - a[k + 1]) * u; }); }
    C = Math.cos(v[1]); Z = Math.sin(v[1]); L.key.intensity = v[0]; L.fill.intensity = v[2]; L.rim.intensity = v[3]; L.key.color.setRGB(L.c.r, L.c.g * v[4], L.c.b * v[5]);
    L.key.position.set(L.p.x * C + L.p.z * Z, L.p.y, L.p.z * C - L.p.x * Z); L.key.updateMatrixWorld();
  }
  function cadre(u, v, z) {   /* menu Tenue (js/app-tenue.js) : gros plan net par la vraie caméra ; u, v = coin en haut à gauche (0 à 1), z = agrandissement ; null = image entière */
    if (!T) return; if (u === null) T.cam.clearViewOffset(); else T.cam.setViewOffset(220, 240, u * 220, v * 240, 220 / z, 240 / z);
  }
  function mainVue(i, cap) {   /* place d'une main dans l'image entière [u, v, avant de la patate si > 0], elle tournée de cap */
    var b = T && T.root.getObjectByName('os_main' + i); if (!b) return null;
    var TH = T.THREE, q = new TH.Vector3().setFromMatrixPosition(b.matrixWorld), m = T.cam, x = T.root.position.x, dx = q.x - x, z = q.z, c = Math.cos(cap), d = Math.sin(cap), h = m.near * Math.tan(m.fov * Math.PI / 360);
    q.x = x + dx * c + z * d; q.z = z * c - dx * d; var av = q.z; q.applyMatrix4(m.matrixWorldInverse).applyMatrix4(new TH.Matrix4().makePerspective(-h * m.aspect, h * m.aspect, h, -h, m.near, m.far)); return [(q.x + 1) / 2, (1 - q.y) / 2, av];
  }
  function salon(o) {
    if (!T || !S || S.dead) return; var av = !!(SAL && SAL.jeux), MI = new T.THREE.Matrix4(), R = T.root, r = T.renderer, n; SAL = o || null;
    if (!salNet) salNet = r.getPixelRatio(); n = salNet * (o && o.net || 1); if (r.getPixelRatio() !== n) r.setPixelRatio(n);
    T.scene.onBeforeRender = !o ? function () {} : function () { lumiere(o.cap); (FACE.value = FACE.value || new T.THREE.Matrix4()).copy(R.matrixWorld); R.userData.px = R.position.x; R.rotation.y = o.cap; R.rotation.x = o.penche; R.position.z = -R.position.x * Math.sin(o.cap); R.position.x *= Math.cos(o.cap); if (o.roule) { R.rotation.order = 'ZXY'; R.rotation.z = o.roule; R.position.x -= 0.437 * Math.sin(o.roule); } R.updateMatrixWorld(true); FACE.value.multiply(MI.copy(R.matrixWorld).invert()); };
    if (!o) lumiere(null);
    T.scene.onAfterRender = !o ? function () {} : function () {
      if (o.mains) { var m = ['os_main0', 'os_main1'].map(function (x) { var b = R.getObjectByName(x); return b && new T.THREE.Vector3().setFromMatrixPosition(b.matrixWorld).project(T.cam); }); if (m[0] && m[1]) o.mains((m[0].x + 1) / 2, (1 - m[0].y) / 2, (m[1].x + 1) / 2, (1 - m[1].y) / 2); }
      R.rotation.y = R.rotation.x = R.rotation.z = R.position.z = 0; R.rotation.order = 'XYZ'; R.position.x = R.userData.px || 0; R.updateMatrixWorld(true); FACE.value.identity();
    };
    var j = !!(o && o.jeux); if (j === av) return; majTenue();
    if (j) { S.jb = { k: 0, t: 0, n: JAMBES.prem, der: 0 }; var t0 = performance.now(); S.mb = { k: 4, n: 999, g: 999, v: 999, r: 9, c: 2, d: false, fixe: 1, get t() { return Math.min(1.1, (performance.now() - t0) / 1000); }, set t(v) {} }; }   /* mains sur le ventre, tenues : la console se place entre les deux */
    else if (S.mb && S.mb.fixe) S.mb = { k: 4, t: 3.05, n: MAINS.prem, g: MAINS.grandPrem, v: 0, r: 9, c: 2, d: false };   /* fin du geste : les mains redescendent */
  }
  /* Salon, 24 déc (demande utilisateur) : gestes et marche accordés. pret() : aucun grand geste en cours, elle peut partir ; pret(true) : on veut qu'elle parte, le geste finit en accéléré. */
  function pret(presse) {
    if (!S || S.dead) return true; var L = ['salut', 'calin', 'bras_haut'].filter(function (n) { return S.acts[n]; });
    if (presse) { S.c1 = false; BRAVO.veut = 0; L.forEach(function (n) { S.acts[n].timeScale = 3; }); return !L.length && S.saut < 0; }
    return !L.length && S.saut === -1 && !S.c1 && !BRAVO.veut && !(S.mb && S.mb.k && !S.mb.fixe);
  }
  function geste(n) {   /* demandé par le salon (balades) : vrai si le geste part ; jamais triste, affamée ou occupée */
    if (!S || S.dead || !T || (S.hum !== 'repos' && S.hum !== 'content') || S.faim || S.mange || enEcoute() || bouge() || !pret()) return false;
    if (n === 'salut') { if (S.att) return false; saluer(); } else if (n === 'joie') joie(); else if (n === 'bravo') applaudir();
    else { if (!T.clips[n] || (S.tet && S.tet.t > 0) || S.actifs.some(function (x) { return /^expr_/.test(x); })) return false; jouer(n); }
    return true;
  }
  function saluer() { if (S.dou && S.dou.on && (S.c1n = !S.c1n)) S.c1 = true; else jouer('salut'); }   /* doudou : une fois l'autre main, une fois le doudou */
  /* corps tourné par rapport à nous : les yeux reviennent vers nous et y restent d secondes ; assise, le corps se tourne un peu aussi (SAL.signe), mais seulement pour un coucou (corps) : à chaque regard, c'était trop */
  function regardNous(d, corps) {
    if (!SAL || SAL.jeux || SAL.bouge || Math.abs(SAL.cap) > 1.3 || (!S.assis && Math.abs(SAL.cap) < 0.15)) return false;
    if (corps && S.assis && SAL.signe) SAL.signe(d);   /* avant les yeux : un regard déjà en cours ne doit pas empêcher le corps de se tourner */
    var n = SAL.cap < 0 ? 'regard_droite' : 'regard_gauche'; if (S.rn || T.names.some(function (x) { return /^regard_/.test(x) && x !== n && S.acts[x]; })) { if (S.rn) S.rn.d = Math.max(S.rn.d, d); return !!S.rn; }
    jouer(n); S.rn = { n: n, d: d }; return true;
  }
  function regardTenu(dt) {
    var r = S.rn, a = r && S.acts[r.n]; if (!r) return; if (!a) { S.rn = null; return; } if (bouge() || !SAL) r.d = 0;
    if (a.time < a.getClip().duration * 0.45) return; r.d -= dt; a.paused = r.d > 0; if (r.d <= 0) S.rn = null;   /* yeux arrivés : clip arrêté là, puis il reprend et les ramène */
  }
  window.yamP3dRendre = function () { var h = document.getElementById('homeMascot'); if (canvas && h && canvas.parentNode !== h.parentNode) h.parentNode.appendChild(canvas); };
  function rattache() {   /* l'Accueil peut être reconstruit (retour des Paramètres) : on remet bouton et canvas près de la mascotte */
    var h = document.getElementById('homeMascot'); if (!h) return; host = h;
    if (!btn.isConnected) h.parentNode.appendChild(btn);
    if (!canvas.isConnected) h.parentNode.appendChild(canvas);
  }
  /* 16 déc : pose « écoute » (musique, mains sur le casque, v21 validée) : os_bras/avant/main du côté 0 (côté 1 = miroir x, -y, -z, w),
     pouce rabattu (identité), attache du bras descendue de 4 cm (Y monde). Corrections de forme validées, figées en forme « ecoute »
     (position + normale) sur bras0/bras1 et les moufles, calculées UNE fois dans la pose puis reconverties en espace de liaison ; poids 0 au repos.
     dos : dos de la main bombé (gaussienne le long de -normale de paume, peau + moufle) ; pic : poignet, poids d'os diffusés autour du
     centre (relatif à os_main, x vers l'intérieur), normales prises dans la pose (sinon tache claire du liseré de peau), peau seulement. */
  var ECOUTE = { b: [0.1185, -0.2131, 0.6160, 0.7491], a: [0.0336, 0.3467, -0.4762, 0.8074], m: [0.0735, 0, -0.3236, 0.9433], al: 1.2, dg: 0.4, dy: -0.04,
    dos: { A: 0.009, u0: -0.022, su: 0.025, s0: 0.01, ss: 0.03, h0: 0, h1: 0.02 }, pic: { rel: [0.045, -0.020, 0.004], r0: 0.016, r1: 0.035, it: 40, nl: 4 }, mont: 0.6, desc: 0.5, visage: 'expr_ecoute_arc', bpm: 100, bal: 0.08, acc: 0.9, ecr: 0.04, pied: 0.45, piedC: 0, mPrem: 6, mMin: 9, mVar: 6, mTemps: 4, mDesc: 0.35, mMont: 0.33, mBat: -1.1, mAx: [1, 0, 0], hQ: [0.249, -0.610, 0.196, 0.726], hBal: 0.25, hExt: 0.3, bPrem: 4, bMin: 8, bVar: 6, bDuree: 2.4 }, poseRefE = null, eRest = [], eMs = [], pRest = [], brasH = [];
  /* 22 déc (demande utilisateur) : assise pieds nus, le pied LUI-MÊME a une forme de pied (trait vert de l'utilisateur : tout rond, une petite encoche sur le contour du haut seulement, qui dessine un gros orteil rond, côté intérieur) : copie du maillage
     de la jambe, affinée au pied seulement (arêtes coupées en deux, sans trou), puis déplacée. Debout ou chaussée : pied d'origine (jambe redressée : jambeDroite). */
  var PIED = { u: 0.20, fond: 0.146, pied: 0.155, orteil: 0.158, mil: 0.57, cote: 0.112, rond: 2.0, h0: 0.010, h1: 0.034, avant: 24, apres: 4, fente: 0.35, cou: [-0.45, -0.415] }, piedM = [];
  function piedForme(TH, g0, c) {
    var N = ['position', 'normal', 'color', 'skinIndex', 'skinWeight'].filter(function (n) { return g0.attributes[n]; }), V = {}, nb = g0.attributes.position.count, T0 = Array.prototype.slice.call(g0.index.array), i, k;
    N.forEach(function (n) { var a = g0.attributes[n], z = a.itemSize, L = []; for (i = 0; i < nb; i++) for (k = 0; k < z; k++) L.push(a.getComponent(i, k)); V[n] = { z: z, L: L }; });
    function milieu(a, b) {   /* os : ceux des deux bouts, les 4 plus forts */
      N.forEach(function (n) { var o = V[n]; if (/^skin/.test(n)) return; for (var q = 0; q < o.z; q++) o.L.push((o.L[a * o.z + q] + o.L[b * o.z + q]) / 2); });
      var w = {}; [a, b].forEach(function (v) { for (var q = 0; q < 4; q++) { var x = V.skinIndex.L[v * 4 + q]; w[x] = (w[x] || 0) + V.skinWeight.L[v * 4 + q] / 2; } });
      var l = Object.keys(w).map(function (x) { return [+x, w[x]]; }).sort(function (x, y) { return y[1] - x[1]; }).slice(0, 4), t = l.reduce(function (x, y) { return x + y[1]; }, 0) || 1;
      for (var q = 0; q < 4; q++) { V.skinIndex.L.push(l[q] ? l[q][0] : 0); V.skinWeight.L.push(l[q] ? l[q][1] / t : 0); }
      return nb++;
    }
    var cx = c ? 0.0855 : -0.0745, sg = c ? -1 : 1, F = PIED;   /* sg : vers l'intérieur */
    function couper(zMin, du) {
      var M = {}, R = [], P = V.position.L;
      function m(a, b) { var y = (P[a * 3 + 1] + P[b * 3 + 1]) / 2, z = (P[a * 3 + 2] + P[b * 3 + 2]) / 2; if (y > -0.405 || z < zMin || (du && Math.abs(((P[a * 3] + P[b * 3]) / 2 - cx) * sg / 0.0605 - F.u) > du)) return -1; var q = a < b ? a + '_' + b : b + '_' + a; return M[q] === undefined ? (M[q] = milieu(a, b)) : M[q]; }
      for (var t = 0; t < T0.length; t += 3) {
        var a = T0[t], b = T0[t + 1], d = T0[t + 2], x = m(a, b), y = m(b, d), z = m(d, a), n = (x >= 0) + (y >= 0) + (z >= 0);
        if (!n) R.push(a, b, d);
        else if (n === 3) R.push(a, x, z, x, b, y, z, y, d, x, y, z);
        else { while (!(n === 1 ? x >= 0 : z < 0)) { var e = a; a = b; b = d; d = e; e = x; x = y; y = z; z = e; } if (n === 1) R.push(a, x, d, x, b, d); else R.push(x, b, y, a, x, y, a, y, d); }
      }
      T0 = R;
    }
    couper(0); couper(0.05);
    var P = V.position.L, O, W, id, VO, PF;
    /* avant du pied lissé (sommets confondus soudés) : maillage grossier arrondi AVANT la forme, puis adouci */
    function souder() {
    O = P.slice(); W = {}; id = []; VO = []; PF = [];
    for (i = 0; i < nb; i++) { var qw = Math.round(O[i * 3] * 2e4) + '_' + Math.round(O[i * 3 + 1] * 2e4) + '_' + Math.round(O[i * 3 + 2] * 2e4); if (W[qw] === undefined) { W[qw] = VO.length; VO.push({}); PF.push(0.6 * (1 - lisseE(-0.425, -0.405, O[i * 3 + 1])) * lisseE(0.04, 0.12, O[i * 3 + 2])); } id.push(W[qw]); }
    for (i = 0; i < T0.length; i += 3) for (k = 0; k < 3; k++) { var e0 = id[T0[i + k]], e1 = id[T0[i + (k + 1) % 3]]; if (e0 !== e1) { VO[e0][e1] = 1; VO[e1][e0] = 1; } }
    VO = VO.map(function (o) { return Object.keys(o).map(Number); });
    }
    function lisser(tours) {
      var n = VO.length, A0 = new Float64Array(n * 3), B0, a, d, l, w, m; for (a = 0; a < nb; a++) for (d = 0; d < 3; d++) A0[id[a] * 3 + d] = P[a * 3 + d];
      while (tours--) { B0 = A0.slice(); for (a = 0; a < n; a++) { w = PF[a]; l = VO[a]; if (w <= 0 || !l.length) continue; for (d = 0; d < 3; d++) { m = 0; for (var e = 0; e < l.length; e++) m += A0[l[e] * 3 + d]; B0[a * 3 + d] += (m / l.length - A0[a * 3 + d]) * w; } } A0 = B0; }
      for (a = 0; a < nb; a++) for (d = 0; d < 3; d++) P[a * 3 + d] += (A0[id[a] * 3 + d] - P[a * 3 + d]) * (d ? 1 : 1 - lisseE(F.cou[0], F.cou[1], O[a * 3 + 1]));   /* largeur : rétrécie peu à peu sous la cheville, sinon une marche (picot) */
    }
    souder(); lisser(F.avant); couper(0.085, 0.8); souder();
    for (i = 0; i < nb; i++) {
      var x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], f = 1 - lisseE(-0.425, -0.402, y); if (f <= 0) continue;
      var u = Math.max(-1, Math.min(1, (x - cx) * sg / 0.0605)), s0 = 0.045, zf = 0.066 + 0.0945 * Math.sqrt(Math.max(0.04, 1 - u * u)), zt;
      function arc(v) { v = Math.max(0, Math.min(1, v)); return Math.pow(1 - Math.pow(v, F.rond), 1 / F.rond); }
      /* contour du trait vert : le pied redescend en rond vers l'encoche, le gros orteil repart en rond ; l'encoche n'existe qu'en haut (h0 -> h1), la plante reste unie */
      zf = Math.max(zf, 0.06); var zp = zf - (0.1605 - F.pied) * lisseE(-1, -0.3, u), za = u < 0 ? zp : F.fond + (F.pied - F.fond) * arc(u / F.u), zb = u < F.mil ? F.fond + (F.orteil - F.fond) * arc((F.mil - u) / (F.mil - F.u)) : F.cote + (F.orteil - F.cote) * arc((u - F.mil) / (1.04 - F.mil));
      var plein = u < 0 ? zp : u < F.mil ? F.pied + (F.orteil - F.pied) * lisseE(0, F.mil, u) : zb;
      zt = plein + ((u < F.u ? za : zb) - plein) * F.fente * lisseE(F.h0, F.h1, y + 0.47094);
      var nz = z > s0 ? s0 + (z - s0) * (1 + ((zt - s0) / (zf - s0) - 1) * lisseE(s0, 0.1, z)) : z;
      P[i * 3 + 2] += (nz - z) * f;
    }
    lisser(F.apres);
    var K = {}, cle = []; for (i = 0; i < nb; i++) { var q = Math.round(P[i * 3] * 2e4) + '_' + Math.round(P[i * 3 + 1] * 2e4) + '_' + Math.round(P[i * 3 + 2] * 2e4); cle.push(q); K[q] = K[q] || new TH.Vector3(); }
    var A = new TH.Vector3(), B = new TH.Vector3(), D = new TH.Vector3();
    for (i = 0; i < T0.length; i += 3) { A.fromArray(P, T0[i] * 3); B.fromArray(P, T0[i + 1] * 3).sub(A); D.fromArray(P, T0[i + 2] * 3).sub(A); B.cross(D); for (k = 0; k < 3; k++) K[cle[T0[i + k]]].add(B); }
    for (i = 0; i < nb; i++) { var fy = 1 - lisseE(-0.425, -0.402, O[i * 3 + 1]); if (fy <= 0) continue; A.copy(K[cle[i]]).normalize(); B.fromArray(V.normal.L, i * 3).lerp(A, fy).normalize().toArray(V.normal.L, i * 3); }
    var g = new TH.BufferGeometry(); N.forEach(function (n) { g.setAttribute(n, n === 'skinIndex' ? new TH.Uint16BufferAttribute(V[n].L, 4) : new TH.Float32BufferAttribute(V[n].L, V[n].z)); }); g.setIndex(T0); return g;
  }
  /* haut du crâne peint en jaune pâle dans le modèle (dégradé vers la tige) : ramené à l'orange du reste de la peau ; la tige et la feuille (vertes) ne changent pas */
  function crane(TH, o) {
    var g = o.geometry, P = g.attributes.position, C = g.attributes.color, v = new TH.Vector3(), i, r, e, k; if (!C || C.userDataCrane) return; C.userDataCrane = true; o.updateWorldMatrix(true, false);
    for (i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); e = lisseE(CRANE.y[0], CRANE.y[1], v.y); if (!e) continue; r = C.getX(i); if (r < 0.75) continue; k = C.getY(i) / r; e *= 1 - lisseE(0.56, 0.7, k); r = r + (Math.min(r, CRANE.r) - r) * e; C.setXYZ(i, r, r * (k + (Math.min(k, CRANE.v) - k) * e), r * (C.getZ(i) / C.getX(i) + (Math.min(C.getZ(i) / C.getX(i), CRANE.b) - C.getZ(i) / C.getX(i)) * e)); }
    C.needsUpdate = true;
  }
  /* 26 déc (demande utilisateur) : la tige poussait 14 mm à droite du milieu de la tête (x 0,005), et tous les couvre-chefs étaient faits autour d'elle. Même glissement pour le corps ET les chapeaux : ils restent ajustés.
     Le haut du crâne, presque plat, glisse sur lui-même (plein à la tige, nul à 7 cm : visages et oreilles des casquettes ne bougent pas) ; tout ce qui dépasse suit ; la feuille un peu moins (g), pour être elle aussi au milieu. Nouveau couvre-chef : fait sur le modèle d'origine, il passe ici tout seul. */
  var TIGE = { x: 0.0194, z: 0.1132, d: 0.0142, g: 0.0095 };
  function centreTete(g, corps, bloc) {   /* bloc : pompon, déplacé entier */
    var P = g.attributes.position, i, x, y, z, w, r; if (!P || g.userData.centre) return; g.userData.centre = true;
    for (i = 0; i < P.count; i++) { y = P.getY(i); if (y < 0.24 && !bloc) continue; x = P.getX(i); z = P.getZ(i);
      r = Math.hypot(x - TIGE.x, z - TIGE.z); w = 1 - lisseE(0.015, 0.07, r); w = (w + (1 - w) * lisseE(0.318, 0.36, y) * (corps ? 1 : 1 - lisseE(0.075, 0.09, r))) *   /* chapeaux : pompon oui, oreilles non */
        lisseE(0.24, 0.29, y);
      if (bloc) w = 1;
      if (w) P.setX(i, x - w * (corps ? TIGE.d + (TIGE.g - TIGE.d) * lisseE(0.345, 0.39, y) : TIGE.d)); }
    P.needsUpdate = true;
  }
  var CRANE = { y: [0.12, 0.27], r: 0.92, v: 0.385, b: 0.14 };
  function lisseE(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  var EPAD = { d: [0.151, -0.861, 0.485], a: 0.906, b: 0.985, x: [0.17, 0.23], av: [-0.07, -0.542, 0.837], pli: [0.84, 0.95] };   /* direction épaule -> coude au repos assis : fondu du repos plein à moins de 10°, nul au-delà de 25° ; bosse rentrée tant que le bras ne s'écarte pas (x) : repos et mains sur le ventre */
  /* 22 déc (demandes utilisateur) : peau cachée DANS l'habit. Manche : bras plié, le haut du bras ressortait en pointe devant la manche (coupé juste au-dessus de l'ourlet, ligne y + pente * x de la pose du fichier) ; chaussure : le gros orteil la traversait (pied coupé sous le revers). */
  /* GANTS (24 déc) : la manchette suit la main d'un bloc, la peau du bras plie et s'étire dessous et ressortait. Passé le bord de la manchette, la peau est amincie, affichée derrière, puis coupée : valable pour tous les gestes, sans toucher aux poses.
     v : bord de la manchette (distance au coude le long de l'avant-bras, lue dans le fichier du gant), longueur du passage, épaisseur retirée, profondeur où la peau s'arrête */
  var GANT = { brv: { value: [0.006, 0.0314] } /* applaudir : manchette élargie (l'avant-bras allongé y est plus gros), reculée au poignet, à mesure que le bras s'allonge */, grD: 0.18 /* doudou : manchette élargie */, W: [], b: { value: [0.045, 0.085] }, pli: { value: [0, 0] }, plie: 1, plV: 1, plY: 0.4, gros: { value: [0, 0] }, grB: 0.12, grY: 0, grT: 0, grV: 0.12 /* manchette élargie vers son bord, là où le bras plié est plus gros qu'elle : applaudir (grB), yeux (grY), tétine (grT), mains sur le ventre et console (grV) */, plB: 0.2 /* part de pli : applaudir */, av: { value: 0.022 }, dev: [], avN: { value: 0.03 }, yN: { value: -0.19 }, devN: [], floc: null, cp: { value: [0, 0] } /* Noël : manchette du gant montrée seulement assise, bras au repos (la peau se voyait entre la moufle et la fourrure) ; ailleurs la fourrure suffit et la manchette la traversait */, A: [{ value: null }, { value: null }], D: [{ value: null }, { value: null }] };
  function gantPrep() { if (!GANT.A[0].value) [0, 1].forEach(function (c) { var X = axeOs(T.root.getObjectByName('bras' + c), 'os_avant' + c, 'os_main' + c); GANT.A[c].value = X.A; GANT.D[c].value = X.d; var sk = T.root.getObjectByName('bras' + c).skeleton; GANT.W[c] = new T.THREE.Vector3().setFromMatrixPosition(sk.boneInverses[sk.bones.findIndex(function (b) { return b.name === 'os_main' + c; })].clone().invert()); }); }
  /* JAMBE ASSISE COMMUNE (24 déc) : UNE seule jambe, la même nue ou habillée ; c'est la tenue qui s'adapte (demande utilisateur). Peau, short et bas de Noël passent par la même pliure (jambeForme, lignes JNU) : un tissu posé autour de la jambe debout reste autour assise. Debout, rien ne change ici.
     att : debout, hauteur où le tissu quitte la jambe pour le bassin (bas, marge sous le haut du tube) ; Mj, Mc : tibia et cuisse, pose assise (colonnes x, y, z, position) ; w : hauteurs (y) où l'on passe du tibia à la cuisse ; pN : passage de la cheville (attaches d'origine) à la forme (y) ; li : lissages de la peau, début et fin du passage (y) */
  var SHORT = { k: { value: 0 }, avC: { value: 0.020 }, ren: { value: 0 }, lev: { value: 0 }, levH: 0.024, omb: { value: 1 }, f: 1, pN: [-0.425, -0.385], bas: -0.3585, att: [-0.355, 0.012], li: [14, -0.45, -0.42, 1], w: [-0.347, -0.287],
    Mj: [[0.9968, -0.0673, 0.0432, 0.0797, 0.8749, -0.4777, -0.0056, 0.4796, 0.8775, -0.0474, -0.017, 0.0267], [0.9968, 0.0673, -0.0432, -0.0797, 0.8749, -0.4777, 0.0056, 0.4796, 0.8775, 0.0475, -0.0178, 0.0272]],
    Mc: [[0.9968, 0, 0.0799, 0.0797, 0.0707, -0.9943, -0.0056, 0.9975, 0.0705, -0.0474, -0.3258, -0.1361], [0.9968, 0, -0.0799, -0.0797, 0.0707, -0.9943, 0.0056, 0.9975, 0.0705, 0.0475, -0.3258, -0.1352]] };
  /* jambe DEBOUT (24 déc, demande utilisateur : la même que assise) : le bourrelet sous le corps est retiré. De la cheville (y0) au corps (y1), la largeur va tout droit, puis lissage et normales refaites. l : demi-largeurs [x, z] en haut ; li : lissages */
  var jamB = {}, JDR = { y0: -0.405, y1: -0.3, l: [0.066, 0.07], li: 16 };
  function jambeDroite(g) {
    var TH = T.THREE, P = g.attributes.position, N = g.attributes.normal, n = P.count, B = {}, i, w = [], cle = {}, Q = [], M = [];
    for (i = 0; i < n; i++) { var y = P.getY(i), k = Math.round(y * 100), b = B[k] || (B[k] = [9, -9, 9, -9]); b[0] = Math.min(b[0], P.getX(i)); b[1] = Math.max(b[1], P.getX(i)); b[2] = Math.min(b[2], P.getZ(i)); b[3] = Math.max(b[3], P.getZ(i)); var q = P.getX(i).toFixed(5) + ',' + y.toFixed(5) + ',' + P.getZ(i).toFixed(5); w[i] = cle[q] === undefined ? (cle[q] = i) : cle[q]; }
    var at = function (y) { var f = y * 100, a = Math.floor(f), u = f - a, p = B[a] || B[a + 1], q = B[a + 1] || B[a]; return p.map(function (x, j) { return x + (q[j] - x) * u; }); }, b0 = at(JDR.y0), h0 = [(b0[1] - b0[0]) / 2, (b0[3] - b0[2]) / 2], c0 = [(b0[0] + b0[1]) / 2, (b0[2] + b0[3]) / 2];
    for (i = 0; i < n; i++) { var Y = P.getY(i); if (Y < JDR.y0 - 0.03) continue; Q[i] = new TH.Vector3().fromBufferAttribute(P, i); M[i] = new TH.Vector3().fromBufferAttribute(N, i); if (Y <= JDR.y0) continue;
      var e = at(Y), u = Math.min(1, (Y - JDR.y0) / (JDR.y1 - JDR.y0)), cx = (e[0] + e[1]) / 2, cz = (e[2] + e[3]) / 2, hx = (e[1] - e[0]) / 2, hz = (e[3] - e[2]) / 2, tx = h0[0] + (JDR.l[0] - h0[0]) * u, tz = h0[1] + (JDR.l[1] - h0[1]) * u;
      Q[i].x = c0[0] + (cx - c0[0]) * u + (Q[i].x - cx) * tx / hx; Q[i].z = c0[1] + (cz - c0[1]) * u + (Q[i].z - cz) * Math.min(1, tz / hz); }
    jambeLisse(TH, g.index.array, w, Q, M, P, [JDR.li, JDR.y0 - 0.015, JDR.y0 + 0.02]);
    Q.forEach(function (q, j) { P.setXYZ(j, q.x, q.y, q.z); N.setXYZ(j, M[j].x, M[j].y, M[j].z); }); P.needsUpdate = N.needsUpdate = true;
  }
  /* jambe assise : lignes de profil [y, z] (repère du monde), après le départ à la cheville (y), jusque dans le corps. ar : arrière, du talon, droit le long du mollet, puis plié sous la cuisse vers la fesse (trait bleu de l'utilisateur) ; av : avant, tibia droit, genou rond, dessus de la cuisse. Ni jambe tendue, ni bosse devant avec l'arrière droit (refusés) ; H : demi-épaisseur à la cheville ; h : fin des lignes (au-dessus, le bout arrondi de la jambe est rabattu dans le corps) ; x : écart de la hanche au milieu, e : plus grand = la cuisse ne rentre vers elle qu'au bout ; l : largeur en haut */
  var JNU = { y: -0.4, h: -0.285, H: 0.064, ar: [[-0.2979, 0.1988], [-0.3011, 0.1519], [-0.2950, 0.0850]], av: [[-0.3540, 0.3197], [-0.0751, 0.2659], [-0.1957, 0.0726]], x: 0.105, e: 1.3, f: [0.070, 2.1, 0.004], l: 1, c: [], p: 0.0526, t: [0.5343, -0.4143, 0.0256], r: function (y) { return 0.054 + 0.013 * lisseE(-0.4, -0.31, y); } };
  var TIS = { m: 0.008, p: 0.04, o: 0.026, b: 0, d: 0.014, a: 0.42, e: 0, r: 0, s: 0, h: 0.003, q: null, j: [] };   /* tissu autour de la jambe : marge, hauteur où l'on passe de la largeur du revers à celle de la jambe, o : revers large (coupe droite) ramené à cette distance de la jambe, mesures de la jambe */
  function jambeForme(g, I, tube, bord) {   /* g : maillage ; I : triangles du tissu (seul le tube relié au bas est pris) ; tube : mesures rendues par le tube, pour l'ourlet posé dessus (tout est pris) ; sans I : la peau */
    var TH = T.THREE, V = TH.Vector3, P = g.attributes.position, N = g.attributes.normal, n = P.count, cle = {}, w = [], pere = [], i, c, X = 0.0055, bas = 9, moy = 0, K = JNU;
    var rac = function (x) { while (pere[x] !== x) x = pere[x] = pere[pere[x]]; return x; };
    for (i = 0; i < n; i++) { var q = P.getX(i).toFixed(5) + ',' + P.getY(i).toFixed(5) + ',' + P.getZ(i).toFixed(5); w[i] = cle[q] === undefined ? (cle[q] = i) : cle[q]; pere[i] = i; bas = Math.min(bas, P.getY(i)); moy += P.getX(i) / n; }
    var cot = function (i) { return (I ? P.getX(i) : moy) < X ? 0 : 1; };   /* côté : la peau est une jambe à la fois, dont le haut dépasse le milieu du corps (ces points partaient sur l'autre jambe) */
    if (I) for (i = 0; i < I.length; i += 3) { pere[rac(w[I[i + 1]])] = rac(w[I[i]]); pere[rac(w[I[i + 2]])] = rac(w[I[i]]); }
    var mat = function (e) { return new TH.Matrix4().set(e[0], e[3], e[6], e[9], e[1], e[4], e[7], e[10], e[2], e[5], e[8], e[11], 0, 0, 0, 1); };
    var J = [0, 1].map(function (c) { var M = mat(SHORT.Mj[c]); return { r: {}, x0: 9, x1: -9, z0: 9, z1: -9, Mj: M, ij: M.clone().invert(), ic: mat(SHORT.Mc[c]).invert() }; });
    if (tube) I.forEach(function (x) { J[cot(x)].r[rac(w[x])] = 1; }); else if (I) { for (i = 0; i < n; i++) if (P.getY(i) < bas + 1e-4) J[cot(i)].r[rac(w[i])] = 1; }
    else { var a = J[cot(0)]; for (i = 0; i < n; i++) if (Math.abs(P.getY(i) - SHORT.bas) < 0.006) { a.x0 = Math.min(a.x0, P.getX(i)); a.x1 = Math.max(a.x1, P.getX(i)); a.z0 = Math.min(a.z0, P.getZ(i)); a.z1 = Math.max(a.z1, P.getZ(i)); } K.c[cot(0)] = [(a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2]; }   /* axe de la jambe, donné au tissu */
    /* mesures par hauteur : la jambe (gardées dans TIS.j) ; le tissu, qui s'évase debout vers les hanches, est ramené autour d'elle avec la marge TIS.m : la patate ne change jamais, c'est la tenue qui s'ajuste */
    var B = [{}, {}], pas = 0.008; for (i = 0; i < n; i++) { c = cot(i); if (I && !J[c].r[rac(w[i])]) continue; var kb = Math.floor((P.getY(i) + 0.5) / pas), b = B[c][kb] || (B[c][kb] = [9, -9, 9, -9]); b[0] = Math.min(b[0], P.getX(i)); b[1] = Math.max(b[1], P.getX(i)); b[2] = Math.min(b[2], P.getZ(i)); b[3] = Math.max(b[3], P.getZ(i)); }
    if (!I) { c = cot(0); TIS.j[c] = {}; Object.keys(B[c]).forEach(function (k) { var r = K.r(k * pas - 0.5), b = B[c][k]; TIS.j[c][k] = k * pas - 0.5 < K.y ? b : [K.c[c][0] - r, K.c[c][0] + r, K.c[c][1] - K.p, K.c[c][1] + K.p]; }); } if (tube) { B = tube.B; bas = tube.bas; }
    var mesure = function (L, y) { var f = (y + 0.5) / pas - 0.5, k = Math.floor(f), u = f - k, d = 0; while (!L[k] && !L[k + 1] && d++ < 12) k += k * pas > 0.18 ? -1 : 1; var p = L[k] || L[k + 1], q = L[k + 1] || p; return p.map(function (v, j) { return v + (q[j] - v) * u; }); };
    /* jambe ample : debout, sa section est un D (moitié du short) ; assise, elle devient un rond autour de la jambe. CT : contour du tissu par hauteur et par angle ; l'épaisseur de l'ourlet et des coutures est gardée */
    var CT = null, NC = 72; if (I && TIS.b) { CT = tube ? tube.CT : [{}, {}]; if (!tube) { for (i = 0; i < n; i++) { c = cot(i); if (!J[c].r[rac(w[i])]) continue; var yc = P.getY(i), ec = mesure(B[c], yc), xc = P.getX(i) - (ec[0] + ec[1]) / 2, zc = P.getZ(i) - (ec[2] + ec[3]) / 2, hc = Math.floor((yc + 0.5) / pas), tc = CT[c][hc] || (CT[c][hc] = []), ac = (Math.round((Math.atan2(zc, xc) / (2 * Math.PI) + 1) * NC)) % NC, qc = tc[ac] || (tc[ac] = [0, 0]); qc[0] += Math.hypot(xc, zc); qc[1]++; }
      CT.forEach(function (o) { Object.keys(o).forEach(function (h) { var t = o[h], r = []; for (var a = 0; a < NC; a++) { var d = 0, u = 0, m = 0; for (; d < NC / 2 && !m; d++) [t[(a + d) % NC], t[(a - d + NC) % NC]].forEach(function (q) { if (q) { u += q[0]; m += q[1]; } }); r[a] = u / (m || 1); } o[h] = r; }); }); } }
    var rond = function (c, x, y, z, yl) {
      var e = mesure(B[c], y), l = mesure(TIS.j[c], yl === undefined ? glisse(y) : yl), v = lisseE(0, 1, (y - bas) / TIS.p), g = TIS.o + (TIS.m - TIS.o) * v, dx = x - (e[0] + e[1]) / 2, dz = z - (e[2] + e[3]) / 2, r = Math.hypot(dx, dz) || 1e-6, a = (Math.atan2(dz, dx) / (2 * Math.PI) + 1) * NC, a0 = Math.floor(a), t = mesure(CT[c], y), R = t[a0 % NC] + (t[(a0 + 1) % NC] - t[a0 % NC]) * (a - a0);
      dx /= r; dz /= r; var k = 1 / Math.hypot(dx / ((l[1] - l[0]) / 2 + g), dz / ((l[3] - l[2]) / 2 + g)) + r - R; return [(l[0] + l[1]) / 2 + dx * k, (l[2] + l[3]) / 2 + dz * k];
    };
    var serre = function (c, x, y, z) { if (CT) return rond(c, x, y, z);
      var e = mesure(B[c], y), l = mesure(TIS.j[c], TIS.r ? Math.max(glisse(y), -0.42) : y), o = mesure(B[c], bas), v = lisseE(0, 1, (y - bas) / TIS.p);
      var ru = Math.hypot((x - (e[0] + e[1]) / 2) / ((e[1] - e[0]) / 2), (z - (e[2] + e[3]) / 2) / ((e[3] - e[2]) / 2)), rc = TIS.r && ru > 1 ? 1 + ((1 + (ru - 1) * 0.2) / ru - 1) * v : 1;   /* short : coins de la section arrondis (jamais agrandis), le haut de la cuisse faisait une arête carrée */
      return [[0, x], [2, z]].map(function (a) { var j = a[0], h = (e[j + 1] - e[j]) / 2, H = (o[j + 1] - o[j]) / 2, m = (o[j] + o[j + 1]) / 2, ml = (l[j] + l[j + 1]) / 2, Hl = (l[j + 1] - l[j]) / 2 + TIS.m, Hx = Hl - TIS.m + TIS.o; if (H > Hx) { H = Hx; m = ml; } if (TIS.r) m = ml; H += (Hl - H) * v; m += ((l[j] + l[j + 1]) / 2 - m) * v; return m + (a[1] - (e[j] + e[j + 1]) / 2) * H / h * rc; });
    };
    /* jambe ample, assise : le bas glisse vers le genou (TIS.d) et l'ourlet garde sa hauteur : il s'étirait en bouée sur le dessus du genou (TIS.a : 1 = étiré comme la peau) */
    var YR = -0.3625, YP = -0.363;   /* short bouffant (TIS.r) : milieu du revers debout, et sa place le long de la jambe assise */
    var glisse = function (y) { if (TIS.r) { if (y >= K.h) return y; var yt = YP + 0.0225 / TIS.r; return yt + (y + 0.34) * (K.h - yt) / (K.h + 0.34); } if (CT) y -= TIS.e;   /* e : badge descendu sur le genou, assise */ if (!CT || y >= K.h) return y; var u = (y - bas) / (K.h - bas), b0 = bas - TIS.d; return b0 + (K.h - b0) * (TIS.a * u + (1 - TIS.a) * u * u); };
    /* revers du jean, assise : posé d'un bloc, même hauteur tout autour (RJ : bas du raccord, haut du raccord, milieu du revers debout, sa place sur la jambe assise, hauteur) ; plié point par point il faisait 57 mm devant et 20 derrière (26 déc). Le tissu au-dessus rejoint la pliure en douceur */
    var RJ = I && TIS.b ? [-0.323, -0.283, -0.3365, -0.353, 1.28] : null, poidsRJ = function (y) { return RJ ? 1 - lisseE(RJ[0], RJ[1], y - TIS.e) : 0; }, repRJ = [], long = function (y) { var k = poidsRJ(y), a = glisse(y); return RJ ? a + (RJ[3] - a) * k : a; };
    var revJ = function (c, x, y, z) { var K0 = K.c[c][0], K1 = K.c[c][1], b = repRJ[c]; if (!b) { var D = function (a, d) { return plie(c, K0 + a, RJ[3], K1 + d, 1).sub(plie(c, K0 - a, RJ[3], K1 - d, 1)); }, ez = D(0, 0.05), f = ez.length() / 0.1, ex = D(0.05, 0), up; ez.normalize(); ex.addScaledVector(ez, -ex.dot(ez)).normalize(); up = ez.clone().cross(ex); if (up.dot(plie(c, K0, RJ[3] + 0.004, K1, 1).sub(plie(c, K0, RJ[3] - 0.004, K1, 1))) < 0) up.negate(); b = repRJ[c] = { o: plie(c, K0, RJ[3], K1, 1), ex: ex, ey: up, ez: ez, f: f }; }
      var q = rond(c, x, y, z, RJ[3]); return b.o.clone().addScaledVector(b.ex, q[0] - K0).addScaledVector(b.ey, (y - TIS.e - RJ[2]) * RJ[4]).addScaledVector(b.ez, (q[1] - K1) * b.f); };
    /* la pliure : un point de la jambe debout -> sa place assise */
    var plie = function (c, x, y, z, brut) { if (I && !brut) { var kr = poidsRJ(y); if (kr > 0) { var qr = revJ(c, x, y, z); if (kr >= 1) return qr; } var se = serre(c, x, y, z); if (kr > 0) return plie(c, se[0], glisse(y), se[1], 1).lerp(qr, kr); x = se[0]; z = se[1]; y = glisse(y); }
      if (!I && y > K.y - 0.028) { var en = mesure(B[c], Math.min(y, -0.308)), rn = K.r(y), vn = lisseE(K.y - 0.028, K.y + 0.020, y), nx = K.c[c][0] + (x - (en[0] + en[1]) / 2) * 2 * rn / (en[1] - en[0]), nz = K.c[c][1] + (z - (en[2] + en[3]) / 2) * 2 * K.p / (en[3] - en[2]); x += (nx - x) * vn; z += (nz - z) * vn; }   /* peau : section régulière à toutes les hauteurs ; la jambe debout s'élargit vers le haut, pliée elle gonflait (26 déc) */
      if (!I && z < K.c[c][1]) z += (K.c[c][1] - z) * K.t[0] * Math.exp(-Math.pow((y - K.t[1]) / K.t[2], 2));   /* arrière de la cheville : l'angle entre le pied et le mollet faisait un bouton */
      var a = J[c], cx0 = K.c[c][0], cz0 = K.c[c][1]; if (y <= K.y) return new V(x, y, z).applyMatrix4(a.Mj);
      var s = Math.min(1, (y - K.y) / (K.h - K.y)), q = (z - cz0 + K.H) / (2 * K.H), e = 1 - s, f = [e * e * e, 3 * e * e * s, 3 * e * s * s, s * s * s];
      var ligne = function (L, dz) { var o = new V(cx0, K.y, cz0 + dz).applyMatrix4(a.Mj); return [f[0] * o.y + f[1] * L[0][0] + f[2] * L[1][0] + f[3] * L[2][0], f[0] * o.z + f[1] * L[0][1] + f[2] * L[1][1] + f[3] * L[2][1], o.x]; }, b0 = ligne(K.ar, -K.H), f0 = ligne(K.av, K.H);
      var xa = new V().setFromMatrixColumn(a.Mj, 0).multiplyScalar((x - cx0) * (1 + (K.l - 1) * s)), cx = b0[2] + (X + (c ? 1 : -1) * K.x - b0[2]) * Math.pow(s, K.e);
      return new V(cx + xa.x, b0[0] + (f0[0] - b0[0]) * q + xa.y, b0[1] + (f0[1] - b0[1]) * q + xa.z);
    };
    /* revers du short bouffant, assise : posé d'UN BLOC autour de la jambe (hauteur et côtes gardées) ; plié point par point, il s'étirait au double et s'évasait (« catastrophique », 26 déc) */
    var bloc = null; if (I && TIS.r) { var vit = plie(0, K.c[0][0], YP + 0.002, K.c[0][1], 1).distanceTo(plie(0, K.c[0][0], YP - 0.002, K.c[0][1], 1)) / 0.004; TIS.r = vit;
      if (tube) bloc = [0, 1].map(function (c) { var e = [9, -9, 9, -9]; I.forEach(function (i) { if (cot(i) !== c) return; e[0] = Math.min(e[0], P.getX(i)); e[1] = Math.max(e[1], P.getX(i)); e[2] = Math.min(e[2], P.getZ(i)); e[3] = Math.max(e[3], P.getZ(i)); });
        var x0 = (e[0] + e[1]) / 2, z0 = (e[2] + e[3]) / 2, D = function (a, b, d) { return plie(c, x0 + a, YP + b, z0 + d, 1).sub(plie(c, x0 - a, YP - b, z0 - d, 1)); }, ez = D(0, 0, 0.05), fz = ez.length() / 0.1, ex = D(0.05, 0, 0), up; ez.normalize(); ex.addScaledVector(ez, -ex.dot(ez)).normalize(); up = ez.clone().cross(ex); if (up.dot(D(0, 0.004, 0)) < 0) up.negate();
        return { x: x0, z: z0, o: plie(c, K.c[c][0], YP, K.c[c][1], 1),   /* centré sur la jambe, pas sur la place du revers debout */ ex: ex, ey: up, ez: ez, f: fz }; }); }
    /* arrondi de FACE seulement (26 déc) : décalage de côté f = [hanche, courbe, genou], ajouté par le dessin quand on voit la jambe de face. Une seule forme ne peut pas : arquée, le pli disparaît de biais ; droite, elle a l'air d'un piquet de face */
    var cote = function (c, y) { if (y <= K.y) return 0; var s = Math.min(1, (y - K.y) / (K.h - K.y)), g = c ? 1 : -1, b = new V(K.c[c][0], K.y, K.c[c][1]).applyMatrix4(J[c].Mj).x; return (X + g * K.f[0] - b) * Math.pow(s, K.f[1]) + g * K.f[2] * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.15)), 2) - (X + g * K.x - b) * Math.pow(s, K.e); }, lx = [];
    /* haut de la jambe du bas : le tissu dépasse le bout de la cuisse et se referme autour, sinon le coin arrière de la peau sortait */
    var bout = [], coiffe = function (c, q, t) { var b = bout[c]; if (!b) { b = bout[c] = { o: plie(c, K.c[c][0], K.h, K.c[c][1], 1) }; b.d = b.o.clone().sub(plie(c, K.c[c][0], K.h - 0.01, K.c[c][1], 1)).normalize(); } var v = q.clone().sub(b.o); q.copy(b.o).addScaledVector(v, 1 - 0.5 * t * t).addScaledVector(b.d, 0.022 * Math.sqrt(t)); };
    var pj = new Float32Array(n * 3), pc = new Float32Array(n * 3), nj = new Float32Array(n * 3), wc = new Float32Array(n * 2), Q = [], M = [], h = 0.002;   /* Q, M : place et normale, en pose assise */
    for (i = 0; i < n; i++) { c = cot(i); if (I ? !J[c].r[rac(w[i])] : P.getY(i) <= SHORT.pN[0]) continue;
      var x = P.getX(i), y = P.getY(i), z = P.getZ(i), m = new V(N.getX(i), N.getY(i), N.getZ(i)); if (bloc) { var bl = bloc[c]; Q[i] = bl.o.clone().addScaledVector(bl.ex, x - bl.x).addScaledVector(bl.ey, y - YR).addScaledVector(bl.ez, (z - bl.z) * bl.f); M[i] = bl.ex.clone().multiplyScalar(m.x).addScaledVector(bl.ey, m.y).addScaledVector(bl.ez, m.z / bl.f).normalize(); lx[i] = cote(c, YP); wc[i * 2] = lisseE(SHORT.w[0], SHORT.w[1], YP); wc[i * 2 + 1] = 1; continue; }
      Q[i] = plie(c, x, y, z); if (I && !bord && y > K.h) coiffe(c, Q[i], Math.min(1, (y - K.h) / 0.035)); lx[i] = cote(c, I ? long(y) : y);
      if (I) {   /* normale du tissu : celle de la pliure (dérivées), la peau refait les siennes en se lissant */
        var y1 = Math.min(y, K.h - 2 * h), dx = plie(c, x + h, y1, z).sub(plie(c, x - h, y1, z)), dy = plie(c, x, y1 + h, z).sub(plie(c, x, y1 - h, z)), dz = plie(c, x, y1, z + h).sub(plie(c, x, y1, z - h));
        M[i] = dy.clone().cross(dz).multiplyScalar(m.x).addScaledVector(dz.clone().cross(dx), m.y).addScaledVector(dx.clone().cross(dy), m.z).normalize();
      } else M[i] = m.transformDirection(J[c].Mj);
      wc[i * 2] = lisseE(SHORT.w[0], SHORT.w[1], I ? long(y) : y); wc[i * 2 + 1] = I ? 1 : lisseE(SHORT.pN[0], SHORT.pN[1], y); }
    if (!I) { hautCuisse(Q, P); jambeLisse(TH, g.index.array, w, Q, M, P); evaseCuisse(Q, M, P, g.attributes.color); }
    if (I && TIS.e) {   /* badge : posé d'un bloc sur le genou, à peine arrondi ; plié point par point, ses côtés s'enfonçaient */
      var bp = TIS.q, k0 = new V(), n0 = new V(), nb = 0; if (!bp) { for (i = 0; i < n; i++) if (Q[i]) { k0.add(new V().fromBufferAttribute(P, i)); n0.add(new V().fromBufferAttribute(N, i)); nb++; } k0.multiplyScalar(1 / nb); c = k0.x < X ? 0 : 1; n0.normalize();
        var rep = function (a, b, m) { m = m.clone().normalize(); a = a.clone().addScaledVector(m, -a.dot(m)).normalize(); return [a, m.clone().cross(a), m]; }, ra = rep(new V(1, 0, 0), 0, n0), D = function (e, l) { return plie(c, k0.x + e.x * l, k0.y + e.y * l, k0.z + e.z * l).sub(plie(c, k0.x - e.x * l, k0.y - e.y * l, k0.z - e.z * l)); }, tx = D(ra[0], 0.014), ty = D(ra[1], 0.01);   /* le long du tissu : en x seul, on sortait du tissu et le badge penchait */
        bp = TIS.q = { k: k0, o: plie(c, k0.x, k0.y, k0.z), a: ra, b: rep(tx, 0, tx.clone().cross(ty)) }; }
      for (i = 0; i < n; i++) if (Q[i]) { var v0 = new V().fromBufferAttribute(P, i).sub(bp.k), u = bp.a.map(function (e) { return v0.dot(e); }), m0 = new V().fromBufferAttribute(N, i), um = bp.a.map(function (e) { return m0.dot(e); }); u[2] += TIS.h - u[0] * u[0] * 5; um[0] += u[0] * 10 * um[2];
        Q[i].copy(bp.o); M[i].set(0, 0, 0); for (var y2 = 0; y2 < 3; y2++) { Q[i].addScaledVector(bp.b[y2], u[y2]); M[i].addScaledVector(bp.b[y2], um[y2]); } M[i].normalize(); lx[i] = cote(cot(i), long(bp.k.y)); wc[i * 2] = lisseE(SHORT.w[0], SHORT.w[1], long(bp.k.y)); }
    }
    if (!I) { c = cot(0); if (!PEAUJ[c]) PEAUJ[c] = grilleJ(Q.map(function (q) { return q.clone(); }), M.map(function (q) { return q.clone(); })); }
    /* le VÊTEMENT s'écarte de la peau, jamais l'inverse (règle d'or) : là où le tissu s'enfonce dans la jambe assise il est repoussé dehors, et l'écart se répand en douceur autour ; coutures et badge suivent le tissu sous eux */
    var dep = null; if (I && !tube) dep = ecarteJ(TH, I, w, Q, cot, function (i) { return P.getY(i) <= (TIS.b ? -0.324 : TIS.r ? -0.340 : bas + 0.012); }, TIS.b ? 40 : 0, M, P, N, long);
    if (tube && tube.dep && !bord && TIS.e) { var db = new V(), dn = 0; Q.forEach(function (q, i) { var k = procheJ(tube.dep[cot(i)], q); if (k >= 0) { db.add(tube.dep[cot(i)].m[k]); dn++; } }); if (dn) Q.forEach(function (q) { q.addScaledVector(db, 1 / dn); }); }   /* badge : suit le tissu d'un bloc, sinon le sourire se tord */
    else if (tube && tube.dep && !bord) { var pq = {}, PF = {}; if (TIS.b && !TIS.e) { Q.forEach(function (q, i) { var o = rac(w[i]), e = pq[o] || (pq[o] = { q: new V(), r: new V(), m: new V(), z: 0, y: 0, n: 0, c: cot(i) }); e.q.add(q); e.z += P.getZ(i); e.y += P.getY(i); e.n++; e.r.add(new V().fromBufferAttribute(P, i)); e.m.add(new V().fromBufferAttribute(N, i)); }); Object.keys(pq).forEach(function (o) { var e = pq[o]; e.q.multiplyScalar(1 / e.n); e.r.multiplyScalar(1 / e.n); e.m.normalize(); e.p = tube.dep.G && e.z / e.n < 0; e.ar = e.z / e.n < K.c[e.c][1] + (e.y / e.n > -0.305 ? 0.05 : 0.02); }); }
      Object.keys(pq).forEach(function (o) { var e = pq[o], k = procheJ(tube.dep[e.c], e.q); if (k >= 0) e.d = tube.dep[e.c].m[k]; });
      Q.forEach(function (q, i) { var e = pq[rac(w[i])]; if (e && e.ar) { if (e.p) { var n = new V().fromBufferAttribute(N, i), v = new V().fromBufferAttribute(P, i), h, t0 = new V(); v.y += RAC.h + ASSISE.hy; var o = distJ(tube.dep.G, v); if (o) { h = t0.fromBufferAttribute(P, i).sub(e.r).dot(o.n); var qt = surTissu(TH, tube.dep.tri, t0.fromBufferAttribute(P, i)) || q.clone(); q.copy(v).addScaledVector(o.n, h * 0.6 + 0.0003 - o.d); var v0 = q.clone(), de = new V(), sw = 0; v0.y -= RAC.h + ASSISE.hy; tube.dep.fond.forEach(function (z) { var a = z[3].x + z[1].x - v0.x, b = z[3].y + z[1].y - v0.y, c = z[3].z + z[1].z - v0.z, u = a * a + b * b + c * c; if (u > 0.0004) return; u = 1 / (u * u + 1e-11); sw += u; de.addScaledVector(z[1], u); }); if (sw) de.multiplyScalar(1 / sw); PF[i] = [v0, v0.clone().sub(de), n.clone().multiplyScalar(0.6).add(t0.set(0, e.m.dot(o.n) < 0 ? -0.8 : 0.8, 0)).normalize(), qt]; return; } } q.copy(e.q); return; } if (e && e.d) { q.add(e.d); return; } var k = procheJ(tube.dep[cot(i)], q); if (k >= 0) q.add(tube.dep[cot(i)].m[k]); }); }   /* points de couture de la poche arrière : tassés en paquet sous la cuisse pliée ; chaque point (e.ar) se referme sur lui-même, assise */
    Q.forEach(function (q, i) { var a = J[cot(i)]; M[i].transformDirection(a.ij).toArray(nj, i * 3); q.clone().applyMatrix4(a.ij).toArray(pj, i * 3); q.applyMatrix4(a.ic).toArray(pc, i * 3); });
    g.setAttribute('aShJ', new TH.BufferAttribute(pj, 3)); g.setAttribute('aShC', new TH.BufferAttribute(pc, 3)); g.setAttribute('aShN', new TH.BufferAttribute(nj, 3)); var w3 = new Float32Array(n * 3); for (i = 0; i < n; i++) { w3[i * 3] = wc[i * 2]; w3[i * 3 + 1] = wc[i * 2 + 1]; w3[i * 3 + 2] = lx[i] || 0; } if (dep) dep.fond.forEach(function (e) { e[1].toArray(pj, e[0] * 3); e[2].toArray(nj, e[0] * 3); w3[e[0] * 3] = 1; }); var pe = PF && Object.keys(PF).length ? new Float32Array(n * 3) : null; if (pe) g.setAttribute('aShE', new TH.BufferAttribute(pe, 3)); if (pe) Object.keys(PF).forEach(function (i) { var e = PF[i]; e[3].applyMatrix4(J[cot(+i)].ic).toArray(pe, i * 3); e[0].toArray(pj, i * 3); e[1].toArray(pc, i * 3); e[2].toArray(nj, i * 3); w3[i * 3] = 2; w3[i * 3 + 2] = 0; });   /* poches arrière : aShW.x = 2, posées sur le fond (aShC debout, aShJ assis), elles le suivent pendant tout le geste ; avant, elles suivent la jambe du jean (aShE) */   /* fond : aShW = [1, 0], aShJ = son déplacement assis */
   
    /* marche, short (26 déc) : quand la jambe avance, son tissu rentrait dans le fond, qui apparaissait en tache ; aShE = normale du fond x (1 + distance debout), le shader arrête le tissu dessus */
    if (dep && TIS.r && dep.fond.length) { var fq = [], fn = []; dep.fond.forEach(function (e) { fq.push(e[3]); fn.push(new TH.Vector3().fromBufferAttribute(N, e[0]).normalize()); }); var GF = grilleJ(fq, fn), pg = new Float32Array(n * 3), vf = new TH.Vector3(); for (i = 0; i < n; i++) { if (!w3[i * 3 + 1]) continue; var of = distJ(GF, vf.fromBufferAttribute(P, i)); if (of && of.d < 0.03) of.n.clone().multiplyScalar(1 + Math.max(0, of.d)).toArray(pg, i * 3); } g.setAttribute('aShE', new TH.BufferAttribute(pg, 3));
      /* debout, le fond n'avait pas la lumière des jambes et faisait une trace entre elles : il prend celle du tissu de la jambe, à la même hauteur et au même angle (assis : aShN, inchangé) */
      var rg = {}, NG = 64, cs = function (x, y, z) { return [Math.round((-y - 0.25) / 0.008), Math.floor((Math.atan2(x - 0.0055, z - 0.034) / 6.2832 + 1) * NG) % NG]; };
      for (i = 0; i < n; i++) { if (!w3[i * 3 + 1]) continue; var qx = P.getX(i) - 0.0055, qz = P.getZ(i) - 0.034; if ((N.getX(i) * qx + N.getZ(i) * qz) / Math.hypot(qx, qz) < 0.3) continue; var ks = cs(P.getX(i), P.getY(i), P.getZ(i)).join(); (rg[ks] || (rg[ks] = new TH.Vector3())).add(vf.fromBufferAttribute(N, i)); }
      dep.fond.forEach(function (e, k) { var c = cs(e[3].x, e[3].y, e[3].z), m = new TH.Vector3(), a, h; if (e[3].y > FOND.y0) return; for (h = -1; h <= 1; h++) for (a = -2; a <= 2; a++) { var z = rg[[c[0] + h, (c[1] + a + NG) % NG].join()]; if (z) m.add(z); } if (m.lengthSq() < 0.01) return; vf.copy(fn[k]).lerp(m.normalize(), lisseE(-0.345, -0.325, e[3].y)).normalize(); N.setXYZ(e[0], vf.x, vf.y, vf.z); }); N.needsUpdate = true; }
    g.setAttribute('aShW', new TH.BufferAttribute(w3, 3)); return { B: B, bas: bas, CT: CT, dep: dep };
  }
  /* HAUT DE LA CUISSE NUE, assise (26 déc, accord utilisateur) : depuis la descente des jambes, son bout coupé ressortait du ventre de 5 à 8 mm, en pointe. Sur les 3 derniers cm seulement (hauteurs y), ce qui dépasse du ventre plonge dedans : reste = -12 mm en haut, 1 mm puis 17 mm un et deux centimètres plus bas, et au-delà rien ne change. Genou, mollet et hauteur intacts */
  var VENTRE = null, VENC = [], CUI = { r: 0.018, z: [0.11, 0.16], s: 0.0015 };
  function ventreJ() { if (VENTRE) return VENTRE; var o = T.root.getObjectByName('patate'), V = T.THREE.Vector3, a, n, q = [], m = [], i, dy = RAC.h + ASSISE.hy; if (!o) return null; a = o.geometry.attributes.position; n = o.geometry.attributes.normal;
    for (i = 0; i < a.count; i++) if (a.getY(i) < -0.1) { q.push(new V(a.getX(i), a.getY(i) + dy, a.getZ(i))); m.push(new V().fromBufferAttribute(n, i).normalize()); if (o.geometry.attributes.color) VENC.push([o.geometry.attributes.color.getX(i), o.geometry.attributes.color.getY(i), o.geometry.attributes.color.getZ(i)]); } return VENTRE = grilleJ(q, m); }
  function hautCuisse(Q, P) { var G = ventreJ(); if (G) plonge(Q, Object.keys(Q).map(Number), function (i) { return P.getY(i); }, G); }
  function plonge(Q, L, ht, G) {
    L.forEach(function (i) { var p = Q[i], u = (-0.28 - ht(i)) / 0.01; if (u > 3) return; u = Math.max(0, u); var o = distJ(G, p); if (!o) return; var b = -0.018 + 0.0175 * u + 0.0015 * u * u, e = o.d - b, s = 0.004; e = e > s ? e : e < -s ? 0 : (e + s) * (e + s) / (4 * s); e *= 1 - lisseE(2.3, 3, u); if (e) p.addScaledVector(o.n, -e); });
  }
  /* congé : p, point du tube ; m, sa normale ; o, distance et normale du ventre ; r, rayon ; c, enfoncement du bout. Déplace p, rend la nouvelle normale */
  function conge(p, m, o, r, c, f) {
    var t = m.clone().addScaledVector(o.n, -m.dot(o.n)), d = Math.max(-r, o.d), k = 0.5 + 0.5 * d / r, n = m.clone(); f *= lisseE(-2.5 * r, -r, o.d); if (t.lengthSq() < 0.01) return n; t.normalize();
    p.addScaledVector(t, (r - d) * (r - d) / (4 * r) * f).addScaledVector(o.n, ((r + d) * (r + d) / (4 * r) - c * lisseE(-0.4 * r, -r, d) - d) * f); return n.lerp(m.clone().multiplyScalar(k).addScaledVector(o.n, 1 - k).normalize(), f).normalize();
  }
  /* raccord nu : là où la cuisse touche le ventre, elle s'évase et se couche sur lui (congé de rayon CUI.r), avec la normale du ventre au bout ; rien devant (CUI.z), la vue de face validée ne change pas */
  function evaseCuisse(Q, M, P, C) {   /* C : teinte de la jambe, accordée à celle du ventre là où elle se couche (hauteurs cachées debout) */
    var G = ventreJ(), r = CUI.r, t = new T.THREE.Vector3(); if (!G) return; Q.forEach(function (p, i) { if (P.getY(i) < -0.36) return; var f = 1 - lisseE(CUI.z[0], CUI.z[1], p.z), o = f ? distJ(G, p) : null; if (!o || o.d >= r || o.d < -2.5 * r) return; M[i].copy(conge(p, M[i], o, r, CUI.s, f)); if (o.d > -2.5 * r) f *= lisseE(-2.5 * r, -r, o.d); var d = Math.max(-r, o.d);
      var kc = (1 - lisseE(-0.35 * r, 0.9 * r, d)) * f * lisseE(-0.335, -0.32, P.getY(i)), v = C && kc ? VENC[procheJ(G, p)] : null; if (v) C.setXYZ(i, C.getX(i) + (v[0] - C.getX(i)) * kc, C.getY(i) + (v[1] - C.getY(i)) * kc, C.getZ(i) + (v[2] - C.getZ(i)) * kc); });
    if (C) C.needsUpdate = true;
  }
  var PEAUJ = [], CJ = 0.02;   /* peau des jambes assises, rangée par petits cubes pour trouver vite le point le plus proche */
  function grilleJ(q, m) { var G = {}; q.forEach(function (p, i) { var k = Math.floor(p.x / CJ) + ',' + Math.floor(p.y / CJ) + ',' + Math.floor(p.z / CJ); (G[k] || (G[k] = [])).push(i); }); return { q: q, m: m, G: G }; }
  function procheJ(R, p) { var a = Math.floor(p.x / CJ), b = Math.floor(p.y / CJ), c = Math.floor(p.z / CJ), best = -1, d = 9; for (var e = 1; e < 3 && best < 0; e++) for (var x = a - e; x <= a + e; x++) for (var y = b - e; y <= b + e; y++) for (var z = c - e; z <= c + e; z++) { var L = R.G[x + ',' + y + ',' + z]; if (L) for (var i = 0; i < L.length; i++) { var v = R.q[L[i]].distanceToSquared(p); if (v < d) { d = v; best = L[i]; } } } return best; }
  function ecarteJ(TH, I, w, Q, cot, fixe, tours, M, P, Nm, long) {   /* tours : lissage du jean avant l'écart (l'arête intérieure de sa coupe debout faisait un pli sur la cuisse, 26 déc) ; M : normales refaites sur la forme finale */
    var V = TH.Vector3, D = {}, vo = {}, i, k, t = new V(), L; for (i = 0; i < I.length; i += 3) { var f = [w[I[i]], w[I[i + 1]], w[I[i + 2]]]; if (!Q[f[0]] || !Q[f[1]] || !Q[f[2]]) continue; f.forEach(function (x, j) { var s = vo[x] || (vo[x] = {}); s[f[(j + 1) % 3]] = s[f[(j + 2) % 3]] = 1; }); }
    L = Object.keys(vo).map(Number); var Q0 = {}, br = {}, ar = {}; L.forEach(function (x) { Q0[x] = Q[x].clone(); });
    for (i = 0; i < I.length; i += 3) for (k = 0; k < 3; k++) { var a0 = w[I[i + k]], a1 = w[I[i + (k + 1) % 3]], ka = Math.min(a0, a1) + '_' + Math.max(a0, a1); ar[ka] = (ar[ka] || 0) + 1; } Object.keys(ar).forEach(function (ka) { if (ar[ka] === 1) ka.split('_').forEach(function (x) { br[x] = 1; }); });   /* bords ouverts : ne bougent pas */
    var LL = tours ? L.filter(function (x) { return !fixe(x) && !br[x]; }).map(function (x) { return [x, Object.keys(vo[x]).map(Number)]; }) : [];
    for (k = 0; k < tours; k++) { var RR = LL.map(function (l) { t.set(0, 0, 0); l[1].forEach(function (y) { t.add(Q[y]); }); return t.multiplyScalar(1 / l[1].length).sub(Q[l[0]]).multiplyScalar(k % 2 ? -0.63 : 0.6).clone(); }); LL.forEach(function (l, j) { Q[l[0]].add(RR[j]); }); }
    L.forEach(function (x) { var R = PEAUJ[cot(x)], d = D[x] = new V(); if (!R || fixe(x)) return; for (var n = 0; n < 3; n++) { t.copy(Q[x]).add(d); var s = procheJ(R, t); if (s < 0) return; var e = t.sub(R.q[s]).dot(R.m[s]); if (e >= ECJ || e < -0.05) return; d.addScaledVector(R.m[s], ECJ - e); } });
    var vois = {}; L.forEach(function (x) { vois[x] = Object.keys(vo[x]).map(Number); }); for (k = 0; k < 14; k++) { var N = L.map(function (x) { t.set(0, 0, 0); if (fixe(x)) return null; vois[x].forEach(function (y) { t.add(D[y]); }); t.multiplyScalar(0.96 / vois[x].length); return t.lengthSq() > D[x].lengthSq() ? t.clone() : null; }); L.forEach(function (x, j) { if (N[j]) D[x] = N[j]; }); }
    L.forEach(function (x) { D[x].add(Q[x]).sub(Q0[x]); }); var RC = raccordJ(TH, I, w, Q0, D, P, Nm, L, long, cot, fixe, vois);
    var G = [[[], []], [[], []]]; Q.forEach(function (q, i) { var d = D[w[i]]; if (!d) return; var o = Q0[w[i]], g = G[cot(i)]; g[0].push(o.clone()); g[1].push(d); q.copy(o).add(d); });
    var NN = {}, u = new V(); for (i = 0; i < I.length; i += 3) { var x = w[I[i]], y = w[I[i + 1]], z = w[I[i + 2]]; if (!D[x] || !D[y] || !D[z]) continue; t.subVectors(Q[y], Q[x]).cross(u.subVectors(Q[z], Q[x])); [x, y, z].forEach(function (q) { (NN[q] || (NN[q] = new V())).add(t); }); }
    Q.forEach(function (q, i) { var m = RC[w[i]] || NN[w[i]]; if (m && m.lengthSq() > 0 && !fixe(i)) { t.copy(m).normalize(); if (t.dot(M[i]) < 0) t.negate(); M[i].copy(t); } }); var RG = G.map(function (g) { return grilleJ(g[0], g[1]); }); RG.fond = RC.fond; RG.tri = RC.tri; RG.G = RC.G; return RG;
  }
  /* RACCORD cuisse / fond du pantalon, assise (26 déc) : le fond ne bouge pas ; le haut du tube suit la cuisse nue (hautCuisse, evaseCuisse) et glisse sous lui, avec sa normale au contact (RAC.r). y : hauteurs où le raccord s'efface (ceinture) ; h : écart entre le bassin debout et assis ; s : voisinage des moyennes */
  var RAC = { r: 0.022, s: 0.007, y: [-0.262, -0.242], h: 0.086, m: [0.003] };
  /* distance signée à un tissu et sa normale, en moyenne douce des points voisins */
    function distJ(G, p, l) { var V = T.THREE.Vector3, s2 = RAC.s * RAC.s, j; var a = Math.floor(p.x / CJ), b = Math.floor(p.y / CJ), c = Math.floor(p.z / CJ), C = [], m = 9; for (var e = 1; e < 4 && !C.length; e++) for (var x = a - e; x <= a + e; x++) for (var y = b - e; y <= b + e; y++) for (var z = c - e; z <= c + e; z++) { var A = G.G[x + ',' + y + ',' + z]; if (A) for (var j = 0; j < A.length; j++) { var q = G.q[A[j]].distanceToSquared(p); if (q < m) m = q; C.push(A[j], q); } }
      if (!C.length) return null; var o = { d: 0, n: new V(), l: 0 }, sw = 0; for (j = 0; j < C.length; j += 2) { var k = (C[j + 1] - m) / s2; if (k > 9) continue; k = Math.exp(-k); var g = G.q[C[j]], n = G.m[C[j]]; o.d += k * ((p.x - g.x) * n.x + (p.y - g.y) * n.y + (p.z - g.z) * n.z); o.n.addScaledVector(n, k); if (l) o.l += k * l[C[j]]; sw += k; } o.d /= sw; o.l /= sw; o.n.normalize(); return o; }
  /* FOND ASSIS (26 déc) : debout le bas du ventre est rentré de quelques mm, caché entre les jambes ; assise on le voyait, une marche faisait « double couche ». Assise, il continue l'arrondi du tissu : écart à la peau égal à celui du dernier rang visible (y0), aminci jusqu'à FOND.m dessous. Rend [point, déplacement, normale] */
  var FOND = { y0: -0.2535, h: 0.075, m: 0.0055 };
  function fondRond(TH, I, w, P, pris, dy) {
    var V = TH.Vector3, G = ventreJ(), vo = {}, i, k, t = new V(), u = new V(), pos = {}, D = {}, N = {}, NA = 48, A = [], L, ang = function (x) { return (Math.atan2(P.getX(x) - 0.0055, P.getZ(x) - 0.034) / (2 * Math.PI) + 1) * NA; };
    for (i = 0; i < I.length; i += 3) { var f = [w[I[i]], w[I[i + 1]], w[I[i + 2]]]; if (pris[f[0]]) continue; f.forEach(function (x, j) { var s = vo[x] || (vo[x] = {}); s[f[(j + 1) % 3]] = s[f[(j + 2) % 3]] = 1; }); }
    L = Object.keys(vo).map(Number); L.forEach(function (x) { pos[x] = new V(P.getX(x), P.getY(x) + dy, P.getZ(x)); D[x] = new V(); });
    L.forEach(function (x) { var y = P.getY(x); if (y < FOND.y0 - 0.002 || y > FOND.y0 + 0.012) return; var o = distJ(G, pos[x]), a = Math.floor(ang(x)) % NA; if (o) { A[a] = A[a] || [0, 0]; A[a][0] += o.d; A[a][1]++; } });
    var ec = function (a) { a = (a % NA + NA) % NA; for (var d = 0; d < NA; d++) { var q = A[(a + d) % NA] || A[(a - d + NA) % NA]; if (q) return q[0] / q[1]; } return FOND.m; }, e2 = []; for (k = 0; k < NA; k++) e2[k] = (ec(k - 2) + ec(k - 1) + ec(k) + ec(k + 1) + ec(k + 2)) / 5;
    var bas = L.filter(function (x) { return P.getY(x) < FOND.y0; }), dl = {}; bas.forEach(function (x) { var o = distJ(G, pos[x]); if (!o) return; var a = ang(x) - 0.5 + NA, a0 = Math.floor(a), d0 = e2[a0 % NA] + (e2[(a0 + 1) % NA] - e2[a0 % NA]) * (a - a0); dl[x] = [d0 + (FOND.m - d0) * lisseE(0, FOND.h, FOND.y0 - P.getY(x)) - o.d, o.n]; });
    bas.forEach(function (x) { if (dl[x]) { D[x].copy(dl[x][1]).multiplyScalar(dl[x][0]); pos[x].add(D[x]); } });
    for (i = 0; i < I.length; i += 3) { f = [w[I[i]], w[I[i + 1]], w[I[i + 2]]]; if (!pos[f[0]] || !pos[f[1]] || !pos[f[2]]) continue; t.subVectors(pos[f[1]], pos[f[0]]).cross(u.subVectors(pos[f[2]], pos[f[0]])); f.forEach(function (x) { (N[x] || (N[x] = new V())).add(t); }); }
    return { d: D, n: N };
  }
  /* point v cousu sur le tissu debout : sa place sur le même triangle, assis (même hauteur au-dessus) */
  function surTissu(TH, tri, v) {
    var V = TH.Vector3, bd = 9, bt = null, bp = new V(), T3 = surTissu.t || (surTissu.t = new TH.Triangle()), p = new V(), b = new V(), n = new V(); tri.forEach(function (t) { if (Math.abs(t[0][0].x - v.x) > 0.03 || Math.abs(t[0][0].y - v.y) > 0.03) return; T3.set(t[0][0], t[0][1], t[0][2]); T3.closestPointToPoint(v, p); var d = p.distanceToSquared(v); if (d < bd) { bd = d; bt = t; bp.copy(p); } }); if (!bt) return null;
    T3.set(bt[0][0], bt[0][1], bt[0][2]); T3.getBarycoord(bp, b); T3.getNormal(n); var h = v.clone().sub(bp).dot(n); T3.set(bt[1][0], bt[1][1], bt[1][2]); T3.getNormal(n);
    return new V().addScaledVector(bt[1][0], b.x).addScaledVector(bt[1][1], b.y).addScaledVector(bt[1][2], b.z).addScaledVector(n, h);
  }
  function raccordJ(TH, I, w, Q0, D, P, Nm, L, long, cot, fixe, vois) {
    var V = TH.Vector3, i, t = new V(), u = new V(), qb = [], nb = [], NN = {}, pos = {}, dy = RAC.h + ASSISE.hy, S = {}, vu = {}, FD = null; S.fond = []; if (TIS.b || TIS.r) { L.forEach(function (x) { pos[x] = 1; }); FD = fondRond(TH, I, w, P, pos, dy); }
    L.forEach(function (x) { pos[x] = Q0[x].clone().add(D[x]); NN[x] = new V(); });
    I.forEach(function (x) { if (vu[x] || pos[w[x]]) return; vu[x] = 1; if (P.getY(x) > RAC.y[1] + 0.03) return; var n = new V().fromBufferAttribute(Nm, x), d = FD && FD.d[w[x]]; if (d && P.getY(x) < FOND.y0 + 0.008) { var n1 = FD.n[w[x]]; if (n1 && n1.lengthSq() > 0) { n1 = n1.clone().normalize(); if (n1.dot(n) < 0) n1.negate(); n.copy(n1); } S.fond.push([x, d, n, new V().fromBufferAttribute(P, x)]); }
      qb.push(new V(P.getX(x), P.getY(x) + dy, P.getZ(x)).add(d || t.set(0, 0, 0))); nb.push(n); }); if (!qb.length) return S; var G = S.G = grilleJ(qb, nb);
    /* 1. le haut du tube se pose sur la cuisse nue (qui plonge et s'évase déjà proprement), à une marge qui s'amincit vers le fond : TIS.m, puis RAC.m[0] au contact */
    var E = {}, q, B = {}, moy = function (n) { for (q = 0; q < n; q++) { var F = L.map(function (x) { if (!B[x]) return null; t.copy(E[x]); vois[x].forEach(function (y) { t.add(E[y]); }); return t.multiplyScalar(1 / (vois[x].length + 1)).clone(); }); L.forEach(function (x, j) { if (F[j]) E[x] = F[j]; }); } };
    var vise = function (x, k) { var R = PEAUJ[cot(x)], o = distJ(G, pos[x]), e = R ? distJ(R, pos[x]) : null; if (!e) return; var m = RAC.m[0] + (TIS.m - RAC.m[0]) * (o ? lisseE(0, RAC.r, o.d) : 1); t.copy(e.n).multiplyScalar((m - e.d) * k); return t; };
    L.forEach(function (x) { E[x] = new V(); var k = lisseE(-0.330, -0.312, long(P.getY(x))) * (1 - lisseE(CUI.z[0] + 0.02, CUI.z[1] + 0.02, pos[x].z)); B[x] = k && !fixe(x) ? k : 0; });
    for (var tour = 0; tour < 3; tour++) { L.forEach(function (x) { E[x].set(0, 0, 0); if (B[x] && vise(x, B[x])) E[x].copy(t); }); moy(tour < 2 ? 3 : 1); L.forEach(function (x) { pos[x].add(E[x]); }); }
    /* 2. les derniers rangs restent sous le fond */
    L.forEach(function (x) { var k = lisseE(-0.286, -0.274, long(P.getY(x))), o = k && B[x] ? distJ(G, pos[x]) : null; if (o && o.d > -0.006) pos[x].addScaledVector(o.n, (-0.006 - o.d) * k); });
    for (q = 0; q < 2; q++) L.forEach(function (x) { var R = PEAUJ[cot(x)], e = R && B[x] ? distJ(R, pos[x]) : null; if (!e || e.d >= 0.002 || e.d < -0.02) return; var o = distJ(G, t.copy(pos[x]).addScaledVector(e.n, -e.d)); if (!o || o.d > -0.0015) pos[x].addScaledVector(e.n, 0.002 - e.d); });   /* jamais sous la peau, là où le fond ne la couvre pas déjà */
    for (i = 0; i < I.length; i += 3) { var f = [w[I[i]], w[I[i + 1]], w[I[i + 2]]]; if (!pos[f[0]] || !pos[f[1]] || !pos[f[2]]) continue; t.subVectors(pos[f[1]], pos[f[0]]).cross(u.subVectors(pos[f[2]], pos[f[0]])); f.forEach(function (x) { NN[x].add(t); }); }
    /* 3. au contact, l'ombre du tube devient celle du fond */
    L.forEach(function (x) { var M = NN[x].normalize(), o = B[x] ? distJ(G, pos[x]) : null; if (o && o.d < RAC.r) S[x] = M.clone().lerp(o.n, B[x] * (1 - lisseE(0, RAC.r * 0.6, o.d))).normalize(); D[x].copy(pos[x]).sub(Q0[x]); });
    S.tri = []; if (TIS.b) { var ST = {}; L.forEach(function (x) { ST[x] = new V().fromBufferAttribute(P, x); }); for (i = 0; i < I.length; i += 3) { var g3 = [w[I[i]], w[I[i + 1]], w[I[i + 2]]]; if (!g3.every(function (x) { return ST[x] && ST[x].z < 0.02 && ST[x].y > -0.325; })) continue; S.tri.push([g3.map(function (x) { return ST[x]; }), g3.map(function (x) { return pos[x]; })]); } }   /* triangles de la jambe du jean, debout et assis : les poches arrière y sont cousues */
    return S;
  }
  var ECJ = 0.006;   /* écart minimal entre le tissu et la peau */
  function jambeLisse(TH, I, w, Q, M, P, li) { li = li || SHORT.li;   /* peau : le pli derrière le genou plié et la marche de la cheville sont lissés (li[0] tours ; li[3] = 1 : un tour sur deux regonfle, sinon la jambe fond), puis les normales sont refaites sur la vraie forme */
    var V = TH.Vector3, vo = {}, N = {}, i, k, a = new V(), b = new V(); 
    for (i = 0; i < I.length; i += 3) { var f = [w[I[i]], w[I[i + 1]], w[I[i + 2]]]; if (!Q[f[0]] || !Q[f[1]] || !Q[f[2]]) continue; f.forEach(function (x, j) { var s = vo[x] || (vo[x] = {}); s[f[(j + 1) % 3]] = s[f[(j + 2) % 3]] = 1; }); }
    var L = Object.keys(vo).map(function (x) { return [+x, Object.keys(vo[x]).map(Number), lisseE(li[1], li[2], P.getY(+x))]; });
    for (k = 0; k < li[0]; k++) { var R = L.map(function (l) { a.set(0, 0, 0); l[1].forEach(function (x) { a.add(Q[x]); }); return a.multiplyScalar(1 / l[1].length).sub(Q[l[0]]).multiplyScalar((li[3] && k % 2 ? -0.63 : 0.6) * l[2]).clone(); }); L.forEach(function (l, j) { Q[l[0]].add(R[j]); }); }
    for (i = 0; i < I.length; i += 3) { var x = w[I[i]], y = w[I[i + 1]], z = w[I[i + 2]]; if (!Q[x] || !Q[y] || !Q[z]) continue; a.subVectors(Q[y], Q[x]).cross(b.subVectors(Q[z], Q[x])); [x, y, z].forEach(function (q) { (N[q] || (N[q] = new V())).add(a); }); }
    Q.forEach(function (q, j) { var h = w[j]; if (h !== j) q.copy(Q[h]); var u = lisseE(li[1], li[2], P.getY(j)); if (N[h] && N[h].lengthSq() > 0) M[j].multiplyScalar(1 - u).addScaledVector(N[h].clone().normalize(), u).normalize(); });
  }
  function badgeDevant(m) {   /* badge du jean, debout : dessiné 5 mm en avant, le pli du tissu en marche ne le mange plus */
    var f = m.onBeforeCompile, k = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh) { f.call(this, sh); sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nif(aShW.y>0.0){vec4 qB=projectionMatrix*(mvPosition+vec4(0.0,0.0,0.005*(1.0-uShK),0.0));gl_Position.z=qB.z/qB.w*gl_Position.w;}'); };
    m.customProgramCacheKey = function () { return k.call(this) + '|badge'; }; m.needsUpdate = true;
  }
  /* début du geste (26 déc) : le haut du tube et le fond attendent que la cuisse se lève (x : début, y : 1 = tissu, 0 = peau) ; sinon le haut glissait tout de suite sous le fond et une marche faisait le tour du pantalon */
  var RETARD = 0.4;
  function jambeAssise(o, tissu) { var RET = { value: new T.THREE.Vector3(RETARD, tissu ? 1 : 0, /^sho_(badge|trait)$/.test(o.material.name) ? -0.2935 : 0) };   /* branche la forme sur un maillage déjà préparé par jambeForme */
    var m = o.material, f = m.onBeforeCompile, k = m.customProgramCacheKey, B = o.skeleton.bones, n = function (x) { return B.findIndex(function (b) { return b.name === x; }); }, LF = { value: n('os_bassin0') }, L = { value: new T.THREE.Vector4(n('os_jambe0'), n('os_jambe1'), n('os_cuisse0'), n('os_cuisse1')) };
    m.onBeforeCompile = function (sh) { f.call(this, sh); sh.uniforms.uShB = L; sh.uniforms.uShF = LF; sh.uniforms.uShR = RET; sh.uniforms.uShK = SHORT.k; sh.uniforms.uLev = /^sho_/.test(m.name) ? SHORT.lev : { value: 0 };
      sh.vertexShader = LEV + 'uniform vec4 uShB;uniform float uShF;uniform vec3 uShR;attribute vec3 aShJ;attribute vec3 aShC;attribute vec3 aShN;attribute vec3 aShW;attribute vec3 aShE;\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif(aShW.y==0.0&&aShW.x>0.5)objectNormal=normalize(mix(objectNormal,aShN,smoothstep(0.33,0.43,uShK)));').replace('#include <begin_vertex>', '#include <begin_vertex>\nif(aShW.y==0.0&&aShW.x>0.5)transformed+=smoothstep(0.33,0.43,uShK)*aShJ;transformed=leve(transformed,' + LEVW + 'transformed.y));')
        .replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\nmat4 shJ=getBoneMatrix(position.x<0.0055?uShB.x:uShB.y),shC=getBoneMatrix(position.x<0.0055?uShB.z:uShB.w);float shT=uShR.y*smoothstep(-0.345,-0.262,uShR.z<0.0?uShR.z:position.y),shK=mix(uShK,smoothstep(uShR.x*shT,1.0,uShK),shT)*aShW.y,shD=smoothstep(0.33,0.43,uShK);mat4 shF=mat4(1.0);float shG=shK;if(aShW.x>1.5){shF=getBoneMatrix(uShF);shJ=shF;shK=smoothstep(0.34,0.44,uShK);}if(shK>0.0)objectNormal=normalize(mix(objectNormal,(bindMatrixInverse*shJ*vec4(aShN,0.0)).xyz,shK));')
        .replace('#include <skinning_vertex>', '#include <skinning_vertex>\nif(aShW.x<1.5&&aShW.y>0.0&&dot(aShE,aShE)>0.5){mat4 shH=bindMatrixInverse*getBoneMatrix(uShF)*bindMatrix;float shL=length(aShE);vec3 shM=normalize(mat3(shH)*aShE);float shX=-dot(transformed-(shH*vec4(position,1.0)).xyz,shM)-(shL-1.0)+0.0030;transformed+=shM*(shX>0.003?shX:shX<-0.003?0.0:(shX+0.003)*(shX+0.003)/0.012)*(1.0-shK)*smoothstep(1.0003,1.0025,shL);}if(aShW.x>1.5)transformed=mix(transformed,(bindMatrixInverse*shC*vec4(aShE,1.0)).xyz,shG);if(shK>0.0){vec4 shP=aShW.x>1.5?shF*vec4(leve(mix(aShC,aShJ,shD),' + LEVW + 'mix(aShC.y,aShJ.y,shD))),1.0):mix(shJ*vec4(aShJ,1.0),shC*vec4(aShC,1.0),aShW.x);transformed=mix(transformed,(bindMatrixInverse*shP).xyz,shK);if(uShR.z<0.0)transformed+=4.0*uShK*(1.0-uShK)*vec3(0.0,0.005,0.015);vec3 shV=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);transformed.x+=shK*aShW.z*(1.0-smoothstep(0.10,0.50,(position.x<0.0055?-1.0:1.0)*shV.x/length(shV.xz)));}')
        /* mi-geste : le haut de la cuisse et le fond passent au même endroit et s'affichaient en hachures : le bas du tube est dessiné devant, son haut (qui se replie) derrière le fond. Le fond prend sa forme assise AVANT (0.33 à 0.43), sinon la peau du ventre sort */
        .replace('#include <project_vertex>', '#include <project_vertex>\nif(uShR.y>0.5&&aShW.y>0.0){float hv=smoothstep(-0.322,-0.306,uShR.z<0.0?uShR.z:position.y)*smoothstep(0.38,0.42,uShK),dv=aShW.x>1.5?0.012*smoothstep(0.02,0.10,uShK)*(1.0-smoothstep(0.70,0.84,uShK)):mix(0.007,-0.010,hv)*smoothstep(0.10,0.30,uShK)*(1.0-smoothstep(0.70,0.84,uShK));vec4 qD=projectionMatrix*(mvPosition+vec4(0.0,0.0,dv,0.0));vec4 qE=projectionMatrix*mvPosition;gl_Position.z+=(qD.z/qD.w-qE.z/qE.w)*gl_Position.w;}'); };
    m.customProgramCacheKey = function () { return k.call(this) + '|jambe'; }; m.needsUpdate = true;
  }
  /* POLO ASSIS (26 déc, « il faut tout redessiner ») : le fichier contient le polo DESSINÉ deux fois, debout et assis (forme « assis » de polo.py, mêmes points) ; ici on passe seulement de l'un à l'autre. Aucune déformation calculée dans l'appli. */
  /* 26 déc (demande utilisateur) : t-shirt RENTRÉ dans le jean : il s'affine juste au-dessus de la ceinture, ce qui est dessous n'est pas dessiné. Manches exclues. Aucun fichier en plus */
  function hautRentre(o) {
    var g = o.geometry, i = g.index.getX(0), a = 0, m = o.material, f = m.onBeforeCompile, k = m.customProgramCacheKey; for (var j = 0; j < 4; j++) if (/^os_(bras|avant|main|doigt|pouce)/.test(o.skeleton.bones[g.attributes.skinIndex.getComponent(i, j)].name)) a += g.attributes.skinWeight.getComponent(i, j); if (a > 0.5) return;
    m.onBeforeCompile = function (sh) { f.call(this, sh); sh.uniforms.uRen = SHORT.ren; sh.uniforms.uShK = SHORT.k; sh.uniforms.uLev = SHORT.lev;
      sh.vertexShader = 'uniform float uRen;uniform float uShK;uniform float uLev;varying float vRen;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRen=position.y-uLev*uShK;{vec2 e=normalize(position.xz-vec2(0.0055,0.034));transformed.xz-=e*uRen*0.0074*(1.0-smoothstep(-0.200,-0.168,vRen));}');
      sh.fragmentShader = 'uniform float uRen;varying float vRen;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif(uRen>0.5&&vRen<' + (m.name === 'hau_corps' ? '(uRen<0.9?-0.206:-0.216)' : '-0.2045') + ')discard;'); };
    m.customProgramCacheKey = function () { return k.call(this) + '|rentre' + (m.name === 'hau_corps'); }; m.needsUpdate = true;
  }
  /* CEINTURE ASSISE (26 déc) : avec le t-shirt la ceinture est basse, les cuisses la cachaient ; assise, elle glisse vers le haut le long du ventre (jean et short), le bas du t-shirt rentré suit ; le haut des jambes monte avec elle, sinon une fente s'ouvre au début du geste. SHORT.lev = hauteur, 0 sans t-shirt ou sous le polo */
  var LEV = 'uniform float uShK;uniform float uLev;vec3 leve(vec3 p,float w){float d=uLev*uShK*w;return vec3(0.0055+(p.x-0.0055)*(1.0+1.57*d),p.y+d,0.034+(p.z-0.034)*(1.0+1.35*d));}\n', LEVW = 'smoothstep(-0.300,-0.237,';
  function cordeAssise(o) {
    var m = o.material, f = m.onBeforeCompile, k = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh) { f.call(this, sh); sh.uniforms.uShK = SHORT.k; sh.uniforms.uLev = SHORT.lev; sh.vertexShader = LEV + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=leve(transformed,1.0);vCf=uv.x;').replace('#include <common>', '#include <common>\nvarying float vCf;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCf;').replace('#include <color_fragment>', '#include <color_fragment>\n{float cw=fwidth(vCf);diffuseColor.rgb*=1.0-0.26*(1.0-smoothstep(0.25,0.7,cw))*smoothstep(0.1,1.0,0.5+0.5*cos(6.28318*vCf));}'); };   /* fibres de la corde tressée (corde-short.py), effacées de loin */
    m.customProgramCacheKey = function () { return k.call(this) + '|corde'; }; m.needsUpdate = true;
  }
  function hautAssis(o) {
    var g = o.geometry, A = g.morphAttributes, m = o.material, f = m.onBeforeCompile, k = m.customProgramCacheKey; if (A.position && A.position[0]) { g.setAttribute('aAsP', A.position[0]); g.setAttribute('aAsN', A.normal[0]); g.morphAttributes = {}; } if (!g.attributes.aAsP) return; o.morphTargetInfluences = undefined; o.morphTargetDictionary = undefined;
    m.onBeforeCompile = function (sh) { f.call(this, sh); sh.uniforms.uShK = SHORT.k; sh.vertexShader = 'uniform float uShK;attribute vec3 aAsP;attribute vec3 aAsN;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal+uShK*aAsN);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=uShK*aAsP;'); };
    m.customProgramCacheKey = function () { return k.call(this) + '|assis'; }; m.needsUpdate = true;
  }
  /* TOUT BAS (short, pantalon, nouvelle tenue) : tubes = morceaux du tissu des jambes (même tableau de points), bords = ourlets. Rien d'autre à régler : il s'ajuste à la jambe */
  function basAssis(tubes, bords, poses, ample) {   /* poses : coutures et badge posés sur le tissu (jean) */
    var I = [], tr = function (o) { return Array.from(o.geometry.index.array); }; if (!tubes.length) return; tubes.forEach(function (o) { I = I.concat(tr(o)); }); var m0 = TIS.m, o0 = TIS.o; TIS.ht = null; if (ample === 1) { TIS.m = 0.012; TIS.o = 0.0155; TIS.b = 0.55; } else if (ample) { TIS.r = 1; TIS.m = 0.014; } TIS.s = ample === 1 ? 0.55 : ample ? 0.30 : 0;   /* s : part du bassin quand elle marche ; ample : 1 jean, 2 short bouffant, rien : tenue de Noël */   /* ample : jambe coupée droite (jean) : section en D, plus de marge sinon le genou plié la perce */
    var g0 = tubes[0].geometry, m = jambeForme(g0, I); basAttache(tubes[0]);
    if (ample) { var pf = g0.attributes.position, wf = g0.attributes.aShW, bf = 9, cf = [0, 0, 0], f, fo = []; for (f = 0; f < pf.count; f++) if (!wf.getY(f)) bf = Math.min(bf, pf.getY(f)); for (f = 0; f < pf.count; f++) if (!wf.getY(f) && pf.getY(f) < bf + 0.0006) { fo.push(f); cf[0] += pf.getX(f); cf[1] += pf.getZ(f); }
      var af = g0.attributes.aShJ, an = g0.attributes.aShN, mj = [0, 0, 0]; fo.forEach(function (f) { mj[0] += af.getX(f) / fo.length; mj[1] += af.getY(f) / fo.length; mj[2] += af.getZ(f) / fo.length; }); fo.forEach(function (f) { af.setXYZ(f, mj[0], mj[1], mj[2]); an.setXYZ(f, 0, -1, 0); pf.setX(f, cf[0] / fo.length); pf.setZ(f, cf[1] / fo.length); }); pf.needsUpdate = true; }   /* fond du pantalon : le dernier rang laissait un petit trou au centre, on voyait la peau (26 déc) */
    tubes.forEach(function (o) { ['aShJ', 'aShC', 'aShN', 'aShW', 'aShE', 'skinIndex', 'skinWeight'].forEach(function (k) { if (g0.attributes[k]) o.geometry.setAttribute(k, g0.attributes[k]); }); jambeAssise(o, 1); });
    bords.forEach(function (o) { var Y = o.geometry.attributes.position, J = tr(o); if (ample === 1) J = J.filter(function (x, i, A) { return Y.getY(A[i - i % 3]) < -0.25; });   /* passants de la ceinture : ils ne plient pas (jean haut : hors des mesures de la jambe, tout le calcul s'arrêtait) */ jambeForme(o.geometry, J, m, true); basAttache(o, true); jambeAssise(o, 1); });
    (poses || []).forEach(function (o) { TIS.e = /^sho_(badge|trait)$/.test(o.material.name) ? 0.0175 : 0; var Q = o.geometry.attributes.position, J = tr(o).filter(function (x, i, A) { return Q.getY(A[i - i % 3]) < -0.25; }); if (!J.length) return; jambeForme(o.geometry, J, m);   /* ceinture, bouton, poches : au-dessus des jambes, ils ne plient pas */ basAttache(o); jambeAssise(o, 1); if (TIS.e) badgeDevant(o.material); }); TIS.m = m0; TIS.o = o0; TIS.b = TIS.e = TIS.s = TIS.r = 0; TIS.q = null;
  }
  /* debout (marche, pas, pointe des pieds) : chaque point du tissu et de l'ourlet a les attaches de la jambe à sa hauteur. Avant, ourlet au tibia, tissu au bassin : chacun tournait à sa façon et le bas faisait une pointe */
  function basAttache(o, bord) {
    var TH = T.THREE, g = o.geometry, P = g.attributes.position, W = g.attributes.aShW, si = g.attributes.skinIndex.clone(), s0 = g.attributes.skinWeight, sw = new TH.BufferAttribute(new Float32Array(P.count * 4), 4), pas = 0.008, i, k; for (i = 0; i < P.count; i++) for (k = 0; k < 4; k++) sw.setComponent(i, k, s0.getComponent(i, k));   /* 26 déc : poids exacts ; sur 8 bits leur somme tombait à 99,6 % et des rangs entiers rentraient de 1 mm (bord du jean en marches d'escalier) */
   
    var L = [0, 1].map(function (c) { var j = T.root.getObjectByName('jambe' + c), q = jamB['jambe' + c].attributes, B = {}; for (i = 0; i < q.position.count; i++) { var h = Math.floor((q.position.getY(i) + 0.5) / pas), b = B[h] || (B[h] = {}); for (k = 0; k < 4; k++) { var w = q.skinWeight.getComponent(i, k), n = j.skeleton.bones[q.skinIndex.getComponent(i, k)].name; if (w) b[n] = (b[n] || 0) + w; } }
      Object.keys(B).forEach(function (h) { var s = 0, b = B[h]; for (var n in b) s += b[n]; for (n in b) b[n] /= s; }); return B; });
    var num = {}; o.skeleton.bones.forEach(function (b, i) { num[b.name] = i; });
    var ht = -9; if (!bord) for (i = 0; i < P.count; i++) if (W.getY(i)) ht = Math.max(ht, P.getY(i));   /* haut du tube : caché dans le tissu du ventre, il reste au bassin, sinon son bord ressort (marque pendant la marche) */
    if (TIS.s) { if (!bord && TIS.ht === null) TIS.ht = ht; ht = TIS.ht; }   /* jean : revers, coutures et badge gardent la MÊME attache que le tissu à leur hauteur, sinon le tissu passait devant le revers quand la jambe se lève (26 déc) */
    /* attache d'une hauteur : la jambe à cette hauteur, retenue par le bassin */
    var att = function (y, d) {
      if (TIS.s && y < -0.258) y = y < -0.314 ? -0.3365 : -0.258 - (y + 0.258) / -0.056 * 0.0785;   /* jean : revers rigide (attache de son milieu), il s'étirait de 31 % quand la jambe recule ; le tissu au-dessus absorbe */
      var B = L[d], f = (y + 0.5) / pas - 0.5, h = Math.floor(f), u = f - h, a = B[h] || B[h + 1], b = B[h + 1] || a, R = {}, nb = 'os_bassin' + d; if (!a) return null;
      Object.keys(a).forEach(function (n) { R[n] = a[n] * (1 - u); }); Object.keys(b).forEach(function (n) { R[n] = (R[n] || 0) + b[n] * u; });
      if (!bord || TIS.s) { var v = lisseE(SHORT.att[0], ht - SHORT.att[1], y); Object.keys(R).forEach(function (n) { R[n] *= 1 - v; }); R[nb] = (R[nb] || 0) + v; }
      if (TIS.s) { Object.keys(R).forEach(function (n) { R[n] *= 1 - TIS.s; }); R[nb] = (R[nb] || 0) + TIS.s; }   /* jean ample : ne suit la jambe qu'en partie, sinon le bas large fait une aile en marchant */
      return R; };
    var bdg = /^sho_(badge|trait)$/.test(o.material.name);   /* badge : rigide, d'un seul bloc (hauteur de son centre) ; point par point, le sourire s'enfonçait dedans */
    for (i = 0; i < P.count; i++) { if (!W.getY(i)) continue; var R = att(bdg ? -0.2935 : P.getY(i), P.getX(i) < 0.0055 ? 0 : 1); if (!R) continue;
      /* short (26 déc) : les deux jambes étaient coupées net au milieu ; quand l'une recule, l'autre restait devant son revers. À l'entrejambe le tissu suit les deux jambes à parts égales, de moins en moins vers les côtés et vers le revers */
      if (TIS.r && !bord) { var cx = P.getX(i) - 0.0055, wm = 0.5 * (1 - lisseE(0, 0.09, Math.abs(cx))) * lisseE(-0.340, -0.318, P.getY(i)), R2 = wm > 0.001 ? att(P.getY(i), cx < 0 ? 1 : 0) : null;
        if (R2) { var RM = {}, bs = 'os_bassin' + (cx < 0 ? 0 : 1), pl = function (S, f) { Object.keys(S).forEach(function (n) { var v = S[n] * f, c = n.slice(-1); if (n.indexOf('os_bassin') === 0) RM[bs] = (RM[bs] || 0) + v; else if (/^os_(jambe|pied)/.test(n)) { RM[n] = (RM[n] || 0) + v * (1 - 2 * wm); RM['os_cuisse' + c] = (RM['os_cuisse' + c] || 0) + v * 2 * wm; } else RM[n] = (RM[n] || 0) + v; }); }; pl(R, 1 - wm); pl(R2, wm); R = RM; } }
      var N = Object.keys(R).filter(function (n) { return num[n] !== undefined; }).sort(function (x, y) { return R[y] - R[x]; }).slice(0, 4), s = N.reduce(function (x, n) { return x + R[n]; }, 0); if (!s) continue;
      for (k = 0; k < 4; k++) { si.setComponent(i, k, N[k] ? num[N[k]] : 0); sw.setComponent(i, k, N[k] ? R[N[k]] / s : 0); } }
    g.setAttribute('skinIndex', si); g.setAttribute('skinWeight', sw);
  }
  /* manchette redessinée : sa face extérieure, un peu avancée, seulement sur les pixels du bras (bit 2) : la peau du poignet plié ne ressort plus, le doudou reste devant */
  function gantDevant(m, man) {   /* man : manche de Noël (la fourrure du poignet et le bras du doudou ressortaient dans le pli) ; son bout, sous la fourrure, n'est pas redessiné */
    var a = m.material, b = a.clone(), o; b.onBeforeCompile = function (sh) { a.onBeforeCompile.call(this, sh); sh.uniforms.uGvA = man ? GANT.avN : GANT.av; if (man) { sh.uniforms.uGvY = GANT.yN; sh.fragmentShader = 'uniform float uGvY;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'if(vDoY<uGvY)discard;\n#include <opaque_fragment>'); } sh.vertexShader = 'uniform float uGvA;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 qG=projectionMatrix*(mvPosition+vec4(0.0,0.0,uGvA,0.0));gl_Position.z=qG.z/qG.w*gl_Position.w;}'); };
    b.customProgramCacheKey = function () { return a.customProgramCacheKey() + '|gdev' + (man ? 'N' : ''); }; b.side = T.THREE.FrontSide; b.depthWrite = false; b.stencilWrite = true; b.stencilWriteMask = 0; b.stencilFuncMask = man ? 18 : 2; b.stencilRef = 2; b.stencilFunc = 514;
    o = new T.THREE.SkinnedMesh(m.geometry, b); o.name = m.name + '_gdev'; o.frustumCulled = false; o.renderOrder = man ? 1.03 : a.name === 'gan_fil' ? 1.08 : 1.07;   /* coutures après la manchette, sinon elle les cache */ o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.scale.copy(m.scale); o.bind(m.skeleton, m.bindMatrix); m.parent.add(o); (man ? GANT.devN : GANT.dev).push(o);
  }
  function geste(c) { return Math.max(S.yE ? S.yE[c] : 0, c && S.tet && S.tet.on ? lisse(S.tet.W) : 0); }   /* mains au visage, jointes, ou à la tétine */
  function gantMaj() {
    var g = accObj.gan, on = !!(g && g.visible && !(accObj.noe && accObj.noe.visible)); gantPrep();
    [0, 1].forEach(function (c) { GANT.pli.value[c] = !on ? 0 : Math.max(!c && S.dou && S.dou.on ? GANT.plie * lisse(S.dou.W) : 0, S.vE ? GANT.plV * S.vE[c] : 0, S.yE ? (S.bU ? GANT.plB : GANT.plY) * S.yE[c] : 0); }); GANT.dev.forEach(function (o) { o.visible = Math.max(GANT.pli.value[0], GANT.pli.value[1], geste(0), geste(1)) > 0.02; }); if (!on) return;   /* bras du doudou, mains sur le ventre, câlin : ailleurs la manchette d'un bloc avec la main tombe juste */
    GANT.av.value = Math.max(geste(0), geste(1)) > 0.02 && !(S.dou && S.dou.on) ? 0.012 : 0.027;   /* plus : une strie près du pouce */
    GANT.gros.value = [0, 1].map(function (c) { return Math.max(!c && S.dou && S.dou.on ? GANT.grD * lisse(S.dou.W) : 0, S.yE ? (S.bU ? GANT.grB : GANT.grY) * S.yE[c] : 0, S.vE ? GANT.grV * S.vE[c] : 0, c && S.tet && S.tet.on ? GANT.grT * lisse(S.tet.W) : 0); });
  }
  var CACHE = { doB: { value: -0.12 }, poiN: 1, doD: -0.25 /* bras du doudou plié : le pli de la manche se retourne, sa doublure blanche faisait une déchirure */, col: { value: [0.05, 0.05] }, colD: [0.05, 0, 0.04], pou: { value: 0 }, feu: { value: [0.50, 1.18, 0.34] }, feB: { value: [0, 0, 0] }, man: { value: 0 }, b: [], gn: 6, leveN: -0.03, reposN: -0.08, omG: { value: { x: 0.2, y: 0.75, z: 0.75, w: 0 } }, ga: { value: [0, 0] },    
      fv: [{ value: 0 }, { value: 0 }], fvL: { value: [0.08, 0.13] } };   /* fv (faim, mains sur le ventre) : le haut du bras se fond dans le corps au lieu d'y faire une marque sombre */
  /* 23 déc (demande utilisateur) : la feuille n'était pas animée. Brise douce (une bouffée, puis une pause où elle ne fait que respirer) + rebond à ressort quand la patate monte ou descend (saut, fête). Calcul minuscule, fait par la carte graphique ; tête et corps ne bougent pas. */
  var FEUILLE = { d: 4.2, pause: [2.5, 5], a: 0.13, tige: 0.05, hz: 0.6, calme: 0.025, k: 260, c: 7, g: 0.3, max: 0.3, tri: [-0.1, -0.72, -0.6], triD: 1.6, triB: 0.4 }, feu = { tr: 0, t: 0, n: 1, ph: 0, x: 0, v: 0, y: null, vy: 0, on: true };
  /* 23 déc (demande utilisateur) : respiration par le VENTRE. Corps entier qui grossit = refusé (« un ballon », la tête gonflait). Le ventre se gonfle un peu (l = largeur, a = vers l'avant), puis tout ce qui est au-dessus (visage, épaules, feuille) est soulevé en bloc (h), sans changer de forme ; pieds fixes.
     Calcul fait par la carte graphique, le même pour TOUTES les pièces (peau, bras, habits, yeux), sinon elles se décaleraient : il est mis dans three.js (project_vertex) et lit SOUF, objet partagé par toutes les matières. SOUF : x = ventre, y = hauteur du corps (saut), z = soulèvement. */
  var SOUFFLE = { p: 4.4, i: 0.4, e: 0.5, l: 0.03, a: 0.05, h: 0.009, ret: 0.2 }, SOUF = { x: 0, y: 0, z: 0 };   /* p = durée d'un souffle (s) ; i, e = part de l'inspiration et de l'expiration ; ret = retard des épaules sur le ventre */
  function souffleMat(THREE) {
    var C = THREE.ShaderChunk, f = function (v) { return v.toFixed(4); };
    if (C.project_vertex.indexOf('uSouf') < 0) {
      C.common = 'uniform vec3 uSouf;\n' + C.common;
      C.project_vertex = C.project_vertex.replace('gl_Position = projectionMatrix', '{vec3 sW=(modelMatrix*vec4(transformed,1.0)).xyz;float sY=sW.y-uSouf.y,sV=uSouf.x*smoothstep(0.06,0.17,-sY)*smoothstep(-0.38,-0.24,sY);mvPosition.xyz+=mat3(viewMatrix)*vec3((sW.x-0.0055)*' + f(SOUFFLE.l) + '*sV,' + f(SOUFFLE.h) + '*uSouf.z*smoothstep(-0.36,-0.08,sY),max(0.0,sW.z)*' + f(SOUFFLE.a) + '*sV);}\ngl_Position = projectionMatrix');
    }
    THREE.ShaderLib.physical.uniforms.uSouf = { value: SOUF };
  }
  function souffle(t) { var f = (t % SOUFFLE.p) / SOUFFLE.p, x = f < SOUFFLE.i ? f / SOUFFLE.i : Math.max(0, 1 - (f - SOUFFLE.i) / SOUFFLE.e); return x * x * (3 - 2 * x); }
  function tristeTenue() { var a = S.acts.expr_tristesse; return !!(S.tenir === 'expr_tristesse' && S.tenu === 'expr_tristesse' && a && a.time > 0.25); }   /* jauge basse, ou l'autre va mal (consoler) ; pas la faim seule : larmes et feuille qui retombe */
  function feuilleMaj(dt, y) {
    if (CACHE.pou.value || !dt) return;   /* bonnet de Noël : feuille cachée */
    var F = FEUILLE, u = CACHE.feB.value, e = 0;
    if (feu.n > 0) { if ((feu.n -= dt) <= 0) { feu.t = 0; feu.on = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches); } }
    else { feu.t += dt; e = Math.sin(Math.PI * Math.min(1, feu.t / F.d)); e *= e; if (feu.t >= F.d) feu.n = rnd(F.pause[0], F.pause[1]); }
    feu.ph += dt; var o = 6.2832 * F.hz * feu.t, p = feu.ph, s = feu.on ? 1 : 0;
    var vy = feu.y === null ? 0 : (y - feu.y) / dt; feu.y = y; feu.vy += (vy - feu.vy) * Math.min(1, dt * 25);
    var but = Math.max(-F.max, Math.min(F.max, -feu.vy * F.g)); if (Math.abs(but) < 0.01) but = 0;   /* la respiration ne compte pas */
    for (var q = Math.max(1, Math.ceil(dt * 90)), h = dt / q, i = 0; i < q; i++) { feu.v += ((but - feu.x) * F.k - feu.v * F.c) * h; feu.x += feu.v * h; }
    feu.x = Math.max(-F.max, Math.min(F.max, feu.x));
    feu.tr = tristeTenue() ? Math.min(1, feu.tr + dt / F.triD) : Math.max(0, feu.tr - dt / F.triD); var tr = feu.tr * feu.tr * (3 - 2 * feu.tr);   /* triste (demande utilisateur) : les feuilles retombent, la tige penche (tri = tige, gauche, droite), brise plus faible (triB) ; tout se redresse ensuite */
    s *= 1 - (1 - F.triB) * tr;
    u[0] = tr * F.tri[0] + s * (e * F.tige * Math.sin(o - 0.5) + 0.006 * Math.sin(p * 1.1));
    u[1] = tr * F.tri[1] + s * (e * F.a * Math.sin(o) + F.calme * Math.sin(p * 1.5)) + feu.x;
    u[2] = tr * F.tri[2] + s * (e * F.a * 0.85 * Math.sin(o - 0.9) + F.calme * Math.sin(p * 1.3 + 1.2)) + feu.x * 0.9;   /* les deux feuilles jamais tout à fait ensemble */
  }
  function cachePousse(m) {   /* 22 déc (demande utilisateur) : bonnet de Noël porté = pousse et feuilles cachées (tout ce qui dépasse du haut de la tête, 0.324, est dans le bonnet ou au-dessus) */
    var f = m.onBeforeCompile, k = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh) { f.call(this, sh); sh.uniforms.uPou = CACHE.pou; sh.uniforms.uFeu = CACHE.feu; sh.uniforms.uFeB = CACHE.feB;
      /* balancement (feuilleMaj) : la tige penche depuis le haut de la tête (y 0.322, qui ne bouge pas), chaque feuille tourne autour du haut de la tige, de plus en plus vers la pointe. uFeB = tige, feuille gauche, feuille droite (radians, + = pointe qui monte) */
      sh.vertexShader = 'uniform vec3 uFeB;vec2 feR(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat feF=0.0,feT=0.0;if(position.y>0.322){vec2 fq=position.xy-vec2(0.0053,0.365);feF=(fq.x<0.0?-uFeB.y:uFeB.z)*smoothstep(0.01,0.19,length(fq))*step(0.345,position.y);feT=uFeB.x*smoothstep(0.322,0.37,position.y);objectNormal.xy=feR(objectNormal.xy,feF+feT);}')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nif(position.y>0.322){vec2 fj=vec2(0.0053,0.365),fb=vec2(0.0053,0.322);transformed.xy=fb+feR(fj+feR(transformed.xy-fj,feF)-fb,feT);}');
      /* 23 déc (demande utilisateur) : feuille trop pâle (peinte en olive terne dans le modèle, la lumière n'y est pour rien). Vert franc sur les seuls pixels verts du haut de la tête (fe), tige un peu plus foncée ; le liseré orangé de la peau y devient vert clair */
      sh.fragmentShader = 'uniform float uPou;uniform vec3 uFeu;float fe=0.0;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfe=smoothstep(0.29,0.31,vOP.y)*smoothstep(0.85,1.2,vColor.g/max(vColor.r,0.001));diffuseColor.rgb*=mix(vec3(1.0),uFeu*mix(0.8,1.0,smoothstep(0.34,0.38,vOP.y)),fe);')
        .replace('outgoingLight+=vec3(1.0,0.74,0.52)*rim', 'outgoingLight+=mix(vec3(1.0,0.74,0.52),vec3(0.35,0.80,0.15),fe)*rim')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(uPou>0.5&&vOP.y>0.322)discard;'); };
    m.customProgramCacheKey = function () { return k.call(this) + '|pousse'; };
  }
  /* COUVERTURE (24 déc) : jusqu'où un habit descend sur les bras et les jambes, lu dans son propre fichier (rien à régler pour une nouvelle tenue). Milieu du revers s'il en a un (pièce courte au bout), sinon l'ourlet. null = ne couvre pas ce membre */
  function couvre(o) {
    if (!o || !o.visible) return { b: null, j: null }; if (o.userData.couvre) return o.userData.couvre; var L = { b: {}, j: {} }, R = {};
    o.traverse(function (m) {
      if (!m.isSkinnedMesh) return; var g = m.geometry, I = g.index, P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, B = m.skeleton.bones.map(function (b) { return /^os_(bras|avant|main|doigt|pouce)/.test(b.name) ? 'b' : /^os_(cuisse|jambe|pied)/.test(b.name) ? 'j' : ''; }), n = I ? I.count : P.count, k = m.material.name;
      for (var q = 0; q < n; q++) { var i = I ? I.getX(q) : q, w = { b: 0, j: 0 }, y = P.getY(i); for (var c = 0; c < 4; c++) { var z = B[si.getComponent(i, c)]; if (z) w[z] += sw.getComponent(i, c); } ['b', 'j'].forEach(function (z) { if (w[z] > 0.5) { var e = L[z][k] = L[z][k] || [9, -9]; if (y < e[0]) e[0] = y; if (y > e[1]) e[1] = y; } }); }
    });
    ['b', 'j'].forEach(function (z) { var e = Object.keys(L[z]).map(function (k) { return L[z][k]; }).sort(function (x, y) { return x[0] - y[0]; }); R[z] = !e.length ? null : e.length > 1 && e[0][1] - e[0][0] < 0.08 ? (e[0][0] + e[0][1]) / 2 : e[0][0]; });
    return o.userData.couvre = R;
  }
  function couvert(z) { var y = null; Object.keys(CAT).forEach(function (k) { if (!/^(hauts|bas|combi)$/.test(CAT[k].fam)) return; var c = couvre(accObj[k])[z]; if (c !== null && (y === null || c < y)) y = c; }); return y; }   /* le plus bas des habits portés */
  /* RÈGLE D'OR (25 déc) : le corps est TOUJOURS entier et identique sous les tenues : ni coupé, ni aminci, ni renvoyé derrière le tissu. S'il dépasse, c'est le vêtement qu'on change (suitBras, netTissu : manche ; poignetMoufle : moufle ; suitPied : chaussure). Ici : seulement le haut du bras fondu dans le corps, sans manche (faim, mains sur le ventre) */
  function cachePeau(m, nom) {
    if (!/^bras/.test(nom)) return; var f = m.onBeforeCompile, k = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = function (sh) { f(sh); sh.uniforms.uFv = CACHE.fv[+nom.slice(-1)]; sh.uniforms.uFvL = CACHE.fvL; sh.fragmentShader = 'uniform float uFv;uniform vec2 uFvL;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a*=mix(1.0,smoothstep(uFvL.x,uFvL.y,-vOP.y),uFv);'); };
    m.customProgramCacheKey = function () { return k() + '|fonduB'; };
  }
  /* 22 déc (demande utilisateur) : main sur le ventre, l'avant-bras et la main s'allongent (FAIM.av / ma) et la manchette du gant s'étirait entre les deux : le temps du geste, elle suit seulement la main ; au repos assis, à moitié (gr), sinon elle s'écrase au poignet plié */
  /* pli de la manchette (24 déc) : le bas suit la main, le bord du haut suit l'avant-bras en pivotant autour du poignet : ni étirée ni ouverte comme un anneau quand le poignet se plie */
  var PLI = '\n#ifdef USE_SKINNING\n{int plC=position.x<0.0055?0:1;float plS=(plC==0?uPlO.x:uPlO.y)*(1.0-smoothstep(uPlB.x,uPlB.y,dot(position-uPlA[plC],uPlD[plC])));if(plS>0.0){mat4 plM=getBoneMatrix(plC==0?uGaB.x:uGaB.z),plH=getBoneMatrix(plC==0?uGaB.y:uGaB.w);vec4 plW=vec4(uPlW[plC],1.0);plM[3].xyz+=(plH*plW).xyz-(plM*plW).xyz;boneMatX+=(plM-boneMatX)*plS;boneMatY+=(plM-boneMatY)*plS;boneMatZ+=(plM-boneMatZ)*plS;boneMatW+=(plM-boneMatW)*plS;}}\n#endif';
  function manchette(o) {
    if (!o.isSkinnedMesh) return; var m = o.material, f = m.onBeforeCompile, k = m.customProgramCacheKey, B = o.skeleton.bones, n = function (x) { return B.findIndex(function (b) { return b.name === x; }); };
    var L = { value: new T.THREE.Vector4(n('os_avant0'), n('os_main0'), n('os_avant1'), n('os_main1')) };
    m.onBeforeCompile = function (sh) { f.call(this, sh); sh.uniforms.uGaB = L; sh.uniforms.uGaE = CACHE.ga; netGants(sh, o);
      sh.vertexShader = 'uniform vec4 uGaB;uniform vec2 uGaE;\n' + sh.vertexShader.replace('#include <skinbase_vertex>', '#include <skinbase_vertex>\n' + ['x', 'y', 'z', 'w'].map(function (c) { var M = 'boneMat' + c.toUpperCase(), i = 'skinIndex.' + c; return 'if(abs(' + i + '-uGaB.x)<0.5)' + M + '+=(getBoneMatrix(uGaB.y)-' + M + ')*uGaE.x;else if(abs(' + i + '-uGaB.z)<0.5)' + M + '+=(getBoneMatrix(uGaB.w)-' + M + ')*uGaE.y;'; }).join('\n') + PLI); sh.uniforms.uPlA = { value: GANT.A.map(function (x) { return x.value; }) }; sh.uniforms.uPlD = { value: GANT.D.map(function (x) { return x.value; }) }; sh.uniforms.uPlW = { value: GANT.W }; sh.uniforms.uPlB = GANT.b; sh.uniforms.uPlO = GANT.pli; sh.uniforms.uPlH = GANT.cp; sh.uniforms.uPlE = GANT.gros; if (/^gan_(poignet|fil)$/.test(m.name)) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{int plC=position.x<0.0055?0:1;vec3 plR=position-uPlA[plC];float plL=dot(plR,uPlD[plC]);plR-=uPlD[plC]*plL;transformed+=plR*(plC==0?uPlE.x:uPlE.y)*(1.0-smoothstep(uPlB.x,uPlB.y+0.02,plL));}'); sh.vertexShader = 'uniform vec2 uPlE;uniform vec2 uPlH;uniform vec3 uPlA[2];uniform vec3 uPlD[2];uniform vec3 uPlW[2];uniform vec2 uPlB;uniform vec2 uPlO;\n' + sh.vertexShader; if (m.name === 'gan_poignet') sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nif((position.x<0.0055?uPlH.x:uPlH.y)>0.5)gl_Position=vec4(2.0,2.0,2.0,1.0);'); };
    m.customProgramCacheKey = function () { return k.call(this) + '|manchette9' + (m.name === 'gan_poignet' ? 'P' : m.name === 'gan_fil' ? 'F' : ''); }; m.needsUpdate = true;
  }
  function cacheMaj() { SHORT.k.value = SHORT.f * lisse(Math.min(1, S.aT || 0)); SHORT.avC.value = (accObj.sho && accObj.sho.visible && [shoV.jea, shoV.jeaT, shoV.jeaN].indexOf(accObj.sho) < 0) || (accObj.noe && accObj.noe.visible) ? 0 : 0.020; /* pantalon long : la chaussure passerait devant l'ourlet */ DOU.dev.value = (accObj.sho && accObj.sho.visible) || (accObj.noe && accObj.noe.visible) ? DOU.devA * lisse(Math.min(1, S.aT || 0)) : 0; if (accObj.noe) noelPochoir(); var v = function (k) { return accObj[k] && accObj[k].visible ? 1 : 0; }; var no = v('noe'); var yb = couvert('b'); CACHE.man.value = yb === null ? 0 : 1;
    var dN = no && S.dou && S.dou.on ? 1 : 0; GANT.cp.value = [0, 1].map(function (c) { return !no || (S.aT && lisse(S.aT) * MB[c].rm > 0.15 && !(dN && !c) && !(S.tet && S.tet.on && c)) ? 0 : 1; }); poignetMoufle(no && v('gan')); GANT.devN.forEach(function (o) { o.visible = dN > 0; }); if (GANT.floc) GANT.floc.renderOrder = dN ? 1.035 : 1;   /* flocons dessinés après la manche redessinée */
     CACHE.doB.value = no && S.dou && S.dou.on ? CACHE.doD : -0.12; CACHE.pou.value = v('bon') && accObj.bon === accV.bno ? 1 : 0;    /* tournée : seul le bout de l'épaule se fond (plus bas, on voyait le décor à travers le bras) */
    if (!CACHE.b.length) CACHE.b = [T.root.getObjectByName('bras0'), T.root.getObjectByName('bras1')];
    var VE = S.jo ? null : S.vE;   /* console tenue : vraie profondeur */
    [0, 1].forEach(function (c) { var b = CACHE.b[c]; CACHE.ga.value[c] = Math.max(S.yE ? S.yE[c] : 0, S.vE ? (no ? Math.min(1, S.vE[c] * CACHE.gn) : S.vE[c]) : 0);
      var f = CACHE.fv[c].value = VE && !CACHE.man.value ? VE[c] : 0, m = b && b.material; if (m) { m.blending = f || (!c && douFondu()) ? 5 : 1; m.blendSrcAlpha = 201; m.blendDstAlpha = 205; } }); }   /* 5 = mélange réglé à la main : fondu sans changer l'ordre du dessin */
  /* BRAS ARTICULÉ (applaudir) : dans le maillage, les attaches du coude et du poignet se chevauchent (pli étalé sur la moitié du bras) : pas d'avant-bras droit, le bras ondulait (« serpent élastique », refusé).
     Ici, seulement pendant le geste, trois morceaux droits calculés dans le shader : bras (allongé kb), avant-bras (allongé ka), main d'un bloc avec ses doigts ; pli court au coude (rc) et au poignet (rp) ; dp (par main) : à droite, paume visible, le vrai poignet est avant l'os de la main (la base du pouce est au-dessus) : sinon l'allongement de l'avant-bras tirait la base du pouce en pointe. on = 0 : attaches normales. */
  var EPAC = [0.666, 0.234, 0.087];   /* couleur du corps à l'attache du bras */
  var NET = { rc: 0.014, rp: 0.014, lp: 0.03, cp: 0.018,   /* po (réglage de chaque bras) = creux du poignet comblé, d'un seul côté (tout autour, la main gonflait et paraissait tournée : refusé), sur la longueur lp, centré à cp avant l'os de la main ; fi = haut du bras affiné. Ne jamais changer l'épaisseur par eb/ea : l'échelle des os déplace aussi la main */ dp: [0.045, 0.045], lum: [0.32, 0.03, 0.13], main: 0.25, fondu: [0.035, 0.11] };   /* lum : la peau prend la lumière du corps à l'attache (1 jusqu'à lum[1], puis lum[0] après lum[2], distance depuis l'épaule) : sinon l'épaule est un moignon pâle posé dessus */
  function netMaj() { [0, 1].forEach(function (d) { var net = NETS[d]; if (!net) return; var ne = S.bU && S.yE ? S.yE[d] : 0; net.uNet.value = lisseE(0, 0.3, ne); net.uNq.value = lisseE(0.6, 0.95, ne); /* le fondu attend que le bras soit devant le corps */ if (ne) { var nr = d ? BRAVO.b1 : BRAVO.b0; net.uNk.value.set(1 + (nr.kb - 1) * ne * ne * ne, 1 + (nr.ka - 1) * ne * ne * ne); net.uNr.value.set(NET.rc, NET.rp, NET.dp[d]); net.uNl.value.fromArray(NET.lum); net.uNg.value.set((nr.po || 0) * ne, NET.lp, NET.cp, (nr.fi || 0) * ne); net.uNf.value.set(NET.fondu[0], NET.fondu[1], NET.main); } }); }   /* avant tout dessin : la manche est dessinée AVANT la peau */
  var NETS = [null, null];   /* pliage de chaque bras : la peau et la manche posée dessus le partagent */
  function brasNet(o, d) {
    var TH = T.THREE, sk = o.skeleton, ix = function (n) { return sk.bones.findIndex(function (b) { return b.name === n + d; }); }, bp = function (k) { return new TH.Vector3().setFromMatrixPosition(sk.boneInverses[k].clone().invert()); };
    var i = ['os_bras', 'os_avant', 'os_main', 'os_doigt0_', 'os_doigt1_', 'os_doigt2_', 'os_pouce'].map(ix); if (i.some(function (k) { return k < 0; })) return null;
    var A = bp(i[0]), E = bp(i[1]), W = bp(i[2]);
    return { uNet: { value: 0 }, uNq: { value: 0 }, uNg: { value: new TH.Vector4(0, 0.03, 0.05, 0) }, uNk: { value: new TH.Vector2(1, 1) }, uNr: { value: new TH.Vector3(NET.rc, NET.rp, NET.dp[d]) }, uNl: { value: new TH.Vector3().fromArray(NET.lum) }, uNf: { value: new TH.Vector3(NET.fondu[0], NET.fondu[1], NET.main) }, uNi: { value: i }, uNs: { value: A }, uNe: { value: E }, uNw: { value: W }, uNa: { value: E.clone().sub(A).normalize() }, uNb: { value: W.clone().sub(E).normalize() } };
  }
  var NET_D = 'uniform float uNet;uniform float uNq;uniform vec4 uNg;uniform vec3 uNl;uniform vec3 uNf;varying float vNf;uniform vec2 uNk;uniform vec3 uNr;uniform float uNi[7];uniform vec3 uNs;uniform vec3 uNe;uniform vec3 uNw;uniform vec3 uNa;uniform vec3 uNb;\n',
    NET_B = '#include <skinbase_vertex>\n#ifdef USE_SKINNING\nvec3 nP=(bindMatrix*vec4(position,1.0)).xyz;mat4 n1=getBoneMatrix(uNi[0]),n2=getBoneMatrix(uNi[1]),n3=mat4(0.0);float nH=0.0;{vec4 si=vec4(skinIndex);for(int j=2;j<7;j++){vec4 q=step(abs(si-vec4(uNi[j])),vec4(0.5))*skinWeight;float w=q.x+q.y+q.z+q.w;if(w>0.0){n3+=w*getBoneMatrix(uNi[j]);nH+=w;}}}' +
      'n3+=max(1.0-nH,0.0)*getBoneMatrix(uNi[2]);float nE=smoothstep(-uNr.x,uNr.x,dot(nP-uNe,normalize(uNa+uNb))),nW=max(smoothstep(-uNr.y,uNr.y,dot(nP-uNw,uNb)+uNr.z),smoothstep(0.35,0.85,nH));float nA=dot(nP-uNs,uNa),nB=dot(nP-uNe,uNb),nL=length(uNw-uNe),nC0=nL-uNr.z,nO=nB<0.0?nB*(uNk.x-1.0):min(nB,nC0)*nL*(uNk.y-1.0)/nC0;' +
      'mat4 nM=n1*((1.0-nE)*(1.0-nW))+n2*(nE*(1.0-nW))+n3*nW;{vec3 nR=nP-uNe-uNb*nB;float nG=(nB-nL+uNg.z)/uNg.y;float nI=max(0.0,nR.z/max(length(nR),0.0001));nP+=nR*(uNg.x*exp(-nG*nG)*nI*nI-uNg.w*(1.0-smoothstep(-0.03,0.04,nB)));}vec3 nF;{vec4 a=n1*vec4(nP+uNa*max(nA,0.0)*(uNk.x-1.0),1.0),b=n2*vec4(nP+uNb*nO,1.0),c=n3*vec4(nP,1.0);nF=(bindMatrixInverse*((a*(1.0-nE)+b*nE)*(1.0-nW)+c*nW)).xyz;}\n#endif',
    NET_N = '#include <skinnormal_vertex>\n#ifdef USE_SKINNING\n{vec3 nn=(bindMatrixInverse*nM*bindMatrix*vec4(normal,0.0)).xyz;vNf=mix(1.0,smoothstep(uNf.x,uNf.y,nA),uNq);float nS=mix(uNl.x,1.0,1.0-smoothstep(uNl.y,uNl.z,nA));vec3 nC=normalize((nF-vec3(0.0055,0.0,0.0))/vec3(0.096,0.16,0.084));nn=mix(normalize(nn),nC,mix(nS,uNf.z,nW));objectNormal=normalize(mix(normalize(objectNormal),normalize(nn),uNet));}\n#endif',
    NET_S = '#include <skinning_vertex>\n#ifdef USE_SKINNING\ntransformed=mix(transformed,nF,uNet);\n#endif';
  /* même pliage pour un tissu posé sur le bras (il copie les attaches de la peau) ; la part liée à la main (bout de manche, fourrure) reste guidée par suitMain */
  var NET_TN = '#include <skinnormal_vertex>\n#ifdef USE_SKINNING\nobjectNormal=normalize(mix(normalize(objectNormal),normalize((bindMatrixInverse*nM*bindMatrix*vec4(normal,0.0)).xyz),uNet*(1.0-nH)));\n#endif', NET_TS = NET_S.replace('uNet)', 'uNet*(1.0-nH))'), NET_TB = NET_B.replace('nW=max(smoothstep(-uNr.y,uNr.y,dot(nP-uNw,uNb)+uNr.z),smoothstep(0.35,0.85,nH));', 'nW=0.0;').replace('min(nB,nC0)*nL*(uNk.y-1.0)/nC0', 'nB*(uNk.y-1.0)');
  function netTissu(sh, o, d) { var b = T.root.getObjectByName('bras' + d); if (!b) return; var N = NETS[d] || (NETS[d] = brasNet(b, d)), L = brasNet(o, d); if (!N || !L) return; for (var k in N) sh.uniforms[k] = k === 'uNi' ? L[k] : N[k]; sh.vertexShader = NET_D + sh.vertexShader.replace('#include <skinbase_vertex>', NET_TB).replace('#include <skinnormal_vertex>', NET_TN).replace('#include <skinning_vertex>', NET_TS); }
  /* moufles : les deux mains sont dans le même maillage, chaque point prend le pliage de SON bras, main comprise (la peau passait par-dessus la manchette en applaudissant) */
  function netGants(sh, o) {
    var L = [brasNet(o, 0), brasNet(o, 1)], N = [0, 1].map(function (d) { var b = T.root.getObjectByName('bras' + d); return b && (NETS[d] || (NETS[d] = brasNet(b, d))); }), V = {}; if (!L[0] || !L[1] || !N[0] || !N[1]) return;
    var D = 'varying float vNf;', C = '', B = NET_B.replace('#include <skinbase_vertex>', '').replace('nW=max(smoothstep(-uNr.y,uNr.y,dot(nP-uNw,uNb)+uNr.z),smoothstep(0.35,0.85,nH));', 'nW=' + (/^gan_(poignet|fil)$/.test(o.material.name) ? 'step(0.0,dot(nP-uNw,uNb));' : '1.0;')).replace('min(nB,nC0)*nL*(uNk.y-1.0)/nC0', 'nL*(uNk.y-1.0)').replace('nB<0.0?nB*(uNk.x-1.0):', '').replace('vec4(nP+uNb*nO,1.0)', 'vec4(nP+uNb*(nO-uNt.y*(uNk.y-1.0)),1.0)'),   /* la manchette garde sa longueur : droite dans l'axe de l'avant-bras, la moufle tourne avec la main */
      ty = { uNet: 'float', uNq: 'float', uNg: 'vec4', uNk: 'vec2', uNr: 'vec3', uNs: 'vec3', uNe: 'vec3', uNw: 'vec3', uNa: 'vec3', uNb: 'vec3' };
    Object.keys(ty).forEach(function (k) { D += 'uniform ' + ty[k] + ' ' + k + 'G0;uniform ' + ty[k] + ' ' + k + 'G1;'; [0, 1].forEach(function (d) { sh.uniforms[k + 'G' + d] = N[d][k]; }); C += ty[k] + ' ' + k + '=position.x<0.0055?' + k + 'G0:' + k + 'G1;'; });
    D += 'uniform float uNiG[14];'; sh.uniforms.uNiG = { value: L[0].uNi.value.concat(L[1].uNi.value) }; B = B.replace(/uNi\[(\w)\]/g, 'uNiG[$1+nD]');
    sh.vertexShader = D + '\n' + sh.vertexShader.replace('#include <skinbase_vertex>', '#include <skinbase_vertex>\nvNf=1.0;int nD=position.x<0.0055?0:7;' + C + B).replace('#include <skinnormal_vertex>', NET_TN.replace('uNet*(1.0-nH)', 'uNet')).replace('#include <skinning_vertex>', NET_S + (/^gan_(poignet|fil)$/.test(o.material.name) ? '\n#ifdef USE_SKINNING\n{vec3 nR=nP-uNe-uNb*nB;transformed+=(bindMatrixInverse*nM*vec4(normalize(nR),0.0)).xyz*uNet*uNt.x*(1.0-nW);}\n#endif' : '')); sh.uniforms.uNt = GANT.brv; sh.vertexShader = 'uniform vec2 uNt;\n' + sh.vertexShader;
  }
  /* 23 déc (demande utilisateur) : bras du doudou, raccord lissé avec le corps. CORPS = relief du devant du corps (z selon x, y), calculé une fois ; près de cette surface (moins de l), la peau du bras se fond dans celle du corps, juste le long de la ligne où il y entre. */
  var CORPS = { t: null, n: 128, b: null, l: 0.06, e: { value: [0.03, 0.1] } };   /* e : pas de fondu tout au bord du corps (rien derrière : une fente claire apparaissait) */
  function corpsRelief() {
    if (CORPS.t) return CORPS.t; var TH = T.THREE, N = CORPS.n, m = T.root.getObjectByName('patate'); if (!m || !m.isMesh) return null;
    var g = m.geometry, P = g.attributes.position, I = g.index, inv = new TH.Matrix4().copy(T.root.matrixWorld).invert().multiply(m.matrixWorld), v = new TH.Vector3(), X = [], bb = new TH.Box3(), i, j, k;
    for (i = 0; i < P.count; i++) { if (m.getVertexPosition) m.getVertexPosition(i, v); else v.fromBufferAttribute(P, i); v.applyMatrix4(inv); X.push(v.x, v.y, v.z); bb.expandByPoint(v); }
    var x0 = bb.min.x - 0.02, y0 = bb.min.y - 0.02, w = bb.max.x - x0 + 0.02, h = bb.max.y - y0 + 0.02, Z = new Float32Array(N * N).fill(-1), n = I ? I.count : P.count;
    for (i = 0; i < n; i += 3) {
      var q = [0, 1, 2].map(function (c) { var a = (I ? I.getX(i + c) : i + c) * 3; return [(X[a] - x0) / w * N - 0.5, (X[a + 1] - y0) / h * N - 0.5, X[a + 2]]; }), A = q[0], B = q[1], C = q[2], D = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(D) < 1e-9) continue;
      for (k = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]))); k <= Math.min(N - 1, Math.max(A[1], B[1], C[1])); k++) for (j = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]))); j <= Math.min(N - 1, Math.max(A[0], B[0], C[0])); j++) {
        var s = ((j - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (k - A[1])) / D, t = ((B[0] - A[0]) * (k - A[1]) - (j - A[0]) * (B[1] - A[1])) / D; if (s < -1e-4 || t < -1e-4 || s + t > 1.0001) continue;
        var z = A[2] + s * (B[2] - A[2]) + t * (C[2] - A[2]); if (z > Z[k * N + j]) Z[k * N + j] = z;
      }
    }
    var H = new Uint16Array(N * N); for (i = 0; i < N * N; i++) H[i] = TH.DataUtils.toHalfFloat(Z[i]);
    var tx = new TH.DataTexture(H, N, N, TH.RedFormat, TH.HalfFloatType); tx.minFilter = tx.magFilter = TH.LinearFilter; tx.needsUpdate = true; CORPS.b = new TH.Vector4(x0, y0, 1 / w, 1 / h); return CORPS.t = tx;
  }
  function douFondu() { return S.dou && S.dou.on && !CACHE.man.value ? lisse(S.dou.W) : 0; }   /* avec une manche, rien à fondre */
  /* teinte des bras : peints et éclairés plus clair (et le bras 0 plus jaune) que le corps juste derrière, ça se voyait tournée. [cap, rouge, vert, bleu] réglé par mesure des pixels, bras contre corps */
  var BRASC = [[[-3.15, 0.8, 0.66, 0.74], [-0.6, 1, 0.9, 0.93], [0.4, 1, 0.9, 0.93], [0.8, 0.96, 0.84, 0.9], [1.2, 0.8, 0.65, 0.7], [1.57, 0.74, 0.56, 0.6], [2, 0.72, 0.55, 0.62], [2.4, 0.78, 0.63, 0.73], [3.15, 0.8, 0.66, 0.74]],
    [[-3.15, 0.95, 0.95, 1], [-2, 0.9, 0.9, 0.96], [-1.57, 0.86, 0.9, 0.95], [-0.9, 0.86, 0.84, 0.86], [-0.4, 0.95, 0.95, 0.95], [0, 1, 1, 1], [0.6, 1, 1, 1], [3.15, 0.95, 0.95, 1]]];
  function teinteBras(d) {
    var c = SAL ? Math.atan2(Math.sin(SAL.cap), Math.cos(SAL.cap)) : 0, L = BRASC[d], i = 1; while (i < L.length - 1 && L[i][0] < c) i++;
    var a = L[i - 1], b = L[i], u = Math.max(0, Math.min(1, (c - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(function (k) { return a[k] + (b[k] - a[k]) * u; });
  }
  function epaule(m, o) {
    var f = m.onBeforeCompile, d = +o.name.slice(-1), tei = { value: [1, 1, 1] }, net = null, un = { value: 0 }, mo = null, coK = { value: 0 }, coT = { value: null }, coB = { value: null }, coM = { value: null }, coL = { value: 0 }, sg = d ? 1 : -1;
    o.onBeforeRender = function () {
      tei.value = teinteBras(d);
      
      if (!d) { if (!coM.value) { coM.value = new T.THREE.Matrix4(); coB.value = new T.THREE.Vector4(); } coK.value = douFondu(); if (coK.value) { coT.value = corpsRelief(); if (CORPS.b) coB.value = CORPS.b; coL.value = CORPS.l; coM.value.copy(T.root.matrixWorld).invert().multiply(o.matrixWorld); if (!coT.value) coK.value = 0; } }
      var cl = S.acts.calin; un.value = Math.max(cl ? lisse(Math.min(cl.time / 0.4, (cl.getClip().duration - cl.time) / 0.5)) : 0 /* câlin : intérieur du bras tourné vers nous, peint en jaune */, S.bU ? S.bU[d] : S.yE ? S.yE[d] : 0, S.prU ? S.prU[d] : 0, !d && S.dou && S.dou.on ? DOU.uni * lisse(S.dou.W) : 0); if (un.value) { var ut = un.value * (1 - CONTACT.teinte); tei.value = tei.value.map(function (q) { return q + (1 - q) * ut; }); }   /* peau unie : déjà de la couleur du corps, la teinte du bras au repos l'assombrissait une 2e fois */   /* applaudir : peau unie (les couleurs sont peintes pour le bras le long du corps : creux du coude rose, main rouge) */
    };
    m.onBeforeCompile = function (sh) { f(sh);
      if (!mo) { var ca = o.geometry.attributes.color; mo = [0, 0, 0]; if (ca) for (var ci = 0; ci < ca.count; ci++) for (var ck = 0; ck < 3; ck++) mo[ck] += ca.getComponent(ci, ck) / ca.count; }
      net = net || NETS[d] || (NETS[d] = brasNet(o, d)); if (net) for (var nk in net) sh.uniforms[nk] = net[nk];
      if (net) sh.fragmentShader = 'uniform float uNet;varying float vNf;\n' + sh.fragmentShader.replace(/\}\s*$/, 'if(uNet>0.0)gl_FragColor.a=vNf;\n}');   /* fondu de peau à l'attache de l'épaule */
      sh.uniforms.uTei = tei; sh.uniforms.uUni = un; sh.uniforms.uUniE = { value: EPAC }; sh.uniforms.uUniC = { value: mo };
      sh.vertexShader = (net ? NET_D : '') + 'uniform vec3 uTei;uniform float uUni;uniform vec3 uUniC;uniform vec3 uUniE;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR\nvColor.rgb=mix(vColor.rgb,mix(uUniE,uUniC,smoothstep(0.05,0.16,-position.y)),uUni)*uTei;\n#endif').replace('#include <skinbase_vertex>', net ? NET_B : '#include <skinbase_vertex>').replace('#include <skinnormal_vertex>', net ? NET_N : '#include <skinnormal_vertex>').replace('#include <skinning_vertex>', net ? NET_S : '#include <skinning_vertex>').replace('#include <project_vertex>', (d ? '' : 'if(uCoK>0.0)vCo=(uCoM*vec4(transformed,1.0)).xyz;\n') + '#include <project_vertex>');
      if (!d) { coM.value = coM.value || o.matrixWorld.clone(); coB.value = coB.value || [0, 0, 1, 1]; sh.uniforms.uCoK = coK; sh.uniforms.uCoT = coT; sh.uniforms.uCoB = coB; sh.uniforms.uCoM = coM; sh.uniforms.uCoL = coL; sh.uniforms.uCoE = CORPS.e; sh.vertexShader = 'uniform float uCoK;uniform mat4 uCoM;varying vec3 vCo;\n' + sh.vertexShader;
        sh.fragmentShader = 'uniform float uCoK;uniform sampler2D uCoT;uniform vec4 uCoB;uniform float uCoL;uniform vec2 uCoE;varying vec3 vCo;\n' + sh.fragmentShader.replace(/\}\s*$/, 'if(uCoK>0.0){float co=texture2D(uCoT,(vCo.xy-uCoB.xy)*uCoB.zw).r;float cd=vCo.z-co;vec3 cn=normalize(normal);gl_FragColor.a*=mix(1.0,smoothstep(0.0,uCoL,cd)*mix(1.0,smoothstep(0.1,0.6,cn.z),smoothstep(0.1,0.4,cn.x)*smoothstep(0.12,0.17,co)*(1.0-smoothstep(0.09,0.17,cd))),uCoK*smoothstep(uCoE.x,uCoE.y,co));}\n}'); }
    };
    m.customProgramCacheKey = function () { return 'epaule' + d; };
  }
  /* CONSOLE des jeux (salon) : vrai volume, posé entre les deux mains, devant le ventre et DERRIÈRE les doigts (à plat par-dessus l'image, elle traversait les mains) */
  var CONS = { L: 0.3, H: 0.14, e: 0.02, y: -0.165, z: 0.3, tilt: 0.25, p: { x: 0.165, y: -0.185, z: 0.315, plie: 0.97, coude: [0.7, -1, -0.2], r: [0, 0, 0], ep: [0.02, 0, 0.02] } }, cons = null;
  function consFaire(TH) {
    var g = new TH.Group(), L = CONS.L / 2, H = CONS.H / 2, J = L * 0.6;
    function forme(x0, x1, rg, rd) { var s = new TH.Shape(); s.moveTo(x0 + rg, -H); s.lineTo(x1 - rd, -H); if (rd) s.quadraticCurveTo(x1, -H, x1, -H + rd); s.lineTo(x1, H - rd); if (rd) s.quadraticCurveTo(x1, H, x1 - rd, H); s.lineTo(x0 + rg, H); if (rg) s.quadraticCurveTo(x0, H, x0, H - rg); s.lineTo(x0, -H + rg); if (rg) s.quadraticCurveTo(x0, -H, x0 + rg, -H); return s; }
    function piece(s, c, e, z) { var o = new TH.ExtrudeGeometry(s, { depth: e, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 4, curveSegments: 14 }), m = new TH.Mesh(o, new TH.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0 })); m.position.z = z; m.frustumCulled = false; g.add(m); return m; }
    var e = CONS.e; piece(forme(-J + 0.004, J - 0.004, 0, 0), 0x4a3d3b, e, -e / 2); piece(forme(-L, -J - 0.004, 0.035, 0), 0x4fb3bf, e, -e / 2); piece(forme(J + 0.004, L, 0, 0.035), 0xee6a63, e, -e / 2);
    var c = new TH.Shape(), k = 0.0017; c.moveTo(0, -8 * k); c.bezierCurveTo(-11 * k, -1 * k, -8 * k, 8 * k, -3.5 * k, 7.5 * k); c.quadraticCurveTo(-1 * k, 7 * k, 0, 4.5 * k); c.quadraticCurveTo(1 * k, 7 * k, 3.5 * k, 7.5 * k); c.bezierCurveTo(8 * k, 8 * k, 11 * k, -1 * k, 0, -8 * k); piece(c, 0xffd9cf, 0.001, e / 2 + 0.002);
    return g;
  }
  /* PRISE : une seule méthode pour toute main qui tient ou touche quelque chose (console, tétine, pouf). Le poignet va au point voulu (repère de la patate), coude recalculé, bras allongé juste ce qu'il faut, épaule rentrée (ep, sinon elle ressort en pointe de profil). Vraie position dans l'espace : juste de face, de profil et de dos, avec toutes les tenues. Les os sont rendus au début de l'image suivante (priseRepos).
     o : ep = épaule (vers le corps, haut, avant) ; plie = bras presque tendu au plus ; coude = côté où il part (sinon il garde le sien) ; r = petit pivot de la main ; doigts, paume = directions de la main (sinon elle garde la sienne) */
  var PRISES = [], POUF = { x: 0.13, y: -0.2, z: 0.35, ep: [0.02, 0, 0.02], plie: 0.97, coude: [0.7, -1, -0.2], doigts: [-0.15, -0.25, 1], paume: [0, -1, -0.2] };
  function priseRepos() { PRISES.forEach(function (x) { x[0].position.copy(x[1]); x[0].quaternion.copy(x[2]); }); PRISES = []; }
  function prise(c, but, E, o) {
    var TH = T.THREE, V = TH.Vector3, Q = TH.Quaternion, R = T.root, inv = new TH.Matrix4(), s = c ? 1 : -1, h = R.getObjectByName('os_bras' + c), a = R.getObjectByName('os_avant' + c), m = R.getObjectByName('os_main' + c); if (!E || !h || !a || !m) return;
    R.updateMatrixWorld(true); inv.copy(R.matrixWorld).invert(); [h, a, m].forEach(function (b) { PRISES.unshift([b, b.position.clone(), b.quaternion.clone()]); });
    var rq = R.getWorldQuaternion(new Q()).invert(), pos = function (b) { b.updateWorldMatrix(true, false); return new V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv); }, ori = function (b) { return rq.clone().multiply(b.getWorldQuaternion(new Q())); };
    var tourner = function (b, q) { var P = ori(b.parent); b.quaternion.premultiply(P.clone().invert().multiply(q).multiply(P)); b.updateWorldMatrix(false, true); };
    var W = pos(m), qm = ori(m), B0 = pos(a);
    h.position.add(new V(-s * o.ep[0], o.ep[1], o.ep[2]).multiplyScalar(E).applyQuaternion(ori(h.parent).invert())); h.updateWorldMatrix(false, true);
    var A = pos(h), B = pos(a), W1 = pos(m), C = but ? new V(s * but.x + 0.0055, but.y, but.z).sub(W).multiplyScalar(E).add(W) : W, D = C.clone().sub(A), d = D.length(), l1 = B.distanceTo(A), l2 = W1.distanceTo(B), k = Math.max(1, d / ((l1 + l2) * (o.plie || 0.97)));
    a.position.multiplyScalar(k); m.position.multiplyScalar(k); l1 *= k; l2 *= k; D.normalize();
    var u = (l1 * l1 - l2 * l2 + d * d) / (2 * d), v = Math.sqrt(Math.max(0, l1 * l1 - u * u)), n = o.coude ? new V(s * o.coude[0], o.coude[1], o.coude[2]) : B0.sub(A); n.addScaledVector(D, -n.dot(D)).normalize();
    var B2 = A.clone().addScaledVector(D, u).addScaledVector(n, v); if (o.coude) B2.lerpVectors(A.clone().add(B.sub(A).multiplyScalar(k)), B2, E); a.updateWorldMatrix(true, true);
    tourner(h, new Q().setFromUnitVectors(pos(a).sub(A).normalize(), B2.clone().sub(A).normalize())); B = pos(a);
    tourner(a, new Q().setFromUnitVectors(pos(m).sub(B).normalize(), C.clone().sub(B).normalize()));
    var veut = o.doigts ? qm.clone().slerp(mainVers(c, o, ori(h.parent)), E) : o.r ? new Q().setFromEuler(new TH.Euler(o.r[0] * E, s * o.r[1] * E, s * o.r[2] * E)).multiply(qm) : qm.clone(); tourner(m, veut.multiply(ori(m).invert()));
  }
  function mainVers(c, o, base) {   /* orientation de la main : doigts et paume dans les directions voulues. Au repos, bras pendant : doigts vers le bas, paume vers le corps */
    var TH = T.THREE, V = TH.Vector3, Q = TH.Quaternion, s = c ? 1 : -1, q0 = base.clone(), dg = null; ['os_bras', 'os_avant', 'os_main'].forEach(function (n) { var x = eRest.filter(function (y) { return y.b.name === n + c; })[0]; if (x) q0.multiply(x.q); });
    dg = T.root.getObjectByName('os_doigt1_' + c); var f0 = (dg ? dg.position.clone().normalize().applyQuaternion(q0) : new V(0, -1, 0));
    function rep(f, p) { f = f.clone().normalize(); p = p.clone().addScaledVector(f, -p.dot(f)).normalize(); return new TH.Matrix4().makeBasis(f, p, f.clone().cross(p)); }
    var M0 = rep(f0, new V(-s, 0, 0)), M1 = rep(new V(s * o.doigts[0], o.doigts[1], o.doigts[2]), new V(s * o.paume[0], o.paume[1], o.paume[2]));
    return new Q().setFromRotationMatrix(M1.multiply(M0.transpose())).multiply(q0);
  }
  function jeuxPose() {   /* console : poignets devant le ventre, de chaque côté ; ni avance ni bras fondu (S.jo), sinon elle passait entre la main et l'avant-bras */
    if (SAL && SAL.jeux) S.jo = true; else if (!S.vE) S.jo = false; if (!S.jo || !S.vE) return;
    [0, 1].forEach(function (c) { prise(c, CONS.p, S.vE[c], CONS.p); });
  }
  function prisesMaj() {   /* après tous les gestes : la main de la tétine (reste où elle est, seuls l'épaule et le coude se replacent), puis les mains posées sur le pouf (cuisine : SAL.tient de 0 à 1) ; une main déjà prise garde ce qu'elle tient */
    var X = S.tet, D = S.dou, tet = !!(X && X.on && !X.sol), dou = !!(D && D.on), w = SAL && SAL.tient ? lisse(SAL.tient) : 0;
    var eE = X && X.on ? lisse(X.W) * (1 - lisse(S.eT || 0)) * (1 - lisse(S.fT || 0)) : 0; if (eE) prise(1, null, eE, TETP.epaule);   /* 25 déc : s'efface en douceur quand la main lâche la tétine, écoute ou a faim (coupé net, l'épaule sautait de 28 mm) */   /* même pose sous tous les angles : la main ne pivote plus vers l'avant quand on tourne la patate (refusé) */
    S.prU = w ? [dou ? 0 : w, X && X.on ? 0 : w] : null;   /* paume visible : peau unie (elle est peinte en gris pâle) */
    if (w) { if (!dou) prise(0, POUF, w, POUF); if (!(X && X.on)) prise(1, POUF, w, POUF); }
  }
  /* SYSTÈME COMMUN DES MEMBRES (24 déc, demande utilisateur : une seule règle pour toutes les tenues, poses et vues). Appelé une fois par image, APRÈS tous les gestes, avant l'affichage, dans le repère de la patate (jamais tournée).
     1. MB[c] = état du bras c : re (bras au repos assis, 0 à 1), rm (avant-bras aussi), x (écart du coude). Toutes les tenues lisent ces valeurs ; rien n'est mesuré pendant le dessin (la patate y est tournée et penchée : la pose n'était plus reconnue).
     2. Distance au corps : de face, plusieurs poses gardent le bras À MOITIÉ DANS le corps, avancé à l'affichage. Tournée, coude, avant-bras, main et doigts sont sortis à la distance de HORS.d ; peau, manche, fourrure et gant suivent ensemble, puisqu'ils suivent les mêmes os. HORS.d : distance de chaque point (coude, milieu, poignet, doigts) à la surface du corps, prise sur le bras debout. */
  var MB = [{ re: 0, rm: 0, x: null }, { re: 0, rm: 0, x: null }], HORS = { d: [0.024, 0.042, 0.055, 0.05], habit: 0.006, doux: 0.012, cuisse: 0.16, gant: 0.012 }, RAY = null;
  function brasIK(c, A, W, a, m, po, mou) {   /* coude d'un bras juste assez long pour aller de l'épaule A à la main W */
    var V = T.THREE.Vector3, s = c ? 1 : -1, r1 = eRest.filter(function (x) { return x.b === a; })[0].p.length(), r2 = eRest.filter(function (x) { return x.b === m; })[0].p.length(), D = W.clone().sub(A), d = D.length(), kl = Math.max(1, d * (mou || CONTACT.mou) / (r1 + r2)), a1 = r1 * kl, a2 = r2 * kl; D.normalize();
    var pu = (a1 * a1 - a2 * a2 + d * d) / (2 * d), pq = po || CONTACT.coude, pn = new V(s * pq[0], pq[1], pq[2]); pn.addScaledVector(D, -pn.dot(D)).normalize();
    return A.clone().addScaledVector(D, pu).addScaledVector(pn, Math.sqrt(Math.max(0, a1 * a1 - pu * pu)));
  }
  function douPris() { return !!(S.dou && S.dou.on && DP && DP.os && douOb()); }
  function douPoints(ob) {   /* 240 points de la surface du doudou, dans son repère (une fois par objet) */
    if (ob.userData.pts) return ob.userData.pts; var L = [], V = T.THREE.Vector3, inv; ob.updateMatrixWorld(true); inv = new T.THREE.Matrix4().copy(ob.matrixWorld).invert();
    ob.traverse(function (x) { if (!x.isMesh || /poil/.test(x.name)) return; var p = x.geometry.attributes.position, M = inv.clone().multiply(x.matrixWorld), n = Math.max(1, Math.floor(p.count / 240)); for (var i = 0; i < p.count; i += n) L.push(new V().fromBufferAttribute(p, i).applyMatrix4(M)); });
    return ob.userData.pts = L;
  }
  var LEVE = { n: [-0.35, 0.35], haut: 0, loin: 0.35, ep: 0.015, court: 0.97, coude: [1, -0.5, 0], mou: 1.02, suit: 0.8, mar: [0.055, -0.02, 0], marC: [0.6, -0.8, 0], marM: 1.03 };   /* mar : marionnettes, poignet sorti du corps (il y était à moitié), coude et mou ; bras levé : seuils de hauteur, main remontée, distance épaule-main (moins = plus plié ; 0,9 : trop plié, base du bras étranglée, REFUSÉ), loin : bras écarté quand la main approche de la tête, ep : épaule un peu sortie, sens du coude, part de l'avant-bras suivie par la main */
  var CONTACT = { yeux: 0.02, epY: [0.03, -0.09, 0.02], epB: [0.012, 0, 0], epD: [0.03, 0, 0.005], bravo: 0.075, mou: 1.06, teinte: 0.2, coude: [0.6, -0.8, 0] };   /* distance de la main à la peau, mou du bras, sens du coude */
  function corpsRayon() {   /* rayon du corps selon la hauteur et la direction, lu une fois sur le modèle */
    if (RAY) return RAY; var TH = T.THREE, m = T.root.getObjectByName('patate'); if (!m || !m.isMesh) return null;
    var N = 64, P = m.geometry.attributes.position, inv = new TH.Matrix4().copy(T.root.matrixWorld).invert().multiply(m.matrixWorld), v = new TH.Vector3(), bb = new TH.Box3(), X = new Float32Array(P.count * 3), i, j, k;
    for (i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(inv); if (v.y < 0.3) bb.expandByPoint(v); X[3 * i] = v.x; X[3 * i + 1] = v.y; X[3 * i + 2] = v.z; }
    var y0 = bb.min.y, h = 0.3 - y0, zc = (bb.min.z + bb.max.z) / 2, G = new Float32Array(N * N);
    var I = m.geometry.index, nI = I ? I.count : P.count, C = [0, 0, 0], F = [0, 0, 0], ij, jj, kk;   /* 25 déc : toute la SURFACE est lue, pas seulement les points : corps allégé = cases vides, la main du doudou sautait de 10 mm */
    function note(x, y, z) { if (y >= 0.3) return; j = Math.min(N - 1, Math.floor((y - y0) / h * N)); k = Math.floor((Math.atan2(x -= 0.0055, z -= zc) / (2 * Math.PI) + 0.5) * N) % N; var r = Math.sqrt(x * x + z * z); if (r > G[j * N + k]) G[j * N + k] = r; }
    for (i = 0; i < nI; i += 3) {
      for (kk = 0; kk < 3; kk++) C[kk] = 3 * (I ? I.getX(i + kk) : i + kk); if (Math.min(X[C[0] + 1], X[C[1] + 1], X[C[2] + 1]) >= 0.3) continue;
      var lg = 0; for (kk = 0; kk < 3; kk++) { var c0 = C[kk], c1 = C[(kk + 1) % 3]; lg = Math.max(lg, Math.abs(X[c0] - X[c1]), Math.abs(X[c0 + 1] - X[c1 + 1]), Math.abs(X[c0 + 2] - X[c1 + 2])); }
      var ns = Math.min(24, Math.ceil(lg / 0.004)) || 1;
      for (ij = 0; ij <= ns; ij++) for (jj = 0; jj <= ns - ij; jj++) { var wa = ij / ns, wb = jj / ns, wc = 1 - wa - wb; for (kk = 0; kk < 3; kk++) F[kk] = X[C[0] + kk] * wa + X[C[1] + kk] * wb + X[C[2] + kk] * wc; note(F[0], F[1], F[2]); }
    }
    RAY = { zc: zc, r: function (p) { var fy = Math.max(0, Math.min(N - 1.001, (p.y - y0) / h * N - 0.5)), fk = (Math.atan2(p.x - 0.0055, p.z - zc) / (2 * Math.PI) + 0.5) * N - 0.5, a = Math.floor(fy), b = Math.floor(fk), u = fy - a, w = fk - b, q = function (j, k) { return G[j * N + ((k % N) + N) % N]; }; return p.y < y0 - 0.02 ? 0 : (q(a, b) * (1 - w) + q(a, b + 1) * w) * (1 - u) + (q(a + 1, b) * (1 - w) + q(a + 1, b + 1) * w) * u; } };
    return RAY;
  }
  function allongeMaj() {   /* tout dernier : peau, manche et gant du bras à tétine ou à doudou prennent la longueur FINALE du bras (calculée avant les corrections de pose, la manche de Noël se déchirait au coude) */
    var lg = function (n, r) { return Math.round(T.root.getObjectByName(n).position.length() / r[n].p.length() * 1000) / 1000; };
    if (S.dou && S.dou.on && S.dou.ds && lisse(S.dou.W)) tetDeformer(lg('os_avant0', douRest), lg('os_main0', douRest), S.dou.ds[0], S.dou.ds[1], 1, DP);
    if (S.tet && S.tet.on && S.tet.ds && lisse(S.tet.W)) tetDeformer(lg('os_avant1', tetRest), lg('os_main1', tetRest), S.tet.ds[0], S.tet.ds[1], 1);
    [0, 1].forEach(function (c) {   /* main qui tient le pouf ou la console */
      var O = c ? S.tet : S.dou; if (O && O.on) { ALL[c].l = false; return; }
      var R = c ? tetRest : douRest, w = R ? Math.max(S.prU ? S.prU[c] : 0, S.jo && S.vE ? S.vE[c] : 0) : 0, D = c ? TP || ALL[1] : DP || ALL[0];
      if (w) { tetDeformer(lg('os_avant' + c, R), lg('os_main' + c, R), 1, 1, 1, D, c); ALL[c].l = true; } else if (ALL[c].l) { tetDeformer(1, 1, 1, 1, 1, D, c); ALL[c].l = false; }
    });
    gantMaj(); netMaj();
  }
  var ALL = [{}, {}];
  function membresMaj() {
    var TH = T.THREE, V = TH.Vector3, R = T.root, lg = S.aT || S.vE || S.yE || douFondu(), w0 = 1, wd = douPris() ? lisse(S.dou.W) : 0; MB.forEach(function (m) { m.re = m.rm = 0; m.x = null; }); if (!lg && !w0 && !wd) return;
    R.updateMatrixWorld(true); var inv = new TH.Matrix4().copy(R.matrixWorld).invert(), lire = function (b) { return new V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv); };
    [0, 1].forEach(function (c) {
      var s = c ? 1 : -1, w = c ? w0 : Math.max(w0, wd) /* bras du doudou : la même pose de face et de côté (choix de l'utilisateur, 24 déc) */, h = R.getObjectByName('os_bras' + c), a = R.getObjectByName('os_avant' + c), m = R.getObjectByName('os_main' + c), g = R.getObjectByName('os_doigt1_' + c); if (!h || !a || !m) return;
      var A = lire(h), B = lire(a), W = lire(m), F = g ? lire(g) : W.clone(), u = B.clone().sub(A).normalize(), f = W.clone().sub(B).normalize(), E = MB[c];
      E.x = u.x * s; E.re = lisseE(EPAD.a, EPAD.b, u.x * s * EPAD.d[0] + u.y * EPAD.d[1] + u.z * EPAD.d[2]); E.rm = E.re * lisseE(EPAD.pli[0], EPAD.pli[1], f.x * s * EPAD.av[0] + f.y * EPAD.av[1] + f.z * EPAD.av[2]);   /* rm : bras ET avant-bras au repos (la manche ne doit pas passer devant les doigts d'un bras qui se plie) */
      if (!w || !corpsRayon()) return;
      /* 3. Mains au visage ou jointes, tournée : la main vient au contact (de face elle flotte à 6 cm devant), le bras n'est pas plus long qu'il ne faut */
      var A1 = A, B1 = B, dA = null, plus = function (v) { A = A.clone().add(v); dA = dA ? dA.add(v) : v; }, ey = S.yE && S.yE[c] ? S.yE[c] * w : 0, dn = c ? 0 : wd, qd = null, qy = null, ob = dn && douOb();
      if (dn) {   /* doudou : la prise de face pivote d'un bloc autour du corps, posée au contact */
        var axe = new V(0.0055, 0, RAY.zc), ro0 = W.clone().sub(axe), dir; qd = new TH.Quaternion().setFromAxisAngle(new V(0, 1, 0), -(DOU.tour + (DOU.tourA - DOU.tour) * lisse(S.aT || 0)) * dn);
        ob.position.sub(axe).applyQuaternion(qd).add(axe); ob.quaternion.premultiply(qd); dir = new V(ob.position.x - axe.x, 0, ob.position.z - axe.z).normalize();
        var pos = douPoints(ob), v = new V(), jeu = -1; ob.updateMatrix(); for (var pi = 0; pi < pos.length; pi++) { v.copy(pos[pi]).applyMatrix4(ob.matrix); jeu = Math.max(jeu, RAY.r(v) - Math.hypot(v.x - axe.x, v.z - axe.z)); }
        dir.multiplyScalar((jeu + DOU.jeu) * dn); ob.position.add(dir); F = F.clone().sub(W).applyQuaternion(qd); dir.y = DOU.leveA * lisse(S.aT || 0) * dn; ob.position.y += dir.y; W = ro0.applyQuaternion(qd).add(axe).add(dir); F.add(W);
        plus(new V().fromArray(CONTACT.epD).multiplyScalar(dn));
        var e1 = brasIK(c, A, W, a, m); B = B.clone().sub(axe).applyQuaternion(qd).add(axe).lerp(e1, dn);
      }
      if (ey) {
        var CE = S.bU ? CONTACT.epB : CONTACT.epY; plus(new V(-s * CE[0], CE[1], CE[2]).multiplyScalar(ey));   /* le bout de l'épaule rentre dans le corps : bras levé, il ressortait vers l'arrière, noir */
        var px = W.x - 0.0055, pz = W.z - RAY.zc, ro = Math.hypot(px, pz), rv = Math.min(ro, RAY.r(W) + (S.bU ? CONTACT.bravo : CONTACT.yeux)), WW = W.clone(); WW.x = 0.0055 + px * rv / ro; WW.z = RAY.zc + pz * rv / ro;
        if (!S.bU) WW.add(new V(s * FROT.main[0], FROT.main[1] + FROT.assise * lisse(S.aT || 0), FROT.main[2])); var Wl = W.clone().lerp(WW, ey);
        if (S.bU) B = B.clone().lerp(brasIK(c, A, WW, a, m), ey);
        else B = B.clone().lerp(brasIK(c, A, Wl, a, m, FROT.coude, FROT.mou), lisseE(0, FROT.pris, ey));   /* yeux : vrai pli à longueurs naturelles, recalculé pendant TOUTE la montée et la descente (coude dessous, vers l'extérieur) ; mélanger seulement les poses faisait passer le coude devant : bras en S au début et à la fin */
        F = F.clone().sub(W); W = Wl;
        if (!S.bU) { var dm = F.clone().normalize(), dv = W.clone().sub(B).normalize(); qy = new TH.Quaternion().setFromUnitVectors(dm, dm.clone().lerp(dv, FROT.suit * ey).normalize()); F.applyQuaternion(qy); qy.premultiply(new TH.Quaternion().setFromAxisAngle(F.clone().normalize(), s * FROT.pouce * ey)); }   /* la main suit l'axe de l'avant-bras : dressée seule, elle cassait le poignet à angle droit */
        F.add(W);
      }
      var lv = 0, cl = c ? S.acts.bras_haut || (S.mb && S.mb.k === 7) : S.acts.salut || S.acts.bras_haut;
      if (cl && !ey && !dn) {   /* coucou, fête : bras levé avec un vrai coude (en bas), l'avant-bras remonte vers la main ; il partait tout droit de l'épaule, arqué à l'envers */
        var Dl = W.clone().sub(A), dl = Dl.length(); lv = lisseE(LEVE.n[0], LEVE.n[1], Dl.y / dl);
        if (lv) {
          plus(new V(s * LEVE.ep, 0, 0).multiplyScalar(lv));
          var Wv = Dl.normalize().add(new V(s * LEVE.loin * lisseE(0.4, 0.85, Dl.y), LEVE.haut, 0)).normalize().multiplyScalar(dl * LEVE.court).add(A), f0 = W.clone().sub(B).normalize(), f1; F = F.clone().sub(W); Wv = W.clone().lerp(Wv, lv); B = B.clone().lerp(brasIK(c, A, Wv, a, m, LEVE.coude, LEVE.mou), lv); W = Wv;
          f1 = W.clone().sub(B).normalize(); qy = new TH.Quaternion().setFromUnitVectors(f0, f0.clone().lerp(f1, LEVE.suit * lv).normalize()); F.applyQuaternion(qy); F.add(W);
        }
      }
      var ma = S.mb && S.mb.k === 2 && !ey && !dn && !(c ? S.tet && S.tet.on && !S.tet.sol : S.aG) ? mainsU(S.mb, MAINS[2]) : 0;
      if (ma) { lv = 1; F = F.clone().sub(W); W = W.clone().add(new V(s * LEVE.mar[0], LEVE.mar[1], LEVE.mar[2]).multiplyScalar(ma)); F.add(W); B = B.clone().lerp(brasIK(c, A, W, a, m, LEVE.marC, LEVE.marM), ma); }
      var zc = RAY.zc, manque = function (p, d) { var e = d - (Math.hypot(p.x - 0.0055, p.z - zc) - RAY.r(p)), k = HORS.doux; return e <= -k ? 0 : e >= k ? e : (e + k) * (e + k) / (4 * k); }, vers = function (p, e) { return p.clone().add(new V(p.x - 0.0055, 0, p.z - zc).setLength(1).multiplyScalar(e * w)); };
      var M = B.clone().add(W).multiplyScalar(0.5), eb = manque(B, HORS.d[0]), em = manque(M, HORS.d[1]), ew = Math.max(manque(W, HORS.d[2]), manque(F, HORS.d[3])), k = Math.max(0, em - (eb + ew) / 2); eb += k; ew += k; if (eb + ew < 1e-4 && !S.aT && !ey && !dn && !lv) return;
      var B2 = vers(B, eb), W2 = vers(W, ew), cu = S.aT && R.getObjectByName('os_cuisse' + c), ge = cu && R.getObjectByName('os_jambe' + c);
      if (ge) { var p0 = lire(cu), pj = lire(ge).sub(p0), FF = F.clone().add(W2).sub(W), tt = Math.max(-0.5, Math.min(1.4, FF.clone().sub(p0).dot(pj) / pj.lengthSq())), nn = FF.clone().sub(p0.addScaledVector(pj, tt)), dc = nn.length(), ec = HORS.cuisse - dc; if (ec > 0 && dc > 1e-3) { nn.multiplyScalar(ec * w * S.aT / dc); W2.add(nn); B2.addScaledVector(nn, 0.3); } }   /* main posée SUR la cuisse, pas dedans */
      var rq = R.getWorldQuaternion(new TH.Quaternion()).invert(), ori = function (b) { return rq.clone().multiply(b.getWorldQuaternion(new TH.Quaternion())); }, qm = ori(m);
      var tourner = function (b, q) { var P = ori(b.parent); b.quaternion.premultiply(P.clone().invert().multiply(q).multiply(P)); b.updateWorldMatrix(false, true); };
      [h, a, m].forEach(function (b) { PRISES.unshift([b, b.position.clone(), b.quaternion.clone()]); });
      if (dA) { h.position.add(dA.applyQuaternion(ori(h.parent).invert())); h.updateWorldMatrix(false, true); }
      tourner(h, new TH.Quaternion().setFromUnitVectors(u, B2.clone().sub(A).normalize())); a.position.multiplyScalar(B2.distanceTo(A) / Math.max(1e-4, B1.distanceTo(A1))); a.updateWorldMatrix(false, true);
      var Bn = lire(a), Wn = lire(m); tourner(a, new TH.Quaternion().setFromUnitVectors(Wn.clone().sub(Bn).normalize(), W2.clone().sub(Bn).normalize())); m.position.multiplyScalar(W2.distanceTo(Bn) / Math.max(1e-4, Wn.distanceTo(Bn))); m.updateWorldMatrix(false, true);
      tourner(m, (qy ? qy.multiply(qm) : qd ? qd.clone().multiply(qm) : qm).multiply(ori(m).invert()));
      if (dn) { ob.position.add(W2).sub(W); }   /* le doudou suit la main écartée du corps */
    });
  }
  function consMaj() {
    var on = !!(S.jo && S.vE), TH = T.THREE; if (!on) { if (cons) cons.visible = false; return; }
    if (!cons || cons.parent !== T.root) { cons = consFaire(TH); T.root.add(cons); }
    var e = lisse(Math.min(S.vE[0], S.vE[1])); cons.visible = e > 0.3; cons.position.set(0.0055, CONS.y, CONS.z); cons.rotation.set(CONS.tilt, 0, 0); cons.scale.setScalar(lisseE(0.3, 1, e) || 0.001);
  }
  /* la chaussure s'adapte au pied assis (jamais l'inverse) : tout point trop près de la peau, ou dedans, est poussé dehors à CHAUS.mg. Une fois par chaussure */
  var CHAUS = { mg: 0.006, r: 0.03 };
  function suitPied(ob) {
    var TH = T.THREE, B = {}, pas = 0.02, v = new TH.Vector3(), q = new TH.Vector3(), n = new TH.Vector3(), cle = function (x, y, z) { return Math.floor(x / pas) + '_' + Math.floor(y / pas) + '_' + Math.floor(z / pas); };
    piedM.forEach(function (m) { var P = m.g1.attributes.position, N = m.g1.attributes.normal; for (var i = 0; i < P.count; i++) if (P.getY(i) < -0.33) { var k = cle(P.getX(i), P.getY(i), P.getZ(i)); (B[k] = B[k] || []).push([P, N, i]); } });
    ob.traverse(function (o) {
      if (!o.isMesh || !o.geometry.index) return; var P = o.geometry.attributes.position, D = new Float32Array(P.count * 3), i, a, b, c, max = 0; var mg = o.material.name === 'cha_revers' ? 0.002 : CHAUS.mg;   /* chaussette : à 6 mm de la peau, elle traversait le dessus du sabot */
      for (i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i); var best = CHAUS.r * CHAUS.r, bp = null;
        for (a = -2; a < 3; a++) for (b = -2; b < 3; b++) for (c = -2; c < 3; c++) (B[cle(v.x + a * pas, v.y + b * pas, v.z + c * pas)] || []).forEach(function (e) { var d = q.fromBufferAttribute(e[0], e[2]).distanceToSquared(v); if (d < best) { best = d; bp = e; } });
        if (!bp) continue; n.fromBufferAttribute(bp[1], bp[2]).normalize(); var s = v.clone().sub(q.fromBufferAttribute(bp[0], bp[2])).dot(n); if (s < mg) { s = mg - s; max = Math.max(max, s); D[i * 3] = n.x * s; D[i * 3 + 1] = n.y * s; D[i * 3 + 2] = n.z * s; }
      }
      CHAUS.max = Math.max(CHAUS.max || 0, max); if (!max) return; for (i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + D[i * 3], P.getY(i) + D[i * 3 + 1], P.getZ(i) + D[i * 3 + 2]); P.needsUpdate = true;
    });
  }
  /* sabots et baskets : la chaussette, attachée au pied, entrait dans la cheville pliée. Chaque point prend la forme assise de la peau juste dessous (triangle le plus proche), avec son écart debout */
  function chaussetteAssise(ob) {
    var TH = T.THREE, V = TH.Vector3, pas = 0.02, B = {}, tri = new TH.Triangle(), v = new V(), q = new V(), n = new V(), bc = new V(), cle = function (x, y, z) { return Math.floor(x / pas) + '_' + Math.floor(y / pas) + '_' + Math.floor(z / pas); };
    piedM.forEach(function (m) { var g = m.g1, P = g.attributes.position, I = g.index; if (!g.attributes.aShJ) return; for (var i = 0; i < I.count; i += 3) { var a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2), y = (P.getY(a) + P.getY(b) + P.getY(c)) / 3; if (y > -0.33 || y < -0.46) continue; var k = cle((P.getX(a) + P.getX(b) + P.getX(c)) / 3, y, (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3); (B[k] = B[k] || []).push([g, a, b, c]); } });
    ob.traverse(function (o) {
      if (!o.isSkinnedMesh || o.material.name !== 'cha_revers') return; var g = o.geometry, P = g.attributes.position, N = P.count, A = { aShJ: new Float32Array(N * 3), aShC: new Float32Array(N * 3), aShN: new Float32Array(N * 3), aShW: new Float32Array(N * 3), aShE: new Float32Array(N * 3) }, i, a, b, c;
      for (i = 0; i < N; i++) {
        v.fromBufferAttribute(P, i); var best = 1, bt = null, bq = new V();
        for (a = -1; a < 2; a++) for (b = -1; b < 2; b++) for (c = -1; c < 2; c++) (B[cle(v.x + a * pas, v.y + b * pas, v.z + c * pas)] || []).forEach(function (e) { var p = e[0].attributes.position; tri.a.fromBufferAttribute(p, e[1]); tri.b.fromBufferAttribute(p, e[2]); tri.c.fromBufferAttribute(p, e[3]); tri.closestPointToPoint(v, q); var d = q.distanceToSquared(v); if (d < best) { best = d; bt = e; bq.copy(q); } });
        if (!bt) continue; var G = bt[0].attributes, p0 = G.position; tri.a.fromBufferAttribute(p0, bt[1]); tri.b.fromBufferAttribute(p0, bt[2]); tri.c.fromBufferAttribute(p0, bt[3]); tri.getBarycoord(bq, bc); var w = [bc.x, bc.y, bc.z];
        var mel = function (nom, k) { var at = G[nom]; return w[0] * at.getComponent(bt[1], k) + w[1] * at.getComponent(bt[2], k) + w[2] * at.getComponent(bt[3], k); };
        n.set(mel('normal', 0), mel('normal', 1), mel('normal', 2)).normalize(); var e = v.sub(bq).dot(n), nj = new V(mel('aShN', 0), mel('aShN', 1), mel('aShN', 2)).normalize(), nk = [nj.x, nj.y, nj.z];
        for (var k = 0; k < 3; k++) { A.aShJ[i * 3 + k] = mel('aShJ', k) + nk[k] * e; A.aShC[i * 3 + k] = mel('aShC', k) + nk[k] * e; A.aShN[i * 3 + k] = nk[k]; A.aShW[i * 3 + k] = mel('aShW', k); }
      }
      for (var nm in A) g.setAttribute(nm, new TH.BufferAttribute(A[nm], 3)); jambeAssise(o);
    });
  }
  function piedsMaj() {   /* assise : pied formé, avec ou sans chaussures. Debout : pied lisse, la fente des orteils y fait « sabot » (essayé le 24 déc) ; la jambe, elle, est la même */
    var nu = !!S.aT;
    if (nu && !piedM.length) T.root.traverse(function (o) { if (o.isSkinnedMesh && /^jambe[01]$/.test(o.name)) { var x = { o: o, g0: o.geometry, g1: piedForme(T.THREE, jamB[o.name], +o.name.slice(-1)) }; jambeForme(x.g1); jambeDroite(x.g1);   /* assise : calculée sur la jambe d'origine, AVANT de la redresser debout */ piedM.push(x); } });
    if (nu && piedM.length && accObj.cha && !accObj.cha.userData.suit) { accObj.cha.userData.suit = 1; suitPied(accObj.cha); if (accObj.cha === accV.cch || accObj.cha === accV.bsk) chaussetteAssise(accObj.cha); }
    piedM.forEach(function (m) { var g = nu ? m.g1 : m.g0; if (m.o.geometry !== g) m.o.geometry = g; });
  }
  var omA = null;
  function ombreAssise(TH, sc) {   /* 22 déc : assise, ombre posée sur le coussin (ventre + chaque pied), plan placé DERRIÈRE elle (la profondeur la cache sous les pieds) */
    var c = document.createElement('canvas'); c.width = 512; c.height = 256; var g = c.getContext('2d');
    function tache(x, y, rx, ry, a) { g.save(); g.translate(x, y); g.scale(rx, ry); var d = g.createRadialGradient(0, 0, 0, 0, 0, 1); d.addColorStop(0, 'rgba(120,66,40,' + a + ')'); d.addColorStop(0.55, 'rgba(120,66,40,' + a * 0.6 + ')'); d.addColorStop(1, 'rgba(120,66,40,0)'); g.fillStyle = d; g.fillRect(-1, -1, 2, 2); g.restore(); }
    tache(256, 100, 235, 90, 0.5); tache(121, 166, 84, 30, 0.55); tache(391, 166, 84, 30, 0.55);
    var t = new TH.CanvasTexture(c); t.colorSpace = TH.SRGBColorSpace;
    omA = new TH.Mesh(new TH.PlaneGeometry(0.674, 0.337), new TH.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
    omA.position.set(0.0055, -0.437, -0.3); omA.visible = false; sc.add(omA);
  }
  function fondCorps(TH, g) {   /* dessous du corps (24 déc) : un rond de faces et de normales à l'envers dans le fichier (il semblait troué, vu de dessous) : faces retournées, normales refaites */
    var p = g.attributes.position, n = g.attributes.normal, A = g.index.array, a = new TH.Vector3(), b = new TH.Vector3(), c = new TH.Vector3(), S = {}, k = 0, t, j, B = -0.33, cle = function (i) { return p.getX(i).toFixed(5) + ',' + p.getZ(i).toFixed(5); }, L = [];
    for (t = 0; t < A.length; t += 3) {
      if (p.getY(A[t]) > B || p.getY(A[t + 1]) > B || p.getY(A[t + 2]) > B) continue; a.fromBufferAttribute(p, A[t]); b.fromBufferAttribute(p, A[t + 1]).sub(a); c.fromBufferAttribute(p, A[t + 2]).sub(a); b.cross(c);
      if (b.y > 0) { j = A[t + 1]; A[t + 1] = A[t + 2]; A[t + 2] = j; b.negate(); k++; }
      for (j = 0; j < 3; j++) { var q = cle(A[t + j]); (S[q] || (S[q] = new TH.Vector3())).add(b); L.push(A[t + j]); }
    }
    if (!k) return 0; L.forEach(function (i) { if (p.getY(i) > B - 0.004) return; a.copy(S[cle(i)]).normalize(); n.setXYZ(i, a.x, a.y, a.z); });
    for (j = 0; j < p.count; j++) { if (p.getY(j) > -0.3) continue; var dx = p.getX(j) - 0.0055, dz = p.getZ(j) - 0.0335, e = Math.hypot(dx / 0.064, dz / 0.0455), f = 1 - lisseE(1.3, 1.9, e); if (f > 0) { a.set(dx * 4.5, -1, dz * 4.5).normalize().multiplyScalar(f); b.fromBufferAttribute(n, j).multiplyScalar(1 - f).add(a).normalize(); n.setXYZ(j, b.x, b.y, b.z); } }   /* bombé régulier : le bord du rond restait dessiné */
    g.index.needsUpdate = n.needsUpdate = true; return k;
  }
  function plateDroit(TH, g) {   /* retourne les triangles dont l'ordre contredit les normales du fichier (faces cachées par l'élimination des faces arrière) */
    var p = g.attributes.position, n = g.attributes.normal, ix = g.index; if (!n || !ix) return 0;
    var a = new TH.Vector3(), b = new TH.Vector3(), c = new TH.Vector3(), m = new TH.Vector3(), k = 0, A = ix.array;
    for (var t = 0; t < A.length; t += 3) {
      a.fromBufferAttribute(p, A[t]); b.fromBufferAttribute(p, A[t + 1]); c.fromBufferAttribute(p, A[t + 2]); b.sub(a); c.sub(a); b.cross(c);
      m.fromBufferAttribute(n, A[t]).add(c.fromBufferAttribute(n, A[t + 1])).add(a.fromBufferAttribute(n, A[t + 2]));
      if (b.dot(m) < 0) { var s = A[t + 1]; A[t + 1] = A[t + 2]; A[t + 2] = s; k++; }
    }
    if (k) ix.needsUpdate = true;
    /* plat du pied : normales fausses dans le fichier (tache claire, creux visibles pieds nus assise) -> bombé doux et régulier autour du centre, seulement là (forme inchangée) */
    var ym = Infinity, L = [], cx = 0, cz = 0, i; for (i = 0; i < p.count; i++) ym = Math.min(ym, p.getY(i));
    for (i = 0; i < p.count; i++) if (p.getY(i) < ym + 1e-4) { L.push(i); cx += p.getX(i); cz += p.getZ(i); }
    L.forEach(function (v) { m.set((p.getX(v) - cx / L.length) * 3, -1, (p.getZ(v) - cz / L.length) * 2).normalize(); n.setXYZ(v, m.x, m.y, m.z); }); n.needsUpdate = true;
    return k;
  }
  function etatOs(root) { var L = []; root.traverse(function (o) { L.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); }); return L; }
  function remettre(L) { L.forEach(function (e) { e[0].position.copy(e[1]); e[0].quaternion.copy(e[2]); e[0].scale.copy(e[3]); }); }
  function avecEcoute(scene, fn) {   /* pose écoute posée sur l'état de référence du chargement (poseRefE), le temps de fn, puis tout est remis */
    var sv = etatOs(T.root); if (poseRefE) remettre(poseRefE);
    [0, 1].forEach(function (c) {
      var s = c ? -1 : 1, set = function (n, q) { var b = scene.getObjectByName(n + c); if (b) b.quaternion.set(q[0], s * q[1], s * q[2], q[3]); };
      set('os_bras', ECOUTE.b); set('os_avant', ECOUTE.a); set('os_main', ECOUTE.m); set('os_pouce', [0, 0, 0, 1]);
      var b = scene.getObjectByName('os_bras' + c), P = b && b.parent; if (!P) return; P.updateWorldMatrix(true, false); var w = P.localToWorld(b.position.clone()); w.y += ECOUTE.dy; b.position.copy(P.worldToLocal(w));
      ['os_avant', 'os_main'].forEach(function (n) { var x = scene.getObjectByName(n + c); if (x) x.position.multiplyScalar(ECOUTE.al); });
      [0, 1, 2].forEach(function (i) { var x = scene.getObjectByName('os_doigt' + i + '_' + c); if (x) x.quaternion.slerp(new T.THREE.Quaternion(), 1 - ECOUTE.dg); });
    });
    scene.updateMatrixWorld(true);
    try { fn(); } finally { remettre(sv); scene.updateMatrixWorld(true); }
  }
  function ajMorph(THREE, m, nom, dp, dn) {   /* forme relative (position + normale) ajoutée au maillage, poids 0 */
    var g = m.geometry, ma = g.morphAttributes, k = ma.position ? ma.position.length : 0, j;
    if (!k) { ma.position = []; g.morphTargetsRelative = true; } else if (!g.morphTargetsRelative) return;
    if (!ma.normal) { ma.normal = []; for (j = 0; j < k; j++) ma.normal.push(new THREE.BufferAttribute(new Float32Array(dp.length), 3)); }
    ma.position.push(new THREE.BufferAttribute(dp, 3)); ma.normal.push(new THREE.BufferAttribute(dn, 3));
    if (!m.morphTargetInfluences) { m.morphTargetInfluences = []; m.morphTargetDictionary = {}; }
    m.morphTargetDictionary[nom] = m.morphTargetInfluences.length; m.morphTargetInfluences.push(0); if (m.material) m.material.needsUpdate = true;
  }
  function formeEcoute(THREE, scene, tous, peau) {   /* tous : dos bombé ; peau (bras0/bras1) : + pic du poignet */
    var TH = THREE, g = function (n) { return scene.getObjectByName(n); }, wp = function (o) { return o.getWorldPosition(new TH.Vector3()); };
    if (!tous.length || !g('os_main0') || !g('os_main1') || !g('os_bras0')) return;
    avecEcoute(scene, function () {
      var orig = new Map(); tous.forEach(function (m) { orig.set(m, { p: m.geometry.attributes.position.array.slice(), n: m.geometry.attributes.normal.array.slice() }); });
      var bmDe = function (m) { return m.skeleton.bones.map(function (b, k) { return new TH.Matrix4().multiplyMatrices(b.matrixWorld, m.skeleton.boneInverses[k]); }); };
      var LR = new Map(), S9 = new TH.Matrix4();
      function skinM(m, i, bm) { var lr = LR.get(m); if (!lr) { lr = new TH.Matrix4().multiplyMatrices(m.matrixWorld, m.bindMatrixInverse); LR.set(m, lr); } var si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, S = S9; S.elements.fill(0); for (var k = 0; k < 4; k++) { var wk = sw.getComponent(i, k); if (wk) { var e = bm[si.getComponent(i, k)].elements; for (var j = 0; j < 16; j++) S.elements[j] += wk * e[j]; } } return new TH.Matrix4().multiplyMatrices(lr, S).multiply(m.bindMatrix); }
      function normales(m) {   /* écart de normale (après - avant) ajouté aux normales d'origine : garde les coutures du fichier */
        var geo = m.geometry, P = geo.attributes.position, A = P.array, N = geo.attributes.normal, O = orig.get(m), n3 = new TH.Vector3(), n = P.count, i, t, j;
        var ix = geo.index ? geo.index.array : Array.from({ length: n }, function (x, k) { return k; }), nt = ix.length - ix.length % 3, bouge = new Uint8Array(n), tch = new Uint8Array(n);   /* seulement les sommets dont un triangle a bougé (comme computeVertexNormals, sans tout recalculer) */
        for (i = 0; i < n * 3; i++) if (A[i] !== O.p[i]) bouge[(i / 3) | 0] = 1;
        for (t = 0; t < nt; t += 3) if (bouge[ix[t]] || bouge[ix[t + 1]] || bouge[ix[t + 2]]) tch[ix[t]] = tch[ix[t + 1]] = tch[ix[t + 2]] = 1;
        var s0 = new Float64Array(n * 3), s1 = new Float64Array(n * 3);
        function croix(Q, S, a, b, c) { var bx = Q[b * 3], by = Q[b * 3 + 1], bz = Q[b * 3 + 2], ux = Q[c * 3] - bx, uy = Q[c * 3 + 1] - by, uz = Q[c * 3 + 2] - bz, wx = Q[a * 3] - bx, wy = Q[a * 3 + 1] - by, wz = Q[a * 3 + 2] - bz, cx = uy * wz - uz * wy, cy = uz * wx - ux * wz, cz = ux * wy - uy * wx; [a, b, c].forEach(function (k) { S[k * 3] += cx; S[k * 3 + 1] += cy; S[k * 3 + 2] += cz; }); }
        for (t = 0; t < nt; t += 3) if (tch[ix[t]] || tch[ix[t + 1]] || tch[ix[t + 2]]) { croix(O.p, s0, ix[t], ix[t + 1], ix[t + 2]); croix(A, s1, ix[t], ix[t + 1], ix[t + 2]); }
        N.array.set(O.n);
        for (i = 0; i < n; i++) {
          if (!tch[i]) continue; var l0 = Math.hypot(s0[i * 3], s0[i * 3 + 1], s0[i * 3 + 2]) || 1, l1 = Math.hypot(s1[i * 3], s1[i * 3 + 1], s1[i * 3 + 2]) || 1, d = [0, 0, 0];
          for (j = 0; j < 3; j++) d[j] = s1[i * 3 + j] / l1 - s0[i * 3 + j] / l0; if (Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) < 1e-7) continue;
          n3.set(O.n[i * 3] + d[0], O.n[i * 3 + 1] + d[1], O.n[i * 3 + 2] + d[2]).normalize(); N.setXYZ(i, n3.x, n3.y, n3.z);
        }
      }
      function repere(c) { var w = wp(g('os_main' + c)), f = wp(g('os_doigt1_' + c)).sub(w).normalize(), sp = wp(g('os_doigt0_' + c)).sub(wp(g('os_doigt2_' + c))); sp.sub(f.clone().multiplyScalar(sp.dot(f))).normalize(); var nn = new TH.Vector3().crossVectors(f, sp); if (nn.dot(wp(g('os_pouce' + c)).sub(w)) < 0) nn.negate(); return { w: w, f: f, sp: sp, nn: nn }; }
      /* 1. dos bombé (u vers les doigts, s en travers, h côté dos) */
      var o = ECOUTE.dos, F = [repere(0), repere(1)], v = new TH.Vector3();
      tous.forEach(function (m) {
        var geo = m.geometry, P = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, bm = bmDe(m), add = [];
        var mains = [0, 1].map(function (c) { return ['os_main', 'os_doigt0_', 'os_doigt1_', 'os_doigt2_', 'os_pouce'].map(function (x) { return m.skeleton.bones.findIndex(function (b) { return b.name === x + c; }); }); });
        for (var i = 0; i < P.count; i++) {
          m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); var c = v.x < 0 ? 0 : 1, Fc = F[c], hw = 0, k;
          for (k = 0; k < 4; k++) if (mains[c].indexOf(si.getComponent(i, k)) >= 0) hw += sw.getComponent(i, k); if (hw < 0.01) continue;
          var d = v.clone().sub(Fc.w), u = d.dot(Fc.f), s = d.dot(Fc.sp) * (c ? -1 : 1), h = -d.dot(Fc.nn), t = Math.min(1, Math.max(0, (h - o.h0) / (o.h1 - o.h0)));
          var a = o.A * hw * t * t * (3 - 2 * t) * Math.exp(-((u - o.u0) * (u - o.u0)) / (2 * o.su * o.su)) * Math.exp(-((s - o.s0) * (s - o.s0)) / (2 * o.ss * o.ss)); if (a < 1e-6) continue;
          add.push([i, Fc.nn.clone().multiplyScalar(-a).applyMatrix3(new TH.Matrix3().setFromMatrix4(skinM(m, i, bm)).invert())]);
        }
        add.forEach(function (e) { P.setXYZ(e[0], P.getX(e[0]) + e[1].x, P.getY(e[0]) + e[1].y, P.getZ(e[0]) + e[1].z); });
      });
      /* 2. pic du poignet : poids d'os diffusés sur le maillage soudé autour du centre, position recalculée dans la pose, écart reconverti */
      var q = ECOUTE.pic, m0 = wp(g('os_main0')), m1 = wp(g('os_main1')), C = [new TH.Vector3(m0.x + q.rel[0], m0.y + q.rel[1], m0.z + q.rel[2]), new TH.Vector3(m1.x - q.rel[0], m1.y + q.rel[1], m1.z + q.rel[2])];
      peau.forEach(function (m) {
        var geo = m.geometry, P = geo.attributes.position, n = P.count, bm = bmDe(m), si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, nB = m.skeleton.bones.length, key = new Map(), wid = new Int32Array(n).fill(-1), nw = 0, i, id, b, j;
        var idx = geo.index; if (!idx) return; var ix = idx.array;
        /* zone utile seulement (rayon + 3 cm : sommets pondérés, leurs voisins et les triangles autour), soudée par position de liaison */
        var Wp = new Float32Array(n * 3), cand = new Uint8Array(n), rep = [];
        for (i = 0; i < n; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); Wp[i * 3] = v.x; Wp[i * 3 + 1] = v.y; Wp[i * 3 + 2] = v.z; if (Math.min(v.distanceTo(C[0]), v.distanceTo(C[1])) < q.r1 + 0.03) cand[i] = 1; }
        for (i = 0; i < n; i++) { if (!cand[i]) continue; var kk = Math.round(P.getX(i) * 1e5) + '_' + Math.round(P.getY(i) * 1e5) + '_' + Math.round(P.getZ(i) * 1e5); id = key.get(kk); if (id === undefined) { id = nw++; key.set(kk, id); rep.push(i); } wid[i] = id; }
        var wt = new Float32Array(nw);
        for (id = 0; id < nw; id++) { v.fromArray(Wp, rep[id] * 3); var dd = Math.min(v.distanceTo(C[0]), v.distanceTo(C[1])), tt = Math.min(1, Math.max(0, (q.r1 - dd) / (q.r1 - q.r0))); wt[id] = tt * tt * (3 - 2 * tt); }
        var nb = []; for (id = 0; id < nw; id++) nb.push(new Set());
        for (var t = 0; t < ix.length; t += 3) { var ta = wid[ix[t]], tb = wid[ix[t + 1]], tc = wid[ix[t + 2]]; if (ta < 0 || tb < 0 || tc < 0) continue; nb[ta].add(tb); nb[ta].add(tc); nb[tb].add(ta); nb[tb].add(tc); nb[tc].add(ta); nb[tc].add(tb); }
        var act = []; for (id = 0; id < nw; id++) { if (wt[id] > 0) { act.push(id); continue; } var vois = false; nb[id].forEach(function (x) { if (wt[x] > 0) vois = true; }); if (vois) act.push(id); }
        /* diffusion des poids d'os (Jacobi, tableaux compacts) : sommets pondérés + voisins, poids d'origine ; seuls les sommets pondérés changent */
        var cIx = new Int32Array(nw).fill(-1), Lc = []; act.forEach(function (id) { if (cIx[id] < 0) { cIx[id] = Lc.length; Lc.push(id); } nb[id].forEach(function (x) { if (cIx[x] < 0) { cIx[x] = Lc.length; Lc.push(x); } }); });
        var Wa = new Float32Array(Lc.length * nB), Wb, upd = [], vo = [];
        Lc.forEach(function (id, k) { var r = rep[id]; for (var kk = 0; kk < 4; kk++) Wa[k * nB + si.getComponent(r, kk)] += sw.getComponent(r, kk); });
        act.forEach(function (id) { if (wt[id] && nb[id].size) { upd.push(cIx[id]); vo.push(Array.from(nb[id]).map(function (x) { return cIx[x]; })); } });
        var bU = []; for (var bb = 0; bb < nB; bb++) for (var kk = bb; kk < Wa.length; kk += nB) if (Wa[kk]) { bU.push(bb); break; }   /* os présents dans la zone (les autres restent à 0) */
        for (var it = 0; it < q.it; it++) { Wb = Wa.slice(); for (var u = 0; u < upd.length; u++) { var ck = upd[u], ca = wt[Lc[ck]], vk = vo[u], nk = vk.length, o0 = ck * nB; for (var ub = 0; ub < bU.length; ub++) { bb = bU[ub]; var sm = 0; for (var jj = 0; jj < nk; jj++) sm += Wa[vk[jj] * nB + bb]; Wb[o0 + bb] = (1 - 0.5 * ca) * Wa[o0 + bb] + 0.5 * ca * sm / nk; } } Wa = Wb; }
        var W = { get: function (id) { return Wa.subarray(cIx[id] * nB, cIx[id] * nB + nB); } };
        var S = new TH.Matrix4(), bp = new TH.Vector3(), D = new TH.Vector3();
        for (i = 0; i < n; i++) {
          id = wid[i]; var a = wt[id]; if (!a) continue; var w = W.get(id);
          S.elements.fill(0); for (b = 0; b < nB; b++) if (w[b] > 1e-6) { var e = bm[b].elements; for (j = 0; j < 16; j++) S.elements[j] += w[b] * e[j]; }
          bp.set(P.getX(i), P.getY(i), P.getZ(i)); var nv = bp.clone().applyMatrix4(new TH.Matrix4().copy(m.matrixWorld).multiply(m.bindMatrixInverse).multiply(S).multiply(m.bindMatrix));
          m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); D.copy(nv).sub(v).multiplyScalar(a).applyMatrix3(new TH.Matrix3().setFromMatrix4(skinM(m, i, bm)).invert());
          P.setXYZ(i, P.getX(i) + D.x, P.getY(i) + D.y, P.getZ(i) + D.z);
        }
        normales(m); m.userData.picE = 1;
        /* normales du maillage corrigé DANS LA POSE (soudé), lissées, reconverties en liaison, fondues par le poids */
        var cur = new Float32Array(nw * 3); for (id = 0; id < nw; id++) { m.getVertexPosition(rep[id], v); v.applyMatrix4(m.matrixWorld); cur[id * 3] = v.x; cur[id * 3 + 1] = v.y; cur[id * 3 + 2] = v.z; }
        var NP = new Float32Array(nw * 3);
        for (t = 0; t < ix.length; t += 3) { var ia = wid[ix[t]], ib = wid[ix[t + 1]], ic = wid[ix[t + 2]]; if (ia < 0 || ib < 0 || ic < 0) continue; var ex = cur[ib * 3] - cur[ia * 3], ey = cur[ib * 3 + 1] - cur[ia * 3 + 1], ez = cur[ib * 3 + 2] - cur[ia * 3 + 2], fx = cur[ic * 3] - cur[ia * 3], fy = cur[ic * 3 + 1] - cur[ia * 3 + 1], fz = cur[ic * 3 + 2] - cur[ia * 3 + 2], cx = ey * fz - ez * fy, cy = ez * fx - ex * fz, cz = ex * fy - ey * fx; [ia, ib, ic].forEach(function (x) { NP[x * 3] += cx; NP[x * 3 + 1] += cy; NP[x * 3 + 2] += cz; }); }
        for (id = 0; id < nw; id++) { var l = Math.hypot(NP[id * 3], NP[id * 3 + 1], NP[id * 3 + 2]); if (l > 1e-20) { NP[id * 3] /= l; NP[id * 3 + 1] /= l; NP[id * 3 + 2] /= l; } }
        for (it = 0; it < q.nl; it++) { var Q = NP.slice(); act.forEach(function (id) { var a = wt[id], k = nb[id].size; if (!a || !k) return; var sx = 0, sy = 0, sz = 0; nb[id].forEach(function (x) { sx += NP[x * 3]; sy += NP[x * 3 + 1]; sz += NP[x * 3 + 2]; }); Q[id * 3] = (1 - a) * NP[id * 3] + a * (NP[id * 3] + sx) / (k + 1); Q[id * 3 + 1] = (1 - a) * NP[id * 3 + 1] + a * (NP[id * 3 + 1] + sy) / (k + 1); Q[id * 3 + 2] = (1 - a) * NP[id * 3 + 2] + a * (NP[id * 3 + 2] + sz) / (k + 1); }); NP.set(Q); }
        var N = geo.attributes.normal, n0 = new TH.Vector3(), n1 = new TH.Vector3(), M3 = new TH.Matrix3();
        for (i = 0; i < n; i++) { id = wid[i]; a = wt[id]; if (!a) continue; n1.set(NP[id * 3], NP[id * 3 + 1], NP[id * 3 + 2]); if (n1.lengthSq() < 1e-20) continue; n1.normalize(); M3.setFromMatrix4(skinM(m, i, bm)); n1.applyMatrix3(M3.invert()).normalize(); n0.set(N.getX(i), N.getY(i), N.getZ(i)).lerp(n1, a).normalize(); N.setXYZ(i, n0.x, n0.y, n0.z); }
      });
      /* écarts figés en forme « ecoute », géométrie d'origine remise */
      tous.forEach(function (m) {
        if (!m.userData.picE) normales(m);
        var P = m.geometry.attributes.position, N = m.geometry.attributes.normal, O = orig.get(m), dp = new Float32Array(O.p.length), dn = new Float32Array(O.n.length);
        for (var i = 0; i < dp.length; i++) { dp[i] = P.array[i] - O.p[i]; dn[i] = N.array[i] - O.n[i]; }
        P.array.set(O.p); N.array.set(O.n); P.needsUpdate = N.needsUpdate = true; delete m.userData.picE;
        var si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, cot = m.skeleton.bones.map(function (b) { var x = b.name.slice(-1); return x === '0' ? -1 : x === '1' ? 1 : 0; }), dc = [[dp.slice(), dn.slice()], [dp, dn]];   /* une forme par côté (une main peut lâcher le casque) : côté du sommet = os qui le pilotent */
        for (var vi = 0; vi < dp.length / 3; vi++) { var sc = 0; for (var kk = 0; kk < 4; kk++) sc += sw.getComponent(vi, kk) * cot[si.getComponent(vi, kk)]; for (var jj = 0; jj < 3; jj++) dc[sc > 0 ? 0 : 1][0][vi * 3 + jj] = dc[sc > 0 ? 0 : 1][1][vi * 3 + jj] = 0; }
        ajMorph(TH, m, 'ecoute0', dc[0][0], dc[0][1]); ajMorph(TH, m, 'ecoute1', dc[1][0], dc[1][1]); if (eMs.indexOf(m) < 0) eMs.push(m);
      });
    });
  }
  /* Transition de la pose écoute : chaque image, APRÈS le mixer (repos, salut, regard…), les os du bras sont amenés vers la pose v21
     selon E (lissé) : montée 0,6 s, descente 0,5 s, depuis n'importe quelle pose ; épaule descendue et forme « ecoute » au même rythme.
     Avant chaque mise à jour du mixer, ces os reprennent leur état de repos (ceux qu'aucun clip ne pilote, comme la position de l'épaule, ne restent pas décalés). */
  function ecoutePrep(scene) {
    eRest = []; var TH = T.THREE;
    [0, 1].forEach(function (c) {
      var s = c ? -1 : 1;
      [['os_bras', ECOUTE.b], ['os_avant', ECOUTE.a], ['os_main', ECOUTE.m], ['os_pouce', [0, 0, 0, 1]]].forEach(function (e) {
        var b = scene.getObjectByName(e[0] + c), q = e[1], off = null; if (!b) return;
        if (e[0] === 'os_bras' && b.parent) { b.parent.updateWorldMatrix(true, false); var w = b.parent.localToWorld(b.position.clone()); w.y += ECOUTE.dy; off = b.parent.worldToLocal(w).sub(b.position); }
        if (e[0] === 'os_avant' || e[0] === 'os_main') off = b.position.clone().multiplyScalar(ECOUTE.al - 1);   /* 26 déc : bras un peu allongé pour atteindre le milieu de l'écouteur */
        eRest.push({ b: b, c: c, p: b.position.clone(), q: b.quaternion.clone(), cible: new TH.Quaternion(q[0], s * q[1], s * q[2], q[3]), off: off });
      });
      if (!c) dRest = []; [0, 1, 2].forEach(function (i) { var dg = scene.getObjectByName('os_doigt' + i + '_' + c); if (dg) dRest.push({ b: dg, c: c, i: i, q: dg.quaternion.clone() }); });   /* doigts : serrés ou pliés en applaudissant */
      var pd = scene.getObjectByName('os_pied' + c); if (pd) pRest[c] = { b: pd, p: pd.position.clone(), q: pd.quaternion.clone() };
      var bh = scene.getObjectByName('os_bras' + c), hq = ECOUTE.hQ; if (bh) brasH[c] = { b: bh, q: new TH.Quaternion(hq[0], s * hq[1], s * hq[2], hq[3]) };   /* bras levé du clip bras_haut (fête) */
    });
  }
  /* Faim (cuisine) : les deux mains tiennent le ventre et la bouche devient une vague fine et régulière (comme le dessin de référence).
     Les bras sont trop courts pour le ventre : avant-bras et main s'allongent un peu (av, ma), seulement pendant ce geste.
     Bouche « ondule » : la bouche triste redessinée le long d'une vague (bas, bosse, creux, bosse, bas), chaque section posée
     perpendiculaire à la courbe (même épaisseur partout) ; forme ABSOLUE qui remplace les autres formes de bouche pendant le geste. */
  var FAIM = { q: [[-0.9012, -0.0416, -0.0234, -0.4307], [0.0788, 0.2151, -0.3921, 0.8909], [0.2194, -0.2273, -0.1232, 0.9407]], av: 1.6, ma: 1.6, mont: 0.4, onde: 0.0085, tours: 0.85, fin: 0.8, dy: 0, large: 1.35, pont: 0.32, leve: 0.22 }, mOnde = null;
  function faimPrep(scene) {
    var TH = T.THREE, m = scene.getObjectByName('bouche'); if (!m || !m.morphTargetDictionary) return;
    var g = m.geometry, p = g.attributes.position, nr = g.attributes.normal, n = p.count, it = m.morphTargetDictionary.bouche_triste, i, j, k;
    var tp = it != null ? g.morphAttributes.position[it] : null, tn = it != null && g.morphAttributes.normal ? g.morphAttributes.normal[it] : null;
    var V = [], x0 = 1e9, x1 = -1e9;
    for (i = 0; i < n; i++) { var vx = p.getX(i) + (tp ? tp.getX(i) : 0), vy = p.getY(i) + (tp ? tp.getY(i) : 0); V.push([vx, vy]); x0 = Math.min(x0, vx); x1 = Math.max(x1, vx); }
    var xm = (x0 + x1) / 2, h = (x1 - x0) / 40;
    function milieu(xs) { var lo = 1e9, hi = -1e9; V.forEach(function (v) { if (Math.abs(v[0] - xs) < h) { lo = Math.min(lo, v[1]); hi = Math.max(hi, v[1]); } }); return [lo, hi]; }
    var c0 = milieu(xm), r = (c0[1] - c0[0]) / 2, xa = x0 + r, xb = x1 - r, K = 24, A = [], ym = 0, B = [], K2 = 120;
    for (k = 0; k <= K; k++) { var mm = milieu(xa + (xb - xa) * k / K); A.push([xa + (xb - xa) * k / K, (mm[0] + mm[1]) / 2]); ym += A[k][1] / (K + 1); }   /* ligne médiane de la bouche triste */
    for (k = 0; k <= K2; k++) { var c = 2 * k / K2 - 1; B.push([xm + c * FAIM.large * (xb - xa) / 2,ym + FAIM.dy - FAIM.onde * Math.cos(2 * Math.PI * FAIM.tours * c)]); }   /* vague cible */
    function cumul(L) { var S = [0]; for (var q = 1; q < L.length; q++) S.push(S[q - 1] + Math.hypot(L[q][0] - L[q - 1][0], L[q][1] - L[q - 1][1])); return S.map(function (s) { return s / S[S.length - 1]; }); }
    var SA = cumul(A), SB = cumul(B);
    function surB(s) { var q = 0; while (q < B.length - 2 && SB[q + 1] < s) q++; var u = Math.min(1, Math.max(0, (s - SB[q]) / (SB[q + 1] - SB[q]))), dx = B[q + 1][0] - B[q][0], dy = B[q + 1][1] - B[q][1], l = Math.hypot(dx, dy); return [B[q][0] + u * dx, B[q][1] + u * dy, dx / l, dy / l]; }
    var dp = new Float32Array(n * 3), dn = new Float32Array(n * 3);
    for (i = 0; i < n; i++) {
      var v = V[i], best = 1e9, s = 0, tx = 1, ty = 0, px = 0, py = 0;
      for (j = 0; j < K; j++) {   /* point le plus proche sur la ligne médiane */
        var ax = A[j + 1][0] - A[j][0], ay = A[j + 1][1] - A[j][1], L2 = ax * ax + ay * ay, t = Math.min(1, Math.max(0, ((v[0] - A[j][0]) * ax + (v[1] - A[j][1]) * ay) / L2)), qx = A[j][0] + t * ax, qy = A[j][1] + t * ay, d = (v[0] - qx) * (v[0] - qx) + (v[1] - qy) * (v[1] - qy);
        if (d < best) { best = d; s = SA[j] + t * (SA[j + 1] - SA[j]); var la = Math.sqrt(L2); tx = ax / la; ty = ay / la; px = qx; py = qy; }
      }
      var ot = (v[0] - px) * tx + (v[1] - py) * ty, on = -(v[0] - px) * ty + (v[1] - py) * tx, b = surB(s), nx = b[0] + ot * b[2] - on * FAIM.fin * b[3], ny = b[1] + ot * b[3] + on * FAIM.fin * b[2];
      dp[3 * i] = nx - p.getX(i); dp[3 * i + 1] = ny - p.getY(i); dp[3 * i + 2] = tp ? tp.getZ(i) : 0;
      var a = Math.atan2(b[3], b[2]) - Math.atan2(ty, tx), ca = Math.cos(a), sa = Math.sin(a), sx = nr.getX(i) + (tn ? tn.getX(i) : 0), sy = nr.getY(i) + (tn ? tn.getY(i) : 0);   /* normale tournée avec la courbe */
      dn[3 * i] = ca * sx - sa * sy - nr.getX(i); dn[3 * i + 1] = sa * sx + ca * sy - nr.getY(i); dn[3 * i + 2] = tn ? tn.getZ(i) : 0;
    }
    ajMorph(TH, m, 'ondule', dp, dn); mOnde = m;
  }
  function faimMaj(dt) {
    var v = S.fT || 0, on = !!S.faim && !enEcoute() && S.saut === -1, W = ventrePoids(), f = v || on || S.fB; if (!f && !W && !S.vT) { S.vE = null; return; }
    S.vT = !!W; W = W || [0, 0, 0];   /* assise : le même geste sans la faim (mains sur le ventre, visage inchangé), une main ou les deux */
    v = S.fT = on ? Math.min(1, v + dt / FAIM.mont) : Math.max(0, v - dt / FAIM.mont);
    var F = v * v * (3 - 2 * v), Es = S.vE = [S.dou && S.dou.on ? 0 : Math.max(F, W[0]), Math.max(F, W[1])], TH = T.THREE, noms = ['os_bras', 'os_avant', 'os_main'];
    eRest.forEach(function (r) {
      var k = noms.indexOf(r.b.name.slice(0, -1)); if (k < 0) return;
      var s = r.c ? -1 : 1, q = FAIM.q[k], E = Es[r.c];
      r.b.quaternion.slerp(new TH.Quaternion(q[0], s * q[1], s * q[2], q[3]).normalize(), E);
      if (k) r.b.position.copy(r.p).multiplyScalar(1 + ((k === 1 ? FAIM.av : FAIM.ma) - 1) * E);
    });
    if (S.aT) eRest.forEach(function (r) {   /* 22 déc (demande utilisateur) : assise, la main passait à travers la cuisse : le bras se lève par-dessus (pont, au milieu du geste) et tient le ventre plus haut (leve) */
      if (r.b.name.slice(0, -1) !== 'os_bras' || !r.b.parent) return;
      var pq = r.b.parent.getWorldQuaternion(new TH.Quaternion()).invert(), s = r.c ? -1 : 1, E = Es[r.c];
      [[new TH.Vector3(1, 0, 0), -FAIM.pont * Math.sin(Math.PI * E)], [new TH.Vector3(0, 0, 1), s * (FAIM.leve + W[2]) * E]].forEach(function (x) { r.b.quaternion.premultiply(new TH.Quaternion().setFromAxisAngle(x[0].applyQuaternion(pq), x[1] * S.aT)); });
    });
    /* bouche : jamais un fondu avec une autre bouche. La vague ne se forme qu'une fois la bouche triste du clip tenue (à son plateau),
       et redevient la bouche triste avant que le clip ne la relâche (tenir() la garde tant que fB > 0) : triste ↔ vague, deux traits fins. */
    if (!mOnde || !f) return;
    var a = S.acts.expr_tristesse, w = S.fB || 0, tenue = on && a && a.paused;
    w = S.fB = tenue ? Math.min(1, w + dt / FAIM.mont) : Math.max(0, w - dt / FAIM.mont);
    var B = w * w * (3 - 2 * w), I = mOnde.morphTargetInfluences, d = mOnde.morphTargetDictionary;
    var t = d.bouche_triste; if (I[t] !== S.fEcrit) S.fMix = I[t];   /* le mixer n'écrit un poids que s'il change : on garde sa dernière valeur (sinon le produit s'accumule) */
    I[d.ondule] = B; I[t] = S.fEcrit = (S.fMix || 0) * (1 - B);
  }
  /* 23 déc (demande utilisateur) : triste, elle se FROTTE LES YEUX (le bas, sans les couvrir). Deux mains, ou une seule si l'autre est prise (coucou, tétine).
     C'est le bras du geste du ventre (FAIM), ENTIER, pivoté en bloc depuis l'épaule jusqu'à l'œil (idée de l'utilisateur) : z = montée, y = vers le visage ; av, ay, ma = pli de l'avant-bras (montée, vers le nez) et de la main (rad) ; kb, ka = longueur du bras et de l'avant-bras, eb, ea = leur épaisseur, réglées sur le trait bleu de l'utilisateur : le dessous descend, le bord extérieur ne bouge pas (sinon « trop musclé ») (à 1,6 le bras s'arrêtait trop court, « bras de nain »).
     Refusés : bras recalculé jusqu'à l'œil (avant-bras étiré, « élastique »), avant-bras affiné, coude qui ressort. Trois poses (centre, plus haut, plus dedans) mélangées = petit rond de la main. */
  var FROT = { coude: [0.5, -0.8, -0.25], mou: 1.1, pris: 0.2, suit: 0.6, pouce: 0.8 /* main tournée sur elle-même (radians) : pouces vers le corps */, main: [0.03, 0.02, -0.02], assise: 0.025, prem: 2.5, pause: [30, 40], z: 0.625, y: 0.415, x: 0, av: 0.685, ay: 0.315, ma: 0, kb: 2.1, ka: 2.02, eb: 1.08, ea: 1.15, rz: 0.06, ra: 0.12, ferme: [0.35, 0.8], tab: null, veut: false };
  /* 23 déc (demande utilisateur) : elle APPLAUDIT : CALQUÉ sur son image (banc : modele()) : main du bras 0 (b0) pivotée vers l'avant, doigts séparés vers nous (debout, de dos et doigts serrés, elle ne ressemblait pas à une main : refusé) ; main du bras 1 (b1) tournée, PAUME vers l'autre main, doigts vers nous et un peu vers le haut (couchée comme sur l'image, elle tapait du bout des doigts : refusé) ; elles se rejoignent au milieu et s'écartent toutes les deux ; épaules un peu rentrées et baissées (dep). Même principe que FROT ; doigts, paume = directions de la main (monde, écrites pour le bras 1, le bras 0 est en miroir),
     mz, my = petit pivot de l'épaule et oy = ouverture au COUDE entre deux coups (à l'épaule, elle ressortait du corps comme un moignon). Refusés : bras presque droits (« élastique »), doigts en triangle, paumes jointes debout (« moine qui prie »). */
  var BRAVO = { jeu: 0.13, colle: 0.3, uni: 0.85, pont: 0.45, delai: 500, attente: 9000, veut: 0,
    b0: { z: 0.527, y: 0.294, x: -0.252, av: -0.494, ay: 0.02, kb: 1.7, ka: 2.75, eb: 1.1, ea: 1.2, doigts: [-0.4, 0.25, 0.85], dep: [0.0075, -0.035, -0.0225], paume: [-1, 0.2, -0.4], ep: [0, 0.5], eh: 1.15, po: 0.2, fi: 0.16, serre: 0, plie: 0.1, pouce: 0.7, mz: 0, my: -0.03, oy: 0.42, tab: null },
    b1: { z: 0.527, y: 0.294, x: -0.252, av: -0.494, ay: 0.02, kb: 1.7, ka: 2.75, eb: 1.1, ea: 1.2, doigts: [-0.4, 0.25, 0.85], dep: [0.0075, -0.035, -0.0225], paume: [-1, 0.2, -0.4], ep: [0, 0.5], eh: 1.15, po: 0.2, fi: 0.16, serre: 0, plie: 0.1, pouce: 0.7, mz: 0, my: -0.03, oy: 0.42, tab: null } };   /* b1 = copie exacte de b0 : bras parfaitement symétriques (demande utilisateur) ; changer les deux ensemble */
  /* colle : part du mouvement où les mains restent jointes (sinon, à cette vitesse, on ne voit pas le coup) */
  function bravoFin() {   /* arrêt en douceur : on passe à la descente des bras, depuis la hauteur où ils sont ; ph : le battement continue sans saut de pose */
    var J = S.mb, o = MAINS[6], t; if (!J || J.k !== 6) return;
    t = o.d - o.e * Math.min(1, J.t / o.e); if (t > J.t) { J.ph = (J.ph || 0) + J.t - t; J.t = t; }
  }
  function applaudir(encore) {   /* encore (cœur envoyé, ma moitié déjà pleine) : elle s'interrompt, resaute, puis applaudit de nouveau ; cœurs à la suite = seulement des sauts, applaudissements à la fin */
    if (!S || S.dead) return; var en = S.mb && S.mb.k === 6; if (en && !encore) return;
    BRAVO.veut = Date.now() + BRAVO.attente;
    if (en && !S.assis && S.saut === -1) { bravoFin(); S.saut = 0; }
  }   /* demandé : joué dès que les mains sont libres (mainsMaj), oublié sinon */
  function frotPrep(R) {   /* bras 1 ; le bras 0 est son miroir */
    R = R || FROT;
    var TH = T.THREE, V = TH.Vector3, Q = TH.Quaternion, os = {}, noms = ['os_bras1', 'os_avant1', 'os_main1'], sv; if (!tetRest || noms.some(function (n) { return !tetRest[n]; })) return;
    noms.forEach(function (n) { os[n] = tetRest[n].b; }); sv = noms.map(function (n) { return os[n].quaternion.clone(); });
    function tourne(n, ax, a) { os[n].scale.set(1, 1, 1); var pq = os[n].parent.getWorldQuaternion(new Q()).invert(); os[n].quaternion.premultiply(new Q().setFromAxisAngle(ax.applyQuaternion(pq), a)); }
    R.tab = (R === FROT ? [[0, 0, 0], [R.rz, 0, 0], [0, R.ra, 0]] : [[0, 0, 0], [0, 0, 1]]).map(function (e) {
      noms.forEach(function (n, j) { var q = FAIM.q[j]; os[n].quaternion.set(q[0], -q[1], -q[2], q[3]).normalize(); });
      tourne('os_bras1', new V(0, 0, 1), -R.z - e[0]); tourne('os_bras1', new V(0, 1, 0), R.y); tourne('os_bras1', new V(1, 0, 0), R.x);
      tourne('os_avant1', new V(0, 1, 0), -R.ay); tourne('os_avant1', new V(0, 0, 1), -R.av - e[1]);
      if (R.ma) tourne('os_main1', new V(0, 0, 1), -R.ma);
      if (R.doigts) {   /* la main entière est tournée en bloc : doigts, puis paume */
        var base = function (y, p) { y = y.normalize(); p = p.addScaledVector(y, -p.dot(y)).normalize(); return new TH.Matrix4().makeBasis(p, y, new V().crossVectors(p, y)); };
        /* aucune torsion visible : coude et poignet ne font que PLIER, toute la rotation du bras sur lui-même est à l'épaule (cachée dans le corps) ; répartie sur l'avant-bras et le poignet, elle faisait un bras tordu, « élastique » */
        var dir = function (n) { return new V(0, 1, 0).applyQuaternion(os[n].getWorldQuaternion(new Q())).normalize(); }, d1 = dir('os_bras1'), d2 = dir('os_avant1'), dh = new V().fromArray(R.doigts).normalize();
        var qh = new Q().setFromRotationMatrix(base(new V().fromArray(R.doigts), new V().fromArray(R.paume)).multiply(base(new V(0, 1, 0), new V(-0.95, 0, 0.3)).invert()));
        var qa = new Q().setFromUnitVectors(dh, d2).multiply(qh), qb = new Q().setFromUnitVectors(d2, d1).multiply(qa);
        var tz = os.os_bras1.getWorldQuaternion(new Q()).invert().multiply(qb), ph = 2 * Math.atan2(tz.y, tz.w), tour = function (q, part) { q.multiply(new Q().setFromAxisAngle(new V(0, 1, 0), -(1 - part) * ph)); }; if (ph > Math.PI) ph -= 2 * Math.PI; if (ph < -Math.PI) ph += 2 * Math.PI; R.ph = ph;
        if (R.ep) { tour(qb, R.ep[0]); tour(qa, R.ep[1]); }   /* ep : part de la rotation prise à l'épaule, puis au coude (tout à l'épaule = un pli) */
        os.os_bras1.quaternion.copy(os.os_bras1.parent.getWorldQuaternion(new Q()).invert().multiply(qb)); os.os_avant1.quaternion.copy(qb.clone().invert().multiply(qa)); os.os_main1.quaternion.copy(qa.clone().invert().multiply(qh));
      }
      if (e[2]) { tourne('os_bras1', new V(0, 0, 1), -R.mz); tourne('os_bras1', new V(0, 1, 0), R.my); if (R.oy) tourne('os_avant1', new V(0, 1, 0), R.oy); }   /* mains écartées : tout le bras pivote à l'épaule, rien ne s'étire */
      return { q: noms.map(function (n) { return os[n].quaternion.clone(); }), k: [1, R.kb, R.ka] };
    });
    noms.forEach(function (n, j) { os[n].quaternion.copy(sv[j]); }); T.scene.updateMatrixWorld(true);
  }
  /* EFFET DU CLAQUEMENT (demande utilisateur : dynamique), à chaque coup, symétrique autour du point de contact c : éclats en goutte qui jaillissent (traits : [angle en degrés, taille]), petit flash doux derrière les mains, étoiles qui retombent un coup sur deux.
     rx, ry : contour des mains, d'où partent les éclats ; vie : durée en s ; penche : les éclats changent un peu d'angle d'un coup à l'autre. */
  var CHOC = { c: [0.0055, -0.17], rx: 0.112, ry: 0.082, z: 0.42, vie: 0.2, penche: 5, elan: 0.045, l: 0.052, e: 0.0088, traits: [[43, 1], [18, 0.8], [310, 0.95]], etoiles: [[50, 1], [8, 0.8]], vol: 0.1, chute: 0.04, te: 0.021, vieE: 0.45, flash: 0.13, fz: 0.29, vieF: 0.1 };   /* aucun éclat vers le haut : sur la bouche, il faisait des dents de vampire */
  function chocMaj(v, t, f) {   /* v = présence du geste, t = temps du geste, f = durée d'un claquement */
    var TH = T.THREE, C = CHOC, g = T.choc, rad = Math.PI / 180;
    if (!g) {
      if (v < 0.9) return;
      var mat = function (c) { return new TH.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: TH.DoubleSide, toneMapped: false }); };
      g = T.choc = new TH.Group(); var G = g.userData = { m: mat(0xfff0c4), et: [], tr: [], e: [] };
      var s = new TH.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.35, 0.35, 0.5, 0.62, 0.5, 0.82); s.bezierCurveTo(0.5, 1.06, -0.5, 1.06, -0.5, 0.82); s.bezierCurveTo(-0.5, 0.62, -0.35, 0.35, 0, 0);
      var gt = new TH.ShapeGeometry(s, 8), se = new TH.Shape(), i; for (i = 0; i <= 8; i++) { var q = i * Math.PI / 4, d = i % 2 ? 0.36 : 1; se[i ? 'lineTo' : 'moveTo'](d * Math.sin(q), d * Math.cos(q)); }
      var ge = new TH.ShapeGeometry(se);
      [1, -1].forEach(function (c) {
        C.traits.forEach(function (x) { if (c < 0 && x[0] % 180 === 90) return; var m = new TH.Mesh(gt, G.m); m.userData = { a: x[0], k: x[1], c: c }; G.tr.push(m); g.add(m); });
        C.etoiles.forEach(function (x, j) { var mt = mat(j ? 0xffa9bd : 0xffdc7a), m = new TH.Mesh(ge, mt); m.userData = { a: x[0], k: x[1], c: c }; G.e.push(m); g.add(m); });
      });
      var gf = new TH.CircleGeometry(1, 28), n = gf.attributes.position.count, co = new Float32Array(n * 4); for (i = 0; i < n; i++) co.set([1, 1, 1, i ? 0 : 1], i * 4); gf.setAttribute('color', new TH.BufferAttribute(co, 4));
      G.f = new TH.Mesh(gf, mat(0xfff3d2)); G.f.material.vertexColors = true; G.f.position.set(C.c[0], C.c[1], C.fz); g.add(G.f);
      g.traverse(function (m) { m.renderOrder = 3; }); G.f.renderOrder = 0.5; T.root.add(g);
    }
    var U = g.userData, k = Math.floor(t / f), dt = t - k * f, p = dt / C.vie, ok = v > 0.9 && p < 1, o = p < 0.55 ? 1 : Math.max(0, (1 - p) / 0.45), s1 = 1 - Math.pow(1 - Math.min(1, p), 3); g.visible = v > 0.05;
    U.m.opacity = o;
    U.tr.forEach(function (m) { m.visible = ok; if (!ok) return; var w = m.userData, a = (w.a + (w.a % 180 === 90 ? 0 : (k % 2 ? 1 : -1) * C.penche)) * rad, x = Math.cos(a), y = Math.sin(a), dx = C.elan * s1 * w.k, L = C.l * w.k * (p < 0.25 ? 0.4 + 2.4 * p : 1 - 0.75 * (p - 0.25) / 0.75);
      m.position.set(C.c[0] + w.c * x * (C.rx + dx), C.c[1] + y * (C.ry + dx), C.z); m.rotation.z = Math.atan2(y, w.c * x) - Math.PI / 2; m.scale.set(C.e * 2 * w.k * (1 - 0.35 * p), L, 1); });
    var pf = dt / C.vieF; U.f.visible = ok && pf < 1; if (U.f.visible) { var R = C.flash * (0.6 + 0.4 * pf); U.f.scale.set(R, R * 0.8, 1); U.f.material.opacity = 0.8 * (1 - pf); }
    var k2 = k - k % 2, d2 = t - k2 * f, pe = d2 / C.vieE, oe = v > 0.9 && pe < 1;   /* étoiles : un coup sur deux, elles vivent plus longtemps que les éclats */
    U.e.forEach(function (m) { m.visible = oe; if (!oe) return; var w = m.userData, a = w.a * rad, d = C.vol * (1 - Math.pow(1 - pe, 2)) * w.k, z = C.te * w.k * Math.min(1, pe * 5) * (pe > 0.6 ? (1 - pe) / 0.4 : 1);
      m.position.set(C.c[0] + w.c * Math.cos(a) * (C.rx + d), C.c[1] + Math.sin(a) * (C.ry + d) - C.chute * pe * pe, C.z); m.rotation.z = -w.c * pe * 1.6; m.scale.set(z, z, 1); m.material.opacity = Math.min(1, (1 - pe) * 3); });
  }
  function doigtsMaj(RR, E) {   /* RR = réglages des deux mains, ou null = doigts rendus à leur repos ; serre = doigts rapprochés, plie = doigts vers la paume (rad) */
    var Q = T.THREE.Quaternion, V = T.THREE.Vector3; if (!RR && !S.dgA) return; S.dgA = !!RR;
    dRest.forEach(function (r) { r.b.quaternion.copy(r.q); var R = RR && RR[r.c], e = R ? E[r.c] : 0, s = r.c ? 1 : -1; if (!e) return;
      r.b.quaternion.premultiply(new Q().setFromAxisAngle(new V(1, 0, 0), (1 - r.i) * (R.serre || 0) * e)).premultiply(new Q().setFromAxisAngle(new V(0, 0, 1), s * (R.plie || 0) * e)); });
  }
  function frotMaj() {
    var dents = T.dents || (T.dents = T.root.getObjectByName('bouche_dents')), db = !!S.acts.expr_bravo; if (dents && db !== !!S.dB) { S.dB = db; dents.visible = !db; }
    var J = S.mb, o = J && MAINS[J.k], cl = T.clips.clignement; if (!o || !(o.yeux || o.bravo) || !cl) { if (S.bU) CACHE.b.forEach(function (b) { if (b && b.material) b.material.transparent = false; }); S.yE = S.bU = null; doigtsMaj(null); if (T.choc) T.choc.visible = false; if (S.yT) eRest.forEach(function (r) { r.b.scale.set(1, 1, 1); }); S.yT = false; if (S.yA) { S.yA.stop(); S.yA = null; } return; }
    var RR = o.bravo ? [BRAVO.b0, BRAVO.b1] : [FROT, FROT]; RR.forEach(function (R) { if (!R.tab) frotPrep(R); }); if (!RR[0].tab || !RR[1].tab) return; S.yT = true;
    var u = mainsU(J, o) * (S.aT ? 1 : S.dW || 0), a = 2 * Math.PI * (J.t + (o.bravo ? J.ph || 0 : 0)) / o.f, cx = o.bravo ? BRAVO.jeu + (1 - BRAVO.jeu) * Math.max(0, Math.abs(Math.sin(a / 2)) - BRAVO.colle) / (1 - BRAVO.colle) : Math.cos(a), cy = o.bravo ? 0 : Math.sin(a), Q = T.THREE.Quaternion, noms = ['os_bras', 'os_avant', 'os_main'];
    S.yE = [J.c === 1 ? 0 : u * (1 - lisse(S.aG)), J.c === 0 || (o.yeux && S.tet && S.tet.on && !S.tet.sol) ? 0 : u]; doigtsMaj(o.bravo ? RR : null, S.yE); S.bU = o.bravo ? S.yE.map(function (e) { return e * BRAVO.uni; }) : null; CACHE.b.forEach(function (b, c) { if (b && b.material) b.material.transparent = !!(S.bU && S.bU[c]); }); if (o.bravo) chocMaj(Math.min(S.yE[0], S.yE[1]), J.t + (J.ph || 0), o.f); else if (T.choc) T.choc.visible = false;
    eRest.forEach(function (r) {
      var j = noms.indexOf(r.b.name.slice(0, -1)), e = S.yE[r.c], s = r.c ? 1 : -1; if (j < 0) { if (e && o.bravo && RR[r.c].pouce) r.b.quaternion.premultiply(new Q().setFromAxisAngle(new T.THREE.Vector3(1, 0, 0), -RR[r.c].pouce * e)); return; } if (!e) { r.b.scale.set(1, 1, 1); return; }
      var R = RR[r.c], P = R.tab, P2 = P[2] || P[0];
      var c = ['x', 'y', 'z', 'w'].map(function (n) { var q0 = P[0].q[j][n]; return q0 + (P[1].q[j][n] - q0) * cx + (P2.q[j][n] - q0) * cy; }), k = P[0].k[j] + (P[1].k[j] - P[0].k[j]) * cx + (P2.k[j] - P[0].k[j]) * cy;
      r.b.quaternion.slerp(new Q(c[0], s * c[1], s * c[2], c[3]).normalize(), e); if (o.bravo && !j && r.b.parent) r.b.quaternion.premultiply(new Q().setFromAxisAngle(new T.THREE.Vector3(1, 0, 0).applyQuaternion(r.b.parent.getWorldQuaternion(new Q()).invert()), -BRAVO.pont * Math.sin(Math.PI * e)));   /* pont : en montant, la main passe devant le ventre, pas dedans */
      if (!j && R.dep) r.b.position.set(r.p.x - s * R.dep[0] * e, r.p.y + R.dep[1] * e, r.p.z + R.dep[2] * e);   /* dep : applaudir, épaule un peu rentrée, baissée, reculée (retouche de la patate nue validée par l'utilisateur) : la même dans toutes les vues et toutes les tenues */
      if (j) r.b.position.copy(r.p).multiplyScalar(1 + (k - 1) * (o.bravo ? e * e * e : e));   /* applaudir : le bras se lève d'abord, il n'atteint sa longueur qu'une fois devant (sinon il s'étire vers le bas) */
      var ga = 1 + (R.ea - 1) * e, gb = 1 + (R.eb - 1) * e, g = j === 0 ? gb : j === 1 ? ga / gb : 1 / ga; var h = j === 2 && R.eh ? 1 + (R.eh - 1) * e : 1; r.b.scale.set(g * h, h, g * h);   /* eh : taille de la main ; bras et avant-bras un peu plus épais (trait bleu de l'utilisateur), main à sa taille */
    });
    if (o.bravo) return;
    /* yeux fermés dessous : on pilote le TEMPS d'une copie du clignement, jamais un mélange de poids */
    if (!S.yA) { var c2 = T.clips.frot_yeux || (T.clips.frot_yeux = new T.THREE.AnimationClip('frot_yeux', cl.duration, cl.tracks)); S.yA = T.mixer.clipAction(c2); S.yA.reset(); S.yA.setEffectiveWeight(999); S.yA.play(); S.yA.paused = true; }
    S.yA.time = 0.02 + 0.11 * Math.max(0, Math.min(1, (Math.max(S.yE[0], S.yE[1]) - FROT.ferme[0]) / (FROT.ferme[1] - FROT.ferme[0])));
  }
  function frotter() { if (S && !S.dead) FROT.veut = true; }   /* essai à la demande (banc) */
  function faim(on) { if (S && !S.dead) S.faim = !!on; }
  /* 18 déc : TÉTINE du stade bébé (réglages validés dans _cmp/tetine-bras.js). Tenue baissée dans la main droite (bras 1) ; portée à la
     bouche par moments (toutes les 15–25 s, gardée 6–10 s : choix utilisateur), jamais en mangeant ni en parlant ; avant l'écoute
     elle redescend, puis le geste se fait tétine en main ; faim : tétine baissée gardée ; salut et fête : seule l'autre main se lève. Bras : IK à deux os sur la pose d'origine du fichier + maillage
     allongé (bras ×k depuis l'épaule, avant-bras ×k2, main ×1,2, avant-bras épaissi), table précalculée de la pose baissée (t 0) à la bouche (t 1). */
  var TETP = { pos: [0, -0.07, 0.245], avance: 0.03, monte: 1.2, descend: 0.8, tous: [15, 25], garde: [6, 10], ret: 0.4, N: 24, cote: [-0.015, 0, -0.035], epaule: { ep: [0.02, 0, 0.02], plie: 0.97 },
    BAS: { prise: { G: [.2, -.19, .27], E: [.29, -.17, .15], u: [-.7, 0, .7], ep: [1, 1.15], main: 1.2, rampe: 1 }, mainRepos: [0, 270], tenir: { rot: [['x', 65], ['z', 30]], d: [-.002, .026, -.016], s: 1.125 } },
    HAUT: { prise: { G: [.131, -.142, .301], E: [.25, -.23, .17], u: [-.5, .87, 0], ep: [1, 1.15], main: 1.2, rampe: 1 }, mainRepos: [45, 235] } },
    TET_OS = ['os_bras1', 'os_avant1', 'os_main1', 'prise1', 'os_doigt0_1', 'os_doigt1_1', 'os_doigt2_1', 'os_pouce1'], tetRest = null, dRest = [], TP = null, tetOrig = new Map(), tetPoids = new Map();
  function lisse(x) { return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); }
  function tetPrep(ob) {
    var TH = T.THREE, V = TH.Vector3, Q = TH.Quaternion, root = T.root, os = {};
    if (!tetRest || TET_OS.some(function (n) { return !tetRest[n]; })) return;
    TET_OS.forEach(function (n) { os[n] = tetRest[n].b; });
    var sv = etatOs(root), rp = root.position.clone(), rq = root.quaternion.clone(), rs = root.scale.clone(); if (poseRefE) remettre(poseRefE);   /* 24 déc : TOUS les os à la pose d'origine, taille comprise : l'objet se charge parfois en plein geste (yeux frottés = bras épaissi) et le réglage, calculé une seule fois, restait faux */
    root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.set(1, 1, 1);
    function maj() { T.scene.updateMatrixWorld(true); }
    function repos() { TET_OS.forEach(function (n) { os[n].position.copy(tetRest[n].p); os[n].quaternion.copy(tetRest[n].q); }); maj(); }
    function wp(o) { o.updateWorldMatrix(true, false); return o.getWorldPosition(new V()); }
    function wq(o) { o.updateWorldMatrix(true, false); return o.getWorldQuaternion(new Q()); }
    function viser(b, enfant, cible) { var p = wp(b), c = wp(enfant), q = new Q().setFromUnitVectors(c.clone().sub(p).normalize(), cible.clone().sub(p).normalize()); b.quaternion.copy(wq(b.parent).invert().multiply(q.multiply(wq(b)))); b.updateMatrixWorld(true); }
    repos();
    var S0 = wp(os.os_bras1), L1 = wp(os.os_avant1).distanceTo(S0), L2 = wp(os.os_main1).distanceTo(wp(os.os_avant1)), hl0 = wp(os.prise1).distanceTo(wp(os.os_main1)), qMain = wq(os.os_main1);
    function prendre(o) {   /* coude imposé (E) : bras et avant-bras allongés chacun ; la main (×main) pointe vers la prise G */
      repos(); var G = new V().fromArray(o.G), u = new V().fromArray(o.u).normalize(), W = G.clone().sub(u.multiplyScalar(hl0 * o.main)), E = new V().fromArray(o.E);
      var k = E.distanceTo(S0) / L1, k2 = W.distanceTo(E) / L2;
      os.os_avant1.position.copy(tetRest.os_avant1.p).multiplyScalar(k); os.os_main1.position.copy(tetRest.os_main1.p).multiplyScalar(k2);
      ['prise1', 'os_doigt0_1', 'os_doigt1_1', 'os_doigt2_1', 'os_pouce1'].forEach(function (n) { os[n].position.copy(tetRest[n].p).multiplyScalar(o.main); }); maj();
      viser(os.os_bras1, os.os_avant1, E); viser(os.os_avant1, os.os_main1, W); viser(os.os_main1, os.prise1, G); maj();
      return { k: k, k2: k2 };
    }
    function mainRepos(az, th) {   /* main de repos tournée EN BLOC : 3/4 (az° autour de Y) puis pivot th° dans le plan de l'écran */
      var R = new Q().setFromAxisAngle(new V(0, 0, 1), th * Math.PI / 180).multiply(new Q().setFromAxisAngle(new V(0, 1, 0), -az * Math.PI / 180)).multiply(qMain.clone());
      os.os_main1.quaternion.copy(wq(os.os_main1.parent).invert().multiply(R)); maj();
    }
    var A = TETP.BAS, B = TETP.HAUT, tab = [], i;
    for (i = 0; i <= TETP.N; i++) {
      var a = lisse(i / TETP.N), mix = function (x, y) { return x.map(function (v, j) { return v + (y[j] - v) * a; }); }, G = mix(A.prise.G, B.prise.G);
      G[2] += TETP.avance * Math.sin(Math.PI * a);   /* en milieu de geste la main passe plus en avant (sinon le bas de la tétine entre dans le ventre) */
      var r = prendre({ G: G, E: mix(A.prise.E, B.prise.E), u: mix(A.prise.u, B.prise.u), main: A.prise.main });
      var rm = mix(A.mainRepos, B.mainRepos); mainRepos(rm[0], rm[1]);
      tab.push({ q: [os.os_bras1.quaternion.clone(), os.os_avant1.quaternion.clone(), os.os_main1.quaternion.clone()], k: r.k, k2: r.k2 });
    }
    /* place de la tétine DANS LA MAIN : baissée (tenue par l'anneau) et à la bouche (vue depuis la main de la pose tenue) */
    var anneau = null; ob.traverse(function (c) { if (c.isMesh && /anneau/.test(c.material.name)) anneau = c; });
    function poser(s) { ob.removeFromParent(); T.scene.add(ob); ob.position.fromArray(TETP.pos); ob.quaternion.identity(); ob.scale.setScalar(s); ob.updateMatrixWorld(true); }
    prendre(A.prise); mainRepos(A.mainRepos[0], A.mainRepos[1]); poser(A.tenir.s);
    var loc = ob.worldToLocal(new TH.Box3().setFromObject(anneau).getCenter(new V()));
    A.tenir.rot.forEach(function (e) { ob.quaternion.premultiply(new Q().setFromAxisAngle(new V(e[0] === 'x' ? 1 : 0, e[0] === 'y' ? 1 : 0, e[0] === 'z' ? 1 : 0), e[1] * Math.PI / 180)); });
    ob.position.copy(wp(os.prise1).add(new V().fromArray(A.tenir.d)).sub(loc.multiplyScalar(ob.scale.x).applyQuaternion(ob.quaternion))); ob.updateMatrixWorld(true);
    os.os_main1.attach(ob); var mBas = ob.matrix.clone();
    prendre(B.prise); mainRepos(B.mainRepos[0], B.mainRepos[1]); poser(1); os.os_main1.attach(ob); var mHaut = ob.matrix.clone();
    var d = [new V(), new Q(), new V(), new V(), new Q(), new V()]; mBas.decompose(d[0], d[1], d[2]); mHaut.decompose(d[3], d[4], d[5]);
    remettre(sv); root.position.copy(rp); root.quaternion.copy(rq); root.scale.copy(rs); maj();
    var piece = []; ob.traverse(function (c) { if (c.isMesh && /anneau|bouton/.test(c.material.name)) piece.push(c.material); });
    TP = { os: os, tab: tab, d: d, piece: piece, geos: null, cle: '', devant: null };
    tetPlace(0);
  }
  function tetPlace(w) {   /* tétine dans la main : de la prise baissée (w 0) à la bouche (w 1) */
    var ob = accObj.tet, d = TP.d; if (!ob) return;
    ob.position.copy(d[0]).lerp(d[3], w); ob.quaternion.copy(d[1]).slerp(d[4], w); ob.scale.copy(d[2]).lerp(d[5], w);
    var dv = w < 0.5; if (dv !== TP.devant) { TP.devant = dv; TP.piece.forEach(function (m) { m.polygonOffset = dv; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = dv ? 8000 : 0; m.needsUpdate = true; }); }   /* tenue baissée : le pouce traverse l'anneau, la main passe devant l'anneau et le bouton */
  }
  function tetGeos(c) {   /* maillages liés aux os du bras droit (peau, manches du haut, moufles) : pivots au repère d'origine (bind) */
    var L = [], vus = [], RX = new RegExp('^(os_main' + c + '|os_doigt\\d_' + c + '|os_pouce' + c + ')$');
    T.root.traverse(function (m) {
      if (!m.isSkinnedMesh) return; var sk = m.skeleton, ix = function (n) { return sk.bones.findIndex(function (b) { return b.name === n; }); };
      var iS = ix('os_bras' + c), iE = ix('os_avant' + c), iW = ix('os_main' + c), pos = m.geometry.attributes.position; if (iE < 0 || iW < 0 || vus.indexOf(pos) >= 0) return; vus.push(pos);
      var bp = function (k) { return new T.THREE.Vector3().setFromMatrixPosition(sk.boneInverses[k].clone().invert()).applyMatrix4(m.bindMatrixInverse); };   /* repère de la géométrie (habits : bindMatrix propre) */
      var S0 = iS >= 0 ? bp(iS) : bp(iE), E = bp(iE), W = bp(iW), poids = tetPoids.get(pos) || { w: m.geometry.attributes.skinWeight.array.slice(), i: m.geometry.attributes.skinIndex.array.slice() }, role = sk.bones.map(function (b) { return b.name === 'os_bras' + c ? 1 : b.name === 'os_avant' + c ? 2 : RX.test(b.name) ? 3 : 0; }), vi = [], vk, vj;
      for (vk = 0; vk < pos.count; vk++) for (vj = 0; vj < 4; vj++) if (poids.w[vk * 4 + vj] && role[poids.i[vk * 4 + vj]]) { vi.push(vk); break; }   /* sommets de CE bras seulement : les deux gants sont dans le même maillage, l'autre main n'est jamais touchée */
      tetPoids.set(pos, poids);   /* attaches d'origine gardées UNE fois aussi (sinon la moufle droite restait collée à la main après avoir enlevé la tétine) */
      L.push({ vi: vi, m: m, geo: m.geometry, S: S0, E: E, W: W, L2: W.distanceTo(E), gant: /^gan_/.test(m.material.name), iW: iW, sw0: poids.w, si0: poids.i, L1: E.distanceTo(S0), d1: E.clone().sub(S0).normalize(), d2: W.clone().sub(E).normalize(), role: role, piv: sk.bones.map(function (b, k) { return bp(k); }), orig: tetOrig.get(pos) || (tetOrig.set(pos, pos.array.slice()), tetOrig.get(pos)) });   /* forme d'origine gardée UNE fois (sinon l'allongement se cumulait à chaque rechargement de la tenue) */
    });
    return L;
  }
  function tetDeformer(k, k2, s2, sm, rampe, D, c) {   /* D : bras concerné (TP = tétine, DP = doudou) */
    var P0 = D || TP;   /* allongement du maillage (essai 8 de l'outil) : seule la partie visible s'allonge, épaisseur en douceur depuis l'épaule */
    var cle = [k, k2, s2, sm].map(function (x) { return x.toFixed(4); }).join(); P0.kk = [k, k2]; if (cle === P0.cle && P0.geos) return; P0.cle = cle;   /* geos remis à null (habit chargé) : on redéforme */
    if (!P0.geos) P0.geos = tetGeos(c != null ? c : D ? 0 : 1);
    var V = T.THREE.Vector3, P = new V(), R = new V(), t1 = new V(), id = k === 1 && k2 === 1 && s2 === 1 && sm === 1;
    P0.geos.forEach(function (g) {
      var vi = g.vi, nv = vi.length, zz; if (!nv) return; function poidsRepos() { for (zz = 0; zz < nv * 4; zz++) { var zi = vi[zz >> 2] * 4 + (zz & 3); sw.array[zi] = g.sw0[zi]; sk.array[zi] = g.si0[zi]; } }
      var at = g.geo.attributes, pos = at.position, sk = at.skinIndex, sw = at.skinWeight, orig = g.orig;   /* g.geo : forme du moment de tetGeos (assise pieds nus, piedsMaj change la forme des jambes : « offset is out of bounds ») */
      if (g.gant && g.dev !== !id) {   /* 19 déc : moufle DROITE entière (sommets liés au bras droit ; la gauche est dans le même maillage, intouchée) solidaire de la main pendant le geste : ni étirée ni tordue au poignet (demande utilisateur) */
        poidsRepos();
        if (!id) for (var vq = 0; vq < nv; vq++) { var v = vi[vq], w2 = 0, jW = -1, j2 = -1, dr = false; for (var q = 0; q < 4; q++) if (sw.getComponent(v, q) && g.role[sk.getComponent(v, q)]) dr = true; if (!dr) continue; for (var q = 0; q < 4; q++) { var bq = sk.getComponent(v, q), wq2 = sw.getComponent(v, q); if (bq === g.iW && wq2) jW = q; if (wq2 && g.role[bq] !== 3) { w2 += wq2; sw.setComponent(v, q, 0); j2 = q; } } if (w2) { if (jW < 0) { jW = j2; sk.setComponent(v, jW, g.iW); } sw.setComponent(v, jW, sw.getComponent(v, jW) + w2); } }
        sw.needsUpdate = sk.needsUpdate = true;
      }
      g.dev = !id;
      if (id) { for (zz = 0; zz < nv; zz++) { var zo = vi[zz] * 3; pos.array[zo] = orig[zo]; pos.array[zo + 1] = orig[zo + 1]; pos.array[zo + 2] = orig[zo + 2]; } pos.needsUpdate = true; return; }
      /* 25 déc : la forme est une simple somme (fixe + k, k2, s2, sm) : parts préparées une fois par point, puis une addition par image (avant : 5 ms de calcul par image dès que le bras bougeait) */
      var C = g.coef; if (!C) {
        var N = [], K = [];
        for (var ii = 0; ii < nv; ii++) {
          var i = vi[ii], wt = 0, bouge = false, c0 = new V(), c1 = new V(), c2 = new V(), c3 = new V(), c4 = new V(); P.fromArray(orig, i * 3);
          for (var j = 0; j < 4; j++) {
            var w = sw.getComponent(i, j); if (!w) continue; var bi = sk.getComponent(i, j), r = g.role[bi];
            if (r === 1) { var a = t1.copy(P).sub(g.S).dot(g.d1); R.copy(P).sub(g.S).addScaledVector(g.d1, -a); c0.addScaledVector(g.S, w).addScaledVector(R, w); (a > 0 ? c1 : c0).addScaledVector(g.d1, a * w); bouge = true; }
            else if (r === 2) { var b = t1.copy(P).sub(g.E).dot(g.d2); R.copy(P).sub(g.E).addScaledVector(g.d2, -b); c0.addScaledVector(g.E, w); (b > 0 ? c2 : c1).addScaledVector(g.d2, b * w); c3.addScaledVector(R, w); bouge = true; }
            else if (r === 3) { c0.addScaledVector(g.piv[bi], w); c4.addScaledVector(t1.copy(P).sub(g.piv[bi]), w); bouge = true; }
            else c0.addScaledVector(P, w);
            wt += w;
          }
          if (bouge && wt) { N.push(i * 3); [c0, c1, c2, c3, c4].forEach(function (q) { K.push(q.x / wt, q.y / wt, q.z / wt); }); }
        }
        C = g.coef = { n: Uint32Array.from(N), k: Float64Array.from(K) };
      }
      for (var A = pos.array, n = C.n, q = C.k, nn = n.length, m = 0, h = 0; m < nn; m++, h += 15) {
        var o = n[m]; A[o] = q[h] + k * q[h + 3] + k2 * q[h + 6] + s2 * q[h + 9] + sm * q[h + 12]; A[o + 1] = q[h + 1] + k * q[h + 4] + k2 * q[h + 7] + s2 * q[h + 10] + sm * q[h + 13]; A[o + 2] = q[h + 2] + k * q[h + 5] + k2 * q[h + 8] + s2 * q[h + 11] + sm * q[h + 14];
      }
      pos.needsUpdate = true;
    });
  }
  function parle() { return !!document.querySelector('#cuiPage.parle,#cuaPage.parle'); }   /* bulle de la cuisine (js/app-cuisine.js) */
  /* SUCCION (demande utilisateur) : tétine en bouche, elle monte et descend parfois un peu, comme un bébé qui tète. Seule la tétine bouge, la main reste. Par salves : n tétées de p s, puis pause ; amp : hauteur ; e : départ et arrêt en douceur. */
  var SUCC = { prem: [0.6, 1.2], n: [5, 7], p: 0.6, pause: [1.8, 2.8], amp: 0.006, e: 0.25 };
  function succion(X, dt) {
    var C = X.sc || (X.sc = { t: -1, n: 0, a: 0, f: 0 }), H = X.t === 1 && X.g > 0;
    if (H && C.t < 0) {
      if (!C.h) { C.h = true; C.f = rnd(SUCC.prem[0], SUCC.prem[1]); }
      if ((C.f -= dt) <= 0 && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches)) { C.n = Math.round(rnd(SUCC.n[0], SUCC.n[1])); if (X.g > C.n * SUCC.p) C.t = 0; else C.f = 99; }   /* salve entière seulement */
    }
    if (!H) C.h = false;
    if (C.t < 0) return;
    C.t += dt; C.a = H ? Math.min(1, C.a + dt / SUCC.e) : Math.max(0, C.a - dt / SUCC.e);
    if (C.t >= C.n * SUCC.p || (!H && !C.a)) { C.t = -1; C.a = 0; C.f = rnd(SUCC.pause[0], SUCC.pause[1]); return; }
    var ob = accObj.tet, pa = ob.parent; if (!pa) return; pa.updateWorldMatrix(true, false);
    var v = pa.localToWorld(ob.position.clone()); v.y += SUCC.amp * lisse(C.a) * Math.sin(2 * Math.PI * C.t / SUCC.p); ob.position.copy(pa.worldToLocal(v));
  }
  /* applaudir avec la tétine : sa place en bouche est notée juste avant le geste (repère du corps), puis gardée tant que la main n'est pas revenue la tenir */
  function tetBouche(X, clap) {
    var ob = accObj.tet, pa = ob && ob.parent, M = T.THREE.Matrix4; if (!pa) return;
    if (X.t === 1 && X.W === 1 && !clap) { X.pin = null; if (!BRAVO.veut && !(S.dou && S.dou.on)) return; pa.updateWorldMatrix(true, false); ob.updateMatrix(); X.pin = new M().copy(T.root.matrixWorld).invert().multiply(pa.matrixWorld).multiply(ob.matrix); return; }
    if (!X.pin || X.t !== 1) { X.pin = null; return; }
    pa.updateWorldMatrix(true, false); new M().copy(pa.matrixWorld).invert().multiply(T.root.matrixWorld).multiply(X.pin).decompose(ob.position, ob.quaternion, ob.scale);
  }
  function tetFin() { var X = S.tet; if (X && X.on) tetBouche(X, X.seule); }   /* APRÈS toutes les corrections du bras (membresMaj, 24 déc : la tétine, attachée à la main, bougeait en bouche pendant le salut) */
  function brasRendu(c, rest) {   /* objet enlevé (tétine, doudou) : tout le bras c revient au repos, aucun clip ne pilote certains de ses os. 24 déc : aussi dans la pose gardée par l'assise (aRest.mq, notée quand elle s'est assise AVEC l'objet), sinon le bras restait plié pour toujours */
    Object.keys(rest).forEach(function (n) { rest[n].b.position.copy(rest[n].p); });
    eRest.forEach(function (r) { if (r.c !== c) return; r.b.position.copy(r.p); r.b.quaternion.copy(r.q); aRest.forEach(function (x) { if (x.b === r.b && x.mq) { x.mp.copy(r.p); x.mq.copy(r.q); } }); });
  }
  function tetMaj(dt) {
    var porte = !!(TP && accObj.tet && accObj.tet.visible), X = S.tet || (S.tet = { t: 0, W: 0, n: rnd(4, 8), g: 0, on: false });
    if (!porte) { if (X.on) { X.on = false; X.t = X.W = X.g = 0; X.sc = null; X.sol = false; tetDeformer(1, 1, 1, 1, 1); brasRendu(1, tetRest); } return; }   /* tétine enlevée : le bras droit revient au repos (aucun clip ne pilote certains de ses os) */
    X.on = true;
    var bouche = !!S.mange || parle(), clap = !!S.mb && S.mb.k === 6, g1 = !!S.mb && !!S.mb.k && !clap && S.mb.c === 1 && !!(S.dou && S.dou.on), geste = (clap || g1) && S.mb.t < MAINS[S.mb.k].d - MAINS[S.mb.k].e; if (g1 && geste) X.sol = X.fait = true; if (X.t === 0) { X.fait = false; X.avec = null; } else if (X.avec == null) X.avec = Math.random() < 0.6;   /* avec : petit geste au hasard, pas à chaque fois */
    var gM = !!(S.dou && S.dou.on) && enEcoute() && S.eT > 0 && X.t === 1 && X.g > 1; if (gM) X.sol = true;   /* musique + doudou : tétine en bouche, la main va au casque, puis reprend la tétine */   /* applaudir : tétine d'abord en bouche ; la main la lâche, elle reste en bouche (tetBouche), puis la reprend */   /* faim : la tétine continue d'aller à la bouche (demande utilisateur) ; musique : seule la main gauche tient le casque ou danse, la droite garde la tétine (demandes utilisateur) */   /* salut et fête : la main de la tétine garde sa pose (baissée ou à la bouche), seule l'autre se lève (demande utilisateur) */
    if (X.t >= 1 && X.g > 0) X.g -= dt;
    if (geste) X.g = Math.max(X.g, 1.2); var haut = geste ? X.t > 0 : X.g > 0 && !bouche;
    X.t = haut ? Math.min(1, X.t + dt / TETP.monte) : Math.max(0, X.t - dt / TETP.descend);
    if (!haut && X.t === 0) X.g = 0;
    var vW = (geste || gM) && (X.t === 0 || X.t === 1) ? 0 : 1; X.W = vW > X.W ? Math.min(1, X.W + dt / TETP.ret) : vW < X.W ? Math.max(0, X.W - dt / TETP.ret) : X.W;   /* geste : le bras rend la main au clip une fois la tétine redescendue */
    if (S.routine && X.t === 0 && X.n > 0) X.n -= dt;   /* attente comptée même pendant une expression ; le geste part une fois celle-ci finie */
    if (S.routine && !bouche && !geste && X.t === 0 && X.W === 1 && X.n <= 0 && !S.actifs.some(function (n) { return /^expr_/.test(n) && n !== S.tenu; })) { X.g = rnd(TETP.garde[0], TETP.garde[1]); X.n = rnd(TETP.tous[0], TETP.tous[1]); }
    if (X.sol && !geste && !gM && X.W === 1 && !(S.yE && S.yE[1] > 0.001)) X.sol = false; var sol = X.sol, seule = clap || sol; if (sol) S.l1 = true;
    var a = lisse(X.t); tetPlace(a);
    var os = TP.os, W = lisse(X.W);
    if (sol) ['prise1', 'os_doigt0_1', 'os_doigt1_1', 'os_doigt2_1', 'os_pouce1'].forEach(function (n) { os[n].position.copy(tetRest[n].p); });
    if (!(S.fT || S.eT || clap || (sol && (S.vT || S.yT)))) ['os_avant1', 'os_main1', 'prise1', 'os_doigt0_1', 'os_doigt1_1', 'os_doigt2_1', 'os_pouce1'].forEach(function (n) { os[n].position.copy(tetRest[n].p); });   /* faim et écoute posent ces os eux-mêmes */
    if (S.yT && !clap && W) eRest.forEach(function (r) { if (r.c === 1) r.b.scale.lerp(new T.THREE.Vector3(1, 1, 1), W); });   /* œil frotté : le bras épaissi reprend sa taille quand la main revient à la tétine (sinon elle la décalait) */
    X.seule = seule; if (!W) { tetDeformer(1, 1, 1, 1, 1); return; }
    var x = X.t * TETP.N, i = Math.min(TETP.N - 1, Math.floor(x)), u = x - i, p0 = TP.tab[i], p1 = TP.tab[i + 1], q = new T.THREE.Quaternion();
    ['os_bras1', 'os_avant1', 'os_main1'].forEach(function (n, j) { q.copy(p0.q[j]).slerp(p1.q[j], u); os[n].quaternion.slerp(q, W); });
    var k = 1 + (p0.k + (p1.k - p0.k) * u - 1) * W, k2 = 1 + (p0.k2 + (p1.k2 - p0.k2) * u - 1) * W, sm = 1 + (TETP.BAS.prise.main - 1) * W, s2 = 1 + (TETP.BAS.prise.ep[1] - 1) * W;
    [['os_avant1', k], ['os_main1', k2]].forEach(function (z) { var c = tetRest[z[0]].p.clone().multiplyScalar(z[1]); if (seule) os[z[0]].position.lerp(c, W); else os[z[0]].position.copy(c); });
    ['prise1', 'os_doigt0_1', 'os_doigt1_1', 'os_doigt2_1', 'os_pouce1'].forEach(function (n) { os[n].position.copy(tetRest[n].p).multiplyScalar(sm); });
    X.ds = [s2, sm]; succion(X, dt);   /* allongement : allongeMaj() ; place en bouche : tetFin() */
    var cote = (1 - vueFace()) * a * W; if (cote > 0 && !seule) {   /* tournée : la main se rapproche de l'anneau (réglée de face, elle flottait devant), la tétine ne bouge pas de la bouche */
      var ob = accObj.tet, mn = os.os_main1, Mt = T.THREE.Matrix4; mn.updateWorldMatrix(true, false); ob.updateMatrix(); var Mo = new Mt().copy(mn.matrixWorld).multiply(ob.matrix), pw = mn.getWorldPosition(new T.THREE.Vector3()).add(new T.THREE.Vector3().fromArray(TETP.cote).multiplyScalar(cote));
      mn.position.copy(mn.parent.worldToLocal(pw)); mn.updateWorldMatrix(false, false); new Mt().copy(mn.matrixWorld).invert().multiply(Mo).decompose(ob.position, ob.quaternion, ob.scale);
    }
  }
  /* 23 déc : DOUDOU tenu dans la main 0 (à gauche de l'écran, l'autre main que la tétine), comme sur les images de l'utilisateur. Même méthode que la tétine : bras posé par IK sur la pose d'origine, maillage allongé, main de repos tournée EN BLOC.
     Le doudou reste TOUJOURS en main (choix utilisateur) : cette main ne fait aucun autre geste, l'autre les fait seule. Coucou, fête, applaudir : elle lève le doudou et le remue. h : 0 = tenu contre elle, 1 = levé. */
  var DOU = { uni: 1, plie: 0, serre: 0, creux: 0, ordre: 1.02, main: 0.95, ep: 1.05, monte: 0.5, ret: 0.4, N: 12, f: 1.5, bal: 0.2, bras: 0.1, pend: 0.05,
      BAS: { G: [-0.17, -0.212, 0.33], E: [-0.283, -0.165, 0.23], u: [1, -0.05, 0.1], az: 40, th: -272 }, HAUT: { G: [-0.205, -0.15, 0.37], E: [-0.31, -0.17, 0.25], u: [1, 0.1, 0.1], az: 40, th: -268 }, VENTRE: { G: [-0.08, -0.218, 0.4], E: [-0.25, -0.19, 0.32], u: [1, 0.02, 0.05], az: 40, th: -266 }, pos: [-0.1315, -0.1945, 0.29], ech: 0.99,
      /* patate tournée (24 déc, signalé par l'utilisateur) : la prise de face (main, doigts, doudou), VALIDÉE, pivote d'un bloc autour du corps (tour, rad), se pose au contact (jeu) et le bras se raccourcit : membresMaj(). Pas de pose de côté à part : le doudou entrait de 9 cm dans le corps */
      tour: 0.45, tourA: 0.65, leveA: 0.07 /* assise : à côté de la jambe, le tissu posé dessus */, jeu: 0.004,
      tis: { value: null }, dev: { value: 0 }, devA: 0.03 /* assise habillée : le bas du tissu, posé sur la jambe, affiché un peu devant : le revers du short passait au travers */, raide: 70, frein: 7, traine: 1.9, max: 0.06, assise: 0.8, vMonte: 0.9, prem: 3, pause: [5, 9], penche: -0.14, souffle: 0.025,
      jeux: { calin: { d: 4.2, v: 1, serre: 0.12, f: 0.55, b: 0.03 }, berce: { d: 5, v: 0.85, serre: 0, f: 0.5, b: 0.15 }, secoue: { d: 1.9, h: 0.45, f: 2.1, b: 0.42 } } },
    DOU_OS = ['os_bras0', 'os_avant0', 'os_main0', 'prise0', 'os_doigt0_0', 'os_doigt1_0', 'os_doigt2_0', 'os_pouce0'], douRest = null, DP = null;
  function douOb() { return accObj.dou && accObj.dou.visible ? accObj.dou : accObj.del && accObj.del.visible ? accObj.del : null; }
  function douPrep() {
    if (!DOU.tis.value) DOU.tis.value = new T.THREE.Vector4();
    var TH = T.THREE, V = TH.Vector3, Q = TH.Quaternion, root = T.root, os = {}, A = DOU.BAS, tabs = [], i;
    if (!douRest || DOU_OS.some(function (n) { return !douRest[n]; })) return;
    DOU_OS.forEach(function (n) { os[n] = douRest[n].b; });
    var sv = etatOs(root), rp = root.position.clone(), rq = root.quaternion.clone(), rs = root.scale.clone(); if (poseRefE) remettre(poseRefE);   /* 24 déc : TOUS les os à la pose d'origine, taille comprise : l'objet se charge parfois en plein geste (yeux frottés = bras épaissi) et le réglage, calculé une seule fois, restait faux */
    root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.set(1, 1, 1);
    function maj() { T.scene.updateMatrixWorld(true); }
    function wp(o) { o.updateWorldMatrix(true, false); return o.getWorldPosition(new V()); }
    function wq(o) { o.updateWorldMatrix(true, false); return o.getWorldQuaternion(new Q()); }
    function repos() { DOU_OS.forEach(function (n) { os[n].position.copy(douRest[n].p); os[n].quaternion.copy(douRest[n].q); }); maj(); }
    function viser(b, enfant, cible) { var p = wp(b), c = wp(enfant), q = new Q().setFromUnitVectors(c.clone().sub(p).normalize(), cible.clone().sub(p).normalize()); b.quaternion.copy(wq(b.parent).invert().multiply(q.multiply(wq(b)))); b.updateMatrixWorld(true); }
    repos();
    var S0 = wp(os.os_bras0), L1 = wp(os.os_avant0).distanceTo(S0), L2 = wp(os.os_main0).distanceTo(wp(os.os_avant0)), hl0 = wp(os.prise0).distanceTo(wp(os.os_main0)), qMain = wq(os.os_main0), anc;
    [DOU.HAUT, DOU.VENTRE].forEach(function (B, t) { var tab = tabs[t] = []; for (i = 0; i <= DOU.N; i++) {
      repos(); var a = lisse(i / DOU.N), mix = function (x, y) { return x.map(function (v, j) { return v + (y[j] - v) * a; }); };
      var G = new V().fromArray(mix(A.G, B.G)), u = new V().fromArray(mix(A.u, B.u)).normalize(), W = G.clone().sub(u.multiplyScalar(hl0 * DOU.main)), E = new V().fromArray(mix(A.E, B.E)), k = E.distanceTo(S0) / L1, k2 = W.distanceTo(E) / L2;
      os.os_avant0.position.copy(douRest.os_avant0.p).multiplyScalar(k); os.os_main0.position.copy(douRest.os_main0.p).multiplyScalar(k2);
      DOU_OS.slice(3).forEach(function (n) { os[n].position.copy(douRest[n].p).multiplyScalar(DOU.main); }); maj();
      viser(os.os_bras0, os.os_avant0, E); viser(os.os_avant0, os.os_main0, W);
      var R = new Q().setFromAxisAngle(new V(0, 0, 1), (A.th + (B.th - A.th) * a) * Math.PI / 180).multiply(new Q().setFromAxisAngle(new V(0, 1, 0), (A.az + (B.az - A.az) * a) * Math.PI / 180)).multiply(qMain.clone());
      os.os_main0.quaternion.copy(wq(os.os_main0.parent).invert().multiply(R)); maj();
      if (!i && !t) anc = os.os_main0.worldToLocal(new V().fromArray(DOU.pos));   /* place du doudou dans la main, gardée quand elle se lève */
      tab.push({ q: [os.os_bras0.quaternion.clone(), os.os_avant0.quaternion.clone(), os.os_main0.quaternion.clone()], k: k, k2: k2 });
    } });
    remettre(sv); root.position.copy(rp); root.quaternion.copy(rq); root.scale.copy(rs); maj();
    DP = { os: os, tabs: tabs, anc: anc, geos: DP ? DP.geos : null, cle: '' };
  }
  function douEn(tab, h, o) {   /* pose du bras à la part h (0..1) du trajet */
    var x = Math.min(1, Math.max(0, h)) * DOU.N, i = Math.min(DOU.N - 1, Math.floor(x)), u = x - i, a = tab[i], b = tab[i + 1];
    o.k = a.k + (b.k - a.k) * u; o.k2 = a.k2 + (b.k2 - a.k2) * u; [0, 1, 2].forEach(function (j) { o.q[j].copy(a.q[j]).slerp(b.q[j], u); }); return o;
  }
  /* 23 déc (demande utilisateur) : la main du doudou vit aussi : de temps en temps elle le serre contre son ventre, le berce ou le secoue doucement ; entre deux, léger souffle. */
  function douJeu(X, dt, libre) {
    var J = X.j && DOU.jeux[X.j]; if (J) { X.jt += dt; if (X.jt >= J.d || !libre) { X.der = X.j; X.j = null; X.n = rnd(DOU.pause[0], DOU.pause[1]); J = null; } }
    else if (X.veut || (libre && S.routine && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches) && (X.n -= dt) <= 0)) { var L = Object.keys(DOU.jeux).filter(function (n) { return n !== X.der; }); X.j = X.veut || L[Math.floor(Math.random() * L.length)]; X.veut = null; X.jt = 0; J = DOU.jeux[X.j]; }
    return J || null;
  }
  function douMaj(dt) {
    var ob = DP && douOb(), X = S.dou || (S.dou = { h: 0, v: 0, vj: 0, bj: 0, n: DOU.prem, tx: 0, tz: 0, ux: 0, uz: 0, W: 0, t: 0, s: 0, b: 0, on: false }), os = DP && DP.os;
    if (!ob) { if (X.on) { X.on = false; X.h = X.v = X.vj = X.bj = X.W = X.s = 0; X.j = X.pp = null; X.n = DOU.prem; tetDeformer(1, 1, 1, 1, 1, DP); brasRendu(0, douRest); } return; }   /* doudou enlevé : le bras revient au repos */
    X.on = true; X.W = Math.min(1, X.W + dt / DOU.ret); if (X.s > 0) X.s -= dt;
    var sa = S.acts.salut, fe = S.acts.bras_haut, mus = enEcoute() && S.eT > 0, tps = (S.bT || 0) * ECOUTE.bpm / 60, fin = function (a) { return a && a.time < a.getClip().duration - DOU.monte; }, haut = fin(sa) || fin(fe) || X.s > 0 || (mus && S.eT === 1 && Math.floor(tps / 8) % 2 === 1);   /* musique : l'ourson danse en mesure, 8 temps en bas, 8 temps levé */
    var TH = T.THREE, q = new TH.Quaternion(), J = douJeu(X, dt, !haut && (X.j || !X.h) /* secoue lève le doudou : sans X.j il s'annulait à l'image suivante */ && !mus && !S.mange && S.saut === -1 && !S.acts.calin && !bouge()), but = haut ? 1 : J && J.h || 0, ph = J ? 2 * Math.PI * J.f * X.jt : 0;
    X.h = X.h < but ? Math.min(but, X.h + dt / DOU.monte) : Math.max(but, X.h - dt / DOU.monte); X.t = X.h ? X.t + dt : 0; X.m = mus ? Math.min(1, (X.m || 0) + dt / 0.6) : Math.max(0, (X.m || 0) - dt / 0.6); var pas = mus || X.m ? Math.sin(Math.PI * tps) : 0, onde = function (d) { return X.m * (0.65 * pas + 0.35) + (1 - X.m) * Math.sin(2 * Math.PI * DOU.f * X.t - d); }, F = Math.max(lisse(X.h), 0.55 * lisse(X.m));
    X.v = J && J.v ? Math.min(1, X.v + dt / DOU.vMonte) : Math.max(0, X.v - dt / DOU.vMonte); if (J && J.v) X.vj += (J.v - J.serre * (0.5 - 0.5 * Math.cos(ph)) - X.vj) * Math.min(1, dt * 6);   /* serre : petites pressions contre le ventre */
    X.oj = X.oj == null ? 1 : X.oj + ((haut || !J ? 1 : 0) - X.oj) * Math.min(1, dt * 5);   /* balancement du doudou levé : coupé pendant un jeu, il revient en douceur (il sautait de 14 mm à la fin de « secoue ») */
    X.bj += ((J ? J.b * Math.sin(ph) : 0) - X.bj) * Math.min(1, dt * 9);
    X.hd = X.hd == null ? X.h : X.hd + (X.h - X.hd) * Math.min(1, dt * 9); if (Math.abs(X.h - X.hd) < 0.002) X.hd = X.h;   /* départ et arrêt en douceur */
    var H = lisse(X.hd), A = DOU.assise * lisse(S.aT || 0), Ve = (A + (1 - A) * lisse(X.v) * X.vj) * (1 - H), W = lisse(X.W), P = X.P || (X.P = [0, 1].map(function () { return { q: [new TH.Quaternion(), new TH.Quaternion(), new TH.Quaternion()] }; })), ph0 = douEn(DP.tabs[0], H * (ob === accObj.del ? 0.45 : 1), P[0])   /* éléphant : tenu plus bas, il monte moins (ses oreilles cachaient l'œil) */, pv = douEn(DP.tabs[1], Ve, P[1]), g = H + Ve > 0 ? Ve / (H + Ve) : 0;
    ['os_bras0', 'os_avant0', 'os_main0'].forEach(function (n, j) { os[n].quaternion.slerp(q.copy(ph0.q[j]).slerp(pv.q[j], g), W); });
    os.os_bras0.quaternion.premultiply(q.setFromAxisAngle(new TH.Vector3(0, 0, 1), W * ((1 - Ve) * DOU.souffle * Math.sin(performance.now() / 1000 * 1.7) + X.oj * F * DOU.bras * onde(0.5))));
    var kk = ph0.k + (pv.k - ph0.k) * g, kk2 = ph0.k2 + (pv.k2 - ph0.k2) * g, k = 1 + (kk - 1) * W, k2 = 1 + (kk2 - 1) * W, sm = 1 + (DOU.main - 1) * W, s2 = 1 + (DOU.ep - 1) * W;
    os.os_bras0.position.copy(douRest.os_bras0.p); os.os_avant0.position.copy(douRest.os_avant0.p).multiplyScalar(k); os.os_main0.position.copy(douRest.os_main0.p).multiplyScalar(k2);
    DOU_OS.slice(3).forEach(function (n) { os[n].position.copy(douRest[n].p).multiplyScalar(sm); os[n].quaternion.copy(douRest[n].q); });
    [0, 1, 2].forEach(function (d) { os['os_doigt' + d + '_0'].quaternion.premultiply(q.setFromAxisAngle(new TH.Vector3(1, 0, 0), ((1 - d) * DOU.serre + DOU.creux) * W)).premultiply(q.setFromAxisAngle(new TH.Vector3(0, 0, 1), -DOU.plie * W)); });   /* doigts refermés sur le tissu */
    X.ds = [s2, sm]; if (!W) tetDeformer(k, k2, s2, sm, 1, DP);   /* doudou tenu : la longueur finale est connue dans membresMaj() */
    /* le doudou reste droit et pend de la main ; remué quand il est levé */
    os.os_main0.updateWorldMatrix(true, false); T.root.updateWorldMatrix(true, false);
    ob.position.copy(T.root.worldToLocal(os.os_main0.localToWorld(DP.anc.clone())));
    X.b = X.oj * F * DOU.bal * onde(0) + X.bj + DOU.penche * Ve + DOU.pend * 0.25 * Math.sin(performance.now() / 1000 * 1.4);
    ob.quaternion.setFromAxisAngle(new TH.Vector3(0, 0, 1), X.b); ob.scale.setScalar(DOU.ech * (0.2 + 0.8 * W));
    /* tissu : ressort amorti tiré par le déplacement du doudou et par son inclinaison (il pend toujours vers le bas) */
    var p = ob.position, pp = X.pp || (X.pp = p.clone()), d1 = Math.min(dt, 0.05), n = Math.max(1, Math.ceil(d1 / 0.012)), e = d1 / n, vx = (p.x - pp.x) * DOU.traine, vz = (p.z - pp.z) * DOU.traine; pp.copy(p); X.tx -= vx; X.tz -= vz;
    while (n--) { X.ux += (-DOU.raide * (X.tx + 0.1 * X.b) - DOU.frein * X.ux) * e; X.uz += (-DOU.raide * X.tz - DOU.frein * X.uz) * e; X.tx += X.ux * e; X.tz += X.uz * e; }
    var bn = function (x) { return DOU.max * Math.tanh(x / DOU.max); }, tv = DOU.tis.value || (DOU.tis.value = new TH.Vector4()); X.ph = (X.ph || 0) + dt * 4.5;
    tv.set(bn(X.tx), bn(X.tz), 0.002 + Math.min(0.009, Math.hypot(X.ux, X.uz) * 0.04), X.ph);
  }
  /* 22 déc : pose ASSISE (cuisine). Face : jambes devant, pieds écartés, mains posées devant, sur les cuisses, dos visible (trop pliés = nain ; le long du corps = garde-à-vous). Os tournés APRÈS le mixer, autour d'axes du MONDE
     (comme piedsTape), jamais de déformation du corps ; clignements et humeurs continuent. Montée / descente lissées (S.aT). Pas de saut ni de course assise. */
  var ASSISE_OS = ['os_bassin0', 'os_bassin1', 'os_cuisse0', 'os_cuisse1', 'os_jambe0', 'os_jambe1', 'os_pied0', 'os_pied1', 'os_bras0', 'os_bras1', 'os_avant0', 'os_avant1', 'os_main0', 'os_main1'], aRest = [];
  var ASSISE = { mont: 0.45, desc: 0.4, geste: 0.4, baisse: 0, hx: 0.07, hy: -0.058, hz: 0.11, cuisse: 1.5, ecart: 0.08, jambe: 1, pied: -0.3, piedY: -0.05, piedZ: 0, bras: 0.5, brasIn: 0.32, avant: 0.3, avIn: 0.28, main: 0.75, mainY: -0.7 };   /* h* : cuisse (extérieur, haut, avant), la même nue ou habillée (jambeForme est calculée pour cette pose : SHORT.Mj, Mc) ; genou plié : la jambe s'arrondit puis redescend vers le pied, hanches sur les côtés, FIXES : pour rapprocher les pieds, tourner la jambe (ecart), jamais déplacer l'attache (demande utilisateur) */
  function assise(oui, vite) {   /* vite : sans montée (fondu de la cuisine) */
    if (!S || S.dead || !T) return;
    S.assis = !!oui; bavoirDevant(); if (oui) S.saut = -1;
    if (vite) { S.aT = oui ? 1 : 0; if (!oui) { S.jb = S.mb = null; OMBRE_A.value = 0; priseRepos(); assiseRepos(true); /* prises d'abord : rendues après, elles laissaient les bras à moitié assis, debout */ } piedsMaj(); }
  }
  /* avant le mixer : chaque os reprend sa dernière pose DU MIXER (il n'écrit que ce qui change : sinon la pose saute d'une image à l'autre) */
  function assiseRepos(fin) { aRest.forEach(function (r) { if (r.mq) { r.b.position.copy(r.mp); r.b.quaternion.copy(r.mq); } if (fin) r.mq = r.mp = null; }); }
  /* 22 déc : jambes ASSISES qui bougent (demande utilisateur : les 3 en alternance). k : 1 = petits coups de pied (une jambe puis l'autre), 2 = un pied tapote, 3 = les deux jambes ensemble ; au hasard, jamais deux fois de suite, avec une pause entre deux.
     Chaque mouvement part de la pose et y revient (u = 0 au début et à la fin : aucun saut). La pointe ne descend jamais sous la pose (pied raccourci = « moignon »). p : durée d'un battement, n : nombre . */
  var JAMBES = { prem: 6, pause: [14, 24], 1: { p: 0.9, n: 4 }, 2: { p: 0.6, n: 4 }, 3: { p: 0.85, n: 2 }, cuisse: -0.16, genou: -0.3, pied: 0.3, tape: -0.4 };
  function jambesMaj(dt) {
    var J = S.jb || (S.jb = { k: 0, t: 0, n: JAMBES.prem, der: 0 });
    if (J.k) { J.t += dt; if (J.t >= JAMBES[J.k].p * JAMBES[J.k].n) { J.der = J.k; J.k = 0; J.n = rnd(JAMBES.pause[0], JAMBES.pause[1]); } return; }
    if (!gestePret() || (J.n -= dt) > 0 || (S.mb && S.mb.k) || (window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches)) return;
    do J.k = 1 + Math.floor(Math.random() * 3); while (J.k === J.der); J.t = 0; J.d = !S.assis;
  }
  function jambesPose(c) {   /* [cuisse, genou, cheville] ajoutés à la pose */
    var J = S.jb, o = J && !J.d && JAMBES[J.k], u; if (!o || (J.k === 1 && Math.floor(J.t / o.p) % 2 !== c) || (J.k === 2 && c)) return [0, 0, 0];
    u = Math.sin(Math.PI * J.t / o.p); u *= u; return J.k === 2 ? [0, 0, JAMBES.tape].map(function (x) { return x * u; }) : [JAMBES.cuisse * u, JAMBES.genou * u, JAMBES.pied * u];
  }
  /* mains ASSISES (demande utilisateur : plus vivantes que les jambes) : mêmes règles, jamais en même temps que les jambes ni pendant la faim ou l'écoute ; pendant le coucou, seulement l'autre main.
     Angles ajoutés à la pose : [bras X, bras Z, avant-bras X, avant-bras Z, main X, main Y] ; pose = tenue, osc = balancement par-dessus (f s) ; d : durée, e : montée et descente, une : une seule main.
     1 = une main tapote, 2 = marionnettes, 3 = les bras s'ouvrent, TENDUS (coude plié vers l'avant = son dessous fait une tache pâle), 4 = le geste de la faim (faimMaj) : une main ou les deux (c = 2) frottent le ventre. */
  var MAINS = { prem: 4, pause: [7, 13], petits: [1, 4, 4], grands: [3], grandPrem: 40, grandPause: [60, 100], repos: 5, avant: 2, visage: 'expr_mefiant', visPause: 30,   /* calme (demande utilisateur) : petits gestes au hasard, un grand geste rarement ; 2 (mains levées) SEULEMENT avec le visage « visage » (yeux plissés, sourcils froncés), au plus toutes les visPause s ; repos : temps calme entre mains et jambes */
    1: { d: 2.2, e: 0.3, f: 0.5, une: 1, pose: [0, 0, -0.3, 0, -0.25, 0], osc: [0, 0, 0.3, 0, 0.25, 0] },
    2: { d: 1.9, e: 0.4, f: 0.65, pose: [-0.5, 0, -1.2, 0, 0, 0], osc: [0, 0, 0, 0, 0, 0.5] },
    3: { d: 2.4, e: 0.35, f: 0.42, pose: [0.4, 0.85, 0.35, 0.35, -0.6, 0.3], osc: [0, 0.3, 0, 0.15, 0, 0] },   /* AILES D'OISEAU : elle bat des bras, mains de dos. À ne pas confondre avec le CÂLIN (clip `calin`, consoler() seulement : bras ouverts paumes vers nous, puis refermés, geste 8) ; presque immobile, on les confondait (24 déc) */
    4: { d: 3.6, e: 0.55, f: 0.9, ventre: 1, hors: 1, frotte: 0.05 },
    5: { d: 3.2, e: 0.7, f: 0.62, yeux: 1, hors: 1 },
    6: { d: 2.4, e: 0.42, f: 0.27, bravo: 1, hors: 1 },
    8: { d: 2.8, e: 0.6, f: 1.4, ventre: 1, hors: 1, frotte: 0.012 },   /* CÂLIN, seconde partie : les bras ouverts (clip `calin`) se referment et serrent ; lancé par consoler() seulement */
    7: { d: 4, e: 0.4, une: 1, hors: 1 } };   /* 7 = coucou de la main 1 (doudou dans l'autre) */   /* 5 = triste : elle se frotte les yeux (frotMaj) ; hors : bras posés par une autre fonction que mainsPose / deboutPose */
  /* 23 déc (demande utilisateur) : doudou en main 0 = la main 1 fait TOUS les gestes, seule ; avec la tétine aussi, mais seulement quand elle est en bouche : elle y reste, la main la lâche (S.tet.sol) puis la reprend. */
  function main1Libre() { var X = S.tet; return !X || !X.on || (X.t === 1 && X.W === 1 && !X.fait && X.g > 3.6); }   /* dosage (demande utilisateur) : un seul geste par passage en bouche, et seulement s'il reste le temps de le finir (le geste ne prolonge pas la tétine) */
  function main1Repos() { eRest.forEach(function (r) { if (r.c === 1) { r.b.position.copy(r.p); r.b.quaternion.copy(r.q); } }); }
  function coucou1Maj() {   /* le geste du clip « salut » (bras 0), en miroir sur le bras 1 */
    var J = S.mb, tr = J && J.k === 7 && T.clips.salut && T.clips.salut.tracks.filter(function (x) { return x.name === 'os_bras0.quaternion'; })[0]; if (!tr) return;
    if (!T.sal) T.sal = tr.createInterpolant(); var v = T.sal.evaluate(Math.min(J.t, tr.times[tr.times.length - 1])), u = mainsU(J, MAINS[7]), q = new T.THREE.Quaternion(v[0], -v[1], -v[2], v[3]);
    S.l1 = true; eRest.forEach(function (r) { if (r.c === 1) r.b.quaternion.slerp(r.b.name === 'os_bras1' ? q : r.q, u); });
  }
  function mainsMaj(dt) {
    var J = S.mb || (S.mb = { k: 0, t: 0, n: MAINS.prem, g: MAINS.grandPrem, v: 0, r: 9, c: 0 });
    var vis = !!S.acts[MAINS.visage], neuf = vis && !J.vis; J.vis = vis;   /* neuf : le visage commence à cette image */
    J.g -= dt; J.v -= dt; J.r = mainCoucou(J) ? 0 : J.r + dt; if (S.jb && S.jb.k) J.n = Math.max(J.n, MAINS.repos); if (S.jb && !S.jb.k && J.k) S.jb.n = Math.max(S.jb.n, MAINS.repos);
    if (J.k) { J.t += dt; if (J.t >= MAINS[J.k].d) { J.k = 0; J.n = rnd(MAINS.pause[0], MAINS.pause[1]); } return; }
    if (!gestePret() || S.faim || S.fT || S.eT || enEcoute() || (S.jb && S.jb.k) || (window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches)) return;
    var dou = !!(S.dou && S.dou.on), pris = S.aG || S.acts.salut || S.att || dou;   /* coucou en cours ou qui attend : seule l'autre main (1) peut faire un petit geste */
    if (BRAVO.veut && SAL && !SAL.libre && Math.abs(SAL.cap) > 0.15) BRAVO.veut = 0;   /* salon, tournée : pas d'applaudissement (de côté, ses mains paraissent énormes) ; libre = menu Tenue, on la tourne au doigt : permis */
    if (BRAVO.veut) {   /* applaudir : il faut les deux mains */
      if (Date.now() > BRAVO.veut || tristeTenue()) BRAVO.veut = 0;
      else { if (BRAVO.veut - Date.now() > BRAVO.attente - BRAVO.delai) return; if (dou) { if (S.acts.salut) return; BRAVO.veut = 0; S.dou.s = 2.2; if (S.hum === 'repos' && !S.acts.expr_joie && !(S.tet && S.tet.on)) jouer('expr_bravo'); return; }   /* doudou : pas d'applaudissement, elle remue son doudou de joie */ if (S.tet && S.tet.on && S.tet.t < 1) { S.tet.g = Math.max(S.tet.g, 1.5); return; } if (pris) return; BRAVO.veut = 0; J.k = 6; J.t = 0; J.ph = 0; J.d = !S.assis; J.c = 2; if (S.hum === 'repos' && !S.acts.expr_joie && !(S.tet && S.tet.on)) jouer('expr_bravo'); return; }
    }
    if (FROT.veut || (tristeTenue() ? (J.y = (J.y == null ? FROT.prem : J.y) - dt) <= 0 : (J.y = null, false))) {   /* triste : une ou deux mains selon ce qui est libre (coucou = main 0, tétine = main 1) */
      var tp = !!(S.tet && S.tet.on); if (dou ? !main1Libre() : pris && tp) { if (dou) S.tet.n = Math.min(S.tet.n, 0); return; }   /* doudou + tétine : elle met d'abord la tétine en bouche */
      FROT.veut = false; J.k = 5; J.t = 0; J.d = !S.assis; J.c = pris ? 1 : tp ? 0 : 2; J.y = rnd(FROT.pause[0], FROT.pause[1]); return;
    }
    if (S.c1 && dou && main1Libre()) { S.c1 = false; J.k = 7; J.t = 0; J.c = 1; J.d = !S.assis; return; }
    if (neuf && (dou || !pris) && J.v <= 0 && !(S.tet && S.tet.on)) { if (dou) J.c = 1; J.k = 2; J.t = 0; J.d = !S.assis; J.v = MAINS.visPause; return; }
    if ((J.n -= dt) > 0 || (dou ? !main1Libre() || (S.tet && S.tet.on && !S.tet.avec) : pris && S.tet && S.tet.on)) return;
    var gr = J.g <= 0 && (dou || !pris), L = gr ? MAINS.grands : MAINS.petits; if (gr) J.g = rnd(MAINS.grandPause[0], MAINS.grandPause[1]);
    J.k = L[Math.floor(Math.random() * L.length)]; J.t = 0; J.d = !S.assis; J.c = pris ? 1 : S.tet && S.tet.on ? 0 : Math.floor(Math.random() * (J.k === 4 ? 3 : 2));   /* tétine portée : la main droite y reste */
  }
  function mainCoucou(J) { var o = MAINS[J.k]; if (S.dou && S.dou.on) return false; return !!o && !((o.une || o.hors) && J.c === 1); }   /* le geste prend-il la main du coucou (0) ? */
  function mainsU(J, o) { return lisse(Math.max(0, Math.min(1, J.t / o.e, (o.d - J.t) / o.e))); }
  function ventrePoids() {   /* [part main 0, part main 1, frottement] ; le coucou reprend sa main */
    var J = S.mb, o = J && MAINS[J.k]; if (!o || !o.ventre) return null;
    var u = mainsU(J, o) * (S.aT ? 1 : S.dW || 0); return [J.c === 1 ? 0 : u * (1 - lisse(S.aG)), J.c === 0 ? 0 : u, o.frotte * (Math.sin(2 * Math.PI * J.t / o.f) - 0.6)];
  }
  function mainsPose(c) {
    var J = S.mb, o = J && MAINS[J.k]; if (!o || o.hors || J.d || (o.une && c !== J.c)) return [0, 0, 0, 0, 0, 0];
    var u = mainsU(J, o), b = Math.sin(2 * Math.PI * J.t / o.f);
    return o.pose.map(function (x, i) { return u * (x + o.osc[i] * b); });
  }
  /* DEBOUT (demande utilisateur : les gestes de la pose assise aussi debout) : mêmes tirages, mêmes pauses, mêmes règles ; ventre = faimMaj. Angles depuis la pose debout [bras X, bras Z, avant-bras X, avant-bras Z, main X, main Y].
     Jambes : 1 = petit coup de pied devant (une jambe puis l'autre), 2 = un pied tapote, 3 = sur la pointe des pieds (haut : montée du corps). S'effacent (dW) si un saut, une fête, un repas, l'écoute ou la faim commence, et en s'asseyant. */
  var DEBOUT = { fondu: 0.3,
    1: { pose: [-0.35, 0, -0.6, -0.1, 0, -0.3], osc: [0, 0, 0.25, 0, 0.2, 0] },
    2: { pose: [-1, -0.32, -1.5, -0.28, 0.75, -0.7], osc: [0, 0, 0, 0, 0, 0.5] },
    3: { pose: [-0.1, 0.62, 0.05, 0.1, 0.15, -0.4], osc: [0, 0.34, 0, 0.2, 0, 0] },
    cuisse: -0.6, genou: 0.1, pied: 0.1, tape: -0.4, pointe: 0.35, haut: 0.026 };
  function bouge() { return !!(SAL && SAL.bouge); }   /* salon : en train de marcher, de sauter ou de se tourner : aucun geste ne commence */
  function gestePret() { return bouge() || S.acts.calin ? false : S.assis ? S.aT === 1 && !S.mange : !S.aT && S.dW === 1; }
  function deboutLibre() { return S.saut === -1 && !marche() && !danse() && !S.faim && !S.fT && !S.eT && !enEcoute() && !S.mange && !['course', 'accroupi', 'calin', 'bras_haut'].some(function (n) { return S.acts[n] && !(n === 'calin' && S.mb && S.mb.k === 8); }); }   /* 8 : fin du câlin, les bras se referment par-dessus le clip */
  function deboutMaj(dt) {
    if (S.dW == null) S.dW = 1; S.dW = deboutLibre() ? Math.min(1, S.dW + dt / DEBOUT.fondu) : Math.max(0, S.dW - dt / DEBOUT.fondu);
    var sa = S.acts.salut, dehors = sa && sa.time < sa.getClip().duration - ASSISE.geste;
    S.aG = dehors ? Math.min(1, (S.aG || 0) + dt / ASSISE.geste) : Math.max(0, (S.aG || 0) - dt / ASSISE.geste);
    jambesMaj(dt); mainsMaj(dt);
    var M = S.mb, J = S.jb, ma = marche(), da = danse(), actif = ma || da || (M.k && M.d && !MAINS[M.k].hors) || (J.k && J.d); S.dH = 0;
    if (!actif) { if (S.dG) { S.dG = false; aRest.forEach(function (r) { r.mq = r.mp = null; }); } return; }
    aRest.forEach(function (r) { r.mp = (r.mp || new T.THREE.Vector3()).copy(r.b.position); r.mq = (r.mq || new T.THREE.Quaternion()).copy(r.b.quaternion); }); S.dG = true;
    deboutPose(lisse(S.dW)); if (ma) marchePose(ma); if (da) dansePose(da);
  }
  /* Marche (24 déc, salon seulement) : SAL.mar = force (0 à 1), SAL.pas = phase, liée à la distance parcourue (js/app-salon.js). Petits pas : une jambe avance, genou plié, pendant que l'autre pousse ; bras en balancier (sauf main prise) ; le corps se dandine (bal, dans la boucle). Part de 0 et y revient. */
  var MARCHE = { cuisse: 0.5, genou: 0.55, pied: 0.25, bras: 0.42, haut: 0.012, dandine: 0.06 };
  function marche() { var x = SAL && !S.aT ? SAL.mar || 0 : 0; return x * lisse((x - 0.06) / 0.3); }   /* s'éteint tout doucement : les pas s'arrêtent à 0.06 (salon et cuisine), bras et jambes sautaient au repos à cette image */
  /* Danse (26 déc, menu Tenue) : SAL.danse = { w: force, b: [bras 0, bras 1], j: [jambe 0, jambe 1], h: montée }. Bras = mêmes six angles que DEBOUT ; jambe = [cuisse avant (-), cuisse sur le côté (+), genou, pied]. Main qui tient le doudou ou la tétine : elle ne danse pas. */
  function danse() { return SAL && !S.aT && SAL.danse ? SAL.danse.w || 0 : 0; }
  function dansePose(w) {
    var TH = T.THREE, D = SAL.danse, q = new TH.Quaternion(), X = new TH.Vector3(1, 0, 0), Y = new TH.Vector3(0, 1, 0), Z = new TH.Vector3(0, 0, 1), tet = !!(S.tet && S.tet.on), dou = !!(accObj.dou && accObj.dou.visible);
    function tourne(n, ax, ang) { var r = ang && aRest.filter(function (x) { return x.n === n; })[0]; if (!r || !r.b.parent) return; r.b.parent.getWorldQuaternion(q).invert(); r.b.quaternion.premultiply(new TH.Quaternion().setFromAxisAngle(ax.clone().applyQuaternion(q), ang * w)); }
    [0, 1].forEach(function (c) {
      var s = c ? 1 : -1, j = D.j[c], a = D.b[c];
      tourne('os_cuisse' + c, X, j[0]); tourne('os_cuisse' + c, Z, s * j[1]); tourne('os_jambe' + c, X, j[2]); tourne('os_pied' + c, X, j[3]); tourne('os_pied' + c, Z, -s * j[1] * 0.8);
      if (c ? tet : dou || S.aG) return;
      tourne('os_bras' + c, X, a[0]); tourne('os_bras' + c, Z, s * a[1]); tourne('os_avant' + c, X, a[2]); tourne('os_avant' + c, Z, s * a[3]); tourne('os_main' + c, X, a[4]); tourne('os_main' + c, Y, s * a[5]);
    });
    S.dH += (D.h || 0) * w;
  }
  function marchePose(w) {
    var TH = T.THREE, q = new TH.Quaternion(), X = new TH.Vector3(1, 0, 0), m = MARCHE, tet = !!(S.tet && S.tet.on), dou = !!(accObj.dou && accObj.dou.visible);
    function tourne(n, ang) { var r = aRest.filter(function (x) { return x.n === n; })[0]; if (!r || !r.b.parent) return; r.b.parent.getWorldQuaternion(q).invert(); r.b.quaternion.premultiply(new TH.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(q), ang)); }
    [0, 1].forEach(function (c) {
      var f = SAL.pas + c * Math.PI, a = Math.sin(f), l = Math.max(0, Math.cos(f));   /* a : jambe devant (1) ou derrière (-1) ; l : elle avance, donc levée */
      tourne('os_cuisse' + c, -(m.cuisse * a + 0.15 * l) * w); tourne('os_jambe' + c, m.genou * l * w); tourne('os_pied' + c, (m.cuisse * a * 0.5 - m.pied * l) * w);
      if (S.fT || (c ? tet : dou || S.aG)) return; tourne('os_bras' + c, (1 - (SAL.tient || 0)) * m.bras * a * w * (1 - lisse(S.dW == null ? 0 : S.mb && S.mb.k ? S.dW : 0)));
    });
    S.dH += m.haut * Math.abs(Math.cos(SAL.pas)) * w;
  }
  function deboutPose(W) {
    var TH = T.THREE, q = new TH.Quaternion(), X = new TH.Vector3(1, 0, 0), Y = new TH.Vector3(0, 1, 0), Z = new TH.Vector3(0, 0, 1), M = S.mb, J = S.jb, D = DEBOUT, tet = !!(S.tet && S.tet.on);
    function tourne(n, ax, ang) {
      var r = ang && aRest.filter(function (x) { return x.n === n; })[0]; if (!r || !r.b.parent) return;
      r.b.parent.getWorldQuaternion(q).invert(); r.b.quaternion.premultiply(new TH.Quaternion().setFromAxisAngle(ax.clone().applyQuaternion(q), ang));
    }
    var m = M && M.k && M.d && D[M.k] && !MAINS[M.k].hors ? MAINS[M.k] : null, j = J && J.k && J.d ? JAMBES[J.k] : null;
    [0, 1].forEach(function (c) {
      var s = c ? 1 : -1;
      if (j) {
        var u = Math.sin(Math.PI * J.t / j.p); u *= u * W;
        if (J.k === 1 && Math.floor(J.t / j.p) % 2 === c) { tourne('os_cuisse' + c, X, D.cuisse * u); tourne('os_jambe' + c, X, D.genou * u); tourne('os_pied' + c, X, D.pied * u); }
        if (J.k === 2 && !c) tourne('os_pied0', X, D.tape * u);
        if (J.k === 3) { tourne('os_pied' + c, X, D.pointe * u); S.dH = D.haut * u; }
      }
      if (!m || (m.une && c !== M.c) || (c && tet && !S.tet.sol)) return;
      var U = mainsU(M, m) * W * (c ? 1 : 1 - lisse(S.aG)), b = Math.sin(2 * Math.PI * M.t / m.f), a = D[M.k].pose.map(function (x, i) { return U * (x + D[M.k].osc[i] * b); });
      tourne('os_bras' + c, X, a[0]); tourne('os_bras' + c, Z, s * a[1]); tourne('os_avant' + c, X, a[2]); tourne('os_avant' + c, Z, s * a[3]); tourne('os_main' + c, X, a[4]); tourne('os_main' + c, Y, s * a[5]);
    });
  }
  function assiseMaj(dt) {
    var on = !!S.assis, v = S.aT || 0; if (!on && !v) { deboutMaj(dt); return; } S.dG = false; S.dH = 0;
    v = on ? Math.min(1, v + dt / ASSISE.mont) : Math.max(0, v - dt / ASSISE.desc); S.aT = v; OMBRE_A.value = v * v * (3 - 2 * v); if (!v) { S.dW = 1; aRest.forEach(function (r) { r.mq = r.mp = null; }); return; }
    var TH = T.THREE, A = v * v * (3 - 2 * v), q = new TH.Quaternion(), X = new TH.Vector3(1, 0, 0), Y = new TH.Vector3(0, 1, 0), Z = new TH.Vector3(0, 0, 1), o = ASSISE;
    var sa = S.acts.salut, dehors = sa && sa.time < sa.getClip().duration - ASSISE.geste;   /* salut : la main gauche quitte la cuisse, fait coucou, puis y revient */
    S.aG = dehors ? Math.min(1, (S.aG || 0) + dt / ASSISE.geste) : Math.max(0, (S.aG || 0) - dt / ASSISE.geste);
    var ca = S.acts.calin, caD = ca && ca.time < ca.getClip().duration - ASSISE.geste;   /* câlin : les deux mains quittent les cuisses, puis y reviennent */
    S.cG = caD ? Math.min(1, (S.cG || 0) + dt / ASSISE.geste) : Math.max(0, (S.cG || 0) - dt / ASSISE.geste);
    var C = A * (1 - lisse(S.cG)), B = C * (1 - lisse(S.aG)), tet = !!(S.tet && S.tet.on && !S.tet.sol), C1 = S.tet && S.tet.sol ? C * (1 - lisse(S.tet.W)) : C;   /* C1 : la main lâche la tétine (en bouche) et retrouve la pose assise */
    function part(n) { return /^os_(bras|avant|main)0$/.test(n) ? B : /^os_(bras|avant|main)1$/.test(n) ? C1 : A; }
    function tourne(n, ax, ang) {
      var r = aRest.filter(function (x) { return x.n === n; })[0]; if (!r || !r.b.parent) return;
      r.b.parent.getWorldQuaternion(q).invert(); r.b.quaternion.premultiply(new TH.Quaternion().setFromAxisAngle(ax.clone().applyQuaternion(q), ang * part(n)));
    }
    aRest.forEach(function (r) {
      r.mp = (r.mp || new TH.Vector3()).copy(r.b.position); r.mq = (r.mq || new TH.Quaternion()).copy(r.b.quaternion);
      if (tet && /^os_(bras|avant|main)1$/.test(r.n)) return;
      r.b.position.lerp(r.p, part(r.n)); r.b.quaternion.slerp(r.q, part(r.n));
    });
    jambesMaj(dt); mainsMaj(dt); if (A < 1) { deboutPose((1 - A) * lisse(S.dW == null ? 1 : S.dW)); }   /* on s'assoit en plein geste debout : il s'efface */
    [0, 1].forEach(function (c) {
      var s = c ? 1 : -1, j = jambesPose(c), m = mainsPose(c);
      aRest.forEach(function (r) {   /* haut de la jambe déplacé : sinon elle reste attachée au milieu */
        if (r.n !== 'os_cuisse' + c || !r.b.parent) return;
        r.b.parent.getWorldQuaternion(q).invert(); r.b.position.add(new TH.Vector3(s * o.hx, o.hy, o.hz).applyQuaternion(q).multiplyScalar(A));
      });
      tourne('os_cuisse' + c, X, -o.cuisse + j[0]); tourne('os_cuisse' + c, Y, s * o.ecart);
      tourne('os_jambe' + c, X, o.jambe + j[1]); tourne('os_pied' + c, X, o.pied + j[2]); tourne('os_pied' + c, Y, s * o.piedY); tourne('os_pied' + c, Z, -s * o.piedZ);
      if (c === 1 && tet) return;   /* tétine portée : le bras droit reste à la tétine */
      tourne('os_bras' + c, X, -o.bras + m[0]); tourne('os_bras' + c, Z, -s * o.brasIn + s * m[1]); tourne('os_avant' + c, X, -o.avant + m[2]); tourne('os_avant' + c, Z, -s * o.avIn + s * m[3]); tourne('os_main' + c, X, o.main + m[4]); tourne('os_main' + c, Y, s * (o.mainY + m[5]));
    });
  }
  function ecouteRepos() { eRest.concat(pRest).forEach(function (r) { r.b.position.copy(r.p); r.b.quaternion.copy(r.q); }); }
  /* Écoute : UN seul pied (ECOUTE.piedC) bat la mesure : il lève la pointe pendant le temps et la claque au sol sur chaque temps
     (deux pieds en alternance = on aurait dit qu'il marchait). Rotation autour de l'axe X du monde (gauche-droite), pivot à la cheville ; remise avant le mixer (ecouteRepos). */
  function piedsTape(sd, f, e) {
    var TH = T.THREE, lis = function (a, b) { var t = Math.min(1, Math.max(0, (f - a) / (b - a))); return t * t * (3 - 2 * t); }, q = new TH.Quaternion();
    pRest.forEach(function (r, i) {
      var u = i === ECOUTE.piedC ? lis(0.08, 0.35) * (1 - lis(0.84, 0.97)) : 0; if (!u || !r.b.parent) return;
      r.b.parent.getWorldQuaternion(q).invert(); r.b.quaternion.premultiply(new TH.Quaternion().setFromAxisAngle(new TH.Vector3(1, 0, 0).applyQuaternion(q), -ECOUTE.pied * u * e));
    });
    var L = S.lache, av = L && L.k && (L.m ? brasH[L.c] && brasH[L.c].b : T.scene.getObjectByName('os_avant' + L.c)); if (!av || !av.parent) return;
    if (L.c) e *= main1Danse(); if (!e) return;   /* jamais de mouvement ajouté au bras qui tient la tétine */
    av.parent.getWorldQuaternion(q).invert();
    if (L.m) { var g = Math.min(1, f / ECOUTE.acc); av.quaternion.premultiply(new TH.Quaternion().setFromAxisAngle(new TH.Vector3(0, 0, 1).applyQuaternion(q), (ECOUTE.hBal * sd * (2 * g * g * (3 - 2 * g) - 1) + ECOUTE.hExt * (L.c ? -1 : 1)) * L.k * e)); return; }   /* main en l'air : le bras se balance de gauche à droite, un côté par temps, décalé vers l'extérieur (sinon la main passe derrière l'écouteur) */
    /* main en bas : l'avant-bras bat la mesure avec le pied */ av.quaternion.premultiply(new TH.Quaternion().setFromAxisAngle(new TH.Vector3().fromArray(ECOUTE.mAx).applyQuaternion(q), ECOUTE.mBat * lis(0.08, 0.35) * (1 - lis(0.84, 0.97)) * L.k * e));
  }
  /* Écoute : de temps en temps (premier après mPrem s, puis toutes les mMin à mMin+mVar s) UNE main au hasard lâche le casque, reste mTemps temps
     en bas (pose du mixer) en battant la mesure, ou en l'air (L.m, chacun son tour) en se balançant, puis revient. Seulement quand la pose est complète ; L.k = part lâchée (0..1, lissée). */
  function main1Danse() { var X = S.tet; return X && X.on ? (X.sol ? 1 - lisse(X.W) : 0) : 1; }   /* part libre de la main de la tétine (0 : elle la tient) */
  function lacher(dt, pret) {
    var dt2 = !!(S.dou && S.dou.on && S.tet && S.tet.on), libre1 = !dt2 || (main1Danse() === 1 && S.tet.g > 1 + ECOUTE.mDesc + ECOUTE.mTemps * 60 / ECOUTE.bpm + ECOUTE.mMont);   /* doudou + tétine : cette main ne danse que tétine en bouche, main libre, et avec le temps de finir avant de la reprendre */
    var o = ECOUTE, L = S.lache || (S.lache = { c: 1, m: 1, v: 0, t: 0, n: o.mPrem });
    if (L.t > 0) { L.t -= dt; L.v = Math.min(1, L.v + dt / o.mDesc); if (!pret || (dt2 && main1Danse() < 1)) L.t = 0; }
    else { L.v = Math.max(0, L.v - dt / o.mMont); var bf = (S.bT * o.bpm / 60) % 1; if (pret && !L.v && (L.n -= dt) <= 0 && libre1 && bf > 0.4 && bf < 0.6) { L.c = S.dou && S.dou.on ? 1 : S.tet && S.tet.on ? 0 : Math.random() < 0.5 ? 0 : 1; L.m = L.m ? 0 : 1; L.t = o.mTemps * 60 / o.bpm; L.n = o.mMin + Math.random() * o.mVar; } }   /* départ juste avant un temps (la main arrive dessus), durée en temps ; en bas puis en l'air, chacun son tour */
    if (!pret && !L.v) L.n = o.mPrem;
    L.k = L.v * L.v * (3 - 2 * L.v); return L;
  }
  function ecouteMaj(dt) {
    var v = S.eT, on = enEcoute(); boucheEcoute(dt, on); if (!v && !on) return;
    v = on ? Math.min(1, v + dt / ECOUTE.mont) : Math.max(0, v - dt / ECOUTE.desc); S.eT = v; if (!v) majTenue();   /* mains en bas : le casque « avec la musique » peut partir */
    var E = v * v * (3 - 2 * v), L = lacher(dt, on && v === 1), Ec = [E * (1 - (L.c ? 0 : L.k)), E * (1 - (L.c ? L.k : 0))]; var lW = S.tet && S.tet.on ? (S.tet.sol ? 1 - lisse(S.tet.W) : 0) : 1; if (S.tet && S.tet.on && !S.tet.sol) Ec[1] = 0; if (S.dou && S.dou.on) Ec[0] = 0;   /* tétine portée : la main droite reste à la tétine */
    eRest.forEach(function (r) { var e = Ec[r.c]; r.b.quaternion.slerp(r.cible, e); if (r.off) r.b.position.addScaledVector(r.off, r.c ? e * lW : e); });
    dRest.forEach(function (r) { if (r.c && S.tet && S.tet.on) return; r.b.quaternion.copy(r.q).slerp(new T.THREE.Quaternion(), (1 - ECOUTE.dg) * Ec[r.c]); });   /* 26 déc : doigts presque à plat sur l'écouteur ; rendus à leur repos quand la main redescend */
    if (L.m && L.k && brasH[L.c]) brasH[L.c].b.quaternion.slerp(brasH[L.c].q, L.k * E);   /* variante : la main lâchée monte en l'air */
    eMs.forEach(function (m) { var d = m.morphTargetDictionary; m.morphTargetInfluences[d.ecoute0] = Ec[0]; m.morphTargetInfluences[d.ecoute1] = Ec[1] * lW; });
  }
  /* Écoute : de temps en temps (après bPrem s, puis toutes les bMin à bMin+bVar s) la bouche de joie s'ouvre bDuree s par-dessus le visage tenu.
     La bouche est une SUITE de formes (neutre → ouv1…ouv10 → rire) qui se remplacent une à une : on rejoue le temps du clip de la joie
     (montée 0 → plateau, palier tenu, descente en miroir jusqu'à la fin), jamais un fondu de poids (16 déc : rire 0,5 + neutre 0,5 = « bouche fantôme »).
     Poids fort constant : le clip de base tient la bouche au repos, mêmes valeurs que le début et la fin de la joie → raccord exact. */
  function boucheEcoute(dt, on) {
    var c = T.clips.ecoute_bouche, o = ECOUTE; if (!c) return;
    var B = S.bouche || (S.bouche = { a: T.mixer.clipAction(c), k: -1, t: 0, n: o.bPrem, P: plateau(c), M: c.duration + c.tracks[0].times[0] }), veut = false;
    if (on && S.eT === 1) { if (B.t > 0) { B.t -= dt; veut = true; } else if (B.k < 0 && (B.n -= dt) <= 0) { B.t = o.bDuree; B.n = o.bMin + Math.random() * o.bVar; veut = true; } }
    else { B.t = 0; if (B.k < 0) B.n = o.bPrem; }
    if (veut) B.k = Math.min(B.P, Math.max(0, B.k + dt));   /* montée puis palier */
    else if (B.k >= 0) { if (B.k <= B.P) B.k = B.M - B.k; B.k += dt; if (B.k >= c.duration) B.k = -1; }   /* descente : même forme que la montée, à l'envers */
    if (B.k >= 0) { if (!B.a.isScheduled()) { B.a.play(); B.a.paused = true; B.a.setEffectiveWeight(999); } B.a.time = B.k; } else if (B.a.isScheduled()) B.a.stop();   /* en pause, isRunning() est faux : isScheduled() */
  }
  function ecoute(on) { if (S && !S.dead) S.ecoute = !!on; }   /* essai forcé (bouton du panneau) */
  function surAccueil() { var h = document.getElementById('homeMascot'); return !!(canvas && h && canvas.parentNode === h.parentNode); }   /* 16 déc : danse d'écoute SEULEMENT sur l'Accueil (pas dans la Maison ; ailleurs la boucle dort déjà) : moins de calcul sur l'iPhone */
  function enEcoute() { return surAccueil() && (S.ecoute || (S.musE && musiqueOn() && !!accObj.cqe && accObj.cqe.visible)); }   /* musique (humeur « ecoute ») : mains sur le casque seulement s'il est porté et visible ; salut et fête bloqués */
  /* Paupières de joie (jpaup) : exportées sans normales de formes. Pliées en joie, elles gardaient l'orientation du repos face à la lumière
     → paupières blanches. Les normales recalculées sur le pli pointaient vers le haut (triangles écrasés) : encore pâles, et le grain projeté
     de travers faisait des rayures. La paupière recouvre le globe de l'œil : pour chaque forme, normale = du centre du globe vers le sommet
     (comme une vraie paupière), ajoutée en écart aux normales d'origine du repos. */
  function normalesFormes(THREE, o, scene) {
    var g = o.geometry, mp = g.morphAttributes.position; if (!mp || !mp.length || g.morphAttributes.normal) return;
    scene.updateMatrixWorld(true);
    var inv = o.matrixWorld.clone().invert(), cs = [], i, k;
    ['oeil0', 'oeil1'].forEach(function (nm) { var e = scene.getObjectByName(nm); if (e) cs.push(e.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv)); });
    if (!cs.length) return;
    var p0 = g.attributes.position, n0 = g.attributes.normal, n = p0.count, rel = g.morphTargetsRelative, mx = 0, my = 0, mz = 0;
    for (i = 0; i < n; i++) { mx += p0.getX(i); my += p0.getY(i); mz += p0.getZ(i); }
    var mc = new THREE.Vector3(mx / n, my / n, mz / n), C = cs.reduce(function (a, b) { return a.distanceTo(mc) <= b.distanceTo(mc) ? a : b; });   /* globe le plus proche de cette paupière */
    var out = [];
    for (k = 0; k < mp.length; k++) {
      var d = mp[k], dn = new Float32Array(n * 3);
      for (i = 0; i < n; i++) {
        var x = (rel ? p0.getX(i) : 0) + d.getX(i) - C.x, y = (rel ? p0.getY(i) : 0) + d.getY(i) - C.y, z = (rel ? p0.getZ(i) : 0) + d.getZ(i) - C.z, l = Math.sqrt(x * x + y * y + z * z) || 1;
        dn[i * 3] = x / l - (rel ? n0.getX(i) : 0); dn[i * 3 + 1] = y / l - (rel ? n0.getY(i) : 0); dn[i * 3 + 2] = z / l - (rel ? n0.getZ(i) : 0);
      }
      out.push(new THREE.BufferAttribute(dn, 3));
    }
    g.morphAttributes.normal = out;
  }
  /* Paupières haute/basse : coquilles autour du globe, éclairées comme une boule (basse dans l'ombre = « poche » −20 %, haute trop claire)
     et peintes plus jaune que la peau, sans le rose des joues (coupure nette, « œil de panda »). Une fois au chargement, pour le repos et
     chaque forme : normale = 80 % celle de la peau la plus proche (même forme sur la peau si elle existe), couleur = peau propre (_skin) la
     plus proche en position plissée (prise au plus près de la peau, la paupière haute fermée prenait le rose des joues). Mesuré au gros plan plissé : écart à la peau −4 % / −2 % (Blender −3 % / 0). */
  /* Malicieux (plissé) : la paupière haute part du repos très haut (trajet ~124 px contre 74 pour le cil) → avec la même courbe, le globe se voyait entre la peau et le cil.
     Forme « avance » par direction autour de l'œil : a = (cil repos − paupière repos) / (paupière plissée − paupière repos), en hauteur angulaire (×0,95, plafond 0,75) ;
     poids = lissé(plissé/0,1) × (1 − plissé) (majPeau) : la paupière rejoint tout de suite le cil, puis les deux finissent ensemble. Trou 1294 → 28 px, cil jamais caché.
     + arrondi limité : à mi-chemin la coquille rentrait dans le globe (marche sombre sous la peau) ; rayon ≥ min(repos, 0,187) (pied du cil 0,1876 : 0,188 en cachait déjà 5 %) */
  function avancePaupiere(THREE, scene) {
    var B = 5, MARGE = 0.95, PLAF = 0.75, RC = 0.187, v = new THREE.Vector3(), out = [];
    scene.updateMatrixWorld(true);
    ['0', '1'].forEach(function (n) {
      var P = scene.getObjectByName('paupiere' + n), C = scene.getObjectByName('cils_ouv' + n);
      if (!P || !C || !P.morphTargetDictionary || P.morphTargetDictionary.plisse === undefined || !C.morphTargetDictionary || C.morphTargetDictionary.plisse === undefined) return;
      var inv = P.matrixWorld.clone().invert();
      function sph(o, wt, loc, cb) { var g = o.geometry, p = g.attributes.position, mp = g.morphAttributes.position[o.morphTargetDictionary.plisse]; for (var i = 0; i < p.count; i++) { v.set(p.getX(i) + wt * mp.getX(i), p.getY(i) + wt * mp.getY(i), p.getZ(i) + wt * mp.getZ(i)); if (loc) v.applyMatrix4(o.matrixWorld).applyMatrix4(inv); var r = v.length(); cb(i, Math.atan2(v.x, v.z) * 180 / Math.PI, Math.asin(v.y / r) * 180 / Math.PI); } }
      function minEl(o, wt, loc) { var m = {}; sph(o, wt, loc, function (i, a, e) { if (Math.abs(a) > 100) return; var b = Math.floor((a + 180) / B); if (m[b] === undefined || e < m[b]) m[b] = e; }); return m; }
      var P0 = minEl(P, 0), P1 = minEl(P, 1), C0 = minEl(C, 0, true), pts = [];
      Object.keys(C0).map(Number).sort(function (a, b) { return a - b; }).forEach(function (b) { if (P0[b] === undefined) return; pts.push([b * B - 180 + B / 2, Math.max(0, Math.min(PLAF, MARGE * (C0[b] - P0[b]) / (P1[b] - P0[b])))]); });
      if (!pts.length) return;
      function aDe(az) { if (az <= pts[0][0]) return pts[0][1]; for (var k = 1; k < pts.length; k++) if (az <= pts[k][0]) { var u = (az - pts[k - 1][0]) / (pts[k][0] - pts[k - 1][0]); return pts[k - 1][1] + u * (pts[k][1] - pts[k - 1][1]); } return pts[pts.length - 1][1]; }
      var g = P.geometry, ip = P.morphTargetDictionary.plisse, mp = g.morphAttributes.position[ip], mn = g.morphAttributes.normal && g.morphAttributes.normal[ip], cnt = g.attributes.position.count, dp = new Float32Array(cnt * 3), dn = new Float32Array(cnt * 3);
      sph(P, 0, false, function (i, a) { var s = aDe(a); dp[i * 3] = s * mp.getX(i); dp[i * 3 + 1] = s * mp.getY(i); dp[i * 3 + 2] = s * mp.getZ(i); if (mn) { dn[i * 3] = s * mn.getX(i); dn[i * 3 + 1] = s * mn.getY(i); dn[i * 3 + 2] = s * mn.getZ(i); } });
      g.morphAttributes.position.push(new THREE.BufferAttribute(dp, 3)); if (g.morphAttributes.normal) g.morphAttributes.normal.push(new THREE.BufferAttribute(dn, 3));
      P.morphTargetDictionary.avance = P.morphTargetInfluences.length; P.morphTargetInfluences.push(0); P.material.needsUpdate = true;
      /* Coins de la paupière haute pendant le plissé (u = angle vers le nez, base de la forme) :
         « corr » = coin intérieur : delta plissé × lissé((u − 17)/4), poids 0,12 × avance + 0,025 × plissé (trou au bout intérieur du cil 219 → 0 px) ;
         « ext » = coin extérieur : le bord roulé (r < 0,1926) avance vers la caméra au-delà de u −22,3 (plein dès −26,5), 0,013 × avance
         (le bourrelet de peau du corps passait devant la paupière : coin sombre entre paupière et cil 253 → 52 px, aucune bande sous le cil). */
      var p3 = g.attributes.position, dc = new Float32Array(cnt * 3), de = new Float32Array(cnt * 3), dz = new THREE.Vector3(0, 0, 1).applyMatrix3(new THREE.Matrix3().setFromMatrix4(P.matrixWorld).invert());
      for (var i = 0; i < cnt; i++) {
        var x = p3.getX(i), y = p3.getY(i), z = p3.getZ(i), r = Math.hypot(x, y, z), aa = Math.atan2(x, z) * 180 / Math.PI, u = n === '1' ? -aa : aa;
        var sc = Math.min(1, Math.max(0, (u - 17) / 4)); sc = sc * sc * (3 - 2 * sc); dc[i * 3] = sc * mp.getX(i); dc[i * 3 + 1] = sc * mp.getY(i); dc[i * 3 + 2] = sc * mp.getZ(i);
        var se = Math.abs(aa) > 100 ? 0 : Math.min(1, Math.max(0, (-22.3 - u) / 4.2)); se = se * se * (3 - 2 * se); se *= 0.013 * Math.min(1, Math.max(0, (0.1926 - r) / (0.1926 - 0.1837)));
        de[i * 3] = se * dz.x; de[i * 3 + 1] = se * dz.y; de[i * 3 + 2] = se * dz.z;
      }
      [['corr', dc], ['ext', de]].forEach(function (f) { g.morphAttributes.position.push(new THREE.BufferAttribute(f[1], 3)); if (g.morphAttributes.normal) g.morphAttributes.normal.push(new THREE.BufferAttribute(new Float32Array(cnt * 3), 3)); P.morphTargetDictionary[f[0]] = P.morphTargetInfluences.length; P.morphTargetInfluences.push(0); });
      out.push([P.morphTargetInfluences, ip, P.morphTargetDictionary.avance, P.morphTargetDictionary.corr, P.morphTargetDictionary.ext]);
      /* Cil dessiné par-dessus la paupière (pochoir) : la coque avant de la paupière descendait sous le haut du cil (u −14..−18, cil 30 → 13 px).
         La paupière marque ses pixels visibles ; une copie du cil s'y dessine sans test de profondeur (seulement là où la paupière est visible). */
      var pm = P.material; pm.stencilWrite = true; pm.stencilRef = 1; pm.stencilFunc = THREE.AlwaysStencilFunc; pm.stencilZPass = THREE.ReplaceStencilOp; pm.needsUpdate = true; P.renderOrder = 1;
      var cm = C.material.clone(); cm.depthFunc = THREE.AlwaysDepth; cm.stencilWrite = true; cm.stencilWriteMask = 0; cm.stencilRef = 1; cm.stencilFunc = THREE.EqualStencilFunc;
      var C2 = new THREE.Mesh(C.geometry, cm); C2.name = 'cils_dessus' + n; C2.morphTargetInfluences = C.morphTargetInfluences; C2.morphTargetDictionary = C.morphTargetDictionary; C2.renderOrder = 2; C2.frustumCulled = false; C.add(C2);
    });
    var p0 = scene.getObjectByName('paupiere0');
    if (out.length && p0) {
      var mat = p0.material, old = mat.onBeforeCompile, k0 = mat.customProgramCacheKey.bind(mat);
      mat.onBeforeCompile = function (sh, r) { if (old) old.call(this, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <morphtarget_vertex>', '#include <morphtarget_vertex>\n  transformed = normalize(transformed) * max(length(transformed), min(length(position), ' + RC.toFixed(4) + '));'); };
      mat.customProgramCacheKey = function () { return k0() + '|r' + RC; }; mat.needsUpdate = true;
    }
    return out;
  }
  function paupieresPeau(THREE, scene, corps) {
    scene.updateMatrixWorld(true);
    var L = []; scene.traverse(function (o) { if (o.isMesh && /^paupiere(_bas)?\d$/.test(o.name) && o.geometry.attributes.color) L.push(o); });
    if (!L.length) return;
    var sg = corps.geometry, sp = sg.attributes.position, sn = sg.attributes.normal, sk = sg.attributes._skin, smp = sg.morphAttributes.position || [], smn = sg.morphAttributes.normal || [], sd = corps.morphTargetDictionary || {};
    var sM = corps.matrixWorld, sN = new THREE.Matrix3().getNormalMatrix(sM), v = new THREE.Vector3(), w = new THREE.Vector3(), i, j, k, s;
    function posL(P, j, ks) { v.fromBufferAttribute(P.p0, j); if (ks >= 0 && P.mp[ks]) { if (P.rel) { v.x += P.mp[ks].getX(j); v.y += P.mp[ks].getY(j); v.z += P.mp[ks].getZ(j); } else v.fromBufferAttribute(P.mp[ks], j); } return v.applyMatrix4(P.M); }
    var etats = [null];
    L = L.map(function (o) {
      var g = o.geometry, dic = o.morphTargetDictionary || {}, names = [];
      for (var nm in dic) { names[dic[nm]] = nm; if (etats.indexOf(nm) < 0) etats.push(nm); }
      var NM = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), n = g.attributes.position.count;
      return { g: g, p0: g.attributes.position, n0: g.attributes.normal, col: g.attributes.color, mp: g.morphAttributes.position || [], rel: g.morphTargetsRelative, n: n, M: o.matrixWorld, NM: NM, inv: NM.clone().invert(), names: names, coul: names.indexOf('plisse'), cible: [], bestD: new Float32Array(n).fill(1e9), bestC: new Int32Array(n).fill(-1) };
    });
    /* La paupière est une grande demi-sphère (rayon du globe), surtout cachée dans la tête : seule compte la peau autour de l'œil
       (à moins de rayon + 5 cm du centre du globe) ; les points de paupière loin de cette peau (partie cachée) sont sautés */
    var cs0 = []; ['oeil0', 'oeil1'].forEach(function (nm) { var e = scene.getObjectByName(nm); if (e) cs0.push(e.getWorldPosition(new THREE.Vector3())); });
    if (!cs0.length) return;
    var R = 0; L.forEach(function (P) { var m = 0; for (j = 0; j < P.n; j++) { posL(P, j, -1); m += Math.min.apply(null, cs0.map(function (c) { return c.distanceTo(v); })); } R = Math.max(R, m / P.n); }); R += 0.05;
    var GC = 0.04, occ = new Set(), ck = function (x, y, z) { return (Math.floor(x / GC) + 512) * 1048576 + (Math.floor(y / GC) + 512) * 1024 + (Math.floor(z / GC) + 512); };
    var cand = [], box = new THREE.Box3(), fin = new Set();   /* un point de peau tous les 6 mm suffit (couleur et éclairage varient doucement) : calcul ÷ 5 */
    for (i = 0; i < sp.count; i++) { if (sk.getX(i) < 0.3) continue; v.fromBufferAttribute(sp, i).applyMatrix4(sM); var pr = false; for (k = 0; k < cs0.length; k++) if (cs0[k].distanceTo(v) < R) pr = true; if (!pr) continue; var fk = (Math.floor(v.x / 0.006) + 512) * 1048576 + (Math.floor(v.y / 0.006) + 512) * 1024 + (Math.floor(v.z / 0.006) + 512); if (fin.has(fk)) continue; fin.add(fk); cand.push(i); box.expandByPoint(v); var bx = Math.floor(v.x / GC), by = Math.floor(v.y / GC), bz = Math.floor(v.z / GC); for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) for (var d = -1; d <= 1; d++) occ.add((bx + a + 512) * 1048576 + (by + b + 512) * 1024 + (bz + d + 512)); }   /* R < 0,3 = points mal peints au fond des creux */
    if (!cand.length) return;
    box.expandByScalar(0.06);
    var CELL = 0.02, RMAX = 3, ox = box.min.x, oy = box.min.y, oz = box.min.z, NX = Math.ceil((box.max.x - ox) / CELL) + 1, NY = Math.ceil((box.max.y - oy) / CELL) + 1, NZ = Math.ceil((box.max.z - oz) / CELL) + 1;
    function grille(nom) {   /* peau (positions/normales monde) dans la forme « nom » (ou au repos), rangée en cases numériques */
      var ki = nom && sd[nom] !== undefined ? sd[nom] : -1, nc = cand.length, P = new Float32Array(nc * 3), Q = new Float32Array(nc * 3), cs = new Int32Array(nc), deb = new Int32Array(NX * NY * NZ + 1), ord = new Int32Array(nc), c;
      for (c = 0; c < nc; c++) {
        var a = cand[c]; v.fromBufferAttribute(sp, a); w.fromBufferAttribute(sn, a);
        if (ki >= 0) { if (smp[ki]) { v.x += smp[ki].getX(a); v.y += smp[ki].getY(a); v.z += smp[ki].getZ(a); } if (smn[ki]) { w.x += smn[ki].getX(a); w.y += smn[ki].getY(a); w.z += smn[ki].getZ(a); } }
        v.applyMatrix4(sM); w.applyMatrix3(sN).normalize(); P[c * 3] = v.x; P[c * 3 + 1] = v.y; P[c * 3 + 2] = v.z; Q[c * 3] = w.x; Q[c * 3 + 1] = w.y; Q[c * 3 + 2] = w.z;
        var ix = Math.floor((v.x - ox) / CELL), iy = Math.floor((v.y - oy) / CELL), iz = Math.floor((v.z - oz) / CELL);
        cs[c] = ix < 0 || iy < 0 || iz < 0 || ix >= NX || iy >= NY || iz >= NZ ? -1 : ix + NX * (iy + NY * iz); if (cs[c] >= 0) deb[cs[c] + 1]++;
      }
      for (c = 1; c < deb.length; c++) deb[c] += deb[c - 1];
      var pos = deb.slice(0, -1); for (c = 0; c < nc; c++) if (cs[c] >= 0) ord[pos[cs[c]]++] = c;
      return { P: P, Q: Q, deb: deb, ord: ord };
    }
    function proche(G, x, y, z) {
      var cx = Math.floor((x - ox) / CELL), cy = Math.floor((y - oy) / CELL), cz = Math.floor((z - oz) / CELL), best = -1, bd = 1e9, P = G.P;
      for (var r = 0; r <= RMAX; r++) {   /* anneaux de cases de plus en plus larges ; arrêt dès qu'aucune case plus loin ne peut faire mieux */
        for (var c3 = Math.max(0, cz - r); c3 <= Math.min(NZ - 1, cz + r); c3++) for (var c2 = Math.max(0, cy - r); c2 <= Math.min(NY - 1, cy + r); c2++) for (var c1 = Math.max(0, cx - r); c1 <= Math.min(NX - 1, cx + r); c1++) {
          if (Math.max(Math.abs(c1 - cx), Math.abs(c2 - cy), Math.abs(c3 - cz)) !== r) continue;
          var id = c1 + NX * (c2 + NY * c3); for (var t = G.deb[id], f = G.deb[id + 1]; t < f; t++) { var e = G.ord[t], dx = P[e * 3] - x, dy = P[e * 3 + 1] - y, dz = P[e * 3 + 2] - z, q = dx * dx + dy * dy + dz * dz; if (q < bd) { bd = q; best = e; } }
        }
        if (best >= 0 && bd <= r * r * CELL * CELL) break;
      }
      return best < 0 ? null : [best, bd];
    }
    var LISSE = 0.025;
    function moyenne(G, e) {   /* normale de peau moyennée sur ~2,5 cm autour du point le plus proche : un seul point recopiait les petits creux de l'orbite (paupière « froissée ») */
      var P = G.P, Q = G.Q, x = P[e * 3], y = P[e * 3 + 1], z = P[e * 3 + 2], cx = Math.floor((x - ox) / CELL), cy = Math.floor((y - oy) / CELL), cz = Math.floor((z - oz) / CELL), rr = Math.ceil(LISSE / CELL), sx = 0, sy = 0, sz = 0;
      for (var c3 = Math.max(0, cz - rr); c3 <= Math.min(NZ - 1, cz + rr); c3++) for (var c2 = Math.max(0, cy - rr); c2 <= Math.min(NY - 1, cy + rr); c2++) for (var c1 = Math.max(0, cx - rr); c1 <= Math.min(NX - 1, cx + rr); c1++) {
        var id = c1 + NX * (c2 + NY * c3); for (var t = G.deb[id], f = G.deb[id + 1]; t < f; t++) { var q = G.ord[t], dx = P[q * 3] - x, dy = P[q * 3 + 1] - y, dz = P[q * 3 + 2] - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d >= LISSE) continue; var wt = 1 - d / LISSE; sx += Q[q * 3] * wt; sy += Q[q * 3 + 1] * wt; sz += Q[q * 3 + 2] * wt; }
      }
      var l = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1; return [sx / l, sy / l, sz / l];
    }
    for (s = 0; s < etats.length; s++) {   /* une grille de peau à la fois, partagée par les 4 paupières */
      var G = grille(etats[s]);
      L.forEach(function (P) {
        var ks = s === 0 ? -1 : P.names.indexOf(etats[s]); if (s > 0 && ks < 0) return;
        var out = new Float32Array(P.n * 3);
        for (j = 0; j < P.n; j++) {
          posL(P, j, ks); w.fromBufferAttribute(P.n0, j).applyMatrix3(P.NM).normalize();
          var r = occ.has(ck(v.x, v.y, v.z)) ? proche(G, v.x, v.y, v.z) : null;
          if (r) { var e = r[0], nm = moyenne(G, e); w.multiplyScalar(0.2); w.x += 0.8 * nm[0]; w.y += 0.8 * nm[1]; w.z += 0.8 * nm[2]; if (ks >= 0 && (P.coul < 0 || ks === P.coul) && r[1] < P.bestD[j]) { P.bestD[j] = r[1]; P.bestC[j] = cand[e]; } }
          w.applyMatrix3(P.inv).normalize(); out[j * 3] = w.x; out[j * 3 + 1] = w.y; out[j * 3 + 2] = w.z;
        }
        P.cible[ks + 1] = out;
      });
    }
    L.forEach(function (P) {
      var base = P.cible[0], n = P.n;
      if (P.mp.length) { var mn = []; for (k = 0; k < P.mp.length; k++) { var Tk = P.cible[k + 1], dn = new Float32Array(n * 3); if (Tk) for (j = 0; j < n * 3; j++) dn[j] = Tk[j] - base[j]; mn.push(new THREE.BufferAttribute(dn, 3)); } P.g.morphAttributes.normal = mn; }   /* écarts de normale par forme (glTF : formes relatives) */
      for (j = 0; j < n; j++) P.n0.setXYZ(j, base[j * 3], base[j * 3 + 1], base[j * 3 + 2]); P.n0.needsUpdate = true;
      for (j = 0; j < n; j++) { var b2 = P.bestC[j]; if (b2 >= 0) P.col.setXYZ(j, Math.min(1, sk.getX(b2)), Math.min(1, sk.getY(b2)), Math.min(1, sk.getZ(b2))); }   /* _skin monte jusqu'à 1,053 : borné, sinon débordement (couleur 16 bits) = tache bleue */
      P.col.needsUpdate = true;
    });
  }
  function verre(THREE) {   /* cornée comme Blender : invisible de face (l'ancien blanc à 10 % délavait l'iris), léger éclat seulement vers le bord (Fresnel) */
    var m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 1.0, roughness: 0.06, metalness: 0, depthWrite: false, side: THREE.FrontSide, specularIntensity: 1.0 });
    m.onBeforeCompile = function (sh) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>',
        '#include <dithering_fragment>\n{float fr=1.0-clamp(abs(dot(normalize(vNormal),normalize(vViewPosition))),0.0,1.0);gl_FragColor.a=0.35*fr*fr*fr;}');
    };
    return m;
  }
  /* 23 déc (demande utilisateur) : yeux remplis de larmes quand elle est triste, comme dans les dessins animés. Dessiné DANS l'iris et la pupille (sur le verre, les ronds débordaient sur la peau dès qu'elle regarde de côté) : les deux ronds blancs du modèle grossissent un peu et tremblotent ENSEMBLE ; le grand se rapproche du centre (0,68) pour ne pas toucher le bord de l'iris (refusé : bulles en plus, chacune à son rythme = trop de blanc qui bouge ; pas de bord d'eau). Rien n'est calculé quand elle n'est pas triste. */
  var LARME = { value: { x: 0, y: 0 } }, LARD = { value: 0.4 }, LARB = { value: 1 }, LARMES = { mont: 0.8, desc: 0.5, vit: 1 }, larR = [], LARP = [{ value: [0, 0, 0, 0] }, { value: [0, 0, 0, 0] }];   /* LARME : x = force (0 à 1), y = temps ; LARD = force de l'ondulation du contour (0 = ronds parfaits, jugé pas assez ; 1 puis 0,6 = jugé trop) ; LARB = force de la brillance ; mont, desc = durée d'apparition et de disparition (s) */
  function larmesPrep(THREE, sc) {   /* chaque sommet de l'iris et de la pupille reçoit sa place dans l'iris (0 au milieu, 1 au bord) ; place des reflets du modèle dans le même repère (la même pour les deux yeux) */
    larR = []; var fait = [];
    [0, 1].forEach(function (d) {
      var ps = {}; sc.traverse(function (o) { if (o.isMesh && o.name.indexOf('oeil' + d + '_') === 0) { if (/^oeil_(iris|pupille)$/.test(o.material.name)) ps[o.material.name] = o; var k = /_reflet(\d)$/.exec(o.name); if (k) { ps['r' + k[1]] = o; larR.push(o); } } });
      if (!ps.oeil_iris) return;
      function bo(o) { var b = new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position); return [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.max.x - b.min.x) / 2, (b.max.y - b.min.y) / 2]; }
      var I = bo(ps.oeil_iris);
      [0, 1].forEach(function (k) { if (!ps['r' + k]) return; var B = bo(ps['r' + k]); LARP[k].value = [(B[0] - I[0]) / I[2], (B[1] - I[1]) / I[3], B[2] / I[2], B[3] / I[3]]; });
      ['oeil_iris', 'oeil_pupille'].forEach(function (nm) {
        var o = ps[nm]; if (!o) return; var P = o.geometry.attributes.position, a = new Float32Array(P.count * 2);
        for (var i = 0; i < P.count; i++) { a[i * 2] = (P.getX(i) - I[0]) / I[2]; a[i * 2 + 1] = (P.getY(i) - I[1]) / I[3]; }
        o.geometry.setAttribute('larU', new THREE.BufferAttribute(a, 2));
        if (fait.indexOf(o.material) < 0) { fait.push(o.material); larmesMat(o.material); }
      });
    });
  }
  function larmesMat(m) {
    var f = m.onBeforeCompile, k = m.customProgramCacheKey, k0 = k.call(m);
    m.onBeforeCompile = function (sh) {
      f.call(this, sh); sh.uniforms.uLa = LARME; sh.uniforms.uLd = LARD; sh.uniforms.uLb = LARB; sh.uniforms.uLr0 = LARP[0]; sh.uniforms.uLr1 = LARP[1];
      sh.vertexShader = 'attribute vec2 larU;varying vec2 vLa;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLa=larU;');
      sh.fragmentShader = 'uniform vec2 uLa;uniform float uLd;uniform float uLb;uniform vec4 uLr0;uniform vec4 uLr1;varying vec2 vLa;\n' +
        'float laB(vec2 u,vec2 c,vec2 r){vec2 d=(u-c)/max(r,vec2(0.001));float g=atan(d.y,d.x),t=uLa.y,k=length(d)/(1.0+uLa.x*uLd*(0.17*sin(2.0*g+t*3.4)+0.11*sin(3.0*g-t*5.2)));float q=fwidth(k)*0.8+0.02;return smoothstep(1.0+q,1.0-q,k);}\n' +
        sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(uLa.x>0.0){float t=uLa.y,w=uLa.x;' +
        'vec2 o=w*vec2(0.045*sin(t*7.5)+0.02*sin(t*3.1),0.04*sin(t*9.2+1.0));float z=1.0+w*0.06*sin(t*6.1);' +
        /* brillance (demande utilisateur) : le bas de l'iris s'éclaire et un halo doux entoure les deux ronds ; les deux respirent ensemble, sans nouvelle tache blanche */
        'float pu=0.5+0.5*sin(t*4.2),bo=1.0-smoothstep(0.78,0.95,length(vLa));' +
        'float ha=exp(-2.6*max(length((vLa-o-uLr0.xy*mix(1.0,0.68,w))/uLr0.zw)-1.0,0.0))+0.8*exp(-1.6*max(length((vLa-o-uLr1.xy)/uLr1.zw)-1.2,0.0));' +
        'float lu=smoothstep(0.15,-0.75,vLa.y)*' + (m.name === 'oeil_pupille' ? '0.35' : '1.0') + ';' +
        'gl_FragColor.rgb=1.0-(1.0-gl_FragColor.rgb)*(1.0-uLb*w*bo*clamp(vec3(0.62,0.86,1.0)*ha*mix(0.20,0.42,pu)+vec3(0.35,0.72,0.95)*lu*mix(0.22,0.50,pu),0.0,1.0));' +
        'gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.0),max(laB(vLa-o,uLr0.xy*mix(1.0,0.68,w),uLr0.zw*mix(1.0,1.12,w)*z),laB(vLa-o,uLr1.xy,uLr1.zw*mix(1.0,1.4,w)*z)));}');
    };
    m.customProgramCacheKey = function () { return k0 + '|larmes-' + m.name; };
  }
  function larmesMaj(dt) {
    var v = LARME.value, on = tristeTenue();
    v.x = on ? Math.min(1, v.x + dt / LARMES.mont) : Math.max(0, v.x - dt / LARMES.desc);
    if (v.x > 0) for (var i = 0; i < larR.length; i++) larR[i].visible = false;   /* reflets du modèle cachés sous les ronds des larmes (même place, même taille au départ) ; majPeau les remontre à l'image suivante */
    if (v.x > 0 && !(S.calmeL === undefined ? (S.calmeL = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches)) : S.calmeL)) v.y = (v.y + dt * LARMES.vit) % 628.3185;   /* « réduire les animations » : larmes immobiles */
  }
  /* Iris : les couleurs cuites par sommet (export léger) étaient floues et une lueur grise uniforme le délavait. Couleur recalculée par pixel
     comme le matériau Blender (patate3d.py o3_mat_iris) : dégradé haut sombre → bas clair, fibres, plus sombre près de la pupille, anneau bleu nuit ;
     lueur = couleur de l'iris × 0,5 (mesuré : moyenne sur le masque Blender 70,99,121 / Blender 76,106,127 ; avant 0,037 gris). Repères (r, angle, hauteur) retrouvés depuis la forme : bord r = 1 centré sur l'iris, bord intérieur r = 0,66 centré sur la pupille. */
  function irisRep(THREE, o) {
    var pu = null; o.parent.children.forEach(function (s) { if (s.isMesh && s.material && s.material.name === 'oeil_pupille') pu = s; });
    var p = o.geometry.attributes.position, b = new THREE.Box3().setFromBufferAttribute(p), bp = pu ? new THREE.Box3().setFromBufferAttribute(pu.geometry.attributes.position) : b;
    var icx = (b.min.x + b.max.x) / 2, icy = (b.min.y + b.max.y) / 2, rx = (b.max.x - b.min.x) / 2, ry = (b.max.y - b.min.y) / 2;
    var pcx = (bp.min.x + bp.max.x) / 2, pcy = (bp.min.y + bp.max.y) / 2, PUP = 0.66, a = new Float32Array(p.count * 4);
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i), r = Math.hypot((x - icx) / rx, (y - icy) / ry), cx = icx, cy = icy;
      for (var k = 0; k < 6; k++) { var t = Math.min(1, Math.max(0, (r - PUP) / (1 - PUP))); cx = pcx + t * (icx - pcx); cy = pcy + t * (icy - pcy); r = Math.hypot((x - cx) / rx, (y - cy) / ry); }
      var u = (x - cx) / rx, v = (y - cy) / ry, n = Math.hypot(u, v) || 1;
      a[i * 4] = r; a[i * 4 + 1] = u / n; a[i * 4 + 2] = v / n; a[i * 4 + 3] = (y - icy) / ry;
    }
    o.geometry.setAttribute('irisRep', new THREE.BufferAttribute(a, 4));
  }
  function irisMat(THREE, m) {
    function c(r, g, b) { var q = new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); return 'vec3(' + q.r.toFixed(5) + ',' + q.g.toFixed(5) + ',' + q.b.toFixed(5) + ')'; }
    var U = m.userData.irisU = { emk: { value: 0.5 }, fib: { value: 1.0 } };
    m.emissive.setRGB(0, 0, 0);
    m.onBeforeCompile = function (sh) {
      sh.uniforms.irisEmk = U.emk; sh.uniforms.irisFib = U.fib;
      sh.vertexShader = 'attribute vec4 irisRep;\nvarying vec4 vIris;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvIris = irisRep;');
      sh.fragmentShader = 'varying vec4 vIris;\nuniform float irisEmk, irisFib;\n' +
        'float irH(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n' +
        'float irN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(irH(i),irH(i+vec3(1,0,0)),f.x),mix(irH(i+vec3(0,1,0)),irH(i+vec3(1,1,0)),f.x),f.y),mix(mix(irH(i+vec3(0,0,1)),irH(i+vec3(1,0,1)),f.x),mix(irH(i+vec3(0,1,1)),irH(i+vec3(1,1,1)),f.x),f.y),f.z);}\n' +
        'float irS(float v,float a,float b){return smoothstep(0.0,1.0,clamp((v-a)/(b-a),0.0,1.0));}\n' +
        sh.fragmentShader.replace('#include <color_fragment>',
          '{float r=vIris.x,pz=vIris.w;vec2 cs=normalize(vIris.yz+1e-6);\n' +
          'vec3 c=mix(' + c(46, 54, 72) + ',' + c(44, 72, 98) + ',irS(pz,0.75,0.0));c=mix(c,' + c(92, 142, 172) + ',irS(pz,0.0,-0.9));\n' +
          'vec3 q=vec3(9.0*cs,1.4*r);float n=(irN(q)+0.6*irN(q*2.0)+0.86*0.5)/2.46;\n' +
          'c*=mix(1.0,mix(0.82,1.18,irS(n,0.3,0.7))*0.92,irisFib);\n' +
          'c*=mix(0.78,1.0,irS(r,0.66,0.80));c=mix(c,' + c(20, 22, 38) + ',irS(r,0.865,0.935));diffuseColor.rgb=c;}')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance=diffuseColor.rgb*irisEmk;');
    };
    m.needsUpdate = true;
  }
  /* Blanc de l'œil : l'ombre du creux (occlusion cuite par sommet au repos) était peinte SUR le globe ; quand l'œil tourne (regard), elle entrait
     dans le blanc (plaque brune à bord en escalier). On la range dans une petite image indexée par la direction vue depuis l'orbite, et le shader
     la lit avec la rotation de l'œil retirée : l'ombre reste fixe dans le creux, lissée (plus de triangles visibles). */
  function blancFixe(THREE, o) {
    /* Sous l'iris, la cuisson est presque noire (l'iris cachait la lumière) : c'est pourtant du blanc qui apparaît quand l'œil tourne.
       Zone sous l'iris = couleur du blanc réellement visible au repos ; ailleurs = cuisson (ombre douce des paupières), lissée. */
    var p = o.geometry.attributes.position, c = o.geometry.attributes.color, n = p.count, W = 128, H = 64, i, k;
    var dx = new Float32Array(n), dy = new Float32Array(n), dz = new Float32Array(n), ax = 0, ay = 0, az = 0, rI = 0, ir = null;
    for (i = 0; i < n; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.sqrt(x * x + y * y + z * z) || 1; dx[i] = x / l; dy[i] = y / l; dz[i] = z / l; }
    o.traverse(function (s) { if (!ir && s.isMesh && s.material && s.material.name === 'oeil_iris') ir = s.geometry.attributes.position; });
    if (ir) {
      for (i = 0; i < ir.count; i++) { var ix = ir.getX(i), iy = ir.getY(i), iz = ir.getZ(i), il = Math.sqrt(ix * ix + iy * iy + iz * iz) || 1; ax += ix / il; ay += iy / il; az += iz / il; }
      var al = Math.sqrt(ax * ax + ay * ay + az * az); ax /= al; ay /= al; az /= al;
      for (i = 0; i < ir.count; i++) { var jl = Math.sqrt(ir.getX(i) * ir.getX(i) + ir.getY(i) * ir.getY(i) + ir.getZ(i) * ir.getZ(i)) || 1; rI = Math.max(rI, Math.acos(Math.min(1, (ir.getX(i) * ax + ir.getY(i) * ay + ir.getZ(i) * az) / jl))); }
    } else { az = 1; }
    var wr = 0, wg = 0, wb = 0, wn = 0, lmax = 0;   /* couleur du blanc visible : sommets les plus clairs à l'avant */
    for (i = 0; i < n; i++) if (dx[i] * ax + dy[i] * ay + dz[i] * az > 0.7) lmax = Math.max(lmax, 0.3 * c.getX(i) + 0.59 * c.getY(i) + 0.11 * c.getZ(i));
    for (i = 0; i < n; i++) if (dx[i] * ax + dy[i] * ay + dz[i] * az > 0.7 && 0.3 * c.getX(i) + 0.59 * c.getY(i) + 0.11 * c.getZ(i) > lmax * 0.88) { wr += c.getX(i); wg += c.getY(i); wb += c.getZ(i); wn++; }
    wr /= wn; wg /= wn; wb /= wn;
    var d = new Uint8Array(W * H * 4), S2 = 0.0016, cMin = Math.cos(1.2), dk = Math.PI / 180;
    var ref = [0, 0, 0]; for (i = 0; i < n; i++) if (dx[i] * ax + dy[i] * ay + dz[i] * az < cMin) { ref[0] += c.getX(i); ref[1] += c.getY(i); ref[2] += c.getZ(i); ref[3] = (ref[3] || 0) + 1; }
    if (ref[3]) { ref[0] /= ref[3]; ref[1] /= ref[3]; ref[2] /= ref[3]; }
    for (k = 0; k < W * H; k++) {
      var u = ((k % W) + 0.5) / W, v = (Math.floor(k / W) + 0.5) / H, th = (u - 0.5) * 2 * Math.PI, ph = v * Math.PI;
      var tx = Math.sin(ph) * Math.sin(th), ty = Math.cos(ph), tz = Math.sin(ph) * Math.cos(th), sw = 0, r = ref[0], g = ref[1], b = ref[2];
      var fa = tx * ax + ty * ay + tz * az;
      if (fa > cMin) {
        r = g = b = 0;
        for (i = 0; i < n; i++) { var q = tx * dx[i] + ty * dy[i] + tz * dz[i]; if (q < 0.985) continue; var w = Math.exp((q - 1) / S2); sw += w; r += w * c.getX(i); g += w * c.getY(i); b += w * c.getZ(i); }
        if (sw > 1e-6) { r /= sw; g /= sw; b /= sw; } else { r = ref[0]; g = ref[1]; b = ref[2]; }
        var an = Math.acos(Math.min(1, fa)), wI = Math.min(1, Math.max(0, (rI + 2.5 * dk - an) / (4 * dk)));   /* 1 sous l'iris, fondu sur ~4° */
        wI = wI * wI * (3 - 2 * wI); r += (Math.max(r, wr) - r) * wI; g += (Math.max(g, wg) - g) * wI; b += (Math.max(b, wb) - b) * wI;
      }
      d[k * 4] = Math.round(r * 255); d[k * 4 + 1] = Math.round(g * 255); d[k * 4 + 2] = Math.round(b * 255); d[k * 4 + 3] = 255;
    }
    var t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    var e = { o: o, m4: new THREE.Matrix4(), u: { value: new THREE.Matrix3() } };
    o.material.onBeforeCompile = function (sh) {
      sh.uniforms.uAO = { value: t }; sh.uniforms.uRotO = e.u;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat3 uRotO;varying vec3 vDirO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDirO = uRotO * transformed;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uAO;varying vec3 vDirO;')
        .replace('#include <color_fragment>', '{vec3 dd=normalize(vDirO);vec2 uv=vec2(atan(dd.x,dd.z)/6.2831853+0.5,acos(clamp(dd.y,-1.0,1.0))/3.1415927);diffuseColor.rgb*=texture2D(uAO,uv).rgb;}');
    };
    o.material.needsUpdate = true;
    return e;
  }
  /* Fantômes de sourcils et de bouche : la peau porte, peints dessous, le sourcil et le sourire de REPOS (cachés par les vrais au repos).
     Quand le sourcil ou la bouche bougent, la peinture restait visible (sourcils en X, bouche en double). On marque les sommets de peau proches
     du sourcil / de la bouche de repos (attribut _fant : x sourcil, y bouche, fondu doux) ; le shader y passe en peau propre (_skin) selon les clés. */
  function fantomes(THREE, corps, mS, mB, iN) {
    var g = corps.geometry, bp0 = g.attributes.position, n = bp0.count, f = new Float32Array(n * 2);
    var iCN = corps.morphTargetDictionary ? corps.morphTargetDictionary.bouche_neutre : undefined, mdC = iCN !== undefined && g.morphAttributes.position ? g.morphAttributes.position[iCN] : null;
    var bp = { getX: function (i) { return bp0.getX(i) + (mdC ? mdC.getX(i) : 0); }, getY: function (i) { return bp0.getY(i) + (mdC ? mdC.getY(i) : 0); }, getZ: function (i) { return bp0.getZ(i) + (mdC ? mdC.getZ(i) : 0); } };   /* peau dans sa forme de repos */
    corps.updateMatrixWorld(true); var inv = corps.matrixWorld.clone().invert();
    function pts(o, dIdx) {
      if (!o) return [];
      o.updateMatrixWorld(true); var p = o.geometry.attributes.position, md = (dIdx >= 0 && o.geometry.morphAttributes.position) ? o.geometry.morphAttributes.position[dIdx] : null, r = [], v = new THREE.Vector3(), mt = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (md) { v.x += md.getX(i); v.y += md.getY(i); v.z += md.getZ(i); } v.applyMatrix4(mt); r.push(v.x, v.y, v.z); }
      return r;
    }
    function marque(P, axe, R0, R1) {
      if (!P.length) return;
      var C = R1, cells = new Map(), cle = function (a, b, c) { return ((a + 4096) * 8192 + b + 4096) * 8192 + c + 4096; } /* clé en nombre : 5 fois plus rapide qu'un texte */, i, k, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      for (i = 0; i < P.length; i += 3) { var key = cle(Math.floor(P[i] / C), Math.floor(P[i + 1] / C), Math.floor(P[i + 2] / C)), ce = cells.get(key); if (ce) ce.push(i); else cells.set(key, [i]); for (k = 0; k < 3; k++) { if (P[i + k] < mn[k]) mn[k] = P[i + k]; if (P[i + k] > mx[k]) mx[k] = P[i + k]; } }
      for (i = 0; i < n; i++) {
        var x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
        if (x < mn[0] - R1 || x > mx[0] + R1 || y < mn[1] - R1 || y > mx[1] + R1 || z < mn[2] - R1 || z > mx[2] + R1) continue;
        var cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C), d2 = R1 * R1, a, b, c2;
        for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) for (c2 = -1; c2 <= 1; c2++) { var L = cells.get(cle(cx + a, cy + b, cz + c2)); if (!L) continue; for (k = 0; k < L.length; k++) { var j = L[k], dx = P[j] - x, dy = P[j + 1] - y, dz = P[j + 2] - z, dd = dx * dx + dy * dy + dz * dz; if (dd < d2) d2 = dd; } }
        var d = Math.sqrt(d2); if (d >= R1) continue;
        var t = Math.min(1, Math.max(0, (R1 - d) / (R1 - R0))); f[i * 2 + axe] = t * t * (3 - 2 * t);
      }
    }
    marque(pts(mS, -1), 0, 0.010, 0.018);
    var sil = [];   /* sourire de repos = sillon creusé dans la peau par la clé bouche_neutre du corps (peinture cuite sur ce sillon) */
    if (mdC) for (var si = 0; si < n; si++) { var ddx = mdC.getX(si), ddy = mdC.getY(si), ddz = mdC.getZ(si); if (ddx * ddx + ddy * ddy + ddz * ddz > 4e-6) sil.push(bp0.getX(si), bp0.getY(si), bp0.getZ(si)); }
    bp = bp0; marque(sil, 1, 0.005, 0.013);
    g.setAttribute('_fant', new THREE.BufferAttribute(f, 2));
  }
  /* Points blancs des joues (ref2 : 2 à gauche, 1 à droite) : peints par sommet ils faisaient des taches à bords déchiquetés (maillage grossier
     sur les joues) ; glb_leger.py les efface de la peinture et on les dessine ici en ronds nets, pixel par pixel, accrochés à la peau (position
     de repos du sommet : ils suivent la joue en joie). Centre = point de la peau vu de face en (x, y). */
  function points(THREE, corps, skU) {
    var L = [[-0.200, -0.045, 0.0080], [0.2112, -0.045, 0.0080], [-0.1801, -0.0559, 0.0046], [0.1913, -0.0559, 0.0046]]   /* point de droite = miroir du gros point de gauche autour de l'axe du visage (x = 0,0056) */, rc = new THREE.Raycaster();
    corps.updateMatrixWorld(true); var Zp = GLB.indexOf('patate-v8.') >= 0 ? [0.18038023681260884, 0.18031265819496367, 0.19497002133031338, 0.1949008078423058] : null;   /* profondeurs déjà mesurées sur ce modèle (4 lancers de rayon sur 290 000 triangles évités) ; nouveau modèle : mesurées */
    skU.pts = L.map(function (p, i) {
      if (Zp) return { value: new THREE.Vector4(p[0], p[1], Zp[i], p[2]) };
      rc.set(new THREE.Vector3(p[0], p[1], 2).applyMatrix4(corps.matrixWorld), new THREE.Vector3(0, 0, -1));
      var h = rc.intersectObject(corps, false)[0], q = h ? corps.worldToLocal(h.point.clone()) : new THREE.Vector3(p[0], p[1], 0.18);
      return { value: new THREE.Vector4(q.x, q.y, q.z, p[2]) };
    });
  }
  var POUSSIN_BAV = [{"c":"#3a2412","p":[[-1.024,0.083,-1.045,0.084,-1.07,0.07,-1.089,0.061,-1.147,0.032,-1.248,-0.038,-1.312,-0.009,-1.34,0.003,-1.351,0.027,-1.357,0.056,-1.372,0.132,-1.324,0.19,-1.289,0.25,-1.303,0.264,-1.321,0.266,-1.334,0.285,-1.377,0.35,-1.295,0.435,-1.247,0.47,-1.228,0.484,-1.203,0.493,-1.188,0.508,-1.229,0.629,-1.063,0.676,-0.973,0.686,-0.957,0.687,-0.864,0.682,-0.863,0.683,-0.852,0.689,-0.837,0.713,-0.827,0.722,-0.806,0.746,-0.785,0.768,-0.761,0.789,-0.675,0.865,-0.574,0.92,-0.468,0.96,-0.141,1.086,0.328,1.063,0.63,0.881,0.688,0.846,0.74,0.807,0.788,0.759,0.798,0.75,0.857,0.683,0.86,0.682,0.87,0.679,0.931,0.688,0.948,0.688,1.024,0.687,1.176,0.644,1.193,0.558,1.197,0.538,1.188,0.525,1.187,0.506,1.207,0.489,1.234,0.478,1.256,0.461,1.301,0.425,1.374,0.342,1.328,0.282,1.316,0.266,1.301,0.263,1.286,0.252,1.295,0.231,1.312,0.213,1.323,0.193,1.347,0.151,1.367,0.08,1.348,0.034,1.289,-0.111,1.095,0.092,1.017,0.084,1.004,0.013,1.001,-0.059,0.984,-0.131,0.92,-0.403,0.779,-0.652,0.541,-0.807,0.491,-0.839,0.44,-0.866,0.385,-0.889,0.357,-0.901,0.263,-0.925,0.249,-0.939,0.258,-0.958,0.27,-0.972,0.275,-0.992,0.278,-1.008,0.276,-1.023,0.268,-1.037,0.233,-1.095,0.145,-1.057,0.098,-1.048,0.088,-1.077,0.11,-1.106,0.089,-1.144,0.074,-1.169,0.053,-1.177,0.025,-1.176,-0.053,-1.175,-0.139,-1.077,-0.174,-1.014,-0.183,-1.0,-0.201,-0.955,-0.21,-0.947,-0.219,-0.939,-0.343,-0.907,-0.367,-0.898,-0.452,-0.864,-0.53,-0.822,-0.602,-0.766,-0.795,-0.619,-0.932,-0.383,-0.984,-0.148,-0.995,-0.1,-1.004,-0.052,-1.011,-0.003,-1.015,0.023,-1.014,0.061,-1.024,0.083]]},{"c":"#fedf65","p":[[1.024,0.126,1.02,0.144,1.025,0.159,1.023,0.178,1.018,0.245,1.016,0.311,1.0,0.376,0.986,0.435,0.968,0.494,0.942,0.549,0.928,0.579,0.899,0.618,0.891,0.647,0.956,0.665,1.176,0.626,1.156,0.532,1.132,0.511,1.12,0.531,1.1,0.51,1.11,0.49,1.137,0.487,1.158,0.477,1.213,0.454,1.29,0.403,1.304,0.341,1.307,0.326,1.308,0.308,1.295,0.297,1.261,0.269,1.224,0.315,1.196,0.29,1.202,0.267,1.226,0.259,1.244,0.241,1.282,0.203,1.331,0.119,1.319,0.063,1.314,0.04,1.309,0.026,1.285,0.02,1.244,0.008,1.134,0.075,1.094,0.095,1.071,0.106,1.046,0.115,1.024,0.126],[-1.2,0.292,-1.23,0.312,-1.268,0.269,-1.3,0.298,-1.31,0.308,-1.31,0.324,-1.308,0.337,-1.301,0.393,-1.224,0.448,-1.176,0.471,-1.153,0.483,-1.112,0.489,-1.103,0.512,-1.126,0.529,-1.138,0.512,-1.161,0.532,-1.179,0.628,-0.96,0.662,-0.894,0.648,-0.901,0.623,-0.923,0.594,-0.936,0.571,-0.955,0.536,-0.973,0.489,-0.984,0.451,-1.003,0.384,-1.02,0.313,-1.023,0.243,-1.025,0.207,-1.023,0.162,-1.028,0.126,-1.05,0.114,-1.075,0.106,-1.098,0.096,-1.142,0.075,-1.235,0.014,-1.281,0.018,-1.305,0.02,-1.318,0.037,-1.322,0.059,-1.335,0.118,-1.289,0.199,-1.249,0.239,-1.232,0.257,-1.202,0.268,-1.2,0.292],[0.174,-0.921,0.183,-0.947,0.221,-0.954,0.236,-0.987,0.24,-0.996,0.243,-1.007,0.239,-1.016,0.234,-1.028,0.222,-1.031,0.21,-1.032,0.167,-1.038,0.125,-1.022,0.087,-1.002,0.065,-0.989,0.052,-0.968,0.027,-0.972,0.024,-0.978,0.02,-0.978,0.022,-0.988,0.024,-0.997,0.038,-1.013,0.044,-1.022,0.059,-1.047,0.081,-1.116,0.05,-1.137,0.035,-1.146,0.013,-1.14,-0.002,-1.135,-0.069,-1.112,-0.126,-1.033,-0.159,-0.974,-0.168,-0.958,-0.181,-0.923,-0.195,-0.913,-0.217,-0.898,-0.303,-0.882,-0.335,-0.871,-0.443,-0.831,-0.546,-0.771,-0.632,-0.694,-0.928,-0.43,-1.073,0.105,-0.931,0.479,-0.889,0.591,-0.821,0.686,-0.731,0.765,-0.488,0.981,-0.074,1.038,0.237,0.981,0.822,0.876,1.071,0.468,0.951,-0.105,0.911,-0.294,0.825,-0.489,0.692,-0.632,0.603,-0.726,0.501,-0.799,0.382,-0.851,0.337,-0.87,0.289,-0.885,0.243,-0.897,0.227,-0.901,0.196,-0.903,0.185,-0.908,0.175,-0.912,0.178,-0.914,0.174,-0.921],[-0.024,-0.069,0.053,-0.079,0.104,-0.037,0.16,0.008,0.181,0.025,0.2,0.037,0.225,0.048,0.256,0.063,0.338,0.081,0.322,0.132,0.318,0.145,0.264,0.211,0.251,0.225,0.189,0.293,0.108,0.364,0.009,0.368,-0.119,0.372,-0.236,0.266,-0.302,0.163,-0.314,0.144,-0.335,0.134,-0.325,0.107,-0.313,0.072,-0.243,0.056,-0.212,0.04,-0.14,0.004,-0.111,-0.051,-0.024,-0.069],[0.447,-0.195,0.517,-0.204,0.559,-0.135,0.559,-0.072,0.559,-0.033,0.544,0.006,0.514,0.032,0.499,0.046,0.481,0.053,0.461,0.053,0.338,0.054,0.321,-0.167,0.447,-0.195],[-0.476,-0.195,-0.309,-0.217,-0.344,0.111,-0.495,0.047,-0.525,0.034,-0.55,-0.002,-0.558,-0.034,-0.574,-0.1,-0.547,-0.177,-0.476,-0.195]]},{"c":"#f5c04f","p":[[-1.157,0.553,-1.153,0.618,-0.944,0.677,-0.898,0.642,-0.906,0.621,-0.929,0.585,-0.942,0.566,-0.966,0.566,-0.99,0.585,-1.02,0.585,-1.05,0.585,-1.084,0.579,-1.112,0.569,-1.127,0.564,-1.143,0.555,-1.157,0.553],[0.947,0.549,0.937,0.562,0.897,0.63,0.894,0.645,0.954,0.668,1.142,0.625,1.154,0.551,1.135,0.551,1.114,0.564,1.094,0.569,1.055,0.58,1.01,0.583,0.973,0.565,0.962,0.56,0.959,0.553,0.947,0.549],[0.952,-0.068,0.946,-0.028,0.957,0.025,0.956,0.067,0.953,0.193,0.925,0.321,0.871,0.436,0.643,0.921,-0.113,0.988,-0.55,0.794,-0.631,0.758,-0.721,0.703,-0.786,0.642,-0.804,0.626,-0.824,0.606,-0.84,0.588,-0.856,0.57,-0.908,0.497,-0.921,0.492,-0.914,0.521,-0.902,0.541,-0.887,0.566,-0.876,0.584,-0.869,0.605,-0.857,0.623,-0.827,0.671,-0.778,0.721,-0.735,0.757,-0.719,0.771,-0.703,0.788,-0.687,0.801,-0.673,0.811,-0.66,0.816,-0.646,0.824,-0.593,0.857,-0.541,0.891,-0.482,0.914,-0.115,1.054,0.382,1.03,0.703,0.784,0.831,0.687,0.929,0.519,0.961,0.362,0.966,0.339,0.967,0.315,0.971,0.292,0.988,0.189,0.982,0.081,0.963,-0.021,0.959,-0.04,0.963,-0.052,0.952,-0.068]]},{"c":"#f9a397","p":[[0.632,0.048,0.41,0.082,0.473,0.296,0.675,0.276,0.703,0.274,0.724,0.265,0.747,0.251,0.882,0.169,0.754,0.035,0.632,0.048],[-0.668,0.048,-0.891,0.086,-0.815,0.298,-0.632,0.279,-0.423,0.258,-0.474,0.029,-0.668,0.048]]},{"c":"#f7983b","p":[[-0.247,0.176,-0.242,0.201,-0.193,0.245,-0.171,0.262,-0.077,0.336,0.006,0.363,0.117,0.301,0.128,0.295,0.134,0.286,0.144,0.279,0.177,0.256,0.225,0.218,0.242,0.181,0.198,0.176,0.153,0.236,0.116,0.259,0.103,0.267,0.032,0.292,0.017,0.294,-0.025,0.298,-0.098,0.275,-0.133,0.251,-0.166,0.227,-0.206,0.175,-0.247,0.176],[-0.162,0.183,-0.146,0.204,-0.117,0.223,-0.093,0.235,-0.02,0.272,0.032,0.27,0.102,0.228,0.122,0.216,0.142,0.204,0.156,0.185,0.14,0.175,0.115,0.178,0.095,0.176,0.023,0.167,-0.028,0.169,-0.099,0.176,-0.119,0.178,-0.145,0.177,-0.162,0.183],[-0.295,0.122,-0.221,0.175,-0.092,0.138,-0.007,0.138,0.05,0.138,0.259,0.173,0.287,0.119,0.274,0.095,0.203,0.077,0.176,0.06,0.151,0.046,0.13,0.019,0.108,0.005,-0.043,-0.093,-0.068,-0.007,-0.191,0.065,-0.219,0.082,-0.283,0.093,-0.295,0.122]]},{"c":"#de662d","p":[[-0.162,0.183,-0.146,0.204,-0.117,0.223,-0.093,0.235,-0.02,0.272,0.032,0.27,0.102,0.228,0.122,0.216,0.142,0.204,0.156,0.185,0.14,0.175,0.115,0.178,0.095,0.176,0.023,0.167,-0.028,0.169,-0.099,0.176,-0.119,0.178,-0.145,0.177,-0.162,0.183]]},{"c":"#ffffff","p":[[0.426,-0.146,0.368,-0.116,0.446,-0.06,0.46,-0.112,0.463,-0.123,0.46,-0.131,0.452,-0.139,0.442,-0.148,0.438,-0.146,0.426,-0.146],[-0.491,-0.146,-0.559,-0.119,-0.468,-0.056,-0.46,-0.116,-0.457,-0.136,-0.474,-0.144,-0.491,-0.146]]}];
  function imprimeBavoir(THREE, cCou) {   /* 18 déc : imprimé de la bavette (modèle décoré de l'utilisateur) ; UV de face posés par bavoir.py : u = (x + WB) / 2WB, v = (y - YBAS) / (Y0 - YBAS) */
    var WB = 0.145, YBAS = -0.268, Y0 = -0.06, RC = 0.075, D = 0.009, W = 1024, H = Math.round(W * (Y0 - YBAS) / (2 * WB)), k = W / (2 * WB);
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d');
    function px(x) { return (x + WB) * k; } function py(y) { return (Y0 - y) * k; }
    var yv = -0.112, hv = yv - YBAS;   /* partie visible : du bas de la sangle au bas de la bavette */
    function P(fx, fy) { return [px(-WB + fx * 2 * WB), py(yv - fy * hv)]; }
    g.fillStyle = '#f8f4ea'; g.fillRect(0, 0, W, H);
    /* couture en retrait, en pointillés */
    var l = px(-WB + D), r = px(WB - D), b = py(YBAS + D), rr = (RC - D) * k;
    function cont() { g.beginPath(); g.moveTo(l, 0); g.lineTo(l, b - rr); g.arcTo(l, b, l + rr, b, rr); g.lineTo(r - rr, b); g.arcTo(r, b, r, b - rr, rr); g.lineTo(r, 0); }
    g.lineCap = 'round'; g.setLineDash([22, 16]); g.lineWidth = 9;
    g.strokeStyle = 'rgba(150,110,80,0.30)'; g.save(); g.translate(0, 3.5); cont(); g.stroke(); g.restore();
    g.strokeStyle = cCou || '#e6c29c'; cont(); g.stroke(); g.setLineDash([]);
    function point(fx, fy, rad, c) { var q = P(fx, fy); g.fillStyle = c; g.beginPath(); g.arc(q[0], q[1], rad, 0, 7); g.fill(); }
    point(0.30, 0.18, 14, '#f3b99a'); point(0.69, 0.18, 14, '#9fc8e6'); point(0.11, 0.56, 15, '#9fc8e6'); point(0.89, 0.56, 15, '#f2d36b');
    point(0.19, 0.82, 14, '#f3b99a'); point(0.81, 0.82, 14, '#9fc8e6');
    /* étoile jaune en haut à gauche */
    var e = P(0.18, 0.27), re = 60; g.beginPath();   /* 18 déc : étoile du modèle : plus petite, dodue (pointes arrondies), penchée, jaune pâle */
    for (var i = 0; i < 10; i++) { var an = -Math.PI / 2 - 0.21 + i * Math.PI / 5, rq = i % 2 ? re * 0.55 : re; g.lineTo(e[0] + rq * Math.cos(an), e[1] + rq * Math.sin(an)); }
    g.closePath(); g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = '#f7d67a'; g.fillStyle = '#f7d67a'; g.stroke(); g.fill();
    /* cœur corail en haut à droite */
    var c = P(0.84, 0.29), s = 62; g.save(); g.translate(c[0], c[1]); g.rotate(0.35); g.fillStyle = g.strokeStyle = '#fb8667'; g.beginPath(); g.moveTo(0, s * 0.95);   /* 18 déc : cœur du modèle : plus haut, plus grand, penché, lobes pleins, corail plus clair */
    g.bezierCurveTo(-s * 1.6, -s * 0.2, -s * 0.85, -s * 1.35, 0, -s * 0.3);
    g.bezierCurveTo(s * 0.85, -s * 1.35, s * 1.6, -s * 0.2, 0, s * 0.95); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 10; g.stroke(); g.fill(); g.restore();
    /* poussin au centre */
    var o = P(0.5, 0.58), R = 0.19 * 2 * WB * k * 0.94; o[1] -= 1.177 * R / 0.94 * 0.06;   /* 18 déc : poussin réduit de 6 %, haut de la houppe fixe : le bas ne touche plus la couture */
    /* 18 déc : poussin = calque de l'utilisateur repassé en courbes (bavoir-decor/poussin/tracer.py) ; couches : silhouette brune puis aplats ; unité = demi-largeur du corps */
    g.save(); g.translate(o[0], o[1]); g.scale(R, R);
    POUSSIN_BAV.forEach(function (c) { g.fillStyle = c.c; g.beginPath(); c.p.forEach(function (q) { g.moveTo(q[0], q[1]); for (var n = 2; n < q.length; n += 6) g.bezierCurveTo(q[n], q[n + 1], q[n + 2], q[n + 3], q[n + 4], q[n + 5]); g.closePath(); }); g.fill('evenodd'); });
    g.restore();
    var t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function bruit(THREE) {
    var n = 128, d = new Uint8Array(n * n * 4), i;
    for (i = 0; i < n * n; i++) { var v = 93 + Math.floor((Math.random() + Math.random() + Math.random()) / 3 * 70); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    var t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  var DOS = { value: 1 }, DOS_C = { value: [0.88, 0.3, 0.11] },
    TEINTE = '\n#ifdef USE_COLOR\n{vec2 tP=vec2(position.x-0.0055,position.z);tP/=max(length(tP),0.001);float tA=abs(tP.x),tS=smoothstep(0.0,1.05,tP.x),tJ=smoothstep(-0.2,-0.15,position.y)*(1.0-smoothstep(-0.03,0.04,position.y))*smoothstep(0.25,0.45,tA)*(1.0-smoothstep(0.8,0.93,tA));vColor.gb=mix(vColor.gb,min(vColor.gb*vec2(0.83+0.41*tS,0.77+0.55*tS),vColor.r*vec2(0.36,0.145)),uDos*(1.0-tJ)*step(0.0,tP.y)*(1.0-smoothstep(0.295,0.31,position.y)));}\n#endif';   /* 24 déc, partout (DOS = 1 ; 0 = ancienne peau) : une seule couleur de peau. TEINTE ramène la tête et les paupières au même orangé (le côté droit était peint plus rouge, le gauche plus jaune ; joues, traits et ombres gardés), le dos reçoit DOS_C */
  var FACE = { value: null };   /* ramène un point affiché dans la vue de face (patate tournée par le salon) : les ombres peintes par calcul restent accrochées à elle */
  var OMBRE_A = { value: 0 };   /* 22 déc : assise, ombre douce entre les jambes (0 = debout, 1 = assise) */
  var GRAIN_F = { value: [0, 0] };   /* peau lisse, SANS grain (9 déc : le grain faisait des taches de rousseur / peau sableuse) ; force du grain fin / très fin (bruit centré sur 0,5 ; l'ancien décalage qui éclaircissait la peau est gardé en facteur fixe) */
  function feutre(m, noise, gU, skU) {   /* grain de feutre fin : bruit mélangé selon trois axes dans l'espace du modèle (suit le squelette) */
    m.roughness = 0.72; if (m.sheen !== undefined) { m.sheen = 0.35; m.sheenColor.set(0xe89a6a); }   /* 11 déc : lumière de côté -> le reflet velours blanc (0.6) grisait tout le côté ombre : velours orangé plus léger ; reflet spéculaire très bas : peau mate, pas plastique */
    if (m.specularIntensity !== undefined) m.specularIntensity = 0.1;
    if (/^paupiere/.test(m.name)) m.customProgramCacheKey = function () { return 'feutre-' + m.name; };   /* sinon partage le programme des bras (sans TEINTE) */
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uGrain = { value: noise }; sh.uniforms.uGA = gU; sh.uniforms.uGF = GRAIN_F; sh.uniforms.uAss = OMBRE_A; FACE.value = FACE.value || new T.THREE.Matrix4(); sh.uniforms.uFace = FACE; sh.uniforms.uJam = { value: m.userData.jam ? 1 : 0 };
      if (skU) {   /* peau propre : fond COLOR_0 vers _skin (sans creux d'orbite ni ombre de bouche) selon les clés yeux fermés / bouche ouverte */
        sh.uniforms.uWE = skU.we; sh.uniforms.uWM = skU.wm; sh.uniforms.uWS = skU.ws; sh.uniforms.uWB = skU.wb; sh.uniforms.uDos = DOS; sh.uniforms.uDosC = DOS_C;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _skin;attribute vec2 _fant;uniform float uWE;uniform float uWM;uniform float uWS;uniform float uWB;uniform float uDos;uniform vec3 uDosC;')
          .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR\nvColor.rgb = mix(vColor.rgb, _skin.rgb, max(max(_skin.a < 0.5 ? 0.0 : (_skin.a < 1.5 ? uWE : uWM), _fant.x * uWS), _fant.y * uWB));\n#endif' + TEINTE + '\n#ifdef USE_COLOR\n{vec2 dP=vec2(position.x-0.0055,position.z);dP/=max(length(dP),0.001);vColor.rgb=mix(vColor.rgb,uDosC,uDos*(1.0-smoothstep(0.28,mix(0.5,0.62,smoothstep(-0.03,0.05,position.y)),dP.y))*(1.0-smoothstep(0.295,0.31,position.y)));}\n#endif');
      }
      else if (/^paupiere/.test(m.name)) { sh.uniforms.uDos = DOS; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uDos;').replace('#include <color_vertex>', '#include <color_vertex>' + TEINTE); }
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;vON = normal;');
      if (m.name === 'paupiere_joie') sh.vertexShader = sh.vertexShader.replace('#include <morphtarget_vertex>', '#include <morphtarget_vertex>\nvOP = transformed;vON = objectNormal;');   /* paupière de joie : tassée au repos, dépliée par les formes → le grain pris au repos s'étirait en rayures ; il suit ici la forme */
      if (skU && skU.pts) { sh.uniforms.uPt0 = skU.pts[0]; sh.uniforms.uPt1 = skU.pts[1]; sh.uniforms.uPt2 = skU.pts[2]; sh.uniforms.uPt3 = skU.pts[3]; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uPt0;uniform vec4 uPt1;uniform vec4 uPt2;uniform vec4 uPt3;'); }
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;varying vec3 vON;uniform sampler2D uGrain;uniform float uGA;uniform vec2 uGF;uniform float uAss;uniform float uJam;uniform mat4 uFace;float plP=0.0;' +
          'float elD(vec2 p,vec2 c,vec2 r){vec2 q=p-c;float a=length(q/r);return a*(a-1.0)/max(length(q/(r*r)),1e-4);}float smD(float a,float b,float k){float h=max(k-abs(a-b),0.0)/k;return min(a,b)-h*h*k*0.25;}' +
          'float plD(vec2 p){vec2 t=vec2(p.x-0.0305,p.y-clamp(p.y,0.050,0.1275));return smD(smD(elD(p,vec2(-0.0110,0.085),vec2(0.0405,0.0595)),length(t)-0.0198,0.019),elD(p,vec2(-0.001,0.054),vec2(0.0505,0.071)),0.020);}')
        .replace('#include <color_fragment>', '#include <color_fragment>\n{vec3 w=pow(abs(normalize(vON)),vec3(4.0));w/=w.x+w.y+w.z;vec3 q=vOP*8.0;float g=texture2D(uGrain,q.yz).r*w.x+texture2D(uGrain,q.xz).r*w.y+texture2D(uGrain,q.xy).r*w.z-0.5;vec3 q2=vOP*17.0;float g2=texture2D(uGrain,q2.yz+0.37).r*w.x+texture2D(uGrain,q2.xz+0.61).r*w.y+texture2D(uGrain,q2.xy+0.13).r*w.z-0.5;diffuseColor.rgb*=mix(vec3(1.0),vec3(1.162,1.198,1.234),uGA)*(1.0+(g*uGF.x+g2*uGF.y)*uGA);}' + (skU && skU.pts ?
          '\n{float a=0.0;a=max(a,1.0-smoothstep(uPt0.w*0.8,uPt0.w,distance(vOP,uPt0.xyz)));a=max(a,1.0-smoothstep(uPt1.w*0.8,uPt1.w,distance(vOP,uPt1.xyz)));a=max(a,1.0-smoothstep(uPt2.w*0.8,uPt2.w,distance(vOP,uPt2.xyz)));a=max(a,1.0-smoothstep(uPt3.w*0.8,uPt3.w,distance(vOP,uPt3.xyz)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.0,0.93,0.90),a);}' : ''))
        /* 22 déc : assise pieds nus, plante du pied éclairée par les vraies lumières à peine bombée (normale), plus sombre que la peau, avec un bord lisible : aplat de couleur = trop plat, trop ronde et sans bord = moignon */
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(uAss*uJam>0.0){float hp=vOP.y+0.47094;vec2 pg=vec2((vOP.x-(vOP.x>0.0055?0.0855:-0.0745))/0.0605,(vOP.z-0.066)/0.0945);' +
          'float di=-plD(vec2((vOP.x>0.0055?-1.0:1.0)*pg.x*0.0605,vOP.z));' +   /* contour de la plante = celui du pied : grand rond + gros orteil, fondus (encoche douce) */
          'float dp=smoothstep(-0.004,0.004,di)*(1.0-smoothstep(0.05,0.062,hp));plP=uAss*dp;' +
          'normal=normalize(mix(normal,normalize(vec3(pg*0.40,1.0)),plP));}')
        .replace('#include <opaque_fragment>', '{float rim=pow(1.0-clamp(dot(normalize(vViewPosition),normal),0.0,1.0),2.6);float oc=0.0;vec3 pw0=cameraPosition-(vec4(vViewPosition,0.0)*viewMatrix).xyz;' +
          'if(uAss>0.0){vec3 pw=(uFace*vec4(pw0,1.0)).xyz,nf=mat3(uFace)*(vec4(normal,0.0)*viewMatrix).xyz;float ax=abs(pw.x-0.0055),co=1.0-smoothstep(0.15,0.19,ax);' +   /* faces intérieures des cuisses, puis dessous du ventre : la même ombre des deux côtés, sans liseré clair */
          'float cu=smoothstep(0.05,0.8,-nf.x*sign(pw.x-0.0055))*uJam;float ve=smoothstep(-0.24,-0.36,pw.y)*(0.35+0.4*smoothstep(0.02,0.09,ax))*(1.0-uJam);oc=uAss*co*max(cu,ve);}' +
          'outgoingLight+=vec3(1.0,0.74,0.52)*rim*0.30*uGA*(1.0-min(1.0,oc*2.0));outgoingLight*=mix(vec3(1.0),vec3(0.62,0.50,0.44),oc)*mix(vec3(1.0),vec3(0.60,0.48,0.42),plP);' +
          '}\n#include <opaque_fragment>');
    };
    m.needsUpdate = true;
  }

  /* ---------- animations : clips NLA ---------- */
  /* « repos » pilote tous les os/formes ; pendant un clip, on joue « repos » privé des pistes que ce clip pilote (sinon moyenne des deux) */
  function baseMaj() {
    var noms = S.actifs.concat(S.sortants.map(function (o) { return o._nom; })).filter(function (n, i, l) { return l.indexOf(n) === i; });   /* expression qui s'efface en fondu : ses pistes restent hors du repos jusqu'à la fin */
    var key = noms.sort().join('+'), THREE = T.THREE;
    if (key === S.baseKey) return; S.baseKey = key;
    if (!S.libre) priseRepos(); if ((S.aT || S.dG) && !S.libre) assiseRepos();   /* voir jouer() ; S.libre : dans la boucle, os déjà rendus au mixer */
    if (S.base) S.base.stop();
    var rep = T.clips.repos; if (!rep) return;
    var pris = {}; noms.forEach(function (n) { T.clips[n].tracks.forEach(function (tr) { pris[tr.name] = 1; }); });
    var ck = '_base_' + key;
    if (!T.clips[ck]) T.clips[ck] = new THREE.AnimationClip(ck, rep.duration, rep.tracks.filter(function (tr) { return !pris[tr.name]; }));
    S.base = T.mixer.clipAction(T.clips[ck]); S.base.setLoop(THREE.LoopRepeat, Infinity); S.base.play(); S.neuf = true;
  }
  function jouer(nom, manuel) {
    if (!T || !T.clips[nom]) return;
    if (S.acts[nom]) return;
    if (S.assis && /^(course|accroupi|bras_haut)$/.test(nom)) return;   /* assise : pas de course ni de saut ; le salut (main gauche) et le câlin (deux bras) restent */
    var anc = [];
    if (/^expr_/.test(nom)) S.actifs.filter(function (n) { return n !== nom && /^expr_/.test(n); }).forEach(function (n) {   /* une expression remplace la précédente : sinon les deux s'additionnaient (colère + joie = bouche triste ET bouche qui rit) */
      var o = S.acts[n]; delete S.acts[n]; S.actifs = S.actifs.filter(function (x) { return x !== n; }); if (o._aide) { o._aide.stop(); o._aide = null; } anc.push(o);
    });
    if (!S.libre) priseRepos();   /* 25 déc : pareil pour les bras corrigés après le mixer (tétine, doudou, coude) : sinon, à la fin de chaque regard ou mimique, l'épaule sautait de 5 cm une image (« le bras tremble ») */
    if ((S.aT || S.dG) && !S.libre) assiseRepos();   /* le mixer retient la pose des os au départ d'une action et la rend à sa fin : sans ça, une expression lancée assise remettait les jambes assises pendant une image, une fois debout */
    var THREE = T.THREE, a = T.mixer.clipAction(T.clips[nom]); a._nom = nom;
    a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = false; a.timeScale = /^regard/.test(nom) ? 1.6 : 1;
    if (anc.length) {   /* fondu direct en 0,25 s de l'ancienne vers la nouvelle, lancée à son plateau : avant, l'ancienne repartait vers le repos (bouche neutre ~10 images) puis la nouvelle rejouait son début */
      a.time = plateau(T.clips[nom]); a.fadeIn(0.25);
      /* bouche d'un coup : deux bouches mélangées = arc de l'ancienne + intérieur rond de la nouvelle (double bouche). L'ancienne est coupée net,
         seul son reste (sourcils, yeux) s'efface ; la bouche de la nouvelle est jouée à fond dès le départ par une action d'appoint */
      anc.forEach(function (o) {
        var t0 = o.time; o.stop();
        var pc = partie(T.clips[o._nom], false); if (!pc.tracks.length) return;
        var s = T.mixer.clipAction(pc); s._nom = o._nom; s.reset(); s.setLoop(THREE.LoopOnce, 1); s.clampWhenFinished = false; s.timeScale = o.timeScale; s.time = t0; s.play(); s.fadeOut(0.25);
        if (S.sortants.indexOf(s) < 0) S.sortants.push(s);
      });
      var pb = partie(T.clips[nom], true);
      if (pb.tracks.length) { var h = T.mixer.clipAction(pb); h._nom = nom + '#bouche'; h.reset(); h.setLoop(THREE.LoopOnce, 1); h.clampWhenFinished = false; h.timeScale = a.timeScale; h.time = a.time; h.play(); a._aide = h; }
    }
    a.play();
    S.acts[nom] = a; S.actifs.push(nom); baseMaj();
    if (manuel && panel) { var b = panel.querySelector('[data-clip="' + nom + '"]'); if (b) { b.classList.add('act'); setTimeout(function () { b.classList.remove('act'); }, T.clips[nom].duration * 1000 / a.timeScale); } }
  }
  function plateau(c) {   /* début du plateau d'un clip : dernière clé où chaque piste atteint sa valeur du milieu (0,333 s pour les expressions) */
    if (c._plat !== undefined) return c._plat;
    var mx = 0, mid = c.duration / 2;
    c.tracks.forEach(function (tr) {
      var tt = tr.times, v = tr.values, vs = tr.getValueSize(), im = 0, k, j, eg;
      while (im < tt.length - 1 && tt[im + 1] <= mid) im++;
      for (k = im; k > 0; k--) { eg = true; for (j = 0; j < vs; j++) if (Math.abs(v[(k - 1) * vs + j] - v[im * vs + j]) > 1e-3) { eg = false; break; } if (!eg) break; }
      if (tt[k] > mx) mx = tt[k];
    });
    return (c._plat = Math.min(mx, mid));
  }
  var pBouche = null;
  function partie(c, bouche) {   /* pistes de bouche seules (true) ou tout sauf la bouche (false) : pièces bouche* + formes bouche_* du corps */
    var k = bouche ? '_pB' : '_pR'; if (c[k]) return c[k];
    if (!pBouche) { pBouche = {}; var pa = T.scene.getObjectByName('patate'), d = pa && pa.morphTargetDictionary; if (d) Object.keys(d).forEach(function (nm) { if (/^bouche/.test(nm)) pBouche[d[nm]] = 1; }); }
    var est = function (tr) { var m = /^patate\.morphTargetInfluences\[(\d+)\]$/.exec(tr.name); return /^bouche/.test(tr.name) || (m && pBouche[+m[1]]); };
    return (c[k] = new T.THREE.AnimationClip(c.name + k, c.duration, c.tracks.filter(function (tr) { return bouche ? est(tr) : !est(tr); })));
  }
  function fondus() {   /* fin du fondu : l'ancienne expression (poids 0) est arrêtée, ses pistes rendues au repos ; la bouche d'appoint s'arrête quand la nouvelle est à fond */
    for (var ai = 0; ai < S.actifs.length; ai++) { var x = S.acts[S.actifs[ai]]; if (x && x._aide && x.getEffectiveWeight() >= 0.999) { x._aide.stop(); x._aide = null; } }
    if (!S.sortants.length) return;
    var reste = S.sortants.filter(function (o) {
      if (o.enabled && o.isRunning()) return true;
      o.stop(); return false;
    });
    if (reste.length !== S.sortants.length) { S.sortants = reste; baseMaj(); }
  }
  /* Repas (cuisine) : la bouche s'ouvre et se ferme quatre fois pendant que le plat arrive. Comme boucheEcoute : on pilote le TEMPS du clip
     de la bouche (suite de formes), jamais un fondu de poids. */
  function manger() {
    var src = T && T.clips.ecoute_bouche; if (!S || S.dead || !src) return;
    var c = T.clips.mange_bouche || (T.clips.mange_bouche = new T.THREE.AnimationClip('mange_bouche', src.duration, src.tracks));   /* copie : boucheEcoute arrête la sienne à chaque image hors écoute */
    var a = T.mixer.clipAction(c); a.reset(); a.setEffectiveWeight(999); a.play(); a.paused = true; a.time = 0;
    S.mange = { a: a, t: -(S.tet ? S.tet.t * TETP.descend : 0), P: plateau(c) };   /* tétine à la bouche : elle redescend d'abord */
  }
  function mangeMaj(dt) {
    var m = S.mange; if (!m) return;
    m.t += dt; var u = (m.t - 0.35) / 0.3;   /* bouchées de 0,3 s, fermée au moment où la patate s'écrase (css .mache) */
    if (u >= 4) { m.a.stop(); S.mange = null; return; }
    m.a.time = u > 0 ? m.P * 0.75 * Math.sin(Math.PI * (u % 1)) : 0;
  }
  /* ---------- humeur (décidée par js/app-mascotte.js : jauge de cœurs, fête) ----------
     repos = routine ; triste (< 15 %) = tristesse tenue, tout ralenti ; content (fête, rappel) = joie tenue.
     Expression tenue : jouée jusqu'à son plateau puis mise en pause ; relâchée, elle finit et revient au repos. */
  var TENUE = { triste: 'expr_tristesse', content: 'expr_joie' };
  function humeur(m) {
    if (!S || S.dead || !T) return;
    S.musE = m === 'ecoute' || (m === 'content' && musiqueOn());   /* musique : mains sur le casque (gardées pendant la fête, qui passe avant la musique dans js/app-mascotte.js) */
    if (!TENUE[m]) m = 'repos';   /* « ecoute » : routine normale pour le reste du corps */
    if (m === S.hum) return; S.hum = m;
    T.mixer.timeScale = m === 'triste' ? 0.6 : 1;
    S.tenir = TENUE[m] || null;
    Object.keys(S.acts).forEach(function (n) { var a = S.acts[n]; if (a.paused && n !== S.tenir) a.paused = false; });
  }
  function tenir() {
    var ve = accObj.bon && accObj.bon.visible && T.clips.expr_ecoute_bon ? 'expr_ecoute_bon' : ECOUTE.visage, n = enEcoute() && T.clips[ve] ? ve : (S.faim || S.fB > 0) && T.clips.expr_tristesse ? 'expr_tristesse' : S.tenir;   /* écoute : visage de plaisir tenu (passe avant l'humeur) */
    if (S.tenu !== n) { S.tenu = n; Object.keys(S.acts).forEach(function (k) { var x = S.acts[k]; if (x.paused && k !== n) x.paused = false; }); }   /* l'ancien visage tenu est relâché */
    if (!n || !T.clips[n]) return;
    var a = S.acts[n];
    if (!a) {   /* une autre expression (lancée à la main depuis le panneau) joue d'abord en entier ; joie : pas pendant un clignement (paupières empilées) */
      if (S.actifs.some(function (x) { return /^expr_/.test(x); }) || (/^expr_(joie|ecoute)/.test(n) && S.acts.clignement)) return;
      jouer(n); return;
    }
    var p = plateau(T.clips[n]);
    if (!a.paused && a.time >= p && a.time <= T.clips[n].duration - 0.35) a.paused = true;
  }
  /* Saut de joie (fait dans l'appli, sans Blender) : élan écrasé, saut étiré, retombée écrasée, rebond. Clés [temps s, étirement vertical] ; hauteur 20 % de la patate, en l'air 0,10 → 0,45 s */
  var SAUT_K = [[0, 1], [0.07, 0.84], [0.13, 1.16], [0.26, 0.98], [0.40, 1.06], [0.46, 0.82], [0.54, 1.06], [0.62, 0.98], [0.68, 1]], SAUT_FIN = 0.68;
  function sautPose(t) {
    var k = SAUT_K, i = 1; while (i < k.length - 1 && t > k[i][0]) i++;
    var a = k[i - 1], b = k[i], u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))); u = u * u * (3 - 2 * u);
    var v = (t - 0.10) / 0.35;   /* en l'air de 0,10 à 0,45 s */
    return { sy: a[1] + (b[1] - a[1]) * u, y: v > 0 && v < 1 ? 0.20 * 4 * v * (1 - v) : 0 };
  }
  var joieT = 0;
  function visageJoie() {   /* visage de joie, pas pendant un clignement (paupières empilées) */
    if (joieT || S.acts.expr_joie) return;
    if (S.acts.clignement) { joieT = setTimeout(function () { joieT = 0; if (S && !S.dead) visageJoie(); }, 120); return; }
    jouer('expr_joie');
  }
  function joie() {   /* tapotage du cœur : saut (repos ou content ; un saut à la fois) + visage de joie (repos ; en fête il est déjà tenu). Rien pendant la fête (bras levés) */
    if (!S || S.dead || !T || (S.hum !== 'repos' && S.hum !== 'content') || S.acts.bras_haut) return;
    if (S.saut === -1 && !S.assis && !(S.mb && S.mb.k === 6)) S.saut = 0;   /* pas de saut pendant qu'elle applaudit ; assise : le visage seulement */
    if (S.hum === 'repos') visageJoie();
  }
  /* L'autre va mal (js/app-humeur.js), après le visage triste : sourire tenu et câlin d'origine du modèle une fois (clip « calin » : paumes vers nous, bras tendus vers l'avant ; PAS le geste 3 de MAINS, mains de dos = « ailes d'oiseau », refusé). Fondu direct triste -> sourire :
     les bras ne s'ouvrent jamais sur un visage triste ; ils attendent la fin d'un geste en cours (sinon saut de pose). Faim, musique, repas et fête passent avant ; tétine en bouche : elle redescend d'abord. */
  var CONSOLE = { duree: 4000, essais: 20 };
  function consoler(e) {   /* e : essais pendant que la tétine redescend */
    if (!S || S.dead || !T || !T.clips.expr_sourire || S.hum !== 'repos' || S.faim || S.fB > 0 || S.mange || enEcoute() || S.acts.bras_haut) return;
    if (S.tet && S.tet.t > 0) { S.tet.g = 0; if ((e || 0) < CONSOLE.essais) setTimeout(function () { consoler((e || 0) + 1); }, 150); return; }
    var s = S, n = 0;
    S.tenir = 'expr_sourire'; jouer('expr_sourire'); if (S.tet) S.tet.n = Math.max(S.tet.n, CONSOLE.duree / 1000);
    (function bras() {
      if (S !== s || s.dead || s.tenir !== 'expr_sourire' || (window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches)) return;
      if (!s.mb || s.mb.k || (s.jb && s.jb.k) || s.aG || s.acts.salut || !gestePret()) { if (++n < CONSOLE.essais) setTimeout(bras, 150); return; }
      jouer('calin'); s.mb.g = Math.max(s.mb.g, MAINS.grandPrem);   /* pas d'ailes d'oiseau juste après un câlin */
      setTimeout(function () { if (S !== s || s.dead || !s.acts.calin || !s.mb || s.mb.k || bouge()) return; s.mb.k = 8; s.mb.t = 0; s.mb.d = !s.assis; s.mb.c = s.dou && s.dou.on ? 1 : s.tet && s.tet.on ? 0 : 2; }, 1300);   /* elle ouvre les bras, puis serre */
    })();
    setTimeout(function () { if (s.tenir === 'expr_sourire') s.tenir = TENUE[s.hum] || null; }, CONSOLE.duree);   /* bébé réclame encore son doudou : redevient triste */
  }
  var SAUTS = 4, SAUT_PAUSE = 0.12, BRAS_T = 1.02;   /* fête : 4 sauts (3,1 s ; la fête dure 5 s), 0,12 s au sol entre deux ; pose des bras prise dans le salut à 1,02 s */
  function fete() {   /* jauge au maximum (fête de js/app-mascotte.js) : 4 sauts de joie enchaînés, les deux bras levés ; le visage de joie est tenu par l'humeur « content » */
    if (!S || S.dead || !T || S.hum === 'triste' || enEcoute() || S.eT) return;   /* pas de bras levés pendant l'écoute */
    bravoFin(); BRAVO.veut = Date.now() + BRAVO.attente;   /* la fête d'abord, puis elle applaudit dès que ses bras sont redescendus */
    if (S.assis) { visageJoie(); return; }
    var a = S.acts.salut; if (a) { a.stop(); delete S.acts.salut; S.actifs = S.actifs.filter(function (x) { return x !== 'salut'; }); }   /* le salut bouge les mêmes bras */
    if (S.acts.bras_haut) return;
    jouer('bras_haut'); S.sautN = SAUTS - 1; S.saut = 0;
  }
  function libre(n) { return !S.acts[n]; }
  function every(a, b, fn) { (function go() { if (!S || S.dead) return; var t = setTimeout(function () { if (S && S.routine && !document.hidden && S.visible) fn(); go(); }, rnd(a, b)); S.timers.push(t); })(); }
  var planned = false;
  function planning() {
    if (planned && S.planned === S) return; S.planned = S; planned = true;
    var dur = function () { return S.actifs.some(function (n) { return /^expr_(joie|colere|malicieux|mefiant)$/.test(n); }) || enEcoute(); };   /* écoute : yeux de joie tenus, pas de clignement */
    every(2500, 6000, function () { if (!dur() && !S.yA && libre('clignement')) jouer('clignement'); });
    /* « Sacs mélangés » : chaque tour joue tout le sac une fois, ordre au hasard, jamais deux fois la même de suite (le tirage au sort laissait la joie absente plusieurs minutes).
       Rythme demandé : chaque animation ~2 fois par minute. Expressions (6) toutes les 6–7,4 s ; regards (8) toutes les 4,3–5,7 s ; salut toutes les 34–46 s → chacune ~1,5 fois par minute (tour ~40 s ; 2 fois par minute était trop agité). */
    function sacDe(liste) { var s = [], der = ''; return function (prendre) { if (!s.length) { s = liste.slice(); for (var i = s.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = s[i]; s[i] = s[j]; s[j] = t; } if (s[0] === der) s.push(s.shift()); } return prendre ? (der = s.shift()) : s[0]; }; }   /* sac(false) = la prochaine, sac(true) = la prend */
    var sacR = sacDe(T.names.filter(function (x) { return /^regard_/.test(x); }));   /* 4 directions + 4 diagonales */
    var sacT = sacDe(T.names.filter(function (x) { return /^regard_/.test(x) && !/haut/.test(x); }));   /* triste : jamais vers le haut */
    every(4300, 5700, function () {
      if (enEcoute() || T.names.some(function (x) { return /^regard_/.test(x) && S.acts[x]; })) return;   /* écoute : pas de regards */
      if (SAL && S.acts.salut) return;   /* salon, coucou : les yeux restent où ils sont */
      if (SAL && S.hum !== 'triste' && Math.random() < 0.7 && regardNous(rnd(2.5, 4.5))) return;   /* salon, corps tourné (canapé, balade) : le plus souvent elle nous regarde */
      if (S.hum === 'triste') { if (Math.random() < 0.5) jouer(sacT(true)); return; }   /* triste : regard deux fois moins souvent */
      jouer(sacR(true));
    });
    var sacE = sacDe(['expr_sourire', 'expr_rire', 'expr_joie', 'expr_malicieux', 'expr_mefiant', 'expr_surprise']);
    function expression() {   /* joie / malicieux / méfiant : pas pendant un clignement (paupières empilées) → réessai 0,4 s plus tard */
      if (!S || S.dead || !S.routine || document.hidden || !S.visible || enEcoute() || (S.tet && S.tet.t > 0) || S.actifs.some(function (n) { return /^expr_/.test(n); })) return;   /* tétine à la bouche : pas d'expression (la bouche est dessous) */
      if (/^expr_(joie|malicieux|mefiant)$/.test(sacE(false)) && S.acts.clignement) { S.timers.push(setTimeout(expression, 400)); return; }
      jouer(sacE(true));
    }
    every(6000, 7400, expression);
    function coucou() {   /* assise : attend la fin d'un geste qui prend sa main (il le coupait), puis MAINS.avant s ; jambes et autre main restent libres (demande utilisateur) */
      if (!S || S.dead) return;
      if (SAL && !SAL.jeux && (bouge() || Math.abs(SAL.cap) > 1.3)) { S.timers.push(setTimeout(coucou, 1500)); return; }   /* salon : elle marche ou nous tourne le dos, le coucou attend */
      S.att = !!(S.acts.calin || S.mb && (mainCoucou(S.mb) || S.mb.r < MAINS.avant)); if (S.att) { S.timers.push(setTimeout(coucou, 400)); return; }
      if (libre('salut') && libre('bras_haut') && !enEcoute() && !S.eT) { if (SAL && (!S.tet || !S.tet.t)) { regardNous(4, true); if (!S.actifs.some(function (n) { return /^expr_/.test(n); }) && S.hum === 'repos') jouer('expr_sourire'); } saluer(); }   /* salon : elle nous regarde et sourit en faisant coucou */
    }
    every(34000, 46000, coucou);   /* salut : aussi pendant une expression (il ne bouge que le corps) ; triste : ralenti avec le reste */
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!build()) { pretH = true; return; }
    activer();   /* la 3D est la seule patate de l'Accueil (les photos n'y sont plus) */
  });
})();
