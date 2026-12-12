import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/client';
import type {
  AIRecommendationEntry,
  AutomationExecution,
  AutomationRule,
  Campaign,
  ChatThread,
  DashboardOverviewData,
  Department,
  Employee,
  EmployeeStatus,
  NavPage,
  NotificationItem,
  RewardCategory,
  RewardItem,
  WorkspaceSettings,
} from '../types';
import { formatInr, formatPoints } from '../utils/format';

interface ToastState {
  message: string;
  tone: 'success' | 'error';
  visible: boolean;
}

export interface RedemptionReceipt {
  redemptionId: string;
  transactionId: string;
  employeeName: string;
  rewardTitle: string;
  pointsUsed: number;
  valueInr: number;
  balanceAfter: number;
  status: 'Fulfilled';
  createdAt: string;
}

interface RewardIQContextValue {
  loading: boolean;
  error: string | null;
  activePage: NavPage;
  selectedEmployeeId: string;
  navigate: (page: NavPage, options?: { employeeId?: string; openCreateCampaign?: boolean }) => void;
  openCreateCampaignModal: boolean;
  setOpenCreateCampaignModal: (open: boolean) => void;
  overview: DashboardOverviewData | null;
  employees: Employee[];
  rewards: RewardItem[];
  campaigns: Campaign[];
  automations: AutomationRule[];
  automationExecutions: AutomationExecution[];
  notifications: NotificationItem[];
  settings: WorkspaceSettings;
  chatThreads: ChatThread[];
  unreadCount: number;
  toast: ToastState;
  showToast: (message: string, tone?: 'success' | 'error') => void;
  refreshWorkspace: () => Promise<void>;

  // Employee CRUD & points
  createEmployee: (payload: {
    id?: string;
    name: string;
    email: string;
    role: string;
    department: Department;
    location: string;
    status: EmployeeStatus;
    manager: string;
    availablePoints: number;
    preferences: string[];
  }) => Promise<Employee>;
  updateEmployee: (
    employeeId: string,
    payload: Partial<{
      name: string;
      email: string;
      role: string;
      department: Department;
      location: string;
      status: EmployeeStatus;
      manager: string;
      preferences: string[];
    }>
  ) => Promise<Employee>;
  deleteEmployee: (employeeId: string) => Promise<void>;
  allocatePoints: (employeeId: string, points: number, campaignId: string, reason?: string) => Promise<void>;

  // Rewards CRUD & transactional redemption
  createReward: (payload: {
    title: string;
    category: RewardCategory;
    description: string;
    points: number;
    valueInr: number;
    stockQuantity: number;
    isAvailable: boolean;
    imageUrl: string;
    badge?: string;
  }) => Promise<void>;
  updateReward: (
    rewardId: string,
    payload: Partial<{
      title: string;
      category: RewardCategory;
      description: string;
      points: number;
      valueInr: number;
      stockQuantity: number;
      isAvailable: boolean;
      imageUrl: string;
      badge: string | null;
    }>
  ) => Promise<void>;
  deleteReward: (rewardId: string) => Promise<void>;
  redeemReward: (
    rewardId: string,
    employeeId: string,
    campaignId?: string | null,
    aiRecommended?: boolean
  ) => Promise<{ ok: boolean; receipt?: RedemptionReceipt; error?: string }>;

  // Campaigns CRUD
  createCampaign: (payload: {
    name: string;
    budget: number;
    department: string;
    description?: string;
    startDate: string;
    endDate: string;
  }) => Promise<void>;
  updateCampaign: (
    campaignId: string,
    payload: Partial<{
      name: string;
      budget: number;
      department: string;
      description: string;
      startDate: string;
      endDate: string;
      status: Campaign['status'];
    }>
  ) => Promise<void>;
  deleteCampaign: (campaignId: string) => Promise<void>;

  // Recommendations
  fetchRecommendations: (employeeId: string) => Promise<AIRecommendationEntry[]>;
  generateRecommendations: (
    employeeId: string,
    mode?: 'hybrid' | 'algorithmic'
  ) => Promise<{ recommendations: AIRecommendationEntry[]; usedGemini: boolean }>;
  sendRecommendation: (employeeId: string, rewardId: string) => Promise<AIRecommendationEntry[]>;

  // Automations
  toggleAutomation: (automationId: string) => Promise<void>;
  updateAutomationConfig: (
    automationId: string,
    payload: {
      channel: string;
      trigger: string;
      thresholdValue: number;
      secondaryThreshold?: number | null;
    }
  ) => Promise<void>;
  runAutomationNow: (automationId: string) => Promise<AutomationExecution>;

