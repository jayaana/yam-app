// ═══════════════════════════════════════════════════════════
// app-account.js — Login UI · Mon Compte · Migration v2
// Doit être chargé APRÈS app-core.js et AVANT les autres modules
// ═══════════════════════════════════════════════════════════

// sb2Headers, sb2Fetch, sb2Post, sb2Patch, sb2Delete, sb2Upsert → définis dans app-core.js

/* ════════════════════════════════════════════
   COMPRESSION IMAGE — utilitaire global
   Utilisé par acHandleAvatarUpload, elleUpload, luiUpload,
   souvenirUploadPhoto, livreUploadPhoto dans app-nous.js
════════════════════════════════════════════ */
/**
 * compressImage(file, maxWidthPx, targetBytes)
 * Retourne une Promise<Blob> compressée en JPEG.
 * Essaie quality 0.82 → 0.65 → 0.45 jusqu'à atteindre targetBytes.
 * Rejette si HEIC ou si canvas.toBlob non supporté.
 */
window.compressImage = function(file, maxWidthPx, targetBytes){
  return new Promise(function(resolve, reject){
    // Détection HEIC (iPhone iOS 17+)
    var isHeic = file.type === 'image/heic' || file.type === 'image/heif'
              || file.name.toLowerCase().endsWith('.heic')
              || file.name.toLowerCase().endsWith('.heif');
    if(isHeic){
      reject(new Error('HEIC_NOT_SUPPORTED'));
      return;
    }
    var img = new Image();
    var objectUrl = URL.createObjectURL(file);
    img.onload = function(){
      URL.revokeObjectURL(objectUrl);
      var w = img.naturalWidth;
      var h = img.naturalHeight;
      // Redimensionner si nécessaire
      if(w > maxWidthPx){
        h = Math.round(h * maxWidthPx / w);
        w = maxWidthPx;
      }
      var canvas = document.createElement('canvas');
      canvas.width  = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      if(!ctx){ reject(new Error('CANVAS_NOT_SUPPORTED')); return; }
      ctx.drawImage(img, 0, 0, w, h);

      // Essai qualité décroissante
      var qualities = [0.82, 0.65, 0.45];
      var idx = 0;
      function tryQuality(){
        if(idx >= qualities.length){
          // Dernier recours : retourner le blob à la qualité minimale
          canvas.toBlob(function(blob){
            if(!blob){ reject(new Error('CANVAS_TO_BLOB_FAILED')); return; }
            resolve(blob);
          }, 'image/jpeg', 0.45);
          return;
        }
        var q = qualities[idx++];
        canvas.toBlob(function(blob){
          if(!blob){ reject(new Error('CANVAS_TO_BLOB_FAILED')); return; }
          if(!targetBytes || blob.size <= targetBytes){
            resolve(blob);
          } else {
            tryQuality();
          }
        }, 'image/jpeg', q);
      }
      tryQuality();
    };
    img.onerror = function(){
      URL.revokeObjectURL(objectUrl);
      reject(new Error('IMAGE_LOAD_FAILED'));
    };
    img.src = objectUrl;
  });
};


/* ════════════════════════════════════════════
   PATCH GLOBAL — Rediriger sbGet/sbPost/sbPatch/sbDelete
   vers les tables v2_ sur SB2
════════════════════════════════════════════ */
// _V2_TABLE_MAP supprimé en v3 — toutes les tables utilisent leur nom direct (sans préfixe v2_)
var _V2_TABLE_MAP = {};
function _mapTable(name){ return _V2_TABLE_MAP[name] || name; }

window.sbGet = function(table, params){
  var mapped = _mapTable(table);
  var url = SB_URL + '/rest/v1/' + mapped + '?' + (params || 'order=created_at.desc');
  return fetch(url, { headers: sb2Headers() }).then(function(r){ return r.json(); });
};
window.sbPost = function(table, body){
  var mapped = _mapTable(table);
  return fetch(SB_URL + '/rest/v1/' + mapped, {
    method: 'POST',
    headers: sb2Headers({ 'Prefer': 'return=representation' }),
    body: JSON.stringify(body)
  }).then(function(r){ return r.json(); });
};
window.sbPatch = function(table, id, body){
  var mapped = _mapTable(table);
  return fetch(SB_URL + '/rest/v1/' + mapped + '?id=eq.' + id, {
    method: 'PATCH',
    headers: sb2Headers({ 'Prefer': 'return=representation' }),
    body: JSON.stringify(body)
  }).then(function(r){ return r.json(); });
};
window.sbDelete = function(table, id){
  var mapped = _mapTable(table);
  return fetch(SB_URL + '/rest/v1/' + mapped + '?id=eq.' + id, {
    method: 'DELETE',
    headers: sb2Headers()
  });
};
window.sbHeaders = function(extra){ return sb2Headers(extra); };

// Présence gérée entièrement dans app-core.js (R2 — doublon supprimé)


/* ════════════════════════════════════════════
   LOGIN UI — v2SwitchTab, v2SelectRole,
   v2DoLogin, v2DoRegister, v2DoJoin
════════════════════════════════════════════ */
var _v2Role = 'girl'; // rôle sélectionné dans le formulaire inscription/rejoindre

window.v2ShowLogin = function(){
  window.yamLog('[YAM DEBUG] v2ShowLogin appelé', new Error().stack);
  var el = document.getElementById('v2LoginOverlay');
  if(el){ el.style.display = ''; el.classList.add('active'); }
  document.body.classList.add('v2-login-active');
  if(window.yamOuverture) window.yamOuverture.deconnecte();   // le dessin derrière, jamais l'accueil vide
};
window.v2HideLogin = function(){
  window.yamLog('[YAM DEBUG] v2HideLogin appelé', new Error().stack);
  var el = document.getElementById('v2LoginOverlay');
  if(el){ el.classList.remove('active'); el.style.display = ''; }
  if(el && el.contains(document.activeElement)) document.activeElement.blur();   // ferme le clavier avant de libérer la page
  if(document.body.classList.contains('v2-login-active')) [0, 100, 400].forEach(function(ms){ setTimeout(function(){ window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }, ms); });
  document.body.classList.remove('v2-login-active');
  document.body.style.top = '';
  document.body.style.position = '';
  if(window.yamOuverture) window.yamOuverture.connecte();   // écran d'ouverture : barre de chargement jusqu'à l'accueil prêt
};

window.v2SwitchTab = function(tab){
  ['login','register','join'].forEach(function(t){
    var form = document.getElementById('v2Form' + t.charAt(0).toUpperCase() + t.slice(1));
    if(form) form.style.display = (t === tab) ? '' : 'none';
  });
  // Cacher la section forgot password si on change de formulaire
  var forgot = document.getElementById('v2FormForgot');
  if(forgot) forgot.style.display = 'none';
  window.v2Etape(1);
};

// Messages des formulaires : effacés dès qu'on écrit ou qu'on change de formulaire
window.v2EffacerMsg = function(){
  document.querySelectorAll('#v2LoginOverlay .v2-msg').forEach(function(m){ m.textContent = ''; });
};

// Inscription en deux étapes : 1 = email + mot de passe, 2 = pseudo + couleur
window.v2Etape = function(n){
  var f = document.getElementById('v2FormRegister'), box = document.getElementById('v2RoleInfoBox');
  if(f) f.setAttribute('data-etape', n);
  if(box) box.style.display = 'none';
  window.v2EffacerMsg();
};
function _v2ErreurEtape1(){
  var m = (document.getElementById('v2RegEmail').value || '').trim(), p = document.getElementById('v2RegPassword').value || '';
  if(!m || !p) return 'Remplis les deux champs';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) return 'Email incomplet, exemple : nom@mail.fr';
  return p.length < 6 ? 'Mot de passe : 6 caractères minimum' : '';
}
window.v2Suite = function(){
  var t = _v2ErreurEtape1();
  if(t) _v2SetMsg('v2RegInfo', t, true); else window.v2Etape(2);
};

window.v2ShowForgot = function(){
  var loginForm = document.getElementById('v2FormLogin');
  var forgotForm = document.getElementById('v2FormForgot');
  if(loginForm) loginForm.style.display = 'none';
  if(forgotForm) forgotForm.style.display = '';
  window.v2EffacerMsg();
  var el = document.getElementById('v2ForgotIdentifier');
  if(el){ el.value = (document.getElementById('v2LoginEmail') ? document.getElementById('v2LoginEmail').value : ''); el.focus(); }
};

window.v2ShowLoginForm = function(){
  var loginForm = document.getElementById('v2FormLogin');
  var forgotForm = document.getElementById('v2FormForgot');
  if(forgotForm) forgotForm.style.display = 'none';
  if(loginForm) loginForm.style.display = '';
  window.v2EffacerMsg();
};

window.v2SelectRole = function(role){
  _v2Role = role;
  var girl = document.getElementById('v2RoleGirl');
  var boy  = document.getElementById('v2RoleBoy');
  if(girl) girl.classList.toggle('selected', role === 'girl');
  if(boy)  boy.classList.toggle('selected', role === 'boy');
};

function _v2SetMsg(id, text, isError){
  var el = document.getElementById(id);
  if(!el) return;
  el.textContent = text;
  el.style.display = text ? '' : 'none';
  el.style.color = isError ? '#e05555' : 'var(--green)';
  el.classList.toggle('err', !!isError);   // formulaires de connexion : css/connexion.css
  el.classList.remove('attente');
}
// Message d'attente : sablier dessiné (css/connexion.css), jamais d'emoji sur ces écrans
var _V2_SABLIER = '<svg class="v2-sablier" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path class="haut" d="M9 4.6h6v1.9c0 2-2.2 3-3 4.6-.8-1.6-3-2.6-3-4.6z"/><path class="bas" d="M9 19.4h6v-1.9c0-2-2.2-3-3-4.6-.8 1.6-3 2.6-3 4.6z"/>' +
  '<path d="M6 3h12M6 21h12M7.5 3v3.5c0 2.6 3.3 3.8 3.3 5.5s-3.3 2.9-3.3 5.5V21M16.5 3v3.5c0 2.6-3.3 3.8-3.3 5.5s3.3 2.9 3.3 5.5V21"/></svg>';
function _v2Attente(id, text){
  _v2SetMsg(id, text, false);
  var el = document.getElementById(id);
  if(el){ el.classList.add('attente'); el.insertAdjacentHTML('afterbegin', _V2_SABLIER); }
}

function _v2AfterLogin(result, msgId){
  window.yamLog('[YAM DEBUG] _v2AfterLogin appelé, ok=', result.ok, result.error||'');

  // ── MFA requis — intercepter AVANT le check ok/error ──
  // Sans ok:true pour ne pas déclencher le stockage de session dans yamLogin
  var _raw = (result && result.data) ? result.data : result;
  var _errMsg = (_raw && _raw.error) || (result && result.error) || '';
  if((_raw && _raw.mfa_required) || _errMsg.indexOf('MFA_REQUIRED:') === 0){
    var _mfaToken = _errMsg.indexOf('MFA_REQUIRED:') === 0
      ? _errMsg.slice('MFA_REQUIRED:'.length)
      : (_raw && _raw.mfa_access_token);
    _v2ShowMfaStep(_mfaToken, msgId);
    return;
  }

  if(!result.ok){
    _v2SetMsg(msgId, (result.error || 'Erreur'), true);
    return;
  }

  // Connecté : l'appli se rouvre, comme quand on la relance déjà connecté (chemin toujours propre sur iPhone). Continuer dans la même page
  // décalait la photo de 59 px pendant tout le chargement. La carte descend et le clavier se ferme d'abord ; la session est déjà enregistrée.
  var u = yamGetUser ? yamGetUser() : null;
  if(u) localStorage.setItem('jayana_profile', u.role);
  if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
  document.documentElement.classList.add('ouv-part');
  setTimeout(function(){ location.reload(); }, 450);
}


/* ════════════════════════════════════════════
   MFA — Écran TOTP après login
   Affiché quand le serveur retourne mfa_required:true
════════════════════════════════════════════ */
function _v2ShowMfaStep(mfaAccessToken, msgId){
  // Carte à la place du formulaire, qui reste dans la page (caché) : ses boutons marchent encore après « Retour »
  var overlay = document.getElementById('v2LoginOverlay'), form = document.getElementById('v2LoginBox');
  if(!overlay || !form) return;
  var vieille = document.getElementById('v2MfaBox'); if(vieille) vieille.remove();
  window.v2EffacerMsg();
  var carte = document.createElement('div');
  carte.id = 'v2MfaBox';
  carte.innerHTML =
    '<div class="v2-mfa-t">Code de sécurité</div>' +
    '<div class="v2-mfa-s">6 chiffres, dans Google Authenticator</div>' +
    '<input id="v2MfaCodeInput" type="text" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="one-time-code" aria-label="Code à 6 chiffres" />' +
    '<button id="v2MfaSubmitBtn" type="button" class="v2-btn">Vérifier</button>' +
    '<div class="v2-liens seul"><button id="v2MfaBackBtn" type="button">Retour</button></div>' +
    '<div id="v2MfaMsg" class="v2-msg err"></div>';
  form.hidden = true;
  overlay.insertBefore(carte, form);
  function fermer(){ carte.remove(); form.hidden = false; }

  var input  = document.getElementById('v2MfaCodeInput');
  var submit = document.getElementById('v2MfaSubmitBtn');
  var msgEl  = document.getElementById('v2MfaMsg');
  var back   = document.getElementById('v2MfaBackBtn');

  // Focus auto
  if(input) setTimeout(function(){ input.focus(); }, 100);

  // Soumettre quand 6 chiffres saisis
  if(input){
    input.addEventListener('input', function(){
      if(input.value.length === 6) submit && submit.click();
    });
  }

  function doVerify(){
    var code = input ? input.value.trim() : '';
    if(code.length !== 6){
      if(msgEl) msgEl.textContent = 'Il faut 6 chiffres';
      return;
    }
    if(submit){ submit.disabled = true; submit.textContent = 'Vérification...'; }
    if(msgEl) msgEl.textContent = '';

    _authPost({ action: 'mfa_verify', mfa_access_token: mfaAccessToken, totp_code: code })
      .then(function(res){
        if(!res.ok){
          if(msgEl) msgEl.textContent = (res.error || 'Code incorrect');
          if(submit){ submit.disabled = false; submit.textContent = 'Vérifier'; }
          if(input){ input.value = ''; input.focus(); }
          return;
        }
        // ✅ FIX — Sauvegarder la session (yamLogin ne l'a pas fait car MFA était requis)
        if(typeof yamSaveSession === 'function') yamSaveSession(res);
        if(res.user && res.user.role) localStorage.setItem('jayana_profile', res.user.role);
        // MFA validé — restaurer l'overlay et finir le login normalement
        fermer();
        _v2AfterLogin(res, msgId);
      })
      .catch(function(){
        if(msgEl) msgEl.textContent = 'Erreur réseau';
        if(submit){ submit.disabled = false; submit.textContent = 'Vérifier'; }
      });
  }

  if(submit) submit.addEventListener('click', doVerify);
  if(back){
    back.addEventListener('click', fermer);
  }
}

window.v2DoLogin = function(){
  var identifier = (document.getElementById('v2LoginEmail').value || '').trim();
  var password   =  document.getElementById('v2LoginPassword').value || '';
  var msgId      = 'v2LoginMsg';
  var msgEl = document.getElementById(msgId);
  if(!msgEl){
    msgEl = document.createElement('div');
    msgEl.id = msgId;
    msgEl.style.cssText = 'font-size:13px;margin-top:8px;text-align:center;';
    var form = document.getElementById('v2FormLogin');
    if(form) form.appendChild(msgEl);
  }
  if(!identifier || !password){
    _v2SetMsg(msgId, 'Remplis tous les champs', true); return;
  }
  _v2Attente(msgId, 'Connexion');
  yamLogin(identifier, password).then(function(res){
    // yamLogin retourne { ok:false, error:"MFA_REQUIRED:TOKEN" } si 2FA requis
    // → yamSaveSession n'est PAS appelé, aucun poll ne démarre
    var raw = (res && res.data) ? res.data : res;
    var errMsg = raw.error || res.error || '';
    if(errMsg && errMsg.indexOf('MFA_REQUIRED:') === 0){
      var mfaToken = errMsg.slice('MFA_REQUIRED:'.length);
      _v2ShowMfaStep(mfaToken, msgId);
      return;
    }
    _v2AfterLogin(res, msgId);
  });
};

// Mot de passe oublié
window.v2DoForgotPassword = function(){
  var identifier = (document.getElementById('v2ForgotIdentifier').value || '').trim();
  var msgId = 'v2ForgotFormMsg';
  if(!identifier){
    _v2SetMsg(msgId, 'Saisis ton email ou pseudo', true); return;
  }
  _v2Attente(msgId, 'Envoi en cours');
  _authPost({ action: 'forgot_password', email: identifier })
    .then(function(data){
      // Message volontairement identique que le compte existe ou non (pas de détail technique)
      _v2SetMsg(msgId, 'Si ce compte existe, un email de réinitialisation a été envoyé', false);
    })
    .catch(function(){
      _v2SetMsg(msgId, 'Pas de réseau, vérifie ta connexion', true);
    });
};

// ── Changer le mot de passe depuis le lien de reset ──────────────
// Délègue entièrement à auth-v3 action reset_password (service role key côté serveur)
// → fonctionne même avec 2FA active (bypass AAL2 via admin API, intentionnel pour reset)
window.v2DoResetPassword = function(){
  var p1    = (document.getElementById('v2ResetPassword').value  || '');
  var p2    = (document.getElementById('v2ResetPassword2').value || '');
  var msgId = 'v2ResetMsg';

  if(p1.length < 6){
    _v2SetMsg(msgId, 'Mot de passe : 6 caractères minimum', true); return;
  }
  if(p1 !== p2){
    _v2SetMsg(msgId, 'Les mots de passe ne correspondent pas', true); return;
  }
  if(!window._yamResetToken && !window._yamResetTokenHash){
    _v2SetMsg(msgId, 'Lien expiré, refais « Mot de passe oublié »', true); return;
  }

  _v2Attente(msgId, 'Mise à jour');

  var payload = { action: 'reset_password', new_password: p1 };
  if(window._yamResetTokenHash) payload.token_hash = window._yamResetTokenHash;
  if(window._yamResetToken)     payload.access_token = window._yamResetToken;

  fetch(SB_EDGE_AUTH, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + SB_ANON_KEY },
    body: JSON.stringify(payload),
  })
  .then(function(r){ return r.json(); })
  .then(function(data){
    if(!data.ok){
      _v2SetMsg(msgId, (data.error || 'Erreur'), true); return;
    }
    window._yamResetToken = null;
    window._yamResetTokenHash = null;
    _v2SetMsg(msgId, 'Mot de passe changé ! Connecte-toi.', false);
    setTimeout(function(){
      var resetForm = document.getElementById('v2FormReset');
      if(resetForm) resetForm.style.display = 'none';
      var loginForm = document.getElementById('v2FormLogin');
      if(loginForm) loginForm.style.display = '';
    }, 2000);
  })
  .catch(function(){
    _v2SetMsg(msgId, 'Pas de réseau, réessaie', true);
  });
};

window.v2DoRegister = function(){
  var email    = (document.getElementById('v2RegEmail').value    || '').trim();
  var pseudo   = (document.getElementById('v2RegPseudo').value   || '').trim();
  var password =  document.getElementById('v2RegPassword').value || '';
  var msgId    = 'v2RegInfo';
  var manque = _v2ErreurEtape1();   // l'étape 1 n'est plus à l'écran : on y revient avec le bon message
  if(manque){ window.v2Etape(1); _v2SetMsg(msgId, manque, true); return; }
  if(!pseudo){ _v2SetMsg(msgId, 'Choisis un pseudo', true); return; }
  _v2Attente(msgId, 'Création du compte');
  yamRegister(email, password, pseudo, _v2Role).then(function(res){
    if(res.ok && res.data && res.data.user && res.data.user.couple_code){
      _v2SetMsg(msgId, 'Compte créé ! Ton code couple : ' + res.data.user.couple_code, false);
      setTimeout(function(){ _v2AfterLogin(res, msgId); }, 2000);
    } else {
      _v2AfterLogin(res, msgId);
    }
  });
};

window.v2DoJoin = function(){
  var email    = (document.getElementById('v2JoinEmail')    ? (document.getElementById('v2JoinEmail').value    || '').trim() : '');
  var pseudo   = (document.getElementById('v2JoinPseudo').value   || '').trim();
  var password =  document.getElementById('v2JoinPassword').value || '';
  var code     = (document.getElementById('v2JoinCode').value     || '').trim().toUpperCase();
  var msgId    = 'v2JoinMsg';
  // Créer/assurer le message div
  var msgEl = document.getElementById(msgId);
  if(!msgEl){
    msgEl = document.createElement('div');
    msgEl.id = msgId;
    msgEl.style.cssText = 'font-size:13px;margin-top:8px;text-align:center;';
    var form = document.getElementById('v2FormJoin');
    if(form) form.appendChild(msgEl);
  }
  if(!email || !pseudo || !password || !code){
    _v2SetMsg(msgId, 'Remplis tous les champs', true); return;
  }
  if(password.length < 6){
    _v2SetMsg(msgId, 'Mot de passe trop court (6 min)', true); return;
  }
  _v2Attente(msgId, 'Création du compte');
  // v3 : register d'abord, puis join_couple
  yamRegister(email, password, pseudo, _v2Role).then(function(res){
    if(!res.ok){ _v2AfterLogin(res, msgId); return; }
    _v2Attente(msgId, 'Connexion au couple');
    yamJoinCouple(code).then(function(joinRes){
      if(!joinRes.ok){ _v2SetMsg(msgId, (joinRes.error || 'Code couple invalide'), true); return; }
      // Rafraîchir la session avec le nouveau couple_id
      v2RefreshSession().then(function(){ _v2AfterLogin(res, msgId); });
    });
  });
};

// Au démarrage : si session active on s'assure que le login est fermé
// Si pas de session : ne rien faire — c'est l'écran d'ouverture (app-ouverture.js) + yamSplashOpen qui gèrent tout
document.addEventListener('DOMContentLoaded', function(){
  var u = yamGetUser ? yamGetUser() : null;
  window.yamLog('[YAM DEBUG] DOMContentLoaded app-account - v2GetUser=', u ? u.pseudo+'/'+u.role : 'NULL');
  if(u){
    window.yamLog('[YAM DEBUG] DOMContentLoaded - session active, appel v2HideLogin');
    window.v2HideLogin();
  } else {
    window.yamLog('[YAM DEBUG] DOMContentLoaded - pas de session, on attend le splash');
    window.v2SelectRole('girl');
  }
});


/* ════════════════════════════════════════════
   COUPLE CONFIG — Chargement depuis v2_couples
════════════════════════════════════════════ */
// n°42 : une date de couple est un JOUR (AAAA-MM-JJ), lu en heure locale sur les deux comptes
window.yamParseDay = function(s){
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(s);
};
window.YAM_COUPLE = {
  start_date: null,
  reasons: null,
  postits: null,
  timeline: null,
  loaded: false
};

if(typeof window.yamRTWatch==='function'){
  window.yamRTWatch('couple_cfg', [{table:'couples', event:'UPDATE', idCol:'id'}], function(){ loadCoupleConfig(); }, 0);
}

function loadCoupleConfig(){
  var u = yamGetUser ? yamGetUser() : null;
  if(!u || !u.couple_id) return Promise.resolve(null);
  return fetch(SB_URL + '/rest/v1/couples?id=eq.' + encodeURIComponent(u.couple_id) + '&select=*', {
    headers: sb2Headers()
  })
  .then(function(r){ return r.ok ? r.json() : []; })
  .then(function(rows){
    if(!Array.isArray(rows) || !rows.length) return null;
    var cfg = rows[0];
    if(cfg.start_date) window.YAM_COUPLE.start_date = cfg.start_date;
    if(cfg.reasons && Array.isArray(cfg.reasons))   window.YAM_COUPLE.reasons  = cfg.reasons;
    if(cfg.postits && Array.isArray(cfg.postits))   window.YAM_COUPLE.postits  = cfg.postits;
    if(cfg.timeline && Array.isArray(cfg.timeline)) window.YAM_COUPLE.timeline = cfg.timeline;
    window.YAM_COUPLE.loaded = true;
    window.YAM_COUPLE._raw = cfg;

    // Mettre à jour le compteur
    var u2 = yamGetUser ? yamGetUser() : null;
    var hasPartner = u2 && u2.partner_pseudo;
    var sinceEl = document.querySelector('.counter-since');
    if(!hasPartner) {
      // Pas de partenaire — message incitatif à la place du compteur
      if(sinceEl) sinceEl.textContent = '\u{1F496} Rejoignez votre partenaire pour afficher votre compteur !';
      if(typeof updateCounter === 'function') {
        var counterEl = document.querySelector('.counter-days, #counterDays, .yam-counter');
        if(counterEl) counterEl.textContent = '—';
      }
    } else {
      // Toujours mettre à jour window.startDate (déclaré dans app-core.js)
      window.startDate = yamParseDay(window.YAM_COUPLE.start_date);
      if(typeof updateCounter === 'function') updateCounter();
      var sdField = document.getElementById('acStartDate');
      if(sdField && cfg.start_date) sdField.value = String(cfg.start_date).slice(0, 10);
      // Mettre à jour le texte "Depuis le..."
      if(sinceEl && cfg.start_date){
        var d = yamParseDay(cfg.start_date);
        sinceEl.textContent = '\u{1F491} Depuis le ' + d.toLocaleDateString('fr-FR', { day:'numeric', month:'long', year:'numeric' });
      }
    }
    if(cfg.timeline && Array.isArray(cfg.timeline)) renderTimeline(cfg.timeline);
    return cfg;
  })
  .then(function(cfg){
    if(cfg) applyYamCouple();
    // Remettre le scroll à 0 après injection du contenu
    window.scrollTo({ top: 0, behavior: 'instant' });
    return cfg;
  })
  .catch(function(){ return null; });
}

