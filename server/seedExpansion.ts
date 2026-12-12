import type Database from 'better-sqlite3';

export const EXPANSION_MIGRATION_ID = 'expand_demo_employees_300_v1';

interface DepartmentBlueprint {
  department: string;
  count: number;
  managers: string[];
  roles: string[];
  preferredCategories: string[];
  primaryCampaignId: string;
}

const DEPARTMENT_BLUEPRINTS: DepartmentBlueprint[] = [
  {
    department: 'Engineering',
    count: 56,
    managers: ['Arvind Iyer', 'Karthik Subramanian', 'Meenakshi Sundaram', 'Raghavendra Rao'],
    roles: [
      'Senior Software Engineer',
      'Backend Systems Engineer',
      'Frontend Engineer',
      'DevOps Engineer',
      'Data Platform Engineer',
      'QA Automation Engineer',
      'Staff Cloud Engineer',
      'Security Software Engineer',
    ],
    preferredCategories: ['Gift Cards', 'Travel', 'Lifestyle', 'Food Vouchers', 'Shopping'],
    primaryCampaignId: 'camp-1',
  },
  {
    department: 'Sales',
    count: 38,
    managers: ['Rajeshwari Rao', 'Siddharth Oberoi', 'Anirudh Deshmukh'],
    roles: [
      'Account Executive',
      'Regional Sales Manager',
      'Business Development Lead',
      'Inside Sales Specialist',
      'Strategic Partnerships Manager',
      'Sales Enablement Specialist',
    ],
    preferredCategories: ['Travel', 'Shopping', 'Gift Cards', 'Food Vouchers', 'Lifestyle'],
    primaryCampaignId: 'camp-2',
  },
  {
    department: 'Operations',
    count: 34,
    managers: ['Deepak Malhotra', 'Sujata Kulkarni', 'Harishankar Nair'],
    roles: [
      'Operations Manager',
      'Supply Chain Coordinator',
      'Business Operations Analyst',
      'Program Operations Lead',
      'Process Excellence Specialist',
      'Vendor Operations Specialist',
    ],
    preferredCategories: ['Gift Cards', 'Shopping', 'Food Vouchers', 'Lifestyle', 'Travel'],
    primaryCampaignId: 'camp-3',
  },
  {
    department: 'Customer Support',
    count: 34,
    managers: ['Sandeep Verma', 'Lakshmi Narayanan', 'Pooja Bhandari'],
    roles: [
      'Technical Support Engineer',
      'Customer Support Specialist',
      'Escalations Analyst',
      'Support Team Lead',
      'Client Resolution Specialist',
      'Onboarding Support Associate',
    ],
    preferredCategories: ['Food Vouchers', 'Gift Cards', 'Lifestyle', 'Shopping', 'Travel'],
    primaryCampaignId: 'camp-4',
  },
  {
    department: 'Marketing',
    count: 30,
    managers: ['Roshni Sen', 'Devika Menon', 'Nikhil Malhotra'],
    roles: [
      'Growth Marketing Manager',
      'Product Marketing Specialist',
      'Brand & Content Strategist',
      'Performance Marketing Analyst',
      'Demand Generation Lead',
      'Lifecycle Campaign Manager',
    ],
    preferredCategories: ['Shopping', 'Travel', 'Food Vouchers', 'Lifestyle', 'Gift Cards'],
    primaryCampaignId: 'camp-2',
  },
  {
    department: 'Finance',
    count: 28,
    managers: ['Deepak Malhotra', 'Srinivas Chari', 'Madhuri Gokhale'],
    roles: [
      'Senior Financial Analyst',
      'Corporate Accounting Lead',
      'Payroll & Compliance Specialist',
      'Taxation Analyst',
      'Treasury Operations Associate',
      'Procurement & Controls Manager',
    ],
    preferredCategories: ['Gift Cards', 'Travel', 'Shopping', 'Lifestyle', 'Food Vouchers'],
    primaryCampaignId: 'camp-3',
  },
  {
    department: 'IT',
    count: 26,
    managers: ['Vivek Tiwari', 'Shankar Raman', 'Abhishek Kulkarni'],
    roles: [
      'IT Systems Administrator',
      'Enterprise Network Engineer',
      'IAM & Security Analyst',
      'Workplace IT Support Lead',
      'Cloud Infrastructure Specialist',
      'IT Service Desk Engineer',
    ],
    preferredCategories: ['Gift Cards', 'Lifestyle', 'Food Vouchers', 'Shopping', 'Travel'],
    primaryCampaignId: 'camp-1',
  },
  {
    department: 'Human Resources',
    count: 20,
    managers: ['Priya Nair', 'Swati Deshpande', 'Rituja Joshi'],
    roles: [
      'HR Business Partner',
      'Talent Acquisition Lead',
      'People Operations Specialist',
      'Learning & Development Manager',
      'Total Rewards Analyst',
      'Employee Experience Coordinator',
    ],
    preferredCategories: ['Lifestyle', 'Travel', 'Shopping', 'Gift Cards', 'Food Vouchers'],
    primaryCampaignId: 'camp-3',
  },
  {
    department: 'Administration',
    count: 18,
    managers: ['Manoj Sinha', 'Kavitha Venkat', 'Ramesh Pillai'],
    roles: [
      'Workplace Facilities Manager',
      'Executive Operations Coordinator',
      'Office Administration Lead',
      'Corporate Travel Desk Specialist',
      'Compliance & Records Coordinator',
      'Site Administration Associate',
    ],
    preferredCategories: ['Gift Cards', 'Food Vouchers', 'Shopping', 'Lifestyle', 'Travel'],
    primaryCampaignId: 'camp-3',
  },
];

