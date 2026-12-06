/**
 * 我的奖励（邀请奖励：重置卡 / 流量加油包）——主题注入脚本。
 *
 * 背景：用户端是编译产物 umi.js，仓库里没有 Vue 源码，无法直接改页面；
 * 因此用主题 asset 的方式注入：dashboard.blade.php 加载本文件，
 * 脚本在 #/invite 页插入“我的奖励”区，调后端新接口渲染与使用。
 *
 * 约束：全程防御式编写——接口失败、token 缺失、DOM 结构不符时静默退出，
 * 绝不抛异常到页面，绝不影响原有 SPA。
 *
 * 踩坑记录：
 * - 2026-12-01 token 键：SPA 的 storage helper 会把 key 转大写，token 实际在
 *   localStorage['VUE_NAIVE_ACCESS_TOKEN']，读小写 key 永远取不到，奖励区不显示。
 * - 2026-12-01 挂载点：挂 #app 下会整块浮在整个应用上方（盖住侧边栏区域），
 *   且在深色主题下白底卡片极扎眼。改为挂到内容区「我的邀请与佣金」标题之前，
 *   并跟随深色/浅色主题换色。
 * - 2026-12-01 标题行是横向 flex（标题 +「生成邀请码」按钮同行），直接插到标题
 *   前面会让奖励区变成 flex 子项、被横向挤压、标题被挤到右边换行。修法：从标题
 *   往上走，父级是横向 flex / 多列 grid 就继续往上抬，插到整行之前。
 */