function renderTimeline(items){
  // La timeline est maintenant gérée dynamiquement par histoireRenderTimeline() dans app-nous.js
  // Cette fonction est conservée pour compatibilité — elle appelle la nouvelle si disponible
  if(typeof window.histoireRenderTimeline === 'function'){
    window.histoireRenderTimeline(items);
  }
}

function applyYamCouple(){
  if(!window.YAM_COUPLE || !window.YAM_COUPLE.loaded) return;
  // reasons supprimé (section "Pourquoi je t'aime" remplacée par "Mots doux IA")
  if(window.YAM_COUPLE.postits && Array.isArray(window.YAM_COUPLE.postits)){
    if(typeof postitData !== 'undefined'){
      postitData.length = 0;
      window.YAM_COUPLE.postits.forEach(function(p){ postitData.push(p); });
      if(typeof buildStack === 'function') buildStack();
    }
  }
}

// Charger config couple après connexion
document.addEventListener('DOMContentLoaded', function(){
  if(yamGetUser ? yamGetUser() : null) loadCoupleConfig();
  // Charger l'avatar photo dans la topbar si déjà connecté
  var u = yamGetUser ? yamGetUser() : null;
  if(u) setTimeout(function(){ if(window._acLoadAvatarTopbarOnStart) window._acLoadAvatarTopbarOnStart(u); }, 800);
});

var _acOrigSetProfile = window.setProfile;
window.setProfile = function(g){
  if(_acOrigSetProfile) _acOrigSetProfile.apply(this, arguments);
  setTimeout(loadCoupleConfig, 500);
  // Charger l'avatar photo dans la topbar après connexion
  setTimeout(function(){
    var u = yamGetUser ? yamGetUser() : null;
    if(u && window._acLoadAvatarTopbarOnStart) window._acLoadAvatarTopbarOnStart(u);
  }, 900);
};



