import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../api/client';
import { useRewardIQ } from '../context/RewardIQContext';
import { ALL_DEPARTMENTS } from '../types';
import type { AnalyticsResponse } from '../types';
import { formatInr, formatNumber, formatPoints } from '../utils/format';

type RangeKey = '3m' | '6m' | '12m';

export function AnalyticsPage() {
  const { employees } = useRewardIQ();
  const [range, setRange] = useState<RangeKey>('6m');
  const [department, setDepartment] = useState<string>('all');
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const departmentOptions = Array.from(
    new Set([...ALL_DEPARTMENTS, ...employees.map((e) => e.department)])
  ).sort((a, b) => a.localeCompare(b));

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<AnalyticsResponse>(
      `/api/analytics?range=${encodeURIComponent(range)}&department=${encodeURIComponent(department)}`
    )
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range, department]);

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[24px] leading-8 font-semibold tracking-tight text-light-on-surface">
            Business &amp; Loyalty Analytics
          </h1>
          <p className="text-[14px] text-light-on-surface-variant">
            Interactive programme ROI, points utilization, reward popularity, and departmental performance from live SQLite records.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface"
          >
            <option value="all">All Departments ({departmentOptions.length})</option>
            {departmentOptions.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
          <select
            aria-label="Timeframe"
            value={range}
            onChange={(e) => setRange(e.target.value as RangeKey)}
            className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-[14px] text-light-on-surface"
          >
            <option value="3m">Last 3 Months</option>
            <option value="6m">Last 6 Months</option>
            <option value="12m">Full 12 Months</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="bg-light-error-container text-light-on-error-container rounded-xl px-4 py-3 text-[13px]">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-10 text-center text-[14px] text-light-on-surface-variant">
          Aggregating live analytics...
        </div>
      ) : data ? (
        <>
          {/* Analytics KPI Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm">
              <p className="text-[12px] font-medium text-light-on-surface-variant">
                Engagement Rate
              </p>
              <p className="text-[24px] leading-8 font-semibold text-light-primary tabular-nums mt-1">
                {data.kpis.engagementRate.toFixed(1)}%
              </p>
              <p className="text-[12px] text-light-outline mt-1 tabular-nums">
                {formatNumber(data.kpis.totalRedemptions)} fulfilled redemptions
              </p>
            </article>
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm">
              <p className="text-[12px] font-medium text-light-on-surface-variant">
                Points Utilization
              </p>
              <p className="text-[24px] leading-8 font-semibold text-light-on-surface tabular-nums mt-1">
                {data.kpis.pointsUtilizationPct.toFixed(1)}%
              </p>
              <p className="text-[12px] text-light-success mt-1 tabular-nums">
                {formatPoints(data.kpis.totalPointsRedeemed)} / {formatPoints(data.kpis.totalPointsIssued)}
              </p>
            </article>
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm">
              <p className="text-[12px] font-medium text-light-on-surface-variant">
                Unredeemed Liability
              </p>
              <p className="text-[24px] leading-8 font-semibold text-light-on-surface tabular-nums mt-1">
                {formatInr(data.kpis.unredeemedLiabilityInr)}
              </p>
              <p className="text-[12px] text-light-outline mt-1 tabular-nums">
                {formatPoints(data.kpis.unredeemedPointsTotal)} across {data.kpis.holdersCount} employees
              </p>
            </article>
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm">
              <p className="text-[12px] font-medium text-light-on-surface-variant">
                Campaign ROI Index
              </p>
              <p className="text-[24px] leading-8 font-semibold text-light-secondary tabular-nums mt-1">
                {data.kpis.campaignRoiPct.toFixed(1)}%
              </p>
              <p className="text-[12px] text-light-outline mt-1 tabular-nums">
                Avg. redemption value {formatInr(data.kpis.avgRedemptionValueInr)}
              </p>
            </article>
          </section>

          {/* Monthly Points Issued vs Redeemed Grouped BarChart (Recharts) */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-light-on-surface">
                  Monthly Points Issued vs. Points Redeemed
                </h2>
                <p className="text-[12px] text-light-on-surface-variant">
                  Comparison of recognition points distributed (violet) vs. points redeemed (teal)
                </p>
              </div>
            </div>

            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlySeries} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101828',
                      borderColor: '#1D2939',
                      borderRadius: '8px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="issuedPoints" name="Points Issued" fill="#7C3AED" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="redeemedPoints" name="Points Redeemed" fill="#14B8A6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Reward Popularity + Campaign ROI Charts */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <article className="lg:col-span-6 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
              <div>
                <h2 className="text-[16px] font-semibold text-light-on-surface">
                  Reward Popularity
                </h2>
                <p className="text-[12px] text-light-on-surface-variant">
                  Redemptions count across top catalogue items
                </p>
              </div>
              <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.rewardPopularity.slice(0, 6)}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fill: '#64748B', fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="title"
                      width={150}
                      tick={{ fill: '#0F172A', fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#101828',
                        borderColor: '#1D2939',
                        borderRadius: '8px',
                        color: '#FFFFFF',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="redemptions" name="Redemptions" fill="#14B8A6" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="lg:col-span-6 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
              <div>
                <h2 className="text-[16px] font-semibold text-light-on-surface">
                  Campaign Budget Utilisation &amp; ROI
                </h2>
                <p className="text-[12px] text-light-on-surface-variant">
                  Utilisation percentage and engagement-weighted ROI index
                </p>
              </div>
              <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.campaignRoi} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
                    <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#64748B', fontSize: 10 }}
                      tickFormatter={(v: string) => (v.length > 14 ? `${v.slice(0, 12)}…` : v)}
                    />
                    <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#101828',
                        borderColor: '#1D2939',
                        borderRadius: '8px',
                        color: '#FFFFFF',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="utilizationPct" name="Utilisation %" fill="#00685F" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="roiIndex" name="ROI Index" fill="#7C3AED" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          </section>

          {/* Departmental Breakdown Table */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-light-outline-variant">
              <h2 className="text-[16px] font-semibold text-light-on-surface">
                Department Engagement &amp; Efficiency Breakdown
              </h2>
              <p className="text-[12px] text-light-on-surface-variant">
                Live participation, points utilization, and redeemed INR value across teams
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                      Department
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                      Employees
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                      Engagement Rate
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                      Points Utilization
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                      Redemptions
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                      Value Redeemed
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {data.departmentBreakdown.map((dept) => (
                    <tr key={dept.department} className="hover:bg-light-surface-container-low">
                      <td className="px-4 py-3.5 text-[14px] font-medium text-light-on-surface">
                        {dept.department}
                      </td>
                      <td className="px-4 py-3.5 text-[14px] tabular-nums text-light-on-surface">
                        {dept.employees}
                      </td>
                      <td className="px-4 py-3.5 text-[14px] tabular-nums text-light-primary font-semibold">
                        {dept.engagementRate}%
                      </td>
                      <td className="px-4 py-3.5 text-[14px] tabular-nums text-light-on-surface">
                        {dept.utilizationPct}%
                      </td>
                      <td className="px-4 py-3.5 text-[14px] tabular-nums text-light-on-surface">
                        {formatNumber(dept.redemptions)}
                      </td>
                      <td className="px-4 py-3.5 text-[14px] tabular-nums text-light-on-surface">
                        {formatInr(dept.valueRedeemedInr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </>
  );
}
