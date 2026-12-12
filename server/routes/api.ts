import { Router } from 'express';
import type { Request, Response } from 'express';
import { db } from '../db.ts';
import {
  allocatePointsSchema,
  chatMessageSchema,
  createCampaignSchema,
  createEmployeeSchema,
  createRewardSchema,
  redeemRewardSchema,
  updateAutomationSchema,
  updateCampaignSchema,
  updateEmployeeSchema,
  updateRewardSchema,
  updateSettingsSchema,
} from '../validation.ts';
import {
  formatRelativeTime,
  getAnalyticsData,
  getDashboardOverview,
} from '../services/analyticsService.ts';
import {
  generateHybridGeminiRecommendations,
  getStoredRecommendations,
  persistAlgorithmicRecommendations,
} from '../services/recommendationService.ts';
import {
  executeAutomationRule,
  listAutomationExecutions,
  listAutomationRules,
  triggerBudgetMonitoringIfActive,
} from '../services/automationService.ts';
import {
  createChatThreadRecord,
  deleteChatThreadRecord,
  listChatThreads,
  processAssistantMessage,
} from '../services/aiAssistantService.ts';
import type {
  Campaign,
  Employee,
  NotificationItem,
  PointTransaction,
  RedemptionRecord,
  RewardItem,
  WorkspaceSettings,
} from '../../src/types.ts';

export const apiRouter = Router();

