export type NavPage =
  | 'overview'
  | 'employees'
  | 'employee-detail'
  | 'rewards-catalogue'
  | 'campaigns'
  | 'ai-recommendations'
  | 'analytics'
  | 'ai-assistant'
  | 'automation-center'
  | 'notifications'
  | 'settings';

export type Department =
  | 'Engineering'
  | 'Finance'
  | 'Human Resources'
  | 'Marketing'
  | 'Sales'
  | 'Operations'
  | 'Customer Support'
  | 'IT'
  | 'Administration'
  | 'Product & Design'
  | 'Enterprise Sales'
  | 'Customer Success'
  | 'Finance & Operations';

export const ALL_DEPARTMENTS: Department[] = [
  'Engineering',
  'Finance',
  'Human Resources',
  'Marketing',
  'Sales',
  'Operations',
  'Customer Support',
  'IT',
  'Administration',
  'Product & Design',
  'Enterprise Sales',
  'Customer Success',
  'Finance & Operations',
];

export interface PaginatedEmployeesResponse {
  employees: Employee[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  departments: string[];
}

export type EmployeeStatus = 'Active' | 'On Leave' | 'Inactive';

export type RewardCategory =
  | 'Gift Cards'
  | 'Shopping Vouchers'
  | 'Travel Rewards'
  | 'Food Vouchers'
  | 'Lifestyle Rewards';

export interface RedemptionRecord {
  id: string;
  employeeId: string;
  employeeName?: string;
  department?: string;
  date: string;
  createdAt: string;
  rewardId: string;
  rewardTitle: string;
  category: RewardCategory;
  campaignId?: string | null;
  pointsUsed: number;
  valueInr: number;
  status: 'Fulfilled' | 'Processing' | 'Cancelled';
  timeAgo?: string;
}

export interface PointTransaction {
  id: string;
  employeeId: string;
  campaignId?: string | null;
  redemptionId?: string | null;
  type: 'allocation' | 'redemption' | 'adjustment';
  pointsDelta: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  department: Department;
  location: string;
  status: EmployeeStatus;
  joined: string;
  manager: string;
  avatarUrl?: string;
  availablePoints: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  recognitionsCount: number;
  redemptionsCount: number;
  engagementScore: number;
  preferences: string[];
  isDemo?: boolean;
  redemptionHistory: RedemptionRecord[];
  transactions?: PointTransaction[];
}

export interface RewardItem {
  id: string;
  title: string;
  category: RewardCategory;
  description: string;
  points: number;
  valueInr: number;
  stockQuantity: number;
  isAvailable: boolean;
  redemptionCount?: number;
  imageUrl: string;
  badge?: string;
  searchKeywords: string;
  isDemo?: boolean;
}

export type CampaignStatus = 'Active' | 'Near Cap' | 'Scheduled' | 'Completed' | 'Paused';

export interface Campaign {
  id: string;
  name: string;
  department: string;
  description?: string;
  budget: number;
  spent: number;
  redemptions: number;
  participantsCount: number;
  startDate: string;
  endDate: string;
  endDateLabel: string;
  status: CampaignStatus;
  badgeLabel?: string;
  roiScore?: number;
  isDemo?: boolean;
}

export interface AutomationExecution {
  id: string;
  ruleId: string;
  ruleTitle?: string;
  status: 'Success' | 'Failed';
  triggerType: 'Manual' | 'Scheduled' | 'Event';
  summary: string;
  affectedCount: number;
  errorLog?: string | null;
  payload?: Record<string, unknown> | null;
  executedAt: string;
}

export interface AutomationRule {
  id: string;
  ruleKey:
    | 'budget_monitoring'
    | 'expiry_alerts'
    | 'weekly_report'
    | 'engagement_monitoring'
    | 'recommendation_engine';
  title: string;
  subtitle: string;
  description: string;
  trigger: string;
  thresholdValue: number;
  secondaryThreshold?: number | null;
  lastExecuted: string;
  lastStatus: 'Success' | 'Failed' | 'Never';
  runCount: number;
  alertsDispatched: number;
  history: string;
  status: 'Active' | 'Paused';
  channel: string;
  iconKey: 'wallet' | 'calendar' | 'report' | 'sparkles' | 'users';
}

export type NotificationCategory =
  | 'budget_alert'
  | 'expiry_alert'
  | 'redemption'
  | 'engagement'
  | 'automation'
  | 'report';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  source: string;
  timeAndSource: string;
  createdAt: string;
  unread: boolean;
  type: 'warning' | 'schedule' | 'analytics' | 'redeem' | 'bolt';
  actionLabel: string;
  actionPage: NavPage;
  targetEmployeeId?: string;
}

