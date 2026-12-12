import { z } from 'zod';

const safeUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'URL must use http:// or https://' }
  );

export const DepartmentEnum = z.enum([
  'Engineering',
  'Finance',
  'Human Resources',
  'Marketing',
  'Sales',
  'Operations',
  'Customer Support',
  'IT',
  'Administration',
  'Product & Design',
  'Enterprise Sales',
  'Customer Success',
  'Finance & Operations',
]);

export const EmployeeStatusEnum = z.enum(['Active', 'On Leave', 'Inactive']);

export const RewardCategoryEnum = z.enum([
  'Gift Cards',
  'Shopping Vouchers',
  'Travel Rewards',
  'Food Vouchers',
  'Lifestyle Rewards',
]);

export const CampaignStatusEnum = z.enum(['Active', 'Near Cap', 'Scheduled', 'Completed', 'Paused']);

export const createEmployeeSchema = z.object({
  id: z.string().trim().min(3).max(24).optional(),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  role: z.string().trim().min(2).max(100),
  department: DepartmentEnum,
  location: z.string().trim().min(2).max(100).default('Bengaluru, IN'),
  status: EmployeeStatusEnum.default('Active'),
  manager: z.string().trim().min(2).max(100).default('Priya Nair'),
  joined: z.string().trim().min(3).max(40).optional(),
  availablePoints: z.number().int().min(0).max(500000).default(0),
  preferences: z.array(z.string().trim().min(1).max(40)).max(6).default(['Gift Cards']),
  avatarUrl: safeUrlSchema.optional().nullable(),
});

export const updateEmployeeSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().max(160).optional(),
  role: z.string().trim().min(2).max(100).optional(),
  department: DepartmentEnum.optional(),
  location: z.string().trim().min(2).max(100).optional(),
  status: EmployeeStatusEnum.optional(),
  manager: z.string().trim().min(2).max(100).optional(),
  preferences: z.array(z.string().trim().min(1).max(40)).max(6).optional(),
  engagementScore: z.number().int().min(0).max(100).optional(),
  avatarUrl: safeUrlSchema.optional().nullable(),
});

export const allocatePointsSchema = z.object({
  points: z.number().int().min(50).max(250000),
  campaignId: z.string().trim().min(1).max(60),
  reason: z.string().trim().max(200).optional(),
});

export const createRewardSchema = z.object({
  title: z.string().trim().min(2).max(120),
  category: RewardCategoryEnum,
  description: z.string().trim().min(5).max(400),
  points: z.number().int().min(100).max(500000),
  valueInr: z.number().int().min(100).max(500000),
  stockQuantity: z.number().int().min(0).max(100000).default(100),
  isAvailable: z.boolean().default(true),
  imageUrl: safeUrlSchema.default(''),
  badge: z.string().trim().max(40).optional().nullable(),
});

export const updateRewardSchema = createRewardSchema.partial();

export const redeemRewardSchema = z.object({
  employeeId: z.string().trim().min(2).max(40),
  campaignId: z.string().trim().max(60).optional().nullable(),
  aiRecommended: z.boolean().optional(),
});

export const createCampaignSchema = z.object({
  name: z.string().trim().min(3).max(120),
  department: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).default(''),
  budget: z.number().int().min(10000).max(100000000),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  status: CampaignStatusEnum.optional(),
});

export const updateCampaignSchema = z.object({
  name: z.string().trim().min(3).max(120).optional(),
  department: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(400).optional(),
  budget: z.number().int().min(10000).max(100000000).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  status: CampaignStatusEnum.optional(),
});

export const updateAutomationSchema = z.object({
  status: z.enum(['Active', 'Paused']).optional(),
  channel: z.string().trim().min(2).max(80).optional(),
  trigger: z.string().trim().min(3).max(200).optional(),
  thresholdValue: z.number().min(1).max(100000).optional(),
  secondaryThreshold: z.number().min(1).max(100000).nullable().optional(),
});

export const updateSettingsSchema = z.object({
  organizationName: z.string().trim().min(2).max(150),
  pointRatioInr: z.number().min(0.1).max(1000).default(1),
  pointRatioLabel: z.string().trim().min(2).max(80),
  displayName: z.string().trim().min(2).max(100),
  userRole: z.string().trim().min(2).max(100),
  timezone: z.string().trim().min(2).max(80),
  notifyBudgetThreshold: z.boolean(),
  notifyExpiryDigest: z.boolean(),
  notifyWeeklySummary: z.boolean(),
  aiMinMatchScore: z.number().int().min(50).max(99),
  aiIncludeRationale: z.boolean(),
  automationBudgetWarnPct: z.number().int().min(50).max(95),
  automationBudgetCritPct: z.number().int().min(60).max(100),
  automationExpiryDays: z.number().int().min(1).max(60),
  automationInactivePoints: z.number().int().min(500).max(50000),
  automationCooldown: z.string().trim().min(3).max(100),
  automationRequireApproval: z.boolean(),
});

export const chatMessageSchema = z.object({
  threadId: z.string().trim().min(1).max(80),
  message: z.string().trim().min(1).max(2000),
});
