import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  BookOpen,
  MessageSquareQuote,
  CheckSquare,
  GitCommitHorizontal,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { Logo } from '../ui/Logo';
import { ThemeToggle } from '../ui/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { getInitials } from '../../utils/formatters';

export const NAV_ITEMS = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/meetings', label: 'Meetings', icon: FileText },
  { to: '/app/decisions', label: 'Decision Library', icon: BookOpen },
  { to: '/app/why', label: 'Why We Decided', icon: MessageSquareQuote },
  { to: '/app/actions', label: 'Action Tracker', icon: CheckSquare },
  { to: '/app/timeline', label: 'Timeline', icon: GitCommitHorizontal },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

export function SidebarContent({ collapsed = false, onToggleCollapse, onNavigate, isMobileDrawer = false }) {
  const { user, logout } = useAuth();
  const { workspaceName } = useWorkspace();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="flex h-full flex-col bg-surface">
      {/* Header */}
      <div
        className={`flex h-14 shrink-0 items-center border-b border-line ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <NavLink to="/app" onClick={onNavigate} className="min-w-0 focus-visible:outline-none">
          <Logo compact={collapsed} />
        </NavLink>
        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-ink-secondary hover:bg-surface-hover hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="hidden rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink lg:inline-flex"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && !isMobileDrawer && (
        <div className="flex justify-center border-b border-line py-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Workspace indicator */}
      {!collapsed && (
        <div className="px-4 pb-1 pt-4">
          <p className="truncate text-[11px] font-medium uppercase tracking-[0.06em] text-ink-muted">
            {workspaceName}
          </p>
        </div>
      )}

      {/* Nav Links */}
      <nav className={`flex-1 space-y-0.5 overflow-y-auto py-3 ${collapsed ? 'px-2' : 'px-3'}`} aria-label="Workspace">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `group relative flex items-center rounded-md text-[13px] font-medium transition-colors duration-150 ${
                collapsed ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3 py-2'
              } ${
                isActive
                  ? 'bg-accent-soft text-accent before:absolute before:bottom-2 before:left-0 before:top-2 before:w-0.5 before:rounded-full before:bg-accent'
                  : 'text-ink-secondary hover:bg-surface-hover hover:text-ink'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            {!collapsed && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom area */}
      <div className={`shrink-0 border-t border-line py-3 ${collapsed ? 'px-2' : 'px-3'}`}>
        <div className={`mb-2 flex ${collapsed ? 'justify-center' : 'px-1'}`}>
          <ThemeToggle
            showLabel={!collapsed}
            className={collapsed ? 'h-9 w-9' : 'w-full justify-start px-2.5 py-2'}
          />
        </div>

        <div
          className={`flex items-center rounded-lg ${
            collapsed ? 'flex-col gap-2 px-0 py-1' : 'justify-between gap-2 px-2 py-1.5'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-accent-soft text-xs font-semibold text-accent">
              {getInitials(user?.name)}
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{user?.name || 'Guest'}</p>
                <p className="truncate text-[11px] text-ink-muted">
                  {user?.isDemo ? 'Sample workspace' : user?.email}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            title="Sign out"
            className="shrink-0 rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  );
}