/* ════════════════════════════════════════════
   PARAMÈTRES — Vue plein écran refonte complète
════════════════════════════════════════════ */
(function(){

  /* ── CSS dédié ── */
  var settingsCSS = document.createElement('style');
  settingsCSS.textContent = '\
#settingsView{display:none;position:fixed;inset:0;z-index:3000;background:var(--bg);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-y:contain;font-family:"Bricolage Grotesque",sans-serif;}\
#settingsView.active{display:block;}\
body.settings-open{overflow:hidden!important;}\
.stg-safe-top{height:env(safe-area-inset-top,0px);}\
.stg-header{position:sticky;top:0;z-index:10;display:flex;align-items:center;padding:12px 16px;background:var(--bg);border-bottom:1px solid var(--border);gap:12px;}\
.stg-back{width:36px;height:36px;border-radius:50%;background:var(--s2);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;transition:transform .15s;-webkit-tap-highlight-color:transparent;}\
.stg-back:active{transform:scale(.9);}\
.stg-back svg{color:var(--text);}\
.stg-title{font-size:17px;font-weight:700;color:var(--text);flex:1;}\
.stg-scroll{padding:0 16px calc(env(safe-area-inset-bottom,0px) + 32px);}\
.stg-header,.stg-scroll{max-width:640px;margin-left:auto;margin-right:auto;box-sizing:border-box;width:100%;}\
.stg-profile-card{display:flex;align-items:center;gap:14px;padding:20px 0 16px;}\
.stg-avatar-wrap{position:relative;flex-shrink:0;cursor:pointer;}\
.stg-avatar{width:72px;height:72px;border-radius:50%;background:var(--s2);border:2px solid var(--border);display:flex;align-items:center;justify-content:center;overflow:hidden;}\
.stg-avatar img{width:100%;height:100%;object-fit:cover;border-radius:50%;}\
.stg-avatar-cam{position:absolute;bottom:0;right:0;width:22px;height:22px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;font-size:11px;border:2px solid var(--bg);}\
.stg-avatar-del{position:absolute;top:-2px;right:-2px;width:18px;height:18px;border-radius:50%;background:#e05555;color:#fff;font-size:9px;display:none;align-items:center;justify-content:center;cursor:pointer;border:2px solid var(--bg);font-weight:700;}\
.stg-avatar-wrap:hover .stg-avatar-del,.stg-avatar-wrap:focus .stg-avatar-del{display:flex;}\
.stg-profile-info{flex:1;min-width:0;}\
.stg-pseudo-row{display:flex;align-items:center;gap:6px;}\
.stg-pseudo{font-size:18px;font-weight:700;color:var(--text);}\
.stg-pseudo-edit-btn{background:none;border:none;cursor:pointer;padding:2px 4px;color:var(--muted);font-size:13px;}\
.stg-role-badge{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;color:var(--sub);margin-top:3px;}\
.stg-couple-inline{font-size:11px;color:var(--muted);margin-top:2px;display:flex;align-items:center;gap:5px;}\
.stg-group-label{font-size:12px;font-weight:600;color:var(--muted);letter-spacing:.5px;text-transform:uppercase;padding:0 4px 7px;margin-top:24px;}\
.stg-group{background:var(--s1);border:1px solid var(--border);border-radius:14px;overflow:hidden;}\
.stg-row{display:flex;align-items:center;padding:13px 16px;gap:12px;cursor:pointer;transition:background .12s;-webkit-tap-highlight-color:transparent;position:relative;}\
.stg-row:not(:last-child){border-bottom:1px solid var(--border);}\
.stg-row:active{background:var(--s2);}\
.stg-row-icon{width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0;}\
.stg-row-body{flex:1;min-width:0;}\
.stg-row-title{font-size:14px;font-weight:600;color:var(--text);}\
.stg-row-title.danger{color:#e05555;}\
.stg-row-sub{font-size:11px;color:var(--muted);margin-top:1px;}\
.stg-row-right{font-size:12px;color:var(--muted);flex-shrink:0;display:flex;align-items:center;gap:4px;}\
.stg-row-chevron{width:7px;height:12px;stroke:var(--muted);stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;}\
.stg-row-value{font-size:13px;color:var(--sub);}\
.stg-row.no-chevron{cursor:default;}\
.stg-row.no-chevron:active{background:transparent;}\
.stg-row-toggle{width:44px;height:26px;border-radius:13px;background:var(--border);position:relative;transition:background .2s;flex-shrink:0;cursor:pointer;border:none;}\
.stg-row-toggle.on{background:var(--green);}\
.stg-row-toggle::after{content:"";position:absolute;width:20px;height:20px;border-radius:50%;background:#fff;top:3px;left:3px;transition:transform .2s;box-shadow:0 1px 3px rgba(0,0,0,.2);}\
.stg-row-toggle.on::after{transform:translateX(18px);}\
.stg-subpage{display:none;position:fixed;inset:0;z-index:3001;background:var(--bg);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-y:contain;font-family:"Bricolage Grotesque",sans-serif;}\
.stg-subpage.active{display:block;}\
.stg-field{padding:10px 16px;border-bottom:1px solid var(--border);}\
.stg-field:last-child{border-bottom:none;}\
.stg-field label{display:block;font-size:11px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px;}\
.stg-field input,.stg-field select{width:100%;background:transparent;border:none;outline:none;font-size:14px;color:var(--text);font-family:inherit;padding:2px 0;}\
.stg-field input::placeholder{color:var(--muted);}\
.stg-field-msg{font-size:12px;padding:4px 16px;min-height:18px;}\
.stg-btn{width:100%;padding:14px;border-radius:12px;border:none;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit;transition:opacity .15s,transform .1s;}\
.stg-btn:active{transform:scale(.98);opacity:.85;}\
.stg-btn-primary{background:var(--accent);color:#fff;}\
.stg-btn-danger{background:rgba(224,85,85,.1);border:1.5px solid rgba(224,85,85,.35);color:#e05555;}\
.stg-btn-ghost{background:var(--s2);color:var(--text);border:1px solid var(--border);}\
.stg-version{text-align:center;font-size:11px;color:var(--muted);padding:24px 0 8px;}\
.stg-empty-state{text-align:center;padding:40px 20px;}\
.stg-empty-icon{font-size:40px;margin-bottom:12px;}\
.stg-empty-text{font-size:13px;color:var(--muted);line-height:1.5;}\
.stg-tags{display:flex;flex-wrap:wrap;gap:8px;padding:12px 0 4px;}\
.stg-tag{padding:6px 12px;border-radius:20px;font-size:12px;font-weight:600;background:var(--s2);border:1px solid var(--border);color:var(--sub);cursor:pointer;transition:background .12s,border-color .12s,color .12s;-webkit-tap-highlight-color:transparent;}\
.stg-tag.on{background:rgba(231,90,124,.12);border-color:rgba(231,90,124,.5);color:var(--accent);}\
.stg-theme-pills{display:flex;gap:8px;}\
.stg-theme-pill{flex:1;padding:10px;border-radius:10px;text-align:center;font-size:13px;font-weight:600;background:var(--s2);border:1.5px solid var(--border);color:var(--sub);cursor:pointer;transition:background .12s,border-color .12s,color .12s;}\
.stg-theme-pill.active{background:rgba(231,90,124,.12);border-color:var(--accent);color:var(--accent);}\
.stg-confirm-box{background:rgba(224,85,85,.06);border:1px solid rgba(224,85,85,.3);border-radius:12px;padding:14px;margin-top:8px;}\
.stg-confirm-box p{font-size:14px;font-weight:700;color:#e05555;margin:0 0 4px;}\
.stg-confirm-box span{font-size:12px;color:var(--muted);display:block;margin-bottom:12px;}\
.stg-confirm-btns{display:flex;gap:8px;}\
.stg-confirm-btns button{flex:1;padding:10px;border-radius:8px;border:none;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit;}\
.stg-2fa-status{display:flex;align-items:center;gap:10px;padding:14px 16px;}\
.stg-2fa-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0;}\
.stg-2fa-dot.on{background:var(--green);box-shadow:0 0 6px var(--green);}\
.stg-2fa-dot.off{background:var(--muted);}\
.stg-qr-wrap{display:flex;flex-direction:column;align-items:center;gap:12px;padding:20px 0;}\
.stg-qr-wrap img{width:200px;height:200px;border-radius:12px;border:2px solid var(--border);background:#fff;}\
.stg-accordion-header{display:flex;align-items:center;justify-content:space-between;padding:13px 16px;cursor:pointer;-webkit-tap-highlight-color:transparent;}\
.stg-accordion-header:active{background:var(--s2);}\
.stg-accordion-title{font-size:14px;font-weight:600;color:var(--text);}\
.stg-accordion-arrow{width:16px;height:16px;transition:transform .2s;stroke:var(--muted);fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}\
.stg-accordion-arrow.open{transform:rotate(180deg);}\
.stg-accordion-body{display:none;border-top:1px solid var(--border);}\
.stg-accordion-body.open{display:block;}\
.stg-bug-overlay{display:none;position:fixed;inset:0;z-index:3100;background:rgba(0,0,0,.6);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);align-items:flex-end;}\
.stg-bug-overlay.open{display:flex;}\
.stg-bug-sheet{background:var(--bg);border-radius:20px 20px 0 0;padding:0 0 calc(env(safe-area-inset-bottom,0px) + 20px);width:100%;max-height:92vh;overflow-y:auto;}\
.stg-bug-handle{width:36px;height:4px;border-radius:2px;background:var(--border);margin:12px auto 4px;}\
.stg-bug-title{font-size:16px;font-weight:800;color:var(--text);padding:12px 20px 8px;}\
.stg-bug-cats{display:flex;flex-direction:column;gap:0;margin:4px 16px;border-radius:12px;overflow:hidden;border:1px solid var(--border);}\
.stg-bug-cat{display:flex;align-items:center;gap:12px;padding:13px 16px;cursor:pointer;background:var(--s1);transition:background .12s;-webkit-tap-highlight-color:transparent;}\
.stg-bug-cat:not(:last-child){border-bottom:1px solid var(--border);}\
.stg-bug-cat:active{background:var(--s2);}\
.stg-bug-cat.selected{background:rgba(231,90,124,.08);border-color:rgba(231,90,124,.3);}\
.stg-bug-cat-icon{width:32px;height:32px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0;}\
.stg-bug-cat-label{font-size:14px;font-weight:600;color:var(--text);}\
.stg-bug-cat-check{width:18px;height:18px;border-radius:50%;border:2px solid var(--border);margin-left:auto;flex-shrink:0;display:flex;align-items:center;justify-content:center;}\
.stg-bug-cat.selected .stg-bug-cat-check{background:var(--accent);border-color:var(--accent);}\
.stg-bug-desc-wrap{margin:12px 16px 0;}\
.stg-bug-desc{width:100%;min-height:80px;background:var(--s2);border:1px solid var(--border);border-radius:12px;padding:12px;font-size:13px;color:var(--text);font-family:"Bricolage Grotesque",sans-serif;outline:none;resize:none;box-sizing:border-box;}\
.stg-bug-desc::placeholder{color:var(--muted);}\
.stg-bug-send{margin:12px 16px 0;}\
.stg-legal-content{padding:16px 20px 40px;font-size:13px;color:var(--text);line-height:1.65;}\
.stg-legal-content h2{font-size:15px;font-weight:800;margin:24px 0 8px;color:var(--text);}\
.stg-legal-content h3{font-size:13px;font-weight:700;margin:16px 0 6px;color:var(--text);}\
.stg-legal-content p{margin:0 0 10px;color:var(--sub);}\
.stg-legal-content ul{padding-left:18px;margin:0 0 10px;}\
.stg-legal-content li{margin-bottom:5px;color:var(--sub);}\
.stg-legal-content strong{color:var(--text);}\
';
  document.head.appendChild(settingsCSS);

  function _pranksOff(){ try{ return localStorage.getItem('yam_pranks_off') === '1'; }catch(e){ return false; } }
  var CHV = '<svg class="stg-row-chevron" viewBox="0 0 8 14"><polyline points="1 1 7 7 1 13"/></svg>';
  var BCK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';
  var ARR = '<svg class="stg-accordion-arrow" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>';

  /* ──────────────────────────────────────────
     HTML PRINCIPAL
  ────────────────────────────────────────── */
  var mainHTML =
  '<div id="settingsView">' +
    '<div class="stg-safe-top"></div>' +
    '<div class="stg-header">' +
      '<div class="stg-back" aria-label="Retour">' + BCK + '</div>' +
      '<div class="stg-title">Paramètres</div>' +
    '</div>' +
    '<div class="stg-scroll">' +

      /* ── Carte profil + couple ── */
      '<div class="stg-profile-card">' +
        '<div class="stg-avatar-wrap">' +
          '<div class="stg-avatar" id="acAvatarWrap">' +
            '<img id="acAvatarImg" src="" style="display:none;" />' +
            '<span id="acAvatarEmoji">' + yamSIcon('user') + '</span>' +
          '</div>' +
          '<div class="stg-avatar-cam">' + yamSIcon('cam') + '</div>' +
          '<div class="stg-avatar-del" id="acDeleteAvatarBtn" title="Supprimer">✕</div>' +
        '</div>' +
        '<input type="file" id="acAvatarInput" accept="image/*" style="display:none;" />' +
        '<div class="stg-profile-info">' +
          '<div class="stg-pseudo-row">' +
            '<div class="stg-pseudo" id="acPseudo">—</div>' +
            
          '</div>' +
          '<div class="stg-role-badge" id="acRoleBadge">—</div>' +
          '<div class="stg-couple-inline" id="acCoupleInline">' + yamSIcon('couple') + ' <span id="acCoupleInlineText">—</span></div>' +
        '</div>' +
      '</div>' +

      /* ── Mon compte ── */
      '<div class="stg-group-label">Mon compte</div>' +
      '<div class="stg-group">' +
        '<div class="stg-row" data-sub="stgSubMonCompte">' +
          '<div class="stg-row-icon">' + yamSIcon('user') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Informations personnelles</div><div class="stg-row-sub">Email, pseudo, genre, date de naissance</div></div>' +
          '<div class="stg-row-right">' + CHV + '</div>' +
        '</div>' +
        '<div class="stg-row" data-sub="stgSubCouple">' +
          '<div class="stg-row-icon">' + yamSIcon('couple') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Couple</div><div class="stg-row-sub">Code, partenaire, date anniversaire</div></div>' +
          '<div class="stg-row-right">' + CHV + '</div>' +
        '</div>' +
        '<div class="stg-row" data-sub="stgSubAbonnement">' +
          '<div class="stg-row-icon">' + yamSIcon('star') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Abonnement</div><div class="stg-row-sub">Gérer ton offre YAM</div></div>' +
          '<div class="stg-row-right"><span class="stg-row-value">Gratuit</span>' + CHV + '</div>' +
        '</div>' +
      '</div>' +

      /* ── Sécurité ── */
      '<div class="stg-group-label">Sécurité</div>' +
      '<div class="stg-group">' +
        '<div class="stg-row" data-sub="stgSubSecurity">' +
          '<div class="stg-row-icon">' + yamSIcon('lock') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Double authentification</div><div class="stg-row-sub" id="stg2FAStatusLabel">Protège ton compte</div></div>' +
          '<div class="stg-row-right">' + CHV + '</div>' +
        '</div>' +
      '</div>' +

      /* ── Personnalisation ── */
      '<div class="stg-group-label">Personnalisation</div>' +
      '<div class="stg-group">' +
        '<div class="stg-row" data-sub="stgSubPrefs">' +
          '<div class="stg-row-icon">' + yamSIcon('target') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Préférences</div><div class="stg-row-sub">Centres d\'intérêt, goûts, idées cadeaux</div></div>' +
          '<div class="stg-row-right">' + CHV + '</div>' +
        '</div>' +
        '<div class="stg-row" data-sub="stgSubAppearance">' +
          '<div class="stg-row-icon">' + yamSIcon('palette') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Apparence</div><div class="stg-row-sub">Thème sombre ou clair</div></div>' +
          '<div class="stg-row-right"><span id="stgThemeLabel" class="stg-row-value">Sombre</span>' + CHV + '</div>' +
        '</div>' +
      '</div>' +

      /* ── Application ── */
      '<div class="stg-group-label">Application</div>' +
      '<div class="stg-group">' +
        '<div class="stg-row" data-sub="stgSubNotifs">' +
          '<div class="stg-row-icon">' + yamSIcon('bell') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Notifications</div><div class="stg-row-sub">Messages et rappels</div></div>' +
          '<div class="stg-row-right"><span id="stgNotifLabel" class="stg-row-value"></span>' + CHV + '</div>' +
        '</div>' +
        '<div class="stg-row no-chevron" id="stgPranksRow" role="switch" tabindex="0" aria-checked="' + (_pranksOff() ? 'false' : 'true') + '">' +
          '<div class="stg-row-icon">' + yamSIcon('prank') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Accepter les bêtises</div><div class="stg-row-sub">Ton partenaire est prévenu si tu les refuses</div></div>' +
          '<div class="stg-row-right"><span class="stg-row-toggle' + (_pranksOff() ? '' : ' on') + '" id="stgPranksToggle"></span></div>' +
        '</div>' +
        '<div class="stg-row no-chevron" id="stgClearCacheBtn">' +
          '<div class="stg-row-icon">' + yamSIcon('trash') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Vider le cache</div><div class="stg-row-sub">Libère l\'espace et force le rechargement</div></div>' +
          '<div class="stg-row-right" id="stgClearCacheStatus"></div>' +
        '</div>' +
        '<div class="stg-row no-chevron">' +
          '<div class="stg-row-icon">' + yamSIcon('globe') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Langue</div><div class="stg-row-sub">Seul le français est disponible</div></div>' +
          '<div class="stg-row-right"><span class="stg-row-value">Français</span></div>' +
        '</div>' +
      '</div>' +

      /* ── Aide ── */
      '<div class="stg-group-label">Aide</div>' +
      '<div class="stg-group">' +
        '<div class="stg-row no-chevron" id="stgContactSupportBtn">' +
          '<div class="stg-row-icon">' + yamSIcon('chat') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Contacter le support</div><div class="stg-row-sub">support@yam-app.fr</div></div>' +
        '</div>' +
        '<div class="stg-row no-chevron" id="stgReportBugBtn">' +
          '<div class="stg-row-icon">' + yamSIcon('bug') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Signaler un bug</div><div class="stg-row-sub">Aide-nous à améliorer YAM</div></div>' +
        '</div>' +
      '</div>' +

      /* ── Confidentialité ── */
      '<div class="stg-group-label">Confidentialité et mentions légales</div>' +
      '<div class="stg-group">' +
        '<div class="stg-row" data-sub="stgSubCGU">' +
          '<div class="stg-row-icon">' + yamSIcon('doc') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Conditions Générales d\'Utilisation</div></div>' +
          '<div class="stg-row-right">' + CHV + '</div>' +
        '</div>' +
        '<div class="stg-row" data-sub="stgSubPrivacy">' +
          '<div class="stg-row-icon">' + yamSIcon('shield') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Politique de Confidentialité</div></div>' +
          '<div class="stg-row-right">' + CHV + '</div>' +
        '</div>' +
        '<div class="stg-row" data-sub="stgSubMentions">' +
          '<div class="stg-row-icon">' + yamSIcon('scales') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title">Mentions légales</div></div>' +
          '<div class="stg-row-right">' + CHV + '</div>' +
        '</div>' +
      '</div>' +

      /* ── Déconnexion ── */
      '<div style="margin-top:28px;padding:0 0 8px;">' +
        '<button class="stg-btn stg-btn-danger" id="stgLogoutBtn">' + yamSIcon('out') + 'Se déconnecter</button>' +
      '</div>' +

      /* ── Admin monitoring ── */
      ((typeof yamGetUser === 'function' && yamGetUser() && yamGetUser().is_admin === true) ?
        '<div style="margin-top:8px;padding:0 0 8px;">' +
          '<button class="stg-btn" id="stgAdminErrorsBtn" style="background:rgba(100,100,100,.1);border:1.5px solid rgba(100,100,100,.3);color:var(--muted);font-size:11px;">' + yamSIcon('tools') + 'Monitoring erreurs</button>' +
        '</div>' +
        '<div id="stgAdminErrorsPanel" style="display:none;margin-bottom:12px;"></div>'
      : '') +

      '<div class="stg-version" id="stgVersionLabel">YAM — You And Me</div>' +
    '</div>' +
  '</div>';

  /* ──────────────────────────────────────────
     SOUS-PAGE : MON COMPTE
  ────────────────────────────────────────── */
  var subMonCompte =
  '<div id="stgSubMonCompte" class="stg-subpage">' +
    '<div class="stg-safe-top"></div>' +
    '<div class="stg-header">' +
      '<div class="stg-back">' + BCK + '</div>' +
      '<div class="stg-title">Informations personnelles</div>' +
    '</div>' +
    '<div style="padding:0 16px 80px;">' +

      '<div class="stg-group-label" style="margin-top:20px;">Identité</div>' +
      '<div class="stg-group">' +
        '<div class="stg-field">' +
          '<label>Email</label>' +
          '<div id="acEmailDisplay" style="font-size:14px;color:var(--muted);padding:2px 0;letter-spacing:0.5px;">chargement...</div>' +
        '</div>' +
        '<div class="stg-field">' +
          '<label>Pseudo</label>' +
          '<input type="text" id="acMonComptePseudo" maxlength="20" placeholder="Ton pseudo" autocomplete="off" />' +
        '</div>' +
        '<div class="stg-field" id="acGenreField">' +
          '<label>Profil couleur <span id="acGenreHint" style="font-size:11px;color:var(--muted);font-weight:400;"></span></label>' +
          '<div id="acMonCompteGenre" style="padding:4px 0;"></div>' +
        '</div>' +
        '<div class="stg-field">' +
          '<label>Date de naissance</label>' +
          '<input type="date" id="acMonCompteBirth" />' +
        '</div>' +
      '</div>' +
      '<div style="padding:16px 0 4px;">' +
        '<button class="stg-btn stg-btn-primary" id="acSaveMonCompteBtn">Enregistrer</button>' +
      '</div>' +
      '<div id="acMonCompteMsg" class="stg-field-msg" style="text-align:center;color:var(--green);"></div>' +

      /* ── Supprimer le compte ── */
      '<div class="stg-group-label" style="margin-top:28px;">Zone de danger</div>' +
      '<div class="stg-group">' +
        '<div class="stg-row no-chevron" id="acDeleteAccountBtn">' +
          '<div class="stg-row-icon">' + yamSIcon('trash') + '</div>' +
          '<div class="stg-row-body"><div class="stg-row-title danger">Supprimer mon compte</div><div class="stg-row-sub">Action irréversible — toutes tes données seront effacées</div></div>' +
        '</div>' +
      '</div>' +
      '<div id="acDeleteAccountConfirm" class="stg-confirm-box" style="display:none;margin-top:8px;">' +
        '<p>⚠️ Supprimer définitivement ton compte ?</p>' +
        '<span>Toutes tes données (messages, souvenirs, photos) seront supprimées. Cette action est irréversible.</span>' +
        '<div class="stg-confirm-btns">' +
          '<button style="background:#e05555;color:#fff;" id="acDeleteAccountConfirmYes">Oui, supprimer</button>' +
          '<button style="background:var(--s2);color:var(--muted);border:1px solid var(--border);" id="acDeleteAccountConfirmNo">Annuler</button>' +
        '</div>' +
      '</div>' +
      '<div id="acDeleteAccountMsg" class="stg-field-msg" style="color:#e05555;padding:6px 0;"></div>' +

    '</div>' +
  '</div>';

  /* ──────────────────────────────────────────
     SOUS-PAGE : COUPLE
  ────────────────────────────────────────── */
  var subCouple =
  '<div id="stgSubCouple" class="stg-subpage">' +
    '<div class="stg-safe-top"></div>' +
    '<div class="stg-header">' +
      '<div class="stg-back">' + BCK + '</div>' +
      '<div class="stg-title">Couple</div>' +
    '</div>' +
    '<div style="padding:0 16px 80px;">' +
      '<div class="stg-group-label" style="margin-top:20px;">Code couple</div>' +
      '<div class="stg-group">' +
        '<div class="stg-row no-chevron" style="cursor:default;">' +
          '<div style="flex:1;"><span id="acCoupleCode" style="font-size:18px;font-weight:800;letter-spacing:3px;color:var(--text);">—</span></div>' +
          '<button id="acCopyBtn" style="background:var(--green);color:#fff;border:none;border-radius:8px;padding:7px 14px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;">Copier</button>' +
        '</div>' +
      '</div>' +
      '<div style="font-size:11px;color:var(--muted);padding:5px 4px 0;">Partage ce code à ton/ta partenaire pour lier vos comptes</div>' +

      '<div class="stg-group-label">Partenaire</div>' +
      '<div class="stg-group">' +
        '<div class="stg-row no-chevron" style="cursor:default;">' +
          '<div class="stg-row-body"><div class="stg-row-title" id="acPartnerName">—</div></div>' +
          '<button id="acUnlinkBtn" style="display:none;background:rgba(224,85,85,.1);border:1.5px solid rgba(224,85,85,.35);border-radius:8px;padding:5px 12px;font-size:12px;color:#e05555;cursor:pointer;font-weight:600;font-family:inherit;">✕ Délier</button>' +
        '</div>' +
      '</div>' +
      '<div id="acUnlinkMsg" class="stg-field-msg" style="padding:4px;color:#e05555;"></div>' +
      '<div id="acUnlinkConfirm" class="stg-confirm-box" style="display:none;">' +
        '<p>⚠️ Délier ce partenaire ?</p>' +
        '<span>Cette action ne supprime pas les données. Vous pourrez vous relier plus tard.</span>' +
        '<div class="stg-confirm-btns">' +
          '<button style="background:#e05555;color:#fff;">Oui, délier</button>' +
          '<button style="background:var(--s2);color:var(--muted);border:1px solid var(--border);">Non, annuler</button>' +
        '</div>' +
      '</div>' +

      '<div id="acLinkSection">' +
        '<div class="stg-group-label">Lier un/une partenaire</div>' +
        '<div class="stg-group">' +
          '<div class="stg-field" style="border:none;">' +
            '<div style="display:flex;gap:8px;align-items:center;">' +
              '<input type="text" id="acLinkCode" placeholder="Code couple" maxlength="36" style="flex:1;text-transform:uppercase;letter-spacing:1px;" />' +
              '<button class="stg-btn stg-btn-primary" style="width:auto;padding:12px 18px;">Lier</button>' +
            '</div>' +
            '<div id="acLinkMsg" class="stg-field-msg" style="color:var(--green);"></div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="stg-group-label">Date de début du couple</div>' +
      '<div class="stg-group">' +
        '<div class="stg-field" style="border:none;">' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<input type="date" id="acStartDate" style="flex:1;" />' +
            '<button class="stg-btn stg-btn-primary" style="width:auto;padding:12px 18px;">Enregistrer</button>' +
          '</div>' +
          '<div id="acStartDateMsg" class="stg-field-msg" style="color:var(--green);"></div>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';

  /* ──────────────────────────────────────────
     SOUS-PAGE : SÉCURITÉ (2FA + MDP)
  ────────────────────────────────────────── */
  var subSecurity =
  '<div id="stgSubSecurity" class="stg-subpage">' +
    '<div class="stg-safe-top"></div>' +
    '<div class="stg-header">' +
      '<div class="stg-back">' + BCK + '</div>' +
      '<div class="stg-title">Sécurité</div>' +
    '</div>' +
    '<div style="padding:0 16px 80px;">' +

      /* Double authentification */
      '<div class="stg-group-label" style="margin-top:20px;">Double authentification (2FA)</div>' +
      '<div class="stg-group">' +
        '<div class="stg-2fa-status">' +
          '<div class="stg-2fa-dot off" id="stg2FADot"></div>' +
          '<div style="flex:1;">' +
            '<div style="font-size:14px;font-weight:600;color:var(--text);" id="stg2FALabel">Non activée</div>' +
            '<div style="font-size:11px;color:var(--muted);">Protège ton compte avec Google Authenticator</div>' +
          '</div>' +
        '</div>' +
        '<div style="padding:0 16px 14px;">' +
          '<button class="stg-btn stg-btn-primary" id="stg2FAToggleBtn">Activer la double authentification</button>' +
        '</div>' +
      '</div>' +

      /* Enrollement 2FA (caché par défaut) */
      '<div id="stg2FAEnrollSection" style="display:none;">' +
        '<div class="stg-group-label" style="margin-top:20px;">Configuration</div>' +
        '<div class="stg-group">' +
          '<div class="stg-qr-wrap" style="padding:20px 16px;">' +
            '<div style="font-size:13px;color:var(--muted);text-align:center;margin-bottom:12px;">Scanne ce QR code avec Google Authenticator ou Authy</div>' +
            '<div id="stg2FAQrImg" style="width:240px;height:240px;padding:20px;box-sizing:border-box;border-radius:12px;border:2px solid var(--border);background:#fff;display:flex;align-items:center;justify-content:center;"></div>' +
            '<div style="font-size:11px;color:var(--muted);text-align:center;margin-top:8px;">Ou entre manuellement le code secret :</div>' +
            '<div id="stg2FASecret" style="font-size:12px;font-weight:700;letter-spacing:2px;color:var(--text);background:var(--s2);padding:8px 14px;border-radius:8px;word-break:break-all;text-align:center;"></div>' +
          '</div>' +
          '<div class="stg-field">' +
            '<label>Code de vérification (6 chiffres)</label>' +
            '<input type="text" id="stg2FAVerifyInput" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="one-time-code" style="font-size:22px;letter-spacing:6px;font-weight:700;text-align:center;" />' +
          '</div>' +
          '<div style="padding:12px 16px 14px;">' +
            '<button class="stg-btn stg-btn-primary" id="stg2FAVerifyBtn">Confirmer et activer</button>' +
            '<button class="stg-btn" id="stg2FACancelBtn" style="margin-top:8px;background:var(--s2);color:var(--muted);border:1px solid var(--border);">Annuler</button>' +
          '</div>' +
          '<div id="stg2FAEnrollMsg" class="stg-field-msg" style="text-align:center;color:var(--green);padding:0 16px 12px;"></div>' +
        '</div>' +
      '</div>' +

      /* Désactiver 2FA (caché par défaut) */
      '<div id="stg2FADisableSection" style="display:none;">' +
        '<div class="stg-group-label" style="margin-top:20px;">Désactiver</div>' +
        '<div class="stg-group">' +
          '<div class="stg-field">' +
            '<label>Code de vérification actuel</label>' +
            '<input type="text" id="stg2FADisableInput" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="one-time-code" style="font-size:22px;letter-spacing:6px;font-weight:700;text-align:center;" />' +
          '</div>' +
          '<div style="padding:12px 16px 14px;">' +
            '<button class="stg-btn stg-btn-danger" id="stg2FADisableBtn">Désactiver la double authentification</button>' +
          '</div>' +
          '<div id="stg2FADisableMsg" class="stg-field-msg" style="text-align:center;padding:0 16px 12px;"></div>' +
        '</div>' +
      '</div>' +

      /* Changer le mot de passe — accordéon */
      '<div class="stg-group-label" style="margin-top:24px;">Mot de passe</div>' +
      '<div class="stg-group">' +
        '<div class="stg-accordion-header" id="stgPwdAccordionHeader">' +
          '<div class="stg-accordion-title">Modifier le mot de passe</div>' +
          '<svg class="stg-accordion-arrow" id="stgPwdAccordionArrow" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>' +
        '</div>' +
        '<div class="stg-accordion-body" id="stgPwdAccordionBody">' +
          '<div class="stg-field"><label>Mot de passe actuel</label><input type="password" id="acOldPwd" placeholder="••••••" autocomplete="current-password" /></div>' +
          '<div class="stg-field"><label>Nouveau mot de passe</label><input type="password" id="acNewPwd" placeholder="6 caractères minimum" autocomplete="new-password" /></div>' +
          '<div class="stg-field"><label>Confirmer</label><input type="password" id="acConfirmPwd" placeholder="••••••" autocomplete="new-password" /></div>' +
          '<div style="padding:12px 16px 14px;">' +
            '<button class="stg-btn stg-btn-primary" id="acChangePwdBtn">Changer le mot de passe</button>' +
          '</div>' +
          '<div id="acPwdMsg" class="stg-field-msg" style="text-align:center;color:var(--green);padding:0 16px 12px;"></div>' +
        '</div>' +
      '</div>' +

    '</div>' +
  '</div>';

  /* ──────────────────────────────────────────
     SOUS-PAGE : ABONNEMENT
  ────────────────────────────────────────── */
  var subAbonnement =
  '<div id="stgSubAbonnement" class="stg-subpage">' +
    '<div class="stg-safe-top"></div>' +
    '<div class="stg-header">' +
      '<div class="stg-back">' + BCK + '</div>' +
      '<div class="stg-title">Abonnement</div>' +
    '</div>' +
    '<div style="padding:0 16px 80px;">' +
      '<div class="stg-empty-state" style="margin-top:60px;">' +
        '<div class="stg-empty-icon">✨</div>' +
        '<div style="font-size:18px;font-weight:700;color:var(--text);margin-bottom:8px;">Plan Gratuit</div>' +
        '<div class="stg-empty-text">Tu profites de toutes les fonctionnalités de YAM gratuitement.<br><br>Des offres premium arrivent bientôt : cosmétiques pour la mascotte YAM, jeux exclusifs, stickers personnalisés et bien plus 💕</div>' +
      '</div>' +
    '</div>' +
  '</div>';

  /* ──────────────────────────────────────────
     SOUS-PAGE : PRÉFÉRENCES
  ────────────────────────────────────────── */
  var subPrefs =
  '<div id="stgSubPrefs" class="stg-subpage">' +
    '<div class="stg-safe-top"></div>' +
    '<div class="stg-header">' +
      '<div class="stg-back">' + BCK + '</div>' +
      '<div class="stg-title">Préférences</div>' +
    '</div>' +
    '<div style="padding:0 16px 80px;">' +
      '<div style="font-size:12px;color:var(--muted);padding:20px 4px 4px;">Sélectionne tes centres d\'intérêt pour que YAM puisse te suggérer des idées cadeaux et activités personnalisées.</div>' +
      '<div class="stg-group-label">Loisirs & activités</div>' +
      '<div class="stg-tags" id="stgPrefsLoisirs">' +
        '<div class="stg-tag" data-pref="cuisine">🍳 Cuisine</div>' +
        '<div class="stg-tag" data-pref="voyage">✈️ Voyage</div>' +
        '<div class="stg-tag" data-pref="sport">🏃 Sport</div>' +
        '<div class="stg-tag" data-pref="musique">🎵 Musique</div>' +
        '<div class="stg-tag" data-pref="lecture">📚 Lecture</div>' +
        '<div class="stg-tag" data-pref="cinema">🎬 Cinéma & séries</div>' +
        '<div class="stg-tag" data-pref="jeux-video">🎮 Jeux vidéo</div>' +
        '<div class="stg-tag" data-pref="nature">🌿 Nature</div>' +
        '<div class="stg-tag" data-pref="photo">📷 Photo</div>' +
        '<div class="stg-tag" data-pref="art">🎨 Art & créa</div>' +
      '</div>' +
      '<div class="stg-group-label">Style cadeaux</div>' +
      '<div class="stg-tags" id="stgPrefsGifts">' +
        '<div class="stg-tag" data-pref="fait-main">🎁 Fait main</div>' +
        '<div class="stg-tag" data-pref="experiences">🎪 Expériences</div>' +
        '<div class="stg-tag" data-pref="tech">💻 Tech & gadgets</div>' +
        '<div class="stg-tag" data-pref="mode">👗 Mode & bijoux</div>' +
        '<div class="stg-tag" data-pref="bien-etre">🧖 Bien-être</div>' +
        '<div class="stg-tag" data-pref="gourmand">🍫 Gourmand</div>' +
        '<div class="stg-tag" data-pref="deco">🏠 Déco maison</div>' +
        '<div class="stg-tag" data-pref="livres">📖 Livres</div>' +
      '</div>' +
      '<div class="stg-group-label">Types de sorties</div>' +
      '<div class="stg-tags" id="stgPrefsSorties">' +
        '<div class="stg-tag" data-pref="restaurant">🍽️ Restaurant</div>' +
        '<div class="stg-tag" data-pref="bar">🍸 Bar & cocktails</div>' +
        '<div class="stg-tag" data-pref="musee">🖼️ Musées & expos</div>' +
        '<div class="stg-tag" data-pref="concert">🎤 Concerts</div>' +
        '<div class="stg-tag" data-pref="rando">🥾 Rando & plein air</div>' +
        '<div class="stg-tag" data-pref="spa">♨️ Spa & détente</div>' +
        '<div class="stg-tag" data-pref="parc">🎢 Parcs & attractions</div>' +
        '<div class="stg-tag" data-pref="marche">🛍️ Marchés & brocantes</div>' +
      '</div>' +
      '<div id="stgPrefsSaveMsg" class="stg-field-msg" style="text-align:center;color:var(--green);padding:8px;"></div>' +
    '</div>' +
  '</div>';

  /* ──────────────────────────────────────────
     SOUS-PAGE : APPARENCE
  ────────────────────────────────────────── */
  var subAppearance =
  '<div id="stgSubAppearance" class="stg-subpage">' +
    '<div class="stg-safe-top"></div>' +
    '<div class="stg-header">' +
      '<div class="stg-back">' + BCK + '</div>' +
      '<div class="stg-title">Apparence</div>' +
    '</div>' +
    '<div style="padding:0 16px 80px;">' +
      '<div class="stg-group-label" style="margin-top:20px;">Thème</div>' +
      '<div class="stg-group">' +
        '<div style="padding:14px 16px;">' +
          '<div class="stg-theme-pills">' +
            '<div class="stg-theme-pill" id="stgThemeLight">' + yamSIcon('sun') + 'Clair</div>' +
            '<div class="stg-theme-pill" id="stgThemeDark">' + yamSIcon('moon') + 'Sombre</div>' +
            '<div class="stg-theme-pill" id="stgThemeAuto"><svg class="ys" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="10"/><path class="d" d="M16 6a10 10 0 0 0 0 20z"/></svg>Auto</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div style="font-size:11px;color:var(--muted);padding:6px 4px;">Auto suit le réglage de ton téléphone. Le thème s\'applique immédiatement à toute l\'application.</div>' +
      '<div class="stg-group-label" style="margin-top:20px;">Décor de fond</div>' +
      '<div id="stgDecorGrid" class="dc-grid"></div>' +
      '<div style="font-size:11px;color:var(--muted);padding:6px 4px;">Le décor apparaît derrière l\'onglet Jeux. L\'aperçu suit ton thème : jour en clair, nuit en sombre.</div>' +
    '</div>' +
  '</div>';

  /* ──────────────────────────────────────────
     SOUS-PAGE : NOTIFICATIONS
  ────────────────────────────────────────── */
  var subNotifs =
  '<div id="stgSubNotifs" class="stg-subpage">' +
    '<div class="stg-safe-top"></div>' +
    '<div class="stg-header">' +
      '<div class="stg-back">' + BCK + '</div>' +
      '<div class="stg-title">Notifications</div>' +
    '</div>' +
    '<div style="padding:0 16px 80px;">' +
      '<div class="stg-group" style="margin-top:20px;">' +
        '<div class="stg-2fa-status">' +
          '<div class="stg-2fa-dot off" id="stgNotifDot"></div>' +
          '<div style="flex:1;">' +
            '<div style="font-size:14px;font-weight:600;color:var(--text);" id="stgNotifEtat"></div>' +
            '<div style="font-size:12px;color:var(--muted);line-height:1.4;margin-top:2px;" id="stgNotifAide"></div>' +
          '</div>' +
        '</div>' +
        '<div style="padding:0 16px 14px;" id="stgNotifZone">' +
          '<button type="button" class="stg-btn stg-btn-primary" id="stgNotifBtn"></button>' +
        '</div>' +
      '</div>' +
      '<div id="stgNotifMsg" class="stg-field-msg" role="status" style="text-align:center;color:var(--text);"></div>' +
    '</div>' +
  '</div>';

  /* ──────────────────────────────────────────
     SOUS-PAGE : CGU
  ────────────────────────────────────────── */
  var subCGU =
  '<div id="stgSubCGU" class="stg-subpage">' +
    '<div class="stg-safe-top"></div>' +
    '<div class="stg-header">' +
      '<div class="stg-back">' + BCK + '</div>' +
      '<div class="stg-title">CGU</div>' +
    '</div>' +
    '<div class="stg-legal-content">' +
      '<p style="font-size:12px;color:var(--muted);">Dernière mise à jour : mars 2026 — Version bêta</p>' +
      '<h2>1. Présentation de l\'application</h2>' +
      '<p>YAM (You And Me) est une application mobile de couple disponible sur iOS et Android, développée et éditée par Jayaana. L\'application est actuellement en phase bêta (accès restreint à 200 utilisateurs) avant son ouverture au grand public.</p>' +
      '<h2>2. Acceptation des conditions</h2>' +
      '<p>En créant un compte ou en utilisant YAM, vous acceptez sans réserve les présentes Conditions Générales d\'Utilisation. Si vous n\'acceptez pas ces conditions, vous ne pouvez pas utiliser l\'application.</p>' +
      '<h2>3. Accès et compte utilisateur</h2>' +
      '<h3>3.1 Création de compte</h3>' +
      '<p>Pour utiliser YAM, vous devez créer un compte avec une adresse e-mail valide et un mot de passe. Vous êtes responsable de la confidentialité de vos identifiants. Toute utilisation frauduleuse doit être signalée immédiatement.</p>' +
      '<h3>3.2 Âge minimum</h3>' +
      '<p>L\'utilisation de YAM est réservée aux personnes âgées de 13 ans ou plus. En dessous de 16 ans, le consentement parental est requis conformément au RGPD.</p>' +
      '<h3>3.3 Couple</h3>' +
      '<p>YAM est conçu pour être utilisé en couple. Chaque utilisateur peut être lié à un seul partenaire à la fois via un code couple. La liaison est volontaire et révocable à tout moment.</p>' +
      '<h2>4. Contenu utilisateur</h2>' +
      '<p>Vous restez propriétaire de tout contenu que vous publiez sur YAM (messages, photos, souvenirs). En publiant du contenu, vous accordez à Jayaana une licence limitée, non exclusive, pour l\'hébergement et la transmission technique de ce contenu à votre partenaire.</p>' +
      '<p>Il est interdit de publier tout contenu illicite, offensant, menaçant, ou portant atteinte aux droits d\'autrui.</p>' +
      '<h2>5. Fonctionnalités et abonnements</h2>' +
      '<h3>5.1 Version gratuite</h3>' +
      '<p>YAM propose une version gratuite donnant accès aux fonctionnalités de base : messagerie, souvenirs, jeux, musique partagée, flamme de couple et bêtises.</p>' +
      '<h3>5.2 Fonctionnalités premium (à venir)</h3>' +
      '<p>Des fonctionnalités payantes seront proposées, notamment : cosmétiques pour la mascotte YAM, jeux premium, stickers exclusifs et thèmes personnalisés. Les tarifs seront communiqués lors du lancement. Les achats in-app sont non remboursables sauf obligation légale.</p>' +
      '<h2>6. Propriété intellectuelle</h2>' +
      '<p>YAM, son logo, sa mascotte, son design et tous ses contenus sont la propriété exclusive de Jayaana. Toute reproduction ou utilisation sans autorisation est interdite.</p>' +
      '<h2>7. Responsabilité</h2>' +
      '<p>YAM est fourni "tel quel", en phase bêta. Jayaana ne garantit pas une disponibilité continue du service. Jayaana ne peut être tenu responsable des pertes de données ou préjudices indirects résultant de l\'utilisation de l\'application.</p>' +
      '<h2>8. Résiliation</h2>' +
      '<p>Vous pouvez supprimer votre compte à tout moment depuis les paramètres de l\'application. Jayaana se réserve le droit de suspendre ou supprimer un compte en cas de violation des présentes CGU.</p>' +
      '<h2>9. Modifications</h2>' +
      '<p>Ces CGU peuvent être modifiées. Les utilisateurs seront informés par notification dans l\'application. La poursuite de l\'utilisation après modification vaut acceptation.</p>' +
      '<h2>10. Droit applicable</h2>' +
      '<p>Les présentes CGU sont soumises au droit français. Tout litige relève des tribunaux compétents de Paris.</p>' +
      '<h2>11. Contact</h2>' +
      '<p>Pour toute question concernant ces CGU : <strong>jacoob.jr22@gmail.com</strong></p>' +
    '</div>' +
  '</div>';

  /* ──────────────────────────────────────────
     SOUS-PAGE : POLITIQUE DE CONFIDENTIALITÉ
  ────────────────────────────────────────── */
  var subPrivacy =
  '<div id="stgSubPrivacy" class="stg-subpage">' +
    '<div class="stg-safe-top"></div>' +
    '<div class="stg-header">' +
      '<div class="stg-back">' + BCK + '</div>' +
      '<div class="stg-title">Confidentialité</div>' +
    '</div>' +
    '<div class="stg-legal-content">' +
      '<p style="font-size:12px;color:var(--muted);">Dernière mise à jour : mars 2026 — Conforme RGPD</p>' +
      '<h2>1. Responsable du traitement</h2>' +
      '<p>Jayaana, joignable à : <strong>jacoob.jr22@gmail.com</strong></p>' +
      '<h2>2. Données collectées</h2>' +
      '<h3>Données que vous nous fournissez</h3>' +
      '<ul><li>Adresse e-mail et mot de passe (chiffré)</li><li>Pseudo et rôle dans le couple</li><li>Genre et date de naissance (optionnels)</li><li>Photo de profil (optionnelle)</li><li>Contenu que vous créez : messages, souvenirs, humeurs, rappels, activités</li></ul>' +
      '<h3>Données collectées automatiquement</h3>' +
      '<ul><li>Logs de connexion (date, appareil)</li><li>Données techniques d\'utilisation (crashs, erreurs)</li></ul>' +
      '<h2>3. Finalités du traitement</h2>' +
      '<ul><li>Fourniture du service YAM et ses fonctionnalités</li><li>Authentification et sécurité du compte</li><li>Personnalisation des suggestions (IA)</li><li>Envoi de notifications push (avec consentement)</li><li>Amélioration de l\'application</li></ul>' +
      '<h2>4. Base légale</h2>' +
      '<p>Le traitement est fondé sur l\'exécution du contrat (CGU) pour les données nécessaires au service, et sur le consentement pour les données optionnelles (notifications, centres d\'intérêt).</p>' +
      '<h2>5. Conservation des données</h2>' +
      '<p>Vos données sont conservées pendant toute la durée de vie de votre compte. À la suppression du compte, toutes les données personnelles sont effacées dans un délai de 30 jours.</p>' +
      '<h2>6. Sécurité</h2>' +
      '<p>Vos données sont hébergées sur Supabase (infrastructure AWS, Union Européenne). Les communications sont chiffrées TLS. Les mots de passe sont hachés (bcrypt). Nous proposons la double authentification (2FA) pour renforcer la sécurité de votre compte.</p>' +
      '<h2>7. Partage des données</h2>' +
      '<p>Vos données personnelles ne sont jamais vendues. Elles sont partagées uniquement :</p>' +
      '<ul><li>Avec votre partenaire lié (contenu du couple)</li><li>Avec Supabase (hébergement technique)</li><li>Avec Groq (génération de suggestions IA — données anonymisées)</li></ul>' +
      '<h2>8. Vos droits (RGPD)</h2>' +
      '<p>Vous disposez des droits suivants :</p>' +
      '<ul><li><strong>Accès</strong> : obtenir une copie de vos données</li><li><strong>Rectification</strong> : corriger vos informations</li><li><strong>Effacement</strong> : supprimer votre compte depuis les paramètres</li><li><strong>Portabilité</strong> : recevoir vos données dans un format structuré</li><li><strong>Opposition</strong> : vous opposer à certains traitements</li></ul>' +
      '<p>Pour exercer ces droits : <strong>jacoob.jr22@gmail.com</strong></p>' +
      '<h2>9. Cookies et stockage local</h2>' +
      '<p>YAM utilise le stockage local (localStorage) pour maintenir votre session et vos préférences. Aucun cookie de tracking publicitaire n\'est utilisé.</p>' +
      '<h2>10. Contact DPO</h2>' +
      '<p>Pour toute question relative à la protection de vos données : <strong>jacoob.jr22@gmail.com</strong></p>' +
    '</div>' +
  '</div>';

  /* ──────────────────────────────────────────
     SOUS-PAGE : MENTIONS LÉGALES
  ────────────────────────────────────────── */
  var subMentions =
  '<div id="stgSubMentions" class="stg-subpage">' +
    '<div class="stg-safe-top"></div>' +
    '<div class="stg-header">' +
      '<div class="stg-back">' + BCK + '</div>' +
      '<div class="stg-title">Mentions légales</div>' +
    '</div>' +
    '<div class="stg-legal-content">' +
      '<h2>Éditeur de l\'application</h2>' +
      '<p><strong>Jayaana</strong><br>Application YAM — You And Me<br>Contact : jacoob.jr22@gmail.com</p>' +
      '<h2>Hébergement</h2>' +
      '<p><strong>Supabase Inc.</strong><br>970 Toa Payoh North #07-04, Singapore 318992<br>Infrastructure : Amazon Web Services (AWS), région Europe<br>Site : supabase.com</p>' +
      '<h2>Distribution</h2>' +
      '<p>Application distribuée via GitHub Pages (version web) et prochainement via l\'App Store (Apple) et Google Play (Google).</p>' +
      '<h2>Propriété intellectuelle</h2>' +
      '<p>L\'ensemble des éléments constituant l\'application YAM (code source, design, mascotte, logo, textes) est protégé par le droit d\'auteur et appartient à Jayaana. Toute reproduction, représentation ou diffusion sans autorisation expresse est interdite.</p>' +
      '<h2>Données personnelles</h2>' +
      '<p>Conformément au Règlement Général sur la Protection des Données (RGPD — UE 2016/679), vous disposez d\'un droit d\'accès, de rectification et de suppression de vos données. Voir la Politique de Confidentialité pour plus de détails.</p>' +
      '<h2>Responsabilité</h2>' +
      '<p>L\'application est proposée en phase bêta. Jayaana s\'efforce d\'assurer la disponibilité et l\'exactitude des informations mais ne peut garantir l\'absence d\'interruptions ou d\'erreurs.</p>' +
      '<h2>Droit applicable</h2>' +
      '<p>Les présentes mentions légales sont soumises au droit français. Tout litige relève de la compétence exclusive des tribunaux français.</p>' +
      '<p style="margin-top:24px;font-size:11px;color:var(--muted);">© 2026 Jayaana — Tous droits réservés</p>' +
    '</div>' +
  '</div>';

  /* ──────────────────────────────────────────
     MODALE SIGNALER UN BUG
  ────────────────────────────────────────── */
  var bugModal =
  '<div id="stgBugOverlay" class="stg-bug-overlay">' +
    '<div class="stg-bug-sheet">' +
      '<div class="stg-bug-handle"></div>' +
      '<div class="stg-bug-title">' + yamSIcon('bug') + 'Signaler un bug</div>' +
      '<div style="font-size:12px;color:var(--muted);padding:0 20px 12px;">Sélectionne la catégorie qui correspond le mieux au bug rencontré</div>' +

      '<div class="stg-bug-cats">' +
        '<div class="stg-bug-cat" data-cat="ui">' +
          '<div class="stg-bug-cat-icon">' + yamSIcon('palette') + '</div>' +
          '<div class="stg-bug-cat-label">Affichage / Interface</div>' +
          '<div class="stg-bug-cat-check"></div>' +
        '</div>' +
        '<div class="stg-bug-cat" data-cat="messages">' +
          '<div class="stg-bug-cat-icon">' + yamSIcon('chat') + '</div>' +
          '<div class="stg-bug-cat-label">Messages / Chat</div>' +
          '<div class="stg-bug-cat-check"></div>' +
        '</div>' +
        '<div class="stg-bug-cat" data-cat="jeux">' +
          '<div class="stg-bug-cat-icon">' + yamSIcon('pad') + '</div>' +
          '<div class="stg-bug-cat-label">Jeux</div>' +
          '<div class="stg-bug-cat-check"></div>' +
        '</div>' +
        '<div class="stg-bug-cat" data-cat="musique">' +
          '<div class="stg-bug-cat-icon">' + yamSIcon('music') + '</div>' +
          '<div class="stg-bug-cat-label">Musique</div>' +
          '<div class="stg-bug-cat-check"></div>' +
        '</div>' +
        '<div class="stg-bug-cat" data-cat="nous">' +
          '<div class="stg-bug-cat-icon">' + yamSIcon('couple') + '</div>' +
          '<div class="stg-bug-cat-label">Section Nous</div>' +
          '<div class="stg-bug-cat-check"></div>' +
        '</div>' +
        '<div class="stg-bug-cat" data-cat="notifs">' +
          '<div class="stg-bug-cat-icon">' + yamSIcon('bell') + '</div>' +
          '<div class="stg-bug-cat-label">Notifications</div>' +
          '<div class="stg-bug-cat-check"></div>' +
        '</div>' +
        '<div class="stg-bug-cat" data-cat="auth">' +
          '<div class="stg-bug-cat-icon">' + yamSIcon('lock') + '</div>' +
          '<div class="stg-bug-cat-label">Connexion / Compte</div>' +
          '<div class="stg-bug-cat-check"></div>' +
        '</div>' +
        '<div class="stg-bug-cat" data-cat="autre">' +
          '<div class="stg-bug-cat-icon">' + yamSIcon('wrench') + '</div>' +
          '<div class="stg-bug-cat-label">Autre</div>' +
          '<div class="stg-bug-cat-check"></div>' +
        '</div>' +
      '</div>' +

      '<div class="stg-bug-desc-wrap">' +
        '<textarea id="stgBugDesc" class="stg-bug-desc" placeholder="Décris le bug en détail : que faisais-tu ? que s\'est-il passé ? (optionnel)"></textarea>' +
      '</div>' +
      '<div class="stg-bug-send">' +
        '<button class="stg-btn stg-btn-primary" id="stgBugSendBtn">Envoyer le signalement</button>' +
      '</div>' +
      '<div id="stgBugMsg" style="font-size:12px;text-align:center;padding:8px 20px 4px;min-height:20px;color:var(--green);"></div>' +
      '<div style="padding:0 20px 8px;">' +
        '<button class="stg-btn stg-btn-ghost" id="stgBugCancelBtn">Annuler</button>' +
      '</div>' +
    '</div>' +
  '</div>';

  /* ── Injection ── */
  document.body.insertAdjacentHTML('beforeend',
    mainHTML + subMonCompte + subCouple + subSecurity + subAbonnement +
    subPrefs + subAppearance + subNotifs +
    subCGU + subPrivacy + subMentions + bugModal
  );

  var _sv = document.getElementById('settingsView');
  if (_sv) { _sv.classList.remove('active'); document.body.classList.remove('settings-open'); }

  /* ──────────────────────────────────────────
     EVENT DELEGATION
  ────────────────────────────────────────── */
  document.body.addEventListener('click', function(e) {
    var t = e.target;

    // stg-back principal
    if (t.closest && t.closest('#settingsView > .stg-header .stg-back')) {
      window.closeAccountModal && window.closeAccountModal(); return;
    }
    // Avatar : upload
    if (t.closest && (t.closest('#acAvatarWrap') || t.closest('.stg-avatar-cam'))) {
      window.acTriggerAvatarUpload && window.acTriggerAvatarUpload(); return;
    }
    // Avatar : supprimer
    if (t.id === 'acDeleteAvatarBtn' || (t.closest && t.closest('#acDeleteAvatarBtn'))) {
      window.acDeleteAvatar && window.acDeleteAvatar(); return;
    }
    // Déconnexion
    if (t.id === 'stgLogoutBtn' || (t.closest && t.closest('#stgLogoutBtn'))) {
      window.askLogout && window.askLogout(); return;
    }

    // Accepter les bêtises (interrupteur, mémorisé sur cet appareil)
    var _pRow = t.closest && t.closest('#stgPranksRow');
    if (_pRow) {
      var _nowOff = !_pranksOff();
      try { localStorage.setItem('yam_pranks_off', _nowOff ? '1' : '0'); } catch(e) {}
      var _tg = document.getElementById('stgPranksToggle');
      if (_tg) _tg.classList.toggle('on', !_nowOff);
      _pRow.setAttribute('aria-checked', _nowOff ? 'false' : 'true');
      try { localStorage.setItem('yam_pranks_pub', _nowOff ? 'off' : 'on'); } catch(e) {}
      if (window.yamPrankPrefPublish) window.yamPrankPrefPublish(_nowOff);
      if (window.showToast) window.showToast(_nowOff ? 'Bêtises refusées 🙅' : 'Bêtises acceptées 😈', '', 1800);
      return;
    }

    // Vider cache
    if (t.id === 'stgClearCacheBtn' || (t.closest && t.closest('#stgClearCacheBtn'))) {
      _clearCache(); return;
    }

    // Contacter le support
    if (t.id === 'stgContactSupportBtn' || (t.closest && t.closest('#stgContactSupportBtn'))) {
      window.location.href = 'mailto:jacoob.jr22@gmail.com?subject=Support YAM&body=Version : ' + (document.getElementById('stgVersionLabel') ? document.getElementById('stgVersionLabel').textContent : 'YAM');
      return;
    }

    // Signaler un bug : ouvrir modale
    if (t.id === 'stgReportBugBtn' || (t.closest && t.closest('#stgReportBugBtn'))) {
      _openBugModal(); return;
    }

    // Bug modal : sélection catégorie
    var bugCat = t.closest && t.closest('.stg-bug-cat');
    if (bugCat) {
      document.querySelectorAll('.stg-bug-cat').forEach(function(c){ c.classList.remove('selected'); });
      bugCat.classList.add('selected');
      return;
    }

    // Bug modal : envoyer
    if (t.id === 'stgBugSendBtn') { _sendBugReport(); return; }

    // Bug modal : annuler / fermer overlay
    if (t.id === 'stgBugCancelBtn') { _closeBugModal(); return; }
    if (t.id === 'stgBugOverlay' && t === document.getElementById('stgBugOverlay')) { _closeBugModal(); return; }

    // Accordion MDP
    if (t.id === 'stgPwdAccordionHeader' || (t.closest && t.closest('#stgPwdAccordionHeader'))) {
      _togglePwdAccordion(); return;
    }

    // Changer MDP
    if (t.id === 'acChangePwdBtn') { window.acChangePwd && window.acChangePwd(); return; }

    // Mon compte : enregistrer
    if (t.id === 'acSaveMonCompteBtn') { _saveMonCompte(); return; }

    // Supprimer compte : afficher confirm
    if (t.id === 'acDeleteAccountBtn' || (t.closest && t.closest('#acDeleteAccountBtn'))) {
      var dc = document.getElementById('acDeleteAccountConfirm');
      if (dc) dc.style.display = dc.style.display === 'none' ? 'block' : 'none';
      return;
    }
    if (t.id === 'acDeleteAccountConfirmYes') { _deleteAccount(); return; }
    if (t.id === 'acDeleteAccountConfirmNo') {
      var dc2 = document.getElementById('acDeleteAccountConfirm');
      if (dc2) dc2.style.display = 'none';
      return;
    }

    // 2FA : toggle btn
    if (t.id === 'stg2FAToggleBtn') { _2faStartEnroll(); return; }
    if (t.id === 'stg2FAVerifyBtn') { _2faVerify(); return; }
    if (t.id === 'stg2FACancelBtn') { _2faCancelEnroll(); return; }
    if (t.id === 'stg2FADisableBtn') { _2faDisable(); return; }

    // Admin monitoring
    if (t.id === 'stgAdminErrorsBtn') {
      var panel = document.getElementById('stgAdminErrorsPanel');
      if (!panel) return;
      if (panel.style.display === 'block') { panel.style.display = 'none'; t.textContent = '🛠 Monitoring erreurs'; return; }
      t.textContent = '⏳ Chargement...';
      fetch(SB_URL + '/rest/v1/errors_log_recent?limit=20', {
        headers: { 'apikey': SB_ANON_KEY, 'Authorization': 'Bearer ' + (yamGetAccessToken ? yamGetAccessToken() : '') }
      })
      .then(function(r){ return r.json(); })
      .then(function(rows){
        t.textContent = '🛠 Monitoring erreurs (' + rows.length + ')';
        if(!rows.length){
          panel.innerHTML = '<div style="font-size:12px;color:var(--muted);padding:8px 0;">Aucune erreur récente 🎉</div>';
        } else {
          panel.innerHTML = rows.map(function(err){
            var d = new Date(err.created_at).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
            return '<div style="border:1px solid var(--border);border-radius:8px;padding:8px;margin-bottom:6px;font-size:11px;">'+
              '<div style="font-weight:700;color:var(--text);margin-bottom:2px;">'+(err.message||'')+'</div>'+
              '<div style="color:var(--muted);">'+(err.context||'—')+' · '+d+'</div>'+
            '</div>';
          }).join('');
        }
        panel.style.display = 'block';
      })
      .catch(function(){ t.textContent = '🛠 Monitoring erreurs'; panel.style.display = 'block'; });
      return;
    }

    // Rows data-sub
    var row = t.closest && t.closest('.stg-row[data-sub]');
    if (row) { window.stgOpenSub && window.stgOpenSub(row.dataset.sub); return; }

    // stg-back dans sous-pages
    var backInSub = t.closest && t.closest('.stg-subpage .stg-back');
    if (backInSub) {
      var subPage = backInSub.closest('.stg-subpage');
      if (subPage) window.stgCloseSub && window.stgCloseSub(subPage.id); return;
    }

    // Couple actions
    if (t.id === 'acCopyBtn') { window.acCopyCode && window.acCopyCode(); return; }
    if (t.id === 'acUnlinkBtn') { window.acConfirmUnlink && window.acConfirmUnlink(); return; }
    if (t.closest && t.closest('#acUnlinkConfirm')) {
      var btns = document.querySelectorAll('#acUnlinkConfirm button');
      if (t === btns[0]) { window.acDoUnlink && window.acDoUnlink(); return; }
      if (t === btns[1]) { window.acCancelUnlink && window.acCancelUnlink(); return; }
    }
    if (t.closest && t.closest('#acLinkSection') && t.tagName === 'BUTTON') {
      window.acLinkPartner && window.acLinkPartner(); return;
    }
    if (t.closest && t.closest('#stgSubCouple') && t.tagName === 'BUTTON' && t.textContent.indexOf('Enregistrer') !== -1) {
      window.acSaveStartDate && window.acSaveStartDate(); return;
    }

    // Thème pills
    if (t.id === 'stgThemeDark')  { window.stgSetTheme && window.stgSetTheme('dark');  return; }
    if (t.id === 'stgThemeLight') { window.stgSetTheme && window.stgSetTheme('light'); return; }
    if (t.id === 'stgThemeAuto')  { window.stgSetTheme && window.stgSetTheme('auto');  return; }

    // Notifications : appel direct dans le toucher, exigé par iOS
    if (t.id === 'stgNotifBtn') { _stgNotifTap(t); return; }

    // Prefs tags
    var tag = t.closest && t.closest('.stg-tag[data-pref]');
    if (tag) { tag.classList.toggle('on'); _stgSavePrefs(); return; }
  });

  document.body.addEventListener('change', function(e) {
    if (e.target && e.target.id === 'acAvatarInput') {
      window.acHandleAvatarUpload && window.acHandleAvatarUpload(e.target);
    }
  });

  /* ──────────────────────────────────────────
     NAVIGATION SOUS-PAGES
  ────────────────────────────────────────── */
  window.stgOpenSub = function(id){
    var el = document.getElementById(id);
    if(el){ el.classList.add('active'); el.scrollTop = 0; }
    if(id === 'stgSubAppearance'){ _stgSyncTheme(); window.yamDecorRender && window.yamDecorRender(); }
    if(id === 'stgSubNotifs'){ document.getElementById('stgNotifMsg').textContent = ''; _stgSyncNotifs(); }
    if(id === 'stgSubPrefs') _stgLoadPrefs();
    if(id === 'stgSubSecurity') { _stgLoadEmail(); _2faCheckStatus(); }
    if(id === 'stgSubMonCompte') { _stgLoadEmail(); _loadMonCompte(); }

  };

  window.stgCloseSub = function(id){
    var el = document.getElementById(id);
    if(el) el.classList.remove('active');
  };

  /* ──────────────────────────────────────────
     NOTIFICATIONS (logique : app-core.js, yamPushState)
  ────────────────────────────────────────── */
  var _NOTIF = {   // état : [libellé, aide, bouton]
    actives:   ['Activées', 'Pour les couper : Réglages > Notifications > YAM.', 'Envoyer un test'],
    activer:   ['À activer', 'Sois prévenu quand un message arrive.', 'Activer'],
    attente:   ['Non connectées', 'Autorisées, mais pas encore reliées à YAM.', 'Réessayer'],
    bloquees:  ['Bloquées', 'Pour les autoriser : Réglages > Notifications > YAM.', ''],
    installer: ['Appli non installée', 'Dans Safari : Partager, puis Sur l\'écran d\'accueil.', ''],
    indispo:   ['Non disponibles', 'Cet appareil ne les prend pas en charge.', '']
  };
  function _stgSyncNotifs(){
    var etat = window.yamPushState(), n = _NOTIF[etat];
    var lbl = document.getElementById('stgNotifLabel'), btn = document.getElementById('stgNotifBtn');
    if(lbl) lbl.textContent = n[0];
    if(!btn) return;
    document.getElementById('stgNotifEtat').textContent = n[0];
    document.getElementById('stgNotifAide').textContent = n[1];
    document.getElementById('stgNotifDot').className = 'stg-2fa-dot ' + (etat === 'actives' ? 'on' : 'off');
    document.getElementById('stgNotifZone').style.display = n[2] ? '' : 'none';
    btn.textContent = n[2];
  }
  function _stgNotifTap(btn){
    var test = window.yamPushState() === 'actives', msg = document.getElementById('stgNotifMsg');
    var p = test ? window.yamPushTest() : window.yamPushActivate();
    btn.disabled = true; msg.textContent = '';
    p.then(function(r){
      msg.textContent = test ? (r ? 'Test envoyé' : 'Échec du test, réessaie') : (r === 'attente' ? 'Échec, réessaie' : '');
    }).then(function(){ btn.disabled = false; _stgSyncNotifs(); });
  }
  document.addEventListener('yam:push', _stgSyncNotifs);
  _stgSyncNotifs();

  /* ──────────────────────────────────────────
     EMAIL MASQUÉ
  ────────────────────────────────────────── */
  function _maskEmail(email){
    var parts = email.split('@');
    if(!parts[0] || !parts[1]) return email;
    var local = parts[0];
    var visible = local.length > 3 ? local.slice(0,3) : local.slice(0,1);
    return visible + '•••••@' + parts[1];
  }

  function _stgLoadEmail(){
    var el = document.getElementById('acEmailDisplay');
    if(!el) return;
    fetch(SB_URL + '/auth/v1/user', {
      headers: { 'apikey': SB_ANON_KEY, 'Authorization': 'Bearer ' + (yamGetAccessToken ? yamGetAccessToken() : '') }
    })
    .then(function(r){ return r.json(); })
    .then(function(data){
      if(data && data.email){ el.textContent = _maskEmail(data.email); }
      else { el.textContent = '—'; }
    })
    .catch(function(){ el.textContent = '—'; });
  }

  /* ──────────────────────────────────────────
     MON COMPTE — charger / enregistrer
  ────────────────────────────────────────── */
  function _loadMonCompte(){
    var u = yamGetUser ? yamGetUser() : null;
    if(!u) return;
    var pseudoEl = document.getElementById('acMonComptePseudo');
    var genreEl  = document.getElementById('acMonCompteGenre');
    var birthEl  = document.getElementById('acMonCompteBirth');
    if(pseudoEl) pseudoEl.value = u.pseudo || '';
    // Profil couleur : modifiable si pas encore lié, lecture seule sinon
    if(genreEl) {
      var hasPartner = !!u.partner_pseudo;
      var hintEl = document.getElementById('acGenreHint');
      if(hasPartner) {
        // Lecture seule
        genreEl.innerHTML = u.role === 'girl'
          ? '<span style="display:inline-flex;align-items:center;gap:5px;color:var(--accent);"><img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI1MCIgZmlsbD0iI2U4NDA2YSIvPjxwYXRoIGQ9Ik01MCA2MCBDNDggNTgsMzIgNDgsMzIgMzcgQzMyIDI5LDM5IDI1LDQ0IDI4IEM0NyAzMCw1MCAzNCw1MCAzNCBDNTAgMzQsNTMgMzAsNTYgMjggQzYxIDI1LDY4IDI5LDY4IDM3IEM2OCA0OCw1MiA1OCw1MCA2MFoiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC44NSkiLz48L3N2Zz4=" width="16" height="16" style="border-radius:50%;"> Rose</span>'
          : '<span style="display:inline-flex;align-items:center;gap:5px;color:#5b9cf6;"><img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI1MCIgZmlsbD0iIzBmNGRiMCIvPjxwYXRoIGQ9Ik01MCA2MCBDNDggNTgsMzIgNDgsMzIgMzcgQzMyIDI5LDM5IDI1LDQ0IDI4IEM0NyAzMCw1MCAzNCw1MCAzNCBDNTAgMzQsNTMgMzAsNTYgMjggQzYxIDI1LDY4IDI5LDY4IDM3IEM2OCA0OCw1MiA1OCw1MCA2MFoiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC44NSkiLz48L3N2Zz4=" width="16" height="16" style="border-radius:50%;"> Bleu</span>';
        if(hintEl) hintEl.textContent = '(non modifiable une fois lié)';
      } else {
        // Boutons de sélection
        if(hintEl) hintEl.textContent = '(modifiable tant que tu n\'es pas lié)';
        genreEl.innerHTML =
          '<div style="display:flex;gap:8px;margin-top:4px;">' +
            '<button id="acRoleBtnGirl" style="flex:1;padding:10px;border-radius:10px;border:2px solid ' + (u.role==='girl'?'var(--accent)':'var(--border)') + ';background:' + (u.role==='girl'?'rgba(232,90,124,0.1)':'var(--s2)') + ';color:var(--text);font-size:13px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;"><img src=\"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI1MCIgZmlsbD0iI2U4NDA2YSIvPjxwYXRoIGQ9Ik01MCA2MCBDNDggNTgsMzIgNDgsMzIgMzcgQzMyIDI5LDM5IDI1LDQ0IDI4IEM0NyAzMCw1MCAzNCw1MCAzNCBDNTAgMzQsNTMgMzAsNTYgMjggQzYxIDI1LDY4IDI5LDY4IDM3IEM2OCA0OCw1MiA1OCw1MCA2MFoiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC44NSkiLz48L3N2Zz4=\" width=\"18\" height=\"18\" style=\"flex-shrink:0;border-radius:50%;vertical-align:middle;\"> Rose</button>' +
            '<button id="acRoleBtnBoy" style="flex:1;padding:10px;border-radius:10px;border:2px solid ' + (u.role==='boy'?'#5b9cf6':'var(--border)') + ';background:' + (u.role==='boy'?'rgba(91,156,246,0.1)':'var(--s2)') + ';color:var(--text);font-size:13px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;"><img src=\"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI1MCIgZmlsbD0iIzBmNGRiMCIvPjxwYXRoIGQ9Ik01MCA2MCBDNDggNTgsMzIgNDgsMzIgMzcgQzMyIDI5LDM5IDI1LDQ0IDI4IEM0NyAzMCw1MCAzNCw1MCAzNCBDNTAgMzQsNTMgMzAsNTYgMjggQzYxIDI1LDY4IDI5LDY4IDM3IEM2OCA0OCw1MiA1OCw1MCA2MFoiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC44NSkiLz48L3N2Zz4=\" width=\"18\" height=\"18\" style=\"flex-shrink:0;border-radius:50%;vertical-align:middle;\"> Bleu</button>' +
          '</div>';
        // Attacher les listeners APRÈS injection dans le DOM (CSP : pas de onclick inline)
        var bg = document.getElementById('acRoleBtnGirl');
        var bb = document.getElementById('acRoleBtnBoy');
        if(bg) bg.addEventListener('click', function(){ window._acSelectRole('girl'); });
        if(bb) bb.addEventListener('click', function(){ window._acSelectRole('boy'); });
      }
    }
    // Date de naissance stockée dans user_metadata
    fetch(SB_URL + '/auth/v1/user', {
      headers: { 'apikey': SB_ANON_KEY, 'Authorization': 'Bearer ' + (yamGetAccessToken ? yamGetAccessToken() : '') }
    })
    .then(function(r){ return r.json(); })
    .then(function(data){
      if(data && data.user_metadata){
        if(birthEl && data.user_metadata.birth_date) birthEl.value = data.user_metadata.birth_date;
      }
    })
    .catch(function(){});
  }

  // Sélection role en temps réel (visuel uniquement, sauvegardé via Enregistrer)
  var _pendingRole = null;
  window._acSelectRole = function(role) {
    _pendingRole = role;
    var btnGirl = document.getElementById('acRoleBtnGirl');
    var btnBoy  = document.getElementById('acRoleBtnBoy');
    if(btnGirl) { btnGirl.style.border = role==='girl' ? '2px solid var(--accent)' : '2px solid var(--border)'; btnGirl.style.background = role==='girl' ? 'rgba(232,90,124,0.1)' : 'var(--s2)'; }
    if(btnBoy)  { btnBoy.style.border  = role==='boy'  ? '2px solid #5b9cf6'       : '2px solid var(--border)'; btnBoy.style.background  = role==='boy'  ? 'rgba(91,156,246,0.1)'  : 'var(--s2)'; }
  };

  function _saveMonCompte(){
    var u = yamGetUser ? yamGetUser() : null;
    if(!u) return;
    var pseudoEl = document.getElementById('acMonComptePseudo');
    var genreEl  = document.getElementById('acMonCompteGenre');
    var birthEl  = document.getElementById('acMonCompteBirth');
    var msg      = document.getElementById('acMonCompteMsg');
    var newPseudo = pseudoEl ? pseudoEl.value.trim() : '';
    var birth     = birthEl ? birthEl.value : '';

    if(!newPseudo || newPseudo.length < 2){
      if(msg){ msg.textContent = '⚠️ Pseudo trop court (2 min)'; msg.style.color = '#e05555'; } return;
    }
    if(msg){ msg.textContent = '⏳ Enregistrement...'; msg.style.color = 'var(--muted)'; }

    var token = yamGetAccessToken ? yamGetAccessToken() : '';
    // Mettre à jour user_metadata (genre + naissance) via Supabase Auth
    fetch(SB_URL + '/auth/v1/user', {
      method: 'PUT',
      headers: { 'apikey': SB_ANON_KEY, 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: { birth_date: birth } })
    })
    .then(function(r){ return r.json(); })
    .then(function(){
      // Mettre à jour le pseudo si changé
      var steps = [];
      if(newPseudo !== u.pseudo){
        steps.push(window.v3Auth ? window.v3Auth('update_pseudo', { user_id: u.id, new_pseudo: newPseudo }) : Promise.resolve({ ok: true }));
      }
      // Mettre à jour le role si changé (seulement si pas encore lié)
      if(_pendingRole && _pendingRole !== u.role && !u.partner_pseudo){
        steps.push(window.v3Auth ? window.v3Auth('update_role', { new_role: _pendingRole }) : Promise.resolve({ ok: true }));
      }
      return steps.length ? Promise.all(steps) : Promise.resolve([{ ok: true }]);
    })
    .then(function(results){
      var allOk = !results || results.every(function(r){ return !r || !r.error; });
      if(!allOk){
        var firstErr = results.find(function(r){ return r && r.error; });
        if(msg){ msg.textContent = '❌ ' + (firstErr ? firstErr.error : 'Erreur'); msg.style.color = '#e05555'; }
      } else {
        _pendingRole = null;
        if(msg){ msg.textContent = '✅ Informations enregistrées !'; msg.style.color = 'var(--green)'; }
        if(window.v2RefreshSession) window.v2RefreshSession().then(function(fu){
          if(window.v2ApplyDynamicNames) v2ApplyDynamicNames();
          var card = document.getElementById('acPseudo');
          if(card) card.textContent = (fu && fu.pseudo) || newPseudo;
        });
        setTimeout(function(){ if(msg) msg.textContent = ''; }, 3000);
      }
    })
    .catch(function(){
      if(msg){ msg.textContent = '❌ Erreur réseau'; msg.style.color = '#e05555'; }
    });
  }

  /* ──────────────────────────────────────────
     SUPPRIMER COMPTE
  ────────────────────────────────────────── */
  function _deleteAccount(){
    var u = yamGetUser ? yamGetUser() : null;
    var msg = document.getElementById('acDeleteAccountMsg');
    if(!u){ if(msg){ msg.textContent = '⚠️ Non connecté'; } return; }
    if(msg){ msg.textContent = '⏳ Suppression en cours...'; }

    window.v3Auth('delete_account', { user_id: u.id })
    .then(function(res){
      if(res && res.error){
        if(msg){ msg.textContent = '❌ ' + res.error; }
      } else {
        if(msg){ msg.textContent = '✅ Compte supprimé. Au revoir 👋'; }
        setTimeout(function(){ window.nativeLogout && window.nativeLogout(); }, 2000);
      }
    })
    .catch(function(){
      if(msg){ msg.textContent = '❌ Erreur réseau'; }
    });
  }

  /* ──────────────────────────────────────────
     ACCORDÉON MDP
  ────────────────────────────────────────── */
  function _togglePwdAccordion(){
    var body  = document.getElementById('stgPwdAccordionBody');
    var arrow = document.getElementById('stgPwdAccordionArrow');
    if(!body) return;
    var open = body.classList.toggle('open');
    if(arrow) arrow.classList.toggle('open', open);
  }

  /* ──────────────────────────────────────────
     VIDER LE CACHE
  ────────────────────────────────────────── */
  function _clearCache(){
    var status = document.getElementById('stgClearCacheStatus');
    if(status) status.textContent = '⏳';
    if('caches' in window){
      caches.keys().then(function(keys){
        return Promise.all(keys.map(function(k){ return caches.delete(k); }));
      }).then(function(){
        if(status) status.textContent = '✅';
        setTimeout(function(){ location.reload(); }, 800);
      }).catch(function(){
        if(status) status.textContent = '❌';
      });
    } else {
      if(status) status.textContent = '✅';
      setTimeout(function(){ location.reload(); }, 500);
    }
  }

  /* ──────────────────────────────────────────
     SIGNALER UN BUG
  ────────────────────────────────────────── */
  function _openBugModal(){
    var ov = document.getElementById('stgBugOverlay');
    if(ov) ov.classList.add('open');
    document.querySelectorAll('.stg-bug-cat').forEach(function(c){ c.classList.remove('selected'); });
    var desc = document.getElementById('stgBugDesc');
    if(desc) desc.value = '';
    var msg = document.getElementById('stgBugMsg');
    if(msg) msg.textContent = '';
  }

  function _closeBugModal(){
    var ov = document.getElementById('stgBugOverlay');
    if(ov) ov.classList.remove('open');
  }

  function _sendBugReport(){
    var selected = document.querySelector('.stg-bug-cat.selected');
    var desc     = document.getElementById('stgBugDesc');
    var msg      = document.getElementById('stgBugMsg');
    var btn      = document.getElementById('stgBugSendBtn');

    if(!selected){
      if(msg){ msg.textContent = 'Sélectionne une catégorie'; msg.style.color = '#e05555'; }
      return;
    }

    var cat       = selected.dataset.cat;
    var catLabel  = selected.querySelector('.stg-bug-cat-label').textContent;
    var descText  = desc ? desc.value.trim() : '';
    var u         = yamGetUser ? yamGetUser() : null;
    var userInfo  = u ? u.pseudo + ' (' + u.role + ')' : 'inconnu';
    var version   = document.getElementById('stgVersionLabel') ? document.getElementById('stgVersionLabel').textContent : 'YAM';

    var body = 'Catégorie : ' + catLabel + '\n' +
               'Utilisateur : ' + userInfo + '\n' +
               'Version : ' + version + '\n' +
               'Description : ' + (descText || '(non renseignée)');

    if(msg){ msg.textContent = 'Envoi en cours...'; msg.style.color = 'var(--muted)'; }
    if(btn) btn.disabled = true;

    // Log en base d'abord ; « Merci » seulement si l'envoi a réussi (mailto en secours si échec)
    var mailto = 'mailto:jacoob.jr22@gmail.com?subject=' + encodeURIComponent('[YAM Bug] ' + catLabel) + '&body=' + encodeURIComponent(body);
    yamFetchOk(SB_URL + '/rest/v1/errors_log', {
      method: 'POST',
      headers: sb2Headers({ 'Prefer': 'return=minimal' }),
      body: JSON.stringify({ message: '[BUG SIGNALÉ] ' + catLabel, context: descText, couple_id: u ? u.couple_id : null })
    }).then(function(){
      if(msg){ msg.textContent = 'Merci pour ton signalement !'; msg.style.color = 'var(--green)'; }
      if(btn) btn.disabled = false;
      setTimeout(_closeBugModal, 2000);
    }).catch(function(e){
      if(msg){
        msg.style.color = 'var(--red, #e53935)';
        msg.innerHTML = 'Envoi impossible : ' + escHtml(e.message) + '. <a href="#" id="bugRetryLnk">Réessayer</a> · <a href="#" id="bugMailLnk">Envoyer par e-mail</a>';
        var r1 = document.getElementById('bugRetryLnk'), r2 = document.getElementById('bugMailLnk');
        if(r1) r1.addEventListener('click', function(ev){ ev.preventDefault(); _sendBugReport(); });
        if(r2) r2.addEventListener('click', function(ev){ ev.preventDefault(); window.location.href = mailto; });
      }
      if(btn) btn.disabled = false;
    });
  }

  /* ──────────────────────────────────────────
     2FA TOTP — Supabase Auth MFA
  ────────────────────────────────────────── */
  // ─── Client Supabase SDK pour MFA ────────────────────────────────
  // Une seule instance globale — jamais réinitialisée pour éviter
  // "Multiple GoTrueClient instances detected"
  var _supabaseAuth = null;
  // Client et factorId actifs pendant un enrollment en cours
  var _mfaActiveClient   = null;
  var _mfaActiveFactorId = null;

  // Charge qrcode.js une seule fois, retourne une Promise
  function _loadQRLib(){
    if(window.QRCode) return Promise.resolve();
    return new Promise(function(resolve, reject){
      var s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
      s.onload  = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function _getSupabaseClient(){
    if(_supabaseAuth) return _supabaseAuth;
    if(window.supabase && window.supabase.createClient){
      _supabaseAuth = window.supabase.createClient(SB_URL, SB_ANON_KEY, {
        auth: {
          storage:          localStorage,
          autoRefreshToken: false,  // on gère nous-mêmes la session
          persistSession:   false,  // évite les conflits avec yam_session_v3
          detectSessionInUrl: false,
        }
      });
    }
    return _supabaseAuth;
  }

  // Injecte la session courante dans le SDK puis retourne le client
  // Appelé systématiquement avant tout appel mfa.*
  function _getSupabaseClientReady(){
    var sc = _getSupabaseClient();
    if(!sc) return Promise.resolve(null);
    try {
      var _sess = JSON.parse(localStorage.getItem('yam_session_v3') || '{}');
      if(_sess.access_token && _sess.refresh_token){
        return sc.auth.setSession({
          access_token:  _sess.access_token,
          refresh_token: _sess.refresh_token
        }).then(function(){ return sc; }).catch(function(){ return sc; });
      }
    } catch(_e){}
    return Promise.resolve(sc);
  }

  // Supprime TOUS les factors TOTP non-vérifiés pour éviter le 422 "already exists"
  function _2faCleanUnverified(sc){
    return sc.auth.mfa.listFactors().then(function(listRes){
      if(listRes.error || !listRes.data) return Promise.resolve();
      var unverified = (listRes.data.all || []).filter(function(f){
        return f.factor_type === 'totp' && f.status === 'unverified';
      });
      if(!unverified.length) return Promise.resolve();
      return Promise.all(unverified.map(function(f){
        return sc.auth.mfa.unenroll({ factorId: f.id }).catch(function(){});
      }));
    });
  }

  // n°46 : Annuler l'activation en cours (supprime le facteur non vérifié et referme le bloc)
  function _2faCancelEnroll(){
    var enrollSec = document.getElementById('stg2FAEnrollSection');
    var enrollMsg = document.getElementById('stg2FAEnrollMsg');
    var inp = document.getElementById('stg2FAVerifyInput');
    var qr  = document.getElementById('stg2FAQrImg');
    _mfaActiveClient = null; _mfaActiveFactorId = null;
    if(enrollSec) enrollSec.style.display = 'none';
    if(inp) inp.value = '';
    if(qr) qr.innerHTML = '';
    if(enrollMsg) enrollMsg.textContent = '';
    _getSupabaseClientReady().then(function(sc){ if(sc) return _2faCleanUnverified(sc); }).catch(function(){});
  }

  function _2faCheckStatus(){
    var dot   = document.getElementById('stg2FADot');
    var label = document.getElementById('stg2FALabel');
    var mainLabel = document.getElementById('stg2FAStatusLabel');
    var toggleBtn = document.getElementById('stg2FAToggleBtn');
    var enrollSec = document.getElementById('stg2FAEnrollSection');
    var disableSec= document.getElementById('stg2FADisableSection');

    _getSupabaseClientReady().then(function(sc){
    if(!sc){ return; }

    sc.auth.mfa.listFactors().then(function(res){
      if(res.error){ return; }
      var totpFactors = (res.data && res.data.totp) ? res.data.totp : [];
      var verified    = totpFactors.filter(function(f){ return f.factor_type === 'totp' && f.status === 'verified'; });
      var isActive    = verified.length > 0;

      if(dot){ dot.className = 'stg-2fa-dot ' + (isActive ? 'on' : 'off'); }
      if(label){ label.textContent = isActive ? 'Activée' : 'Non activée'; }
      if(mainLabel){ mainLabel.textContent = isActive ? 'Activée' : 'Désactivée'; }
      if(toggleBtn){
        toggleBtn.style.display = isActive ? 'none' : '';   /* activée : le seul bouton est celui de la partie Désactiver */
      }
      if(enrollSec)  enrollSec.style.display  = 'none';
      if(disableSec) disableSec.style.display  = isActive ? 'block' : 'none';

      // Stocker si actif pour le toggle btn
      if(toggleBtn) toggleBtn.dataset.mfaActive = isActive ? '1' : '0';
    }).catch(function(){});
    }); // fin _getSupabaseClientReady
  }

  function _2faStartEnroll(){
    var btn = document.getElementById('stg2FAToggleBtn');
    var isActive = btn && btn.dataset.mfaActive === '1';

    if(isActive){
      var dis = document.getElementById('stg2FADisableSection');
      if(dis){ dis.style.display = dis.style.display === 'block' ? 'none' : 'block'; }
      return;
    }

    var enrollSec   = document.getElementById('stg2FAEnrollSection');
    var qrImg       = document.getElementById('stg2FAQrImg');
    var secretEl    = document.getElementById('stg2FASecret');
    var verifyInput = document.getElementById('stg2FAVerifyInput');
    var enrollMsg   = document.getElementById('stg2FAEnrollMsg');

    if(enrollSec) enrollSec.style.display = 'block';
    if(verifyInput) verifyInput.value = '';
    if(enrollMsg){ enrollMsg.textContent = '\u23f3 G\u00e9n\u00e9ration du QR code...'; enrollMsg.style.color = 'var(--muted)'; }

    _getSupabaseClientReady().then(function(sc){
    if(!sc){ if(enrollMsg){ enrollMsg.textContent = '\u274c Client non disponible'; enrollMsg.style.color='#e05555'; } return; }

    function _showQR(data){
      if(enrollMsg) enrollMsg.textContent = '';
      // Stocker le client ET le factorId pour _2faVerify — ne pas rappeler setSession entre les deux
      _mfaActiveClient   = sc;
      _mfaActiveFactorId = data.id;
      if(enrollSec) enrollSec.dataset.factorId = data.id;

      // Extraire le secret depuis data.totp.secret ou depuis le totp_uri
      var secret = (data.totp && data.totp.secret) ? data.totp.secret : null;
      if(!secret && data.totp && data.totp.uri){
        var m = data.totp.uri.match(/[?&]secret=([A-Z2-7]+)/i);
        if(m) secret = m[1].toUpperCase();
      }
      if(secretEl){ secretEl.textContent = secret || '\u2014'; }

      // Générer le QR code avec qrcode.js depuis le totp_uri
      // On n'utilise PAS le SVG/image de Supabase (rogné, mal encodé)
      var totpUri = (data.totp && data.totp.uri) ? data.totp.uri : null;
      if(qrImg && totpUri){
        qrImg.innerHTML = '';
        _loadQRLib().then(function(){
          try {
            new window.QRCode(qrImg, {
              text:         totpUri,
              width:        200,
              height:       200,
              colorDark:    '#000000',
              colorLight:   '#ffffff',
              correctLevel: window.QRCode.CorrectLevel.M
            });
          } catch(e){
            // Fallback : data URI Supabase si qrcode.js échoue
            if(data.totp && data.totp.qr_code){
              var img = document.createElement('img');
              img.src = data.totp.qr_code;
              img.style.cssText = 'width:200px;height:200px;display:block;';
              qrImg.appendChild(img);
            }
          }
        }).catch(function(){
          if(data.totp && data.totp.qr_code){
            var img = document.createElement('img');
            img.src = data.totp.qr_code;
            img.style.cssText = 'width:200px;height:200px;display:block;';
            qrImg.appendChild(img);
          }
        });
      }
    }

    // Nettoyer TOUS les factors non-vérifiés AVANT d'enroller
    // Évite le 422 "already exists" quelle que soit sa formulation
    if(enrollMsg){ enrollMsg.textContent = '\u23f3 Pr\u00e9paration...'; enrollMsg.style.color='var(--muted)'; }
    _2faCleanUnverified(sc).then(function(){
      return sc.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'YAM App' });
    }).then(function(res){
      if(res.error){
        if(enrollMsg){ enrollMsg.textContent = '\u274c ' + (res.error.message || 'Erreur enrollment'); enrollMsg.style.color='#e05555'; }
        return;
      }
      _showQR(res.data);
    }).catch(function(err){
      if(enrollMsg){ enrollMsg.textContent = '\u274c Erreur : ' + (err.message||'inconnue'); enrollMsg.style.color='#e05555'; }
    });
    }); // fin _getSupabaseClientReady
  }

  function _2faVerify(){
    var enrollSec   = document.getElementById('stg2FAEnrollSection');
    var verifyInput = document.getElementById('stg2FAVerifyInput');
    var enrollMsg   = document.getElementById('stg2FAEnrollMsg');
    // Réutiliser le factorId et client stockés lors de l'enrollment — pas de setSession supplémentaire
    var factorId = _mfaActiveFactorId || (enrollSec ? enrollSec.dataset.factorId : null);
    var code     = verifyInput ? verifyInput.value.trim() : '';

    if(!factorId){ if(enrollMsg){ enrollMsg.textContent = '⚠️ Lance d\'abord l\'enrollment'; enrollMsg.style.color='#e05555'; } return; }
    if(!/^\d{6}$/.test(code)){ if(enrollMsg){ enrollMsg.textContent = '⚠️ Code à 6 chiffres requis'; enrollMsg.style.color='#e05555'; } return; }
    if(enrollMsg){ enrollMsg.textContent = '⏳ Vérification...'; enrollMsg.style.color='var(--muted)'; }

    var sc = _mfaActiveClient;
    if(!sc){
      if(enrollMsg){ enrollMsg.textContent = '❌ Session expirée — clique à nouveau sur Activer'; enrollMsg.style.color='#e05555'; }
      return;
    }
    sc.auth.mfa.challengeAndVerify({ factorId: factorId, code: code }).then(function(res){
      if(res.error){
        if(enrollMsg){ enrollMsg.textContent = '❌ Code incorrect — réessaie'; enrollMsg.style.color='#e05555'; }
        return;
      }
      if(enrollMsg){ enrollMsg.textContent = '✅ Double authentification activée !'; enrollMsg.style.color='var(--green)'; }
      if(enrollSec) enrollSec.style.display = 'none';
      _mfaActiveClient   = null;
      _mfaActiveFactorId = null;
      setTimeout(function(){ _2faCheckStatus(); }, 500);
    }).catch(function(err){
      if(enrollMsg){ enrollMsg.textContent = '❌ ' + (err.message||'Erreur'); enrollMsg.style.color='#e05555'; }
    });
  }

  function _2faDisable(){
    var disableInput = document.getElementById('stg2FADisableInput');
    var disableMsg   = document.getElementById('stg2FADisableMsg');
    var code = disableInput ? disableInput.value.trim() : '';

    if(!/^\d{6}$/.test(code)){ if(disableMsg){ disableMsg.textContent = '⚠️ Code à 6 chiffres requis'; disableMsg.style.color='#e05555'; } return; }
    if(disableMsg){ disableMsg.textContent = '⏳ Désactivation...'; disableMsg.style.color='var(--muted)'; }

    _getSupabaseClientReady().then(function(sc){
    if(!sc){ if(disableMsg){ disableMsg.textContent = '❌ Client non disponible'; disableMsg.style.color='#e05555'; } return; }
    sc.auth.mfa.listFactors().then(function(res){
      if(res.error) throw res.error;
      var totpFactors = (res.data && res.data.totp) ? res.data.totp : [];
      var factor = totpFactors.find(function(f){ return f.status === 'verified'; });
      if(!factor) throw new Error('Aucun facteur 2FA actif');
      // Vérifier d'abord le code avant de désinscrire
      return sc.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code }).then(function(verRes){
        if(verRes.error) throw verRes.error;
        return sc.auth.mfa.unenroll({ factorId: factor.id });
      });
    }).then(function(unenrollRes){
      if(unenrollRes && unenrollRes.error) throw unenrollRes.error;
      if(disableMsg){ disableMsg.textContent = '✅ Double authentification désactivée'; disableMsg.style.color='var(--green)'; }
      if(disableInput) disableInput.value = '';
      setTimeout(function(){ _2faCheckStatus(); }, 500);
    }).catch(function(err){
      if(disableMsg){ disableMsg.textContent = '❌ ' + (err.message||'Code incorrect'); disableMsg.style.color='#e05555'; }
    });
    }); // fin _getSupabaseClientReady
  }

  /* ──────────────────────────────────────────
     THÈME
  ────────────────────────────────────────── */
  function _stgSyncTheme(){
    var isLight = document.body.classList.contains('light') || document.documentElement.classList.contains('light');
    var d = document.getElementById('stgThemeDark');
    var l = document.getElementById('stgThemeLight');
    var mode = ''; try{ mode = localStorage.getItem('jayana_theme'); }catch(e){}
    var a = document.getElementById('stgThemeAuto');
    if(d) d.classList.toggle('active', mode !== 'auto' && !isLight);
    if(l) l.classList.toggle('active', mode !== 'auto' && isLight);
    if(a) a.classList.toggle('active', mode === 'auto');
    var lbl = document.getElementById('stgThemeLabel');
    if(lbl) lbl.textContent = mode === 'auto' ? 'Auto' : (isLight ? 'Clair' : 'Sombre');
  }

  window.stgSetTheme = function(theme){
    if(typeof window.yamSetThemeMode === 'function') window.yamSetThemeMode(theme);
    setTimeout(_stgSyncTheme, 100);
  };

  /* ──────────────────────────────────────────
     PRÉFÉRENCES
  ────────────────────────────────────────── */
  var _PREFS_KEY = 'yam_user_prefs';

  function _stgLoadPrefs(){
    var saved = {};
    try{ saved = JSON.parse(localStorage.getItem(_PREFS_KEY) || '{}'); }catch(e){}
    document.querySelectorAll('.stg-tag[data-pref]').forEach(function(tag){
      tag.classList.toggle('on', !!saved[tag.dataset.pref]);
    });
  }

  function _stgSavePrefs(){
    var prefs = {};
    document.querySelectorAll('.stg-tag[data-pref].on').forEach(function(tag){
      prefs[tag.dataset.pref] = true;
    });
    localStorage.setItem(_PREFS_KEY, JSON.stringify(prefs));
    var msg = document.getElementById('stgPrefsSaveMsg');
    if(msg){ msg.textContent = '✅ Sauvegardé'; setTimeout(function(){ msg.textContent=''; }, 2000); }
  }

  /* ──────────────────────────────────────────
     SYNC COUPLE INLINE (carte profil)
  ────────────────────────────────────────── */
  window._stgSyncCoupleInline = function(){
    _stgSyncTheme(); _2faCheckStatus();   /* lignes Apparence et Double authentification justes dès l'ouverture */
    var u = yamGetUser ? yamGetUser() : null;
    var el = document.getElementById('acCoupleInlineText');
    if(!el) return;
    if(u && u.partner_pseudo){
      el.textContent = 'Avec ' + u.partner_pseudo;
    } else {
      el.textContent = 'Pas encore lié';
    }
  };

})();


