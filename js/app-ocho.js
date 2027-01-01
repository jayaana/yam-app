// app-ocho.js — Ocho : table de jeu, écran d'attente, réactions, 3e joueur « patate »
// Version 4 — Dépendances : app-core.js, app-account.js, app-multiplayer.js, app-ocho-regles.js ; style : css/ocho.css ; images : assets/ocho/
// Performances : chaque carte est une image posée une fois puis seulement déplacée (transform) ;
// rien n'est recréé à chaque lecture, aucune boucle requestAnimationFrame, aucun flou.
(function(){
  'use strict';
  var ATTENTE=2000,contreT=null,iciT=null,revT=null,spect=false,vueT=null,reprise=null,entreT=null,entree=false,TITRE=[[-117,6,-6],[-39,-8,3],[39,4,-3],[117,-6,6]].map(function(t){return 'translate('+t[0]+'px,'+t[1]+'px) rotate('+t[2]+'deg)';});
  var R=window.OchoRegles,IMG='assets/ocho/',W=393,DUREE=20000,VIT=.8;   // VIT : durée des animations de cartes (1 = d'origine, plus petit = plus rapide)
  var REAC=['rire','sourire','cool','bisou','calme','triste','diable'];
  var COUL={heart:'#ff4238',diamond:'#ffd012',club:'#0bcdab',spade:'#1f8bff'},TOUTES=R.COUL.map(function(s){return COUL[s];});
  var mp=null,moi=null,autre=null,S=null,vu=null,enLigne=false,patateVoulue=false;
  var H=793,ech=1,file=[],occupe=false,cartes={},sel=null,glisse=0,tourVu=null,minuT=null,ouvert=false;
  var photos={},boiteFin='',reacVu=0,reacA=0,veilleurs={},robotT=null,robotTid=0,horsT=0,themeAvant=null,sans=false,soloAutre=0,autreSans=false,invite=0,appele=false,canal=null,battement=null;

  function $(i){return document.getElementById(i);}
  function dodo(ms){return new Promise(function(r){setTimeout(r,ms);});}
  function nom(p){return p==='patate'?'Patate':(typeof v2GetDisplayName==='function'?v2GetDisplayName(p):p);}
  function photo(p){return p==='patate'?IMG+'patate.webp':photos[p]||'assets/images/profil_'+p+'.png';}
  function vibre(t){if(typeof haptic==='function')haptic(t||'light');}
  function fichier(id,col){if(id==='dos')return IMG+'dos.webp';var c=R.C[id];return IMG+(col||c.s)+'-'+c.v.replace('+','p')+'.webp';}
  function joker(id){var s=R.C[id].s;return s==='wild'||s==='swap';}
  function nouveau(tag,cl,html){var e=document.createElement(tag);if(cl)e.className=cl;if(html)e.innerHTML=html;return e;}
  function pop(e,d){return e.animate([{transform:'scale(.3)',opacity:0},{transform:'scale(1.12)',opacity:1,offset:.6},{transform:'scale(1)'}],{duration:d||300,easing:'ease-out'});}

  // ── Page ──────────────────────────────────────────────
  var ICO={retour:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',drapeau:'<svg viewBox="0 0 24 24"><path d="M6 21V4c4-2.500 8 2.500 12 0v9c-4 2.500-8-2.500-12 0"/></svg>',
    visage:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8.500 14.300c1.800 2.400 5.200 2.400 7 0M9 9.600v.1M15 9.600v.1"/></svg>',plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',croix:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'};
  function page(){
    if($('ochoView'))return;
    var v=nouveau('div');v.id='ochoView';
    v.innerHTML='<div id="ocScene"><svg id="ocSens" viewBox="0 0 320 228"><path d="M78.0 55.0A27 27 0 0 1 111.5 28.8M104.6 33.7L111.5 28.8L105.5 22.8M242.0 173.0A27 27 0 0 1 208.5 199.2M215.4 194.3L208.5 199.2L214.5 205.2"/></svg><div id="ocJeu"></div><div id="ocJoueurs"></div>'+
      '<button id="ocOcho"></button><button id="ocPasser" class="oc-btn bleu">Passer</button><button id="ocSmile" class="oc-rond" aria-label="Réagir">'+ICO.visage+'</button>'+
      '<div id="ocVue">Tu entres à la prochaine manche</div><div id="ocArrive"><span><img alt=""><i></i></span><b></b></div><div id="ocAnnonce"></div><div id="ocFx"></div>'+
      '<div id="ocReac">'+REAC.map(function(r){return '<button data-r="'+r+'" aria-label="'+r+'"><img alt="" loading="lazy" src="'+IMG+'r-'+r+'.webp"></button>';}).join('')+'</div>'+
      '<div id="ocSalon"><div class="oc-deco"></div><div class="oc-sieges"></div><button id="ocInviter" class="oc-btn bleu"></button><button id="ocLancer" class="oc-btn"></button></div>'+
      '<div class="oc-tete"><button id="ocRetour" class="oc-rond" aria-label="Retour">'+ICO.retour+'</button><div class="oc-titre"><b>Ocho</b><div class="oc-manches"></div></div><button id="ocAbandon" class="oc-rond" aria-label="Abandonner">'+ICO.drapeau+'</button></div>'+
      '<div id="ocChoix" class="oc-voile"><div id="ocRoue"></div><div id="ocCible"></div></div>'+
      '<div id="ocFin" class="oc-voile"><div class="oc-boite"></div></div><div id="ocMsg" class="oc-voile"><div class="oc-boite"></div></div></div>';
    var sk=$('skyjoView');if(sk&&sk.parentNode)sk.parentNode.insertBefore(v,sk.nextSibling);else document.body.appendChild(v);
    $('ocRetour').onclick=function(){if(S&&S.solo&&(S.phase==='jeu'||S.phase==='manche'))message('Quitter la partie ?',[['Annuler','sobre'],['Quitter','',quitter]]);else quitter();};
    $('ocAbandon').onclick=function(){message('Abandonner la partie ?',[['Annuler','sobre'],['Abandonner','',function(){mp.abandonNow(fermer);}]]);};
    $('ocPasser').onclick=function(){agir(function(s){return R.passer(s,moi);});};
    $('ocOcho').onclick=function(){vibre('medium');var c=this.dataset.c;agir(function(s){return c?R.contrer(s,moi,c):R.annoncer(s,moi);});};
    $('ocSmile').onclick=function(e){e.stopPropagation();tiroir($('ocReac').dataset.o!=='1');};
    $('ocReac').onclick=function(e){var b=e.target.closest('button');if(b)reagir(b.dataset.r);};
    $('ocLancer').onclick=function(){if(contrePatate())jouerSeul(null);else if(S)agir(function(s){return R.lancer(s);});};
    $('ocInviter').onclick=inviterAutre;
    $('ocSalon').addEventListener('click',function(e){if(e.target.closest('button.'+autre)){vibre();sansAutre(!sans);salon();return;}if(!e.target.closest('.patate'))return;vibre();var oui=S?!S.patate:!patateVoulue;patateVoulue=oui;if(!oui)sansAutre(false);if(S)agir(function(s){return R.inviter(s,oui);});else salon();});
    v.addEventListener('click',function(e){if($('ocReac').dataset.o==='1'&&!e.target.closest('#ocReac'))tiroir(false);if(sel!==null&&!e.target.closest('.oc-c')){sel=null;ranger(180);}});
    glissement($('ocJeu'));
    window.addEventListener('resize',revoir);if(window.visualViewport)visualViewport.addEventListener('resize',revoir);
    document.addEventListener('visibilitychange',function(){if(!ouvert||!mp)return;if(document.hidden)mp.deletePresence();else mp.upsertPresence();mp.refreshRates();});
    window.addEventListener('pagehide',function(){if(ouvert&&mp)mp.deletePresence();});
    window.addEventListener('pageshow',function(){if(ouvert&&mp&&!document.hidden){mp.upsertPresence();mp.refreshRates();}});
  }
  // La scène fait toujours 393 de large ; seule la hauteur varie.
  // l'iPhone change de hauteur (852/793) parfois sans prévenir : on remesure tout de suite, puis une fois posé
  function revoir(){if(!ouvert)return;taille();clearTimeout(revT);revT=setTimeout(function(){if(ouvert)taille();},400);}
  function taille(){
    var v=$('ochoView'),sc=$('ocScene'),st=getComputedStyle(document.documentElement),ins=nouveau('div');
    ins.style.cssText='position:absolute;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';v.appendChild(ins);
    st=getComputedStyle(ins);var ht=parseFloat(st.paddingTop)||0,bas=Math.max(34,parseFloat(st.paddingBottom)||0)-16;ins.remove();
    // Comme partout dans l'appli : 34 px au moins en bas, la marge annoncée par l'iPhone peut valoir 0. Et jamais plus bas que l'écran réel.
    var l=v.clientWidth,q=v.getBoundingClientRect(),h=(navigator.standalone===true?Math.min(v.clientHeight,Math.max(screen.width,screen.height)-Math.max(0,q.top)):v.clientHeight)-ht-bas;if(!l||!h)return;
    var avant=H;ech=Math.min(l/W,h/660);H=h/ech;
    sc.style.width=W+'px';sc.style.height=H+'px';sc.style.transform='translate('+(l-W*ech)/2+'px,'+ht+'px)'+(Math.abs(ech-1)<.004?'':' scale('+ech+')');
    $('ocOcho').style.top=$('ocPasser').style.top=(H-345)+'px';$('ocSmile').style.top=(H-106)+'px';$('ocArrive').style.top=(H-109)+'px';$('ocVue').style.top=(H-205)+'px';$('ocSens').style.top=(H*.444-114)+'px';$('ocReac').style.top=(H-284)+'px';$('ocAnnonce').style.top=(H*.444-36)+'px';
    var d=$('ocSalon');d.querySelector('.oc-deco').style.top=H*.2+'px';d.querySelector('.oc-sieges').style.top=H*.5+'px';$('ocInviter').style.top=Math.min(H-96,H*.73)+'px';if($('ocSalon').style.display==='block')salon();
    if(vu&&vu.mains&&H!==avant){joueurs(vu);tourVu=null;placerTout();temps(vu);}
  }

  // ── Où va chaque carte ────────────────────────────────
  function table(){return{x:196,y:H*.444,r:4,k:.98};}
  function pile(){return{x:88,y:H*.444,r:0,k:.66};}
  function pasMain(n){return Math.max(23,Math.min(76,300/Math.max(1,n-1)));}
  function borne(n){return Math.max(0,(pasMain(n)*(n-1)-300)/2);}
  function adversaires(s){return R.autres(s,moi);}
  function place(s,p,i,n){
    if(p===moi){var g=Math.max(-borne(n),Math.min(borne(n),glisse));return{x:196.5+(i-(n-1)/2)*pasMain(n)+g,y:H-184,r:0,k:.84};}
    var a=adversaires(s),k=a.length>1?(a[0]===p?103:290):196.5,l=a.length>1?108:200;
    return{x:k+(i-(n-1)/2)*Math.min(a.length>1?18:21,l/Math.max(1,n-1)),y:112,r:0,k:.44};
  }
  function tr(p){return 'translate('+p.x+'px,'+p.y+'px) rotate('+p.r+'deg) scale('+p.k+')';}
  function memes(a,b){return Math.abs(a.x-b.x)<.3&&Math.abs(a.y-b.y)<.3&&Math.abs(a.r-b.r)<.1&&Math.abs(a.k-b.k)<.004;}
  function carte(id){
    var c=cartes[id];if(c)return c;
    var e=nouveau('div','oc-c','<div><img alt="" draggable="false"><i></i></div>');c=cartes[id]={id:id,e:e,t:e.firstChild,im:e.querySelector('img'),face:false,p:pile()};
    c.im.src=fichier('dos');e.style.transform=tr(c.p);e.addEventListener('click',function(){toucher(id);});$('ocJeu').appendChild(e);return c;
  }
  function ote(id){var c=cartes[id];if(c){c.e.remove();delete cartes[id];}}
  function montrer(c,face,d,w,col){
    var src=face?fichier(c.id,col):fichier('dos');c.face=face;if(c.src===src)return;c.src=src;
    if(!d){c.im.src=src;return;}d*=VIT;w=(w||0)*VIT;
    setTimeout(function(){if(c.src===src)c.im.src=src;},(w||0)+d/2);
    c.t.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)',offset:.5,easing:'ease-out'},{transform:'scaleX(1)'}],{duration:d,delay:w||0,easing:'ease-in'});
  }
  function aller(c,p,o){
    o=o||{};var a=c.p,d=(o.d||260)*VIT;c.p=p;c.e.style.transform=tr(p);if(o.z!=null)c.e.style.zIndex=o.z;
    if(!o.d||memes(a,p))return;
    var f=[{transform:tr(a)}];if(o.haut)f.push({transform:tr({x:(a.x+p.x)/2,y:Math.min(a.y,p.y)-o.haut+Math.abs(a.y-p.y)*.35,r:(a.r+p.r)/2+(o.tour||0),k:Math.max(a.k,p.k)*1.12}),offset:.5});
    f.push({transform:tr(p)});c.e.animate(f,{duration:d,delay:(o.w||0)*VIT,fill:'backwards',easing:o.ez||'cubic-bezier(.25,.9,.35,1)'});
  }
  function aMoi(s){return s.phase==='jeu'&&s.tour===moi;}
  function main(s,p){return p===moi?R.trier(s.mains[p]):s.mains[p];}
  // Pose d'une main ; neuves : cartes qui arrivent, l'une après l'autre
  function poserMain(s,p,d,neuves,w,pas){
    var m=main(s,p),k=0;m.forEach(function(id,i){
      var c=carte(id),q=place(s,p,i,m.length),n=neuves&&neuves.indexOf(id)>=0,ww=(w||0)+(n?k++*(pas||150):0),choisie=p===moi&&sel===id;
      if(choisie)q={x:q.x,y:q.y-26,r:0,k:.92};
      if(n&&d)montrer(c,p===moi,300,ww);else montrer(c,p===moi,d&&c.face!==(p===moi)?300:0,ww);
      aller(c,q,{d:d&&(n?340:d),w:ww,haut:n?24:0,z:choisie?90:20+i});
      c.e.classList.toggle('non',p===moi&&aMoi(s)&&!R.jouable(s,id));
    });
  }
  function ranger(d){if(vu&&vu.mains)poserMain(vu,moi,d||220);}
  function placerTout(){
    var s=vu,d=s.def.slice(-5);menage(s);
    s.ordre.forEach(function(p){poserMain(s,p,0);});
    d.forEach(function(id,i){var c=carte(id);montrer(c,true,0,0,joker(id)?(i===d.length-1?s.col:null):null);aller(c,Object.assign(table(),{r:c.pose||(c.pose=Math.random()*18-9)}),{z:4+i});});
    talon();
  }
  function menage(s){var la={};s.ordre.forEach(function(p){s.mains[p].forEach(function(id){la[id]=1;});});s.def.slice(-5).forEach(function(id){la[id]=1;});Object.keys(cartes).forEach(function(id){if(!la[id])ote(id);});}
  function talon(){
    var j=$('ocJeu'),e=j.querySelectorAll('.oc-pile');
    if(!e.length){for(var q=0;q<3;q++){var d=nouveau('div','oc-c oc-pile'+(q===2?' oc-pioche':''),'<img alt="" draggable="false" src="'+fichier('dos')+'">');d.addEventListener('click',toucherPioche);j.appendChild(d);}e=j.querySelectorAll('.oc-pile');}
    e.forEach(function(d,q){var p=pile();d.style.transform='translate('+(p.x-q*2)+'px,'+(p.y+4-q*3)+'px) scale('+p.k+')';d.style.zIndex=q;d.style.visibility=vu.pioche.length>q*8?'':'hidden';});
  }

  // ── Joueurs, tour et temps ────────────────────────────
  function joueurs(s){
    var z=$('ocJoueurs'),cle=s.ordre.join()+H;if(z.dataset.cle===cle&&z.firstChild)return;z.dataset.cle=cle;z.innerHTML='';z.style.cssText='left:0;top:0';
    [moi].concat(adversaires(s)).forEach(function(p){
      var a=adversaires(s),e=nouveau('div','oc-j'+(p===moi?' moi':''),'<div class="oc-av"><div class="oc-an"><div class="oc-h d"><i></i></div><div class="oc-h g"><i></i></div></div><img alt=""><span class="oc-sec"></span></div><div class="oc-nom">'+(p===autre?'<span class="oc-dot"></span>':'')+'<b></b></div>');
      e.id='ocJ-'+p;e.style.position='absolute';e.style.left=(p===moi||a.length<2?196.5:a[0]===p?103:290)+'px';e.style.top=(p===moi?H-113:a.length>1?142:148)+'px';
      e.querySelector('img').src=photo(p);e.querySelector('b').textContent=nom(p);z.appendChild(e);
    });
    presence();
  }
  function presence(){var e=$('ocJ-'+autre);if(e)e.classList.toggle('off',!enLigne&&!(S&&S.vue));if(!S||S.phase==='salon')salon();}
  function stopTemps(){if(minuT)minuT();minuT=null;}
  // Le décompte part du moment où CE téléphone voit le tour commencer : aucune horloge à comparer.
  function temps(s){
    var j=s.phase==='jeu';s.ordre.forEach(function(p){
      var e=$('ocJ-'+p),t=j&&s.tour===p,b=e.querySelector('b');e.classList.toggle('actif',t);
      var x=!t?nom(p):p!==moi?'Tour de '+nom(p):s.pris||R.jouables(s,p).length?'À toi de jouer':'Pioche une carte';
      if(b.textContent!==x){b.textContent=x;if(t)b.parentNode.animate([{transform:'scale(.7)'},{transform:'scale(1.1)',offset:.6},{transform:'scale(1)'}],{duration:260,easing:'ease-out'});}
    });
    $('ocJeu').classList.toggle('piocher',aMoi(s)&&!s.pris&&!R.jouables(s,moi).length);
    $('ocPasser').style.display=aMoi(s)&&s.pris?'block':'none';
    var cle=j?s.partie+'/'+s.tid:null;if(cle===tourVu)return;tourVu=cle;stopTemps();if(!j)return;
    var e=$('ocJ-'+s.tour),sec=e.querySelector('.oc-sec'),d=e.querySelectorAll('.oc-h i'),k=[{transform:'rotate(0deg)'},{transform:'rotate(180deg)'}],T=[],tid=s.tid,qui=s.tour;
    var A=[d[0].animate(k,{duration:DUREE/2,fill:'forwards'}),d[1].animate(k,{duration:DUREE/2,delay:DUREE/2,fill:'forwards'})];
    T.push(setTimeout(function(){e.classList.add('bas');},DUREE/2));
    for(var n=5;n>0;n--)(function(n){T.push(setTimeout(function(){e.classList.add('fin');sec.textContent=n;},DUREE-n*1000));})(n);
    if(qui===moi)T.push(setTimeout(function(){fermerChoix();agir(function(s){return R.expirer(s,moi,tid);});},DUREE));
    minuT=function(){A.forEach(function(a){a.cancel();});T.forEach(clearTimeout);e.classList.remove('bas','fin');};
  }

  // ── Effets ────────────────────────────────────────────
  function annonce(t){var a=$('ocAnnonce');a.textContent=t;a.animate([{opacity:0,transform:'scale(.3) rotate(-8deg)'},{opacity:1,transform:'scale(1.18) rotate(3deg)',offset:.22},{opacity:1,transform:'scale(1)',offset:.36},{opacity:1,transform:'scale(1)',offset:.78},{opacity:0,transform:'scale(1.1) translateY(-26px)'}],{duration:850,easing:'ease-out'});}
  function eclats(x,y,cols,n,r){for(var i=0;i<n;i++)(function(i){var b=document.createElement('i'),a=i/n*6.283+Math.random()*.5,q=r*(.6+Math.random()*.5),t=8+Math.random()*9;
    b.style.cssText='width:'+t+'px;height:'+t+'px;border-radius:'+(i%2?'50%':'3px')+';background:'+cols[i%cols.length];$('ocFx').appendChild(b);
    b.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate('+(x+Math.cos(a)*q)+'px,'+(y+Math.sin(a)*q)+'px) rotate(160deg)',offset:.6,easing:'ease-in'},{transform:'translate('+(x+Math.cos(a)*q*1.1)+'px,'+(y+Math.sin(a)*q+40)+'px) scale(0) rotate(300deg)'}],{duration:620+Math.random()*260,easing:'cubic-bezier(.1,.8,.3,1)'}).onfinish=function(){b.remove();};})(i);}
  function secouer(e,f){if(e)e.animate([0,-1,1,-.7,.6,-.3,0].map(function(v){return{translate:v*f+'px 0'};}),{duration:360});}
  // L'image est décodée avant de bouger, et chaque étape a les mêmes transformations : pas d'à-coup
  function bulle(p,r){
    var e=$('ocJ-'+p);if(!e||REAC.indexOf(r)<0)return;var o=e.querySelector('.oc-bulle');if(o)o.remove();
    var b=nouveau('div','oc-bulle','<img alt="" src="'+IMG+'r-'+r+'.webp">'),m=b.firstChild;b.style.opacity=0;e.querySelector('.oc-av').appendChild(b);
    function k(s,a,t,o,z){return{transform:'scale('+s+') rotate('+a+'deg)',offset:t,opacity:o,easing:z||'ease-in-out'};}
    function va(){if(!b.isConnected)return;b.animate([k(.2,-14,0,0,'cubic-bezier(.2,.8,.3,1)'),k(1.14,5,.11,1),k(1,0,.2,1),k(1,-7,.34,1),k(1,7,.5,1),k(1,-4,.64,1),k(1,0,.76,1),k(1,0,.9,1,'ease-in'),k(.5,0,1,0)],{duration:2400}).onfinish=function(){b.remove();};}
    (m.decode?m.decode():Promise.resolve()).then(va,va);
  }

  // ── Passer d'un état à l'autre, dans l'ordre, sans en sauter ──
  function recevoir(s){
    if(!s||!ouvert)return;
    if(s.v!==3){mp.deleteGame();mp.stopAll();mp.enterLobby();return;}      // partie d'une ancienne version
    if(S&&s.sig===S.sig&&s.seq===S.seq)return;
    S=s;if(s.phase!=='salon')sans=autreSans=false;
    if(s.react&&s.react.id!==reacVu){var neuf=reacVu||Date.now()-s.react.id<6000;reacVu=s.react.id;if(neuf&&s.react.p!==moi)bulle(s.react.p,s.react.r);}
    if(s.solo&&spect)dire('etat',s);
    file.push(s);if(file.length>4)file=file.slice(-1);
    derouler();piloter();
  }
  async function derouler(){
    if(occupe)return;occupe=true;
    while(file.length&&ouvert){var s=file.shift(),a=vu,ms=0;try{ms=dessiner(a,s)*VIT;}catch(e){console.error('[OCHO]',e);}vu=s;try{apres(s,ms);}catch(e2){console.error('[OCHO]',e2);}if(ms)await dodo(ms);}
    occupe=false;if(file.length&&ouvert)derouler();
  }
  function dessiner(a,s){
    if(s.phase==='salon'){if(a&&a.phase!=='salon'||!a)nettoyer();return 0;}
    $('ocSalon').style.display='none';document.querySelector('#ochoView .oc-titre b').style.visibility='';joueurs(s);
    var nv=!a||!a.ev||a.partie!==s.partie||a.phase==='salon',e=s.ev;
    if(!nv&&a.ev.id===e.id&&a.ev.k===e.k&&a.ev.p===e.p&&a.ev.c===e.c&&a.ev.u===e.u){vu=s;return 0;}      // réaction, présence : rien à bouger
    if(e.k==='donne'&&!nv&&a.ev.id===e.id){vu=s;placerTout();return 0;}      // les deux ont lancé au même instant : l'autre jeu a été gardé
    if(e.k==='donne'){if(nv)nettoyer();return donne(s);}
    if(nv||e.id!==a.ev.id+1){vu=s;placerTout();return 0;}
    vu=s;sel=null;
    var neuves={},w=0;s.ordre.forEach(function(p){neuves[p]=s.mains[p].filter(function(id){return !cartes[id];});});
    if(e.k==='pose'){
      var c=carte(e.c),v=R.C[e.c].v,sp=/^(8|swap|block|rev|\+)/.test(v),t=table(),d=sp?440:330,cols=[COUL[s.col],'#fff'];t.x+=Math.random()*8-4;t.y+=Math.random()*6-3;t.r=c.pose=Math.random()*20-10;
      c.e.classList.remove('non');montrer(c,true,c.face?0:d*.8);aller(c,t,{d:d,haut:sp?80:34,tour:sp?14:0,z:100,ez:'cubic-bezier(.45,.05,.55,1)'});
      menage(s);talon();
      s.def.slice(-5).forEach(function(id,i){if(id!==e.c&&cartes[id])cartes[id].e.style.zIndex=4+i;});
      if(!s.gagnant&&v!=='swap')poserMain(s,e.p,240);
      setTimeout(function(){c.e.style.zIndex=10;vibre();
        if(joker(e.c))montrer(c,true,260,0,s.col);
        if(s.gagnant)eclats(t.x,t.y,TOUTES,26,190);
        else if(v[0]==='+'){annonce(v);eclats(t.x,t.y,cols,12,110);secouer($('ocJ-'+e.cible),9);if(e.cible==='patate')bulle('patate',v==='+2'?'triste':'calme');}
        else if(v==='block'){annonce('Bloqué !');eclats(t.x,t.y,cols,12,110);secouer($('ocJ-'+e.cible),9);}
        else if(v==='rev'){annonce(s.ordre.length>2?'Inversion':'Rejoue !');eclats(t.x,t.y,cols,12,110);sens(s,true);}
        else if(v==='8')eclats(t.x,t.y,TOUTES,20,150);
        else if(v==='swap')annonce('Échange');
        else eclats(t.x,t.y,cols,7,72);},d*VIT);
      if(s.gagnant){if(s.gagnant==='patate')setTimeout(function(){bulle('patate','rire');},500);return d+900;}
      if(v[0]==='+'){w=d+330;poserMain(s,e.cible,260,neuves[e.cible],w,170);return w+340+170*e.n-120;}
      if(v==='swap'){w=d+260;[e.p,e.cible].forEach(function(p){main(s,p).forEach(function(id,i){var q=carte(id);montrer(q,p===moi,q.face===(p===moi)?0:420,w+i*26);aller(q,place(s,p,i,s.mains[p].length),{d:600,w:w+i*26,haut:16,tour:p===moi?-24:24,z:20+i});q.e.classList.remove('non');});});return w+700;}
      if(v==='block'||v==='rev')return d+560;
      return d+60;
    }
    if(e.k==='contre'){annonce(e.p===moi?'Contré !':e.cible===moi?'Oublié !':'Contré !');secouer($('ocJ-'+e.cible),9);vibre('medium');if(e.p==='patate')bulle('patate','diable');poserMain(s,e.cible,260,neuves[e.cible],300);return 560;}
    if(e.k==='ocho'){annonce('Ocho !');eclats($('ocJ-'+e.p).offsetLeft+90,$('ocJ-'+e.p).offsetTop+30,['#ffd012','#fff'],14,90);vibre();return 200;}
    if(e.k==='temps'&&e.p===moi)annonce('Temps écoulé');
    menage(s);s.ordre.forEach(function(p){poserMain(s,p,240,neuves[p]);});talon();
    return e.n?330:60;
  }
  function donne(s){
    if(entree){entree=false;$('ocMsg').style.display='none';}
    vu=s;nettoyer();$('ocSalon').style.display='none';joueurs(s);talon();var w=60,n=s.mains[s.ordre[0]].length;
    for(var i=0;i<n;i++)s.ordre.forEach(function(p){var m=main(s,p);if(!m.length)return;var c=carte(m[i]),q=place(s,p,i,m.length);montrer(c,p===moi,300,w);aller(c,q,{d:380,w:w,haut:26,z:20+i});w+=s.ordre.length>2?52:75;});
    var t=carte(s.def[0]);w+=260;montrer(t,true,360,w);aller(t,table(),{d:440,w:w,haut:46,z:10});return w+460;
  }
  function nettoyer(){stopTemps();tourVu=null;sel=null;glisse=0;cartes={};$('ocJeu').innerHTML='';$('ocFx').innerHTML='';$('ocJoueurs').innerHTML='';$('ocJeu').classList.remove('piocher');$('ocPasser').style.display=$('ocOcho').style.display='none';$('ocOcho').dataset.k='';clearTimeout(contreT);fermerChoix();}
  // Ce qui suit l'animation : tour, boutons, fenêtres
  function apres(s,ms){
    var jeu=s.phase==='jeu';$('ocAbandon').style.visibility=jeu&&!s.vue?'':'hidden';$('ocSmile').style.display=s.phase==='salon'||s.vue?'none':'grid';$('ocVue').style.display=jeu&&s.vue?'block':'none';$('ocSens').style.display=s.phase!=='salon'&&s.ordre.length>2&&!s.vue?'block':'none';if(s.phase!=='salon')setTimeout(function(){if(vu===s)sens(s);},ms);if(s.phase==='salon')tiroir(false);
    document.querySelector('#ochoView .oc-manches').innerHTML=s.phase==='salon'?'':[0,1,2,3,4,5].map(function(i){return '<i class="'+(s.hist[i]||'')+'"></i>';}).join('');
    if(s.phase==='salon'){salon();fin(null);return;}
    setTimeout(function(){if(vu!==s)return;poserMain(s,moi,0);temps(s);boutonOcho(s);if(jeu)fin(null);else fin(s);},ms);
  }
  // Les deux flèches autour de la pile se retournent quand le sens s'inverse
  function sens(s,anime){
    var e=$('ocSens'),v=(s.sens||1)+'';if(e.dataset.v===v)return;e.dataset.v=v;var t='scaleX('+v+')';e.style.transform=t;
    if(anime)e.animate([{transform:'scaleX('+-v+')',opacity:1},{transform:'scaleX(0) scaleY(1.15)',opacity:1,offset:.5},{transform:t,opacity:1}],{duration:520,easing:'ease-in-out'});
  }
  function attente(s){if(s.ev.k==='donne')return 2100*VIT;if(s.ev.k!=='pose')return 120;var v=R.C[s.ev.c].v;return(v==='swap'?1350:v[0]==='+'?1000:v==='block'||v==='rev'?700:380)*VIT;}
  // Ma dernière carte : « Ocho ! » tout de suite. Celle d'un autre : « Contre ! » après ATTENTE ms, le temps qu'il puisse l'annoncer.
  function boutonOcho(s){
    var o=$('ocOcho'),jeu=s.phase==='jeu'&&!s.vue,a=function(p){return s.mains[p].length===1&&!s.dit[p];},c=jeu&&!a(moi)?R.autres(s,moi).filter(a)[0]:null;
    var k=!jeu?'':a(moi)?'moi':c?c+s.partie+'/'+s.un[c]:'';if((o.dataset.k||'')===k)return;
    o.dataset.k=k;o.dataset.c=c||'';clearTimeout(contreT);o.getAnimations({subtree:true}).forEach(function(x){x.cancel();});o.style.display=k?'block':'none';if(!k)return;
    o.className=c?'contre attend':'mien';o.disabled=!!c;
    o.innerHTML=c?'<i></i><span>Contre !</span>':'<span>Ocho !</span>';
    if(!c){surgir(o);return;}
    pop(o);o.firstChild.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:ATTENTE,fill:'forwards'});
    contreT=setTimeout(function(){if(o.dataset.k!==k)return;o.disabled=false;o.className='contre';surgir(o);},ATTENTE);
  }
  function surgir(o){
    vibre();eclats(W-89,H-316,[$('ocOcho').dataset.c?'#ff4238':'#ffd012'],14,100);
    o.animate([{transform:'scale(.2) rotate(-14deg)'},{transform:'scale(1.22) rotate(5deg)',offset:.45},{transform:'scale(.94) rotate(-2deg)',offset:.72},{transform:'none'}],{duration:420,easing:'ease-out'})
      .onfinish=function(){o.animate([{transform:'none'},{transform:'scale(1.07)'},{transform:'none'}],{duration:800,iterations:8,easing:'ease-in-out'});};
  }

  // ── Mes gestes ────────────────────────────────────────
  function agir(fn){if(!mp)return;mp.act(function(s){var n=fn(s);if(n)n.par=moi;return n;},fini);}
  function libre(){return S&&vu&&!occupe&&vu.seq===S.seq&&aMoi(S);}
  function toucher(id){
    if(!libre()||S.mains[moi].indexOf(id)<0)return;
    if(!R.jouable(S,id)){secouer(carte(id).e,6);return;}
    if(sel!==id){sel=id;vibre();ranger(180);return;}
    var v=R.C[id].v,tid=S.tid,a=adversaires(S);
    function va(col,cible){sel=null;agir(function(s){return s.tid===tid?R.poser(s,moi,id,col,cible):null;});}
    if(v==='8')choisirCouleur(va);else if(v==='swap'&&a.length>1&&S.mains[moi].length>1)choisirCible(a,function(p){va(null,p);});else va();
  }
  function toucherPioche(){if(!libre())return;sel=null;vibre();agir(function(s){return s.pris?R.passer(s,moi):R.piocher(s,moi);});}
  function fermerChoix(){$('ocChoix').style.display='none';}
  function choisirCouleur(ok){
    var r=$('ocRoue');$('ocCible').style.display='none';r.style.display='block';r.innerHTML='';$('ocChoix').style.display='grid';
    ['heart','diamond','club','spade'].forEach(function(s,i){var m=new Image();m.alt='';m.src=IMG+'jeton-'+s+'.webp';m.style.left=[0,132,132,0][i]+'px';m.style.top=[0,0,132,132][i]+'px';m.onclick=function(e){e.stopPropagation();fermerChoix();ok(s);};r.appendChild(m);
      m.animate([{transform:'scale(0) rotate(-120deg)'},{transform:'scale(1.12)',offset:.7},{transform:'scale(1)'}],{duration:340,delay:i*45,fill:'backwards',easing:'ease-out'});});
    $('ocChoix').onclick=fermerChoix;
  }
  function choisirCible(a,ok){
    var z=$('ocCible');$('ocRoue').style.display='none';z.style.display='flex';z.innerHTML='';$('ocChoix').style.display='grid';
    a.forEach(function(p){var b=nouveau('button','','<img alt=""><b></b>');b.querySelector('img').src=photo(p);b.querySelector('b').textContent=nom(p);b.onclick=function(e){e.stopPropagation();fermerChoix();ok(p);};z.appendChild(b);pop(b);});
    $('ocChoix').onclick=fermerChoix;
  }
  // Plus de 13 cartes : la main glisse sous le doigt
  function glissement(z){
    var x0=null,g0=0,bouge=false;
    z.addEventListener('pointerdown',function(e){bouge=false;x0=null;if(!vu||!vu.mains||!borne(vu.mains[moi].length)||!e.target.closest('.oc-c')||e.clientY<$('ochoView').clientHeight*.55)return;x0=e.clientX;g0=glisse;});
    z.addEventListener('pointermove',function(e){if(x0===null)return;var d=(e.clientX-x0)/ech;if(!bouge&&Math.abs(d)<7)return;bouge=true;var b=borne(vu.mains[moi].length);glisse=Math.max(-b,Math.min(b,g0+d));poserMain(vu,moi,0);});
    ['pointerup','pointercancel'].forEach(function(t){window.addEventListener(t,function(){x0=null;});});
    z.addEventListener('click',function(e){if(bouge){e.stopPropagation();bouge=false;}},true);
  }

  // ── Réactions ─────────────────────────────────────────
  function tiroir(o){
    var r=$('ocReac');if((r.dataset.o==='1')===o)return;r.dataset.o=o?1:0;r.style.pointerEvents=o?'':'none';
    if(o){r.style.display='flex';r.style.zIndex=5;r.animate([{transform:'translateY(30px) scale(.9)',opacity:0},{transform:'translateY(0) scale(1)',opacity:1}],{duration:180,easing:'ease-out'});}
    else r.animate([{transform:'translateY(0) scale(1)',opacity:1},{transform:'translateY(14px) scale(.95)',opacity:0}],{duration:130,easing:'ease-in'}).onfinish=function(){if(r.dataset.o==='0'){r.style.display='none';r.style.zIndex='';}};
  }
  function reagir(r){
    tiroir(false);if(!S||Date.now()-reacA<1500)return;reacA=Date.now();vibre();bulle(moi,r);reacVu=reacA;
    mp.act(function(s){if(s.phase==='salon')return null;s.react={p:moi,r:r,id:reacA};return s;});
  }

  // ── La patate : un seul téléphone la fait jouer (celui qui a agi en dernier), l'autre prend le relais s'il ne répond plus ──
  function piloter(){
    var s=S,pat=s.phase==='jeu'&&!s.vue&&s.ordre.indexOf('patate')>=0,retard=s.par===moi?0:6000;
    if(!pat||s.tour!=='patate'||robotTid!==s.tid){clearTimeout(robotT);robotT=null;robotTid=0;}
    if(pat&&s.tour==='patate'&&!robotT){var tid=robotTid=s.tid;robotT=setTimeout(function(){robotT=null;mp.act(function(x){return x.tid===tid?R.robot(x):null;},fini);},attente(s)+650+Math.random()*700+retard);}
    // elle annonce sa dernière carte, et contre ceux qui oublient
    var la={};if(pat)s.ordre.forEach(function(p){if(s.un[p]&&!s.dit[p]){var k=s.partie+'/'+p+s.un[p];la[k]=1;if(!veilleurs[k])veilleurs[k]=setTimeout(function(){
      mp.act(function(x){return x.phase!=='jeu'||!x.un[p]?null:p==='patate'?R.annoncer(x,p):R.contrer(x,'patate',p);});},attente(s)+(p==='patate'?2000+Math.random()*1400:5500)+retard);}});
    Object.keys(veilleurs).forEach(function(k){if(!la[k]){clearTimeout(veilleurs[k]);delete veilleurs[k];}});
  }

  // ── Écran d'attente ───────────────────────────────────
  function salon(){
    if(!ouvert)return;var z=$('ocSalon'),pat=S?S.patate:patateVoulue,seul=!enLigne,hors=pat&&enLigne&&sans,la=ailleurs(),choix=pat&&enLigne&&!la;z.style.display='block';$('ocAbandon').style.visibility='hidden';$('ocSmile').style.display='none';
    document.querySelector('#ochoView .oc-titre b').style.visibility='hidden';
    var d=z.querySelector('.oc-deco');if(!d.firstChild)TITRE.forEach(function(t,i){var m=new Image();m.alt='';m.src=IMG+'titre-'+(i+1)+'.webp';m.style.transform=t;d.appendChild(m);
      m.animate([{transform:t+' translateY(50px) scale(.4)',opacity:0},{transform:t+' translateY(-8px) scale(1.06)',opacity:1,offset:.7},{transform:t}],{duration:460,delay:i*90,fill:'backwards',easing:'ease-out'});});
    var cle=[seul,pat,hors,la,autreSans,nom(autre),photo(moi),photo(autre)].join(),g=z.querySelector('.oc-sieges');
    if(g.dataset.cle!==cle){var avant=g.dataset.pat;g.dataset.cle=cle;g.dataset.pat=pat?1:0;g.innerHTML='';
      [moi,autre,'patate'].forEach(function(p){
        var vide=p==='patate'?!pat:p===autre&&hors,e=nouveau(p==='patate'||p===autre&&choix?'button':'div','oc-siege '+p+(vide?' vide':p===autre&&la?' ailleurs':p===autre&&seul?' absent':''),
          '<span>'+(vide?ICO.plus:'<img alt="">')+(p==='patate'&&pat||p===autre&&choix&&!hors?'<em>'+ICO.croix+'</em>':'')+'</span><b></b><small></small>');
        if(!vide)e.querySelector('img').src=photo(p);e.querySelector('b').textContent=nom(p);
        e.querySelector('small').innerHTML=p===autre?(hors?'Ajouter':'<i></i>'+(la?(autreSans?'Joue sans toi':'Avec la patate'):seul?'Pas encore là':'En ligne')):p==='patate'?(vide?'Ajouter':seul||hors||la?'Joue avec toi':'Joue avec vous'):'Toi';
        g.appendChild(e);if(p==='patate'&&pat&&avant==='0')pop(e.firstChild);});}
    var b=$('ocLancer'),v=$('ocInviter'),cp=contrePatate();
    v.style.display=la?'block':'none';v.disabled=!!invite;v.textContent=invite===2?nom(autre)+' continue sans toi':invite?'Demande envoyée':'Demander à rejoindre';
    b.style.display=la&&!cp?'none':'block';b.style.top=Math.min(H-96,H*.73)+(la?58:0)+'px';
    b.disabled=!cp&&(seul||!S);b.textContent=cp?'Jouer contre la patate':seul?'En attente de '+nom(autre):S?'Jouer':'Connexion';
  }

  // ── Partie contre la patate seule : tout se passe sur ce téléphone, rien n'est envoyé ni compté dans les scores du couple ──
  function contrePatate(){return (S?S.patate&&S.phase==='salon':patateVoulue)&&(!enLigne||sans||ailleurs());}
  function jouerSeul(g){
    var reseau=mp,e=R.salon(true),rien=function(){};
    mp={act:function(fn,cb){var n=e&&fn(JSON.parse(JSON.stringify(e)));if(!n)return;n.seq=e.seq+1;n.sig='solo'+n.seq;e=n;recevoir(n);if(cb)cb(n);},
      abandonNow:function(cb){e=null;cb();},leave:function(){e=null;},deleteGame:rien,stopAll:rien,resetState:rien,enterLobby:rien,upsertPresence:rien,deletePresence:rien,refreshRates:rien};
    if(reseau)reseau.leave();raz();agir(function(s){return g?R.reprendre(s,moi,g):R.lancer(s,moi);});
    sans=false;dire('solo');
  }
  // Messages directs entre les deux téléphones (rien en base) : solo = je joue avec la patate, sans = je t'ai retiré, ici = je t'attends, invite, non, etat = ma partie que tu regardes, entre = tu entres dans la partie, fin = je quitte
  function ailleurs(){return (!enLigne||autreSans)&&Date.now()-soloAutre<22000;}
  function monEtat(){return S&&S.solo?'solo':sans?'sans':'ici';}
  function sansAutre(v){if(v===sans)return;sans=v;dire(monEtat());}
  function dire(e,s){if(canal)try{canal.send({type:'broadcast',event:'ocho',payload:{de:moi,e:e,s:s}});}catch(x){}}
  function ecouter(){
    var u=typeof yamGetUser==='function'?yamGetUser():null;if(canal||!ouvert||!u||!u.couple_id)return;
    if(!window._yamRT){setTimeout(ecouter,1000);return;}
    canal=window._yamRT.channel('ocho_'+u.couple_id).on('broadcast',{event:'ocho'},function(m){entendre(m.payload||{});});
    canal.subscribe(function(t){if(t==='SUBSCRIBED')dire(monEtat());});
    clearInterval(battement);battement=setInterval(function(){if(!document.hidden&&(monEtat()!=='ici'||ailleurs())){dire(monEtat());if(spect&&S&&S.solo)dire('etat',S);}},8000);
  }
  function seTaire(){clearInterval(battement);if(!canal)return;dire('fin');var c=canal;canal=null;try{window._yamRT.removeChannel(c);}catch(e){}}
  function entendre(m){
    if(!ouvert||m.de!==autre)return;var solo=S&&S.solo;
    if(solo)arrivee(m.e==='ici'||m.e==='invite');
    if(m.e==='etat'){regarder(m.s);return;}
    if(m.e==='entre'){if(S&&S.vue){clearTimeout(vueT);vueT=setTimeout(finVue,15000);soloAutre=0;entree=true;message('Tu entres dans la partie',[]);}return;}
    if(m.e==='fin'&&S&&S.vue){finVue();return;}
    if(m.e==='fin'&&reprise){seulFinalement();return;}
    if(m.e==='ici'){if(mp&&!S)mp.activerLobby();if(solo||sans)dire(monEtat());if(soloAutre){soloAutre=invite=0;autreSans=false;salon2();}}
    else if(m.e==='solo'||m.e==='sans'){if(solo)return;var su=ailleurs()&&!autreSans;soloAutre=Date.now();autreSans=m.e==='sans';if(!su&&!autreSans)dire(monEtat());if(!autreSans)enLigne=false;salon2();setTimeout(salon2,22100);}
    else if(m.e==='fin'){soloAutre=invite=0;autreSans=false;salon2();if(appele){appele=false;$('ocMsg').style.display='none';}}
    else if(m.e==='non'){invite=2;salon2();setTimeout(function(){if(invite===2){invite=0;salon2();}},30000);}
    else if(m.e==='invite'&&(solo||sans)){vibre('medium');appele=true;message(nom(autre)+' veut jouer avec toi',[['Refuser','sobre',function(){appele=false;dire('non');}],['Accepter','bleu',accepter]],solo?'<p>Entrée à la prochaine manche</p>':'');}
  }
  // Je joue contre la patate et l'autre est dans la salle d'attente : son profil reste en bas à gauche tant qu'il donne signe de vie.
  function arrivee(v){
    clearTimeout(iciT);var e=$('ocArrive'),o=!!(v&&S&&S.solo);if(!o)spect=false;e.classList.toggle('vue',spect);if(o)iciT=setTimeout(arrivee,22000);
    if(o===(e.style.display==='block'))return;e.style.display=o?'block':'none';if(!o)return;
    e.querySelector('img').src=photo(autre);e.querySelector('b').textContent=nom(autre);vibre();pop(e);
  }
  // L'autre a demandé à me rejoindre : il regarde ma partie en direct, puis entre à la manche suivante (les scores continuent).
  function accepter(){
    appele=false;if(!S||!S.solo){sansAutre(false);salon();return;}
    spect=true;arrivee(true);dire('etat',S);
  }
  function faireEntrer(){
    reprise={phase:S.phase,victoires:S.victoires,hist:S.hist,gagnant:S.gagnant};dire('entre');mp.leave();raz();
    sans=enLigne=autreSans=false;soloAutre=invite=0;entree=true;salon();message(nom(autre)+' entre dans la partie',[]);connecter();clearTimeout(entreT);entreT=setTimeout(seulFinalement,14000);
  }
  function seulFinalement(){
    clearTimeout(entreT);var g=reprise;reprise=null;if(!g||!ouvert)return;
    entree=false;jouerSeul(g);message(nom(autre)+' n\'est plus là',[['Continuer','bleu']]);
  }
  // Spectateur : je suis ajouté à la partie reçue avec une main vide ; rien ne part d'ici.
  function regarder(s){
    if(!s||s.v!==3||!s.ordre||entree||S&&!S.vue)return;
    clearTimeout(vueT);vueT=setTimeout(finVue,22000);if(S&&s.debut===S.debut&&s.seq<=S.seq)return;
    s.solo=false;s.vue=true;s.ordre.push(moi);s.mains[moi]=[];s.victoires[moi]=0;invite=0;soloAutre=Date.now();recevoir(s);
  }
  function finVue(){clearTimeout(vueT);if(!ouvert||!S||!S.vue)return;entree=false;raz();soloAutre=invite=0;autreSans=false;salon();message(nom(autre)+' a quitté la partie',[['Fermer','bleu']]);}
  function salon2(){if(ouvert&&!(S&&(S.solo||S.vue||S.phase!=='salon')))salon();}
  function inviterAutre(){vibre();invite=1;dire('invite');salon();setTimeout(function(){if(invite===1){invite=0;salon2();}},12000);}

  // ── Fenêtres ──────────────────────────────────────────
  function boite(z,titre,boutons,milieu){
    var v=$(z),b=v.firstChild;b.innerHTML='<b></b>'+(milieu||'')+'<div class="oc-duo"></div>';b.firstChild.textContent=titre;
    boutons.forEach(function(x){var e=nouveau('button','oc-btn '+(x[1]||''));e.textContent=x[0];e.onclick=function(){if(z==='ocMsg')v.style.display='none';if(x[2])x[2]();};b.lastChild.appendChild(e);});
    v.style.display='grid';pop(b,260);
  }
  function message(t,b,m){boite('ocMsg',t,b,m);}
  function fin(s){
    if(!s){if(boiteFin){boiteFin='';$('ocFin').style.display='none';}return;}
    var cle=s.partie+'/'+s.hist.length+s.phase;if(boiteFin===cle)return;boiteFin=cle;
    var max=Math.max.apply(0,s.ordre.map(function(p){return s.victoires[p];})),tete=s.ordre.filter(function(p){return s.victoires[p]===max;}),f=s.phase==='fin';
    var q=f?(tete.length>1?null:tete[0]):s.gagnant,t=!q?'Égalité !':(q===moi?'Tu gagnes ':nom(q)+' gagne ')+(f?'la partie':'la manche');
    var l=s.vue?adversaires(s):[moi].concat(adversaires(s));
    boite('ocFin',t,s.vue?[]:f?[['Quitter','sobre',function(){mp.deleteGame();quitter();}],['Rejouer','',function(){if(spect)faireEntrer();else agir(s.solo?function(x){x=R.rejouer(x);return x&&R.lancer(x,moi);}:R.rejouer);}]]:[['Manche suivante','',function(){if(spect)faireEntrer();else agir(R.suite);}]],'<div class="oc-scores">'+l.map(function(p){return '<div class="'+((f?tete.indexOf(p)>=0:p===q)?'g':'')+'"><img alt=""><span></span><b>'+s.victoires[p]+'</b></div>';}).join('')+'</div>'+(s.vue?'<p>Tu entres à la prochaine manche</p>':''));
    [].forEach.call($('ocFin').querySelectorAll('.oc-scores>div'),function(d,i){d.querySelector('img').src=photo(l[i]);d.querySelector('span').textContent=nom(l[i]);});
    if(q===moi)eclats(196,H*.35,TOUTES,28,220);
    if(f&&!s.solo&&typeof window.yamFlameActivity==='function')window.yamFlameActivity('ocho_together');
  }
  // Appelé une seule fois par partie, sur le téléphone qui a joué le dernier coup
  function fini(s){
    if(s.solo||s.phase!=='fin'||s.ev.k!=='pose')return;
    var u=typeof yamGetUser==='function'?yamGetUser():null;if(!u||!u.couple_id||typeof sb2Post!=='function')return;
    var l=s.hist.slice(s.depuis||0),v={girl:0,boy:0};l.forEach(function(p){v[p]++;});   // seulement les manches jouées ensemble
    var g=v.girl,b=v.boy,sec=Math.round((Date.now()-s.debut)/1000);
    ['girl','boy'].forEach(function(r){sb2Post('game_scores',{couple_id:u.couple_id,game_id:'ocho',player_role:r,score:Math.round(v[r]/l.length*1000),moves:v[r],time_seconds:Math.max(0,sec),winner_role:g===b?null:g>b?'girl':'boy',user_id:u.id}).catch(function(){});});
  }

  // ── Ouverture, fermeture ──────────────────────────────
  function charger(){[].forEach.call($('ocReac').querySelectorAll('img'),function(m){m.loading='eager';if(m.decode)m.decode().catch(function(){});});
    R.C.forEach(function(c,i){if(i%2===0)new Image().src=fichier(i);});R.COUL.forEach(function(s){new Image().src=IMG+'jeton-'+s+'.webp';new Image().src=IMG+s+'-8.webp';new Image().src=IMG+s+'-swap.webp';});
  }
  function mesPhotos(){
    var u=typeof yamGetUser==='function'?yamGetUser():null;if(!u||!u.couple_id||photos.ok)return;photos.ok=1;
    fetch(SB_URL+'/rest/v1/profiles?couple_id=eq.'+u.couple_id+'&select=id,role',{headers:sb2Headers()}).then(function(r){return r.ok?r.json():[];}).then(function(l){
      (Array.isArray(l)?l:[]).forEach(function(p){if(p.role!=='girl'&&p.role!=='boy')return;var i=new Image(),url=SB_URL+'/storage/v1/object/public/images/avatars/'+p.id+'.jpg';i.onload=function(){photos[p.role]=url;var e=document.querySelector('#ocJ-'+p.role+' .oc-av>img');if(e)e.src=url;if(!S||S.phase==='salon')salon();};i.src=url;});
    }).catch(function(){photos.ok=0;});
  }
  // Pas de _yamSlide : l'iPhone ne peint la zone de l'heure que si <html> change de couleur AVANT que la page apparaisse
  function derriere(oui){
    document.body.classList.toggle('oc-plein',oui);document.documentElement.toggleAttribute('data-yam-ocho',oui);var v=$('ochoView');
    if(!oui){document.querySelectorAll('.oc-cache').forEach(function(e){e.classList.remove('oc-cache');});return;}
    for(var n=v;n&&n!==document.body;n=n.parentNode)[].forEach.call(n.parentNode.children,function(e){if(e!==n&&!/^(SCRIPT|STYLE|LINK)$/.test(e.tagName)&&!/Modal|toast/i.test(e.id+e.className))e.classList.add('oc-cache');});
  }
  function raz(){S=vu=null;arrivee();$('ocVue').style.display=$('ocSens').style.display='none';file=[];reacVu=0;boiteFin='';clearTimeout(robotT);robotT=null;robotTid=0;Object.keys(veilleurs).forEach(function(k){clearTimeout(veilleurs[k]);});veilleurs={};nettoyer();$('ocFin').style.display='none';document.querySelector('#ochoView .oc-manches').innerHTML='';tiroir(false);}
  window.openOcho=function(){
    var p=(typeof getProfile==='function'?getProfile():null)||(typeof yamGetUser==='function'&&yamGetUser()?yamGetUser().role:null);
    if(!p){if(window.v2ShowLogin)window.v2ShowLogin();return;}
    if(ouvert)return;
    sans=patateVoulue=entree=false;reprise=null;soloAutre=invite=0;autreSans=false;page();moi=p;autre=p==='girl'?'boy':'girl';ouvert=true;enLigne=false;$('ocMsg').style.display='none';raz();
    var v=$('ochoView');derriere(true);v.classList.add('active');window.scrollTo({top:0,behavior:'instant'});$('ocScene').animate([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'});
    var nav=document.querySelector('.bottom-nav');if(nav)nav.style.display='none';
    var m=$('themeColorMeta');if(m){themeAvant=m.getAttribute('content');m.setAttribute('content','#172127');}
    if(typeof window._corePresenceSuspend==='function')window._corePresenceSuspend();
    taille();mesPhotos();salon();setTimeout(function(){if(ouvert){taille();charger();}},300);setTimeout(revoir,1000);
    connecter();ecouter();
  };
  function connecter(){
    // un moteur quitté (page fermée, partie contre la patate) dont une réponse arrive en retard est coupé
    var m,si=function(f){return function(){if(ouvert&&mp===m)return f.apply(null,arguments);setTimeout(function(){m.leave();},0);};},conf={gameTable:'ocho_games',presenceTable:'ocho_presence',waitModalId:'ochoWaitModal',countdownModalId:'ochoCountdownModal',deleteOnLeave:true,staleGameMinutes:30,lobbyInterval:1200,
      buildInitialState:function(){return R.salon(patateVoulue);},
      onWaiting:function(){if(S&&S.vue)return;S=null;salon();},
      onLobbyTick:function(g,b){var o=autre==='girl'?g:b;if(o!==enLigne){enLigne=o;salon2();}},
      onMatchFound:function(r){clearTimeout(vueT);clearTimeout(entreT);var g=reprise;reprise=null;raz();enLigne=true;recevoir(r.state);if(g){agir(function(s){return R.reprendre(s,null,g);});return;}if(patateVoulue&&r.state.phase==='salon'&&!r.state.patate)agir(function(s){return R.inviter(s,true);});},
      onStateUpdate:function(r){recevoir(r.state);},
      onPresenceUpdate:function(o){o=!!o;if(o===enLigne)return;enLigne=o;presence();if(o&&horsT===1){horsT=0;$('ocMsg').style.display='none';}},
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
    clearTimeout(vueT);clearTimeout(entreT);reprise=null;entree=false;seTaire();ouvert=false;derriere(false);stopTemps();raz();$('ocMsg').style.display='none';
    $('ochoView').classList.remove('active');
    if(document.documentElement.getAttribute('data-yam-tab')!=='jeux'&&window.yamSwitchTab)window.yamSwitchTab('jeux');
    var t=$('yamJeuxTab');if(t)t.animate([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'});
    var nav=document.querySelector('.bottom-nav');if(nav)nav.style.display='';
    var m=$('themeColorMeta');if(m&&themeAvant)m.setAttribute('content',themeAvant);
    if(typeof window._corePresenceResume==='function')window._corePresenceResume();
  }
  page();   // dès le chargement : l'appli surveille les pages de jeu présentes au démarrage pour remettre la barre du bas
  window.__ocho=function(){return{S:S,vu:vu,occupe:occupe,file:file.length,cartes:Object.keys(cartes).length};};
})();
