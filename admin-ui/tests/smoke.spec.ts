import { expect, test, type Page, type Route } from '@playwright/test';

// 用接口桩把页面跑起来，检查：能渲染、没有脚本错误、关键操作发出的请求参数与旧后台约定一致。

const NOW = Math.floor(Date.now() / 1000);

const users = [
  {
    id: 7, email: 'alice@example.com', uuid: 'u-7', token: 't7', invite_user_id: 2, invite_user: { id: 2, email: 'boss@example.com' },
    plan_id: 1, plan: { id: 1, name: '标准套餐' }, group_id: 1, group: { id: 1, name: '基础组' },
    transfer_enable: 100 * 1024 ** 3, u: 3 * 1024 ** 3, d: 7 * 1024 ** 3, speed_limit: null, device_limit: 3, online_count: 1,
    banned: 0, is_admin: 0, is_staff: 0, expired_at: NOW + 30 * 86400, balance: 12.5, commission_balance: 3, commission_type: 0,
    commission_rate: null, discount: null, remarks: '老客户', t: NOW - 60, last_login_at: NOW - 3600, next_reset_at: null, last_reset_at: null,
    subscribe_url: 'https://example.com/s/t7', created_at: NOW - 86400 * 40, updated_at: NOW,
  },
  {
    id: 8, email: 'bob@example.com', uuid: 'u-8', token: 't8', invite_user_id: null, invite_user: null,
    plan_id: null, plan: null, group_id: null, group: null, transfer_enable: 0, u: 0, d: 0, speed_limit: null, device_limit: null, online_count: 0,
    banned: 1, is_admin: 0, is_staff: 0, expired_at: null, balance: 0, commission_balance: 0, commission_type: 0,
    commission_rate: null, discount: null, remarks: null, t: null, last_login_at: null, next_reset_at: null, last_reset_at: null,
    subscribe_url: 'https://example.com/s/t8', created_at: NOW - 86400, updated_at: NOW,
  },
];

const orders = [
  { id: 1, user_id: 7, plan_id: 1, plan: { id: 1, name: '标准套餐' }, trade_no: 'aaaaaaaaaaaaaaaa1111', period: 'month_price', type: 1, status: 0, total_amount: 2500, commission_balance: 0, commission_status: 0, invite_user_id: null, created_at: NOW - 600, updated_at: NOW },
  { id: 2, user_id: 7, plan_id: 1, plan: { id: 1, name: '标准套餐' }, trade_no: 'bbbbbbbbbbbbbbbb2222', period: 'year_price', type: 2, status: 3, total_amount: 20000, commission_balance: 2000, commission_status: 0, invite_user_id: 2, created_at: NOW - 7200, updated_at: NOW },
];

const plans = [
  { id: 1, name: '标准套餐', group_id: 1, group: { id: 1, name: '基础组' }, prices: { monthly: 25, yearly: 200 }, transfer_enable: 100, speed_limit: null, device_limit: 3,
    capacity_limit: null, reset_traffic_method: null, tags: ['热门'], content: '', show: true, sell: true, renew: true, sort: 1, users_count: 5, active_users_count: 4 },
];

const nodes = [
  { id: 11, type: 'vless', name: '香港 01', code: null, host: 'hk1.example.com', port: 443, server_port: 443, group_ids: ['1'], groups: [{ id: 1, name: '基础组' }],
    route_ids: [], parent_id: null, machine_id: 3, tags: ['IPLC'], rate: '1', show: 1, enabled: true, sort: 1, u: 1024 ** 3, d: 2 * 1024 ** 3, transfer_enable: null,
    online: 6, is_online: 1, available_status: 2, last_check_at: NOW - 30, last_push_at: NOW - 30,
    rate_time_enable: false, rate_time_ranges: [], custom_outbounds: [], custom_routes: [], cert_config: null,
    protocol_settings: { tls: 1, network: 'ws', network_settings: { path: '/ws' }, flow: '', fixed_uuid: 'fixed-uuid-1', tls_settings: { server_name: 'hk1.example.com', allow_insecure: false, ech: { enabled: false } } } },
  { id: 12, type: 'trojan', name: '日本 02', code: 'jp2', host: 'jp2.example.com', port: 8443, server_port: 8443, group_ids: ['1'], groups: [{ id: 1, name: '基础组' }],
    route_ids: [], parent_id: 11, machine_id: null, tags: [], rate: '1.5', show: 0, enabled: true, sort: 2, u: 0, d: 0, transfer_enable: 0,
    online: 0, is_online: 0, available_status: 0, last_check_at: null, last_push_at: null },
];