function formatDisplayDate(iso: string): string {
  const d = new Date(iso.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function mapEmployeeRow(row: Record<string, unknown>, includeDetails = false): Employee {
  const id = String(row.id);
  let mappedRedemptions: RedemptionRecord[] = [];
  let transactions: PointTransaction[] | undefined;

  if (includeDetails) {
    const redemptions = db
      .prepare(`
        SELECT id, employee_id as employeeId, reward_id as rewardId, reward_title as rewardTitle,
               category, campaign_id as campaignId, points_used as pointsUsed, value_inr as valueInr,
               status, created_at as createdAt
        FROM redemptions
        WHERE employee_id = ?
        ORDER BY created_at DESC
      `)
      .all(id) as Array<Omit<RedemptionRecord, 'date' | 'timeAgo'>>;

    mappedRedemptions = redemptions.map((r) => ({
      ...r,
      date: formatDisplayDate(r.createdAt),
      timeAgo: formatRelativeTime(r.createdAt),
    }));

    transactions = db
      .prepare(`
        SELECT id, employee_id as employeeId, campaign_id as campaignId, redemption_id as redemptionId,
               type, points_delta as pointsDelta, balance_after as balanceAfter, description, created_at as createdAt
        FROM transactions
        WHERE employee_id = ?
        ORDER BY created_at DESC
        LIMIT 60
      `)
      .all(id) as PointTransaction[];
  }

  return {
    id,
    name: String(row.name),
    email: String(row.email),
    role: String(row.role),
    department: row.department as Employee['department'],
    location: String(row.location),
    status: row.status as Employee['status'],
    joined: String(row.joined_date),
    manager: String(row.manager),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
    availablePoints: Number(row.available_points),
    lifetimeEarned: Number(row.lifetime_earned),
    lifetimeRedeemed: Number(row.lifetime_redeemed),
    recognitionsCount: Number(row.recognitions_count),
    redemptionsCount: Number(row.redemptions_count),
    engagementScore: Number(row.engagement_score),
    preferences: JSON.parse(String(row.preferences_json || '[]')) as string[],
    isDemo: Boolean(row.is_demo),
    redemptionHistory: mappedRedemptions,
    transactions,
  };
}

function mapCampaignRow(row: Record<string, unknown>): Campaign {
  const startDate = String(row.start_date);
  const endDate = String(row.end_date);
  const status = row.status as Campaign['status'];
  const endDateLabel =
    status === 'Scheduled'
      ? `Starts ${formatDisplayDate(startDate)}`
      : `Ends ${formatDisplayDate(endDate)}`;

  const budget = Number(row.budget);
  const spent = Number(row.spent);
  const redemptions = Number(row.redemptions_count);
  const participants = Number(row.participants_count);

  return {
    id: String(row.id),
    name: String(row.name),
    department: String(row.department),
    description: String(row.description ?? ''),
    budget,
    spent,
    redemptions,
    participantsCount: participants,
    startDate,
    endDate,
    endDateLabel,
    status,
    badgeLabel: row.badge_label ? String(row.badge_label) : status,
    roiScore: spent > 0 ? Number((100 + Math.min(85, redemptions * 3.8 + participants * 2.5)).toFixed(1)) : 0,
    isDemo: Boolean(row.is_demo),
  };
}

function mapSettingsRow(row: Record<string, unknown>): WorkspaceSettings {
  return {
    organizationName: String(row.organization_name),
    pointRatioInr: Number(row.point_ratio_inr),
    pointRatioLabel: String(row.point_ratio_label),
    displayName: String(row.display_name),
    userRole: String(row.user_role),
    timezone: String(row.timezone),
    notifyBudgetThreshold: Boolean(row.notify_budget_threshold),
    notifyExpiryDigest: Boolean(row.notify_expiry_digest),
    notifyWeeklySummary: Boolean(row.notify_weekly_summary),
    aiMinMatchScore: Number(row.ai_min_match_score),
    aiIncludeRationale: Boolean(row.ai_include_rationale),
    automationBudgetWarnPct: Number(row.automation_budget_warn_pct),
    automationBudgetCritPct: Number(row.automation_budget_crit_pct),
    automationExpiryDays: Number(row.automation_expiry_days),
    automationInactivePoints: Number(row.automation_inactive_points),
    automationCooldown: String(row.automation_cooldown),
    automationRequireApproval: Boolean(row.automation_require_approval),
  };
}

// ---------- HEALTH ----------
apiRouter.get('/health', (_req: Request, res: Response) => {
  const empCount = (db.prepare('SELECT COUNT(*) as c FROM employees').get() as { c: number }).c;
  res.json({
    status: 'ok',
    database: 'sqlite',
    employeesCount: empCount,
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
  });
});

// ---------- OVERVIEW & ANALYTICS ----------
apiRouter.get('/dashboard/overview', (_req: Request, res: Response) => {
  res.json(getDashboardOverview());
});

apiRouter.get('/analytics', (req: Request, res: Response) => {
  const rawRange = String(req.query.range ?? '6m');
  const range: '3m' | '6m' | '12m' = rawRange === '3m' || rawRange === '12m' ? rawRange : '6m';
  const department = String(req.query.department ?? 'all');
  res.json(getAnalyticsData(range, department));
});

// ---------- EMPLOYEES CRUD + ALLOCATE ----------
apiRouter.get('/employees', (req: Request, res: Response) => {
  const search = String(req.query.search ?? '').trim().toLowerCase();
  const department = String(req.query.department ?? 'all');
  const status = String(req.query.status ?? 'all');
  const pointsTier = String(req.query.pointsTier ?? 'all');

  const rawPage = req.query.page !== undefined ? Number(req.query.page) : undefined;
  const rawPageSize = req.query.pageSize !== undefined ? Number(req.query.pageSize) : undefined;

  const clauses: string[] = [];
  const params: unknown[] = [];

  if (department && department !== 'all') {
    clauses.push('department = ?');
    params.push(department);
  }
  if (status && status !== 'all') {
    clauses.push('status = ?');
    params.push(status);
  }
  if (pointsTier === 'high') {
    clauses.push('available_points >= 5000');
  } else if (pointsTier === 'mid') {
    clauses.push('available_points >= 2000 AND available_points < 5000');
  } else if (pointsTier === 'low') {
    clauses.push('available_points < 2000');
  }
  if (search) {
    const likePattern = `%${search}%`;
    clauses.push(
      '(LOWER(id) LIKE ? OR LOWER(name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(role) LIKE ? OR LOWER(department) LIKE ? OR LOWER(location) LIKE ? OR LOWER(preferences_json) LIKE ?)'
    );
    params.push(likePattern, likePattern, likePattern, likePattern, likePattern, likePattern, likePattern);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const total = (
    db.prepare(`SELECT COUNT(*) as count FROM employees ${where}`).get(...params) as { count: number }
  ).count;

  const departments = (
    db.prepare('SELECT DISTINCT department FROM employees ORDER BY department ASC').all() as Array<{
      department: string;
    }>
  ).map((d) => d.department);

  let rows: Array<Record<string, unknown>>;
  let page = 1;
  let pageSize = total || 25;
  let totalPages = 1;

  if (rawPage !== undefined || rawPageSize !== undefined) {
    pageSize = Math.min(100, Math.max(5, Number.isFinite(rawPageSize) ? Math.floor(rawPageSize!) : 25));
    totalPages = Math.max(1, Math.ceil(total / pageSize));
    page = Math.min(totalPages, Math.max(1, Number.isFinite(rawPage) ? Math.floor(rawPage!) : 1));
    const offset = (page - 1) * pageSize;
    rows = db
      .prepare(`SELECT * FROM employees ${where} ORDER BY id ASC LIMIT ? OFFSET ?`)
      .all(...params, pageSize, offset) as Array<Record<string, unknown>>;
  } else {
    rows = db
      .prepare(`SELECT * FROM employees ${where} ORDER BY id ASC`)
      .all(...params) as Array<Record<string, unknown>>;
  }

  const employees = rows.map((r) => mapEmployeeRow(r, false));
  res.json({ employees, total, page, pageSize, totalPages, departments });
});

apiRouter.get('/employees/:id', (req: Request, res: Response) => {
  const row = db.prepare('SELECT * FROM employees WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Employee not found.' });
    return;
  }
  res.json({ employee: mapEmployeeRow(row, true) });
});

apiRouter.post('/employees', (req: Request, res: Response) => {
  const parsed = createEmployeeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid employee data.' });
    return;
  }

  const data = parsed.data;
  // Auto-generate unique EMP-XXXX if not provided
  let empId = data.id;
  if (!empId) {
    const existingIds = db.prepare('SELECT id FROM employees').all() as Array<{ id: string }>;
    const maxNum = existingIds.reduce((max, row) => {
      const m = /^EMP-(\d+)$/.exec(row.id);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 1499);
    empId = `EMP-${String(maxNum + 1).padStart(4, '0')}`;
  }

  const joined =
    data.joined ||
    new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });

  try {
    const createTx = db.transaction(() => {
      db.prepare(`
        INSERT INTO employees (
          id, name, email, role, department, location, status, joined_date, manager, avatar_url,
          available_points, lifetime_earned, lifetime_redeemed, recognitions_count, redemptions_count,
          engagement_score, preferences_json, is_demo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0, 78, ?, 0)
      `).run(
        empId,
        data.name,
        data.email.toLowerCase(),
        data.role,
        data.department,
        data.location,
        data.status,
        joined,
        data.manager,
        data.avatarUrl || null,
        data.availablePoints,
        data.availablePoints,
        data.availablePoints > 0 ? 1 : 0,
        JSON.stringify(data.preferences)
      );

      if (data.availablePoints > 0) {
        db.prepare(`
          INSERT INTO transactions (id, employee_id, type, points_delta, balance_after, description)
          VALUES (?, ?, 'allocation', ?, ?, ?)
        `).run(
          `tx-init-${Date.now()}`,
          empId,
          data.availablePoints,
          data.availablePoints,
          'Initial onboarding points balance'
        );
      }
    });
    createTx();

    const created = db.prepare('SELECT * FROM employees WHERE id = ?').get(empId) as Record<string, unknown>;
    res.status(201).json({ employee: mapEmployeeRow(created, true) });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNIQUE')) {
      res.status(409).json({ error: 'An employee with this ID or email already exists.' });
      return;
    }
    res.status(500).json({ error: 'Failed to create employee.' });
  }
});

