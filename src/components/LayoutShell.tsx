import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  CheckCircle2,
  ChevronRight,
  Gift,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquare,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useRewardIQ } from '../context/RewardIQContext';
import { ADMIN_AVATAR_URL } from '../data/initialData';
import type { NavPage } from '../types';
import { formatPoints } from '../utils/format';
import { ResilientImage } from './ResilientImage';

interface NavItemConfig {
  id: NavPage;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  matchPages?: NavPage[];
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'employees', label: 'Employees', icon: Users, matchPages: ['employees', 'employee-detail'] },
  { id: 'rewards-catalogue', label: 'Rewards Catalogue', icon: Gift },
  { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
  { id: 'ai-recommendations', label: 'AI Recommendations', icon: Sparkles },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'ai-assistant', label: 'AI Assistant', icon: MessageSquare },
  { id: 'automation-center', label: 'Automation Center', icon: Zap },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const PAGE_LABELS: Record<NavPage, string> = {
  overview: 'Overview',
  employees: 'Employees',
  'employee-detail': 'Employee Detail',
  'rewards-catalogue': 'Rewards Catalogue',
  campaigns: 'Campaigns',
  'ai-recommendations': 'AI Recommendations',
  analytics: 'Analytics',
  'ai-assistant': 'AI Assistant',
  'automation-center': 'Automation Center',
  notifications: 'Notifications',
  settings: 'Settings',
};

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const {
    loading,
    error,
    refreshWorkspace,
    activePage,
    selectedEmployeeId,
    navigate,
    employees,
    campaigns,
    rewards,
    settings,
    unreadCount,
    toast,
  } = useRewardIQ();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === selectedEmployeeId) ?? employees[0],
    [employees, selectedEmployeeId]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setSearchFocused(false);
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { employees: [], campaigns: [], rewards: [] };
    return {
      employees: employees
        .filter(
          (e) =>
            e.name.toLowerCase().includes(q) ||
            e.id.toLowerCase().includes(q) ||
            e.department.toLowerCase().includes(q)
        )
        .slice(0, 3),
      campaigns: campaigns
        .filter(
          (c) =>
            c.name.toLowerCase().includes(q) || c.department.toLowerCase().includes(q)
        )
        .slice(0, 3),
      rewards: rewards
        .filter(
          (r) =>
            r.title.toLowerCase().includes(q) || r.category.toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [searchQuery, employees, campaigns, rewards]);

  const hasResults =
    searchResults.employees.length > 0 ||
    searchResults.campaigns.length > 0 ||
    searchResults.rewards.length > 0;

  const shortOrgName = settings.organizationName.replace(/\s*Pvt Ltd$/i, '').trim() || 'Vanguard Tech India';

  const handleNavClick = (page: NavPage) => {
    navigate(page);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-light-surface text-light-on-surface">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-sidebar-bg/60 z-40 lg:hidden"
        />
      )}

      {/* Persistent Left Sidebar (#101828) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 w-64 h-screen bg-sidebar-bg text-on-sidebar flex flex-col justify-between border-r border-sidebar-border transform transition-transform duration-200 ease-out shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col overflow-y-auto">
          {/* Brand Logo */}
          <div className="h-16 px-6 flex items-center justify-between border-b border-sidebar-border shrink-0">
            <button
              type="button"
              onClick={() => handleNavClick('overview')}
              className="flex items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal rounded"
            >
              <span className="w-8 h-8 rounded-lg bg-brand-teal flex items-center justify-center text-on-brand-teal shrink-0">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M12 2L20 7V17L12 22L4 17V7L12 2Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12 8V16M8 12H16"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="text-[16px] font-semibold text-on-sidebar tracking-tight">
                RewardIQ
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation"
              className="lg:hidden text-sidebar-muted hover:text-on-sidebar p-1"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Primary navigation" className="p-4 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.matchPages
                ? item.matchPages.includes(activePage)
                : activePage === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-4 py-2 rounded-lg text-[14px] font-medium transition-colors duration-150 whitespace-nowrap ${
                    isActive
                      ? 'bg-sidebar-hover text-on-sidebar'
                      : 'text-sidebar-muted hover:bg-sidebar-hover hover:text-on-sidebar'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        isActive ? 'text-brand-teal' : ''
                      }`}
                      aria-hidden={true}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'notifications' && unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-brand-violet text-on-sidebar text-[11px] font-semibold tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Workspace Identity Footer */}
        <div className="p-4 border-t border-sidebar-border shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('settings')}
            className="w-full px-3 py-2 rounded-lg bg-sidebar-hover flex items-center justify-between gap-2 text-left hover:opacity-95 transition-opacity"
          >
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-on-sidebar truncate">{shortOrgName}</p>
              <p className="text-[12px] text-sidebar-muted truncate">Enterprise Plan · FY26</p>
            </div>
            <span className="w-2 h-2 rounded-full bg-brand-teal shrink-0" title="Workspace active" />
          </button>
        </div>
      </aside>

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 h-16 bg-light-surface-container-lowest border-b border-light-outline-variant px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-1.5 rounded-lg border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            {activePage === 'employee-detail' && (
              <button
                type="button"
                onClick={() => navigate('employees')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low text-[12px] font-medium whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back</span>
              </button>
            )}

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-[12px] font-medium text-light-on-surface-variant min-w-0"
            >
              <button
                type="button"
                onClick={() => navigate('overview')}
                className="hover:text-light-on-surface whitespace-nowrap"
              >
                RewardIQ
              </button>
              <ChevronRight className="w-4 h-4 text-light-outline shrink-0" aria-hidden="true" />
              {activePage === 'employee-detail' ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('employees')}
                    className="hover:text-light-on-surface whitespace-nowrap"
                  >
                    Employees
                  </button>
                  <ChevronRight className="w-4 h-4 text-light-outline shrink-0" aria-hidden="true" />
                  <span className="text-light-on-surface font-semibold truncate">
                    {selectedEmployee?.name ?? 'Employee'}
                  </span>
                </>
              ) : (
                <span className="text-light-on-surface font-semibold truncate">
                  {PAGE_LABELS[activePage]}
                </span>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {/* Global Search */}
            <div ref={searchContainerRef} className="relative hidden md:flex items-center w-72">
              <Search
                className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search employees, campaigns..."
                className="w-full pl-9 pr-10 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface text-light-on-surface placeholder:text-light-outline text-[14px] focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
              <kbd className="absolute right-2.5 px-1.5 py-0.5 rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-[11px] text-light-on-surface-variant pointer-events-none">
                /
              </kbd>

              {searchFocused && searchQuery.trim().length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1.5 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-lg p-2 z-50 max-h-80 overflow-y-auto">
                  {!hasResults ? (
                    <p className="px-3 py-2 text-[13px] text-light-on-surface-variant">
                      No matching employees, campaigns, or rewards.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {searchResults.employees.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[11px] font-semibold text-light-outline">
                            Employees
                          </p>
                          {searchResults.employees.map((emp) => (
                            <button
                              key={emp.id}
                              type="button"
                              onClick={() => {
                                navigate('employee-detail', { employeeId: emp.id });
                                setSearchQuery('');
                                setSearchFocused(false);
                              }}
                              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-light-surface-container-low text-left text-[13px]"
                            >
                              <span className="font-medium text-light-on-surface truncate">
                                {emp.name} · {emp.department}
                              </span>
                              <span className="text-[12px] text-light-primary tabular-nums shrink-0 ml-2">
                                {formatPoints(emp.availablePoints)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.campaigns.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[11px] font-semibold text-light-outline">
                            Campaigns
                          </p>
                          {searchResults.campaigns.map((camp) => (
                            <button
                              key={camp.id}
                              type="button"
                              onClick={() => {
                                navigate('campaigns');
                                setSearchQuery('');
                                setSearchFocused(false);
                              }}
                              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-light-surface-container-low text-left text-[13px]"
                            >
                              <span className="font-medium text-light-on-surface truncate">
                                {camp.name}
                              </span>
                              <span className="text-[12px] text-light-on-surface-variant shrink-0 ml-2">
                                {camp.status}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.rewards.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[11px] font-semibold text-light-outline">
                            Rewards
                          </p>
                          {searchResults.rewards.map((rew) => (
                            <button
                              key={rew.id}
                              type="button"
                              onClick={() => {
                                navigate('rewards-catalogue');
                                setSearchQuery('');
                                setSearchFocused(false);
                              }}
                              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-light-surface-container-low text-left text-[13px]"
                            >
                              <span className="font-medium text-light-on-surface truncate">
                                {rew.title}
                              </span>
                              <span className="text-[12px] text-light-primary tabular-nums shrink-0 ml-2">
                                {formatPoints(rew.points)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <button
              type="button"
              onClick={() => navigate('notifications')}
              aria-label={`${unreadCount} unread notifications`}
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors"
            >
              <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-light-error text-light-on-error text-[11px] font-semibold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* User Profile */}
            <button
              type="button"
              onClick={() => navigate('settings')}
              className="flex items-center gap-2 pl-3 border-l border-light-outline-variant text-left hover:opacity-90 transition-opacity"
            >
              <ResilientImage
                src={ADMIN_AVATAR_URL}
                alt={settings.displayName}
                fallbackType="avatar"
                fallbackLabel={settings.displayName}
                className="w-8 h-8 rounded-full object-cover border border-light-outline-variant text-[12px]"
              />
              <div className="hidden sm:block text-left">
                <p className="text-[12px] font-medium text-light-on-surface leading-tight">
                  {settings.displayName}
                </p>
                <p className="text-[12px] text-light-on-surface-variant leading-tight">
                  {settings.userRole}
                </p>
              </div>
            </button>
          </div>
        </header>

        {/* Main Page Content */}
        <main
          className={`flex-1 p-6 lg:p-8 w-full mx-auto flex flex-col gap-6 ${
            activePage === 'settings' ? 'max-w-4xl' : 'max-w-[1440px]'
          }`}
        >
          {error && (
            <div className="bg-light-error-container border border-light-error/30 text-light-on-error-container rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-[13px]">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void refreshWorkspace()}
                className="px-3 py-1 rounded-lg bg-light-error text-light-on-error text-[12px] font-medium whitespace-nowrap"
              >
                Retry
              </button>
            </div>
          )}
          {loading && employees.length === 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-10 text-center text-[14px] text-light-on-surface-variant">
              Loading RewardIQ enterprise workspace...
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Global Toast Notification */}
      {toast.visible && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-lg text-on-sidebar text-[13px] font-medium shadow-lg flex items-center gap-2 border ${
            toast.tone === 'error'
              ? 'bg-light-error border-light-error'
              : 'bg-sidebar-bg border-sidebar-border'
          }`}
        >
          <CheckCircle2
            className={`w-4 h-4 shrink-0 ${toast.tone === 'error' ? 'text-white' : 'text-brand-teal'}`}
            aria-hidden="true"
          />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