const machines = [
  { id: 3, name: '香港机房 A', notes: 'CN2', is_active: true, last_seen_at: NOW - 20, servers_count: 1, created_at: NOW - 86400,
    load_status: { cpu: 37.5, mem: { total: 8 * 1024 ** 3, used: 6 * 1024 ** 3 }, disk: { total: 100 * 1024 ** 3, used: 20 * 1024 ** 3 }, updated_at: NOW - 20 } },
];

const routes = [{ id: 5, remarks: '屏蔽广告', match: ['geosite:category-ads-all'], action: 'block', action_value: null }];

const tickets = [
  { id: 31, user_id: 7, subject: '节点连不上', level: 2, status: 0, reply_status: 0, user: users[0], created_at: NOW - 7200, updated_at: NOW - 600 },
  { id: 32, user_id: 8, subject: '发票开具', level: 0, status: 1, reply_status: 1, user: users[1], created_at: NOW - 86400, updated_at: NOW - 80000 },
];
const notices = [
  { id: 41, title: '春节活动', content: '**全场八折**', img_url: null, tags: ['活动'], show: true, sort: 1, created_at: NOW - 86400, updated_at: NOW },
  { id: 42, title: '维护通知', content: '今晚维护', img_url: null, tags: [], show: false, sort: 2, created_at: NOW - 3600, updated_at: NOW },
];
const knowledge = [
  { id: 51, title: 'Windows 教程', category: '使用教程', show: true, updated_at: NOW - 3600 },
  { id: 52, title: '常见问题', category: '帮助', show: false, updated_at: NOW - 7200 },
];
const coupons = [
  { id: 61, code: 'NEWYEAR', name: '新年券', type: 2, value: 20, show: true, limit_use: 100, limit_use_with_user: 1, limit_plan_ids: ['1'], limit_period: ['monthly'], started_at: NOW - 86400, ended_at: NOW + 86400 * 6, created_at: NOW - 86400 },
];
const giftTemplates = [
  { id: 71, name: '新人礼包', description: null, type: 1, status: true, conditions: [], rewards: { balance: 1000, transfer_enable: 10 * 1024 ** 3, random_rewards: [] }, limits: [], special_config: [], icon: null, background_image: null, theme_color: '#1890ff', sort: 0, created_at: NOW, updated_at: NOW },
];

interface Captured { path: string; body: any }

