/* ============================================================
   app-quetes.js — les quêtes (bouton de l'Accueil). Portées de maquette-quetes.html (rendu validé par l'utilisateur) ; styles : css/quetes.css, boutons et pastilles de l'Accueil : css/da-accueil.css.
   Tout l'écran vit dans une racine isolée (shadow DOM), comme la boutique.
   Tirage (propre à chaque couple), avancement, gains, cadeaux : décidés par le SERVEUR (fonctions quetes_*, backend-prive/quetes-3-fonctions.sql) à partir des vraies actions.
   « Y aller » ouvre l'endroit, ne valide jamais rien.
   window.yamQuetes : ouvrir(onglet), fermer(), ouverte(), bulle(libre), besoin(nom), charger().
   ============================================================ */
(function () {
'use strict';
var hote=null,racine=null,ouverte=false,S=null,decal=0,on=0,ouv=null,neuf=-1,faire=null,occupe=false,MOI='',TOI='',NOM='';
var $=function(i){return racine.getElementById(i)};
var ic=function(p){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'};
var P='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fac446" stroke="#be821e" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="none" stroke="#be821e" stroke-width="1.600"/></svg>';
var I={hum:'<circle cx="12" cy="12" r="8.500"/><path d="M8.500 14c1 1.500 2.200 2.200 3.500 2.200s2.500-.7 3.500-2.200M9 9.500v.6M15 9.500v.6"/>',mot:'<path d="M3.500 6.500h17v11.500h-17z"/><path d="M4 7l8 6.500L20 7"/>',mus:'<path d="M9 17.500V6l10-2v11.500"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>',des:'<path d="M4.500 19.500l1-4.500L16 4.500l3.500 3.500L9 18.500z"/><path d="M13.500 7l3.500 3.500"/>',pag:'<path d="M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13"/>',jeu:'<rect x="4" y="6" width="9" height="13" rx="2"/><path d="M11.500 4.500l6 1.600a2 2 0 0 1 1.400 2.400l-2 8.200"/>',lun:'<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>',sol:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>',cal:'<rect x="4" y="5.500" width="16" height="14.500" rx="3"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>',cou:'<path d="M7.500 4.500h9V10a4.500 4.500 0 0 1-9 0zM7.500 6H4.500c0 3 1 4.500 3.200 4.800M16.500 6h3c0 3-1 4.500-3.200 4.800M12 14.500V18M8.500 19.500h7"/>',mic:'<rect x="9" y="3.500" width="6" height="10.500" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v2.500"/>',coe:'<path d="M12 20s-7.500-5-7.500-10.500A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 7.500 2.500C19.500 15 12 20 12 20z"/>',pho:'<rect x="3.500" y="6.500" width="17" height="12.500" rx="3"/><circle cx="12" cy="12.800" r="3.300"/><path d="M8.500 6.500l1-2h5l1 2"/>',rep:'<path d="M4 12h16a8 8 0 0 1-16 0zM9 8.500c-1-1 1-2 0-3.500M14 8.500c-1-1 1-2 0-3.500"/>',mai:'<path d="M4 11.500L12 4.500l8 7M6 10v9.500h12V10M10 19.500v-5h4v5"/>',ok:'<path d="M5.500 12.500l4.500 4.500L19 7.500"/>',hor:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',tour:'<path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300M19.500 4v4h-4"/>',ret:'<path d="M15 5l-7 7 7 7"/>',far:'<path d="M4 20l4.500-11 6.500 6.500zM14 4v2.500M20 10h-2.500M17.500 5.500l-2 2M11 6.500h.01M18 13.500h.01"/>',vid:'<path d="M4 5h16v11.500H4zM10 8.300l4.500 2.500-4.500 2.500zM8.500 20h7"/>',qui:'<circle cx="12" cy="12" r="8.500"/><path d="M9.300 9.700a2.800 2.800 0 1 1 4.200 2.400c-1 .6-1.500 1.100-1.500 2.100M12 16.700h.01"/>',lis:'<path d="M5 6.500L6.500 8 9 5.500M12 7h7M5 13l1.500 1.500L9 12M12 13.500h7M5 19.500l1.500 1.500L9 18.500M12 20h7"/>'};
var T='<svg viewBox="0 0 28 22" aria-hidden="true"><path d="M3 3h22a1.500 1.500 0 0 1 1.500 1.500v3.700a2.900 2.900 0 0 0 0 5.600v3.700A1.500 1.500 0 0 1 25 19H3a1.500 1.500 0 0 1-1.500-1.500v-3.700a2.900 2.900 0 0 0 0-5.600V4.500A1.500 1.500 0 0 1 3 3z" fill="#f2587c" stroke="#a01f52" stroke-width="1.600" stroke-linejoin="round"/><path d="M14 15.500c-3-2.200-4.700-4-4.700-6a2.450 2.450 0 0 1 4.700-1 2.450 2.450 0 0 1 4.700 1c0 2-1.700 3.800-4.700 6z" fill="#fff"/></svg>',OBJ='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11h16v9.500H4zM2.800 7h18.400v4H2.800zM12 7v13.500M12 7C10 2 5 2.500 6.500 5.500 7.200 7 12 7 12 7zM12 7c2-5 7-4.500 5.500-1.500C16.800 7 12 7 12 7z"/></svg>';
/* dessins écrits par essai-gemini/recompenses-svg.py */
var DES={cadeau:['<svg viewBox="14 2 72 76" aria-hidden="true"><defs><linearGradient id="qa1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0405a"/><stop offset="1" stop-color="#c2163a"/></linearGradient><linearGradient id="qb1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8c9a"/><stop offset="1" stop-color="#e62e4c"/></linearGradient><linearGradient id="qc1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffe6e2"/></linearGradient><linearGradient id="qg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffdf7e"/></linearGradient></defs><path d="M24 44h52v25a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6z" fill="url(#qa1)" stroke="#6e1226" stroke-width="2.400" stroke-linejoin="round"/><path d="M67 45h7.800v24a4.800 4.800 0 0 1-4.800 4.800h-3z" fill="#8c0c2a" opacity=".4"/><path d="M43.500 44h13v31h-13z" fill="url(#qc1)" stroke="#6e1226" stroke-width="2.400" stroke-linejoin="round"/><path d="M50 31C46 20 38 13 31 15.500c-7 2.500-5 13 3 15 5 1.200 11 .8 16 .5zM50 31c4-11 12-18 19-15.500 7 2.500 5 13-3 15-5 1.200-11 .8-16 .5z" fill="url(#qc1)" stroke="#6e1226" stroke-width="2.400" stroke-linejoin="round"/><path d="M34.500 21c4 .8 8 3.500 11 7M65.500 21c-4 .8-8 3.500-11 7" fill="none" stroke="#e79aa0" stroke-width="2" stroke-linecap="round"/><rect x="20" y="32" width="60" height="14" rx="4.500" fill="url(#qb1)" stroke="#6e1226" stroke-width="2.400" stroke-linejoin="round"/><path d="M43.500 32h13v14h-13z" fill="url(#qc1)" stroke="#6e1226" stroke-width="2.400" stroke-linejoin="round"/><path d="M25.500 36.500h11" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".75"/><rect x="44" y="24.500" width="12" height="10" rx="4.500" fill="url(#qb1)" stroke="#6e1226" stroke-width="2.400" stroke-linejoin="round"/><g class="ecl" fill="#fff" stroke="#f2ae1c" stroke-width="1.500"><path d="M23 16Q23.9 21.1 29 22Q23.9 22.9 23 28Q22.1 22.9 17 22Q22.1 21.1 23 16z"/><path d="M78 55Q78.8 59.2 83 60Q78.8 60.8 78 65Q77.2 60.8 73 60Q77.2 59.2 78 55z"/></g><clipPath id="qr1"><path d="M20 32h60v14h-4v23a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6V46h-4z"/></clipPath><g class="rf" clip-path="url(#qr1)"><path d="M2 18h13L-2 80h-13z" fill="#fff" opacity=".55"/></g></svg>','<svg viewBox="14 2 72 76" aria-hidden="true"><defs><linearGradient id="qa2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0405a"/><stop offset="1" stop-color="#c2163a"/></linearGradient><linearGradient id="qb2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8c9a"/><stop offset="1" stop-color="#e62e4c"/></linearGradient><linearGradient id="qc2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffe6e2"/></linearGradient><linearGradient id="qg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffdf7e"/></linearGradient></defs><path d="M28 46L16 14l17-7 8 5 9-9 9 9 8-5 17 7-12 32z" fill="url(#qg2)" opacity=".8"/><path d="M24 44h52v25a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6z" fill="url(#qa2)" stroke="#6e1226" stroke-width="2.400" stroke-linejoin="round"/><path d="M67 45h7.800v24a4.800 4.800 0 0 1-4.800 4.800h-3z" fill="#8c0c2a" opacity=".4"/><path d="M43.500 44h13v31h-13z" fill="url(#qc2)" stroke="#6e1226" stroke-width="2.400" stroke-linejoin="round"/><ellipse cx="50" cy="45" rx="27" ry="5.500" fill="#fff6cf" stroke="#6e1226" stroke-width="2.400" stroke-linejoin="round"/><g transform="rotate(-16 50 40) translate(5 -6) scale(.9)"><path d="M50 31C46 20 38 13 31 15.500c-7 2.500-5 13 3 15 5 1.200 11 .8 16 .5zM50 31c4-11 12-18 19-15.500 7 2.500 5 13-3 15-5 1.200-11 .8-16 .5z" fill="url(#qc2)" stroke="#6e1226" stroke-width="2.400" stroke-linejoin="round"/><path d="M34.500 21c4 .8 8 3.500 11 7M65.500 21c-4 .8-8 3.500-11 7" fill="none" stroke="#e79aa0" stroke-width="2" stroke-linecap="round"/><rect x="20" y="32" width="60" height="14" rx="4.500" fill="url(#qb2)" stroke="#6e1226" stroke-width="2.400" stroke-linejoin="round"/><path d="M43.500 32h13v14h-13z" fill="url(#qc2)" stroke="#6e1226" stroke-width="2.400" stroke-linejoin="round"/><path d="M25.500 36.500h11" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".75"/><rect x="44" y="24.500" width="12" height="10" rx="4.500" fill="url(#qb2)" stroke="#6e1226" stroke-width="2.400" stroke-linejoin="round"/></g><g class="ecl" fill="#fff" stroke="#f2ae1c" stroke-width="1.500"><path d="M24 24Q24.9 29.1 30 30Q24.9 30.9 24 36Q23.1 30.9 18 30Q23.1 29.1 24 24z"/><path d="M78 26.5Q79.0 32.0 84.5 33Q79.0 34.0 78 39.5Q77.0 34.0 71.5 33Q77.0 32.0 78 26.5z"/></g></svg>'],coffre:['<svg viewBox="14 2 72 76" aria-hidden="true"><defs><linearGradient id="ra3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1cc4e2"/><stop offset="1" stop-color="#0b86b8"/></linearGradient><linearGradient id="rb3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9af6f0"/><stop offset="0.55" stop-color="#25dcea"/><stop offset="1" stop-color="#0fb0d4"/></linearGradient><linearGradient id="rc3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffec94"/><stop offset="1" stop-color="#fbb81f"/></linearGradient><linearGradient id="rg3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffe08a"/></linearGradient></defs><path d="M22 45h56v24a6 6 0 0 1-6 6H28a6 6 0 0 1-6-6z" fill="url(#ra3)" stroke="#0f4a66" stroke-width="2.400" stroke-linejoin="round"/><path d="M69 46h7.800v23a4.800 4.800 0 0 1-4.800 4.800h-3z" fill="#075f8c" opacity=".4"/><path d="M29 45h8v30h-8zM63 45h8v30h-8z" fill="url(#rc3)" stroke="#0f4a66" stroke-width="1.800" stroke-linejoin="round"/><path d="M19.500 45v-9c0-11 8.500-17 18-17h25c9.500 0 18 6 18 17v9z" fill="url(#rb3)" stroke="#0f4a66" stroke-width="2.400" stroke-linejoin="round"/><path d="M29 21.500c2.500-1.600 5-2.300 8-2.400V45h-8zM63 19.100c3 .1 5.500.8 8 2.400V45h-8z" fill="url(#rc3)" stroke="#0f4a66" stroke-width="1.800" stroke-linejoin="round"/><path d="M24 34c.4-3 1.300-5 2.500-6.500" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".8"/><rect x="18" y="41.500" width="64" height="7.500" rx="3" fill="url(#rc3)" stroke="#0f4a66" stroke-width="2.400" stroke-linejoin="round"/><path d="M41.500 42h17v9.500c0 5-4 8.500-8.500 8.500s-8.500-3.500-8.500-8.500z" fill="url(#rc3)" stroke="#0f4a66" stroke-width="2.400" stroke-linejoin="round"/><path d="M50 46a3 3 0 0 1 1.500 5.600l.8 4.400h-4.600l.8-4.400A3 3 0 0 1 50 46z" fill="#0f4a66"/><g class="ecl" fill="#fff" stroke="#f2ae1c" stroke-width="1.500"><path d="M23 11Q23.9 16.1 29 17Q23.9 17.9 23 23Q22.1 17.9 17 17Q22.1 16.1 23 11z"/><path d="M79 18.5Q79.8 23.2 84.5 24Q79.8 24.8 79 29.5Q78.2 24.8 73.5 24Q78.2 23.2 79 18.5z"/></g><clipPath id="qr3"><path d="M19.500 45v-9c0-11 8.500-17 18-17h25c9.500 0 18 6 18 17v9H78v24a6 6 0 0 1-6 6H28a6 6 0 0 1-6-6V45z"/></clipPath><g class="rf" clip-path="url(#qr3)"><path d="M2 18h13L-2 80h-13z" fill="#fff" opacity=".55"/></g></svg>','<svg viewBox="14 2 72 76" aria-hidden="true"><defs><linearGradient id="ra4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1cc4e2"/><stop offset="1" stop-color="#0b86b8"/></linearGradient><linearGradient id="rb4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9af6f0"/><stop offset="0.55" stop-color="#25dcea"/><stop offset="1" stop-color="#0fb0d4"/></linearGradient><linearGradient id="rc4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffec94"/><stop offset="1" stop-color="#fbb81f"/></linearGradient><linearGradient id="rg4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffe08a"/></linearGradient></defs><path d="M20 38V23C20 12 28 6 37.500 6h25C72 6 80 12 80 23v15z" fill="url(#rb4)" stroke="#0f4a66" stroke-width="2.400" stroke-linejoin="round"/><path d="M27 38V25c0-7 5-11.500 11.500-11.500h23C68 13.500 73 18 73 25v13z" fill="#0a5f86" stroke="#0f4a66" stroke-width="1.800" stroke-linejoin="round"/><path d="M27 42l-4-20 13 5 4-13 10 9 10-9 4 13 13-5-4 20z" fill="url(#rg4)" opacity=".92"/><circle cx="35" cy="39" r="6.500" fill="#ffd257" stroke="#b5741a" stroke-width="2"/><circle cx="35" cy="39" r="3.200" fill="#fff0b0"/><circle cx="65" cy="39" r="6.500" fill="#ffd257" stroke="#b5741a" stroke-width="2"/><circle cx="65" cy="39" r="3.200" fill="#fff0b0"/><circle cx="44" cy="35" r="6.500" fill="#ffd257" stroke="#b5741a" stroke-width="2"/><circle cx="44" cy="35" r="3.200" fill="#fff0b0"/><circle cx="57" cy="35" r="6.500" fill="#ffd257" stroke="#b5741a" stroke-width="2"/><circle cx="57" cy="35" r="3.200" fill="#fff0b0"/><circle cx="50" cy="40" r="6.500" fill="#ffd257" stroke="#b5741a" stroke-width="2"/><circle cx="50" cy="40" r="3.200" fill="#fff0b0"/><path d="M22 45h56v24a6 6 0 0 1-6 6H28a6 6 0 0 1-6-6z" fill="url(#ra4)" stroke="#0f4a66" stroke-width="2.400" stroke-linejoin="round"/><path d="M69 46h7.800v23a4.800 4.800 0 0 1-4.800 4.800h-3z" fill="#075f8c" opacity=".4"/><path d="M29 45h8v30h-8zM63 45h8v30h-8z" fill="url(#rc4)" stroke="#0f4a66" stroke-width="1.800" stroke-linejoin="round"/><rect x="18" y="41.500" width="64" height="7.500" rx="3" fill="url(#rc4)" stroke="#0f4a66" stroke-width="2.400" stroke-linejoin="round"/><path d="M41.500 46h17v9.500c0 5-4 8.500-8.500 8.500s-8.500-3.500-8.500-8.500z" fill="url(#rc4)" stroke="#0f4a66" stroke-width="2.400" stroke-linejoin="round"/><path d="M50 50a3 3 0 0 1 1.500 5.600l.8 4.400h-4.600l.8-4.400A3 3 0 0 1 50 50z" fill="#0f4a66"/><g class="ecl" fill="#fff" stroke="#f2ae1c" stroke-width="1.500"><path d="M22 23.5Q23.0 29.0 28.5 30Q23.0 31.0 22 36.5Q21.0 31.0 15.5 30Q21.0 29.0 22 23.5z"/><path d="M79 22Q79.9 27.1 85 28Q79.9 28.9 79 34Q78.1 28.9 73 28Q78.1 27.1 79 22z"/><path d="M50 12.5Q50.8 17.2 55.5 18Q50.8 18.8 50 23.5Q49.2 18.8 44.5 18Q49.2 17.2 50 12.5z"/></g></svg>']},IMG=function(n,o){return DES[n][o?1:0]};
var D=[['mot','#c9446b','Petits mots échangés',0,[5,15,25,40],0,'ppto','petits mots',15],['jeu','#3a6f96','Parties jouées à deux',0,[5,15,25,40],0,'ptpo','parties',15],['coe','#bf3a3a','Souvenirs ajoutés',0,[3,6,10,15],0,'tppo','souvenirs',5],['pag','#7a5232','Pages de journal écrites',0,[3,6,10,15],0,'ptpo','pages',5],['mic','#3f7a35','Vocaux envoyés',0,[5,15,25,40],0,'ptpo','vocaux',15],['rep','#c25218','Soins donnés à la patate',0,[20,60,100,150],0,'ppto','soins',50],['cal','#b9701a','Quêtes du jour finies',0,[20,60,120,200],0,'ptpo','quêtes',75],['mai','#16807b','Achats pour la maison',0,[3,6,10,15],0,'tppo','achats',5],['lun','#34477a','Soirs avec un bonne nuit',0,[5,15,25,40],0,'ppto','soirs',15],['sol','#c98500','Matins avec un bonjour',0,[5,15,25,40],0,'ptpo','matins',15]];
var CD={mot:[["Une boîte aux lettres","M4 17v-7a4 4 0 0 1 8 0v7zM8 6h8a4 4 0 0 1 4 4v7h-8M12 17v4M15 10.500h2.500"],["Une machine à écrire","M7 9V3h10v6M3.5 9h17v4h-17zM5 13l-1.5 7.5h17L19 13M8 16.700h.01M12 16.700h.01M16 16.700h.01"],["Un pigeon voyageur","M5.500 8l-3 1 3 1v2.500c0 3.500 2.500 6 6 6 3 0 5-1.500 6-3.500l4-3-5.500-.5c-3-.5-4.200-1.500-4.200-4a3.150 3.150 0 0 0-6.300 0zM8.500 7.500h.01M10 18.500V21M14.500 17.500h7V22h-7zM14.500 17.500l3.500 2.500 3.500-2.500"]],
jeu:[["Des dés géants","M3.500 10h10v10h-10zM6.500 13h.01M10.500 17h.01M10 10V4h10v10h-6.500M13 7h.01M17 11h.01"],["Une borne d'arcade","M6.500 21V3h11v18zM9 5.500h6V10H9zM4.500 14h15v3h-15zM9.500 14v-1.700M14.500 13.700h.01"],["Une coupe dorée","M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4.500 3.300 4.800M17 6h3c0 3-1 4.500-3.300 4.800M12 14v6M8 20.500h8"]],
coe:[["Un album photo","M5 3.500h14v17H5zM8.500 3.500v17M11.500 8h4.500v5h-4.500z"],["Un appareil photo","M3 7.500h4.500L9 5h6l1.500 2.500H21v12H3zM12 10a3.500 3.500 0 1 0 .01 0z"],["Un projecteur","M4 12h11v7H4zM15 14.500l5-2v6l-5-2M7 6a3 3 0 1 0 .01 0zM13 7.400a2.300 2.300 0 1 0 .01 0zM6.500 19v2M12.500 19v2"]],
pag:[["Une plume et son encrier","M4 13h9v7.500H4zM6 13v-2.500h5V13M9.500 10.500C11 6 15 3 20.500 3c0 5-4 8-9 8.500"],["Une lampe de bureau","M5 20.500h9M9.500 20.500L6 12l6.500-6.500M12.500 5.500l7.500 2-7 5zM18.500 12.500l1 2"],["Une bibliothèque","M4.500 3h15v18h-15zM4.500 12h15M8 5.500V12M11 6.500V12M14.500 5.500V12M8 15v6M11 14.500V21M16.500 21L14 15"]],
mic:[["Un micro ancien","M8 3h8v10a4 4 0 0 1-8 0zM8 6.500h8M8 10h8M12 17v3.500M8 20.500h8"],["Une radio","M3 9h18v11H3zM7 9l9-5.500M8 11.800a2.700 2.700 0 1 0 .01 0zM14 12.500h4M14 16h4"],["Un gramophone","M5 16h11v4.500H5zM10 16c-3-1.500-3-5 .5-6.500L15 3c3 1 5.500 4.500 5.500 8L12 12.500M15 3c-.5 3 2 7 5.500 8"]],
rep:[["Une gamelle","M6 10h12l3 9.500H3zM6 10c0-3.500 12-3.500 12 0M12 17.500l-2.200-2.200a1.300 1.300 0 0 1 2.200-1.400 1.300 1.300 0 0 1 2.200 1.400z"],["Un tablier","M8.500 8c0-6 7-6 7 0M8.500 8h7v4l3 1.500V21h-13v-7.500l3-1.500zM9 15.500h6v3H9z"],["Une couronne","M4 19.500h16M4 16L3 7.500l5 4 4-6.500 4 6.500 5-4L20 16z"]],
cal:[["Un fanion","M6 3v18M6 4l14 5-14 5"],["Une boussole","M12 3a9 9 0 1 0 .01 0zM15.500 8.500l-2 5-5 2 2-5z"],["Un coffre au trésor","M3.500 11h17v9h-17zM3.500 11V9a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4v2M10.500 9.500h3v4h-3z"]],
mai:[["Une maison miniature","M4 11l8-7 8 7M6 10v7.500h12V10M10.500 17.500v-4h3v4M4 20.500h16"],["Une tirelire","M4.500 12.500c0-3.500 3.300-6 7.500-6 1 0 2 .1 3 .5l3-2v3.500c1 .8 1.700 1.700 2 3h1.500v4h-2c-.6 1-1.500 1.700-2.500 2.300v2.700h-3v-1.700h-4v1.700H7v-2.800c-1.600-1.200-2.500-3-2.500-5.200zM10 9.700h3.500M17 12h.01M4.500 12c-1.500 0-2-1-2-2.200"],["Un lustre","M12 2.500V19.500M12 16c-4 0-7-1-7-4.500M12 16c4 0 7-1 7-4.500M3 11.500h4M17 11.500h4M5 11.500V8M19 11.500V8M9.500 5h5"]],
lun:[["Une veilleuse lune","M16 12.500A6.800 6.800 0 0 1 9.500 3a6.800 6.800 0 1 0 6.500 9.500zM12 16v4.500M7 20.500h10"],["Un bonnet de nuit","M4.500 16C5 8.500 9 4 14 4c3.500 0 5.500 3 5.500 7.500M15.500 16c0-3 0-5-.5-7 2 0 3.500 1 4.500 2.500M3.500 16h13v4h-13zM19.500 11.500a2 2 0 1 0 .01 0z"],["Un télescope","M4 12l12-6.500 2.500 4.500-12.500 5.500zM16 5.500l2-1 3 5.300-2.500.2M11 13.500L8 21M12 13l4 8"]],
sol:[["Un réveil soleil","M12 8a5 5 0 1 0 .01 0zM12 10.500V13l2 1M12 2.500v2M5 6l1.400 1.400M19 6l-1.400 1.400M2.500 13H4M20 13h1.500M8.500 21l.8-1.700M15.500 21l-.8-1.700"],["Une cafetière","M8 11L6.500 20.500h11L16 11zM8 11L7 5h10l-1 6M12 5V3M17 6.500h3V13M7 6.500l-2.500-1"],["Un tournesol géant","M17 9a2.600 2.600 0 0 1-2.500 4.330 2.600 2.600 0 0 1-5 0 2.600 2.600 0 0 1-2.500-4.330 2.600 2.600 0 0 1 2.500-4.330 2.600 2.600 0 0 1 5 0 2.600 2.600 0 0 1 2.500 4.330zM12 7a2 2 0 1 0 .01 0zM12 15.500V21.500M12 20c1.200-2.500 3-3.300 5.500-3.300-.5 2.200-2.500 3.300-5.500 3.300"]]};

var CORPS='<div id="t"><div id="e"><div class="ent"><button id="ret" aria-label="Retour"></button><div class="solde" id="so"></div></div><div id="par"></div><div id="pa"><div id="on"></div><div id="du"></div><div id="li"></div></div></div><div id="v"><div id="f" role="dialog" aria-modal="true"></div></div><div id="g"></div><div id="fx"></div></div>';

/* code : [icône, couleur, nom, règle, endroit, 1 = à deux en même temps] ; {s} = sujet tiré par le serveur, {n} = l'autre.
   Trois sortes de quêtes, toujours dites sur la carte : chacun sa part (chacun, dit par le serveur), ensemble, ou l'un des deux suffit. */
var ROSE='#c9446b',BLEU='#3a6f96',EAU='#16807b',VERT='#3f7a35',BRUN='#7a5232',NUIT='#34477a',CUI='#c25218',ROUGE='#bf3a3a';
var Q={
F02:['hum','#e58a17','Humeur du jour','Choisir ton humeur','humeur'],
F03:['sol','#c98500','Bonjour','Envoyer un message avant midi','messages'],
F04:['lun',NUIT,'Bonne nuit','Envoyer un message après 21 h','messages'],
F05:['mic',VERT,'Dix secondes de voix','Envoyer un vocal d’au moins 10 secondes','messages'],
F07:['pho',ROSE,'Couleur du jour','Envoyer une photo avec du {s}','messages'],
F08:['mot',BLEU,"Réponse éclair",'Citer un message de {n} et y répondre en moins de 10 min','messages'],
F09:['coe',ROUGE,'Une réaction','Réagir à un message de {n}','messages'],
F10:['mot',ROSE,'Petit mot','Écrire un petit mot à {n}','mot'],
F11:['mot',ROSE,'Mot pour mot','Répondre à un petit mot dans l’heure','mot'],
F12:['mot',ROSE,'Un merci','Remercier {n} dans un petit mot','mot'],
F15:['mus',EAU,'Une chanson pour toi','Proposer un morceau avec une note','chanson'],
F16:['pag',BRUN,'Mot dans le journal','Commenter une page de {n}','page'],
F17:['rep',CUI,'Repas','Donner à manger à la patate','maison'],
F20:['far',ROUGE,'Petite bêtise','Faire une bêtise à {n}','betise'],
F24:['mot',VERT,'Bonne chance','Souhaiter bonne chance à {n}','mot'],
M01:['jeu',BLEU,'Partie à deux','Jouer une partie {s}','jeu',1],
M02:['qui',BLEU,'Tu me connais','Finir une partie de Quiz','quiz'],
M03:['mus',EAU,'Une chanson à deux','Écouter le même morceau','musique',1],
M04:['pho',ROSE,'Un souvenir','Ajouter un souvenir','souvenirs'],
M08:['jeu',BLEU,'Autre jeu','Jouer à un autre jeu qu’hier','jeux',1],
M10:['lis',VERT,'À faire à deux','Ajouter une activité à faire','activites'],
M11:['pag',BRUN,"Un moment chacun",'Ajouter un moment à Notre histoire','histoire'],
M12:['cal','#b9701a','Jour J en vue','Ajouter une date dans Events','events'],
M21:['des',BLEU,'Dessin du jour','Dessiner {s} et envoyer la photo','messages'],
M22:['des',BRUN,"Notre histoire",'Ajouter un moment à Notre histoire','histoire'],
M23:['mus',EAU,'Playlist à deux','Proposer un morceau avec une note','chanson'],
M28:['mus',NUIT,'À la même heure','Écouter le même morceau après 21 h','musique',1],
L01:['jeu',BLEU,'Partie complète','Finir un Memory, un Skyjo ou un Ocho','jeux',1],
L02:['jeu',NUIT,'Ensemble ou rien','Finir The Mind ou Hanabi','memory',1],
L03:['pag',BRUN,'Un chapitre','Lire le même livre','livres',1],
L04:['vid',ROUGE,'Une vidéo','Regarder la même vidéo','video',1],
L05:['jeu',BLEU,'Deux jeux','Jouer à deux jeux différents','jeux',1],
L06:['pho',ROSE,'Souvenir complet','Ajouter un souvenir avec photo, texte et date','souvenirs'],
L09:['pag',BRUN,'Une page chacun','Écrire une page de journal','page'],
L10:['pho',ROSE,'Trio du jour','Ajouter un souvenir, un petit mot et une photo','souvenirs'],
L13:['rep',CUI,'Même recette','Cuisiner le même plat et envoyer la photo','messages'],
W01:['sol','#c98500','Bonjour','Un message avant midi, 4 jours','messages'],
W02:['hum','#e58a17','Vos humeurs','Choisir ton humeur, 3 jours','humeur'],
W07:['lun',BLEU,'Bonne nuit','Un message après 21 h, 4 jours','messages'],
W08:['coe',ROSE,"Ce que j'aime chez toi",'Un petit mot par jour, 3 jours','mot'],
W10:['jeu',BLEU,'Trois jeux à deux','Jouer à trois jeux différents','jeux',1],
W11:['pho',ROSE,'Trois souvenirs','Ajouter trois souvenirs','souvenirs'],
W12:['pag',BRUN,'Pages et réponses','Écrire une page et en commenter une de {n}','page'],
W17:['mus',EAU,'Playlist de la semaine','Proposer trois morceaux','chanson'],
W19:['rep',CUI,'Cuisine du monde','Cuisiner un plat {s} et envoyer la photo','messages'],
W30:['pag',BRUN,'Lire deux fois','Lire le même livre, deux jours différents','livres',1],
S11:['coe','#d99a00','Saint-Valentin','Écrire un petit mot à {n}','mot']};
/* l'ordre compte : le serveur tire le numéro (quetes-1-catalogue.sql, colonne sujets ; jeux : quetes_nb) */
var SUJ={F07:['rouge','bleu','vert','jaune','rose','orange','blanc','noir'],M01:['de Memory','de Skyjo','d’Ocho','de Hanabi','de The Mind','« À la chaîne »'],
M21:['un chat à chapeau','une maison sur la lune','un gâteau géant','un poisson à moustache','une licorne en bottes','un robot amoureux','un escargot de course','un cactus en vacances','un monstre gentil','un pingouin qui danse','une fusée en fromage','un dragon qui dort'],
W19:['du Mexique','d’Italie','du Japon','d’Inde','de Grèce','du Maroc','de Thaïlande','du Liban','d’Espagne','de Corée','du Vietnam','du Brésil']};
var PARJOUR={W01:1,W02:1,W07:1,W08:1,W30:1};
/* dessins blancs des pastilles de l'Accueil */
var PAQ='<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path fill-rule="evenodd" d="M12 7.500C10.500 3.500 8.500 1.500 6.500 1.500a3 3 0 0 0-3 3c0 2 2 3 4 3zM12 7.500c1.500-4 3.500-6 5.500-6a3 3 0 0 1 3 3c0 2-2 3-4 3zM9.500 6.200C8.700 4.600 7.600 3.500 6.600 3.500a1.100 1.100 0 0 0-1.100 1.100c0 1 1.500 1.600 4 1.600zM14.500 6.200c.8-1.600 1.900-2.700 2.900-2.700a1.100 1.100 0 0 1 1.100 1.100c0 1-1.500 1.600-4 1.600z"/><path d="M2 8.500h9v4.500H2zM13 8.500h9v4.500h-9zM3.500 14.500H11V22H5a1.500 1.500 0 0 1-1.500-1.500zM13 14.500h7.500v6A1.500 1.500 0 0 1 19 22h-6z"/></svg>';
var DUO='<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><circle cx="6.800" cy="7.500" r="3.900"/><path d="M1 20.500v-2.200a5.800 5.800 0 0 1 10.300-3.600V20.500z"/><circle cx="17.200" cy="7.500" r="3.900"/><path d="M23 20.500v-2.200a5.800 5.800 0 0 0-10.300-3.600V20.500z"/></svg>';
var BESOINS={manger:['à faim','<path d="M5.500 2.500a1 1 0 0 1 1 1V8h1V3.500a1 1 0 0 1 2 0V8h1V3.500a1 1 0 0 1 2 0V9a3.500 3.500 0 0 1-2.500 3.350V20a1.500 1.500 0 0 1-3 0v-7.650A3.500 3.500 0 0 1 4.500 9V3.500a1 1 0 0 1 1-1zM19.500 3.500V20a1.500 1.500 0 0 1-3 0v-5.500H15a1 1 0 0 1-1-1C14 8 15.500 4 18.300 2.600a.85.85 0 0 1 1.200.9z"/>','#e8721c','la patate a faim'],menage:['','<g transform="rotate(38 12 12)"><rect x="10.700" y="-1.500" width="2.600" height="13" rx="1.300"/><path d="M9 11h6a1.500 1.500 0 0 1 1.500 1.500v1.300h-9v-1.300A1.500 1.500 0 0 1 9 11z"/><path d="M7.300 15.300h9.400l2 8.200h-3.600l-.6-3-.6 3h-3.800l-.6-3-.6 3H5.300z"/></g>','#16807b','ménage à faire'],plante:['','<path d="M12 2.200c.4 0 .75.2 1 .5 2.900 3.700 6 7.900 6 11.800a7 7 0 0 1-14 0c0-3.900 3.100-8.100 6-11.800.25-.3.6-.5 1-.5z"/>','#2b78bd','plante à arroser'],poissons:['','<path fill-rule="evenodd" d="M9.500 5.500c4 0 6.900 2.300 8.600 4.600l3-2.500c.8-.65 1.900.05 1.650 1.050L21.900 12l.85 3.350c.25 1-.85 1.700-1.650 1.050l-3-2.500c-1.700 2.300-4.600 4.600-8.600 4.600C5 18.500 2 15 1.200 12.500a1.500 1.500 0 0 1 0-1C2 9 5 5.500 9.500 5.500zM7 9a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z"/>','#c4456f','poissons à nourrir']};

function esc(t){return window.escHtml?window.escHtml(t==null?'':String(t)):String(t==null?'':t).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function moi(){return typeof yamGetUser==='function'&&yamGetUser()||null}
function couple(){var u=moi();return u&&u.couple_id||''}
function dit(t){if(window.showToast)window.showToast(t,'info',2200)}
function rpc(nom,corps){return yamFetchOk(SB_URL+'/rest/v1/rpc/'+nom,{method:'POST',headers:sb2Headers(),body:JSON.stringify(corps||{})}).then(function(r){return r.text()}).then(function(t){return t?JSON.parse(t):null})}
function gens(){var u=moi()||{},a=u.role==='boy'?'girl':'boy',src=function(r){return esc(window.yamAvatarSrc?window.yamAvatarSrc(r):'assets/images/profil_'+r+'.png')};MOI=src(u.role||'girl');TOI=src(a);NOM=esc(u.partner_pseudo||'Ta moitié')}

/* ce que ce compte a déjà vu sur ce téléphone : actions de l'autre (pastille), quêtes finies (animation), cadeau ouvert par l'autre */
function cleVu(){var u=moi();return 'yam_quetes_vu_'+(u?u.id:'')}
function vu(){try{return Object.assign({duo:[],fin:null,cad:''},JSON.parse(localStorage.getItem(cleVu())||'{}'))}catch(e){return {duo:[],fin:null,cad:''}}}
function garde(v){v.duo=v.duo.slice(-60);if(v.fin)v.fin=v.fin.slice(-60);try{localStorage.setItem(cleVu(),JSON.stringify(v))}catch(e){}}

/* cartes */
function q0(c){return Q[c.code]||['cal',BLEU,'Quête','','']}
function txt(c,n){var s=SUJ[c.code];return q0(c)[n].replace('{s}',s?s[c.sujet]||s[0]:'').replace('{n}',function(){return NOM})}
function moiFait(c){return c.m>=c.z}function luiFait(c){return c.o>=c.z}
function att(c){return !c.fini&&(!!c.attend||c.chacun&&luiFait(c)&&!moiFait(c)&&!c.envoye)}
function peut(c){return !c.fini&&!moiFait(c)&&!c.envoye&&!(PARJOUR[c.code]&&c.fait_auj)}
function recoit(c){return c.attend.type==='photo'?NOM+" t'a envoyé une photo":NOM+" t'a écrit"}
function sorte(c){return c.chacun?'chacun':q0(c)[5]?'duo':'un'}
function sorteT(c){var k=sorte(c);return k==='chacun'?'Chacun sa part':k==='duo'?'Ensemble':'L’un ou l’autre'}
/* où en est la quête : [texte, vrai si c'est à moi d'agir] ; sinon la sorte de quête */
function etape(c){if(c.fini)return ['Terminé'];if(c.attend)return [recoit(c),1];if(c.envoye)return [NOM+' doit confirmer'];if(c.chacun&&moiFait(c))return ['Au tour de '+NOM];if(PARJOUR[c.code]&&c.fait_auj)return ['Fait, à demain'];
 if(c.chacun&&luiFait(c))return ['À ton tour',1];return [sorteT(c)+(!c.chacun&&c.z>1&&c.m?' · '+c.m+' sur '+c.z:'')]}
function sous(c){return c.fini?'Terminé':txt(c,3)}
function jour(){return S?S.quetes:[]}function sem(){return S?S.semaine:[]}
function toutes(){return S?(S.special?[S.special]:[]).concat(S.quetes,S.semaine):[]}
function nb(){return jour().filter(function(c){return c.fini}).length}
function pleins(l){return l.length>0&&l.every(function(c){return c.fini})}
function cleDuo(c){return c.id+(c.attend?'c'+c.o:'o'+c.o)}
/* cadeau : 'pret' (à ouvrir, ou ouvert par l'autre et pas encore vu), 'pris', '' */
function cadeau(g){if(!S)return '';var l=g==='s'?sem():jour(),e=g==='s'?S.coffre:S.cadeau;if(e==='moi')return 'pris';if(e==='autre')return vu()['cad'+g]===(g==='s'?S.lundi:S.jour)?'pris':'pret';return pleins(l)?'pret':''}

/* part faite : une coche à la place de la photo */
var FAIT='<b class="fait">'+ic(I.ok)+'</b>';
/* deux photos séparées = chacun sa part ; collées = ensemble ; « L’un ou l’autre » = un seul suffit */
function qui(c){var k=sorte(c),f=function(ok,img,nom){return '<span>'+(ok?FAIT:'<img src="'+img+'" alt="'+nom+'">')+'</span>'},u=k==='chacun';return '<span class="qui '+k+'">'+f(u&&moiFait(c),MOI,'Moi')+f(u&&luiFait(c),TOI,NOM)+'</span>'}
function mode(c,sans){if(c.fini)return '';var e=etape(c);return '<span class="mo'+(e[1]?' toi':'')+'">'+(sans?'':qui(c))+'<em>'+e[0]+'</em></span>'}
function lot(c){return c.fini?ic(I.ok)+(c.t?T:c.g):c.t?T+'1':P+c.g}
function carte(c){var q=q0(c);return '<button class="c'+(c===S.special?' or':'')+(c.fini?' fini'+(frais[c.id]?' neuve':''):etape(c)[1]?' att':'')+'" data-q="'+c.id+'" style="--k:'+q[1]+'"><span class="ti">'+ic(I[q[0]])+'</span><span><strong>'+q[2]+'</strong><small>'+sous(c)+'</small>'+mode(c)+'</span><span class="dr"><span class="px">'+lot(c)+'</span>'+(c.attend&&!c.fini?'<span class="cf">Voir</span>':'')+'</span></button>'}
function pips(n,z,a){var s='';for(var i=0;i<z;i++)s+='<s class="'+(i<n?'ok':a&&i===n?'att':'')+'">'+(i<n?ic(I.ok):'')+'</s>';return '<u>'+s+'</u>'}
function part(img,nom,n,z,a){return '<div>'+(n>=z?FAIT+'<em>'+nom+'</em>':'<img src="'+img+'" alt="'+nom+'">'+pips(n,z,a))+'</div>'}
function carteS(c){var q=q0(c);return '<button class="c h'+(c.fini?' fini'+(frais[c.id]?' neuve':''):etape(c)[1]?' att':'')+'" data-q="'+c.id+'" style="--k:'+q[1]+'"><span class="ti">'+ic(I[q[0]])+'</span><span><strong>'+q[2]+'</strong><small>'+sous(c)+'</small>'+mode(c,c.chacun)+'</span><span class="dr"><span class="px">'+lot(c)+'</span>'+(c.attend&&!c.fini?'<span class="cf">Voir</span>':peut(c)?'<span class="cf" data-go="'+c.id+'">Y aller</span>':'')+'</span><span class="av">'+(c.fini||!c.chacun&&c.z<2?'':c.chacun?part(MOI,'Moi',c.m,c.z,c.envoye)+part(TOI,NOM,c.o,c.z,c.attend):'<div>'+pips(c.m,c.z)+'</div>')+'</span></button>'}

/* défis : D = [clé, couleur, nom, compte, paliers, récompenses prises, ordre, unité, pas] ; niveaux sans fin, le compteur ne repart jamais ; mêmes règles que quetes_defi */
function cad(d,n){return ic('<path d="'+CD[d[0]][n][1]+'"/>')}
function but(d,i){return i<4?d[4][i]:d[4][3]+(i-3)*d[8]}
function rec(d,i){var o=d[6],n=i>>2,k=o[i%4];return k==='p'?(o.slice(0,i%4).indexOf('p')<0?(n?50:20):(n?100:50)):(k==='o'&&n>2)||(k==='t'&&n)?100:k}
function dr(d){return d[3]>=but(d,d[5])}
function prets(){return S?D.filter(dr).length:0}
function gagnes(){var l=[];D.forEach(function(d){[0,1,2].forEach(function(n){l.push({d:d,n:n,ok:d[5]>n*4+3})})});return l}
function rondC(x){return '<span class="'+(x.ok?'':'gris')+'" style="--k:'+x.d[1]+'">'+cad(x.d,x.n)+'</span>'}
function carteD(d){var c=d[5],i=D.indexOf(d),n=c>>2,g=rec(d,c),e='',bu=but(d,c),v=Math.min(d[3],bu);
 if(dr(d))return '<div class="c d gain" data-d="'+i+'" style="--k:'+d[1]+'"><span class="gr">'+(g==='t'?T:g==='o'?cad(d,n):P)+'</span><span><strong>'+(g==='t'?'1 ticket':g==='o'?CD[d[0]][n][0]:g+' pièces')+'</strong><small>'+d[2]+'</small></span><button class="cf rec" data-r="'+i+'">Récupérer</button></div>';
 for(var k=n*4;k<n*4+4;k++){var x=rec(d,k);e+='<span class="'+(k<c?'ok':k===c?'ici':'gris')+'">'+(k<c?ic(I.ok):x==='t'?T:x==='o'?cad(d,n):P+(k===c?x:''))+'</span>'}
 return '<div class="c h d" data-d="'+i+'" style="--k:'+d[1]+'"><span class="ti">'+ic(I[d[0]])+'</span><span><strong>'+d[2]+'</strong><span class="et">'+e+'<em>Niveau '+(n+1)+'</em></span></span><span class="bar"><u><i style="width:'+100*v/bu+'%"></i></u>'+v+'/'+bu+'</span></div>'}
/* la première partie à deux du jour : 5 pièces, versées par le serveur (quetes-5-partie.sql) */
function partie(){if(!S||S.partie===undefined)return '';return '<button class="pj'+(S.partie?' fini':'')+'" data-jeux="1"><span>'+ic(I.jeu)+'Première partie à deux</span><b>'+(S.partie?ic(I.ok):P+5)+'</b></button>'}
function liste(){
 if(!S)return '<p class="vide">Chargement</p>';
 if(on===0){/* l'autre attend, à faire, au tour de l'autre, terminées */var rg=function(c){if(frais[c.id])return c.id in rang?rang[c.id]:1;return rang[c.id]=c.fini?3:att(c)?0:moiFait(c)||c.envoye?2:1};return (S.special?carte(S.special):'')+jour().map(function(c,i){return [c,i]}).sort(function(a,b){return rg(a[0])-rg(b[0])||a[1]-b[1]}).map(function(x){return carte(x[0])}).join('')+partie()}
 if(on===1)return sem().map(carteS).join('');
 var k=function(d){return dr(d)?2:d[3]/but(d,d[5])};return D.slice().sort(function(a,b){return k(b)-k(a)}).map(carteD).join('')}

/* bande du haut : même place partout, contenu de l'onglet ouvert */
function bande(){var p=$('par'),n,c,h;
 if(on===2){var l=gagnes().filter(function(x){return x.ok});h=l.slice(-3).map(rondC).join('');if(!l.length)h='<span class="gris">'+OBJ+'</span>';
  p.className='pc';p.innerHTML='<div>'+h+'</div><p><strong>Votre collection</strong><b>'+l.length+' sur 30</b></p><button class="cf" data-v="1">Voir tout</button>';return}
 var s=on===1,L=s?sem():jour(),a=L.filter(function(x){return x.fini}),b=L.filter(function(x){return !x.fini});n=a.length;c=cadeau(s?'s':'j');
 p.className=s?'sem':'';p.innerHTML='<i class="fil" style="width:'+(s?(n>2?300:n>1?96:0):Math.min(300,Math.max(0,n*62.4-20)))+'px"></i>'+a.concat(b).map(function(x,i){return '<b class="'+(x.fini?'ok':'')+(!s&&x.fini&&i===neuf?' neuf':'')+'">'+ic(I[x.fini?'ok':q0(x)[0]])+'</b>'}).join('')+'<button id="cad" class="'+c+'" aria-label="'+(c==='pris'?'Cadeau ouvert':s?'Coffre surprise':'Cadeau surprise')+'">'+IMG(s?'coffre':'cadeau',c==='pris')+(c==='pris'?'<span>'+ic(I.ok)+'</span>':s||S&&S.cadeau_lot!==undefined?'':'<span>'+P+15+'</span>')+'</button>'}
function heure(){if(!S)return '';var r=Math.max(0,Date.parse(S.minuit)-(Date.now()+decal)),h=Math.floor(r/36e5),m=Math.floor(r%36e5/6e4);return h?'Encore '+h+' h '+('0'+m).slice(-2):'Encore '+Math.max(1,m)+' min'}
function duree(){$('du').innerHTML=ic(I.hor)+(on?"Jusqu'à dimanche":heure())}
/* solde affiché : pendant que des pièces volent (vol), il monte à leur arrivée ; sinon c'est celui du serveur */
var vol=0,aff={p:0,t:0},calme=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)');
function solde(){if(!vol&&S)aff={p:S.pieces,t:S.tickets};$('so').innerHTML='<span>'+P+'<b>'+(S?aff.p:'')+'</b></span><span>'+T+'<b>'+(S?aff.t:'')+'</b></span>'}
function anime(e,k,o){if(!e||!e.animate||calme&&calme.matches)return;if(typeof o==='number')o={duration:o};o.easing=o.easing||'cubic-bezier(.2,.8,.3,1)';return e.animate(k,o)}
/* liste : rien n'est refait si rien n'a changé ; une carte qui change de place y glisse, une carte qui change d'état rebondit */
var html='',htmlOn=-1;function cles(){var o={};[].forEach.call($('li').querySelectorAll('.c'),function(c){o[c.dataset.q?'q'+c.dataset.q:'d'+c.dataset.d]={e:c,y:c.offsetTop,k:c.className}});return o}
function pose(y){var h=liste(),l=$('li');if(h===html&&htmlOn===on)return;var a=htmlOn===on?cles():null;l.innerHTML=html=h;htmlOn=on;l.scrollTop=y;if(!a||l.classList.contains('entre'))return;
 var b=cles();for(var c in b){var x=a[c];if(!x)continue;var d=x.y-b[c].y,n=x.k!==b[c].k;if(d||n)anime(b[c].e,[{transform:'translateY('+d+'px)'+(n?' scale(.94)':'')},{transform:'none'}],{duration:480,easing:'cubic-bezier(.3,1.35,.5,1)'})}}
/* entrée d'un onglet : les cartes arrivent l'une après l'autre, les barres se remplissent */
var finE=0;function entree(de){var l=$('li');l.classList.remove('entre');void l.offsetWidth;l.classList.add('entre');[].forEach.call(l.children,function(c,i){c.style.setProperty('--i',Math.min(i,8))});clearTimeout(finE);finE=setTimeout(function(){l.classList.remove('entre')},1100);
 if(de!==undefined&&de!==on){var c=$('on').querySelector('.cur');anime(c,[{transform:'translateX('+(de-on)*100+'%)'},{transform:'none'}],{duration:340,easing:'cubic-bezier(.3,1.3,.5,1)'})}}
/* quête finie pas encore vue : elle se coche à sa place, paie, puis glisse en bas de la liste */
var frais={},rang={},finF=0;function neufs(){if(!S)return [];var v=vu();return toutes().filter(function(c){return c.fini&&(!v.fin||v.fin.indexOf(c.id)<0)})}
function tout(){if(!ouverte||!racine)return;neufs().forEach(function(c){frais[c.id]=1});gens();var y=$('li').scrollTop;
 solde();$('ret').innerHTML=ic(I.ret);bande();neuf=-1;
 var pt=[on&&jour().some(att),on!==1&&(sem().some(function(c){return c.attend})||cadeau('s')==='pret'),prets()];
 $('on').innerHTML='<b class="cur" style="left:calc(4px + '+on+' * (100% - 8px) / 3)"></b>'+[["Aujourd'hui",'sol'],['Semaine','cal'],['Défis','cou']].map(function(x,i){return '<button data-o="'+i+'" class="'+(i===on?'on':'')+'">'+ic(I[x[1]])+x[0]+(pt[i]?i===2?'<i class="nb">'+pt[i]+'</i>':'<i></i>':'')+'</button>'}).join('');
 $('du').style.display=on===2||!S?'none':'';duree();$('li').classList.toggle('lib',on===2);pose(y)}

/* fiches */
function voirF(h,o){ouv=o||'x';$('f').innerHTML=h;$('f').scrollTop=0;$('v').className='vis'}
var gain=null;function ferme(){if(gain){var x=gain;gain=null;vole(ou($('f').querySelector('.lot')),x.p,x.t)}$('v').className='';ouv=null;faire=null}
function tete(c){var q=q0(c);return '<div class="ti" style="--k:'+q[1]+'">'+ic(I[q[0]])+'</div><h2>'+q[2]+'</h2>'}
function par(id){return toutes().filter(function(c){return c.id===id})[0]}
function fiche(id){var c=par(id);if(!c)return;var h=tete(c),s=sem().indexOf(c)>=0;
 if(c.attend&&!c.fini)h+='<p>'+recoit(c)+'</p>'+(c.attend.texte?'<div class="mot">'+esc(c.attend.texte)+'</div>':'')+'<div class="bt"'+(c.attend.texte?'':' style="margin-top:16px"')+'>'+(c.attend.type==='photo'?'<button class="se" data-b="voir">Voir</button>':'')+'<button data-b="conf">Confirmer</button></div>';
 else{h+='<p>'+txt(c,3)+'</p><div class="pt">'+(c.chacun?[[MOI,'Moi',c.m],[TOI,NOM,c.o]].map(function(x){var o=x[2]>=c.z;return '<div class="'+(o?'ok':'')+'"><img src="'+x[0]+'" alt=""><span><b>'+x[1]+'</b><em>'+(o?'Fait':c.z>1?x[2]+' sur '+c.z:'À faire')+'</em></span></div>'}).join(''):'<div class="'+(c.fini?'ok':'')+'">'+qui(c)+'<span><b>'+sorteT(c)+'</b><em>'+(c.fini?'Fait':c.z>1&&c.m?c.m+' sur '+c.z:sorte(c)==='duo'?'Tous les deux en même temps':'À faire')+'</em></span></div>')+'</div><div class="bt">'+(peut(c)?(!s&&c!==S.special&&!c.m&&!c.o?'<button class="se" data-b="chg"'+(S.change?'':' disabled')+'>'+ic(I.tour)+'Changer</button>':'')+'<button data-b="va">Y aller</button>':'<button data-b="non">'+(c.fini?'Fermer':etape(c)[0])+'</button>')+'</div>'}
 voirF(h,id)}
function ficheV(){voirF('<h2>Votre collection</h2><div class="tr">'+gagnes().map(rondC).join('')+'</div><div class="bt"><button data-b="non">Fermer</button></div>')}
/* toucher un défi : ses trois objets ; neuf = annonce du niveau suivant */
function ficheD(i,nv){var d=D[i],n=d[5]>>2,nom=n<3?CD[d[0]][n][0]:'';
 voirF((nv?'<div class="lot gagne obj" style="--k:'+d[1]+'"><span>'+cad(d,Math.min(n-1,2))+'</span></div>':'<div class="ti" style="--k:'+d[1]+'">'+ic(I[d[0]])+'</div>')+'<h2>'+(nv?n<4?CD[d[0]][n-1][0]:'Niveau '+(n+1):d[2])+'</h2>'+(nv?'<p>Niveau '+(n+1)+' débloqué</p>':'')+'<div class="n3" style="--k:'+d[1]+'">'+[0,1,2].map(function(x){var k=x*4+3,ok=d[5]>k;return '<div class="'+(ok?'ok':x===n?'ici':'gris')+'"><small>Niveau '+(x+1)+'</small><span>'+cad(d,x)+'</span><em>'+CD[d[0]][x][0].replace(/^(Une?|Des) /,'').replace(/^./,function(c){return c.toUpperCase()})+'</em><b>'+(ok?ic(I.ok)+'Gagné':but(d,k)+' '+d[7])+'</b></div>'}).join('')+'</div><div class="bt"><button data-b="non">'+(nv?'Continuer':'Fermer')+'</button></div>')}
function ficheP(){var p=S&&S.passe;if(!p)return;voirF('<h2>La semaine passée</h2>'+(p.detail||[]).map(function(x){return '<p class="lg"><span>'+q0(x)[2]+'</span><b>'+P+x.n+'</b></p>'}).join('')+'<div class="bt"><button data-b="passe">Récupérer '+p.total+' pièces</button></div>')}
/* petits mots : écrits ici, enregistrés dans les Petits mots de l'onglet Nous */
function ecrire(c){voirF(tete(c)+'<textarea id="tx" rows="3" maxlength="300" placeholder="Écris à '+NOM+'"></textarea><div class="bt"><button data-b="env">Envoyer</button></div>','e'+c.id);$('tx').focus()}
function envoyer(c){var v=$('tx').value.trim(),u=moi();if(!v){$('tx').focus();return}if(occupe||!u)return;occupe=true;var b=$('f').querySelector('[data-b=env]');b.disabled=true;
 yamFetchOk(SB_URL+'/rest/v1/petits_mots',{method:'POST',headers:sb2Headers({'Prefer':'return=minimal','Content-Type':'application/json'}),body:JSON.stringify({couple_id:u.couple_id,author:u.role,title:q0(c)[2],text:v,icon:'💌'})})
 .then(function(){occupe=false;ferme();if(window._petitsMotsLoad)window._petitsMotsLoad();if(window.yamMarkNew)window.yamMarkNew('petit_mot');if(window.yamFlameActivity)window.yamFlameActivity('petit_mot');return charger()})
 .catch(function(){occupe=false;b.disabled=false;dit('Pas de connexion')})}

/* « Y aller » : ferme les quêtes et ouvre l'endroit */
function apres(ms,f){setTimeout(function(){try{f()}catch(e){console.warn('[quetes]',e&&e.message)}},ms)}
function clic(id){var e=document.getElementById(id);if(e)e.click()}
function onglet(t){if(window.yamSwitchTab)window.yamSwitchTab(t)}
function nous(id,f){onglet('nous');apres(450,function(){var w=document.getElementById('nousContentWrapper'),e=document.getElementById(id);if(!w||!w.offsetHeight||!e)return;e.scrollIntoView({block:'start'});if(f)f()})}
var LIEUX={
 humeur:function(){apres(320,function(){clic(moi().role==='boy'?'homeMoodLuiEditBtn':'homeMoodElleEditBtn')})},
 messages:function(){onglet('messages')},musique:function(){onglet('musique')},
 chanson:function(){onglet('musique');apres(450,function(){window.openSgModal()})},
 page:function(){apres(320,function(){clic('homeDiaryCard')})},maison:function(){apres(60,function(){clic('homeMaisonBtn')})},
 betise:function(){apres(320,function(){window.openPrankMenu()})},events:function(){apres(320,function(){window.openEventsModal()})},
 jeux:function(){onglet('jeux')},
 jeu:function(c){onglet('jeux');apres(450,function(){if(c.sujet===1)window.openSkyjoLock();else if(c.sujet===2)window.openOcho();else if(c.sujet===3||c.sujet===4)window.openMemoryGame();else window.openDuel()})},
 memory:function(){onglet('jeux');apres(450,function(){window.openMemoryGame()})},   // Hanabi, The Mind : ancien écran tant qu'ils ne sont pas refaits
 quiz:function(){onglet('jeux');apres(450,function(){window.openQuiz()})},
 video:function(){onglet('jeux');apres(450,function(){window.openCowatchModal()})},
 souvenirs:function(){nous('souvenirsSection')},activites:function(){nous('activitesSection')},histoire:function(){nous('timelineSection')},livres:function(){nous('Books')}};
function aller(c){var l=q0(c)[4];if(l==='mot'){ecrire(c);return}ferme();fermer();if(LIEUX[l])LIEUX[l](c)}

/* gains */
function gagne(h,o){var g=$('g');g.innerHTML='<span>'+h+'</span>';o=o||{x:196,y:220};g.style.top=Math.max(150,o.y-62)+'px';g.style.left=Math.max(-130,Math.min(130,o.x-196))+'px';g.className='';void g.offsetWidth;g.className='vis'}
/* centre d'un élément dans le repère de l'écran (393 de large) */
function ou(e){var t=$('t').getBoundingClientRect(),r=e&&e.getBoundingClientRect(),k=t.width/393;return r&&r.width&&k?{x:(r.left+r.width/2-t.left)/k,y:(r.top+r.height/2-t.top)/k}:{x:196,y:330}}
function grain(h,k,o){var e=document.createElement('i');e.innerHTML=h;$('fx').appendChild(e);anime(e,k,o);setTimeout(function(){e.remove()},o.duration+(o.delay||0)+60)}
/* éclat de confettis */
var CF=['#ffc21f','#ff84a7','#d4306f','#25b8ad','#fff'];function eclat(o,n,fort){if(calme&&calme.matches)return;var f=fort||1;for(var i=0;i<n;i++){var a=Math.PI*2*i/n+Math.random()*.5,d=(45+Math.random()*60)*f,x=o.x+Math.cos(a)*d,y=o.y+Math.sin(a)*d-20*f,g=Math.random()*540-270,t=function(X,Y,G,z){return 'translate('+X+'px,'+Y+'px) rotate('+G+'deg) scale('+z+')'};
 grain('<s style="background:'+CF[i%5]+(i%3?'':';border-radius:50%')+'"></s>',[{transform:t(o.x,o.y,0,.3),opacity:1},{transform:t(x,y,g,1),opacity:1,offset:.45,easing:'ease-in'},{transform:t(x+(x-o.x)*.25,y+70*f,g*1.8,.7),opacity:0}],{duration:850+Math.random()*350,fill:'both'})}}
/* les pièces et tickets jaillissent de o, volent jusqu'au compteur, qui monte à chaque arrivée ; vol a été augmenté avant la réponse du serveur */
function vole(o,p,t){if(!ouverte||calme&&calme.matches||!p&&!t){vol=Math.max(0,vol-1);solde();return}
 var n=p?Math.min(10,4+Math.round(p/10)):0,tot=n+(t||0),so=$('so').children,c=[ou(so[0].querySelector('svg')),ou(so[1].querySelector('svg'))],pas=0;eclat(o,14);
 for(var i=0;i<tot;i++)(function(i){var tk=i>=n,b=c[tk?1:0],a=Math.random()*6.3,d=22+Math.random()*38,x=o.x+Math.cos(a)*d,y=o.y+Math.sin(a)*d,de=i*55,tr=function(X,Y,z){return 'translate('+X+'px,'+Y+'px) scale('+z+')'};
  grain(tk?T:P,[{transform:tr(o.x,o.y,.3),opacity:0},{transform:tr(x,y,1.15),opacity:1,offset:.3,easing:'ease-in-out'},{transform:tr((x+b.x)/2+(i%2?34:-34),(y+b.y)/2,1),opacity:1,offset:.68,easing:'ease-in'},{transform:tr(b.x,b.y,.75),opacity:1}],{duration:820,delay:de,fill:'both',easing:'linear'});
  setTimeout(function(){if(tk)aff.t++;else{var v=Math.round(p*(i+1)/n);aff.p+=v-pas;pas=v}var e=$('so').children[tk?1:0];if(!e)return;e.querySelector('b').textContent=tk?aff.t:aff.p;anime(e,[{transform:'scale(1.22)'},{transform:'none'}],200)},820+de)})(i);
 setTimeout(function(){vol=Math.max(0,vol-1);solde()},900+tot*55)}
function fait(nom,corps,suite,rate){if(occupe)return false;occupe=true;rpc(nom,corps).then(function(e){occupe=false;recu(e);if(suite)suite(e)},function(){occupe=false;dit('Pas de connexion');if(rate)rate()});return true}
/* un seul cadeau par couple : pour l'autre, l'animation rejoue une fois sans rien regagner */
/* coffre de la semaine : un lot tiré par le serveur {p: pièces, t: ticket, a: article} (quetes-6-coffre.sql) */
function vigA(a){if(!a)return IMG('coffre',1);if(a.photo)return '<img src="assets/'+a.photo+'.webp" alt="">';if(a.ban)return window.yamBannieres.vignette(a.ban);if(a.mur)return window.yamPapiers.vignette(window.yamPapiers.liste.filter(function(p){return p.id===a.mur})[0]);return '<img src="assets/'+a.img+'.webp" alt="">'}
function lotC(x,qui,j){if(!x)return;var a=x.a&&window.yamArticles&&window.yamArticles.par[x.a],n=x.a?(a?(a.ban?'Bannière ':a.mur?'Papier peint ':'')+(a.long||a.nom):'Un cadeau'):x.t?'1 ticket':x.p+' pièces';voirF('<div class="lot gagne'+(a&&a.ban?' long':'')+'">'+(x.a?vigA(a):x.t?T:P)+'</div><h2>'+n+'</h2>'+(qui||x.a?'<p>'+(qui?(j?'Cadeau':'Coffre')+' ouvert par '+qui:(a&&a.ban?'À mettre depuis la boutique':a&&a.ten?'À porter depuis la Maison':'À poser depuis la Maison'))+'</p>':'')+'<div class="bt"><button data-b="non">Super</button></div>','lot');setTimeout(function(){if(ouv==='lot')eclat(ou($('f').querySelector('.lot')),26,1.5)},260)}
/* pas encore gagné, ou déjà ouvert : la fiche dit comment l'avoir et ce qu'il contient */
function ficheCadeau(g){if(!S)return;var s=g==='s',l=s?sem():jour(),n=l.filter(function(c){return c.fini}).length,z=l.length,pris=cadeau(g)==='pris',h='',i;if(!z)return;
 for(i=0;i<z;i++)h+='<i class="'+(i<n?'ok':'')+'">'+(i<n?ic(I.ok):'')+'</i>';
 voirF('<div class="lot">'+IMG(s?'coffre':'cadeau',pris)+'</div><h2>'+(pris?(s?'Coffre ouvert':'Cadeau ouvert'):n+' quête'+(n>1?'s':'')+' sur '+z)+'</h2>'+(pris?'<p>Le prochain arrive '+(s?'lundi':'demain')+'</p>':'<div class="rds">'+h+'</div><p>Finissez les '+z+' quêtes '+(s?'de la semaine':'du jour')+' à deux</p><p class="gn">'+(!s?(S.cadeau_lot===undefined?P+'15 pièces':'Des pièces ou un ticket'):S.coffre_lot===undefined?P+'30 pièces':'Des pièces, un ticket, un objet ou une tenue')+'</p>')+'<div class="bt"><button data-b="non">Fermer</button></div>','cad')}
function ouvreCadeau(g){if(cadeau(g)!=='pret')return ficheCadeau(g);var n=15,jourC=g==='s'?S.lundi:S.jour,deLui=function(){var v=vu();v['cad'+g]=jourC;garde(v);if(g==='s')lotC(S.coffre_lot,NOM);else if(S.cadeau_lot)lotC(S.cadeau_lot,NOM,1);else gagne(P+'+'+n+' par '+NOM);tout()};
 if((g==='s'?S.coffre:S.cadeau)==='autre'){deLui();return}
 if(occupe)return;
 /* le cadeau s'agite, puis s'ouvre sur le lot */
 var t0=Date.now(),lache=function(){vol=Math.max(0,vol-1);if(ouv==='ouvre')ferme();solde()};vol++;voirF('<div class="lot secoue">'+IMG(g==='s'?'coffre':'cadeau',0)+'</div>','ouvre');
 fait('quetes_cadeau',{p_genre:g},function(e){if(!e.ok){lache();if((g==='s'?S.coffre:S.cadeau)==='autre')deLui();return}
  setTimeout(function(){if(!ouverte){vol=Math.max(0,vol-1);return}gain={p:e.gain_pieces||0,t:e.gain_tickets||0};lotC({p:e.gain_pieces,t:e.gain_tickets,a:e.gain_article})},Math.max(0,900-(Date.now()-t0)));
  if(e.gain_article&&window.yamBoutique)window.yamBoutique.charger().catch(function(){})},lache)}
function recupere(i,el){if(occupe)return;var d=D[i],k=d[5],o=ou(el&&el.querySelector('.gr')),rate=function(){vol=Math.max(0,vol-1);solde()};vol++;anime(el,[{transform:'none'},{transform:'scale(.95)'},{transform:'scale(1.02)'},{transform:'none'}],260);
 fait('quetes_defi',{p_defi:d[0]},function(e){if(!e.ok){rate();return}if(e.gain_objet){rate();eclat(o,14);ficheD(i,1);setTimeout(function(){eclat(ou($('f').querySelector('.lot')),26,1.5)},260);return}
  gagne(e.gain_tickets?T+'+1':P+'+'+e.gain_pieces,o);vole(o,e.gain_pieces,e.gain_tickets)},rate)}
/* quêtes finies depuis la dernière visite de la page : animation, une fois */
function finies(){if(!ouverte||!S)return;var v=vu(),n=neufs();if(!n.length)return;n.forEach(function(c){frais[c.id]=1});clearTimeout(finF);finF=setTimeout(function(){frais={};tout()},1500);
 v.fin=(v.fin||[]).concat(n.map(function(c){return c.id}));garde(v);var p=0,t=0;n.forEach(function(c){if(c.t)t++;else p+=c.g});if(on===0&&n.some(function(c){return jour().indexOf(c)>=0}))neuf=nb()-1;
 if(p||t){if(!vol)aff={p:S.pieces,t:S.tickets};vol++;aff.p-=p;aff.t-=t}tout();var e=$('li').querySelector('[data-q="'+n[0].id+'"]'),o=ou(e&&e.querySelector('.px'));if(o.y>760||o.y<270)o={x:196,y:330};gagne((p?P+'+'+p:'')+(t?T+'+'+t:''),o);vole(o,p,t)}
function luDuo(){if(!S)return;var v=vu(),n=0;toutes().filter(att).forEach(function(c){var k=cleDuo(c);if(v.duo.indexOf(k)<0){v.duo.push(k);n++}});if(n)garde(v)}

/* serveur */
function recu(e){if(!e||!e.quetes)return;if(S&&S.partie===false&&e.partie&&S.jour===e.jour)dit('Partie à deux : +5 pièces');S=e;decal=Date.parse(e.maintenant)-Date.now();D.forEach(function(d){var x=(e.defis||{})[d[0]]||{};d[3]=+x.n||0;d[5]=+x.pris||0});
 if(ouverte){luDuo();tout();finies();if(typeof ouv==='number'){if(par(ouv))fiche(ouv);else ferme()}}accueil()}
var lu=0,demande=0;function charger(){if(!couple())return Promise.resolve(null);lu=Date.now();return rpc('quetes_etat').then(function(e){recu(e);return e})}
function relire(ms){if(demande)return;demande=setTimeout(function(){demande=0;if(!document.hidden)charger().catch(function(){})},ms)}
/* l'autre joue, confirme, ouvre un cadeau : relu en direct */
var ecoute='';function direct(){var id=couple();if(!id||ecoute===id||!window._yamRT)return;try{ecoute=id;var k=window._yamRT.channel('quetes_'+id),f=function(){relire(ouverte?500:3000)};
 ['couple_actions','quetes_tirages','quetes_periodes','quetes_confirmes'].forEach(function(t){k.on('postgres_changes',{event:'*',schema:'public',table:t,filter:'couple_id=eq.'+id},f)});k.subscribe()}catch(e){ecoute=''}}
var prete='',essais=0;function demarre(){var u=moi(),c=u&&u.couple_id;if(!c)return essais++<40&&setTimeout(demarre,500);if(prete!==u.id){prete=u.id;S=null;accueil();charger().catch(function(){});setTimeout(construire,3000)}direct()}
document.addEventListener('yam:rt_ready',function(){essais=0;demarre()});
document.addEventListener('visibilitychange',function(){if(!document.hidden&&couple()){essais=0;demarre();if(Date.now()-lu>5000)charger().catch(function(){})}});
document.addEventListener('yam:reprise',function(){if(couple()&&Date.now()-lu>3000)charger().catch(function(){})});
setInterval(function(){if(document.hidden||!couple())return;if(S&&Date.now()+decal>Date.parse(S.minuit)&&Date.now()-lu>30000||Date.now()-lu>300000)charger().catch(function(){});else if(ouverte)duree()},30000);

/* Accueil : cinq points, pastille (paquet = cadeau à ouvrir, deux personnes = l'autre attend), bulle de la patate */
function pretA(){return S&&(pleins(jour())&&!S.cadeau||pleins(sem())&&!S.coffre)}
function attendA(){var v=vu();return S?toutes().filter(function(c){return att(c)&&v.duo.indexOf(cleDuo(c))<0})[0]:null}
function accueil(){var b=document.getElementById('homeQuetes');if(!b)return;var p=document.getElementById('homeQuetesPts'),t=document.getElementById('homeQuetesNt'),n=nb(),h='';
 for(var i=0;i<jour().length;i++)h+='<i class="'+(i<n?'ok':'')+'"></i>';p.innerHTML=h;p.hidden=!S||pleins(jour());
 var g=pretA()||prets()>0,a=g?null:attendA();t.hidden=!g&&!a;t.innerHTML=g?PAQ:DUO;b.setAttribute('aria-label',S?'Quêtes, '+n+' sur '+jour().length+(g?(pretA()?', cadeau à ouvrir':', récompense à récupérer'):a?', à toi':''):'Quêtes')}
function bulle(libre){var b=document.querySelector('.gh-bubble'),t=null;if(libre&&S){gens();var u=moi()||{},nom=u.partner_pseudo||'Ta moitié',a;
  if(pretA())t='Tout est fini ! Votre cadeau vous attend.';else if((a=attendA()))t=a.attend?(a.attend.type==='photo'?nom+" t'a envoyé une photo. Viens voir !":nom+" t'a écrit. Viens voir !"):nom+' a fait sa part : '+q0(a)[2].toLowerCase()+'. À toi !'}
 if(b)b.classList.toggle('hq',!!t);return t}
function besoin(n){var e=document.getElementById('homeBesoin'),x=BESOINS[n],b=document.getElementById('homeMaisonBtn');if(!e||e.dataset.n===(n||''))return;e.dataset.n=n||'';e.hidden=!x;if(x){e.style.background=x[2];e.innerHTML='<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true">'+x[1]+'</svg>'}if(b)b.setAttribute('aria-label','Maison de la patate'+(x?', '+x[3]:''))}

/* ouverture */
function taille(){if(!hote)return;var h=document.getElementById('yamMainHeader'),y=h?Math.round(h.getBoundingClientRect().bottom):54,k=innerWidth/393,t=$('t');if(y<=0)y=113;document.documentElement.style.setProperty('--yq-y',y+'px');if(innerWidth>500)k=yamEchelleLarge(y);
 hote.style.top=y+'px';t.style.transform='scale('+k+')';t.style.left=(innerWidth-393*k)/2+'px';t.style.top=-113*k+'px';t.style.height=((innerHeight-y)/k+113)+'px';t.dataset.n=document.documentElement.getAttribute('data-theme')==='dark'?1:0}
/* construite cachée peu après le démarrage, pour s'ouvrir d'un coup */
function construire(){if(hote)return;hote=document.createElement('div');hote.id='yamQuetes';hote.hidden=true;racine=hote.attachShadow({mode:'open'});racine.innerHTML='<link rel="stylesheet" href="css/quetes.css">'+CORPS;
 /* invisible tant que la feuille de style n'est pas là (sinon les icônes, sans taille, remplissent l'écran) */
 hote.style.visibility='hidden';var l=racine.querySelector('link');l.onload=l.onerror=function(){hote.style.visibility=''};
 document.body.appendChild(hote);
 yamGardeDefile(hote,['li','f','tx']);
 $('v').addEventListener('click',function(e){if(e.target===this){ferme();return}var b=e.target.closest('[data-b]');if(!b)return;var k=b.dataset.b,c=typeof ouv==='number'?par(ouv):typeof ouv==='string'&&ouv[0]==='e'?par(+ouv.slice(1)):null;
  if(k==='passe'){var o=ou(b),rate=function(){vol=Math.max(0,vol-1);solde()};if(occupe)return;vol++;fait('quetes_passe',{},function(r){ferme();if(r.gain_pieces){gagne(P+'+'+r.gain_pieces);vole(o,r.gain_pieces,0)}else rate()},rate);return}
  if(k==='non'||!c){ferme();return}
  if(k==='env')envoyer(c);else if(k==='va')aller(c);else if(k==='voir'){ferme();fermer();onglet('messages')}
  else if(k==='conf'){ouv='x';fait('quetes_confirmer',{p_id:c.id},ferme)}
  else if(k==='chg'){ouv='x';fait('quetes_changer',{p_id:c.id},function(r){ferme();if(!r.ok)dit(r.raison==='deja'?'Déjà changé aujourd’hui':'Quête déjà commencée')})}});
 $('e').addEventListener('click',function(e){var go=e.target.closest('[data-go]');if(go){var w=par(+go.dataset.go);if(w)aller(w);return}if(e.target.closest('[data-jeux]')){if(!S.partie){fermer();LIEUX.jeux()}return}
  var b=e.target.closest('button');if(!b){if(e.target.closest('.pc')){ficheV();return}var z=e.target.closest('.c.d');if(!z)return;if(dr(D[+z.dataset.d]))recupere(+z.dataset.d,z);else ficheD(+z.dataset.d);return}
  if(b.id==='ret'){fermer();return}if(b.id==='cad'){ouvreCadeau(on===1?'s':'j');return}
  if(b.dataset.o){var de=on;on=+b.dataset.o;if(de===on)return;$('li').scrollTop=0;tout();entree(de)}else if(b.dataset.r)recupere(+b.dataset.r,b.closest('.c'));else if(b.dataset.v)ficheV();else if(b.dataset.q)fiche(+b.dataset.q)})}
function ouvrir(o,id){if(!hote)construire();ouverte=true;on=o||0;document.documentElement.setAttribute('data-yam-quetes','1');window.scrollTo(0,0);hote.hidden=false;taille();$('li').scrollTop=0;tout();entree();
 var suite=function(){if(!ouverte||!S)return;luDuo();finies();accueil();if(id&&par(id))fiche(id);else if(S.passe)ficheP()};if(S)suite();
 charger().then(function(){if(ouverte&&!ouv&&S&&S.passe)ficheP()}).catch(function(){dit('Pas de connexion')});direct()}
/* Première entrée depuis le démarrage (session fraîche) : aller-retour interne sous voile comme le Journal (sinon iOS garde sa fenêtre décalée), et le voile reste jusqu'à ce que les quêtes soient relues et le style chargé, 3 s au plus.
   quoi() : ouvre la page ; appelée à la fin, avec les quêtes à jour */
var entre=0;function entrer(quoi){var w=window;if(w._yamBouncing||entre===1)return;if(entre||!w.yamVoile||!w.yamSwitchTab){quoi();return}
 entre=1;if(!hote)construire();var pret=0,fin=Date.now()+3000,l=racine.querySelector('link');charger().catch(function(){}).then(function(){pret=1});w.yamVoile(true);w.yamSwitchTab('home');
 (function att1(){if(w._yamBouncing||(!pret||!l.sheet)&&Date.now()<fin)return setTimeout(att1,50);entre=2;try{quoi()}catch(e){console.warn('[quetes]',e&&e.message)}requestAnimationFrame(function(){requestAnimationFrame(function(){w.yamVoile(false)})})})()}
function fermer(){if(!ouverte)return;ouverte=false;ferme();vol=0;frais={};$('fx').innerHTML='';hote.hidden=true;document.documentElement.removeAttribute('data-yam-quetes');accueil()}
/* retour du téléphone ou glissement vers la droite : la fiche, puis la page */
function retour(){if(ouv)ferme();else fermer()}
document.addEventListener('click',function(e){if(!e.target.closest)return;if(e.target.closest('#homeQuetes')){entrer(function(){ouvrir(pretA()&&!(pleins(jour())&&!S.cadeau)?1:0)});return}
 if(e.target.closest('.gh-bubble.hq')&&!e.target.closest('button'))entrer(function(){var a=pretA()?null:attendA();ouvrir(a?(sem().indexOf(a)>=0?1:0):pretA()&&!(pleins(jour())&&!S.cadeau)?1:0,a&&a.id)})});
new MutationObserver(function(){var h=document.documentElement;if(!ouverte)return;if(h.hasAttribute('data-yam-settings')||(h.getAttribute('data-yam-tab')||'home')!=='home'){fermer();return}taille()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-yam-settings','data-yam-tab']});
addEventListener('resize',function(){if(ouverte)taille()});
window.yamQuetes={ouvrir:ouvrir,fermer:fermer,retour:retour,charger:charger,ouverte:function(){return ouverte},etat:function(){return S},bulle:bulle,besoin:besoin};
demarre();
})();
