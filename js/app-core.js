// ═══════════════════════════════════════════════════════════════════
// app-core-v3.js — YAM v3
// Supabase Auth natif · JWT · RLS via auth.uid() · Realtime propre
// Remplace complètement app-core.js (auth UUID custom supprimé)
// ═══════════════════════════════════════════════════════════════════

// ── Configuration Supabase ───────────────────────────────────────
var SB_URL       = 'https://jstiwtbgkbedtldqjdhp.supabase.co';
var SB_ANON_KEY  = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpzdGl3dGJna2JlZHRsZHFqZGhwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE4OTI1NTgsImV4cCI6MjA4NzQ2ODU1OH0.3W1u55aIakQxW5EyF0Sahc6Pjak1JqWhcX1ZifePH98';
var SB_EDGE_AUTH = SB_URL + '/functions/v1/auth-v3';
var SB_EDGE_PUSH = SB_URL + '/functions/v1/push-notify';

// ── Clé localStorage ─────────────────────────────────────────────
var YAM_SESSION_KEY = 'yam_session_v3';

// ── Debug ─────────────────────────────────────────────────────────
window._YAM_DEBUG = false;
window.yamLog = function() { if (window._YAM_DEBUG) console.log.apply(console, arguments); };

// ── Realtime ──────────────────────────────────────────────────────
window._yamRT         = null;
window._yamRTChannels = {};


// ═════════════════════════════════════════════════════════════════
// SESSION — Supabase Auth natif (JWT + refresh_token)
// ═════════════════════════════════════════════════════════════════

// Sauvegarde la session complète en localStorage
function yamSaveSession(data) {
  localStorage.setItem(YAM_SESSION_KEY, JSON.stringify({
    access_token:  data.access_token,
    refresh_token: data.refresh_token,
    expires_at:    data.expires_at,
    user:          data.user,
  }));
}

// Charge la session depuis localStorage
function yamLoadSession() {
  try {
    var s = JSON.parse(localStorage.getItem(YAM_SESSION_KEY) || 'null');
    if (s && s.access_token && s.user) return s;
  } catch (e) {}
  return null;
}

// Retourne true si le JWT est expiré (avec 60s de marge)
function _jwtExpired(session) {
  if (!session || !session.expires_at) return true;
  return new Date(session.expires_at * 1000) < new Date(Date.now() + 60000);
}

// Rafraîchit le JWT via le refresh_token si nécessaire
// Retourne la session fraîche, ou null (réseau coupé : on reste connecté et on réessaie ;
// refus réel du serveur : déconnexion). Un seul renouvellement à la fois.
var _refreshEnCours = null, _refreshRetry = null;

function yamRefreshIfNeeded() {
  var s = yamLoadSession();
  if (!s) return Promise.resolve(null);
  if (!_jwtExpired(s)) return Promise.resolve(s);
  if (!_refreshEnCours) {
    _refreshEnCours = _yamRefresh(s).then(function(r) { _refreshEnCours = null; return r; });
  }
  return _refreshEnCours;
}

function _refreshPlusTard() {
  clearTimeout(_refreshRetry);
  _refreshRetry = setTimeout(function() { if (!document.hidden) yamRefreshIfNeeded(); }, 10000);
  return null;
}

async function _yamRefresh(s) {
  if (!s.refresh_token) { _yamHandleExpiredSession(); return null; }
  var ctl = new AbortController();
  var limite = setTimeout(function() { ctl.abort(); }, 15000);
  try {
    var res = await fetch(SB_EDGE_AUTH, {
      method: 'POST', signal: ctl.signal,
      headers: {
        'Content-Type':  'application/json',
        'Authorization': 'Bearer ' + SB_ANON_KEY,
      },
      body: JSON.stringify({ action: 'refresh_token', refresh_token: s.refresh_token }),
    });
    var data = await res.json().catch(function() { return {}; });
    // Session changée entre-temps (déconnexion, autre renouvellement) : ne rien écraser
    var actuelle = yamLoadSession();
    if (!actuelle || actuelle.refresh_token !== s.refresh_token) return actuelle;
    if (res.ok && data.ok && data.access_token) {
      yamSaveSession(data);
      // Re-auth le client Realtime avec le nouveau JWT
      if (window._yamRT) window._yamRT.realtime.setAuth(data.access_token);
      return yamLoadSession();
    }
    if (res.status === 401) { _yamHandleExpiredSession(); return null; }
    return _refreshPlusTard();
  } catch (e) {
    console.warn('[Auth] Renouvellement reporté :', e && e.message);
    return _refreshPlusTard();
  } finally { clearTimeout(limite); }
}

window.addEventListener('online', function() { yamRefreshIfNeeded(); });
document.addEventListener('visibilitychange', function() { if (!document.hidden) yamRefreshIfNeeded(); });

// Session expirée → purge + affichage login
function _yamHandleExpiredSession() {
  window.yamClearAllPolls();
  if (window._yamRTCloseAll) window._yamRTCloseAll();
  localStorage.removeItem(YAM_SESSION_KEY);
  localStorage.removeItem('jayana_profile'); // compat
  if (window.v2ShowLogin) window.v2ShowLogin();
  else location.reload();
}

// ── Accesseurs session ─────────────────────────────────────────────

function yamGetSession()       { return yamLoadSession(); }
function yamGetUser()          { var s = yamLoadSession(); return s ? s.user : null; }
function yamGetAccessToken()   { var s = yamLoadSession(); return s ? s.access_token : ''; }
function yamGetPseudo()        { var u = yamGetUser(); return u ? u.pseudo : null; }
function yamGetPartnerPseudo() { var u = yamGetUser(); return u ? u.partner_pseudo : null; }
function getProfile()          { var u = yamGetUser(); return u ? u.role : null; }

function yamGetDisplayName(role) {
  var u = yamGetUser();
  if (u && u.role === role && u.pseudo)         return u.pseudo;
  if (u && u.role !== role && u.partner_pseudo) return u.partner_pseudo;
  if (u && u.role === role) return 'Moi';
  return 'Toi';
}

// Compat aliases (utilisés par d'autres modules)
window.v2GetUser          = yamGetUser;
window.v2GetPseudo        = yamGetPseudo;
window.v2GetPartnerPseudo = yamGetPartnerPseudo;
window.v2GetDisplayName   = yamGetDisplayName;
window.v2LoadSession      = yamLoadSession;


// ═════════════════════════════════════════════════════════════════
// HEADERS REST SUPABASE
// Toutes les requêtes REST utilisent le JWT Supabase Auth natif.
// RLS s'applique automatiquement via auth.uid().
// ═════════════════════════════════════════════════════════════════

function sb2Headers(extra) {
  var token = yamGetAccessToken();
  return Object.assign({
    'apikey':        SB_ANON_KEY,
    'Authorization': 'Bearer ' + (token || SB_ANON_KEY),
    'Content-Type':  'application/json',
  }, extra || {});
}


// ═════════════════════════════════════════════════════════════════
// INTERCEPTEUR 401 — JWT expiré mid-session
// ═════════════════════════════════════════════════════════════════

async function _sb2Handle401(response) {
  if (response.status === 401) {
    // Refresh silencieux ; yamRefreshIfNeeded déconnecte lui-même si le serveur refuse vraiment
    await yamRefreshIfNeeded();
    return Promise.reject(new Error('401 — session rafraîchie ou expirée'));
  }
  return response;
}


// ═════════════════════════════════════════════════════════════════
// HELPERS REST SB2 — identiques à app-core v2 pour compatibilité
// ═════════════════════════════════════════════════════════════════

