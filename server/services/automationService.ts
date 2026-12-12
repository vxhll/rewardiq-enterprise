import { db } from '../db.ts';
import type { AutomationExecution, AutomationRule } from '../../src/types.ts';
import { getDashboardOverview } from './analyticsService.ts';
import { persistAlgorithmicRecommendations } from './recommendationService.ts';

interface RuleRow {
  id: string;
  rule_key: AutomationRule['ruleKey'];
  title: string;
  subtitle: string;
  description: string;
  trigger_summary: string;
  threshold_value: number;
  secondary_threshold: number | null;
  channel: string;
  status: 'Active' | 'Paused';
  icon_key: AutomationRule['iconKey'];
  last_executed_at: string | null;
  last_status: 'Success' | 'Failed' | 'Never';
  run_count: number;
  alerts_dispatched: number;
}

function hasRecentNotification(dedupKey: string, cooldownHours: number): boolean {
  const row = db
    .prepare(`
      SELECT id FROM notifications
      WHERE dedup_key = ?
        AND datetime(created_at) >= datetime('now', ?)
      LIMIT 1
    `)
    .get(dedupKey, `-${cooldownHours} hours`);
  return Boolean(row);
}

function getCooldownHours(): number {
  const row = db.prepare('SELECT automation_cooldown FROM settings WHERE id = 1').get() as
    | { automation_cooldown: string }
    | undefined;
  return row?.automation_cooldown?.includes('12') ? 12 : 24;
}

export function listAutomationRules(): AutomationRule[] {
  const rows = db.prepare('SELECT * FROM automation_rules ORDER BY id ASC').all() as RuleRow[];
  return rows.map((r) => ({
    id: r.id,
    ruleKey: r.rule_key,
    title: r.title,
    subtitle: r.subtitle,
    description: r.description,
    trigger: r.trigger_summary,
    thresholdValue: r.threshold_value,
    secondaryThreshold: r.secondary_threshold,
    lastExecuted: r.last_executed_at
      ? `${r.last_executed_at.replace('T', ' ').slice(0, 16)} UTC`
      : 'Never executed',
    lastStatus: r.last_status,
    runCount: r.run_count,
    alertsDispatched: r.alerts_dispatched,
    history: `${r.run_count} runs · ${r.alerts_dispatched} alerts dispatched`,
    status: r.status,
    channel: r.channel,
    iconKey: r.icon_key,
  }));
}

export function listAutomationExecutions(limit = 25): AutomationExecution[] {
  const rows = db
    .prepare(`
      SELECT e.id, e.rule_id as ruleId, r.title as ruleTitle, e.status, e.trigger_type as triggerType,
             e.summary, e.affected_count as affectedCount, e.error_log as errorLog,
             e.payload_json as payloadJson, e.executed_at as executedAt
      FROM automation_executions e
      JOIN automation_rules r ON r.id = e.rule_id
      ORDER BY e.executed_at DESC
      LIMIT ?
    `)
    .all(limit) as Array<{
    id: string;
    ruleId: string;
    ruleTitle: string;
    status: 'Success' | 'Failed';
    triggerType: 'Manual' | 'Scheduled' | 'Event';
    summary: string;
    affectedCount: number;
    errorLog: string | null;
    payloadJson: string | null;
    executedAt: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    ruleId: r.ruleId,
    ruleTitle: r.ruleTitle,
    status: r.status,
    triggerType: r.triggerType,
    summary: r.summary,
    affectedCount: r.affectedCount,
    errorLog: r.errorLog,
    payload: r.payloadJson ? (JSON.parse(r.payloadJson) as Record<string, unknown>) : null,
    executedAt: r.executedAt,
  }));
}

/**
 * Executes a real backend automation workflow against SQLite data,
 * writes execution history & error logs, updates rule stats, and creates de-duplicated notifications.
 */