apiRouter.put('/employees/:id', (req: Request, res: Response) => {
  const parsed = updateEmployeeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid employee update.' });
    return;
  }

  const existing = db.prepare('SELECT * FROM employees WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Employee not found.' });
    return;
  }

  const d = parsed.data;
  try {
    db.prepare(`
      UPDATE employees
      SET name = ?, email = ?, role = ?, department = ?, location = ?, status = ?,
          manager = ?, preferences_json = ?, engagement_score = ?, avatar_url = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(
      d.name ?? existing.name,
      (d.email ?? String(existing.email)).toLowerCase(),
      d.role ?? existing.role,
      d.department ?? existing.department,
      d.location ?? existing.location,
      d.status ?? existing.status,
      d.manager ?? existing.manager,
      d.preferences ? JSON.stringify(d.preferences) : existing.preferences_json,
      d.engagementScore ?? existing.engagement_score,
      d.avatarUrl !== undefined ? d.avatarUrl : existing.avatar_url,
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM employees WHERE id = ?').get(req.params.id) as Record<string, unknown>;
    res.json({ employee: mapEmployeeRow(updated, true) });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNIQUE')) {
      res.status(409).json({ error: 'Email address is already used by another employee.' });
      return;
    }
    res.status(500).json({ error: 'Failed to update employee.' });
  }
});

apiRouter.delete('/employees/:id', (req: Request, res: Response) => {
  const result = db.prepare('DELETE FROM employees WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Employee not found.' });
    return;
  }
  res.json({ deleted: true, id: req.params.id });
});

apiRouter.post('/employees/:id/allocate', (req: Request, res: Response) => {
  const parsed = allocatePointsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid allocation payload.' });
    return;
  }

  const { points, campaignId, reason } = parsed.data;
  const empId = req.params.id;

  const allocTx = db.transaction(() => {
    const emp = db
      .prepare('SELECT id, name, available_points, engagement_score FROM employees WHERE id = ?')
      .get(empId) as { id: string; name: string; available_points: number; engagement_score: number } | undefined;
    if (!emp) {
      throw new Error('NOT_FOUND:Employee not found.');
    }

    const camp = db
      .prepare('SELECT id, name, budget, spent, status FROM campaigns WHERE id = ?')
      .get(campaignId) as { id: string; name: string; budget: number; spent: number; status: string } | undefined;
    if (!camp) {
      throw new Error('NOT_FOUND:Campaign not found.');
    }

    const newBalance = emp.available_points + points;
    const boostedEngagement = Math.min(100, emp.engagement_score + 2);

    db.prepare(`
      UPDATE employees
      SET available_points = ?, lifetime_earned = lifetime_earned + ?,
          recognitions_count = recognitions_count + 1, engagement_score = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(newBalance, points, boostedEngagement, empId);

    const newSpent = camp.spent + points;
    const util = camp.budget > 0 ? (newSpent / camp.budget) * 100 : 0;
    const nextStatus = camp.status === 'Scheduled' ? 'Scheduled' : util >= 80 ? 'Near Cap' : 'Active';

    db.prepare(`
      UPDATE campaigns
      SET spent = ?, participants_count = participants_count + 1, status = ?,
          badge_label = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(newSpent, nextStatus, nextStatus === 'Near Cap' ? 'Near Cap' : camp.status, campaignId);

    db.prepare(`
      INSERT INTO transactions (id, employee_id, campaign_id, type, points_delta, balance_after, description)
      VALUES (?, ?, ?, 'allocation', ?, ?, ?)
    `).run(
      `tx-alloc-${Date.now()}`,
      empId,
      campaignId,
      points,
      newBalance,
      reason?.trim() || `Points allocated under ${camp.name}`
    );

    db.prepare(`
      INSERT INTO notifications (id, title, message, category, type, source, unread, action_label, action_page, target_employee_id)
      VALUES (?, ?, ?, 'redemption', 'redeem', 'Point Allocation', 1, 'View Employee', 'employee-detail', ?)
    `).run(
      `notif-alloc-${Date.now()}`,
      `Points Allocated: ${emp.name}`,
      `${points.toLocaleString('en-IN')} pts granted under ${camp.name}. New balance: ${newBalance.toLocaleString('en-IN')} pts.`,
      empId
    );

    return { empName: emp.name, newBalance };
  });

  try {
    const result = allocTx();
    // Run real budget monitoring workflow if active
    triggerBudgetMonitoringIfActive();
    const updatedEmp = db.prepare('SELECT * FROM employees WHERE id = ?').get(empId) as Record<string, unknown>;
    res.json({ ok: true, ...result, employee: mapEmployeeRow(updatedEmp, true) });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Allocation failed.';
    if (msg.startsWith('NOT_FOUND:')) {
      res.status(404).json({ error: msg.replace('NOT_FOUND:', '') });
      return;
    }
    res.status(500).json({ error: 'Failed to allocate points.' });
  }
});

// ---------- REWARDS CATALOGUE CRUD + TRANSACTIONAL REDEMPTION ----------
apiRouter.get('/rewards', (req: Request, res: Response) => {
  const category = String(req.query.category ?? 'all');
  const availability = String(req.query.availability ?? 'all');
  const search = String(req.query.search ?? '').trim().toLowerCase();

  const clauses: string[] = [];
  const params: unknown[] = [];
  if (category && category !== 'all') {
    clauses.push('rw.category = ?');
    params.push(category);
  }
  if (availability === 'available') {
    clauses.push('rw.is_available = 1 AND rw.stock_quantity > 0');
  } else if (availability === 'unavailable') {
    clauses.push('(rw.is_available = 0 OR rw.stock_quantity = 0)');
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`
      SELECT rw.*, COUNT(r.id) as redemption_count
      FROM rewards rw
      LEFT JOIN redemptions r ON r.reward_id = rw.id AND r.status != 'Cancelled'
      ${where}
      GROUP BY rw.id
      ORDER BY rw.created_at ASC
    `)
    .all(...params) as Array<Record<string, unknown>>;

  let rewards: RewardItem[] = rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    category: r.category as RewardItem['category'],
    description: String(r.description),
    points: Number(r.points_required),
    valueInr: Number(r.value_inr),
    stockQuantity: Number(r.stock_quantity),
    isAvailable: Boolean(r.is_available),
    redemptionCount: Number(r.redemption_count ?? 0),
    imageUrl: String(r.image_url ?? ''),
    badge: r.badge ? String(r.badge) : undefined,
    searchKeywords: String(r.search_keywords ?? ''),
    isDemo: Boolean(r.is_demo),
  }));

  if (search) {
    rewards = rewards.filter(
      (r) =>
        r.title.toLowerCase().includes(search) ||
        r.category.toLowerCase().includes(search) ||
        r.description.toLowerCase().includes(search) ||
        r.searchKeywords.toLowerCase().includes(search)
    );
  }

  res.json({ rewards });
});

apiRouter.post('/rewards', (req: Request, res: Response) => {
  const parsed = createRewardSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid reward payload.' });
    return;
  }

  const d = parsed.data;
  const id = `rew-${Date.now()}`;
  const kw = `${d.title} ${d.category} ${d.description}`.toLowerCase();

  db.prepare(`
    INSERT INTO rewards (id, title, category, description, points_required, value_inr, stock_quantity, is_available, image_url, badge, search_keywords, is_demo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `).run(
    id,
    d.title,
    d.category,
    d.description,
    d.points,
    d.valueInr,
    d.stockQuantity,
    d.isAvailable ? 1 : 0,
    d.imageUrl,
    d.badge ?? null,
    kw
  );

  res.status(201).json({
    reward: {
      id,
      title: d.title,
      category: d.category,
      description: d.description,
      points: d.points,
      valueInr: d.valueInr,
      stockQuantity: d.stockQuantity,
      isAvailable: d.isAvailable,
      redemptionCount: 0,
      imageUrl: d.imageUrl,
      badge: d.badge ?? undefined,
      searchKeywords: kw,
      isDemo: false,
    },
  });
});

apiRouter.put('/rewards/:id', (req: Request, res: Response) => {
  const parsed = updateRewardSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid reward update.' });
    return;
  }

  const existing = db.prepare('SELECT * FROM rewards WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Reward not found.' });
    return;
  }

  const d = parsed.data;
  const title = d.title ?? String(existing.title);
  const category = d.category ?? String(existing.category);
  const description = d.description ?? String(existing.description);
  const kw = `${title} ${category} ${description}`.toLowerCase();

  db.prepare(`
    UPDATE rewards
    SET title = ?, category = ?, description = ?, points_required = ?, value_inr = ?,
        stock_quantity = ?, is_available = ?, image_url = ?, badge = ?, search_keywords = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    title,
    category,
    description,
    d.points ?? Number(existing.points_required),
    d.valueInr ?? Number(existing.value_inr),
    d.stockQuantity ?? Number(existing.stock_quantity),
    d.isAvailable !== undefined ? (d.isAvailable ? 1 : 0) : Number(existing.is_available),
    d.imageUrl !== undefined ? d.imageUrl : String(existing.image_url),
    d.badge !== undefined ? d.badge : existing.badge,
    kw,
    req.params.id
  );

  res.json({ updated: true, id: req.params.id });
});

apiRouter.delete('/rewards/:id', (req: Request, res: Response) => {
  const usage = db
    .prepare('SELECT COUNT(*) as c FROM redemptions WHERE reward_id = ?')
    .get(req.params.id) as { c: number };

  if (usage.c > 0) {
    // Preserve financial/audit history by marking unavailable rather than breaking FK
    db.prepare(`UPDATE rewards SET is_available = 0, updated_at = datetime('now') WHERE id = ?`).run(req.params.id);
    res.json({ archived: true, id: req.params.id, message: 'Reward archived to preserve past redemption audit history.' });
    return;
  }

  const result = db.prepare('DELETE FROM rewards WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Reward not found.' });
    return;
  }
  res.json({ deleted: true, id: req.params.id });
});

