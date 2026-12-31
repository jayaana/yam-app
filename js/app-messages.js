// ═══════════════════════════════════════════════════════════
// app-messages.js — InstaLove · DM · Notif pilule
// ✅ VERSION CORRIGÉE V3.3 — Isolation couple_id complète

// ══════════════════════════════════════════
// DM — INSTALOVE
// ══════════════════════════════════════════
(function(){
  var TABLE = 'dm_messages';
  var identity = null;  // 'girl' | 'boy'
  var cache    = [];
  var pollId   = null;
  var attached = false;

  // ── Realtime (#27) ──────────────────────────────────────────
  var _rtChannel = null;
  var _rtConnected = false;
  var _rtTypingExpiry = null;

  function _clearTypingTimeout() {
    if (_rtTypingExpiry) { clearTimeout(_rtTypingExpiry); _rtTypingExpiry = null; }
  }

  function _startRealtime(coupleId) {
    if (!window._yamRT || !coupleId) return;
    if (_rtChannel) return; // déjà actif

    _rtChannel = window._yamRT
      .channel('dm-' + coupleId)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'dm_messages',
        filter: 'couple_id=eq.' + coupleId
      }, function() {
        fetchMsgs();
        // ✅ #75 — Mise à jour immédiate du badge via checkUnread (event-driven)
        if (window._checkUnread) window._checkUnread();
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'dm_messages',
        filter: 'couple_id=eq.' + coupleId
      }, function(payload) {
        // ✅ Suppression + réactions en temps réel chez le partenaire
        fetchMsgs();
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'dm_typing',
        filter: 'couple_id=eq.' + coupleId
      }, function(payload) {
        // Ignorer nos propres pings
        var row = (payload.new && payload.new.sender_role) ? payload.new : (payload.old || {});
        var s = yamGetUser ? yamGetUser() : null;
        var me = s ? (window.getProfile ? window.getProfile() : null) : null;
        if (row.sender_role && row.sender_role === me) return;

        if (payload.eventType === 'DELETE' || !payload.new || !payload.new.sender_role) {
          // L'autre a arrêté de taper (DELETE)
          _clearTypingTimeout();
          hideTyping();
        } else {
          // L'autre tape — afficher + armer le timeout d'expiry
          var other = me === 'girl' ? 'boy' : 'girl';
          showTyping(other);
          _clearTypingTimeout();
          _rtTypingExpiry = setTimeout(function() {
            hideTyping();
            _rtTypingExpiry = null;
          }, 4000); // 4s sans nouveau ping = indicateur caché
        }
      })
      .subscribe(function(status) {
        if (status === 'SUBSCRIBED') {
          _rtConnected = true;
          // Stopper le poll 3s — Realtime prend le relais
          if (pollId) { clearInterval(pollId); pollId = null; window._chatPollId = null; }
          console.log('[RT] Messages channel connecté — poll désactivé'); console.warn('[RT] ✅ Messages connecté — Realtime actif');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          _rtConnected = false;
          // Fallback : relancer le poll si Realtime échoue
          if (!pollId) {
            pollId = setInterval(function(){ fetchMsgs(); pollTyping(); }, 3000);
            window._chatPollId = pollId;
            console.warn('[RT] Messages channel perdu — fallback poll 3s');
          }
        }
      });

    window._yamRTChannels['dm'] = _rtChannel;
  }

  function _stopRealtime() {
    _clearTypingTimeout();
    if (_rtChannel && window._yamRT) {
      try { window._yamRT.removeChannel(_rtChannel); } catch(e) {}
      _rtChannel = null;
      _rtConnected = false;
      delete window._yamRTChannels['dm'];
    }
  }

  function $(id){ return document.getElementById(id); }

  /* ══ PROFIL PILL (haut droite) ══ */
  function updateProfilePill(screenName){
    // Pill supprimée — on est toujours connecté à ce stade
    var pill = $('dmTopbarProfile');
    if(pill) pill.style.display = 'none';
    if(window._dmUpdateHeaderAvatars) window._dmUpdateHeaderAvatars();
  }

  /* ══ NAVIGATION ══ */
  var _dmDur = 300;

  /* Carrousel : incoming entre depuis un côté, outgoing sort de l'autre */
  function _dmSlide(incoming, outgoing, dir){
    if(!dir){
      // Pas d'animation : afficher direct
      ['dmHomeScreen','dmChatScreen'].forEach(function(id){
        var s = document.getElementById(id);
        if(!s) return;
        if(s === incoming){ s.style.display='flex'; s.style.transform=''; s.style.transition=''; }
        else { s.style.display='none'; s.style.transform=''; s.style.transition=''; }
      });
      return;
    }
    var inStart  = dir==='forward' ? 'translateX(100%)'  : 'translateX(-100%)';
    var outEnd   = dir==='forward' ? 'translateX(-100%)' : 'translateX(100%)';
    var TR = 'transform '+_dmDur+'ms cubic-bezier(.4,0,.2,1)';

    // Mettre incoming hors écran SANS transition
    if(incoming){
      incoming.style.transition = 'none';
      incoming.style.transform  = inStart;
      incoming.style.display    = 'flex';
    }
    // S'assurer que outgoing est au centre SANS transition
    if(outgoing && outgoing !== incoming){
      outgoing.style.transition = 'none';
      outgoing.style.transform  = 'translateX(0)';
      outgoing.style.display    = 'flex';
    }
    // Forcer deux frames pour que le navigateur calcule les positions initiales
    void (incoming || outgoing).getBoundingClientRect();
    requestAnimationFrame(function(){ requestAnimationFrame(function(){
      if(incoming){ incoming.style.transition = TR; incoming.style.transform = 'translateX(0)'; }
      if(outgoing && outgoing !== incoming){ outgoing.style.transition = TR; outgoing.style.transform = outEnd; }
      setTimeout(function(){
        if(outgoing && outgoing !== incoming){ outgoing.style.display='none'; outgoing.style.transform=''; outgoing.style.transition=''; }
        if(incoming){ incoming.style.transition=''; }
      }, _dmDur + 50);
    }); });
  }

  function _dmGetVisible(){
    var ids = ['dmHomeScreen','dmChatScreen'];
    for(var i=0;i<ids.length;i++){
      var el = document.getElementById(ids[i]);
      if(el && el.style.display !== 'none') return el;
    }
    return null;
  }

  function showConvScreen(dir){
    var ov = $('dmIdentityScreen');
    if(ov) ov.style.display = 'none';
    // CONV : nav visible — hiddenPage remonte à bottom:var(--nav-height) via CSS
    document.body.classList.remove('dm-chat-active');
    var el = $('dmHomeScreen');
    var outgoing = dir ? _dmGetVisible() : null;
    _dmSlide(el, outgoing !== el ? outgoing : null, dir);
    // — Mode CONV : logo à gauche, profil à droite, avatars présence masqués —
    var _logo = document.getElementById('dmTopbarLogo');
    if(_logo) _logo.style.display = 'block';
    var _ccb = document.getElementById('dmChatCenterBlock');
    if(_ccb) _ccb.style.display = 'none';
    var _haConv = document.getElementById('dmHeaderAvatars');
    if(_haConv) _haConv.style.display = 'none';
    var _cpb = document.getElementById('dmConvProfileBtn');
    if(_cpb) _cpb.style.display = 'flex';
    // Sync avatar profil avec celui connecté
    var _cav = document.getElementById('dmConvAvatarEmoji');
    if(_cav && window.yamAvatarSrc){ var _p=getProfile(); if(_p) _cav.src=window.yamAvatarSrc(_p); }
    var backBtn = $('dmTopbarBack');
    // Supprimer le bouton retour en conv
    var _oldBack = document.getElementById('dmTopbarBack');
    if(_oldBack) _oldBack.parentNode.removeChild(_oldBack);
    var lbl = $('dmBackLabel'); if(lbl) lbl.textContent = 'Retour';
    var logo = $('dmHomeLogo'), conv = $('dmHomeConv');
    if(logo) logo.style.display = 'none';
    if(conv) conv.style.display = 'flex';
    loadHomePreview();
    updateProfilePill('conv');
  }

  function showScreen(name, dir){
    var ov = $('dmIdentityScreen');
    if(ov) ov.style.display = 'none';
    if(name === 'home') { showConvScreen(dir); return; }
    var center  = $('dmTopbarCenter');
    var backBtn = $('dmTopbarBack');
    var outgoing = dir ? _dmGetVisible() : null;

    if(name === 'chat'){
      // CHAT : hiddenPage descend à bottom:0 via body.dm-chat-active → clavier couvre la nav
      document.body.classList.add('dm-chat-active');
      var el = $('dmChatScreen');
      _dmSlide(el, outgoing !== el ? outgoing : null, dir);
      // — Mode CHAT : logo masqué, avatars présence visibles, profil conv masqué —
      var _logoC = document.getElementById('dmTopbarLogo');
      if(_logoC) _logoC.style.display = 'none';
      var _cpbC = document.getElementById('dmConvProfileBtn');
      if(_cpbC) _cpbC.style.display = 'none';
      var dmHA = document.getElementById('dmHeaderAvatars');
      if(dmHA) dmHA.style.display = 'none';
      var _logoC = document.getElementById('dmTopbarLogo');
      if(_logoC) _logoC.style.display = 'none';
      var _ccbC = document.getElementById('dmChatCenterBlock');
      if(_ccbC) _ccbC.style.display = 'flex';
      if(window.yamAvatarSrc){
        var _ag = document.getElementById('dmChatAvGirl'); if(_ag) _ag.src = window.yamAvatarSrc('girl');
        var _ab = document.getElementById('dmChatAvBoy');  if(_ab) _ab.src = window.yamAvatarSrc('boy');
      }
      // Injecter le bouton retour en chat
    if(!document.getElementById('dmTopbarBack')){
      var _topbar = document.getElementById('dmTopbar');
      var _center = document.getElementById('dmTopbarCenter');
      if(_topbar && _center){
        var _btn = document.createElement('div');
        _btn.className = 'gv-back'; _btn.id = 'dmTopbarBack';
        _btn.onclick = dmHandleBack;
        _btn.style.flexShrink = '0';
        _btn.dataset.dest = 'close';
        _btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg><span id="dmBackLabel">Retour</span>';
        _topbar.insertBefore(_btn, _center);
      }
    } else {
      var _b = document.getElementById('dmTopbarBack');
      _b.dataset.dest = 'close'; _b.style.display = 'flex';
    }
      var lbl2 = $('dmBackLabel'); if(lbl2) lbl2.textContent = 'Retour';
      var _cavC = document.getElementById('dmConvAvatarEmoji');
      if(_cavC && window.yamAvatarSrc){ var _pC = getProfile(); if(_pC) _cavC.src = window.yamAvatarSrc(_pC); }
      // Même contour que l'avatar de l'en-tête des autres onglets (copié depuis #profileAvatar)
      var _pa = document.getElementById('profileAvatar'), _pb = document.getElementById('dmConvProfileBtn');
      if(_pa && _pb){ var _cs = getComputedStyle(_pa); _pb.style.borderWidth = _cs.borderTopWidth; _pb.style.borderStyle = _cs.borderTopStyle; _pb.style.borderColor = _cs.borderTopColor; _pb.style.background = _cs.backgroundColor; _pb.style.boxShadow = _cs.boxShadow; }
      var lockBadge = document.getElementById('lockUnreadBadge');
      var lockBtn   = document.getElementById('lockNavBtn');
      if(lockBadge) lockBadge.classList.remove('visible');
      if(lockBtn)   lockBtn.classList.remove('has-unread');
    }
    updateProfilePill(name);
  }

  // Alias simplifié — redirige vers showConvScreen
  window.dmShowConv = function(dir){ showConvScreen(dir); };

  // dmHideConv supprimé — plus nécessaire

  /* ══ BOUTON RETOUR ══ */
  window.dmHandleBack = function(){
    var btn  = $('dmTopbarBack');
    var dest = btn ? (btn.dataset.dest || 'close') : 'close';
    if(dest === 'close'){
      // Quitter la messagerie → Accueil (yamSwitchTab ferme hiddenPage via closeAllViews)
      document.body.classList.remove('dm-chat-active');
      if(window._dmReleaseStream) window._dmReleaseStream();
      if(window.yamSwitchTab) window.yamSwitchTab('home');
      else if(window.closeHiddenPage) window.closeHiddenPage();
    } else {
      // Retour chat → conv directement, sans history.go(-1)
      showConvScreen('backward');
    }
  };

  var identityPickerContext = 'profile'; // 'profile' | 'chat'

  /* ══ CLIC LOGO → ouvre le chat ══ */
  window.dmOpenMessaging = function(){
    var saved = getProfile();
    if(saved === 'girl' || saved === 'boy'){
      identity = saved;
      showScreen('chat', 'forward');
      startChat();
    } else {
      // Afficher overlay choix identité par-dessus l'accueil, puis aller au chat
      identityPickerContext = 'chat';
      showIdentityOverlay();
    }
  };

  /* ══ OVERLAY IDENTITÉ ══ */
  function showIdentityOverlay(){
    // Garder l'accueil visible en dessous
    var ov = $('dmIdentityScreen');
    if(ov) ov.style.display = 'flex';
    // Highlight bouton actuel
    updateIdButtons();
  }

  window.dmShowIdentityPicker = function(){
    identityPickerContext = 'profile';
    showIdentityOverlay();
  };

  window.dmCloseIdentityIfOutside = function(e){
    if(e.target === $('dmIdentityScreen')) closeIdentityOverlay();
  };

  function closeIdentityOverlay(){
    var ov = $('dmIdentityScreen');
    if(ov) ov.style.display = 'none';
  }

  function updateIdButtons(){
    var bg = $('dmIdBtnGirl'), bb = $('dmIdBtnBoy');
    if(bg) bg.classList.toggle('selected', identity === 'girl');
    if(bb) bb.classList.toggle('selected', identity === 'boy');
    if(window._dmUpdateHeaderAvatars) window._dmUpdateHeaderAvatars();
  }

  window.dmSetIdentity = function(g){
    // Vérifier session ou demander le code via setProfile
    // setProfile gère la modal et ne sauvegarde qu'après succès
    function afterAuth(){
      identity = g;
      closeIdentityOverlay();
      updateIdButtons();
      var chat = $('dmChatScreen');
      var chatVisible = chat && chat.style.display !== 'none';
      if(chatVisible){
        updateProfilePill('chat');
      } else if(identityPickerContext === 'chat'){
        showScreen('chat');
        startChat();
      } else {
        updateProfilePill('home');
      }
    }
    // v2 : session active → pas de code demandé
    if(typeof yamLoadSession === 'function' && yamLoadSession()){
      if(window._profileSave) window._profileSave(g);
      if(window._profileApply) window._profileApply(g);
      afterAuth();
      return;
    }
    // Pas de session v2 → rediriger vers login
    if(window.v2ShowLogin) window.v2ShowLogin();
  };

  /* ══ CHAT ══ */
  function startChat(){
    cache = [];
    _msgOlderDone  = false;
    _msgLoadingOld = false;
    var el = $('dmMessages');
    if(el) el.innerHTML = '<div class="dm-loading-msgs"><div class="dm-loading-dots"><span></span><span></span><span></span></div></div>';
    if(!attached){ attachListeners(); attached = true; }
    stopPoll();

    // ── Realtime (#27) : tenter le channel, fallback poll si indispo ──
    var u = (typeof yamGetUser === 'function') ? yamGetUser() : null;
    var coupleId = u ? u.couple_id : null;
    if (window._yamRT && coupleId) {
      _startRealtime(coupleId);
      // Fetch initial immédiat — Realtime ne livre pas les messages existants
      fetchMsgs();
    } else {
      // Pas de Realtime disponible — poll classique
      fetchMsgs();
      pollId = setInterval(function(){ fetchMsgs(); pollTyping(); }, 3000);
      window._chatPollId = pollId;
    }
  }

  function stopPoll(){
    if(pollId){ clearInterval(pollId); pollId = null; window._chatPollId = null; }
    _stopRealtime();
  }
  window._dmStopPoll  = stopPoll;
  window._dmStartPoll = function(ms){
    stopPoll();
    pollId = setInterval(function(){ fetchMsgs(); pollTyping(); }, ms||3000);
    window._chatPollId = pollId;
  };

  function _dmAutoGrow(el){
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  }
  function _dmIsTouchDevice(){
    return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  }

  /* Heure d'un message (hh:mm) — affichée au glissement latéral, style Instagram */
  function _dmHM(iso){
    var d = new Date(iso);
    return ('0'+d.getHours()).slice(-2) + ':' + ('0'+d.getMinutes()).slice(-2);
  }

  /* Glisser vers la GAUCHE sur la zone des messages : tous les messages se décalent et révèlent leur heure à droite ;
     au relâchement ils reviennent. Variables CSS --dm-swipe (px) et --dm-swipe-o (0..1) sur #dmMessages.
     Glisser une bulle vers la DROITE : répondre à ce message (à côté des bulles, le geste ferme toujours la messagerie). */
  var _dmSwipeInit = false;
  var _vocal = null, _vocalVoulu = null;   // lecture des vocaux : voir jouer()

  /* retour dans l'appli, conversation ouverte : messages arrivés entre-temps */
  document.addEventListener('yam:reprise', function(){
    var p = $('hiddenPage');
    if(p && p.classList.contains('active')) fetchMsgs();
  });

  function _dmInitSwipeTime(){
    if(_dmSwipeInit) return;
    var box = $('dmMessages');
    if(!box) return;
    _dmSwipeInit = true;
    var MAX = 56, sx = 0, sy = 0, mode = 0; // mode : 0 en attente, 1 heure (gauche), 2 vertical/ignoré, 3 répondre (droite)
    var SEUIL = 48, rep = null, bulle = null, tire = 0, fleche = null;
    function messageDe(t){
      bulle = t && t.closest && t.closest('.dm-bubble:not(.deleted), .dm-photo-inner, .dm-video-inner');
      var w = bulle && bulle.closest('[data-id]');
      return w ? cache.find(function(m){ return String(m.id) === w.dataset.id && w.dataset.id.indexOf('tmp_') !== 0 && !m.deleted; }) : null;
    }
    function tirer(px){
      tire = px;
      var w = bulle.closest('[data-id]');
      w.style.transition = 'none'; w.style.transform = 'translateX(' + px + 'px)';
      if(!fleche){
        fleche = document.createElement('div'); fleche.className = 'dm-rep-fleche';
        fleche.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>';
        bulle.appendChild(fleche);
      }
      fleche.style.opacity = String(Math.min(1, px / SEUIL));
    }
    function lacher(){
      var w = bulle && bulle.closest('[data-id]');
      if(w){ w.style.transition = ''; w.style.transform = ''; }
      if(fleche){ fleche.remove(); fleche = null; }
      rep = bulle = null; tire = 0;
    }
    function setSwipe(px){
      box.style.setProperty('--dm-swipe', px + 'px');
      box.style.setProperty('--dm-swipe-o', String(Math.min(1, px / 30)));
    }
    box.addEventListener('touchstart', function(e){
      if(e.touches.length !== 1){ mode = 2; return; }
      var t = e.target;
      mode = (t && t.closest && t.closest('.dm-audio-waveform')) ? 2 : 0; // pas pendant le déplacement dans un vocal
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    }, { passive: true });
    box.addEventListener('touchmove', function(e){
      if(mode === 2) return;
      var dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
      if(mode === 0){
        if(Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        mode = (Math.abs(dx) > Math.abs(dy) * 1.2 && dx < 0) ? 1 : 2;
        if(mode === 1) box.classList.add('dm-swiping');
        else if(dx > Math.abs(dy) * 1.2 && sx > 30 && (rep = messageDe(e.target))) mode = 3;
      }
      if(mode === 3) tirer(Math.max(0, Math.min(72, dx * 0.7)));
      if(mode === 1) setSwipe(Math.max(0, Math.min(MAX, -dx * 0.6)));
    }, { passive: true });
    function endSwipe(e){
      if(mode === 1){ box.classList.remove('dm-swiping'); setSwipe(0); }
      if(mode === 3){
        e._yamReponse = true;   // app-nav.js 12b : ce glissement ne ferme pas la messagerie
        var m = (e.type === 'touchend' && tire >= SEUIL) ? rep : null;
        lacher();
        if(m){ if(typeof haptic === 'function') haptic('light'); startReply(m); }
      }
      mode = 0;
    }
    box.addEventListener('touchend', endSwipe, { passive: true });
    box.addEventListener('touchcancel', endSwipe, { passive: true });
  }

  function attachListeners(){
    _dmInitSwipeTime();
    var input    = $('dmInput');
    var sendBtn  = $('dmSendBtn');
    var cameraBtn = $('dmCameraBtn');
    var cameraInput = $('dmCameraInput');
    var galleryBtn = $('dmGalleryBtn');
    var galleryInput = $('dmGalleryInput');

    if(input){
      input.maxLength = 1000;
      input.addEventListener('input', function(){
        _dmAutoGrow(input);
        updateSendBtn();
        if(input.value.trim() === '') {
          _sendTypingStop();
        } else {
          sendTypingPing();
        }
      });
      input.addEventListener('keydown', function(e){
        // Entrée envoie sur ordinateur ; Maj+Entrée = retour à la ligne ; sur mobile Entrée = retour à la ligne
        if(e.key === 'Enter' && !e.shiftKey && !e.isComposing && !_dmIsTouchDevice()){ e.preventDefault(); doSend(); }
      });
      input.addEventListener('blur', function(){
        _sendTypingStop();
      });
    }
    if(sendBtn) sendBtn.addEventListener('click', doSend);

    // ── Bouton caméra (photo ou vidéo, à l'instant) ──
    if(cameraBtn && cameraInput){
      cameraBtn.addEventListener('click', function(){ cameraInput.click(); });
      cameraInput.addEventListener('change', function(){
        var file = cameraInput.files && cameraInput.files[0];
        if(!file) return;
        cameraInput.value = '';
        _dmRouteMediaFile(file);
      });
    }

    // ── Bouton galerie (photo ou vidéo existante) ──
    if(galleryBtn && galleryInput){
      galleryBtn.addEventListener('click', function(){ galleryInput.click(); });
      galleryInput.addEventListener('change', function(){
        var file = galleryInput.files && galleryInput.files[0];
        if(!file) return;
        galleryInput.value = '';
        _dmRouteMediaFile(file);
      });
    }
  }

  // Aiguille un fichier choisi (caméra ou galerie) vers le bon flux photo/vidéo
  function _dmRouteMediaFile(file){
    if(file.type && file.type.indexOf('video/') === 0){
      _dmHandleVideoFile(file);
    } else if(file.type && file.type.indexOf('image/') === 0){
      _dmShowPhotoPreview(file);
    } else if(typeof showToast === 'function'){
      showToast('Format non supporté', 'error');
    }
  }

  /* ══ PHOTOS ══════════════════════════════════════════════════════════ */

  var _dmPendingPhotoBlob = null;
  var _dmPendingEphemeral = false;

  // Compression canvas avant upload
  function _dmCompressImage(file, maxW, maxH, quality, cb){
    var img = new Image();
    var url = URL.createObjectURL(file);
    img.onload = function(){
      var w = img.naturalWidth, h = img.naturalHeight;
      var ratio = Math.min(maxW / w, maxH / h, 1);
      var cw = Math.round(w * ratio), ch = Math.round(h * ratio);
      var canvas = document.createElement('canvas');
      canvas.width = cw; canvas.height = ch;
      canvas.getContext('2d').drawImage(img, 0, 0, cw, ch);
      URL.revokeObjectURL(url);
      canvas.toBlob(function(blob){ cb(blob); }, 'image/jpeg', quality);
    };
    img.onerror = function(){ URL.revokeObjectURL(url); cb(null); };
    img.src = url;
  }

  // Afficher la prévisualisation avant envoi
  function _dmShowPhotoPreview(file){
    _dmCompressImage(file, 1200, 1200, 0.82, function(blob){
      if(!blob){
        if(typeof showToast === 'function') showToast('Photo illisible (format non supporté, ex. HEIC)', 'error', 4000);
        return;
      }
      _dmPendingPhotoBlob = blob;
      _dmPendingEphemeral = false;
      var previewUrl = URL.createObjectURL(blob);
      var overlay  = document.getElementById('dmPhotoPreview');
      var img      = document.getElementById('dmPhotoPreviewImg');
      var btnSend  = document.getElementById('dmPhotoPreviewSend');
      var btnCancel= document.getElementById('dmPhotoPreviewCancel');
      var btnEphem = document.getElementById('dmPhotoEphemeralToggle');
      if(!overlay || !img) return;
      img.src = previewUrl;
      overlay.style.display = 'flex';

      if(btnEphem){
        btnEphem.classList.remove('active');
        btnEphem.setAttribute('aria-pressed','false');
        btnEphem.onclick = function(){
          _dmPendingEphemeral = !_dmPendingEphemeral;
          btnEphem.classList.toggle('active', _dmPendingEphemeral);
          btnEphem.setAttribute('aria-pressed', _dmPendingEphemeral ? 'true' : 'false');
        };
      }

      btnSend.onclick = function(){
        overlay.style.display = 'none';
        URL.revokeObjectURL(previewUrl);
        _dmSendPhoto(_dmPendingPhotoBlob, _dmPendingEphemeral);
        _dmPendingPhotoBlob = null;
        _dmPendingEphemeral = false;
      };
      btnCancel.onclick = function(){
        overlay.style.display = 'none';
        URL.revokeObjectURL(previewUrl);
        _dmPendingPhotoBlob = null;
        _dmPendingEphemeral = false;
      };
      document.getElementById('dmPhotoPreviewBg').onclick = btnCancel.onclick;
    });
  }

  // Upload vers Supabase Storage + envoi du message
  function _dmSendPhoto(blob, isEphemeral){
    var s = yamGetUser ? yamGetUser() : null;
    var coupleId = s && s.couple_id ? s.couple_id : null;
    if(!coupleId || !identity) return;

    var uuid = 'dm_' + Date.now() + '_' + Math.random().toString(36).slice(2,7);
    var path = 'dm_photos/' + coupleId + '/' + uuid + '.jpg';
    var storageUrl = SB_URL + '/storage/v1/object/images/' + path;

    // Afficher une miniature "en cours d'envoi" immédiatement
    var tmpId  = 'tmp_photo_' + Date.now();
    var localUrl = URL.createObjectURL(blob);
    var tmpMsg = {
      id: tmpId, sender_role: identity, message_type: 'photo',
      photo_url: localUrl, text: '', seen: false, is_ephemeral: !!isEphemeral, seen_at: null,
      created_at: new Date().toISOString()
    };
    cache.push(tmpMsg);
    appendBubble(tmpMsg, cache.length - 1, cache);
    scrollBottom(true);

    // Upload Storage
    fetch(storageUrl, {
      method: 'POST',
      headers: Object.assign(sb2Headers(), { 'Content-Type': 'image/jpeg', 'x-upsert': 'true' }),
      body: blob
    })
    .then(function(r){
      if(!r.ok) throw new Error('Upload failed ' + r.status);
      // URL publique
      var publicUrl = SB_URL + '/storage/v1/object/public/images/' + path;
      // Enregistrer le message en base
      return fetch(SB_URL + '/rest/v1/' + TABLE, {
        method: 'POST',
        headers: sb2Headers({'Prefer':'return=representation'}),
        body: JSON.stringify({
          couple_id: coupleId, sender_role: identity, sender_id: yamGetUser ? yamGetUser().id : null,
          text: '', message_type: 'photo', photo_url: publicUrl, is_ephemeral: !!isEphemeral
        })
      });
    })
    .then(function(r){ return r.json(); })
    .then(function(rows){
      var real = Array.isArray(rows) ? rows[0] : null;
      URL.revokeObjectURL(localUrl);
      if(real && real.id){
        // Remplacer le tmp dans le cache
        for(var i=0; i<cache.length; i++){
          if(cache[i].id === tmpId){ cache[i] = real; break; }
        }
        // ✅ Fix — propager le vrai id dans tmpMsg (capturé par la closure du listener long-press)
        Object.assign(tmpMsg, real);
        // Mettre à jour le data-id dans le DOM
        var node = document.querySelector('[data-id="'+tmpId+'"]');
        if(node){
          node.dataset.id = real.id;
          // Remplacer l'URL locale par l'URL publique
          var img = node.querySelector('.dm-photo-inner img');
          if(img) img.src = real.photo_url;
          var inner = node.querySelector('.dm-photo-inner');
          if(inner) inner.classList.remove('sending');
        }
      }
      // Push notif
      if(typeof window.yamPushNotify==='function'){
        window.yamPartnerOnlineCheck().then(function(online){
          if(!online){
            var _me3 = yamGetUser && yamGetUser();
            var pName = (_me3 && _me3.pseudo) || (v2GetPartnerPseudo && v2GetPartnerPseudo()) || 'Partenaire';
            window.yamPushNotify({ title: pName + ' 📷', body: 'T\'a envoyé une photo', tag: 'yam-message', data: { tab: 'messages' } });
          }
        });
      }
    })
    .catch(function(err){
      console.error('[DM PHOTO]', err);
      URL.revokeObjectURL(localUrl);
      // Retirer la miniature en erreur
      cache = cache.filter(function(m){ return m.id !== tmpId; });
      var node = document.querySelector('[data-id="'+tmpId+'"]');
      if(node) node.remove();
      if(typeof showToast === 'function') showToast('Erreur envoi photo', 'error');
    });
  }

  /* ══ VIDÉOS ══════════════════════════════════════════════════════════ */

  var VIDEO_MAX_DURATION = 61;        // secondes (1 min + petite marge de tolérance)
  var VIDEO_MAX_SIZE_MB  = 40;        // protège l'egress Supabase

  var _dmPendingVideoFile        = null;
  var _dmPendingVideoPosterBlob  = null;
  var _dmPendingVideoDuration    = 0;
  var _dmPendingVideoEphemeral   = false;

  // Vérifie la durée/poids, puis génère un poster (miniature) avant d'afficher l'aperçu
  function _dmHandleVideoFile(file){
    if(file.size > VIDEO_MAX_SIZE_MB * 1024 * 1024){
      if(typeof showToast === 'function') showToast('Vidéo trop lourde (max ' + VIDEO_MAX_SIZE_MB + ' Mo)', 'error');
      return;
    }
    var objUrl = URL.createObjectURL(file);
    var probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.muted = true;
    probe.playsInline = true;
    probe.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;';
    probe.src = objUrl;
    document.body.appendChild(probe);

    var settled = false;
    function fail(msg){
      if(settled) return; settled = true;
      URL.revokeObjectURL(objUrl);
      if(probe.parentNode) probe.parentNode.removeChild(probe);
      if(typeof showToast === 'function') showToast(msg, 'error');
    }

    probe.onloadedmetadata = function(){
      var duration = probe.duration;
      if(!isFinite(duration) || duration <= 0){ fail('Vidéo illisible'); return; }
      if(duration > VIDEO_MAX_DURATION){ fail('Vidéo trop longue (1 min max)'); return; }
      _dmMakeVideoPoster(probe, function(posterBlob){
        if(settled) return; settled = true;
        if(probe.parentNode) probe.parentNode.removeChild(probe);
        _dmShowVideoPreview(file, objUrl, posterBlob, duration);
      });
    };
    probe.onerror = function(){ fail('Format vidéo non supporté'); };
  }

  // Capture une image de la vidéo (via canvas) pour servir de miniature légère
  function _dmMakeVideoPoster(videoEl, cb){
    var seekTo = Math.min(0.2, Math.max(0, (videoEl.duration || 1) / 4));
    var captured = false;
    function capture(){
      if(captured) return; captured = true;
      try {
        var canvas = document.createElement('canvas');
        canvas.width = videoEl.videoWidth || 320;
        canvas.height = videoEl.videoHeight || 240;
        canvas.getContext('2d').drawImage(videoEl, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(function(blob){ cb(blob); }, 'image/jpeg', 0.75);
      } catch(e){ cb(null); }
    }
    videoEl.addEventListener('seeked', capture, { once:true });
    try { videoEl.currentTime = seekTo; } catch(e){}
    setTimeout(capture, 900); // filet de sécurité si l'event 'seeked' ne part pas
  }

  // Afficher la prévisualisation avant envoi
  function _dmShowVideoPreview(file, objUrl, posterBlob, duration){
    _dmPendingVideoFile       = file;
    _dmPendingVideoPosterBlob = posterBlob;
    _dmPendingVideoDuration   = duration;
    _dmPendingVideoEphemeral  = false;

    var overlay   = document.getElementById('dmVideoPreview');
    var vid       = document.getElementById('dmVideoPreviewVid');
    var info      = document.getElementById('dmVideoPreviewInfo');
    var btnSend   = document.getElementById('dmVideoPreviewSend');
    var btnCancel = document.getElementById('dmVideoPreviewCancel');
    var btnEphem  = document.getElementById('dmVideoEphemeralToggle');
    if(!overlay || !vid) return;

    vid.src = objUrl;
    overlay.style.display = 'flex';
    var sizeMb = (file.size / (1024*1024)).toFixed(1);
    if(info){ info.textContent = _dmFmtDur(duration) + ' · ' + sizeMb + ' Mo'; info.classList.remove('warn'); }

    if(btnEphem){
      btnEphem.classList.remove('active');
      btnEphem.setAttribute('aria-pressed','false');
      btnEphem.onclick = function(){
        _dmPendingVideoEphemeral = !_dmPendingVideoEphemeral;
        btnEphem.classList.toggle('active', _dmPendingVideoEphemeral);
        btnEphem.setAttribute('aria-pressed', _dmPendingVideoEphemeral ? 'true' : 'false');
      };
    }

    function cleanup(){
      overlay.style.display = 'none';
      vid.pause();
      vid.removeAttribute('src'); vid.load();
      URL.revokeObjectURL(objUrl);
      _dmPendingVideoFile = null;
      _dmPendingVideoPosterBlob = null;
      _dmPendingVideoEphemeral = false;
    }

    btnSend.onclick = function(){
      var f = _dmPendingVideoFile, pb = _dmPendingVideoPosterBlob, dur = _dmPendingVideoDuration, eph = _dmPendingVideoEphemeral;
      cleanup();
      _dmSendVideo(f, pb, dur, eph);
    };
    btnCancel.onclick = cleanup;
    var bg = document.getElementById('dmVideoPreviewBg');
    if(bg) bg.onclick = cleanup;
  }

  // Upload vidéo + poster vers Supabase Storage, puis enregistrement du message
  function _dmSendVideo(fileBlob, posterBlob, duration, isEphemeral){
    var s = yamGetUser ? yamGetUser() : null;
    var coupleId = s && s.couple_id ? s.couple_id : null;
    if(!coupleId || !identity || !fileBlob) return;

    var uuid = 'dm_' + Date.now() + '_' + Math.random().toString(36).slice(2,7);
    // On force toujours .mp4 / video/mp4 à l'upload — un .mov iPhone servi en
    // "video/quicktime" est refusé par Chrome/Firefox/Android dans une balise <video>,
    // alors que le même flux H.264 déclaré en video/mp4 est lu presque partout.
    var videoPath  = 'dm_videos/' + coupleId + '/' + uuid + '.mp4';
    var posterPath = 'dm_videos/' + coupleId + '/' + uuid + '_poster.jpg';
    var videoStorageUrl  = SB_URL + '/storage/v1/object/images/' + videoPath;
    var posterStorageUrl = SB_URL + '/storage/v1/object/images/' + posterPath;

    // Miniature "en cours d'envoi" immédiate (poster local, pas la vidéo)
    var tmpId = 'tmp_video_' + Date.now();
    var localPosterUrl = posterBlob ? URL.createObjectURL(posterBlob) : '';
    var tmpMsg = {
      id: tmpId, sender_role: identity, message_type: 'video',
      poster_url: localPosterUrl, video_url: null, video_duration: Math.round(duration),
      text: '', seen: false, is_ephemeral: !!isEphemeral, seen_at: null,
      created_at: new Date().toISOString()
    };
    cache.push(tmpMsg);
    appendBubble(tmpMsg, cache.length - 1, cache);
    scrollBottom(true);

    var videoContentType = 'video/mp4';

    fetch(videoStorageUrl, {
      method: 'POST',
      headers: Object.assign(sb2Headers(), { 'Content-Type': videoContentType, 'x-upsert': 'true' }),
      body: fileBlob
    })
    .then(function(r){
      if(!r.ok) throw new Error('Upload vidéo échoué ' + r.status);
      return fetch(posterStorageUrl, {
        method: 'POST',
        headers: Object.assign(sb2Headers(), { 'Content-Type': 'image/jpeg', 'x-upsert': 'true' }),
        body: posterBlob || new Blob([], {type:'image/jpeg'})
      });
    })
    .then(function(r){
      if(!r.ok) throw new Error('Upload miniature échoué ' + r.status);
      var publicVideoUrl  = SB_URL + '/storage/v1/object/public/images/' + videoPath;
      var publicPosterUrl = SB_URL + '/storage/v1/object/public/images/' + posterPath;
      return fetch(SB_URL + '/rest/v1/' + TABLE, {
        method: 'POST',
        headers: sb2Headers({'Prefer':'return=representation'}),
        body: JSON.stringify({
          couple_id: coupleId, sender_role: identity, sender_id: yamGetUser ? yamGetUser().id : null,
          text: '', message_type: 'video', video_url: publicVideoUrl, poster_url: publicPosterUrl,
          video_duration: Math.round(duration), is_ephemeral: !!isEphemeral
        })
      });
    })
    .then(function(r){ return r.json(); })
    .then(function(rows){
      var real = Array.isArray(rows) ? rows[0] : null;
      if(localPosterUrl) URL.revokeObjectURL(localPosterUrl);
      if(real && real.id){
        for(var i=0; i<cache.length; i++){
          if(cache[i].id === tmpId){ cache[i] = real; break; }
        }
        Object.assign(tmpMsg, real);
        var node = document.querySelector('[data-id="'+tmpId+'"]');
        if(node){
          node.dataset.id = real.id;
          var img = node.querySelector('.dm-video-inner img');
          if(img) img.src = real.poster_url;
          var inner = node.querySelector('.dm-video-inner');
          if(inner) inner.classList.remove('sending');
        }
      }
      if(typeof window.yamPushNotify==='function'){
        window.yamPartnerOnlineCheck().then(function(online){
          if(!online){
            var _me3 = yamGetUser && yamGetUser();
            var pName = (_me3 && _me3.pseudo) || (v2GetPartnerPseudo && v2GetPartnerPseudo()) || 'Partenaire';
            window.yamPushNotify({ title: pName + ' 🎥', body: 'T\'a envoyé une vidéo', tag: 'yam-message', data: { tab: 'messages' } });
          }
        });
      }
    })
    .catch(function(err){
      console.error('[DM VIDEO]', err);
      if(localPosterUrl) URL.revokeObjectURL(localPosterUrl);
      cache = cache.filter(function(m){ return m.id !== tmpId; });
      var node = document.querySelector('[data-id="'+tmpId+'"]');
      if(node) node.remove();
      if(typeof showToast === 'function') showToast('Erreur envoi vidéo', 'error');
    });
  }

  // Ouvrir une photo en plein écran
  window._dmOpenPhotoViewer = function(url){
    var v = document.getElementById('dmPhotoViewer');
    var img = document.getElementById('dmPhotoViewerImg');
    if(!v || !img) return;
    img.src = url;
    v.style.display = 'flex';
    document.getElementById('dmPhotoViewerClose').onclick = function(){ v.style.display = 'none'; img.src = ''; };
    document.getElementById('dmPhotoViewerBg').onclick    = function(){ v.style.display = 'none'; img.src = ''; };
  };

  // Ouvrir une vidéo en plein écran — la vidéo n'est chargée qu'à cet instant précis (lazy load)
  window._dmOpenVideoViewer = function(url){
    var v   = document.getElementById('dmVideoViewer');
    var vid = document.getElementById('dmVideoViewerVid');
    if(!v || !vid) return;
    vid.onerror = function(){
      if(typeof showToast === 'function') showToast('Vidéo illisible sur cet appareil (format non supporté)', 'error', 3000);
    };
    vid.src = url;
    v.style.display = 'flex';
    var closeVid = function(){
      v.style.display = 'none';
      vid.pause();
      vid.removeAttribute('src');
      vid.load(); // libère le buffer réseau/mémoire — la vidéo devra être rechargée si rouverte
    };
    document.getElementById('dmVideoViewerClose').onclick = closeVid;
    document.getElementById('dmVideoViewerBg').onclick    = closeVid;
  };

  // Formate une durée en secondes → "m:ss"
  function _dmFmtDur(sec){
    sec = Math.round(sec || 0);
    return Math.floor(sec/60) + ':' + ('0'+Math.floor(sec%60)).slice(-2);
  }

  /* ══ FLASH NOUVEAU MESSAGE ══ */
  function flashNewMsg(){
    var el = $('dmMessages');
    if(!el) return;
    el.classList.remove('dm-flash');
    void el.offsetWidth;
    el.classList.add('dm-flash');
    setTimeout(function(){ el.classList.remove('dm-flash'); }, 700);
  }

  /* ══ TYPING INDICATOR ══ */
  var TYPING_TABLE = 'dm_typing';
  var typingEl     = null;
  var typingTimer  = null;
  var myTypingTs   = 0;

  function showTyping(who){
    if(typingEl) return;
    var el = $('dmMessages');
    if(!el) return;
    typingEl = document.createElement('div');
    typingEl.className = 'dm-typing-wrap';
    typingEl.id = 'dmTypingWrap';
    var _avSrc = (window.yamAvatarSrc) ? window.yamAvatarSrc(who) : ('assets/images/profil_' + who + '.png');
    typingEl.innerHTML =
      '<div class="dm-typing-avatar"><img src="' + _avSrc + '" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;"></div>' +
      '<div class="dm-typing-bubble">' +
        '<div class="dm-typing-dot"></div>' +
        '<div class="dm-typing-dot"></div>' +
        '<div class="dm-typing-dot"></div>' +
      '</div>';
    el.appendChild(typingEl);
    scrollBottom();
  }

  function hideTyping(){
    if(typingEl){ typingEl.remove(); typingEl = null; }
  }

  // ✅ CORRECTION BUG #1b — Typing Indicator avec couple_id
  function sendTypingPing(){
    var now = Date.now();
    if(now - myTypingTs < 2000) return; // debounce 2s
    myTypingTs = now;
    
    // Récupérer couple_id
    var s = yamGetUser ? yamGetUser() : null;
    var coupleId = s && s.couple_id ? s.couple_id : null;
    if(!coupleId) return;
    
    fetch(SB_URL + '/rest/v1/' + TYPING_TABLE + '?couple_id=eq.' + coupleId + '&sender_role=eq.' + identity, {
      method: 'GET', headers: sb2Headers()
    }).then(function(r){ return r.json(); }).then(function(rows){
      var body = { couple_id: coupleId, sender_role: identity, user_id: yamGetUser ? yamGetUser().id : null, updated_at: new Date().toISOString() };
      if(Array.isArray(rows) && rows.length){
        fetch(SB_URL + '/rest/v1/' + TYPING_TABLE + '?couple_id=eq.' + coupleId + '&sender_role=eq.' + identity, {
          method: 'PATCH', headers: sb2Headers(), body: JSON.stringify(body)
        }).catch(function(){});
      } else {
        fetch(SB_URL + '/rest/v1/' + TYPING_TABLE, {
          method: 'POST', headers: sb2Headers({'Prefer':'return=minimal'}), body: JSON.stringify(body)
        }).catch(function(){});
      }
    }).catch(function(){});
  }

  // Signaler qu'on a arrêté de taper (DELETE la ligne)
  function _sendTypingStop() {
    myTypingTs = 0; // reset debounce pour le prochain ping
    var s = yamGetUser ? yamGetUser() : null;
    var coupleId = s && s.couple_id ? s.couple_id : null;
    if (!coupleId) return;
    fetch(SB_URL + '/rest/v1/' + TYPING_TABLE + '?couple_id=eq.' + coupleId + '&sender_role=eq.' + identity, {
      method: 'DELETE', headers: sb2Headers()
    }).catch(function(){});
  }

  // ✅ CORRECTION BUG #1c — Poll Typing avec couple_id
  function pollTyping(){
    var s = yamGetUser ? yamGetUser() : null;
    var coupleId = s && s.couple_id ? s.couple_id : null;
    if(!coupleId) return;
    
    var other = identity === 'girl' ? 'boy' : 'girl';
    fetch(SB_URL + '/rest/v1/' + TYPING_TABLE + '?couple_id=eq.' + coupleId + '&sender_role=eq.' + other, {
      headers: sb2Headers()
    }).then(function(r){ return r.json(); }).then(function(rows){
      if(!Array.isArray(rows) || !rows.length){ hideTyping(); return; }
      var ts = new Date(rows[0].updated_at).getTime();
      var age = Date.now() - ts;
      if(age < 4000){ showTyping(other); } else { hideTyping(); }
    }).catch(function(){ hideTyping(); });
  }

  /* ══ REPLY ══ */
  var _replyMsg = null;

  window.dmCancelReply = function(){
    if(_editState){
      _endEditUI();
      var _ei = $('dmInput');
      if(_ei){ _ei.value = ''; _dmAutoGrow(_ei); updateSendBtn(); }
    }
    _replyMsg = null;
    var bar = $('dmReplyBar');
    if(bar) bar.classList.remove('show');
    var inp = $('dmInput');
    if(inp) inp.focus();
  };

  // Ce qu'on cite, commun au texte et au vocal : le bandeau se ferme
  function _apercuCite(m){
    return m.message_type === 'audio' ? 'Vocal' : m.message_type === 'photo' ? 'Photo' : m.message_type === 'video' ? 'Vidéo' : (m.text || '');
  }
  function _prendreReponse(){
    var m = _replyMsg; if(!m) return {};
    _replyMsg = null;
    var bar = $('dmReplyBar'); if(bar) bar.classList.remove('show');
    return { reply_to_id: /^tmp/.test(m.id) ? null : m.id, reply_to_text: _apercuCite(m) || null, reply_to_sender: m.sender_role || m.sender || null };
  }

  function startReply(msg){
    if(_editState){ _endEditUI(); var _ri = $('dmInput'); if(_ri){ _ri.value = ''; _dmAutoGrow(_ri); updateSendBtn(); } }
    _replyMsg = msg;
    var bar  = $('dmReplyBar');
    var txt  = $('dmReplyBarText');
    if(!bar || !txt) return;
    var who  = (typeof v2GetDisplayName==="function"?v2GetDisplayName(msg.sender_role):(msg.sender_role==="girl"?"Elle":"Lui"));
    var preview = _apercuCite(msg);
    if(preview.length > 40) preview = preview.slice(0,40) + '…';
    txt.textContent = who + ' : ' + preview;
    bar.classList.add('show');
    var inp = $('dmInput');
    if(inp) inp.focus();
  }

  /* ══ ÉDITION MESSAGE ══ */
  // Style Instagram : le texte passe dans la zone de saisie, bandeau « Modifier le message » au-dessus.
  var _editState = null;

  function _endEditUI(){
    _editState = null;
    var bar = $('dmReplyBar');
    if(bar){ bar.classList.remove('show'); bar.classList.remove('editing'); }
    var ic = bar ? bar.querySelector('.reply-bar-icon') : null;
    if(ic) ic.textContent = '↩️';
  }

  function startEdit(msg, wrap){
    var inp = $('dmInput'), bar = $('dmReplyBar'), txt = $('dmReplyBarText');
    if(!inp || !bar || !txt) return;
    _replyMsg = null;
    _editState = { msg: msg, wrap: wrap };
    var ic = bar.querySelector('.reply-bar-icon');
    if(ic) ic.textContent = '';
    txt.textContent = 'Modification du message';
    bar.classList.add('editing');
    bar.classList.add('show');
    inp.value = msg.text || '';
    _dmAutoGrow(inp);
    updateSendBtn();
    inp.focus();
    try { var n = inp.value.length; inp.setSelectionRange(n, n); } catch(e){}
  }

  /* « Modifié » : un appui montre les anciens textes (colonne versions, écrite par la base : backend-prive/messages-versions-1.sql) */
  function _labelModifie(msg){
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'dm-edited-label';
    b.textContent = 'Modifié';
    ['touchstart','touchend','mousedown'].forEach(function(t){ b.addEventListener(t, function(e){ e.stopPropagation(); }, { passive: true }); });
    b.addEventListener('click', function(e){ e.stopPropagation(); _voirVersions(msg); });
    return b;
  }

  function _voirVersions(msg){
    if(document.getElementById('dmVersions') || String(msg.id).indexOf('tmp_') === 0) return;
    var u = yamGetUser ? yamGetUser() : null;
    fetch(SB_URL + '/rest/v1/' + TABLE + '?id=eq.' + msg.id + '&couple_id=eq.' + (u ? u.couple_id : '') + '&select=text,versions', { headers: sb2Headers() })
    .then(function(r){ if(!r.ok) throw 0; return r.json(); })
    .then(function(l){
      var v = l[0] && Array.isArray(l[0].versions) ? l[0].versions : [];
      if(!v.length){ if(typeof showToast === 'function') showToast('Ancien texte non gardé', 'info', 2000); return; }
      if(document.getElementById('dmVersions')) return;
      var fond = document.createElement('div');
      fond.id = 'dmVersions';
      var boite = document.createElement('div');
      boite.className = 'dm-ver';
      boite.setAttribute('role', 'dialog');
      boite.setAttribute('aria-label', 'Modifications');
      // versions : { t: ancien texte, le: heure à laquelle il a été remplacé } ; affiché du plus récent au plus ancien
      var h = '<h3>Modifications</h3><div class="dm-ver-l"><p><small>Maintenant</small>' + escHtml(l[0].text || '') + '</p>';
      for(var i = v.length - 1; i >= 0; i--){
        var d = new Date(i ? v[i-1].le : msg.created_at);
        h += '<p class="av"><small>' + escHtml(d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + ', ' + _dmHM(d.toISOString())) + '</small>' + escHtml(v[i].t || '') + '</p>';
      }
      boite.innerHTML = h + '</div><button type="button" class="dm-ver-f">Fermer</button>';
      fond.appendChild(boite);
      fond.addEventListener('click', function(e){ if(e.target === fond || e.target.closest('.dm-ver-f')) fond.remove(); });
      document.body.appendChild(fond);
    })
    .catch(function(){ if(typeof showToast === 'function') showToast('Historique indisponible', 'info', 2000); });
  }

  function confirmEdit(newText){
    var st = _editState;
    _endEditUI();
    var msg = st.msg, wrap = st.wrap;
    var oldText = msg.text || '';
    if(!newText || newText === oldText) return;
    var txt = wrap.querySelector('.dm-bubble-text');
    if(txt){
      txt.textContent = newText;
      var edited = wrap.querySelector('.dm-edited-label');
      if(!edited){
        edited = _labelModifie(msg);
        txt.after(edited);
      }
    }
    msg.text = newText;
    msg.edited = true;
    if(String(msg.id).indexOf('tmp_') === 0) return;
    var _editSession = yamGetUser ? yamGetUser() : null;
    var _editCoupleId = _editSession ? _editSession.couple_id : null;
    var _editFilter = 'id=eq.' + msg.id + (_editCoupleId ? '&couple_id=eq.' + _editCoupleId : '');
    fetch(SB_URL + '/rest/v1/' + TABLE + '?' + _editFilter, {
      method: 'PATCH',
      headers: sb2Headers({'Prefer':'return=minimal'}),
      body: JSON.stringify({ text: newText, edited: true })
    }).then(function(r){
      if(!r.ok) r.text().then(function(t){ console.error('[DM] edit err:', r.status, t); });
    }).catch(function(err){ console.error('[DM] edit err:', err); });
  }

  /* ══ LABEL "VU" INSTAGRAM ══ */
  function updateSeenLabel(){
    var el = $('dmMessages');
    if(!el) return;

    // Supprimer l'ancien label
    var old = el.querySelector('.dm-seen-label');
    if(old) old.remove();

    // Dernier message envoyé par moi qui est vu
    var lastSeen = null;
    for(var i = cache.length - 1; i >= 0; i--){
      if(cache[i].sender_role === identity && cache[i].seen && !cache[i].deleted){
        lastSeen = cache[i]; break;
      }
    }
    if(!lastSeen) return;

    var wrap = el.querySelector('[data-id="' + lastSeen.id + '"]');
    if(!wrap) return;

    var other = identity === 'girl' ? 'boy' : 'girl';
    var _seenSrc = (window.yamAvatarSrc) ? window.yamAvatarSrc(other) : ('assets/images/profil_' + other + '.png');
    var lbl   = document.createElement('div');
    lbl.className = 'dm-seen-label';
    lbl.innerHTML = '<span class="dm-seen-avatar" style="overflow:hidden;"><img src="' + _seenSrc + '" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;"></span>Vu';
    wrap.insertAdjacentElement('afterend', lbl);
  }

  // ✅ CORRECTION BUG #1a — Fetch Messages avec couple_id
  var _msgPageSize   = 50;   // messages chargés par tranche
  var _msgOlderDone  = false; // true si on a atteint le début de la conv
  var _msgLoadingOld = false; // verrou anti-doublon

  // Charge les messages plus anciens (bouton "Voir plus")
  // depuis (facultatif) : charge d'un coup jusqu'à cette date, puis appelle fini()
  function loadOlderMsgs(depuis, fini){
    if(_msgLoadingOld || _msgOlderDone) return;
    var _max = depuis ? 1000 : _msgPageSize;   // 1000 = plafond du serveur
    var s = yamGetUser ? yamGetUser() : null;
    var coupleId = s && s.couple_id ? s.couple_id : null;
    if(!coupleId) return;
    _msgLoadingOld = true;

    // Ancre : created_at du plus vieux message en cache
    var oldest = cache[0];
    var anchor = oldest ? ('&created_at=lt.' + encodeURIComponent(oldest.created_at)) : '';
    var _SEL = 'id,couple_id,sender_role,sender_id,text,message_type,seen,seen_at,is_ephemeral,created_at,reply_to_id,reply_to_text,reply_to_sender,deleted,reactions,audio_duration,audio_mime,photo_url,video_url,poster_url,video_duration,edited';
    if(depuis) anchor += '&created_at=gte.' + encodeURIComponent(depuis);
    fetch(SB_URL + '/rest/v1/' + TABLE + '?couple_id=eq.' + coupleId + anchor
        + '&order=created_at.desc&limit=' + _max + '&select=' + _SEL, {
      headers: sb2Headers()
    })
    .then(function(r){ return r.json(); })
    .then(function(rows){
      _msgLoadingOld = false;
      if(!Array.isArray(rows)) return;
      if(!rows.length){ if(!depuis){ _msgOlderDone = true; _hideLoadMoreBtn(); } return; }
      // rows est en desc, on remet en asc
      rows.reverse();
      // Prépend dans cache + DOM
      var el = document.getElementById('dmMessages');
      var prevScroll = el ? el.scrollHeight : 0;
      cache = rows.concat(cache);
      // Re-rendre tout (simple et fiable)
      renderAll();
      // Restaurer position scroll pour ne pas sauter
      if(el) el.scrollTop = el.scrollHeight - prevScroll;
      if(!depuis && rows.length < _msgPageSize) _msgOlderDone = true;
      else _showLoadMoreBtn();   // renderAll a vidé la liste, bouton compris
      if(typeof fini === 'function') fini();
    })
    .catch(function(){ _msgLoadingOld = false; });
  }

  // Appui sur la citation d'une réponse : va au message d'origine et le fait ressortir
  function _montrerMsg(id, doux){
    var el = $('dmMessages'), w = el && el.querySelector('[data-id="' + id + '"]');
    if(!w) return false;
    var b = w.querySelector('.dm-bubble, .dm-photo-inner, .dm-video-inner') || w;
    var y = el.scrollTop + b.getBoundingClientRect().top - el.getBoundingClientRect().top - Math.max(20, (el.clientHeight - b.offsetHeight) / 2);
    el.scrollTo({ top: Math.max(0, y), behavior: doux ? 'smooth' : 'auto' });
    b.classList.remove('dm-cible'); void b.offsetWidth; b.classList.add('dm-cible');
    setTimeout(function(){ b.classList.remove('dm-cible'); }, 1900);
    return true;
  }
  function _allerAuMsg(id){
    if(_montrerMsg(id, true)) return;
    var perdu = function(){ if(typeof showToast === 'function') showToast('Message introuvable', 'info'); };
    var s = yamGetUser ? yamGetUser() : null;
    if(!s || !s.couple_id || cache.some(function(m){ return m.id === id; })){ perdu(); return; }
    fetch(SB_URL + '/rest/v1/' + TABLE + '?couple_id=eq.' + s.couple_id + '&id=eq.' + encodeURIComponent(id) + '&select=created_at', { headers: sb2Headers() })
    .then(function(r){ return r.json(); })
    .then(function(rows){
      if(!Array.isArray(rows) || !rows[0]){ perdu(); return; }
      loadOlderMsgs(rows[0].created_at, function(){ setTimeout(function(){ if(!_montrerMsg(id)) perdu(); }, 120); });
    })
    .catch(perdu);
  }

  function _hideLoadMoreBtn(){
    var btn = document.getElementById('dmLoadMoreBtn');
    if(btn) btn.style.display = 'none';
  }

  function _showLoadMoreBtn(){
    var el = document.getElementById('dmMessages');
    if(!el) return;
    var btn = document.getElementById('dmLoadMoreBtn');
    if(!btn){
      btn = document.createElement('div');
      btn.id = 'dmLoadMoreBtn';
      btn.textContent = 'Voir les messages précédents';
      btn.addEventListener('click', function(){ loadOlderMsgs(); });
      el.insertBefore(btn, el.firstChild);
    }
    btn.style.display = 'block';
  }

  function fetchMsgs(){
    // Récupérer le couple_id depuis la session
    var s = yamGetUser ? yamGetUser() : null;
    var coupleId = s && s.couple_id ? s.couple_id : null;
    if(!coupleId){
      console.warn('[DM] fetchMsgs: couple_id manquant');
      return;
    }

    // Premier chargement : les 50 derniers en ASC
    // ⚡ EGRESS FIX : audio_data (base64) exclu du poll — chargé uniquement au tap
    var _SELECT_FIELDS = 'id,couple_id,sender_role,sender_id,text,message_type,seen,seen_at,is_ephemeral,created_at,reply_to_id,reply_to_text,reply_to_sender,deleted,reactions,audio_duration,audio_mime,photo_url,video_url,poster_url,video_duration,edited';
    var url = SB_URL + '/rest/v1/' + TABLE + '?couple_id=eq.' + coupleId
            + '&order=created_at.desc&limit=' + _msgPageSize + '&select=' + _SELECT_FIELDS;

    fetch(url, {
      headers: sb2Headers()
    })
    .then(function(r){
      if(!r.ok) return r.text().then(function(t){ throw new Error(r.status + ' ' + t); });
      return r.json();
    })
    .then(function(rows){
      if(!Array.isArray(rows)){ console.error('[DM] fetchMsgs: réponse inattendue', rows); return; }
      // rows est desc → remettre en asc
      rows.reverse();

      // Premier chargement
      if(!cache.length){
        cache = rows;
        renderAll();
        // Afficher le bouton "voir plus" si la page est pleine
        if(rows.length >= _msgPageSize) _showLoadMoreBtn();
        return;
      }

      // Messages nouveaux
      var knownIds = {};
      cache.forEach(function(m){ knownIds[m.id] = true; });
      var added = false;
      rows.forEach(function(msg){
        if(!knownIds[msg.id] && String(msg.id).indexOf('tmp_') !== 0){
          cache.push(msg);
          appendBubble(msg, cache.length - 1, cache);
          added = true;
          // Notification visuelle + vibration si message de l'autre
          if(msg.sender_role !== identity){
            if(navigator.vibrate) navigator.vibrate([40, 30, 40]);
            flashNewMsg();
          }
        }
      });
      if(added) scrollBottom();

      // Mettre à jour les ticks "vu", réactions et suppressions
      var seenChanged = false;
      rows.forEach(function(msg){
        if(msg.sender_role === identity && msg.seen){
          var cached = cache.find(function(m){ return m.id === msg.id; });
          if(cached && !cached.seen){ cached.seen = true; seenChanged = true; }
        }
        // Sync réactions depuis serveur (reaction_girl + reaction_boy)
        var cached = cache.find(function(m){ return m.id === msg.id; });
        if(cached && JSON.stringify(cached.reactions) !== JSON.stringify(msg.reactions)){
          cached.reactions = msg.reactions || {};
          var wrap = document.querySelector('[data-id="'+msg.id+'"]');
          if(wrap) renderReactions(cached, wrap);
        }
        // Sync texte modifié par l'autre : mise à jour du texte et de « (modifié) »
        if(cached && cached.sender_role !== identity && !cached.deleted && !msg.deleted && (!cached.message_type || cached.message_type === 'text') &&
           typeof msg.text === 'string' && msg.text !== cached.text){
          cached.text = msg.text;
          cached.edited = true;
          var wrapEd = document.querySelector('[data-id="'+msg.id+'"]');
          var txtEd = wrapEd ? wrapEd.querySelector('.dm-bubble-text') : null;
          if(txtEd && !wrapEd.querySelector('.dm-edit-input')){
            txtEd.textContent = msg.text;
            if(!wrapEd.querySelector('.dm-edited-label')){
              txtEd.after(_labelModifie(cached));
            }
          }
        }
        // Sync seen_at (photo éphémère vue depuis l'autre appareil) — permet à CHAQUE
        // client de déclencher la suppression après 10 min, peu importe qui a vu la photo
        if(cached && cached.is_ephemeral && !cached.seen_at && msg.seen_at){
          cached.seen_at = msg.seen_at;
          var wrapEph = document.querySelector('[data-id="'+msg.id+'"]');
          if(wrapEph) _dmShowEphemeralBadge(wrapEph);
        }
        // ✅ Fix — Sync deleted depuis serveur (photo/vocal/texte — même logique que deleteMsg)
        if(cached && !cached.deleted && msg.deleted){
          cached.deleted = true;
          cached.text = 'Message supprimé';
          _dmMarkReplyDeleted(msg.id);
          var wrap = document.querySelector('[data-id="'+msg.id+'"]');
          if(wrap){
            if(cached.message_type === 'photo' || cached.message_type === 'video'){
              // Photo/vidéo : pas de .dm-bubble — remplacer par bulle texte standard
              _dmConvertPhotoToDeletedBubble(cached);
            } else {
              // Texte ou vocal
              var bbl = wrap.querySelector('.dm-bubble');
              var txt = wrap.querySelector('.dm-bubble-text');
              if(bbl) bbl.classList.add('deleted');
              // Vocal : pas de .dm-bubble-text — vider audioBubble et insérer le texte
              var audioBubble = wrap.querySelector('.dm-audio-bubble');
              if(audioBubble){ audioBubble.remove(); txt = null; }
              if(!txt){
                txt = document.createElement('span');
                txt.className = 'dm-bubble-text';
                if(bbl) bbl.insertBefore(txt, bbl.firstChild);
              }
              txt.textContent = 'Message supprimé';
              var reactRow = wrap.querySelector('.dm-react-row');
              if(reactRow) reactRow.remove();
              wrap.classList.remove('has-reaction');
              var _b1 = wrap.querySelector('.dm-bubble'); if(_b1) _b1.style.webkitMaskImage = _b1.style.maskImage = '';
            }
          }
        }
        // Marquer comme lu si le chat est visible
        var chatScreen = document.getElementById('dmChatScreen');
        var _hpOpen = document.getElementById('hiddenPage');
        if(chatScreen && chatScreen.style.display !== 'none' &&
           _hpOpen && _hpOpen.classList.contains('active') && // messagerie réellement ouverte (après Retour, dmChatScreen reste affiché)
           msg.sender_role !== identity && !msg.seen){
          markSeen(msg.id);
        }
      });
      if(seenChanged) updateSeenLabel();
      _dmCheckEphemeralExpiry();
    })
    .catch(function(err){ console.error('[DM] fetchMsgs erreur:', err); });
  }

  /* ══ RENDU COMPLET ══ */
  function renderAll(){
    var el = $('dmMessages');
    if(!el) return;
    // Lecture/édition plus haut : garder la position au re-rendu (sauf 1er rendu ou déjà en bas)
    var _hadBubbles = !!el.querySelector('.dm-msg-wrap');
    var _keepTop = el.scrollTop;
    var _wasNear = (el.scrollHeight - el.scrollTop - el.clientHeight) < 250;
    el.innerHTML = '';

    if(!cache.length){
      el.innerHTML =
        '<div class="dm-empty">' +
          '<div class="dm-empty-icon">\ud83d\udcac</div>' +
          '<div class="dm-empty-text">Envoyez le premier message \u2728<br><small style="opacity:.6">Soyez vous-m\u00eames \u2665</small></div>' +
        '</div>';
      return;
    }

    var lastDay = '';
    var todayStr = new Date().toLocaleDateString('fr-FR', {weekday:'long', day:'numeric', month:'long'});
    todayStr = todayStr.charAt(0).toUpperCase() + todayStr.slice(1);
    var yesterdayDate = new Date(); yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    var yesterdayStr = yesterdayDate.toLocaleDateString('fr-FR', {weekday:'long', day:'numeric', month:'long'});
    yesterdayStr = yesterdayStr.charAt(0).toUpperCase() + yesterdayStr.slice(1);

    cache.forEach(function(msg, i){
      var d   = new Date(msg.created_at);
      var day = d.toLocaleDateString('fr-FR', {weekday:'long', day:'numeric', month:'long'});
      day = day.charAt(0).toUpperCase() + day.slice(1);
      var dayLabel = day === todayStr ? 'Aujourd\'hui' : (day === yesterdayStr ? 'Hier' : day);
      if(dayLabel !== lastDay){
        lastDay = dayLabel;
        var lbl = document.createElement('div');
        lbl.className   = 'dm-day-label';
        lbl.textContent = dayLabel;
        el.appendChild(lbl);
      }
      appendBubble(msg, i, cache);
    });
    if(!_hadBubbles || _wasNear) scrollBottom(true); else el.scrollTop = _keepTop;
    // Marquer comme lu si le chat est visible (dmChatScreen affiché)
    // On ne vérifie plus hiddenPage.classList.contains('active') car ce flag
    // peut ne pas encore être posé au moment où renderAll() s'exécute (timing race).
    var chatScreen = document.getElementById('dmChatScreen');
    var _hpOpen2 = document.getElementById('hiddenPage');
    if(chatScreen && chatScreen.style.display !== 'none' && _hpOpen2 && _hpOpen2.classList.contains('active')){
      var toMark = cache.filter(function(m){ return m.sender_role !== identity && !m.seen; });
      toMark.forEach(function(m){ markSeen(m.id); });
      // Si des messages ont été marqués lus, re-poller le badge immédiatement
      if(toMark.length > 0 && typeof window._dmPollUnread === 'function'){
        setTimeout(window._dmPollUnread, 800);
      }
      // Reset du badge icône PWA (iOS home screen)
      if(toMark.length > 0 && navigator.serviceWorker && navigator.serviceWorker.controller){
        if(window.yamClearAppBadge) window.yamClearAppBadge();
      }
    }
    updateSeenLabel();
    _dmCheckEphemeralExpiry();
  }

  /* ══ MENU CONTEXTUEL ══ */
  var REACTIONS = ['❤️','😂','😮','😢','😡','👍'];
  var ctxOverlay = null;
  var ctxMenu    = null;

  function closeCtxMenu(){
    if(ctxOverlay) { ctxOverlay.remove(); ctxOverlay = null; }
    if(ctxMenu)    { ctxMenu.remove();    ctxMenu    = null; }
  }

  function openCtxMenu(e, msg, wrap, bbl){
    closeCtxMenu();
    var mine = (msg.sender_role === identity);

    // ── Overlay fond flou style Instagram ──
    ctxOverlay = document.createElement('div');
    ctxOverlay.className = 'dm-ctx-overlay dm-ctx-overlay-blur';
    // Fermer uniquement si on touche le fond (pas un bouton enfant)
    ctxOverlay.addEventListener('click', function(e){
      if(e.target === ctxOverlay) closeCtxMenu();
    });
    document.body.appendChild(ctxOverlay);

    // ── Clone du message isolé au centre ──
    var isPhoto = (msg.message_type === 'photo');
    var isVideo = (msg.message_type === 'video');
    var msgClone = document.createElement('div');
    msgClone.className = 'dm-ctx-msg-preview';
    if(isPhoto && msg.photo_url){
      var cloneImg = document.createElement('img');
      cloneImg.src = msg.photo_url;
      cloneImg.className = 'dm-ctx-preview-photo';
      msgClone.appendChild(cloneImg);
    } else if(isVideo && msg.poster_url){
      // On clone le poster (léger), pas la vidéo — pas de chargement inutile ici
      var cloneVidImg = document.createElement('img');
      cloneVidImg.src = msg.poster_url;
      cloneVidImg.className = 'dm-ctx-preview-photo';
      msgClone.appendChild(cloneVidImg);
    } else {
      var cloneBbl = document.createElement('div');
      cloneBbl.className = 'dm-bubble dm-ctx-preview-bubble' + (mine ? ' mine-preview' : '');
      if(msg.reply_to_text){
        var rp = document.createElement('div');
        rp.className = 'dm-reply-preview';
        rp.textContent = msg.reply_to_text.length > 40 ? msg.reply_to_text.slice(0,40)+'…' : msg.reply_to_text;
        cloneBbl.appendChild(rp);
      }
      var cloneTxt = document.createElement('div');
      cloneTxt.className = 'dm-bubble-text';
      cloneTxt.textContent = msg.text || '';
      cloneBbl.appendChild(cloneTxt);
      msgClone.appendChild(cloneBbl);
    }
    ctxOverlay.appendChild(msgClone);

    // ── Barre réactions style Instagram ──
    var reactBar = document.createElement('div');
    reactBar.className = 'dm-ctx-react-bar';

    // Hint
    var hint = document.createElement('div');
    hint.className = 'dm-ctx-react-hint';
    hint.textContent = 'Appuyez longuement pour une super réaction';
    reactBar.appendChild(hint);

    // Emojis row
    var emRow = document.createElement('div');
    emRow.className = 'dm-ctx-react-row';
    REACTIONS.forEach(function(em){
      var btn = document.createElement('span');
      var _myReact = ((msg.reactions || {})[identity] || null);
      btn.className = 'dm-ctx-react-btn' + (_myReact === em ? ' active' : '');
      btn.textContent = em;
      var lp;
      btn.addEventListener('touchstart', function(e2){
        e2.stopPropagation();
        lp = setTimeout(function(){ btn.classList.add('super'); }, 400);
      }, {passive:true});
      btn.addEventListener('touchend', function(e2){
        clearTimeout(lp);
        e2.stopPropagation();
      }, {passive:true});
      btn.addEventListener('click', function(e2){
        e2.stopPropagation();
        // _col replaced by jsonb reactions patch
        var newReact = ((msg.reactions||{})[identity] === em) ? null : em;
        setReaction(msg, wrap, newReact); closeCtxMenu();
      });
      emRow.appendChild(btn);
    });

    // Bouton +
    var plusBtn = document.createElement('span');
    plusBtn.className = 'dm-ctx-react-btn dm-ctx-react-plus';
    plusBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>';
    plusBtn.addEventListener('touchstart', function(e2){ e2.stopPropagation(); }, {passive:true});
    plusBtn.addEventListener('touchend', function(e2){ e2.stopPropagation(); }, {passive:true});
    plusBtn.addEventListener('click', function(e2){
      e2.stopPropagation();
      openEmojiPickerModal(msg, wrap); closeCtxMenu();
    });
    emRow.appendChild(plusBtn);
    reactBar.appendChild(emRow);
    ctxOverlay.appendChild(reactBar);

    // ── Menu actions ──
    ctxMenu = document.createElement('div');
    ctxMenu.className = 'dm-ctx-menu dm-ctx-menu-insta';

    var replyItem = document.createElement('div');
    replyItem.className = 'dm-ctx-item';
    replyItem.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg> Répondre';
    replyItem.addEventListener('touchstart', function(e){ e.stopPropagation(); }, {passive:true});
    replyItem.addEventListener('touchend', function(e){ e.stopPropagation(); }, {passive:true});
    replyItem.addEventListener('click', function(e){ e.stopPropagation(); startReply(msg); closeCtxMenu(); });
    ctxMenu.appendChild(replyItem);

    // Enregistrer (photos et vidéos uniquement)
    if((isPhoto && msg.photo_url) || (isVideo && msg.video_url)){
      var dlItem = document.createElement('div');
      dlItem.className = 'dm-ctx-item';
      dlItem.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Enregistrer';
      dlItem.addEventListener('touchstart', function(e){ e.stopPropagation(); }, {passive:true});
      dlItem.addEventListener('touchend', function(e){ e.stopPropagation(); }, {passive:true});
      dlItem.addEventListener('click', function(e){
        e.stopPropagation();
        closeCtxMenu();
        var srcUrl = isVideo ? msg.video_url : msg.photo_url;
        var ext    = isVideo ? 'mp4' : 'jpg';
        var prefix = isVideo ? 'video-yam-' : 'photo-yam-';
        fetch(srcUrl).then(function(r){ return r.blob(); }).then(function(blob){
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = prefix + Date.now() + '.' + ext;
          document.body.appendChild(a); a.click();
          setTimeout(function(){ document.body.removeChild(a); URL.revokeObjectURL(a.href); }, 1000);
        }).catch(function(){ if(/^https:\/\//i.test(srcUrl)) window.open(srcUrl, '_blank', 'noopener,noreferrer'); });
      });
      ctxMenu.appendChild(dlItem);
    }

    if(mine && !msg.deleted && !isPhoto && !isVideo && msg.message_type !== 'audio'){
      var editItem = document.createElement('div');
      editItem.className = 'dm-ctx-item';
      editItem.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> Modifier';
      editItem.addEventListener('touchstart', function(e){ e.stopPropagation(); }, {passive:true});
      editItem.addEventListener('touchend', function(e){ e.stopPropagation(); }, {passive:true});
      editItem.addEventListener('click', function(e){ e.stopPropagation(); startEdit(msg, wrap); closeCtxMenu(); });
      ctxMenu.appendChild(editItem);
    }

    if(!isPhoto && !isVideo){
      var copyItem = document.createElement('div');
      copyItem.className = 'dm-ctx-item';
      copyItem.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copier';
      copyItem.addEventListener('touchstart', function(e){ e.stopPropagation(); }, {passive:true});
      copyItem.addEventListener('touchend', function(e){ e.stopPropagation(); }, {passive:true});
      copyItem.addEventListener('click', function(e){ e.stopPropagation(); navigator.clipboard && navigator.clipboard.writeText(msg.text); closeCtxMenu(); });
      ctxMenu.appendChild(copyItem);
    }

    if(mine){
      var delItem = document.createElement('div');
      delItem.className = 'dm-ctx-item danger';
      delItem.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6M9 6V4h6v2"/></svg> Supprimer';
      // ✅ Fix iOS — touchend déclenche deleteMsg directement (le click synthétique iOS arrive
      // 300ms après touchend, quand ctxOverlay est déjà retiré du DOM → click jamais reçu)
      // Guard _delFired empêche le double appel si le click passe quand même (desktop/Android)
      var _delFired = false;
      function _doDelete(e){
        e.stopPropagation();
        if(_delFired) return;
        _delFired = true;
        deleteMsg(msg, wrap);
        closeCtxMenu();
      }
      delItem.addEventListener('touchstart', function(e){ e.stopPropagation(); }, {passive:true});
      delItem.addEventListener('touchend', function(e){ e.stopPropagation(); e.preventDefault(); _doDelete(e); });
      delItem.addEventListener('click', _doDelete);
      ctxMenu.appendChild(delItem);
    }

    ctxOverlay.appendChild(ctxMenu);
  }

  /* ══ EMOJI PICKER MODAL ══ */
  var ALL_EMOJI = [
    '😀','😃','😄','😁','😆','😅','🤣','😂','🙂','🙃','🫠','😉','😊','😇',
    '🥰','😍','🤩','😘','😗','😚','😙','🥲','😋','😛','😜','🤪','😝','🤑',
    '🤗','🤭','🫢','🫣','🤫','🤔','🫡','🤐','🤨','😐','😑','😶','🫥','😏',
    '😒','🙄','😬','🤥','🫨','😌','😔','😪','🤤','😴','😷','🤒','🤕','🤢',
    '🤮','🤧','🥵','🥶','🥴','😵','💫','🤯','🤠','🥸','😎','🤓','🧐',
    '😕','🫤','😟','🙁','☹️','😮','😯','😲','😳','🥺','🥹','😦','😧','😨',
    '😰','😥','😢','😭','😱','😖','😣','😞','😓','😩','😫','🥱',
    '😤','😡','😠','🤬','😈','👿','💀','☠️','💩','🤡','👹','👺','👻','👽','🤖',
    '😺','😸','😹','😻','😼','😽','🙀','😿','😾',
    '😮‍💨','😶‍🌫️','😵‍💫','❤️‍🔥','🧌',
    '👋','🤚','🖐️','✋','🖖','🫱','🫲','🫳','🫴','🤌','🤏','✌️','🤞','🫰',
    '🤟','🤘','🤙','👈','👉','👆','🖕','👇','☝️','🫵','👍','👎','✊','👊',
    '🤛','🤜','👏','🙌','🫶','👐','🤲','🤝','🙏','💪','👀','👁️',
    '❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❤️‍🔥',
    '💕','💞','💓','💗','💖','💘','💝','💟','❣️','💯','🔥','✨','⭐','🌟',
    '💫','⚡','🌈','❄️','💥','🎉','🎊','🏆','🥇','🎵','🎶','💤','💢',
    '🌸','🌺','🌻','🌹','🌷','🍀','🌿','🍃','🌊','🌙','☀️','⛅',
    '🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸',
    '🐵','🙈','🙉','🙊','🐔','🐧','🦆','🦉','🦇','🐺','🦄','🐝','🦋','🐌',
    '🐞','🐢','🐍','🦎','🐙','🦑','🐡','🐠','🐟','🐬','🐳','🦈','🐊',
    '🍕','🍔','🍟','🌮','🍣','🍜','🍩','🎂','🍰','🧁','🍫','🍬','🍭','🥂',
    '🎁','🎈','🎀','💌','🎮','🎯','🎲',
    '🔴','🟠','🟡','🟢','🔵','🟣','⚫','⚪','🟤','‼️','❓','❗'
  ];

  function openEmojiPickerModal(msg, wrap){
    var modal = document.getElementById('dmReactPickerModal');
    if(!modal) return;
    var grid = document.getElementById('dmReactPickerGrid');
    if(!grid) return;
    grid.innerHTML = '';
    ALL_EMOJI.forEach(function(em){
      var btn = document.createElement('span');
      var _myR = ((msg.reactions || {})[identity] || null);
      btn.className = 'dm-react-picker-em' + (_myR === em ? ' active' : '');
      btn.textContent = em;
      btn.addEventListener('touchstart', function(e){ e.stopPropagation(); }, {passive:true});
      btn.addEventListener('touchend', function(e){ e.stopPropagation(); }, {passive:true});
      btn.addEventListener('click', function(e){
        e.stopPropagation();
        // reactions handled via jsonb patch
        var newReact = ((msg.reactions||{})[identity] === em) ? null : em;
        setReaction(msg, wrap, newReact);
        closeEmojiPickerModal();
      });
      grid.appendChild(btn);
    });
    modal.classList.add('open');
  }
  function closeEmojiPickerModal(){
    var modal = document.getElementById('dmReactPickerModal');
    if(modal) modal.classList.remove('open');
  }
  window.closeDmReactPicker = closeEmojiPickerModal;

  /* ══ RÉACTION ══ */
  // Crée un mini avatar circulaire pour les réactions
  function _makeReactAvatar(who){
    var av = document.createElement('img');
    av.width = 18; av.height = 18;
    av.style.cssText = 'width:18px;height:18px;min-width:18px;max-width:18px;border-radius:50%;object-fit:cover;flex-shrink:0;display:block;';
    av.src = window.yamAvatarSrc ? window.yamAvatarSrc(who) : ('assets/images/profil_' + who + '.png');
    av.onerror = function(){
      this.style.display = 'none';
      var fb = document.createElement('span');
      fb.style.fontSize = '13px';
      fb.textContent = (who === 'girl') ? '👧' : '👦';
      this.parentNode && this.parentNode.insertBefore(fb, this);
    };
    return av;
  }

  // Rendu des réactions — un .dm-react-row collé sous la bulle, dans le flux normal
  function renderReactions(msg, wrap){
    var oldRow = wrap.querySelector('.dm-react-row');
    if(oldRow) oldRow.remove();
    wrap.classList.remove('has-reaction');
    var _b0 = wrap.querySelector('.dm-bubble, .dm-photo-inner, .dm-video-inner'); if(_b0) _b0.style.webkitMaskImage = _b0.style.maskImage = '';

    var rg = (msg.reactions || {})['girl'] || null;
    var rb = (msg.reactions || {})['boy'] || null;
    if(!rg && !rb) return;

    var isMine = wrap.classList.contains('mine');

    // Conteneur en flux normal, aligné comme la bulle
    var row = document.createElement('div');
    row.className = 'dm-react-row' + (isMine ? ' mine' : '');

    function makeChip(who, emoji, canTap){
      var chip = document.createElement('div');
      chip.className = 'dm-react';
      chip.appendChild(_makeReactAvatar(who));
      var em = document.createElement('span');
      em.style.cssText = 'font-size:15px;line-height:1;';
      em.textContent = emoji;
      chip.appendChild(em);
      if(canTap) chip.addEventListener('click', function(){ setReaction(msg, wrap, null); });
      return chip;
    }

    if(rg && rb){
      // Style Instagram : à deux, UNE seule pastille fusionnée, sans avatars (emoji seulement ; « 2 » si c'est le même)
      var chip = document.createElement('div');
      chip.className = 'dm-react dm-react-merged';
      function addEm(emoji, who){
        var em = document.createElement('span');
        em.style.cssText = 'font-size:15px;line-height:1;';
        em.textContent = emoji;
        if(identity === who) em.addEventListener('click', function(ev){ ev.stopPropagation(); setReaction(msg, wrap, null); });
        chip.appendChild(em);
      }
      if(rg === rb){
        addEm(rg, identity);
        var cnt = document.createElement('span');
        cnt.className = 'dm-react-count';
        cnt.textContent = '2';
        chip.appendChild(cnt);
        chip.addEventListener('click', function(){ setReaction(msg, wrap, null); });
      } else {
        addEm(rg, 'girl'); addEm(rb, 'boy');
      }
      row.appendChild(chip);
    } else {
      if(rg) row.appendChild(makeChip('girl', rg, identity === 'girl'));
      if(rb) row.appendChild(makeChip('boy',  rb, identity === 'boy'));
    }

    wrap.appendChild(row);
    wrap.classList.add('has-reaction');
    requestAnimationFrame(function(){ cutBubbleForReactions(wrap); });
  }

  // Style Instagram : la bulle est découpée (vraiment transparente) autour de la pastille de réaction
  function cutBubbleForReactions(wrap){
    var bub = wrap.querySelector('.dm-bubble, .dm-photo-inner, .dm-video-inner');   // texte/vocal, photo, vidéo
    var row = wrap.querySelector('.dm-react-row');
    if(!bub) return;
    if(!row){ bub.style.webkitMaskImage = bub.style.maskImage = ''; return; }
    if(!bub._dmCutRO && window.ResizeObserver){ bub._dmCutRO = new ResizeObserver(function(){ cutBubbleForReactions(wrap); }); bub._dmCutRO.observe(bub); }
    var _img = bub.querySelector('img'); if(_img && !_img._dmCutLoad){ _img._dmCutLoad = true; _img.addEventListener('load', function(){ cutBubbleForReactions(wrap); }); }
    // Photo / vidéo : la rangée est dans le .dm-photo-wrap, pas alignée sur l'image -> on la cale sur le bas de l'image
    if(bub.classList.contains('dm-photo-inner') || bub.classList.contains('dm-video-inner')){
      var rw = row.offsetWidth;
      row.style.bottom = 'auto'; row.style.top = (bub.offsetTop + bub.offsetHeight - 6) + 'px';
      if(wrap.classList.contains('mine')){ row.style.right = 'auto'; row.style.left = (bub.offsetLeft + bub.offsetWidth - rw) + 'px'; }
      else { row.style.left = bub.offsetLeft + 'px'; }
    }
    var b = bub.getBoundingClientRect(), r = row.getBoundingClientRect();
    if(!b.width || !r.width) return;
    /* Encoche ouverte jusqu'au bord de la bulle, côté pastille (dessinée à droite, retournée pour l'autre côté) : une découpe en gélule fermée laissait une pointe dans le coin.
       L, T : début et haut de l'encoche ; c : arrondi du creux ; k : arrondi du nouveau coin de la bulle */
    var pad = 3, W = b.width, H = b.height, moi = wrap.classList.contains('mine');
    var L = moi ? r.left - b.left - pad : b.right - r.right - pad, T = r.top - b.top - pad, c = (r.height + pad * 2) / 2, k = Math.min(10, T);
    /* Une seule forme, celle qu'on GARDE : un cache noir posé sur un fond blanc laissait un fil très fin au bord (pixels partiels qui ne s'annulent pas) */
    var d = 'M-5-5H' + (W + 5) + 'V' + (T - k) + 'H' + W + 'A' + k + ' ' + k + ' 0 0 1 ' + (W - k) + ' ' + T +
      (L > k ? 'H' + (L + c) + 'A' + c + ' ' + c + ' 0 0 0 ' + L + ' ' + (T + c) + 'V' + (H + c) + 'H-5Z'
             : 'H' + k + 'A' + k + ' ' + k + ' 0 0 1 0 ' + (T - k) + 'H-5Z');   // pastille aussi large que la bulle : tout le bas
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '">' +
      '<path d="' + d + '" fill="#fff"' + (moi ? '' : ' transform="translate(' + W + ' 0) scale(-1 1)"') + '/></svg>';
    var url = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
    bub.style.webkitMaskImage = bub.style.maskImage = url;
    bub.style.webkitMaskSize = bub.style.maskSize = b.width + 'px ' + b.height + 'px';
    bub.style.webkitMaskPosition = bub.style.maskPosition = '0 0';
    bub.style.webkitMaskRepeat = bub.style.maskRepeat = 'no-repeat';
    bub.style.maskMode = 'luminance';
  }

  function setReaction(msg, wrap, reaction){
    // Mettre à jour la réaction de l'utilisateur connecté dans reactions jsonb
    if(!msg.reactions) msg.reactions = {};
    if(reaction === null){
      delete msg.reactions[identity];
    } else {
      msg.reactions[identity] = reaction;
    }
    renderReactions(msg, wrap);

    // Persist Supabase
    if(String(msg.id).indexOf('tmp_') === 0) return;
    var _rs = yamGetUser ? yamGetUser() : null;
    var _rcid = _rs ? _rs.couple_id : null;
    var _rf = 'id=eq.' + msg.id + (_rcid ? '&couple_id=eq.' + _rcid : '');
    fetch(SB_URL + '/rest/v1/' + TABLE + '?' + _rf, {
      method: 'PATCH',
      headers: sb2Headers({'Prefer':'return=minimal', 'Content-Type':'application/json'}),
      body: JSON.stringify({ reactions: msg.reactions })
    }).then(function(r){
      if(!r.ok) r.text().then(function(t){ console.error('[DM] reaction err:', r.status, t); });
    }).catch(function(err){ console.error('[DM] reaction err:', err); });
  }

  /* ══ SUPPRESSION ══ */
  // Les citations de réponse vers un message supprimé affichent « Message supprimé »
  function _dmMarkReplyDeleted(id){
    document.querySelectorAll('.dm-reply-preview').forEach(function(rp){
      if(rp.dataset.replyId === String(id)) rp.textContent = 'Message supprimé';
    });
  }

  function deleteMsg(msg, wrap){
    if(msg.deleted) return; // ✅ Guard — déjà supprimé, ne pas re-PATCHer

    // ── Cas photo/vidéo : pas de .dm-bubble — remplacer par bulle texte ──
    if(msg.message_type === 'photo' || msg.message_type === 'video'){
      _dmConvertPhotoToDeletedBubble(msg);
    } else {
      // Soft delete UI — bulle texte ou vocal
      var bbl = wrap.querySelector('.dm-bubble');
      var txt = wrap.querySelector('.dm-bubble-text');
      if(bbl) bbl.classList.add('deleted');
      // Vocal : pas de .dm-bubble-text — vider audioBubble et insérer le texte
      var audioBubble = wrap.querySelector('.dm-audio-bubble');
      if(audioBubble){ audioBubble.remove(); txt = null; }
      if(!txt){
        txt = document.createElement('span');
        txt.className = 'dm-bubble-text';
        if(bbl) bbl.insertBefore(txt, bbl.firstChild);
      }
      txt.textContent = 'Message supprimé';
      var reactRow = wrap.querySelector('.dm-react-row');
      if(reactRow) reactRow.remove();
      wrap.classList.remove('has-reaction');
    }

    if(String(msg.id).indexOf('tmp_') === 0){ wrap.remove(); return; }

    // ✅ Fix — Mettre à jour msg (objet capturé dans la closure du listener long-press)
    // et le cache pour éviter réapparition au prochain fetchMsgs
    msg.deleted = true;
    msg.text = 'Message supprimé';
    _dmMarkReplyDeleted(msg.id);
    var cached = cache.find(function(m){ return m.id === msg.id; });
    if(cached){ cached.deleted = true; cached.text = 'Message supprimé'; }

    // Soft delete Supabase — le texte affiché reste "Message supprimé",
    // mais le contenu d'origine (photo/vidéo/vocal) est effacé à la source
    var _ds = yamGetUser ? yamGetUser() : null;
    var _dcid = _ds ? _ds.couple_id : null;
    var patchBody = { deleted: true, text: 'Message supprimé' };
    if(msg.message_type === 'photo'){
      patchBody.photo_url = null;
    } else if(msg.message_type === 'video'){
      patchBody.video_url = null;
      patchBody.poster_url = null;
    } else if(msg.message_type === 'audio'){
      patchBody.audio_data = null;
    }
    fetch(SB_URL + '/rest/v1/' + TABLE + '?id=eq.' + msg.id + (_dcid ? '&couple_id=eq.' + _dcid : ''), {
      method: 'PATCH',
      headers: sb2Headers({'Content-Type': 'application/json', 'Prefer': 'return=minimal'}),
      body: JSON.stringify(patchBody)
    }).then(function(r){
      if(!r.ok) r.text().then(function(t){ console.error('[DM] delete PATCH err:', r.status, t); });
    }).catch(function(err){ console.error('[DM] delete err:', err); });

    // Best-effort : supprime aussi le(s) fichier(s) du Storage (photo/vidéo/poster)
    _dmDeleteStorageUrl(msg.photo_url);
    _dmDeleteStorageUrl(msg.video_url);
    _dmDeleteStorageUrl(msg.poster_url);

    // ✅ Fix badge — message supprimé ne doit plus compter comme non-lu
    if(window._checkUnread) window._checkUnread();
  }

  /* ══ BULLE ══ */
  var _dmEphRevealed = {}; // photos éphémères reçues déjà touchées (floues avant)
  function appendBubble(msg, idx, all){
    var el = $('dmMessages');
    if(!el) return;

    var emp = el.querySelector('.dm-empty');
    if(emp) emp.remove();

    var mine     = (msg.sender_role === identity);
    var prev     = all[idx - 1];
    var next     = all[idx + 1];
    var samePrev = prev && prev.sender_role === msg.sender_role;
    var sameNext = next && next.sender_role === msg.sender_role;

    if(!samePrev && idx > 0){
      var sp = document.createElement('div');
      sp.className = 'dm-spacer';
      el.appendChild(sp);
    }

    // ── Rendu spécial PHOTO (sans bulle, style Instagram) ──
    if(msg.message_type === 'photo' && msg.photo_url && !msg.deleted){
      var photoWrap = document.createElement('div');
      photoWrap.className = 'dm-photo-wrap' + (mine ? ' mine' : '');
      photoWrap.dataset.id = msg.id;
      photoWrap.dataset.time = _dmHM(msg.created_at);

      var inner = document.createElement('div');
      inner.className = 'dm-photo-inner' + (String(msg.id).indexOf('tmp_') === 0 ? ' sending' : '');

      var img = document.createElement('img');
      img.src = msg.photo_url;
      img.alt = 'Photo';
      img.loading = 'lazy';

      var d  = new Date(msg.created_at);
      var ts = ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);
      var timeEl = document.createElement('div');
      timeEl.className = 'dm-photo-time';
      timeEl.textContent = ts;

      inner.appendChild(img);
      inner.appendChild(timeEl);
      if(!mine && msg.is_ephemeral && !_dmEphRevealed[msg.id]) inner.classList.add('dm-eph-blur');
      if(msg.is_ephemeral && msg.seen_at){
        var ephBadge = document.createElement('div');
        ephBadge.className = 'dm-photo-ephemeral-badge';
        ephBadge.title = 'Cette photo va disparaître';
        ephBadge.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/></svg>';
        inner.appendChild(ephBadge);
      }
      photoWrap.appendChild(inner);

      // Réactions existantes sur la photo (girl + boy)
      if(msg.reactions && (msg.reactions['girl'] || msg.reactions['boy'])) renderReactions(msg, photoWrap);

      el.appendChild(photoWrap);

      // Bloquer menu système iOS sur l'image
      img.addEventListener('contextmenu', function(e){ e.preventDefault(); e.stopPropagation(); });
      img.draggable = false;

      // Long press → menu réactions
      // _photoLpBlocked : bloque le click synthétique iOS qui suit un long-press
      (function(m, pw, innerEl){
        var tapT = null, moved = false, lpFired = false, pressActive = false;

        function startPress(x, y){
          moved = false; lpFired = false; pressActive = true;
          tapT = setTimeout(function(){
            if(!moved && pressActive){
              lpFired = true;
              pw.style.opacity = '0';
              openCtxMenu({clientX: x, clientY: y}, m, pw, pw);
              // Restaurer opacité quand l'overlay est retiré
              var tid = setInterval(function(){
                if(!document.querySelector('.dm-ctx-overlay-blur')){
                  pw.style.opacity = '';
                  clearInterval(tid);
                }
              }, 100);
            }
          }, 500);
        }

        pw.addEventListener('touchstart', function(e){
          startPress(window.innerWidth/2, window.innerHeight/2);
        }, {passive:true});

        pw.addEventListener('touchmove', function(){ moved = true; clearTimeout(tapT); }, {passive:true});

        // touchend : bloquer propagation si long-press pour ne pas déclencher l'overlay
        pw.addEventListener('touchend', function(e){
          pressActive = false;
          clearTimeout(tapT);
          if(lpFired){ e.preventDefault(); e.stopPropagation(); }
        });

        pw.addEventListener('contextmenu', function(e){ e.preventDefault(); e.stopPropagation(); });

        // Souris (desktop) — même logique d'appui long, sans toucher au comportement tactile
        pw.addEventListener('mousedown', function(e){
          startPress(e.clientX, e.clientY);
          document.addEventListener('mouseup', function(){
            pressActive = false;
            clearTimeout(tapT);
          }, { once:true });
        });
        pw.addEventListener('mousemove', function(){ if(pressActive){ moved = true; clearTimeout(tapT); } });

        // Tap court / clic court → plein écran
        var lastReveal = 0;
        function tapOpen(){
          if(innerEl.classList.contains('dm-eph-blur')){
            innerEl.classList.remove('dm-eph-blur');
            _dmEphRevealed[m.id] = true;
            lastReveal = Date.now();
            return;
          }
          if(Date.now() - lastReveal < 700) return; // touchend + click du même geste
          window._dmOpenPhotoViewer && window._dmOpenPhotoViewer(m.photo_url);
        }
        innerEl.addEventListener('touchend', function(e){
          if(lpFired){ lpFired = false; return; }
          if(!moved) tapOpen();
        });
        innerEl.addEventListener('click', function(e){
          e.stopPropagation();
          if(lpFired){ lpFired = false; return; }
          if(!moved) tapOpen();
        });
      })(msg, photoWrap, inner);
      return; // pas de bulle classique
    }

    // ── Vidéo expirée (contenu vidé par le nettoyage 30 jours, mais pas supprimée manuellement) ──
    if(msg.message_type === 'video' && !msg.poster_url && !msg.deleted){
      var expWrap = document.createElement('div');
      expWrap.className = 'dm-wrap' + (mine ? ' mine' : '');
      expWrap.dataset.id = msg.id;
      var expBbl = document.createElement('div');
      expBbl.className = 'dm-bubble deleted';
      var expTxt = document.createElement('span');
      expTxt.className = 'dm-bubble-text';
      expTxt.textContent = '🎥 Vidéo expirée (+30 jours)';
      expBbl.appendChild(expTxt);
      expWrap.appendChild(expBbl);
      el.appendChild(expWrap);
      return;
    }

    // ── Rendu spécial VIDÉO (poster uniquement — la vidéo ne charge qu'à l'ouverture) ──
    if(msg.message_type === 'video' && msg.poster_url && !msg.deleted){
      var videoWrap = document.createElement('div');
      videoWrap.className = 'dm-video-wrap' + (mine ? ' mine' : '');
      videoWrap.dataset.id = msg.id;
      videoWrap.dataset.time = _dmHM(msg.created_at);

      var vInner = document.createElement('div');
      vInner.className = 'dm-video-inner' + (String(msg.id).indexOf('tmp_') === 0 ? ' sending' : '');

      var posterImg = document.createElement('img');
      posterImg.src = msg.poster_url;
      posterImg.alt = 'Vidéo';
      posterImg.loading = 'lazy';

      var playIcon = document.createElement('div');
      playIcon.className = 'dm-video-play';
      playIcon.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';

      var durEl = document.createElement('div');
      durEl.className = 'dm-video-duration';
      durEl.textContent = _dmFmtDur(msg.video_duration || 0);

      vInner.appendChild(posterImg);
      vInner.appendChild(playIcon);
      vInner.appendChild(durEl);
      if(msg.is_ephemeral && msg.seen_at){
        var vEphBadge = document.createElement('div');
        vEphBadge.className = 'dm-photo-ephemeral-badge';
        vEphBadge.title = 'Cette vidéo va disparaître';
        vEphBadge.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/></svg>';
        vInner.appendChild(vEphBadge);
      }
      videoWrap.appendChild(vInner);

      // Réactions existantes sur la vidéo (girl + boy)
      if(msg.reactions && (msg.reactions['girl'] || msg.reactions['boy'])) renderReactions(msg, videoWrap);

      el.appendChild(videoWrap);

      posterImg.addEventListener('contextmenu', function(e){ e.preventDefault(); e.stopPropagation(); });
      posterImg.draggable = false;

      (function(m, vw, innerEl){
        var tapT = null, moved = false, lpFired = false, pressActive = false;

        function startPress(x, y){
          moved = false; lpFired = false; pressActive = true;
          tapT = setTimeout(function(){
            if(!moved && pressActive){
              lpFired = true;
              vw.style.opacity = '0';
              openCtxMenu({clientX: x, clientY: y}, m, vw, vw);
              var tid = setInterval(function(){
                if(!document.querySelector('.dm-ctx-overlay-blur')){
                  vw.style.opacity = '';
                  clearInterval(tid);
                }
              }, 100);
            }
          }, 500);
        }

        vw.addEventListener('touchstart', function(e){
          startPress(window.innerWidth/2, window.innerHeight/2);
        }, {passive:true});

        vw.addEventListener('touchmove', function(){ moved = true; clearTimeout(tapT); }, {passive:true});

        vw.addEventListener('touchend', function(e){
          pressActive = false;
          clearTimeout(tapT);
          if(lpFired){ e.preventDefault(); e.stopPropagation(); }
        });

        vw.addEventListener('contextmenu', function(e){ e.preventDefault(); e.stopPropagation(); });

        // Souris (desktop) — même logique d'appui long, sans toucher au comportement tactile
        vw.addEventListener('mousedown', function(e){
          startPress(e.clientX, e.clientY);
          document.addEventListener('mouseup', function(){
            pressActive = false;
            clearTimeout(tapT);
          }, { once:true });
        });
        vw.addEventListener('mousemove', function(){ if(pressActive){ moved = true; clearTimeout(tapT); } });

        // Tap court / clic court → lecture plein écran (seul moment où la vidéo est réellement chargée)
        innerEl.addEventListener('touchend', function(e){
          if(lpFired){ lpFired = false; return; }
          if(!moved && m.video_url) window._dmOpenVideoViewer && window._dmOpenVideoViewer(m.video_url);
        });
        innerEl.addEventListener('click', function(e){
          e.stopPropagation();
          if(lpFired){ lpFired = false; return; }
          if(!moved && m.video_url) window._dmOpenVideoViewer && window._dmOpenVideoViewer(m.video_url);
        });
      })(msg, videoWrap, vInner);
      return; // pas de bulle classique
    }

    var wrap = document.createElement('div');
    wrap.className = 'dm-msg-wrap' + (mine ? ' mine' : '');
    if(!sameNext) wrap.classList.add('last-in-group');
    if(!samePrev) wrap.classList.add('first-in-group');
    wrap.dataset.id = msg.id;
    wrap.dataset.time = _dmHM(msg.created_at);

    // Avatar
    if(!mine){
      var av = document.createElement('div');
      av.className   = 'dm-avatar dm-msg-avatar ' + (msg.sender_role === 'girl' ? 'dm-avatar-girl' : 'dm-avatar-boy');
      // Avatar image dans les bulles
      (function(){ if(window.yamSetAvatar) window.yamSetAvatar(av, msg.sender_role); else av.textContent = msg.sender_role === 'girl' ? 'E' : 'L'; })();
      av.style.fontSize = '16px';
      av.style.background = 'none';
      av.style.visibility = sameNext ? 'hidden' : 'visible'; // style Instagram : avatar sur la dernière bulle du groupe
      wrap.appendChild(av);
    }

    // Bulle
    var bbl = document.createElement('div');
    bbl.className = 'dm-bubble' + (msg.deleted ? ' deleted' : '');

    // Reply preview
    if(msg.reply_to_text && !msg.deleted){
      var rp = document.createElement('div');
      rp.className = 'dm-reply-preview';
      var rpWho = (typeof v2GetDisplayName==="function"?v2GetDisplayName(msg.reply_to_sender):(msg.reply_to_sender==="girl"?"Elle":"Lui"));
      var rpTxt = msg.reply_to_text.length > 45 ? msg.reply_to_text.slice(0,45)+'…' : msg.reply_to_text;
      rp.textContent = rpWho + ' : ' + rpTxt;
      if(msg.reply_to_id){
        rp.dataset.replyId = msg.reply_to_id;
        var rpOrig = cache.find(function(m){ return m.id === msg.reply_to_id; });
        if(rpOrig && rpOrig.deleted) rp.textContent = 'Message supprimé';
        rp.setAttribute('role', 'button');
        rp.addEventListener('click', function(e){
          e.stopPropagation();
          if(!document.querySelector('.dm-ctx-overlay-blur')) _allerAuMsg(msg.reply_to_id);   // pas au relâcher d'un appui long
        });
      }
      bbl.appendChild(rp);
    }

    if(msg.message_type === 'audio' && !msg.deleted){
      var audioBubble = document.createElement('div');
      audioBubble.className = 'dm-audio-bubble';
      var durSecs = msg.audio_duration || 0;
      var durStr  = Math.floor(durSecs/60) + ':' + ('0'+Math.floor(durSecs%60)).slice(-2);

      // Waveform pseudo-aléatoire reproductible basée sur l'id du message
      var WV_BARS = 38;
      var seed = 0;
      var seedStr = String(msg.id || '');
      for(var si=0; si<seedStr.length; si++) seed = (seed * 31 + seedStr.charCodeAt(si)) & 0xffff;
      function seededRand(){ seed = (seed * 1664525 + 1013904223) & 0xffffffff; return (seed >>> 0) / 4294967296; }
      var barHeights = [];
      for(var bi=0; bi<WV_BARS; bi++){
        var center = 1 - Math.abs((bi / (WV_BARS-1)) - 0.5) * 2;
        var h = Math.round((5 + seededRand() * 20) * (0.5 + center * 0.7));
        barHeights.push(Math.max(3, Math.min(24, h)));
      }
      var barsHTML = '';
      for(var bi2=0; bi2<WV_BARS; bi2++){
        barsHTML += '<div class="dm-wv-bar" style="height:'+barHeights[bi2]+'px"></div>';
      }

      audioBubble.innerHTML =
        '<button class="dm-audio-play" data-playing="0">'
        + '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>'
        + '</button>'
        + '<div class="dm-audio-right">'
        +   '<div class="dm-audio-waveform">' + barsHTML + '<div class="dm-wv-thumb"></div></div>'
        +   '<span class="dm-audio-dur">' + durStr + '</span>'
        + '</div>';

      bbl.appendChild(audioBubble);

      // ⚡ EGRESS FIX : audio_data chargé uniquement au premier tap (lazy load)
      (function(ab, msgId, msgMime, totalDurSecs, totalDurStr){
        var playBtn  = ab.querySelector('.dm-audio-play');
        var waveform = ab.querySelector('.dm-audio-waveform');
        var bars     = ab.querySelectorAll('.dm-wv-bar');
        var thumb    = ab.querySelector('.dm-wv-thumb');
        var durEl    = ab.querySelector('.dm-audio-dur');
        var aud      = null;
        var playing  = false;
        var dragging = false;
        var audioData = null; // chargé au premier tap

        var ICON_PLAY  = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>';
        var ICON_PAUSE = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>';
        var ICON_SPIN  = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" style="animation:spin .8s linear infinite"><path d="M12 2a10 10 0 0 1 10 10h-2a8 8 0 0 0-8-8V2z"/></svg>';

        function updateVisuals(pct){
          var n = bars.length;
          var active = Math.round(pct * n);
          for(var i=0; i<n; i++){
            if(i < active) bars[i].classList.add('played');
            else           bars[i].classList.remove('played');
          }
          thumb.style.left = (pct * 100) + '%';
        }

        function updateDur(currentTime, duration){
          var rem = (duration || totalDurSecs) - currentTime;
          if(rem < 0) rem = 0;
          durEl.textContent = Math.floor(rem/60)+':'+('0'+Math.floor(rem%60)).slice(-2);
        }

        // Un seul vocal à la fois : _vocal = pause de celui qui joue, _vocalVoulu = dernier vocal demandé
        function pauseAudio(){
          if(aud) aud.pause();
          playing = false;
          playBtn.innerHTML = ICON_PLAY;
        }

        function jouer(){
          initAudio();
          if(_vocal && _vocal !== pauseAudio) _vocal();
          _vocal = pauseAudio;
          playing = true;
          playBtn.innerHTML = ICON_PAUSE;
          waveform.classList.add('active');
          aud.play().catch(function(){ if(playing) stopAudio(); });   // pause pendant le démarrage : rien à remettre à zéro
        }

        // Durée réelle, ou celle du message (un vocal enregistré ne donne pas toujours la sienne)
        function duree(){ return aud && isFinite(aud.duration) && aud.duration > 0 ? aud.duration : totalDurSecs; }

        function stopAudio(){
          if(aud){ aud.pause(); aud.currentTime = 0; }
          playing = false;
          if(_vocal === pauseAudio) _vocal = null;
          playBtn.innerHTML = ICON_PLAY;
          waveform.classList.remove('active');
          updateVisuals(0);
          durEl.textContent = totalDurStr;
        }

        function initAudio(){
          if(aud) return;
          aud = new Audio(audioData);
          aud.addEventListener('timeupdate', function(){
            if(dragging) return;
            var d = duree();
            updateVisuals(d ? Math.min(1, aud.currentTime / d) : 0);
            updateDur(aud.currentTime, d);
          });
          aud.addEventListener('ended', stopAudio);
        }

        // Récupère audio_data depuis Supabase si pas encore en cache
        function loadAudioThenPlay(depart){
          _vocalVoulu = ab;
          // Déjà chargé
          if(audioData){
            jouer();
            return;
          }
          // Résoudre le vrai ID au moment du tap (msgId peut être tmp_ si envoi récent)
          // On remonte au data-id de la bulle parente dans le DOM
          var realId = msgId;
          var bubbleNode = ab.closest ? ab.closest('[data-id]') : null;
          if(bubbleNode && bubbleNode.dataset.id && String(bubbleNode.dataset.id).indexOf('tmp_') !== 0){
            realId = bubbleNode.dataset.id;
          }
          // Si encore tmp_ → l'envoi n'est pas encore confirmé par Supabase, attendre
          if(String(realId).indexOf('tmp_') === 0){
            if(typeof showToast === 'function') showToast('Envoi en cours, réessaie dans un instant…', 'info', 2000);
            return;
          }
          // Vérifier dans le cache mémoire (avec le vrai ID)
          var cached = cache.find(function(m){ return m.id === realId; });
          if(cached && cached.audio_data){
            audioData = 'data:' + (cached.audio_mime || msgMime || 'audio/webm') + ';base64,' + cached.audio_data;
            jouer(); if(depart != null) seekTo(depart);
            return;
          }
          // Fetch depuis Supabase
          playBtn.innerHTML = ICON_SPIN;
          playBtn.disabled = true;
          var s = yamGetUser ? yamGetUser() : null;
          var coupleId = s && s.couple_id ? s.couple_id : null;
          fetch(SB_URL + '/rest/v1/' + TABLE + '?id=eq.' + realId + '&couple_id=eq.' + coupleId + '&select=id,audio_data,audio_mime', {
            headers: sb2Headers()
          })
          .then(function(r){ return r.json(); })
          .then(function(rows){
            playBtn.disabled = false;
            if(!rows || !rows[0] || !rows[0].audio_data){
              playBtn.innerHTML = ICON_PLAY;
              playBtn.disabled = true;
              // Indicateur visuel permanent — vocal expiré (#92)
              var expiredLabel = ab.querySelector('.dm-audio-expired');
              if(!expiredLabel){
                expiredLabel = document.createElement('div');
                expiredLabel.className = 'dm-audio-expired';
                expiredLabel.textContent = 'Vocal expiré';
                expiredLabel.style.cssText = 'font-size:10px;color:var(--muted);margin-top:3px;text-align:center;';
                ab.appendChild(expiredLabel);
              }
              return;
            }
            var row = rows[0];
            // Stocker dans le cache mémoire pour éviter re-fetch
            var cachedEntry = cache.find(function(m){ return m.id === realId; });
            if(cachedEntry) cachedEntry.audio_data = row.audio_data;
            audioData = 'data:' + (row.audio_mime || msgMime || 'audio/webm') + ';base64,' + row.audio_data;
            if(_vocalVoulu !== ab){ playBtn.innerHTML = ICON_PLAY; return; }   // un autre vocal a été lancé entre-temps
            jouer(); if(depart != null) seekTo(depart);
          })
          .catch(function(){
            playBtn.disabled = false;
            playBtn.innerHTML = ICON_PLAY;
            if(typeof showToast === 'function') showToast('Erreur chargement audio', 'error', 2000);
          });
        }

        playBtn.addEventListener('click', function(){
          if(playing){ pauseAudio(); return; }
          loadAudioThenPlay();
        });

        function pctFromEvent(e){
          var rect = waveform.getBoundingClientRect();
          var t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;   // au lâcher, touches est vide
          var clientX = t.clientX;
          return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        }

        function seekTo(pct){
          if(!audioData){ loadAudioThenPlay(pct); return; }
          initAudio();
          var doSeek = function(){
            var d = duree();
            if(!d) return;
            aud.currentTime = pct * d;
            updateVisuals(pct);
            updateDur(pct * d, d);
          };
          waveform.classList.add('active');
          if(aud.readyState >= 1){ doSeek(); }
          else { aud.addEventListener('loadedmetadata', doSeek, { once: true }); }
        }

        waveform.addEventListener('touchstart', function(e){
          dragging = true;
          waveform.classList.add('active');
          updateVisuals(pctFromEvent(e));
        }, { passive: true });

        waveform.addEventListener('touchmove', function(e){
          if(!dragging) return;
          var pct = pctFromEvent(e);
          updateVisuals(pct);
          var dur = duree();
          updateDur(pct * dur, dur);
        }, { passive: true });

        waveform.addEventListener('touchend', function(e){
          if(!dragging) return;
          dragging = false;
          e._yamReponse = true;   // app-nav.js 12b : ce glissement ne ferme pas la messagerie
          if(e.cancelable) e.preventDefault();   // pas de clic simulé derrière : la position serait posée deux fois
          seekTo(pctFromEvent(e));
        }, { passive: false });

        waveform.addEventListener('touchcancel', function(){
          if(!dragging) return;
          dragging = false;
          var d = duree();
          updateVisuals(aud && d ? aud.currentTime / d : 0);
          updateDur(aud ? aud.currentTime : 0, d);
        }, { passive: true });

        waveform.addEventListener('click', function(e){
          seekTo(pctFromEvent(e));
        });

      })(audioBubble, msg.id, msg.audio_mime, durSecs, durStr);
    } else {
      var txt = document.createElement('span');
      txt.className   = 'dm-bubble-text';
      txt.textContent = msg.deleted ? '🚫 Message supprimé' : (msg.text || '');
      bbl.appendChild(txt);
      // Label modifié
      if(msg.edited && !msg.deleted){
        bbl.appendChild(_labelModifie(msg));
      }
    }

    // Heure (plus de tick dans la bulle)
    var d  = new Date(msg.created_at);
    var ts = ('0'+d.getHours()).slice(-2) + ':' + ('0'+d.getMinutes()).slice(-2);
    var meta = document.createElement('div');
    meta.className = 'dm-bubble-meta';
    meta.textContent = ts;
    bbl.appendChild(meta);

    // Réactions existantes (girl + boy)
    if(msg.reactions && (msg.reactions['girl'] || msg.reactions['boy'])) renderReactions(msg, wrap);

    wrap.appendChild(bbl);
    el.appendChild(wrap);

    // Long press + clic droit → menu contextuel (pas sur messages supprimés)
    if(!msg.deleted){
      var tapT = null;
      var moved = false;
      var pressActive = false;
      // En édition : le geste dans le champ ne doit jamais armer l'appui long
      function inEdit(e){ return !!(wrap.querySelector('.dm-edit-input') && (!e || !e.target || !e.target.closest || e.target.closest('.dm-edit-input,.dm-edit-actions'))); }
      wrap.addEventListener('touchstart', function(e){ 
        if(inEdit(e)){ pressActive = false; clearTimeout(tapT); return; }
        moved = false; pressActive = true;
        tapT = setTimeout(function(){ 
          if(!moved && pressActive) openCtxMenu({clientX: window.innerWidth/2, clientY: window.innerHeight/2}, msg, wrap, bbl); 
        }, 500); 
      }, {passive:true});
      wrap.addEventListener('touchmove',  function(){ moved = true; clearTimeout(tapT); }, {passive:true});
      wrap.addEventListener('touchend',   function(e){ pressActive = false; clearTimeout(tapT); }, {passive:true});
      wrap.addEventListener('contextmenu', function(e){ if(inEdit(e)) return; e.preventDefault(); openCtxMenu(e, msg, wrap, bbl); });

      // Souris (desktop) — clic maintenu ~500ms, même logique que le tactile
      wrap.addEventListener('mousedown', function(e){
        if(inEdit(e)) return;
        moved = false; pressActive = true;
        var mx = e.clientX, my = e.clientY;
        tapT = setTimeout(function(){
          if(!moved && pressActive) openCtxMenu({clientX: mx, clientY: my}, msg, wrap, bbl);
        }, 500);
        document.addEventListener('mouseup', function(){
          pressActive = false;
          clearTimeout(tapT);
        }, { once:true });
      });
      wrap.addEventListener('mousemove', function(){ if(pressActive){ moved = true; clearTimeout(tapT); } });
    }
  }

  /* ══ ENVOI ══ */
  // ✅ CORRECTION BUG #1d — Envoi message texte avec couple_id
  function doSend(){
    // Ne pas interférer si un enregistrement vocal lock est en cours
    if(window._dmLockRecordingActive && window._dmLockRecordingActive()) return;
    if(!identity){
      showIdentityOverlay();
      return;
    }
    var input = $('dmInput');
    if(!input) return;
    var text = input.value.trim();
    if(!text) return;
    if(text.length > 1000){
      if(typeof showToast === 'function') showToast('Message trop long (1000 caractères max)', 'error', 3000);
      return;
    }
    if(_editState){
      confirmEdit(text);
      input.value = '';
      _dmAutoGrow(input);
      setTimeout(function(){ input.blur(); }, 0);
      updateSendBtn();
      return;
    }
    input.value = '';
    _dmAutoGrow(input);
    // ✅ FIX iOS — setTimeout(0) obligatoire pour fermer le clavier sur iPhone/iPad
    setTimeout(function(){ input.blur(); }, 0);
    updateSendBtn();
    _sendTypingStop(); // signaler qu'on a arrêté de taper

    // Récupérer couple_id
    var s = yamGetUser ? yamGetUser() : null;
    var coupleId = s && s.couple_id ? s.couple_id : null;
    if(!coupleId){
      console.error('[DM] doSend: couple_id manquant');
      return;
    }

    var rep = _prendreReponse();   // avant dmCancelReply, qui l'efface
    window.dmCancelReply();

    // Optimistic
    var tmpId  = 'tmp_' + Date.now();
    var tmpMsg = { id: tmpId, sender_role: identity, text: text, seen: false, created_at: new Date().toISOString() };
    Object.assign(tmpMsg, rep);
    cache.push(tmpMsg);
    appendBubble(tmpMsg, cache.length - 1, cache);
    scrollBottom(true);

    var body = { couple_id: coupleId, sender_role: identity, sender_id: yamGetUser ? yamGetUser().id : null, text: text };
    Object.assign(body, rep);

    fetch(SB_URL + '/rest/v1/' + TABLE, {
      method: 'POST',
      headers: sb2Headers({'Prefer': 'return=representation'}),
      body: JSON.stringify(body)
    })
    .then(function(r){
      if(!r.ok) return r.text().then(function(t){ throw new Error(r.status + ' ' + t); });
      return r.json();
    })
    .then(function(rows){
      var real = Array.isArray(rows) ? rows[0] : null;
      if(real && real.id){
        for(var i = 0; i < cache.length; i++){
          if(cache[i].id === tmpId){ cache[i] = real; break; }
        }
        // ✅ Fix — propager le vrai id dans tmpMsg (capturé par la closure du listener long-press)
        Object.assign(tmpMsg, real);
        var node = document.querySelector('[data-id="'+tmpId+'"]');
        if(node) node.dataset.id = real.id;
      }
      // Flamme — premier message du jour
      if(typeof window.yamFlameActivity==='function') window.yamFlameActivity('first_message');
      // Push au partenaire uniquement s'il n'est pas déjà en ligne
      if(typeof window.yamPushNotify==='function'){
        var _me = (typeof yamGetUser==='function' && yamGetUser());
        var partnerName = (_me && _me.pseudo) || (typeof v2GetPartnerPseudo==='function' && v2GetPartnerPseudo()) || 'Partenaire';
        var preview = text.length > 60 ? text.slice(0, 57) + '...' : text;
        var _pushPayload = { title: partnerName + ' 💬', body: preview, tag: 'yam-message', data: { tab: 'messages' } };
        window.yamPartnerOnlineCheck().then(function(online){
          if(!online) window.yamPushNotify(_pushPayload);
        });
      }
    })
    .catch(function(err){
      console.error('[DM] doSend erreur:', err);
      cache = cache.filter(function(m){ return m.id !== tmpId; });
      var node = document.querySelector('[data-id="'+tmpId+'"]');
      if(node) node.remove();
    });
  }
  window.dmSend = doSend;

  /* ══ ENREGISTREMENT VOCAL ══ */
  (function(){
    var micBtn     = $('dmMicBtn');
    var recBar      = $('dmRecIndicator');
    var recTime     = $('dmRecTime');
    var recTrash    = recBar ? recBar.querySelector('.dm-rec-bar-trash') : null;
    var recWaveform = $('dmRecWaveform');
    var extremeTrash= $('dmExtremeTrash');
    var dmInput    = $('dmInput');
    if(!micBtn || !recBar) return;

    var mediaRec    = null;
    var audioChunks = [];
    var recStart    = null;
    var recTimer    = null;
    var MAX_SEC     = 60;

    var audioCtx    = null;
    var analyser    = null;
    var wvBars      = [];
    var wvRafId     = null;
    var WV_BARS     = 40;

    var cachedStream = null;

    var SWIPE_CANCEL  = 108; // px — annulation dès le seuil danger (warn = cancel)
    var SWIPE_WARN    = 108; // px — danger (poubelle rouge) = déclenchement annulation
    var SWIPE_EXTREME = 148; // px — barre disparaît — 40px après danger pour une phase visible
    var swipeStartX  = null;
    var swipeDeltaX  = 0;
    var cancelled    = false;
    var isRecording  = false;
    var touchStartTime = 0;
    var TAP_MAX_MS   = 200; // durée max d'un tap court (ms)

    // — Mode verrouillé —
    var lockBar      = $('dmRecLockBar');
    var lockTime     = $('dmRecLockTime');
    var lockWaveform = $('dmRecLockWaveform');
    var lockTrash    = $('dmRecLockTrash');
    var lockSend     = $('dmRecLockSend');

    var lockMediaRec    = null;
    var lockAudioChunks = [];
    var lockRecStart    = null;
    var lockTimer       = null;
    var lockWvBars      = [];
    var lockWvRafId     = null;
    var lockCancelled   = false;
    var isLockRecording = false;

    function buildLockWaveform(){
      if(!lockWaveform) return;
      lockWaveform.innerHTML = '';
      lockWvBars = [];
      for(var i=0; i<WV_BARS; i++){
        var b = document.createElement('div');
        b.className = 'dm-rec-wv-bar';
        b.style.height = '3px';
        lockWaveform.appendChild(b);
        lockWvBars.push(b);
      }
    }

    function startLockWaveform(stream){
      if(!window.AudioContext && !window.webkitAudioContext) return;
      try{
        var lCtx = new (window.AudioContext || window.webkitAudioContext)();
        var lAna = lCtx.createAnalyser();
        lAna.fftSize = 128;
        lAna.smoothingTimeConstant = 0.7;
        var src = lCtx.createMediaStreamSource(stream);
        src.connect(lAna);
        var data = new Uint8Array(lAna.frequencyBinCount);
        // Stocker pour pouvoir fermer
        lockBar._audioCtx = lCtx;
        function draw(){
          lockWvRafId = requestAnimationFrame(draw);
          lAna.getByteFrequencyData(data);
          var binStep = Math.floor(data.length / WV_BARS);
          for(var i=0; i<WV_BARS; i++){
            var idx = i < WV_BARS/2
              ? Math.floor(i * binStep)
              : Math.floor((WV_BARS - 1 - i) * binStep);
            var v = data[idx] / 255;
            var h = Math.round(3 + v * v * 21);
            lockWvBars[i].style.height = h + 'px';
            lockWvBars[i].style.opacity = 0.5 + v * 0.5;
          }
        }
        draw();
      }catch(e){}
    }

    function stopLockWaveform(){
      if(lockWvRafId){ cancelAnimationFrame(lockWvRafId); lockWvRafId = null; }
      if(lockBar && lockBar._audioCtx){ try{ lockBar._audioCtx.close(); }catch(e){} lockBar._audioCtx = null; }
      lockWvBars.forEach(function(b){ b.style.height = '3px'; b.style.opacity = '0.85'; });
    }

    function _closeLockBar(){
      stopLockWaveform();
      clearInterval(lockTimer);
      isLockRecording = false;
      if(lockBar) lockBar.classList.remove('active');
      if(lockTime) lockTime.textContent = '0:00';
      dmInput.style.opacity = '';
      dmInput.style.pointerEvents = '';
    }

    function startLockRecording(){
      if(!identity){ showIdentityOverlay(); return; }
      isLockRecording = true;
      // Utiliser cachedStream s'il a été pré-chargé dans touchstart
      var p = (cachedStream && cachedStream.active) ? Promise.resolve(cachedStream) : getStream();
      p.then(function(stream){
        cachedStream = stream;
        if(!isLockRecording) return; // annulé entre temps
        lockCancelled   = false;
        lockAudioChunks = [];
        lockRecStart    = Date.now();

        buildLockWaveform();
        startLockWaveform(stream);

        if(lockBar) lockBar.classList.add('active');
        dmInput.style.opacity = '0';
        dmInput.style.pointerEvents = 'none';

        lockTimer = setInterval(function(){
          var elapsed = (Date.now() - lockRecStart) / 1000;
          if(lockTime) lockTime.textContent = fmtTime(elapsed);
          if(elapsed >= MAX_SEC) stopLockRecording(true);
        }, 200);

        var mimeType = 'audio/webm';
        if(MediaRecorder.isTypeSupported('audio/webm;codecs=opus'))      mimeType = 'audio/webm;codecs=opus';
        else if(MediaRecorder.isTypeSupported('audio/mp4'))              mimeType = 'audio/mp4';
        else if(MediaRecorder.isTypeSupported('audio/aac'))              mimeType = 'audio/aac';

        lockMediaRec = new MediaRecorder(stream, {mimeType: mimeType});
        lockMediaRec.addEventListener('dataavailable', function(e){ if(e.data.size>0) lockAudioChunks.push(e.data); });
        lockMediaRec.addEventListener('stop', function(){
          stream.getTracks().forEach(function(t){ t.stop(); });
          cachedStream = null;
          if(!lockCancelled && lockAudioChunks.length){
            var blob = new Blob(lockAudioChunks, {type: lockMediaRec.mimeType});
            var duration = (Date.now() - lockRecStart) / 1000;
            sendAudio(blob, duration);
          }
          lockAudioChunks = [];
        });
        lockMediaRec.start();
      }).catch(function(err){
        isLockRecording = false;
        console.warn('[MIC LOCK]', err);
        if(typeof showToast==='function') showToast('Micro non disponible', 'error');
      });
    }

    function stopLockRecording(send){
      if(!lockMediaRec || lockMediaRec.state==='inactive'){ _closeLockBar(); return; }
      lockCancelled = !send;
      _closeLockBar();
      lockMediaRec.stop();
    }

    if(lockTrash){
      lockTrash.addEventListener('touchstart', function(e){ e.stopPropagation(); }, {passive:true});
      lockTrash.addEventListener('click', function(e){ e.stopPropagation(); stopLockRecording(false); });
    }
    if(lockSend){
      lockSend.addEventListener('touchstart', function(e){ e.stopPropagation(); }, {passive:true});
      lockSend.addEventListener('click', function(e){ e.stopPropagation(); stopLockRecording(true); });
    }

    function fmtTime(s){ return Math.floor(s/60)+':'+('0'+Math.floor(s%60)).slice(-2); }

    function buildWaveform(){
      if(!recWaveform) return;
      recWaveform.innerHTML = '';
      wvBars = [];
      for(var i=0; i<WV_BARS; i++){
        var b = document.createElement('div');
        b.className = 'dm-rec-wv-bar';
        b.style.height = '3px';
        recWaveform.appendChild(b);
        wvBars.push(b);
      }
    }

    function startWaveform(stream){
      if(!window.AudioContext && !window.webkitAudioContext) return;
      try{
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.7;
        var src = audioCtx.createMediaStreamSource(stream);
        src.connect(analyser);
        var data = new Uint8Array(analyser.frequencyBinCount);
        function draw(){
          wvRafId = requestAnimationFrame(draw);
          analyser.getByteFrequencyData(data);
          var binStep = Math.floor(data.length / WV_BARS);
          for(var i=0; i<WV_BARS; i++){
            var idx = i < WV_BARS/2
              ? Math.floor(i * binStep)
              : Math.floor((WV_BARS - 1 - i) * binStep);
            var v = data[idx] / 255;
            var h = Math.round(3 + v * v * 21);
            wvBars[i].style.height = h + 'px';
            wvBars[i].style.opacity = 0.5 + v * 0.5;
          }
        }
        draw();
      }catch(e){}
    }

    function stopWaveform(){
      if(wvRafId){ cancelAnimationFrame(wvRafId); wvRafId = null; }
      if(audioCtx){ try{ audioCtx.close(); }catch(e){} audioCtx = null; analyser = null; }
      wvBars.forEach(function(b){ b.style.height = '3px'; b.style.opacity = '0.85'; });
    }

    function getStream(){
      if(cachedStream && cachedStream.active) return Promise.resolve(cachedStream);
      return navigator.mediaDevices.getUserMedia({audio:true}).then(function(s){
        cachedStream = s; return s;
      });
    }

    function _doRecord(stream){
      if(!isRecording) return;
      cancelled   = false;
      audioChunks = [];
      recStart    = Date.now();

      buildWaveform();
      startWaveform(stream);

      recBar.classList.add('active');
      micBtn.classList.add('recording');
      dmInput.style.opacity = '0';
      dmInput.style.pointerEvents = 'none';

      recTimer = setInterval(function(){
        var elapsed = (Date.now() - recStart) / 1000;
        if(recTime) recTime.textContent = fmtTime(elapsed);
        if(elapsed >= MAX_SEC) stopRecording(true);
      }, 200);

      var mimeType = 'audio/webm';
      if(MediaRecorder.isTypeSupported('audio/webm;codecs=opus'))      mimeType = 'audio/webm;codecs=opus';
      else if(MediaRecorder.isTypeSupported('audio/mp4'))              mimeType = 'audio/mp4';
      else if(MediaRecorder.isTypeSupported('audio/aac'))              mimeType = 'audio/aac';

      mediaRec = new MediaRecorder(stream, {mimeType: mimeType});
      mediaRec.addEventListener('dataavailable', function(e){ if(e.data.size>0) audioChunks.push(e.data); });
      mediaRec.addEventListener('stop', function(){
        stream.getTracks().forEach(function(t){ t.stop(); });
        cachedStream = null;
        if(!cancelled && audioChunks.length){
          var blob = new Blob(audioChunks, {type: mediaRec.mimeType});
          var duration = (Date.now() - recStart) / 1000;
          sendAudio(blob, duration);
        }
        audioChunks = [];
      });
      mediaRec.start();
    }

    function _closeBar(){
      stopWaveform();
      clearInterval(recTimer);
      isRecording = false;
      micBtn.classList.remove('recording', 'swiping', 'extreme-hide');
      recBar.classList.remove('active', 'swiping', 'extreme');

      if(recTime) recTime.textContent = '0:00';
      dmInput.style.opacity = '';
      dmInput.style.pointerEvents = '';
      _resetSwipeUI();
    }

    function startRecording(){
      if(!identity){ showIdentityOverlay(); return; }
      isRecording = true;
      getStream().then(function(stream){
        _doRecord(stream);
      }).catch(function(err){
        isRecording = false;
        console.warn('[MIC]', err);
        if(typeof showToast==='function') showToast('Micro non disponible', 'error');
      });
    }

    function stopRecording(send){
      if(!mediaRec || mediaRec.state==='inactive'){ _closeBar(); return; }
      cancelled = !send;
      _closeBar();
      mediaRec.stop();
    }

    function cancelRecording(){ stopRecording(false); }

    function _resetSwipeUI(){
      swipeStartX = null;
      swipeDeltaX = 0;
      micBtn.style.transform = '';
      if(recTrash) recTrash.classList.remove('danger');
      if(extremeTrash) extremeTrash.classList.remove('active');
    }

    function sendAudio(blob, duration){
      var s = yamGetUser ? yamGetUser() : null;
      var coupleId = s && s.couple_id ? s.couple_id : null;
      if(!coupleId){ console.error('[DM] sendAudio: couple_id manquant'); return; }
      var reader = new FileReader();
      // Vérification taille blob audio — 10 Mo max
      var MAX_AUDIO_BYTES = 10 * 1024 * 1024;
      if(blob.size > MAX_AUDIO_BYTES){
        if(typeof showToast === 'function') showToast('Vocal trop lourd (10 Mo max)', 'error', 3000);
        return;
      }
      var rep = _prendreReponse();
      reader.onloadend = function(){
        var b64 = reader.result.split(',')[1];
        var audioMime = blob.type || 'audio/webm';
        var tmpId  = 'tmp_' + Date.now();
        var tmpMsg = {
          id: tmpId, sender_role: identity,
          message_type: 'audio', audio_data: b64,
          audio_mime: audioMime, audio_duration: duration,
          text: '', seen: false, created_at: new Date().toISOString()
        };
        Object.assign(tmpMsg, rep);
        cache.push(tmpMsg);
        appendBubble(tmpMsg, cache.length-1, cache);
        scrollBottom(true);

        fetch(SB_URL + '/rest/v1/' + TABLE, {
          method: 'POST',
          headers: sb2Headers({'Prefer':'return=representation'}),
          body: JSON.stringify(Object.assign({
            couple_id: coupleId, sender_role: identity, sender_id: yamGetUser ? yamGetUser().id : null, text: '',
            message_type: 'audio', audio_data: b64,
            audio_mime: audioMime, audio_duration: Math.round(duration)
          }, rep))
        })
        .then(function(r){ return r.json(); })
        .then(function(rows){
          var real = Array.isArray(rows) ? rows[0] : null;
          if(real && real.id){
            for(var i=0;i<cache.length;i++){
              if(cache[i].id===tmpId){ cache[i]=real; break; }
            }
            // ✅ Fix — propager le vrai id dans tmpMsg (capturé par la closure du listener long-press)
            Object.assign(tmpMsg, real);
            var node = document.querySelector('[data-id="'+tmpId+'"]');
            if(node) node.dataset.id = real.id;
          }
          if(typeof window.yamPushNotify==='function'){
            var _me2 = (typeof yamGetUser==='function' && yamGetUser());
            var partnerName = (_me2 && _me2.pseudo)||(typeof v2GetPartnerPseudo==='function' && v2GetPartnerPseudo())||'Partenaire';
            var _vPush = { title: partnerName+' 🎙️', body:"T'a envoyé un message vocal", tag:'yam-message', data:{tab:'messages'} };
            window.yamPartnerOnlineCheck().then(function(online){
              if(!online) window.yamPushNotify(_vPush);
            });
          }
        })
        .catch(function(err){ console.error('[AUDIO SEND]', err); });
      };
      reader.readAsDataURL(blob);
    }

    var _swipeAtEnd = 0;
    var _holdTimer  = null;

    micBtn.addEventListener('touchstart', function(e){
      e.preventDefault();
      if(isLockRecording) return;
      var touch = e.touches[0];
      swipeStartX    = touch.clientX;
      swipeDeltaX    = 0;
      touchStartTime = Date.now();

      // Attendre TAP_MAX_MS avant de démarrer le hold
      // Si touchend arrive avant → tap → startLockRecording, jamais de _doRecord
      // Si le timer expire → hold confirmé → getUserMedia + _doRecord
      _holdTimer = setTimeout(function(){
        _holdTimer = null;
        if(swipeStartX === null || isLockRecording) return; // touchend déjà passé = tap
        getStream().then(function(stream){
          if(swipeStartX === null || isLockRecording) return; // touchend passé pendant getUserMedia
          cachedStream = stream;
          isRecording = true;
          _doRecord(stream);
        }).catch(function(err){
          isRecording = false;
          console.warn('[MIC]', err);
          if(typeof showToast==='function') showToast('Micro non disponible', 'error');
        });
      }, TAP_MAX_MS);

    }, {passive: false});

    micBtn.addEventListener('touchmove', function(e){
      if(swipeStartX === null) return;
      var touch = e.touches[0];
      var dx = touch.clientX - swipeStartX;
      if(dx > 0) dx = 0;
      swipeDeltaX = dx;
      var abs = Math.abs(dx);
      var danger  = abs >= SWIPE_WARN;
      var extreme = abs >= SWIPE_EXTREME;
      micBtn.classList.add('swiping');
      recBar.classList.add('swiping');
      micBtn.style.transform = 'translateX(' + Math.max(dx * 0.5, -SWIPE_CANCEL * 0.5) + 'px)';
      if(recTrash) recTrash.classList.toggle('danger', danger);
      recBar.classList.toggle('extreme', extreme);
      if(extremeTrash) extremeTrash.classList.toggle('active', extreme);
      micBtn.classList.toggle('extreme-hide', extreme);
    }, {passive: true});

    micBtn.addEventListener('touchend', function(){
      var elapsed = Date.now() - touchStartTime;
      var isTap   = elapsed < TAP_MAX_MS && Math.abs(swipeDeltaX) < 10;
      _swipeAtEnd = swipeDeltaX;
      swipeStartX = null;
      swipeDeltaX = 0;

      // Annuler le timer hold si le doigt est levé avant TAP_MAX_MS
      if(_holdTimer){ clearTimeout(_holdTimer); _holdTimer = null; }

      if(isLockRecording) return;

      if(isTap){
        // Tap pur — _doRecord n'a JAMAIS démarré (timer annulé)
        // Aucun MediaRecorder actif, aucun stream à gérer
        // Démarrer lock directement avec un getUserMedia frais
        startLockRecording();
        return;
      }

      // Hold — _doRecord tourne depuis TAP_MAX_MS → arrêter
      if(isRecording){
        if(Math.abs(_swipeAtEnd) >= SWIPE_CANCEL){
          cancelRecording();
        } else {
          stopRecording(true);
        }
      }
    }, {passive: true});

    micBtn.addEventListener('touchcancel', function(){ cancelRecording(); }, {passive:true});

    var desktopRec = false;
    micBtn.addEventListener('click', function(e){
      if(swipeStartX !== null) return;
      e.preventDefault();
      if(!desktopRec){ desktopRec = true; startLockRecording(); }
      else            { desktopRec = false; }
    });
    micBtn.addEventListener('touchend', function(){ desktopRec = false; }, {passive:true});

    // Exposer l'état lock pour que doSend() puisse le vérifier
    window._dmLockRecordingActive = function(){ return isLockRecording; };

    // Libérer le stream micro proprement à la fermeture du chat
    window._dmReleaseStream = function(){
      if(cachedStream){
        cachedStream.getTracks().forEach(function(t){ t.stop(); });
        cachedStream = null;
      }
    };

  })();

  function markSeen(id){
    if(!id || String(id).indexOf('tmp_') === 0) return;
    var _ms = yamGetUser ? yamGetUser() : null;
    var _mcid = _ms ? _ms.couple_id : null;
    if(!_mcid) return;
    var body = { seen: true };
    var cached = cache.find(function(m){ return m.id === id; });
    if(cached && cached.is_ephemeral && !cached.seen_at){
      var nowIso = new Date().toISOString();
      body.seen_at = nowIso;
      cached.seen_at = nowIso; // reflet local immédiat → l'indicateur peut s'afficher tout de suite
      var wrap = document.querySelector('[data-id="'+id+'"]');
      if(wrap) _dmShowEphemeralBadge(wrap);
    }
    fetch(SB_URL + '/rest/v1/' + TABLE + '?id=eq.' + id + '&couple_id=eq.' + _mcid, {
      method: 'PATCH',
      headers: sb2Headers({'Prefer':'return=minimal'}),
      body: JSON.stringify(body)
    }).then(function(){ if(window._checkUnread) window._checkUnread(); }).catch(function(){});
  }

  // Ajoute le petit badge "va disparaître" sur une bulle photo/vidéo déjà rendue
  function _dmShowEphemeralBadge(wrap){
    var inner = wrap.querySelector('.dm-photo-inner') || wrap.querySelector('.dm-video-inner');
    if(!inner || inner.querySelector('.dm-photo-ephemeral-badge')) return;
    var badge = document.createElement('div');
    badge.className = 'dm-photo-ephemeral-badge';
    badge.title = 'Ça va disparaître';
    badge.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/></svg>';
    inner.appendChild(badge);
  }

  // Convertit une bulle photo en bulle "Message supprimé" (partagé : sync serveur + expiration locale)
  function _dmConvertPhotoToDeletedBubble(msg){
    var wrap = document.querySelector('[data-id="'+msg.id+'"]');
    if(!wrap) return;
    var mineBubble = (msg.sender_role === identity);
    var deletedWrap = document.createElement('div');
    deletedWrap.className = 'dm-wrap' + (mineBubble ? ' mine' : '');
    deletedWrap.dataset.id = msg.id;
    var deletedBbl = document.createElement('div');
    deletedBbl.className = 'dm-bubble deleted';
    var deletedTxt = document.createElement('span');
    deletedTxt.className = 'dm-bubble-text';
    deletedTxt.textContent = 'Message supprimé';
    deletedBbl.appendChild(deletedTxt);
    deletedWrap.appendChild(deletedBbl);
    if(wrap.parentNode) wrap.parentNode.replaceChild(deletedWrap, wrap);
  }

  // Best-effort : supprime un fichier du Storage à partir de son URL publique
  function _dmDeleteStorageUrl(url){
    if(!url || url.indexOf('/storage/v1/object/public/images/') === -1) return;
    var storagePath = url.split('/storage/v1/object/public/images/')[1];
    if(!storagePath) return;
    // Endpoint de suppression groupée (attend un vrai corps JSON) plutôt que le
    // DELETE mono-fichier sans corps, qui se heurtait à "Body cannot be empty
    // when content-type is set to application/json" côté serveur Storage.
    fetch(SB_URL + '/storage/v1/object/images', {
      method: 'DELETE',
      headers: sb2Headers({'Content-Type': 'application/json'}),
      body: JSON.stringify({ prefixes: [storagePath] })
    }).then(function(r){
      if(!r.ok){
        r.text().then(function(t){
          console.error('[YAM STORAGE DELETE] échec', r.status, storagePath, t);
        });
      }
    }).catch(function(err){
      console.error('[YAM STORAGE DELETE] erreur réseau', storagePath, err);
    });
  }

  // Supprime définitivement une photo/vidéo éphémère expirée (vue depuis >10 min)
  function _dmExpireEphemeralPhoto(msg){
    var _es = yamGetUser ? yamGetUser() : null;
    var _ecid = _es ? _es.couple_id : null;
    if(!_ecid) return;
    msg.deleted = true; msg.text = 'Message supprimé';
    _dmConvertPhotoToDeletedBubble(msg);
    var patchBody = { deleted: true, photo_url: null };
    if(msg.message_type === 'video'){ patchBody.video_url = null; patchBody.poster_url = null; }
    fetch(SB_URL + '/rest/v1/' + TABLE + '?id=eq.' + msg.id + '&couple_id=eq.' + _ecid, {
      method: 'PATCH',
      headers: sb2Headers({'Prefer':'return=minimal'}),
      body: JSON.stringify(patchBody)
    }).catch(function(){});
    // Best-effort : supprime aussi le(s) fichier(s) du Storage
    _dmDeleteStorageUrl(msg.photo_url);
    _dmDeleteStorageUrl(msg.video_url);
    _dmDeleteStorageUrl(msg.poster_url);
  }

  var EPHEMERAL_MAX_MS = 10 * 60 * 1000; // 10 minutes max après visionnage

  // Vérifie le cache pour repérer les photos éphémères vues depuis plus de 10 min
  function _dmCheckEphemeralExpiry(){
    var now = Date.now();
    cache.forEach(function(m){
      if(!m.is_ephemeral || m.deleted || !m.seen_at) return;
      var seenTs = new Date(m.seen_at).getTime();
      if(!isNaN(seenTs) && (now - seenTs) >= EPHEMERAL_MAX_MS){
        _dmExpireEphemeralPhoto(m);
      }
    });
  }

  function updateSendBtn(){
    var v   = $('dmInput') ? $('dmInput').value.trim() : '';
    var btn = $('dmSendBtn');
    if(btn) btn.classList.toggle('ready', v.length > 0);
  }

  // force = true : message envoyé par moi / ouverture. Sinon on ne descend que si on est déjà en bas
  // (sinon on perd sa lecture ou sa correction en cours quand le partenaire écrit).
  function scrollBottom(force){
    var el = $('dmMessages');
    if(!el) return;
    var nearBottom = (el.scrollHeight - el.scrollTop - el.clientHeight) < 250;
    if(!force && (!nearBottom || _editState)) return;
    setTimeout(function(){ el.scrollTop = el.scrollHeight; }, 60);
  }

  /* ══ PREVIEW ACCUEIL ══ */
  // ✅ CORRECTION BUG #1f — loadHomePreview avec couple_id
  function loadHomePreview(){
    var s = yamGetUser ? yamGetUser() : null;
    var coupleId = s && s.couple_id ? s.couple_id : null;
    if(!coupleId) return;
    
    fetch(SB_URL + '/rest/v1/' + TABLE + '?couple_id=eq.' + coupleId + '&order=created_at.desc&limit=50&select=id,sender_role,sender_id,text,message_type,seen,created_at,reactions,deleted,audio_duration', {
      headers: sb2Headers()
    })
    .then(function(r){ return r.json(); })
    .then(function(rows){
      if(!Array.isArray(rows) || !rows.length){
        var p = $('dmHomePreview');
        if(p) p.textContent = 'Aucun message encore \u2728';
        return;
      }
      // Ignorer les messages supprimés pour le dernier message affiché
      var validRows = rows.filter(function(m){ return !m.deleted; });
      var last  = validRows.length ? validRows[0] : rows[0];
      // Compter uniquement les messages non-lus de l'autre personne (pas les siens) et non supprimés
      var myId = identity || (typeof getProfile === 'function' ? getProfile() : null);
      var other = myId === 'girl' ? 'boy' : (myId === 'boy' ? 'girl' : null);
      var unread = other
        ? rows.filter(function(m){ return !m.seen && m.sender_role === other && !m.deleted; }).length
        : 0; // si on ne connaît pas l'identité, on n'affiche rien plutôt que de compter faux

      var p = $('dmHomePreview');
      var t = $('dmHomeTime');
      var b = $('dmHomeBadge');

      if(p && last){
        var who = (typeof v2GetDisplayName==="function"?v2GetDisplayName(last.sender_role):(last.sender_role==="girl"?"Elle":"Lui"));
        var txt = last.deleted ? '🚫 Message supprimé' : (last.message_type === 'audio' ? '🎤 Vocal' : (last.message_type === 'photo' ? '📷 Photo' : (last.message_type === 'video' ? '🎥 Vidéo' : (last.text || ''))));
        if(txt.length > 34) txt = txt.slice(0,34) + '…';
        p.textContent = txt;
      }
      if(t){
        var d  = new Date(last.created_at);
        var now = new Date();
        var diff = (now - d) / 60000;
        if(diff < 1)       t.textContent = 'maintenant';
        else if(diff < 60) t.textContent = Math.floor(diff) + 'min';
        else               t.textContent = ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);
      }
      if(b){
        if(unread > 0){ b.textContent = unread; b.style.display = 'flex'; }
        else           { b.style.display = 'none'; }
      }

      // Badge + clignotement sur le cadenas de la nav principale
      var lockBtn   = document.getElementById('lockNavBtn');
      var lockBadge = document.getElementById('lockUnreadBadge');
      if (lockBtn && lockBadge) {
        if (unread > 0) {
          lockBadge.textContent = unread > 99 ? '99+' : unread;
          lockBadge.classList.add('visible');
          lockBtn.classList.add('has-unread');
        } else {
          lockBadge.classList.remove('visible');
          lockBtn.classList.remove('has-unread');
        }
      }
    })
    .catch(function(){});
  }

  /* ══ THÈME ══ */
  function syncTheme(){
    var light = document.body.classList.contains('light');
    var moon  = $('dmThemeIconMoon'), sun = $('dmThemeIconSun');
    if(moon) moon.style.display = light ? 'none' : '';
    if(sun)  sun.style.display  = light ? ''     : 'none';
  }
  syncTheme();
  var _origTheme = window.applyThemeToggle;
  window.applyThemeToggle = function(){
    if(_origTheme) _origTheme.apply(this, arguments);
    syncTheme();
  };

  /* ══ OPEN / CLOSE ══ */
  var _origOpen = window.openHiddenPage;
  window.openHiddenPage = function(){
    if(_origOpen) _origOpen.apply(this, arguments);
    syncTheme();
    var fb = document.getElementById('floatingThemeBtn');
    if(fb){ fb.style.opacity = '0'; fb.style.pointerEvents = 'none'; }
    var saved = getProfile();
    if(saved === 'girl' || saved === 'boy') identity = saved;
    attached = false;
    if(window._dmUpdateHeaderAvatars) window._dmUpdateHeaderAvatars();
    if(window._dmUpdateVP) window._dmUpdateVP();
    // Reset immédiat du badge visuel dès l'ouverture
    var lockBadge = document.getElementById('lockUnreadBadge');
    var lockBtn   = document.getElementById('lockNavBtn');
    if(lockBadge) lockBadge.classList.remove('visible');
    if(lockBtn)   lockBtn.classList.remove('has-unread');
    // Reset badge icône PWA systématiquement à l'ouverture du chat
    if(navigator.serviceWorker && navigator.serviceWorker.controller){
      if(window.yamClearAppBadge) window.yamClearAppBadge();
    }
    // Plus d'écran liste : l'ouverture du chat est faite par openHiddenPage (app-nav.js)
    // Re-poller le badge après que les markSeen soient partis en base
    setTimeout(function(){
      if(typeof window._checkUnread === 'function') window._checkUnread();
    }, 1500);
  };

  // ✅ FIX RT — Upgrade poll→Realtime si _yamRT devient dispo après le démarrage
  document.addEventListener('yam:rt_ready', function() {
    if (_rtChannel) return; // déjà connecté en Realtime
    var u = (typeof yamGetUser === 'function') ? yamGetUser() : null;
    var coupleId = u ? u.couple_id : null;
    if (!window._yamRT || !coupleId) return;
    // Si le poll tourne (chat ouvert en fallback), on switche vers Realtime
    if (pollId) { clearInterval(pollId); pollId = null; window._chatPollId = null; }
    _startRealtime(coupleId);
    yamLog('[RT] Messages upgradé poll→Realtime sur rt_ready');
  });

  var _origClose = window.closeHiddenPage;
  window.closeHiddenPage = function(){
    stopPoll();
    attached = false;
    // Libérer le stream micro pour que iOS n'affiche plus l'indicateur Dynamic Island
    if(window._dmReleaseStream) window._dmReleaseStream();
    // Retirer dm-chat-active — hiddenPage n'est plus actif
    document.body.classList.remove('dm-chat-active');
    var fb = document.getElementById('floatingThemeBtn');
    if(fb){ fb.style.opacity = ''; fb.style.pointerEvents = ''; }
    if(window._dmUpdateVP) window._dmUpdateVP();
    if(_origClose) _origClose.apply(this, arguments);
    // Dispatch event so nav can clean up messages active state
    document.dispatchEvent(new CustomEvent('hiddenPageClosed'));
  };

  // ── Fonctions brutes exposées pour applyState (History IIFE) ──
  // Ces versions font le travail visuel SANS pousser dans l'historique.
  window._dmRawOpen = function(){
    // Ouvre hiddenPage + setup de base, sans push
    var hp = document.getElementById('hiddenPage');
    if(hp) hp.classList.add('active');
    syncTheme();
    var fb = document.getElementById('floatingThemeBtn');
    if(fb){ fb.style.opacity = '0'; fb.style.pointerEvents = 'none'; }
    var saved = getProfile();
    if(saved === 'girl' || saved === 'boy') identity = saved;
    attached = false;
    if(window._dmUpdateVP) window._dmUpdateVP();
  };
  // Fonctions brutes — toutes redirigent vers les fonctions simplifiées
  window._dmRawShowHome = function(dir){ showConvScreen(dir); };
  window._dmRawShowConv = function(dir){ showConvScreen(dir); };
  window._dmRawShowChat = function(dir){
    var saved = getProfile();
    if(saved === 'girl' || saved === 'boy'){
      identity = saved;
      showScreen('chat', dir);
      startChat();
    }
  };

})();


/* ══════════════════════════════════════════
   BADGE NON-LUS — source unique (✅ #75 — migré depuis app-nous.js)
   checkUnread() = fonction canonique pour le badge nav Messages
   • Realtime connecté  → event-driven via callback INSERT canal 'dm'
   • Realtime absent    → fallback poll 8s
══════════════════════════════════════════ */
function _startLockBadgePolling(){
  var _prevUnreadCount = -1;

  function checkUnread(){
    var hiddenPage = document.getElementById('hiddenPage');
    var chatScreen = document.getElementById('dmChatScreen');
    if(hiddenPage && hiddenPage.classList.contains('active') && chatScreen && chatScreen.style.display !== 'none') return;
    var profile = (typeof getProfile === 'function') ? getProfile() : null;
    if(!profile) return;
    var other = profile === 'girl' ? 'boy' : 'girl';
    var coupleId = (typeof yamGetUser === 'function' && yamGetUser()) ? yamGetUser().couple_id : null;
    if(!coupleId || typeof SB_URL === 'undefined') return;
    fetch(SB_URL + '/rest/v1/dm_messages?couple_id=eq.' + coupleId + '&sender_role=eq.' + other + '&seen=eq.false&deleted=eq.false&order=created_at.desc&limit=99', {
      headers: (typeof sb2Headers === 'function') ? sb2Headers() : {'apikey': SB_ANON_KEY, 'Authorization': 'Bearer ' + SB_ANON_KEY}
    })
    .then(function(r){ return r.json(); })
    .then(function(rows){
      if(!Array.isArray(rows)) return;
      var unread = rows.length;
      var lockBtn   = document.getElementById('lockNavBtn');
      var lockBadge = document.getElementById('lockUnreadBadge');
      if(!lockBadge) return;
      if(unread > 0){
        lockBadge.textContent = unread > 99 ? '99+' : unread;
        lockBadge.classList.add('visible');
        if(lockBtn) lockBtn.classList.add('has-unread');
      } else {
        lockBadge.classList.remove('visible');
        if(lockBtn) lockBtn.classList.remove('has-unread');
      }
      _prevUnreadCount = unread;
    }).catch(function(){});
  }

  window._checkUnread = checkUnread;
  document.addEventListener('yam:reprise', checkUnread);

  // Démarrer le poll uniquement si Realtime absent
  var _unreadPollId = null;
  function _startPoll(){
    if(typeof SB_URL === 'undefined' || typeof sb2Headers === 'undefined'){
      setTimeout(_startPoll, 500); return;
    }
    checkUnread();
    // ✅ #75 — Si Realtime dm est SUBSCRIBED, le badge est mis à jour event-driven (callback INSERT)
    if(window._yamRTChannels && window._yamRTChannels['dm']) return;
    _unreadPollId = setInterval(checkUnread, 8000);
  }

  window._yamStopUnreadPoll = function(){
    if(_unreadPollId){ clearInterval(_unreadPollId); _unreadPollId = null; }
  };
  window._dmStopBadgePoll = window._yamStopUnreadPoll; // alias pour compatibilité #38

  document.addEventListener('hiddenPageClosed', function(){
    checkUnread();
    setTimeout(checkUnread, 800);
    setTimeout(checkUnread, 2000);
  });

  // ✅ #38 — Relancer après reconnexion
  document.addEventListener('yam:session_ready', function(){
    if(_unreadPollId) return; // déjà actif
    checkUnread();
    if(!(window._yamRTChannels && window._yamRTChannels['dm'])){
      _unreadPollId = setInterval(checkUnread, 8000);
    }
  });

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', function(){ setTimeout(_startPoll, 1500); });
  } else {
    setTimeout(_startPoll, 1500);
  }
}

_startLockBadgePolling();

