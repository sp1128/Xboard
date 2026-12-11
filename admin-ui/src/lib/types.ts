// 接口返回的数据结构（只列出页面用到的字段）

export interface Plan {
  id: number;
  name: string;
  group_id: number | null;
  transfer_enable?: number;
  prices?: Record<string, number | null> | null;
  show?: boolean;
  sell?: boolean;
}

export interface ServerGroup {
  id: number;
  name: string;
  users_count?: number;
  server_count?: number;
}

export interface User {
  id: number;
  email: string;
  uuid: string;
  token: string;
  invite_user_id: number | null;
  invite_user?: { id: number; email: string } | null;
  plan_id: number | null;
  plan?: { id: number; name: string } | null;
  group_id: number | null;
  group?: { id: number; name: string } | null;
  transfer_enable: number;
  u: number;
  d: number;
  total_used?: number;
  speed_limit: number | null;
  device_limit: number | null;
  online_count: number | null;
  banned: number | boolean;
  is_admin: number | boolean;
  is_staff: number | boolean;
  expired_at: number | null;
  balance: number; // 元（接口已除以 100）
  commission_balance: number; // 元
  commission_type: number;
  commission_rate: number | null;
  discount: number | null;
  remarks: string | null;
  t: number | null; // 最后在线（节点上报）
  last_login_at: number | null;
  last_login_ip?: string | null;
  last_online_at?: number | null;
  next_reset_at: number | null;
  last_reset_at: number | null;
  reset_count?: number;
  telegram_id?: number | null;
  subscribe_url: string;
  created_at: number;
  updated_at: number;
}

export interface Order {
  id: number;
  user_id: number;
  plan_id: number;
  plan?: { id: number; name: string } | null;
  trade_no: string;
  callback_no?: string | null;
  period: string; // 旧版周期键，如 month_price
  type: number;
  status: number;
  total_amount: number; // 分
  balance_amount?: number | null;
  discount_amount?: number | null;
  surplus_amount?: number | null;
  refund_amount?: number | null;
  handling_amount?: number | null;
  commission_balance: number; // 分
  actual_commission_balance?: number | null;
  commission_status: number;
  invite_user_id: number | null;
  coupon_id?: number | null;
  payment_id?: number | null;
  paid_at?: number | null;
  created_at: number;
  updated_at: number;
  // detail 接口额外返回
  user?: { id: number; email: string } | null;
  invite_user?: { id: number; email: string } | null;
  commission_log?: Array<{ id: number; get_amount: number; created_at: number }> | null;
  surplus_orders?: Order[];
}

export const ORDER_STATUS: Record<number, { label: string; tone: 'warning' | 'info' | 'neutral' | 'success' | 'accent' }> = {
  0: { label: '待支付', tone: 'warning' },
  1: { label: '开通中', tone: 'info' },
  2: { label: '已取消', tone: 'neutral' },
  3: { label: '已完成', tone: 'success' },
  4: { label: '已折抵', tone: 'accent' },
};

export const ORDER_TYPE: Record<number, string> = {
  1: '新购',
  2: '续费',
  3: '升级',
  4: '流量重置',
};

export const COMMISSION_STATUS: Record<number, { label: string; tone: 'warning' | 'info' | 'success' | 'danger' }> = {
  0: { label: '待确认', tone: 'warning' },
  1: { label: '发放中', tone: 'info' },
  2: { label: '有效', tone: 'success' },
  3: { label: '无效', tone: 'danger' },
};

/** 旧版周期键（接口返回与 order/assign 使用） -> 名称、新版键 */
export const PERIODS: Array<{ legacy: string; key: string; label: string }> = [
  { legacy: 'month_price', key: 'monthly', label: '月付' },
  { legacy: 'quarter_price', key: 'quarterly', label: '季付' },
  { legacy: 'half_year_price', key: 'half_yearly', label: '半年付' },
  { legacy: 'year_price', key: 'yearly', label: '年付' },
  { legacy: 'two_year_price', key: 'two_yearly', label: '两年付' },
  { legacy: 'three_year_price', key: 'three_yearly', label: '三年付' },
  { legacy: 'onetime_price', key: 'onetime', label: '一次性' },
  { legacy: 'reset_price', key: 'reset_traffic', label: '流量重置包' },
];

export function periodLabel(p: string): string {
  return PERIODS.find((x) => x.legacy === p || x.key === p)?.label ?? p;
}

/** 后端列表筛选条件，与旧后台一致：{id, value}，value 为 "op:值"、数组（in）或普通字符串（模糊匹配） */
export interface Filter {
  id: string;
  value: string | number | Array<string | number>;
}