window.openAccountModal = function(){
  var view = document.getElementById('settingsView');
  if(!view) return;
  view.classList.add('active');
  document.body.classList.add('settings-open');
  document.documentElement.setAttribute('data-yam-settings', '1');   // couleur de la zone sûre (sans :has, absent d'iOS < 15.4)
  view.scrollTop = 0;   // toujours repartir d'en haut (la position était gardée entre deux ouvertures)
  document.querySelectorAll('.stg-subpage').forEach(function(sp){ sp.scrollTop = 0; });

  // Afficher la version du cache SW
  if('caches' in window) {
    caches.keys().then(function(keys) {
      var swCache = keys.filter(function(k){ return /^yam-v\d+$/.test(k); }).sort(function(x,y){ return parseInt(y.slice(5),10)-parseInt(x.slice(5),10); })[0] || '';
      var el = document.getElementById('stgVersionLabel');
      if(el && swCache) el.textContent = swCache + ' — You And Me';
    });
  }
  // Fermer le popup profil et le picker d'humeur (avec son voile sombre) si ouverts
  var pp = document.getElementById('profilePopup');
  if(pp) pp.classList.remove('open');
  if(window.closeMoodPicker) window.closeMoodPicker();

  // Rafraîchir la session pour avoir les données les plus récentes
  if(window.v2RefreshSession){
    v2RefreshSession().then(function(u){
      if(!u) u = yamGetUser();
      _populateAccountModal(u);
    });
  } else {
    var u = yamGetUser ? yamGetUser() : null;
    _populateAccountModal(u);
  }
};

