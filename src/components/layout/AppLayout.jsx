import React, { useState, useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { Menu, Plus, Search, User, Settings, LogOut } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { SidebarContent, NAV_ITEMS } from './Sidebar';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Button } from '../ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { getInitials } from '../../utils/formatters';

function getPageTitle(pathname) {
  if (pathname === '/app') return 'Overview';
  if (pathname.startsWith('/app/decisions/')) return 'Decision Detail';
  const match = NAV_ITEMS.find((item) => !item.end && pathname.startsWith(item.to));
  return match?.label || 'Workspace';
}

export function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('dt_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);

  const profileRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { loading: workspaceLoading, ready: workspaceReady, error: workspaceError, refresh } = useWorkspace();
  const { toast } = useToast();

  useEffect(() => {
    try {
      localStorage.setItem('dt_sidebar_collapsed', String(sidebarCollapsed));
    } catch {
      // ignore
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = quickSearch.trim();
    if (!q) return;
    navigate(`/app/decisions?q=${encodeURIComponent(q)}`);
    setQuickSearch('');
  };

  const title = getPageTitle(location.pathname);
  const handleLogout = async () => {
    const result = await logout();
    if (!result.ok) {
      toast({ title: 'Sign out failed', description: result.error, variant: 'error' });
      return;
    }
    navigate('/');
  };

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-line transition-[width] duration-200 lg:block ${
          sidebarCollapsed ? 'w-[70px]' : 'w-[244px]'
        }`}
      >
        <SidebarContent
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((p) => !p)}
        />
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-50 bg-overlay/55 backdrop-blur-[1px] lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 z-50 w-[264px] max-w-[85vw] border-r border-line bg-surface shadow-popover lg:hidden"
            >
              <SidebarContent isMobileDrawer onNavigate={() => setMobileOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-canvas/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-sm font-semibold tracking-[-0.01em] text-ink sm:text-[15px]">
              {title}
            </h1>
            {user?.isDemo && (
              <span className="hidden rounded-md border border-line bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-muted sm:inline-flex">
                Sample data
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <form onSubmit={handleGlobalSearch} className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search decisions..."
                aria-label="Search decisions"
                className="h-8 w-48 rounded-md border border-line bg-surface py-1.5 pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted transition-all focus:w-64 focus:border-accent focus:outline-none"
              />
            </form>

            <Button
              size="sm"
              variant="accent"
              onClick={() => navigate('/app/meetings?new=1')}
              className="shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Add Meeting</span>
              <span className="sm:hidden">Add</span>
            </Button>

            <ThemeToggle className="h-8 w-8" />

            {/* Profile Menu */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((p) => !p)}
                aria-label="Open profile menu"
                aria-expanded={profileOpen}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-accent-soft text-xs font-semibold text-accent transition-colors hover:border-accent/40"
              >
                {getInitials(user?.name)}
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-2 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-popover"
                  >
                    <div className="border-b border-line px-3 py-2">
                      <p className="truncate text-sm font-medium text-ink">{user?.name}</p>
                      <p className="truncate text-xs text-ink-muted">{user?.email}</p>
                    </div>
                    <div className="py-1">
                      <Link
                        to="/app/settings"
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
                      >
                        <User className="h-4 w-4" />
                        Profile
                      </Link>
                      <Link
                        to="/app/settings"
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
                      >
                        <Settings className="h-4 w-4" />
                        Preferences
                      </Link>
                    </div>
                    <div className="border-t border-line pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {workspaceError && (
            <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger">
              <span>{workspaceError}</span>
              <Button variant="secondary" size="sm" onClick={refresh}>Retry</Button>
            </div>
          )}
          {workspaceLoading && !workspaceReady ? (
            <div className="py-12 text-center text-sm text-ink-secondary" role="status" aria-busy="true">
              Loading your workspace…
            </div>
          ) : (
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          )}
        </main>
      </div>
    </div>
  );
}
