import { GoogleGenAI } from '@google/genai';
import { db } from '../db.ts';
import type { ChatMessage, ChatThread } from '../../src/types.ts';
import { getDashboardOverview } from './analyticsService.ts';
import { computeAlgorithmicRecommendations } from './recommendationService.ts';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function listChatThreads(): ChatThread[] {
  const threads = db
    .prepare('SELECT id, title, created_at as createdAt FROM chat_threads ORDER BY updated_at DESC')
    .all() as Array<{ id: string; title: string; createdAt: string }>;

  const msgStmt = db.prepare(`
    SELECT id, role, text, chart_title as chartTitle, chart_period as chartPeriod,
           chart_data_json as chartDataJson, is_error as isError, created_at as createdAt
    FROM chat_messages
    WHERE thread_id = ?
    ORDER BY created_at ASC, rowid ASC
  `);

  return threads.map((t) => {
    const msgs = msgStmt.all(t.id) as Array<{
      id: string;
      role: 'user' | 'assistant';
      text: string;
      chartTitle: string | null;
      chartPeriod: string | null;
      chartDataJson: string | null;
      isError: number;
      createdAt: string;
    }>;
    return {
      id: t.id,
      title: t.title,
      createdAt: t.createdAt,
      messages: msgs.map((m) => ({
        id: m.id,
        role: m.role,
        text: m.text,
        chartTitle: m.chartTitle ?? undefined,
        chartPeriod: m.chartPeriod ?? undefined,
        chartData: m.chartDataJson ? JSON.parse(m.chartDataJson) : undefined,
        error: Boolean(m.isError),
        createdAt: m.createdAt,
      })),
    };
  });
}

export function createChatThreadRecord(title?: string): ChatThread {
  const id = `thread-${Date.now()}`;
  const count = (db.prepare('SELECT COUNT(*) as cnt FROM chat_threads').get() as { cnt: number }).cnt;
  const threadTitle = title?.trim() || `Workspace Analysis #${count + 1}`;
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  db.prepare('INSERT INTO chat_threads (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)').run(
    id,
    threadTitle,
    now,
    now
  );
  return { id, title: threadTitle, createdAt: now, messages: [] };
}

export function deleteChatThreadRecord(threadId: string): void {
  db.prepare('DELETE FROM chat_threads WHERE id = ?').run(threadId);
}

/**
 * Retrieves verified live application data from SQLite to ground every Gemini assistant response.
 */
