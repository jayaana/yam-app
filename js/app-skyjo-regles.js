// app-skyjo-regles.js — règles de Skyjo, sans affichage ni réseau (chargé avant app-skyjo.js)
// Une carte = un numéro de 0 à 149, valeur lue dans SkyjoRegles.V : l'état échangé entre téléphones reste petit.
// Chaque action reçoit l'état et le renvoie modifié, ou null si elle n'est plus possible.
// Grille : 12 places, 4 par ligne (colonne = place % 4) ; null = carte retirée.
(function(root){
  'use strict';
  var V=[],LIMITE=100;
  (function(){function met(v,n){while(n--)V.push(v);}met(-2,5);met(-1,10);met(0,15);for(var v=1;v<=12;v++)met(v,10);})();

  function melange(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
  function hasard(l){return l[Math.floor(Math.random()*l.length)];}
  function apres(S,p){return S.ordre[(S.ordre.indexOf(p)+1)%S.ordre.length];}
  function autres(S,p){var k=S.ordre.indexOf(p);return S.ordre.slice(k+1).concat(S.ordre.slice(0,k));}
  function cachees(S,p){var r=[];S.mains[p].forEach(function(id,i){if(id!==null&&!S.vis[p][i])r.push(i);});return r;}
  function places(S,p){var r=[];S.mains[p].forEach(function(id,i){if(id!==null)r.push(i);});return r;}
  function visibles(S,p){return S.vis[p].reduce(function(n,v){return n+v;},0);}
  function points(S,p){return S.mains[p].reduce(function(n,id,i){return n+(id!==null&&S.vis[p][i]?V[id]:0);},0);}
  // u : deux téléphones peuvent créer le même numéro au même instant, u les distingue
  function ev(S,o){o.id=(S.ev?S.ev.id:0)+1;o.u=Math.floor(Math.random()*1e6);S.ev=o;return S;}

  function salon(patate){return{v:10,seq:1,phase:'salon',patate:!!patate,tid:1,ev:null,react:null,abandoned:false,abandonedBy:null};}

  function donner(S){
    var ids=melange(V.map(function(_,i){return i;}));S.mains={};S.vis={};
    S.ordre.forEach(function(p){S.mains[p]=ids.splice(0,12);S.vis[p]=[0,0,0,0,0,0,0,0,0,0,0,0];});
    S.def=[ids.pop()];S.pioche=ids;S.tenu=null;S.doit=false;S.fermeur=null;S.reste=0;S.double=null;S.tour=null;S.phase='depart';S.tid++;
    return ev(S,{k:'donne'});
  }
  function ouvrir(S,seul){S.solo=!!seul;S.ordre=seul?[seul,'patate']:S.patate?['girl','boy','patate']:['girl','boy'];S.partie=(S.partie||0)+1;S.debut=Date.now();}
  // seul : rôle du joueur qui joue sans son partenaire, contre la patate
  function lancer(S,seul){
    if(S.phase!=='salon')return null;ouvrir(S,seul);
    S.totaux={};S.ordre.forEach(function(p){S.totaux[p]=0;});S.hist=[];S.depuis=0;S.premier=null;return donner(S);
  }
  // g : partie commencée contre la patate, que l'autre rejoint (ou qui continue sans lui) à la manche suivante.
  // Le nouveau venu part de la moyenne des scores : à zéro, il serait sûr de gagner.
  function reprendre(S,seul,g){
    if(S.phase!=='salon')return null;S.patate=true;if(g.phase!=='manche')return lancer(S,seul);ouvrir(S,seul);
    var l=Object.keys(g.totaux),m=Math.round(l.reduce(function(n,p){return n+g.totaux[p];},0)/l.length);
    S.totaux={};S.ordre.forEach(function(p){S.totaux[p]=p in g.totaux?g.totaux[p]:m;});
    S.hist=g.hist.slice();S.depuis=S.hist.length;S.premier=g.premier;return donner(S);
  }
  function suite(S){return S.phase==='manche'?donner(S):null;}
  function rejouer(S){if(S.phase!=='fin')return null;S.phase='salon';S.tid++;S.ev=null;return S;}
  function inviter(S,oui){if(S.phase!=='salon'||S.patate===oui)return null;S.patate=oui;return S;}

  // Trois cartes identiques visibles dans une colonne : elles partent sur la défausse
  function colonne(S,p,e){
    for(var c=0;c<4;c++){var l=[c,c+4,c+8],m=S.mains[p];
      if(l.every(function(i){return m[i]!==null&&S.vis[p][i]&&V[m[i]]===V[m[c]];})){e.col=c;e.cartes=l.map(function(i){return m[i];});l.forEach(function(i){S.def.push(m[i]);m[i]=null;S.vis[p][i]=0;});return;}}
  }
  function finTour(S,p,e){
    colonne(S,p,e);S.tid++;
    if(S.fermeur)S.reste--;else if(!cachees(S,p).length){S.fermeur=p;S.reste=S.ordre.length-1;e.ferme=true;}
    if(S.fermeur&&S.reste<=0)compter(S,e);else S.tour=apres(S,p);
    return ev(S,e);
  }
  // Fin de manche : tout est retourné ; celui qui a fermé double ses points s'il n'est pas seul au plus bas (jamais un score négatif)
  function compter(S,e){
    var t={};e.fin=true;S.ordre.forEach(function(p){S.mains[p].forEach(function(id,i){if(id!==null)S.vis[p][i]=1;});t[p]=points(S,p);});
    var f=S.fermeur;if(t[f]>0&&autres(S,f).some(function(p){return t[p]<=t[f];})){t[f]*=2;S.double=f;}
    S.ordre.forEach(function(p){S.totaux[p]+=t[p];});S.hist.push(t);S.premier=f;S.tour=null;
    S.phase=S.ordre.some(function(p){return S.totaux[p]>=LIMITE;})?'fin':'manche';
  }

  function retourner(S,p,i){
    if(!S.mains||S.mains[p][i]===null||S.mains[p][i]===undefined||S.vis[p][i])return null;
    if(S.phase==='depart'){
      if(visibles(S,p)>=2)return null;S.vis[p][i]=1;ev(S,{k:'vue',p:p,l:[i]});return debuter(S);
    }
    if(S.phase!=='jeu'||S.tour!==p||!S.doit)return null;
    S.vis[p][i]=1;S.doit=false;return finTour(S,p,{k:'vue',p:p,l:[i]});
  }
  // Tout le monde a retourné deux cartes : le plus haut total commence la première manche, puis celui qui a fermé la précédente
  function debuter(S){
    if(S.ordre.some(function(p){return visibles(S,p)<2;}))return S;
    S.phase='jeu';S.tid++;S.tour=S.premier&&S.ordre.indexOf(S.premier)>=0?S.premier:S.ordre.slice().sort(function(a,b){return points(S,b)-points(S,a);})[0];return S;
  }
  function prendre(S,p,de){
    if(S.phase!=='jeu'||S.tour!==p||S.tenu||S.doit)return null;
    var l=de==='def'?S.def:S.pioche;if(!l.length)return null;
    var id=l.pop();S.tenu={p:p,id:id,de:de==='def'?'def':'pioche'};S.tid++;
    if(!S.pioche.length&&S.def.length>1){var h=S.def.pop();S.pioche=melange(S.def);S.def=[h];}
    return ev(S,{k:'prend',p:p,de:S.tenu.de,c:id});
  }
  function echanger(S,p,i){
    if(S.phase!=='jeu'||S.tour!==p||!S.tenu||S.mains[p][i]===null||S.mains[p][i]===undefined)return null;
    var o=S.mains[p][i],c=S.tenu.id;S.mains[p][i]=c;S.vis[p][i]=1;S.def.push(o);S.tenu=null;
    return finTour(S,p,{k:'change',p:p,i:i,c:c,o:o});
  }
  function jeter(S,p){
    if(S.phase!=='jeu'||S.tour!==p||!S.tenu||S.tenu.de!=='pioche')return null;
    var c=S.tenu.id;S.def.push(c);S.tenu=null;S.doit=true;S.tid++;return ev(S,{k:'jette',p:p,c:c});
  }
  // Temps écoulé : le coup le plus neutre à la place du joueur
  function expirer(S,p,tid){
    if(S.tid!==tid)return null;var h=S.mains?melange(cachees(S,p)):[];
    if(S.phase==='depart'){var n=2-visibles(S,p);if(n<=0)return null;h=h.slice(0,n);h.forEach(function(i){S.vis[p][i]=1;});ev(S,{k:'vue',p:p,l:h,temps:1});return debuter(S);}
    if(S.phase!=='jeu'||S.tour!==p)return null;var r;
    if(S.doit)r=retourner(S,p,h[0]);
    else if(S.tenu&&S.tenu.de==='def')r=echanger(S,p,h.length?h[0]:places(S,p)[0]);
    else{if(!S.tenu){if(!prendre(S,p,'pioche'))return null;S.ev.id--;}var c=S.tenu.id;S.def.push(c);S.tenu=null;S.vis[p][h[0]]=1;r=finTour(S,p,{k:'passe',p:p,c:c,l:[h[0]]});}
    if(r)r.ev.temps=1;return r;
  }

  // ── La patate : elle ne regarde jamais les cartes cachées, elle les estime à 5 ──
  var MOY=5;
  function estime(S,p){return S.mains[p].reduce(function(n,id,i){return n+(id===null?0:S.vis[p][i]?V[id]:MOY);},0);}
  function meilleure(S,p,v,seulVues){
    var b=null,cach=cachees(S,p),min=Math.min.apply(0,autres(S,p).map(function(q){return estime(S,q);})),tot=estime(S,p);
    places(S,p).forEach(function(i){
      var vu=S.vis[p][i];if(seulVues&&!vu)return;
      var cur=vu?V[S.mains[p][i]]:MOY,c=[i%4,i%4+4,i%4+8].filter(function(k){return k!==i;}).map(function(k){var id=S.mains[p][k];return id!==null&&S.vis[p][k]?V[id]:null;});
      var g=cur-v,pareil=c.filter(function(x){return x===v;}).length;
      if(pareil===2)g=cur+2*v;else if(pareil===1&&v>0)g+=v*.35+.6;
      if(vu&&c.indexOf(cur)>=0&&cur>0&&pareil<2)g-=cur*.5;
      if(!S.fermeur&&cach.length===1&&!vu&&tot-g>=min-1)g-=14;
      if(!b||g>b.g)b={i:i,g:g};
    });
    return b;
  }
  function robot(S){
    var p='patate';
    if(S.phase==='depart')return visibles(S,p)<2?retourner(S,p,hasard(cachees(S,p))):null;
    if(S.phase!=='jeu'||S.tour!==p)return null;
    if(S.doit)return retourner(S,p,aVoir(S,p));
    if(!S.tenu){var t=S.def.length?meilleure(S,p,V[S.def[S.def.length-1]]):null;return prendre(S,p,t&&t.g>=3?'def':'pioche')||prendre(S,p,'def');}
    var b=meilleure(S,p,V[S.tenu.id]);if(S.tenu.de==='def'||b.g>=1.5)return echanger(S,p,b.i);
    // une seule carte cachée et un total trop haut : plutôt changer une carte visible que finir la manche
    if(!S.fermeur&&cachees(S,p).length===1&&estime(S,p)>=Math.min.apply(0,autres(S,p).map(function(q){return estime(S,q);}))){var w=meilleure(S,p,V[S.tenu.id],true);if(w&&w.g>-4)return echanger(S,p,w.i);}
    return jeter(S,p);
  }
  function aVoir(S,p){
    var h=cachees(S,p),d=h.filter(function(i){var c=[i%4,i%4+4,i%4+8].filter(function(k){return k!==i;}).map(function(k){return S.mains[p][k]!==null&&S.vis[p][k]?V[S.mains[p][k]]:null;});return c[0]!==null&&c[0]===c[1]&&c[0]>0;});
    return hasard(d.length?d:h);
  }
  function peutJouer(S,p){return S.phase==='depart'?visibles(S,p)<2:S.phase==='jeu'&&S.tour===p;}
  var api={V:V,LIMITE:LIMITE,apres:apres,autres:autres,cachees:cachees,visibles:visibles,points:points,peutJouer:peutJouer,salon:salon,lancer:lancer,reprendre:reprendre,suite:suite,rejouer:rejouer,inviter:inviter,retourner:retourner,prendre:prendre,echanger:echanger,jeter:jeter,expirer:expirer,robot:robot};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SkyjoRegles=api;
})(typeof window!=='undefined'?window:this);
