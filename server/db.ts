import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { ensureExpandedDemoDataset } from './seedExpansion.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'rewardiq.db');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export const db = new Database(DB_PATH);

// Enforce relational integrity and WAL concurrency
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');
db.pragma('busy_timeout = 5000');

export const ADMIN_AVATAR_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrCMxii8yhK3vblnSj7LbRzPrtKfmxlFiF0shzUjxgwPcVSgXoU6zACKliuCmjDvmj6T4Di7DYys1TkPwgkTEdttGFLt7XYckz7vKW1oJZA7ZnGWqkVeXWpzukAAHEr-Nv7irQmAdT8if4SfiGPgMVmdled6FgxpYOQMZPIb3ugPHs4IddLpu7JT3VVdBA07ilI8dyljYuixB3CFwy6HA0JlbTDfvbFsTXcgz1OdZXXAAZxEHmqOiQ';

export const ANANYA_AVATAR_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrCpIhEt1gJtSjENPMuCGysy3HH4Ds0RUOmrAY6TIsN8AkppUyCCtBFVpOsgm9TwXdDeNU-mhwXYiN5VyE6PMagk7LsdJvdXWYGj-IGE94tnzmkO2SmwjS6vlSDwe6uzKcYDv6FOofSSFeSUVOCLmr9rvCYz4UFE4CY03nz2RqVKOLvhDmH5g0xmMV-gB5JQcoe78Ze1tnrixn4Q47VNee3SfeCipI3rZht7KIP6YEbkk5sHhN_Z';

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL,
      department TEXT NOT NULL,
      location TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'On Leave', 'Inactive')),
      joined_date TEXT NOT NULL,
      manager TEXT NOT NULL,
      avatar_url TEXT,
      available_points INTEGER NOT NULL DEFAULT 0 CHECK (available_points >= 0),
      lifetime_earned INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_earned >= 0),
      lifetime_redeemed INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_redeemed >= 0),
      recognitions_count INTEGER NOT NULL DEFAULT 0,
      redemptions_count INTEGER NOT NULL DEFAULT 0,
      engagement_score INTEGER NOT NULL DEFAULT 75 CHECK (engagement_score >= 0 AND engagement_score <= 100),
      preferences_json TEXT NOT NULL DEFAULT '[]',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_employees_department ON employees(department);
    CREATE INDEX IF NOT EXISTS idx_employees_status ON employees(status);
    CREATE INDEX IF NOT EXISTS idx_employees_points ON employees(available_points);

    CREATE TABLE IF NOT EXISTS rewards (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      points_required INTEGER NOT NULL CHECK (points_required > 0),
      value_inr INTEGER NOT NULL CHECK (value_inr > 0),
      stock_quantity INTEGER NOT NULL DEFAULT 100 CHECK (stock_quantity >= 0),
      is_available INTEGER NOT NULL DEFAULT 1,
      image_url TEXT NOT NULL DEFAULT '',
      badge TEXT,
      search_keywords TEXT NOT NULL DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_rewards_category ON rewards(category);
    CREATE INDEX IF NOT EXISTS idx_rewards_available ON rewards(is_available);

    CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      department TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      budget INTEGER NOT NULL CHECK (budget > 0),
      spent INTEGER NOT NULL DEFAULT 0 CHECK (spent >= 0),
      redemptions_count INTEGER NOT NULL DEFAULT 0 CHECK (redemptions_count >= 0),
      participants_count INTEGER NOT NULL DEFAULT 0 CHECK (participants_count >= 0),
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Near Cap', 'Scheduled', 'Completed', 'Paused')),
      badge_label TEXT,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status);
    CREATE INDEX IF NOT EXISTS idx_campaigns_department ON campaigns(department);
    CREATE INDEX IF NOT EXISTS idx_campaigns_end_date ON campaigns(end_date);

    CREATE TABLE IF NOT EXISTS redemptions (
      id TEXT PRIMARY KEY,
      employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
      reward_id TEXT NOT NULL REFERENCES rewards(id) ON DELETE RESTRICT,
      campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
      reward_title TEXT NOT NULL,
      category TEXT NOT NULL,
      points_used INTEGER NOT NULL CHECK (points_used > 0),
      value_inr INTEGER NOT NULL CHECK (value_inr > 0),
      status TEXT NOT NULL DEFAULT 'Fulfilled' CHECK (status IN ('Fulfilled', 'Processing', 'Cancelled')),
      ai_recommended INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_redemptions_employee ON redemptions(employee_id);
    CREATE INDEX IF NOT EXISTS idx_redemptions_reward ON redemptions(reward_id);
    CREATE INDEX IF NOT EXISTS idx_redemptions_campaign ON redemptions(campaign_id);
    CREATE INDEX IF NOT EXISTS idx_redemptions_created ON redemptions(created_at);

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
      campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
      redemption_id TEXT REFERENCES redemptions(id) ON DELETE SET NULL,
      type TEXT NOT NULL CHECK (type IN ('allocation', 'redemption', 'adjustment')),
      points_delta INTEGER NOT NULL,
      balance_after INTEGER NOT NULL,
      description TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_employee ON transactions(employee_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at);

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('budget_alert', 'expiry_alert', 'redemption', 'engagement', 'automation', 'report')),
      type TEXT NOT NULL CHECK (type IN ('warning', 'schedule', 'analytics', 'redeem', 'bolt')),
      source TEXT NOT NULL,
      unread INTEGER NOT NULL DEFAULT 1,
      action_label TEXT NOT NULL DEFAULT 'View Details',
      action_page TEXT NOT NULL DEFAULT 'overview',
      target_employee_id TEXT,
      dedup_key TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(unread);
    CREATE INDEX IF NOT EXISTS idx_notifications_category ON notifications(category);
    CREATE INDEX IF NOT EXISTS idx_notifications_dedup ON notifications(dedup_key);

    CREATE TABLE IF NOT EXISTS automation_rules (
      id TEXT PRIMARY KEY,
      rule_key TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      description TEXT NOT NULL,
      trigger_summary TEXT NOT NULL,
      threshold_value REAL NOT NULL DEFAULT 80,
      secondary_threshold REAL,
      channel TEXT NOT NULL DEFAULT 'Email + In-App Notification',
      status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Paused')),
      icon_key TEXT NOT NULL DEFAULT 'wallet',
      last_executed_at TEXT,
      last_status TEXT NOT NULL DEFAULT 'Never' CHECK (last_status IN ('Success', 'Failed', 'Never')),
      run_count INTEGER NOT NULL DEFAULT 0,
      alerts_dispatched INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS automation_executions (
      id TEXT PRIMARY KEY,
      rule_id TEXT NOT NULL REFERENCES automation_rules(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('Success', 'Failed')),
      trigger_type TEXT NOT NULL CHECK (trigger_type IN ('Manual', 'Scheduled', 'Event')),
      summary TEXT NOT NULL,
      affected_count INTEGER NOT NULL DEFAULT 0,
      error_log TEXT,
      payload_json TEXT,
      executed_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_auto_exec_rule ON automation_executions(rule_id);
    CREATE INDEX IF NOT EXISTS idx_auto_exec_time ON automation_executions(executed_at);

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      organization_name TEXT NOT NULL,
      point_ratio_inr REAL NOT NULL DEFAULT 1.0,
      point_ratio_label TEXT NOT NULL,
      display_name TEXT NOT NULL,
      user_role TEXT NOT NULL,
      timezone TEXT NOT NULL,
      notify_budget_threshold INTEGER NOT NULL DEFAULT 1,
      notify_expiry_digest INTEGER NOT NULL DEFAULT 1,
      notify_weekly_summary INTEGER NOT NULL DEFAULT 1,
      ai_min_match_score INTEGER NOT NULL DEFAULT 80,
      ai_include_rationale INTEGER NOT NULL DEFAULT 1,
      automation_budget_warn_pct INTEGER NOT NULL DEFAULT 80,
      automation_budget_crit_pct INTEGER NOT NULL DEFAULT 90,
      automation_expiry_days INTEGER NOT NULL DEFAULT 7,
      automation_inactive_points INTEGER NOT NULL DEFAULT 3500,
      automation_cooldown TEXT NOT NULL,
      automation_require_approval INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_recommendations (
      id TEXT PRIMARY KEY,
      employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
      reward_id TEXT NOT NULL REFERENCES rewards(id) ON DELETE CASCADE,
      match_score INTEGER NOT NULL,
      algorithm_score INTEGER NOT NULL,
      why_fits TEXT NOT NULL,
      is_alternative INTEGER NOT NULL DEFAULT 0,
      sent INTEGER NOT NULL DEFAULT 0,
      generated_by TEXT NOT NULL DEFAULT 'algorithmic',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_ai_rec_emp ON ai_recommendations(employee_id);

    CREATE TABLE IF NOT EXISTS chat_threads (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      thread_id TEXT NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
      text TEXT NOT NULL,
      chart_title TEXT,
      chart_period TEXT,
      chart_data_json TEXT,
      is_error INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_chat_msg_thread ON chat_messages(thread_id);
  `);

  const empCount = db.prepare('SELECT COUNT(*) as count FROM employees').get() as { count: number };
  if (empCount.count === 0) {
    seedDemoData();
  }

  // Idempotently expand synthetic dataset to 300 employees without altering existing records
  ensureExpandedDemoDataset(db);
}

function seedDemoData(): void {
  const seedTx = db.transaction(() => {
    // 1. Settings
    db.prepare(`
      INSERT INTO settings (
        id, organization_name, point_ratio_inr, point_ratio_label, display_name, user_role, timezone,
        notify_budget_threshold, notify_expiry_digest, notify_weekly_summary,
        ai_min_match_score, ai_include_rationale,
        automation_budget_warn_pct, automation_budget_crit_pct, automation_expiry_days,
        automation_inactive_points, automation_cooldown, automation_require_approval
      ) VALUES (1, ?, 1.0, ?, ?, ?, ?, 1, 1, 1, 80, 1, 80, 90, 7, 3500, ?, 1)
    `).run(
      'Vanguard Tech India Pvt Ltd (Demo Workspace)',
      '1 Point = ₹1.00 (INR)',
      'Priya Nair',
      'VP People Ops',
      'Asia/Kolkata (IST, UTC+05:30)',
      '24 hours between duplicate alerts'
    );

    // 2. Rewards Catalogue (preserving exact Stitch images + adding 3 more enterprise items)
    const rewards = [
      {
        id: 'rew-1',
        title: 'Amazon Pay Digital Gift Card',
        category: 'Gift Cards',
        description: 'Instant digital delivery · Valid across Amazon India & 10,000+ partner apps.',
        points: 2500,
        value: 2500,
        stock: 250,
        img: 'https://lh3.googleusercontent.com/aida/ALJJyrDUFLuj7bFzsgdjLvc1H3PMGaxL2sT8wMDuBHm05ZHVEMBhUOCGIV7l1LWUDhWo4sabmeTl681x4szRaUNETJ6zVJRG4DkY6lJIAdfEojmKZ5Is5BQ2-x2Uk_MC3iEuZu8k9Md0QqfA_vy15UeKcxEu9m4lqQkSLI5F42du9S-AJSh2uRBOwFnS6OIuNcZdyRA9opnphh49efsThSGoYbHeyEeaRNTOMu5l2Da6-U6lmcdAiqf-w0WGbmo',
        badge: 'AI Top Pick · 95%',
        kw: 'amazon pay digital gift card shopping voucher',
      },
      {
        id: 'rew-2',
        title: 'Taj Experiences Stay Voucher',
        category: 'Travel Rewards',
        description: 'Redeemable for weekend stays, spa retreats, and dining across Taj Hotels.',
        points: 5000,
        value: 5000,
        stock: 85,
        img: 'https://lh3.googleusercontent.com/aida/ALJJyrBtzmTyiFoTKg78eHn3ySIQdDjL9rEIuKIqcEFOcokf9gORhDDhb8HmefvXSmlTPdf8poJpi69EU_qQVEixQ1OGOb2FjIOsyvAq2kU0rn-G4_SMbXthaJznDxunbFRxpVEWPcPGqPVst8RoRG5_KVOUaCKXhEEjMzWWcTvhQGbdu65k3XH8or3RBJH85SljIqmkQ2Npide-66RYQJWFK4EIIAVEZg7txtJ-k0wQw_8NRQec8OWzNCs',
        badge: 'AI Recommended · 98%',
        kw: 'taj experiences resort stay voucher travel hotel',
      },
      {
        id: 'rew-3',
        title: 'Tata CLiQ Luxury E-Voucher',
        category: 'Shopping Vouchers',
        description: 'Curated apparel, accessories, and homeware from leading Indian & global brands.',
        points: 3500,
        value: 3500,
        stock: 140,
        img: 'https://lh3.googleusercontent.com/aida/ALJJyrDiUZR3eoBP5Lc_7d_vAy7qoxqJLIrivl73MNbAWJwALIYGDmqXzzEBW3kbCIFgcoahwBXwrrhD8SzVBB_76pL1suXUSK7B4UiJHqdtLbwUy_I3m2fPuY4R1aMEFuTOuVgCPLJttEjZtfbWi9yrXMdNKbJHxB8P2RvCD9_7fjTeOgLOw7xIjeTNHdLhU5hoqBtsJ-V5HsGs6RAe6p4T8wbb1OzYpLbD-nlVhdmxdk3hWhS54j5ff4pu_Co',
        badge: null,
        kw: 'tata cliq luxury shopping voucher apparel fashion',
      },
      {
        id: 'rew-4',
        title: 'Zomato Gourmet Dining Pass',
        category: 'Food Vouchers',
        description: 'Valid for dine-in and delivery across 25,000+ partner restaurants nationwide.',
        points: 1200,
        value: 1200,
        stock: 300,
        img: 'https://lh3.googleusercontent.com/aida/ALJJyrDQlCPDtyV3Dj-hJ2n2A--bIVUBi5_RAX71T66KsQtmbxTIQN657ri64BupVStx5m-AW-d5TNn1nweDvGwj_JkMEV5lG61unqYpZSpbkAyzUoUPzlYrbDRACFVkehfSbHKtIjlg8KvqrnAp8D12_709sI_jQQB6ZdBKxq2yTYdjun2wLlaHbm1nqXaxuJH7u_xuwVbf0ptG_ZqHIVddkRx4qrcpx3AO28vb0Vd931FmZzId284r',
        badge: null,
        kw: 'zomato gourmet dining pass food restaurant',
      },
      {
        id: 'rew-5',
        title: 'Garmin Fitness Smartwatch',
        category: 'Lifestyle Rewards',
        description: 'GPS wellness tracker with 11-day battery and doorstep corporate delivery.',
        points: 8500,
        value: 8500,
        stock: 40,
        img: 'https://lh3.googleusercontent.com/aida/ALJJyrA9S4KL2Fd21YhSDS5Ew0FT718APOCHxPhCZQPWFPphQW8_dqv3OIIXtrQCEi9S3f2AgYzFzRHIlIpfyeHIcOhg5fDfl00FabtQhWB6KX6OrsP53lzXngMWBUqk1PPTylF3kdLNhxYURnbhYoB-fEDA-cQkd0ZlvJk-WzRaGQsz0qDsqpAMuQ57dbOQ7pWB8MT5gvqscEIBGpH9IBveNERgj4gDm2LEqkpzrVhhIZCYKrV8GTUAvmk46uVG2-sxXS7t',
        badge: 'Popular in Tech',
        kw: 'garmin fitness smartwatch tech lifestyle wellness',
      },
      {
        id: 'rew-6',
        title: 'Tattva Spa & Wellness Pass',
        category: 'Lifestyle Rewards',
        description: '90-minute holistic therapy session at 90+ wellness centres across India.',
        points: 3000,
        value: 3000,
        stock: 110,
        img: 'https://lh3.googleusercontent.com/aida/ALJJyrBphT9-HHWb0vfKFtLCQTIA_0oVrNS5tzU9nCOACsUWnIlP8aGdCzb8raGWeC-jx59pKv88oMrsL8b4thrkAVYKI0R5B2MMvlV86u4kOo62OFfjYIVMxzAcv-yGQm9bRlfkatIFrdc2sGSFIvgkDXbaH3tVgN-9Y9KDlrT0JeuRQmc3NRCP4jNDOO71vIDmUct-h-HGgAvqKIVytZWjm8ohsRjiFBJ_JduI0dIeT648F_Fb2iXEv6pnEDgSH3WzNEUZwpY',
        badge: null,
        kw: 'tattva spa wellness kit lifestyle massage recharge',
      },
      {
        id: 'rew-7',
        title: 'MakeMyTrip Flight Credit',
        category: 'Travel Rewards',
        description: 'Domestic & international flight booking voucher with zero blackout dates.',
        points: 6000,
        value: 6000,
        stock: 75,
        img: 'https://lh3.googleusercontent.com/aida/ALJJyrBtzmTyiFoTKg78eHn3ySIQdDjL9rEIuKIqcEFOcokf9gORhDDhb8HmefvXSmlTPdf8poJpi69EU_qQVEixQ1OGOb2FjIOsyvAq2kU0rn-G4_SMbXthaJznDxunbFRxpVEWPcPGqPVst8RoRG5_KVOUaCKXhEEjMzWWcTvhQGbdu65k3XH8or3RBJH85SljIqmkQ2Npide-66RYQJWFK4EIIAVEZg7txtJ-k0wQw_8NRQec8OWzNCs',
        badge: 'High Demand',
        kw: 'makemytrip flight travel credit holiday',
      },
      {
        id: 'rew-8',
        title: 'Croma Electronics Gift Card',
        category: 'Gift Cards',
        description: 'Redeem online or in-store on headphones, tablets, and smart home gadgets.',
        points: 4000,
        value: 4000,
        stock: 120,
        img: 'https://lh3.googleusercontent.com/aida/ALJJyrDUFLuj7bFzsgdjLvc1H3PMGaxL2sT8wMDuBHm05ZHVEMBhUOCGIV7l1LWUDhWo4sabmeTl681x4szRaUNETJ6zVJRG4DkY6lJIAdfEojmKZ5Is5BQ2-x2Uk_MC3iEuZu8k9Md0QqfA_vy15UeKcxEu9m4lqQkSLI5F42du9S-AJSh2uRBOwFnS6OIuNcZdyRA9opnphh49efsThSGoYbHeyEeaRNTOMu5l2Da6-U6lmcdAiqf-w0WGbmo',
        badge: null,
        kw: 'croma electronics gift card tech gadgets',
      },
      {
        id: 'rew-9',
        title: 'Swiggy One Annual + Meal Card',
        category: 'Food Vouchers',
        description: '12-month Swiggy One membership paired with instant gourmet delivery credits.',
        points: 1800,
        value: 1800,
        stock: 190,
        img: 'https://lh3.googleusercontent.com/aida/ALJJyrDQlCPDtyV3Dj-hJ2n2A--bIVUBi5_RAX71T66KsQtmbxTIQN657ri64BupVStx5m-AW-d5TNn1nweDvGwj_JkMEV5lG61unqYpZSpbkAyzUoUPzlYrbDRACFVkehfSbHKtIjlg8KvqrnAp8D12_709sI_jQQB6ZdBKxq2yTYdjun2wLlaHbm1nqXaxuJH7u_xuwVbf0ptG_ZqHIVddkRx4qrcpx3AO28vb0Vd931FmZzId284r',
        badge: null,
        kw: 'swiggy food delivery voucher dining meal',
      },
    ];

    const insertReward = db.prepare(`
      INSERT INTO rewards (id, title, category, description, points_required, value_inr, stock_quantity, is_available, image_url, badge, search_keywords, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 1)
    `);
    for (const r of rewards) {
      insertReward.run(r.id, r.title, r.category, r.description, r.points, r.value, r.stock, r.img, r.badge, r.kw);
    }

    // 3. Campaigns (5 enterprise campaigns matching Stitch)
    const campaigns = [
      {
        id: 'camp-1',
        name: 'Q4 Engineering Excellence',
        dept: 'Engineering',
        desc: 'Quarterly recognition budget for architecture milestones, uptime reliability, and sprint delivery.',
        budget: 1200000,
        spent: 940800,
        redemptions: 18,
        participants: 5,
        start: '2026-10-01',
        end: '2026-12-31',
        status: 'Active',
        badge: 'Active',
      },
      {
        id: 'camp-2',
        name: 'Sales Quota Club 2026',
        dept: 'Enterprise Sales',
        desc: 'Performance incentives for enterprise account closures and multi-year renewals.',
        budget: 1500000,
        spent: 1293000,
        redemptions: 14,
        participants: 4,
        start: '2026-07-01',
        end: '2026-12-28',
        status: 'Near Cap',
        badge: 'Near Cap',
      },
      {
        id: 'camp-3',
        name: 'Wellness & Recharge Sprint',
        dept: 'All Employees',
        desc: 'Year-end wellbeing allowance supporting fitness, spa, and restorative travel redemptions.',
        budget: 600000,
        spent: 546000,
        redemptions: 12,
        participants: 11,
        start: '2026-09-15',
        end: '2026-12-17',
        status: 'Near Cap',
        badge: 'Expiring 5d',
      },
      {
        id: 'camp-4',
        name: 'Customer Hero Recognition',
        dept: 'Customer Success',
        desc: 'Peer & manager spot awards for high CSAT resolutions and enterprise onboarding.',
        budget: 850000,
        spent: 522750,
        redemptions: 9,
        participants: 3,
        start: '2026-10-15',
        end: '2027-01-15',
        status: 'Active',
        badge: 'Active',
      },
      {
        id: 'camp-5',
        name: 'FY27 Innovation Kickoff',
        dept: 'All Employees',
        desc: 'Upcoming hackathon and product innovation awards for Q1 FY27.',
        budget: 700000,
        spent: 0,
        redemptions: 0,
        participants: 0,
        start: '2027-01-01',
        end: '2027-03-31',
        status: 'Scheduled',
        badge: 'Scheduled',
      },
    ];

    const insertCampaign = db.prepare(`
      INSERT INTO campaigns (id, name, department, description, budget, spent, redemptions_count, participants_count, start_date, end_date, status, badge_label, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    for (const c of campaigns) {
      insertCampaign.run(c.id, c.name, c.dept, c.desc, c.budget, c.spent, c.redemptions, c.participants, c.start, c.end, c.status, c.badge);
    }

    // 4. Employees (16 rich synthetic enterprise profiles across all 5 departments)
    const employees = [
      { id: 'EMP-1042', name: 'Ananya Sharma', email: 'ananya.sharma@vanguardtech.demo', role: 'Staff Backend Engineer', dept: 'Engineering', loc: 'Bengaluru, IN', status: 'Active', joined: 'Mar 2022', mgr: 'Arvind Iyer', avatar: ANANYA_AVATAR_URL, avail: 7450, earned: 25650, redeemed: 18200, recs: 9, reds: 5, eng: 94, prefs: ['Travel', 'Gift Cards', 'Lifestyle'] },
      { id: 'EMP-1089', name: 'Rohan Kulkarni', email: 'rohan.kulkarni@vanguardtech.demo', role: 'Lead Product Designer', dept: 'Product & Design', loc: 'Pune, IN', status: 'Active', joined: 'Jul 2021', mgr: 'Neha Deshmukh', avatar: null, avail: 4200, earned: 13700, redeemed: 9500, recs: 6, reds: 4, eng: 86, prefs: ['Lifestyle', 'Shopping', 'Food Vouchers'] },
      { id: 'EMP-1104', name: 'Meera Krishnan', email: 'meera.krishnan@vanguardtech.demo', role: 'Regional Sales Director', dept: 'Enterprise Sales', loc: 'Mumbai, IN', status: 'Active', joined: 'Jan 2020', mgr: 'Rajeshwari Rao', avatar: null, avail: 9100, earned: 33700, redeemed: 24600, recs: 12, reds: 5, eng: 91, prefs: ['Travel', 'Food Vouchers', 'Gift Cards'] },
      { id: 'EMP-1156', name: 'Vikram Patel', email: 'vikram.patel@vanguardtech.demo', role: 'Senior CSM', dept: 'Customer Success', loc: 'Hyderabad, IN', status: 'Active', joined: 'Nov 2022', mgr: 'Sandeep Verma', avatar: null, avail: 1850, earned: 15950, redeemed: 14100, recs: 7, reds: 3, eng: 79, prefs: ['Lifestyle', 'Gift Cards'] },
      { id: 'EMP-1210', name: 'Siddharth Menon', email: 'siddharth.menon@vanguardtech.demo', role: 'Platform Architect', dept: 'Engineering', loc: 'Bengaluru, IN', status: 'Active', joined: 'May 2023', mgr: 'Arvind Iyer', avatar: null, avail: 5600, earned: 12800, redeemed: 7200, recs: 5, reds: 3, eng: 84, prefs: ['Food Vouchers', 'Shopping', 'Gift Cards'] },
      { id: 'EMP-1248', name: 'Kavya Reddy', email: 'kavya.reddy@vanguardtech.demo', role: 'FP&A Manager', dept: 'Finance & Operations', loc: 'Gurugram, IN', status: 'Active', joined: 'Feb 2024', mgr: 'Deepak Malhotra', avatar: null, avail: 3150, earned: 7950, redeemed: 4800, recs: 4, reds: 2, eng: 72, prefs: ['Gift Cards', 'Lifestyle'] },
      { id: 'EMP-1275', name: 'Arjun Deshpande', email: 'arjun.deshpande@vanguardtech.demo', role: 'Principal SRE', dept: 'Engineering', loc: 'Bengaluru, IN', status: 'Active', joined: 'Aug 2021', mgr: 'Arvind Iyer', avatar: null, avail: 6300, earned: 19800, redeemed: 13500, recs: 8, reds: 4, eng: 90, prefs: ['Gift Cards', 'Travel', 'Lifestyle'] },
      { id: 'EMP-1292', name: 'Nandini Bose', email: 'nandini.bose@vanguardtech.demo', role: 'Senior UX Researcher', dept: 'Product & Design', loc: 'Pune, IN', status: 'Active', joined: 'Sep 2022', mgr: 'Neha Deshmukh', avatar: null, avail: 4800, earned: 11200, redeemed: 6400, recs: 5, reds: 3, eng: 82, prefs: ['Shopping', 'Travel', 'Food Vouchers'] },
      { id: 'EMP-1315', name: 'Karanvir Singh', email: 'karanvir.singh@vanguardtech.demo', role: 'Enterprise Account Exec', dept: 'Enterprise Sales', loc: 'Delhi NCR, IN', status: 'Active', joined: 'Apr 2022', mgr: 'Rajeshwari Rao', avatar: null, avail: 5200, earned: 16400, redeemed: 11200, recs: 7, reds: 3, eng: 81, prefs: ['Travel', 'Shopping', 'Gift Cards'] },
      { id: 'EMP-1334', name: 'Divya Subramanian', email: 'divya.subramanian@vanguardtech.demo', role: 'ML Systems Engineer', dept: 'Engineering', loc: 'Chennai, IN', status: 'Active', joined: 'Nov 2023', mgr: 'Arvind Iyer', avatar: null, avail: 4400, earned: 11900, redeemed: 7500, recs: 6, reds: 3, eng: 88, prefs: ['Gift Cards', 'Lifestyle', 'Food Vouchers'] },
      { id: 'EMP-1360', name: 'Nikhil Joshi', email: 'nikhil.joshi@vanguardtech.demo', role: 'Customer Onboarding Lead', dept: 'Customer Success', loc: 'Hyderabad, IN', status: 'Active', joined: 'Jun 2023', mgr: 'Sandeep Verma', avatar: null, avail: 3900, earned: 9400, redeemed: 5500, recs: 4, reds: 2, eng: 74, prefs: ['Food Vouchers', 'Gift Cards'] },
      { id: 'EMP-1388', name: 'Shreya Chatterjee', email: 'shreya.chatterjee@vanguardtech.demo', role: 'Product Manager', dept: 'Product & Design', loc: 'Bengaluru, IN', status: 'On Leave', joined: 'Oct 2022', mgr: 'Neha Deshmukh', avatar: null, avail: 6150, earned: 10950, redeemed: 4800, recs: 5, reds: 2, eng: 68, prefs: ['Travel', 'Lifestyle'] },
      { id: 'EMP-1402', name: 'Pranav Agarwal', email: 'pranav.agarwal@vanguardtech.demo', role: 'Revenue Operations Analyst', dept: 'Finance & Operations', loc: 'Gurugram, IN', status: 'Active', joined: 'Jan 2024', mgr: 'Deepak Malhotra', avatar: null, avail: 4650, earned: 7150, redeemed: 2500, recs: 3, reds: 1, eng: 61, prefs: ['Gift Cards', 'Food Vouchers'] },
      { id: 'EMP-1425', name: 'Ishita Kapoor', email: 'ishita.kapoor@vanguardtech.demo', role: 'Solutions Architect', dept: 'Enterprise Sales', loc: 'Mumbai, IN', status: 'Active', joined: 'Mar 2023', mgr: 'Rajeshwari Rao', avatar: null, avail: 2900, earned: 12100, redeemed: 9200, recs: 6, reds: 3, eng: 83, prefs: ['Shopping', 'Gift Cards', 'Food Vouchers'] },
      { id: 'EMP-1450', name: 'Varun Nair', email: 'varun.nair@vanguardtech.demo', role: 'Support Escalations Lead', dept: 'Customer Success', loc: 'Kochi, IN', status: 'Active', joined: 'Jul 2023', mgr: 'Sandeep Verma', avatar: null, avail: 5100, earned: 8100, redeemed: 3000, recs: 4, reds: 1, eng: 64, prefs: ['Lifestyle', 'Shopping'] },
      { id: 'EMP-1479', name: 'Ritika Verma', email: 'ritika.verma@vanguardtech.demo', role: 'Treasury & Payroll Lead', dept: 'Finance & Operations', loc: 'Gurugram, IN', status: 'Inactive', joined: 'Feb 2022', mgr: 'Deepak Malhotra', avatar: null, avail: 3800, earned: 6300, redeemed: 2500, recs: 2, reds: 1, eng: 52, prefs: ['Gift Cards', 'Shopping'] },
    ];

    const insertEmp = db.prepare(`
      INSERT INTO employees (
        id, name, email, role, department, location, status, joined_date, manager, avatar_url,
        available_points, lifetime_earned, lifetime_redeemed, recognitions_count, redemptions_count,
        engagement_score, preferences_json, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    for (const e of employees) {
      insertEmp.run(
        e.id, e.name, e.email, e.role, e.dept, e.loc, e.status, e.joined, e.mgr, e.avatar,
        e.avail, e.earned, e.redeemed, e.recs, e.reds, e.eng, JSON.stringify(e.prefs)
      );
    }

    // 5. Historical Redemptions spanning Jul 2026 - Dec 2026 so charts & trends are 100% SQL-driven
    const seedRedemptions = [
      // Dec 2026
      { id: 'red-101', emp: 'EMP-1042', rew: 'rew-2', camp: 'camp-1', title: 'Taj Experiences Stay Voucher', cat: 'Travel Rewards', pts: 5000, ai: 1, dt: '2026-12-12 01:45:00' },
      { id: 'red-102', emp: 'EMP-1089', rew: 'rew-1', camp: 'camp-3', title: 'Amazon Pay Digital Gift Card', cat: 'Gift Cards', pts: 2500, ai: 1, dt: '2026-12-12 01:12:00' },
      { id: 'red-103', emp: 'EMP-1104', rew: 'rew-4', camp: 'camp-2', title: 'Zomato Gourmet Dining Pass', cat: 'Food Vouchers', pts: 1200, ai: 1, dt: '2026-12-11 22:30:00' },
      { id: 'red-104', emp: 'EMP-1156', rew: 'rew-5', camp: 'camp-4', title: 'Garmin Fitness Smartwatch', cat: 'Lifestyle Rewards', pts: 8500, ai: 0, dt: '2026-12-11 18:10:00' },
      { id: 'red-105', emp: 'EMP-1275', rew: 'rew-1', camp: 'camp-1', title: 'Amazon Pay Digital Gift Card', cat: 'Gift Cards', pts: 2500, ai: 1, dt: '2026-12-09 15:20:00' },
      { id: 'red-106', emp: 'EMP-1334', rew: 'rew-8', camp: 'camp-1', title: 'Croma Electronics Gift Card', cat: 'Gift Cards', pts: 4000, ai: 1, dt: '2026-12-07 11:05:00' },
      { id: 'red-107', emp: 'EMP-1292', rew: 'rew-3', camp: 'camp-3', title: 'Tata CLiQ Luxury E-Voucher', cat: 'Shopping Vouchers', pts: 3500, ai: 1, dt: '2026-12-05 16:40:00' },
      { id: 'red-108', emp: 'EMP-1315', rew: 'rew-2', camp: 'camp-2', title: 'Taj Experiences Stay Voucher', cat: 'Travel Rewards', pts: 5000, ai: 1, dt: '2026-12-03 10:15:00' },
      { id: 'red-109', emp: 'EMP-1425', rew: 'rew-3', camp: 'camp-2', title: 'Tata CLiQ Luxury E-Voucher', cat: 'Shopping Vouchers', pts: 3500, ai: 1, dt: '2026-12-01 14:22:00' },

      // Nov 2026
      { id: 'red-201', emp: 'EMP-1042', rew: 'rew-1', camp: 'camp-1', title: 'Amazon Pay Digital Gift Card', cat: 'Gift Cards', pts: 2500, ai: 1, dt: '2026-11-26 14:00:00' },
      { id: 'red-202', emp: 'EMP-1104', rew: 'rew-2', camp: 'camp-2', title: 'Taj Experiences Stay Voucher', cat: 'Travel Rewards', pts: 5000, ai: 1, dt: '2026-11-22 10:30:00' },
      { id: 'red-203', emp: 'EMP-1210', rew: 'rew-3', camp: 'camp-1', title: 'Tata CLiQ Luxury E-Voucher', cat: 'Shopping Vouchers', pts: 3500, ai: 1, dt: '2026-11-18 17:15:00' },
      { id: 'red-204', emp: 'EMP-1248', rew: 'rew-6', camp: 'camp-3', title: 'Tattva Spa & Wellness Pass', cat: 'Lifestyle Rewards', pts: 3000, ai: 1, dt: '2026-11-14 09:45:00' },
      { id: 'red-205', emp: 'EMP-1360', rew: 'rew-1', camp: 'camp-4', title: 'Amazon Pay Digital Gift Card', cat: 'Gift Cards', pts: 2500, ai: 0, dt: '2026-11-11 13:20:00' },
      { id: 'red-206', emp: 'EMP-1275', rew: 'rew-7', camp: 'camp-1', title: 'MakeMyTrip Flight Credit', cat: 'Travel Rewards', pts: 6000, ai: 1, dt: '2026-11-08 16:00:00' },
      { id: 'red-207', emp: 'EMP-1089', rew: 'rew-6', camp: 'camp-3', title: 'Tattva Spa & Wellness Pass', cat: 'Lifestyle Rewards', pts: 3000, ai: 1, dt: '2026-11-04 12:10:00' },
      { id: 'red-208', emp: 'EMP-1425', rew: 'rew-1', camp: 'camp-2', title: 'Amazon Pay Digital Gift Card', cat: 'Gift Cards', pts: 2500, ai: 0, dt: '2026-11-02 15:40:00' },

      // Oct 2026
      { id: 'red-301', emp: 'EMP-1042', rew: 'rew-7', camp: 'camp-1', title: 'MakeMyTrip Flight Credit', cat: 'Travel Rewards', pts: 6000, ai: 1, dt: '2026-10-28 11:30:00' },
      { id: 'red-302', emp: 'EMP-1089', rew: 'rew-3', camp: 'camp-3', title: 'Tata CLiQ Luxury E-Voucher', cat: 'Shopping Vouchers', pts: 3500, ai: 1, dt: '2026-10-22 14:45:00' },
      { id: 'red-303', emp: 'EMP-1104', rew: 'rew-8', camp: 'camp-2', title: 'Croma Electronics Gift Card', cat: 'Gift Cards', pts: 4000, ai: 0, dt: '2026-10-19 10:00:00' },
      { id: 'red-304', emp: 'EMP-1315', rew: 'rew-3', camp: 'camp-2', title: 'Tata CLiQ Luxury E-Voucher', cat: 'Shopping Vouchers', pts: 3500, ai: 1, dt: '2026-10-14 16:20:00' },
      { id: 'red-305', emp: 'EMP-1334', rew: 'rew-1', camp: 'camp-1', title: 'Amazon Pay Digital Gift Card', cat: 'Gift Cards', pts: 2500, ai: 1, dt: '2026-10-10 09:30:00' },
      { id: 'red-306', emp: 'EMP-1156', rew: 'rew-1', camp: 'camp-4', title: 'Amazon Pay Digital Gift Card', cat: 'Gift Cards', pts: 2500, ai: 1, dt: '2026-10-06 15:10:00' },
      { id: 'red-307', emp: 'EMP-1450', rew: 'rew-6', camp: 'camp-4', title: 'Tattva Spa & Wellness Pass', cat: 'Lifestyle Rewards', pts: 3000, ai: 0, dt: '2026-10-03 18:00:00' },

      // Sep 2026
      { id: 'red-401', emp: 'EMP-1210', rew: 'rew-9', camp: 'camp-1', title: 'Swiggy One Annual + Meal Card', cat: 'Food Vouchers', pts: 1800, ai: 1, dt: '2026-09-25 13:00:00' },
      { id: 'red-402', emp: 'EMP-1292', rew: 'rew-4', camp: 'camp-3', title: 'Zomato Gourmet Dining Pass', cat: 'Food Vouchers', pts: 1200, ai: 1, dt: '2026-09-19 12:30:00' },
      { id: 'red-403', emp: 'EMP-1388', rew: 'rew-6', camp: 'camp-3', title: 'Tattva Spa & Wellness Pass', cat: 'Lifestyle Rewards', pts: 3000, ai: 1, dt: '2026-09-14 17:40:00' },
      { id: 'red-404', emp: 'EMP-1275', rew: 'rew-1', camp: 'camp-1', title: 'Amazon Pay Digital Gift Card', cat: 'Gift Cards', pts: 2500, ai: 0, dt: '2026-09-09 11:20:00' },
      { id: 'red-405', emp: 'EMP-1402', rew: 'rew-1', camp: 'camp-3', title: 'Amazon Pay Digital Gift Card', cat: 'Gift Cards', pts: 2500, ai: 1, dt: '2026-09-04 10:15:00' },

      // Aug 2026
      { id: 'red-501', emp: 'EMP-1042', rew: 'rew-1', camp: 'camp-1', title: 'Amazon Pay Digital Gift Card', cat: 'Gift Cards', pts: 2500, ai: 1, dt: '2026-08-27 14:15:00' },
      { id: 'red-502', emp: 'EMP-1104', rew: 'rew-7', camp: 'camp-2', title: 'MakeMyTrip Flight Credit', cat: 'Travel Rewards', pts: 6000, ai: 1, dt: '2026-08-21 16:45:00' },
      { id: 'red-503', emp: 'EMP-1360', rew: 'rew-6', camp: 'camp-4', title: 'Tattva Spa & Wellness Pass', cat: 'Lifestyle Rewards', pts: 3000, ai: 0, dt: '2026-08-16 11:50:00' },
      { id: 'red-504', emp: 'EMP-1425', rew: 'rew-9', camp: 'camp-2', title: 'Swiggy One Annual + Meal Card', cat: 'Food Vouchers', pts: 1800, ai: 1, dt: '2026-08-10 13:10:00' },
      { id: 'red-505', emp: 'EMP-1315', rew: 'rew-1', camp: 'camp-2', title: 'Amazon Pay Digital Gift Card', cat: 'Gift Cards', pts: 2500, ai: 1, dt: '2026-08-05 09:20:00' },
      { id: 'red-506', emp: 'EMP-1248', rew: 'rew-9', camp: 'camp-3', title: 'Swiggy One Annual + Meal Card', cat: 'Food Vouchers', pts: 1800, ai: 0, dt: '2026-08-02 15:00:00' },

      // Jul 2026
      { id: 'red-601', emp: 'EMP-1042', rew: 'rew-4', camp: 'camp-1', title: 'Zomato Gourmet Dining Pass', cat: 'Food Vouchers', pts: 1200, ai: 1, dt: '2026-07-26 12:00:00' },
      { id: 'red-602', emp: 'EMP-1089', rew: 'rew-4', camp: 'camp-3', title: 'Zomato Gourmet Dining Pass', cat: 'Food Vouchers', pts: 1200, ai: 0, dt: '2026-07-21 18:10:00' },
      { id: 'red-603', emp: 'EMP-1104', rew: 'rew-1', camp: 'camp-2', title: 'Amazon Pay Digital Gift Card', cat: 'Gift Cards', pts: 2500, ai: 1, dt: '2026-07-15 10:40:00' },
      { id: 'red-604', emp: 'EMP-1210', rew: 'rew-4', camp: 'camp-1', title: 'Zomato Gourmet Dining Pass', cat: 'Food Vouchers', pts: 1200, ai: 1, dt: '2026-07-10 13:30:00' },
      { id: 'red-605', emp: 'EMP-1479', rew: 'rew-1', camp: 'camp-3', title: 'Amazon Pay Digital Gift Card', cat: 'Gift Cards', pts: 2500, ai: 0, dt: '2026-07-04 11:15:00' },
    ];

    const insertRed = db.prepare(`
      INSERT INTO redemptions (id, employee_id, reward_id, campaign_id, reward_title, category, points_used, value_inr, status, ai_recommended, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Fulfilled', ?, ?)
    `);
    const insertTx = db.prepare(`
      INSERT INTO transactions (id, employee_id, campaign_id, redemption_id, type, points_delta, balance_after, description, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Seed initial allocation transactions across Jul–Dec so Points Issued vs Points Redeemed is real SQL data
    const allocDates = [
      '2026-07-05 09:00:00',
      '2026-08-08 09:00:00',
      '2026-09-10 09:00:00',
      '2026-10-12 09:00:00',
      '2026-11-15 09:00:00',
      '2026-12-06 09:00:00',
    ];
    let txCounter = 1;
    employees.forEach((emp, idx) => {
      const campId =
        emp.dept === 'Engineering'
          ? 'camp-1'
          : emp.dept === 'Enterprise Sales'
          ? 'camp-2'
          : emp.dept === 'Customer Success'
          ? 'camp-4'
          : 'camp-3';
      const chunk1 = Math.round(emp.earned * 0.45);
      const chunk2 = emp.earned - chunk1;
      insertTx.run(
        `tx-seed-${txCounter++}`,
        emp.id,
        campId,
        null,
        'allocation',
        chunk1,
        chunk1,
        'H2 Recognition & Performance Grant (Demo)',
        allocDates[idx % 3]
      );
      insertTx.run(
        `tx-seed-${txCounter++}`,
        emp.id,
        campId,
        null,
        'allocation',
        chunk2,
        emp.avail,
        'Q4 Milestone & Peer Recognition Grant (Demo)',
        allocDates[3 + (idx % 3)]
      );
    });

    for (const r of seedRedemptions) {
      insertRed.run(r.id, r.emp, r.rew, r.camp, r.title, r.cat, r.pts, r.pts, r.ai, r.dt);
      const emp = employees.find((e) => e.id === r.emp);
      insertTx.run(
        `tx-red-${r.id}`,
        r.emp,
        r.camp,
        r.id,
        'redemption',
        -r.pts,
        emp?.avail ?? 0,
        `Redeemed ${r.title}`,
        r.dt
      );
    }

    // 6. All 5 Automation Rules (A, B, C, D, E from brief)
    const rules = [
      {
        id: 'auto-1',
        key: 'budget_monitoring',
        title: 'Campaign Budget Monitoring',
        subtitle: 'Real-time spend threshold monitoring',
        desc: 'Monitors campaign expenditure and triggers de-duplicated alerts at configurable warning (80%) and critical (90%) budget thresholds.',
        trigger: 'Campaign spend ≥ 80% (Warning) / ≥ 90% (Critical)',
        t1: 80,
        t2: 90,
        channel: 'Email + In-App Notification',
        status: 'Active',
        icon: 'wallet',
        lastExec: '2026-12-12 01:42:00',
        lastStatus: 'Success',
        runs: 14,
        alerts: 2,
      },
      {
        id: 'auto-2',
        key: 'expiry_alerts',
        title: 'Campaign Expiry Alerts',
        subtitle: 'Pre-closeout employee & owner reminders',
        desc: 'Scans approaching campaign end dates and notifies campaign owners and People Ops before expiry.',
        trigger: 'Campaign ending within 7 days',
        t1: 7,
        t2: 2,
        channel: 'Email + In-App Notification',
        status: 'Active',
        icon: 'calendar',
        lastExec: '2026-12-11 09:00:00',
        lastStatus: 'Success',
        runs: 6,
        alerts: 1,
      },
      {
        id: 'auto-3',
        key: 'weekly_report',
        title: 'Weekly Rewards Reports',
        subtitle: 'Executive performance & ROI digest',
        desc: 'Compiles weekly engagement summary, top popular rewards, and campaign budget performance snapshots.',
        trigger: 'Every Monday at 08:30 IST (or manual trigger)',
        t1: 7,
        t2: null,
        channel: 'Slack Webhook + Email',
        status: 'Active',
        icon: 'report',
        lastExec: '2026-12-07 08:30:00',
        lastStatus: 'Success',
        runs: 4,
        alerts: 4,
      },
      {
        id: 'auto-4',
        key: 'engagement_monitoring',
        title: 'Employee Engagement Monitoring',
        subtitle: 'Unused points & low participation detection',
        desc: 'Identifies employees holding high unused reward points or low participation and flags personalized nudges.',
        trigger: 'Available points ≥ 3,500 pts OR engagement < 70%',
        t1: 3500,
        t2: 70,
        channel: 'In-App Only',
        status: 'Active',
        icon: 'users',
        lastExec: '2026-12-10 10:00:00',
        lastStatus: 'Success',
        runs: 8,
        alerts: 3,
      },
      {
        id: 'auto-5',
        key: 'recommendation_engine',
        title: 'Reward Recommendation Automation',
        subtitle: 'Periodic personalized match generation',
        desc: 'Automatically refreshes top matched rewards for eligible employees based on preferences, points, and history.',
        trigger: 'Eligible employees with ≥ 2,500 available points',
        t1: 2500,
        t2: 80,
        channel: 'In-App Only',
        status: 'Paused',
        icon: 'sparkles',
        lastExec: '2026-12-05 10:00:00',
        lastStatus: 'Success',
        runs: 3,
        alerts: 0,
      },
    ];

    const insertRule = db.prepare(`
      INSERT INTO automation_rules (
        id, rule_key, title, subtitle, description, trigger_summary, threshold_value, secondary_threshold,
        channel, status, icon_key, last_executed_at, last_status, run_count, alerts_dispatched
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const r of rules) {
      insertRule.run(
        r.id, r.key, r.title, r.subtitle, r.desc, r.trigger, r.t1, r.t2,
        r.channel, r.status, r.icon, r.lastExec, r.lastStatus, r.runs, r.alerts
      );
    }

    // Seed initial automation execution logs
    const insertExec = db.prepare(`
      INSERT INTO automation_executions (id, rule_id, status, trigger_type, summary, affected_count, error_log, payload_json, executed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertExec.run(
      'exec-1', 'auto-1', 'Success', 'Scheduled',
      'Evaluated 4 active campaigns; flagged Sales Quota Club 2026 (86.2%) and Wellness & Recharge Sprint (91.0%).',
      2, null, JSON.stringify({ flaggedCampaigns: ['Sales Quota Club 2026', 'Wellness & Recharge Sprint'] }), '2026-12-12 01:42:00'
    );
    insertExec.run(
      'exec-2', 'auto-2', 'Success', 'Scheduled',
      'Scanned active campaign end dates; dispatched 1 expiry alert for Wellness & Recharge Sprint (5 days remaining).',
      1, null, JSON.stringify({ expiringCampaigns: ['Wellness & Recharge Sprint'] }), '2026-12-11 09:00:00'
    );
    insertExec.run(
      'exec-3', 'auto-3', 'Success', 'Scheduled',
      'Generated Weekly Executive Rewards Report covering 16 employees and 40 fulfilled redemptions.',
      1, null, JSON.stringify({ topReward: 'Amazon Pay Digital Gift Card', topDepartment: 'Engineering' }), '2026-12-07 08:30:00'
    );

    // 7. Notifications
    const insertNotif = db.prepare(`
      INSERT INTO notifications (id, title, message, category, type, source, unread, action_label, action_page, target_employee_id, dedup_key, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertNotif.run(
      'notif-1',
      'Campaign Budget Warning: Sales Quota Club 2026',
      'Spend has reached 86.2% (₹12,93,000 of ₹15,00,000). Remaining budget is ₹2,07,000.',
      'budget_alert', 'warning', 'Budget Monitoring', 1, 'Review Campaign', 'campaigns', null,
      'budget:camp-2:80', '2026-12-12 01:55:00'
    );
    insertNotif.run(
      'notif-2',
      'Upcoming Campaign Expiry: Wellness & Recharge Sprint',
      'Closes in 5 days (17 Dec 2026). 91.0% of budget utilised across active redemptions.',
      'expiry_alert', 'schedule', 'Expiry Alerts', 1, 'View Details', 'campaigns', null,
      'expiry:camp-3:7', '2026-12-12 00:15:00'
    );
    insertNotif.run(
      'notif-3',
      'Weekly Rewards Performance Report Ready',
      'Engineering leads engagement at 89%; Gift Cards & Travel Rewards drive the highest redemption volume.',
      'report', 'analytics', 'Weekly Reports', 1, 'Open Analytics', 'analytics', null,
      'weekly:2026-W49', '2026-12-11 08:30:00'
    );
    insertNotif.run(
      'notif-4',
      'High-Value Redemption Completed',
      'Ananya Sharma (EMP-1042) redeemed Taj Experiences Stay Voucher for 5,000 pts.',
      'redemption', 'redeem', 'Redemptions', 1, 'View Employee', 'employee-detail', 'EMP-1042',
      null, '2026-12-11 16:45:00'
    );
    insertNotif.run(
      'notif-5',
      'Unused Points Engagement Opportunity',
      '10 active employees hold ≥3,500 unredeemed points. Personalized recommendations are ready to dispatch.',
      'engagement', 'bolt', 'Engagement Monitoring', 0, 'Open Recommendations', 'ai-recommendations', 'EMP-1042',
      'engagement:2026-12-10', '2026-12-10 10:00:00'
    );

    // 8. Chat Threads & Initial Grounded Demo Conversation
    db.prepare(`INSERT INTO chat_threads (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)`).run(
      'thread-1', 'Q4 Engagement & Campaign Spend', '2026-12-11 10:00:00', '2026-12-11 10:02:00'
    );
    const insertMsg = db.prepare(`
      INSERT INTO chat_messages (id, thread_id, role, text, chart_title, chart_period, chart_data_json, is_error, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
    `);
    insertMsg.run(
      'msg-1', 'thread-1', 'user',
      'Which department has the highest engagement?',
      null, null, null, '2026-12-11 10:00:00'
    );
    insertMsg.run(
      'msg-2', 'thread-1', 'assistant',
      'Engineering leads all departments with an average engagement score of 89.0% across 4 active engineers, followed by Enterprise Sales at 85.0% and Product & Design at 78.7%.',
      'Department Engagement Score',
      'Live Database Snapshot',
      JSON.stringify([
        { label: 'Engineering', value: 89, color: 'teal' },
        { label: 'Enterprise Sales', value: 85, color: 'teal' },
        { label: 'Product & Design', value: 78.7, color: 'violet' },
        { label: 'Customer Success', value: 72.3, color: 'violet' },
      ]),
      '2026-12-11 10:01:00'
    );
  });

  seedTx();
}