// Fonction interne pour remplir le modal avec les données utilisateur
function _populateAccountModal(u){
  if(!u) return;

  var emojiEl = document.getElementById('acAvatarEmoji');
  if(emojiEl){ emojiEl.textContent = ''; emojiEl.style.cssText = 'width:100%;height:100%;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;'; emojiEl.innerHTML = u.role === 'girl' ? '<img src="assets/images/profil_girl.png" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;">' : '<img src="assets/images/profil_boy.png" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;">'; }
  document.getElementById('acPseudo').textContent      = u.pseudo || '—';

  var badge = document.getElementById('acRoleBadge');
  if(u.role === 'girl'){
    badge.innerHTML = '<img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI1MCIgZmlsbD0iI2U4NDA2YSIvPjxwYXRoIGQ9Ik01MCA2MCBDNDggNTgsMzIgNDgsMzIgMzcgQzMyIDI5LDM5IDI1LDQ0IDI4IEM0NyAzMCw1MCAzNCw1MCAzNCBDNTAgMzQsNTMgMzAsNTYgMjggQzYxIDI1LDY4IDI5LDY4IDM3IEM2OCA0OCw1MiA1OCw1MCA2MFoiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC44NSkiLz48L3N2Zz4=" width="14" height="14" style="border-radius:50%;vertical-align:middle;margin-right:4px;">Rose';
    badge.style.background = 'rgba(232,121,160,0.15)';
    badge.style.color = '#e879a0';
  } else {
    badge.innerHTML = '<img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI1MCIgZmlsbD0iIzBmNGRiMCIvPjxwYXRoIGQ9Ik01MCA2MCBDNDggNTgsMzIgNDgsMzIgMzcgQzMyIDI5LDM5IDI1LDQ0IDI4IEM0NyAzMCw1MCAzNCw1MCAzNCBDNTAgMzQsNTMgMzAsNTYgMjggQzYxIDI1LDY4IDI5LDY4IDM3IEM2OCA0OCw1MiA1OCw1MCA2MFoiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC44NSkiLz48L3N2Zz4=" width="14" height="14" style="border-radius:50%;vertical-align:middle;margin-right:4px;">Bleu';
    badge.style.background = 'rgba(91,156,246,0.15)';
    badge.style.color = '#5b9cf6';
  }

  var partnerPseudo = u.partner_pseudo || null;
  document.getElementById('acPartnerName').textContent = partnerPseudo || '(pas encore lié)';

  // Sync couple inline sur la carte profil
  if(window._stgSyncCoupleInline) window._stgSyncCoupleInline();

  // Bouton délier : visible seulement si partenaire lié
  var unlinkBtn = document.getElementById('acUnlinkBtn');
  if(unlinkBtn) unlinkBtn.style.display = partnerPseudo ? '' : 'none';
  var unlinkConfirm = document.getElementById('acUnlinkConfirm');
  if(unlinkConfirm) unlinkConfirm.style.display = 'none';
  var unlinkMsg = document.getElementById('acUnlinkMsg');
  if(unlinkMsg) unlinkMsg.textContent = '';

  var linkSec = document.getElementById('acLinkSection');
  if(linkSec){
    linkSec.style.display = partnerPseudo ? 'none' : '';
    var li = document.getElementById('acLinkCode'); if(li) li.value = '';
    var lm = document.getElementById('acLinkMsg');  if(lm) lm.textContent = '';
  }

  // Avatar photo : charger depuis storage si disponible
  _acLoadAvatarPhoto(u);

  var code = u.couple_code || u.couple_id || '—';
  document.getElementById('acCoupleCode').textContent = code;

  var startDateField = document.getElementById('acStartDate');
  var startDateGroup = startDateField ? startDateField.closest('.stg-group') : null;
  var startDateLabel = startDateGroup ? startDateGroup.previousElementSibling : null;
  if(!partnerPseudo) {
    if(startDateGroup) startDateGroup.style.display = 'none';
    var soloNote = document.getElementById('acStartDateSoloNote');
    if(!soloNote) {
      soloNote = document.createElement('div');
      soloNote.id = 'acStartDateSoloNote';
      soloNote.style.cssText = 'font-size:13px;color:var(--muted);padding:10px 16px 14px;';
      soloNote.textContent = '\u2764\uFE0F Lie ton/ta partenaire pour définir votre date de début ensemble.';
      if(startDateLabel) startDateLabel.after(soloNote);
    }
    soloNote.style.display = '';
  } else {
    if(startDateGroup) startDateGroup.style.display = '';
    var soloNote2 = document.getElementById('acStartDateSoloNote');
    if(soloNote2) soloNote2.style.display = 'none';
    var dateVal = (window.YAM_COUPLE && window.YAM_COUPLE.start_date) || '2024-10-29T00:00:00';
    if(startDateField){
      startDateField.value = dateVal.split('T')[0];
      var t0 = new Date(); startDateField.max = t0.getFullYear() + '-' + String(t0.getMonth() + 1).padStart(2, '0') + '-' + String(t0.getDate()).padStart(2, '0');
    }
  }

  ['acOldPwd','acNewPwd','acConfirmPwd'].forEach(function(id){
    var el = document.getElementById(id); if(el) el.value = '';
  });
  document.getElementById('acPwdMsg').textContent = '';
  document.getElementById('acStartDateMsg').textContent = '';

  // Bouton admin -- injecte dynamiquement si is_admin=true
  // Le HTML est genere au chargement avant que la session soit dispo,
  // donc is_admin est false a ce moment -> bouton absent du DOM.
  // On l'injecte ici au premier openAccountModal avec session valide.
  if (u.is_admin === true && !document.getElementById('stgAdminErrorsBtn')) {
    var logoutBtn = document.getElementById('stgLogoutBtn');
    if (logoutBtn && logoutBtn.parentElement) {
      var adminWrap = document.createElement('div');
      adminWrap.style.cssText = 'margin-top:8px;padding:0 0 8px;';
      adminWrap.innerHTML =
        '<button class="stg-btn" id="stgAdminErrorsBtn" style="background:rgba(100,100,100,.1);border:1.5px solid rgba(100,100,100,.3);color:var(--muted);font-size:11px;">' + yamSIcon('tools') + 'Monitoring erreurs</button>' +
        '<div id="stgAdminErrorsPanel" style="display:none;margin-bottom:12px;"></div>';
      logoutBtn.parentElement.insertAdjacentElement('afterend', adminWrap);
    }
  }
}

