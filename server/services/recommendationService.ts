import { GoogleGenAI, Type } from '@google/genai';
import { db } from '../db.ts';
import type { AIRecommendationEntry } from '../../src/types.ts';

interface EmployeeRow {
  id: string;
  name: string;
  role: string;
  department: string;
  available_points: number;
  engagement_score: number;
  preferences_json: string;
}

interface RewardRow {
  id: string;
  title: string;
  category: string;
  description: string;
  points_required: number;
  value_inr: number;
  stock_quantity: number;
  is_available: number;
}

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

function normalizePrefMatch(pref: string, category: string, title: string): boolean {
  const p = pref.toLowerCase();
  const c = category.toLowerCase();
  const t = title.toLowerCase();
  if (c.includes(p) || p.includes(c)) return true;
  if (p.includes('travel') && c.includes('travel')) return true;
  if (p.includes('gift') && c.includes('gift')) return true;
  if (p.includes('shop') && c.includes('shop')) return true;
  if (p.includes('food') && c.includes('food')) return true;
  if ((p.includes('lifestyle') || p.includes('wellness') || p.includes('tech')) && (c.includes('lifestyle') || t.includes('spa') || t.includes('garmin') || t.includes('croma'))) {
    return true;
  }
  return false;
}

export interface ScoredCandidate {
  reward: RewardRow;
  algorithmScore: number;
  affordable: boolean;
  whyFits: string;
  popularityCount: number;
}

/**
 * Multi-factor deterministic scoring engine grounded in SQLite employee profile,
 * preferences, available balance, redemption history, and org/department popularity.
 */
export function computeAlgorithmicRecommendations(employeeId: string): {
  employee: EmployeeRow;
  primary: ScoredCandidate[];
  alternatives: ScoredCandidate[];
} {
  const employee = db
    .prepare('SELECT id, name, role, department, available_points, engagement_score, preferences_json FROM employees WHERE id = ?')
    .get(employeeId) as EmployeeRow | undefined;

  if (!employee) {
    throw new Error(`Employee ${employeeId} not found.`);
  }

  const preferences: string[] = JSON.parse(employee.preferences_json || '[]');
  const rewards = db
    .prepare('SELECT id, title, category, description, points_required, value_inr, stock_quantity, is_available FROM rewards WHERE is_available = 1 AND stock_quantity > 0')
    .all() as RewardRow[];

  const history = db
    .prepare('SELECT reward_id, category, points_used FROM redemptions WHERE employee_id = ? AND status != \'Cancelled\' ORDER BY created_at DESC')
    .all(employeeId) as Array<{ reward_id: string; category: string; points_used: number }>;

  const popRows = db
    .prepare('SELECT reward_id, COUNT(*) as cnt FROM redemptions WHERE status != \'Cancelled\' GROUP BY reward_id')
    .all() as Array<{ reward_id: string; cnt: number }>;
  const popMap = new Map(popRows.map((r) => [r.reward_id, r.cnt]));
  const maxPop = Math.max(1, ...popRows.map((r) => r.cnt));

  const deptPopRows = db
    .prepare(`
      SELECT r.reward_id, COUNT(*) as cnt
      FROM redemptions r
      JOIN employees e ON e.id = r.employee_id
      WHERE e.department = ? AND r.status != 'Cancelled'
      GROUP BY r.reward_id
    `)
    .all(employee.department) as Array<{ reward_id: string; cnt: number }>;
  const deptPopMap = new Map(deptPopRows.map((r) => [r.reward_id, r.cnt]));

  const pastCategories = new Set(history.map((h) => h.category));
  const mostRecentRewardId = history[0]?.reward_id;

  const scored: ScoredCandidate[] = rewards.map((rw) => {
    let score = 42; // baseline
    const reasons: string[] = [];

    // 1. Stated preference alignment (up to +28)
    let matchedPrefIdx = -1;
    preferences.forEach((pref, idx) => {
      if (matchedPrefIdx === -1 && normalizePrefMatch(pref, rw.category, rw.title)) {
        matchedPrefIdx = idx;
      }
    });
    if (matchedPrefIdx === 0) {
      score += 28;
      reasons.push(`directly matches ${employee.name.split(' ')[0]}'s #1 preference (${preferences[0]})`);
    } else if (matchedPrefIdx === 1) {
      score += 21;
      reasons.push(`aligns with stated preference for ${preferences[1]}`);
    } else if (matchedPrefIdx >= 2) {
      score += 15;
      reasons.push(`fits secondary preference (${preferences[matchedPrefIdx]})`);
    }

    // 2. Balance affordability & optimal point utilization (up to +18)
    const affordable = employee.available_points >= rw.points_required;
    if (affordable) {
      const ratio = employee.available_points > 0 ? rw.points_required / employee.available_points : 0;
      if (ratio >= 0.35 && ratio <= 0.92) {
        score += 18;
        reasons.push(`optimally utilizes ${rw.points_required.toLocaleString('en-IN')} of ${employee.available_points.toLocaleString('en-IN')} available pts`);
      } else {
        score += 13;
        reasons.push(`immediately redeemable within the ${employee.available_points.toLocaleString('en-IN')} pt balance`);
      }
    } else {
      const gap = rw.points_required - employee.available_points;
      if (gap <= 1500) {
        score += 4;
        reasons.push(`stretch goal only ${gap.toLocaleString('en-IN')} pts above current balance`);
      } else {
        score -= 10;
        reasons.push(`aspirational reward (${gap.toLocaleString('en-IN')} pts above current balance)`);
      }
    }

    // 3. Past redemption category affinity & freshness (up to +7)
    if (pastCategories.has(rw.category)) {
      score += rw.id === mostRecentRewardId ? 3 : 7;
      reasons.push(`consistent with past ${rw.category} redemptions`);
    }

    // 4. Org & department popularity signal (up to +5)
    const orgPop = popMap.get(rw.id) ?? 0;
    const deptPop = deptPopMap.get(rw.id) ?? 0;
    score += Math.round((orgPop / maxPop) * 3) + (deptPop > 0 ? 2 : 0);
    if (deptPop > 0) {
      reasons.push(`popular across ${employee.department}`);
    }

    const boundedScore = Math.max(55, Math.min(99, Math.round(score)));
    const summaryReason =
      reasons.length > 0
        ? `${reasons[0].charAt(0).toUpperCase() + reasons[0].slice(1)}${reasons[1] ? ` and ${reasons[1]}` : ''}.`
        : `High-value ${rw.category} option well suited for ${employee.department} contributors.`;

    return {
      reward: rw,
      algorithmScore: boundedScore,
      affordable,
      whyFits: summaryReason,
      popularityCount: orgPop,
    };
  });

  scored.sort((a, b) => {
    if (a.affordable !== b.affordable) return a.affordable ? -1 : 1;
    return b.algorithmScore - a.algorithmScore;
  });

  return {
    employee,
    primary: scored.slice(0, 3),
    alternatives: scored.slice(3, 6),
  };
}