async function mockApi(page: Page): Promise<Captured[] & { gets: Array<{ path: string; query: Record<string, string> }> }> {
  const captured = [] as unknown as Captured[] & { gets: Array<{ path: string; query: Record<string, string> }> };
  captured.gets = [];
  await page.route('**/api/v2/**', async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace('/api/v2', '').replace(/^\/admin/, '');
    const body = req.postData() ? JSON.parse(req.postData()!) : null;
    if (req.method() === 'POST') captured.push({ path, body });
    else captured.gets.push({ path, query: Object.fromEntries(url.searchParams) });
    const json = (data: unknown) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
    switch (path) {
      case '/passport/auth/login':
        return json({ data: { auth_data: 'Bearer test-token', is_admin: true } });
      case '/user/info':
        return json({ data: { email: 'admin@example.com' } });
      case '/stat/getStats':
        return json({ data: {
          todayIncome: 12300, dayIncomeGrowth: 12.5, currentMonthIncome: 456700, lastMonthIncome: 400000, monthIncomeGrowth: 14, lastMonthIncomeGrowth: 0,
          currentMonthCommissionPayout: 1000, lastMonthCommissionPayout: 800, commissionGrowth: 25, commissionPendingTotal: 2,
          currentMonthNewUsers: 12, totalUsers: 340, activeUsers: 210, userGrowth: -5, onlineUsers: 33, onlineDevices: 51,
          ticketPendingTotal: 1, onlineNodes: 4,
          todayTraffic: { upload: 1, download: 2, total: 3 * 1024 ** 3 }, monthTraffic: { upload: 1, download: 2, total: 80 * 1024 ** 3 }, totalTraffic: { upload: 1, download: 2, total: 900 * 1024 ** 3 },
        } });
      case '/stat/getOrder':
        return json({ data: { list: [
          { date: '2026-12-01', paid_total: 10000, paid_count: 3, commission_total: 500, commission_count: 1 },
          { date: '2026-12-02', paid_total: 25000, paid_count: 6, commission_total: 0, commission_count: 0 },
        ], summary: { paid_total: 35000, paid_count: 9, avg_paid_amount: 3888.89, commission_total: 500, commission_rate: 1.43 } } });
      case '/stat/getTrafficRank':
        return json({ data: [{ id: '1', name: '香港 01', value: 5 * 1024 ** 3, change: 10 }] });
      case '/system/getQueueStats':
        return json({ data: { status: true, jobsPerMinute: 3, recentJobs: 10, failedJobs: 0, processes: 2, periods: { recentJobs: 60, failedJobs: 10080 } } });
      case '/plan/fetch':
        return json({ data: plans });
      case '/server/group/fetch':
        return json({ data: [{ id: 1, name: '基础组', users_count: 5, server_count: 2 }] });
      case '/server/manage/getNodes':
        return json({ data: nodes });
      case '/server/machine/fetch':
        return json({ data: machines });
      case '/server/machine/save':
        return json({ data: body.id ? true : { id: 4, token: 'tok-new', install_command: 'curl -fsSL x | sudo bash -s -- --token tok-new' } });
      case '/server/machine/nodes':
        return json({ data: [] });
      case '/server/machine/history':
        return json({ data: [] });
      case '/server/route/fetch':
        return json({ data: routes });
      case '/user/fetch': {
        const idFilter = body?.filter?.find((f: any) => f.id === 'id');
        let list = users;
        if (idFilter && typeof idFilter.value === 'string') list = users.filter((u) => `eq:${u.id}` === idFilter.value);
        if (idFilter && Array.isArray(idFilter.value)) list = users.filter((u) => idFilter.value.includes(u.id));
        return json({ data: list, total: list.length });
      }
      case '/order/fetch':
        return json({ data: orders, total: orders.length });
      case '/order/detail':
        return json({ data: { ...orders.find((o) => o.id === body.id), user: { id: 7, email: 'alice@example.com' } } });
      case '/order/assign':
        return json({ data: 'newtradeno' });
      case '/ticket/fetch':
        if (url.searchParams.get('id')) {
          const t = tickets.find((x) => String(x.id) === url.searchParams.get('id'))!;
          return json({ data: { ...t, messages: [
            { id: 1, ticket_id: t.id, user_id: t.user_id, message: '香港节点一直超时', is_from_admin: false, is_from_user: true, created_at: NOW - 7200 },
            { id: 2, ticket_id: t.id, user_id: 1, message: '请问用的是哪个客户端？', is_from_admin: true, is_from_user: false, created_at: NOW - 3600 },
          ] } });
        }
        return json({ data: tickets, total: tickets.length });
      case '/notice/fetch':
        return json({ data: notices });
      case '/knowledge/fetch':
        if (url.searchParams.get('id')) return json({ data: { ...knowledge[0], language: 'zh-CN', body: '# 第一步\n下载客户端' } });
        return json({ data: knowledge });
      case '/coupon/fetch':
        return json({ data: coupons, total: coupons.length });
      case '/coupon/update':
        return route.fulfill({ status: 200, contentType: 'text/html', body: '' });
      case '/gift-card/templates':
        return json({ data: giftTemplates, total: 1, current_page: 1, last_page: 1, per_page: 1000 });
      case '/gift-card/codes':
        return json({ data: [{ id: 81, template_id: 71, template: giftTemplates[0], code: 'GCABC123', batch_id: 'batch-1', status: 0, user_id: null, user: null, used_at: null, expires_at: null, usage_count: 0, max_usage: 1, created_at: NOW }], total: 1, current_page: 1, last_page: 1, per_page: 20 });
      case '/gift-card/generate-codes':
        return json({ data: { batch_id: 'batch-2', count: body.count, message: '生成成功' } });
      case '/traffic-reset/logs':
        return json({ data: [{ id: 91, user_id: 7, user_email: 'alice@example.com', reset_type: 'manual', reset_type_name: '手动重置', reset_time: new Date().toISOString(), old_traffic: { upload: 1024 ** 3, download: 4 * 1024 ** 3, total: 5 * 1024 ** 3, formatted: '5 GB' }, new_traffic: { upload: 0, download: 0, total: 0, formatted: '0 B' }, trigger_source: 'manual', trigger_source_name: '手动触发', metadata: { reason: '用户反馈' } }], pagination: { current_page: 1, last_page: 1, per_page: 20, total: 1 } });
      case '/traffic-reset/stats':
        return json({ data: { total_resets: 3, auto_resets: 1, manual_resets: 1, cron_resets: 1 } });
      case '/invite-reward/fetch':
        return json({ data: [{ id: 101, user_id: 7, user_email: 'alice@example.com', invitee_email: 'bob@example.com', order_id: 2, type: 'reset', type_name: '重置卡', amount: 0, amount_gb: 0, status: 0, status_name: '未使用', created_at: NOW - 86400, expires_at: NOW + 86400 * 29, used_at: null }], pagination: { current_page: 1, last_page: 1, per_page: 20, total: 1 } });
      case '/invite-reward/stats':
        return json({ data: { total: 1, unused_reset: 1, unused_topup: 0, used: 0, expired: 0 } });
      case '/invite-reward/config':
        return json({ data: { max_hold: 3, valid_days: 30, monthly_reset_limit: 2, topup_rate_percent: 20, topup_cap_gb: 100, min_paid_amount_yuan: 10, trial_plan_id: 0, fixed_credential_excluded_plan_ids: [] }, message: '保存成功' });
      case '/invite-reward/grant':
        return json({ message: '发放成功', data: { id: 102 } });
      default:
        return json({ data: true });
    }
  });
  return captured;
}

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