/**
 * ACID Transactional Reward Redemption:
 * 1. Verifies reward availability & stock
 * 2. Verifies employee status & available point balance
 * 3. Deducts points & decrements stock
 * 4. Inserts redemption record & financial transaction ledger entry
 * 5. Updates campaign redemption count if attributed
 * 6. Creates real-time notification
 */
apiRouter.post('/rewards/:id/redeem', (req: Request, res: Response) => {
  const parsed = redeemRewardSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid redemption request.' });
    return;
  }

  const rewardId = req.params.id;
  const { employeeId, campaignId, aiRecommended } = parsed.data;

  const redeemTx = db.transaction(() => {
    const reward = db
      .prepare('SELECT * FROM rewards WHERE id = ?')
      .get(rewardId) as
      | {
          id: string;
          title: string;
          category: string;
          points_required: number;
          value_inr: number;
          stock_quantity: number;
          is_available: number;
        }
      | undefined;

    if (!reward) {
      throw new Error('404:Reward not found.');
    }
    if (!reward.is_available || reward.stock_quantity <= 0) {
      throw new Error('409:This reward is currently unavailable or out of stock.');
    }

    const emp = db
      .prepare('SELECT id, name, status, available_points, engagement_score FROM employees WHERE id = ?')
      .get(employeeId) as
      | { id: string; name: string; status: string; available_points: number; engagement_score: number }
      | undefined;

    if (!emp) {
      throw new Error('404:Employee not found.');
    }
    if (emp.status === 'Inactive') {
      throw new Error('409:Inactive employees cannot redeem rewards.');
    }
    if (emp.available_points < reward.points_required) {
      throw new Error(
        `400:${emp.name} has ${emp.available_points.toLocaleString('en-IN')} pts available, but ${reward.title} requires ${reward.points_required.toLocaleString('en-IN')} pts.`
      );
    }

    const newBalance = emp.available_points - reward.points_required;
    const newEngagement = Math.min(100, emp.engagement_score + 3);
    const redemptionId = `red-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const txId = `tx-red-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

    db.prepare(`
      UPDATE employees
      SET available_points = ?, lifetime_redeemed = lifetime_redeemed + ?,
          redemptions_count = redemptions_count + 1, engagement_score = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(newBalance, reward.points_required, newEngagement, emp.id);

    db.prepare(`
      UPDATE rewards
      SET stock_quantity = stock_quantity - 1, updated_at = datetime('now')
      WHERE id = ?
    `).run(reward.id);

    db.prepare(`
      INSERT INTO redemptions (id, employee_id, reward_id, campaign_id, reward_title, category, points_used, value_inr, status, ai_recommended, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Fulfilled', ?, ?)
    `).run(
      redemptionId,
      emp.id,
      reward.id,
      campaignId || null,
      reward.title,
      reward.category,
      reward.points_required,
      reward.value_inr,
      aiRecommended ? 1 : 0,
      nowIso
    );

    db.prepare(`
      INSERT INTO transactions (id, employee_id, campaign_id, redemption_id, type, points_delta, balance_after, description, created_at)
      VALUES (?, ?, ?, ?, 'redemption', ?, ?, ?, ?)
    `).run(
      txId,
      emp.id,
      campaignId || null,
      redemptionId,
      -reward.points_required,
      newBalance,
      `Redeemed ${reward.title}`,
      nowIso
    );

    if (campaignId) {
      db.prepare(`
        UPDATE campaigns
        SET redemptions_count = redemptions_count + 1, updated_at = datetime('now')
        WHERE id = ?
      `).run(campaignId);
    }

    db.prepare(`
      INSERT INTO notifications (id, title, message, category, type, source, unread, action_label, action_page, target_employee_id, created_at)
      VALUES (?, ?, ?, 'redemption', 'redeem', 'Redemptions', 1, 'View Employee', 'employee-detail', ?, ?)
    `).run(
      `notif-red-${Date.now()}`,
      `Reward Redeemed: ${reward.title}`,
      `${emp.name} (${emp.id}) redeemed ${reward.title} for ${reward.points_required.toLocaleString('en-IN')} pts. Remaining balance: ${newBalance.toLocaleString('en-IN')} pts.`,
      emp.id,
      nowIso
    );

    return {
      redemptionId,
      transactionId: txId,
      employeeName: emp.name,
      rewardTitle: reward.title,
      pointsUsed: reward.points_required,
      valueInr: reward.value_inr,
      balanceAfter: newBalance,
      status: 'Fulfilled' as const,
      createdAt: nowIso,
    };
  });

  try {
    const receipt = redeemTx();
    res.status(201).json({ ok: true, receipt });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Redemption failed.';
    if (msg.startsWith('404:')) {
      res.status(404).json({ error: msg.slice(4) });
      return;
    }
    if (msg.startsWith('409:')) {
      res.status(409).json({ error: msg.slice(4) });
      return;
    }
    if (msg.startsWith('400:')) {
      res.status(400).json({ error: msg.slice(4) });
      return;
    }
    res.status(500).json({ error: 'Transaction failed and was rolled back safely.' });
  }
});

// ---------- CAMPAIGNS CRUD ----------
apiRouter.get('/campaigns', (req: Request, res: Response) => {
  const status = String(req.query.status ?? 'all');
  const where = status && status !== 'all' ? 'WHERE status = ?' : '';
  const params = status && status !== 'all' ? [status] : [];
  const rows = db
    .prepare(`SELECT * FROM campaigns ${where} ORDER BY created_at DESC`)
    .all(...params) as Array<Record<string, unknown>>;
  res.json({ campaigns: rows.map(mapCampaignRow) });
});

apiRouter.post('/campaigns', (req: Request, res: Response) => {
  const parsed = createCampaignSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid campaign data.' });
    return;
  }

  const d = parsed.data;
  if (d.endDate < d.startDate) {
    res.status(400).json({ error: 'End date must be on or after start date.' });
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const status = d.status ?? (d.startDate > today ? 'Scheduled' : 'Active');
  const id = `camp-${Date.now()}`;

  db.prepare(`
    INSERT INTO campaigns (id, name, department, description, budget, spent, redemptions_count, participants_count, start_date, end_date, status, badge_label, is_demo)
    VALUES (?, ?, ?, ?, ?, 0, 0, 0, ?, ?, ?, ?, 0)
  `).run(id, d.name, d.department, d.description, d.budget, d.startDate, d.endDate, status, status);

  const row = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({ campaign: mapCampaignRow(row) });
});

apiRouter.put('/campaigns/:id', (req: Request, res: Response) => {
  const parsed = updateCampaignSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid campaign update.' });
    return;
  }

  const existing = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Campaign not found.' });
    return;
  }

  const d = parsed.data;
  const startDate = d.startDate ?? String(existing.start_date);
  const endDate = d.endDate ?? String(existing.end_date);
  if (endDate < startDate) {
    res.status(400).json({ error: 'End date must be on or after start date.' });
    return;
  }

  const budget = d.budget ?? Number(existing.budget);
  const spent = Number(existing.spent);
  const util = budget > 0 ? (spent / budget) * 100 : 0;
  let status = d.status ?? (existing.status as Campaign['status']);
  if (!d.status && status !== 'Scheduled' && status !== 'Paused' && status !== 'Completed') {
    status = util >= 80 ? 'Near Cap' : 'Active';
  }

  db.prepare(`
    UPDATE campaigns
    SET name = ?, department = ?, description = ?, budget = ?, start_date = ?, end_date = ?,
        status = ?, badge_label = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    d.name ?? existing.name,
    d.department ?? existing.department,
    d.description ?? existing.description,
    budget,
    startDate,
    endDate,
    status,
    status,
    req.params.id
  );

  triggerBudgetMonitoringIfActive();

  const updated = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(req.params.id) as Record<string, unknown>;
  res.json({ campaign: mapCampaignRow(updated) });
});

apiRouter.delete('/campaigns/:id', (req: Request, res: Response) => {
  const result = db.prepare('DELETE FROM campaigns WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Campaign not found.' });
    return;
  }
  res.json({ deleted: true, id: req.params.id });
});

