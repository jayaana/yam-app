// ⚡ YAM Service Worker v1.1
// Cache les assets statiques pour un chargement rapide
// Ne met PAS en cache les requêtes Supabase (données toujours fraîches)

var CACHE_NAME = 'yam-v817';

// Patate 3D (assets/patate3d/), photos du menu Tenue (assets/tenue/) et bibliotheque 3D (js/vendor/) : cache durable, telechargees UNE fois. Fichier modifie = nouveau nom.
// A l'activation, les anciens modeles (absents de PATATE) et l'ancienne patate en images en sont retires.
var IMG_CACHE = 'yam-mascotte-img-1';

var PATATE = ['patate-v8','toque-v1-l1','veste-chef-v1-l1','sabot-v1-l1','tshirt-rentre-v1-l1','short-bouffant-v1-l1','short-bouffant-nu-v1-l1','casquette-ourson-v1-l1','casquette-ourson-envers-v1-l1','cas-chat-envers-v1-l1','cas-chat-v1-l1','cas-chien-envers-v1-l1','cas-chien-v1-l1','cas-koala-envers-v1-l1','cas-koala-v1-l1','cas-elephant-envers-v1-l1','cas-elephant-v1-l1','cas-grenouille-envers-v1-l1','cas-grenouille-v1-l1','cas-manchot-envers-v1-l1','cas-manchot-v1-l1','cas-ourson-j-envers-v1-l1','cas-ourson-j-v1-l1','cas-ourson-o-envers-v1-l1','cas-ourson-o-v1-l1','cas-panda-envers-v1-l1','cas-panda-v1-l1','cas-perroquet-envers-v1-l1','cas-perroquet-v1-l1','cas-renard-envers-v1-l1','cas-renard-v1-l1','cas-souris-envers-v1-l1','cas-souris-v1-l1','gants','chaussures-l1','casque-l2','bonnet-pompon-v1','bavoir-l2','tetine-l1','noel-v1-l1','gants-noel-v1','bonnet-noel-v1-l1','chaussures-noel-v1-l1','ourson-v1-l2','elephant-v1-l2','elephant-rose-v1-l2','polo-v1-l1','jean-v1-l1','jean-nu-v1-l1', 'jean-ts-v1-l1', 'tshirt-v1-l1','basket-v1-l1','bonnet-ourson-v1-l1'];   // modeles utilises par js/app-patate3d.js (GLB, ACC)