// Clearly synthetic demo names (no real personal information)
const FIRST_NAMES = [
  'Aarav', 'Aditi', 'Advait', 'Aishwarya', 'Akash', 'Alok', 'Amrita', 'Anand',
  'Anjali', 'Ankur', 'Anusha', 'Apoorva', 'Arnav', 'Aryan', 'Ashwin', 'Avni',
  'Bhavna', 'Chaitanya', 'Charu', 'Darshan', 'Deepika', 'Devansh', 'Dhruv', 'Disha',
  'Esha', 'Gaurav', 'Gayatri', 'Harsha', 'Harshita', 'Himanshu', 'Isha', 'Jatin',
  'Jayant', 'Jyoti', 'Kabir', 'Kajal', 'Kanika', 'Kartik', 'Keshav', 'Kirti',
  'Komal', 'Kunal', 'Lavanya', 'Madhav', 'Mahesh', 'Malini', 'Manish', 'Mayank',
  'Megha', 'Mihir', 'Mohit', 'Mrunal', 'Neha', 'Niharika', 'Nitin', 'Ojas',
  'Pallavi', 'Pankaj', 'Parth', 'Payal', 'Piyush', 'Pradeep', 'Pragya', 'Prashant',
  'Prateek', 'Preeti', 'Rachit', 'Radhika', 'Rahul', 'Rajat', 'Rakesh', 'Rashmi',
  'Rhea', 'Rishabh', 'Ritu', 'Rohit', 'Sagar', 'Sahil', 'Sakshi', 'Saloni',
  'Sameer', 'Sanchit', 'Sanjana', 'Sarthak', 'Saurabh', 'Shalini', 'Shashank', 'Sheetal',
  'Shikha', 'Shivam', 'Shruti', 'Shubham', 'Simran', 'Sneha', 'Soham', 'Sonali',
  'Soumya', 'Spoorthi', 'Srishti', 'Subham', 'Suhani', 'Sumit', 'Sunidhi', 'Suraj',
  'Sweta', 'Tanmay', 'Tanvi', 'Tarun', 'Tejas', 'Trisha', 'Tushar', 'Uday',
  'Umang', 'Utkarsh', 'Vaibhav', 'Vaishali', 'Vandana', 'Vansh', 'Vedant', 'Vidya',
  'Vikas', 'Vinay', 'Vineet', 'Vishal', 'Yash', 'Yashika', 'Yogesh', 'Zoya',
];

