// ═══════════════════════════════════════════════════════════════════════════
// app-ios-touch.js — Système unifié tactile & clavier iOS — Source unique
// Chargé EN PREMIER dans index.html
// ═══════════════════════════════════════════════════════════════════════════

(function () {
  'use strict';

  var NAV_HEIGHT = 64;
  var KB_DELAY   = 320;
  var BLUR_DELAY = 120;

  function isInput(el) {
    if (!el) return false;
    var tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  function findScrollableAncestor(el) {
    var node = el;
    while (node && node !== document.body) {
      var oy = window.getComputedStyle(node).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight) return node;
      node = node.parentElement;
    }
    return null;
  }

  function findModalContainer(el) {
    var node = el;
    while (node && node !== document.body) {
      if (node.classList) {
        if (node.classList.contains('nous-modal-overlay') &&
            node.offsetParent !== null) return node;
        if (node.classList.contains('souvenir-gestion-overlay') &&
            node.offsetParent !== null) return node;
      }
      var id = node.id;
      if (id === 'hiddenPage'     || id === 'descEditModal'  ||
          id === 'accountModal'   || id === 'searchOverlay'  ||
          id === 'memoModal'      || id === 'memoAuthModal'  ||
          id === 'sgModal'        ||   /* connexion : clavier géré par js/app-ouverture.js */
          id === 'sgEditModal'    || id === 'sgAuthModal'    ||
          id === 'prankMsgModal'  || id === 'lockPopup') {
        // Vérifier que l'élément est réellement visible
        if (node.offsetParent !== null || node.style.display === 'flex' ||
            node.classList.contains('active') || node.classList.contains('open')) {
          return node;
        }
      }
      node = node.parentElement;
    }
    return null;
  }


  // ═══════════════════════════════════
  // 1. PULL-TO-REFRESH BLOCKER
  // ═══════════════════════════════════

  var _ptrStartY = 0, _ptrStartX = 0, _ptrStartT = 0, _ptrCanBlock = false;

  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { _ptrCanBlock = false; return; }
    _ptrStartY   = e.touches[0].clientY;
    _ptrStartX   = e.touches[0].clientX;
    _ptrStartT   = Date.now();
    _ptrCanBlock = (window.scrollY === 0);
  }, { passive: true });

  document.addEventListener('touchmove', function (e) {
    if (!_ptrCanBlock)          return;
    if (e.touches.length !== 1) return;
    var t  = e.touches[0];
    var dy = t.clientY - _ptrStartY;
    var dx = t.clientX - _ptrStartX;
    if (isInput(e.target))                                        return;
    if (Math.abs(dx) > Math.abs(dy) + 8)                         return;
    if (Date.now() - _ptrStartT > 380)                           return;
    if (findScrollableAncestor(e.target))                         return;
    if (document.querySelector('.nous-modal-overlay.open'))       return;
    if (document.querySelector('.souvenir-gestion-overlay.open')) return;
    if (document.querySelector('.modal-overlay.open'))            return;
    if (dy > 0 && window.scrollY === 0) e.preventDefault();
  }, { passive: false });

  document.addEventListener('touchend', function () { _ptrCanBlock = false; }, { passive: true });


  // ═══════════════════════════════════
  // 2. SWIPE DE BORD
  // ═══════════════════════════════════

  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) return;
    var x = e.touches[0].clientX;
    if (x < 20 || x > window.innerWidth - 20) e.preventDefault();
  }, { passive: false });


  // ═══════════════════════════════════
  // 3. CLAVIER iOS — focusin / focusout
  //
  // Au focus : cache la nav (translateY fixe).
  // Pour hiddenPage : remonte aussi la dm-input-bar via padding-bottom.
  // Pour toutes les autres modales : la nav cachée suffit + scroll input visible.
  // Au blur : remet la nav, remet padding-bottom si hiddenPage.
  // ═══════════════════════════════════

  var _kbFocusTimer = null;
  var _kbBlurTimer  = null;
  var _kbActive     = false;

  function _getKbHeight() {
    if (window.visualViewport) {
      // Formule précise : hauteur clavier seul, sans le safe-area bottom (home bar iOS)
      var vp = window.visualViewport;
      var kb = window.innerHeight - vp.offsetTop - vp.height;
      return kb > 80 ? kb : 0;
    }
    var kb = window.innerHeight - document.documentElement.clientHeight;
    return kb > 80 ? kb : 0;
  }

  function _hideNav() {
    var nav = document.querySelector('.bottom-nav');
    if (!nav) return;
    nav.style.transition = 'transform 0.25s ease';
    nav.style.transform  = 'translateY(120px)';
  }

  function _showNav() {
    var nav = document.querySelector('.bottom-nav');
    if (!nav) return;
    nav.style.transition = 'transform 0.25s ease';
    nav.style.transform  = '';
    setTimeout(function () { nav.style.transition = ''; }, 280);
  }

  function _scrollFocusedIntoView() {
    var focused = document.activeElement;
    if (focused && isInput(focused)) {
      focused.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function _onKeyboardOpen(container, kbH) {
    _hideNav();

    // Force le backdrop si on est dans une modale sheet — couvre les cas où
    // _yamScrollLocked n'a pas été reposé (modales empilées, _scrollLockCount > 1)
    if (container.classList && container.classList.contains('nous-modal-overlay')) {
      _showModalBackdrop();
    }

    if (container.id === 'hiddenPage') {
      var bar = container.querySelector('.dm-input-bar');
      if (bar) {
        // Sans animation : le curseur iOS restait dessiné à l'ancienne place (sous la barre, au-dessus du clavier)
        // quand la barre glissait pendant l'ouverture du clavier (1re ouverture d'une session fraîche).
        bar.style.transition    = 'none';
        bar.style.paddingBottom = kbH + 'px';
        var _inp = document.activeElement;
        [60, 300].forEach(function (d) {
          setTimeout(function () {
            try { if (_inp && _inp === document.activeElement && _inp.setSelectionRange) { var e = _inp.selectionEnd; _inp.setSelectionRange(e, e); } } catch (er) {}
          }, d);
        });
        var msgs = document.getElementById('dmMessages');
        // Seulement si c'est la zone de saisie (pas le champ d'édition d'un message plus haut)
        if (msgs && _inp && _inp.id === 'dmInput' && !document.querySelector('#dmReplyBar.editing')) {
          setTimeout(function () { msgs.scrollTop = msgs.scrollHeight; }, 80);
          setTimeout(function () { msgs.scrollTop = msgs.scrollHeight; }, 350);
        }
      }
      return;
    }

    // Réduit le padding-bottom de la sheet (compensait la nav, maintenant cachée)
    var sheet = container.querySelector('.nous-modal-sheet, .desc-edit-sheet, .account-sheet, .modal-sheet, .search-popup');
    if (sheet) {
      sheet.style.transition    = 'padding-bottom 0.25s ease';
      sheet.style.paddingBottom = '16px';
      _showKbdBackdrop(kbH);
      _enableDrag(sheet);
    }
    setTimeout(_scrollFocusedIntoView, 80);
  }

  function _onKeyboardClose(container) {
    _showNav();
    if (!container) return;

    if (container.id === 'hiddenPage') {
      var bar = container.querySelector('.dm-input-bar');
      if (bar) {
        bar.style.transition    = 'none';
        bar.style.paddingBottom = NAV_HEIGHT + 'px';
      }
      return;
    }

    // Remet le padding-bottom CSS d'origine
    var sheet = container.querySelector('.nous-modal-sheet, .desc-edit-sheet, .account-sheet, .modal-sheet, .search-popup');
    if (sheet) {
      _disableDrag(sheet);
      _hideKbdBackdrop();
      sheet.style.transition    = 'padding-bottom 0.25s ease';
      sheet.style.paddingBottom = '';
      setTimeout(function () { sheet.style.transition = ''; }, 280);
    }
  }

  document.addEventListener('focusin', function (e) {
    if (!isInput(e.target)) return;
    if (_kbBlurTimer)  { clearTimeout(_kbBlurTimer);  _kbBlurTimer  = null; }
    var container = findModalContainer(e.target);
    if (!container) return;
    if (_kbFocusTimer) { clearTimeout(_kbFocusTimer); _kbFocusTimer = null; }

    _kbFocusTimer = setTimeout(function () {
      _kbFocusTimer = null;
      var kbH = _getKbHeight();
      if (kbH < 80) {
        setTimeout(function () {
          var kbH2 = _getKbHeight();
          if (kbH2 < 80) return;
          _kbActive = true;
          _onKeyboardOpen(container, kbH2);
        }, 200);
        return;
      }
      _kbActive = true;
      _onKeyboardOpen(container, kbH);
    }, KB_DELAY);
  });

  document.addEventListener('focusout', function (e) {
    if (!isInput(e.target)) return;
    if (!_kbActive && !_kbFocusTimer) return;
    if (_kbFocusTimer) { clearTimeout(_kbFocusTimer); _kbFocusTimer = null; }
    var container = findModalContainer(e.target);

    _kbBlurTimer = setTimeout(function () {
      _kbBlurTimer = null;
      var newFocus = document.activeElement;
      if (newFocus && isInput(newFocus)) {
        var newContainer = findModalContainer(newFocus);
        if (newContainer && newContainer === container) return;
      }
      _kbActive = false;
      _onKeyboardClose(container);
    }, BLUR_DELAY);
  });

  // ═══════════════════════════════════
  // 3b. FEUILLES AU-DESSUS DU CLAVIER
  //
  // Clavier ouvert : la feuille est posée sur le haut du clavier (réserve en bas du fond), jamais plus haute que
  // la partie visible, et le champ est amené dans la vue. Pages plein écran : on ne défile que si le champ est caché.
  // Le chat (hiddenPage) et la connexion ont leur propre réglage.
  // ═══════════════════════════════════

  var FEUILLES = '.nous-modal-overlay.open, .stg-bug-overlay.open, #descEditModal, #searchOverlay, #sgModal, #sgEditModal, #eventsModal';
  var _leve = null, _kbRaf = 0, _kbVue = null;

  function _poser(el, prop, v) {
    if (!_leve.avant.some(function (a) { return a[0] === el && a[1] === prop; })) _leve.avant.push([el, prop, el.style[prop]]);
    el.style[prop] = v;
  }
  function _reposer() {
    if (!_leve) return;
    _leve.avant.forEach(function (a) { a[0].style[a[1]] = a[2]; });
    _leve = null;
  }
  function _defileur(el) {
    for (var n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(n).overflowY)) return n;
    }
    return null;
  }
  function _montrerChamp(f, haut, bas) {
    var r = f.getBoundingClientRect(), d = _defileur(f);
    if (!d) return;
    if (r.bottom > bas - 12) d.scrollTop += Math.min(r.bottom - bas + 12, Math.max(0, r.top - haut - 12));
    else if (r.top < haut + 12) d.scrollTop -= haut + 12 - r.top;
  }
  function _suivreClavier() {
    var vv = window.visualViewport, f = document.activeElement;
    if (!vv) return;
    var ouvert = isInput(f) && vv.scale < 1.02 && window.innerHeight - vv.height > 120 && !f.closest('#yamOuv');
    document.documentElement.classList.toggle('yam-clavier', ouvert);
    var fond = ouvert ? (f.closest(FEUILLES) || f.closest('#rappelSheet') || (f.closest('#hiddenPage') ? null : _defileur(f))) : null;
    if (_leve && _leve.fond !== fond) _reposer();
    if (!fond) return;
    if (!_leve) _leve = { fond: fond, avant: [] };
    var haut = vv.offsetTop, bas = haut + vv.height, r = fond.getBoundingClientRect(), cache = Math.max(0, Math.round(r.bottom - bas));
    if (fond.id === 'rappelSheet') {
      _poser(fond, 'height', Math.round(bas - r.top) + 'px');
      _poser(fond, 'paddingBottom', '12px');
      return;
    }
    if (!fond.matches(FEUILLES)) {   // page plein écran : de la place en bas pour pouvoir défiler jusqu'au champ
      if (_kbVue === f) return;      // une fois par champ, pour ne pas gêner le défilement à la main
      _kbVue = f;
      if (cache) _poser(fond, 'paddingBottom', cache + 24 + 'px');
      setTimeout(function () { if (document.activeElement === f) _montrerChamp(f, vv.offsetTop, vv.offsetTop + vv.height); }, 60);
      return;
    }
    var feuille = fond.firstElementChild;
    if (!feuille) return;
    _poser(fond, 'paddingBottom', cache + 'px');
    _poser(fond, 'paddingTop', Math.round(haut) + 'px');
    if (!_leve.max) {
      var cs = getComputedStyle(feuille);
      _leve.max = parseFloat(cs.maxHeight) || 9999;
      if (cs.overflowY === 'visible') _poser(feuille, 'overflowY', 'auto');
      if (feuille.classList.contains('nous-modal-sheet') && parseFloat(cs.paddingBottom) > 40) _poser(feuille, 'paddingBottom', '16px');
    }
    _poser(feuille, 'maxHeight', Math.round(Math.min(_leve.max, vv.height - 8)) + 'px');
    if (_kbVue !== f) { _kbVue = f; setTimeout(function () { if (document.activeElement === f) _montrerChamp(f, vv.offsetTop, vv.offsetTop + vv.height); }, 60); }
  }
  function _planClavier() { cancelAnimationFrame(_kbRaf); _kbRaf = requestAnimationFrame(_suivreClavier); }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', function () { _kbVue = null; _planClavier(); });
    window.visualViewport.addEventListener('scroll', _planClavier);
    document.addEventListener('focusin', function () { _kbVue = null; _planClavier(); setTimeout(_planClavier, 400); });
    document.addEventListener('focusout', function () { setTimeout(_planClavier, BLUR_DELAY); });
  }

  window._yamKeyboardUpdate = function () {};
  window._dmUpdateVP        = function () {};
  window._positionLockPopup = function () {};


  // ═══════════════════════════════════
  // 4. SCROLL BACKGROUND BLOCKER
  // ═══════════════════════════════════

  var _sbT = 0, _sbX = 0, _sbY = 0;

  document.addEventListener('touchstart', function (e) {
    _sbT = Date.now();
    if (e.touches && e.touches.length === 1) {
      _sbX = e.touches[0].clientX;
      _sbY = e.touches[0].clientY;
    }
  }, { passive: true });

  document.addEventListener('touchmove', function (e) {
    if (!window._yamScrollLocked) return;
    if (_kbActive) {
      // Si drag pausé (focus textarea) → laisse scroller la textarea
      if (_dragPaused) {
        var t = e.target;
        while (t && t !== document.body) {
          if (t.tagName === 'TEXTAREA') return;
          t = t.parentElement;
        }
      }
      e.preventDefault();
      return;
    }
    // Clavier fermé : autorise scroll uniquement dans la sheet
    var node = e.target;
    while (node && node !== document.body) {
      if (node.classList && (
        node.classList.contains('nous-modal-sheet') ||
        node.classList.contains('desc-edit-sheet')  ||
        node.classList.contains('account-sheet')    ||
        node.classList.contains('modal-sheet')      ||
        node.classList.contains('search-popup')     ||
        node.classList.contains('souvenir-gestion-list') ||
        node.classList.contains('souvenir-gestion-overlay')
      )) return;
      node = node.parentElement;
    }
    e.preventDefault();
  }, { passive: false });

  window._yamRegisterScrollLock = function () {};



  // ═══════════════════════════════════
  // 4b. BACKDROP GLOBAL + DRAG (clavier ouvert)
  //
  // _yamModalBackdrop : posé dès qu'une modale s'ouvre (_yamScrollLocked=true)
  //   → couvre TOUT le site sauf la modale (z-index 915, entre nav 910 et modal 920)
  //   → rend l'arrière-plan invisible peu importe ce qui s'y passe
  // _kbdBackdrop : idem mais étendu au clavier quand keyboard ouvert
  // ═══════════════════════════════════

  var _dragEl      = null;
  var _dragStartY  = 0;
  var _dragBaseTY  = 0;
  var _kbdBackdrop = null;
  var _modalBackdrop = null;

  // ── Backdrop global (ouverture modale) ──
  function _showModalBackdrop() {
    if (_modalBackdrop) return;
    var isLight = document.body.classList.contains('light');
    _modalBackdrop = document.createElement('div');
    _modalBackdrop.id = 'yamModalBackdrop';
    _modalBackdrop.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:915',
      'background:' + (isLight ? 'rgba(180,100,130,0.25)' : 'rgba(0,0,0,0.85)'),
      'pointer-events:all',
      'transition:opacity 0.2s ease'
    ].join(';');
    document.body.appendChild(_modalBackdrop);
  }

  function _hideModalBackdrop() {
    if (!_modalBackdrop) return;
    var el = _modalBackdrop;
    _modalBackdrop = null;
    el.style.opacity = '0';
    setTimeout(function () { if (el.parentElement) el.parentElement.removeChild(el); }, 220);
  }

  // Proxy sur _yamScrollLocked — pose/retire le backdrop global automatiquement
  // UNIQUEMENT si une .nous-modal-overlay est ouverte (pas les vues plein écran
  // .souvenir-gestion-overlay qui couvrent déjà tout l'écran elles-mêmes)
  var _scrollLockProxy = false;
  Object.defineProperty(window, '_yamScrollLocked', {
    get: function () { return _scrollLockProxy; },
    set: function (v) {
      _scrollLockProxy = v;
      if (v) {
        // Vérifie qu'une vraie modale sheet est ouverte (pas une vue plein écran)
        var hasSheetModal = document.querySelector('.nous-modal-overlay.open');
        if (hasSheetModal) { _showModalBackdrop(); }
      } else {
        _hideModalBackdrop();
        _hideKbdBackdrop();
        document.body.style.backgroundColor = '';
      }
    },
    configurable: true
  });

  // MutationObserver : pose le backdrop dès qu'une .nous-modal-overlay reçoit .open
  // (couvre les cas où _yamScrollLocked est déjà true quand la modale s'ouvre)
  var _modalObserver = new MutationObserver(function(mutations) {
    mutations.forEach(function(m) {
      if (m.type === 'attributes' && m.attributeName === 'class') {
        var el = m.target;
        if (el.classList.contains('nous-modal-overlay')) {
          if (el.classList.contains('open')) {
            _showModalBackdrop();
          } else {
            // Si plus aucune modale sheet ouverte, retire le backdrop
            if (!document.querySelector('.nous-modal-overlay.open')) {
              _hideModalBackdrop();
            }
          }
        }
      }
    });
  });
  document.addEventListener('DOMContentLoaded', function() {
    _modalObserver.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  });
  if (document.readyState !== 'loading') {
    _modalObserver.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  function _getCurrentTY(el) {
    var m = (el.style.transform || '').match(/translateY\(([\-\d.]+)px\)/);
    return m ? parseFloat(m[1]) : 0;
  }

  var _dragPaused = false;  // true quand focus dans une textarea

  function _onDragStart(e) {
    if (!_kbActive || e.touches.length !== 1) return;
    // Si le touch vient d'une textarea → garde drag pausé
    var t = e.target;
    while (t && t !== e.currentTarget) {
      if (t.tagName === 'TEXTAREA') { _dragPaused = true; return; }
      t = t.parentElement;
    }
    // Touch hors textarea → réactive le drag
    _dragPaused = false;
    _dragStartY = e.touches[0].clientY;
    _dragBaseTY = _getCurrentTY(e.currentTarget);
    e.stopPropagation();
  }

  function _onDragMove(e) {
    if (!_kbActive || !_dragEl || e.touches.length !== 1 || _dragPaused) return;
    var dy    = e.touches[0].clientY - _dragStartY;
    var newTY = _dragBaseTY + dy;
    if (newTY < -(window.innerHeight * 0.75)) newTY = -(window.innerHeight * 0.75);
    // Pas de limite basse — peut descendre sous le clavier
    _dragBaseTY = newTY;
    _dragStartY = e.touches[0].clientY;
    _dragEl.style.transition = 'none';
    _dragEl.style.transform  = newTY !== 0 ? 'translateY(' + newTY + 'px)' : '';
    e.stopPropagation();
    e.preventDefault();
  }

  function _onDragEnd(e) { e.stopPropagation(); }

  function _enableDrag(sheet) {
    if (!sheet || sheet._dragEnabled) return;
    sheet._dragEnabled = true;
    _dragEl = sheet;
    sheet.addEventListener('touchstart', _onDragStart, { passive: true });
    sheet.addEventListener('touchmove',  _onDragMove,  { passive: false });
    sheet.addEventListener('touchend',   _onDragEnd,   { passive: true });
  }

  function _disableDrag(sheet) {
    if (!sheet || !sheet._dragEnabled) return;
    sheet._dragEnabled = false;
    sheet.removeEventListener('touchstart', _onDragStart);
    sheet.removeEventListener('touchmove',  _onDragMove);
    sheet.removeEventListener('touchend',   _onDragEnd);
    sheet.style.transition = 'transform 0.25s ease';
    sheet.style.transform  = '';
    setTimeout(function () { if (sheet) sheet.style.transition = ''; }, 280);
    if (_dragEl === sheet) _dragEl = null;
  }

  // Fond opaque qui bouche la zone entre le bas de la sheet et le haut du clavier
  function _showKbdBackdrop(kbH) {
    if (_kbdBackdrop) return;
    var isLight = document.body.classList.contains('light');
    // Couvre la fente iOS visible sous la sheet quand le clavier monte
    document.body.style.backgroundColor = isLight ? '#f9e8f0' : '#000';
    _kbdBackdrop = document.createElement('div');
    _kbdBackdrop.style.cssText = [
      'position:fixed',
      'left:0',
      'right:0',
      'bottom:0',
      'top:0',
      'z-index:915',
      'pointer-events:all',
      'background:' + (isLight ? 'rgba(249,232,240,0.85)' : 'rgba(0,0,0,0.6)'),
      'backdrop-filter:blur(4px)',
      '-webkit-backdrop-filter:blur(4px)'
    ].join(';');
    document.body.appendChild(_kbdBackdrop);
  }

  function _hideKbdBackdrop() {
    document.body.style.backgroundColor = '';
    if (!_kbdBackdrop) return;
    var el = _kbdBackdrop;
    _kbdBackdrop = null;
    el.style.transition = 'opacity 0.2s ease';
    el.style.opacity = '0';
    setTimeout(function () { if (el.parentElement) el.parentElement.removeChild(el); }, 220);
  }

  // ═══════════════════════════════════
  // 5. SÉLECTION DE TEXTE
  // ═══════════════════════════════════

  function _forceTextSel(el) {
    el.style.webkitUserSelect = 'text';
    el.style.userSelect       = 'text';
  }

  function _applyTextSelAll() {
    document.querySelectorAll('input, textarea, [contenteditable]').forEach(_forceTextSel);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _applyTextSelAll);
  } else {
    setTimeout(_applyTextSelAll, 0);
  }

  var _selObs = new MutationObserver(function (mutations) {
    mutations.forEach(function (m) {
      m.addedNodes.forEach(function (node) {
        if (node.nodeType !== 1) return;
        if (isInput(node)) _forceTextSel(node);
        if (node.querySelectorAll) {
          node.querySelectorAll('input, textarea, [contenteditable]').forEach(_forceTextSel);
        }
      });
    });
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { _selObs.observe(document.body, { childList: true, subtree: true }); });
  } else {
    _selObs.observe(document.body, { childList: true, subtree: true });
  }


  // ═══════════════════════════════════
  // 6. INIT dm-input-bar
  // ═══════════════════════════════════

  function _initDmBar() {
    var hp = document.getElementById('hiddenPage');
    if (!hp) return;
    var bar = hp.querySelector('.dm-input-bar');
    if (!bar || bar.style.paddingBottom) return;
    bar.style.paddingBottom = NAV_HEIGHT + 'px';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _initDmBar);
  } else {
    setTimeout(_initDmBar, 0);
  }


  // ═══════════════════════════════════════════════════════
  // 7. SAFETY GUARD — reset scroll lock si coincé (#40)
  //
  // Déclenché au retour au premier plan (visibilitychange)
  // et via _yamScrollLockSafetyCheck() appelable depuis nav.
  // ═══════════════════════════════════════════════════════

  function _noModalVisible() {
    // Retourne true si aucune modale sheet n'est réellement ouverte/visible
    if (document.querySelector('.nous-modal-overlay.open'))       return false;
    if (document.querySelector('.souvenir-gestion-overlay.open')) return false;
    var ids = ['hiddenPage','descEditModal','accountModal','searchOverlay',
               'memoModal','memoAuthModal','v2LoginOverlay','sgModal',
               'sgEditModal','sgAuthModal','prankMsgModal','lockPopup'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && (el.offsetParent !== null || el.classList.contains('active') || el.classList.contains('open'))) {
        return false;
      }
    }
    return true;
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    // Retour au premier plan : vérifier après un court délai (iOS a besoin de 500ms)
    setTimeout(function () {
      if (_noModalVisible() && window._yamScrollLocked) {
        window._yamScrollLocked = false;
        // Reset _scrollLockCount si exposé
        if (typeof window._nousResetScrollLock === 'function') {
          window._nousResetScrollLock();
        }
      }
    }, 500);
  });

  // Safety guard contre _scrollLockCount coincé > 5
  // Appelé par app-nav.js yamSwitchTab() après closeAllViews()
  window._yamScrollLockSafetyCheck = function () {
    if (_noModalVisible()) {
      window._yamScrollLocked = false;
    }
  };

  // Boutique, quêtes sur ordinateur ou tablette : colonne centrée (393 de large) réglée sur la hauteur, pas sur la largeur.
  window.yamEchelleLarge = function (y) { return Math.max(.8, Math.min(innerWidth / 393, (innerHeight - y) / 680, 1.5)); };

  // Écran plein (boutique, quêtes) : seules les listes nommées défilent. Au bout d'une liste, ou si elle tient
  // entière, le geste est arrêté : sinon iOS fait défiler la page derrière et l'en-tête disparaît.
  window.yamGardeDefile = function (hote, ids) {
    var x0 = 0, y0 = 0;
    hote.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    hote.addEventListener('touchmove', function (e) {
      e.stopPropagation();   // les gardes du document ne voient pas les listes d'un shadow DOM : « tirer pour actualiser » bloquait la remontée
      if (!e.cancelable) return;
      var l = e.composedPath().find(function (n) { return ids.indexOf(n.id) >= 0; });
      if (!l) { e.preventDefault(); return; }
      var dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
      if (Math.abs(dx) > Math.abs(dy)) return;   // rangée glissée de côté
      if (dy > 0 ? l.scrollTop <= 0 : dy < 0 && l.scrollTop + l.clientHeight >= l.scrollHeight - 1) e.preventDefault();
    }, { passive: false });
  };

})();
