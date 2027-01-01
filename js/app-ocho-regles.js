// app-ocho-regles.js — règles d'Ocho, sans affichage ni réseau (chargé avant app-ocho.js)
// Une carte = un numéro de 0 à 111, lu dans OchoRegles.C : l'état échangé entre téléphones reste minuscule.
// Chaque action reçoit l'état et le renvoie modifié, ou null si elle n'est plus possible.
(function(root){
  'use strict';
  var COUL=['heart','diamond','club','spade'], VAL=['A','2','3','4','5','6','7','9','10','+1','+2','block'];
  var C=[], MANCHES=6, MAIN=7;
  COUL.forEach(function(s){VAL.forEach(function(v){C.push({s:s,v:v},{s:s,v:v});});});
  for(var i=0;i<4;i++)C.push({s:'wild',v:'8'});
  for(i=0;i<4;i++)C.push({s:'swap',v:'swap'});
  COUL.forEach(function(s){C.push({s:s,v:'rev'},{s:s,v:'rev'});});   // inversion du sens

  function melange(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
  function dessus(S){return S.def[S.def.length-1];}
  function jouable(S,id){var c=C[id],t=C[dessus(S)];return c.s==='wild'||c.s==='swap'||c.s===S.col||c.v===t.v;}
  function jouables(S,p){return S.mains[p].filter(function(id){return jouable(S,id);});}
  // sens : 1 = aiguilles d'une montre, -1 = inversé ; les places à table (autres) ne bougent jamais
  function apres(S,p,n){var l=S.ordre.length;return S.ordre[(S.ordre.indexOf(p)+(n||1)*(S.sens||1)+2*l)%l];}
  function autres(S,p){var k=S.ordre.indexOf(p);return S.ordre.slice(k+1).concat(S.ordre.slice(0,k));}
  function rang(id){return id<96?id:id<104?id+100:COUL.indexOf(C[id].s)*24+23.5+(id%2)/4;}
  function trier(m){return m.slice().sort(function(a,b){return rang(a)-rang(b);});}

  function tire(S,p,n){
    var pris=0;
    for(var i=0;i<n;i++){
      if(!S.pioche.length){var h=S.def.pop();S.pioche=melange(S.def);S.def=[h];}
      if(!S.pioche.length)break;
      S.mains[p].push(S.pioche.pop());pris++;
    }
    return pris;
  }
  // « un » : depuis quand un joueur n'a plus qu'une carte ; « dit » : il l'a annoncé
  function veille(S){S.ordre.forEach(function(p){if(S.mains[p].length!==1){delete S.un[p];delete S.dit[p];}else if(!S.un[p])S.un[p]=S.tid;});return S;}
  function tourA(S,p){S.tour=p;S.pris=false;S.tid++;}
  function ev(S,o){o.id=(S.ev?S.ev.id:0)+1;o.u=Math.floor(Math.random()*1e6);S.ev=o;}   // u : distingue deux évènements créés au même instant par les deux téléphones

  function salon(patate){return{v:3,seq:1,phase:'salon',patate:!!patate,tid:1,ev:null,react:null,abandoned:false,abandonedBy:null};}

  function donner(S,premier){
    var ids=melange(C.map(function(_,i){return i;})),p,k;
    S.mains={};S.ordre.forEach(function(q){S.mains[q]=[];});
    for(k=0;k<MAIN;k++)S.ordre.forEach(function(q){S.mains[q].push(ids.pop());});
    for(p=ids.length-1;p>=0;p--)if(/^(\d+|A)$/.test(C[ids[p]].v)&&C[ids[p]].s!=='wild')break;
    S.def=ids.splice(p,1);S.pioche=ids;S.col=C[S.def[0]].s;S.un={};S.dit={};S.gagnant=null;S.sens=1;S.phase='jeu';
    tourA(S,premier);ev(S,{k:'donne'});
    return S;
  }
  // seul : rôle du joueur qui joue sans son partenaire, contre la patate
  function lancer(S,seul){
    if(S.phase!=='salon')return null;
    S.solo=!!seul;S.ordre=seul?[seul,'patate']:S.patate?['girl','boy','patate']:['girl','boy'];S.victoires={};S.ordre.forEach(function(p){S.victoires[p]=0;});S.hist=[];S.depuis=0;S.partie=(S.partie||0)+1;S.debut=Date.now();
    return donner(S,S.ordre[Math.random()<.5?0:1]);
  }
  // g : partie commencée contre la patate, que l'autre rejoint (ou qui continue sans lui) à la manche suivante, scores gardés
  function reprendre(S,seul,g){
    if(S.phase!=='salon')return null;S.patate=true;if(g.phase!=='manche')return lancer(S,seul);
    S.solo=!!seul;S.ordre=seul?[seul,'patate']:['girl','boy','patate'];S.victoires={};S.ordre.forEach(function(p){S.victoires[p]=g.victoires[p]||0;});
    S.hist=g.hist.slice();S.depuis=S.hist.length;S.partie=(S.partie||0)+1;S.debut=Date.now();return donner(S,g.gagnant);
  }
  function suite(S){return S.phase==='manche'?donner(S,S.gagnant):null;}
  function rejouer(S){if(S.phase!=='fin')return null;S.phase='salon';S.tid++;S.ev=null;return S;}
  function inviter(S,oui){if(S.phase!=='salon'||S.patate===oui)return null;S.patate=oui;return S;}

  function poser(S,p,id,col,cible){
    if(S.phase!=='jeu'||S.tour!==p)return null;
    var m=S.mains[p],k=m.indexOf(id),c=C[id];if(k<0||!jouable(S,id))return null;
    m.splice(k,1);S.def.push(id);
    if(c.s==='wild')S.col=COUL.indexOf(col)>=0?col:COUL[0];else if(c.s!=='swap')S.col=c.s;   // l'échange garde la couleur en cours
    var e={k:'pose',p:p,c:id,col:S.col},a=apres(S,p);
    if(!m.length){
      S.victoires[p]++;S.hist.push(p);S.gagnant=p;S.phase=S.hist.length>=MANCHES?'fin':'manche';S.tid++;S.pris=false;ev(S,e);
      return veille(S);
    }
    if(c.v==='+1'||c.v==='+2'){e.cible=a;e.n=tire(S,a,+c.v);tourA(S,a);}
    else if(c.v==='block'){e.cible=a;tourA(S,apres(S,p,2));}
    else if(c.v==='rev'){S.sens=-(S.sens||1);tourA(S,S.ordre.length>2?apres(S,p):p);}   // à deux : on rejoue
    else if(c.v==='swap'){if(S.ordre.indexOf(cible)<0||cible===p)cible=a;e.cible=cible;var t=S.mains[p];S.mains[p]=S.mains[cible];S.mains[cible]=t;delete S.un[p];delete S.un[cible];delete S.dit[p];delete S.dit[cible];tourA(S,a);}
    else tourA(S,a);
    ev(S,e);return veille(S);
  }
  function piocher(S,p){
    if(S.phase!=='jeu'||S.tour!==p||S.pris)return null;
    var n=tire(S,p,1);ev(S,{k:'pioche',p:p,n:n});
    if(jouables(S,p).length){S.pris=true;S.tid++;}else tourA(S,apres(S,p));
    return veille(S);
  }
  function passer(S,p){if(S.phase!=='jeu'||S.tour!==p||!S.pris)return null;tourA(S,apres(S,p));ev(S,{k:'passe',p:p});return veille(S);}
  // temps écoulé : une carte piochée (sauf si c'est déjà fait), puis au suivant
  function expirer(S,p,tid){if(S.phase!=='jeu'||S.tour!==p||S.tid!==tid)return null;var n=S.pris?0:tire(S,p,1);ev(S,{k:'temps',p:p,n:n});tourA(S,apres(S,p));return veille(S);}
  function annoncer(S,p){if(S.phase!=='jeu'||S.mains[p].length!==1||S.dit[p])return null;S.dit[p]=1;ev(S,{k:'ocho',p:p});return S;}
  function contrer(S,p,cible){if(S.phase!=='jeu'||cible===p||S.mains[cible].length!==1||S.dit[cible])return null;ev(S,{k:'contre',p:p,cible:cible,n:tire(S,cible,1)});return veille(S);}

  function meilleure(S,p){var n={};S.mains[p].forEach(function(id){n[C[id].s]=(n[C[id].s]||0)+1;});return COUL.slice().sort(function(a,b){return(n[b]||0)-(n[a]||0);})[0];}
  // la patate : joue simplement, garde ses 8 pour plus tard, attaque quand le suivant est presque au bout
  function robot(S){
    var p='patate';if(S.phase!=='jeu'||S.tour!==p)return null;
    var l=jouables(S,p);if(!l.length)return S.pris?passer(S,p):piocher(S,p);
    var min=autres(S,p).sort(function(a,b){return S.mains[a].length-S.mains[b].length;})[0],presse=S.mains[apres(S,p)].length<=2;
    function note(id){var c=C[id];
      if(c.s==='swap')return S.mains[min].length<S.mains[p].length-2?60:1;
      if(c.s==='wild')return 5;
      if(c.v==='+2'||c.v==='+1'||c.v==='block'||c.v==='rev')return presse?50:20;
      return 30+S.mains[p].filter(function(x){return C[x].s===c.s;}).length;}
    l.sort(function(a,b){return note(b)-note(a);});
    return poser(S,p,l[0],meilleure(S,p),min);
  }
  var api={C:C,COUL:COUL,MANCHES:MANCHES,jouable:jouable,jouables:jouables,apres:apres,autres:autres,trier:trier,salon:salon,lancer:lancer,reprendre:reprendre,suite:suite,rejouer:rejouer,inviter:inviter,poser:poser,piocher:piocher,passer:passer,expirer:expirer,annoncer:annoncer,contrer:contrer,robot:robot,meilleure:meilleure};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.OchoRegles=api;
})(typeof window!=='undefined'?window:this);