// ---------- AI RECOMMENDATIONS ----------
apiRouter.get('/recommendations/:employeeId', (req: Request, res: Response) => {
  try {
    const recommendations = getStoredRecommendations(req.params.employeeId);
    res.json({ recommendations });
  } catch (err: unknown) {
    res.status(404).json({ error: err instanceof Error ? err.message : 'Employee not found.' });
  }
});

apiRouter.post('/recommendations/:employeeId/generate', async (req: Request, res: Response) => {
  const mode = String((req.body as { mode?: string })?.mode ?? 'hybrid');
  try {
    if (mode === 'algorithmic') {
      const recommendations = persistAlgorithmicRecommendations(req.params.employeeId);
      res.json({ recommendations, usedGemini: false });
      return;
    }
    const result = await generateHybridGeminiRecommendations(req.params.employeeId);
    res.json(result);
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to generate AI recommendations.';
    const status = errorMessage.includes('GEMINI_API_KEY')
      ? 503
      : errorMessage.includes('not found')
      ? 404
      : 500;
    res.status(status).json({ error: errorMessage });
  }
});

apiRouter.post('/recommendations/:employeeId/send', (req: Request, res: Response) => {
  const rewardId = String((req.body as { rewardId?: string })?.rewardId ?? '');
  if (!rewardId) {
    res.status(400).json({ error: 'rewardId is required.' });
    return;
  }

  const emp = db.prepare('SELECT id, name FROM employees WHERE id = ?').get(req.params.employeeId) as
    | { id: string; name: string }
    | undefined;
  const reward = db.prepare('SELECT id, title FROM rewards WHERE id = ?').get(rewardId) as
    | { id: string; title: string }
    | undefined;
  if (!emp || !reward) {
    res.status(404).json({ error: 'Employee or reward not found.' });
    return;
  }

  db.prepare(`
    UPDATE ai_recommendations SET sent = 1 WHERE employee_id = ? AND reward_id = ?
  `).run(emp.id, reward.id);

  db.prepare(`
    INSERT INTO notifications (id, title, message, category, type, source, unread, action_label, action_page, target_employee_id)
    VALUES (?, ?, ?, 'engagement', 'bolt', 'AI Recommendations', 0, 'View Employee', 'employee-detail', ?)
  `).run(
    `notif-rec-${Date.now()}`,
    `Recommendation Sent to ${emp.name}`,
    `Dispatched personalized suggestion for "${reward.title}" to ${emp.name} (${emp.id}).`,
    emp.id
  );

  res.json({ ok: true, recommendations: getStoredRecommendations(emp.id) });
});

