// app-skyjo.js — Skyjo : table de jeu, écran d'attente, réactions, partie avec ou contre la patate
// Version 5 — Dépendances : app-core.js, app-account.js, app-multiplayer.js, app-skyjo-regles.js ; style : css/ocho.css (classes oc- communes) puis css/skyjo.css
// Images : assets/skyjo/ (cartes), assets/ocho/ (réactions, patate).
// Performances : chaque carte est une image posée une fois puis seulement déplacée (transform) ;
// aucun SVG animé, aucune boucle requestAnimationFrame, aucun flou, rien ne tourne quand personne ne joue.
(function(){
  'use strict';
  var R=window.SkyjoRegles,IMG='assets/ocho/',CARTES='assets/skyjo/',W=393,DUREE=25000,VIT=.8;   // VIT : durée des animations de cartes (plus petit = plus rapide)
  var REAC=['rire','sourire','cool','bisou','calme','triste','diable'],TOUTES=['#2f55ff','#1fb0ff','#18c271','#ffc21a','#ff3b3b'];
  var mp=null,moi=null,autre=null,S=null,vu=null,enLigne=false,patateVoulue=false;
  var H=793,ech=1,G=null,file=[],occupe=false,cartes={},tap=null,tourVu=null,minuT=null,ouvert=false;
  var photos={},boiteFin='',reacVu=0,reacA=0,robotT=null,robotTid=0,horsT=0,themeAvant=null,sans=false,soloAutre=0,autreSans=false,invite=0,appele=false,canal=null,battement=null;
  var iciT=null,revT=null,spect=false,vueT=null,reprise=null,entreT=null,entree=false;
  function $(i){return document.getElementById(i);}
  function fichier(id,petit){if(id==='dos')return CARTES+'dos.webp';return CARTES+(petit?'p':'g')+String(R.V[id]).replace('-','m')+'.webp';}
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
  function page(){
    if($('skyjoView').firstChild)return;
    var v=$('skyjoView');
    v.innerHTML='<div id="skScene"><div id="skLueur"></div><div id="skJeu"></div><div id="skJoueurs"></div><button id="skSmile" class="oc-rond" aria-label="Réagir">'+ICO.visage+'</button>'+
      '<div id="skVue">Tu entres à la prochaine manche</div><div id="skArrive"><span><img alt=""><i></i></span><b></b></div><div id="skAnnonce"></div><div id="skFx"></div>'+
      '<div id="skReac">'+REAC.map(function(r){return '<button data-r="'+r+'" aria-label="'+r+'"><img alt="" loading="lazy" src="'+IMG+'r-'+r+'.webp"></button>';}).join('')+'</div>'+
      '<div id="skSalon"><div class="oc-deco"></div><div class="oc-sieges"></div><button id="skInviter" class="oc-btn bleu"></button><button id="skLancer" class="oc-btn"></button></div>'+
      '<div class="oc-tete"><button id="skRetour" class="oc-rond" aria-label="Retour">'+ICO.retour+'</button><div class="oc-titre"><b>Skyjo</b><div id="skManche"></div></div><button id="skAbandon" class="oc-rond" aria-label="Abandonner">'+ICO.drapeau+'</button></div>'+
      '<div id="skFin" class="oc-voile"><div class="oc-boite"></div></div><div id="skMsg" class="oc-voile"><div class="oc-boite"></div></div></div>';
    $('skRetour').onclick=function(){if(S&&S.solo&&S.phase!=='salon'&&S.phase!=='fin')message('Quitter la partie ?',[['Annuler','sobre'],['Quitter','',quitter]]);else quitter();};
    $('skAbandon').onclick=function(){message('Abandonner la partie ?',[['Annuler','sobre'],['Abandonner','',function(){mp.abandonNow(fermer);}]]);};
    v.querySelector('.oc-titre').onclick=function(){if(!S||!S.totaux||S.phase!=='depart'&&S.phase!=='jeu')return;message('Scores',[['Fermer','bleu']],tableau(S,false));noms('skMsg',S);};
    $('skSmile').onclick=function(e){e.stopPropagation();tiroir($('skReac').dataset.o!=='1');};
    $('skReac').onclick=function(e){var b=e.target.closest('button');if(b)reagir(b.dataset.r);};
    $('skLancer').onclick=function(){if(contrePatate())jouerSeul(null);else if(S)agir(function(s){return R.lancer(s);});};
    $('skInviter').onclick=inviterAutre;
    $('skSalon').addEventListener('click',function(e){if(e.target.closest('button.'+autre)){vibre();sansAutre(!sans);salon();return;}if(!e.target.closest('.patate'))return;vibre();var oui=S?!S.patate:!patateVoulue;patateVoulue=oui;if(!oui)sansAutre(false);if(S)agir(function(s){return R.inviter(s,oui);});else salon();});
    v.addEventListener('click',function(e){if($('skReac').dataset.o==='1'&&!e.target.closest('#skReac'))tiroir(false);});
    window.addEventListener('resize',revoir);if(window.visualViewport)visualViewport.addEventListener('resize',revoir);
    document.addEventListener('visibilitychange',function(){if(!ouvert||!mp)return;if(document.hidden)mp.deletePresence();else mp.upsertPresence();mp.refreshRates();});
    window.addEventListener('pagehide',function(){if(ouvert&&mp)mp.deletePresence();});
    window.addEventListener('pageshow',function(){if(ouvert&&mp&&!document.hidden){mp.upsertPresence();mp.refreshRates();}});
  }
  // La scène fait toujours 393 de large ; seule la hauteur varie.
  // l'iPhone change de hauteur (852/793) parfois sans prévenir : on remesure tout de suite, puis une fois posé
  function revoir(){if(!ouvert)return;taille();clearTimeout(revT);revT=setTimeout(function(){if(ouvert)taille();},400);}
  function taille(){
    var v=$('skyjoView'),sc=$('skScene'),ins=nouveau('div');
    ins.style.cssText='position:absolute;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';v.appendChild(ins);
    var st=getComputedStyle(ins),ht=parseFloat(st.paddingTop)||0,bas=Math.max(34,parseFloat(st.paddingBottom)||0)+8;ins.remove();
    // Comme partout dans l'appli : 34 px au moins en bas, la marge annoncée par l'iPhone peut valoir 0. Et jamais plus bas que l'écran réel.
    var l=v.clientWidth,q=v.getBoundingClientRect(),h=(navigator.standalone===true?Math.min(v.clientHeight,Math.max(screen.width,screen.height)-Math.max(0,q.top)):v.clientHeight)-ht-bas;if(!l||!h)return;
    var avant=H;ech=Math.min(l/W,h/660);H=h/ech;G=null;
    sc.style.width=W+'px';sc.style.height=H+'px';sc.style.transform='translate('+(l-W*ech)/2+'px,'+ht+'px)'+(Math.abs(ech-1)<.004?'':' scale('+ech+')');
    $('skSmile').style.top=(H-57)+'px';$('skVue').style.top=(H-230)+'px';$('skReac').style.top=(H-236)+'px';
    var d=$('skSalon');var ec=Math.min(1,H/793),dc=d.querySelector('.oc-deco').style;dc.top=(H*.5-350*ec)+'px';dc.transform='scale('+ec+')';d.querySelector('.oc-sieges').style.top=H*.56+'px';$('skInviter').style.top=Math.min(H-96,H*.78)+'px';if(d.style.display==='block')salon();
    if(vu&&vu.mains&&H!==avant){joueurs(vu);tourVu=null;placerTout();temps(vu);}
  }

  // ── Cartes ────────────────────────────────────────────
  function adversaires(s){return R.autres(s,moi);}
  // Tailles et hauteurs de la table, selon l'écran et le nombre de joueurs
  function geo(s){
    var trois=s.ordre.length>2;if(G&&G.trois===trois)return G;
    var fo=trois?.46:.54,w=Math.min(80,(H-126-(trois?118:88))/((3*fo+3.87)*1.34)),o=w*fo,go=trois?4:5,h0=68+3*o*1.34+2*go,hm=H-68-3*w*1.34-14;
    G={trois:trois,w:w,o:o,go:go,bas:h0,ym:hm,yp:((trois?h0+34:h0)+hm)/2,wp:w*.87};$('skAnnonce').style.top=(G.yp-34)+'px';return G;
  }
  function colonneX(s,p){var a=adversaires(s);return p===moi?196.5:a.length<2?214:a[0]===p?103:290;}
  function place(s,p,i){
    var g=geo(s),m=p===moi,w=m?g.w:g.o,e=m?7:g.go;
    return{x:colonneX(s,p)+(i%4-1.5)*(w+e),y:(m?g.ym:68)+(Math.floor(i/4)+.5)*w*1.34+Math.floor(i/4)*e,r:0,k:w/100};
  }
  function pile(){var g=geo(vu);return{x:104.5,y:g.yp,r:0,k:g.wp/100};}
  function table(){var g=geo(vu);return{x:288.5,y:g.yp,r:0,k:g.wp/100};}
  function main(){var g=geo(vu);return{x:196.5,y:g.yp-4,r:0,k:g.wp/100*1.1};}
  function tr(p){return 'translate('+p.x+'px,'+p.y+'px) rotate('+p.r+'deg) scale('+p.k+')';}
  function memes(a,b){return Math.abs(a.x-b.x)<.3&&Math.abs(a.y-b.y)<.3&&Math.abs(a.r-b.r)<.1&&Math.abs(a.k-b.k)<.004;}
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
  function carte(id){
    var c=cartes[id];if(c)return c;
    var e=nouveau('div','oc-c','<div><img alt="" draggable="false"><i></i></div>');c=cartes[id]={id:+id,e:e,t:e.firstChild,im:e.querySelector('img'),face:false,p:pile()};
    c.im.src=fichier('dos');e.style.transform=tr(c.p);e.addEventListener('click',function(){toucher(c.id);});$('skJeu').appendChild(e);return c;
  }
  function talon(s){
    var j=$('skJeu'),e=j.querySelectorAll('.oc-pile'),k;
    if(!e.length){
      for(k=0;k<3;k++){var d=nouveau('div','oc-c oc-pile','<img alt="" draggable="false" src="'+fichier('dos')+'">');d.addEventListener('click',function(){toucher('pioche');});j.appendChild(d);}
      ['pioche','def'].forEach(function(n){var a=nouveau('div','oc-c sk-anneau '+n);j.appendChild(a);});
      var v=nouveau('div','oc-c sk-vide');v.addEventListener('click',function(){toucher('def');});j.appendChild(v);
      for(k=0;k<12;k++)s.ordre.forEach(function(p){if(s.vue&&p===moi)return;var t=nouveau('div','oc-c sk-vide');t.dataset.p=p;t.dataset.i=k;j.appendChild(t);});
      e=j.querySelectorAll('.oc-pile');}
    e.forEach(function(d,q){var p=pile();p.x-=q*1.5;p.y+=3-q*2;d.style.transform=tr(p);d.style.zIndex=q;d.style.visibility=s.pioche.length>q*8?'':'hidden';});
    j.querySelector('.sk-anneau.pioche').style.transform=tr(pile());j.querySelector('.sk-anneau.def').style.transform=tr(table());
    j.querySelectorAll('.sk-vide').forEach(function(t){t.style.transform=tr(t.dataset.p?place(s,t.dataset.p,+t.dataset.i):table());});
  }
  function pose(c){return c.pose||(c.pose=Math.random()*7-3.5);}
  // La défausse : les dernières cartes, empilées ; sauf : celles dont le déplacement est réglé à part
  function defausse(s,sauf){
    var l=s.def.slice(-4);l.forEach(function(id,i){if(sauf&&sauf.indexOf(id)>=0)return;var c=carte(id);montrer(c,true);aller(c,Object.assign(table(),{r:pose(c)}),{z:4+i});});
  }
  function versDefausse(s,id,o){var c=carte(id),face=c.face;c.e.classList.remove('veille');montrer(c,true,face?0:280,o.w,false);aller(c,Object.assign(table(),{r:pose(c)}),Object.assign({z:60},o));plus(s,(o.w||0)+o.d,function(){var k=s.def.slice(-4).indexOf(id);if(k>=0)c.e.style.zIndex=4+k;});}
  function menage(s){var la={};s.ordre.forEach(function(p){s.mains[p].forEach(function(id){if(id!==null)la[id]=1;});});s.def.slice(-4).forEach(function(id){la[id]=1;});if(s.tenu)la[s.tenu.id]=1;Object.keys(cartes).forEach(function(id){if(!la[id])ote(id);});}
  // Aide de test : chaque carte est-elle à sa place et du bon côté ?
  function controle(){
    var s=vu,r=[];s.ordre.forEach(function(p){s.mains[p].forEach(function(id,i){if(id===null)return;var c=cartes[id],q=place(s,p,i);if(!c)r.push('absente '+p+i);else if(Math.abs(c.p.x-q.x)+Math.abs(c.p.y-q.y)>.5)r.push('place '+p+i);else if(!!c.face!==!!s.vis[p][i])r.push('face '+p+i);});});
    s.def.slice(-4).forEach(function(id){if(!cartes[id]||!cartes[id].face)r.push('défausse '+id);});return r.length?r.join():'ok';
  }
  function placerTout(){
    var s=vu;talon(s);menage(s);
    s.ordre.forEach(function(p){s.mains[p].forEach(function(id,i){if(id===null)return;var c=carte(id);montrer(c,!!s.vis[p][i],0,0,p!==moi);aller(c,place(s,p,i),{z:20+i});});});
    defausse(s);if(s.tenu){var c=carte(s.tenu.id);montrer(c,true);aller(c,main(),{z:70});}
  }

  // ── Joueurs, tour et temps ────────────────────────────
  function joueurs(s){
    var z=$('skJoueurs'),cle=s.ordre.join()+H;if(z.dataset.cle===cle&&z.firstChild)return;z.dataset.cle=cle;z.innerHTML='';var g=geo(s);
    [moi].concat(adversaires(s)).forEach(function(p){
      var e=nouveau('div','sk-j '+(p===moi?'moi':g.trois?'tri':'duo'),'<div class="oc-av"><div class="oc-an"><div class="oc-h d"><i></i></div><div class="oc-h g"><i></i></div></div><img alt=""><span class="oc-sec"></span></div><div class="oc-nom">'+(p===autre?'<span class="oc-dot"></span>':'')+'<b></b></div><div class="sk-pts">0</div>');
      e.id='skJ-'+p;e.style.left=(p===moi?184:g.trois?colonneX(s,p):59)+'px';e.style.top=(p===moi?H-61:g.trois?g.bas+3:(68+g.bas)/2-56)+'px';
      e.querySelector('img').src=photo(p);e.querySelector('b').textContent=nom(p);z.appendChild(e);if(s.vue&&p===moi)e.style.display='none';
    });
    presence();
  }
  function presence(){var e=$('skJ-'+autre);if(e)e.classList.toggle('off',!enLigne&&!(S&&S.vue));if(!S||S.phase==='salon')salon();}
  function stopTemps(){if(minuT)minuT();minuT=null;}
  function aMoi(s){return !!s&&!s.vue&&R.peutJouer(s,moi);}
  function consigne(s){
    if(s.phase==='depart')return R.visibles(s,moi)?'Encore une carte':'Retourne 2 cartes';
    return s.doit?'Retourne une carte':!s.tenu?'Pioche ou défausse':s.tenu.de==='def'?'Place ta carte':'Place ou jette';
  }
  // ── Montrer le tour : chaque terrain a sa lumière fixe, qui s'allume ou s'éteint sur place ; ce qu'on peut toucher se soulève ──
  function eclairer(s,p){
    var z=$('skLueur');if(!s){z.innerHTML='';z.dataset.cle='';return;}
    var cle=s.ordre.join()+H;
    if(z.dataset.cle!==cle){z.dataset.cle=cle;z.innerHTML='';s.ordre.forEach(function(q){
      if(s.vue&&q===moi)return;var a=place(s,q,0),b=place(s,q,11),m=q===moi?70:42,w=(b.x-a.x)+a.k*100+2*m,h=(b.y-a.y)+a.k*134+2*m,e=nouveau('div');e.dataset.p=q;
      e.style.cssText='width:'+w+'px;height:'+h+'px;left:'+((a.x+b.x-w)/2)+'px;top:'+((a.y+b.y-h)/2)+'px';z.appendChild(e);});}
    [].forEach.call(z.children,function(e){e.classList.toggle('on',e.dataset.p===p);});
  }
  // Début de mon tour : « À toi ! » un instant dans ma bulle, et mes cartes reprennent leur taille en vague
  function aToi(s){
    var b=$('skJ-'+moi).querySelector('b');b.textContent='À toi !';vibre('medium');
    setTimeout(function(){if(vu&&vu.tid===s.tid&&aMoi(vu))b.textContent=consigne(vu);},1300);
    s.mains[moi].forEach(function(id,i){if(id!==null&&cartes[id])cartes[id].t.animate([{scale:.9},{scale:1.07,offset:.5,easing:'ease-in-out'},{scale:1}],{duration:380,delay:(i%4+Math.floor(i/4))*40,fill:'backwards',easing:'ease-out'});});
  }
  function marquer(s,m){
    var l={},x={};
    if(s&&m){var tri=s.doit||s.phase==='depart';if(tri)s.mains[moi].forEach(function(id,i){if(id!==null)(s.vis[moi][i]?x:l)[id]=1;});
      if(s.phase==='jeu'&&!s.doit&&(!s.tenu||s.tenu.de==='pioche'))l[s.def[s.def.length-1]]=1;}
    Object.keys(cartes).forEach(function(id){var c=cartes[id].e.classList;c.toggle('leve',!!l[id]);c.toggle('eteint',!!x[id]);c.toggle('vive',!!(s&&m&&s.mains[moi].indexOf(+id)>=0));});
    // l'emplacement ne se voit que si sa carte est partie (colonne éliminée)
    if(s)$('skJeu').querySelectorAll('.sk-vide[data-p]').forEach(function(t){t.classList.toggle('pris',s.mains[t.dataset.p][t.dataset.i]!==null);});
    // les terrains de ceux qui attendent s'assombrissent
    if(s)s.ordre.forEach(function(p){var v=s.phase==='jeu'&&s.tour!==p;s.mains[p].forEach(function(id){if(id!==null&&cartes[id])cartes[id].e.classList.toggle('veille',v);});});
  }
  // Ce qu'il faut toucher bouge une fois au début du tour (n = 0), puis de plus en plus si on tarde (n = 1, 2, 3)
  function inviter(s,n){
    function saut(e,w,h){var q=13+n*3;e.animate([{translate:'0 '+(n?-h:0)+'px'},{translate:'0 '+-(h+q)+'px',offset:.42,easing:'ease-in'},{translate:'0 '+-h+'px',offset:.78,easing:'ease-out'},{translate:'0 '+-(h+3)+'px',offset:.89},{translate:'0 '+-h+'px'}],{duration:460,delay:w,fill:'backwards',easing:'ease-out'});}
    // la carte se soulève et se balance, comme si elle appelait
    function appel(e,w,h){if(!n){saut(e,w,h);return;}var a=2+n*1.5,q=h+6+n*3;e.animate([[0,h],[-a,q],[a,q],[-a,q],[a*.6,q],[0,h]].map(function(x){return{rotate:x[0]+'deg',translate:'0 '+-x[1]+'px',easing:'ease-in-out'};}),{duration:760,delay:w});}
    // l'agrandissement vient APRÈS la position, sinon le halo glisse au lieu de grandir sur place
    function halo(c,w){if(!n)return;var e=$('skJeu').querySelector('.sk-anneau.'+c),t=e.style.transform;e.animate([1,1.1+n*.07,1].map(function(z){return{transform:t+' scale('+z+')'};}),{duration:760,delay:w,easing:'ease-in-out'});}
    function dessus(w){var d=cartes[s.def[s.def.length-1]];if(d)appel(d.t,w,9);halo('def',w);}
    if(s.phase==='depart'||s.doit||s.tenu){
      s.mains[moi].forEach(function(id,i){if(id===null||!s.tenu&&s.vis[moi][i]||!cartes[id])return;saut(cartes[id].t,(i%4+Math.floor(i/4))*45,s.tenu?0:5);});
      if(s.tenu){var t=cartes[s.tenu.id];if(t)appel(t.t,0,0);if(s.tenu.de==='pioche')dessus(420);}
      return;}
    $('skJeu').querySelectorAll('.oc-pile img').forEach(function(e){appel(e,0,9);});halo('pioche',0);dessus(n?380:110);
  }
  // Le décompte part du moment où CE téléphone voit le tour commencer : aucune horloge à comparer.
  function temps(s){
    var A=[],T=[],tid=s.tid,j=$('skJeu'),m=aMoi(s),l=s.ordre.filter(function(p){return !(s.vue&&p===moi)&&R.peutJouer(s,p);});
    s.ordre.forEach(function(p){
      var e=$('skJ-'+p),t=l.indexOf(p)>=0,b=e.querySelector('b'),n=e.querySelector('.sk-pts'),x=t&&p===moi?consigne(s):nom(p),pt=s.mains?String(R.points(s,p)):'0';e.classList.toggle('actif',t);if(!t)e.classList.remove('bas','fin');
      if(b.textContent!==x){b.textContent=x;if(t)b.parentNode.animate([{transform:'scale(.8)'},{transform:'scale(1.06)',offset:.6},{transform:'scale(1)'}],{duration:220,easing:'ease-out'});}
      if(n.textContent!==pt){n.textContent=pt;n.animate([{transform:'scale(1.3)'},{transform:'scale(1)'}],{duration:220,easing:'ease-out'});}
    });
    marquer(s,m);eclairer(s,m?moi:l[0]);
    j.classList.toggle('choix',m&&s.phase==='jeu'&&!s.tenu&&!s.doit);j.classList.toggle('jeter',m&&!!s.tenu&&s.tenu.de==='pioche');
    var cle=l.length?s.partie+'/'+tid:null;if(cle===tourVu)return;tourVu=cle;stopTemps();if(!l.length)return;
    if(m){if(s.phase==='jeu'&&!s.tenu&&!s.doit)aToi(s);if(!s.tenu)inviter(s,0);[4000,7500,11000,14500,18000,21500].forEach(function(t,i){T.push(setTimeout(function(){if(vu&&vu.tid===tid&&aMoi(vu)&&!occupe)inviter(vu,Math.min(3,i+1));},t));});}
    l.forEach(function(p){
      var e=$('skJ-'+p),sec=e.querySelector('.oc-sec'),d=e.querySelectorAll('.oc-h i'),k=[{transform:'rotate(0deg)'},{transform:'rotate(180deg)'}];
      function si(f){return function(){if(vu&&vu.tid===tid&&R.peutJouer(vu,p))f();};}
      A.push(d[0].animate(k,{duration:DUREE/2,fill:'forwards'}),d[1].animate(k,{duration:DUREE/2,delay:DUREE/2,fill:'forwards'}));
      T.push(setTimeout(si(function(){e.classList.add('bas');}),DUREE/2));
      for(var n=5;n>0;n--)(function(n){T.push(setTimeout(si(function(){e.classList.add('fin');sec.textContent=n;}),DUREE-n*1000));})(n);
      if(p===moi)T.push(setTimeout(si(function(){agir(function(s){return R.expirer(s,moi,tid);});}),DUREE));
    });
    minuT=function(){A.forEach(function(a){a.cancel();});T.forEach(clearTimeout);s.ordre.forEach(function(p){var e=$('skJ-'+p);if(e)e.classList.remove('bas','fin');});};
  }

  // ── Effets ────────────────────────────────────────────
  function annonce(t){var a=$('skAnnonce');a.textContent=t;a.animate([{opacity:0,transform:'scale(.3) rotate(-8deg)'},{opacity:1,transform:'scale(1.18) rotate(3deg)',offset:.22},{opacity:1,transform:'scale(1)',offset:.36},{opacity:1,transform:'scale(1)',offset:.78},{opacity:0,transform:'scale(1.1) translateY(-26px)'}],{duration:850,easing:'ease-out'});}
  function eclats(x,y,cols,n,r){for(var i=0;i<n;i++)(function(i){var b=document.createElement('i'),a=i/n*6.283+Math.random()*.5,q=r*(.6+Math.random()*.5),t=8+Math.random()*9;
    b.style.cssText='width:'+t+'px;height:'+t+'px;border-radius:'+(i%2?'50%':'3px')+';background:'+cols[i%cols.length];$('skFx').appendChild(b);
    b.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate('+(x+Math.cos(a)*q)+'px,'+(y+Math.sin(a)*q)+'px) rotate(160deg)',offset:.6,easing:'ease-in'},{transform:'translate('+(x+Math.cos(a)*q*1.1)+'px,'+(y+Math.sin(a)*q+40)+'px) scale(0) rotate(300deg)'}],{duration:620+Math.random()*260,easing:'cubic-bezier(.1,.8,.3,1)'}).onfinish=function(){b.remove();};})(i);}
  function secouer(e,f){if(e)e.animate([0,-1,1,-.7,.6,-.3,0].map(function(v){return{translate:v*f+'px 0'};}),{duration:360});}
  // L'image est décodée avant de bouger, et chaque étape a les mêmes transformations : pas d'à-coup
  function bulle(p,r){
    var e=$('skJ-'+p);if(!e||REAC.indexOf(r)<0)return;var o=e.querySelector('.oc-bulle');if(o)o.remove();
    var b=nouveau('div','oc-bulle','<img alt="" src="'+IMG+'r-'+r+'.webp">'),m=b.firstChild;b.style.opacity=0;e.querySelector('.oc-av').appendChild(b);
    function k(s,a,t,o,z){return{transform:'scale('+s+') rotate('+a+'deg)',offset:t,opacity:o,easing:z||'ease-in-out'};}
    function va(){if(!b.isConnected)return;b.animate([k(.2,-14,0,0,'cubic-bezier(.2,.8,.3,1)'),k(1.14,5,.11,1),k(1,0,.2,1),k(1,-7,.34,1),k(1,7,.5,1),k(1,-4,.64,1),k(1,0,.76,1),k(1,0,.9,1,'ease-in'),k(.5,0,1,0)],{duration:2400}).onfinish=function(){b.remove();};}
    (m.decode?m.decode():Promise.resolve()).then(va,va);
  }

  // ── Passer d'un état à l'autre, dans l'ordre, sans en sauter ──
  function recevoir(s){
    if(!s||!ouvert)return;
    if(s.v!==10){mp.deleteGame();mp.stopAll();mp.enterLobby();return;}      // partie d'une ancienne version
    if(S&&s.sig===S.sig&&s.seq===S.seq)return;
    S=s;if(s.phase!=='salon')sans=autreSans=false;
    if(s.react&&s.react.id!==reacVu){var neuf=reacVu||Date.now()-s.react.id<6000;reacVu=s.react.id;if(neuf&&s.react.p!==moi)bulle(s.react.p,s.react.r);}
    if(s.solo&&spect)dire('etat',s);
    file.push(s);if(file.length>4)file=file.slice(-1);
    derouler();piloter();
  }
  async function derouler(){
    if(occupe)return;occupe=true;
    while(file.length&&ouvert){var s=file.shift(),a=vu,ms=0;try{ms=dessiner(a,s)*VIT;}catch(e){console.error('[SKYJO]',e);}vu=s;try{apres(s,ms);}catch(e2){console.error('[SKYJO]',e2);}if(ms)await dodo(ms);}
    occupe=false;if(file.length&&ouvert)derouler();else if(tap&&ouvert){var t=tap;tap=null;if(Date.now()-t.t<700)t.f();}
  }
  // Durée d'un évènement avant le suivant (ms, avant VIT) : sert à l'affichage et au rythme de la patate
  function duree(s){
    var e=s.ev;if(!e)return 0;if(e.k==='donne')return 12*s.ordre.length*(s.ordre.length>2?34:46)+620;
    var t={vue:300,prend:330,change:430,jette:300,passe:460}[e.k]||0;if(e.col!=null)t+=720;if(e.fin)t+=1250;else if(e.ferme)t+=350;return t;
  }
  function dessiner(a,s){
    if(s.phase==='salon'){if(a&&a.phase!=='salon'||!a)nettoyer();return 0;}
    $('skSalon').style.display='none';document.querySelector('#skyjoView .oc-titre b').style.visibility='';
    var nv=!a||!a.ev||a.partie!==s.partie||a.phase==='salon',e=s.ev;
    if(!nv&&a.ev.id===e.id&&a.ev.u===e.u){vu=s;return 0;}      // réaction, présence : rien à bouger
    vu=s;if(e.k==='donne'&&!nv&&a.ev.id===e.id){placerTout();return 0;}      // les deux ont lancé au même instant : l'autre jeu a été gardé
    if(e.k==='donne'){donne(s);return duree(s);}
    joueurs(s);if(nv||e.id!==a.ev.id+1){placerTout();return 0;}
    $('skJeu').className='';if(s.phase!=='depart')marquer(null);talon(s);var p=e.p,pt=p!==moi,t={vue:300,prend:330,change:430,jette:300,passe:460}[e.k],col=e.col!=null?e.cartes:[];
    function a_(i){return e.col!=null&&i%4===e.col?e.cartes[Math.floor(i/4)]:s.mains[p][i];}
    function voir(i,w){var c=carte(a_(i));montrer(c,true,300,w,pt);}
    if(e.k==='vue')e.l.forEach(function(i,n){voir(i,n*90);});
    else if(e.k==='prend'){var c=carte(e.c);montrer(c,true,e.de==='pioche'?300:0,0,false);aller(c,main(),{d:330,haut:18,z:70});defausse(s);}
    else if(e.k==='change'){
      var n=carte(e.c),q=place(s,p,e.i);montrer(n,true,0,0,false);aller(n,q,{d:320,z:80});plus(s,320,function(){montrer(n,true,0,0,pt);n.e.style.zIndex=20+e.i;vibre();});
      versDefausse(s,e.o,{d:330,w:100,haut:26});defausse(s,[e.o].concat(col));}
    else if(e.k==='jette'){versDefausse(s,e.c,{d:280});defausse(s,[e.c]);}
    else if(e.k==='passe'){versDefausse(s,e.c,{d:330,haut:20});defausse(s,[e.c].concat(col));e.l.forEach(function(i){voir(i,160);});}
    if(e.temps&&p===moi)annonce('Temps écoulé');
    if(e.col!=null){var x0=place(s,p,e.col+4);
      plus(s,t+60,function(){annonce('Colonne !');vibre('medium');eclats(x0.x,x0.y,TOUTES,16,pt?90:140);col.forEach(function(id,i){var c=cartes[id];if(c)c.t.animate([{transform:'scale(1)'},{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:220,easing:'ease-out'});});});
      plus(s,t+290,function(){col.forEach(function(id,i){versDefausse(s,id,{d:330,w:i*60,haut:20,z:62+i});});});
      if(pt&&p==='patate')setTimeout(function(){bulle(p,'cool');},600);t+=720;}
    if(e.fin){var k=0;s.ordre.forEach(function(q){s.mains[q].forEach(function(id,i){if(id===null)return;var c=carte(id);if(!c.face){montrer(c,true,300,t+120+k*22,q!==moi);k++;}});});t+=1250;}
    else if(e.ferme){plus(s,t,function(){annonce('Dernier tour');});t+=350;}
    plus(s,t,function(){menage(s);});return duree(s);
  }
  function donne(s){
    if(entree){entree=false;$('skMsg').style.display='none';}
    nettoyer();G=null;$('skSalon').style.display='none';joueurs(s);talon(s);var w=0,pas=s.ordre.length>2?34:46;
    for(var i=0;i<12;i++)s.ordre.forEach(function(p){var id=s.mains[p][i];if(id==null)return;aller(carte(id),place(s,p,i),{d:320,w:w,haut:14,z:20+i});w+=pas;});
    var t=carte(s.def[0]);montrer(t,true,320,w+40);aller(t,Object.assign(table(),{r:pose(t)}),{d:340,w:w+40,haut:20,z:4});
  }
  function nettoyer(){stopTemps();eclairer(null,null);tourVu=null;tap=null;cartes={};$('skJeu').innerHTML='';$('skJeu').className='';$('skFx').innerHTML='';$('skJoueurs').innerHTML='';}
  // Ce qui suit l'animation : tour, boutons, fenêtres
  function apres(s,ms){
    var jeu=s.phase==='jeu'||s.phase==='depart',sal=s.phase==='salon';$('skAbandon').style.visibility=jeu&&!s.vue?'':'hidden';$('skSmile').style.display=sal||s.vue?'none':'grid';$('skVue').style.display=jeu&&s.vue?'block':'none';
    $('skManche').textContent=sal?'':'Manche '+(s.hist.length+(jeu?1:0));
    if(sal){tiroir(false);salon();fin(null);return;}
    setTimeout(function(){if(vu!==s)return;temps(s);if(jeu)fin(null);else fin(s);},ms);
  }

  // ── Mes gestes ────────────────────────────────────────
  function agir(fn){if(!mp)return;mp.act(function(s){var n=fn(s);if(n)n.par=moi;return n;},fini);}
  function libre(){return S&&vu&&!occupe&&vu.seq===S.seq;}
  // q : numéro de la carte touchée, 'pioche' ou 'def'. Un geste fait pendant une animation est gardé et joué juste après.
  function toucher(q){
    if(!S||S.vue)return;if(!libre()){tap={t:Date.now(),f:function(){toucher(q);}};return;}
    if(!aMoi(S))return;
    var s=S,tid=s.tid,i=typeof q==='number'?s.mains[moi].indexOf(q):-1;
    function va(f){vibre();agir(function(x){return x.tid===tid?f(x):null;});}
    if(typeof q==='number'&&i<0){if(s.def.indexOf(q)>=0)q='def';else return;}
    if(i>=0){
      if(s.phase==='depart'||s.doit){if(!s.vis[moi][i])va(function(x){return R.retourner(x,moi,i);});else secouer(carte(q).e,5);}
      else if(s.tenu)va(function(x){return R.echanger(x,moi,i);});
      else secouer($('skJ-'+moi).querySelector('.oc-nom'),7);
      return;}
    if(s.phase!=='jeu'||s.doit)return;
    if(!s.tenu)va(function(x){return R.prendre(x,moi,q);});
    else if(q==='def'&&s.tenu.de==='pioche')va(function(x){return R.jeter(x,moi);});
  }

  // ── Réactions ─────────────────────────────────────────
  function tiroir(o){
    var r=$('skReac');if((r.dataset.o==='1')===o)return;r.dataset.o=o?1:0;r.style.pointerEvents=o?'':'none';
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
    if(a&&!robotT){var tid=robotTid=s.tid;robotT=setTimeout(function(){robotT=null;mp.act(function(x){return x.tid===tid&&x.mains?R.robot(x):null;},fini);},duree(s)*VIT+380+Math.random()*480+(s.par===moi?0:6000));}
  }

  // ── Écran d'attente ───────────────────────────────────
  function salon(){
    if(!ouvert)return;var z=$('skSalon'),pat=S?S.patate:patateVoulue,seul=!enLigne,hors=pat&&enLigne&&sans,la=ailleurs(),choix=pat&&enLigne&&!la;z.style.display='block';$('skAbandon').style.visibility='hidden';$('skSmile').style.display='none';
    document.querySelector('#skyjoView .oc-titre b').style.visibility='hidden';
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
    var b=$('skLancer'),v=$('skInviter'),cp=contrePatate();
    v.style.display=la?'block':'none';v.disabled=!!invite;v.textContent=invite===2?nom(autre)+' continue sans toi':invite?'Demande envoyée':'Demander à rejoindre';
    b.style.display=la&&!cp?'none':'block';b.style.top=Math.min(H-96,H*.78)+(la?58:0)+'px';
    b.disabled=!cp&&(seul||!S);b.textContent=cp?'Jouer contre la patate':seul?'En attente de '+nom(autre):S?'Jouer':'Connexion';
  }

  // ── Partie contre la patate seule, messages directs, rejoindre en cours ──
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
  function dire(e,s){if(canal)try{canal.send({type:'broadcast',event:'skyjo',payload:{de:moi,e:e,s:s}});}catch(x){}}
  function ecouter(){
    var u=typeof yamGetUser==='function'?yamGetUser():null;if(canal||!ouvert||!u||!u.couple_id)return;
    if(!window._yamRT){setTimeout(ecouter,1000);return;}
    canal=window._yamRT.channel('skyjo_'+u.couple_id).on('broadcast',{event:'skyjo'},function(m){entendre(m.payload||{});});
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
    else if(m.e==='fin'){soloAutre=invite=0;autreSans=false;salon2();if(appele){appele=false;$('skMsg').style.display='none';}}
    else if(m.e==='non'){invite=2;salon2();setTimeout(function(){if(invite===2){invite=0;salon2();}},30000);}
    else if(m.e==='invite'&&(solo||sans)){vibre('medium');appele=true;message(nom(autre)+' veut jouer avec toi',[['Refuser','sobre',function(){appele=false;dire('non');}],['Accepter','bleu',accepter]],solo?'<p>Entrée à la prochaine manche</p>':'');}
  }
  // Je joue contre la patate et l'autre est dans la salle d'attente : son profil reste en bas à gauche tant qu'il donne signe de vie.
  function arrivee(v){
    clearTimeout(iciT);var e=$('skArrive'),o=!!(v&&S&&S.solo);if(!o)spect=false;e.classList.toggle('vue',spect);if(o)iciT=setTimeout(arrivee,22000);
    if(o===(e.style.display==='block'))return;e.style.display=o?'block':'none';if(!o)return;
    e.querySelector('img').src=photo(autre);e.querySelector('b').textContent=nom(autre);vibre();pop(e);
  }
  // L'autre a demandé à me rejoindre : il regarde ma partie en direct, puis entre à la manche suivante (les scores continuent).
  function accepter(){
    appele=false;if(!S||!S.solo){sansAutre(false);salon();return;}
    spect=true;arrivee(true);dire('etat',S);
  }
  function faireEntrer(){
    reprise={phase:S.phase,totaux:S.totaux,hist:S.hist,premier:S.premier};dire('entre');mp.leave();raz();
    sans=enLigne=autreSans=false;soloAutre=invite=0;entree=true;salon();message(nom(autre)+' entre dans la partie',[]);connecter();clearTimeout(entreT);entreT=setTimeout(seulFinalement,14000);
  }
  function seulFinalement(){
    clearTimeout(entreT);var g=reprise;reprise=null;if(!g||!ouvert)return;
    entree=false;jouerSeul(g);message(nom(autre)+' n\'est plus là',[['Continuer','bleu']]);
  }
  // Spectateur : je suis ajouté à la partie reçue avec une main vide ; rien ne part d'ici.
  function regarder(s){
    if(!s||s.v!==10||!s.ordre||entree||S&&!S.vue)return;
    clearTimeout(vueT);vueT=setTimeout(finVue,22000);if(S&&s.debut===S.debut&&s.seq<=S.seq)return;
    s.solo=false;s.vue=true;s.ordre.push(moi);s.mains[moi]=[];s.vis[moi]=[];s.totaux[moi]=0;invite=0;soloAutre=Date.now();recevoir(s);
  }
  function finVue(){clearTimeout(vueT);if(!ouvert||!S||!S.vue)return;entree=false;raz();soloAutre=invite=0;autreSans=false;salon();message(nom(autre)+' a quitté la partie',[['Fermer','bleu']]);}
  function salon2(){if(ouvert&&!(S&&(S.solo||S.vue||S.phase!=='salon')))salon();}
  function inviterAutre(){vibre();invite=1;dire('invite');salon();setTimeout(function(){if(invite===1){invite=0;salon2();}},12000);}

  // ── Fenêtres ──────────────────────────────────────────
  function boite(z,titre,boutons,milieu){
    var v=$(z),b=v.firstChild;b.innerHTML='<b></b>'+(milieu||'')+'<div class="oc-duo"></div>';b.firstChild.textContent=titre;
    boutons.forEach(function(x){var e=nouveau('button','oc-btn '+(x[1]||''));e.textContent=x[0];e.onclick=function(){if(z==='skMsg')v.style.display='none';if(x[2])x[2]();};b.lastChild.appendChild(e);});
    v.style.display='grid';pop(b,260);
  }
  function message(t,b,m){boite('skMsg',t,b,m);}
  // Points de la manche (fini) ou totaux en cours
  function tableau(s,fini,tete){
    var l=s.vue?adversaires(s):[moi].concat(adversaires(s)),h=s.hist[s.hist.length-1]||{};
    return '<div class="oc-scores">'+l.map(function(p){return '<div data-p="'+p+'" class="'+(tete&&tete.indexOf(p)>=0?'g':'')+'"><img alt=""><span></span><b>'+(s.phase==='fin'||!fini?s.totaux[p]:h[p])+'</b><small>'+(!fini?'':s.double===p?'Doublé':s.phase==='fin'?'points':'Total '+s.totaux[p])+'</small></div>';}).join('')+'</div>';
  }
  function noms(z,s){[].forEach.call($(z).querySelectorAll('.oc-scores>div'),function(d){var p=d.dataset.p;d.querySelector('img').src=photo(p);d.querySelector('span').textContent=nom(p);});}
  function fin(s){
    if(!s){if(boiteFin){boiteFin='';$('skFin').style.display='none';}return;}
    var cle=s.partie+'/'+s.hist.length+s.phase;if(boiteFin===cle)return;boiteFin=cle;
    var f=s.phase==='fin',pt=f?s.totaux:s.hist[s.hist.length-1],min=Math.min.apply(0,s.ordre.filter(function(p){return !s.vue||p!==moi;}).map(function(p){return pt[p];})),tete=s.ordre.filter(function(p){return(!s.vue||p!==moi)&&pt[p]===min;});
    var q=tete.length>1?null:tete[0],t=!q?'Égalité !':(q===moi?'Tu gagnes ':nom(q)+' gagne ')+(f?'la partie':'la manche'),n=s.hist.length;
    boite('skFin',t,s.vue?[]:f?[['Quitter','sobre',function(){mp.deleteGame();quitter();}],['Rejouer','',function(){if(spect)faireEntrer();else agir(s.solo?function(x){x=R.rejouer(x);return x&&R.lancer(x,moi);}:R.rejouer);}]]
      :[['Manche suivante','',function(){if(spect)faireEntrer();else agir(function(x){return x.hist.length===n?R.suite(x):null;});}]],tableau(s,true,tete)+(s.vue?'<p>Tu entres à la prochaine manche</p>':''));
    noms('skFin',s);if(q===moi)eclats(196,H*.35,TOUTES,28,220);else if(q==='patate')bulle('patate','rire');
    if(f&&!s.solo&&!s.vue&&typeof window.yamFlameActivity==='function')window.yamFlameActivity('skyjo_together');
  }
  // Appelé une seule fois par partie, sur le téléphone qui a joué le dernier coup. Le moins de points gagne : on enregistre 1000 - points.
  function fini(s){
    if(s.solo||s.phase!=='fin'||!s.ev||!s.ev.fin)return;
    var u=typeof yamGetUser==='function'?yamGetUser():null;if(!u||!u.couple_id||typeof sb2Post!=='function')return;
    var l=s.hist.slice(s.depuis||0),v={girl:0,boy:0};l.forEach(function(h){v.girl+=h.girl;v.boy+=h.boy;});   // seulement les manches jouées ensemble
    var sec=Math.round((Date.now()-s.debut)/1000);
    ['girl','boy'].forEach(function(r){sb2Post('game_scores',{couple_id:u.couple_id,game_id:'skyjo',player_role:r,score:Math.max(0,1000-v[r]),moves:l.length,time_seconds:Math.max(0,sec),winner_role:v.girl===v.boy?null:v.girl<v.boy?'girl':'boy',user_id:u.id}).catch(function(){});});
  }

  // ── Ouverture, fermeture ──────────────────────────────
  function charger(){[].forEach.call($('skReac').querySelectorAll('img'),function(m){m.loading='eager';if(m.decode)m.decode().catch(function(){});});for(var v=-2;v<=12;v++){var n=String(v).replace('-','m');new Image().src=CARTES+'g'+n+'.webp';new Image().src=CARTES+'p'+n+'.webp';}new Image().src=fichier('dos');}
  function mesPhotos(){
    var u=typeof yamGetUser==='function'?yamGetUser():null;if(!u||!u.couple_id||photos.ok)return;photos.ok=1;
    fetch(SB_URL+'/rest/v1/profiles?couple_id=eq.'+u.couple_id+'&select=id,role',{headers:sb2Headers()}).then(function(r){return r.ok?r.json():[];}).then(function(l){
      (Array.isArray(l)?l:[]).forEach(function(p){if(p.role!=='girl'&&p.role!=='boy')return;var i=new Image(),url=SB_URL+'/storage/v1/object/public/images/avatars/'+p.id+'.jpg';i.onload=function(){photos[p.role]=url;var e=document.querySelector('#skJ-'+p.role+' .oc-av>img');if(e)e.src=url;if(!S||S.phase==='salon')salon();};i.src=url;});
    }).catch(function(){photos.ok=0;});
  }
  // Pas de _yamSlide : l'iPhone ne peint la zone de l'heure que si <html> change de couleur AVANT que la page apparaisse
  function derriere(oui){
    document.body.classList.toggle('oc-plein',oui);document.documentElement.toggleAttribute('data-yam-skyjo',oui);var v=$('skyjoView');
    if(!oui){document.querySelectorAll('.oc-cache').forEach(function(e){e.classList.remove('oc-cache');});return;}
    for(var n=v;n&&n!==document.body;n=n.parentNode)[].forEach.call(n.parentNode.children,function(e){if(e!==n&&!/^(SCRIPT|STYLE|LINK)$/.test(e.tagName)&&!/Modal|toast/i.test(e.id+e.className))e.classList.add('oc-cache');});
  }
  function raz(){S=vu=null;arrivee();$('skVue').style.display='none';file=[];reacVu=0;boiteFin='';clearTimeout(robotT);robotT=null;robotTid=0;nettoyer();$('skFin').style.display='none';$('skManche').textContent='';tiroir(false);}
  window.openSkyjo=window.openSkyjoLock=function(){
    var p=(typeof getProfile==='function'?getProfile():null)||(typeof yamGetUser==='function'&&yamGetUser()?yamGetUser().role:null);
    if(!p){if(window.v2ShowLogin)window.v2ShowLogin();return;}
    if(ouvert)return;
    sans=patateVoulue=entree=false;reprise=null;soloAutre=invite=0;autreSans=false;page();moi=p;autre=p==='girl'?'boy':'girl';ouvert=true;enLigne=false;$('skMsg').style.display='none';raz();
    var v=$('skyjoView');derriere(true);v.classList.add('active');window.scrollTo({top:0,behavior:'instant'});$('skScene').animate([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'});
    var nav=document.querySelector('.bottom-nav');if(nav)nav.style.display='none';
    var m=$('themeColorMeta');if(m){themeAvant=m.getAttribute('content');m.setAttribute('content','#152e40');}
    if(typeof window._corePresenceSuspend==='function')window._corePresenceSuspend();
    taille();mesPhotos();salon();setTimeout(function(){if(ouvert){taille();charger();}},300);setTimeout(revoir,1000);
    connecter();ecouter();
  };
  function connecter(){
    // un moteur quitté (page fermée, partie contre la patate) dont une réponse arrive en retard est coupé
    var m,si=function(f){return function(){if(ouvert&&mp===m)return f.apply(null,arguments);setTimeout(function(){m.leave();},0);};},conf={gameTable:'skyjo_games',presenceTable:'skyjo_presence',waitModalId:'skyjoWaitModal',countdownModalId:'skyjoCountdownModal',deleteOnLeave:true,staleGameMinutes:30,lobbyInterval:1200,
      buildInitialState:function(){return R.salon(patateVoulue);},
      onWaiting:function(){if(S&&S.vue)return;S=null;salon();},
      onLobbyTick:function(g,b){var o=autre==='girl'?g:b;if(o!==enLigne){enLigne=o;salon2();}},
      onMatchFound:function(r){clearTimeout(vueT);clearTimeout(entreT);var g=reprise;reprise=null;raz();enLigne=true;recevoir(r.state);if(g){agir(function(s){return R.reprendre(s,null,g);});return;}if(patateVoulue&&r.state.phase==='salon'&&!r.state.patate)agir(function(s){return R.inviter(s,true);});},
      onStateUpdate:function(r){recevoir(r.state);},
      onPresenceUpdate:function(o){o=!!o;if(o===enLigne)return;enLigne=o;presence();if(o&&horsT===1){horsT=0;$('skMsg').style.display='none';}},
      onOpponentOffline:function(n){if(!S||S.phase!=='jeu'&&S.phase!=='depart'||Date.now()-horsT<60000)return;horsT=1;message(n+' est hors ligne',[['Attendre','bleu',function(){horsT=Date.now();}],['Quitter','sobre',quitter]]);},
      onAbandon:function(){partie(nom(autre)+' a quitté la partie');},onGone:function(){partie('Partie terminée');},onBothAbsent:function(){partie('Partie expirée');},onReconnectTimeout:function(){partie('Partie terminée');},
      onError:function(t){message(t,[['Fermer','',fermer]]);},onLeave:fermer};
    Object.keys(conf).forEach(function(k){if(/^on/.test(k))conf[k]=si(conf[k]);});
    mp=m=YAMMultiplayer.init(conf);m.enter(moi);
  }
  function partie(t){if(!ouvert)return;mp.stopAll();mp.resetState();raz();enLigne=false;salon();message(t,[['Quitter','sobre',quitter],['Salle d\'attente','bleu',function(){mp.enterLobby();}]]);}
  function quitter(){if(mp)mp.leave();fermer();}
  function fermer(){
    if(!ouvert)return;
    clearTimeout(vueT);clearTimeout(entreT);reprise=null;entree=false;seTaire();ouvert=false;derriere(false);stopTemps();raz();$('skMsg').style.display='none';
    $('skyjoView').classList.remove('active');
    if(document.documentElement.getAttribute('data-yam-tab')!=='jeux'&&window.yamSwitchTab)window.yamSwitchTab('jeux');
    var t=$('yamJeuxTab');if(t)t.animate([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'});
    var nav=document.querySelector('.bottom-nav');if(nav)nav.style.display='';
    var m=$('themeColorMeta');if(m&&themeAvant)m.setAttribute('content',themeAvant);
    if(typeof window._corePresenceResume==='function')window._corePresenceResume();
  }
  page();   // dès le chargement : l'appli surveille les pages de jeu présentes au démarrage pour remettre la barre du bas
  window.__skyjo=function(){return{S:S,vu:vu,occupe:occupe,file:file.length,cartes:Object.keys(cartes).length,ou:function(q){return q==='pioche'?pile():q==='def'?table():place(vu,moi,q);},controle:controle};};
})();
