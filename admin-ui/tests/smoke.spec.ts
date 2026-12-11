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

const plans = [{ id: 1, name: '标准套餐', group_id: 1, prices: { monthly: 25, yearly: 200 } }];

interface Captured { path: string; body: any }

async function mockApi(page: Page): Promise<Captured[]> {
  const captured: Captured[] = [];
  await page.route('**/api/v2/**', async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace('/api/v2', '').replace(/^\/admin/, '');
    const body = req.postData() ? JSON.parse(req.postData()!) : null;
    if (req.method() === 'POST') captured.push({ path, body });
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
        return json({ data: [{ id: 1, name: '基础组' }] });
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
  await expect(page.getByText('alice@example.com')).toBeVisible();
  await expect(page.getByText('bob@example.com')).toBeVisible();

  await page.getByText('alice@example.com').click();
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
  await expect(page.getByText('alice@example.com')).toBeVisible();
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
  await expect(page.getByText('alice@example.com').first()).toBeVisible();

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
  await page.getByText('alice@example.com').click();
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
  await expect(page.getByText('alice@example.com')).toBeVisible();
  expect(errors).toEqual([]);
});
