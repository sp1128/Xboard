import type { ReactNode } from 'react';
import {
  BookOpen, Boxes, CreditCard, FileText, Gift, LayoutDashboard, Megaphone, Network, Palette, Plug, Receipt,
  Route, Server, Settings, Shield, Tags, Ticket, Users, Waypoints, RotateCcw, Award,
} from 'lucide-react';
import { getSettings } from './lib/api';

export interface NavItem {
  label: string;
  icon: ReactNode;
  /** 新后台内的路由 */
  to?: string;
  /** 还没迁移的页面：跳到旧后台对应的哈希路由 */
  legacy?: string;
  /** 独立页面（如邀请奖励管理） */
  href?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export function legacyUrl(hash: string): string {
  return `/${getSettings().secure_path}#${hash}`;
}

export function buildNav(): NavGroup[] {
  const sp = getSettings().secure_path;
  return [
    {
      label: '概览',
      items: [{ label: '仪表盘', icon: <LayoutDashboard size={18} />, to: '/' }],
    },
    {
      label: '用户与财务',
      items: [
        { label: '用户管理', icon: <Users size={18} />, to: '/users' },
        { label: '订单管理', icon: <Receipt size={18} />, to: '/orders' },
        { label: '工单管理', icon: <Ticket size={18} />, legacy: '/user/ticket' },
        { label: '优惠券', icon: <Tags size={18} />, legacy: '/finance/coupon' },
        { label: '礼品卡', icon: <Gift size={18} />, legacy: '/finance/gift-card' },
        { label: '邀请奖励', icon: <Award size={18} />, href: `/${sp}/invite-rewards` },
        { label: '流量重置记录', icon: <RotateCcw size={18} />, legacy: '/user/traffic-reset-logs' },
      ],
    },
    {
      label: '订阅与节点',
      items: [
        { label: '套餐管理', icon: <Boxes size={18} />, legacy: '/finance/plan' },
        { label: '节点管理', icon: <Network size={18} />, legacy: '/server/manage' },
        { label: '服务器管理', icon: <Server size={18} />, legacy: '/server/machine' },
        { label: '权限组', icon: <Shield size={18} />, legacy: '/server/group' },
        { label: '路由管理', icon: <Route size={18} />, legacy: '/server/route' },
      ],
    },
    {
      label: '内容',
      items: [
        { label: '公告管理', icon: <Megaphone size={18} />, legacy: '/config/notice' },
        { label: '知识库', icon: <BookOpen size={18} />, legacy: '/config/knowledge' },
      ],
    },
    {
      label: '系统',
      items: [
        { label: '系统配置', icon: <Settings size={18} />, legacy: '/config/system' },
        { label: '支付配置', icon: <CreditCard size={18} />, legacy: '/config/payment' },
        { label: '主题配置', icon: <Palette size={18} />, legacy: '/config/theme' },
        { label: '插件管理', icon: <Plug size={18} />, legacy: '/config/plugin' },
        { label: '邮件模板', icon: <FileText size={18} />, legacy: '/config/system/email' },
        { label: '订阅模板', icon: <Waypoints size={18} />, legacy: '/config/system/subscribe-template' },
      ],
    },
  ];
}