async function login(page: Page) {
  await page.goto('/assets/admin-next/');
  await page.getByLabel('邮箱').fill('admin@example.com');
  await page.getByLabel('密码', { exact: true }).fill('secret123');
  await page.getByRole('button', { name: '登录' }).click();
  await expect(page.getByRole('heading', { name: '仪表盘' })).toBeVisible();
}

test('登录后仪表盘正常显示 @mobile', async ({ page }) => {
  const errors = collectErrors(page);
  const captured = await mockApi(page);
  await login(page);
  expect(captured[0]).toEqual({ path: '/passport/auth/login', body: { email: 'admin@example.com', password: 'secret123' } });
  await expect(page.getByText('¥4567.00')).toBeVisible();
  await expect(page.getByText('香港 01').first()).toBeVisible();
  // 登录态与旧后台共用同一个 localStorage 键
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('XBOARD_ACCESS_TOKEN') || '{}'));
  expect(stored.value).toBe('Bearer test-token');
  expect(errors).toEqual([]);
});

test('用户列表、编辑只提交改动字段并保留邀请人', async ({ page }) => {
  const errors = collectErrors(page);
  const captured = await mockApi(page);
  await login(page);
  await page.goto('/assets/admin-next/#/users');
  await expect(page.getByText('alice@example.com', { exact: true })).toBeVisible();
  await expect(page.getByText('bob@example.com')).toBeVisible();

  await page.getByText('alice@example.com', { exact: true }).click();
  await page.getByRole('tab', { name: '编辑资料' }).click();
  await page.locator('.drawer label:has-text("设备限制") input').fill('5');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByText('保存成功')).toBeVisible();

  const update = captured.find((c) => c.path === '/user/update');
  expect(update?.body).toEqual({ id: 7, invite_user_email: 'boss@example.com', device_limit: 5 });
  expect(errors).toEqual([]);
});

test('用户筛选参数与旧后台格式一致', async ({ page }) => {
  const captured = await mockApi(page);
  await login(page);
  await page.goto('/assets/admin-next/#/users?status=banned&plan=1&expire=expired');
  await expect(page.getByText('alice@example.com', { exact: true })).toBeVisible();
  const fetches = captured.filter((c) => c.path === '/user/fetch' && c.body.pageSize !== 1);
  const last = fetches[fetches.length - 1].body;
  expect(last.filter).toEqual(expect.arrayContaining([
    { id: 'banned', value: 'eq:1' },
    { id: 'plan_id', value: 'eq:1' },
    expect.objectContaining({ id: 'expired_at', value: expect.stringMatching(/^lt:\d+$/) }),
  ]));
});

test('订单：分配订单金额按分提交、周期用旧版键；标记已支付', async ({ page }) => {
  const errors = collectErrors(page);
  const captured = await mockApi(page);
  await login(page);
  await page.goto('/assets/admin-next/#/orders');
  await expect(page.getByText('alice@example.com', { exact: true }).first()).toBeVisible();

  await page.getByRole('button', { name: '分配订单' }).click();
  await page.locator('.modal label:has-text("用户邮箱") input').fill('alice@example.com');
  await page.locator('.modal label:has-text("套餐") select').selectOption('1');
  await page.locator('.modal label:has-text("周期") select').selectOption('year_price');
  await expect(page.locator('.modal label:has-text("支付金额") input')).toHaveValue('200');
  await page.getByRole('button', { name: '创建订单' }).click();
  expect(captured.find((c) => c.path === '/order/assign')?.body).toEqual({ email: 'alice@example.com', plan_id: 1, period: 'year_price', total_amount: 20000 });

  await page.getByRole('button', { name: '处理订单' }).first().click();
  await page.getByRole('menuitem', { name: '标记为已支付' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '标记已支付' }).click();
  await expect.poll(() => captured.find((c) => c.path === '/order/paid')?.body).toEqual({ trade_no: 'aaaaaaaaaaaaaaaa1111' });

  await page.getByRole('button', { name: '处理佣金' }).click();
  await page.getByRole('menuitem', { name: '确认发放' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '确认发放' }).click();
  await expect.poll(() => captured.find((c) => c.path === '/order/update')?.body).toEqual({ trade_no: 'bbbbbbbbbbbbbbbb2222', commission_status: 1 });
  expect(errors).toEqual([]);
});