function buildLiveDatabaseContext(userQuery: string): {
  contextText: string;
  suggestedChart?: {
    chartTitle: string;
    chartPeriod: string;
    chartData: Array<{ label: string; value: number; color: 'teal' | 'violet' }>;
  };
} {
  const overview = getDashboardOverview();
  const settings = db
    .prepare('SELECT organization_name, point_ratio_label FROM settings WHERE id = 1')
    .get() as { organization_name: string; point_ratio_label: string };

  const campaigns = db
    .prepare('SELECT name, department, budget, spent, redemptions_count, participants_count, start_date, end_date, status FROM campaigns ORDER BY spent DESC')
    .all() as Array<{
    name: string;
    department: string;
    budget: number;
    spent: number;
    redemptions_count: number;
    participants_count: number;
    start_date: string;
    end_date: string;
    status: string;
  }>;

  const statusSummary = db
    .prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) as activeCount,
        SUM(CASE WHEN status = 'On Leave' THEN 1 ELSE 0 END) as onLeaveCount,
        SUM(CASE WHEN status = 'Inactive' THEN 1 ELSE 0 END) as inactiveCount,
        SUM(CASE WHEN available_points >= 5000 THEN 1 ELSE 0 END) as highTierCount,
        SUM(CASE WHEN available_points >= 2000 AND available_points < 5000 THEN 1 ELSE 0 END) as midTierCount,
        SUM(CASE WHEN available_points < 2000 THEN 1 ELSE 0 END) as lowTierCount,
        COALESCE(SUM(available_points), 0) as totalUnredeemedPoints
      FROM employees
    `)
    .get() as {
    total: number;
    activeCount: number;
    onLeaveCount: number;
    inactiveCount: number;
    highTierCount: number;
    midTierCount: number;
    lowTierCount: number;
    totalUnredeemedPoints: number;
  };

  interface CompactEmpRow {
    id: string;
    name: string;
    role: string;
    department: string;
    location: string;
    status: string;
    available_points: number;
    lifetime_earned: number;
    lifetime_redeemed: number;
    engagement_score: number;
    preferences_json: string;
  }

  const topUnusedEmployees = db
    .prepare(`
      SELECT id, name, role, department, location, status, available_points, lifetime_earned, lifetime_redeemed, engagement_score, preferences_json
      FROM employees
      ORDER BY available_points DESC
      LIMIT 15
    `)
    .all() as CompactEmpRow[];

  const lowEngagementEmployees = db
    .prepare(`
      SELECT id, name, role, department, location, status, available_points, lifetime_earned, lifetime_redeemed, engagement_score, preferences_json
      FROM employees
      WHERE status = 'Active'
      ORDER BY engagement_score ASC, available_points DESC
      LIMIT 10
    `)
    .all() as CompactEmpRow[];

  const rewards = db
    .prepare('SELECT title, category, points_required, value_inr, stock_quantity, is_available FROM rewards ORDER BY points_required ASC')
    .all() as Array<{
    title: string;
    category: string;
    points_required: number;
    value_inr: number;
    stock_quantity: number;
    is_available: number;
  }>;

  const qLower = userQuery.toLowerCase();

  // Match any specific employee(s) referenced in the query across all 300 employees
  const allNamesAndIds = db
    .prepare('SELECT id, name, department FROM employees')
    .all() as Array<{ id: string; name: string; department: string }>;

  const matchedEmpRef =
    allNamesAndIds.find(
      (e) => qLower.includes(e.id.toLowerCase()) || qLower.includes(e.name.toLowerCase())
    ) ??
    allNamesAndIds.find((e) => {
      const first = e.name.split(' ')[0].toLowerCase();
      return first.length >= 4 && new RegExp(`\\b${first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(qLower);
    });

  let matchedEmpRecText = '';
  if (matchedEmpRef) {
    const matchedEmp = db
      .prepare('SELECT id, name, role, department, location, status, available_points, lifetime_earned, lifetime_redeemed, engagement_score, preferences_json FROM employees WHERE id = ?')
      .get(matchedEmpRef.id) as CompactEmpRow | undefined;

    if (matchedEmp) {
      const scored = computeAlgorithmicRecommendations(matchedEmp.id);
      matchedEmpRecText =
        `\nSPECIFICALLY REFERENCED EMPLOYEE:\n` +
        `- ${matchedEmp.name} (${matchedEmp.id}, ${matchedEmp.role}, ${matchedEmp.department}, ${matchedEmp.location}, ${matchedEmp.status}): Available ${matchedEmp.available_points} pts, Earned ${matchedEmp.lifetime_earned} pts, Redeemed ${matchedEmp.lifetime_redeemed} pts, Engagement ${matchedEmp.engagement_score}%, Preferences: ${matchedEmp.preferences_json}\n` +
        `PERSONALIZED RECOMMENDATIONS FOR ${matchedEmp.name} (${matchedEmp.id}):\n` +
        scored.primary
          .map(
            (c, i) =>
              `${i + 1}. ${c.reward.title} (${c.reward.category}, ${c.reward.points_required} pts, Score: ${c.algorithmScore}%) — ${c.whyFits}`
          )
          .join('\n');
    }
  }

  // Decide if an inline chart enriches this answer
  let suggestedChart: {
    chartTitle: string;
    chartPeriod: string;
    chartData: Array<{ label: string; value: number; color: 'teal' | 'violet' }>;
  } | undefined;

  if (qLower.includes('department') || qLower.includes('engagement')) {
    suggestedChart = {
      chartTitle: 'Department Engagement Rate',
      chartPeriod: 'Live SQLite Data (All Employees)',
      chartData: overview.departmentEngagement.slice(0, 6).map((d, idx) => ({
        label: d.department,
        value: d.engagementRate,
        color: idx < 3 ? 'teal' : 'violet',
      })),
    };
  } else if (qLower.includes('campaign') || qLower.includes('budget') || qLower.includes('expenditure') || qLower.includes('spend')) {
    suggestedChart = {
      chartTitle: 'Campaign Budget Utilisation (%)',
      chartPeriod: 'Live SQLite Data',
      chartData: campaigns
        .filter((c) => c.budget > 0)
        .slice(0, 4)
        .map((c, idx) => ({
          label: c.name,
          value: Number(((c.spent / c.budget) * 100).toFixed(1)),
          color: idx % 2 === 0 ? 'teal' : 'violet',
        })),
    };
  }

  const contextText = `ORGANIZATION: ${settings.organization_name} (${settings.point_ratio_label})
LIVE KPI SUMMARY (COMPLETE ${statusSummary.total}-EMPLOYEE DATASET):
- Total Employees: ${overview.kpis.totalEmployees} (${statusSummary.activeCount} Active, ${statusSummary.onLeaveCount} On Leave, ${statusSummary.inactiveCount} Inactive)
- Point Balance Tiers: ${statusSummary.highTierCount} with 5,000+ pts, ${statusSummary.midTierCount} with 2,000–4,999 pts, ${statusSummary.lowTierCount} under 2,000 pts (Total Unredeemed: ${statusSummary.totalUnredeemedPoints.toLocaleString('en-IN')} pts)
- Total Rewards in Catalogue: ${overview.kpis.totalRewards} (${overview.kpis.availableRewards} Available across ${overview.kpis.categoriesCount} categories)
- Active Campaigns: ${overview.kpis.activeCampaigns} (${overview.kpis.expiringSoonCampaigns} expiring soon)
- Total Redemptions: ${overview.kpis.totalRedemptions} (Avg ${overview.kpis.avgPointsPerRedemption} pts/redemption)
- Total Points Distributed: ${overview.kpis.totalPointsDistributed.toLocaleString('en-IN')} pts | Redeemed: ${overview.kpis.totalPointsRedeemed.toLocaleString('en-IN')} pts (${overview.kpis.pointsUtilizationPct}% utilization)
- Total Campaign Budget: ₹${overview.kpis.totalCampaignBudget.toLocaleString('en-IN')} | Total Expenditure: ₹${overview.kpis.totalCampaignExpenditure.toLocaleString('en-IN')} (${overview.kpis.budgetUtilizationPct}%) | Remaining: ₹${overview.kpis.remainingBudget.toLocaleString('en-IN')}
- Average Employee Engagement Rate: ${overview.kpis.employeeEngagementRate}%

DEPARTMENT ANALYTICS (ALL ${overview.departmentEngagement.length} DEPARTMENTS):
${overview.departmentEngagement.map((d) => `- ${d.department}: ${d.engagementRate}% engagement, ${d.employeeCount} employees (${d.activeCount} active), ${d.redemptions} redemptions, ${d.utilizationPct}% points utilization`).join('\n')}

POPULAR REWARDS:
${overview.popularRewards.map((r) => `- ${r.title} (${r.category}): ${r.redemptionsCount} redemptions, ₹${r.totalValueInr.toLocaleString('en-IN')} redeemed value`).join('\n')}

MONTHLY REDEMPTION TRENDS:
${overview.monthlyTrends.map((m) => `- ${m.month}: ${m.redemptions} redemptions, ${m.pointsRedeemed.toLocaleString('en-IN')} pts redeemed, ${m.pointsIssued.toLocaleString('en-IN')} pts issued`).join('\n')}

CAMPAIGNS:
${campaigns.map((c) => `- ${c.name} (${c.department}, ${c.status}): Budget ₹${c.budget.toLocaleString('en-IN')}, Spent ₹${c.spent.toLocaleString('en-IN')} (${c.budget > 0 ? ((c.spent / c.budget) * 100).toFixed(1) : '0.0'}%), ${c.participants_count} participants, ${c.redemptions_count} redemptions, ${c.start_date} to ${c.end_date}`).join('\n')}

TOP 15 EMPLOYEES BY UNUSED AVAILABLE POINTS:
${topUnusedEmployees.map((e) => `- ${e.name} (${e.id}, ${e.role}, ${e.department}, ${e.status}): Available ${e.available_points} pts, Earned ${e.lifetime_earned} pts, Engagement ${e.engagement_score}%, Preferences: ${e.preferences_json}`).join('\n')}

LOWEST ENGAGEMENT ACTIVE EMPLOYEES (TOP 10 FOR OUTREACH):
${lowEngagementEmployees.map((e) => `- ${e.name} (${e.id}, ${e.department}): Engagement ${e.engagement_score}%, Available ${e.available_points} pts`).join('\n')}

REWARDS CATALOGUE:
${rewards.map((r) => `- ${r.title} (${r.category}): ${r.points_required} pts (₹${r.value_inr}), Stock ${r.stock_quantity}, Available: ${r.is_available ? 'Yes' : 'No'}`).join('\n')}${matchedEmpRecText}`;

  return { contextText, suggestedChart };
}