// ---------- AUTOMATION CENTER ----------
apiRouter.get('/automations', (_req: Request, res: Response) => {
  res.json({
    automations: listAutomationRules(),
    executions: listAutomationExecutions(30),
  });
});

apiRouter.put('/automations/:id', (req: Request, res: Response) => {
  const parsed = updateAutomationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid automation update.' });
    return;
  }

  const existing = db.prepare('SELECT * FROM automation_rules WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Automation rule not found.' });
    return;
  }

  const d = parsed.data;
  db.prepare(`
    UPDATE automation_rules
    SET status = ?, channel = ?, trigger_summary = ?, threshold_value = ?,
        secondary_threshold = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    d.status ?? existing.status,
    d.channel ?? existing.channel,
    d.trigger ?? existing.trigger_summary,
    d.thresholdValue ?? existing.threshold_value,
    d.secondaryThreshold !== undefined ? d.secondaryThreshold : existing.secondary_threshold,
    req.params.id
  );

  res.json({
    automations: listAutomationRules(),
    executions: listAutomationExecutions(30),
  });
});

apiRouter.post('/automations/:id/run', (req: Request, res: Response) => {
  try {
    const execution = executeAutomationRule(req.params.id, 'Manual');
    res.json({
      execution,
      automations: listAutomationRules(),
      executions: listAutomationExecutions(30),
    });
  } catch (err: unknown) {
    res.status(404).json({ error: err instanceof Error ? err.message : 'Automation rule not found.' });
  }
});

// ---------- NOTIFICATIONS ----------
apiRouter.get('/notifications', (req: Request, res: Response) => {
  const category = String(req.query.category ?? 'all');
  const unreadOnly = req.query.unread === 'true';

  const clauses: string[] = [];
  const params: unknown[] = [];
  if (category && category !== 'all') {
    clauses.push('category = ?');
    params.push(category);
  }
  if (unreadOnly) {
    clauses.push('unread = 1');
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM notifications ${where} ORDER BY created_at DESC LIMIT 60`)
    .all(...params) as Array<Record<string, unknown>>;

  const notifications: NotificationItem[] = rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    message: String(r.message),
    category: r.category as NotificationItem['category'],
    source: String(r.source),
    createdAt: String(r.created_at),
    timeAndSource: `${formatRelativeTime(String(r.created_at))} · ${String(r.source)}`,
    unread: Boolean(r.unread),
    type: r.type as NotificationItem['type'],
    actionLabel: String(r.action_label),
    actionPage: r.action_page as NotificationItem['actionPage'],
    targetEmployeeId: r.target_employee_id ? String(r.target_employee_id) : undefined,
  }));

  res.json({ notifications });
});