function sb2Fetch(table, params) {
  var url = SB_URL + '/rest/v1/' + table + '?' + (params || 'order=created_at.desc');
  return fetch(url, { headers: sb2Headers() })
    .then(_sb2Handle401)
    .then(function(r) { return r.json(); })
    .catch(function(e) { console.error('[sb2Fetch]', table, e); return []; });
}

function sb2Post(table, body, extra) {
  return fetch(SB_URL + '/rest/v1/' + table, {
    method: 'POST',
    headers: sb2Headers(Object.assign({ 'Prefer': 'return=representation' }, extra || {})),
    body: JSON.stringify(body),
  })
  .then(_sb2Handle401)
  .then(function(r) { return r.json(); });
}

function sb2Patch(table, filter, body) {
  return fetch(SB_URL + '/rest/v1/' + table + '?' + filter, {
    method: 'PATCH',
    headers: sb2Headers({ 'Prefer': 'return=representation' }),
    body: JSON.stringify(body),
  })
  .then(_sb2Handle401)
  .then(function(r) { return r.json(); });
}

function sb2Delete(table, filter) {
  return fetch(SB_URL + '/rest/v1/' + table + '?' + filter, {
    method: 'DELETE',
    headers: sb2Headers(),
  })
  .then(_sb2Handle401)
  .then(function(r) { return r.ok; });
}

// Envoi contrôlé (n°15) : délai max, refus si le serveur répond une erreur, message honnête.
// Retourne la réponse si OK ; sinon rejette avec une Error dont .message est lisible.
function yamFetchOk(url, opts, ms) {
  var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function(){ ctrl.abort(); }, ms || 15000) : null;
  var o = Object.assign({}, opts || {}); if (ctrl) o.signal = ctrl.signal;
  return fetch(url, o).then(function(r) {
    if (timer) clearTimeout(timer);
    if (r.status === 401) return _sb2Handle401(r);
    if (!r.ok) throw new Error('Le serveur a refusé (' + r.status + ')');
    return r;
  }, function(e) {
    if (timer) clearTimeout(timer);
    throw new Error(e && e.name === 'AbortError' ? 'Le serveur met trop de temps à répondre' : (navigator.onLine === false ? 'Pas de connexion internet' : 'Connexion impossible'));
  });
}

function sb2Upsert(table, body, prefer) {
  var conflictMap = {
    'presence':          'user_id,couple_id',
    'now_listening':     'couple_id,user_id',
    'dm_typing':         'couple_id,user_id',
    'like_counters':     'couple_id,role',
    'push_subscriptions':'user_id,endpoint',
    'skyjo_presence':    'couple_id,role',
    'memory_presence':   'couple_id,role',
    'cowatch_presence':  'couple_id,role',
    'flame':             'couple_id',
    'streak':            'couple_id',
    'crown':             'couple_id',
    'memo_notes':        'couple_id',
    'cowatch_sessions':  'couple_id',
    'moods':             'couple_id,user_id,mood_date',
    'flame_activities':  'couple_id,activity_type,activity_date',
    'photo_descs':       'couple_id,category,slot',
    'song_plays':        'couple_id,song_file',
    'new_badges':        'couple_id,section',
    'patate':            'couple_id',
  };
  var onConflict = conflictMap[table];
  var url = SB_URL + '/rest/v1/' + table + (onConflict ? '?on_conflict=' + onConflict : '');
  return fetch(url, {
    method: 'POST',
    headers: sb2Headers({ 'Prefer': prefer || 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify(body),
  })
  .then(_sb2Handle401)
  .then(function(r) { return r.ok; });
}


// ═════════════════════════════════════════════════════════════════
// AUTH — Register / Login / Logout
// Délèguent à Edge Function auth-v3 qui utilise Supabase Auth Admin
// ═════════════════════════════════════════════════════════════════

function _authPost(payload) {
  return fetch(SB_EDGE_AUTH, {
    method: 'POST',
    headers: {
      'Content-Type':  'application/json',
      'Authorization': 'Bearer ' + SB_ANON_KEY,
    },
    body: JSON.stringify(payload),
  }).then(function(r) { return r.json(); });
}

function _authPostWithJwt(payload) {
  var token = yamGetAccessToken();
  return fetch(SB_EDGE_AUTH, {
    method: 'POST',
    headers: {
      'Content-Type':  'application/json',
      'Authorization': 'Bearer ' + token,
    },
    body: JSON.stringify(payload),
  }).then(function(r) { return r.json(); });
}

function yamRegister(email, password, pseudo, role) {
  return _authPost({ action: 'register', email, password, pseudo, role })
    .then(function(data) {
      if (!data.ok) return { ok: false, error: data.error };
      yamSaveSession(data);
      localStorage.setItem('jayana_profile', data.user.role);
      return { ok: true, data: data };
    });
}

function yamLogin(email, password) {
  return _authPost({ action: 'login', email, password })
    .then(function(data) {
      if (!data.ok) return { ok: false, error: data.error };
      yamSaveSession(data);
      localStorage.setItem('jayana_profile', data.user.role);
      return { ok: true, data: data };
    });
}

// Feuille de confirmation YAM (n°16) : remplace confirm(). yamConfirm(msg, {ok, cancel, danger}) -> Promise<bool>
window.yamConfirm = function(msg, o) {
  o = o || {};
  return new Promise(function(resolve) {
    var old = document.getElementById('yamConfirmSheet'); if (old) old.remove();
    var prevFocus = document.activeElement;
    var ov = document.createElement('div');
    ov.id = 'yamConfirmSheet'; ov.className = 'yam-cf-ov';
    ov.setAttribute('role', 'alertdialog'); ov.setAttribute('aria-modal', 'true');
    var box = document.createElement('div'); box.className = 'yam-cf-box';
    var t = document.createElement('div'); t.className = 'yam-cf-msg'; t.textContent = msg;
    var bOk = document.createElement('button'); bOk.type = 'button';
    bOk.className = 'yam-cf-btn' + (o.danger === false ? ' yam-cf-ok' : ' yam-cf-danger');
    bOk.textContent = o.ok || 'Supprimer';
    var bNo = document.createElement('button'); bNo.type = 'button';
    bNo.className = 'yam-cf-btn yam-cf-cancel'; bNo.textContent = o.cancel || 'Annuler';
    box.appendChild(t); box.appendChild(bOk); box.appendChild(bNo); ov.appendChild(box);
    function done(v) {
      document.removeEventListener('keydown', onKey, true);
      ov.remove();
      try { if (prevFocus && prevFocus.focus) prevFocus.focus(); } catch (e) {}
      resolve(v);
    }
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); } }
    bOk.addEventListener('click', function() { done(true); });
    bNo.addEventListener('click', function() { done(false); });
    ov.addEventListener('click', function(e) { if (e.target === ov) done(false); });
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(ov);
    bNo.focus();
  });
};

async function yamLogout() {
  // Invalider le JWT côté Supabase Auth
  try {
    var token = yamGetAccessToken();
    if (token) {
      await fetch(SB_URL + '/auth/v1/logout', {
        method: 'POST',
        headers: { 'apikey': SB_ANON_KEY, 'Authorization': 'Bearer ' + token },
      });
    }
  } catch (e) { /* silent */ }

  window.yamClearAllPolls();
  if (window._yamRTCloseAll) window._yamRTCloseAll();
  localStorage.removeItem(YAM_SESSION_KEY);
  localStorage.removeItem('jayana_profile');
  location.reload();
}