test('手机上能打开菜单和用户详情 @mobile', async ({ page, isMobile }) => {
  test.skip(!isMobile, '仅手机');
  await mockApi(page);
  await login(page);
  await page.goto('/assets/admin-next/#/users');
  await page.getByRole('button', { name: '打开菜单' }).click();
  await expect(page.getByRole('link', { name: '订单管理' })).toBeVisible();
  await page.getByRole('link', { name: '用户管理' }).click();
  await page.getByText('alice@example.com', { exact: true }).click();
  await expect(page.getByRole('tab', { name: '编辑资料' })).toBeVisible();
});

test('界面风格可切换并记住；快速跳转能按邮箱搜用户', async ({ page }) => {
  const errors = collectErrors(page);
  await mockApi(page);
  await login(page);
  // 默认是「活泼柔和」
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'soft');
  await page.getByRole('button', { name: '切换界面风格' }).click();
  await page.getByRole('menuitem', { name: /暗色科技/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.keyboard.press('Control+k');
  await page.getByRole('dialog', { name: '快速跳转' }).getByLabel('搜索').fill('alice');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/users\?q=alice/);
  await expect(page.getByText('alice@example.com', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('套餐：编辑提交与旧后台一致的字段；开关只改单个字段', async ({ page }) => {
  const errors = collectErrors(page);
  const captured = await mockApi(page);
  await login(page);
  await page.goto('/assets/admin-next/#/plans');
  await expect(page.getByText('标准套餐', { exact: true })).toBeVisible();

  await page.locator('label.switch').filter({ has: page.getByRole('switch', { name: '标准套餐 新购' }) }).click();
  await expect.poll(() => captured.find((c) => c.path === '/plan/update')?.body).toEqual({ id: 1, sell: false });

  await page.getByText('标准套餐', { exact: true }).click();
  await page.locator('.drawer label:has-text("月付") input').fill('30');
  await page.getByRole('button', { name: '按月付价自动计算' }).click();
  await expect(page.locator('.drawer label:has-text("季付") input')).toHaveValue('85.5');
  await page.getByRole('button', { name: '保存' }).click();
  await expect.poll(() => captured.find((c) => c.path === '/plan/save')?.body).toEqual({
    id: 1, name: '标准套餐', group_id: 1, tags: ['热门'], content: '', transfer_enable: 100,
    prices: { monthly: 30, quarterly: 85.5, half_yearly: 162, yearly: 306, two_yearly: 576, three_yearly: 810, onetime: null, reset_traffic: null },
    speed_limit: null, capacity_limit: null, device_limit: 3, reset_traffic_method: null, force_update: false,
  });
  expect(errors).toEqual([]);
});

test('节点：开关、批量操作和排序的请求格式', async ({ page }) => {
  const errors = collectErrors(page);
  const captured = await mockApi(page);
  await login(page);
  await page.goto('/assets/admin-next/#/nodes');
  await expect(page.getByText('hk1.example.com:443')).toBeVisible();
  await expect(page.getByText('ID 11 → 12 · jp2')).toBeVisible();

  await page.locator('label.switch').filter({ has: page.getByRole('switch', { name: '日本 02 显示' }) }).click();
  await expect.poll(() => captured.find((c) => c.path === '/server/manage/update')?.body).toEqual({ id: 12, show: 1 });

  await page.locator('thead input[type=checkbox]').check();
  await page.locator('.bulk-bar').getByRole('button', { name: '停用' }).click();
  await expect.poll(() => captured.find((c) => c.path === '/server/manage/batchUpdate')?.body).toEqual({ ids: [11, 12], enabled: false });

  await page.getByRole('button', { name: '调整顺序' }).click();
  await page.getByRole('button', { name: '下移' }).first().click();
  await page.getByRole('button', { name: '保存排序' }).click();
  await expect.poll(() => captured.find((c) => c.path === '/server/manage/sort')?.body).toEqual([{ id: 12, order: 1 }, { id: 11, order: 2 }]);
  expect(errors).toEqual([]);
});

test('服务器、路由、权限组：保存请求格式', async ({ page }) => {
  const errors = collectErrors(page);
  const captured = await mockApi(page);
  await login(page);

  await page.goto('/assets/admin-next/#/machines');
  await expect(page.getByText('香港机房 A')).toBeVisible();
  await page.getByRole('button', { name: '添加服务器' }).click();
  await page.locator('.modal label:has-text("名称") input').fill('东京 01');
  await page.locator('.modal').getByRole('button', { name: '添加' }).click();
  await expect(page.getByText('curl -fsSL x | sudo bash -s -- --token tok-new')).toBeVisible();
  expect(captured.find((c) => c.path === '/server/machine/save')?.body).toEqual({ name: '东京 01', notes: null, is_active: true });
  await page.getByRole('button', { name: '完成' }).click();

  await page.goto('/assets/admin-next/#/routes');
  await expect(page.getByText('屏蔽广告')).toBeVisible();
  await page.getByRole('button', { name: '添加路由' }).click();
  await page.locator('.modal label:has-text("备注") input').fill('走代理');
  await page.locator('.modal label:has-text("匹配规则") textarea').fill('google.com\n\n  youtube.com ');
  await page.locator('.modal').getByRole('radio', { name: '转发', exact: true }).click();
  await page.locator('.modal label:has-text("转发标签") input').fill('proxy-hk');
  await page.locator('.modal').getByRole('button', { name: '添加' }).click();
  await expect.poll(() => captured.find((c) => c.path === '/server/route/save')?.body).toEqual({
    remarks: '走代理', match: ['google.com', 'youtube.com'], action: 'proxy', action_value: 'proxy-hk',
  });

  await page.goto('/assets/admin-next/#/server-groups');
  await page.getByText('基础组').first().click();
  await page.locator('.modal label:has-text("组名") input').fill('基础组 A');
  await page.locator('.modal').getByRole('button', { name: '保存' }).click();
  await expect.poll(() => captured.find((c) => c.path === '/server/group/save')?.body).toEqual({ id: 1, name: '基础组 A' });
  expect(errors).toEqual([]);
});

test('节点表单：新建 Reality 节点、编辑时保留原有协议配置', async ({ page }) => {
  const errors = collectErrors(page);
  const captured = await mockApi(page);
  await login(page);
  await page.goto('/assets/admin-next/#/nodes');
  await expect(page.getByText('hk1.example.com:443')).toBeVisible();

  // 编辑：只改名称，其余字段和 protocol_settings 原样带回
  await page.getByText('香港 01', { exact: true }).click();
  await page.locator('.drawer label:has-text("节点名称") input').fill('香港 01 改');
  await page.getByRole('button', { name: '保存' }).click();
  await expect.poll(() => captured.find((c) => c.path === '/server/manage/save')?.body).toMatchObject({
    id: 11, type: 'vless', name: '香港 01 改', host: 'hk1.example.com', port: '443', server_port: '443', rate: '1',
    group_ids: ['1'], tags: ['IPLC'], parent_id: null, machine_id: 3, show: true, enabled: true, transfer_enable: 0,
    protocol_settings: { tls: 1, network: 'ws', network_settings: { path: '/ws' }, fixed_uuid: 'fixed-uuid-1', tls_settings: { server_name: 'hk1.example.com' } },
  });

  // 新建：VLESS + Reality，传输配置写错 JSON 时不能提交
  captured.length = 0;
  await page.getByRole('button', { name: '添加节点' }).click();
  await page.locator('.drawer label:has-text("节点名称") input').fill('新加坡 R');
  await page.locator('.drawer label:has-text("节点地址") input').fill('sg.example.com');
  await page.locator('.drawer label:has-text("连接端口") input').fill('443');
  await page.locator('.drawer label:has-text("服务端口") input').fill('8443');
  await page.locator('.drawer .check-item', { hasText: '基础组' }).click();
  await page.getByRole('tab', { name: 'VLESS 配置' }).click();
  await page.locator('.drawer label:has-text("安全性") select').selectOption('2');
  await page.locator('.drawer label:has-text("伪装站点（dest）") input').fill('www.microsoft.com');
  await page.locator('.drawer label:has-text("私钥") input').fill('priv');
  await page.locator('.drawer label:has-text("公钥") input').fill('pub');
  await page.locator('.drawer label:has-text("流控") select').selectOption('xtls-rprx-vision');
  await page.getByRole('textbox', { name: '传输配置（network_settings）' }).fill('{bad');
  await page.getByRole('button', { name: '添加', exact: true }).click();
  await expect(page.locator('.overlay-foot .form-error')).toContainText('JSON');
  expect(captured.find((c) => c.path === '/server/manage/save')).toBeUndefined();
  await page.getByRole('textbox', { name: '传输配置（network_settings）' }).fill('');
  await page.getByRole('button', { name: '添加', exact: true }).click();
  await expect.poll(() => captured.find((c) => c.path === '/server/manage/save')?.body).toMatchObject({
    type: 'vless', name: '新加坡 R', host: 'sg.example.com', port: '443', server_port: '8443', group_ids: ['1'], parent_id: null, machine_id: null,
    show: false, enabled: true, rate: '1', transfer_enable: 0,
    protocol_settings: { tls: 2, flow: 'xtls-rprx-vision', network: 'tcp', network_settings: {}, reality_settings: { server_name: 'www.microsoft.com', server_port: 443, private_key: 'priv', public_key: 'pub' } },
  });
  expect(captured.find((c) => c.path === '/server/manage/save')?.body).not.toHaveProperty('id');
  expect(errors).toEqual([]);
});

test('工单：默认看待回复、回车发送回复、关闭工单 @mobile', async ({ page }) => {
  const errors = collectErrors(page);
  const captured = await mockApi(page);
  await login(page);
  await page.goto('/assets/admin-next/#/tickets');
  await expect(page.getByText('节点连不上', { exact: true })).toBeVisible();
  expect(captured.find((c) => c.path === '/ticket/fetch' && c.body.pageSize === 20)?.body).toEqual({ pageSize: 20, current: 1, filter: [{ id: 'status', value: [0] }, { id: 'reply_status', value: [0] }], sort: [] });
  await page.getByRole('button', { name: /节点连不上/ }).click();
  await expect(page.getByText('请问用的是哪个客户端？')).toBeVisible();
  const box = page.getByRole('textbox', { name: '回复内容' });
  await box.fill('请换成 443 端口再试');
  await box.press('Enter');
  await expect.poll(() => captured.find((c) => c.path === '/ticket/reply')?.body).toEqual({ id: 31, message: '请换成 443 端口再试' });
  await page.getByRole('button', { name: '关闭工单' }).click();
  await page.locator('.modal').getByRole('button', { name: '关闭工单' }).click();
  await expect.poll(() => captured.find((c) => c.path === '/ticket/close')?.body).toEqual({ id: 31 });
  expect(errors).toEqual([]);
});

test('公告与知识库：保存、显示开关和排序的请求格式', async ({ page }) => {
  const errors = collectErrors(page);
  const captured = await mockApi(page);
  await login(page);
  await page.goto('/assets/admin-next/#/notices');
  await expect(page.getByText('春节活动', { exact: true })).toBeVisible();
  await page.locator('label.switch').filter({ has: page.getByRole('switch', { name: '维护通知 显示' }) }).click();
  await expect.poll(() => captured.find((c) => c.path === '/notice/show')?.body).toEqual({ id: 42 });
  await page.getByRole('button', { name: '添加公告' }).click();
  await page.locator('.drawer label:has-text("标题") input').fill('新节点上线');
  await page.getByRole('textbox', { name: '公告内容' }).fill('新加坡节点已上线');
  await page.locator('.drawer .tag-input input').fill('上新');
  await page.locator('.drawer .tag-input input').press('Enter');
  await page.getByRole('button', { name: '发布' }).click();
  await expect.poll(() => captured.find((c) => c.path === '/notice/save')?.body).toEqual({ title: '新节点上线', content: '新加坡节点已上线', img_url: null, tags: ['上新'], show: true });
  await page.getByRole('button', { name: '调整顺序' }).click();
  await page.getByRole('button', { name: '下移' }).first().click();
  await page.getByRole('button', { name: '保存排序' }).click();
  await expect.poll(() => captured.find((c) => c.path === '/notice/sort')?.body).toEqual({ ids: [42, 41] });

  await page.goto('/assets/admin-next/#/knowledge');
  await page.getByText('Windows 教程', { exact: true }).click();
  await expect(page.getByRole('textbox', { name: '内容' })).toHaveValue('# 第一步\n下载客户端');
  expect(captured.gets.find((g) => g.path === '/knowledge/fetch' && g.query.id)?.query).toEqual({ id: '51' });
  await page.locator('.drawer label:has-text("标题") input').fill('Windows 使用教程');
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await expect.poll(() => captured.find((c) => c.path === '/knowledge/save')?.body).toEqual({ id: 51, title: 'Windows 使用教程', category: '使用教程', language: 'zh-CN', body: '# 第一步\n下载客户端', show: true });
  expect(errors).toEqual([]);
});

test('优惠券：金额按分提交、启用开关走 coupon/update', async ({ page }) => {
  const errors = collectErrors(page);
  const captured = await mockApi(page);
  await login(page);
  await page.goto('/assets/admin-next/#/coupons');
  await expect(page.getByText('新年券', { exact: true })).toBeVisible();
  await page.locator('label.switch').filter({ has: page.getByRole('switch', { name: '新年券 启用' }) }).click();
  await expect.poll(() => captured.find((c) => c.path === '/coupon/update')?.body).toEqual({ id: 61, show: false });
  await expect(page.getByText('已停用')).toBeVisible();
  await page.getByRole('button', { name: '添加优惠券' }).click();
  await page.locator('.drawer label:has-text("优惠券名称") input').fill('立减 5 元');
  await page.locator('.drawer label:has-text("优惠金额") input').fill('5.5');
  await page.locator('.drawer label:has-text("最大使用次数") input').fill('50');
  await page.locator('.drawer .check-item', { hasText: '标准套餐' }).click();
  await page.locator('.drawer .check-item').filter({ hasText: /^年付$/ }).click();
  await page.getByRole('button', { name: '创建', exact: true }).click();
  await expect.poll(() => captured.find((c) => c.path === '/coupon/generate')?.body).toMatchObject({
    name: '立减 5 元', type: 1, value: 550, limit_use: 50, limit_use_with_user: null, limit_plan_ids: [1], limit_period: ['yearly'], code: null,
  });
  expect(errors).toEqual([]);
});

test('礼品卡：模板奖励按分和字节提交、生成兑换码', async ({ page }) => {
  const errors = collectErrors(page);
  const captured = await mockApi(page);
  await login(page);
  await page.goto('/assets/admin-next/#/gift-cards');
  await page.getByText('新人礼包', { exact: true }).click();
  await expect(page.locator('.drawer label:has-text("奖励余额") input')).toHaveValue('10');
  await expect(page.locator('.drawer label:has-text("奖励流量") input')).toHaveValue('10');
  await page.locator('.drawer label:has-text("增加设备数") input').fill('1');
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await expect.poll(() => captured.find((c) => c.path === '/gift-card/update-template')?.body).toMatchObject({
    id: 71, name: '新人礼包', type: 1, status: true, rewards: { balance: 1000, transfer_enable: 10 * 1024 ** 3, device_limit: 1, random_rewards: [] },
    conditions: { new_user_only: false, paid_user_only: false, require_invite: false }, limits: {}, special_config: {},
  });
  await page.getByRole('button', { name: '生成兑换码' }).first().click();
  await page.locator('.modal label:has-text("生成数量") input').fill('5');
  await page.locator('.modal').getByRole('button', { name: '生成', exact: true }).click();
  await expect.poll(() => captured.find((c) => c.path === '/gift-card/generate-codes')?.body).toEqual({ template_id: 71, count: 5, prefix: 'GC', max_usage: 1 });
  await expect(page.getByText('GCABC123')).toBeVisible();
  expect(captured.filter((c) => c.path === '/gift-card/codes').pop()?.body).toEqual({ page: 1, per_page: 20, batch_id: 'batch-2' });
  expect(errors).toEqual([]);
});

test('邀请奖励与流量重置记录：发放、规则保存、作废、筛选参数', async ({ page }) => {
  const errors = collectErrors(page);
  const captured = await mockApi(page);
  await login(page);
  await page.goto('/assets/admin-next/#/invite-rewards');
  await expect(page.getByText('alice@example.com', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '手动发放' }).click();
  await page.locator('.modal label:has-text("用户邮箱") input').fill('bob@example.com');
  await page.locator('.modal').getByRole('radio', { name: '流量加油包' }).click();
  await page.locator('.modal label:has-text("加油包额度") input').fill('20');
  await page.getByRole('button', { name: '确认发放' }).click();
  await expect.poll(() => captured.find((c) => c.path === '/invite-reward/grant')?.body).toEqual({ user_email: 'bob@example.com', type: 'topup', amount_gb: 20 });
  await page.getByRole('button', { name: '作废', exact: true }).click();
  await page.locator('.modal').getByRole('button', { name: '作废', exact: true }).click();
  await expect.poll(() => captured.find((c) => c.path === '/invite-reward/void')?.body).toEqual({ id: 101 });
  await page.getByRole('button', { name: '奖励规则' }).click();
  await page.locator('.drawer label:has-text("奖励有效期") input').fill('45');
  await page.locator('.drawer .check-item', { hasText: '标准套餐' }).click();
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await expect.poll(() => captured.find((c) => c.path === '/invite-reward/config')?.body).toEqual({
    max_hold: 3, valid_days: 45, monthly_reset_limit: 2, topup_rate_percent: 20, topup_cap_gb: 100, min_paid_amount_yuan: 10, trial_plan_id: 0, fixed_credential_excluded_plan_ids: [1],
  });

  await page.goto('/assets/admin-next/#/traffic-reset-logs');
  await expect(page.getByText('用户反馈', { exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: '触发方式' }).selectOption('cron');
  await expect.poll(() => captured.gets.filter((g) => g.path === '/traffic-reset/logs').pop()?.query).toEqual({ trigger_source: 'cron', page: '1', per_page: '20' });
  expect(errors).toEqual([]);
});
