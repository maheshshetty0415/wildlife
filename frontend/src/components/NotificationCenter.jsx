import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCheck,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Inbox,
  PawPrint,
  Settings2,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { api } from '../api/client';

const CATEGORY_META = {
  analytics: {
    label: 'Analytics',
    icon: TrendingUp,
    pillClass: 'bg-[#FEF9C3] text-[#1F2937] border-yellow-300',
    iconWrap: 'bg-[#FEF9C3] text-amber-800',
    routeLabel: 'Pattern Discovery',
  },
  conservation: {
    label: 'Conservation',
    icon: PawPrint,
    pillClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    iconWrap: 'bg-emerald-50 text-emerald-700',
    routeLabel: 'Conservation View',
  },
  hbase: {
    label: 'Database',
    icon: Database,
    pillClass: 'bg-gray-100 text-[#1F2937] border-gray-200',
    iconWrap: 'bg-[#1F2937] text-[#FACC15]',
    routeLabel: 'HBase Explorer',
  },
  data_management: {
    label: 'Data Import',
    icon: FileSpreadsheet,
    pillClass: 'bg-amber-50 text-amber-900 border-amber-200',
    iconWrap: 'bg-amber-50 text-amber-700',
    routeLabel: 'Data Management',
  },
};

const PREFERENCE_LABELS = [
  { key: 'analytics', label: 'Wildlife analytics', hint: 'Z-score anomalies, regional & seasonal shifts' },
  { key: 'conservation', label: 'Conservation insights', hint: 'Endangered taxa & hotspot monitoring' },
  { key: 'hbase', label: 'HBase connection events', hint: 'Thrift connects, recoveries & table updates' },
  { key: 'data_management', label: 'Data import events', hint: 'CSV validation, imports & dataset resets' },
];