// Compat alias
window.nativeLogout  = yamLogout;
// Déconnexion demandée par l'utilisateur : avec confirmation (n°16)
window.askLogout = function() {
  window.yamConfirm('Te déconnecter de YAM ?', { ok: 'Me déconnecter' }).then(function(v) { if (v && window.nativeLogout) window.nativeLogout(); });
};
window.v3Auth        = function(action, payload) { return _authPostWithJwt(Object.assign({ action }, payload)); };

// Rafraîchit le profil complet depuis auth-v3 (ex: après join_couple ou update_pseudo)
function v2RefreshSession() {
  return _authPost({ action: 'refresh_token', refresh_token: (yamLoadSession() || {}).refresh_token })
    .then(function(data) {
      if (!data.ok || !data.user) return null;
      yamSaveSession(data);
      if (window._yamRT) window._yamRT.realtime.setAuth(data.access_token);
      return data.user;
    })
    .catch(function() { return null; });
}
window.v2RefreshSession = v2RefreshSession;

// Join couple via code
function yamJoinCouple(coupleCode) {
  return _authPostWithJwt({ action: 'join_couple', couple_code: coupleCode })
    .then(function(data) {
      if (!data.ok) return { ok: false, error: data.error };
      // Mettre à jour le user dans la session locale
      var s = yamLoadSession();
      if (s) { s.user = data.user; localStorage.setItem(YAM_SESSION_KEY, JSON.stringify(s)); }
      return { ok: true, data: data };
    });
}
window.yamJoinCouple = yamJoinCouple;


// ═════════════════════════════════════════════════════════════════
// REALTIME — Client Supabase Auth natif
// Le JWT est passé à setAuth() → auth.uid() disponible dans les policies
// ═════════════════════════════════════════════════════════════════

function _yamInitRealtime() {
  if (window._yamRT) return;
  if (!window.supabase) { console.warn('[RT] supabase-js non chargé'); return; }

  // accessToken : supabase-js >= 2.1xx ré-applique la clé anon à la connexion du WebSocket
  // et écrase setAuth(jwt) → canaux joints en anon → plus aucun événement (RLS). Le callback
  // redonne toujours le JWT de la session à chaque (re)connexion.
  window._yamRT = window.supabase.createClient(SB_URL, SB_ANON_KEY, {
    accessToken: function() { return Promise.resolve(yamGetAccessToken() || SB_ANON_KEY); }
  });

  // ── CLEF : passer le JWT Supabase Auth natif au client Realtime
  // Cela active auth.uid() dans les policies Realtime côté Supabase
  var token = yamGetAccessToken();
  if (token) {
    window._yamRT.realtime.setAuth(token);
    yamLog('[RT] setAuth JWT OK');
  }

  yamLog('[RT] Client Realtime initialisé');
}
window._yamInitRealtime = _yamInitRealtime;

// ✅ FIX RT — Init (ou re-auth) Realtime après chaque login
document.addEventListener('yam:session_ready', function() {
  if (!window._yamRT) {
    _yamInitRealtime();
    yamLog('[RT] Init Realtime sur session_ready');
    document.dispatchEvent(new CustomEvent('yam:rt_ready'));
  } else {
    // Client déjà créé — juste re-auth avec le nouveau JWT
    var token = yamGetAccessToken();
    if (token) window._yamRT.realtime.setAuth(token);
    yamLog('[RT] Re-auth Realtime sur session_ready');
    document.dispatchEvent(new CustomEvent('yam:rt_ready'));
  }
});

window._yamRTCloseAll = function() {
  if (!window._yamRT) return;
  Object.keys(window._yamRTChannels).forEach(function(key) {
    try { window._yamRT.removeChannel(window._yamRTChannels[key]); } catch (e) {}
  });
  window._yamRTChannels = {};
  yamLog('[RT] Tous les channels fermés');
};

// Quand le JWT est rafraîchi → re-auth le client Realtime
window._yamRTReAuth = function() {
  var token = yamGetAccessToken();
  if (window._yamRT && token) {
    window._yamRT.realtime.setAuth(token);
    yamLog('[RT] setAuth rafraîchi');
  }
};


// ═════════════════════════════════════════════════════════════════
// STOP POLLS — Appelé à la déconnexion et au 401
// ═════════════════════════════════════════════════════════════════

window.yamClearAllPolls = function() {
  if (window._yamStopPresence)     window._yamStopPresence();
  if (window._yamStopAdaptivePolls) window._yamStopAdaptivePolls();
  if (window._dmStopPoll)          window._dmStopPoll();
  if (window._dmStopBadgePoll)     window._dmStopBadgePoll();
  if (window._yamStopUnreadPoll)   window._yamStopUnreadPoll();
  if (window._likesIv)             { clearInterval(window._likesIv); window._likesIv = null; }
  if (window._yamStopPrankPoll)    window._yamStopPrankPoll();
  if (window._yamStopPartnerPoll)  window._yamStopPartnerPoll();
  if (window._yamStopMoodsPoll)    window._yamStopMoodsPoll();
  if (window._yamStopPlaysIv)      window._yamStopPlaysIv();
};


// ═════════════════════════════════════════════════════════════════
// INIT AU CHARGEMENT — Sync session + auto-refresh JWT
// ═════════════════════════════════════════════════════════════════

(function() {
  var s = yamLoadSession();
  if (!s || !s.user) return;

  // Sync localStorage compat
  localStorage.setItem('jayana_profile', s.user.role);

  // Auto-refresh JWT si expiré dès le démarrage
  if (_jwtExpired(s)) {
    yamRefreshIfNeeded(); // async, ne bloque pas
  }

  document.addEventListener('DOMContentLoaded', function() {
    var u = yamGetUser();
    if (!u) return;
    var btnGirl = document.getElementById('ppBtnGirl');
    var btnBoy  = document.getElementById('ppBtnBoy');
    if (btnGirl) btnGirl.innerHTML = '<span class="profile-popup-dot girl"></span>' + escHtml(u.role === 'girl' ? (u.pseudo || 'Elle') : (u.partner_pseudo || 'Elle'));
    if (btnBoy)  btnBoy.innerHTML  = '<span class="profile-popup-dot boy"></span>'  + escHtml(u.role === 'boy'  ? (u.pseudo || 'Lui')  : (u.partner_pseudo || 'Lui'));

    // ✅ FIX RT — Init Realtime au démarrage si session déjà active
    // Sans ça, _yamRT reste null et tous les channels tombent en fallback poll
    setTimeout(function() {
      _yamInitRealtime();
      yamLog('[RT] Init Realtime au démarrage (session active)');
      document.dispatchEvent(new CustomEvent('yam:rt_ready'));
    }, 300);
  });
})();

// Rafraîchir le JWT proactivement toutes les 50 minutes (expire après 60 min par défaut)
setInterval(function() {
  var s = yamLoadSession();
  if (s && _jwtExpired(s)) yamRefreshIfNeeded();
}, 50 * 60 * 1000);


// ═════════════════════════════════════════════════════════════════
// setProfile — Chargement du profil actif
// ═════════════════════════════════════════════════════════════════

window.setProfile = function(gender) {
  var s = yamLoadSession();
  if (!s || !s.user) {
    if (window.v2ShowLogin) window.v2ShowLogin();
    return;
  }
  localStorage.setItem('jayana_profile', gender);
  if (window._profileApply)      window._profileApply(gender);
  if (window._profileLoadMoods)  window._profileLoadMoods();
  if (window._checkUnread)       window._checkUnread();

  var u = yamGetUser();
  var btnGirl = document.getElementById('ppBtnGirl');
  var btnBoy  = document.getElementById('ppBtnBoy');
  if (btnGirl && u) btnGirl.innerHTML = '<span class="profile-popup-dot girl"></span>' + escHtml(u.role === 'girl' ? (u.pseudo || 'Elle') : (u.partner_pseudo || 'Elle'));
  if (btnBoy  && u) btnBoy.innerHTML  = '<span class="profile-popup-dot boy"></span>'  + escHtml(u.role === 'boy'  ? (u.pseudo || 'Lui')  : (u.partner_pseudo || 'Lui'));

  var pp = document.getElementById('profilePopup');
  if (pp) pp.classList.remove('open');
  if (window._presencePush) window._presencePush();
};