export function getStoredRecommendations(employeeId: string): AIRecommendationEntry[] {
  const rows = db
    .prepare(`
      SELECT id, reward_id as rewardId, match_score as matchScore, algorithm_score as algorithmScore,
             why_fits as whyFits, is_alternative as isAlternative, sent, generated_by as generatedBy
      FROM ai_recommendations
      WHERE employee_id = ?
      ORDER BY is_alternative ASC, match_score DESC
    `)
    .all(employeeId) as Array<{
    id: string;
    rewardId: string;
    matchScore: number;
    algorithmScore: number;
    whyFits: string;
    isAlternative: number;
    sent: number;
    generatedBy: 'hybrid_gemini' | 'algorithmic';
  }>;

  if (rows.length > 0) {
    return rows.map((r) => ({
      ...r,
      isAlternative: Boolean(r.isAlternative),
      sent: Boolean(r.sent),
    }));
  }

  // Compute and persist algorithmic baseline on first read
  return persistAlgorithmicRecommendations(employeeId);
}

export function persistAlgorithmicRecommendations(employeeId: string): AIRecommendationEntry[] {
  const { primary, alternatives } = computeAlgorithmicRecommendations(employeeId);
  const all = [
    ...primary.map((c) => ({ ...c, isAlt: false })),
    ...alternatives.map((c) => ({ ...c, isAlt: true })),
  ];

  const tx = db.transaction(() => {
    db.prepare('DELETE FROM ai_recommendations WHERE employee_id = ?').run(employeeId);
    const ins = db.prepare(`
      INSERT INTO ai_recommendations (id, employee_id, reward_id, match_score, algorithm_score, why_fits, is_alternative, sent, generated_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'algorithmic')
    `);
    all.forEach((item, idx) => {
      ins.run(
        `rec-${employeeId}-${Date.now()}-${idx}`,
        employeeId,
        item.reward.id,
        item.algorithmScore,
        item.algorithmScore,
        item.whyFits,
        item.isAlt ? 1 : 0
      );
    });
  });
  tx();

  return getStoredRecommendations(employeeId);
}