export function executeAutomationRule(
  ruleId: string,
  triggerType: 'Manual' | 'Scheduled' | 'Event' = 'Manual'
): AutomationExecution {
  const rule = db.prepare('SELECT * FROM automation_rules WHERE id = ?').get(ruleId) as
    | RuleRow
    | undefined;

  if (!rule) {
    throw new Error(`Automation rule ${ruleId} not found.`);
  }

  const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const execId = `exec-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const cooldownHours = getCooldownHours();

  try {
    let summary = '';
    let affectedCount = 0;
    let newAlerts = 0;
    let payload: Record<string, unknown> = {};

    const insertNotif = db.prepare(`
      INSERT INTO notifications (id, title, message, category, type, source, unread, action_label, action_page, target_employee_id, dedup_key, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)
    `);

    if (rule.rule_key === 'budget_monitoring') {
      const warnPct = rule.threshold_value || 80;
      const critPct = rule.secondary_threshold || 90;
      const campaigns = db
        .prepare(`SELECT id, name, budget, spent, status FROM campaigns WHERE status IN ('Active', 'Near Cap') AND budget > 0`)
        .all() as Array<{ id: string; name: string; budget: number; spent: number; status: string }>;

      const flagged: Array<{ name: string; pct: number; level: string }> = [];

      for (const c of campaigns) {
        const pct = Number(((c.spent / c.budget) * 100).toFixed(1));
        if (pct >= warnPct) {
          const level = pct >= critPct ? 'Critical' : 'Warning';
          const tier = pct >= critPct ? critPct : warnPct;
          flagged.push({ name: c.name, pct, level });
          affectedCount++;

          if (c.status !== 'Near Cap') {
            db.prepare(`UPDATE campaigns SET status = 'Near Cap', badge_label = 'Near Cap', updated_at = datetime('now') WHERE id = ?`).run(c.id);
          }

          const dedupKey = `budget:${c.id}:${tier}`;
          if (!hasRecentNotification(dedupKey, cooldownHours)) {
            const rem = Math.max(0, c.budget - c.spent);
            insertNotif.run(
              `notif-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
              `Campaign Budget ${level}: ${c.name}`,
              `Expenditure reached ${pct}% (₹${c.spent.toLocaleString('en-IN')} of ₹${c.budget.toLocaleString('en-IN')}). Remaining: ₹${rem.toLocaleString('en-IN')}.`,
              'budget_alert',
              'warning',
              'Budget Monitoring',
              'Review Campaign',
              'campaigns',
              null,
              dedupKey,
              nowIso
            );
            newAlerts++;
          }
        }
      }

      summary =
        flagged.length > 0
          ? `Checked ${campaigns.length} active campaigns. ${flagged.length} exceeded ${warnPct}% threshold (${flagged.map((f) => `${f.name}: ${f.pct}%`).join(', ')}); ${newAlerts} new alert(s) created (duplicates suppressed).`
          : `Checked ${campaigns.length} active campaigns. All campaigns are within the ${warnPct}% threshold.`;
      payload = { warnPct, critPct, flagged, alertsDispatched: newAlerts };
    } else if (rule.rule_key === 'expiry_alerts') {
      const daysWindow = rule.threshold_value || 7;
      const expiring = db
        .prepare(`
          SELECT id, name, end_date, budget, spent,
                 CAST(ROUND(julianday(end_date) - julianday('now')) AS INTEGER) as daysLeft
          FROM campaigns
          WHERE status IN ('Active', 'Near Cap')
            AND julianday(end_date) - julianday('now') <= ?
            AND julianday(end_date) >= julianday('now') - 1
        `)
        .all(daysWindow) as Array<{
        id: string;
        name: string;
        end_date: string;
        budget: number;
        spent: number;
        daysLeft: number;
      }>;

      for (const c of expiring) {
        affectedCount++;
        const dedupKey = `expiry:${c.id}:${daysWindow}`;
        if (!hasRecentNotification(dedupKey, cooldownHours)) {
          const pct = c.budget > 0 ? ((c.spent / c.budget) * 100).toFixed(1) : '0.0';
          insertNotif.run(
            `notif-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
            `Campaign Expiring Soon: ${c.name}`,
            `Closes in ${Math.max(0, c.daysLeft)} day(s) on ${c.end_date}. Current budget utilisation is ${pct}%.`,
            'expiry_alert',
            'schedule',
            'Expiry Alerts',
            'Review Campaign',
            'campaigns',
            null,
            dedupKey,
            nowIso
          );
          newAlerts++;
        }
      }

      summary =
        expiring.length > 0
          ? `Found ${expiring.length} campaign(s) closing within ${daysWindow} days (${expiring.map((e) => e.name).join(', ')}); dispatched ${newAlerts} new reminder(s).`
          : `No active campaigns are scheduled to expire within the next ${daysWindow} days.`;
      payload = { daysWindow, expiringCampaigns: expiring, alertsDispatched: newAlerts };
    } else if (rule.rule_key === 'weekly_report') {
      const overview = getDashboardOverview();
      const topDept = overview.departmentEngagement[0];
      const topReward = overview.popularRewards[0];
      affectedCount = 1;

      insertNotif.run(
        `notif-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        'Weekly Rewards Performance Report Generated',
        `Engagement at ${overview.kpis.employeeEngagementRate}%, ${overview.kpis.totalRedemptions} redemptions, ${overview.kpis.budgetUtilizationPct}% budget utilised. Top reward: ${topReward?.title ?? 'N/A'}.`,
        'report',
        'analytics',
        'Weekly Reports',
        'Open Analytics',
        'analytics',
        null,
        null,
        nowIso
      );
      newAlerts = 1;

      summary = `Compiled executive report: ${overview.kpis.employeeEngagementRate}% engagement, ${topDept?.department ?? 'N/A'} top department, ${topReward?.title ?? 'N/A'} most popular reward, ₹${overview.kpis.totalCampaignExpenditure.toLocaleString('en-IN')} campaign spend.`;
      payload = {
        engagementRate: overview.kpis.employeeEngagementRate,
        totalRedemptions: overview.kpis.totalRedemptions,
        topDepartment: topDept?.department,
        topReward: topReward?.title,
        campaignSpendInr: overview.kpis.totalCampaignExpenditure,
        budgetUtilizationPct: overview.kpis.budgetUtilizationPct,
      };
    } else if (rule.rule_key === 'engagement_monitoring') {
      const minUnusedPts = rule.threshold_value || 3500;
      const minEngagement = rule.secondary_threshold || 70;
      const targets = db
        .prepare(`
          SELECT id, name, department, available_points, engagement_score
          FROM employees
          WHERE status = 'Active'
            AND (available_points >= ? OR engagement_score < ?)
          ORDER BY available_points DESC
        `)
        .all(minUnusedPts, minEngagement) as Array<{
        id: string;
        name: string;
        department: string;
        available_points: number;
        engagement_score: number;
      }>;

      db.transaction(() => {
        for (const emp of targets) {
          persistAlgorithmicRecommendations(emp.id);
          affectedCount++;
        }
      })();

      if (targets.length > 0) {
        insertNotif.run(
          `notif-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          `Engagement Nudge Ready: ${targets.length} Employees`,
          `${targets.length} active employees hold ≥${minUnusedPts.toLocaleString('en-IN')} unused points or <${minEngagement}% engagement. Top holder: ${targets[0].name} (${targets[0].available_points.toLocaleString('en-IN')} pts).`,
          'engagement',
          'bolt',
          'Engagement Monitoring',
          'Open Recommendations',
          'ai-recommendations',
          targets[0].id,
          null,
          nowIso
        );
        newAlerts = 1;
      }

      summary = `Identified ${targets.length} employees meeting unused-point (≥${minUnusedPts} pts) or low-engagement (<${minEngagement}%) criteria and refreshed their personalized recommendations.`;
      payload = {
        minUnusedPts,
        minEngagement,
        flaggedEmployees: targets.slice(0, 6).map((t) => ({ id: t.id, name: t.name, points: t.available_points })),
      };
    } else if (rule.rule_key === 'recommendation_engine') {
      const minPts = rule.threshold_value || 2500;
      const eligible = db
        .prepare(`SELECT id, name FROM employees WHERE status = 'Active' AND available_points >= ?`)
        .all(minPts) as Array<{ id: string; name: string }>;

      db.transaction(() => {
        for (const emp of eligible) {
          persistAlgorithmicRecommendations(emp.id);
          affectedCount++;
        }
      })();

      insertNotif.run(
        `notif-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        `Recommendation Refresh Complete (${eligible.length} Employees)`,
        `Updated personalized reward matches & alternative suggestions for ${eligible.length} eligible employees with ≥${minPts.toLocaleString('en-IN')} points.`,
        'automation',
        'bolt',
        'Recommendation Automation',
        'Open Recommendations',
        'ai-recommendations',
        eligible[0]?.id ?? null,
        null,
        nowIso
      );
      newAlerts = 1;

      summary = `Generated fresh personalized reward rankings and alternatives for ${eligible.length} eligible active employees.`;
      payload = { minPoints: minPts, employeesProcessed: eligible.length };
    }

    db.prepare(`
      INSERT INTO automation_executions (id, rule_id, status, trigger_type, summary, affected_count, error_log, payload_json, executed_at)
      VALUES (?, ?, 'Success', ?, ?, ?, NULL, ?, ?)
    `).run(execId, rule.id, triggerType, summary, affectedCount, JSON.stringify(payload), nowIso);

    db.prepare(`
      UPDATE automation_rules
      SET last_executed_at = ?, last_status = 'Success', run_count = run_count + 1,
          alerts_dispatched = alerts_dispatched + ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(nowIso, newAlerts, rule.id);

    return {
      id: execId,
      ruleId: rule.id,
      ruleTitle: rule.title,
      status: 'Success',
      triggerType,
      summary,
      affectedCount,
      errorLog: null,
      payload,
      executedAt: nowIso,
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Unknown workflow execution error';
    db.prepare(`
      INSERT INTO automation_executions (id, rule_id, status, trigger_type, summary, affected_count, error_log, payload_json, executed_at)
      VALUES (?, ?, 'Failed', ?, ?, 0, ?, NULL, ?)
    `).run(execId, rule.id, triggerType, `Workflow failed: ${errMsg}`, errMsg, nowIso);

    db.prepare(`
      UPDATE automation_rules
      SET last_executed_at = ?, last_status = 'Failed', run_count = run_count + 1, updated_at = datetime('now')
      WHERE id = ?
    `).run(nowIso, rule.id);

    return {
      id: execId,
      ruleId: rule.id,
      ruleTitle: rule.title,
      status: 'Failed',
      triggerType,
      summary: `Workflow failed: ${errMsg}`,
      affectedCount: 0,
      errorLog: errMsg,
      payload: null,
      executedAt: nowIso,
    };
  }
}

/**
 * Event-driven helper called after point allocations or budget edits to automatically run
 * Budget Monitoring if the rule is Active.
 */
export function triggerBudgetMonitoringIfActive(): void {
  const rule = db
    .prepare(`SELECT id, status FROM automation_rules WHERE rule_key = 'budget_monitoring'`)
    .get() as { id: string; status: string } | undefined;
  if (rule && rule.status === 'Active') {
    executeAutomationRule(rule.id, 'Event');
  }
}