const LAST_NAMES = [
  'Acharya', 'Aggarwal', 'Ahuja', 'Apte', 'Bajaj', 'Banerjee', 'Bansal', 'Basu',
  'Batra', 'Bhat', 'Bhatia', 'Bhattacharya', 'Biswas', 'Chakraborty', 'Chandra', 'Chauhan',
  'Chawla', 'Choudhary', 'Dalal', 'Das', 'Dasgupta', 'Datta', 'Dave', 'Desai',
  'Dey', 'Dhawan', 'Dixit', 'Dubey', 'Dutta', 'Garg', 'Ghosh', 'Gill',
  'Goel', 'Gopal', 'Goswami', 'Goyal', 'Grover', 'Guha', 'Gupta', 'Hegde',
  'Iyengar', 'Jain', 'Jha', 'Kamath', 'Kapadia', 'Kashyap', 'Kaul', 'Khanna',
  'Khurana', 'Kohli', 'Kothari', 'Krishnamurthy', 'Lamba', 'Mahajan', 'Majumdar', 'Mandal',
  'Mathur', 'Mehta', 'Mishra', 'Mittal', 'Modi', 'Mukherjee', 'Muralidharan', 'Naidu',
  'Nambiar', 'Nanda', 'Narula', 'Natarajan', 'Negi', 'Nigam', 'Padmanabhan', 'Pai',
  'Pandey', 'Parikh', 'Parmar', 'Pathak', 'Pawar', 'Prasad', 'Purohit', 'Raghavan',
  'Rajput', 'Ramachandran', 'Ramanan', 'Ranganathan', 'Rastogi', 'Rathore', 'Rawat', 'Ray',
  'Roy', 'Sachdeva', 'Saha', 'Saini', 'Saluja', 'Sarkar', 'Sarma', 'Sastri',
  'Saxena', 'Sehgal', 'Sengupta', 'Seth', 'Sethi', 'Shah', 'Shankar', 'Shetty',
  'Shinde', 'Shukla', 'Sikka', 'Singhal', 'Sodhi', 'Soni', 'Sood', 'Srivastava',
  'Subramani', 'Talwar', 'Tandon', 'Thakur', 'Tripathi', 'Trivedi', 'Tyagi', 'Upadhyay',
  'Vaidya', 'Varghese', 'Varma', 'Vasan', 'Venkatesh', 'Wadhwa', 'Walia', 'Yadav',
];

const LOCATIONS = [
  'Bengaluru, IN',
  'Mumbai, IN',
  'Pune, IN',
  'Hyderabad, IN',
  'Gurugram, IN',
  'Chennai, IN',
  'Delhi NCR, IN',
  'Noida, IN',
  'Kolkata, IN',
  'Kochi, IN',
];

const JOIN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const ALLOCATION_DESCRIPTIONS = [
  'Quarterly Recognition & Performance Grant (Demo)',
  'Sprint Delivery & Peer Appreciation Award (Demo)',
  'Customer Impact Spot Bonus (Demo)',
  'Annual Milestone & Culture Champion Grant (Demo)',
  'Q4 Excellence Recognition Award (Demo)',
  'Cross-Functional Collaboration Bonus (Demo)',
];

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function mapPreferenceToCategory(pref: string): string {
  if (pref === 'Travel') return 'Travel Rewards';
  if (pref === 'Shopping') return 'Shopping Vouchers';
  if (pref === 'Lifestyle') return 'Lifestyle Rewards';
  return pref; // 'Gift Cards' | 'Food Vouchers'
}

interface RewardRow {
  id: string;
  title: string;
  category: string;
  points_required: number;
  value_inr: number;
}

/**
 * Idempotently expands the existing synthetic employee dataset to exactly 300 employees
 * without deleting, resetting, or altering any existing employee, reward, campaign,
 * setting, automation rule, or notification record.
 */