export async function generateHybridGeminiRecommendations(employeeId: string): Promise<{
  recommendations: AIRecommendationEntry[];
  usedGemini: boolean;
}> {
  const { employee, primary, alternatives } = computeAlgorithmicRecommendations(employeeId);
  const settings = db
    .prepare('SELECT ai_min_match_score FROM settings WHERE id = 1')
    .get() as { ai_min_match_score: number };

  const history = db
    .prepare('SELECT reward_title, category, points_used, created_at FROM redemptions WHERE employee_id = ? ORDER BY created_at DESC LIMIT 6')
    .all(employeeId);

  const candidates = [...primary, ...alternatives];
  const ai = getAiClient();

  const prompt = `You are RewardIQ's Enterprise Recommendation Engine.
Evaluate the pre-scored candidate rewards for employee ${employee.name} (${employee.id}, ${employee.role}, ${employee.department}).
Available Points: ${employee.available_points} pts
Engagement Score: ${employee.engagement_score}%
Stated Preferences: ${employee.preferences_json}
Recent Redemption History: ${JSON.stringify(history)}
Minimum Match Score Target: ${settings?.ai_min_match_score ?? 80}%

Pre-scored Candidates (with deterministic algorithm scores):
${JSON.stringify(
  candidates.map((c) => ({
    rewardId: c.reward.id,
    title: c.reward.title,
    category: c.reward.category,
    points: c.reward.points_required,
    affordable: c.affordable,
    algorithmScore: c.algorithmScore,
    orgRedemptions: c.popularityCount,
  }))
)}

Select the best 3 primary recommendations (isAlternative: false) and up to 3 alternative suggestions (isAlternative: true) strictly using valid rewardId values from the candidates above.
For each item, provide a refined matchScore (integer 60-99) and a concise, data-grounded 1-2 sentence "whyFits" explanation citing ${employee.name.split(' ')[0]}'s points balance (${employee.available_points.toLocaleString('en-IN')} pts), preferences, and history.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            rewardId: { type: Type.STRING },
            matchScore: { type: Type.INTEGER },
            whyFits: { type: Type.STRING },
            isAlternative: { type: Type.BOOLEAN },
          },
          required: ['rewardId', 'matchScore', 'whyFits', 'isAlternative'],
        },
      },
    },
  });

  const raw = (response.text ?? '[]').trim();
  const parsed = JSON.parse(raw) as Array<{
    rewardId: string;
    matchScore: number;
    whyFits: string;
    isAlternative: boolean;
  }>;

  const validIds = new Set(candidates.map((c) => c.reward.id));
  const algScoreMap = new Map(candidates.map((c) => [c.reward.id, c.algorithmScore]));
  const filtered = parsed.filter((p) => validIds.has(p.rewardId)).slice(0, 6);

  if (filtered.length === 0) {
    throw new Error('AI returned no valid catalogue recommendations.');
  }

  const tx = db.transaction(() => {
    db.prepare('DELETE FROM ai_recommendations WHERE employee_id = ?').run(employeeId);
    const ins = db.prepare(`
      INSERT INTO ai_recommendations (id, employee_id, reward_id, match_score, algorithm_score, why_fits, is_alternative, sent, generated_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'hybrid_gemini')
    `);
    filtered.forEach((item, idx) => {
      const algScore = algScoreMap.get(item.rewardId) ?? item.matchScore;
      const boundedScore = Math.max(55, Math.min(99, Math.round(item.matchScore)));
      ins.run(
        `rec-ai-${employeeId}-${Date.now()}-${idx}`,
        employeeId,
        item.rewardId,
        boundedScore,
        algScore,
        item.whyFits,
        item.isAlternative ? 1 : 0
      );
    });
  });
  tx();

  return {
    recommendations: getStoredRecommendations(employeeId),
    usedGemini: true,
  };
}
