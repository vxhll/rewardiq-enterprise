import React, { useEffect, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { ResilientImage } from '../components/ResilientImage';
import { useRewardIQ } from '../context/RewardIQContext';
import type { AIRecommendationEntry } from '../types';
import { formatInr, formatPoints } from '../utils/format';

export function AIRecommendationsPage() {
  const {
    employees,
    rewards,
    selectedEmployeeId,
    settings,
    fetchRecommendations,
    generateRecommendations,
    sendRecommendation,
    redeemReward,
    showToast,
  } = useRewardIQ();

  const [empId, setEmpId] = useState(selectedEmployeeId || employees[0]?.id || 'EMP-1042');
  const [empSearch, setEmpSearch] = useState('');
  const [entries, setEntries] = useState<AIRecommendationEntry[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingMode, setLoadingMode] = useState<'hybrid' | 'algorithmic' | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const filteredEmployeeOptions = React.useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
    );
  }, [employees, empSearch]);

  useEffect(() => {
    if (selectedEmployeeId) {
      setEmpId(selectedEmployeeId);
    }
  }, [selectedEmployeeId]);

  const employee = employees.find((e) => e.id === empId) ?? employees[0];

  useEffect(() => {
    if (!employee) return;
    let active = true;
    setLoadingList(true);
    setAiError(null);
    fetchRecommendations(employee.id)
      .then((list) => {
        if (active) setEntries(list);
      })
      .catch((err: unknown) => {
        if (active) setAiError(err instanceof Error ? err.message : 'Unable to load recommendations.');
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, [employee?.id, fetchRecommendations]);

  if (!employee) return null;

  const primaryEntries = entries.filter((e) => !e.isAlternative).slice(0, 3);
  const alternativeEntries = entries.filter((e) => e.isAlternative).slice(0, 3);

  const handleGenerate = async (mode: 'hybrid' | 'algorithmic') => {
    setLoadingMode(mode);
    setAiError(null);
    try {
      const res = await generateRecommendations(employee.id, mode);
      setEntries(res.recommendations);
      showToast(
        res.usedGemini
          ? `Generated Gemini hybrid matches for ${employee.name}`
          : `Recalculated algorithmic scores for ${employee.name}`
      );
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Unable to refresh AI recommendations.');
    } finally {
      setLoadingMode(null);
    }
  };

  const handleSend = async (rewardId: string) => {
    try {
      const updated = await sendRecommendation(employee.id, rewardId);
      setEntries(updated);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Failed to send recommendation.');
    }
  };

  const handleQuickRedeem = async (rewardId: string) => {
    const res = await redeemReward(rewardId, employee.id, null, true);
    if (!res.ok && res.error) {
      setAiError(res.error);
    }
  };

  return (
    <>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] leading-8 font-semibold tracking-tight text-light-on-surface">
              AI Recommendation Centre
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[11px] font-semibold">
              Hybrid Scoring + Gemini
            </span>
          </div>
          <p className="text-[14px] text-light-on-surface-variant">
            Personalized reward matching scored by preferences, point balance, redemption history, and department popularity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleGenerate('algorithmic')}
            disabled={loadingMode !== null}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-[13px] font-medium text-light-on-surface disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw
              className={`w-4 h-4 text-light-primary ${loadingMode === 'algorithmic' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{loadingMode === 'algorithmic' ? 'Scoring...' : 'Recompute Scores'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleGenerate('hybrid')}
            disabled={loadingMode !== null}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-secondary text-light-on-secondary hover:opacity-95 text-[13px] font-medium disabled:opacity-60 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{loadingMode === 'hybrid' ? 'Generating AI...' : 'Enhance with Gemini AI'}</span>
          </button>
        </div>
      </div>

      {aiError && (
        <div className="bg-light-error-container text-light-on-error-container border border-light-error/20 rounded-xl px-4 py-3 text-[13px]">
          {aiError}
        </div>
      )}

      {/* Employee Selection & Profile Context Bar */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="emp-select" className="text-[12px] font-medium text-light-on-surface">
              Select Employee ({filteredEmployeeOptions.length} of {employees.length})
            </label>
          </div>
          <input
            type="search"
            value={empSearch}
            onChange={(e) => {
              const nextQ = e.target.value;
              setEmpSearch(nextQ);
              const q = nextQ.trim().toLowerCase();
              if (q) {
                const firstMatch = employees.find(
                  (emp) =>
                    emp.name.toLowerCase().includes(q) ||
                    emp.id.toLowerCase().includes(q) ||
                    emp.department.toLowerCase().includes(q)
                );
                if (firstMatch) setEmpId(firstMatch.id);
              }
            }}
            placeholder="Quick filter by name, ID, or department..."
            aria-label="Filter employee selector"
            className="px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface text-[12px] text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-secondary"
          />
          <select
            id="emp-select"
            value={employee.id}
            onChange={(e) => {
              setEmpId(e.target.value);
              setAiError(null);
            }}
            className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] text-light-on-surface focus:outline-none focus:border-light-secondary focus:ring-1 focus:ring-light-secondary"
          >
            {filteredEmployeeOptions.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} ({emp.id}) — {emp.department}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3 px-4 py-2 rounded-lg bg-light-primary-container text-light-on-primary-container">
          <p className="text-[11px] font-semibold">Available Points · Engagement {employee.engagementScore}%</p>
          <p className="text-[20px] leading-7 font-semibold tabular-nums">
            {formatPoints(employee.availablePoints)}
          </p>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-1.5">
          <p className="text-[11px] font-semibold text-light-on-surface-variant">
            Stated Reward Preferences ({employee.redemptionsCount} past redemptions)
          </p>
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
                {pref}
              </span>
            ))}
          </div>
        </div>
      </section>

      {loadingList ? (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-8 text-center text-[14px] text-light-on-surface-variant">
          Evaluating personalized reward scores for {employee.name}...
        </div>
      ) : (
        <>
          {/* Top 3 Primary Recommendations */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {primaryEntries.map((entry, idx) => {
              const reward = rewards.find((r) => r.id === entry.rewardId);
              if (!reward) return null;
              const badgeColor =
                idx < 2
                  ? 'bg-light-secondary text-light-on-secondary'
                  : 'bg-light-primary text-light-on-primary';
              const canAfford = employee.availablePoints >= reward.points && reward.isAvailable && reward.stockQuantity > 0;

              return (
                <article
                  key={`${employee.id}-${reward.id}`}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl overflow-hidden shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-44 bg-light-surface-container-low">
                      <ResilientImage
                        src={reward.imageUrl}
                        alt={reward.title}
                        fallbackType="reward"
                        fallbackLabel={reward.title}
                        className="w-full h-full object-cover"
                      />
                      <span
                        className={`absolute top-3 right-3 px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${badgeColor}`}
                      >
                        {entry.matchScore}% Match
                      </span>
                      {entry.generatedBy === 'hybrid_gemini' && (
                        <span className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-sidebar-bg/85 text-on-sidebar text-[10px] font-semibold">
                          Gemini AI
                        </span>
                      )}
                    </div>
                    <div className="p-6 flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-light-primary">
                          {reward.category}
                        </span>
                        <span className="text-[12px] font-medium text-light-on-surface tabular-nums">
                          {formatPoints(reward.points)}
                        </span>
                      </div>
                      <h2 className="text-[16px] font-semibold text-light-on-surface">{reward.title}</h2>
                      {settings.aiIncludeRationale && (
                        <div className="p-3 rounded-lg bg-light-secondary-container/50 border border-light-secondary-container">
                          <div className="flex items-center justify-between mb-0.5">
                            <p className="text-[11px] font-semibold text-light-on-secondary-container">
                              Why this fits
                            </p>
                            {entry.algorithmScore && (
                              <span className="text-[10px] font-mono text-light-on-secondary-container">
                                Algo: {entry.algorithmScore}/100
                              </span>
                            )}
                          </div>
                          <p className="text-[12px] text-light-on-surface-variant">{entry.whyFits}</p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="px-6 py-4 border-t border-light-outline-variant flex items-center justify-between gap-2">
                    <span className="text-[12px] text-light-outline tabular-nums">
                      {formatInr(reward.valueInr)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {canAfford && (
                        <button
                          type="button"
                          onClick={() => void handleQuickRedeem(reward.id)}
                          className="px-3 py-1.5 rounded-lg border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low text-[12px] font-medium whitespace-nowrap"
                        >
                          Redeem
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={Boolean(entry.sent)}
                        onClick={() => void handleSend(reward.id)}
                        className={`px-3.5 py-1.5 rounded-lg text-[12px] font-medium transition-opacity whitespace-nowrap ${
                          entry.sent
                            ? 'bg-light-success-container text-light-on-success-container cursor-default'
                            : 'bg-light-secondary text-light-on-secondary hover:opacity-95'
                        }`}
                      >
                        {entry.sent ? 'Sent' : 'Send to Employee'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Alternative Reward Suggestions */}
          {alternativeEntries.length > 0 && (
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
              <div>
                <h2 className="text-[16px] font-semibold text-light-on-surface">
                  Alternative Reward Suggestions
                </h2>
                <p className="text-[12px] text-light-on-surface-variant">
                  Secondary &amp; aspirational options tailored to {employee.name}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {alternativeEntries.map((entry) => {
                  const reward = rewards.find((r) => r.id === entry.rewardId);
                  if (!reward) return null;
                  return (
                    <div
                      key={`alt-${employee.id}-${reward.id}`}
                      className="p-4 rounded-lg bg-light-surface border border-light-outline-variant flex flex-col justify-between gap-3"
                    >
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-light-primary">
                            {reward.category}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant text-[11px] font-semibold tabular-nums">
                            {entry.matchScore}% Match
                          </span>
                        </div>
                        <p className="text-[14px] font-semibold text-light-on-surface">
                          {reward.title}
                        </p>
                        <p className="text-[12px] text-light-on-surface-variant">{entry.whyFits}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
                        <span className="text-[12px] font-semibold text-light-on-surface tabular-nums">
                          {formatPoints(reward.points)}
                        </span>
                        <button
                          type="button"
                          disabled={Boolean(entry.sent)}
                          onClick={() => void handleSend(reward.id)}
                          className="text-[12px] font-medium text-light-secondary hover:underline disabled:opacity-50"
                        >
                          {entry.sent ? 'Sent' : 'Send suggestion'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}
