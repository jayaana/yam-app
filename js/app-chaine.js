// app-chaine.js — affichage de « À la chaîne » dans la page Memory (chargé avant app-duel.js, qui fournit la page, les joueurs, le réseau et les fenêtres)
// Style : css/duel.css, classes ch-. Tout bouge par transform, aucune boucle.
window.ChaineVue=function(o){
  'use strict';
  var $=o.$,VIT=o.VIT,HAUT=186,e=1,y0=HAUT,ordre=[],cartes={},joue=[],direct=[],vus=0,tid=-1,envoi=-1,durees={},vu=null,rt=null;
  // 9 cartes en carré ; les pièges forment une quatrième colonne, centrée, et le carré garde son ordre
  function geo(){var z=o.H()-HAUT-112;e=Math.min(ordre.length>9?.848:1,z/381);y0=HAUT+Math.max(0,(z-381*e)/2);if($('chDit'))$('chDit').style.top=(y0+381*e+14)+'px';}
  function pos(i){var p=ordre.length-9,c=i<9?i%3-(p>0?1.5:1):1.5,r=i<9?Math.floor(i/3):i-9+(3-p)/2;return{x:196.5+c*(p>0?112:116)*e,y:y0+(59.5+r*131)*e};}
  function tr(i,s){var p=pos(i);return 'translate('+p.x+'px,'+p.y+'px) scale('+e*(s||1)+')';}
  function dit(t,moi){
    var d=$('chDit');if(!d)return;d=d.firstChild;if(d.textContent===t&&d.classList.contains('moi')===!!moi)return;d.textContent=t;d.className=moi?'moi':'';
    d.animate([{transform:'scale(.8)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:180,easing:'cubic-bezier(.2,1.5,.4,1)'});
  }
  // Une perle par carte de la chaîne ; la dernière, vide, attend la carte à ajouter
  function perles(n,fait,neuf){
    var z=$('chPerles');if(!z)return;while(z.children.length>n+(neuf?1:0)||z.querySelector('img'))z.lastChild.remove();
    while(z.children.length<n+(neuf?1:0))z.appendChild(o.nouveau('div','','<i></i>'));
    [].forEach.call(z.children,function(m,i){m.className=i<fait?'ok':i>=n?'neuf':'';});z.className=n>10?'serre':'';
  }
  function bond(i){var m=$('chPerles')&&$('chPerles').children[i];if(m)m.firstChild.animate([{transform:'scale(1)'},{transform:'scale(1.5)'},{transform:'scale(1)'}],{duration:220});}
  function saute(k,coul){
    var c=cartes[k],i=ordre.indexOf(k);if(!c)return;var h=c.lastChild;h.style.borderColor=coul||'#fff';h.animate([{opacity:1},{opacity:1,offset:.5},{opacity:0}],{duration:380});
    c.animate([{transform:tr(i)},{transform:tr(i,.91),offset:.25},{transform:tr(i,1.07),offset:.6},{transform:tr(i)}],{duration:260,easing:'ease-out'});
  }
  function carte(k,i){var c=cartes[k]=o.nouveau('div','ch-c','<img alt="" draggable="false" src="'+o.fichier(k)+'"><span></span>');c.style.transform=tr(i);c.addEventListener('pointerdown',function(){toucher(k);});$('duJeu').appendChild(c);return c;}
  function poser(s,anime){
    vu=s;var z=$('duJeu');z.innerHTML='<div id="chPerles"></div><div id="chDit"><span></span></div>';cartes={};ordre=s.pl.slice();geo();
    ordre.forEach(function(k,i){var c=carte(k,i);
      if(anime)c.animate([{transform:tr(i,.3),opacity:0},{transform:tr(i,1.06),opacity:1,offset:.7},{transform:tr(i)}],{duration:320*VIT,delay:(80+i*45)*VIT,fill:'backwards',easing:'ease-out'});});
    var m=s.tid===tid?Math.max(joue.length,vus):0;if(s.phase==='jeu')perles(s.suite.length,m,m>=s.suite.length);else devoiler(s,false);
  }
  // Fin de manche : la chaîne montre ses images
  function devoiler(s,anime){
    var z=$('chPerles');z.innerHTML='';z.className=s.suite.length>10?'serre':'';var f=s.ev.l.length-1;
    s.suite.forEach(function(k,i){var m=o.nouveau('div',i===f?'faux':'','<img alt="" src="'+o.fichier(k)+'">');z.appendChild(m);if(anime)m.firstChild.animate([{transform:'scale(0)'},{transform:'scale(1.15)',offset:.7},{transform:'scale(1)'}],{duration:220*VIT,delay:i*45*VIT,fill:'backwards'});});
  }
  function bouger(s,b){
    var a=ordre;ordre=s.pl.slice();b.forEach(function(f){var k=ordre[f],c=cartes[k],d=a.indexOf(k),A=pos(d),B=pos(f);c.style.transform=tr(f);c.style.zIndex=3;
      c.animate([{transform:tr(d)},{transform:'translate('+(A.x+B.x)/2+'px,'+((A.y+B.y)/2-24)+'px) scale('+e*1.1+')'},{transform:tr(f)}],{duration:520*VIT,easing:'ease-in-out'}).onfinish=function(){c.style.zIndex='';};});
  }

  // Une fausse jumelle sort de la vraie : les deux se séparent, les autres font de la place
  function pieger(s,t){
    var a={},v=t-20;ordre.forEach(function(k,i){a[k]=tr(i);});var d=tr(ordre.indexOf(v),1.12);ordre=s.pl.slice();geo();carte(t,ordre.indexOf(t));
    ordre.forEach(function(k,i){var c=cartes[k],j=k===t||k===v;c.style.transform=tr(i);if(j)c.style.zIndex=3;
      c.animate(j?[{transform:a[v]},{transform:d,offset:.3},{transform:tr(i)}]:[{transform:a[k]},{transform:a[k],offset:.3},{transform:tr(i)}],{duration:680*VIT,easing:'ease-in-out'}).onfinish=function(){c.style.zIndex='';};});
  }

  // ── Un évènement reçu : le tour de l'autre est rejoué à partir de ce qu'on n'a pas encore vu en direct ──
  function pas(v){return v.p==='patate'?Math.max(300,460-v.l.length*12):170;}
  function temps(s,deja){
    var v=s.ev,n;if(v.k==='donne')return 760;n=Math.max(1,v.l.length-deja);
    return (v.temps?0:(n-1)*pas(v))+(v.k==='ajout'?(v.bouge?1150:v.arrive?1350:520):v.fin?2500+s.suite.length*55:1500);
  }
  function duree(s){return durees[s.ev.u]||temps(s,s.ev.p===o.moi()?s.ev.l.length-1:0);}
  function evenement(s){
    var v=s.ev,l=v.l,av=v.k==='ajout'?s.suite.length-1:s.suite.length,deja=v.p===o.moi()?l.length-1:v.t===tid?Math.min(vus,Math.max(0,l.length-1)):0,d=temps(s,deja),r=pas(v);
    durees={};durees[v.u]=d;vu=s;clearTimeout(rt);
    function fin(){
      var k=l[l.length-1];
      if(v.k==='ajout'){
        perles(av+1,av+1,false);bond(av);saute(k,'#ffc93c');
        if(v.bouge)o.plus(s,480,function(){dit('Deux cartes bougent');bouger(s,v.bouge);});
        if(v.arrive)o.plus(s,480,function(){dit('Carte piégée');pieger(s,v.arrive);});return;
      }
      if(k!==undefined){var c=cartes[k],q=pos(ordre.indexOf(k)),h=c.lastChild;h.style.borderColor='#ee4a63';h.animate([{opacity:1},{opacity:1,offset:.8},{opacity:0}],{duration:900});
        c.animate([0,-9,9,-6,4,0].map(function(x){return{transform:'translate('+(q.x+x)+'px,'+q.y+'px) scale('+e+')'};}),{duration:360});}
      var moi=v.p===o.moi();dit(v.temps?'Temps écoulé':v.piege?(moi?'C\'était la fausse':o.nom(v.p)+' tombe dans le piège'):moi?'Raté':o.nom(v.p)+' se trompe');if(moi)o.vibre('heavy');if(v.p==='patate')o.bulle('patate','pleure');
      if(v.bon!==null)o.plus(s,720,function(){saute(v.bon,'#12b886');});
      if(v.fin)o.plus(s,1000,function(){devoiler(s,true);});
    }
    if(deja)perles(av,Math.min(deja,av),deja>=av);
    for(var i=deja;i<l.length-1;i++)(function(i){function f(){saute(l[i]);perles(av,i+1,i+1>=av);bond(i);}if(i===deja)f();else o.plus(s,(i-deja)*r,f);})(i);
    if(l.length-1>deja)o.plus(s,(l.length-1-deja)*r,fin);else fin();
    return d;
  }

  // ── Le tour en cours ──
  function tour(s){
    vu=s;if(s.phase!=='jeu')return;
    if(s.tid!==tid){tid=s.tid;joue=[];vus=0;if(!direct.tid||direct.tid!==tid)direct=[];}
    var moi=s.tour===o.moi()&&!s.vue,n=s.suite.length,f=moi?joue.length:vus;perles(n,f,f>=n);
    dit(moi?(!n?'Choisis une carte':f>=n?'Ajoute une carte':'Refais la chaîne'):o.nom(s.tour)+(n&&f>=n?' ajoute une carte':' joue'),moi);rattraper();
  }
  // Les touches de l'autre arrivent en direct ; si elles arrivent trop vite, elles s'enchaînent
  function coup(m){if(!Array.isArray(m.l)||vu&&m.tid<vu.tid)return;if(direct.tid!==m.tid||m.l.length>direct.length){direct=m.l.slice();direct.tid=m.tid;}rattraper();}
  function rattraper(){
    clearTimeout(rt);var s=vu;if(!s||s.phase!=='jeu'||s.tid!==tid||direct.tid!==tid||s.tour===o.moi()&&!s.vue||vus>=Math.min(direct.length,s.suite.length)||!o.libre(s))return;
    saute(direct[vus]);vus++;perles(s.suite.length,vus,vus>=s.suite.length);bond(vus-1);tour2(s);if(vus<direct.length)rt=setTimeout(rattraper,130);
  }
  function tour2(s){if(vus>=s.suite.length)dit(o.nom(s.tour)+' ajoute une carte');o.relancer();}
  function toucher(k){
    var s=o.pret(function(){toucher(k);});if(!s||s.tid!==tid||envoi===tid)return;var n=s.suite.length,i=joue.length;
    if(i<n&&s.suite[i]===k){joue.push(k);o.vibre();saute(k);perles(n,i+1,i+1>=n);bond(i);if(i+1===n)dit('Ajoute une carte',true);o.dire('coup',{tid:tid,l:joue});o.relancer();return;}
    envoi=tid;o.jouer(joue.concat(k));
  }
  // Rappel quand on tarde
  function vague(h){ordre.forEach(function(k,i){var c=cartes[k];if(c)c.firstChild.animate([{transform:'translateY(0)'},{transform:'translateY('+-h+'px)'},{transform:'translateY(0)'}],{duration:320,delay:(i%3+Math.floor(i/3))*40,easing:'ease-in-out'});});}
  function points(z,n){if(z.dataset.n===String(n))return;var av=z.dataset.n;z.dataset.n=n;z.innerHTML=[0,1,2].map(function(i){return '<i'+(i<n?' class="g"':'')+'></i>';}).join('');if(av!==undefined&&n>+av)o.pop(z.children[n-1]);}
  function resume(s){return '<p class="ch-n">Chaîne de '+s.suite.length+'</p><div class="ch-l">'+s.suite.slice(-14).map(function(k){return '<img alt="" src="'+o.fichier(k)+'">';}).join('')+'</div>';}
  function raz(){clearTimeout(rt);tid=envoi=-1;joue=[];direct=[];vus=0;vu=null;cartes={};durees={};}
  function controle(){var r=[];vu.pl.forEach(function(k,i){if(ordre[i]!==k)r.push('ordre '+i);else{var q=pos(i),m=cartes[k]&&/translate\(([-\d.]+)px, ?([-\d.]+)px/.exec(cartes[k].style.transform);if(!m||Math.abs(m[1]-q.x)+Math.abs(m[2]-q.y)>.5)r.push('place '+k);}});return r.join()||'ok';}
  return {poser:poser,evenement:evenement,duree:duree,tour:tour,coup:coup,vague:vague,points:points,resume:resume,raz:raz,controle:controle,n:function(){return vu&&vu.tid===tid?joue.length+vus:0;},el:function(k){return cartes[k];}};
};
