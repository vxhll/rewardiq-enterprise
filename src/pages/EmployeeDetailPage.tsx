import React, { useEffect, useState } from 'react';
import { PlusCircle, Sparkles, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import { ResilientImage } from '../components/ResilientImage';
import { useRewardIQ } from '../context/RewardIQContext';
import type { Employee } from '../types';
import { formatInr, formatPoints } from '../utils/format';

export function EmployeeDetailPage() {
  const { employees, campaigns, selectedEmployeeId, navigate, allocatePoints } = useRewardIQ();
  const [detail, setDetail] = useState<Employee | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [activeTab, setActiveTab] = useState<'redemptions' | 'transactions'>('redemptions');
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantPoints, setGrantPoints] = useState('1000');
  const [grantCampaignId, setGrantCampaignId] = useState(campaigns[0]?.id ?? 'camp-1');

  const targetId = selectedEmployeeId || employees[0]?.id || 'EMP-1042';

  useEffect(() => {
    let active = true;
    setLoadingDetail(true);
    apiRequest<{ employee: Employee }>(`/api/employees/${encodeURIComponent(targetId)}`)
      .then((res) => {
        if (active) setDetail(res.employee);
      })
      .catch(() => {
        if (active) {
          setDetail(employees.find((e) => e.id === targetId) ?? employees[0] ?? null);
        }
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });
    return () => {
      active = false;
    };
  }, [targetId, employees]);

  const employee = detail ?? employees.find((e) => e.id === targetId) ?? employees[0];
  if (!employee) return null;

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    const pts = parseInt(grantPoints, 10);
    if (!Number.isFinite(pts) || pts < 50) return;
    await allocatePoints(employee.id, pts, grantCampaignId);
    const refreshed = await apiRequest<{ employee: Employee }>(`/api/employees/${encodeURIComponent(employee.id)}`);
    setDetail(refreshed.employee);
    setGrantOpen(false);
  };

  const statusPill =
    employee.status === 'Active'
      ? 'bg-light-success-container text-light-on-success-container'
      : employee.status === 'On Leave'
      ? 'bg-light-warning-container text-light-on-warning-container'
      : 'bg-light-surface-container-low text-light-on-surface-variant';

  return (
    <>
      {/* Employee Profile Header Card */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <ResilientImage
            src={employee.avatarUrl}
            alt={employee.name}
            fallbackType="avatar"
            fallbackLabel={employee.name}
            className="w-16 h-16 rounded-full object-cover border border-light-outline-variant text-[18px] shrink-0"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[24px] leading-8 font-semibold text-light-on-surface">
                {employee.name}
              </h1>
              <span className="px-2 py-0.5 rounded bg-light-surface-container-low font-mono text-[12px] text-light-on-surface-variant">
                {employee.id}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${statusPill}`}>
                {employee.status}
              </span>
            </div>
            <p className="text-[14px] text-light-on-surface-variant">
              {employee.role} · {employee.department} · {employee.location}
            </p>
            <p className="text-[12px] text-light-outline">
              {employee.email} · Joined {employee.joined} · Manager: {employee.manager}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-lg bg-light-primary-container text-light-on-primary-container">
            <p className="text-[11px] font-semibold">Available Balance</p>
            <p className="text-[20px] leading-7 font-semibold tabular-nums">
              {formatPoints(employee.availablePoints)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setGrantCampaignId(campaigns[0]?.id ?? 'camp-1');
              setGrantOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-[14px] font-medium text-light-on-surface whitespace-nowrap"
          >
            <PlusCircle className="w-[18px] h-[18px] text-light-primary" aria-hidden="true" />
            <span>Grant Points</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('ai-recommendations', { employeeId: employee.id })}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-secondary text-light-on-secondary hover:opacity-95 text-[14px] font-medium transition-opacity whitespace-nowrap"
          >
            <Sparkles className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>AI Recommend</span>
          </button>
        </div>
      </section>

      {/* Preferences, Engagement & Recognition Summary */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-2">
          <h2 className="text-[14px] font-semibold text-light-on-surface">Reward Preferences</h2>
          <div className="flex flex-wrap gap-1.5">
            {employee.preferences.map((pref, idx) => (
              <span
                key={pref}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  idx === 0
                    ? 'bg-light-primary-container text-light-on-primary-container'
                    : idx === 1
                    ? 'bg-light-surface-container-low text-light-on-surface-variant'
                    : 'bg-light-secondary-container text-light-on-secondary-container'
                }`}
              >
                {idx === 0 ? `${pref} (Primary)` : pref}
              </span>
            ))}
          </div>
        </article>
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-1">
          <h2 className="text-[14px] font-semibold text-light-on-surface">Engagement Score</h2>
          <p className="text-[24px] leading-8 font-semibold text-light-primary tabular-nums">
            {employee.engagementScore}%
          </p>
          <div className="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden mt-1">
            <div
              className="h-full bg-brand-teal rounded-full"
              style={{ width: `${employee.engagementScore}%` }}
            />
          </div>
        </article>
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-1">
          <h2 className="text-[14px] font-semibold text-light-on-surface">
            Lifetime Points Earned
          </h2>
          <p className="text-[24px] leading-8 font-semibold text-light-on-surface tabular-nums">
            {formatPoints(employee.lifetimeEarned)}
          </p>
          <p className="text-[12px] text-light-on-surface-variant">
            Across {employee.recognitionsCount} peer &amp; manager recognitions
          </p>
        </article>
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-1">
          <h2 className="text-[14px] font-semibold text-light-on-surface">Lifetime Redeemed</h2>
          <p className="text-[24px] leading-8 font-semibold text-light-on-surface tabular-nums">
            {formatPoints(employee.lifetimeRedeemed)}
          </p>
          <p className="text-[12px] text-light-on-surface-variant">
            {employee.redemptionsCount} completed redemptions ({formatInr(employee.lifetimeRedeemed)} value)
          </p>
        </article>
      </section>

      {/* Redemption History & Transaction Ledger */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold text-light-on-surface">
              {activeTab === 'redemptions' ? 'Redemption History' : 'Points Transaction Ledger'}
            </h2>
            <p className="text-[12px] text-light-on-surface-variant">
              {loadingDetail
                ? 'Refreshing employee records...'
                : `Complete auditable log for ${employee.name}`}
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-light-surface p-1 rounded-lg border border-light-outline-variant">
            <button
              type="button"
              onClick={() => setActiveTab('redemptions')}
              className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                activeTab === 'redemptions'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Redemptions ({employee.redemptionHistory.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('transactions')}
              className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                activeTab === 'transactions'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Ledger ({employee.transactions?.length ?? 0})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {activeTab === 'redemptions' ? (
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                    Date
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                    Reward Item
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                    Points Used
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                    Value
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {employee.redemptionHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-light-surface-container-low">
                    <td className="px-4 py-4 text-[14px] text-light-on-surface-variant tabular-nums">
                      {item.date}
                    </td>
                    <td className="px-4 py-4 text-[14px] font-medium text-light-on-surface">
                      {item.rewardTitle}
                    </td>
                    <td className="px-4 py-4 text-[14px] text-light-on-surface-variant">
                      {item.category}
                    </td>
                    <td className="px-4 py-4 text-[12px] font-medium text-light-on-surface tabular-nums">
                      {formatPoints(item.pointsUsed)}
                    </td>
                    <td className="px-4 py-4 text-[14px] text-light-on-surface tabular-nums">
                      {formatInr(item.valueInr)}
                    </td>
                    <td className="px-4 py-4">
                      <span className="px-2 py-0.5 rounded-full bg-light-success-container text-light-on-success-container text-[11px] font-semibold">
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {employee.redemptionHistory.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[13px] text-light-on-surface-variant">
                      No redemptions recorded for this employee yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                    Timestamp
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                    Type
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                    Description
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant text-right">
                    Points Delta
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant text-right">
                    Balance After
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {(employee.transactions ?? []).map((tx) => (
                  <tr key={tx.id} className="hover:bg-light-surface-container-low">
                    <td className="px-4 py-3.5 font-mono text-[12px] text-light-on-surface-variant">
                      {tx.createdAt}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                          tx.pointsDelta >= 0
                            ? 'bg-light-primary-container text-light-on-primary-container'
                            : 'bg-light-secondary-container text-light-on-secondary-container'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[13px] text-light-on-surface">
                      {tx.description}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-[13px] font-semibold tabular-nums text-right ${
                        tx.pointsDelta >= 0 ? 'text-light-primary' : 'text-light-secondary'
                      }`}
                    >
                      {tx.pointsDelta >= 0 ? '+' : ''}
                      {formatPoints(tx.pointsDelta)}
                    </td>
                    <td className="px-4 py-3.5 text-[13px] text-light-on-surface tabular-nums text-right">
                      {formatPoints(tx.balanceAfter)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Grant Points Modal */}
      {grantOpen && (
        <div className="fixed inset-0 z-50 bg-sidebar-bg/50 flex items-center justify-center p-4">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 max-w-md w-full shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-semibold text-light-on-surface">
                Grant Points to {employee.name}
              </h2>
              <button
                type="button"
                onClick={() => setGrantOpen(false)}
                aria-label="Close modal"
                className="text-light-outline hover:text-light-on-surface p-1"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleGrant} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-light-on-surface">Points</span>
                <input
                  type="number"
                  min={50}
                  step={50}
                  required
                  value={grantPoints}
                  onChange={(e) => setGrantPoints(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-light-on-surface">Campaign</span>
                <select
                  value={grantCampaignId}
                  onChange={(e) => setGrantCampaignId(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                >
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setGrantOpen(false)}
                  className="px-4 py-1.5 rounded-lg border border-light-outline-variant text-[12px] font-medium text-light-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-95"
                >
                  Confirm Grant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
