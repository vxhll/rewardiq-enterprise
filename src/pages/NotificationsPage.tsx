import React, { useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, BellOff, Clock, Gift, Zap } from 'lucide-react';
import { useRewardIQ } from '../context/RewardIQContext';
import type { NotificationCategory, NotificationItem } from '../types';

const FILTER_TABS: Array<{ key: 'all' | 'unread' | NotificationCategory; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'budget_alert', label: 'Budget Alerts' },
  { key: 'expiry_alert', label: 'Expiry Alerts' },
  { key: 'redemption', label: 'Redemptions' },
  { key: 'engagement', label: 'Engagement' },
  { key: 'report', label: 'Reports' },
  { key: 'automation', label: 'Automations' },
];

function renderNotifIcon(type: NotificationItem['type']) {
  switch (type) {
    case 'warning':
      return (
        <span className="w-9 h-9 rounded-lg bg-light-warning-container text-light-on-warning-container flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" aria-hidden="true" />
        </span>
      );
    case 'schedule':
      return (
        <span className="w-9 h-9 rounded-lg bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
          <Clock className="w-5 h-5" aria-hidden="true" />
        </span>
      );
    case 'analytics':
      return (
        <span className="w-9 h-9 rounded-lg bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
          <BarChart3 className="w-5 h-5" aria-hidden="true" />
        </span>
      );
    case 'redeem':
      return (
        <span className="w-9 h-9 rounded-lg bg-light-success-container text-light-on-success-container flex items-center justify-center shrink-0">
          <Gift className="w-5 h-5" aria-hidden="true" />
        </span>
      );
    case 'bolt':
      return (
        <span className="w-9 h-9 rounded-lg bg-light-surface-container-low text-light-on-surface-variant flex items-center justify-center shrink-0">
          <Zap className="w-5 h-5" aria-hidden="true" />
        </span>
      );
  }
}

export function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    markAllNotificationsRead,
    markNotificationRead,
    navigate,
  } = useRewardIQ();

  const [activeFilter, setActiveFilter] = useState<'all' | 'unread' | NotificationCategory>('all');

  const filtered = useMemo(() => {
    if (activeFilter === 'all') return notifications;
    if (activeFilter === 'unread') return notifications.filter((n) => n.unread);
    return notifications.filter((n) => n.category === activeFilter);
  }, [notifications, activeFilter]);

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[24px] leading-8 font-semibold tracking-tight text-light-on-surface">
            Notifications Center
          </h1>
          <p className="text-[14px] text-light-on-surface-variant">
            Campaign budget alerts, expiry reminders, redemptions, engagement nudges, and automation execution logs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void markAllNotificationsRead()}
          disabled={unreadCount === 0}
          className="px-4 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-[12px] font-medium text-light-on-surface disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          Mark all as read ({unreadCount})
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Notification filters">
        {FILTER_TABS.map((tab) => {
          const active = activeFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Notifications Feed */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-sm divide-y divide-light-outline-variant overflow-hidden">
        {filtered.map((item) => (
          <article
            key={item.id}
            onClick={() => void markNotificationRead(item.id)}
            className={`p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors cursor-pointer ${
              item.unread ? 'bg-light-surface/60' : ''
            }`}
          >
            <div className="flex items-start gap-4">
              {renderNotifIcon(item.type)}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[14px] font-semibold text-light-on-surface">{item.title}</h2>
                  {item.unread && (
                    <span className="w-2 h-2 rounded-full bg-brand-teal shrink-0" title="Unread" />
                  )}
                </div>
                <p className="text-[14px] text-light-on-surface-variant mt-0.5">{item.message}</p>
                <p className="text-[12px] text-light-outline mt-1">{item.timeAndSource}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void markNotificationRead(item.id);
                navigate(item.actionPage, {
                  employeeId: item.targetEmployeeId,
                });
              }}
              className="text-[12px] font-medium text-light-primary hover:underline shrink-0 text-left sm:text-right whitespace-nowrap"
            >
              {item.actionLabel}
            </button>
          </article>
        ))}

        {filtered.length === 0 && (
          <div className="p-10 text-center flex flex-col items-center gap-2">
            <BellOff className="w-8 h-8 text-light-outline" aria-hidden="true" />
            <p className="text-[15px] font-semibold text-light-on-surface">
              No notifications in this category
            </p>
            <p className="text-[13px] text-light-on-surface-variant">
              Switch filters or run workflows in the Automation Center to generate alerts.
            </p>
          </div>
        )}
      </section>
    </>
  );
}
