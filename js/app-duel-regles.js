// app-duel-regles.js — règles du Duel de Memory, sans affichage ni réseau (chargé avant app-duel.js)
// Chaque action reçoit l'état et le renvoie modifié, ou null si elle n'est plus possible.
// pl : carte posée à chaque place (null = gagnée) ; k : dessin de chaque carte (0 à 11 = paires, 12 à 14 = pouvoirs).
(function(root){
  'use strict';
  var PAIRES=12,OEIL=12,ECHANGE=13,GEL=14,MANCHES=3,RETIENT=.55;   // RETIENT : chance que la patate retienne une carte qu'elle voit

  function melange(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
  function hasard(l){return l[Math.floor(Math.random()*l.length)];}
  function apres(S,p){return S.ordre[(S.ordre.indexOf(p)+1)%S.ordre.length];}
  function autres(S,p){var k=S.ordre.indexOf(p);return S.ordre.slice(k+1).concat(S.ordre.slice(0,k));}
  function posees(S){return S.pl.filter(function(id){return id!==null;});}
  // u : deux téléphones peuvent créer le même numéro au même instant, u les distingue
  function ev(S,o){o.id=(S.ev?S.ev.id:0)+1;o.u=Math.floor(Math.random()*1e6);S.ev=o;S.tid++;return S;}

  function salon(patate){return{v:20,seq:1,phase:'salon',patate:!!patate,tid:1,ev:null,react:null,abandoned:false,abandonedBy:null};}

  // À deux : 20 cartes (7 paires et 3 pouvoirs). À trois : 30 cartes (12 paires et 3 pouvoirs).
  function donner(S){
    var d=[],n=S.ordre.length>2?12:7;for(var i=0;i<PAIRES;i++)d.push(i);
    d=melange(d).slice(0,n).concat([OEIL,ECHANGE,GEL]);S.k=melange(d.concat(d));S.pl=S.k.map(function(_,i){return i;});
    S.vis=[];S.mem=[];S.gel=[];S.chaine=0;S.pts={};S.pouv={};S.ordre.forEach(function(p){S.pts[p]=0;S.pouv[p]=[];});
    // la première manche commence au hasard, les suivantes par celui qui a le moins de points
    var bas=melange(S.ordre.slice()).sort(function(a,b){return S.totaux[a]-S.totaux[b];});
    S.tour=bas[0];S.phase='jeu';return ev(S,{k:'donne'});
  }
  function ouvrir(S,seul){S.solo=!!seul;S.ordre=seul?[seul,'patate']:S.patate?['girl','boy','patate']:['girl','boy'];S.partie=(S.partie||0)+1;S.debut=Date.now();}
  // seul : rôle du joueur qui joue sans son partenaire, contre la patate
  function lancer(S,seul){
    if(S.phase!=='salon')return null;ouvrir(S,seul);
    S.totaux={};S.ordre.forEach(function(p){S.totaux[p]=0;});S.hist=[];S.depuis=0;return donner(S);
  }
  // g : partie commencée contre la patate, que l'autre rejoint (ou qui continue sans lui) à la manche suivante.
  // Le nouveau venu part de la moyenne des scores, pour garder ses chances.
  function reprendre(S,seul,g){
    if(S.phase!=='salon')return null;S.patate=true;if(g.phase!=='manche')return lancer(S,seul);ouvrir(S,seul);
    var l=Object.keys(g.totaux),m=Math.round(l.reduce(function(n,p){return n+g.totaux[p];},0)/l.length);
    S.totaux={};S.ordre.forEach(function(p){S.totaux[p]=p in g.totaux?g.totaux[p]:m;});
    S.hist=g.hist.slice();S.depuis=S.hist.length;return donner(S);
  }
  function suite(S){return S.phase==='manche'?donner(S):null;}
  function rejouer(S){if(S.phase!=='fin')return null;S.phase='salon';S.tid++;S.ev=null;return S;}
  function inviter(S,oui){if(S.phase!=='salon'||S.patate===oui)return null;S.patate=oui;return S;}

  function aMain(S,p){return S.phase==='jeu'&&S.tour===p;}
  // La patate voit ce que tout le monde voit, et n'en retient qu'une partie
  function voit(S,l){if(S.ordre.indexOf('patate')<0)return;l.forEach(function(id){if(S.mem.indexOf(id)<0&&Math.random()<RETIENT)S.mem.push(id);});}
  // Au suivant ; un joueur gelé passe son tour et dégèle
  function suivant(S,e){
    var p=apres(S,S.tour),s=[];S.chaine=0;
    while(S.gel.indexOf(p)>=0){S.gel.splice(S.gel.indexOf(p),1);s.push(p);p=apres(S,p);}
    if(s.length)e.saute=s;S.tour=p;
  }
  function retourner(S,p,id){
    if(!aMain(S,p)||S.pl.indexOf(id)<0||S.vis.indexOf(id)>=0)return null;
    S.vis.push(id);if(S.vis.length<2)return ev(S,{k:'tourne',p:p,l:[id]});
    var l=S.vis,k=S.k[id],e={p:p,l:l};S.vis=[];
    if(k!==S.k[l[0]]){e.k='rate';voit(S,l);suivant(S,e);return ev(S,e);}
    S.chaine++;S.pts[p]+=S.chaine;e.k='paire';e.n=S.chaine;
    S.pl=S.pl.map(function(x){return l.indexOf(x)>=0?null:x;});S.mem=S.mem.filter(function(x){return l.indexOf(x)<0;});
    if(!posees(S).length){
      e.fin=true;S.gel=[];S.ordre.forEach(function(q){S.totaux[q]+=S.pts[q];});S.hist.push(S.pts);S.tour=null;S.phase=S.hist.length>=MANCHES?'fin':'manche';
    }else if(k>=PAIRES)S.pouv[p].push(k);
    return ev(S,e);
  }
  // Un pouvoir se joue au début de son tour ou entre deux paires, jamais avec une carte retournée
  function peutPouvoir(S,p,k){return aMain(S,p)&&!S.vis.length&&S.pouv[p].indexOf(k)>=0&&(k!==GEL||S.gel.indexOf(apres(S,p))<0);}
  function pouvoir(S,p,k,a,b){
    if(!peutPouvoir(S,p,k))return null;
    if(k!==GEL&&(a===b||S.pl.indexOf(a)<0||S.pl.indexOf(b)<0))return null;
    S.pouv[p].splice(S.pouv[p].indexOf(k),1);
    if(k===GEL){var q=apres(S,p);S.gel.push(q);return ev(S,{k:'gel',p:p,c:q});}
    if(k===OEIL){if(p==='patate')[a,b].forEach(function(x){if(S.mem.indexOf(x)<0)S.mem.push(x);});return ev(S,{k:'oeil',p:p,l:[a,b]});}
    var i=S.pl.indexOf(a),j=S.pl.indexOf(b);S.pl[i]=b;S.pl[j]=a;S.mem=S.mem.filter(function(x){return x!==a&&x!==b;});
    return ev(S,{k:'echange',p:p,l:[a,b]});
  }
  // Temps écoulé : la carte retournée se cache et le tour passe
  function expirer(S,p,tid){
    if(S.tid!==tid||!aMain(S,p))return null;
    var e={k:'passe',p:p,l:S.vis};voit(S,S.vis);S.vis=[];suivant(S,e);return ev(S,e);
  }

  // ── La patate : elle ne connaît que les cartes de sa mémoire ──
  function robot(S){
    var p='patate';if(!aMain(S,p))return null;
    var l=posees(S),su=S.mem.filter(function(x){return S.vis.indexOf(x)<0;}),inconnues=l.filter(function(x){return S.mem.indexOf(x)<0&&S.vis.indexOf(x)<0;}),i,j;
    if(S.vis.length){
      var m=su.filter(function(x){return S.k[x]===S.k[S.vis[0]];});
      return retourner(S,p,m.length?m[0]:hasard(inconnues.length?inconnues:su));
    }
    for(i=0;i<su.length;i++)for(j=0;j<i;j++)if(S.k[su[i]]===S.k[su[j]])return retourner(S,p,su[i]);
    var w=S.pouv[p].filter(function(k){return peutPouvoir(S,p,k)&&(k!==OEIL||inconnues.length>1)&&(k!==ECHANGE||l.length>5);});
    if(w.length&&Math.random()<.6){var k=w[0],c=melange((k===OEIL?inconnues:l).slice());return pouvoir(S,p,k,c[0],c[1]);}
    return retourner(S,p,hasard(inconnues.length?inconnues:su));
  }
  var api={PAIRES:PAIRES,OEIL:OEIL,ECHANGE:ECHANGE,GEL:GEL,MANCHES:MANCHES,apres:apres,autres:autres,posees:posees,peutJouer:aMain,peutPouvoir:peutPouvoir,salon:salon,lancer:lancer,reprendre:reprendre,suite:suite,rejouer:rejouer,inviter:inviter,retourner:retourner,pouvoir:pouvoir,expirer:expirer,robot:robot};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DuelRegles=api;
})(typeof window!=='undefined'?window:this);
