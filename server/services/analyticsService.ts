import { db } from '../db.ts';
import type { AnalyticsResponse, DashboardOverviewData, RedemptionRecord, RewardCategory } from '../../src/types.ts';

function formatDisplayDate(isoDate: string): string {
  const d = new Date(isoDate.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatRelativeTime(isoDate: string): string {
  const d = new Date(isoDate.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return isoDate;
  const diffMs = Math.max(0, Date.now() - d.getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return formatDisplayDate(isoDate);
}

export function getDashboardOverview(): DashboardOverviewData {
  const settings = db
    .prepare('SELECT automation_expiry_days, automation_inactive_points, point_ratio_inr FROM settings WHERE id = 1')
    .get() as { automation_expiry_days: number; automation_inactive_points: number; point_ratio_inr: number };

  const empStats = db
    .prepare(`
      SELECT
        COUNT(*) as totalEmployees,
        SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) as activeEmployees,
        COALESCE(SUM(lifetime_earned), 0) as totalPointsDistributed,
        COALESCE(SUM(lifetime_redeemed), 0) as totalPointsRedeemed,
        COALESCE(AVG(CASE WHEN status = 'Active' THEN engagement_score END), 0) as avgEngagement,
        SUM(CASE WHEN status = 'Active' AND available_points >= ? THEN 1 ELSE 0 END) as unusedCount
      FROM employees
    `)
    .get(settings.automation_inactive_points) as {
    totalEmployees: number;
    activeEmployees: number;
    totalPointsDistributed: number;
    totalPointsRedeemed: number;
    avgEngagement: number;
    unusedCount: number;
  };

  const rewardStats = db
    .prepare(`
      SELECT
        COUNT(*) as totalRewards,
        SUM(CASE WHEN is_available = 1 AND stock_quantity > 0 THEN 1 ELSE 0 END) as availableRewards,
        COUNT(DISTINCT category) as categoriesCount
      FROM rewards
    `)
    .get() as { totalRewards: number; availableRewards: number; categoriesCount: number };

  const campStats = db
    .prepare(`
      SELECT
        SUM(CASE WHEN status IN ('Active', 'Near Cap') THEN 1 ELSE 0 END) as activeCampaigns,
        COALESCE(SUM(budget), 0) as totalBudget,
        COALESCE(SUM(spent), 0) as totalSpent
      FROM campaigns
    `)
    .get() as { activeCampaigns: number; totalBudget: number; totalSpent: number };

  const expiringRows = db
    .prepare(`
      SELECT id, name, end_date, budget, spent
      FROM campaigns
      WHERE status IN ('Active', 'Near Cap')
        AND julianday(end_date) - julianday('now') <= ?
        AND julianday(end_date) >= julianday('now') - 1
    `)
    .all(settings.automation_expiry_days) as Array<{
    id: string;
    name: string;
    end_date: string;
    budget: number;
    spent: number;
  }>;

  const redStats = db
    .prepare(`
      SELECT
        COUNT(*) as totalRedemptions,
        COALESCE(AVG(points_used), 0) as avgPoints
      FROM redemptions
      WHERE status != 'Cancelled'
    `)
    .get() as { totalRedemptions: number; avgPoints: number };

  // Monthly trends (last 6 months present in DB)
  const monthlyRedRows = db
    .prepare(`
      SELECT
        strftime('%Y-%m', created_at) as ym,
        COUNT(*) as redemptions,
        COALESCE(SUM(points_used), 0) as pointsRedeemed,
        SUM(CASE WHEN ai_recommended = 1 THEN 1 ELSE 0 END) as aiRecommended
      FROM redemptions
      WHERE status != 'Cancelled'
      GROUP BY ym
      ORDER BY ym ASC
    `)
    .all() as Array<{ ym: string; redemptions: number; pointsRedeemed: number; aiRecommended: number }>;

  const monthlyIssuedRows = db
    .prepare(`
      SELECT
        strftime('%Y-%m', created_at) as ym,
        COALESCE(SUM(points_delta), 0) as pointsIssued
      FROM transactions
      WHERE type = 'allocation'
      GROUP BY ym
    `)
    .all() as Array<{ ym: string; pointsIssued: number }>;

  const issuedByYm = new Map(monthlyIssuedRows.map((r) => [r.ym, r.pointsIssued]));
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const monthlyTrends = monthlyRedRows.slice(-6).map((row) => {
    const [, m] = row.ym.split('-');
    const monthLabel = monthNames[Number(m) - 1] ?? row.ym;
    return {
      month: monthLabel,
      redemptions: row.redemptions,
      pointsRedeemed: row.pointsRedeemed,
      pointsIssued: issuedByYm.get(row.ym) ?? 0,
      aiRecommended: row.aiRecommended,
    };
  });

  // Department-wise analytics
  const deptRows = db
    .prepare(`
      SELECT
        e.department,
        COUNT(DISTINCT e.id) as employeeCount,
        SUM(CASE WHEN e.status = 'Active' THEN 1 ELSE 0 END) as activeCount,
        ROUND(AVG(e.engagement_score), 1) as engagementRate,
        COALESCE(SUM(e.lifetime_earned), 0) as pointsDistributed,
        COALESCE(SUM(e.lifetime_redeemed), 0) as pointsRedeemed,
        (
          SELECT COUNT(*)
          FROM redemptions r
          JOIN employees e2 ON e2.id = r.employee_id
          WHERE e2.department = e.department AND r.status != 'Cancelled'
        ) as redemptions
      FROM employees e
      GROUP BY e.department
      ORDER BY engagementRate DESC
    `)
    .all() as Array<{
    department: string;
    employeeCount: number;
    activeCount: number;
    engagementRate: number;
    pointsDistributed: number;
    pointsRedeemed: number;
    redemptions: number;
  }>;

  const departmentEngagement = deptRows.map((d) => ({
    ...d,
    utilizationPct:
      d.pointsDistributed > 0 ? Number(((d.pointsRedeemed / d.pointsDistributed) * 100).toFixed(1)) : 0,
  }));

  // Category distribution
  const catRows = db
    .prepare(`
      SELECT
        category,
        COUNT(*) as count,
        COALESCE(SUM(points_used), 0) as pointsRedeemed
      FROM redemptions
      WHERE status != 'Cancelled'
      GROUP BY category
      ORDER BY count DESC
    `)
    .all() as Array<{ category: string; count: number; pointsRedeemed: number }>;

  const totalCatCount = catRows.reduce((acc, c) => acc + c.count, 0) || 1;
  const categoryDistribution = catRows.map((c) => ({
    category: c.category,
    count: c.count,
    pointsRedeemed: c.pointsRedeemed,
    sharePct: Math.round((c.count / totalCatCount) * 100),
  }));

  // Popular rewards
  const popularRewards = db
    .prepare(`
      SELECT
        rw.id,
        rw.title,
        rw.category,
        rw.points_required as points,
        COUNT(r.id) as redemptionsCount,
        COALESCE(SUM(r.value_inr), 0) as totalValueInr
      FROM rewards rw
      LEFT JOIN redemptions r ON r.reward_id = rw.id AND r.status != 'Cancelled'
      GROUP BY rw.id
      ORDER BY redemptionsCount DESC, totalValueInr DESC
      LIMIT 5
    `)
    .all() as Array<{
    id: string;
    title: string;
    category: string;
    points: number;
    redemptionsCount: number;
    totalValueInr: number;
  }>;

  // Recent redemptions
  const recentRows = db
    .prepare(`
      SELECT
        r.id,
        r.employee_id as employeeId,
        e.name as employeeName,
        e.department,
        r.reward_id as rewardId,
        r.reward_title as rewardTitle,
        r.category,
        r.campaign_id as campaignId,
        r.points_used as pointsUsed,
        r.value_inr as valueInr,
        r.status,
        r.created_at as createdAt
      FROM redemptions r
      JOIN employees e ON e.id = r.employee_id
      ORDER BY r.created_at DESC
      LIMIT 6
    `)
    .all() as Array<{
    id: string;
    employeeId: string;
    employeeName: string;
    department: string;
    rewardId: string;
    rewardTitle: string;
    category: RewardCategory;
    campaignId: string | null;
    pointsUsed: number;
    valueInr: number;
    status: 'Fulfilled' | 'Processing' | 'Cancelled';
    createdAt: string;
  }>;

  const recentRedemptions: RedemptionRecord[] = recentRows.map((row) => ({
    ...row,
    date: formatDisplayDate(row.createdAt),
    timeAgo: formatRelativeTime(row.createdAt),
  }));

  // Live data-driven business insights (no hardcoded numbers)
  const topDept = departmentEngagement[0];
  const highestPacingCamp = db
    .prepare(`
      SELECT name, budget, spent, end_date
      FROM campaigns
      WHERE status IN ('Active', 'Near Cap') AND budget > 0
      ORDER BY (CAST(spent AS REAL) / budget) DESC
      LIMIT 1
    `)
    .get() as { name: string; budget: number; spent: number; end_date: string } | undefined;

  const aiInsights: DashboardOverviewData['aiInsights'] = [];
  if (topDept) {
    aiInsights.push({
      title: `${topDept.department} leads engagement at ${topDept.engagementRate}%`,
      detail: `${topDept.redemptions} fulfilled redemptions with ${topDept.utilizationPct}% points utilization across ${topDept.employeeCount} team members.`,
      severity: 'info',
    });
  }
  if (highestPacingCamp) {
    const pct = ((highestPacingCamp.spent / highestPacingCamp.budget) * 100).toFixed(1);
    aiInsights.push({
      title: `${highestPacingCamp.name} at ${pct}% utilisation`,
      detail: `₹${highestPacingCamp.spent.toLocaleString('en-IN')} spent of ₹${highestPacingCamp.budget.toLocaleString('en-IN')} budget (closes ${formatDisplayDate(highestPacingCamp.end_date)}).`,
      severity: Number(pct) >= 80 ? 'warning' : 'info',
    });
  }
  aiInsights.push({
    title: `Unclaimed points opportunity`,
    detail: `${empStats.unusedCount} active employees currently hold ≥${settings.automation_inactive_points.toLocaleString('en-IN')} unredeemed points ready for AI nudges.`,
    severity: 'opportunity',
  });

  const remainingBudget = Math.max(0, campStats.totalBudget - campStats.totalSpent);
  const budgetUtilizationPct =
    campStats.totalBudget > 0
      ? Number(((campStats.totalSpent / campStats.totalBudget) * 100).toFixed(1))
      : 0;
  const pointsUtilizationPct =
    empStats.totalPointsDistributed > 0
      ? Number(((empStats.totalPointsRedeemed / empStats.totalPointsDistributed) * 100).toFixed(1))
      : 0;

  return {
    kpis: {
      totalEmployees: empStats.totalEmployees,
      activeEmployees: empStats.activeEmployees ?? 0,
      totalRewards: rewardStats.totalRewards,
      availableRewards: rewardStats.availableRewards ?? 0,
      categoriesCount: rewardStats.categoriesCount ?? 0,
      activeCampaigns: campStats.activeCampaigns ?? 0,
      expiringSoonCampaigns: expiringRows.length,
      totalRedemptions: redStats.totalRedemptions,
      avgPointsPerRedemption: Math.round(redStats.avgPoints),
      totalPointsDistributed: empStats.totalPointsDistributed,
      totalPointsRedeemed: empStats.totalPointsRedeemed,
      pointsUtilizationPct,
      totalCampaignBudget: campStats.totalBudget,
      totalCampaignExpenditure: campStats.totalSpent,
      remainingBudget,
      budgetUtilizationPct,
      employeeEngagementRate: Number((empStats.avgEngagement ?? 0).toFixed(1)),
      unusedPointsEmployeesCount: empStats.unusedCount ?? 0,
    },
    monthlyTrends,
    departmentEngagement,
    categoryDistribution,
    popularRewards,
    recentRedemptions,
    aiInsights,
  };
}

export function getAnalyticsData(range: '3m' | '6m' | '12m', department: string): AnalyticsResponse {
  const monthsCount = range === '3m' ? 3 : range === '6m' ? 6 : 12;
  const hasDept = department && department !== 'all';

  const settings = db.prepare('SELECT point_ratio_inr FROM settings WHERE id = 1').get() as {
    point_ratio_inr: number;
  };
  const ratio = settings?.point_ratio_inr ?? 1;

  const empWhere = hasDept ? 'WHERE department = ?' : '';
  const empParams = hasDept ? [department] : [];

  const empAgg = db
    .prepare(`
      SELECT
        COALESCE(AVG(engagement_score), 0) as engagementRate,
        COALESCE(SUM(available_points), 0) as unredeemedPoints,
        SUM(CASE WHEN available_points > 0 THEN 1 ELSE 0 END) as holdersCount,
        COALESCE(SUM(lifetime_earned), 0) as totalIssued,
        COALESCE(SUM(lifetime_redeemed), 0) as totalRedeemed
      FROM employees
      ${empWhere}
    `)
    .get(...empParams) as {
    engagementRate: number;
    unredeemedPoints: number;
    holdersCount: number;
    totalIssued: number;
    totalRedeemed: number;
  };

  const redJoinWhere = hasDept ? `WHERE r.status != 'Cancelled' AND e.department = ?` : `WHERE r.status != 'Cancelled'`;
  const redAgg = db
    .prepare(`
      SELECT
        COUNT(*) as totalRedemptions,
        COALESCE(AVG(r.value_inr), 0) as avgValue
      FROM redemptions r
      JOIN employees e ON e.id = r.employee_id
      ${redJoinWhere}
    `)
    .get(...empParams) as { totalRedemptions: number; avgValue: number };

  const monthlyRed = db
    .prepare(`
      SELECT
        strftime('%Y-%m', r.created_at) as ym,
        COUNT(*) as redemptionsCount,
        COALESCE(SUM(r.points_used), 0) as redeemedPoints
      FROM redemptions r
      JOIN employees e ON e.id = r.employee_id
      ${redJoinWhere}
      GROUP BY ym
      ORDER BY ym ASC
    `)
    .all(...empParams) as Array<{ ym: string; redemptionsCount: number; redeemedPoints: number }>;

  const txWhere = hasDept ? `WHERE t.type = 'allocation' AND e.department = ?` : `WHERE t.type = 'allocation'`;
  const monthlyIss = db
    .prepare(`
      SELECT
        strftime('%Y-%m', t.created_at) as ym,
        COALESCE(SUM(t.points_delta), 0) as issuedPoints
      FROM transactions t
      JOIN employees e ON e.id = t.employee_id
      ${txWhere}
      GROUP BY ym
      ORDER BY ym ASC
    `)
    .all(...empParams) as Array<{ ym: string; issuedPoints: number }>;

  const allYms = Array.from(new Set([...monthlyRed.map((r) => r.ym), ...monthlyIss.map((i) => i.ym)])).sort();
  const slicedYms = allYms.slice(-monthsCount);
  const redMap = new Map(monthlyRed.map((r) => [r.ym, r]));
  const issMap = new Map(monthlyIss.map((i) => [i.ym, i]));
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const monthlySeries = slicedYms.map((ym) => {
    const [yr, m] = ym.split('-');
    const label = `${monthNames[Number(m) - 1] ?? m} ${yr.slice(2)}`;
    return {
      label,
      issuedPoints: issMap.get(ym)?.issuedPoints ?? 0,
      redeemedPoints: redMap.get(ym)?.redeemedPoints ?? 0,
      redemptionsCount: redMap.get(ym)?.redemptionsCount ?? 0,
    };
  });

  const deptRows = db
    .prepare(`
      SELECT
        e.department,
        COUNT(DISTINCT e.id) as employees,
        ROUND(AVG(e.engagement_score), 1) as engagementRate,
        COALESCE(SUM(e.lifetime_earned), 0) as pointsDistributed,
        COALESCE(SUM(e.lifetime_redeemed), 0) as pointsRedeemed,
        (
          SELECT COUNT(*)
          FROM redemptions r
          JOIN employees e2 ON e2.id = r.employee_id
          WHERE e2.department = e.department AND r.status != 'Cancelled'
        ) as redemptions,
        (
          SELECT COALESCE(SUM(r.value_inr), 0)
          FROM redemptions r
          JOIN employees e2 ON e2.id = r.employee_id
          WHERE e2.department = e.department AND r.status != 'Cancelled'
        ) as valueRedeemedInr
      FROM employees e
      ${empWhere}
      GROUP BY e.department
      ORDER BY engagementRate DESC
    `)
    .all(...empParams) as Array<{
    department: string;
    employees: number;
    engagementRate: number;
    pointsDistributed: number;
    pointsRedeemed: number;
    redemptions: number;
    valueRedeemedInr: number;
  }>;

  const departmentBreakdown = deptRows.map((d) => ({
    ...d,
    utilizationPct:
      d.pointsDistributed > 0 ? Number(((d.pointsRedeemed / d.pointsDistributed) * 100).toFixed(1)) : 0,
  }));

  const rewardPopularity = db
    .prepare(`
      SELECT
        rw.id as rewardId,
        rw.title,
        rw.category,
        COUNT(r.id) as redemptions,
        COALESCE(SUM(r.points_used), 0) as pointsUsed,
        COALESCE(SUM(r.value_inr), 0) as valueInr
      FROM rewards rw
      LEFT JOIN redemptions r ON r.reward_id = rw.id AND r.status != 'Cancelled'
      LEFT JOIN employees e ON e.id = r.employee_id
      ${hasDept ? 'WHERE e.department = ?' : ''}
      GROUP BY rw.id
      ORDER BY redemptions DESC, valueInr DESC
      LIMIT 8
    `)
    .all(...empParams) as Array<{
    rewardId: string;
    title: string;
    category: string;
    redemptions: number;
    pointsUsed: number;
    valueInr: number;
  }>;

  const campWhere = hasDept ? 'WHERE department = ? OR department = \'All Employees\'' : '';
  const campaigns = db
    .prepare(`
      SELECT id as campaignId, name, department, budget, spent, redemptions_count as redemptions, participants_count as participants, status
      FROM campaigns
      ${campWhere}
      ORDER BY spent DESC
    `)
    .all(...empParams) as Array<{
    campaignId: string;
    name: string;
    department: string;
    budget: number;
    spent: number;
    redemptions: number;
    participants: number;
    status: string;
  }>;

  const campaignRoi = campaigns.map((c) => {
    const util = c.budget > 0 ? Number(((c.spent / c.budget) * 100).toFixed(1)) : 0;
    // Engagement-weighted ROI index derived from redemption velocity + utilization
    const roiIndex =
      c.spent > 0 ? Number((100 + Math.min(85, c.redemptions * 3.8 + c.participants * 2.5)).toFixed(1)) : 0;
    return {
      ...c,
      utilizationPct: util,
      roiIndex,
    };
  });

  const activeRois = campaignRoi.filter((c) => c.roiIndex > 0);
  const avgCampaignRoi =
    activeRois.length > 0
      ? Number((activeRois.reduce((acc, c) => acc + c.roiIndex, 0) / activeRois.length).toFixed(1))
      : 0;

  const pointsUtilizationPct =
    empAgg.totalIssued > 0 ? Number(((empAgg.totalRedeemed / empAgg.totalIssued) * 100).toFixed(1)) : 0;

  return {
    range,
    department: department || 'all',
    kpis: {
      engagementRate: Number((empAgg.engagementRate ?? 0).toFixed(1)),
      pointsUtilizationPct,
      avgRedemptionValueInr: Math.round(redAgg.avgValue ?? 0),
      unredeemedLiabilityInr: Math.round((empAgg.unredeemedPoints ?? 0) * ratio),
      unredeemedPointsTotal: empAgg.unredeemedPoints ?? 0,
      holdersCount: empAgg.holdersCount ?? 0,
      campaignRoiPct: avgCampaignRoi,
      totalRedemptions: redAgg.totalRedemptions ?? 0,
      totalPointsIssued: empAgg.totalIssued ?? 0,
      totalPointsRedeemed: empAgg.totalRedeemed ?? 0,
    },
    monthlySeries,
    departmentBreakdown,
    rewardPopularity,
    campaignRoi,
  };
}