export interface WorkspaceSettings {
  organizationName: string;
  pointRatioInr: number;
  pointRatioLabel: string;
  displayName: string;
  userRole: string;
  timezone: string;
  notifyBudgetThreshold: boolean;
  notifyExpiryDigest: boolean;
  notifyWeeklySummary: boolean;
  aiMinMatchScore: number;
  aiIncludeRationale: boolean;
  automationBudgetWarnPct: number;
  automationBudgetCritPct: number;
  automationExpiryDays: number;
  automationInactivePoints: number;
  automationCooldown: string;
  automationRequireApproval: boolean;
}

export interface AIRecommendationEntry {
  id?: string;
  rewardId: string;
  matchScore: number;
  algorithmScore?: number;
  whyFits: string;
  isAlternative?: boolean;
  generatedBy?: 'hybrid_gemini' | 'algorithmic';
  sent?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  chartData?: Array<{ label: string; value: number; color: 'teal' | 'violet' }>;
  chartTitle?: string;
  chartPeriod?: string;
  error?: boolean;
  createdAt?: string;
}

export interface ChatThread {
  id: string;
  title: string;
  createdAt?: string;
  messages: ChatMessage[];
}

export interface DashboardOverviewData {
  kpis: {
    totalEmployees: number;
    activeEmployees: number;
    totalRewards: number;
    availableRewards: number;
    categoriesCount: number;
    activeCampaigns: number;
    expiringSoonCampaigns: number;
    totalRedemptions: number;
    avgPointsPerRedemption: number;
    totalPointsDistributed: number;
    totalPointsRedeemed: number;
    pointsUtilizationPct: number;
    totalCampaignBudget: number;
    totalCampaignExpenditure: number;
    remainingBudget: number;
    budgetUtilizationPct: number;
    employeeEngagementRate: number;
    unusedPointsEmployeesCount: number;
  };
  monthlyTrends: Array<{
    month: string;
    redemptions: number;
    pointsRedeemed: number;
    pointsIssued: number;
    aiRecommended: number;
  }>;
  departmentEngagement: Array<{
    department: string;
    employeeCount: number;
    activeCount: number;
    engagementRate: number;
    redemptions: number;
    pointsRedeemed: number;
    pointsDistributed: number;
    utilizationPct: number;
  }>;
  categoryDistribution: Array<{
    category: string;
    count: number;
    sharePct: number;
    pointsRedeemed: number;
  }>;
  popularRewards: Array<{
    id: string;
    title: string;
    category: string;
    points: number;
    redemptionsCount: number;
    totalValueInr: number;
  }>;
  recentRedemptions: RedemptionRecord[];
  aiInsights: Array<{
    title: string;
    detail: string;
    severity: 'info' | 'warning' | 'opportunity';
  }>;
}

export interface AnalyticsResponse {
  range: '3m' | '6m' | '12m';
  department: string;
  kpis: {
    engagementRate: number;
    pointsUtilizationPct: number;
    avgRedemptionValueInr: number;
    unredeemedLiabilityInr: number;
    unredeemedPointsTotal: number;
    holdersCount: number;
    campaignRoiPct: number;
    totalRedemptions: number;
    totalPointsIssued: number;
    totalPointsRedeemed: number;
  };
  monthlySeries: Array<{
    label: string;
    issuedPoints: number;
    redeemedPoints: number;
    redemptionsCount: number;
  }>;
  departmentBreakdown: Array<{
    department: string;
    employees: number;
    engagementRate: number;
    redemptions: number;
    pointsDistributed: number;
    pointsRedeemed: number;
    utilizationPct: number;
    valueRedeemedInr: number;
  }>;
  rewardPopularity: Array<{
    rewardId: string;
    title: string;
    category: string;
    redemptions: number;
    pointsUsed: number;
    valueInr: number;
  }>;
  campaignRoi: Array<{
    campaignId: string;
    name: string;
    department: string;
    budget: number;
    spent: number;
    utilizationPct: number;
    redemptions: number;
    participants: number;
    roiIndex: number;
    status: string;
  }>;
}