  // Notifications
  markAllNotificationsRead: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;

  // Settings
  saveSettings: (next: WorkspaceSettings) => Promise<void>;

  // Chat Threads
  createChatThread: () => Promise<ChatThread>;
  deleteChatThread: (threadId: string) => Promise<void>;
  setChatThreads: React.Dispatch<React.SetStateAction<ChatThread[]>>;
}

const DEFAULT_SETTINGS: WorkspaceSettings = {
  organizationName: 'Vanguard Tech India Pvt Ltd (Demo Workspace)',
  pointRatioInr: 1,
  pointRatioLabel: '1 Point = ₹1.00 (INR)',
  displayName: 'Priya Nair',
  userRole: 'VP People Ops',
  timezone: 'Asia/Kolkata (IST, UTC+05:30)',
  notifyBudgetThreshold: true,
  notifyExpiryDigest: true,
  notifyWeeklySummary: true,
  aiMinMatchScore: 80,
  aiIncludeRationale: true,
  automationBudgetWarnPct: 80,
  automationBudgetCritPct: 90,
  automationExpiryDays: 7,
  automationInactivePoints: 3500,
  automationCooldown: '24 hours between duplicate alerts',
  automationRequireApproval: true,
};

const RewardIQContext = createContext<RewardIQContextValue | null>(null);