// Assets à mettre en cache au premier chargement
var STATIC_ASSETS = [
  '/yam-app/',
  '/yam-app/index.html',
  '/yam-app/css/main.css',
  '/yam-app/css/design-system.css',
  '/yam-app/css/theme-tokens.css',
  '/yam-app/css/game-ui.css',
  '/yam-app/css/da-accueil.css',
  '/yam-app/css/mascotte.css',
  '/yam-app/css/maison-labo.css',
  '/yam-app/css/boutique.css',
  '/yam-app/css/quetes.css',
  '/yam-app/css/cuisine.css',
  '/yam-app/css/cuisine-piece.css',
  '/yam-app/css/da-jeux.css',
  '/yam-app/css/ocho.css',
  '/yam-app/css/skyjo.css',
  '/yam-app/css/duel.css',
  '/yam-app/css/reactions.css',
  '/yam-app/js/app-reactions.js',
  '/yam-app/js/app-chaine-regles.js',
  '/yam-app/js/app-chaine.js',
  '/yam-app/js/app-jeux-presence.js',
  '/yam-app/assets/reactions/rire.webp',
  '/yam-app/assets/reactions/rire-gag.webp',
  '/yam-app/assets/reactions/moque.webp',
  '/yam-app/assets/reactions/moque-gag.webp',
  '/yam-app/assets/reactions/cool.webp',
  '/yam-app/assets/reactions/cool-gag.webp',
  '/yam-app/assets/reactions/bisou.webp',
  '/yam-app/assets/reactions/bisou-gag.webp',
  '/yam-app/assets/reactions/dort.webp',
  '/yam-app/assets/reactions/dort-gag.webp',
  '/yam-app/assets/reactions/pleure.webp',
  '/yam-app/assets/reactions/pleure-gag.webp',
  '/yam-app/assets/reactions/rage.webp',
  '/yam-app/assets/reactions/rage-gag.webp',
  '/yam-app/assets/reactions/choc.webp',
  '/yam-app/assets/reactions/choc-gag.webp',
  '/yam-app/css/da-musique.css',
  '/yam-app/css/da-messages.css',
  '/yam-app/css/da-parametres.css',
  '/yam-app/assets/images/doudou-dou.webp',
  '/yam-app/assets/images/doudou-del-bleu.webp',
  '/yam-app/assets/images/doudou-del-rose.webp',
  '/yam-app/assets/images/game-ui/maison.png',
  '/yam-app/assets/images/game-ui/journal.png',
  '/yam-app/assets/images/game-ui/surprises.png',
  '/yam-app/assets/images/game-ui/events.png',
  '/yam-app/assets/images/game-ui/entrer.png',
  '/yam-app/fonts/LilitaOne-Regular.ttf',
  '/yam-app/fonts/Fredoka.ttf',
  '/yam-app/js/app-ios-touch.js',
  '/yam-app/js/app-core.js',
  'js/app-settings-icons.js',
  '/yam-app/js/app-account.js',
  '/yam-app/js/app-nous.js',
  '/yam-app/js/app-music.js',
  '/yam-app/js/app-games.js',
  '/yam-app/js/app-memory.js',
  '/yam-app/js/app-multiplayer.js',
  '/yam-app/js/app-books.js',
  '/yam-app/js/app-cowatch.js',
  '/yam-app/js/app-skyjo-regles.js',
  '/yam-app/js/app-skyjo.js',
  '/yam-app/js/app-duel-regles.js',
  '/yam-app/js/app-duel.js',
  '/yam-app/assets/duel/accueil.webp',
  '/yam-app/assets/duel/logo.webp',
  '/yam-app/assets/duel/dos.webp',
  '/yam-app/assets/duel/fond.webp',
  '/yam-app/assets/duel/k0.webp',
  '/yam-app/assets/duel/k1.webp',
  '/yam-app/assets/duel/k2.webp',
  '/yam-app/assets/duel/k3.webp',
  '/yam-app/assets/duel/k4.webp',
  '/yam-app/assets/duel/k5.webp',
  '/yam-app/assets/duel/k6.webp',
  '/yam-app/assets/duel/k7.webp',
  '/yam-app/assets/duel/k8.webp',
  '/yam-app/assets/duel/k9.webp',
  '/yam-app/assets/duel/k10.webp',
  '/yam-app/assets/duel/k11.webp',
  '/yam-app/assets/duel/k12.webp',
  '/yam-app/assets/duel/k13.webp',
  '/yam-app/assets/duel/k14.webp',
  '/yam-app/assets/duel/p0.webp',
  '/yam-app/assets/duel/p1.webp',
  '/yam-app/assets/duel/p2.webp',
  '/yam-app/assets/duel/p3.webp',
  '/yam-app/assets/duel/p4.webp',
  '/yam-app/assets/duel/p5.webp',
  '/yam-app/assets/duel/p6.webp',
  '/yam-app/assets/duel/p7.webp',
  '/yam-app/assets/duel/p8.webp',
  '/yam-app/assets/duel/p9.webp',
  '/yam-app/assets/duel/p10.webp',
  '/yam-app/assets/duel/p11.webp',
  '/yam-app/assets/skyjo/accueil.webp',
  '/yam-app/assets/skyjo/logo.webp',
  '/yam-app/assets/skyjo/dos.webp',
  '/yam-app/assets/skyjo/g0.webp',
  '/yam-app/assets/skyjo/g1.webp',
  '/yam-app/assets/skyjo/g10.webp',
  '/yam-app/assets/skyjo/g11.webp',
  '/yam-app/assets/skyjo/g12.webp',
  '/yam-app/assets/skyjo/g2.webp',
  '/yam-app/assets/skyjo/g3.webp',
  '/yam-app/assets/skyjo/g4.webp',
  '/yam-app/assets/skyjo/g5.webp',
  '/yam-app/assets/skyjo/g6.webp',
  '/yam-app/assets/skyjo/g7.webp',
  '/yam-app/assets/skyjo/g8.webp',
  '/yam-app/assets/skyjo/g9.webp',
  '/yam-app/assets/skyjo/gm1.webp',
  '/yam-app/assets/skyjo/gm2.webp',
  '/yam-app/assets/skyjo/p0.webp',
  '/yam-app/assets/skyjo/p1.webp',
  '/yam-app/assets/skyjo/p10.webp',
  '/yam-app/assets/skyjo/p11.webp',
  '/yam-app/assets/skyjo/p12.webp',
  '/yam-app/assets/skyjo/p2.webp',
  '/yam-app/assets/skyjo/p3.webp',
  '/yam-app/assets/skyjo/p4.webp',
  '/yam-app/assets/skyjo/p5.webp',
  '/yam-app/assets/skyjo/p6.webp',
  '/yam-app/assets/skyjo/p7.webp',
  '/yam-app/assets/skyjo/p8.webp',
  '/yam-app/assets/skyjo/p9.webp',
  '/yam-app/assets/skyjo/pm1.webp',
  '/yam-app/assets/skyjo/pm2.webp',
  '/yam-app/js/app-ocho-regles.js',
  '/yam-app/js/app-ocho.js',
  '/yam-app/assets/ocho/club-10.webp',
  '/yam-app/assets/ocho/club-2.webp',
  '/yam-app/assets/ocho/club-3.webp',
  '/yam-app/assets/ocho/club-4.webp',
  '/yam-app/assets/ocho/club-5.webp',
  '/yam-app/assets/ocho/club-6.webp',
  '/yam-app/assets/ocho/club-7.webp',
  '/yam-app/assets/ocho/club-8.webp',
  '/yam-app/assets/ocho/club-9.webp',
  '/yam-app/assets/ocho/club-A.webp',
  '/yam-app/assets/ocho/club-block.webp',
  '/yam-app/assets/ocho/club-p1.webp',
  '/yam-app/assets/ocho/club-p2.webp',
  '/yam-app/assets/ocho/club-rev.webp',
  '/yam-app/assets/ocho/club-swap.webp',
  '/yam-app/assets/ocho/diamond-10.webp',
  '/yam-app/assets/ocho/diamond-2.webp',
  '/yam-app/assets/ocho/diamond-3.webp',
  '/yam-app/assets/ocho/diamond-4.webp',
  '/yam-app/assets/ocho/diamond-5.webp',
  '/yam-app/assets/ocho/diamond-6.webp',
  '/yam-app/assets/ocho/diamond-7.webp',
  '/yam-app/assets/ocho/diamond-8.webp',
  '/yam-app/assets/ocho/diamond-9.webp',
  '/yam-app/assets/ocho/diamond-A.webp',
  '/yam-app/assets/ocho/diamond-block.webp',
  '/yam-app/assets/ocho/diamond-p1.webp',
  '/yam-app/assets/ocho/diamond-p2.webp',
  '/yam-app/assets/ocho/diamond-rev.webp',
  '/yam-app/assets/ocho/diamond-swap.webp',
  '/yam-app/assets/ocho/dos.webp',
  '/yam-app/assets/ocho/heart-10.webp',
  '/yam-app/assets/ocho/heart-2.webp',
  '/yam-app/assets/ocho/heart-3.webp',
  '/yam-app/assets/ocho/heart-4.webp',
  '/yam-app/assets/ocho/heart-5.webp',
  '/yam-app/assets/ocho/heart-6.webp',
  '/yam-app/assets/ocho/heart-7.webp',
  '/yam-app/assets/ocho/heart-8.webp',
  '/yam-app/assets/ocho/heart-9.webp',
  '/yam-app/assets/ocho/heart-A.webp',
  '/yam-app/assets/ocho/heart-block.webp',
  '/yam-app/assets/ocho/heart-p1.webp',
  '/yam-app/assets/ocho/heart-p2.webp',
  '/yam-app/assets/ocho/heart-rev.webp',
  '/yam-app/assets/ocho/heart-swap.webp',
  '/yam-app/assets/ocho/jeton-club.webp',
  '/yam-app/assets/ocho/jeton-diamond.webp',
  '/yam-app/assets/ocho/jeton-heart.webp',
  '/yam-app/assets/ocho/jeton-spade.webp',
  '/yam-app/assets/ocho/patate.webp',
  '/yam-app/assets/ocho/spade-10.webp',
  '/yam-app/assets/ocho/spade-2.webp',
  '/yam-app/assets/ocho/spade-3.webp',
  '/yam-app/assets/ocho/spade-4.webp',
  '/yam-app/assets/ocho/spade-5.webp',
  '/yam-app/assets/ocho/spade-6.webp',
  '/yam-app/assets/ocho/spade-7.webp',
  '/yam-app/assets/ocho/spade-8.webp',
  '/yam-app/assets/ocho/spade-9.webp',
  '/yam-app/assets/ocho/spade-A.webp',
  '/yam-app/assets/ocho/spade-block.webp',
  '/yam-app/assets/ocho/spade-p1.webp',
  '/yam-app/assets/ocho/spade-p2.webp',
  '/yam-app/assets/ocho/spade-rev.webp',
  '/yam-app/assets/ocho/spade-swap.webp',
  '/yam-app/assets/ocho/swap-swap.webp',
  '/yam-app/assets/ocho/pattes.webp',
  '/yam-app/assets/ocho/titre-1.webp',
  '/yam-app/assets/ocho/titre-2.webp',
  '/yam-app/assets/ocho/titre-3.webp',
  '/yam-app/assets/ocho/titre-4.webp',
  '/yam-app/assets/ocho/wild-8.webp',
  '/yam-app/js/app-pranks.js',
  '/yam-app/js/app-messages.js',
  '/yam-app/js/app-events.js',
  '/yam-app/js/app-nav.js',
  '/yam-app/js/app-realtime-init.js',
  '/yam-app/js/app-home.js',
  '/yam-app/js/app-diary.js',
  '/yam-app/js/app-roadmap.js',
  '/yam-app/js/app-nouveautes.js',
  '/yam-app/css/nouveautes.css',
  '/yam-app/assets/roadmap/bebe.webp',
  '/yam-app/assets/roadmap/maison.webp',
  '/yam-app/assets/roadmap/quete.webp',
  '/yam-app/assets/roadmap/jeux.webp',
  '/yam-app/assets/roadmap/boutique.webp',
  '/yam-app/assets/roadmap/surprise.webp',
  '/yam-app/assets/roadmap/repere.webp',
  '/yam-app/assets/roadmap/drapeau.webp',
  '/yam-app/js/app-calin.js',
  '/yam-app/js/app-decor.js',
  '/yam-app/js/app-fps.js',
  '/yam-app/js/app-coeurs.js',
  '/yam-app/js/app-humeur.js',
  '/yam-app/js/app-tenue.js',
  '/yam-app/js/app-mascotte.js',
  '/yam-app/js/app-patate3d.js',
  '/yam-app/js/app-patate3d-tot.js',
  '/yam-app/js/app-ouverture.js',
  '/yam-app/css/ouverture.css',
  '/yam-app/css/connexion.css',
  '/yam-app/assets/images/ouverture-hiver-2.webp',
  '/yam-app/assets/images/ouverture-hiver-nuit-2.webp',
  '/yam-app/assets/facade/facade-jour.webp',
  '/yam-app/assets/facade/facade-nuit.webp',
  '/yam-app/assets/maison-chargement/piece-jour.webp',
  '/yam-app/assets/maison-chargement/piece-nuit.webp',
  '/yam-app/assets/maison-chargement/patate-jour.webp',
  '/yam-app/assets/maison-chargement/patate-doudou.webp',
  '/yam-app/js/app-objets.js',
  '/yam-app/js/app-papiers.js',
  '/yam-app/js/app-articles.js',
  '/yam-app/js/app-bannieres.js',
  '/yam-app/js/app-boutique.js',
  '/yam-app/js/app-quetes.js',
  '/yam-app/js/app-salon.js',
  '/yam-app/assets/salon/anneaux.webp',
  '/yam-app/assets/salon/aquarium.webp',
  '/yam-app/assets/salon/arrosoir.webp',
  '/yam-app/assets/salon/ballon.webp',
  '/yam-app/assets/salon/canape.webp',
  '/yam-app/assets/salon/canape2.webp',
  '/yam-app/assets/salon/canape3.webp',
  '/yam-app/assets/salon/canape4.webp',
  '/yam-app/assets/salon/contour-aquarium.webp',
  '/yam-app/assets/salon/contour-plante.webp',
  '/yam-app/assets/salon/contour-ours.webp',
  '/yam-app/assets/salon/contour-anneaux.webp',
  '/yam-app/assets/salon/contour-ballon.webp',
  '/yam-app/assets/salon/contour-cubes.webp',
  '/yam-app/assets/salon/contour-train.webp',
  '/yam-app/assets/salon/contour-canape.webp',
  '/yam-app/assets/salon/contour-canape2.webp',
  '/yam-app/assets/salon/contour-canape3.webp',
  '/yam-app/assets/salon/contour-canape4.webp',
  '/yam-app/assets/salon/contour-tele.webp',
  '/yam-app/assets/salon/contour-tele2.webp',
  '/yam-app/assets/salon/cubes.webp',
  '/yam-app/assets/salon/ours.webp',
  '/yam-app/assets/salon/plante-0.webp',
  '/yam-app/assets/salon/plante-1.webp',
  '/yam-app/assets/salon/plante-2.webp',
  '/yam-app/assets/salon/plante-3.webp',
  '/yam-app/assets/salon/poisson-clown.webp',
  '/yam-app/assets/salon/poisson-clown-q.webp',
  '/yam-app/assets/salon/poisson-dore.webp',
  '/yam-app/assets/salon/poisson-dore-q.webp',
  '/yam-app/assets/salon/poisson-rose.webp',
  '/yam-app/assets/salon/poisson-rose-q.webp',
  '/yam-app/assets/salon/aura-aquarium.webp',
  '/yam-app/assets/salon/aura-plante.webp',
  '/yam-app/assets/salon/aura-tele.webp',
  '/yam-app/assets/salon/aura-tele2.webp',
  '/yam-app/assets/salon/lumiere.webp',
  '/yam-app/assets/salon/plante-pot.webp',
  '/yam-app/assets/salon/tele.webp',
  '/yam-app/assets/salon/tele2.webp',
  '/yam-app/assets/salon/train.webp',
  '/yam-app/js/app-maison-labo.js',
  '/yam-app/js/app-cuisine.js',
  '/yam-app/js/app-cuisine-piece.js',
  '/yam-app/assets/cuisine-da/aura-four.webp',
  '/yam-app/assets/cuisine-da/lampe-2.webp',
  '/yam-app/assets/cuisine-da/contour-lampe-2.webp',
  '/yam-app/assets/cuisine-da/lampe-3.webp',
  '/yam-app/assets/cuisine-da/contour-lampe-3.webp',
  '/yam-app/assets/cuisine-da/lampe-4.webp',
  '/yam-app/assets/cuisine-da/contour-lampe-4.webp',
  '/yam-app/assets/cuisine-da/lampe-5.webp',
  '/yam-app/assets/cuisine-da/contour-lampe-5.webp',
  '/yam-app/assets/cuisine-da/lampe-6.webp',
  '/yam-app/assets/cuisine-da/contour-lampe-6.webp',
  '/yam-app/assets/cuisine-da/lampe-7.webp',
  '/yam-app/assets/cuisine-da/contour-lampe-7.webp',
  '/yam-app/assets/cuisine-da/bebe-tablette.webp',
  '/yam-app/assets/cuisine-da/bebe.webp',
  '/yam-app/assets/cuisine-da/biscuits.webp',
  '/yam-app/assets/cuisine-da/bocaux.webp',
  '/yam-app/assets/cuisine-da/chaise_d.webp',
  '/yam-app/assets/cuisine-da/chaise_g.webp',
  '/yam-app/assets/cuisine-da/contour-bebe-tablette.webp',
  '/yam-app/assets/cuisine-da/contour-bebe.webp',
  '/yam-app/assets/cuisine-da/contour-biscuits.webp',
  '/yam-app/assets/cuisine-da/contour-bocaux.webp',
  '/yam-app/assets/cuisine-da/contour-chaise_d.webp',
  '/yam-app/assets/cuisine-da/contour-chaise_g.webp',
  '/yam-app/assets/cuisine-da/contour-fenetre.webp',
  '/yam-app/assets/cuisine-da/contour-four.webp',
  '/yam-app/assets/cuisine-da/contour-lampe.webp',
  '/yam-app/assets/cuisine-da/contour-pouf.webp',
  '/yam-app/assets/cuisine-da/contour-table.webp',
  '/yam-app/assets/cuisine-da/contour-tableau.webp',
  '/yam-app/assets/cuisine-da/contour-tapis.webp',
  '/yam-app/assets/cuisine-da/contour-tasses.webp',
  '/yam-app/assets/cuisine-da/contour-vase.webp',
  '/yam-app/assets/cuisine-da/fenetre-nuit.webp',
  '/yam-app/assets/cuisine-da/fenetre.webp',
  '/yam-app/assets/cuisine-da/four.webp',
  '/yam-app/assets/cuisine-da/lampe.webp',
  '/yam-app/assets/cuisine-da/lumiere.webp',
  '/yam-app/assets/cuisine-da/pouf.webp',
  '/yam-app/assets/cuisine-da/table.webp',
  '/yam-app/assets/cuisine-da/tableau.webp',
  '/yam-app/assets/cuisine-da/tapis.webp',
  '/yam-app/assets/cuisine-da/tasses.webp',
  '/yam-app/assets/cuisine-da/vase.webp',
  '/yam-app/assets/cuisine/corbeille.webp',
  '/yam-app/assets/cuisine/etagere-campagne.webp',
  '/yam-app/assets/cuisine/etagere-contemporain.webp',
  '/yam-app/assets/cuisine/fenetre-campagne-jour.webp',
  '/yam-app/assets/cuisine/fenetre-campagne-nuit.webp',
  '/yam-app/assets/cuisine/fenetre-contemporain-jour.webp',
  '/yam-app/assets/cuisine/fenetre-contemporain-nuit.webp',
  '/yam-app/assets/cuisine/horloge-campagne.webp',
  '/yam-app/assets/cuisine/lampe-contemporain.webp',
  '/yam-app/assets/cuisine/miel-campagne.webp',
  '/yam-app/assets/cuisine/plan-campagne.webp',
  '/yam-app/assets/cuisine/plan-contemporain.webp',
  '/yam-app/assets/cuisine/table-campagne.webp',
  '/yam-app/assets/cuisine/table-contemporain.webp',
  '/yam-app/assets/cuisine/tabouret-campagne.webp',
  '/yam-app/assets/cuisine/planche.webp',
  '/yam-app/assets/cuisine/etagere-grande.webp',
  '/yam-app/assets/cuisine/etagere-grande-moderne.webp',
  '/yam-app/assets/cuisine/pot-ustensiles.webp',
  '/yam-app/assets/cuisine/vase-fleurs.webp',
  '/yam-app/assets/cuisine/boite-biscuits.webp',
  '/yam-app/assets/cuisine/bocal-farine.webp',
  '/yam-app/assets/cuisine/pouf-creme.webp',
  '/yam-app/assets/cuisine/fauteuil-rose.webp',
  '/yam-app/assets/cuisine/fauteuil-bois.webp',
  '/yam-app/assets/cuisine/cadeaux.webp',
  '/yam-app/assets/cuisine/sapin.webp',
  '/yam-app/assets/cuisine/pouf-bois.webp',
  '/yam-app/assets/cuisine/affiche.webp',
  '/yam-app/assets/cuisine/aromates.webp',
  '/yam-app/assets/cuisine/porte-casseroles.webp',
  '/yam-app/assets/cuisine/lampe-boules.webp',
  '/yam-app/assets/cuisine/ilot.webp',
  '/yam-app/assets/cuisine/plan-four.webp',
  '/yam-app/assets/cuisine/mixeur.webp',
  '/yam-app/assets/cuisine/robot-aspirateur.webp',
  '/yam-app/assets/cuisine/chaise-haute-3quarts.webp',
  '/yam-app/assets/cuisine/chaise-haute-bois.webp',
  '/yam-app/assets/cuisine/horloge-blanche.webp',
  '/yam-app/assets/cuisine/horloge-chat.webp',
  '/yam-app/assets/cuisine/horloge-soleil.webp',
  '/yam-app/assets/cuisine/horloge-coeur.webp',
  '/yam-app/assets/cuisine/tableau-patate.webp',
  '/yam-app/assets/cuisine/tableau-paysage.webp',
  '/yam-app/assets/cuisine/tableau-coeurs.webp',
  '/yam-app/assets/cuisine/tableau-fleurs.webp',
  '/yam-app/assets/cuisine/tableau-gateau.webp',
  '/yam-app/assets/cuisine/fenetre-moderne-jour.webp',
  '/yam-app/assets/cuisine/fenetre-moderne-nuit.webp',
  '/yam-app/assets/cuisine/plante-suspendue.webp',
  '/yam-app/assets/cuisine/table.webp',
  '/yam-app/assets/cuisine/soupe-douce.webp',
  '/yam-app/assets/cuisine/repas-base.webp',
  '/yam-app/assets/cuisine/lampe.webp',
  '/yam-app/assets/cuisine/etagere.webp',
  '/yam-app/assets/cuisine/horloge.webp',
  '/yam-app/assets/cuisine/plan-travail.webp',
  '/yam-app/assets/cuisine/pot-miel.webp',
  '/yam-app/assets/cuisine/tabouret.webp',
  '/yam-app/assets/cuisine/panier.webp',
  '/yam-app/assets/cuisine/fenetre-jour.webp',
  '/yam-app/assets/cuisine/fenetre-nuit.webp',
  '/yam-app/assets/cuisine/puree.webp',
  '/yam-app/assets/cuisine/tartine.webp',
  '/yam-app/assets/cuisine/riz.webp',
  '/yam-app/assets/cuisine/crepe.webp',
  '/yam-app/assets/cuisine/gratin.webp',
  '/yam-app/assets/cuisine/pomme.webp',
  '/yam-app/assets/cuisine/fraises.webp',
  '/yam-app/assets/cuisine/tarte.webp',
  '/yam-app/assets/cuisine/curry.webp',
  '/yam-app/assets/cuisine/banane.webp',
  '/yam-app/assets/cuisine/pizza.webp',
  '/yam-app/assets/cuisine/pasteque.webp',
  '/yam-app/assets/cuisine/lasagnes.webp',
  '/yam-app/assets/cuisine/gaufres.webp',
  '/yam-app/assets/cuisine/mangue.webp',
  '/yam-app/assets/cuisine/gateau.webp',
  '/yam-app/decor/noel-jour.svg',
  '/yam-app/decor/noel-nuit.svg',
  '/yam-app/js/app-profile-menu.js',
  '/yam-app/js/app-inline.js',
  'js/app-jeux-icons.js',
  'js/app-jeux-dashboard.js',
  '/yam-app/assets/icons/yam2-192.png',
  '/yam-app/assets/icons/yam2-512.png',
  '/yam-app/assets/images/reaction_1.png',
  '/yam-app/assets/images/reaction_2.png',
  '/yam-app/assets/images/reaction_3.png',
  '/yam-app/assets/images/reaction_4.png',
  '/yam-app/assets/images/reaction_5.png',
  '/yam-app/assets/images/reaction_6.png',
  '/yam-app/assets/images/reaction_7.png'
];

