(function () {
  'use strict';

  var categories = [];
  var apps = [];
  var currentUser = null;

  // ==================== ACCOUNT HELPERS ====================

  function loadUser() {
    try {
      var data = JSON.parse(localStorage.getItem('mstore-user'));
      if (data && data.username) currentUser = data.username;
    } catch (e) {}
  }

  function saveUser(username) {
    currentUser = username;
    localStorage.setItem('mstore-user', JSON.stringify({ username: username }));
  }

  function clearUser() {
    currentUser = null;
    localStorage.removeItem('mstore-user');
  }

  loadUser();

  // ==================== FAVORITES HELPERS ====================

  function getFavorites() {
    try { return JSON.parse(localStorage.getItem('mstore-favorites')) || []; } catch (e) { return []; }
  }

  function saveFavorites(list) {
    localStorage.setItem('mstore-favorites', JSON.stringify(list));
  }

  function isFavorite(appId) {
    return getFavorites().indexOf(appId) !== -1;
  }

  function toggleFavorite(appId) {
    var list = getFavorites();
    var idx = list.indexOf(appId);
    if (idx === -1) list.push(appId); else list.splice(idx, 1);
    saveFavorites(list);
    return idx === -1;
  }

  function loadAppCategories() {
    return fetch(API_URL + '/api/categories').then(function (r) { return r.json(); }).then(function (data) {
      categories = data.map(function (c) {
        var icons = {
          games: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter"><rect x="2" y="6" width="20" height="12"/><line x1="7" y1="12" x2="11" y2="12"/><line x1="9" y1="10" x2="9" y2="14"/><circle cx="16" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1" fill="currentColor" stroke="none"/></svg>',
          social: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter"><circle cx="9" cy="8" r="4"/><circle cx="17" cy="8" r="3"/><path d="M2,20 C2,16 5,14 9,14 C10.5,14 11.8,14.3 13,14.9"/><path d="M15,14 C17.5,14 22,15.5 22,20"/></svg>',
          entertainment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter"><polygon points="6,3 20,12 6,21"/></svg>',
          productivity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter"><rect x="3" y="3" width="18" height="18"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="3" y1="9" x2="21" y2="9"/></svg>',
          utilities: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/></svg>',
          navigation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter"><path d="M12,2 C16.4,2 20,5.6 20,10 C20,16 12,22 12,22 C12,22 4,16 4,10 C4,5.6 7.6,2 12,2 Z"/><circle cx="12" cy="10" r="3"/></svg>'
        };
        var accents = { games: 'accent-green', social: 'accent-blue', entertainment: 'accent-red', productivity: 'accent-purple', utilities: 'accent-teal', navigation: 'accent-lime' };
        return { id: c.id, name: c.name, accent: accents[c.id] || 'accent-blue', icon: icons[c.id] || icons.utilities };
      });
      return categories;
    });
  }

  function loadApps() {
    return fetch(API_URL + '/api/apps').then(function (r) { return r.json(); }).then(function (data) {
      apps = data;
      return apps;
    });
  }

  function getAppsByCategory(catId) {
    return apps.filter(function (a) { return a.category === catId; });
  }

  function getAppById(appId) {
    for (var i = 0; i < apps.length; i++) {
      if (apps[i].id === appId) return apps[i];
    }
    return null;
  }

  function getCategoryById(catId) {
    for (var i = 0; i < categories.length; i++) {
      if (categories[i].id === catId) return categories[i];
    }
    return null;
  }

  function renderStars(rating) {
    var full = Math.floor(rating);
    var half = (rating - full) >= 0.25;
    var html = '';
    for (var i = 0; i < 5; i++) {
      if (i < full) {
        html += '<svg viewBox="0 0 24 24"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" fill="#fff"/></svg>';
      } else {
        html += '<svg viewBox="0 0 24 24"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" fill="#555"/></svg>';
      }
    }
    return html;
  }

  function formatCount(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(0) + 'K';
    return n.toString();
  }

  function renderAppIcon(app, size) {
    if (app.iconSrc) {
      return '<img src="' + API_URL + '/' + app.iconSrc + '" alt="' + app.name + '" style="width:' + size + 'px;height:' + size + 'px;object-fit:cover;border-radius:0">';
    }
    return '<div style="width:' + size + 'px;height:' + size + 'px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,0.08)"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="1.5"><rect x="3" y="3" width="18" height="18"/></svg></div>';
  }

  function renderFeaturedTileIcon(app) {
    if (app.iconSrc) {
      return '<span class="featured-tile__icon"><img src="' + API_URL + '/' + app.iconSrc + '" alt="' + app.name + '"></span>';
    }
    return '<span class="featured-tile__icon" style="background:rgba(255,255,255,0.08);display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="1.5"><rect x="3" y="3" width="18" height="18"/></svg></span>';
  }

  function renderAppListItem(app) {
    return '<div class="app-list-item" data-appid="' + app.id + '">'
      + '<a href="app.html?id=' + app.id + '" class="app-list-item__link">'
      + '<span class="app-list-item__icon">' + renderAppIcon(app, 56) + '</span>'
      + '<div class="app-list-item__info">'
      + '<div class="app-list-item__name">' + (app.name || 'Unknown') + '</div>'
      + '<div class="app-list-item__publisher">' + (app.publisher || 'Unknown') + '</div>'
      + '<div class="app-list-item__rating">' + renderStars(app.rating || 0) + '</div>'
      + '</div>'
      + '</a>'
      + '<button class="app-list-item__more" data-appid="' + app.id + '">узнать больше</button>'
      + '</div>';
  }

  // ==================== TILT EFFECT ====================

  function initTilt() {
    document.addEventListener('touchstart', function (e) {
      var tile = e.target.closest('.cat-tile, .app-card, .featured-tile, .quick-link-tile');
      if (!tile) return;
      var rect = tile.getBoundingClientRect();
      var x = (e.touches[0].clientX - rect.left) / rect.width;
      var y = (e.touches[0].clientY - rect.top) / rect.height;
      var tiltX = ((y - 0.5) * -8).toFixed(1);
      var tiltY = ((x - 0.5) * 8).toFixed(1);
      tile.style.setProperty('--tilt-x', tiltX + 'deg');
      tile.style.setProperty('--tilt-y', tiltY + 'deg');
      tile.classList.add('tilted');
    }, { passive: true });

    document.addEventListener('touchend', function () {
      document.querySelectorAll('.tilted').forEach(function (el) {
        el.classList.remove('tilted');
      });
    }, { passive: true });
  }

  // ==================== INDEX PAGE ====================

  function initIndex() {
    // Entrance animation from detail page
    if (sessionStorage.getItem('mstore-transition') === 'from-detail') {
      sessionStorage.removeItem('mstore-transition');
      var main = document.querySelector('.panorama');
      if (main) {
        main.style.transform = 'translateX(60px)';
        main.style.opacity = '0';
        main.style.transition = 'none';
        requestAnimationFrame(function () {
          main.style.transition = 'transform 0.35s ease, opacity 0.35s ease';
          main.style.transform = 'translateX(0)';
          main.style.opacity = '1';
        });
      }
    }

    var panorama = document.getElementById('panorama');
    var tabs = document.querySelectorAll('.pivot-tab');
    var titleEl = document.querySelector('.pivot-header__title');
    var tabsContainer = document.querySelector('.pivot-tabs');

    if (!panorama) return;

    var sections = panorama.querySelectorAll('.panorama-section');

    panorama.addEventListener('scroll', function () {
      var scrollLeft = panorama.scrollLeft;
      var firstSection = sections[0];
      if (!firstSection) return;
      var sectionWidth = firstSection.offsetWidth;
      var activeIdx = Math.round(scrollLeft / sectionWidth);

      tabs.forEach(function (tab, idx) {
        tab.classList.toggle('active', idx === activeIdx);
      });

      if (titleEl) {
        var offset = Math.min(scrollLeft * 0.15, 200);
        titleEl.style.transform = 'translateX(-' + offset + 'px)';
      }

      if (tabsContainer) {
        var tabOffset = Math.min(scrollLeft * 0.20, 300);
        tabsContainer.style.transform = 'translateX(-' + tabOffset + 'px)';
      }
    }, { passive: true });

    tabs.forEach(function (tab, idx) {
      tab.addEventListener('click', function () {
        if (sections[idx]) {
          panorama.scrollTo({ left: sections[idx].offsetLeft, behavior: 'smooth' });
        }
      });
    });

    renderHomeApps();
    renderCategoryTiles();
    renderSettings();
    initTilt();
    initSearch();
    initDetailOverlayButtons();
  }

  function renderHomeApps() {
    var container = document.getElementById('home-apps');
    if (!container) return;

    var list = apps.slice(0, Math.min(8, apps.length));
    var html = '';
    list.forEach(function (app) {
      var tileContent = '';
      if (app.iconSrc) {
        tileContent = '<img src="' + API_URL + '/' + app.iconSrc + '" alt="' + app.name + '">';
      } else {
        tileContent = '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#1a1a1a"><svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="#fff" stroke-width="1.5"><rect x="3" y="3" width="18" height="18"/></svg></div>';
      }
      var starsHtml = renderStars(Math.min(app.rating || 0, 5));
      var price = (app.price && app.price !== '0') ? app.price : 'free';
      var nameUpper = app.name.toUpperCase();
      html += '<a href="app.html?id=' + app.id + '" class="app-card">'
        + '<div class="app-card__tile">' + tileContent + '</div>'
        + '<div class="app-card__body">'
        + '<div class="app-card__name">' + nameUpper + '</div>'
        + '<div class="app-card__meta">'
        + '<span class="app-card__price">' + price + '</span>'
        + '<span class="app-card__stars">' + starsHtml + '</span>'
        + '</div>'
        + '</div>'
        + '</a>';
    });
    container.innerHTML = html;
  }

  function renderCategoryTiles() {
    var container = document.getElementById('cat-tiles');
    if (!container) return;

    var html = '';
    categories.forEach(function (cat) {
      html += '<a href="category.html?id=' + cat.id + '" class="cat-list__item tilt-element">' + cat.name + '</a>';
    });
    container.innerHTML = html;
  }

  function renderSettings() {
    var container = document.getElementById('settings-panorama-content');
    if (!container) return;

    var isReg = container.getAttribute('data-reg-mode') === '1';

    var guestLogin = ''
      + '<h2 class="section-header" style="margin-bottom:12px">настройки</h2>'
      + '<div class="settings-section">'
      + '<h2 class="settings-section__title">вход</h2>'
      + '<div class="settings-block">'
      + '<div class="settings-field"><input type="text" id="pin-login-username" class="settings-input" placeholder="имя пользователя"></div>'
      + '<div class="settings-field"><input type="password" id="pin-login-password" class="settings-input" placeholder="пароль"></div>'
      + '<button id="pin-btn-login" class="settings-btn settings-btn--full">войти</button>'
      + '<p class="settings-toggle">нет аккаунта? <a href="#" id="pin-show-reg">создать</a></p>'
      + '</div>'
      + '</div>'
      + '<p class="settings-error" id="pin-account-error"></p>';

    var guestRegister = ''
      + '<h2 class="section-header" style="margin-bottom:12px">настройки</h2>'
      + '<div class="settings-section">'
      + '<h2 class="settings-section__title">регистрация</h2>'
      + '<div class="settings-block">'
      + '<div class="settings-field"><input type="text" id="pin-reg-username" class="settings-input" placeholder="имя пользователя"></div>'
      + '<div class="settings-field"><input type="password" id="pin-reg-password" class="settings-input" placeholder="пароль"></div>'
      + '<button id="pin-btn-register" class="settings-btn settings-btn--full">создать аккаунт</button>'
      + '<p class="settings-toggle">уже есть аккаунт? <a href="#" id="pin-show-login">войти</a></p>'
      + '</div>'
      + '</div>'
      + '<p class="settings-error" id="pin-account-error"></p>';

    var authedHtml = ''
      + '<h2 class="section-header" style="margin-bottom:12px">настройки</h2>'
      + '<div class="settings-section">'
      + '<h2 class="settings-section__title">аккаунт</h2>'
      + '<div class="settings-block">'
      + '<p class="settings-desc" style="margin-bottom:10px">вы вошли как <strong id="pin-account-username"></strong></p>'
      + '<div class="settings-field"><input type="password" id="pin-change-old" class="settings-input" placeholder="текущий пароль"></div>'
      + '<div class="settings-field"><input type="password" id="pin-change-new" class="settings-input" placeholder="новый пароль"></div>'
      + '<div class="settings-actions">'
      + '<button id="pin-btn-change" class="settings-btn">сменить пароль</button>'
      + '<button id="pin-btn-logout" class="settings-btn settings-btn--outline">выйти</button>'
      + '</div>'
      + '</div>'
      + '</div>'
      + '<p class="settings-error" id="pin-settings-error"></p>';

    if (currentUser) {
      container.removeAttribute('data-reg-mode');
      container.innerHTML = authedHtml;
      document.getElementById('pin-account-username').textContent = currentUser;
    } else {
      container.innerHTML = isReg ? guestRegister : guestLogin;
    }

    // Append submit form
    var submitHtml = ''
      + '<div class="settings-section" style="margin-top:28px">'
      + '<h2 class="settings-section__title">подать заявку</h2>'
      + '<div class="settings-block">'
      + '<p class="settings-desc" style="margin-bottom:10px">предложите приложение для магазина</p>'
      + '<div class="settings-field"><input type="text" id="pin-sub-name" class="settings-input" placeholder="название *"></div>'
      + '<div class="settings-field"><input type="text" id="pin-sub-publisher" class="settings-input" placeholder="издатель"></div>'
      + '<div class="settings-field"><select id="pin-sub-category" class="settings-input settings-select">'
      + '<option value="games">игры</option><option value="social">социальные</option>'
      + '<option value="entertainment">развлечения</option><option value="productivity">продуктивность</option>'
      + '<option value="utilities">инструменты</option><option value="navigation">навигация</option>'
      + '</select></div>'
      + '<div class="settings-field"><input type="text" id="pin-sub-version" class="settings-input" placeholder="версия"></div>'
      + '<span class="file-label">иконка</span>'
      + '<div class="settings-field"><input type="file" id="pin-sub-icon" class="settings-input-file" accept="image/*"></div>'
      + '<span class="file-label">файл приложения</span>'
      + '<div class="settings-field"><input type="file" id="pin-sub-file" class="settings-input-file"></div>'
      + '<button id="pin-btn-submit" class="settings-btn settings-btn--full" style="margin-top:12px">отправить заявку</button>'
      + '<p class="settings-error" id="pin-sub-error"></p>'
      + '<p class="settings-toggle" id="pin-sub-status" style="display:none"></p>'
      + '</div>'
      + '</div>';

    container.insertAdjacentHTML('beforeend', submitHtml);
    if (currentUser) {
      var sn = document.getElementById('pin-sub-name');
      if (sn) sn.placeholder = 'название (вы: ' + currentUser + ')';
    }

    setTimeout(function () {
      var errorEl = document.getElementById('pin-account-error');

      var loginBtn = document.getElementById('pin-btn-login');
      if (loginBtn) {
        loginBtn.addEventListener('click', function () {
          if (errorEl) errorEl.textContent = '';
          var u = document.getElementById('pin-login-username');
          var p = document.getElementById('pin-login-password');
          var username = u ? u.value.trim() : '';
          var password = p ? p.value : '';
          if (!username || !password) { if (errorEl) errorEl.textContent = 'заполните поля'; return; }
          fetch(API_URL + '/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
          }).then(function (r) {
            if (!r.ok) return r.json().then(function (d) { throw new Error(d.error); });
            return r.json();
          }).then(function () {
            saveUser(username);
            renderSettings();
          }).catch(function (err) {
            if (errorEl) errorEl.textContent = err.message;
          });
        });
      }

      var regBtn = document.getElementById('pin-btn-register');
      if (regBtn) {
        regBtn.addEventListener('click', function () {
          if (errorEl) errorEl.textContent = '';
          var u = document.getElementById('pin-reg-username');
          var p = document.getElementById('pin-reg-password');
          var username = u ? u.value.trim() : '';
          var password = p ? p.value : '';
          if (!username || !password) { if (errorEl) errorEl.textContent = 'заполните поля'; return; }
          fetch(API_URL + '/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
          }).then(function (r) {
            if (!r.ok) return r.json().then(function (d) { throw new Error(d.error); });
            return r.json();
          }).then(function () {
            saveUser(username);
            renderSettings();
          }).catch(function (err) {
            if (errorEl) errorEl.textContent = err.message;
          });
        });
      }

      // Toggle between login / register
      var showReg = document.getElementById('pin-show-reg');
      if (showReg) {
        showReg.addEventListener('click', function (e) {
          e.preventDefault();
          container.setAttribute('data-reg-mode', '1');
          renderSettings();
        });
      }
      var showLogin = document.getElementById('pin-show-login');
      if (showLogin) {
        showLogin.addEventListener('click', function (e) {
          e.preventDefault();
          container.removeAttribute('data-reg-mode');
          renderSettings();
        });
      }

      var logoutBtn = document.getElementById('pin-btn-logout');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', function () {
          clearUser();
          renderSettings();
        });
      }

      var changeBtn = document.getElementById('pin-btn-change');
      if (changeBtn) {
        changeBtn.addEventListener('click', function () {
          errorEl = document.getElementById('pin-settings-error');
          if (errorEl) errorEl.textContent = '';
          var oldEl = document.getElementById('pin-change-old');
          var newEl = document.getElementById('pin-change-new');
          var oldPw = oldEl ? oldEl.value : '';
          var newPw = newEl ? newEl.value : '';
          if (!oldPw || !newPw) { if (errorEl) errorEl.textContent = 'заполните поля'; return; }
          fetch(API_URL + '/api/account/password', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: currentUser, oldPassword: oldPw, newPassword: newPw })
          }).then(function (r) {
            if (!r.ok) return r.json().then(function (d) { throw new Error(d.error); });
            return r.json();
          }).then(function () {
            if (errorEl) errorEl.textContent = 'пароль изменён';
            if (oldEl) oldEl.value = '';
            if (newEl) newEl.value = '';
          }).catch(function (err) {
            if (errorEl) errorEl.textContent = err.message;
          });
        });
      }

      // Submit app
      var subBtn = document.getElementById('pin-btn-submit');
      if (subBtn) {
        subBtn.addEventListener('click', function () {
          var errEl = document.getElementById('pin-sub-error');
          var statusEl = document.getElementById('pin-sub-status');
          if (errEl) errEl.textContent = '';
          if (statusEl) statusEl.style.display = 'none';

          var name = document.getElementById('pin-sub-name');
          var publisher = document.getElementById('pin-sub-publisher');
          var category = document.getElementById('pin-sub-category');
          var version = document.getElementById('pin-sub-version');
          var iconFile = document.getElementById('pin-sub-icon');
          var appFile = document.getElementById('pin-sub-file');

          if (!name || !name.value.trim()) { if (errEl) errEl.textContent = 'введите название'; return; }

          var fd = new FormData();
          fd.append('name', name.value.trim());
          fd.append('publisher', publisher ? publisher.value.trim() : '');
          fd.append('category', category ? category.value : 'utilities');
          fd.append('version', version ? version.value.trim() : '');
          fd.append('submitter', currentUser || '');
          if (iconFile && iconFile.files[0]) fd.append('icon', iconFile.files[0]);
          if (appFile && appFile.files[0]) fd.append('appFile', appFile.files[0]);

          subBtn.disabled = true;
          subBtn.textContent = 'отправка...';

          fetch(API_URL + '/api/submissions', {
            method: 'POST',
            body: fd
          }).then(function (r) {
            return r.json();
          }).then(function (data) {
            if (data.error) {
              if (errEl) errEl.textContent = data.error;
              subBtn.disabled = false;
              subBtn.textContent = 'отправить заявку';
            } else {
              if (statusEl) {
                statusEl.style.display = '';
                statusEl.textContent = 'заявка отправлена! после проверки приложение появится в магазине';
              }
              if (name) name.value = '';
              if (publisher) publisher.value = '';
              if (version) version.value = '';
              if (iconFile) iconFile.value = '';
              if (appFile) appFile.value = '';
              subBtn.disabled = false;
              subBtn.textContent = 'отправить заявку';
            }
          }).catch(function () {
            if (errEl) errEl.textContent = 'ошибка соединения';
            subBtn.disabled = false;
            subBtn.textContent = 'отправить заявку';
          });
        });
      }
    }, 50);
  }

  function renderFavorites() {
    var container = document.getElementById('favorites-content');
    if (!container) return;

    var favIds = getFavorites();
    var favApps = apps.filter(function (a) { return favIds.indexOf(a.id) !== -1; });

    if (favApps.length === 0) {
      container.innerHTML = '<p style="padding:24px 0;color:rgba(255,255,255,0.4);font-weight:300">пока ничего нет</p>';
      return;
    }

    var html = '';
    favApps.forEach(function (app) {
      html += renderAppListItem(app);
    });
    container.innerHTML = html;
  }

  function renderFeaturedTiles() {
    var container = document.getElementById('featured-tiles');
    if (!container) return;

    var featured = apps.slice(0, Math.min(6, apps.length));
    var html = '';
    featured.forEach(function (app) {
      var accent = 'accent-blue';
      if (app.category === 'games') accent = 'accent-green';
      else if (app.category === 'entertainment') accent = 'accent-red';
      else if (app.category === 'social') accent = 'accent-blue';
      else if (app.category === 'productivity') accent = 'accent-purple';
      else if (app.category === 'utilities') accent = 'accent-teal';
      else if (app.category === 'navigation') accent = 'accent-lime';
      html += '<a href="app.html?id=' + app.id + '" class="featured-tile tilt-element ' + accent + '">';
      html += renderFeaturedTileIcon(app);
      html += '<span class="featured-tile__label">' + app.name + '</span>';
      html += '</a>';
    });
    container.innerHTML = html;
  }

  function renderNewApps() {
    var container = document.getElementById('new-apps-list');
    if (!container) return;

    var list = apps.slice(0, Math.min(6, apps.length));
    var html = '';
    list.forEach(function (app) {
      html += renderAppListItem(app);
    });
    container.innerHTML = html;
  }

  function renderNewFeatured() {
    var container = document.getElementById('new-featured');
    if (!container) return;

    var list = apps.slice(Math.min(2, apps.length), Math.min(8, apps.length));
    var html = '';
    list.forEach(function (app) {
      var accent = 'accent-blue';
      if (app.category === 'games') accent = 'accent-green';
      else if (app.category === 'entertainment') accent = 'accent-red';
      else if (app.category === 'social') accent = 'accent-blue';
      else if (app.category === 'productivity') accent = 'accent-purple';
      else if (app.category === 'utilities') accent = 'accent-teal';
      else if (app.category === 'navigation') accent = 'accent-lime';
      html += '<a href="app.html?id=' + app.id + '" class="featured-tile tilt-element ' + accent + '">';
      html += renderFeaturedTileIcon(app);
      html += '<span class="featured-tile__label">' + app.name + '</span>';
      html += '</a>';
    });
    container.innerHTML = html;
  }

  // ==================== SEARCH ====================

  function initSearch() {
    var openBtn = document.getElementById('search-open');
    var overlay = document.getElementById('search-overlay');
    var closeBtn = document.getElementById('search-close');
    var input = document.getElementById('search-input');
    var resultsEl = document.getElementById('search-results');

    if (!openBtn || !overlay) return;

    openBtn.addEventListener('click', function () {
      overlay.classList.add('visible');
      if (input) input.focus();
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        overlay.classList.remove('visible');
        if (input) input.value = '';
        if (resultsEl) resultsEl.innerHTML = '';
      });
    }

    if (input && resultsEl) {
      input.addEventListener('input', function () {
        var q = input.value.toLowerCase().trim();
        if (!q) { resultsEl.innerHTML = ''; return; }

        var results = apps.filter(function (a) {
          return (a.name && a.name.toLowerCase().indexOf(q) > -1) || (a.publisher && a.publisher.toLowerCase().indexOf(q) > -1);
        });

        if (results.length === 0) {
          resultsEl.innerHTML = '<p style="padding:24px;color:rgba(255,255,255,0.4);font-weight:300">Ничего не найдено</p>';
          return;
        }

        var html = '';
        results.forEach(function (app) {
          html += renderAppListItem(app);
        });
        resultsEl.innerHTML = html;
        initDetailOverlayButtons();
      });
    }
  }

  function initDetailOverlayButtons() {
    var overlay = document.getElementById('detail-overlay');
    if (!overlay) return;
    var body = document.getElementById('detail-overlay-body');
    var closeBtn = document.getElementById('detail-overlay-close');

    document.querySelectorAll('.app-list-item__more').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var appId = this.getAttribute('data-appid');
        var app = apps.find(function (a) { return a.id === appId; });
        if (!app) return;

        var catName = app.category || '';
        var cat = getCategoryById(app.category);
        if (cat) catName = cat.name;

        var iconHtml = app.iconSrc
          ? '<img src="' + API_URL + '/' + app.iconSrc + '" alt="" class="detail-overlay__icon">'
          : '<div style="width:96px;height:96px;background:rgba(255,255,255,0.08);margin-bottom:12px"></div>';

        var hasFile = app.appFile && app.appFile !== '';
        var downloadHtml = hasFile
          ? '<a href="' + API_URL + '/' + app.appFile + '" class="detail-overlay__download" download>скачать ' + (app.originalFileName || '') + '</a>'
          : '<div class="detail-overlay__download" aria-disabled="true">файл не доступен</div>';

        body.innerHTML = ''
          + iconHtml
          + '<div class="detail-overlay__name">' + (app.name || '') + '</div>'
          + '<div class="detail-overlay__publisher">' + (app.publisher || '') + '</div>'
          + '<div class="detail-overlay__rating">' + renderStars(app.rating || 0) + '</div>'
          + '<div class="detail-overlay__info">'
          + '<div class="detail-overlay__row"><span class="detail-overlay__label">версия</span><span class="detail-overlay__value">' + (app.version || '—') + '</span></div>'
          + '<div class="detail-overlay__row"><span class="detail-overlay__label">размер</span><span class="detail-overlay__value">' + (app.size || '—') + '</span></div>'
          + '<div class="detail-overlay__row"><span class="detail-overlay__label">категория</span><span class="detail-overlay__value">' + (catName || '—') + '</span></div>'
          + '<div class="detail-overlay__row"><span class="detail-overlay__label">возраст</span><span class="detail-overlay__value">' + (app.ageRating || '—') + '</span></div>'
          + '<div class="detail-overlay__row"><span class="detail-overlay__label">издатель</span><span class="detail-overlay__value">' + (app.publisher || '—') + '</span></div>'
          + '</div>'
          + (app.description ? '<div class="detail-overlay__desc">' + app.description + '</div>' : '')
          + downloadHtml;

        overlay.classList.add('visible');
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        overlay.classList.remove('visible');
      });
    }
  }

  // ==================== CATEGORY PAGE ====================

  function initCategory() {
    var params = new URLSearchParams(window.location.search);
    var catId = params.get('id');
    var cat = getCategoryById(catId);

    var titleEl = document.getElementById('cat-title');
    var subtitleEl = document.getElementById('cat-subtitle');
    var listEl = document.getElementById('cat-app-list');

    if (cat && titleEl) {
      titleEl.textContent = cat.name;
    } else if (titleEl) {
      titleEl.textContent = 'Все приложения';
    }

    if (listEl) {
      var appList = cat ? getAppsByCategory(catId) : apps;

      if (appList.length === 0) {
        listEl.innerHTML = '<p style="padding:24px 24px;color:rgba(255,255,255,0.4);font-weight:300">В этой категории пока нет приложений.</p>';
        return;
      }

      var html = '';
      appList.forEach(function (app) {
        html += renderAppListItem(app);
      });
      listEl.innerHTML = html;
      setTimeout(initDetailOverlayButtons, 0);
    }
  }

  // ==================== APP DETAIL PAGE ====================

  function initAppDetail() {
    var params = new URLSearchParams(window.location.search);
    var appId = params.get('id');
    var app = getAppById(appId);

    if (!app) {
      document.body.innerHTML = '<div style="padding:60px 24px;text-align:center">'
        + '<p style="font-size:24px;font-weight:100;color:#fff;margin-bottom:20px">Приложение не найдено</p>'
        + '<a href="index.html" style="display:inline-block;padding:12px 24px;background:#00a300;color:#fff;font-size:16px;border-radius:0">В магазин</a></div>';
      return;
    }

    var titleEl = document.getElementById('app-title');
    var versionEl = document.getElementById('detail-version');
    var updatedEl = document.getElementById('detail-updated');
    var currentVersionEl = document.getElementById('detail-current-version');
    var sizeEl = document.getElementById('detail-size');
    var categoryEl = document.getElementById('detail-category');
    var creatorEl = document.getElementById('detail-creator');
    var installBtn = document.getElementById('btn-install');
    var shareBtn = document.getElementById('btn-share');

    if (titleEl) titleEl.textContent = app.name.toUpperCase();

    if (versionEl) versionEl.textContent = app.version || '1.0.0';

    if (updatedEl) {
      var d = app.createdAt ? new Date(app.createdAt) : new Date();
      updatedEl.textContent = d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    if (currentVersionEl) currentVersionEl.textContent = app.version || '1.0.0';

    if (sizeEl) sizeEl.textContent = app.size || '0 MB';

    if (categoryEl) {
      var cat = getCategoryById(app.category);
      categoryEl.textContent = cat ? cat.name : (app.category || 'Unknown');
    }

    if (creatorEl) creatorEl.textContent = app.publisher || 'Unknown';

    // Tab switching via panorama scroll
    var panorama = document.getElementById('detail-panorama');
    var tabs = document.querySelectorAll('.app-detail__tab');
    var detailTitle = document.querySelector('.app-detail__title');

    function updateActiveTab() {
      if (!panorama) return;
      var scrollLeft = panorama.scrollLeft;
      var viewWidth = panorama.clientWidth || 1;
      var idx = Math.round(scrollLeft / viewWidth);
      tabs.forEach(function (t, i) {
        t.classList.toggle('active', i === idx);
      });
    }

    function onDetailScroll() {
      if (!panorama) return;
      updateActiveTab();
      if (detailTitle) {
        detailTitle.style.transform = 'translateX(' + (-panorama.scrollLeft * 0.3) + 'px)';
      }
    }

    if (panorama) {
      panorama.addEventListener('scroll', onDetailScroll);
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        if (!panorama) return;
        tabs.forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        var targetScroll = i * panorama.clientWidth;
        panorama.scrollTo({ left: targetScroll, behavior: 'smooth' });
      });
    });

    // Reviews
    var reviewList = document.getElementById('review-list');
    if (reviewList) {
      fetch(API_URL + '/api/reviews/' + appId).then(function (r) { return r.json(); }).then(function (reviews) {
        var rHtml = '';
        if (reviews.length === 0) {
          rHtml = '<p class="review-list__empty">отзывов пока нет</p>';
        } else {
          reviews.forEach(function (r) {
            rHtml += '<div class="review-item">'
              + '<div class="review-item__header">'
              + '<span class="review-item__author">' + r.username + '</span>'
              + '<span class="review-item__stars">' + renderStars(r.rating) + '</span>'
              + '</div>'
              + '<p class="review-item__text">' + r.text + '</p>'
              + '</div>';
          });
        }
        reviewList.innerHTML = rHtml;
      }).catch(function () {
        reviewList.innerHTML = '<p class="review-list__empty">ошибка загрузки отзывов</p>';
      });
    }

    // Review form
    var reviewForm = document.getElementById('review-form');
    var reviewStars = document.getElementById('review-stars');
    var reviewText = document.getElementById('review-text');
    var submitReviewBtn = document.getElementById('btn-submit-review');
    var reviewError = document.getElementById('review-error');
    var selectedRating = 0;

    if (reviewStars) {
      var stars = reviewStars.querySelectorAll('span');
      stars.forEach(function (s) {
        s.addEventListener('click', function () {
          selectedRating = parseInt(this.getAttribute('data-star'));
          stars.forEach(function (st, i) {
            st.style.color = i < selectedRating ? '#fff' : '#555';
          });
        });
      });
    }

    if (submitReviewBtn) {
      submitReviewBtn.addEventListener('click', function () {
        if (!reviewError) return;
        reviewError.textContent = '';

        if (!currentUser) {
          reviewError.textContent = 'войдите в аккаунт, чтобы оставить отзыв';
          return;
        }
        if (!selectedRating) {
          reviewError.textContent = 'выберите оценку';
          return;
        }
        var text = reviewText ? reviewText.value.trim() : '';
        if (!text) {
          reviewError.textContent = 'напишите отзыв';
          return;
        }

        submitReviewBtn.disabled = true;
        submitReviewBtn.textContent = 'отправка...';

        fetch(API_URL + '/api/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ appId: appId, username: currentUser, rating: selectedRating, text: text })
        }).then(function (r) {
          if (!r.ok) return r.json().then(function (d) { throw new Error(d.error); });
          return r.json();
        }).then(function () {
          reviewText.value = '';
          selectedRating = 0;
          stars.forEach(function (st) { st.style.color = '#555'; });
          submitReviewBtn.textContent = 'отправлено';
          setTimeout(function () { submitReviewBtn.textContent = 'отправить'; }, 2000);
          // Reload reviews
          fetch(API_URL + '/api/reviews/' + appId).then(function (r2) { return r2.json(); }).then(function (reviews) {
            var rHtml = '';
            reviews.forEach(function (r) {
              rHtml += '<div class="review-item">'
                + '<div class="review-item__header">'
                + '<span class="review-item__author">' + r.username + '</span>'
                + '<span class="review-item__stars">' + renderStars(r.rating) + '</span>'
                + '</div>'
                + '<p class="review-item__text">' + r.text + '</p>'
                + '</div>';
            });
            reviewList.innerHTML = rHtml;
          });
        }).catch(function (err) {
          reviewError.textContent = err.message || 'ошибка';
        }).then(function () {
          submitReviewBtn.disabled = false;
        });
      });
    }

    // Install button
    if (installBtn) {
      installBtn.addEventListener('click', function () {
        if (installBtn.classList.contains('is-installed') || installBtn.classList.contains('is-installing')) return;

        if (app.appFile) {
          installBtn.textContent = 'загрузка...';
          installBtn.classList.add('is-installing');
          var link = document.createElement('a');
          link.href = API_URL + '/' + app.appFile;
          link.download = (app.originalFileName || app.name).replace(/\.apk$/i, '') + '.apk';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(function () {
            installBtn.textContent = 'установлено';
            installBtn.classList.remove('is-installing');
            installBtn.classList.add('is-installed');
          }, 1000);
        } else {
          installBtn.textContent = 'загрузка...';
          installBtn.classList.add('is-installing');
          setTimeout(function () {
            installBtn.textContent = 'установлено';
            installBtn.classList.remove('is-installing');
            installBtn.classList.add('is-installed');
          }, 1500);
        }
      });
    }

    // Share button
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        if (navigator.share) {
          navigator.share({
            title: app.name,
            text: app.description || '',
            url: window.location.href
          }).catch(function () {});
        } else {
          shareBtn.textContent = 'скопировано';
          shareBtn.classList.add('is-copied');
          setTimeout(function () {
            shareBtn.textContent = 'поделиться';
            shareBtn.classList.remove('is-copied');
          }, 2000);
        }
      });
    }

    // WP8.1 back animation
    var backLink = document.querySelector('.page-back__circle');
    if (backLink) {
      backLink.addEventListener('click', function (e) {
        e.preventDefault();
        var href = this.getAttribute('href');
        sessionStorage.setItem('mstore-transition', 'from-detail');
        document.querySelector('.app-detail').style.transition = 'transform 0.35s ease, opacity 0.35s ease';
        document.querySelector('.app-detail').style.transform = 'translateX(80px)';
        document.querySelector('.app-detail').style.opacity = '0';
        document.querySelector('.appbar').style.transition = 'transform 0.35s ease, opacity 0.35s ease';
        document.querySelector('.appbar').style.transform = 'translateX(80px)';
        document.querySelector('.appbar').style.opacity = '0';
        setTimeout(function () {
          window.location.href = href;
        }, 350);
      });
    }
  }

  // ==================== SETTINGS PAGE ====================

  function initSettings() {
    var guestBlock = document.getElementById('account-guest');
    var regBlock = document.getElementById('account-reg');
    var authedBlock = document.getElementById('account-authed');
    var usernameEl = document.getElementById('account-username');
    var accountError = document.getElementById('account-error');
    var regError = document.getElementById('reg-error');
    var settingsError = document.getElementById('settings-error');

    function showGuest() {
      if (guestBlock) guestBlock.style.display = '';
      if (regBlock) regBlock.style.display = 'none';
      if (authedBlock) authedBlock.style.display = 'none';
    }

    function showReg() {
      if (guestBlock) guestBlock.style.display = 'none';
      if (regBlock) regBlock.style.display = '';
      if (authedBlock) authedBlock.style.display = 'none';
    }

    function showAuthed() {
      if (guestBlock) guestBlock.style.display = 'none';
      if (regBlock) regBlock.style.display = 'none';
      if (authedBlock) authedBlock.style.display = '';
      if (usernameEl) usernameEl.textContent = currentUser;
    }

    if (currentUser) showAuthed(); else showGuest();

    // Toggle links
    var showRegLink = document.getElementById('show-reg');
    if (showRegLink) {
      showRegLink.addEventListener('click', function (e) {
        e.preventDefault();
        showReg();
      });
    }
    var showLoginLink = document.getElementById('show-login');
    if (showLoginLink) {
      showLoginLink.addEventListener('click', function (e) {
        e.preventDefault();
        showGuest();
      });
    }

    // Login
    var loginBtn = document.getElementById('btn-login');
    if (loginBtn) {
      loginBtn.addEventListener('click', function () {
        if (accountError) accountError.textContent = '';
        var username = document.getElementById('login-username') ? document.getElementById('login-username').value.trim() : '';
        var password = document.getElementById('login-password') ? document.getElementById('login-password').value : '';
        if (!username || !password) { if (accountError) accountError.textContent = 'заполните поля'; return; }
        fetch(API_URL + '/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: username, password: password })
        }).then(function (r) {
          if (!r.ok) return r.json().then(function (d) { throw new Error(d.error); });
          return r.json();
        }).then(function () {
          saveUser(username);
          showAuthed();
        }).catch(function (err) {
          if (accountError) accountError.textContent = err.message;
        });
      });
    }

    // Register
    var registerBtn = document.getElementById('btn-register');
    if (registerBtn) {
      registerBtn.addEventListener('click', function () {
        if (regError) regError.textContent = '';
        var username = document.getElementById('reg-username') ? document.getElementById('reg-username').value.trim() : '';
        var password = document.getElementById('reg-password') ? document.getElementById('reg-password').value : '';
        if (!username || !password) { if (regError) regError.textContent = 'заполните поля'; return; }
        fetch(API_URL + '/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: username, password: password })
        }).then(function (r) {
          if (!r.ok) return r.json().then(function (d) { throw new Error(d.error); });
          return r.json();
        }).then(function () {
          saveUser(username);
          showAuthed();
        }).catch(function (err) {
          if (regError) regError.textContent = err.message;
        });
      });
    }

    // Logout
    var logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        clearUser();
        showGuest();
      });
    }

    // Change password
    var changeBtn = document.getElementById('btn-change-password');
    if (changeBtn) {
      changeBtn.addEventListener('click', function () {
        if (settingsError) settingsError.textContent = '';
        var oldPw = document.getElementById('change-old-password') ? document.getElementById('change-old-password').value : '';
        var newPw = document.getElementById('change-new-password') ? document.getElementById('change-new-password').value : '';
        if (!oldPw || !newPw) { if (settingsError) settingsError.textContent = 'заполните поля'; return; }
        fetch(API_URL + '/api/account/password', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: currentUser, oldPassword: oldPw, newPassword: newPw })
        }).then(function (r) {
          if (!r.ok) return r.json().then(function (d) { throw new Error(d.error); });
          return r.json();
        }).then(function () {
          if (settingsError) settingsError.textContent = 'пароль изменён';
          document.getElementById('change-old-password').value = '';
          document.getElementById('change-new-password').value = '';
        }).catch(function (err) {
          if (settingsError) settingsError.textContent = err.message;
        });
      });
    }

    // Submit app (standalone settings)
    var subBtn = document.getElementById('btn-submit-app');
    if (subBtn) {
      subBtn.addEventListener('click', function () {
        var errEl = document.getElementById('sub-error');
        var statusEl = document.getElementById('sub-status');
        if (errEl) errEl.textContent = '';
        if (statusEl) statusEl.style.display = 'none';

        var name = document.getElementById('sub-name');
        var publisher = document.getElementById('sub-publisher');
        var category = document.getElementById('sub-category');
        var version = document.getElementById('sub-version');
        var iconFile = document.getElementById('sub-icon');
        var appFile = document.getElementById('sub-file');

        if (!name || !name.value.trim()) { if (errEl) errEl.textContent = 'введите название'; return; }

        var fd = new FormData();
        fd.append('name', name.value.trim());
        fd.append('publisher', publisher ? publisher.value.trim() : '');
        fd.append('category', category ? category.value : 'utilities');
        fd.append('version', version ? version.value.trim() : '');
        fd.append('submitter', currentUser || '');
        if (iconFile && iconFile.files[0]) fd.append('icon', iconFile.files[0]);
        if (appFile && appFile.files[0]) fd.append('appFile', appFile.files[0]);

        subBtn.disabled = true;
        subBtn.textContent = 'отправка...';

        fetch(API_URL + '/api/submissions', {
          method: 'POST',
          body: fd
        }).then(function (r) {
          return r.json();
        }).then(function (data) {
          if (data.error) {
            if (errEl) errEl.textContent = data.error;
            subBtn.disabled = false;
            subBtn.textContent = 'отправить заявку';
          } else {
            if (statusEl) {
              statusEl.style.display = '';
              statusEl.textContent = 'заявка отправлена! после проверки приложение появится в магазине';
            }
            if (name) name.value = '';
            if (publisher) publisher.value = '';
            if (version) version.value = '';
            if (iconFile) iconFile.value = '';
            if (appFile) appFile.value = '';
            subBtn.disabled = false;
            subBtn.textContent = 'отправить заявку';
          }
        }).catch(function () {
          if (errEl) errEl.textContent = 'ошибка соединения';
          subBtn.disabled = false;
          subBtn.textContent = 'отправить заявку';
        });
      });
    }
  }

  // ==================== BOOT ====================

  function init() {
    var page = document.body.getAttribute('data-page');

    // Load data first, then init the page
    var loaders = [];
    if (page === 'index' || page === 'category' || page === 'detail') {
      loaders.push(loadApps());
    }
    if (page === 'index' || page === 'category') {
      loaders.push(loadAppCategories());
    }

    Promise.all(loaders).then(function () {
      if (page === 'index') {
        initIndex();
      } else if (page === 'category') {
        initCategory();
      } else if (page === 'detail') {
        initAppDetail();
      } else if (page === 'settings') {
        initSettings();
      }
    }).catch(function () {
      // Still try to render even if API fails
      if (page === 'index') initIndex();
      else if (page === 'category') initCategory();
      else if (page === 'detail') initAppDetail();
      else if (page === 'settings') initSettings();
    });
  }

  // ==================== WP 8.1 PAGE TRANSITIONS ====================

  var transitionKey = 'mstore-turnstile';

  function initPageTransitions() {
    // Entrance on load
    if (sessionStorage.getItem(transitionKey)) {
      sessionStorage.removeItem(transitionKey);
      document.body.classList.add('page-turnstile-in');
      setTimeout(function () {
        document.body.classList.remove('page-turnstile-in');
      }, 400);
    }

    // Intercept internal links
    document.addEventListener('click', function (e) {
      var link = e.target.closest('a');
      if (!link) return;
      var href = link.getAttribute('href');
      if (!href) return;
      if (href.startsWith('http') || href.startsWith('#') || href.startsWith('javascript:')) return;
      if (link.hasAttribute('download')) return;
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;

      e.preventDefault();
      sessionStorage.setItem(transitionKey, '1');
      document.body.classList.add('page-turnstile-out');
      setTimeout(function () {
        window.location.href = href;
      }, 280);
    });
  }

  // Enhance panorama parallax
  function enhancePanorama(panorama, titleEl) {
    if (!panorama) return;
    var sections = panorama.querySelectorAll('.panorama-section');
    var tabsContainer = document.querySelector('.pivot-tabs');

    panorama.addEventListener('scroll', function () {
      var scrollLeft = panorama.scrollLeft;
      var sectionWidth = sections[0] ? sections[0].offsetWidth : 1;

      // Title parallax
      if (titleEl) {
        var offset = Math.min(scrollLeft * 0.15, 200);
        titleEl.style.transform = 'translateX(-' + offset + 'px)';
        titleEl.style.transition = 'transform 0.2s cubic-bezier(0.1, 0.9, 0.2, 1)';
      }

      // Shift tabs along with parallax
      if (tabsContainer) {
        var tabOffset = Math.min(scrollLeft * 0.20, 300);
        tabsContainer.style.transform = 'translateX(-' + tabOffset + 'px)';
        tabsContainer.style.transition = 'transform 0.2s cubic-bezier(0.1, 0.9, 0.2, 1)';
      }

      // Section content parallax
      sections.forEach(function (sec) {
        var el = sec.querySelector('.panorama-section__content');
        if (el) {
          var rel = sec.offsetLeft - scrollLeft;
          var factor = 0.08;
          el.style.transform = 'translateX(' + (rel * factor) + 'px)';
          el.style.opacity = Math.min(1, 1 - Math.abs(rel) / (sectionWidth * 0.6));
        }
      });
    }, { passive: true });
  }

  // Patch panorama enhancement into initIndex
  var origInitIndex = initIndex;
  initIndex = function () {
    origInitIndex();
    var panorama = document.getElementById('panorama');
    var titleEl = document.querySelector('.pivot-header__title');
    enhancePanorama(panorama, titleEl);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      init();
      initPageTransitions();
    });
  } else {
    init();
    initPageTransitions();
  }
})();
