/**
 * 我的奖励（邀请奖励：重置卡 / 流量加油包）——主题注入脚本。
 *
 * 背景：用户端是编译产物 umi.js，仓库里没有 Vue 源码，无法直接改页面；
 * 因此用主题 asset 的方式注入：dashboard.blade.php 加载本文件，
 * 脚本在 #/invite 页顶部插入“我的奖励”区，调后端新接口渲染与使用。
 *
 * 约束：全程防御式编写——接口失败、token 缺失、DOM 结构不符时静默退出，
 * 绝不抛异常到页面，绝不影响原有 SPA。
 */
(function () {
  'use strict';

  var API_BASE = '/api/v1/user/invite/rewards';
  var SECTION_ID = 'invite-rewards-section';
  // 注意（2026-12-01 实测踩坑）：用户端 SPA 的 storage helper 会把 key 转大写，
  // token 实际存在 localStorage['VUE_NAIVE_ACCESS_TOKEN']，不是 'Vue_Naive_access_token'。
  // 之前读错 key 导致 getToken() 恒为 null、load() 静默退出，奖励区一直不显示。
  // 两个 key 都试，localStorage 优先、sessionStorage 兜底。
  var TOKEN_KEYS = ['VUE_NAIVE_ACCESS_TOKEN', 'Vue_Naive_access_token'];
  // 挂载点：直接挂 #app 下（Vue 根节点的兄弟节点），不进 Vue 的虚拟 DOM，
  // 既不会被 Vue 重渲染清掉，也不会挤进 n-layout 的 flex 布局。等 #app 有子节点
  // （即 Vue 已挂载）后再插入，避免在 Vue 挂载前被 innerHTML 替换掉。
  var MOUNT_SELECTORS = ['#app'];

  function extractToken(raw) {
    if (!raw) return null;
    var val = raw;
    try {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.value) val = parsed.value;
    } catch (e) { /* 非 JSON，直接当 token 用 */ }
    if (!val || typeof val !== 'string') return null;
    // 登录接口返回的 token 本身不带 Bearer 前缀（拦截器会补）；已带时不再重复补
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

  function render(data) {
    var old = document.getElementById(SECTION_ID);
    if (old) old.remove();
    var mount = null;
    for (var i = 0; i < MOUNT_SELECTORS.length; i++) {
      mount = document.querySelector(MOUNT_SELECTORS[i]);
      if (mount) break;
    }
    if (!mount) return false;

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
      '#' + SECTION_ID + '{margin:0 0 16px;padding:16px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;color:#1f2937;font-size:14px;line-height:1.6}' +
      '#' + SECTION_ID + ' h3{margin:0 0 8px;font-size:16px}' +
      '#' + SECTION_ID + ' .ir-sum{color:#4b5563;margin-bottom:8px}' +
      '#' + SECTION_ID + ' .ir-note{color:#9ca3af;font-size:12px;margin-top:8px}' +
      '#' + SECTION_ID + ' table{width:100%;border-collapse:collapse;margin-top:8px;font-size:13px}' +
      '#' + SECTION_ID + ' th,#' + SECTION_ID + ' td{border-bottom:1px solid #f3f4f6;padding:6px 4px;text-align:left}' +
      '#' + SECTION_ID + ' .ir-btn{padding:4px 10px;border:1px solid #18a058;border-radius:4px;background:#18a058;color:#fff;cursor:pointer}' +
      '#' + SECTION_ID + ' .ir-msg{margin-top:8px;color:#b45309}' +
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
        : '<div style="color:#9ca3af">暂无奖励记录。邀请好友注册并购买套餐（体验包除外）即可获得奖励。</div>') +
      '<div class="ir-note">重置卡：月付套餐有效期内使用，流量清零，每月限用 1 张，30 天有效。加油包：任意有效套餐下使用，直接增加套餐流量，30 天有效。</div>';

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

    if (mount.firstChild) mount.insertBefore(el, mount.firstChild);
    else mount.appendChild(el);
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

  function maybeInject() {
    var old = document.getElementById(SECTION_ID);
    if (window.location.hash.indexOf('#/invite') !== 0) {
      if (old) old.remove();
      return;
    }
    if (old) return;
    // SPA 渲染是异步的，等内容区出现再挂（最多等约 8 秒）
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var mount = null;
      for (var i = 0; i < MOUNT_SELECTORS.length; i++) {
        mount = document.querySelector(MOUNT_SELECTORS[i]);
        if (mount && mount.children.length) break;
        mount = null;
      }
      if (mount || tries >= 16) {
        clearInterval(timer);
        if (mount) load(false);
      }
    }, 500);
  }

  try {
    window.addEventListener('hashchange', maybeInject);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', maybeInject);
    } else {
      maybeInject();
    }
  } catch (e) { /* 静默失败，不影响原页面 */ }
})();
