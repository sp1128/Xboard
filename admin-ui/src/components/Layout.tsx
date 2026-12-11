import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ExternalLink, LogOut, Menu as MenuIcon, Moon, Sun, X, ArrowLeftRight } from 'lucide-react';
import { buildNav, legacyUrl } from '../nav';
import { getSettings } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';
import { classNames } from '../lib/format';

export function Layout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { profile, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const settings = getSettings();
  const nav = buildNav();

  useEffect(() => setMobileOpen(false), [location.pathname]);

  return (
    <div className="shell">
      <aside className={classNames('sidebar', mobileOpen && 'is-open')} aria-label="主导航">
        <div className="sidebar-brand">
          {settings.logo ? <img src={settings.logo} alt="" className="brand-logo" /> : <div className="brand-mark">{settings.title.slice(0, 1)}</div>}
          <div className="brand-text">
            <div className="brand-name">{settings.title}</div>
            <div className="brand-sub">管理后台</div>
          </div>
          <button className="icon-btn sidebar-close" aria-label="关闭菜单" onClick={() => setMobileOpen(false)}>
            <X size={18} />
          </button>
        </div>
        <nav className="sidebar-nav">
          {nav.map((g) => (
            <div key={g.label} className="nav-group">
              <div className="nav-group-label">{g.label}</div>
              {g.items.map((it) =>
                it.to ? (
                  <NavLink key={it.label} to={it.to} end={it.to === '/'} onClick={() => setMobileOpen(false)} className={({ isActive }) => classNames('nav-item', isActive && 'is-active')}>
                    {it.icon}
                    <span>{it.label}</span>
                  </NavLink>
                ) : (
                  <a key={it.label} href={it.href ?? legacyUrl(it.legacy!)} className="nav-item" title={it.legacy ? '该页面尚未迁移，将打开旧版后台' : undefined}>
                    {it.icon}
                    <span>{it.label}</span>
                    {it.legacy && <span className="nav-tag">旧版</span>}
                  </a>
                ),
              )}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <a className="nav-item" href={legacyUrl('/')}>
            <ArrowLeftRight size={18} />
            <span>切换到旧版后台</span>
          </a>
        </div>
      </aside>
      {mobileOpen && <div className="sidebar-mask" onClick={() => setMobileOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button className="icon-btn topbar-menu" aria-label="打开菜单" onClick={() => setMobileOpen(true)}>
            <MenuIcon size={20} />
          </button>
          <div className="topbar-spacer" />
          <a className="topbar-link" href="/" target="_blank" rel="noreferrer">
            <ExternalLink size={15} />
            <span className="hide-mobile">用户前台</span>
          </a>
          <button className="icon-btn" onClick={toggle} aria-label={theme === 'dark' ? '切换到浅色' : '切换到深色'} title={theme === 'dark' ? '切换到浅色' : '切换到深色'}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <div className="topbar-user">
            <div className="avatar" aria-hidden="true">{(profile?.email || '?').slice(0, 1).toUpperCase()}</div>
            <span className="hide-mobile topbar-email">{profile?.email ?? ''}</span>
          </div>
          <button className="icon-btn" onClick={logout} aria-label="退出登录" title="退出登录">
            <LogOut size={18} />
          </button>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