export function ensureExpandedDemoDataset(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const alreadyApplied = db
    .prepare('SELECT id FROM schema_migrations WHERE id = ?')
    .get(EXPANSION_MIGRATION_ID);

  if (alreadyApplied) {
    return;
  }

  const expandTx = db.transaction(() => {
    const existingCountRow = db
      .prepare('SELECT COUNT(*) as count FROM employees')
      .get() as { count: number };

    const targetTotal = 300;
    const needed = Math.max(0, targetTotal - existingCountRow.count);

    if (needed === 0) {
      db.prepare('INSERT OR IGNORE INTO schema_migrations (id) VALUES (?)').run(EXPANSION_MIGRATION_ID);
      return;
    }

    const existingIds = new Set(
      (db.prepare('SELECT id FROM employees').all() as Array<{ id: string }>).map((r) => r.id)
    );
    const existingEmails = new Set(
      (db.prepare('SELECT email FROM employees').all() as Array<{ email: string }>).map((r) =>
        r.email.toLowerCase()
      )
    );
    const existingNames = new Set(
      (db.prepare('SELECT name FROM employees').all() as Array<{ name: string }>).map((r) =>
        r.name.toLowerCase()
      )
    );

    const rewards = db
      .prepare('SELECT id, title, category, points_required, value_inr FROM rewards ORDER BY points_required ASC')
      .all() as RewardRow[];

    const existingCampaignIds = new Set(
      (db.prepare('SELECT id FROM campaigns').all() as Array<{ id: string }>).map((r) => r.id)
    );
    const fallbackCampaignId = existingCampaignIds.has('camp-3')
      ? 'camp-3'
      : Array.from(existingCampaignIds)[0] ?? null;

    // Build flat ordered list of department blueprints matching exact needed count
    const blueprintQueue: DepartmentBlueprint[] = [];
    for (const bp of DEPARTMENT_BLUEPRINTS) {
      for (let i = 0; i < bp.count; i++) {
        blueprintQueue.push(bp);
      }
    }

    const rng = createSeededRng(20261212);
    const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
    const randInt = (min: number, max: number): number =>
      min + Math.floor(rng() * (max - min + 1));

    const insertEmp = db.prepare(`
      INSERT INTO employees (
        id, name, email, role, department, location, status, joined_date, manager, avatar_url,
        available_points, lifetime_earned, lifetime_redeemed, recognitions_count, redemptions_count,
        engagement_score, preferences_json, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    const insertRed = db.prepare(`
      INSERT INTO redemptions (
        id, employee_id, reward_id, campaign_id, reward_title, category,
        points_used, value_inr, status, ai_recommended, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Fulfilled', ?, ?)
    `);

    const insertTx = db.prepare(`
      INSERT INTO transactions (
        id, employee_id, campaign_id, redemption_id, type,
        points_delta, balance_after, description, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let seq = 1;
    let created = 0;

    while (created < needed && seq <= 9999) {
      const candidateId = `EMP-${String(seq).padStart(4, '0')}`;
      seq++;
      if (existingIds.has(candidateId)) {
        continue;
      }

      const bp = blueprintQueue[created % blueprintQueue.length];

      // Generate unique synthetic name & email
      let fullName = '';
      let email = '';
      for (let attempt = 0; attempt < 40; attempt++) {
        const first = pick(FIRST_NAMES);
        const last = pick(LAST_NAMES);
        const candName = `${first} ${last}`;
        const slug = `${first.toLowerCase()}.${last.toLowerCase()}`;
        const candEmail =
          attempt === 0
            ? `${slug}@vanguardtech.demo`
            : `${slug}.${seq}@vanguardtech.demo`;

        if (!existingNames.has(candName.toLowerCase()) && !existingEmails.has(candEmail)) {
          fullName = candName;
          email = candEmail;
          break;
        }
      }
      if (!fullName) {
        fullName = `Demo Employee ${candidateId}`;
        email = `${candidateId.toLowerCase()}@vanguardtech.demo`;
      }

      existingIds.add(candidateId);
      existingNames.add(fullName.toLowerCase());
      existingEmails.add(email);

      const role = pick(bp.roles);
      const manager = pick(bp.managers);
      const location = pick(LOCATIONS);

      // Realistic status mix: ~87% Active, ~8% On Leave, ~5% Inactive
      const statusRoll = rng();
      const status: 'Active' | 'On Leave' | 'Inactive' =
        statusRoll < 0.87 ? 'Active' : statusRoll < 0.95 ? 'On Leave' : 'Inactive';

      // Joining date between Jan 2019 and Oct 2026
      const joinYear = randInt(2019, 2026);
      const joinMonthIdx = joinYear === 2026 ? randInt(0, 9) : randInt(0, 11);
      const joinedDate = `${JOIN_MONTHS[joinMonthIdx]} ${joinYear}`;

      // 2 or 3 distinct reward preferences
      const prefPool = [...bp.preferredCategories];
      const prefCount = rng() < 0.55 ? 3 : 2;
      const preferences: string[] = [];
      for (let p = 0; p < prefCount && prefPool.length > 0; p++) {
        // Bias toward top department preference for first pick
        const idx = p === 0 && rng() < 0.6 ? 0 : Math.floor(rng() * prefPool.length);
        preferences.push(prefPool.splice(idx, 1)[0]);
      }

      const campaignId = existingCampaignIds.has(bp.primaryCampaignId)
        ? bp.primaryCampaignId
        : fallbackCampaignId;
      const secondaryCampaignId =
        existingCampaignIds.has('camp-3') && campaignId !== 'camp-3'
          ? 'camp-3'
          : campaignId;

      // Build chronologically consistent historical allocations (Jul-Dec 2026)
      const allocCount =
        status === 'Inactive'
          ? randInt(1, 2)
          : status === 'On Leave'
          ? randInt(2, 3)
          : randInt(2, 4);

      interface PendingEvent {
        kind: 'allocation' | 'redemption';
        timestamp: string;
        campaignId: string | null;
        points: number;
        description: string;
        reward?: RewardRow;
        aiRecommended?: number;
      }

      const allocations: PendingEvent[] = [];
      const allocMonths = [7, 8, 9, 10, 11, 12];
      // Pick distinct sorted months for allocations
      const chosenAllocMonths = allocMonths
        .slice()
        .sort(() => rng() - 0.5)
        .slice(0, allocCount)
        .sort((a, b) => a - b);

      let totalEarned = 0;
      for (let a = 0; a < chosenAllocMonths.length; a++) {
        const month = chosenAllocMonths[a];
        const day = month === 12 ? randInt(1, 8) : randInt(1, 18);
        const hr = randInt(9, 16);
        const min = randInt(0, 59);
        const pts = randInt(8, 36) * 250; // 2,000 to 9,000 pts per grant
        totalEarned += pts;
        allocations.push({
          kind: 'allocation',
          timestamp: `2026-${pad2(month)}-${pad2(day)} ${pad2(hr)}:${pad2(min)}:00`,
          campaignId: a % 2 === 0 ? campaignId : secondaryCampaignId,
          points: pts,
          description: pick(ALLOCATION_DESCRIPTIONS),
        });
      }

      // Decide how many historical redemptions to create for this employee
      let desiredRedemptions = 0;
      if (status === 'Active') {
        const rRoll = rng();
        desiredRedemptions = rRoll < 0.1 ? 0 : rRoll < 0.42 ? 1 : rRoll < 0.78 ? 2 : rRoll < 0.94 ? 3 : 4;
      } else if (status === 'On Leave') {
        desiredRedemptions = rng() < 0.45 ? 0 : rng() < 0.85 ? 1 : 2;
      } else {
        desiredRedemptions = rng() < 0.6 ? 0 : 1;
      }

      // Keep a realistic unredeemed target cushion so employees span Low (<2000), Mid (2000-4999), and High (5000+) tiers
      const tierRoll = rng();
      const minKeepBalance =
        tierRoll < 0.25 ? randInt(200, 1500) : tierRoll < 0.65 ? randInt(2100, 4600) : randInt(5100, 8200);

      // Step through allocations chronologically and attach affordable redemptions after each grant
      const events: PendingEvent[] = [];
      let simulatedBalance = 0;
      let redemptionsPlanned = 0;
      const prefCategorySet = new Set(preferences.map(mapPreferenceToCategory));

      for (let a = 0; a < allocations.length; a++) {
        const alloc = allocations[a];
        events.push(alloc);
        simulatedBalance += alloc.points;

        const remainingAllocs = allocations.length - 1 - a;
        const maxRedAfterThisAlloc =
          remainingAllocs === 0
            ? desiredRedemptions - redemptionsPlanned
            : Math.min(desiredRedemptions - redemptionsPlanned, randInt(0, 2));

        const allocMonth = Number(alloc.timestamp.slice(5, 7));
        const allocDay = Number(alloc.timestamp.slice(8, 10));

        for (let r = 0; r < maxRedAfterThisAlloc; r++) {
          const maxSpendable = simulatedBalance - (remainingAllocs === 0 ? minKeepBalance : 500);
          if (maxSpendable < 1200) break;

          const affordable = rewards.filter((rw) => rw.points_required <= maxSpendable);
          if (affordable.length === 0) break;

          const prefMatches = affordable.filter((rw) => prefCategorySet.has(rw.category));
          const chosenReward =
            prefMatches.length > 0 && rng() < 0.72 ? pick(prefMatches) : pick(affordable);

          // Timestamp strictly after the allocation, on or before 2026-12-11
          const redMonth = allocMonth < 12 && rng() < 0.35 ? allocMonth + 1 : allocMonth;
          const maxDay = redMonth === 12 ? 11 : 27;
          const minDay = redMonth === allocMonth ? Math.min(maxDay, allocDay + 1 + r) : 2;
          const redDay = minDay >= maxDay ? maxDay : randInt(minDay, maxDay);
          const hr = randInt(10, 20);
          const min = randInt(0, 59);

          simulatedBalance -= chosenReward.points_required;
          redemptionsPlanned++;
          events.push({
            kind: 'redemption',
            timestamp: `2026-${pad2(redMonth)}-${pad2(redDay)} ${pad2(hr)}:${pad2(min)}:00`,
            campaignId: r % 2 === 0 ? campaignId : secondaryCampaignId,
            points: chosenReward.points_required,
            description: `Redeemed ${chosenReward.title}`,
            reward: chosenReward,
            aiRecommended: rng() < 0.62 ? 1 : 0,
          });
        }
      }

      // Compute exact totals & engagement score
      const totalRedeemed = events
        .filter((e) => e.kind === 'redemption')
        .reduce((sum, e) => sum + e.points, 0);
      const availablePoints = totalEarned - totalRedeemed;

      // Realistic department-aware engagement variation (46 - 98)
      const deptBase: Record<string, number> = {
        Engineering: 84,
        Sales: 82,
        Marketing: 80,
        'Human Resources': 81,
        'Customer Support': 77,
        IT: 79,
        Operations: 76,
        Finance: 74,
        Administration: 72,
      };
      const baseEng = deptBase[bp.department] ?? 76;
      const statusAdj = status === 'Active' ? 0 : status === 'On Leave' ? -9 : -21;
      const activityAdj = Math.min(10, redemptionsPlanned * 3) - (redemptionsPlanned === 0 ? 6 : 0);
      const engagementScore = Math.max(
        46,
        Math.min(98, baseEng + statusAdj + activityAdj + randInt(-9, 10))
      );

      insertEmp.run(
        candidateId,
        fullName,
        email,
        role,
        bp.department,
        location,
        status,
        joinedDate,
        manager,
        availablePoints,
        totalEarned,
        totalRedeemed,
        allocations.length,
        redemptionsPlanned,
        engagementScore,
        JSON.stringify(preferences)
      );

      // Sort events chronologically and compute exact running balance_after for every ledger row
      events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));

      // Safeguard: ensure running balance never dips negative due to cross-month timestamp ordering
      let runningBalance = 0;
      let needsReseq = false;
      for (const ev of events) {
        runningBalance += ev.kind === 'allocation' ? ev.points : -ev.points;
        if (runningBalance < 0) {
          needsReseq = true;
          break;
        }
      }
      if (needsReseq) {
        // Place allocations before redemptions if timestamps interleaved
        events.sort((a, b) => {
          if (a.kind !== b.kind) return a.kind === 'allocation' ? -1 : 1;
          return a.timestamp.localeCompare(b.timestamp);
        });
      }

      runningBalance = 0;
      let evIdx = 1;
      for (const ev of events) {
        if (ev.kind === 'allocation') {
          runningBalance += ev.points;
          insertTx.run(
            `tx-exp-${candidateId}-${evIdx++}`,
            candidateId,
            ev.campaignId,
            null,
            'allocation',
            ev.points,
            runningBalance,
            ev.description,
            ev.timestamp
          );
        } else if (ev.reward) {
          runningBalance -= ev.points;
          const redId = `red-exp-${candidateId}-${evIdx}`;
          insertRed.run(
            redId,
            candidateId,
            ev.reward.id,
            ev.campaignId,
            ev.reward.title,
            ev.reward.category,
            ev.points,
            ev.reward.value_inr,
            ev.aiRecommended ?? 0,
            ev.timestamp
          );
          insertTx.run(
            `tx-exp-${candidateId}-${evIdx++}`,
            candidateId,
            ev.campaignId,
            redId,
            'redemption',
            -ev.points,
            runningBalance,
            ev.description,
            ev.timestamp
          );
        }
      }

      created++;
    }

    // Re-sync redemptions_count and participants_count on active campaigns from real SQLite records
    // while preserving each campaign's existing budget, spent, status, and dates.
    db.exec(`
      UPDATE campaigns
      SET
        redemptions_count = (
          SELECT COUNT(*) FROM redemptions r
          WHERE r.campaign_id = campaigns.id AND r.status != 'Cancelled'
        ),
        participants_count = (
          SELECT COUNT(DISTINCT t.employee_id) FROM transactions t
          WHERE t.campaign_id = campaigns.id
        ),
        updated_at = datetime('now')
      WHERE status != 'Scheduled';
    `);

    db.prepare('INSERT INTO schema_migrations (id) VALUES (?)').run(EXPANSION_MIGRATION_ID);
  });

  expandTx();
}