apiRouter.patch('/notifications/:id/read', (req: Request, res: Response) => {
  db.prepare('UPDATE notifications SET unread = 0 WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

apiRouter.post('/notifications/mark-all-read', (_req: Request, res: Response) => {
  db.prepare('UPDATE notifications SET unread = 0 WHERE unread = 1').run();
  res.json({ ok: true });
});

// ---------- SETTINGS ----------
apiRouter.get('/settings', (_req: Request, res: Response) => {
  const row = db.prepare('SELECT * FROM settings WHERE id = 1').get() as Record<string, unknown>;
  res.json({ settings: mapSettingsRow(row) });
});

apiRouter.put('/settings', (req: Request, res: Response) => {
  const parsed = updateSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid settings payload.' });
    return;
  }

  const d = parsed.data;
  const updateTx = db.transaction(() => {
    db.prepare(`
      UPDATE settings
      SET organization_name = ?, point_ratio_inr = ?, point_ratio_label = ?, display_name = ?,
          user_role = ?, timezone = ?, notify_budget_threshold = ?, notify_expiry_digest = ?,
          notify_weekly_summary = ?, ai_min_match_score = ?, ai_include_rationale = ?,
          automation_budget_warn_pct = ?, automation_budget_crit_pct = ?, automation_expiry_days = ?,
          automation_inactive_points = ?, automation_cooldown = ?, automation_require_approval = ?,
          updated_at = datetime('now')
      WHERE id = 1
    `).run(
      d.organizationName,
      d.pointRatioInr,
      d.pointRatioLabel,
      d.displayName,
      d.userRole,
      d.timezone,
      d.notifyBudgetThreshold ? 1 : 0,
      d.notifyExpiryDigest ? 1 : 0,
      d.notifyWeeklySummary ? 1 : 0,
      d.aiMinMatchScore,
      d.aiIncludeRationale ? 1 : 0,
      d.automationBudgetWarnPct,
      d.automationBudgetCritPct,
      d.automationExpiryDays,
      d.automationInactivePoints,
      d.automationCooldown,
      d.automationRequireApproval ? 1 : 0
    );

    // Sync automation rule thresholds with workspace settings
    db.prepare(`
      UPDATE automation_rules
      SET threshold_value = ?, secondary_threshold = ?,
          trigger_summary = ?
      WHERE rule_key = 'budget_monitoring'
    `).run(
      d.automationBudgetWarnPct,
      d.automationBudgetCritPct,
      `Campaign spend ≥ ${d.automationBudgetWarnPct}% (Warning) / ≥ ${d.automationBudgetCritPct}% (Critical)`
    );

    db.prepare(`
      UPDATE automation_rules
      SET threshold_value = ?, trigger_summary = ?
      WHERE rule_key = 'expiry_alerts'
    `).run(d.automationExpiryDays, `Campaign ending within ${d.automationExpiryDays} days`);

    db.prepare(`
      UPDATE automation_rules
      SET threshold_value = ?, trigger_summary = ?
      WHERE rule_key = 'engagement_monitoring'
    `).run(
      d.automationInactivePoints,
      `Available points ≥ ${d.automationInactivePoints.toLocaleString('en-IN')} pts OR engagement < 70%`
    );
  });
  updateTx();

  const row = db.prepare('SELECT * FROM settings WHERE id = 1').get() as Record<string, unknown>;
  res.json({ settings: mapSettingsRow(row) });
});

// ---------- AI ASSISTANT ----------
apiRouter.get('/ai/threads', (_req: Request, res: Response) => {
  res.json({ threads: listChatThreads() });
});

apiRouter.post('/ai/threads', (req: Request, res: Response) => {
  const title = typeof req.body?.title === 'string' ? req.body.title : undefined;
  const thread = createChatThreadRecord(title);
  res.status(201).json({ thread });
});

apiRouter.delete('/ai/threads/:id', (req: Request, res: Response) => {
  deleteChatThreadRecord(req.params.id);
  res.json({ deleted: true });
});

apiRouter.post('/ai/chat', async (req: Request, res: Response) => {
  const parsed = chatMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid chat message.' });
    return;
  }

  try {
    const result = await processAssistantMessage(parsed.data.threadId, parsed.data.message);
    res.json({
      ...result,
      threads: listChatThreads(),
    });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to generate AI response.';
    const status = errorMessage.includes('GEMINI_API_KEY')
      ? 503
      : errorMessage.includes('not found')
      ? 404
      : 500;
    res.status(status).json({ error: errorMessage });
  }
});