export async function processAssistantMessage(
  threadId: string,
  userText: string
): Promise<{ userMessage: ChatMessage; assistantMessage: ChatMessage }> {
  const thread = db.prepare('SELECT id, title FROM chat_threads WHERE id = ?').get(threadId) as
    | { id: string; title: string }
    | undefined;

  if (!thread) {
    throw new Error('Conversation thread not found.');
  }

  const nowUser = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const userMsgId = `msg-${Date.now()}-u`;

  // Fetch prior messages before saving new one
  const prior = db
    .prepare('SELECT role, text FROM chat_messages WHERE thread_id = ? AND is_error = 0 ORDER BY created_at ASC, rowid ASC LIMIT 10')
    .all(threadId) as Array<{ role: 'user' | 'assistant'; text: string }>;

  db.prepare(`
    INSERT INTO chat_messages (id, thread_id, role, text, is_error, created_at)
    VALUES (?, ?, 'user', ?, 0, ?)
  `).run(userMsgId, threadId, userText, nowUser);

  // Update generic thread title with first question
  if (prior.length === 0 && thread.title.startsWith('Workspace Analysis')) {
    const shortTitle = userText.length > 42 ? `${userText.slice(0, 39)}...` : userText;
    db.prepare('UPDATE chat_threads SET title = ?, updated_at = ? WHERE id = ?').run(
      shortTitle,
      nowUser,
      threadId
    );
  } else {
    db.prepare('UPDATE chat_threads SET updated_at = ? WHERE id = ?').run(nowUser, threadId);
  }

  const userMessage: ChatMessage = {
    id: userMsgId,
    role: 'user',
    text: userText,
    createdAt: nowUser,
  };

  const { contextText, suggestedChart } = buildLiveDatabaseContext(userText);
  const ai = getAiClient();

  const systemInstruction = `You are the RewardIQ Business Intelligence Assistant for an enterprise employee rewards and engagement platform (using Indian Rupees ₹ and reward points).
Answer accurately and concisely using ONLY the live database metrics provided below.
Never fabricate figures outside the live database snapshot. Format INR using Indian numbering (e.g. ₹48,50,000). Keep answers executive-ready (2-5 sentences or crisp bullet points).

LIVE DATABASE SNAPSHOT:
${contextText}`;

  const historyText = prior
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
    .join('\n');
  const prompt = historyText
    ? `${historyText}\nUser: ${userText}\nAssistant:`
    : userText;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
    },
  });

  const replyText = response.text?.trim();
  if (!replyText) {
    throw new Error('Gemini AI returned an empty response.');
  }

  const nowBot = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const botMsgId = `msg-${Date.now() + 1}-a`;

  db.prepare(`
    INSERT INTO chat_messages (id, thread_id, role, text, chart_title, chart_period, chart_data_json, is_error, created_at)
    VALUES (?, ?, 'assistant', ?, ?, ?, ?, 0, ?)
  `).run(
    botMsgId,
    threadId,
    replyText,
    suggestedChart?.chartTitle ?? null,
    suggestedChart?.chartPeriod ?? null,
    suggestedChart ? JSON.stringify(suggestedChart.chartData) : null,
    nowBot
  );
  db.prepare('UPDATE chat_threads SET updated_at = ? WHERE id = ?').run(nowBot, threadId);

  const assistantMessage: ChatMessage = {
    id: botMsgId,
    role: 'assistant',
    text: replyText,
    chartTitle: suggestedChart?.chartTitle,
    chartPeriod: suggestedChart?.chartPeriod,
    chartData: suggestedChart?.chartData,
    createdAt: nowBot,
  };

  return { userMessage, assistantMessage };
}