// ═════════════════════════════════════════════════════════════════
// ESCAPE HTML — sécurité XSS
// ═════════════════════════════════════════════════════════════════

function escHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
window.escHtml = escHtml;


// ═════════════════════════════════════════════════════════════════
// v2ApplyDynamicNames — Noms des partenaires dans toute l'UI
// ← migré depuis app-inline.js BLOC 6
// Appelé après login (yam:session_ready) et au retour sur home.
// ═════════════════════════════════════════════════════════════════

function v2ApplyDynamicNames() {
  var u = (typeof yamGetUser === 'function') ? yamGetUser() : null;
  if (!u) return;

  var girlName = u.role === 'girl' ? (u.pseudo || 'Moi') : (u.partner_pseudo || 'Toi');
  var boyName  = u.role === 'boy'  ? (u.pseudo || 'Moi') : (u.partner_pseudo || 'Toi');

  var btnGirl = document.getElementById('ppBtnGirl');
  var btnBoy  = document.getElementById('ppBtnBoy');
  if (btnGirl) btnGirl.innerHTML = '<span class="profile-popup-dot girl"></span>' + escHtml(girlName);
  if (btnBoy)  btnBoy.innerHTML  = '<span class="profile-popup-dot boy"></span>'  + escHtml(boyName);

  var elleEl = document.getElementById('yamMoodElleName');
  var luiEl  = document.getElementById('yamMoodLuiName');
  if (elleEl) elleEl.textContent = girlName;
  if (luiEl)  luiEl.textContent  = boyName;

  var dmGirl = document.getElementById('dmIdNameGirl');
  var dmBoy  = document.getElementById('dmIdNameBoy');
  if (dmGirl) dmGirl.textContent = girlName;
  if (dmBoy)  dmBoy.textContent  = boyName;

  var gameGirlBtns = ['penduGenderGirl', 'puzzleGenderGirl', 'snakeGenderGirl'];
  var gameBoyBtns  = ['penduGenderBoy',  'puzzleGenderBoy',  'snakeGenderBoy'];
  gameGirlBtns.forEach(function(id) {
    var el = document.getElementById(id); if (!el) return;
    var icon = el.querySelector('.gender-select-icon');
    el.textContent = ''; if (icon) el.appendChild(icon); el.appendChild(document.createTextNode(girlName));
  });
  gameBoyBtns.forEach(function(id) {
    var el = document.getElementById(id); if (!el) return;
    var icon = el.querySelector('.gender-select-icon');
    el.textContent = ''; if (icon) el.appendChild(icon); el.appendChild(document.createTextNode(boyName));
  });

  var mgn = document.getElementById('memGenderGirlName'); if (mgn) mgn.textContent = girlName;
  var mbn = document.getElementById('memGenderBoyName');  if (mbn) mbn.textContent = boyName;

  var sgn = document.getElementById('skyjoAuthGirlName'); if (sgn) sgn.textContent = girlName;
  var sbn = document.getElementById('skyjoAuthBoyName');  if (sbn) sbn.textContent = boyName;

  var skyjoOpp = document.getElementById('skyjoOpponentLabel');
  var skyjoMy  = document.getElementById('skyjoMyLabel');
  if (u.role === 'girl') {
    if (skyjoMy)  skyjoMy.textContent  = girlName;
    if (skyjoOpp) skyjoOpp.textContent = boyName;
  } else {
    if (skyjoMy)  skyjoMy.textContent  = boyName;
    if (skyjoOpp) skyjoOpp.textContent = girlName;
  }
  var rlLeft  = document.getElementById('skyjoRoundLabelLeft');
  var rlRight = document.getElementById('skyjoRoundLabelRight');
  if (rlLeft)  rlLeft.textContent  = girlName;
  if (rlRight) rlRight.textContent = boyName;
  var flLeft  = document.getElementById('skyjoFinalLabelLeft');
  var flRight = document.getElementById('skyjoFinalLabelRight');
  if (flLeft)  flLeft.textContent  = girlName;
  if (flRight) flRight.textContent = boyName;

  var swg = document.getElementById('skyjoWaitNameGirl'); if (swg) swg.textContent = girlName;
  var swb = document.getElementById('skyjoWaitNameBoy');  if (swb) swb.textContent = boyName;

  var sgGirl = document.getElementById('sgBtnGirlName'); if (sgGirl) sgGirl.textContent = girlName;
  var sgBoy  = document.getElementById('sgBtnBoyName');  if (sgBoy)  sgBoy.textContent  = boyName;

  var prankLockTitle = document.getElementById('prankLockTitle');
  if (prankLockTitle) prankLockTitle.textContent = 'Accès bloqué par ' + (u.partner_pseudo || 'ton partenaire');
}
window.v2ApplyDynamicNames = v2ApplyDynamicNames;

// Déclencher après login et après setProfile
document.addEventListener('yam:session_ready', function() {
  setTimeout(v2ApplyDynamicNames, 200);
});


// ═════════════════════════════════════════════════════════════════
// COMPTEUR ANNIVERSAIRE
// ═════════════════════════════════════════════════════════════════

window.startDate = null; // défini dynamiquement via YAM_COUPLE.start_date

function updateCounter() {
  var u = yamGetUser ? yamGetUser() : null;
  var hasPartner = u && u.partner_pseudo;
  var labelEl = document.querySelector('.home-counter-label');
  var numsEl  = document.querySelector('.home-counter-nums');

  if (!hasPartner) {
    if (numsEl)  numsEl.style.display  = 'none';
    if (labelEl) labelEl.textContent = u && u.role === 'girl' ? '👩‍❤️‍👨 Lie ton partenaire !' : '👩‍❤️‍👨 Lie ta partenaire !';
    return;
  }

  // Partenaire lié mais pas de date définie
  var hasDate = window.YAM_COUPLE && window.YAM_COUPLE.start_date;
  if (!hasDate) {
    if (numsEl)  numsEl.style.display  = 'none';
    if (labelEl) labelEl.textContent = '📅 En attente de votre date…';
    return;
  }

  // Tout est OK — affichage normal
  if (numsEl)  numsEl.style.display  = '';
  if (labelEl) labelEl.textContent = 'Nombre de jours ensemble';
  var d = Math.max(0, Math.floor((new Date() - window.startDate) / 1000));
  var el;
  if ((el = document.getElementById('cnt-days')))  el.textContent = Math.floor(d / 86400);
  if ((el = document.getElementById('cnt-hours'))) el.textContent = String(Math.floor((d % 86400) / 3600)).padStart(2, '0');
  if ((el = document.getElementById('cnt-mins')))  el.textContent = String(Math.floor((d % 3600) / 60)).padStart(2, '0');
  if ((el = document.getElementById('cnt-secs')))  el.textContent = String(d % 60).padStart(2, '0');
}

(function() {
  var _iv = null;
  function start() { if (_iv) return; updateCounter(); _iv = setInterval(updateCounter, 1000); }
  function stop()  { if (_iv) { clearInterval(_iv); _iv = null; } }
  document.addEventListener('visibilitychange', function() { document.hidden ? stop() : start(); });
  window._counterSuspend = stop;
  window._counterResume  = start;
  start();
})();


