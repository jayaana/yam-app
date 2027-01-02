// app-duel.js — Memory : page commune et jeu « Les paires » ; « À la chaîne » (état jeu:'chaine') s'affiche par app-chaine.js
// Version 1 — Dépendances : app-core.js, app-account.js, app-multiplayer.js, app-duel-regles.js, app-chaine-regles.js, app-chaine.js ; style : css/ocho.css (classes oc- communes) puis css/duel.css
// Images : assets/duel/ (cartes, table), assets/ocho/ (réactions, patate).
// Performances : chaque carte est une image posée une fois puis seulement déplacée (transform) ;
// aucun SVG animé, aucune boucle requestAnimationFrame, aucun flou, rien ne tourne quand personne ne joue.
(function(){
  'use strict';
  // Règles du jeu en cours : « Les paires » par défaut, « À la chaîne » si l'état porte jeu:'chaine'
  var PA=window.DuelRegles,CH=window.ChaineRegles,R=Object.assign({},PA);
  function regles(s){return s&&s.jeu==='chaine'?CH:PA;}
  ['lancer','suite','peutJouer','expirer','robot'].forEach(function(f){R[f]=function(s){return regles(s)[f].apply(null,arguments);};});
  R.reprendre=function(s,seul,g){if(s.phase!=='salon')return null;s.jeu=g.jeu;return regles(s).reprendre(s,seul,g);};
  R.rejouer=function(s){s=PA.rejouer(s);if(s)s.v=20;return s;};
  R.choisir=function(s,j){if(s.phase!=='salon'||(s.jeu||'paires')===j)return null;s.jeu=j;return s;};
  var IMG='assets/ocho/',CARTES='assets/duel/',DOS=CARTES+'dos.webp',NOMS={12:'Regarder',13:'Échanger',14:'Geler'},W=393,DUREE=20000,TOUCHE=7000,VIT=.8;   // VIT : durée des animations de cartes (plus petit = plus rapide)
  var TOUTES=['#ee4a63','#ff8fa6','#ffc93c','#3a9bf0','#ffffff'];
  var mp=null,moi=null,autre=null,S=null,vu=null,enLigne=false,patateVoulue=false;
  var H=793,ech=1,G=null,file=[],occupe=false,cartes={},tap=null,mode=null,choix=[],tourJoue=null,tourVu=null,minuT=null,ouvert=false;
  var photos={},boiteFin='',reacVu=0,reacA=0,robotT=null,robotTid=0,horsT=0,themeAvant=null,sans=false,soloAutre=0,autreSans=false,invite=0,appele=false,canal=null,battement=null;
  var jeuVoulu='paires',jeuChoisi=false,iciT=null,revT=null,spect=false,vueT=null,reprise=null,entreT=null,entree=false;
  function $(i){return document.getElementById(i);}
  function fichier(k){return CARTES+(k>=20?'p'+(k-20):'k'+k)+'.webp';}      // p : fausse jumelle de « À la chaîne »
  function plus(s,ms,f){setTimeout(function(){if(ouvert&&vu===s)f();},ms*VIT);}
  function dodo(ms){return new Promise(function(r){setTimeout(r,ms);});}
  function nom(p){return p==='patate'?'Patate':(typeof v2GetDisplayName==='function'?v2GetDisplayName(p):p);}
  function photo(p){return p==='patate'?IMG+'patate.webp':photos[p]||'assets/images/profil_'+p+'.png';}
  function vibre(t){if(typeof haptic==='function')haptic(t||'light');}
  function nouveau(tag,cl,html){var e=document.createElement(tag);if(cl)e.className=cl;if(html)e.innerHTML=html;return e;}
  function pop(e,d){return e.animate([{transform:'scale(.3)',opacity:0},{transform:'scale(1.12)',opacity:1,offset:.6},{transform:'scale(1)'}],{duration:d||300,easing:'ease-out'});}

  // ── Page ──────────────────────────────────────────────
  var ICO={retour:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',drapeau:'<svg viewBox="0 0 24 24"><path d="M6 21V4c4-2.500 8 2.500 12 0v9c-4 2.500-8-2.500-12 0"/></svg>',
    visage:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8.500 14.300c1.800 2.400 5.200 2.400 7 0M9 9.600v.1M15 9.600v.1"/></svg>',plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',croix:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'};
  function vignette(l){return l.map(function(k){return '<img alt="" src="'+CARTES+'k'+k+'.webp">';}).join('');}
  function page(){
    if($('duelView').firstChild)return;
    var v=$('duelView');
    v.innerHTML='<div id="duScene"><div id="duJeu"></div><div id="duJoueurs"></div><button id="duSmile" class="oc-rond" aria-label="Réagir">'+ICO.visage+'</button>'+
      '<div id="duVue">Tu entres à la prochaine manche</div><div id="duArrive"><span><img alt=""><i></i></span><b></b></div><div id="duFx"></div>'+
      '<div id="duReac" class="oc-reac">'+window.YamReactions.boutons()+'</div>'+
      '<div id="duSalon"><div class="oc-deco"></div><div class="oc-sieges"></div><div id="duChoix"><button data-j="paires"><span>'+vignette([6,6])+'</span><b>Les paires</b></button><button data-j="chaine"><span>'+vignette([1,8,4])+'</span><b>À la chaîne</b></button></div><button id="duInviter" class="oc-btn bleu"></button><button id="duLancer" class="oc-btn"></button></div>'+
      '<div class="oc-tete"><button id="duRetour" class="oc-rond" aria-label="Retour">'+ICO.retour+'</button><div class="oc-titre"><b>Memory</b><div id="duManche"></div></div><button id="duAbandon" class="oc-rond" aria-label="Abandonner">'+ICO.drapeau+'</button></div>'+
      '<div id="duFin" class="oc-voile"><div class="oc-boite"></div></div><div id="duMsg" class="oc-voile"><div class="oc-boite"></div></div></div>';
    $('duRetour').onclick=function(){if(S&&S.solo&&S.phase!=='salon'&&S.phase!=='fin')message('Quitter la partie ?',[['Annuler','sobre'],['Quitter','',quitter]]);else quitter();};
    $('duAbandon').onclick=function(){message('Abandonner la partie ?',[['Annuler','sobre'],['Abandonner','',function(){mp.abandonNow(fermer);}]]);};
    v.querySelector('.oc-titre').onclick=function(){if(!S||!S.totaux||S.phase!=='jeu')return;message('Scores',[['Fermer','bleu']],tableau(S,false));noms('duMsg',S);};
    $('duSmile').onclick=function(e){e.stopPropagation();tiroir($('duReac').dataset.o!=='1');};
    $('duReac').onclick=function(e){var b=e.target.closest('button');if(b)reagir(b.dataset.r);};
    $('duLancer').onclick=function(){if(contrePatate())jouerSeul(null);else if(S)agir(function(s){return R.lancer(s);});};
    $('duInviter').onclick=inviterAutre;
    $('duChoix').onclick=function(e){var b=e.target.closest('button');if(!b||b.dataset.j===jeu())return;vibre();jeuVoulu=b.dataset.j;jeuChoisi=true;b.animate([{transform:'scale(.95)'},{transform:'scale(1.03)'},{transform:'scale(1)'}],{duration:220});if(S)agir(function(s){return R.choisir(s,jeuVoulu);});else salon();};
    $('duSalon').addEventListener('click',function(e){if(e.target.closest('button.'+autre)){vibre();sansAutre(!sans);salon();return;}if(!e.target.closest('.patate'))return;vibre();var oui=S?!S.patate:!patateVoulue;patateVoulue=oui;if(!oui)sansAutre(false);if(S)agir(function(s){return R.inviter(s,oui);});else salon();});
    v.addEventListener('click',function(e){if($('duReac').dataset.o==='1'&&!e.target.closest('#duReac'))tiroir(false);});
    window.addEventListener('resize',revoir);if(window.visualViewport)visualViewport.addEventListener('resize',revoir);
    document.addEventListener('visibilitychange',function(){if(!ouvert||!mp)return;if(document.hidden)mp.deletePresence();else mp.upsertPresence();mp.refreshRates();});
    window.addEventListener('pagehide',function(){if(ouvert&&mp)mp.deletePresence();});
    window.addEventListener('pageshow',function(){if(ouvert&&mp&&!document.hidden){mp.upsertPresence();mp.refreshRates();}});
  }
  // La scène fait toujours 393 de large ; seule la hauteur varie.
  // l'iPhone change de hauteur (852/793) parfois sans prévenir : on remesure tout de suite, puis une fois posé
  function revoir(){if(!ouvert)return;taille();clearTimeout(revT);revT=setTimeout(function(){if(ouvert)taille();},400);}
  function taille(){
    var v=$('duelView'),sc=$('duScene'),ins=nouveau('div');
    ins.style.cssText='position:absolute;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';v.appendChild(ins);
    var st=getComputedStyle(ins),ht=parseFloat(st.paddingTop)||0,bas=Math.max(34,parseFloat(st.paddingBottom)||0)+8;ins.remove();
    // Comme partout dans l'appli : 34 px au moins en bas, la marge annoncée par l'iPhone peut valoir 0. Et jamais plus bas que l'écran réel.
    var l=v.clientWidth,q=v.getBoundingClientRect(),h=(navigator.standalone===true?Math.min(v.clientHeight,Math.max(screen.width,screen.height)-Math.max(0,q.top)):v.clientHeight)-ht-bas;if(!l||!h)return;
    var avant=H;ech=Math.min(l/W,h/660);H=h/ech;G=null;
    sc.style.width=W+'px';sc.style.height=H+'px';sc.style.transform='translate('+(l-W*ech)/2+'px,'+ht+'px)'+(Math.abs(ech-1)<.004?'':' scale('+ech+')');
    $('duSmile').style.top=(H-54)+'px';$('duVue').style.top=(H-44)+'px';$('duReac').style.top=(H-256)+'px';
    var d=$('duSalon');var ec=Math.min(1,H/793),dc=d.querySelector('.oc-deco').style,hs=Math.min(H-372,H*.52);dc.top=(hs-28*ec-350*ec)+'px';dc.transform='scale('+ec+')';d.querySelector('.oc-sieges').style.top=hs+'px';$('duChoix').style.top=(hs+131)+'px';$('duInviter').style.top=(hs+240)+'px';if(d.style.display==='block')salon();
    if(vu&&vu.pl&&vu.phase!=='salon'&&H!==avant){G=null;joueurs(vu);tourVu=null;if(vu.jeu==='chaine')C.poser(vu);else placerTout();temps(vu);}
  }

  // ── Cartes ────────────────────────────────────────────
  function adversaires(s){return R.autres(s,moi);}
  // Plateau entre la barre des adversaires et la mienne : 20 cartes (4 x 5) ou 30 (5 x 6)
  function geo(s){
    var gr=s.pl.length>20;if(G&&G.gr===gr)return G;
    var co=gr?5:4,li=gr?6:5,e=gr?7:9,ht=122,bas=H-60,w=Math.min((W-30-(co-1)*e)/co,(bas-ht-(li-1)*e)/li*82/94),h=w*94/82;
    G={gr:gr,co:co,k:w/82,ex:w+e,ey:h+e,x0:(W-(co-1)*(w+e))/2,y0:(ht+bas-(li-1)*(h+e))/2};return G;
  }
  function place(s,i){var g=geo(s);return{x:g.x0+i%g.co*g.ex,y:g.y0+Math.floor(i/g.co)*g.ey,k:g.k,r:0};}
  function tr(p){return 'translate('+p.x+'px,'+p.y+'px) rotate('+p.r+'deg) scale('+p.k+')';}
  function montrer(c,face,d,w){
    if(c.face===face)return;c.face=face;var src=face?fichier(c.k):DOS;
    if(!d){c.im.src=src;return;}d*=VIT;w=(w||0)*VIT;
    setTimeout(function(){c.im.src=c.face?fichier(c.k):DOS;},w+d/2);
    c.t.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)',offset:.5,easing:'ease-out'},{transform:'scaleX(1)'}],{duration:d,delay:w,easing:'ease-in'});
  }
  function carte(s,id){
    var c=cartes[id];if(c)return c;
    var e=nouveau('div','du-c','<div><img alt="" draggable="false" src="'+DOS+'"></div>');c=cartes[id]={id:id,k:s.k[id],e:e,t:e.firstChild,im:e.querySelector('img'),face:false};
    e.addEventListener('click',function(){toucher(id);});$('duJeu').appendChild(e);return c;
  }
  function ote(id){var c=cartes[id];if(c){c.e.remove();delete cartes[id];}}
  function placerTout(sauf){
    var s=vu;Object.keys(cartes).forEach(function(id){if(s.pl.indexOf(+id)<0&&!(sauf&&sauf.indexOf(+id)>=0))ote(id);});
    s.pl.forEach(function(id,i){if(id===null)return;var c=carte(s,id);c.p=place(s,i);c.e.style.transform=tr(c.p);if(!(sauf&&sauf.indexOf(id)>=0))montrer(c,s.vis.indexOf(id)>=0);});
  }
  // Aide de test : chaque carte est-elle à sa place et du bon côté ?
  function controle(){
    if(vu.jeu==='chaine')return C.controle();
    var s=vu,r=[];s.pl.forEach(function(id,i){if(id===null)return;var c=cartes[id],q=place(s,i);if(!c)r.push('absente '+id);else if(c.e.style.transform!==tr(q)&&Math.abs(c.p.x-q.x)+Math.abs(c.p.y-q.y)>.5)r.push('place '+id);else if(c.face!==(s.vis.indexOf(id)>=0))r.push('face '+id);});
    if(Object.keys(cartes).length!==R.posees(s).length)r.push('nombre '+Object.keys(cartes).length);return r.length?r.join():'ok';
  }

  // ── Joueurs, tour et temps ────────────────────────────
  function joueurs(s){
    var z=$('duJoueurs'),cle=s.ordre.join()+H+s.jeu;if(z.dataset.cle===cle&&z.firstChild)return;z.dataset.cle=cle;z.innerHTML='';var a=adversaires(s);
    [moi].concat(a).forEach(function(p){
      var e=nouveau('div','du-j '+(p===moi?'moi':a.length>1?'tri':'duo'),'<div class="oc-av"><div class="oc-an"><div class="oc-h d"><i></i></div><div class="oc-h g"><i></i></div></div><img alt=""><span class="oc-sec"></span></div><div class="oc-nom">'+(p===autre?'<span class="oc-dot"></span>':'')+'<b></b></div><div class="du-sc"><span>0</span><em></em></div><div class="du-pouv"></div>');
      e.id='duJ-'+p;e.classList.toggle('ch',s.jeu==='chaine');e.style.left=(p!==moi&&p===a[1]?200:12)+'px';e.style.top=(p===moi?H-56:64)+'px';
      e.querySelector('img').src=photo(p);e.querySelector('b').textContent=nom(p);z.appendChild(e);if(s.vue&&p===moi)e.style.display='none';
    });
    presence();
  }
  function presence(){var e=$('duJ-'+autre);if(e)e.classList.toggle('off',!enLigne&&!(S&&S.vue));if(!S||S.phase==='salon')salon();}
  function bulleNom(p,t){var e=$('duJ-'+p),b=e&&e.querySelector('.oc-nom b');if(!b||b.textContent===t)return;b.textContent=t;b.parentNode.animate([{transform:'scale(.85)'},{transform:'scale(1.07)'},{transform:'scale(1)'}],{duration:240,easing:'ease-out'});}
  function score(s,p){if(s.jeu==='chaine'){C.points($('duJ-'+p).querySelector('.du-sc span'),s.totaux[p]);return;}var n=$('duJ-'+p).querySelector('.du-sc span'),t=String(s.pts[p]);if(n.textContent===t)return;n.textContent=t;n.animate([{transform:'scale(1)'},{transform:'scale(1.45)'},{transform:'scale(1)'}],{duration:280});}
  function chaine(p,n){
    [].forEach.call(document.querySelectorAll('#duJoueurs .du-sc em'),function(b){
      var o=n>1&&b.closest('.du-j').id==='duJ-'+p;b.classList.toggle('on',o);if(!o||b.textContent==='x'+n)return;
      b.textContent='x'+n;b.animate([{transform:'scale(.3)'},{transform:'scale(1.35) rotate(-6deg)'},{transform:'scale(1)'}],{duration:340,easing:'ease-out'});});
  }
  // Mes pouvoirs se touchent ; ceux des autres se voient seulement
  function pouvoirs(s){
    s.ordre.forEach(function(p){
      var z=$('duJ-'+p).querySelector('.du-pouv'),cle=s.pouv[p].join()+(p===moi?mode:'');if(z.dataset.cle===cle)return;var avant=z.children.length;z.dataset.cle=cle;z.innerHTML='';
      s.pouv[p].forEach(function(k,i){var b=nouveau(p===moi?'button':'i',k===mode&&p===moi?'on':'','<img alt="'+NOMS[k]+'" draggable="false" src="'+fichier(k)+'">');if(p===moi)b.addEventListener('click',function(e){e.stopPropagation();prendrePouvoir(k);});z.appendChild(b);if(i>=avant)pop(b);});});
  }
  function stopTemps(){if(minuT)minuT();minuT=null;}
  function aMoi(s){return !!s&&!s.vue&&R.peutJouer(s,moi);}
  function texte(s,p){return s.phase==='jeu'&&s.tour===p?(p===moi?(mode!==null?'2 cartes':'À toi !'):nom(p)):s.gel.indexOf(p)>=0?'Gelé':nom(p);}
  function vague(h){if(vu.jeu==='chaine'){C.vague(h);return;}vu.pl.forEach(function(id,i){var c=cartes[id],g=geo(vu);if(c&&!c.face)c.t.animate([{translate:'0 0'},{translate:'0 '+-h+'px'},{translate:'0 0'}],{duration:320,delay:(i%g.co+Math.floor(i/g.co))*30,easing:'ease-in-out'});});}
  // Le décompte part du moment où CE téléphone voit le tour commencer : aucune horloge à comparer.
  function temps(s){
    var A=[],T=[],tid=s.tid,m=aMoi(s),p=s.phase==='jeu'?s.tour:null,cha=s.jeu==='chaine',DU=cha?TOUCHE:DUREE;
    s.ordre.forEach(function(q){var e=$('duJ-'+q);e.classList.toggle('actif',q===p);e.classList.toggle('gel',s.gel.indexOf(q)>=0);e.classList.toggle('sorti',cha&&s.out.indexOf(q)>=0);if(q!==p)e.classList.remove('bas','fin');bulleNom(q,texte(s,q));score(s,q);});
    if(cha)C.tour(s);else{chaine(s.tour,s.chaine);pouvoirs(s);}$('duJeu').classList.toggle('attend',!m);
    var cle=p?s.partie+'/'+tid+(cha?'/'+C.n():''):null;if(cle===tourVu)return;var debut=p&&tourJoue!==s.partie+'/'+s.hist.length+p;tourVu=cle;tourJoue=p?s.partie+'/'+s.hist.length+p:null;stopTemps();if(!p)return;
    if(m){if(debut){vibre('medium');vague(8);}(cha?[3000,5000]:[6000,11000,15000]).forEach(function(t,i){T.push(setTimeout(function(){if(vu&&vu.tid===tid&&aMoi(vu)&&!occupe)vague(7+i*3);},t));});}
    var e=$('duJ-'+p),sec=e.querySelector('.oc-sec'),d=e.querySelectorAll('.oc-h i'),k=[{transform:'rotate(0deg)'},{transform:'rotate(180deg)'}];e.classList.remove('bas','fin');
    function si(f){return function(){if(vu&&vu.tid===tid)f();};}
    A.push(d[0].animate(k,{duration:DU/2,fill:'forwards'}),d[1].animate(k,{duration:DU/2,delay:DU/2,fill:'forwards'}));
    T.push(setTimeout(si(function(){e.classList.add('bas');}),DU/2));
    for(var n=cha?3:5;n>0;n--)(function(n){T.push(setTimeout(si(function(){e.classList.add('fin');sec.textContent=n;}),DU-n*1000));})(n);
    if(p===moi)T.push(setTimeout(si(function(){agir(function(x){return R.expirer(x,moi,tid);});}),DU));
    minuT=function(){A.forEach(function(a){a.cancel();});T.forEach(clearTimeout);e.classList.remove('bas','fin');};
  }

  // ── Effets ────────────────────────────────────────────
  function eclats(x,y,cols,n,r){for(var i=0;i<n;i++)(function(i){var b=document.createElement('i'),a=i/n*6.283+Math.random()*.5,q=r*(.6+Math.random()*.5),t=8+Math.random()*9;
    b.style.cssText='width:'+t+'px;height:'+t+'px;border-radius:'+(i%2?'50%':'3px')+';background:'+cols[i%cols.length];$('duFx').appendChild(b);
    b.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate('+(x+Math.cos(a)*q)+'px,'+(y+Math.sin(a)*q)+'px) rotate(160deg)',offset:.6,easing:'ease-in'},{transform:'translate('+(x+Math.cos(a)*q*1.1)+'px,'+(y+Math.sin(a)*q+40)+'px) scale(0) rotate(300deg)'}],{duration:620+Math.random()*260,easing:'cubic-bezier(.1,.8,.3,1)'}).onfinish=function(){b.remove();};})(i);}
  function secouer(e,f){if(e)e.animate([0,-1,1,-.7,.6,-.3,0].map(function(v){return{translate:v*f+'px 0'};}),{duration:360});}
  function bulle(p,r){var e=$('duJ-'+p);if(e)window.YamReactions.jouer(e.querySelector('.oc-av'),r);}

  // ── Passer d'un état à l'autre, dans l'ordre, sans en sauter ──
  function recevoir(s){
    if(!s||!ouvert)return;
    if(s.v!==20&&s.v!==21){mp.deleteGame();mp.stopAll();mp.enterLobby();return;}      // partie d'une ancienne version
    if(S&&s.sig===S.sig&&s.seq===S.seq)return;
    S=s;if(s.phase!=='salon')sans=autreSans=false;jeuVoulu=s.jeu||'paires';
    if(s.react&&s.react.id!==reacVu){var neuf=reacVu||Date.now()-s.react.id<6000;reacVu=s.react.id;if(neuf&&s.react.p!==moi)bulle(s.react.p,s.react.r);}
    if(s.solo&&spect)dire('etat',s);
    file.push(s);if(file.length>4)file=file.slice(-1);
    derouler();piloter();
  }
  async function derouler(){
    if(occupe)return;occupe=true;
    while(file.length&&ouvert){var s=file.shift(),a=vu,ms=0;try{ms=dessiner(a,s)*VIT;}catch(e){console.error('[DUEL]',e);}vu=s;try{apres(s,ms);}catch(e2){console.error('[DUEL]',e2);}if(ms)await dodo(ms);}
    occupe=false;if(file.length&&ouvert)derouler();else if(tap&&ouvert){var t=tap;tap=null;if(Date.now()-t.t<700)t.f();}
  }
  // Durée d'un évènement avant le suivant (ms, avant VIT) : sert à l'affichage et au rythme de la patate
  function duree(s){
    var e=s.ev;if(!e)return 0;if(s.jeu==='chaine')return C.duree(s);if(e.k==='donne')return s.pl.length*(s.pl.length>20?19:28)+420;
    var t={tourne:230,rate:1750,paire:1250,passe:e.l&&e.l.length?300:60,gel:520,oeil:e.p===moi?2100:1500,echange:900}[e.k]||0;if(e.saute)t+=800*e.saute.length;if(e.fin)t+=450;return t;
  }
  function dessiner(a,s){
    if(s.phase==='salon'){if(a&&a.phase!=='salon'||!a)nettoyer();return 0;}
    $('duSalon').style.display='none';document.querySelector('#duelView .oc-titre b').style.visibility='';
    var nv=!a||!a.ev||a.partie!==s.partie||a.phase==='salon',e=s.ev;
    if(!nv&&a.ev.id===e.id&&a.ev.u===e.u){vu=s;return 0;}      // réaction, présence : rien à bouger
    vu=s;mode=null;choix=[];
    if(s.jeu==='chaine'){
      if(e.k==='donne'&&(nv||a.ev.id!==e.id)){if(entree){entree=false;$('duMsg').style.display='none';}nettoyer();joueurs(s);C.poser(s,true);return duree(s);}
      if(e.k==='donne')nettoyer();
      joueurs(s);stopTemps();tourVu=null;if(nv||e.k==='donne'||e.id!==a.ev.id+1){C.poser(s);return 0;}
      return C.evenement(s);
    }
    if(e.k==='donne'&&!nv&&a.ev.id===e.id){nettoyer();joueurs(s);placerTout();return 0;}      // les deux ont lancé au même instant : l'autre jeu a été gardé
    if(e.k==='donne'){donne(s);return duree(s);}
    joueurs(s);choisies();stopTemps();tourVu=null;
    var l=e.l||[],p=e.p,t=duree(s);
    if(nv||!l.every(function(id){return cartes[id];})){placerTout();return 0;}      // arrivée en cours de partie
    if(e.id!==a.ev.id+1)placerTout(l);
    // deux cartes retournées : on montre toujours les deux, même si la première étape n'est pas arrivée ici
    function voir(w){l.forEach(function(id){montrer(cartes[id],true,230,w);});}
    if(e.k==='tourne')voir();
    else if(e.k==='rate'){
      voir();plus(s,420,function(){l.forEach(function(id){cartes[id].t.animate([0,-5,5,-4,3,0].map(function(v){return{translate:v+'px 0'};}),{duration:300});});});
      plus(s,1480,function(){l.forEach(function(id){montrer(cartes[id],false,230);});chaine(null,0);});
    }else if(e.k==='paire'){voir();gagner(s,e);}
    else if(e.k==='passe'){l.forEach(function(id){montrer(cartes[id],false,230);});if(p===moi)bulleNom(p,'Trop tard');}
    else if(e.k==='gel'){bulleNom(e.c,'Gelé');$('duJ-'+e.c).classList.add('gel');secouer($('duJ-'+e.c),4);pouvoirs(s);}
    else if(e.k==='oeil'){
      bulleNom(p,'Regarde');pouvoirs(s);l.forEach(function(id){var c=cartes[id];c.e.classList.add('haut');if(p===moi)montrer(c,true,230);});
      plus(s,p===moi?1750:1200,function(){l.forEach(function(id){var c=cartes[id];c.e.classList.remove('haut');montrer(c,false,230);});});
    }else if(e.k==='echange'){
      bulleNom(p,'Échange');pouvoirs(s);l.forEach(function(id,n){var c=cartes[id],x=c.p,y=place(s,s.pl.indexOf(id)),mi={x:(x.x+y.x)/2,y:(x.y+y.y)/2,k:y.k*1.12,r:0},dx=y.x-x.x,dy=y.y-x.y,q=Math.hypot(dx,dy)||1,o=26;
        mi.x+=-dy/q*o;mi.y+=dx/q*o;montrer(c,false);c.p=y;c.e.style.transform=tr(y);c.e.style.zIndex=5+n;c.e.animate([{transform:tr(x),easing:'ease-in'},{transform:tr(mi),offset:.5,easing:'ease-out'},{transform:tr(y)}],{duration:640*VIT,delay:120*VIT,fill:'backwards'});});
      plus(s,820,function(){l.forEach(function(id){cartes[id].e.style.zIndex='';});});}
    if(e.saute)e.saute.forEach(function(q,i){plus(s,t-800*(e.saute.length-i),function(){bulleNom(q,'Gelé');secouer($('duJ-'+q),4);});});
    return t;
  }
  // La paire rebondit, file vers le joueur et laisse ses points ; un pouvoir rejoint ses cases
  function gagner(s,e){
    var b=$('duJ-'+e.p),pv=s.k[e.l[0]]>=R.PAIRES,x=b.offsetLeft+(pv?b.offsetWidth*.75:28),y=b.offsetTop+26;
    plus(s,430,function(){chaine(e.p,e.n);if(e.p===moi)vibre('medium');e.l.forEach(function(id,i){var c=cartes[id],f=c.p;c.e.style.zIndex=9;c.e.classList.add('prise');
      c.t.animate([{scale:1},{scale:1.14},{scale:1}],{duration:240*VIT});
      c.e.animate([{transform:tr(f),opacity:1},{transform:tr({x:x,y:y,r:0,k:f.k*.34}),opacity:1,offset:.9},{transform:tr({x:x,y:y,r:0,k:f.k*.28}),opacity:0}],{duration:430*VIT,delay:(240+i*60)*VIT,fill:'forwards',easing:'cubic-bezier(.5,0,.3,1)'});});});
    plus(s,1160,function(){e.l.forEach(ote);score(s,e.p);pouvoirs(s);});
  }
  function donne(s){
    if(entree){entree=false;$('duMsg').style.display='none';}
    nettoyer();G=null;joueurs(s);s.pl.forEach(function(id,i){if(id===null)return;var c=carte(s,id),p=c.p=place(s,i);c.e.style.transform=tr(p);
      c.e.animate([{transform:tr({x:196,y:H+90,r:20,k:p.k})},{transform:tr(p)}],{duration:380*VIT,delay:i*(s.pl.length>20?19:28)*VIT,fill:'backwards',easing:'cubic-bezier(.2,.9,.3,1)'});});
  }
  function nettoyer(){stopTemps();tourVu=tourJoue=null;tap=null;mode=null;choix=[];cartes={};C.raz();$('duJeu').innerHTML='';$('duJeu').className='';$('duFx').innerHTML='';$('duJoueurs').innerHTML='';}
  // Ce qui suit l'animation : tour, boutons, fenêtres
  function apres(s,ms){
    var jeu=s.phase==='jeu',sal=s.phase==='salon';$('duAbandon').style.visibility=jeu&&!s.vue?'':'hidden';$('duSmile').style.display=sal||s.vue?'none':'grid';$('duVue').style.display=jeu&&s.vue?'block':'none';
    manches(s);if(sal){tiroir(false);salon();fin(null);return;}
    setTimeout(function(){if(vu!==s)return;temps(s);if(jeu)fin(null);else fin(s);},ms);
  }
  function manches(s){var h='';if(s&&s.jeu!=='chaine'&&s.phase!=='salon')for(var i=0;i<R.MANCHES;i++)h+='<i'+(i<s.hist.length+(s.phase==='jeu'?1:0)?' class="on"':'')+'></i>';$('duManche').innerHTML=h;}

  // ── Mes gestes ────────────────────────────────────────
  function agir(fn){if(!mp)return;mp.act(function(s){var n=fn(s);if(n)n.par=moi;return n;},fini);}
  function libre(){return S&&vu&&!occupe&&vu.seq===S.seq;}
  function va(f){var tid=S.tid;vibre();agir(function(x){return x.tid===tid?f(x):null;});}
  function choisies(){Object.keys(cartes).forEach(function(id){cartes[id].e.classList.toggle('haut',choix.indexOf(+id)>=0);});$('duJeu').classList.toggle('cible',mode!==null);}
  // Un geste fait pendant une animation est gardé et joué juste après
  function toucher(id){
    if(!S||S.vue)return;if(!libre()){tap={t:Date.now(),f:function(){toucher(id);}};return;}
    if(!aMoi(S)||S.pl.indexOf(id)<0||S.vis.indexOf(id)>=0)return;
    if(mode===null){va(function(x){return R.retourner(x,moi,id);});return;}
    var i=choix.indexOf(id);if(i>=0)choix.splice(i,1);else choix.push(id);vibre();choisies();
    if(choix.length===2){var k=mode,c=choix;mode=null;choix=[];choisies();va(function(x){return R.pouvoir(x,moi,k,c[0],c[1]);});}
  }
  function prendrePouvoir(k){
    if(!libre()){tap={t:Date.now(),f:function(){prendrePouvoir(k);}};return;}
    if(!R.peutPouvoir(S,moi,k)){secouer($('duJ-'+moi).querySelector('.du-pouv'),4);return;}
    if(k===R.GEL){va(function(x){return R.pouvoir(x,moi,k);});return;}
    vibre();mode=mode===k?null:k;choix=[];choisies();pouvoirs(S);bulleNom(moi,texte(S,moi));
  }

  // ── Réactions ─────────────────────────────────────────
  function tiroir(o){
    var r=$('duReac');if((r.dataset.o==='1')===o)return;r.dataset.o=o?1:0;r.style.pointerEvents=o?'':'none';
    if(o){r.style.display='flex';r.style.zIndex=5;r.animate([{transform:'translateY(30px) scale(.9)',opacity:0},{transform:'translateY(0) scale(1)',opacity:1}],{duration:180,easing:'ease-out'});}
    else r.animate([{transform:'translateY(0) scale(1)',opacity:1},{transform:'translateY(14px) scale(.95)',opacity:0}],{duration:130,easing:'ease-in'}).onfinish=function(){if(r.dataset.o==='0'){r.style.display='none';r.style.zIndex='';}};
  }
  function reagir(r){
    tiroir(false);if(!S||Date.now()-reacA<1500)return;reacA=Date.now();vibre();bulle(moi,r);reacVu=reacA;
    mp.act(function(s){if(s.phase==='salon')return null;s.react={p:moi,r:r,id:reacA};return s;});
  }

  // ── La patate : un seul téléphone la fait jouer (celui qui a agi en dernier), l'autre prend le relais s'il ne répond plus ──
  function piloter(){
    var s=S,a=!s.vue&&s.ordre&&s.ordre.indexOf('patate')>=0&&R.peutJouer(s,'patate');
    if(!a||robotTid!==s.tid){clearTimeout(robotT);robotT=null;robotTid=0;}
    if(a&&!robotT){var tid=robotTid=s.tid;robotT=setTimeout(function(){robotT=null;mp.act(function(x){return x.tid===tid&&x.pl?R.robot(x):null;},fini);},duree(s)*VIT+380+Math.random()*480+(s.par===moi?0:6000));}
  }

  var C=window.ChaineVue({$:$,VIT:VIT,nouveau:nouveau,fichier:fichier,nom:nom,vibre:vibre,plus:plus,pop:pop,bulle:bulle,dire:dire,H:function(){return H;},moi:function(){return moi;},
    libre:function(s){return !occupe&&vu===s;},relancer:function(){if(vu)temps(vu);},
    pret:function(f){if(!S||S.vue)return null;if(!libre()){tap={t:Date.now(),f:f};return null;}return aMoi(S)?S:null;},
    jouer:function(l){va(function(x){return CH.jouer(x,moi,l);});}});

  // ── Écran d'attente ───────────────────────────────────
  function salon(){
    if(!ouvert)return;var z=$('duSalon'),pat=S?S.patate:patateVoulue,seul=!enLigne,hors=pat&&enLigne&&sans,la=ailleurs(),choix=pat&&enLigne&&!la;z.style.display='block';$('duAbandon').style.visibility='hidden';$('duSmile').style.display='none';
    document.querySelector('#duelView .oc-titre b').style.visibility='hidden';
    var d=z.querySelector('.oc-deco');if(!d.firstChild)['accueil','logo'].forEach(function(n,i){var m=new Image();m.alt='';m.className=n;m.src=CARTES+n+'.webp';d.appendChild(m);
      m.animate(i?[{transform:'translateY(26px) scale(.5)',opacity:0},{transform:'translateY(-5px) scale(1.05)',opacity:1,offset:.7},{transform:'none'}]:[{transform:'translateY(22px)',opacity:0},{transform:'none',opacity:1}],{duration:i?420:380,delay:i*200,fill:'backwards',easing:'ease-out'});});
    var cle=[seul,pat,hors,la,autreSans,nom(autre),photo(moi),photo(autre)].join(),g=z.querySelector('.oc-sieges');
    if(g.dataset.cle!==cle){var avant=g.dataset.pat;g.dataset.cle=cle;g.dataset.pat=pat?1:0;g.innerHTML='';
      [moi,autre,'patate'].forEach(function(p){
        var vide=p==='patate'?!pat:p===autre&&hors,e=nouveau(p==='patate'||p===autre&&choix?'button':'div','oc-siege '+p+(vide?' vide':p===autre&&la?' ailleurs':p===autre&&seul?' absent':''),
          '<span>'+(vide?ICO.plus:'<img alt="">')+(p==='patate'&&pat||p===autre&&choix&&!hors?'<em>'+ICO.croix+'</em>':'')+'</span><b></b><small></small>');
        if(!vide)e.querySelector('img').src=photo(p);e.querySelector('b').textContent=nom(p);
        e.querySelector('small').innerHTML=p===autre?(hors?'Ajouter':'<i></i>'+(la?(autreSans?'Joue sans toi':'Avec la patate'):seul?'Pas encore là':'En ligne')):p==='patate'?(vide?'Ajouter':seul||hors||la?'Joue avec toi':'Joue avec vous'):'Toi';
        g.appendChild(e);if(p==='patate'&&pat&&avant==='0')pop(e.firstChild);});}
    [].forEach.call($('duChoix').children,function(c){var o=c.dataset.j===jeu();c.classList.toggle('oui',o);c.setAttribute('aria-pressed',o);});
    var b=$('duLancer'),v=$('duInviter'),cp=contrePatate();
    v.style.display=la?'block':'none';v.disabled=!!invite;v.textContent=invite===2?nom(autre)+' continue sans toi':invite?'Demande envoyée':'Demander à rejoindre';
    b.style.display=la&&!cp?'none':'block';b.style.top=parseFloat($('duInviter').style.top)+(la?56:8)+'px';
    b.disabled=!cp&&(seul||!S);b.textContent=cp?'Jouer contre la patate':seul?'En attente de '+nom(autre):S?'Jouer':'Connexion';
  }

  // ── Partie contre la patate seule, messages directs, rejoindre en cours ──
  function jeu(){return S&&S.phase==='salon'?S.jeu||'paires':jeuVoulu;}
  function contrePatate(){return (S?S.patate&&S.phase==='salon':patateVoulue)&&(!enLigne||sans||ailleurs());}
  function jouerSeul(g){
    var reseau=mp,e=Object.assign(R.salon(true),{jeu:g?g.jeu:jeu()}),rien=function(){};
    mp={act:function(fn,cb){var n=e&&fn(JSON.parse(JSON.stringify(e)));if(!n)return;n.seq=e.seq+1;n.sig='solo'+n.seq;e=n;recevoir(n);if(cb)cb(n);},
      abandonNow:function(cb){e=null;cb();},leave:function(){e=null;},deleteGame:rien,stopAll:rien,resetState:rien,enterLobby:rien,upsertPresence:rien,deletePresence:rien,refreshRates:rien};
    if(reseau)reseau.leave();raz();agir(function(s){return g?R.reprendre(s,moi,g):R.lancer(s,moi);});
    sans=false;dire('solo');
  }
  // Messages directs entre les deux téléphones (rien en base) : solo = je joue avec la patate, sans = je t'ai retiré, ici = je t'attends, invite, non, etat = ma partie que tu regardes, entre = tu entres dans la partie, fin = je quitte
  function ailleurs(){return (!enLigne||autreSans)&&Date.now()-soloAutre<22000;}
  function monEtat(){return S&&S.solo?'solo':sans?'sans':'ici';}
  function sansAutre(v){if(v===sans)return;sans=v;dire(monEtat());}
  function dire(e,s){if(canal)try{canal.send({type:'broadcast',event:'duel',payload:{de:moi,e:e,s:s}});}catch(x){}}
  function ecouter(){
    var u=typeof yamGetUser==='function'?yamGetUser():null;if(canal||!ouvert||!u||!u.couple_id)return;
    if(!window._yamRT){setTimeout(ecouter,1000);return;}
    canal=window._yamRT.channel('duel_'+u.couple_id).on('broadcast',{event:'duel'},function(m){entendre(m.payload||{});});
    canal.subscribe(function(t){if(t==='SUBSCRIBED')dire(monEtat());});
    clearInterval(battement);battement=setInterval(function(){if(!document.hidden&&(monEtat()!=='ici'||ailleurs())){dire(monEtat());if(spect&&S&&S.solo)dire('etat',S);}},8000);
  }
  function seTaire(){clearInterval(battement);if(!canal)return;dire('fin');var c=canal;canal=null;try{window._yamRT.removeChannel(c);}catch(e){}}
  function entendre(m){
    if(!ouvert||m.de!==autre)return;if(m.e==='coup'){if(S&&S.jeu==='chaine'&&m.s)C.coup(m.s);return;}var solo=S&&S.solo;
    if(solo)arrivee(m.e==='ici'||m.e==='invite');
    if(m.e==='etat'){regarder(m.s);return;}
    if(m.e==='entre'){if(S&&S.vue){clearTimeout(vueT);vueT=setTimeout(finVue,15000);soloAutre=0;entree=true;message('Tu entres dans la partie',[]);}return;}
    if(m.e==='fin'&&S&&S.vue){finVue();return;}
    if(m.e==='fin'&&reprise){seulFinalement();return;}
    if(m.e==='ici'){if(mp&&!S)mp.activerLobby();if(solo||sans)dire(monEtat());if(soloAutre){soloAutre=invite=0;autreSans=false;salon2();}}
    else if(m.e==='solo'||m.e==='sans'){if(solo)return;var su=ailleurs()&&!autreSans;soloAutre=Date.now();autreSans=m.e==='sans';if(!su&&!autreSans)dire(monEtat());if(!autreSans)enLigne=false;salon2();setTimeout(salon2,22100);}
    else if(m.e==='fin'){soloAutre=invite=0;autreSans=false;salon2();if(appele){appele=false;$('duMsg').style.display='none';}}
    else if(m.e==='non'){invite=2;salon2();setTimeout(function(){if(invite===2){invite=0;salon2();}},30000);}
    else if(m.e==='invite'&&(solo||sans)){vibre('medium');appele=true;message(nom(autre)+' veut jouer avec toi',[['Refuser','sobre',function(){appele=false;dire('non');}],['Accepter','bleu',accepter]],solo?'<p>Entrée à la prochaine manche</p>':'');}
  }
  // Je joue contre la patate et l'autre est dans la salle d'attente : son profil reste en bas à gauche tant qu'il donne signe de vie.
  function arrivee(v){
    clearTimeout(iciT);var e=$('duArrive'),o=!!(v&&S&&S.solo);if(!o)spect=false;e.classList.toggle('vue',spect);if(o)iciT=setTimeout(arrivee,22000);
    if(o===(e.style.display==='block'))return;e.style.display=o?'block':'none';if(!o)return;
    e.querySelector('img').src=photo(autre);e.querySelector('b').textContent=nom(autre);vibre();pop(e);
  }
  // L'autre a demandé à me rejoindre : il regarde ma partie en direct, puis entre à la manche suivante (les scores continuent).
  function accepter(){
    appele=false;if(!S||!S.solo){sansAutre(false);salon();return;}
    spect=true;arrivee(true);dire('etat',S);
  }
  function faireEntrer(){
    reprise={jeu:S.jeu,phase:S.phase,totaux:S.totaux,hist:S.hist};dire('entre');mp.leave();raz();
    sans=enLigne=autreSans=false;soloAutre=invite=0;entree=true;salon();message(nom(autre)+' entre dans la partie',[]);connecter();clearTimeout(entreT);entreT=setTimeout(seulFinalement,14000);
  }
  function seulFinalement(){
    clearTimeout(entreT);var g=reprise;reprise=null;if(!g||!ouvert)return;
    entree=false;jouerSeul(g);message(nom(autre)+' n\'est plus là',[['Continuer','bleu']]);
  }
  // Spectateur : je suis ajouté à la partie reçue avec une main vide ; rien ne part d'ici.
  function regarder(s){
    if(!s||s.v!==20&&s.v!==21||!s.ordre||entree||S&&!S.vue&&(S.solo||S.phase!=='salon'))return;
    if(S&&!S.vue){mp.leave();raz();connecter();}      // on attendait ensemble : ma salle d'attente repart à neuf, prête pour la manche suivante
    clearTimeout(vueT);vueT=setTimeout(finVue,22000);if(S&&s.debut===S.debut&&s.seq<=S.seq)return;
    s.solo=false;s.vue=true;s.ordre.push(moi);s.pts[moi]=0;s.pouv[moi]=[];s.totaux[moi]=0;invite=0;soloAutre=Date.now();recevoir(s);
  }
  function finVue(){clearTimeout(vueT);if(!ouvert||!S||!S.vue)return;entree=false;raz();soloAutre=invite=0;autreSans=false;salon();message(nom(autre)+' a quitté la partie',[['Fermer','bleu']]);}
  function salon2(){if(ouvert&&!(S&&(S.solo||S.vue||S.phase!=='salon')))salon();}
  function inviterAutre(){vibre();invite=1;dire('invite');salon();setTimeout(function(){if(invite===1){invite=0;salon2();}},12000);}

  // ── Fenêtres ──────────────────────────────────────────
  function boite(z,titre,boutons,milieu){
    var v=$(z),b=v.firstChild;b.innerHTML='<b></b>'+(milieu||'')+'<div class="oc-duo"></div>';b.firstChild.textContent=titre;
    boutons.forEach(function(x){var e=nouveau('button','oc-btn '+(x[1]||''));e.textContent=x[0];e.onclick=function(){if(z==='duMsg')v.style.display='none';if(x[2])x[2]();};b.lastChild.appendChild(e);});
    v.style.display='grid';pop(b,260);
  }
  function message(t,b,m){boite('duMsg',t,b,m);}
  // Points de la manche (fini) ou totaux en cours
  function tableau(s,fini,tete){
    var l=s.vue?adversaires(s):[moi].concat(adversaires(s)),h=s.hist[s.hist.length-1]||{};
    return '<div class="oc-scores">'+l.map(function(p){return '<div data-p="'+p+'" class="'+(tete&&tete.indexOf(p)>=0?'g':'')+'"><img alt=""><span></span><b>'+(s.phase==='fin'||!fini||s.jeu==='chaine'?s.totaux[p]:h[p])+'</b><small>'+(s.jeu==='chaine'?(s.totaux[p]>1?'manches':'manche'):!fini?'':s.phase==='fin'?'points':'Total '+s.totaux[p])+'</small></div>';}).join('')+'</div>';
  }
  function noms(z,s){[].forEach.call($(z).querySelectorAll('.oc-scores>div'),function(d){var p=d.dataset.p;d.querySelector('img').src=photo(p);d.querySelector('span').textContent=nom(p);});}
  function fin(s){
    if(!s){if(boiteFin){boiteFin='';$('duFin').style.display='none';}return;}
    var cle=s.partie+'/'+s.hist.length+s.phase;if(boiteFin===cle)return;boiteFin=cle;
    var f=s.phase==='fin',pt=f?s.totaux:s.hist[s.hist.length-1],max=Math.max.apply(0,s.ordre.filter(function(p){return !s.vue||p!==moi;}).map(function(p){return pt[p];})),tete=s.ordre.filter(function(p){return(!s.vue||p!==moi)&&pt[p]===max;});
    var q=tete.length>1?null:tete[0],t=!q?'Égalité !':(q===moi?'Tu gagnes ':nom(q)+' gagne ')+(f?'la partie':'la manche'),n=s.hist.length;
    boite('duFin',t,s.vue?[]:f?[['Quitter','sobre',function(){mp.deleteGame();quitter();}],['Rejouer','',function(){if(spect)faireEntrer();else agir(s.solo?function(x){x=R.rejouer(x);return x&&R.lancer(x,moi);}:R.rejouer);}]]
      :[['Manche suivante','',function(){if(spect)faireEntrer();else agir(function(x){return x.hist.length===n?R.suite(x):null;});}]],(s.jeu==='chaine'?C.resume(s):'')+tableau(s,true,tete)+(s.vue?'<p>Tu entres à la prochaine manche</p>':''));
    noms('duFin',s);if(q===moi)eclats(196,H*.35,TOUTES,28,220);else if(q==='patate')bulle('patate','rire');
    if(f&&!s.solo&&!s.vue&&typeof window.yamFlameActivity==='function')window.yamFlameActivity('memory_together');
  }
  // Appelé une seule fois par partie, sur le téléphone qui a joué le dernier coup. Le plus de points gagne.
  function fini(s){
    if(s.solo||s.phase!=='fin'||!s.ev||!s.ev.fin)return;
    var u=typeof yamGetUser==='function'?yamGetUser():null;if(!u||!u.couple_id||typeof sb2Post!=='function')return;
    var l=s.hist.slice(s.depuis||0),v={girl:0,boy:0};l.forEach(function(h){v.girl+=h.girl;v.boy+=h.boy;});   // seulement les manches jouées ensemble
    var sec=Math.round((Date.now()-s.debut)/1000);
    // memory_classic, memory_echo : noms attendus par les quêtes côté serveur (M01, L01)
    ['girl','boy'].forEach(function(r){sb2Post('game_scores',{couple_id:u.couple_id,game_id:s.jeu==='chaine'?'memory_echo':'memory_classic',player_role:r,score:v[r],moves:l.length,time_seconds:Math.max(0,sec),winner_role:v.girl===v.boy?null:v.girl>v.boy?'girl':'boy',user_id:u.id}).catch(function(){});});
  }

  // ── Ouverture, fermeture ──────────────────────────────
  function charger(){window.YamReactions.charger($('duReac'));for(var v=0;v<15;v++)new Image().src=fichier(v);for(v=20;v<32;v++)new Image().src=fichier(v);new Image().src=DOS;}
  function mesPhotos(){
    var u=typeof yamGetUser==='function'?yamGetUser():null;if(!u||!u.couple_id||photos.ok)return;photos.ok=1;
    fetch(SB_URL+'/rest/v1/profiles?couple_id=eq.'+u.couple_id+'&select=id,role',{headers:sb2Headers()}).then(function(r){return r.ok?r.json():[];}).then(function(l){
      (Array.isArray(l)?l:[]).forEach(function(p){if(p.role!=='girl'&&p.role!=='boy')return;var i=new Image(),url=SB_URL+'/storage/v1/object/public/images/avatars/'+p.id+'.jpg';i.onload=function(){photos[p.role]=url;var e=document.querySelector('#duJ-'+p.role+' .oc-av>img');if(e)e.src=url;if(!S||S.phase==='salon')salon();};i.src=url;});
    }).catch(function(){photos.ok=0;});
  }
  // Pas de _yamSlide : l'iPhone ne peint la zone de l'heure que si <html> change de couleur AVANT que la page apparaisse
  function derriere(oui){
    document.body.classList.toggle('oc-plein',oui);document.documentElement.toggleAttribute('data-yam-duel',oui);var v=$('duelView');
    if(!oui){document.querySelectorAll('.oc-cache').forEach(function(e){e.classList.remove('oc-cache');});return;}
    for(var n=v;n&&n!==document.body;n=n.parentNode)[].forEach.call(n.parentNode.children,function(e){if(e!==n&&!/^(SCRIPT|STYLE|LINK)$/.test(e.tagName)&&!/Modal|toast/i.test(e.id+e.className))e.classList.add('oc-cache');});
  }
  function raz(){S=vu=null;arrivee();$('duVue').style.display='none';file=[];reacVu=0;boiteFin='';clearTimeout(robotT);robotT=null;robotTid=0;nettoyer();$('duFin').style.display='none';$('duManche').textContent='';tiroir(false);}
  window.openDuel=function(){
    var p=(typeof getProfile==='function'?getProfile():null)||(typeof yamGetUser==='function'&&yamGetUser()?yamGetUser().role:null);
    if(!p){if(window.v2ShowLogin)window.v2ShowLogin();return;}
    if(ouvert)return;
    sans=patateVoulue=entree=false;reprise=null;soloAutre=invite=0;autreSans=false;page();moi=p;autre=p==='girl'?'boy':'girl';ouvert=true;enLigne=false;$('duMsg').style.display='none';raz();
    var v=$('duelView');derriere(true);v.classList.add('active');window.scrollTo({top:0,behavior:'instant'});$('duScene').animate([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'});
    var nav=document.querySelector('.bottom-nav');if(nav)nav.style.display='none';
    var m=$('themeColorMeta');if(m){themeAvant=m.getAttribute('content');m.setAttribute('content','#ffefe2');}
    if(typeof window._corePresenceSuspend==='function')window._corePresenceSuspend();
    taille();mesPhotos();salon();setTimeout(function(){if(ouvert){taille();charger();}},300);setTimeout(revoir,1000);
    connecter();ecouter();
  };
  function connecter(){
    // un moteur quitté (page fermée, partie contre la patate) dont une réponse arrive en retard est coupé
    var m,si=function(f){return function(){if(ouvert&&mp===m)return f.apply(null,arguments);setTimeout(function(){m.leave();},0);};},conf={gameTable:'memory_games',presenceTable:'memory_presence',waitModalId:'duelWaitModal',countdownModalId:'duelCountdownModal',deleteOnLeave:true,staleGameMinutes:30,lobbyInterval:1200,
      buildInitialState:function(){return Object.assign(R.salon(patateVoulue),{jeu:jeuVoulu});},
      onWaiting:function(){if(S&&S.vue)return;S=null;salon();},
      onLobbyTick:function(g,b){var o=autre==='girl'?g:b;if(o!==enLigne){enLigne=o;salon2();}},
      onMatchFound:function(r){clearTimeout(vueT);clearTimeout(entreT);var g=reprise;reprise=null;raz();enLigne=true;recevoir(r.state);if(g){agir(function(s){return R.reprendre(s,null,g);});return;}if(r.state.phase!=='salon')return;
        var pv=patateVoulue&&!r.state.patate,jv=jeuChoisi&&(r.state.jeu||'paires')!==jeuVoulu;if(pv||jv)agir(function(s){if(pv)s=R.inviter(s,true)||s;if(jv)s=R.choisir(s,jeuVoulu)||s;return s;});},
      onStateUpdate:function(r){recevoir(r.state);},
      onPresenceUpdate:function(o){o=!!o;if(o===enLigne)return;enLigne=o;presence();if(o&&horsT===1){horsT=0;$('duMsg').style.display='none';}},
      onOpponentOffline:function(n){if(!S||S.phase!=='jeu'||Date.now()-horsT<60000)return;horsT=1;message(n+' est hors ligne',[['Attendre','bleu',function(){horsT=Date.now();}],['Quitter','sobre',quitter]]);},
      onAbandon:function(){partie(nom(autre)+' a quitté la partie');},onGone:function(){partie('Partie terminée');},onBothAbsent:function(){partie('Partie expirée');},onReconnectTimeout:function(){partie('Partie terminée');},
      onError:function(t){message(t,[['Fermer','',fermer]]);},onLeave:fermer};
    Object.keys(conf).forEach(function(k){if(/^on/.test(k))conf[k]=si(conf[k]);});
    mp=m=YAMMultiplayer.init(conf);m.enter(moi);
  }
  function partie(t){if(!ouvert)return;mp.stopAll();mp.resetState();raz();enLigne=false;salon();message(t,[['Quitter','sobre',quitter],['Salle d\'attente','bleu',function(){mp.enterLobby();}]]);}
  function quitter(){if(mp)mp.leave();fermer();}
  function fermer(){
    if(!ouvert)return;
    clearTimeout(vueT);clearTimeout(entreT);reprise=null;entree=false;seTaire();ouvert=false;derriere(false);stopTemps();raz();$('duMsg').style.display='none';
    $('duelView').classList.remove('active');
    if(document.documentElement.getAttribute('data-yam-tab')!=='jeux'&&window.yamSwitchTab)window.yamSwitchTab('jeux');
    var t=$('yamJeuxTab');if(t)t.animate([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'});
    var nav=document.querySelector('.bottom-nav');if(nav)nav.style.display='';
    var m=$('themeColorMeta');if(m&&themeAvant)m.setAttribute('content',themeAvant);
    if(typeof window._corePresenceResume==='function')window._corePresenceResume();
  }
  page();   // dès le chargement : l'appli surveille les pages de jeu présentes au démarrage pour remettre la barre du bas
  window.__duel=function(){return{S:S,vu:vu,occupe:occupe,mode:mode,cartes:Object.keys(cartes).length,ou:function(id){return place(vu,vu.pl.indexOf(id));},el:function(id){return vu&&vu.jeu==='chaine'?C.el(id):cartes[id]&&cartes[id].e;},controle:controle};};
})();