(function () {
  'use strict';

  var API_BASE = '/api/v1/user/invite/rewards';
  var SECTION_ID = 'invite-rewards-section';
  var TOKEN_KEYS = ['VUE_NAIVE_ACCESS_TOKEN', 'Vue_Naive_access_token'];
  var HEADING_TEXT = '我的邀请与佣金';

  function extractToken(raw) {
    if (!raw) return null;
    var val = raw;
    try {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.value) val = parsed.value;
    } catch (e) { /* 非 JSON，直接当 token 用 */ }
    if (!val || typeof val !== 'string') return null;
    if (val.indexOf('Bearer ') !== 0) val = 'Bearer ' + val;
    return val;
  }

  function getToken() {
    try {
      var stores = [localStorage, sessionStorage];
      for (var s = 0; s < stores.length; s++) {
        for (var k = 0; k < TOKEN_KEYS.length; k++) {
          var t = extractToken(stores[s].getItem(TOKEN_KEYS[k]));
          if (t) return t;
        }
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  function api(path, method, body) {
    var token = getToken();
    if (!token) return Promise.reject(new Error('未登录'));
    var opts = {
      method: method || 'GET',
      headers: { 'Authorization': token, 'Content-Type': 'application/json' },
      credentials: 'same-origin'
    };
    if (body) opts.body = JSON.stringify(body);
    return fetch(API_BASE + path, opts).then(function (res) {
      return res.json().then(function (json) {
        if (json && json.status === 'success') return json.data;
        throw new Error((json && json.message) || ('请求失败(' + res.status + ')'));
      });
    });
  }

  function fmtDate(ts) {
    if (!ts) return '-';
    var d = new Date(ts * 1000);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // 深色主题判定：html/body 带 dark 类，或 body 背景本身是深色（亮度法兜底）。
  function isDark() {
    try {
      var de = document.documentElement, b = document.body;
      if ((de && de.classList && de.classList.contains('dark')) ||
          (b && b.classList && b.classList.contains('dark'))) return true;
      var bg = b ? window.getComputedStyle(b).backgroundColor : '';
      var m = bg && bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (m) {
        var lum = 0.299 * (+m[1]) + 0.587 * (+m[2]) + 0.114 * (+m[3]);
        return lum < 128;
      }
    } catch (e) { /* 默认浅色 */ }
    return false;
  }

  function applyTheme(el) {
    if (!el) return;
    el.classList.toggle('ir-dark', isDark());
  }

  // 挂载点：插到内容区「我的邀请与佣金」标题行之前（跟内容一起滚动，位置自然）。
  // 关键：标题行是横向 flex（标题 +「生成邀请码」按钮同行），不能直接插到标题
  // 前面——那样奖励区会变成 flex 子项被横向挤压。从标题往上走，父级是横向
  // flex / 多列 grid、或是只包着当前节点一个元素的纯包装层，就继续往上抬，
  // 直到脱离横向布局，插到整行之前。
  // 找不到标题时退回 #app（整页顶部兜底）。
  function findMount() {
    try {
      var els = document.querySelectorAll('h1,h2,h3,h4,div,span');
      var best = null;
      for (var i = 0; i < els.length; i++) {
        var t = els[i].textContent ? els[i].textContent.trim() : '';
        if (t === HEADING_TEXT) { best = els[i]; break; }
      }
      if (best && best.parentNode) {
        var node = best;
        while (node.parentNode) {
          var p = node.parentNode;
          var cs = null;
          try { cs = window.getComputedStyle(p); } catch (e) { /* 按非横向处理 */ }
          if (!cs) break;
          var disp = cs.display;
          var isRowFlex = (disp === 'flex' || disp === 'inline-flex') &&
            (cs.flexDirection === 'row' || cs.flexDirection === 'row-reverse');
          var isMultiColGrid = disp === 'grid' &&
            cs.gridTemplateColumns && cs.gridTemplateColumns.trim().split(/\s+/).length > 1;
          var isSingleChildWrapper = false;
          try { isSingleChildWrapper = p.children && p.children.length === 1; } catch (e) { /* 忽略 */ }
          if (isRowFlex || isMultiColGrid || isSingleChildWrapper) node = p;
          else break;
        }
        if (node.parentNode) return { parent: node.parentNode, before: node };
      }
    } catch (e) { /* 退回兜底 */ }
    var app = document.getElementById('app');
    if (app && app.children.length) return { parent: app, before: app.firstChild };
    return null;
  }

  var lastData = null;

  function render(data) {
    var old = document.getElementById(SECTION_ID);
    if (old) old.remove();
    var mount = findMount();
    if (!mount) return false;
    lastData = data;

    var s = data.summary || {};
    var list = data.list || [];
    var rows = list.map(function (r) {
      var btn = '';
      if (r.status === 0) {
        if (r.type === 'reset') btn = '<button data-act="use-reset" data-id="' + r.id + '" class="ir-btn">使用重置卡</button>';
        if (r.type === 'topup') btn = '<button data-act="use-topup" data-id="' + r.id + '" class="ir-btn">使用加油包</button>';
      }
      return '<tr><td>' + esc(r.type_name) + '</td><td>' + (r.type === 'topup' ? esc(r.amount_gb) + ' GB' : '-') + '</td>' +
        '<td>' + esc(r.invitee_email || '-') + '</td><td>' + esc(r.status_name) + '</td>' +
        '<td>' + fmtDate(r.expires_at) + '</td><td>' + fmtDate(r.used_at) + '</td><td>' + btn + '</td></tr>';
    }).join('');

    var el = document.createElement('div');
    el.id = SECTION_ID;
    el.innerHTML =
      '<style>' +
      '#' + SECTION_ID + '{display:block;width:100%;box-sizing:border-box;margin:0 0 16px;padding:16px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;color:#1f2937;font-size:14px;line-height:1.6}' +
      '#' + SECTION_ID + '.ir-dark{background:#1e293b;border-color:#334155;color:#f1f5f9}' +
      '#' + SECTION_ID + ' h3{margin:0 0 8px;font-size:16px}' +
      '#' + SECTION_ID + ' .ir-sum{color:#4b5563;margin-bottom:8px}' +
      '#' + SECTION_ID + '.ir-dark .ir-sum{color:#cbd5e1}' +
      '#' + SECTION_ID + ' .ir-note{color:#9ca3af;font-size:12px;margin-top:8px}' +
      '#' + SECTION_ID + '.ir-dark .ir-note{color:#94a3b8}' +
      '#' + SECTION_ID + ' .ir-empty{color:#9ca3af}' +
      '#' + SECTION_ID + '.ir-dark .ir-empty{color:#94a3b8}' +
      '#' + SECTION_ID + ' table{width:100%;border-collapse:collapse;margin-top:8px;font-size:13px}' +
      '#' + SECTION_ID + ' th,#' + SECTION_ID + ' td{border-bottom:1px solid #f3f4f6;padding:6px 4px;text-align:left}' +
      '#' + SECTION_ID + '.ir-dark th,#' + SECTION_ID + '.ir-dark td{border-bottom-color:#334155}' +
      '#' + SECTION_ID + ' .ir-btn{padding:4px 10px;border:1px solid #18a058;border-radius:6px;background:#18a058;color:#fff;cursor:pointer}' +
      '#' + SECTION_ID + ' .ir-msg{margin-top:8px;color:#b45309}' +
      '#' + SECTION_ID + '.ir-dark .ir-msg{color:#fbbf24}' +
      '</style>' +
      '<h3>我的奖励</h3>' +
      '<div class="ir-sum">重置卡：<b>' + (s.reset_count || 0) + '</b> 张' +
      (s.reset_nearest_expires_at ? '（最近到期 ' + fmtDate(s.reset_nearest_expires_at) + '）' : '') +
      '　本月已用 ' + (s.reset_used_this_month || 0) + '/' + (s.reset_monthly_limit || 1) + ' 张' +
      '　|　流量加油包：<b>' + (s.topup_count || 0) + '</b> 个' +
      (s.topup_total_amount ? '（共 ' + (s.topup_total_amount / 1073741824).toFixed(1) + ' GB）' : '') +
      (s.topup_nearest_expires_at ? '（最近到期 ' + fmtDate(s.topup_nearest_expires_at) + '）' : '') + '</div>' +
      '<div class="ir-msg" id="ir-msg"></div>' +
      (list.length
        ? '<table><thead><tr><th>类型</th><th>额度</th><th>来自邀请</th><th>状态</th><th>到期日</th><th>使用日</th><th>操作</th></tr></thead><tbody>' + rows + '</tbody></table>'
        : '<div class="ir-empty">暂无奖励记录。邀请好友注册并购买套餐（体验包除外）即可获得奖励。</div>') +
      '<div class="ir-note">重置卡：月付套餐有效期内使用，流量清零，每月限用 ' + (s.reset_monthly_limit != null ? s.reset_monthly_limit : 1) + ' 张，' + (s.valid_days || 30) + ' 天有效。加油包：任意有效套餐下使用，直接增加套餐流量，' + (s.valid_days || 30) + ' 天有效。</div>';

    applyTheme(el);

    el.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
      if (!btn) return;
      var msg = el.querySelector('#ir-msg');
      var label = btn.getAttribute('data-act') === 'use-reset' ? '重置卡' : '加油包';
      if (!window.confirm('确定使用这张' + label + '吗？')) return;
      btn.disabled = true;
      msg.textContent = '处理中…';
      var path = btn.getAttribute('data-act') === 'use-reset' ? '/use-reset' : '/use-topup';
      api(path, 'POST', { id: parseInt(btn.getAttribute('data-id'), 10) }).then(function (ret) {
        msg.textContent = (ret && ret.message) || '使用成功';
        load(true);
      }).catch(function (err) {
        msg.textContent = err.message || '使用失败';
        btn.disabled = false;
      });
    });

    if (mount.before) mount.parent.insertBefore(el, mount.before);
    else mount.parent.appendChild(el);
    return true;
  }

  var loading = false;
  function load(force) {
    if (loading) return;
    if (!getToken()) return;
    loading = true;
    api('', 'GET').then(function (data) {
      loading = false;
      render(data);
    }).catch(function () {
      loading = false;
      if (force) {
        var m = document.querySelector('#ir-msg');
        if (m) m.textContent = '加载失败，请稍后刷新页面重试';
      }
    });
  }

  function onInvitePage() {
    return window.location.hash.indexOf('#/invite') === 0;
  }

  // Vue 重渲染可能把注入的节点清掉：每 2 秒自检一次，掉了就用缓存数据重挂，
  // 没缓存数据时才重新拉接口。
  function ensureInjected() {
    if (!onInvitePage()) {
      var old = document.getElementById(SECTION_ID);
      if (old) old.remove();
      return;
    }
    if (document.getElementById(SECTION_ID)) return;
    if (lastData) render(lastData);
    else load(false);
  }

  function maybeInject() {
    if (!onInvitePage()) {
      var old = document.getElementById(SECTION_ID);
      if (old) old.remove();
      return;
    }
    if (document.getElementById(SECTION_ID)) return;
    // SPA 渲染是异步的，等标题出现再挂（最多等约 8 秒）
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var mount = findMount();
      if (mount || tries >= 16) {
        clearInterval(timer);
        if (mount) load(false);
      }
    }, 500);
  }

  try {
    window.addEventListener('hashchange', maybeInject);
    setInterval(ensureInjected, 2000);
    // 跟随深色/浅色切换：html 的 dark 类变化时重设卡片配色
    if (window.MutationObserver && document.documentElement) {
      new MutationObserver(function () {
        applyTheme(document.getElementById(SECTION_ID));
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', maybeInject);
    } else {
      maybeInject();
    }
  } catch (e) { /* 静默失败，不影响原页面 */ }
})();