window.closeAccountModal = function(){
  var view = document.getElementById('settingsView');
  if(!view) return;
  // Fermer toutes les sous-pages d'abord
  document.querySelectorAll('.stg-subpage.active').forEach(function(sp){ sp.classList.remove('active'); });
  view.classList.remove('active');
  document.body.classList.remove('settings-open');
  document.documentElement.removeAttribute('data-yam-settings');
  // Scroll reset
  view.scrollTop = 0;
};

window.acCopyCode = function(){
  var code = document.getElementById('acCoupleCode').textContent;
  var btn  = document.getElementById('acCopyBtn');
  if(!code || code === '—') return;
  var ok = function(){ btn.textContent = '✅ Copié !'; setTimeout(function(){ btn.textContent = 'Copier'; }, 2000); };
  var ko = function(){ btn.textContent = '❌ Copie impossible'; setTimeout(function(){ btn.textContent = 'Copier'; }, 2500); };
  var legacy = function(){
    var tmp = document.createElement('input'), res = false;
    tmp.value = code; document.body.appendChild(tmp);
    tmp.select(); try{ res = document.execCommand('copy'); }catch(e){}
    document.body.removeChild(tmp);
    res ? ok() : ko();
  };
  if(navigator.clipboard){ navigator.clipboard.writeText(code).then(ok).catch(legacy); } else { legacy(); }
};

window.acSaveStartDate = function(){
  var val = document.getElementById('acStartDate').value;
  var msg = document.getElementById('acStartDateMsg');
  if(!val){ msg.textContent = '⚠️ Choisis une date'; msg.style.color = '#e05555'; return; }
  var u = yamGetUser ? yamGetUser() : null;
  if(!u || !u.couple_id){ msg.textContent = '⚠️ Couple non lié'; msg.style.color = '#e05555'; return; }

  msg.textContent = '⏳ Enregistrement...'; msg.style.color = 'var(--muted)';
  var isoDate = val + 'T00:00:00';
  if(yamParseDay(val) > new Date()){
    msg.textContent = '⚠️ La date ne peut pas être dans le futur'; msg.style.color = '#e05555'; return;
  }

  // Utiliser fetch direct avec service key n'est pas possible côté client.
  // On passe par l'Edge Function pour le PATCH avec privilèges.
  v3Auth('save_start_date', { couple_id: u.couple_id, start_date: isoDate })
  .then(function(res){
    if(res && res.error){
      msg.textContent = '❌ Erreur sauvegarde'; msg.style.color = '#e05555'; return;
    }
    msg.textContent = '✅ Date mise à jour !'; msg.style.color = 'var(--green)';
    window.YAM_COUPLE.start_date = isoDate;
    window.startDate = yamParseDay(isoDate);
    var sinceEl = document.querySelector('.counter-since');
    if(sinceEl){
      var d = yamParseDay(isoDate);
      sinceEl.textContent = '💑 Depuis le ' + d.toLocaleDateString('fr-FR', { day:'numeric', month:'long', year:'numeric' });
    }
    // Forcer la mise à jour du compteur
    if(typeof updateCounter === 'function') updateCounter();
    setTimeout(function(){ msg.textContent = ''; }, 3000);
  })
  .catch(function(){ msg.textContent = '❌ Erreur réseau'; msg.style.color = '#e05555'; });
};

window.acChangePwd = function(){
  var oldPwd     = document.getElementById('acOldPwd').value;
  var newPwd     = document.getElementById('acNewPwd').value;
  var confirmPwd = document.getElementById('acConfirmPwd').value;
  var msg        = document.getElementById('acPwdMsg');

  if(!oldPwd || !newPwd || !confirmPwd){
    msg.textContent = '⚠️ Remplis tous les champs'; msg.style.color = '#e05555'; return;
  }
  if(newPwd.length < 6){
    msg.textContent = '⚠️ Mot de passe trop court (6 min)'; msg.style.color = '#e05555'; return;
  }
  if(newPwd !== confirmPwd){
    msg.textContent = '⚠️ Les mots de passe ne correspondent pas'; msg.style.color = '#e05555'; return;
  }
  var u = yamGetUser ? yamGetUser() : null;
  if(!u){ msg.textContent = '⚠️ Non connecté'; msg.style.color = '#e05555'; return; }

  msg.textContent = '⏳ Vérification en cours...'; msg.style.color = 'var(--muted)';

  // SÉCURITÉ : vérifier l'ancien mot de passe via login avant de l'autoriser à changer
  var identifier = u.email || u.pseudo || '';
  yamLogin(identifier, oldPwd).then(function(loginRes) {
    // MFA_REQUIRED = mot de passe correct mais 2FA activée — on autorise le changement
    var mfaRequired = !loginRes.ok && loginRes.error && loginRes.error.indexOf('MFA_REQUIRED') !== -1;
    if(!loginRes || (!loginRes.ok && !mfaRequired)) {
      msg.textContent = '❌ Mot de passe actuel incorrect'; msg.style.color = '#e05555'; return;
    }

    msg.textContent = '⏳ Modification en cours...'; msg.style.color = 'var(--muted)';

    // v3 : Supabase Auth natif — PATCH /auth/v1/user
    var token = yamGetAccessToken ? yamGetAccessToken() : '';
    fetch(SB_URL + '/auth/v1/user', {
      method: 'PUT',
      headers: { 'apikey': SB_ANON_KEY, 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: newPwd })
    }).then(function(r){ return r.json(); }).then(function(data){
      if(data && data.error){
        msg.textContent = '❌ ' + (data.error || 'Erreur'); msg.style.color = '#e05555';
      } else {
        msg.textContent = '✅ Mot de passe changé !'; msg.style.color = 'var(--green)';
        ['acOldPwd','acNewPwd','acConfirmPwd'].forEach(function(id){
          var el = document.getElementById(id); if(el) el.value = '';
        });
        setTimeout(function(){ msg.textContent = ''; }, 4000);
      }
    }).catch(function(){
      msg.textContent = '❌ Erreur réseau'; msg.style.color = '#e05555';
    });
  }).catch(function(){
    msg.textContent = '❌ Erreur réseau'; msg.style.color = '#e05555';
  });
};

window.acLinkPartner = function(){
  var code = (document.getElementById('acLinkCode').value || '').trim().toUpperCase();
  var msg  = document.getElementById('acLinkMsg');
  if(!code){ msg.textContent = '⚠️ Entre le code couple'; msg.style.color = '#e05555'; return; }
  var u = yamGetUser ? yamGetUser() : null;
  if(!u){ msg.textContent = '⚠️ Non connecté'; msg.style.color = '#e05555'; return; }
  if(u.partner_pseudo){ msg.textContent = '✅ Déjà lié à ' + escHtml(u.partner_pseudo); msg.style.color = 'var(--green)'; return; }

  msg.textContent = '⏳ Liaison en cours...'; msg.style.color = 'var(--muted)';

  yamJoinCouple(code)
  .then(function(data){
    if(data && data.error){
      // Remplacer les emojis profil dans le message d'erreur
      var errTxt = data.error || 'Erreur';
      var _imgSt = "width:14px;height:14px;border-radius:50%;vertical-align:middle;margin:0 2px;";
      var _gI = '<img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI1MCIgZmlsbD0iI2U4NDA2YSIvPjxwYXRoIGQ9Ik01MCA2MCBDNDggNTgsMzIgNDgsMzIgMzcgQzMyIDI5LDM5IDI1LDQ0IDI4IEM0NyAzMCw1MCAzNCw1MCAzNCBDNTAgMzQsNTMgMzAsNTYgMjggQzYxIDI1LDY4IDI5LDY4IDM3IEM2OCA0OCw1MiA1OCw1MCA2MFoiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC44NSkiLz48L3N2Zz4=" style="' + _imgSt + '">';
      var _bI = '<img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI1MCIgZmlsbD0iIzBmNGRiMCIvPjxwYXRoIGQ9Ik01MCA2MCBDNDggNTgsMzIgNDgsMzIgMzcgQzMyIDI5LDM5IDI1LDQ0IDI4IEM0NyAzMCw1MCAzNCw1MCAzNCBDNTAgMzQsNTMgMzAsNTYgMjggQzYxIDI1LDY4IDI5LDY4IDM3IEM2OCA0OCw1MiA1OCw1MCA2MFoiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC44NSkiLz48L3N2Zz4=" style="' + _imgSt + '">';
      errTxt = errTxt.replace('Rose', _gI + ' Rose').replace('Bleu', _bI + ' Bleu');
      msg.innerHTML = '\u274C ' + errTxt; msg.style.color = '#e05555';
    } else {
      msg.textContent = '✅ Compte lié avec succès ! Rechargement...'; msg.style.color = 'var(--green)';
      // Vider le cache SW et recharger — page fraîche avec le nouveau couple_id
      localStorage.setItem('yam_partner_reload_done', '1');
      setTimeout(window._clearSWCacheAndReload || function(){ location.reload(); }, 800);
    }
  })
  .catch(function(){ msg.textContent = '❌ Erreur réseau'; msg.style.color = '#e05555'; });
};

/* ── Délier un partenaire ── */
window.acConfirmUnlink = function(){
  var confirm = document.getElementById('acUnlinkConfirm');
  if(confirm) confirm.style.display = '';
};
window.acCancelUnlink = function(){
  var confirm = document.getElementById('acUnlinkConfirm');
  if(confirm) confirm.style.display = 'none';
};
window.acDoUnlink = function(){
  var msg = document.getElementById('acUnlinkMsg');
  var u = yamGetUser ? yamGetUser() : null;
  if(!u){ msg.textContent = '⚠️ Non connecté'; return; }
  msg.textContent = '⏳ Déliaison en cours...';
  v3Auth('unlink_partner', { user_id: u.id })
  .then(function(data){
    if(data && data.error){
      msg.textContent = '❌ ' + data.error;
    } else {
      msg.textContent = '✅ Partenaire délié. Rechargement...';
      // Mettre à jour la session localStorage avant le reload
      // sinon l'app redémarre avec l'ancien partner_pseudo en mémoire
      try {
        var _s = JSON.parse(localStorage.getItem('yam_session_v3') || '{}');
        if(_s && _s.user){
          _s.user.partner_pseudo = null;
          _s.user.partner_id = null;
          _s.user.partner_role = null;
          if(data && data.new_couple_code) _s.user.couple_code = data.new_couple_code;
          if(data && data.new_couple_id)   _s.user.couple_id   = data.new_couple_id;
          localStorage.setItem('yam_session_v3', JSON.stringify(_s));
        }
      } catch(e){}
      localStorage.setItem('yam_partner_reload_done', '1');
      localStorage.setItem('yam_unlink_reload_done', '1');
      setTimeout(window._clearSWCacheAndReload || function(){ location.reload(); }, 800);
    }
  })
  .catch(function(){ msg.textContent = '❌ Erreur réseau'; });
};

/* ── Avatar photo de profil ── */
var _AVATAR_BUCKET = 'images';

function _acLoadAvatarPhoto(u){
  if(!u) return;
  var folder = 'avatars';
  var path = folder + '/' + u.id + '.jpg';
  var url = SB_URL + '/storage/v1/object/public/' + _AVATAR_BUCKET + '/' + path + '?t=' + Date.now();
  var img = document.getElementById('acAvatarImg');
  var emoji = document.getElementById('acAvatarEmoji');
  if(!img) return;
  var probe = new Image();
  probe.onload = function(){
    img.src = url; img.style.display = '';
    if(emoji) emoji.style.display = 'none';
    // Mettre à jour l'avatar principal dans la topbar
    _acSyncAvatarTopbar(url, u.role);
    // ✅ Afficher le bouton suppression si une photo existe
    var delBtn = document.getElementById('acDeleteAvatarBtn');
    if(delBtn) delBtn.style.display = 'flex';
  };
  probe.onerror = function(){
    img.style.display = 'none';
    if(emoji){ emoji.style.display = ''; emoji.innerHTML = u.role === 'girl' ? '<img src="assets/images/profil_girl.png" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;">' : '<img src="assets/images/profil_boy.png" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;">'; }
    // Pas de photo → cacher le bouton suppression
    var delBtn = document.getElementById('acDeleteAvatarBtn');
    if(delBtn) delBtn.style.display = 'none';
  };
  probe.src = url;
}

function _acSyncAvatarTopbar(url, role){
  // Propager sur TOUS les éléments du rôle (topbar, mood cards, DM, Skyjo...)
  if(window._yamSyncAllAvatarsForRole) window._yamSyncAllAvatarsForRole(role, url);
  else {
    // Fallback si _yamSyncAllAvatarsForRole pas encore dispo
    if(window._yamRealAvatars) window._yamRealAvatars[role] = url;
    var mainEmoji = document.getElementById('profileAvatarEmoji');
    if(mainEmoji) mainEmoji.src = url;
  }
}

// ✅ FIX — Charge l'avatar du partenaire depuis Supabase Storage et propage partout
window._acLoadPartnerAvatar = function(){
  var u = (typeof yamGetUser === 'function') ? yamGetUser() : null;
  if(!u || !u.couple_id) return;
  fetch(SB_URL + '/rest/v1/profiles?couple_id=eq.' + u.couple_id + '&id=neq.' + u.id + '&select=id,role&limit=1',
    { headers: sb2Headers() })
  .then(function(r){ return r.ok ? r.json() : []; })
  .then(function(rows){
    if(!rows || !rows.length) return;
    var partner = rows[0];
    var url = SB_URL + '/storage/v1/object/public/images/avatars/' + partner.id + '.jpg?t=' + Date.now();
    var probe = new Image();
    probe.onload = function(){
      // Propager sur TOUS les éléments du rôle partenaire (topbar, mood cards, DM, Skyjo...)
      if(window._yamSyncAllAvatarsForRole) window._yamSyncAllAvatarsForRole(partner.role, url);
    };
    probe.onerror = function(){
      // Pas de photo → s'assurer que l'avatar par défaut est bien affiché partout
      var defaultSrc = partner.role === 'girl' ? 'assets/images/profil_girl.png' : 'assets/images/profil_boy.png';
      if(window._yamSyncAllAvatarsForRole) window._yamSyncAllAvatarsForRole(partner.role, defaultSrc);
    };
    probe.src = url;
  })
  .catch(function(){});
};

// Chargement automatique de l'avatar dans la topbar au démarrage (sans ouvrir le modal)
window._acLoadAvatarTopbarOnStart = function(u){
  if(!u) return;
  var _BUCKET = 'images';
  var path = 'avatars/' + u.id + '.jpg';
  var url = SB_URL + '/storage/v1/object/public/' + _BUCKET + '/' + path + '?t=' + Date.now();
  var probe = new Image();
  probe.onload = function(){
    _acSyncAvatarTopbar(url, u.role);
    // ✅ Charger aussi le partenaire juste après
    setTimeout(function(){ if(window._acLoadPartnerAvatar) window._acLoadPartnerAvatar(); }, 300);
  };
  probe.src = url;
};

window.acTriggerAvatarUpload = function(){
  var inp = document.getElementById('acAvatarInput');
  if(inp){ inp.value = ''; inp.click(); }
};

window.acHandleAvatarUpload = function(input){
  if(!input.files || !input.files[0]) return;
  var file = input.files[0];
  var u = yamGetUser ? yamGetUser() : null;
  if(!u) return;

  // Détection HEIC avant tout
  var isHeic = file.type === 'image/heic' || file.type === 'image/heif'
            || file.name.toLowerCase().endsWith('.heic')
            || file.name.toLowerCase().endsWith('.heif');
  if(isHeic){
    if(typeof showToast === 'function') showToast('Format HEIC non supporté — convertissez en JPG dans Photos puis réessayez', 'error', 4000);
    return;
  }

  var ALLOWED = ['image/jpeg','image/jpg','image/png','image/webp'];
  if(ALLOWED.indexOf(file.type) === -1){
    if(typeof showToast === 'function') showToast('Format non autorisé (JPEG, PNG, WebP)', 'error', 3000);
    return;
  }

  var wrap = document.getElementById('acAvatarWrap');
  if(wrap){ wrap.style.opacity = '0.5'; }
  var btn = document.getElementById('acAvatarWrap');
  if(btn){ btn.disabled = true; }

  // Compression : max 800px, cible 200 Ko
  window.compressImage(file, 800, 200 * 1024)
  .then(function(blob){
    var sizeKo = Math.round(blob.size / 1024);
    var path = 'avatars/' + u.id + '.jpg';
    return fetch(SB_URL + '/storage/v1/object/' + _AVATAR_BUCKET + '/' + path, {
      method: 'POST',
      headers: Object.assign({ 'Content-Type': 'image/jpeg', 'x-upsert': 'true' }, sb2Headers()),
      body: blob
    }).then(function(r){
      if(wrap) wrap.style.opacity = '';
      if(btn) btn.disabled = false;
      if(r.ok){
        var url = SB_URL + '/storage/v1/object/public/' + _AVATAR_BUCKET + '/' + path + '?t=' + Date.now();
        var img = document.getElementById('acAvatarImg');
        var emoji = document.getElementById('acAvatarEmoji');
        if(img){ img.src = url; img.style.display = ''; }
        if(emoji) emoji.style.display = 'none';
        var delBtn = document.getElementById('acDeleteAvatarBtn');
        if(delBtn) delBtn.style.display = 'flex';
        _acSyncAvatarTopbar(url, u.role);
        if(typeof showToast === 'function') showToast('✅ Photo mise à jour (' + sizeKo + ' Ko)', 'success', 2000);
      } else {
        r.text().then(function(t){ if(typeof showToast === 'function') showToast('Erreur upload : ' + t, 'error', 3000); });
      }
    });
  })
  .catch(function(err){
    if(wrap) wrap.style.opacity = '';
    if(btn) btn.disabled = false;
    if(err && err.message === 'HEIC_NOT_SUPPORTED'){
      if(typeof showToast === 'function') showToast('Format HEIC non supporté — convertissez en JPG', 'error', 4000);
    } else if(err && err.message === 'CANVAS_NOT_SUPPORTED'){
      // Fallback : uploader le fichier original sans compression
      var path = 'avatars/' + u.id + '.jpg';
      fetch(SB_URL + '/storage/v1/object/' + _AVATAR_BUCKET + '/' + path, {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': file.type, 'x-upsert': 'true' }, sb2Headers()),
        body: file
      }).then(function(r){
        if(r.ok && typeof showToast === 'function') showToast('✅ Photo mise à jour (non compressée)', 'success', 2000);
      });
    } else {
      if(typeof showToast === 'function') showToast('Erreur : ' + (err && err.message || err), 'error', 3000);
    }
  });
};

// ✅ Suppression de la photo de profil
window.acDeleteAvatar = function(){
  var u = yamGetUser ? yamGetUser() : null;
  if(!u) return;
  yamConfirm('Supprimer ta photo de profil ?').then(function(ok){ if(ok) window.acDeleteAvatarGo(); });
};
window.acDeleteAvatarGo = function(){
  var u = yamGetUser ? yamGetUser() : null;
  if(!u) return;
  // ✅ Passe par l'Edge Function auth-v2 (service_role requis pour supprimer du storage)
  v3Auth('delete_avatar', { user_id: u.id })
  .then(function(res){
    if(!res || res.error){ if(typeof showToast==='function') showToast('Erreur : ' + (res && res.error || 'inconnue'), 'error', 3000); return; }
    // Reset UI dans le modal
    var img = document.getElementById('acAvatarImg');
    var emoji = document.getElementById('acAvatarEmoji');
    var delBtn = document.getElementById('acDeleteAvatarBtn');
    if(img){ img.src = ''; img.style.display = 'none'; }
    if(emoji) emoji.style.display = '';
    if(delBtn) delBtn.style.display = 'none';
    // Reset header — revenir à l'image par défaut
    var defaultSrc = u.role === 'girl' ? 'assets/images/profil_girl.png' : 'assets/images/profil_boy.png';
    if(window._yamRealAvatars) window._yamRealAvatars[u.role] = null;
    var mainEmoji = document.getElementById('profileAvatarEmoji');
    if(mainEmoji) mainEmoji.src = defaultSrc;
    if(typeof showToast === 'function') showToast('🗑️ Photo supprimée', 'success', 2000);
  })
  .catch(function(err){ if(typeof showToast==='function') showToast('Erreur suppression : ' + err, 'error', 3000); });
};


/* ════════════════════════════════════════════
   INJECTION BOUTON "Mon Compte" dans le popup profil
════════════════════════════════════════════ */
(function(){
  function injectAccountBtn(){
    var pp = document.getElementById('profilePopup');
    if(!pp || document.getElementById('ppBtnAccount')) return;
    var btn = document.createElement('div');
    btn.id = 'ppBtnAccount';
    btn.className = 'profile-popup-btn';
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.4 10.4 L21.9 10.8 L21.9 13.2 L19.4 13.6 L18.4 16.1 L19.9 18.2 L18.2 19.9 L16.1 18.4 L13.6 19.4 L13.2 21.9 L10.8 21.9 L10.4 19.4 L7.9 18.4 L5.8 19.9 L4.1 18.2 L5.6 16.1 L4.6 13.6 L2.1 13.2 L2.1 10.8 L4.6 10.4 L5.6 7.9 L4.1 5.8 L5.8 4.1 L7.9 5.6 L10.4 4.6 L10.8 2.1 L13.2 2.1 L13.6 4.6 L16.1 5.6 L18.2 4.1 L19.9 5.8 L18.4 7.9Z"/><circle cx="12" cy="12" r="3"/></svg> Paramètres';
    btn.onclick = function(){ openAccountModal(); };
    var logoutBtn = document.getElementById('ppBtnLogout');
    if(logoutBtn) pp.insertBefore(btn, logoutBtn);
    else pp.appendChild(btn);
    // Afficher seulement si connecté
    btn.style.display = yamGetUser() ? '' : 'none';
  }
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', injectAccountBtn);
  } else {
    injectAccountBtn();
  }
  setTimeout(injectAccountBtn, 800);

  var _origSetProfile3 = window.setProfile;
  window.setProfile = function(g){
    if(_origSetProfile3) _origSetProfile3.apply(this, arguments);
    setTimeout(function(){
      var btn = document.getElementById('ppBtnAccount');
      if(btn) btn.style.display = yamGetUser() ? '' : 'none';
    }, 200);
  };
})();