function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return isoString;
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function NotificationCenter({ scrolled, open, onToggle, onClose, activeMode }) {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [preferences, setPreferences] = useState({
    analytics: true,
    conservation: true,
    hbase: true,
    data_management: true,
  });
  const [loadingList, setLoadingList] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const navigate = useNavigate();
  const openRef = useRef(open);
  openRef.current = open;

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await api.getUnreadNotificationCount();
      setUnreadCount(Number(res.unread_count ?? 0));
    } catch {
      // Keep previous badge silently if backend is momentarily unavailable
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await api.getNotifications({ limit: 50 });
      setItems(res.items || []);
      setUnreadCount(Number(res.unread_count ?? 0));
      if (res.preferences) setPreferences(res.preferences);
    } catch {
      // Retain existing list safely
    } finally {
      setLoadingList(false);
    }
  }, []);

  // Load initial unread count & list on mount / mode change
  useEffect(() => {
    fetchNotifications();
  }, [activeMode, fetchNotifications]);

  // Refresh immediately whenever dropdown opens
  useEffect(() => {
    if (open) {
      setConfirmClear(false);
      fetchNotifications();
    } else {
      setSettingsOpen(false);
      setConfirmClear(false);
    }
  }, [open, fetchNotifications]);

  // Listen for immediate app event refreshes + sensible 30s background poll
  useEffect(() => {
    const handleEventRefresh = () => {
      if (openRef.current) {
        fetchNotifications();
      } else {
        fetchUnreadCount();
      }
    };
    window.addEventListener('notifications:refresh', handleEventRefresh);
    const intervalId = window.setInterval(handleEventRefresh, 30000);
    return () => {
      window.removeEventListener('notifications:refresh', handleEventRefresh);
      window.clearInterval(intervalId);
    };
  }, [fetchNotifications, fetchUnreadCount]);

  const handleCardClick = async (item) => {
    if (!item.is_read) {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        const res = await api.markNotificationRead(item.id);
        setUnreadCount(Number(res.unread_count ?? 0));
      } catch {
        fetchNotifications();
      }
    }
    onClose();
    const target = `${item.related_page || '/'}${item.related_section || ''}`;
    navigate(target);
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || busyAction) return;
    setBusyAction(true);
    try {
      const res = await api.markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(Number(res.unread_count ?? 0));
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteOne = async (e, id) => {
    e.stopPropagation();
    try {
      const res = await api.deleteNotification(id);
      setItems((prev) => prev.filter((n) => n.id !== id));
      setUnreadCount(Number(res.unread_count ?? 0));
    } catch {
      fetchNotifications();
    }
  };

  const handleClearAll = async () => {
    if (busyAction) return;
    setBusyAction(true);
    try {
      const res = await api.clearAllNotifications();
      setItems([]);
      setUnreadCount(Number(res.unread_count ?? 0));
      setConfirmClear(false);
    } finally {
      setBusyAction(false);
    }
  };

  const handleTogglePreference = async (key) => {
    const nextVal = !preferences[key];
    setPreferences((prev) => ({ ...prev, [key]: nextVal }));
    try {
      const res = await api.updateNotificationPreferences({ [key]: nextVal });
      if (res.preferences) setPreferences(res.preferences);
    } catch {
      setPreferences((prev) => ({ ...prev, [key]: !nextVal }));
    }
  };

  const visibleItems =
    activeFilter === 'all' ? items : items.filter((n) => n.category === activeFilter);

  const badgeText = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-label="Notifications"
        aria-expanded={open}
        data-testid="notification-bell-button"
        className={`relative rounded-lg border p-2 transition-colors ${
          scrolled
            ? 'border-gray-200 bg-white text-[#6B7280] hover:bg-[#FFFBEB] hover:text-[#1F2937]'
            : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
        }`}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span
            data-testid="notification-unread-badge"
            className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FACC15] px-1 text-[10px] font-bold leading-none text-[#1F2937] shadow-sm ring-1 ring-white/80"
          >
            {badgeText}
          </span>
        )}
      </button>

      {/* Smooth Dropdown Notification Center */}
      <div
        data-testid="notification-dropdown"
        className={`fixed inset-x-3 top-[4.5rem] z-50 origin-top-right rounded-2xl border border-gray-200 bg-[#FFFFFF] text-[#1F2937] shadow-2xl transition-all duration-200 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[410px] ${
          open
            ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none -translate-y-2 scale-95 opacity-0'
        }`}
        aria-hidden={!open}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-1.5 border-b border-gray-100 px-3 py-2.5 sm:gap-2 sm:px-4 sm:py-3">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <span className="whitespace-nowrap text-[11px] font-extrabold uppercase tracking-wider text-[#1F2937] sm:text-xs">
              Notifications
            </span>
            <span
              data-testid="notification-panel-unread"
              className="whitespace-nowrap rounded-full bg-[#FEF9C3] px-1.5 py-0.5 text-[10px] font-bold text-[#1F2937] sm:px-2 sm:text-[11px]"
            >
              {unreadCount} unread
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0 || busyAction}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-1 text-[10px] font-semibold text-[#1F2937] transition-colors hover:bg-[#FFFBEB] disabled:cursor-not-allowed disabled:opacity-40 sm:px-2 sm:text-[11px]"
            >
              <CheckCheck className="h-3 w-3 text-amber-600 sm:h-3.5 sm:w-3.5" />
              Mark all as read
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-label="Notification preferences"
              title="Notification preferences"
              className={`rounded-lg p-1.5 transition-colors ${
                settingsOpen
                  ? 'bg-[#FEF9C3] text-[#1F2937]'
                  : 'text-[#6B7280] hover:bg-gray-100 hover:text-[#1F2937]'
              }`}
            >
              <Settings2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="rounded-lg p-1.5 text-[#6B7280] transition-colors hover:bg-gray-100 hover:text-[#1F2937]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Preferences Panel */}
        {settingsOpen ? (
          <div className="border-b border-gray-100 bg-[#FFFBEB]/60 px-4 py-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-bold text-[#1F2937]">Notification Category Settings</p>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="text-[11px] font-semibold text-amber-800 hover:underline"
              >
                Done
              </button>
            </div>
            <div className="space-y-2">
              {PREFERENCE_LABELS.map((pref) => (
                <label
                  key={pref.key}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-yellow-200/80 bg-white px-3 py-2"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#1F2937]">{pref.label}</p>
                    <p className="text-[10px] text-[#6B7280]">{pref.hint}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(preferences[pref.key])}
                    onChange={() => handleTogglePreference(pref.key)}
                    className="h-4 w-4 accent-[#FACC15]"
                  />
                </label>
              ))}
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-[#6B7280]">
              Critical operational errors (HBase disconnects and failed table/database operations) always remain logged.
            </p>
          </div>
        ) : (
          /* Category Filter Tabs */
          <div className="flex flex-wrap gap-1 border-b border-gray-100 bg-gray-50/70 px-3 py-2">
            {[
              { id: 'all', label: 'All' },
              { id: 'analytics', label: 'Analytics' },
              { id: 'conservation', label: 'Conservation' },
              { id: 'hbase', label: 'HBase' },
              { id: 'data_management', label: 'Data Import' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                  activeFilter === tab.id
                    ? 'bg-[#FACC15] text-[#1F2937]'
                    : 'text-[#6B7280] hover:bg-white hover:text-[#1F2937]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Notification List */}
        <div className="max-h-[340px] space-y-2 overflow-y-auto p-3">
          {loadingList && items.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#6B7280]">Loading notifications...</p>
          ) : visibleItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#FFFBEB] text-amber-600 ring-1 ring-yellow-200">
                <Inbox className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold text-[#1F2937]">No notifications to show</p>
              <p className="mt-0.5 text-[11px] text-[#6B7280]">
                Alerts appear automatically from live analytics, HBase, and CSV imports.
              </p>
            </div>
          ) : (
            visibleItems.map((n) => {
              const meta = CATEGORY_META[n.category] || CATEGORY_META.analytics;
              const CatIcon =
                n.severity === 'error'
                  ? AlertTriangle
                  : n.severity === 'success'
                  ? CheckCircle2
                  : meta.icon;
              const isUnread = !n.is_read;

              return (
                <div
                  key={n.id}
                  role="button"
                  tabIndex={0}
                  data-testid="notification-card"
                  data-read={n.is_read ? 'true' : 'false'}
                  onClick={() => handleCardClick(n)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleCardClick(n);
                    }
                  }}
                  className={`group relative cursor-pointer rounded-xl border p-3 transition-all ${
                    isUnread
                      ? 'border-yellow-300/90 border-l-4 border-l-[#FACC15] bg-[#FFFBEB]/85 shadow-sm hover:bg-[#FEF9C3]/65'
                      : 'border-gray-200/80 bg-white hover:border-gray-300 hover:bg-gray-50/70'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        n.severity === 'error'
                          ? 'bg-orange-100 text-orange-700'
                          : n.severity === 'success'
                          ? 'bg-emerald-100 text-emerald-700'
                          : meta.iconWrap
                      }`}
                    >
                      <CatIcon className="h-3.5 w-3.5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${meta.pillClass}`}
                        >
                          {meta.label}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-[#6B7280]">
                            {formatRelativeTime(n.created_at)}
                          </span>
                          {isUnread && (
                            <span
                              title="Unread"
                              className="h-2 w-2 rounded-full bg-[#FACC15] ring-2 ring-[#FEF9C3]"
                            />
                          )}
                          <button
                            type="button"
                            onClick={(e) => handleDeleteOne(e, n.id)}
                            aria-label="Delete notification"
                            title="Delete notification"
                            className="rounded p-0.5 text-gray-400 opacity-70 transition-opacity hover:bg-white hover:text-orange-600 group-hover:opacity-100"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      <p className="mt-1 text-xs font-bold text-[#1F2937]">{n.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#6B7280]">
                        {n.description}
                      </p>

                      <div className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-amber-800">
                        <span>Go to {meta.routeLabel}</span>
                        <ArrowRight className="h-3 w-3" />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50/60 px-4 py-2.5 rounded-b-2xl">
            <span className="text-[11px] text-[#6B7280]">
              {items.length} stored alert{items.length === 1 ? '' : 's'}
            </span>
            {confirmClear ? (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-orange-800">Clear all?</span>
                <button
                  type="button"
                  onClick={handleClearAll}
                  disabled={busyAction}
                  className="rounded-md bg-orange-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-orange-700"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-md border border-gray-200 bg-white px-2 py-1 text-[10px] font-semibold text-[#1F2937] hover:bg-gray-100"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B7280] hover:text-orange-700"
              >
                <Trash2 className="h-3 w-3" />
                Clear notifications
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
