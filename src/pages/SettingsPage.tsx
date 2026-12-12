import React, { useEffect, useState } from 'react';
import { useRewardIQ } from '../context/RewardIQContext';

export function SettingsPage() {
  const { settings, saveSettings } = useRewardIQ();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] leading-8 font-semibold tracking-tight text-light-on-surface">
            Workspace Settings
          </h1>
          <p className="text-[14px] text-light-on-surface-variant">
            Manage organization details, reward configuration, notification rules, AI parameters, and automation thresholds persisted in SQLite.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-lg bg-light-primary text-light-on-primary text-[14px] font-medium hover:opacity-95 shadow-sm disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {/* 1. Organization Profile & Reward Configuration */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
        <h2 className="text-[16px] font-semibold text-light-on-surface">
          Organization &amp; Reward Configuration
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="flex flex-col gap-1 sm:col-span-1">
            <span className="text-[12px] font-medium text-light-on-surface">Organization Name</span>
            <input
              type="text"
              required
              value={form.organizationName}
              onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
              className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-light-on-surface">
              Point-to-INR Conversion Ratio
            </span>
            <input
              type="number"
              step="0.1"
              min="0.1"
              required
              value={form.pointRatioInr}
              onChange={(e) => {
                const v = Number(e.target.value) || 1;
                setForm({
                  ...form,
                  pointRatioInr: v,
                  pointRatioLabel: `1 Point = ₹${v.toFixed(2)} (INR)`,
                });
              }}
              className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-light-on-surface">
              Currency Display Label
            </span>
            <input
              type="text"
              required
              value={form.pointRatioLabel}
              onChange={(e) => setForm({ ...form, pointRatioLabel: e.target.value })}
              className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
            />
          </label>
        </div>
      </section>

      {/* 2. User Preferences */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
        <h2 className="text-[16px] font-semibold text-light-on-surface">User Preferences</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-light-on-surface">Display Name</span>
            <input
              type="text"
              required
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-light-on-surface">Workspace Role</span>
            <input
              type="text"
              required
              value={form.userRole}
              onChange={(e) => setForm({ ...form, userRole: e.target.value })}
              className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-light-on-surface">Timezone</span>
            <select
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
              className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
            >
              <option>Asia/Kolkata (IST, UTC+05:30)</option>
              <option>UTC</option>
              <option>America/New_York (EST)</option>
              <option>Europe/London (GMT)</option>
            </select>
          </label>
        </div>
      </section>

      {/* 3. Notification Settings */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
        <h2 className="text-[16px] font-semibold text-light-on-surface">Notification Settings</h2>
        <div className="flex flex-col gap-2">
          <label className="flex items-center justify-between py-1 cursor-pointer">
            <span className="text-[14px] text-light-on-surface">
              Campaign budget threshold alerts ({form.automationBudgetWarnPct}% / {form.automationBudgetCritPct}%)
            </span>
            <input
              type="checkbox"
              checked={form.notifyBudgetThreshold}
              onChange={(e) => setForm({ ...form, notifyBudgetThreshold: e.target.checked })}
              className="rounded border-light-outline-variant w-4 h-4 accent-[#00685F]"
            />
          </label>
          <label className="flex items-center justify-between py-1 cursor-pointer">
            <span className="text-[14px] text-light-on-surface">
              Upcoming campaign expiry digests ({form.automationExpiryDays} days prior)
            </span>
            <input
              type="checkbox"
              checked={form.notifyExpiryDigest}
              onChange={(e) => setForm({ ...form, notifyExpiryDigest: e.target.checked })}
              className="rounded border-light-outline-variant w-4 h-4 accent-[#00685F]"
            />
          </label>
          <label className="flex items-center justify-between py-1 cursor-pointer">
            <span className="text-[14px] text-light-on-surface">
              Weekly executive AI performance summary
            </span>
            <input
              type="checkbox"
              checked={form.notifyWeeklySummary}
              onChange={(e) => setForm({ ...form, notifyWeeklySummary: e.target.checked })}
              className="rounded border-light-outline-variant w-4 h-4 accent-[#00685F]"
            />
          </label>
        </div>
      </section>

      {/* 4. AI Configuration & 5. Automation Thresholds */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <h2 className="text-[16px] font-semibold text-light-on-surface">AI Configuration</h2>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-light-on-surface">
              Minimum Match Score Threshold
            </span>
            <select
              value={form.aiMinMatchScore}
              onChange={(e) => setForm({ ...form, aiMinMatchScore: Number(e.target.value) })}
              className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
            >
              <option value={85}>85% and above (Strict)</option>
              <option value={80}>80% and above (High Precision)</option>
              <option value={70}>70% and above (Balanced)</option>
            </select>
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-[12px] text-light-on-surface-variant">
              Include explanation rationale on recommendation cards
            </span>
            <input
              type="checkbox"
              checked={form.aiIncludeRationale}
              onChange={(e) => setForm({ ...form, aiIncludeRationale: e.target.checked })}
              className="rounded border-light-outline-variant w-4 h-4 accent-[#712AE2]"
            />
          </label>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <h2 className="text-[16px] font-semibold text-light-on-surface">
            Automation Thresholds
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-light-on-surface">Budget Warn (%)</span>
              <input
                type="number"
                min={50}
                max={95}
                value={form.automationBudgetWarnPct}
                onChange={(e) =>
                  setForm({ ...form, automationBudgetWarnPct: Number(e.target.value) || 80 })
                }
                className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-light-on-surface">Budget Critical (%)</span>
              <input
                type="number"
                min={60}
                max={100}
                value={form.automationBudgetCritPct}
                onChange={(e) =>
                  setForm({ ...form, automationBudgetCritPct: Number(e.target.value) || 90 })
                }
                className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-light-on-surface">Expiry Window (days)</span>
              <input
                type="number"
                min={1}
                max={60}
                value={form.automationExpiryDays}
                onChange={(e) =>
                  setForm({ ...form, automationExpiryDays: Number(e.target.value) || 7 })
                }
                className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-light-on-surface">Unused Points Alert</span>
              <input
                type="number"
                min={500}
                step={250}
                value={form.automationInactivePoints}
                onChange={(e) =>
                  setForm({ ...form, automationInactivePoints: Number(e.target.value) || 3500 })
                }
                className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] tabular-nums"
              />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-light-on-surface">
              Duplicate Alert Cooldown
            </span>
            <select
              value={form.automationCooldown}
              onChange={(e) => setForm({ ...form, automationCooldown: e.target.value })}
              className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
            >
              <option>24 hours between duplicate alerts</option>
              <option>12 hours between duplicate alerts</option>
            </select>
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-[12px] text-light-on-surface-variant">
              Require approval before auto-pausing campaigns
            </span>
            <input
              type="checkbox"
              checked={form.automationRequireApproval}
              onChange={(e) => setForm({ ...form, automationRequireApproval: e.target.checked })}
              className="rounded border-light-outline-variant w-4 h-4 accent-[#00685F]"
            />
          </label>
        </article>
      </section>
    </form>
  );
}