/* ════════════════════════════════════════════
   SYNC RAISONS & POST-ITS depuis v2_couples
════════════════════════════════════════════ */
window.addEventListener('load', function(){
  if(!window.YAM_COUPLE.loaded) return;
  applyYamCouple();
});


/* ════════════════════════════════════════════
   POLLING PARTENAIRE — Realtime-first, poll en fallback
   Le channel Realtime profiles (app-core.js) détecte les
   changements en temps réel via window._profilesRTActive.
   Ce poll ne tourne qu'en fallback (Realtime indisponible).
════════════════════════════════════════════ */
(function(){
  var POLL_INTERVAL = 30000; // 15s → 30s : fallback uniquement, moins urgent
  var _pollIv = null;

  // Vider le cache SW et recharger
  window._clearSWCacheAndReload = function(){
    var doReload = function(){ location.reload(); };
    if(!('caches' in window)){ doReload(); return; }
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ return caches.delete(k); }));
    }).then(doReload).catch(doReload);
  };

  // Anti-boucle : consommé immédiatement, bloque un seul cycle de poll
  var _skipOnePoll = localStorage.getItem('yam_partner_reload_done') === '1';
  if(_skipOnePoll) localStorage.removeItem('yam_partner_reload_done');

  function _applyPseudoChange(pseudoBefore, pseudoAfter){
    // Mettre a jour session locale
    try { var _s=JSON.parse(localStorage.getItem('yam_session_v3')||'{}'); if(_s&&_s.user){_s.user.partner_pseudo=pseudoAfter;localStorage.setItem('yam_session_v3',JSON.stringify(_s));} } catch(e){}

    // Nouveau partenaire
    if(pseudoBefore === null && pseudoAfter !== null){
      if(typeof showToast === 'function') showToast(escHtml(pseudoAfter) + ' vient de vous rejoindre !', 'success', 3000);
      localStorage.setItem('yam_partner_reload_done', '1');
      setTimeout(window._clearSWCacheAndReload, 2000);
      return;
    }

    // Partenaire delie
    if(pseudoBefore !== null && pseudoAfter === null){
      if(typeof showToast === 'function') showToast('Vous n\'êtes plus liés. Rechargement…', 'warning', 2000);
      localStorage.setItem('yam_partner_reload_done', '1');
      setTimeout(window._clearSWCacheAndReload, 2000);
      return;
    }

    // Changement de pseudo
    if(typeof showToast === 'function') showToast(escHtml(pseudoAfter) + ' a changé de pseudo', 'info', 3000);
    var modal = document.getElementById('settingsView');
    if(modal && modal.classList.contains('active')){
      var el = document.getElementById('acPartnerName');
      if(el) el.textContent = pseudoAfter;
    }
  }

  /* Lit le pseudo du partenaire. Erreur, serveur coupé ou session expirée : on ne conclut rien (avant, l'appli croyait à un déliage et se rechargeait).
     Réponse vide : « délié » seulement si le serveur nous reconnaît (yam_couple_id est vide sans session valide ou sans double authentification). */
  function _verifierPartenaire(){
    var u = yamGetUser ? yamGetUser() : null;
    if(!u || !u.couple_id || !u.id) return;
    var pseudoBefore = u.partner_pseudo || null;
    function lire(q){
      return fetch(SB_URL + '/rest/v1/profiles?' + q + '&limit=1', {headers: sb2Headers()})
        .then(function(r){ if(!r.ok) throw new Error('profiles ' + r.status); return r.json(); })
        .then(function(rows){ if(!Array.isArray(rows)) throw new Error('profiles : réponse illisible'); return rows[0] || null; });
    }
    lire('couple_id=eq.' + u.couple_id + '&id=neq.' + u.id + '&select=pseudo').then(function(p){
      var pseudoAfter = p ? (p.pseudo || null) : null;
      if(pseudoBefore === pseudoAfter) return;
      if(pseudoAfter !== null){ _applyPseudoChange(pseudoBefore, pseudoAfter); return; }
      return fetch(SB_URL + '/rest/v1/rpc/yam_couple_id', {method: 'POST', headers: sb2Headers(), body: '{}'})
        .then(function(r){ return r.ok ? r.json() : null; })
        .then(function(couple){ if(couple) _applyPseudoChange(pseudoBefore, null); });
    }).catch(function(){});
  }

  function pollPartnerChanges(){
    if(_skipOnePoll){ _skipOnePoll = false; return; }
    // Realtime profiles actif → pas besoin de poller
    if(window._profilesRTActive) return;
    _verifierPartenaire();
  }

  function startPolling(){
    if(_pollIv) return;
    _pollIv = setInterval(pollPartnerChanges, POLL_INTERVAL);
  }

  function stopPolling(){
    if(_pollIv){ clearInterval(_pollIv); _pollIv = null; }
  }

  // Écoute les changements détectés par le Realtime profiles (app-core.js)
  document.addEventListener('yam:partner_pseudo_changed', _verifierPartenaire);

  var _origSetProfile = window.setProfile;
  window.setProfile = function(g){
    if(_origSetProfile) _origSetProfile.apply(this, arguments);
    setTimeout(startPolling, 500);
  };

  if(getProfile()) startPolling();

  window._yamStopPartnerPoll = stopPolling;

  document.addEventListener('visibilitychange', function(){
    if(document.hidden) stopPolling();
    else startPolling();
  });
})();



// ── Profil Avatar + Humeur du jour ────────────────────────────────────────
(function(){
  var KEY      = 'jayana_profile';
  var MOOD_KEY = 'jayana_mood';
  var MOOD_TABLE = 'moods';
  var EMOJIS   = { neutral:'👤', girl:'🩷', boy:'🩵' };
  var OTHER    = { girl:'boy', boy:'girl' };
  var MOODS    = ['😊','😍','🥰','😴','😔','🥺','😂','🔥','😎','🤩','😤','🥳','😇','🤗','💪','😏'];
  var MOOD_LABELS = window.MOOD_LABELS = {
    '😊':'Heureuse','😍':'Amoureuse','🥰':'Câline','😴':'Fatiguée','😔':'Triste',
    '🥺':'Sensible','😂':'Morte de rire','🔥':'Motivée','😎':'Sereine','🤩':'Excitée',
    '😤':'Frustrée','🥳':'En fête','😇':'Sage','🤗':'Affectueuse','💪':'Énergique','😏':'Coquine'
  };
  var MOOD_LABELS_BOY = window.MOOD_LABELS_BOY = {
    '😊':'Heureux','😍':'Amoureux','🥰':'Câlin','😴':'Fatigué','😔':'Triste',
    '🥺':'Sensible','😂':'Mort de rire','🔥':'Motivé','😎':'Serein','🤩':'Excité',
    '😤':'Frustré','🥳':'En fête','😇':'Sage','🤗':'Affectueux','💪':'Énergique','😏':'Coquin'
  };

  function get(){ var ls = localStorage.getItem(KEY); if(ls) return ls; var u = yamGetUser ? yamGetUser() : null; return u ? u.role : null; }
  function save(g){ localStorage.setItem(KEY, g); }
  window._profileSave = save;
  window._profileApply = function(g){ apply(g); };
  window._profileLoadMoods = function(){ loadMoods(); };
  window._profileCheckUnread = function(){ if(window._checkUnread) window._checkUnread(); };

  // ── Humeur Supabase ──
  function getTodayStr(){
    var d = new Date();
    return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
  }

  function getCoupleId(){
    var u = yamGetUser ? yamGetUser() : null;
    return u ? u.couple_id : null;
  }

  function saveMood(sender, emoji, message){
    var today = getTodayStr();
    var coupleId = getCoupleId();
    if (!coupleId) return;
    var msg = (typeof message === 'string') ? message.trim().slice(0, 120) : '';
    var u3 = yamGetUser ? yamGetUser() : null;
    var corps = { role: sender, emoji: emoji, mood_date: today, couple_id: coupleId, user_id: u3 ? u3.id : null, message: msg || null };
    if(window._myMoodVu) corps.vu_le = window._myMoodVu;   // même humeur et même mot réenregistrés : elle reste « vue »
    fetch(SB_URL + '/rest/v1/' + MOOD_TABLE + '?couple_id=eq.' + coupleId + '&role=eq.' + sender + '&mood_date=eq.' + today, {
      method: 'DELETE', headers: sb2Headers()
    }).then(function(){
      fetch(SB_URL + '/rest/v1/' + MOOD_TABLE, {
        method: 'POST',
        headers: sb2Headers({'Prefer':'return=minimal'}),
        body: JSON.stringify(corps)
      }).then(function(){
        if(typeof window.yamFlameActivity==='function') window.yamFlameActivity('mood_change');
      }).catch(function(){});
    }).catch(function(){});
  }

  var _lastOtherMood = null; // mémorise la dernière humeur connue de l'autre
  var _moodFirstLoad = true; // premier chargement → pas de notif
  window._myMoodMessage = ''; // message perso associé à l'humeur
  window._otherMoodMessage = ''; // message perso du partenaire
  window._otherMoodRow = null;   // ligne complète de l'humeur de l'autre (js/app-humeur.js)
  window._myMoodVu = null;       // date à laquelle l'autre a vu mon humeur

  function notifyMoodChange(emoji){
    // Scroll haut uniquement si on est sur la page principale (pas mode caché)
    var hiddenPage = document.getElementById('hiddenPage');
    var isHidden = hiddenPage && hiddenPage.classList.contains('active');
    if(!isHidden){
      // Supprimé : ce scroll causait un défilement visible au chargement après connexion
      // window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    // Déclencher la capsule pillule après un court délai (laisse le scroll se faire)
    setTimeout(function(){
      if(window.triggerMoodBandeau) triggerMoodBandeau();
    }, isHidden ? 0 : 400);
  }

  function loadMoods(){
    var today = getTodayStr();
    var coupleId = getCoupleId();
    var filter = '?mood_date=eq.' + today + (coupleId ? '&couple_id=eq.' + coupleId : '');
    fetch(SB_URL + '/rest/v1/' + MOOD_TABLE + filter, {
      headers: sb2Headers()
    })
    .then(function(r){ return r.json(); })
    .then(function(rows){
      if(!Array.isArray(rows)) return;
      var profile = get();
      var otherProfile = profile ? OTHER[profile] : null;
      var selfFound  = false;
      var otherFound = false;
      rows.forEach(function(row){
        if(profile && row.role === profile){
          selfFound = true;
          updateMoodBadge('self', row.emoji);
          window._myMood = row.emoji;
          window._myMoodMessage = row.message || '';
          window._myMoodVu = row.vu_le || null;
          var ppIcon = document.getElementById('ppMoodIcon');
          if(ppIcon) ppIcon.textContent = row.emoji;
        } else if(otherProfile && row.role === otherProfile){
          otherFound = true;
          window._otherMoodMessage = row.message || '';
          window._otherMoodRow = row;
          updateMoodBadge('other', row.emoji);
          // Détecter le changement d'humeur de l'autre
          if(row.emoji !== _lastOtherMood){
            _lastOtherMood = row.emoji;
            if(!_moodFirstLoad) notifyMoodChange(row.emoji);
          }
        }
      });
      if(!selfFound){
        window._myMoodVu = null;
        window._myMood = null;
        window._myMoodMessage = '';
        updateMoodBadge('self', null);
      }
      if(!otherFound){
        window._otherMoodRow = null;
        updateMoodBadge('other', null);
        _lastOtherMood = null;
        window._otherMoodMessage = '';
      }
      if(window._homeSyncMood) window._homeSyncMood();   // fiches et « vu » à jour tout de suite
    })
    .catch(function(){});
  }

  function updateMoodBadge(who, emoji){
    var el = document.getElementById(who === 'self' ? 'profileMoodSelf' : 'profileMoodOther');
    var bandeau = document.getElementById('moodBandeau');
    if(!el) return;
    if(emoji){
      el.textContent = emoji;
      el.classList.add('visible');
      if(who === 'other'){
        if(bandeau) bandeau.classList.add('visible');
        el.classList.add('idle-glow');
      }
    } else {
      el.classList.remove('visible', 'idle-glow');
      if(who === 'other' && bandeau) bandeau.classList.remove('visible');
    }
    // Synchroniser immédiatement les badges météo humeur
    if(window.yamSyncMood) window.yamSyncMood();
  }

  // ── Rendu des avatars ──
  function apply(gender){
    var av       = document.getElementById('profileAvatar');
    var avEmoji  = document.getElementById('profileAvatarEmoji');
    var avOther  = document.getElementById('profileAvatarOther');
    var avOtherE = document.getElementById('profileAvatarOtherEmoji');
    var bg       = document.getElementById('ppBtnGirl');
    var bb       = document.getElementById('ppBtnBoy');
    var ppMood   = document.getElementById('ppBtnMood');
    if(!av) return;

    var ppLabel = document.querySelector('#profilePopup .profile-popup-label');
    var ppSep   = document.querySelector('#profilePopup .profile-popup-sep');

    if(!gender){
      // ── Non connecté : montrer le choix Elle/Lui ──
      if(avEmoji) avEmoji.textContent = EMOJIS.neutral;
      av.className = 'neutral';
      if(avOther) avOther.classList.remove('visible');
      var bandeau = document.getElementById('moodBandeau');
      if(bandeau) bandeau.classList.remove('visible','open');
      if(ppMood)  ppMood.style.display = 'none';
      if(bg) bg.style.display = 'flex';
      if(bb) bb.style.display = 'flex';
      if(ppLabel) ppLabel.textContent = 'Qui es-tu ?';
      if(ppSep) ppSep.style.display = 'none';
      var ppLogout2 = document.getElementById('ppBtnLogout');
      if(ppLogout2) ppLogout2.style.display = 'none';
    } else {
      // ── Connecté : masquer Elle/Lui, afficher pseudo + actions ──
      if(avEmoji) avEmoji.textContent = EMOJIS[gender];
      av.className = gender;
      if(avOther && avOtherE){
        avOtherE.textContent = EMOJIS[OTHER[gender]];
        avOther.classList.add('visible');
      }
      var bandeau2 = document.getElementById('moodBandeau');
      if(bandeau2) bandeau2.classList.add('visible');

      // Cacher les boutons Elle/Lui — inutiles une fois connecté
      if(bg) bg.style.display = 'none';
      if(bb) bb.style.display = 'none';

      // Afficher le pseudo en couleur selon le genre (rose=girl, bleu=boy)
      var u = (typeof yamGetUser === 'function') ? yamGetUser() : null;
      var displayName = u && u.pseudo ? u.pseudo : (gender === 'girl' ? 'Elle' : 'Lui');
      var pseudoColor = gender === 'girl' ? '#e879a0' : '#5b9cf6';
      if(ppLabel){
        ppLabel.textContent = displayName;
        ppLabel.style.cssText = 'font-size:16px;font-weight:700;color:' + pseudoColor + ';padding:0 16px 4px;letter-spacing:0;text-transform:none;border-bottom:none;';
      }

      if(ppMood) ppMood.style.display = 'flex';
      if(ppSep) ppSep.style.display = '';
      var ppLogout = document.getElementById('ppBtnLogout');
      if(ppLogout) ppLogout.style.display = 'flex';
    }
  }

  // ── Picker humeur ──
  function deleteMood(sender){
    var today = getTodayStr();
    fetch(SB_URL + '/rest/v1/' + MOOD_TABLE + '?role=eq.' + sender + '&mood_date=eq.' + today, {
      method: 'DELETE', headers: sb2Headers()
    }).catch(function(){});
  }

  // Catégories d'humeur — step 1 du picker
  var MOOD_CATEGORIES = [
    { label: '💖 Amour', emojis: ['😍','🥰','😊','🤗','😇','😏'] },
    { label: '⚡ Énergie', emojis: ['🔥','💪','🤩','🥳','😎','😂'] },
    { label: '🌧 Calme', emojis: ['😴','😔','🥺','😤','👤','😶'] }
  ];

  var _pickerStep = 1;          // 1 = choix emoji  |  2 = message
  var _pickerTempEmoji = null;  // emoji sélectionné en step 1 avant confirmation

  function _renderPickerStep1(){
    var picker = document.getElementById('moodPicker');
    if(!picker) return;
    var profile = get();
    var moodLabels = (profile === 'boy') ? MOOD_LABELS_BOY : MOOD_LABELS;
    picker.innerHTML = '';
    picker.classList.add('gh-mp');

    // Une seule vue (phase 1 game UI) : catégories à gauche, émojis au milieu, mot + enregistrer à droite
    var catIdx = 0;
    var chosen = _pickerTempEmoji || window._myMood || null;
    if(chosen){ MOOD_CATEGORIES.forEach(function(c, i){ if(c.emojis.indexOf(chosen) !== -1) catIdx = i; }); }

    var colCats = document.createElement('div'); colCats.className = 'gh-mp__cats';
    var colEmos = document.createElement('div'); colEmos.className = 'gh-mp__emos';
    var colTxt  = document.createElement('div'); colTxt.className  = 'gh-mp__txt';

    var head = document.createElement('div'); head.className = 'gh-mp__head';
    var btnRow = document.createElement('div'); btnRow.className = 'gh-mp__btns';

    var textarea = document.createElement('textarea');
    textarea.id = 'moodMsgTextarea';
    textarea.className = 'gh-mp__area';
    textarea.maxLength = 36;
    textarea.placeholder = 'Un petit mot… 💕';
    textarea.value = (chosen && chosen === window._myMood) ? (window._myMoodMessage || '') : '';

    var save = document.createElement('button');
    save.type = 'button'; save.className = 'gh-mp__save'; save.textContent = 'Enregistrer';

    function refreshHead(){
      save.disabled = !chosen;
      textarea.disabled = !chosen;
      textarea.placeholder = chosen ? 'Un petit mot… 💕' : "Choisis d'abord une humeur";
      picker.setAttribute('data-cat', String(catIdx));
    }
    function renderEmos(){
      colEmos.innerHTML = '';
      MOOD_CATEGORIES[catIdx].emojis.forEach(function(emoji){
        if(emoji === '👤' || emoji === '😶') return;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'gh-mp__emo' + (chosen === emoji ? ' is-on' : '');
        b.title = moodLabels[emoji] || emoji;
        b.setAttribute('aria-label', moodLabels[emoji] || emoji);
        b.textContent = emoji;
        b.onclick = function(){
          chosen = emoji; _pickerTempEmoji = emoji;
          if(!textarea.value && emoji === window._myMood) textarea.value = window._myMoodMessage || '';
          renderEmos(); refreshHead();
        };
        colEmos.appendChild(b);
      });
    }
    MOOD_CATEGORIES.forEach(function(cat, i){
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'gh-mp__cat' + (i === catIdx ? ' is-on' : '');
      b.textContent = cat.label;
      b.onclick = function(){
        catIdx = i;
        picker.setAttribute('data-cat', String(i));
        colCats.querySelectorAll('.gh-mp__cat').forEach(function(x, j){ x.classList.toggle('is-on', j === i); });
        renderEmos();
      };
      colCats.appendChild(b);
    });

    var closeX = document.createElement('button');
    closeX.type = 'button'; closeX.className = 'gh-mp__x'; closeX.setAttribute('aria-label', 'Fermer'); closeX.textContent = '✕';
    closeX.onclick = function(){ window.closeMoodPicker(); };

    if(window._myMood){
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'gh-mp__del'; del.title = 'Effacer mon humeur'; del.setAttribute('aria-label', 'Effacer mon humeur'); del.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l.8 12.2a1.5 1.5 0 0 0 1.5 1.3h6.4a1.5 1.5 0 0 0 1.5-1.3L17.5 7"/><path d="M10 11v6M14 11v6"/></svg>';
      del.onclick = function(ev){
        ev.stopPropagation();
        var p = get();
        if(!p) return;
        deleteMood(p);
        window._myMoodVu = null;
        window._myMood = null;
        window._myMoodMessage = '';
        updateMoodBadge('self', null);
        var ppIcon = document.getElementById('ppMoodIcon');
        if(ppIcon) ppIcon.textContent = '😶';
        var selfBadge = document.getElementById('profileMoodSelf');
        if(selfBadge){ selfBadge.textContent = ''; selfBadge.classList.remove('visible'); }
        if(window.yamSyncMood) window.yamSyncMood();
        window.closeMoodPicker();
      };
      btnRow.appendChild(del);
    }

    save.onclick = function(){
      var p = get();
      if(!p || !chosen) return;
      var msg = textarea.value.trim().slice(0, 120);
      if(chosen !== window._myMood || msg !== (window._myMoodMessage || '')) window._myMoodVu = null;
      window._myMood = chosen;
      window._myMoodMessage = msg;
      saveMood(p, chosen, msg);
      updateMoodBadge('self', chosen);
      var ppIcon = document.getElementById('ppMoodIcon');
      if(ppIcon) ppIcon.textContent = chosen;
      if(window.yamSyncMood) window.yamSyncMood();
      window.closeMoodPicker();
      if(window.yamHumeur) window.yamHumeur.ecrite(chosen);   // la patate applaudit, ou est triste avec moi
    };

    btnRow.appendChild(save);
    colTxt.appendChild(head); colTxt.appendChild(textarea); colTxt.appendChild(btnRow);
    picker.appendChild(colCats); picker.appendChild(colEmos); picker.appendChild(colTxt); picker.appendChild(closeX);
    renderEmos(); refreshHead();
    picker.onclick = function(ev){ ev.stopPropagation(); };
  }

  // Place la fenêtre pile sur la zone des deux cartes d'humeur de l'Accueil (même rectangle)
  function _placeMoodPicker(picker){
    var c1 = document.getElementById('homeMoodElle'), c2 = document.getElementById('homeMoodLui');
    if(!c1 || !c2 || !c1.offsetParent){ picker.classList.remove('gh-mp'); return; }
    c1.style.animation = c2.style.animation = 'none';   // fiche animée (humeur pas vue) : mesurée à sa vraie taille
    var a = c1.getBoundingClientRect(), b = c2.getBoundingClientRect();
    c1.style.animation = c2.style.animation = '';
    var left = Math.min(a.left, b.left), right = Math.max(a.right, b.right);
    picker.style.top = Math.min(a.top, b.top) + 'px'; picker.style.left = left + 'px';
    picker.style.right = 'auto'; picker.style.width = (right - left) + 'px'; picker.style.height = Math.max(a.height, b.height) + 'px';
  }

  function _renderPickerStep2(){
    var picker = document.getElementById('moodPicker');
    if(!picker) return;
    var profile = get();
    var moodLabels = (profile === 'boy') ? MOOD_LABELS_BOY : MOOD_LABELS;
    var emoji = _pickerTempEmoji;
    var label = moodLabels[emoji] || emoji;

    picker.innerHTML = '';

    // Header avec retour
    var hdr = document.createElement('div');
    hdr.style.cssText = 'display:flex;align-items:center;gap:8px;margin-bottom:8px;';
    var backBtn = document.createElement('div');
    backBtn.style.cssText = 'width:26px;height:26px;border-radius:8px;background:var(--s3);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:12px;flex-shrink:0;transition:background 0.15s;';
    backBtn.textContent = '←';
    backBtn.onclick = function(){ _pickerStep = 1; _renderPickerStep1(); };
    var titleWrap = document.createElement('div');
    titleWrap.style.cssText = 'display:flex;align-items:center;gap:6px;flex:1;';
    var emojiDisp = document.createElement('span');
    emojiDisp.style.fontSize = '22px';
    emojiDisp.textContent = emoji;
    var lblDisp = document.createElement('span');
    lblDisp.style.cssText = 'font-size:13px;font-weight:700;color:var(--text);';
    lblDisp.textContent = label;
    titleWrap.appendChild(emojiDisp); titleWrap.appendChild(lblDisp);
    var closeX = document.createElement('div');
    closeX.className = 'mood-picker-close';
    closeX.textContent = '✕';
    closeX.onclick = function(){ window.closeMoodPicker(); };
    hdr.appendChild(backBtn); hdr.appendChild(titleWrap); hdr.appendChild(closeX);
    picker.appendChild(hdr);

    // Séparateur
    var sep = document.createElement('div');
    sep.style.cssText = 'height:1px;background:var(--border);margin-bottom:8px;';
    picker.appendChild(sep);

    // Label message
    var msgLbl = document.createElement('div');
    msgLbl.style.cssText = 'font-size:9px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:1.5px;margin-bottom:5px;';
    msgLbl.textContent = '💬 Ajouter un message (optionnel)';
    picker.appendChild(msgLbl);

    // Textarea message
    var textarea = document.createElement('textarea');
    textarea.id = 'moodMsgTextarea';
    textarea.maxLength = 36;
    textarea.placeholder = 'Un petit mot pour lui/elle… 💕';
    textarea.value = (emoji === window._myMood) ? (window._myMoodMessage || '') : '';
    textarea.style.cssText = 'width:100%;box-sizing:border-box;background:var(--s2);border:1.5px solid var(--border);border-radius:10px;color:var(--text);font-size:13px;font-family:inherit;padding:9px 11px;resize:none;height:68px;outline:none;transition:border-color 0.18s;line-height:1.4;';
    textarea.onfocus = function(){ this.style.borderColor = 'var(--accent)'; };
    textarea.onblur  = function(){ this.style.borderColor = 'var(--border)'; };
    textarea.oninput = function(){
      var rem = document.getElementById('moodMsgCounter');
      if(rem) rem.textContent = (36 - this.value.length) + ' car. restants';
    };
    picker.appendChild(textarea);

    // Compteur de caractères
    var counter = document.createElement('div');
    counter.id = 'moodMsgCounter';
    counter.style.cssText = 'font-size:9px;color:var(--muted);text-align:right;margin-top:3px;margin-bottom:8px;';
    counter.textContent = '36 car. restants';
    picker.appendChild(counter);

    // Bouton Valider
    var confirmBtn = document.createElement('button');
    confirmBtn.style.cssText = 'width:100%;padding:10px;border-radius:10px;background:var(--green);color:#fff;font-weight:700;font-size:13px;border:none;cursor:pointer;transition:opacity 0.15s;font-family:inherit;';
    confirmBtn.textContent = '✓ Enregistrer mon humeur';
    confirmBtn.onclick = function(){
      var profile = get();
      if(!profile) return;
      var msg = textarea.value.trim().slice(0, 120);
      if(emoji !== window._myMood || msg !== (window._myMoodMessage || '')) window._myMoodVu = null;
      window._myMood = emoji;
      window._myMoodMessage = msg;
      saveMood(profile, emoji, msg);
      updateMoodBadge('self', emoji);
      var ppIcon = document.getElementById('ppMoodIcon');
      if(ppIcon) ppIcon.textContent = emoji;
      if(window.yamSyncMood) window.yamSyncMood();
      window.closeMoodPicker();
      if(window.yamHumeur) window.yamHumeur.ecrite(emoji);   // la patate applaudit, ou est triste avec moi
    };
    picker.appendChild(confirmBtn);

    picker.onclick = function(ev){ ev.stopPropagation(); };

    // Focus sur le textarea après un court délai
    setTimeout(function(){ textarea.focus(); }, 80);
  }

  window.openMoodPicker = function(e){
    if(e && e.stopPropagation) e.stopPropagation();
    var pp = document.getElementById('profilePopup');
    if(pp) pp.classList.remove('open');
    var picker = document.getElementById('moodPicker');
    if(!picker) return;
    // Le grand en-tête a un transform/opacité quand la page défile : un picker « fixed » dedans devenait décalé et presque transparent
    if(picker.parentElement !== document.body) document.body.appendChild(picker);
    _pickerStep = 1;
    _pickerTempEmoji = null;
    _renderPickerStep1();
    picker.classList.add('open');
    _placeMoodPicker(picker);
    // Overlay sombre
    var overlay = document.getElementById('moodPickerOverlay');
    if(overlay) overlay.classList.add('visible');
    if(window._moodPickerTimer) clearTimeout(window._moodPickerTimer);
  };

  window.closeMoodPicker = function(){
    var picker = document.getElementById('moodPicker');
    if(picker){ picker.classList.remove('open'); picker.style.top = picker.style.left = picker.style.right = picker.style.width = picker.style.height = ''; }
    var overlay = document.getElementById('moodPickerOverlay');
    if(overlay) overlay.classList.remove('visible');
    document.removeEventListener('click', window._moodPickerOutsideClick);
    if(window._moodPickerTimer){ clearTimeout(window._moodPickerTimer); window._moodPickerTimer = null; }
  };

  // Fermeture au clic extérieur
  window._moodPickerOutsideClick = function(ev){
    var picker = document.getElementById('moodPicker');
    if(picker && picker.classList.contains('open') && !picker.contains(ev.target)){
      window.closeMoodPicker();
    }
  };

  // Empêcher la propagation des clics à l'intérieur du picker
  document.addEventListener('click', function(ev){
    var picker = document.getElementById('moodPicker');
    if(picker && picker.contains(ev.target)) return;
    if(picker && picker.classList.contains('open')){
      window.closeMoodPicker();
    }
  });

  // showProfileCodeModal et setProfile sont désormais gérés dans app-core.js (système v2)
  // Ces stubs permettent la compatibilité si un autre fichier les appelle encore
  window.showProfileCodeModal = function(gender, onSuccess){
    // Système v2 : si session active, appeler directement onSuccess
    if(typeof v2LoadSession === 'function' && v2LoadSession()){
      if(window._profileSave) window._profileSave(gender);
      if(window._profileApply) window._profileApply(gender);
      if(onSuccess) onSuccess();
      return;
    }
    // Sinon : afficher l'écran login v2
    if(window.v2ShowLogin) window.v2ShowLogin();
  };

  window.toggleProfilePopup = function(){
    var pp = document.getElementById('profilePopup');
    if(!pp) return;
    var isOpening = !pp.classList.contains('open');
    var inChat = isOpening && document.getElementById('hiddenPage') && document.getElementById('hiddenPage').classList.contains('active');
    if(inChat){
      // Messages : le clavier iOS encore ouvert décalait le menu hors écran (zone sûre). On referme le clavier,
      // on sort le menu de l'en-tête (transformé) et on le place sous l'avatar, deux fois (le clavier se replie en ~300 ms).
      var ae = document.activeElement;
      if(ae && ae.blur && /^(INPUT|TEXTAREA)$/.test(ae.tagName)) ae.blur();
      if(pp.parentElement !== document.body) document.body.appendChild(pp);
      var placePP = function(){
        var b = document.getElementById('dmConvProfileBtn'), r = b && b.getBoundingClientRect();
        pp.style.top = ((r && r.bottom ? r.bottom : 52) + 6) + 'px';
      };
      placePP(); setTimeout(placePP, 350);
    } else if(isOpening){ pp.style.top = ''; }
    pp.classList.toggle('open');
    // Rafraichir le contenu a chaque ouverture (pseudo a jour, boutons corrects)
    if(isOpening) apply(get());
    var picker = document.getElementById('moodPicker');
    if(picker) picker.classList.remove('open');
  };

  // Fermer au clic extérieur
  document.addEventListener('click', function(e){
    var wrap         = document.getElementById('profileAvatarWrap');
    var avatarDirect = document.getElementById('profileAvatar');
    var stickyAvatar = document.getElementById('yamStickyAvatarSelf');
    var dmAvatar     = document.getElementById('dmConvProfileBtn');
    var pp           = document.getElementById('profilePopup');
    var picker       = document.getElementById('moodPicker');
    var clickedInside = (wrap && wrap.contains(e.target))
      || (avatarDirect && avatarDirect.contains(e.target))
      || (stickyAvatar && stickyAvatar.contains(e.target))
      || (dmAvatar && dmAvatar.contains(e.target));
    if(pp && pp.classList.contains('open') && !clickedInside && !pp.contains(e.target))
      pp.classList.remove('open');
    if(picker && picker.classList.contains('open') && !picker.contains(e.target) && !clickedInside)
      picker.classList.remove('open');
  });

  // Au démarrage : charger l'état depuis la session v2
  (function(){
    var saved = get();
    // Plus besoin de sbLoadSession ici — app-core.js gère la session v2
  })();
  apply(get());
  var _initProfile = get() || (yamGetUser ? (yamGetUser()||{}).role : null);
  if(_initProfile) loadMoods();
  _moodFirstLoad = false;
  window._moodsPollIv = setInterval(function(){ if(get()) loadMoods(); }, 30000);
  document.addEventListener('yam:reprise', function(){ if(get()) loadMoods(); });
  window._moodsRTActive = false;

  // Exposer le stop pour yamClearAllPolls (app-core.js)
  window._yamStopMoodsPoll = function(){
    if(window._moodsPollIv){ clearInterval(window._moodsPollIv); window._moodsPollIv = null; }
  };

  // ✅ Realtime humeurs — remplace le poll 30s quand connecté — fallback si RT tombe
  (function(){
    var _moodsRTFallbackIv = null;

    function _startMoodsFallback(){
      if(_moodsRTFallbackIv) return;
      _moodsRTFallbackIv = setInterval(function(){ if(get()) loadMoods(); }, 30000);
      yamLog('[RT] humeurs fallback poll 30s activé');
    }
    function _stopMoodsFallback(){
      if(_moodsRTFallbackIv){ clearInterval(_moodsRTFallbackIv); _moodsRTFallbackIv = null; }
    }

    function _initMoodsRealtime(){
      if(!window._yamRT){ _startMoodsFallback(); return; }
      var u = typeof yamGetUser === 'function' ? yamGetUser() : null;
      var cid = u ? u.couple_id : null;
      if(!cid){ _startMoodsFallback(); return; }
      if(window._yamRTChannels && window._yamRTChannels['moods']) return;

      var ch = window._yamRT
        .channel('moods_' + cid)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'moods',
          filter: 'couple_id=eq.' + cid
        }, function(){
          if(get()) loadMoods();
        })
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'moods' }, function(){
          if(get()) loadMoods();
        })
        .subscribe(function(status){
          if(status === 'SUBSCRIBED'){
            yamLog('[RT] humeurs connectées'); console.warn('[RT] ✅ humeurs connectées — Realtime actif');
            window._moodsRTActive = true;
            // Stoppe le poll 30s
            if(window._moodsPollIv){ clearInterval(window._moodsPollIv); window._moodsPollIv = null; }
            _stopMoodsFallback();
            if(get()) loadMoods();
          } else if(status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED'){
            yamLog('[RT] humeurs ' + status + ' — fallback poll'); console.warn('[RT] ⚠️ humeurs ' + status + ' — fallback poll 30s');
            window._moodsRTActive = false;
            if(window._yamRTChannels) delete window._yamRTChannels['moods'];
            _startMoodsFallback();
          }
        });
      if(window._yamRTChannels) window._yamRTChannels['moods'] = ch;
    }

    // Patch _yamStopMoodsPoll pour aussi stopper le fallback RT
    var _origStop = window._yamStopMoodsPoll;
    window._yamStopMoodsPoll = function(){
      if(window._moodsPollIv){ clearInterval(window._moodsPollIv); window._moodsPollIv = null; }
      _stopMoodsFallback();
    };

    setTimeout(function(){
      if(window._yamRT) _initMoodsRealtime();
    }, 2500);

    document.addEventListener('yam:session_ready', function(){
      setTimeout(_initMoodsRealtime, 1200);
    });

    // Upgrade vers RT dès que _yamRT est prêt
    document.addEventListener('yam:rt_ready', function(){
      setTimeout(_initMoodsRealtime, 200);
    });
  })();

  // ── Réinitialisation à minuit ──
  function resetMoodsUI(){
    window._myMoodVu = window._otherMoodRow = null;
    window._myMood = null;
    window._myMoodMessage = '';
    window._otherMoodMessage = '';
    updateMoodBadge('self',  null);
    updateMoodBadge('other', null);
    var ppIcon  = document.getElementById('ppMoodIcon');
    if(ppIcon) ppIcon.textContent = '😶';
    var bandeau = document.getElementById('moodBandeau');
    if(bandeau){ clearTimeout(window._bandeauTimer); bandeau.classList.remove('open','visible','mood-highlight-girl','mood-highlight-boy'); }
    if(window.yamSyncMood) window.yamSyncMood();
  }

  function scheduleMidnightReset(){
    var now  = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2); // minuit + 2s
    var ms   = next - now;
    setTimeout(function(){
      resetMoodsUI();
      scheduleMidnightReset(); // reprogrammer pour le lendemain
    }, ms);
  }
  scheduleMidnightReset();

  window.triggerMoodBandeau = function(){
    var bandeau    = document.getElementById('moodBandeau');
    var bandeauTxt = document.getElementById('moodBandeauText');
    var bandeauEmo = document.getElementById('moodBandeauEmoji');
    var moodBadge  = document.getElementById('profileMoodOther');
    var avOther    = document.getElementById('profileAvatarOther');
    if(!bandeau) return;

    var myProfile    = get();
    var otherProfile = OTHER[myProfile];
    var hlBandeau    = otherProfile === 'boy' ? 'mood-highlight-boy' : 'mood-highlight-girl';
    var labels       = otherProfile === 'boy' ? MOOD_LABELS_BOY : MOOD_LABELS;
    var currentMood  = moodBadge ? moodBadge.textContent : '';
    var label        = currentMood && labels[currentMood] ? labels[currentMood] : '';
    if(bandeauEmo) bandeauEmo.textContent = currentMood || '';
    if(bandeauTxt) bandeauTxt.textContent = label;

    // Reset
    if(avOther) avOther.classList.remove('mood-highlight','mood-highlight-boy');
    if(moodBadge) moodBadge.classList.remove('mood-highlight-girl','mood-highlight-boy');
    bandeau.classList.remove('open','mood-highlight-girl','mood-highlight-boy');
    void bandeau.offsetWidth;

    // Masquer la bulle emoji — la pillule la remplace
    if(moodBadge){ moodBadge.style.opacity = '0'; moodBadge.classList.remove('idle-glow'); }

    // Ouvrir + animer
    bandeau.classList.add('open');
    setTimeout(function(){
      bandeau.classList.add(hlBandeau);
      if(moodBadge) moodBadge.classList.add(hlBandeau);
    }, 150);

    // Fermer après 4s — réafficher la bulle
    clearTimeout(window._bandeauTimer);
    window._bandeauTimer = setTimeout(function(){
      bandeau.classList.remove('open','mood-highlight-girl','mood-highlight-boy');
      if(moodBadge) moodBadge.classList.remove('mood-highlight-girl','mood-highlight-boy');
      // Réafficher la bulle après la fermeture de la pillule
      setTimeout(function(){
        if(moodBadge){ moodBadge.style.opacity = ''; moodBadge.classList.add('idle-glow'); }
      }, 200);
    }, 4000);
  };

  // Brancher le clic sur l'avatar secondaire
  document.addEventListener('click', function(e){
    var avOther = document.getElementById('profileAvatarOther');
    if(avOther && avOther.contains(e.target)){
      var moodBadge = document.getElementById('profileMoodOther');
      var hasMood = moodBadge && moodBadge.textContent.trim().length > 0;
      if(hasMood) triggerMoodBandeau();
    }
  });

  // Init bandeau caché si pas de profil
  (function(){
    var bandeau = document.getElementById('moodBandeau');
    if(bandeau && !get()) bandeau.classList.remove('visible');
  })();

  // Appliquer l'aura de suggestion sur les boutons genre des jeux
  function applyGenderHint(){
    var profile = get();
    var pairs = [
      ['memGenderGirl','memGenderBoy'],
      ['penduGenderGirl','penduGenderBoy'],
      ['puzzleGenderGirl','puzzleGenderBoy'],
      ['snakeGenderGirl','snakeGenderBoy']
    ];
    pairs.forEach(function(p){
      var btnGirl = document.getElementById(p[0]);
      var btnBoy  = document.getElementById(p[1]);
      if(!btnGirl || !btnBoy) return;
      btnGirl.classList.remove('profile-hint-girl','profile-hint-boy');
      btnBoy.classList.remove('profile-hint-girl','profile-hint-boy');
      if(profile === 'girl') btnGirl.classList.add('profile-hint-girl');
      if(profile === 'boy')  btnBoy.classList.add('profile-hint-boy');
    });
  }
  applyGenderHint();
  ['openGames','openMemoryGame','openPenduGame','openPuzzleGame','openSnakeGame'].forEach(function(fn){
    var orig = window[fn];
    if(orig) window[fn] = function(){
      orig.apply(this, arguments);
      setTimeout(applyGenderHint, 80);
    };
  });
})();