// ── Installation : mise en cache des assets statiques ──
self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      // On cache ce qu'on peut, sans bloquer si un asset manque
      var jobs = STATIC_ASSETS.map(function(url) {
        return cache.add(new Request(url, { cache: 'no-cache' })).catch(function(e) {
          console.warn('[SW] Impossible de cacher :', url, e);
        });
      });
      return Promise.allSettled(jobs);
    }).then(function() {
      // Prend le contrôle immédiatement sans attendre le rechargement
      return self.skipWaiting();
    })
  );
});

// ── Activation : supprime les anciens caches ──
self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(key) {
          return key !== CACHE_NAME && key !== IMG_CACHE;
        }).map(function(key) {
          console.log('[SW] Suppression ancien cache :', key);
          return caches.delete(key);
        })
      );
    }).then(function() {   // anciens modeles et ancienne patate en images : retires de l'appareil
      return caches.open(IMG_CACHE).then(function(c) { return c.keys().then(function(ks) {
        return Promise.all(ks.filter(function(k) {
          var m = /\/assets\/patate3d\/(.+)\.glb\.gz/.exec(k.url);
          return k.url.indexOf('/assets/mascotte/') !== -1 || (m && PATATE.indexOf(m[1]) < 0);
        }).map(function(k) { return c.delete(k); }));
      }); }).catch(function() {});
    }).then(function() {
      return self.clients.claim();
    })
  );
});