// ═════════════════════════════════════════════════════════════════
// THÈME warm / dark
// ═════════════════════════════════════════════════════════════════

function applyThemeToggle() {
  var isLight = document.body.classList.contains('light');
  var goWarm  = !isLight;
  document.body.classList.toggle('light', goWarm);
  document.documentElement.classList.toggle('light', goWarm);
  document.documentElement.setAttribute('data-theme', goWarm ? 'warm' : 'dark');
  var themeMeta = document.getElementById('themeColorMeta');
  var _ochoActive = document.getElementById('ochoView') && (document.getElementById('ochoView').classList.contains('active') || document.getElementById('ochoView').style.display === 'block');
  if (themeMeta && !_ochoActive) themeMeta.setAttribute('content', goWarm ? '#e2d9cf' : '#121212');
  localStorage.setItem('jayana_theme', goWarm ? 'light' : 'dark');
  var t1 = document.getElementById('themeToggle');
  var t2 = document.getElementById('floatingThemeBtn');
  if (t1) t1.textContent = goWarm ? '🌙' : '☀️';
  if (t2) t2.textContent = goWarm ? '🌙' : '☀️';
  ['qz','gv','dm','pm','home'].forEach(function(prefix) {
    var moon = document.getElementById(prefix + 'ThemeIconMoon');
    var sun  = document.getElementById(prefix + 'ThemeIconSun');
    if (moon) moon.style.display = goWarm ? 'none' : '';
    if (sun)  sun.style.display  = goWarm ? ''     : 'none';
  });
  /* game-view-header buttons — icônes sans ID, ciblées par classe */
  document.querySelectorAll('.gvh-moon').forEach(function(el) { el.style.display = goWarm ? 'none' : ''; });
  document.querySelectorAll('.gvh-sun').forEach(function(el)  { el.style.display = goWarm ? ''     : 'none'; });
  if (typeof haptic === 'function') haptic('light');
  var lMoon = document.getElementById('v2LoginIconMoon');
  var lSun  = document.getElementById('v2LoginIconSun');
  if (lMoon) lMoon.style.display = goWarm ? 'none' : '';
  if (lSun)  lSun.style.display  = goWarm ? ''     : 'none';
}

(function() {
  var saved   = localStorage.getItem('jayana_theme');
  var goLight = saved === 'auto' ? !(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) : saved !== 'dark';
  if (goLight) {
    document.body.classList.add('light');
    document.documentElement.classList.add('light');
    document.documentElement.setAttribute('data-theme', 'warm');
    var m = document.getElementById('themeColorMeta');
    if (m) m.setAttribute('content', '#e2d9cf');
    document.addEventListener('DOMContentLoaded', function() {
      var btn = document.getElementById('themeToggle');
      if (btn) btn.textContent = '🌙';
      var fBtn = document.getElementById('floatingThemeBtn');
      if (fBtn) fBtn.textContent = '🌙';
      ['qz','gv','dm','pm','home'].forEach(function(prefix) {
        var moon = document.getElementById(prefix + 'ThemeIconMoon');
        var sun  = document.getElementById(prefix + 'ThemeIconSun');
        if (moon) moon.style.display = 'none';
        if (sun)  sun.style.display  = '';
      });
      document.querySelectorAll('.gvh-moon').forEach(function(el) { el.style.display = 'none'; });
      document.querySelectorAll('.gvh-sun').forEach(function(el)  { el.style.display = ''; });
    });
  } else {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();

window.applyThemeToggle = applyThemeToggle;
/* Mode du thème : 'light' (défaut) | 'dark' | 'auto' (suit le réglage du téléphone) ; mémorisé dans jayana_theme */
window.yamSetThemeMode = function(mode) {
  var wantLight = mode === 'auto' ? !(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) : mode !== 'dark';
  if (wantLight !== document.body.classList.contains('light')) applyThemeToggle();
  localStorage.setItem('jayana_theme', mode);
};
if (window.matchMedia) {
  var _mqDark = matchMedia('(prefers-color-scheme: dark)');
  var _mqOn = function() { if (localStorage.getItem('jayana_theme') === 'auto') window.yamSetThemeMode('auto'); };
  _mqDark.addEventListener ? _mqDark.addEventListener('change', _mqOn) : _mqDark.addListener(_mqOn);
}
document.getElementById('themeToggle')     && document.getElementById('themeToggle').addEventListener('click', applyThemeToggle);
document.getElementById('floatingThemeBtn') && document.getElementById('floatingThemeBtn').addEventListener('click', applyThemeToggle);

(function() {
  var MOON = '<svg class="gvh-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/></svg>';
  var SUN  = '<svg class="gvh-sun"  width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
  document.querySelectorAll('.game-view-header').forEach(function(header) {
    var btn = document.createElement('button');
    btn.className = 'dm-topbar-theme';
    btn.title     = 'Thème';
    btn.innerHTML = MOON + SUN;
    btn.onclick   = applyThemeToggle;
    header.appendChild(btn);
  });
})();


// ═════════════════════════════════════════════════════════════════
// MODAL ÉDITION DESCRIPTION
// ═════════════════════════════════════════════════════════════════

var _descEditCallback = null;

function descEditOpen(currentVal, label, cb) {
  _descEditCallback = cb;
  var input = document.getElementById('descEditInput');
  var lbl   = document.getElementById('descEditLabel');
  if (lbl)   lbl.textContent = label || 'Modifier la description';
  if (input) input.value = currentVal || '';
  if (typeof window._nousBlockScroll === 'function') window._nousBlockScroll();
  else window._yamScrollLocked = true;
  document.getElementById('descEditModal').classList.add('open');
  setTimeout(function() { if (input) input.focus(); }, 100);
}

function descEditClose() {
  document.getElementById('descEditModal').classList.remove('open');
  if (typeof window._nousUnblockScroll === 'function') window._nousUnblockScroll();
  else window._yamScrollLocked = false;
  _descEditCallback = null;
}

function descEditSave() {
  var val = document.getElementById('descEditInput').value.trim();
  document.getElementById('descEditModal').classList.remove('open');
  if (typeof window._nousUnblockScroll === 'function') window._nousUnblockScroll();
  else window._yamScrollLocked = false;
  if (_descEditCallback) { _descEditCallback(val); _descEditCallback = null; }
}

document.addEventListener('DOMContentLoaded', function() {
  var inp   = document.getElementById('descEditInput');
  var modal = document.getElementById('descEditModal');
  if (inp)   inp.addEventListener('keydown', function(e) { if (e.key === 'Enter') descEditSave(); if (e.key === 'Escape') descEditClose(); });
  if (modal) modal.addEventListener('click', function(e) { if (e.target === this) descEditClose(); });
});


// ═════════════════════════════════════════════════════════════════
// PUSH NOTIFICATIONS
// ═════════════════════════════════════════════════════════════════

var _VAPID_PUBLIC_KEY = 'BNZesKdT92j-aS0IIeuH6ea0sc927o3QjFve3Z2fIKFAB_TPaciM1MaUPFMTuYMOCrzJH3rrGbKvJsy0CReZvYU';

function _urlBase64ToUint8Array(base64String) {
  var padding = '='.repeat((4 - base64String.length % 4) % 4);
  var base64  = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  var rawData = atob(base64);
  var output  = new Uint8Array(rawData.length);
  for (var i = 0; i < rawData.length; i++) output[i] = rawData.charCodeAt(i);
  return output;
}

async function _yamSendSubToServer(sub) {
  var user  = yamGetUser();
  var token = yamGetAccessToken();
  if (!user || !user.couple_id || !user.role || !token) return false;
  var subJSON = sub.toJSON();
  try {
    var r = await fetch(SB_EDGE_PUSH, {
      method: 'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': 'Bearer ' + token,
      },
      body: JSON.stringify({
        action:    'subscribe',
        user_id:   user.id,
        couple_id: user.couple_id,
        profile:   user.role,
        subscription: {
          endpoint: subJSON.endpoint,
          p256dh:   subJSON.keys.p256dh,
          auth:     subJSON.keys.auth,
        },
        user_agent: navigator.userAgent,
      }),
    });
    return r.ok;
  } catch (e) {
    console.error('[Push] sendSubToServer error:', e);
    return false;
  }
}

// iOS n'affiche la demande que si elle part DIRECTEMENT d'un toucher (jamais d'un minuteur),
// et seulement dans l'appli ajoutée à l'écran d'accueil.
var _PUSH_VU = 'yam_push_vu';          // abonnement déjà relu dans la base : { u: utilisateur, e: endpoint }
var _PUSH_INVITE = 'yam_push_invite';  // date de la dernière proposition
var _pushOk = false, _pushEnCours = null, _pushDernier = 0;

function _pushSupporte() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

// 'installer' | 'indispo' | 'activer' | 'bloquees' | 'attente' | 'actives'
window.yamPushState = function() {
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (ios && navigator.standalone !== true) return 'installer';
  if (!_pushSupporte()) return 'indispo';
  if (Notification.permission === 'denied') return 'bloquees';
  if (Notification.permission !== 'granted') return 'activer';
  return _pushOk ? 'actives' : 'attente';
};

function _pushChange() { document.dispatchEvent(new CustomEvent('yam:push')); }

function _pushMemeCle(sub, cle) {
  var k = sub.options && sub.options.applicationServerKey;
  if (!k) return true;
  k = new Uint8Array(k);
  return k.length === cle.length && k.every(function(v, i) { return v === cle[i]; });
}

// true / false = abonnement présent ou non dans la base ; null = lecture impossible
async function _pushEnBase(user, endpoint) {
  try {
    var r = await fetch(SB_URL + '/rest/v1/push_subscriptions?user_id=eq.' + user.id + '&select=endpoint', { headers: sb2Headers() });
    if (!r.ok) return null;
    var rows = await r.json();
    return rows.some(function(x) { return x.endpoint === endpoint; });
  } catch (e) { return null; }
}

async function _pushSync(neuf) {
  var user = yamGetUser();
  if (!user || !_pushSupporte() || Notification.permission !== 'granted') return false;
  if (_jwtExpired(yamLoadSession())) return false;   // jeton en cours de renouvellement ailleurs : on réessaie plus tard
  try {
    var reg = await navigator.serviceWorker.ready;
    var cle = _urlBase64ToUint8Array(_VAPID_PUBLIC_KEY);
    var sub = await reg.pushManager.getSubscription();
    var vu = null;
    try { vu = JSON.parse(localStorage.getItem(_PUSH_VU)); } catch (e) {}
    // Ligne vue dans la base puis disparue : le serveur l'a supprimée car l'abonnement était mort
    var mort = sub && vu && vu.u === user.id && vu.e === sub.endpoint && (await _pushEnBase(user, sub.endpoint)) === false;
    if (sub && (neuf || mort || !_pushMemeCle(sub, cle))) { await sub.unsubscribe(); sub = null; }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cle });
    if (!(await _yamSendSubToServer(sub))) return false;
    if (await _pushEnBase(user, sub.endpoint)) localStorage.setItem(_PUSH_VU, JSON.stringify({ u: user.id, e: sub.endpoint }));
    return true;
  } catch (e) {
    console.error('[Push] sync error:', e);
    return false;
  }
}

