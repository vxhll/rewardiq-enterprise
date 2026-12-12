import React, { useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  FileText,
  Play,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useRewardIQ } from '../context/RewardIQContext';
import type { AutomationRule } from '../types';

function renderRuleIcon(iconKey: AutomationRule['iconKey']) {
  switch (iconKey) {
    case 'wallet':
      return (
        <span className="w-9 h-9 rounded-lg bg-light-warning-container text-light-on-warning-container flex items-center justify-center shrink-0">
          <Wallet className="w-5 h-5" aria-hidden="true" />
        </span>
      );
    case 'calendar':
      return (
        <span className="w-9 h-9 rounded-lg bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
          <CalendarClock className="w-5 h-5" aria-hidden="true" />
        </span>
      );
    case 'report':
      return (
        <span className="w-9 h-9 rounded-lg bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
          <FileText className="w-5 h-5" aria-hidden="true" />
        </span>
      );
    case 'users':
      return (
        <span className="w-9 h-9 rounded-lg bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
          <Users className="w-5 h-5" aria-hidden="true" />
        </span>
      );
    case 'sparkles':
      return (
        <span className="w-9 h-9 rounded-lg bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5" aria-hidden="true" />
        </span>
      );
  }
}

export function AutomationCenterPage() {
  const {
    automations,
    automationExecutions,
    toggleAutomation,
    updateAutomationConfig,
    runAutomationNow,
  } = useRewardIQ();

  const [editingRule, setEditingRule] = useState<AutomationRule | null>(null);
  const [channel, setChannel] = useState('');
  const [trigger, setTrigger] = useState('');
  const [thresholdValue, setThresholdValue] = useState('');
  const [secondaryThreshold, setSecondaryThreshold] = useState('');
  const [runningRuleId, setRunningRuleId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const openConfigModal = (rule: AutomationRule) => {
    setEditingRule(rule);
    setChannel(rule.channel);
    setTrigger(rule.trigger);
    setThresholdValue(String(rule.thresholdValue));
    setSecondaryThreshold(rule.secondaryThreshold != null ? String(rule.secondaryThreshold) : '');
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRule) return;
    setSaving(true);
    try {
      await updateAutomationConfig(editingRule.id, {
        channel,
        trigger,
        thresholdValue: Number(thresholdValue) || editingRule.thresholdValue,
        secondaryThreshold: secondaryThreshold.trim() ? Number(secondaryThreshold) : null,
      });
      setEditingRule(null);
    } finally {
      setSaving(false);
    }
  };

  const handleRunNow = async (ruleId: string) => {
    setRunningRuleId(ruleId);
    try {
      await runAutomationNow(ruleId);
    } finally {
      setRunningRuleId(null);
    }
  };

  return (
    <>
      <div>
        <h1 className="text-[24px] leading-8 font-semibold tracking-tight text-light-on-surface">
          Automation Center
        </h1>
        <p className="text-[14px] text-light-on-surface-variant">
          Real backend workflows with configurable thresholds, deduplicated notifications, manual triggers, and execution audit logs.
        </p>
      </div>

      {/* 5 Automation Workflow Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {automations.map((rule) => {
          const isActive = rule.status === 'Active';
          const isRunning = runningRuleId === rule.id;
          return (
            <article
              key={rule.id}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    {renderRuleIcon(rule.iconKey)}
                    <div>
                      <h2 className="text-[16px] font-semibold text-light-on-surface">
                        {rule.title}
                      </h2>
                      <p className="text-[12px] text-light-on-surface-variant">{rule.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                        isActive
                          ? 'bg-light-success-container text-light-on-success-container'
                          : 'bg-light-surface-container-low text-light-on-surface-variant'
                      }`}
                    >
                      {rule.status}
                    </span>
                  </div>
                </div>

                <p className="text-[14px] text-light-on-surface-variant">{rule.description}</p>

                <div className="p-3 rounded-lg bg-light-surface border border-light-outline-variant flex flex-col gap-1 text-[12px]">
                  <p>
                    <strong className="text-light-on-surface">Trigger:</strong>{' '}
                    <span className="text-light-on-surface-variant">{rule.trigger}</span>
                  </p>
                  <p>
                    <strong className="text-light-on-surface">Channel:</strong>{' '}
                    <span className="text-light-on-surface-variant">{rule.channel}</span>
                  </p>
                  <p>
                    <strong className="text-light-on-surface">Last executed:</strong>{' '}
                    <span className="font-mono text-[12px] text-light-on-surface-variant">
                      {rule.lastExecuted} ({rule.lastStatus})
                    </span>
                  </p>
                  <p>
                    <strong className="text-light-on-surface">History:</strong>{' '}
                    <span className="text-light-on-surface-variant">{rule.history}</span>
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleAutomation(rule.id)}
                    className={`px-3.5 py-1.5 rounded-lg border border-light-outline-variant text-[12px] font-medium hover:bg-light-surface-container-low ${
                      isActive ? 'text-light-on-surface' : 'text-light-primary'
                    }`}
                  >
                    {isActive ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openConfigModal(rule)}
                    className="px-3.5 py-1.5 rounded-lg border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low text-[12px] font-medium"
                  >
                    Configure
                  </button>
                </div>
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => void handleRunNow(rule.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-95 disabled:opacity-60"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isRunning ? 'Running...' : 'Run Now'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Execution History & Error Logs */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-light-outline-variant">
          <h2 className="text-[16px] font-semibold text-light-on-surface">
            Execution History &amp; Audit Logs
          </h2>
          <p className="text-[12px] text-light-on-surface-variant">
            Real-time backend execution records, affected counts, and error diagnostics
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Executed At
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Workflow
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Trigger
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Status
                </th>
                <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-light-on-surface-variant">
                  Summary / Diagnostics
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {automationExecutions.map((exec) => (
                <tr key={exec.id} className="hover:bg-light-surface-container-low">
                  <td className="px-4 py-3.5 font-mono text-[12px] text-light-on-surface-variant whitespace-nowrap">
                    {exec.executedAt}
                  </td>
                  <td className="px-4 py-3.5 text-[13px] font-semibold text-light-on-surface whitespace-nowrap">
                    {exec.ruleTitle ?? exec.ruleId}
                  </td>
                  <td className="px-4 py-3.5 text-[12px] text-light-on-surface-variant whitespace-nowrap">
                    {exec.triggerType}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        exec.status === 'Success'
                          ? 'bg-light-success-container text-light-on-success-container'
                          : 'bg-light-error-container text-light-on-error-container'
                      }`}
                    >
                      {exec.status === 'Success' ? (
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="w-3 h-3" aria-hidden="true" />
                      )}
                      {exec.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-[12px] text-light-on-surface-variant">
                    <p className="text-light-on-surface">{exec.summary}</p>
                    {exec.errorLog && (
                      <p className="mt-1 font-mono text-[11px] text-light-error">
                        Error: {exec.errorLog}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Configure Modal */}
      {editingRule && (
        <div className="fixed inset-0 z-50 bg-sidebar-bg/50 flex items-center justify-center p-4">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 max-w-md w-full shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-semibold text-light-on-surface">
                Configure: {editingRule.title}
              </h2>
              <button
                type="button"
                onClick={() => setEditingRule(null)}
                aria-label="Close modal"
                className="text-light-outline hover:text-light-on-surface p-1"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSaveRule} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-light-on-surface">
                  Notification Channel
                </span>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                >
                  <option>Email + In-App Notification</option>
                  <option>Slack Webhook + Email</option>
                  <option>In-App Only</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">
                    Primary Threshold
                  </span>
                  <input
                    type="number"
                    min={1}
                    required
                    value={thresholdValue}
                    onChange={(e) => setThresholdValue(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-light-on-surface">
                    Secondary Threshold
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={secondaryThreshold}
                    onChange={(e) => setSecondaryThreshold(e.target.value)}
                    placeholder="Optional"
                    className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px] tabular-nums"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-light-on-surface">
                  Trigger Description
                </span>
                <input
                  type="text"
                  required
                  value={trigger}
                  onChange={(e) => setTrigger(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-[14px]"
                />
              </label>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setEditingRule(null)}
                  className="px-4 py-1.5 rounded-lg border border-light-outline-variant text-[12px] font-medium text-light-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-95 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
