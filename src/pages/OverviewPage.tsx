import React from 'react';
import {
  Activity,
  BadgeCheck,
  Coins,
  Download,
  Gift,
  Megaphone,
  MessageSquare,
  PieChart as PieChartIcon,
  Plus,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useRewardIQ } from '../context/RewardIQContext';
import { formatInr, formatNumber, formatPoints } from '../utils/format';

const DONUT_COLORS = ['#14B8A6', '#7C3AED', '#00685F', '#924628', '#64748B'];

export function OverviewPage() {
  const { navigate, overview, campaigns, showToast } = useRewardIQ();

  if (!overview) {
    return (
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-8 text-center text-[14px] text-light-on-surface-variant">
        Loading live executive overview metrics...
      </div>
    );
  }

  const { kpis, monthlyTrends, departmentEngagement, categoryDistribution, popularRewards, recentRedemptions, aiInsights } =
    overview;

  const handleExportCsv = () => {
    const header = [
      'Campaign Name',
      'Department',
      'Budget (INR)',
      'Spent (INR)',
      'Remaining (INR)',
      'Utilisation %',
      'Redemptions',
      'Status',
    ];
    const rows = campaigns.map((c) => {
      const rem = Math.max(0, c.budget - c.spent);
      const util = c.budget > 0 ? ((c.spent / c.budget) * 100).toFixed(1) : '0.0';
      return [c.name, c.department, c.budget, c.spent, rem, `${util}%`, c.redemptions, c.status];
    });
    const csv = [header, ...rows]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rewardiq-executive-summary.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Dashboard report exported as CSV');
  };

  return (
    <>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] leading-8 font-semibold tracking-tight text-light-on-surface">
              Executive Overview
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container text-[11px] font-semibold">
              Synthetic Demo Dataset
            </span>
          </div>
          <p className="text-[14px] text-light-on-surface-variant">
            Real-time employee recognition, campaign pacing, and AI-surfaced rewards intelligence.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low text-[14px] font-medium transition-colors shadow-sm whitespace-nowrap"
          >
            <Download className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Export Summary</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('campaigns', { openCreateCampaign: true })}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary text-light-on-primary hover:opacity-95 text-[14px] font-medium transition-opacity shadow-sm whitespace-nowrap"
          >
            <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>New Campaign</span>
          </button>
        </div>
      </div>

      {/* 8 Live Database KPI Cards */}
      <section
        aria-label="Key performance indicators"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {/* 1. Total Employees */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant">
              Total Employees
            </span>
            <span className="w-8 h-8 rounded-lg bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
              <Users className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[24px] leading-8 font-semibold text-light-on-surface tabular-nums">
              {formatNumber(kpis.totalEmployees)}
            </p>
            <span className="px-2 py-0.5 rounded-full bg-light-success-container text-light-on-success-container text-[11px] font-semibold tabular-nums">
              {kpis.activeEmployees} Active
            </span>
          </div>
          <p className="text-[12px] text-light-outline tabular-nums">
            {kpis.totalEmployees > 0
              ? `${Math.round((kpis.activeEmployees / kpis.totalEmployees) * 100)}% active in portal`
              : 'No employees yet'}
          </p>
        </article>

        {/* 2. Total Rewards */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant">
              Total Rewards
            </span>
            <span className="w-8 h-8 rounded-lg bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
              <Gift className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[24px] leading-8 font-semibold text-light-on-surface tabular-nums">
              {formatNumber(kpis.totalRewards)}
            </p>
            <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[11px] font-semibold tabular-nums">
              {kpis.categoriesCount} Categories
            </span>
          </div>
          <p className="text-[12px] text-light-outline tabular-nums">
            {kpis.availableRewards} rewards currently in stock
          </p>
        </article>

        {/* 3. Active Campaigns */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant">
              Active Campaigns
            </span>
            <span className="w-8 h-8 rounded-lg bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
              <Megaphone className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[24px] leading-8 font-semibold text-light-on-surface tabular-nums">
              {formatNumber(kpis.activeCampaigns)}
            </p>
            <span className="px-2 py-0.5 rounded-full bg-light-warning-container text-light-on-warning-container text-[11px] font-semibold tabular-nums">
              {kpis.expiringSoonCampaigns} Expiring Soon
            </span>
          </div>
          <p className="text-[12px] text-light-outline tabular-nums">
            {campaigns.length} total campaigns tracked
          </p>
        </article>

        {/* 4. Total Redemptions */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant">
              Total Redemptions
            </span>
            <span className="w-8 h-8 rounded-lg bg-light-success-container text-light-on-success-container flex items-center justify-center">
              <BadgeCheck className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[24px] leading-8 font-semibold text-light-on-surface tabular-nums">
              {formatNumber(kpis.totalRedemptions)}
            </p>
            <span className="px-2 py-0.5 rounded-full bg-light-success-container text-light-on-success-container text-[11px] font-semibold tabular-nums">
              {kpis.pointsUtilizationPct}% Utilised
            </span>
          </div>
          <p className="text-[12px] text-light-outline tabular-nums">
            Avg. {formatPoints(kpis.avgPointsPerRedemption)} per redemption
          </p>
        </article>

        {/* 5. Total Points Distributed */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant">
              Points Distributed
            </span>
            <span className="w-8 h-8 rounded-lg bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
              <Coins className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[22px] leading-8 font-semibold text-light-on-surface tabular-nums">
              {formatPoints(kpis.totalPointsDistributed)}
            </p>
          </div>
          <p className="text-[12px] text-light-outline tabular-nums">
            {formatPoints(kpis.totalPointsRedeemed)} redeemed lifetime
          </p>
        </article>

        {/* 6. Total Campaign Budget */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant">
              Total Campaign Budget
            </span>
            <span className="w-8 h-8 rounded-lg bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
              <Wallet className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[22px] leading-8 font-semibold text-light-on-surface tabular-nums">
              {formatInr(kpis.totalCampaignBudget)}
            </p>
          </div>
          <p className="text-[12px] text-light-outline tabular-nums">
            {formatInr(kpis.remainingBudget)} remaining runway
          </p>
        </article>

        {/* 7. Campaign Expenditure & Utilisation */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant">
              Campaign Expenditure
            </span>
            <span className="w-8 h-8 rounded-lg bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
              <PieChartIcon className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[22px] leading-8 font-semibold text-light-on-surface tabular-nums">
              {formatInr(kpis.totalCampaignExpenditure)}
            </p>
            <span className="px-2 py-0.5 rounded-full bg-light-success-container text-light-on-success-container text-[11px] font-semibold tabular-nums">
              {kpis.budgetUtilizationPct.toFixed(1)}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden">
            <div
              className="h-full bg-brand-teal rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, kpis.budgetUtilizationPct)}%` }}
            />
          </div>
        </article>

        {/* 8. Employee Engagement Rate */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant">
              Employee Engagement
            </span>
            <span className="w-8 h-8 rounded-lg bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
              <Activity className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[24px] leading-8 font-semibold text-light-primary tabular-nums">
              {kpis.employeeEngagementRate.toFixed(1)}%
            </p>
            <span className="px-2 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container text-[11px] font-semibold">
              Org Avg
            </span>
          </div>
          <p className="text-[12px] text-light-outline tabular-nums">
            {kpis.unusedPointsEmployeesCount} active staff with high unused pts
          </p>
        </article>
      </section>

      {/* Charts Row: Monthly Redemption Trends (Recharts) + AI Business Insights Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <article className="lg:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-light-on-surface">
                Redemption Trends
              </h2>
              <p className="text-[12px] text-light-on-surface-variant">
                Monthly redemptions vs. AI-recommended redemptions (live database records)
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-semibold">
              <span className="flex items-center gap-1.5 text-light-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-teal" />
                Total Redemptions
              </span>
              <span className="flex items-center gap-1.5 text-light-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-violet" />
                AI-Recommended
              </span>
            </div>
          </div>

          <div className="w-full h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrends} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="overviewTealGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#14B8A6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101828',
                    borderColor: '#1D2939',
                    borderRadius: '8px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="redemptions"
                  name="Total Redemptions"
                  stroke="#14B8A6"
                  strokeWidth={2.5}
                  fill="url(#overviewTealGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="aiRecommended"
                  name="AI-Recommended"
                  stroke="#7C3AED"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        {/* AI-Generated Business Insights Panel */}
        <article className="lg:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
                  <Sparkles className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
                <h2 className="text-[16px] font-semibold text-light-on-surface">
                  AI Business Insights
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[11px] font-semibold">
                Live Data
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {aiInsights.map((insight) => (
                <div
                  key={insight.title}
                  className="p-3.5 rounded-lg bg-light-surface border border-light-outline-variant flex flex-col gap-1"
                >
                  <p className="text-[12px] font-semibold text-light-on-surface">{insight.title}</p>
                  <p className="text-[12px] text-light-on-surface-variant">{insight.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('ai-assistant')}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-light-secondary text-light-on-secondary hover:opacity-95 text-[12px] font-medium transition-opacity"
          >
            <MessageSquare className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Ask AI Assistant</span>
          </button>
        </article>
      </section>

      {/* Second Charts Row: Department Engagement + Reward Category Distribution */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <article className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-light-on-surface">
                Department-wise Engagement
              </h2>
              <p className="text-[12px] text-light-on-surface-variant">
                Engagement score, redemptions, and points utilization by department
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('analytics')}
              className="text-[12px] font-medium text-light-primary hover:underline whitespace-nowrap"
            >
              View breakdown
            </button>
          </div>
          <div className="flex flex-col gap-3 max-h-[340px] overflow-y-auto pr-1">
            {departmentEngagement.map((item, idx) => {
              const barColor =
                idx < 3 ? 'bg-brand-teal' : idx < 7 ? 'bg-brand-violet' : 'bg-light-outline';
              return (
                <div key={item.department} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-[12px] font-medium">
                    <span className="text-light-on-surface truncate">
                      {item.department}{' '}
                      <span className="text-light-outline font-normal">({item.employeeCount} staff)</span>
                    </span>
                    <span className="text-light-on-surface tabular-nums shrink-0">
                      {item.engagementRate}% ({item.redemptions} red. · {item.utilizationPct}% used)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${Math.min(100, item.engagementRate)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        {/* Reward Category Distribution (Recharts PieChart) */}
        <article className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div>
            <h2 className="text-[16px] font-semibold text-light-on-surface">
              Reward Category Distribution
            </h2>
            <p className="text-[12px] text-light-on-surface-variant">
              Share of {formatNumber(kpis.totalRedemptions)} fulfilled redemptions across catalogue
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="w-40 h-40 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryDistribution}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={66}
                    paddingAngle={2}
                  >
                    {categoryDistribution.map((entry, idx) => (
                      <Cell key={entry.category} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101828',
                      borderColor: '#1D2939',
                      borderRadius: '8px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <ul className="flex-1 w-full flex flex-col gap-2 text-[12px]">
              {categoryDistribution.map((cat, idx) => (
                <li key={cat.category} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-light-on-surface truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                    />
                    <span className="truncate">{cat.category}</span>
                  </span>
                  <span className="font-medium tabular-nums shrink-0">
                    {cat.sharePct}% ({cat.count})
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </article>
      </section>

      {/* Popular Rewards Strip */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold text-light-on-surface">Popular Rewards</h2>
            <p className="text-[12px] text-light-on-surface-variant">
              Most frequently redeemed items ranked by real employee activity
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('rewards-catalogue')}
            className="text-[12px] font-medium text-light-primary hover:underline whitespace-nowrap"
          >
            Browse catalogue
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {popularRewards.map((rw, idx) => (
            <div
              key={rw.id}
              onClick={() => navigate('rewards-catalogue')}
              className="p-3.5 rounded-lg bg-light-surface border border-light-outline-variant hover:border-light-primary/40 transition-colors cursor-pointer flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-[11px] font-semibold text-light-primary">#{idx + 1}</span>
                  <span className="text-[11px] text-light-outline tabular-nums">
                    {formatPoints(rw.points)}
                  </span>
                </div>
                <p className="text-[13px] font-semibold text-light-on-surface line-clamp-2">
                  {rw.title}
                </p>
                <p className="text-[11px] text-light-on-surface-variant mt-0.5">{rw.category}</p>
              </div>
              <div className="pt-2 border-t border-light-outline-variant flex items-center justify-between text-[11px] tabular-nums">
                <span className="font-semibold text-light-on-surface">{rw.redemptionsCount} redeemed</span>
                <span className="text-light-outline">{formatInr(rw.totalValueInr)}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Row: Campaign Performance Table + Recent Redemption Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <article className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-light-outline-variant flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-light-on-surface">
                Campaign Performance
              </h2>
              <p className="text-[12px] text-light-on-surface-variant">
                Live budget pacing across active recognition &amp; incentive campaigns
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('campaigns')}
              className="text-[12px] font-medium text-light-primary hover:underline whitespace-nowrap"
            >
              Manage all
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                    Campaign
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                    Budget
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                    Utilisation
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {campaigns.slice(0, 5).map((camp) => {
                  const util = camp.budget > 0 ? (camp.spent / camp.budget) * 100 : 0;
                  const pillClass =
                    camp.status === 'Active'
                      ? 'bg-light-success-container text-light-on-success-container'
                      : camp.status === 'Near Cap'
                      ? 'bg-light-warning-container text-light-on-warning-container'
                      : 'bg-light-secondary-container text-light-on-secondary-container';
                  return (
                    <tr
                      key={camp.id}
                      onClick={() => navigate('campaigns')}
                      className="hover:bg-light-surface-container-low transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3.5 text-[14px] font-medium text-light-on-surface">
                        {camp.name}
                      </td>
                      <td className="px-4 py-3.5 text-[14px] text-light-on-surface tabular-nums">
                        {formatInr(camp.budget)}
                      </td>
                      <td className="px-4 py-3.5 text-[14px] text-light-on-surface tabular-nums">
                        {util.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${pillClass}`}>
                          {camp.badgeLabel ?? camp.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>

        {/* Recent Redemption Activity */}
        <article className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-light-on-surface">
                Recent Redemptions
              </h2>
              <p className="text-[12px] text-light-on-surface-variant">
                Latest employee reward activity from database
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('employees')}
              className="text-[12px] font-medium text-light-primary hover:underline whitespace-nowrap"
            >
              All employees
            </button>
          </div>
          <ul className="divide-y divide-light-outline-variant">
            {recentRedemptions.map((item) => (
              <li
                key={item.id}
                onClick={() => navigate('employee-detail', { employeeId: item.employeeId })}
                className="py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-light-surface-container-low/60 px-1 rounded transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-light-on-surface truncate">
                    {item.employeeName} · {item.department}
                  </p>
                  <p className="text-[12px] text-light-on-surface-variant truncate">
                    {item.rewardTitle}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[12px] font-semibold text-light-primary tabular-nums">
                    -{formatPoints(item.pointsUsed)}
                  </p>
                  <p className="text-[12px] text-light-outline">{item.timeAgo}</p>
                </div>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </>
  );
}