// Répare l'abonnement (absent, périmé, jamais enregistré). Sans effet si l'autorisation manque.
window.yamPushSync = function(neuf) {
  if (_pushEnCours) return _pushEnCours;
  _pushEnCours = _pushSync(neuf).then(function(ok) {
    _pushEnCours = null; _pushOk = ok;
    if (ok) _pushDernier = Date.now();
    _pushChange();
    return ok;
  });
  return _pushEnCours;
};

// À appeler directement dans un toucher : aucune attente avant requestPermission
window.yamPushActivate = function() {
  var etat = window.yamPushState();
  if (etat !== 'activer' && etat !== 'attente') return Promise.resolve(etat);
  var demande = etat === 'activer' ? Notification.requestPermission() : Promise.resolve();
  return Promise.resolve(demande).then(function() { return window.yamPushSync(); })
    .catch(function(e) { console.error('[Push] activate error:', e); })
    .then(function() { _pushChange(); return window.yamPushState(); });
};

// Notification envoyée à soi-même : vérifie toute la chaîne. Rien de parti = abonnement refait, second essai.
window.yamPushTest = async function() {
  var o = { soi: true, title: 'YAM', body: 'Les notifications fonctionnent', tag: 'yam-test' };
  if ((await window.yamPushNotify(o)) > 0) return true;
  if (!(await window.yamPushSync(true))) return false;
  return (await window.yamPushNotify(o)) > 0;
};

function _pushInviter(essais) {
  if (!yamGetUser() || window.yamPushState() !== 'activer') return;
  if (Date.now() - (+localStorage.getItem(_PUSH_INVITE) || 0) < 3 * 86400000) return;
  var a = document.activeElement;
  var occupe = document.hidden || document.documentElement.hasAttribute('data-ouv') || document.getElementById('yamConfirmSheet') ||
    (a && (/^(INPUT|TEXTAREA)$/.test(a.tagName) || a.isContentEditable));
  if (occupe) { if (essais > 0) setTimeout(function() { _pushInviter(essais - 1); }, 4000); return; }
  localStorage.setItem(_PUSH_INVITE, Date.now());
  window.yamConfirm('Recevoir les notifications ?', { ok: 'Activer', cancel: 'Plus tard', danger: false })
    .then(function(v) { if (v) window.yamPushActivate(); });
}

function _pushReparer(essais) {
  if (!yamGetUser() || !_pushSupporte() || Notification.permission !== 'granted') return;
  window.yamPushSync().then(function(ok) {
    if (!ok && essais > 0) setTimeout(function() { _pushReparer(essais - 1); }, 10000);
  });
}

window.addEventListener('load', function() {
  setTimeout(function() { _pushReparer(3); }, 4000);
  setTimeout(function() { _pushInviter(30); }, 6000);
});
document.addEventListener('visibilitychange', function() {
  if (document.hidden) return;
  _pushChange();                                     // retour des Réglages iOS : l'état affiché se met à jour
  if (!_pushOk || Date.now() - _pushDernier > 6 * 3600000) _pushReparer(1);
});

window.yamClearAppBadge = function() {
  if (!('serviceWorker' in navigator)) return;
  function _send() {
    if (navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'YAM_CLOSE_NOTIFICATIONS' });
    }
  }
  if (navigator.serviceWorker.controller) _send();
  else navigator.serviceWorker.ready.then(_send);
};

document.addEventListener('visibilitychange', function() {
  if (!document.hidden) window.yamClearAppBadge();
});

