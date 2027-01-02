// app-jeux-presence.js — « mon partenaire joue » : pastille sur l'onglet Jeux et sur la tuile du jeu (chargé après les jeux)
// Seulement quand il joue : en salle d'attente, « Viens ! » et l'icône dorée suffisent (app-jeux-dashboard.js). Style : css/da-jeux.css (.pj-dot).
// Messages directs entre les deux téléphones, rien en base.
(function(){
  'use strict';
  var JEUX={ocho:['ochoView','__ocho'],skyjo:['skyjoView','__skyjo'],memory:['duelView','__duel'],memory2:['memoryView'],pendu:['penduView',0,1],puzzle:['puzzleView',0,1],snake:['snakeView',0,1],quiz:['quizView',0,1]};
  var canal=null,couple=null,pret=false,dit='',ditA=0,lui=null,luiA=0,vu='';
  function moi(){var u=typeof yamGetUser==='function'?yamGetUser():null;return u&&u.couple_id&&u.role?u:null;}
  // À quel jeu suis-je, là ? « attend » ou « joue », séparé du nom par deux-points
  function monJeu(){
    if(document.hidden)return '';
    for(var k in JEUX){var j=JEUX[k],v=document.getElementById(j[0]);if(!v||!v.getClientRects().length)continue;
      var o=j[1]&&window[j[1]]?window[j[1]]():null,S=o&&o.S;return k.replace('2','')+':'+(j[2]||S&&(S.solo||S.phase!=='salon')?'joue':'attend');}
    return '';
  }
  function envoyer(e){if(canal&&pret)try{canal.send({type:'broadcast',event:'jeu',payload:e});}catch(x){}}
  function annoncer(force){
    var u=moi(),j=monJeu();if(!u)return;if(j===dit&&!force&&(!j||Date.now()-ditA<10000))return;
    dit=j;ditA=Date.now();envoyer({de:u.role,j:j});
  }
  function entendre(m){
    var u=moi();if(!m||!u||m.de===u.role)return;
    if(m.qui){if(monJeu())annoncer(true);return;}
    lui=typeof m.j==='string'&&/^[a-z]+:(joue|attend)$/.test(m.j)?m.j:null;luiA=Date.now();montrer();
  }
  function ouvrir(){
    var u=moi();if(!u){if(canal)fermer();return;}
    if(canal&&couple===u.couple_id||!window._yamRT)return;
    if(canal)fermer();couple=u.couple_id;
    var c=canal=window._yamRT.channel('jeux_'+couple).on('broadcast',{event:'jeu'},function(m){entendre(m.payload);});
    c.subscribe(function(t){
      if(c!==canal)return;
      if(t==='SUBSCRIBED'){pret=true;envoyer({de:u.role,qui:1});annoncer(true);}
      else if(t==='CHANNEL_ERROR'||t==='TIMED_OUT'||t==='CLOSED')fermer();      // rouvert au prochain passage
    });
  }
  function fermer(){var c=canal;canal=null;pret=false;couple=null;lui=null;dit='';if(c)try{window._yamRT.removeChannel(c);}catch(e){}montrer();}

  // ── Affichage ──
  function pastille(z,e){
    var d=z.querySelector('.pj-dot');if(!e){if(d)d.remove();return;}
    if(!d){d=document.createElement('i');d.className='pj-dot';d.setAttribute('aria-hidden','true');z.appendChild(d);d.animate([{transform:'scale(0)'},{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:280,easing:'ease-out'});}
  }
  function montrer(){
    if(lui&&Date.now()-luiA>25000)lui=null;
    var e=lui&&/:joue$/.test(lui)?lui:'';if(e===vu)return;vu=e;var l=e.split(':'),nav=document.getElementById('navJeux');
    if(nav)pastille(nav,l[1]);
    [].forEach.call(document.querySelectorAll('#jxChips .gj-tile'),function(t){pastille(t,t.dataset.game===l[0]?l[1]:'');});
  }
  // Un battement et une onde, puis une pause : rien ne tourne entre deux (batterie)
  var calme=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)');
  function battre(){
    if(!vu||calme&&calme.matches||monJeu())return;
    [].forEach.call(document.querySelectorAll('.pj-dot'),function(d){if(!d.getClientRects().length)return;
      d.animate([{transform:'scale(1)'},{transform:'scale(1.3)'},{transform:'scale(1)'}],{duration:420,easing:'ease-out'});
      try{d.animate([{transform:'scale(1)',opacity:.75},{transform:'scale(2.8)',opacity:0}],{duration:1100,easing:'ease-out',pseudoElement:'::after'});}catch(e){}});
  }
  setInterval(function(){if(document.hidden)return;ouvrir();annoncer();montrer();battre();},2500);
  document.addEventListener('visibilitychange',function(){annoncer(true);if(!document.hidden){var u=moi();if(u)envoyer({de:u.role,qui:1});}});
  window.addEventListener('pagehide',function(){var u=moi();if(u&&dit){dit='';envoyer({de:u.role,j:''});}});
  window.__jeuxPresence=function(){return{moi:dit,lui:lui,vu:vu,pret:pret};};
})();