// ── Fetch : stratégie hybride ──
self.addEventListener('fetch', function(event) {
  var url = event.request.url;

  // ❌ Ne jamais cacher : Supabase (données temps réel)
  if (url.includes('supabase.co')) {
    return; // laisse passer sans interception
  }

  // ❌ Ne jamais cacher : requêtes POST/PATCH/DELETE
  if (event.request.method !== 'GET') {
    return;
  }

  // ❌ Ne jamais cacher : GitHub raw (mascotte externe)
  if (url.includes('raw.githubusercontent.com')) {
    return;
  }

  // ✅ Patate 3D : cache durable, cache d'abord, reseau seulement si absente
  if (url.indexOf('/assets/patate3d/') !== -1 || url.indexOf('/assets/tenue/') !== -1 || url.indexOf('/js/vendor/') !== -1) {
    event.respondWith(
      caches.open(IMG_CACHE).then(function(ic) {
        var key = url.split('?')[0];
        return ic.match(key).then(function(hit) {
          if (hit) return hit;
          return fetch(event.request).then(function(response) {
            if (response && response.status === 200) ic.put(key, response.clone());
            return response;
          });
        });
      })
    );
    return;
  }

  // ✅ Network-First pour index.html — toujours frais après déploiement
  var isDocument = event.request.destination === 'document'
    || url.endsWith('/yam-app/')
    || url.endsWith('/yam-app/index.html');

  if (isDocument) {
    event.respondWith(
      fetch(event.request).then(function(response) {
        if (response && response.status === 200) {
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(event.request, response.clone());
          });
        }
        return response;
      }).catch(function() {
        // Hors ligne : fallback cache
        return caches.match(event.request).then(function(cached) {
          return cached || caches.match('/yam-app/index.html');
        });
      })
    );
    return;
  }

  // ✅ Assets statiques : Cache First (rapide, offline)
  event.respondWith(
    caches.match(event.request).then(function(cached) {
      if (cached) {
        // Images et polices : fixes pour une version donnee (CACHE_NAME change a chaque mise en ligne), aucune verification reseau a chaque affichage
        if (/\.(webp|png|jpe?g|gif|svg|ttf|woff2?)(\?|$)/.test(url)) return cached;
        // Retourne le cache ET met à jour en arrière-plan (stale-while-revalidate)
        fetch(event.request).then(function(network) {
          if (network && network.status === 200) {
            var toCache = network.clone();
            caches.open(CACHE_NAME).then(function(cache) {
              cache.put(event.request, toCache);
            });
          }
        }).catch(function() {});
        return cached;
      }

      // Pas en cache : fetch réseau, puis mise en cache
      return fetch(event.request).then(function(response) {
        if (!response || response.status !== 200 || response.type === 'opaque') {
          return response;
        }
        var toCache = response.clone();
        caches.open(CACHE_NAME).then(function(cache) {
          cache.put(event.request, toCache);
        });
        return response;
      }).catch(function() {
        // Offline et pas en cache : page d'erreur minimale
        if (event.request.destination === 'document') {
          return caches.match('/yam-app/index.html');
        }
      });
    })
  );
});