export function RewardIQProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<NavPage>('overview');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('EMP-1042');
  const [openCreateCampaignModal, setOpenCreateCampaignModal] = useState(false);

  const [overview, setOverview] = useState<DashboardOverviewData | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [rewards, setRewards] = useState<RewardItem[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [automations, setAutomations] = useState<AutomationRule[]>([]);
  const [automationExecutions, setAutomationExecutions] = useState<AutomationExecution[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [settings, setSettings] = useState<WorkspaceSettings>(DEFAULT_SETTINGS);
  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);
  const [toast, setToast] = useState<ToastState>({ message: '', tone: 'success', visible: false });

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone, visible: true });
    window.setTimeout(() => {
      setToast((prev) => (prev.message === message ? { ...prev, visible: false } : prev));
    }, 3200);
  }, []);

  const refreshWorkspace = useCallback(async () => {
    try {
      const [
        ovRes,
        empRes,
        rewRes,
        campRes,
        autoRes,
        notifRes,
        setRes,
        threadRes,
      ] = await Promise.all([
        apiRequest<DashboardOverviewData>('/api/dashboard/overview'),
        apiRequest<{ employees: Employee[] }>('/api/employees'),
        apiRequest<{ rewards: RewardItem[] }>('/api/rewards'),
        apiRequest<{ campaigns: Campaign[] }>('/api/campaigns'),
        apiRequest<{ automations: AutomationRule[]; executions: AutomationExecution[] }>('/api/automations'),
        apiRequest<{ notifications: NotificationItem[] }>('/api/notifications'),
        apiRequest<{ settings: WorkspaceSettings }>('/api/settings'),
        apiRequest<{ threads: ChatThread[] }>('/api/ai/threads'),
      ]);

      setOverview(ovRes);
      setEmployees(empRes.employees);
      setRewards(rewRes.rewards);
      setCampaigns(campRes.campaigns);
      setAutomations(autoRes.automations);
      setAutomationExecutions(autoRes.executions);
      setNotifications(notifRes.notifications);
      setSettings(setRes.settings);
      setChatThreads(threadRes.threads);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to connect to RewardIQ backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  const navigate = useCallback(
    (page: NavPage, options?: { employeeId?: string; openCreateCampaign?: boolean }) => {
      if (options?.employeeId) {
        setSelectedEmployeeId(options.employeeId);
      }
      if (options?.openCreateCampaign) {
        setOpenCreateCampaignModal(true);
      } else if (page !== 'campaigns') {
        setOpenCreateCampaignModal(false);
      }
      setActivePage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  // ---------- EMPLOYEES ----------
  const createEmployee: RewardIQContextValue['createEmployee'] = async (payload) => {
    const res = await apiRequest<{ employee: Employee }>('/api/employees', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await refreshWorkspace();
    showToast(`Added employee ${res.employee.name} (${res.employee.id})`);
    return res.employee;
  };

  const updateEmployee: RewardIQContextValue['updateEmployee'] = async (employeeId, payload) => {
    const res = await apiRequest<{ employee: Employee }>(`/api/employees/${encodeURIComponent(employeeId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    await refreshWorkspace();
    showToast(`Updated ${res.employee.name}`);
    return res.employee;
  };

  const deleteEmployee = async (employeeId: string) => {
    await apiRequest(`/api/employees/${encodeURIComponent(employeeId)}`, { method: 'DELETE' });
    if (selectedEmployeeId === employeeId) {
      setSelectedEmployeeId(employees.find((e) => e.id !== employeeId)?.id ?? '');
    }
    await refreshWorkspace();
    showToast(`Removed employee ${employeeId}`);
  };

  const allocatePoints = async (
    employeeId: string,
    points: number,
    campaignId: string,
    reason?: string
  ) => {
    const res = await apiRequest<{ empName: string }>(`/api/employees/${encodeURIComponent(employeeId)}/allocate`, {
      method: 'POST',
      body: JSON.stringify({ points, campaignId, reason }),
    });
    await refreshWorkspace();
    showToast(`Allocated ${formatPoints(points)} to ${res.empName}`);
  };

  // ---------- REWARDS ----------
  const createReward: RewardIQContextValue['createReward'] = async (payload) => {
    await apiRequest('/api/rewards', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await refreshWorkspace();
    showToast(`Added "${payload.title}" to catalogue`);
  };

  const updateReward: RewardIQContextValue['updateReward'] = async (rewardId, payload) => {
    await apiRequest(`/api/rewards/${encodeURIComponent(rewardId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    await refreshWorkspace();
    showToast('Reward updated');
  };

  const deleteReward = async (rewardId: string) => {
    const res = await apiRequest<{ archived?: boolean; message?: string }>(
      `/api/rewards/${encodeURIComponent(rewardId)}`,
      { method: 'DELETE' }
    );
    await refreshWorkspace();
    showToast(res.archived ? (res.message ?? 'Reward archived') : 'Reward removed from catalogue');
  };

  const redeemReward: RewardIQContextValue['redeemReward'] = async (
    rewardId,
    employeeId,
    campaignId,
    aiRecommended
  ) => {
    try {
      const res = await apiRequest<{ ok: boolean; receipt: RedemptionReceipt }>(
        `/api/rewards/${encodeURIComponent(rewardId)}/redeem`,
        {
          method: 'POST',
          body: JSON.stringify({ employeeId, campaignId: campaignId || null, aiRecommended }),
        }
      );
      await refreshWorkspace();
      showToast(`Redeemed "${res.receipt.rewardTitle}" for ${res.receipt.employeeName}`);
      return { ok: true, receipt: res.receipt };
    } catch (err: unknown) {
      return { ok: false, error: err instanceof Error ? err.message : 'Redemption failed.' };
    }
  };

  // ---------- CAMPAIGNS ----------
  const createCampaign: RewardIQContextValue['createCampaign'] = async (payload) => {
    await apiRequest('/api/campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await refreshWorkspace();
    showToast(`Campaign "${payload.name}" launched (${formatInr(payload.budget)})`);
  };

  const updateCampaign: RewardIQContextValue['updateCampaign'] = async (campaignId, payload) => {
    await apiRequest(`/api/campaigns/${encodeURIComponent(campaignId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    await refreshWorkspace();
    showToast('Campaign updated');
  };

  const deleteCampaign = async (campaignId: string) => {
    await apiRequest(`/api/campaigns/${encodeURIComponent(campaignId)}`, { method: 'DELETE' });
    await refreshWorkspace();
    showToast('Campaign deleted');
  };

  // ---------- RECOMMENDATIONS ----------
  const fetchRecommendations = useCallback(async (employeeId: string) => {
    const res = await apiRequest<{ recommendations: AIRecommendationEntry[] }>(
      `/api/recommendations/${encodeURIComponent(employeeId)}`
    );
    return res.recommendations;
  }, []);

  const generateRecommendations = useCallback(
    async (employeeId: string, mode: 'hybrid' | 'algorithmic' = 'hybrid') => {
      return apiRequest<{ recommendations: AIRecommendationEntry[]; usedGemini: boolean }>(
        `/api/recommendations/${encodeURIComponent(employeeId)}/generate`,
        { method: 'POST', body: JSON.stringify({ mode }) }
      );
    },
    []
  );

  const sendRecommendation = useCallback(
    async (employeeId: string, rewardId: string) => {
      const res = await apiRequest<{ recommendations: AIRecommendationEntry[] }>(
        `/api/recommendations/${encodeURIComponent(employeeId)}/send`,
        { method: 'POST', body: JSON.stringify({ rewardId }) }
      );
      await refreshWorkspace();
      showToast('Recommendation dispatched to employee');
      return res.recommendations;
    },
    [refreshWorkspace, showToast]
  );

  // ---------- AUTOMATIONS ----------
  const toggleAutomation = async (automationId: string) => {
    const rule = automations.find((a) => a.id === automationId);
    if (!rule) return;
    const nextStatus = rule.status === 'Active' ? 'Paused' : 'Active';
    const res = await apiRequest<{ automations: AutomationRule[]; executions: AutomationExecution[] }>(
      `/api/automations/${encodeURIComponent(automationId)}`,
      { method: 'PUT', body: JSON.stringify({ status: nextStatus }) }
    );
    setAutomations(res.automations);
    setAutomationExecutions(res.executions);
    showToast(`${rule.title} ${nextStatus === 'Active' ? 'activated' : 'paused'}`);
  };

  const updateAutomationConfig: RewardIQContextValue['updateAutomationConfig'] = async (
    automationId,
    payload
  ) => {
    const res = await apiRequest<{ automations: AutomationRule[]; executions: AutomationExecution[] }>(
      `/api/automations/${encodeURIComponent(automationId)}`,
      { method: 'PUT', body: JSON.stringify(payload) }
    );
    setAutomations(res.automations);
    setAutomationExecutions(res.executions);
    showToast('Automation rule updated');
  };

  const runAutomationNow = async (automationId: string) => {
    const res = await apiRequest<{
      execution: AutomationExecution;
      automations: AutomationRule[];
      executions: AutomationExecution[];
    }>(`/api/automations/${encodeURIComponent(automationId)}/run`, { method: 'POST' });
    setAutomations(res.automations);
    setAutomationExecutions(res.executions);
    await refreshWorkspace();
    showToast(
      res.execution.status === 'Success'
        ? `Executed ${res.execution.ruleTitle ?? 'workflow'}`
        : `Workflow error: ${res.execution.errorLog ?? 'See logs'}`,
      res.execution.status === 'Success' ? 'success' : 'error'
    );
    return res.execution;
  };

  // ---------- NOTIFICATIONS ----------
  const markAllNotificationsRead = async () => {
    await apiRequest('/api/notifications/mark-all-read', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    showToast('All notifications marked as read');
  };

  const markNotificationRead = async (id: string) => {
    await apiRequest(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
  };

  // ---------- SETTINGS ----------
  const saveSettings = async (next: WorkspaceSettings) => {
    const res = await apiRequest<{ settings: WorkspaceSettings }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(next),
    });
    setSettings(res.settings);
    await refreshWorkspace();
    showToast('Workspace settings saved to database');
  };

  // ---------- CHAT THREADS ----------
  const createChatThread = async () => {
    const res = await apiRequest<{ thread: ChatThread }>('/api/ai/threads', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    setChatThreads((prev) => [res.thread, ...prev]);
    return res.thread;
  };

  const deleteChatThread = async (threadId: string) => {
    await apiRequest(`/api/ai/threads/${encodeURIComponent(threadId)}`, { method: 'DELETE' });
    setChatThreads((prev) => prev.filter((t) => t.id !== threadId));
    showToast('Conversation deleted');
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  );

  return (
    <RewardIQContext.Provider
      value={{
        loading,
        error,
        activePage,
        selectedEmployeeId,
        navigate,
        openCreateCampaignModal,
        setOpenCreateCampaignModal,
        overview,
        employees,
        rewards,
        campaigns,
        automations,
        automationExecutions,
        notifications,
        settings,
        chatThreads,
        unreadCount,
        toast,
        showToast,
        refreshWorkspace,
        createEmployee,
        updateEmployee,
        deleteEmployee,
        allocatePoints,
        createReward,
        updateReward,
        deleteReward,
        redeemReward,
        createCampaign,
        updateCampaign,
        deleteCampaign,
        fetchRecommendations,
        generateRecommendations,
        sendRecommendation,
        toggleAutomation,
        updateAutomationConfig,
        runAutomationNow,
        markAllNotificationsRead,
        markNotificationRead,
        saveSettings,
        createChatThread,
        deleteChatThread,
        setChatThreads,
      }}
    >
      {children}
    </RewardIQContext.Provider>
  );
}

export function useRewardIQ() {
  const ctx = useContext(RewardIQContext);
  if (!ctx) {
    throw new Error('useRewardIQ must be used inside RewardIQProvider');
  }
  return ctx;
}