window.yamPushNotify = async function(opts) {
  var user  = yamGetUser();
  var token = yamGetAccessToken();
  if (!user || !token) return 0;
  var targetProfile = (user.role === 'girl') !== !!opts.soi ? 'boy' : 'girl';
  try {
    var r = await fetch(SB_EDGE_PUSH, {
      method: 'POST', keepalive: true,
      headers: {
        'Content-Type':  'application/json',
        'Authorization': 'Bearer ' + token,
      },
      body: JSON.stringify({
        action:         'notify',
        couple_id:      user.couple_id,
        target_profile: targetProfile,
        title:          opts.title || 'YAM',
        body:           opts.body  || '',
        tag:            opts.tag   || 'yam-notif',
        data:           Object.assign({ url: '/yam-app/' }, opts.data || {}),
      }),
    });
    var d = await r.json();
    return (r.ok && d.sent) || 0;   // nombre d'appareils servis
  } catch (e) {
    console.error('[Push] yamPushNotify error:', e);
    return 0;
  }
};


// ═════════════════════════════════════════════════════════════════
// PRÉSENCE EN LIGNE
// Même logique qu'avant — tables et colonnes renommées (v2_ → sans préfixe)
// ═════════════════════════════════════════════════════════════════

(function() {
  var PRESENCE_TABLE  = 'presence';
  var HEARTBEAT_MS    = 30000;  // 10s → 30s : -67% des POST presence, last_seen reste fiable pour push notifs
  var POLL_MS         = 10000;
  var OFFLINE_AFTER   = 45000;  // 20s → 45s : cohérent avec heartbeat 30s (marge 15s)
  var OFFLINE_PLAYING = 90000;  // 60s → 90s : cohérent

  var _heartbeatIv = null;
  var _pollIv      = null;
  var _dot         = null;

  function isAudioPlaying() {
    var playing = false;
    document.querySelectorAll('audio').forEach(function(a) { if (!a.paused) playing = true; });
    return playing;
  }

  // Écart entre l'horloge de l'appareil et celle du serveur (ms) : l'horloge d'un
  // appareil peut avoir plusieurs dizaines de secondes d'écart, ce qui faussait
  // « en ligne / hors ligne ». Tout est ramené à l'heure du serveur.
  var _skewMs = 0;
  function noteServerDate(r) {
    var d = r && r.headers && r.headers.get('date');
    if (d) { var t = new Date(d).getTime(); if (t) _skewMs = Date.now() - t; }
  }
  function serverNow() { return Date.now() - _skewMs; }

  function presencePush() {
    var u = yamGetUser();
    if (!u || !u.couple_id || document.hidden) return;   // appli en arrière-plan : jamais « en ligne »
    fetch(SB_URL + '/rest/v1/' + PRESENCE_TABLE + '?on_conflict=user_id,couple_id', {
      method: 'POST',
      headers: sb2Headers({ 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify({
        user_id:    u.id,
        couple_id:  u.couple_id,
        role:       u.role,
        last_seen:  new Date(serverNow()).toISOString(),
        is_playing: isAudioPlaying(),
      }),
    }).then(_sb2Handle401).then(noteServerDate).catch(function() {});
  }

  function presencePoll() {
    var u = yamGetUser();
    if (!u || !u.couple_id) return;
    var other = u.role === 'girl' ? 'boy' : 'girl';
    fetch(SB_URL + '/rest/v1/' + PRESENCE_TABLE + '?couple_id=eq.' + u.couple_id + '&role=eq.' + other + '&select=last_seen,is_playing', { headers: sb2Headers() })
      .then(_sb2Handle401)
      .then(function(r) {
        var d = r.headers.get('date');
        noteServerDate(r);
        return r.json();
      })
      .then(function(rows) {
        if (!Array.isArray(rows) || !rows.length) { setDot(false); return; }
        var row       = rows[0];
        var elapsed   = serverNow() - new Date(row.last_seen).getTime();
        var threshold = row.is_playing ? OFFLINE_PLAYING : OFFLINE_AFTER;
        setDot(elapsed < threshold);
      }).catch(function(e) { setDot(false); });
  }

  window.yamPartnerOnlineCheck = async function() {
    try {
      var u = yamGetUser();
      if (!u || !u.couple_id) return false;
      var other = u.role === 'girl' ? 'boy' : 'girl';
      var r     = await fetch(SB_URL + '/rest/v1/' + PRESENCE_TABLE + '?couple_id=eq.' + u.couple_id + '&role=eq.' + other + '&select=last_seen', { headers: sb2Headers() });
      if (!r.ok) return false;
      noteServerDate(r);   // heure du serveur de CETTE réponse, pas un écart mesuré avant une mise en veille
      var rows  = await r.json();
      if (!Array.isArray(rows) || !rows.length) return false;
      return serverNow() - new Date(rows[0].last_seen).getTime() < OFFLINE_AFTER;
    } catch (e) { return false; }
  };

  function setDot(online) {
    if (!_dot) _dot = document.getElementById('presenceDot');
    if (!_dot) return;
    var avOther = document.getElementById('profileAvatarOther');
    if (avOther && avOther.classList.contains('visible')) {
      _dot.classList.toggle('visible', online);
    } else {
      _dot.classList.remove('visible');
    }
    if (window.yamSyncMood) window.yamSyncMood();
  }

  function start() {
    if (_heartbeatIv) return;
    presencePoll();                     // mesure d'abord l'écart d'horloge
    setTimeout(presencePush, 800);
    _heartbeatIv = setInterval(presencePush, HEARTBEAT_MS);
    presencePoll();
    _pollIv = setInterval(presencePoll, POLL_MS);
  }

  document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
      clearInterval(_heartbeatIv); _heartbeatIv = null;
      clearInterval(_pollIv);      _pollIv      = null;
      signalerAbsence();   // sinon, 45 s où un message ne déclenche aucune notification
    } else {
      clearInterval(_heartbeatIv); clearInterval(_pollIv);
      presencePush();
      _heartbeatIv = setInterval(presencePush, HEARTBEAT_MS);
      presencePoll();   // au retour, l'état affiché date d'avant la mise en veille
      if (!window._skyjoPresenceActive) _pollIv = setInterval(presencePoll, POLL_MS);
    }
  });

  // Appli quittée ou fermée : signal « hors ligne » immédiat (last_seen dans le passé)
  function signalerAbsence() {
    var u = yamGetUser();
    if (!u || !u.couple_id) return;
    try {
      fetch(SB_URL + '/rest/v1/' + PRESENCE_TABLE + '?on_conflict=user_id,couple_id', {
        method: 'POST', keepalive: true,
        headers: sb2Headers({ 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify({ user_id: u.id, couple_id: u.couple_id, role: u.role, last_seen: new Date(0).toISOString(), is_playing: false }),
      }).catch(function() {});
    } catch (e) {}
  }
  window.addEventListener('pagehide', signalerAbsence);

  window._corePresenceSuspend = function() {
    window._skyjoPresenceActive = true;
    clearInterval(_pollIv); _pollIv = null;
  };
  window._corePresenceResume = function() {
    window._skyjoPresenceActive = false;
    if (!_pollIv) { presencePoll(); _pollIv = setInterval(presencePoll, POLL_MS); }
  };

  var _origSetProfile = window.setProfile;
  window.setProfile = function(g) {
    if (_origSetProfile) _origSetProfile.apply(this, arguments);
    setTimeout(start, 300);
  };

  if (getProfile()) start();

  window._presencePoll  = presencePoll;
  window._presencePush  = presencePush;

  window._yamStopPresence = function() {
    clearInterval(_heartbeatIv); _heartbeatIv = null;
    clearInterval(_pollIv);      _pollIv      = null;
  };

  window._yamStartPresence = function() {
    if (_heartbeatIv) return;
    start();
  };

  document.addEventListener('yam:session_ready', function() {
    window._yamStartPresence();
  });

  // ── Realtime présence — remplace le poll quand connecté ──
  (function() {
    var _fallbackIv = null;

    function _startFallback() {
      if (_fallbackIv) return;
      _fallbackIv = setInterval(presencePoll, POLL_MS);
      yamLog('[RT] présence fallback actif');
    }
    function _stopFallback() {
      if (_fallbackIv) { clearInterval(_fallbackIv); _fallbackIv = null; }
    }

    function _initPresenceRT() {
      if (!window._yamRT) { _startFallback(); return; }
      var u = yamGetUser();
      if (!u || !u.couple_id) { _startFallback(); return; }
      if (window._yamRTChannels['presence']) return;

      var ch = window._yamRT
        .channel('presence_' + u.couple_id)
        .on('postgres_changes', {
          event:  'UPDATE',
          schema: 'public',
          table:  'presence',
          filter: 'couple_id=eq.' + u.couple_id,
        }, function() { presencePoll(); })
        .subscribe(function(status) {
          if (status === 'SUBSCRIBED') {
            yamLog('[RT] présence connectée'); console.log('[RT] ✅ Présence connectée', { channel: 'presence', status: 'SUBSCRIBED' });
            // Le poll reste actif : sans lui le point ne se met jamais à jour
            // (pas d'événement quand quelqu'un se déconnecte, websocket coupé sur iOS)
            _stopFallback();
            if (!_pollIv && !document.hidden && !window._skyjoPresenceActive) _pollIv = setInterval(presencePoll, POLL_MS);
            presencePoll();
          } else if (['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status)) {
            yamLog('[RT] présence ' + status + ' — fallback'); console.warn('[RT] Présence channel perdu — fallback poll 10s');
            delete window._yamRTChannels['presence'];
            _startFallback();
          }
        });
      window._yamRTChannels['presence'] = ch;
    }

    // Patch stop pour aussi arrêter le fallback
    window._yamStopPresence = function() {
      clearInterval(_heartbeatIv); _heartbeatIv = null;
      clearInterval(_pollIv);      _pollIv      = null;
      _stopFallback();
    };

    setTimeout(function() { if (window._yamRT) _initPresenceRT(); }, 2000);
    document.addEventListener('yam:session_ready', function() {
      setTimeout(_initPresenceRT, 1000);
    });
  })();
})();


// ═════════════════════════════════════════════════════════════════
// REALTIME PROFILES — Détection changement pseudo partenaire
// Remplace le poll toutes les ~5s dans app-account.js par un
// channel Realtime UPDATE sur profiles. Le poll reste en fallback.
// ═════════════════════════════════════════════════════════════════

(function() {
  window._profilesRTActive = false;

  function _initProfilesRT() {
    if (!window._yamRT) return;
    var u = yamGetUser();
    if (!u || !u.couple_id) return;
    if (window._yamRTChannels['profiles']) return;

    var ch = window._yamRT
      .channel('partner_profile-' + u.couple_id)
      .on('postgres_changes', {
        event:  'UPDATE',
        schema: 'public',
        table:  'profiles',
        filter: 'couple_id=eq.' + u.couple_id,
      }, function(payload) {
        // Ignore ses propres changements
        if (payload.new && payload.new.id === u.id) return;
        yamLog('[RT] Pseudo partenaire changé → refresh session');
        // Rafraîchit le pseudo dans la session locale puis met à jour l'UI
        v2RefreshSession().then(function() {
          if (window.v2ApplyDynamicNames) v2ApplyDynamicNames();
          document.dispatchEvent(new CustomEvent('yam:partner_pseudo_changed'));
        });
      })
      .subscribe(function(status) {
        if (status === 'SUBSCRIBED') {
          window._profilesRTActive = true;
          yamLog('[RT] ✅ Profiles connecté — poll pseudo partenaire suspendu');
          console.log('[RT] ✅ Profiles connecté', { channel: 'profiles', status: 'SUBSCRIBED' });
        } else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(status)) {
          window._profilesRTActive = false;
          delete window._yamRTChannels['profiles'];
          yamLog('[RT] Profiles ' + status + ' — fallback poll actif');
        }
      });

    window._yamRTChannels['profiles'] = ch;
  }

  setTimeout(function() { if (window._yamRT) _initProfilesRT(); }, 2500);
  document.addEventListener('yam:session_ready', function() {
    setTimeout(_initProfilesRT, 1200);
  });
  document.addEventListener('yam:rt_ready', function() {
    setTimeout(_initProfilesRT, 500);
  });
})();


// ═════════════════════════════════════════════════════════════════
// Variables globales partagées (compat avec les autres modules)
// ═════════════════════════════════════════════════════════════════

var _subviewIds = ['gamesView','memoryView','penduView','puzzleView','snakeView','skyjoView','ochoView','quizView','hiddenPage','prankMenu','bookView'];

function updateFloatingThemeBtn() {
  var open = _subviewIds.some(function(id) {
    var el = document.getElementById(id);
    return el && (el.classList.contains('active') || el.style.display === 'block');
  });
  document.body.classList.toggle('subview-open', open);
}


// ═════════════════════════════════════════════════════════════════
// #28 — Gestionnaire d'erreurs global
// Capture window.onerror + unhandledrejection → POST errors_log
// ═════════════════════════════════════════════════════════════════

(function() {
  'use strict';

  // Rate-limit : max 5 erreurs loggées par session pour éviter le spam DB
  var _errCount = 0;
  var _ERR_MAX  = 5;

  // Patterns à ignorer — erreurs bénignes / externes
  var _IGNORE = [
    'ResizeObserver loop',
    'Non-Error promise rejection',
    'Load failed',
    'NetworkError',
    'Failed to fetch',
    'unsafe-eval',
    'Script error.',
    'Cannot read properties of null',
  ];

  function _shouldIgnore(msg) {
    if (!msg) return true;
    for (var i = 0; i < _IGNORE.length; i++) {
      if (msg.indexOf(_IGNORE[i]) !== -1) return true;
    }
    return false;
  }

  // Envoyer l'erreur dans errors_log via Supabase REST
  window.yamLogError = function(message, context, stack) {
    if (_errCount >= _ERR_MAX) return;
    if (_shouldIgnore(message)) return;

    // Ne pas logger si l'utilisateur n'est pas connecté
    var u = (typeof yamGetUser === 'function') ? yamGetUser() : null;
    if (!u) return;

    _errCount++;

    var payload = {
      user_id:    u.id        || null,
      couple_id:  u.couple_id || null,
      message:    (message || '').substring(0, 500),
      stack:      (stack   || '').substring(0, 2000),
      context:    (context || '').substring(0, 200),
      url:        window.location.href.substring(0, 300),
      created_at: new Date().toISOString(),
    };

    // Fire & forget
    fetch(SB_URL + '/rest/v1/errors_log', {
      method:  'POST',
      headers: sb2Headers({ 'Prefer': 'return=minimal' }),
      body:    JSON.stringify(payload),
    }).catch(function() {});
  };

  // Capturer les erreurs JS non catchées
  window.onerror = function(message, source, lineno, colno, error) {
    var stack = error && error.stack ? error.stack : (source + ':' + lineno + ':' + colno);
    var ctx   = source ? source.split('/').pop() + ':' + lineno : 'unknown';
    window.yamLogError(String(message), ctx, stack);
    return false;
  };

  // Capturer les Promises rejetées non catchées
  window.addEventListener('unhandledrejection', function(e) {
    var reason  = e.reason;
    var message = reason ? (reason.message || String(reason)) : 'Unhandled promise rejection';
    var stack   = reason && reason.stack ? reason.stack : '';
    window.yamLogError(message, 'promise', stack);
  });

})();