// ── Push Notifications ────────────────────────────────────────────────────────

self.addEventListener('push', function(event) {
  if (!event.data) return;
  var payload;
  try { payload = event.data.json(); }
  catch(e) { payload = { title: 'YAM 💕', body: event.data.text() || '', tag: 'yam-notif', data: { url: '/yam-app/' } }; }

  event.waitUntil(
    self.registration.showNotification(payload.title || 'YAM 💕', {
      body:    payload.body  || '',
      icon:    '/yam-app/assets/icons/yam2-192.png',
      badge:   '/yam-app/assets/icons/yam2-192.png',
      tag:     payload.tag   || 'yam-notif',
      data:    payload.data  || { url: '/yam-app/' },
      vibrate: [100, 50, 100],
      requireInteraction: false,
    }).then(function() {
      if ('setAppBadge' in self.navigator) {
        return self.registration.getNotifications().then(function(notifs) {
          self.navigator.setAppBadge(notifs.length || 1);
        });
      }
    })
  );
});

// Reset badge et ferme les notifications en attente quand l'utilisateur lit les messages
self.addEventListener('message', function(event) {
  if (event.data && event.data.type === 'YAM_CLEAR_BADGE') {
    if ('clearAppBadge' in self.navigator) self.navigator.clearAppBadge();
  }
  if (event.data && event.data.type === 'YAM_CLOSE_NOTIFICATIONS') {
    self.registration.getNotifications().then(function(notifs) {
      notifs.forEach(function(n) {
        // Fermer uniquement les notifs de messages (pas les autres types)
        if (!n.tag || n.tag === 'yam-message' || n.tag === 'yam-notif') n.close();
      });
    });
    if ('clearAppBadge' in self.navigator) self.navigator.clearAppBadge();
  }
});

self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  // Reset du badge quand l'utilisateur clique sur la notif
  if ('clearAppBadge' in self.navigator) self.navigator.clearAppBadge();
  var targetUrl = (event.notification.data && event.notification.data.url) || '/yam-app/';
  var tab       = event.notification.data && event.notification.data.tab;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(wins) {
      for (var i = 0; i < wins.length; i++) {
        if (wins[i].url.includes('/yam-app/') && 'focus' in wins[i]) {
          wins[i].focus();
          if (tab) wins[i].postMessage({ type: 'YAM_PUSH_OPEN_TAB', tab: tab });
          return;
        }
      }
      // App fermée — ouvrir avec le tab dans l'URL
      if (clients.openWindow) {
        var openUrl = tab ? (targetUrl + (targetUrl.includes('?') ? '&' : '?') + 'open_tab=' + tab) : targetUrl;
        return clients.openWindow(openUrl);
      }
    })
  );
});
