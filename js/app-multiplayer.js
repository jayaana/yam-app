// app-multiplayer.js — Moteur multijoueur partagé YAM
// Version 1.0 — Extrait de app-skyjo.js — Février 2026
// Dépendances (chargées avant) : app-core.js, app-account.js
// Globals utilisés : SB_URL, sb2Headers(), getProfile(), v2GetDisplayName(),
//                    _yamSlide(), showToast(), haptic()
//
// Fournit YAMMultiplayer.init({...}) — API générique pour tous les jeux multijoueur
// Utilisé par : app-skyjo.js (Skyjo), app-uno.js (futur Uno), etc.

/* ══════════════════════════════════════════════════════
   YAM MULTIPLAYER ENGINE — Moteur réseau temps réel
   Gère : présence, lobby, matchmaking, poll, saveState,
           abandon, reconnexion, modales génériques
══════════════════════════════════════════════════════ */
(function(){

  // ─── API publique ─────────────────────────────────────
  // Appelé par chaque jeu pour s'enregistrer auprès du moteur
  window.YAMMultiplayer = {

    /**
     * Initialise le moteur pour un jeu donné.
     * @param {object} config
     *   config.gameTable        {string}   — nom de la table Supabase des parties
     *   config.presenceTable    {string}   — nom de la table de présence
     *   config.abandonBtn       {string}   — id du bouton abandon (optionnel)
     *   config.buildInitialState {function} — retourne l'état JSON initial d'une nouvelle partie
     *   config.onMatchFound     {function(gameRow)} — appelé quand la partie commence
     *   config.onStateUpdate    {function(gameRow)} — appelé à chaque mise à jour d'état
     *   config.onOpponentOffline {function}  — appelé quand l'adversaire décroche (optionnel)
     *   config.onBothAbsent     {function}  — appelé après 40s d'absence des deux (optionnel)
     *   config.onAbandon        {function}  — appelé quand l'adversaire abandonne (optionnel)
     * @returns {object} handle — { saveState, enterLobby, stopAll, resetState, getGameId, getMe, getOther, showAlert, showChoice }
     */
    init: function(config) {
      return _createEngine(config);
    }
  };

  // ─── Fabrique d'instance moteur ──────────────────────
  function _createEngine(cfg) {

    var GAME_TABLE     = cfg.gameTable;
    var PRESENCE_TABLE = cfg.presenceTable;

    // ─── État interne ──────────────────────────────────
    var _gameId        = null;
    var _me            = null;   // 'girl' | 'boy'
    var _other         = null;
    var _gameState     = null;
    var _launched      = false;
    var _saving        = false;  // verrou pendant PATCH
    var _pendingState  = null;   // dernier state en attente si PATCH en cours
    var _actes         = [];     // actions en attente (act)

    var _presTimer     = null;
    var _lobbyTimer    = null;
    var _pollTimer     = null;
    var _rtChannel     = null;  // channel Realtime game state
    var _oppGoneTimer  = null;
    var OPP_GRACE_MS   = 20000;
    var _signes = window._mpSignes = window._mpSignes || {}; // dernier signe de vie envoyé, par table
    var _presenceActive = false; // verrou : bloque upsertPresence après stopAll/leave

    var _waitingForReconnect = false;
    var _reconnectTimer      = null;
    var _reconnectSeconds    = 0;
    var RECONNECT_GRACE_S    = 20;

    var _bothAbsentHandled = false;
    var BOTH_ABSENT_TIMEOUT_MS = cfg.bothAbsentTimeout || 40000;

    var _lastPresenceSent = 0;
    var _absenceStart     = 0;

    // ─── Helpers session ──────────────────────────────
    function _getCoupleId(){
      var s = yamGetUser ? {user: yamGetUser()} : null;
      return s && s.user ? s.user.couple_id : null;
    }

    // ─── Reset complet ────────────────────────────────
    function resetState(){
      _gameId  = null;
      _gameState = null;
      _launched  = false;
      _saving    = false;
      _pendingState = null;
      _actes = [];
      _bothAbsentHandled = false;
      _lastPresenceSent  = 0;
      _absenceStart      = 0;
      if(_oppGoneTimer){ clearTimeout(_oppGoneTimer);  _oppGoneTimer  = null; }
    }

    // ─── Stop tous les timers ─────────────────────────
    function stopAll(){
      _presenceActive = false;
      if(_presTimer)  { clearInterval(_presTimer);   _presTimer   = null; }
      if(_lobbyTimer) { clearInterval(_lobbyTimer);  _lobbyTimer  = null; }
      clearTimeout(_viteT); _viteT = null;
      if(_pollTimer)  { clearInterval(_pollTimer);   _pollTimer   = null; }
      if(_oppGoneTimer){ clearTimeout(_oppGoneTimer); _oppGoneTimer = null; }
      _stopRTChannel();
    }

    function stopPoll(){
      if(_pollTimer){ clearInterval(_pollTimer); _pollTimer = null; }
      _stopRTChannel();
    }

    // ─── Présence ─────────────────────────────────────
    function startPresence(){
      _presenceActive = true;
      upsertPresence();
      var interval = document.hidden ? 30000 : 4000;
      _presTimer = setInterval(upsertPresence, interval);
    }

    function _refreshPresenceRate(){
      if(!document.hidden && _presTimer){
        clearInterval(_presTimer); _presTimer = null;
        setTimeout(function(){
          if(!_me || !_presenceActive || _presTimer) return;
          upsertPresence();
          _presTimer = setInterval(upsertPresence, 4000);
        }, 3000);
      }
    }

    function upsertPresence(){
      if(!_presenceActive) return; // stopAll/leave a désactivé la présence
      if(!_me) return;
      if(document.hidden) return;
      _lastPresenceSent = _signes[PRESENCE_TABLE] = Date.now();
      var coupleId = _getCoupleId();
      if(!coupleId) return;
      var _presUid = yamGetUser ? yamGetUser().id : null;
      fetch(SB_URL+'/rest/v1/'+PRESENCE_TABLE+'?on_conflict=couple_id,role', {
        method:'POST',
        headers: sb2Headers({'Prefer':'resolution=merge-duplicates,return=minimal'}),
        body: JSON.stringify({role:_me, couple_id:coupleId, user_id:_presUid, last_seen:new Date().toISOString()})
      }).then(function(r){
        if(!r.ok) r.text().then(function(t){ console.error('[PRESENCE] upsert failed',r.status,PRESENCE_TABLE,t); });
      }).catch(function(e){ console.error('[PRESENCE] fetch error',PRESENCE_TABLE,e); });
    }

    function deletePresence(){
      if(!_me) return;
      var coupleId = _getCoupleId(), me = _me, t0 = Date.now();
      if(!coupleId) return;
      _effacerPresence(coupleId, me);
      // Un signe de vie déjà parti peut arriver après l'effacement : second passage, sauf si on est revenu entre-temps
      setTimeout(function(){ if((_signes[PRESENCE_TABLE]||0) <= t0) _effacerPresence(coupleId, me); }, 2500);
    }
    function _effacerPresence(coupleId, me){
      // 1) last_seen loin dans le passé : l'autre téléphone est prévenu par cet UPDATE (le DELETE filtré ne lui arrive pas)
      var url = SB_URL+'/rest/v1/'+PRESENCE_TABLE+'?couple_id=eq.'+coupleId+'&role=eq.'+me;
      fetch(url, {
        method:'PATCH', headers:sb2Headers({'Prefer':'return=minimal'}), keepalive:true,
        body: JSON.stringify({last_seen: new Date(Date.now() - 600000).toISOString()})
      }).catch(function(){}).then(function(){
        // 2) Puis DELETE, seulement si la ligne est toujours périmée (on a pu revenir)
        return fetch(url+'&last_seen=lt.'+encodeURIComponent(new Date(Date.now() - 300000).toISOString()), {
          method:'DELETE', headers:sb2Headers(), keepalive:true
        });
      }).catch(function(){});
    }

    // ─── Poll rates ───────────────────────────────────
    function refreshRates(){
      _refreshPollRate();
      _refreshPresenceRate();
    }

    function _refreshPollRate(){
      var newInterval = document.hidden ? 15000 : 2000;
      if(_pollTimer){ clearInterval(_pollTimer); _pollTimer = null; }
      if(!document.hidden && _launched){
        fetchState();
        _pollTimer = setInterval(fetchState, newInterval);
      }
    }

    // ─── Entrée dans l'app (après auth) ───────────────
    function enter(profile){
      _me    = profile || getProfile();
      _other = _me==='girl' ? 'boy' : 'girl';
      enterLobby();
    }

    // ─── Lobby ────────────────────────────────────────
    function enterLobby(){
      stopAll();
      resetState();
      _me    = _me || getProfile();
      _other = _me==='girl' ? 'boy' : 'girl';

      var coupleId = _getCoupleId();
      if(!coupleId){
        if(cfg.onError) cfg.onError('Session expirée — reconnectez-vous');
        return;
      }

      Promise.all([
        fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?couple_id=eq.'+coupleId+'&status=eq.playing&order=created_at.desc&limit=1&select=id,status,state,created_by,updated_at', {headers:sb2Headers()}).then(function(r){return r.json();}),
        fetch(SB_URL+'/rest/v1/'+PRESENCE_TABLE+'?couple_id=eq.'+coupleId+'&last_seen=gt.'+encodeURIComponent(new Date(Date.now() - 580000).toISOString())+'&select=role', {headers:sb2Headers()}).then(function(r){return r.json();})
      ])
      .then(function(results){
        var rows     = results[0];
        var presRows = results[1];
        var presenceEmpty = !Array.isArray(presRows) || presRows.length === 0;

        // Partie trop ancienne → considérée comme fantôme même si présence non vide
        var isStale = false;
        if(cfg.staleGameMinutes && Array.isArray(rows) && rows[0] && rows[0].updated_at){
          var ageMs = Date.now() - new Date(rows[0].updated_at).getTime();
          isStale = ageMs > cfg.staleGameMinutes * 60 * 1000;
        }

        if(Array.isArray(rows) && rows[0]){
          if(presenceEmpty || isStale || (rows[0].state && rows[0].state.abandoned===true)){
            // Partie fantôme → supprimer
            fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?id=eq.'+rows[0].id, {
              method:'DELETE', headers:sb2Headers()
            }).catch(function(){});
          } else {
            // Partie valide → rejoindre directement
            _gameId   = rows[0].id;
            _gameState = rows[0].state;
            _launched = true;
            startPresence();
            if(cfg.onMatchFound) cfg.onMatchFound(rows[0]);
            startPoll();
            return;
          }
        }
        // Salle d'attente
        if(cfg.lobbyInterval) startPresence();   // visible tout de suite, sans attendre le ménage
        cleanMyOldGames(function(){
          if(!cfg.lobbyInterval) startPresence();
          else if(!_presenceActive || _launched || _lobbyTimer) return;   // page quittée entre-temps (_presTimer est vide 3 s au retour au premier plan)
          startLobbyPoll();
        });
        if(cfg.onWaiting) cfg.onWaiting(_me, _other);
      })
      .catch(function(){
        cleanMyOldGames(function(){
          startPresence();
          startLobbyPoll();
        });
        if(cfg.onWaiting) cfg.onWaiting(_me, _other);
      });
    }

    function cleanMyOldGames(cb){
      var coupleId = _getCoupleId();
      if(!coupleId){ if(cb)cb(); return; }
      fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?couple_id=eq.'+coupleId+'&status=eq.waiting&created_by=eq.'+_me, {
        method:'DELETE', headers:sb2Headers()
      }).then(function(){ if(cb)cb(); }).catch(function(){ if(cb)cb(); });
    }

    // ─── Lobby Poll ───────────────────────────────────
    function startLobbyPoll(){
      lobbyTick();
      _lobbyTimer = setInterval(lobbyTick, cfg.lobbyInterval || 2500);
    }

    // Dès que les deux sont là, on enchaîne (350 ms) au lieu d'attendre le tour suivant ; limité, puis retour au rythme normal
    var _viteT = null, _rapides = 0, _attendu = 0, _sansPartie = 0, _creation = false;
    function _vite(){
      if(!cfg.lobbyInterval || _launched || _viteT || !_lobbyTimer || _rapides>=14) return;
      _viteT = setTimeout(function(){ _viteT=null; _rapides++; if(_lobbyTimer && !_launched && !document.hidden) lobbyTick(); }, 350);
    }
    // Appelé par le jeu quand l'autre vient de donner signe de vie par le canal direct
    function activerLobby(){
      if(!_lobbyTimer || _launched) return;
      if(Date.now()-_attendu<3000) return;
      _attendu = Date.now(); _rapides = 0; _vite();
    }

    function lobbyTick(){
      if(_launched){ stopAll(); return; }

      if(_gameId){
        fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?id=eq.'+_gameId+'&select=id,status,state,created_by', {headers:sb2Headers()})
        .then(function(r){return r.json();})
        .then(function(rows){
          if(_launched) return;
          if(!Array.isArray(rows)) return;
          if(!rows[0]){ if(cfg.lobbyInterval) _gameId = null; return; }   // partie supprimée : on en refera une
          if(rows[0].status==='playing') launchGame(rows[0]);
          if(cfg.onLobbyTick && !cfg.lobbyInterval) cfg.onLobbyTick(true, true);
        }).catch(function(){});
        if(!cfg.lobbyInterval) return;   // avec lobbyInterval, la présence est revérifiée : l'autre a pu repartir
      }

      var coupleId = _getCoupleId();
      if(!coupleId) return;
      fetch(SB_URL+'/rest/v1/'+PRESENCE_TABLE+'?couple_id=eq.'+coupleId+'&select=role,last_seen', {headers:sb2Headers()})
      .then(function(r){return r.json();})
      .then(function(rows){
        if(_launched) return;
        if(!Array.isArray(rows)) return;
        var now = Date.now();
        var girlOk=false, boyOk=false;
        rows.forEach(function(row){
          if(now - new Date(row.last_seen).getTime() < 10000){
            if(row.role==='girl') girlOk=true;
            if(row.role==='boy')  boyOk=true;
          }
        });
        if(cfg.onLobbyTick) cfg.onLobbyTick(girlOk, boyOk);
        if(cfg.lobbyInterval){
          var deux = _me==='girl' ? boyOk : girlOk;   // ma propre présence peut ne pas être encore écrite
          if(deux || Date.now()-_attendu<3000) _vite();
          if(!deux){ _sansPartie = 0; if(Date.now()-_attendu>=3000) _rapides = 0; }
          if(deux && !_gameId) doMatchmaking();
          return;
        }
        if(girlOk && boyOk && !_gameId) doMatchmaking();
      }).catch(function(){});
    }

    // ─── Matchmaking ──────────────────────────────────
    function doMatchmaking(){
      if(_launched) return;
      var coupleId = _getCoupleId();
      if(!coupleId) return;

      fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?couple_id=eq.'+coupleId+'&status=in.(waiting,playing)&order=created_at.desc&limit=1&select=id,status,state,created_by', {headers:sb2Headers()})
      .then(function(r){return r.json();})
      .then(function(rows){
        if(_launched) return;
        var game = Array.isArray(rows) && rows.length>0 ? rows[0] : null;

        if(game && game.status==='playing'){
          _gameId = game.id;
          launchGame(game);
          return;
        }
        if(game && game.status==='waiting'){
          if(game.created_by===_me){
            _gameId = game.id;
            return;
          } else {
            _gameId = game.id;
            fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?id=eq.'+game.id+'&status=eq.waiting', {
              method:'PATCH',
              headers: sb2Headers({'Prefer':'return=representation'}),
              body: JSON.stringify({status:'playing'})
            })
            .then(function(r){return r.json();})
            .then(function(updated){
              if(_launched) return;
              if(!Array.isArray(updated)||!updated[0]) return;
              launchGame(updated[0]);
            }).catch(function(){});
            return;
          }
        }
        // Avec lobbyInterval, un seul des deux crée en priorité : jamais deux parties à la fois
        if(game) return;
        if(!_sansPartie) _sansPartie = Date.now();
        if(!cfg.lobbyInterval || _me==='girl' || Date.now()-_sansPartie>4500) createNewGame();
      }).catch(function(){});
    }

    function createNewGame(){
      if(_launched||_gameId||_creation) return;
      var coupleId = _getCoupleId();
      if(!coupleId) return;
      _creation = true;
      var initialState = cfg.buildInitialState ? cfg.buildInitialState() : {};
      fetch(SB_URL+'/rest/v1/'+GAME_TABLE, {
        method:'POST',
        headers: sb2Headers({'Prefer':'return=representation'}),
        body: JSON.stringify({couple_id:coupleId, status:'waiting', created_by:_me, state:initialState})
      })
      .then(function(r){return r.json();})
      .then(function(rows){
        _creation = false;
        if(Array.isArray(rows) && rows[0] && !_launched) _gameId = rows[0].id;
      }).catch(function(){ _creation = false; });
    }

    // ─── Lancement en jeu ─────────────────────────────
    function launchGame(gameRow){
      if(_launched) return;
      _launched = true;
      _gameId   = gameRow.id;
      _gameState = gameRow.state;
      if(_lobbyTimer){ clearInterval(_lobbyTimer); _lobbyTimer = null; }
      if(_pollTimer)  { clearInterval(_pollTimer);  _pollTimer  = null; }
      if(!_presTimer){ upsertPresence(); _presTimer = setInterval(upsertPresence, 4000); }
      if(cfg.onMatchFound) cfg.onMatchFound(gameRow);
      startPoll();
    }

    // ─── Poll état jeu ────────────────────────────────
    function startPoll(){
      if(_pollTimer){ clearInterval(_pollTimer); _pollTimer = null; }
      var interval = document.hidden ? 15000 : 2000;
      _pollTimer = setInterval(fetchState, interval);
      _startRTChannel();
    }

    function _startRTChannel(){
      if(!_gameId || _rtChannel) return;
      if(!window._yamRT){
        // _yamRT pas encore prêt — réessayer dans 1s
        setTimeout(_startRTChannel, 1000);
        return;
      }
      _rtChannel = window._yamRT
        .channel('game_state_' + _gameId)
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: GAME_TABLE,
          filter: 'id=eq.' + _gameId
        }, function(){
          if(!_saving) fetchState();
        })
        .subscribe(function(status){
          yamLog('[RT] game_state ' + _gameId + ' ' + status);
          if (status === 'SUBSCRIBED') console.warn('[RT] ✅ game_state ' + _gameId + ' connecté — Realtime actif');
          else if (['CHANNEL_ERROR','TIMED_OUT','CLOSED'].indexOf(status) !== -1) console.warn('[RT] ⚠️ game_state ' + _gameId + ' ' + status + ' — fallback poll');
          if(status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED'){
            _rtChannel = null;
            if(window._yamRTChannels) delete window._yamRTChannels['game_state_' + _gameId];
          }
        });
      if(window._yamRTChannels) window._yamRTChannels['game_state_' + _gameId] = _rtChannel;
    }

    function _stopRTChannel(){
      if(_rtChannel){
        try{ if(window._yamRT) window._yamRT.removeChannel(_rtChannel); }catch(e){}
        if(window._yamRTChannels) delete window._yamRTChannels['game_state_' + _gameId];
        _rtChannel = null;
      }
    }

    function fetchState(){
      if(!_gameId || _saving) return;
      var oppKey   = _me==='girl' ? 'boy' : 'girl';
      var coupleId = _getCoupleId();
      if(!coupleId) return;

      Promise.all([
        fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?id=eq.'+_gameId+'&select=id,status,state,created_by', {headers:sb2Headers()}).then(function(r){return r.json();}),
        fetch(SB_URL+'/rest/v1/'+PRESENCE_TABLE+'?couple_id=eq.'+coupleId+'&select=role,last_seen', {headers:sb2Headers()}).then(function(r){return r.json();})
      ])
      .then(function(results){
        if(_saving) return;
        var rows    = results[0];
        var allPres = results[1];
        var presRows  = Array.isArray(allPres) ? allPres.filter(function(p){ return p.role===oppKey; }) : [];
        var myPresRows= Array.isArray(allPres) ? allPres.filter(function(p){ return p.role===_me;    }) : [];

        // Notifier le jeu de la présence adversaire
        var isOnline = presRows[0] && (Date.now() - new Date(presRows[0].last_seen).getTime()) < 15000;
        if(cfg.onPresenceUpdate) cfg.onPresenceUpdate(isOnline);

        // ── Les DEUX joueurs absents depuis +40s ──────────
        var now = Date.now();
        var myLastSeen  = myPresRows[0]  ? now - new Date(myPresRows[0].last_seen).getTime()  : 99999999;
        var oppLastSeen = presRows[0]    ? now - new Date(presRows[0].last_seen).getTime()    : 99999999;
        var bothAbsent  = myLastSeen > BOTH_ABSENT_TIMEOUT_MS && oppLastSeen > BOTH_ABSENT_TIMEOUT_MS;

        if(bothAbsent && !_bothAbsentHandled && _launched){
          _bothAbsentHandled = true;
          stopAll();
          var gid = _gameId;
          resetState();
          if(gid){
            fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?id=eq.'+gid, {method:'DELETE', headers:sb2Headers()}).catch(function(){});
          }
          fetch(SB_URL+'/rest/v1/'+PRESENCE_TABLE+'?couple_id=eq.'+coupleId, {method:'DELETE', headers:sb2Headers()}).catch(function(){});
          if(cfg.onBothAbsent){
            cfg.onBothAbsent();
          } else {
            showAlert('⏱️', 'Partie expirée — les deux joueurs étaient absents', function(){
              _bothAbsentHandled = false;
              // Laisser le jeu gerer la fermeture via onLeave plutot que enterLobby() direct
              _doLeave();
            });
          }
          return;
        }

        // ── Adversaire hors-ligne : timer de grâce ────────
        if(!isOnline && !_waitingForReconnect && !_oppGoneTimer &&
           !document.getElementById(cfg.waitModalId||'yamWaitModal') &&
           !document.getElementById(cfg.countdownModalId||'yamCountdownModal')){
          _oppGoneTimer = setTimeout(function(){
            _oppGoneTimer = null;
            if(!_launched || _waitingForReconnect) return;
            if(document.getElementById(cfg.waitModalId||'yamWaitModal') ||
               document.getElementById(cfg.countdownModalId||'yamCountdownModal')) return;
            var oppName = (typeof v2GetDisplayName==='function' ? v2GetDisplayName(_me==='girl'?'boy':'girl') : (_me==='girl'?'Lui':'Elle'));
            if(cfg.onOpponentOffline){
              cfg.onOpponentOffline(oppName);
            } else {
              showChoice(
                '😔', oppName+' est déconnecté(e)',
                'Connexion perdue. Tu peux attendre son retour ou quitter la partie.',
                'Attendre', function(){ _waitingForReconnect = true; startPoll(); startReconnectWait(); },
                'Quitter',  function(){ _waitingForReconnect = false; _doLeave(); }
              );
            }
          }, OPP_GRACE_MS);
        }

        // ── Adversaire revenu ─────────────────────────────
        if(isOnline && _oppGoneTimer && !_waitingForReconnect){
          clearTimeout(_oppGoneTimer);
          _oppGoneTimer = null;
        }

        // ── Abandon volontaire de l'adversaire ────────────
        if(Array.isArray(rows) && rows[0] && rows[0].state && rows[0].state.abandoned===true){
          stopPoll();
          stopReconnectWait();
          _waitingForReconnect = false;
          if(_oppGoneTimer){ clearTimeout(_oppGoneTimer); _oppGoneTimer=null; }
          var wm = document.getElementById(cfg.countdownModalId||'yamCountdownModal') ||
                   document.getElementById(cfg.waitModalId||'yamWaitModal');
          if(wm) document.body.removeChild(wm);
          resetState();
          if(cfg.onAbandon){
            cfg.onAbandon();
          } else {
            showAlert('🏳️', 'Partie abandonnée', function(){ enterLobby(); });
          }
          return;
        }

        // ── Partie introuvable ────────────────────────────
        if(!Array.isArray(rows)||!rows[0]){
          if(_waitingForReconnect) return;
          if(cfg.onGone && Array.isArray(rows) && _launched) cfg.onGone();
          return;
        }

        // ── Reprendre après reconnexion ───────────────────
        if(_waitingForReconnect){
          if(!isOnline) return;
          _waitingForReconnect = false;
          stopReconnectWait();
          var wb = document.getElementById(cfg.countdownModalId||'yamCountdownModal');
          if(wb) document.body.removeChild(wb);
        }

        // ── Notifier le jeu ───────────────────────────────
        if(rows[0] && rows[0].state){
          // Lecture partie avant ma dernière écriture : trop vieille, ignorée
          if(_gameState && _gameState.seq && rows[0].state.seq < _gameState.seq) return;
          _gameState = rows[0].state;
        }
        if(cfg.onStateUpdate) cfg.onStateUpdate(rows[0]);
      }).catch(function(){});
    }

    // ─── saveState ────────────────────────────────────
    // Si un PATCH est déjà en cours, on mémorise le dernier state
    // demandé dans _pendingState et on l'envoie dès que le PATCH
    // en cours se termine — ainsi aucun état n'est jamais perdu.
    function saveState(ns){
      if(!_gameId) return;
      _gameState = ns;
      if(_saving){
        _pendingState = ns;  // on garde seulement le plus récent
        return;
      }
      _doSave(ns);
    }

    function _doSave(ns){
      _saving = true;
      fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?id=eq.'+_gameId, {
        method:'PATCH',
        headers: sb2Headers({'Prefer':'return=representation'}),
        body: JSON.stringify({state:ns})
      })
      .then(function(r){
        if(!r.ok){ r.text().then(function(t){ console.error('[MULTIPLAYER] saveState error:', t); }); return null; }
        return r.json();
      })
      .then(function(rows){
        _saving = false;
        if(rows && Array.isArray(rows) && rows[0]){
          if(cfg.onStateUpdate) cfg.onStateUpdate(rows[0]);
        }
        // S'il y a un state en attente, l'envoyer maintenant
        if(_pendingState !== null){
          var next = _pendingState;
          _pendingState = null;
          _gameState = next;
          _doSave(next);
        }
      })
      .catch(function(e){
        _saving = false;
        console.error('[MULTIPLAYER] saveState err', e);
        // Même en cas d'erreur, tenter le state en attente
        if(_pendingState !== null){
          var next = _pendingState;
          _pendingState = null;
          _gameState = next;
          _doSave(next);
        }
      });
    }

    // ─── act : action sûre ────────────────────────────
    // fn(copie de l'état) renvoie le nouvel état, ou null si l'action n'est plus possible.
    // L'écriture n'est acceptée que si personne n'a écrit entre-temps (state.seq) ;
    // sinon on relit et on rejoue fn sur l'état à jour : aucun coup n'est jamais effacé.
    // Réservé aux jeux dont l'état porte un numéro « seq ».
    function act(fn, cb){
      if(!_gameId) return;
      if(_saving){ _actes.push([fn,cb]); return; }
      _essai(fn, cb, 0);
    }
    function _acteSuivant(){
      _saving = false;
      var a = _actes.shift();
      if(a) _essai(a[0], a[1], 0);
    }
    function _essai(fn, cb, n){
      var gid = _gameId, base = _gameState;
      var ns = base ? fn(JSON.parse(JSON.stringify(base))) : null;
      if(!ns){ _acteSuivant(); return; }
      ns.seq = (base.seq||0)+1;
      ns.sig = _me+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
      _gameState = ns; _saving = true;
      if(cfg.onStateUpdate) cfg.onStateUpdate({id:gid, state:ns});
      function relire(){
        return fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?id=eq.'+gid+'&select=id,status,state', {headers:sb2Headers()})
        .then(function(r){ if(!r.ok) throw new Error('lecture '+r.status); return r.json(); })
        .then(function(rows){
          if(gid!==_gameId) return;
          if(!rows[0]){ _saving=false; _actes=[]; if(cfg.onGone) cfg.onGone(); return; }
          var st = rows[0].state;
          if(st.sig===ns.sig){ fini(); return; }          // l'écriture était bien passée
          _gameState = st;
          if(cfg.onStateUpdate) cfg.onStateUpdate(rows[0]);
          if(st.abandoned){ _saving=false; _actes=[]; fetchState(); return; }
          if(n>=6){ _acteSuivant(); return; }
          _saving = false; _essai(fn, cb, n+1);
        });
      }
      function fini(){ if(cb) cb(ns); _acteSuivant(); }
      function rate(){
        if(gid!==_gameId) return;
        setTimeout(function(){ if(gid===_gameId) relire().catch(rate); }, 1200);
      }
      fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?id=eq.'+gid+'&state-%3E%3Eseq=eq.'+(base.seq||0), {
        method:'PATCH',
        headers: sb2Headers({'Prefer':'return=representation'}),
        body: JSON.stringify({state:ns})
      })
      .then(function(r){ if(!r.ok) throw new Error('ecriture '+r.status); return r.json(); })
      .then(function(rows){
        if(gid!==_gameId) return;
        if(rows[0]){ fini(); return; }
        return relire();
      })
      .catch(rate);
    }

    // ─── Abandon volontaire ───────────────────────────
    function abandon(onConfirm){
      showChoice(
        '🏳️', 'Abandonner ?', 'La partie sera supprimée, l\'autre joueur en sera informé.',
        'Annuler', null,
        'Confirmer', function(){ abandonNow(onConfirm); }
      );
    }
    function abandonNow(onConfirm){
      stopAll(); stopReconnectWait(); _waitingForReconnect = false;
      deletePresence();
      if(_gameId){
        var gid = _gameId;
        // Écrire abandoned:true dans le state JSON — status n'accepte que waiting/playing
        // Le Realtime notifie l'adversaire instantanément via l'UPDATE
        var abandonedState = Object.assign({}, _gameState||{}, {abandoned:true, abandonedBy:_me});
        if(abandonedState.seq) abandonedState.seq++;   // fait échouer un coup joué au même instant (act)
        fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?id=eq.'+gid, {
          method:'PATCH',
          headers: sb2Headers({'Prefer':'return=minimal'}),
          body: JSON.stringify({state: abandonedState})
        }).catch(function(){});
        // Supprimer après 5s — l'adversaire reçoit le Realtime bien avant
        setTimeout(function(){
          fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?id=eq.'+gid, {method:'DELETE', headers:sb2Headers()}).catch(function(){});
        }, 5000);
      }
      resetState();
      if(onConfirm) onConfirm();
      else _doLeave();
    }

    // ─── Quitter proprement ───────────────────────────
    function leave(){
      _presenceActive = false; // couper AVANT deletePresence pour éviter un heartbeat parasite
      stopAll(); stopReconnectWait(); _waitingForReconnect = false;
      deletePresence();
      if(_gameId && cfg.deleteOnLeave){
        fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?id=eq.'+_gameId+'&status=eq.waiting', {
          method:'DELETE', headers:sb2Headers()
        }).catch(function(){});
      }
      resetState();
    }

    // ─── Fin de partie : suppression inconditionnelle ─────────────────────
    // A appeler UNIQUEMENT quand la partie est vraiment terminee (winner connu).
    // Contrairement a leave(), supprime la partie quel que soit son status (playing ou waiting).
    // Ne pas appeler lors d'un retour temporaire (bouton retour) car cela detruirait
    // la mecanique de reconnexion (adversaire qui attend 20s).
    function deleteGame(){
      if(!_gameId) return;
      var gid = _gameId;
      fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?id=eq.'+gid, {
        method:'DELETE', headers:sb2Headers()
      }).catch(function(){});
    }

    function _doLeave(){
      leave();
      if(cfg.onLeave) cfg.onLeave();
    }

    // ─── Reconnexion (compte à rebours) ──────────────
    function startReconnectWait(){
      _reconnectSeconds = RECONNECT_GRACE_S;
      _showCountdownModal(_reconnectSeconds);
      _reconnectTimer = setInterval(function(){
        _reconnectSeconds--;
        var el = document.getElementById('yamCountdownLabel');
        if(el) el.textContent = 'Retour en jeu dans : '+_reconnectSeconds+'s…';
        if(_reconnectSeconds <= 0){
          stopReconnectWait();
          _waitingForReconnect = false;
          stopAll();
          var gid = _gameId;
          var wb  = document.getElementById(cfg.countdownModalId||'yamCountdownModal');
          if(wb) document.body.removeChild(wb);
          resetState();
          if(gid){
            fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?id=eq.'+gid, {method:'DELETE', headers:sb2Headers()}).catch(function(){});
          }
          showAlert('⏰', 'Temps écoulé — Partie terminée', function(){
            if(cfg.onReconnectTimeout) cfg.onReconnectTimeout();
            else enterLobby();
          });
        }
      }, 1000);
    }

    function stopReconnectWait(){
      if(_reconnectTimer){ clearInterval(_reconnectTimer); _reconnectTimer = null; }
    }

    function _showCountdownModal(seconds){
      var modalId = cfg.countdownModalId || 'yamCountdownModal';
      var old = document.getElementById(modalId);
      if(old) document.body.removeChild(old);

      var overlay = document.createElement('div');
      overlay.id  = modalId;
      overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.72);z-index:1200;display:flex;align-items:center;justify-content:center;padding:24px';

      var box = document.createElement('div');
      box.style.cssText = 'background:var(--s1);border:1px solid var(--border);border-radius:16px;padding:24px 20px;max-width:300px;width:100%;text-align:center;font-family:DM Sans,sans-serif';

      var emojiEl = document.createElement('div'); emojiEl.textContent = '⏳';
      emojiEl.style.cssText = 'font-size:32px;margin-bottom:8px'; box.appendChild(emojiEl);

      var titleEl = document.createElement('div'); titleEl.textContent = 'En attente…';
      titleEl.style.cssText = 'font-size:16px;font-weight:700;color:var(--text);margin-bottom:6px'; box.appendChild(titleEl);

      var countEl = document.createElement('div');
      countEl.id  = 'yamCountdownLabel';
      countEl.textContent = 'Retour en jeu dans : '+seconds+'s…';
      countEl.style.cssText = 'font-size:13px;color:var(--muted);margin-bottom:18px;line-height:1.5'; box.appendChild(countEl);

      var btn = document.createElement('button');
      btn.textContent = 'Abandonner';
      btn.style.cssText = 'padding:10px 24px;background:rgba(239,83,80,0.12);color:#ef5350;border:1px solid rgba(239,83,80,0.35);border-radius:50px;font-size:13px;font-weight:700;font-family:DM Sans,sans-serif;cursor:pointer';
      btn.onclick = function(){
        stopReconnectWait(); _waitingForReconnect = false; stopAll();
        var gid = _gameId;
        document.body.removeChild(overlay);
        resetState();
        if(gid){ fetch(SB_URL+'/rest/v1/'+GAME_TABLE+'?id=eq.'+gid, {method:'DELETE', headers:sb2Headers()}).catch(function(){}); }
        if(cfg.onLeave) cfg.onLeave();
      };
      box.appendChild(btn);
      overlay.appendChild(box);
      document.body.appendChild(overlay);
    }

    // ─── Modales génériques ───────────────────────────
    function showAlert(emojiOrMsg, titleOrCb, cb){
      var emoji, title, callback;
      if(typeof titleOrCb==='function' || titleOrCb==null){
        var parts = emojiOrMsg.split(' ');
        emoji = parts[0]; title = parts.slice(1).join(' '); callback = titleOrCb;
      } else {
        emoji = emojiOrMsg; title = titleOrCb; callback = cb;
      }
      _buildModal(emoji, title, '', [{label:'OK', primary:true, action:callback}]);
    }

    function showChoice(emoji, title, subtitle, btnA, cbA, btnB, cbB){
      _buildModal(emoji, title, subtitle, [
        {label:btnA, primary:false, action:cbA},
        {label:btnB, primary:false, danger:true, action:cbB}
      ]);
    }

    function _buildModal(emoji, title, subtitle, buttons){
      var modalId = cfg.waitModalId || 'yamWaitModal';
      var overlay = document.createElement('div');
      overlay.id  = modalId;
      overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.72);z-index:1200;display:flex;align-items:center;justify-content:center;padding:24px';

      var box = document.createElement('div');
      box.style.cssText = 'background:var(--s1);border:1px solid var(--border);border-radius:16px;padding:24px 20px;max-width:300px;width:100%;text-align:center;font-family:DM Sans,sans-serif';

      var emojiEl = document.createElement('div'); emojiEl.textContent = emoji;
      emojiEl.style.cssText = 'font-size:32px;margin-bottom:8px'; box.appendChild(emojiEl);

      var titleEl = document.createElement('div'); titleEl.textContent = title;
      titleEl.style.cssText = 'font-size:16px;font-weight:700;color:var(--text);margin-bottom:6px'; box.appendChild(titleEl);

      if(subtitle){
        var subEl = document.createElement('div'); subEl.textContent = subtitle;
        subEl.style.cssText = 'font-size:12px;color:var(--muted);margin-bottom:6px;line-height:1.5'; box.appendChild(subEl);
      }

      var timerEl = document.createElement('div');
      timerEl.id  = 'yamWaitModalTimer';
      timerEl.style.cssText = 'font-size:11px;color:var(--muted);margin-bottom:18px;min-height:16px'; box.appendChild(timerEl);

      var row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:10px;justify-content:center';
      buttons.forEach(function(b){
        var btn = document.createElement('button');
        btn.textContent = b.label;
        var bg     = b.primary ? 'var(--green)' : b.danger ? 'rgba(239,83,80,0.12)' : 'var(--s2)';
        var col    = b.primary ? '#000' : b.danger ? '#ef5350' : 'var(--text)';
        var border = b.danger  ? '1px solid rgba(239,83,80,0.35)' : '1px solid var(--border)';
        btn.style.cssText = 'flex:1;padding:10px 0;background:'+bg+';color:'+col+';font-weight:700;font-size:13px;font-family:DM Sans,sans-serif;border:'+border+';border-radius:50px;cursor:pointer';
        btn.onclick = function(){ document.body.removeChild(overlay); if(b.action) b.action(); };
        row.appendChild(btn);
      });
      box.appendChild(row);
      overlay.appendChild(box);
      document.body.appendChild(overlay);
    }

    // ─── Expose interne (pour bg-pause) ───────────────
    function markAbsence(){ if(_launched && _absenceStart===0) _absenceStart = Date.now(); }

    // ─── Handle public ────────────────────────────────
    return {
      enter:          enter,
      enterLobby:     enterLobby,
      saveState:      saveState,
      act:            act,
      abandonNow:     abandonNow,
      activerLobby:   activerLobby,
      startPoll:      startPoll,
      stopAll:        stopAll,
      stopPoll:       stopPoll,
      resetState:     resetState,
      leave:          leave,
      abandon:        abandon,
      deletePresence: deletePresence,
      upsertPresence: upsertPresence,
      refreshRates:   refreshRates,
      markAbsence:    markAbsence,
      showAlert:      showAlert,
      showChoice:     showChoice,
      getGameId:      function(){ return _gameId; },
      getMe:          function(){ return _me; },
      getOther:       function(){ return _other; },
      getGameState:   function(){ return _gameState; },
      deleteGame:     deleteGame,
      isSaving:       function(){ return _saving; },
      isLaunched:     function(){ return _launched; },
      startReconnectWait: function(){ _waitingForReconnect = true; startPoll(); startReconnectWait(); }
    };
  }

})();