/* ── Dépliant mot de passe ── */
window.acTogglePwdSection = function(){
  var section = document.getElementById('acPwdSection');
  var arrow   = document.getElementById('acPwdToggleArrow');
  if(!section) return;
  var isOpen = section.style.maxHeight && section.style.maxHeight !== '0px' && section.style.maxHeight !== '0';
  if(isOpen){
    section.style.maxHeight = '0';
    section.style.opacity = '0';
    section.style.pointerEvents = 'none';
    if(arrow) arrow.style.transform = '';
  } else {
    section.style.maxHeight = '400px';
    section.style.opacity = '1';
    section.style.pointerEvents = '';
    if(arrow) arrow.style.transform = 'rotate(180deg)';
  }
};


// ═════════════════════════════════════════════════════════════════
// yamToggleAccountModal — Toggle paramètres
// ← migré depuis app-inline.js BLOC 9
// ═════════════════════════════════════════════════════════════════

window.yamToggleAccountModal = function() {
  var view = document.getElementById('settingsView');
  if (!view) return;
  if (view.classList.contains('active')) {
    if (typeof window.closeAccountModal === 'function') window.closeAccountModal();
  } else {
    if (typeof window.openAccountModal === 'function') window.openAccountModal();
  }
};

// Patch closeAccountModal : revenir sur l'accueil après fermeture des paramètres
// ← migré depuis app-inline.js BLOC 9
(function() {
  function patchClose() {
    if (typeof window.closeAccountModal !== 'function') { setTimeout(patchClose, 200); return; }
    if (window._yamCloseAccountPatched) return;
    window._yamCloseAccountPatched = true;
    var _orig = window.closeAccountModal;
    window.closeAccountModal = function() {
      _orig.apply(this, arguments);
      if (typeof window.yamSwitchTab === 'function') window.yamSwitchTab('home');
    };
  }
  patchClose();
})();

// MutationObserver sur les subviews — maintient subview-active en sync avec la réalité
// ← manquait dans la migration du BLOC 9
(function() {
  var SUBVIEW_IDS = ['gamesView','quizView','memoryView','penduView','puzzleView','snakeView','skyjoView','duelView','ochoView','prankMenu'];
  function updateSubviewState() {
    var anyActive = SUBVIEW_IDS.some(function(id) {
      var el = document.getElementById(id);
      return el && (el.classList.contains('active') || el.classList.contains('show') || el.style.display === 'flex' || el.style.display === 'block');
    });
    document.body.classList.toggle('subview-active', anyActive);
  }
  function watchSubviews() {
    var obs = new MutationObserver(updateSubviewState);
    SUBVIEW_IDS.forEach(function(id) {
      var el = document.getElementById(id);
      if (el) obs.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
    });
    updateSubviewState();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchSubviews);
  else setTimeout(watchSubviews, 300);
})();

// Patch openPrankMenu : activer subview-active seulement si le partenaire existe
// ← migré depuis app-inline.js BLOC 9
(function() {
  function patchPrankMenu() {
    if (typeof window.openPrankMenu === 'function' && !window._prankPatched) {
      var _origOpen = window.openPrankMenu;
      window.openPrankMenu = function() {
        var u = typeof yamGetUser === 'function' ? yamGetUser() : null;
        var hasPartner = u && u.partner_pseudo;
        _origOpen.apply(this, arguments);
        if (hasPartner) document.body.classList.add('subview-active');
      };
      var _origClose = window.closePrankMenu;
      if (typeof _origClose === 'function') {
        window.closePrankMenu = function() {
          _origClose.apply(this, arguments);
          setTimeout(function() {
            var SUBVIEW_IDS = ['gamesView','quizView','memoryView','penduView','puzzleView','snakeView','skyjoView','duelView','ochoView','prankMenu'];
            var anyActive = SUBVIEW_IDS.some(function(id) {
              var el = document.getElementById(id);
              return el && (el.classList.contains('active') || el.classList.contains('show') || el.style.display === 'flex' || el.style.display === 'block');
            });
            document.body.classList.toggle('subview-active', anyActive);
          }, 50);
        };
      }
      window._prankPatched = true;
    } else if (!window._prankPatched) {
      setTimeout(patchPrankMenu, 200);
    }
  }
  setTimeout(patchPrankMenu, 500);
})();


// ═════════════════════════════════════════════════════════════════
// Avatar sync topbar — init + hook setProfile
// ← migré depuis app-inline.js BLOC 13
// ═════════════════════════════════════════════════════════════════
(function(){
  function initDefaultAvatars(){
    var profile=(typeof getProfile==='function')?getProfile():null, self=profile||'girl', other=(self==='girl')?'boy':'girl';
    var elEmoji=document.getElementById('profileAvatarEmoji'), othEmoji=document.getElementById('profileAvatarOtherEmoji');
    if(elEmoji&&elEmoji.tagName==='IMG')   elEmoji.src=window.yamAvatarSrc(self);
    if(othEmoji&&othEmoji.tagName==='IMG') othEmoji.src=window.yamAvatarSrc(other);
    var moodElle=document.getElementById('yamMoodElleAvatar'), moodLui=document.getElementById('yamMoodLuiAvatar');
    if(moodElle){var img=moodElle.querySelector('img');if(img)img.src=window.yamAvatarSrc('girl');}
    if(moodLui) {var img2=moodLui.querySelector('img');if(img2)img2.src=window.yamAvatarSrc('boy');}
    var dmSelf=document.getElementById('dmHeaderAvatarSelf'), dmOther=document.getElementById('dmHeaderAvatarOther');
    if(dmSelf) {var i1=dmSelf.querySelector('img');if(i1)i1.src=window.yamAvatarSrc(self);}
    if(dmOther){var i2=dmOther.querySelector('img');if(i2)i2.src=window.yamAvatarSrc(other);}
  }

  // Patch _acSyncAvatarTopbar (défini plus haut dans ce fichier) pour rafraîchir
  // les avatars par défaut après chaque changement de photo de profil
  (function patchAcSync(){
    if(!window._acSyncAvatarTopbar){setTimeout(patchAcSync,200);return;}
    if(window._yamAcSyncPatched) return;
    window._yamAcSyncPatched=true;
    var orig=window._acSyncAvatarTopbar;
    window._acSyncAvatarTopbar=function(profile,avatarUrl){
      orig.apply(this,arguments);
      var avEl=document.getElementById('profileAvatarEmoji');
      if(avEl&&avEl.tagName==='IMG'&&!avatarUrl) avEl.src=window.yamAvatarSrc(profile||getProfile()||'girl');
      initDefaultAvatars();
    };
  })();

  if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded',function(){initDefaultAvatars();}); }
  else { initDefaultAvatars(); }

  // Hook setProfile pour re-sync avatars au changement de profil
  (function hookSetProfile(){
    if(typeof window.setProfile!=='function'){setTimeout(hookSetProfile,300);return;}
    if(window._yamAvatarHooked) return;
    window._yamAvatarHooked=true;
    var orig=window.setProfile;
    window.setProfile=function(p){orig.apply(this,arguments);setTimeout(initDefaultAvatars,100);};
  })();
})();


// ═════════════════════════════════════════════════════════════════
// Login V2 — UI helpers + splash + reset password
// ← migré depuis app-inline.js BLOC 6 (manquait dans la migration initiale)
// ═════════════════════════════════════════════════════════════════

var _v2SelectedJoinRole = null;

window.v2SelectJoinRole = function(role){
  _v2SelectedJoinRole = role;
  var g = document.getElementById('v2JoinRoleGirl');
  var b = document.getElementById('v2JoinRoleBoy');
  if(g) g.classList.toggle('selected', role === 'girl');
  if(b) b.classList.toggle('selected', role === 'boy');
};

window.v2SetError = function(msg){
  var el = document.getElementById('v2LoginError');
  if(el) el.textContent = msg || '';
};

window.v2SetLoading = function(on){
  var el = document.getElementById('v2LoginLoader');
  if(el) el.style.display = on ? 'block' : 'none';
  document.querySelectorAll('.v2-btn').forEach(function(b){ b.disabled = !!on; });
};

window.v2CopyCode = function(el, code){
  var done = function(){ el.textContent = '✅ Copié !'; setTimeout(function(){ el.textContent = code; }, 2000); };
  var fail = function(){ el.textContent = '❌ Copie impossible'; setTimeout(function(){ el.textContent = code; }, 2500); };
  if(navigator.clipboard){ navigator.clipboard.writeText(code).then(done).catch(fail); }
  else { fail(); }
};

// yamSplashOpen — ouvre le modal de connexion
window.yamSplashOpen = function(){
  if(window.v2ShowLogin){
    window.v2ShowLogin();
  } else {
    var _retry = 0;
    var _iv = setInterval(function(){
      if(window.v2ShowLogin){ clearInterval(_iv); window.v2ShowLogin(); }
      else if(++_retry > 20){ clearInterval(_iv); }
    }, 100);
  }
};


/* ════════════════════════════════════════════
   n°45 — Photo du partenaire mise à jour en direct
   Le stockage n'a pas de temps réel : on compare l'empreinte (ETag) du fichier
   toutes les 20 s quand l'appli est visible, et au retour sur l'appli.
════════════════════════════════════════════ */
(function(){
  var _etag = null, _pid = null, _busy = false;
  function check(){
    if(_busy || document.hidden) return;
    var u = (typeof yamGetUser === 'function') ? yamGetUser() : null;
    if(!u || !u.couple_id || !u.partner_pseudo) return;
    _busy = true;
    var getId = _pid ? Promise.resolve(_pid) :
      fetch(SB_URL + '/rest/v1/profiles?couple_id=eq.' + u.couple_id + '&id=neq.' + u.id + '&select=id&limit=1', { headers: sb2Headers() })
        .then(function(r){ return r.ok ? r.json() : []; })
        .then(function(rows){ return (rows && rows[0]) ? (_pid = rows[0].id) : null; });
    getId.then(function(pid){
      if(!pid) return;
      return fetch(SB_URL + '/storage/v1/object/public/images/avatars/' + pid + '.jpg', { method: 'HEAD', cache: 'no-store' })
        .then(function(r){
          var tag = r.ok ? (r.headers.get('etag') || r.headers.get('last-modified') || 'ok') : 'none';
          if(_etag !== null && tag !== _etag && window._acLoadPartnerAvatar) window._acLoadPartnerAvatar();
          _etag = tag;
        });
    }).catch(function(){}).then(function(){ _busy = false; });
  }
  setInterval(check, 20000);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) check(); });
  document.addEventListener('yam:session_ready', function(){ setTimeout(check, 3000); });
})();
