// app-chaine-regles.js — règles de « À la chaîne » (Memory), sans affichage ni réseau (chargé avant app-duel.js)
// On refait la chaîne dans l'ordre, puis on ajoute une carte. Une erreur sort de la manche ; le dernier qui reste la gagne.
// Un tour = une seule écriture : les cartes touchées sont comptées sur le téléphone du joueur, puis envoyées ensemble.
// Quand la chaîne atteint 3, 6 puis 9 cartes, une fausse jumelle (dessin + PIEGE) d'une carte de la chaîne arrive : la toucher est une erreur.
// pl : dessin posé à chaque place (9, puis jusqu'à 12 avec les pièges) ; suite : la chaîne ; out : sortis de la manche ; totaux : manches gagnées.
(function(root){
  'use strict';
  var GAGNE=3,BOUGE=4,DESSINS=12,PIEGE=20,ARRIVE=[3,6,9];   // BOUGE : deux cartes échangent leur place toutes les 4 cartes ajoutées
  function melange(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
  function ev(S,o){o.id=(S.ev?S.ev.id:0)+1;o.u=Math.floor(Math.random()*1e6);o.t=S.tid;S.ev=o;S.tid++;return S;}
  function restent(S){return S.ordre.filter(function(p){return S.out.indexOf(p)<0;});}
  function apres(S,p){var o=S.ordre,i=o.indexOf(p);do{i=(i+1)%o.length;}while(S.out.indexOf(o[i])>=0);return o[i];}
  function aMain(S,p){return S.phase==='jeu'&&S.tour===p;}

  function donner(S,p){
    var d=[],i;for(i=0;i<DESSINS;i++)d.push(i);
    S.pl=melange(d).slice(0,9);S.suite=[];S.out=[];S.vis=[];S.gel=[];S.pouv={};S.pts={};S.ordre.forEach(function(q){S.pts[q]=0;S.pouv[q]=[];});
    S.tour=S.ordre.indexOf(p)>=0?p:S.ordre[Math.floor(Math.random()*S.ordre.length)];S.phase='jeu';return ev(S,{k:'donne'});
  }
  function ouvrir(S,seul){S.v=21;S.solo=!!seul;S.ordre=seul?[seul,'patate']:S.patate?['girl','boy','patate']:['girl','boy'];S.partie=(S.partie||0)+1;S.debut=Date.now();}
  function lancer(S,seul){
    if(S.phase!=='salon')return null;ouvrir(S,seul);
    S.totaux={};S.ordre.forEach(function(p){S.totaux[p]=0;});S.hist=[];S.depuis=0;return donner(S);
  }
  // Le nouveau venu part de la moyenne des manches gagnées
  function reprendre(S,seul,g){
    if(S.phase!=='salon')return null;S.patate=true;if(g.phase!=='manche')return lancer(S,seul);ouvrir(S,seul);
    var l=Object.keys(g.totaux),m=Math.floor(l.reduce(function(n,p){return n+g.totaux[p];},0)/l.length);
    S.totaux={};S.ordre.forEach(function(p){S.totaux[p]=p in g.totaux?g.totaux[p]:m;});S.hist=g.hist.slice();S.depuis=S.hist.length;return donner(S);
  }
  // Celui qui s'est trompé en dernier commence la manche suivante
  function suite(S){return S.phase==='manche'?donner(S,S.ev&&S.ev.p):null;}

  // l : toutes les cartes touchées pendant le tour, dans l'ordre. Juste : la dernière s'ajoute. Fausse : la dernière est l'erreur.
  function jouer(S,p,l){
    if(!aMain(S,p)||!l.length)return null;var n=S.suite.length,i;
    for(i=0;i<l.length;i++){if(S.pl.indexOf(l[i])<0)return null;if(i<n&&l[i]!==S.suite[i])return i===l.length-1?faute(S,p,l,S.suite[i]):null;}
    if(l.length!==n+1)return null;
    if(l[n]>=PIEGE)return faute(S,p,l,l[n]-PIEGE);
    var e={k:'ajout',p:p,l:l};S.suite.push(l[n]);
    if(S.suite.length%BOUGE===0){var c=S.pl.length,a=Math.floor(Math.random()*c),b=(a+1+Math.floor(Math.random()*(c-1)))%c,t=S.pl[a];S.pl[a]=S.pl[b];S.pl[b]=t;e.bouge=[a,b];}
    if(ARRIVE.indexOf(S.suite.length)>=0)e.arrive=pieger(S);
    S.tour=apres(S,p);return ev(S,e);
  }
  // La vraie et la fausse se séparent : l'une garde la place, l'autre prend la nouvelle, au hasard
  function pieger(S){
    var l=S.suite.filter(function(k){return S.pl.indexOf(k+PIEGE)<0;});if(!l.length)return null;
    var k=l[Math.floor(Math.random()*l.length)],t=k+PIEGE;if(Math.random()<.5)S.pl.push(t);else{S.pl[S.pl.indexOf(k)]=t;S.pl.push(k);}return t;
  }
  function faute(S,p,l,bon){
    var e={k:'faute',p:p,l:l,bon:bon,temps:!l.length,piege:l[l.length-1]>=PIEGE},r;S.out.push(p);r=restent(S);
    if(r.length>1)S.tour=apres(S,p);
    else{S.pts[r[0]]=1;S.totaux[r[0]]++;S.hist.push(S.pts);S.tour=null;e.fin=true;S.phase=S.totaux[r[0]]>=GAGNE?'fin':'manche';}
    return ev(S,e);
  }
  function expirer(S,p,tid){return S.tid===tid&&aMain(S,p)?faute(S,p,[],null):null;}
  // La patate est sûre d'elle jusqu'à 3 cartes, puis un peu moins à chaque carte
  function robot(S){
    var p='patate',n=S.suite.length;if(!aMain(S,p))return null;var l=S.suite.slice();
    if(n>3&&Math.random()<Math.min(.5,.04*(n-3))){var i=1+Math.floor(Math.random()*(n-1)),x=l[i]+PIEGE;l=l.slice(0,i);if(S.pl.indexOf(x)<0){var w=S.pl.filter(function(k){return k!==S.suite[i];});x=w[Math.floor(Math.random()*w.length)];}l.push(x);return jouer(S,p,l);}
    var v=S.pl.filter(function(k){return k<PIEGE;});l.push(v[Math.floor(Math.random()*v.length)]);return jouer(S,p,l);
  }
  var api={GAGNE:GAGNE,PIEGE:PIEGE,peutJouer:aMain,lancer:lancer,reprendre:reprendre,suite:suite,jouer:jouer,expirer:expirer,robot:robot};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChaineRegles=api;
})(typeof window!=='undefined'?window:this);
