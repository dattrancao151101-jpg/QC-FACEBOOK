export interface PlanInputs {
  productName: string;
  budget: number; // Ngân sách quảng cáo 30 ngày (VND)
  price: number; // Giá bán mỗi đơn (VND)
  cogs: number; // Giá vốn mỗi đơn (VND)
  opsFeePct: number; // Phí vận hành (% giá bán, vd: 10 = 10%)
  shipping: number; // Phí vận chuyển mỗi đơn (VND)
  packaging: number; // Phí đóng gói mỗi đơn (VND)
  returnRatePct: number; // Tỷ lệ hoàn hàng (vd: 5 = 5%)
  returnPenalty: number; // Tiền mất thêm mỗi đơn hoàn (VND)
  closeRatePct: number | null; // Tỷ lệ chốt đơn từ tin nhắn (vd: 15 = 15%, null = chưa nhập)
  targetCpa: number; // Chi phí mỗi đơn mục tiêu (VND)
}

export type ValidationStatus = 'valid' | 'warning' | 'error';

export interface ThresholdMetrics {
  opsFeeAmount: number;
  grossMarginBeforeAds: number; // Lãi trước quảng cáo mỗi đơn
  breakEvenCpa: number; // Chi phí mỗi đơn hòa vốn (đã tính hoàn)
  breakEvenRoas: number;
  targetRoas: number;
  maxMsgCostTarget: number | null; // Trần chi phí mỗi tin nhắn (mục tiêu)
  maxMsgCostBreakEven: number | null; // Trần chi phí mỗi tin nhắn (hòa vốn)
  targetStatus: ValidationStatus;
  targetCheckLabel: string;
  targetCheckDetail: string;
}

export interface PlanTier {
  level: number; // 0..4 (CSV gốc: 10tr = mức 1)
  name: string;
  creativeGroups: number;
  audienceGroups: number;
  budgetStatus: ValidationStatus;
  budgetCheckLabel: string;
  budgetCheckDetail: string;
  recommendedMinBudget: number;
  objectiveNote: string;
}

export interface WeeklyAllocationRow {
  key: 'creative' | 'audience' | 'scale' | 'retarget';
  label: string;
  shortDesc: string;
  w1: number; // Tuần 1 (ngày 1–7)
  w2: number; // Tuần 2 (ngày 8–14)
  w3: number; // Tuần 3 (ngày 15–21)
  w4: number; // Tuần 4 (ngày 22–30)
  total: number;
}

export interface WeeklySummary {
  w1: number;
  w2: number;
  w3: number;
  w4: number;
  total: number;
  dailyW1: number;
  dailyW2: number;
  dailyW3: number;
  dailyW4: number;
  dailyAvg: number;
}

export interface ForecastScenario {
  key: 'good' | 'breakeven' | 'bad';
  label: string;
  note: string;
  cpa: number;
  ordersPlaced: number; // Rounded display
  ordersExact: number;
  deliveredRevenue: number;
  profitAfterAds: number;
  roas: number;
  messagesPerDay: number | null; // null if closeRatePct missing
}

export interface ChecklistItem {
  id: string;
  text: string;
  detail: string;
}

export interface CreativeAngleCard {
  code: string;
  name: string;
  format: string;
  hookIdea: string;
  dailyBudget: number;
}

export interface AudienceBlueprint {
  code: string;
  name: string;
  type: 'Broad' | 'Sở thích' | 'Lookalike' | 'Hành vi';
  targeting: string;
  dailyBudget: number;
}

export interface WeeklyPlaybookPhase {
  week: number;
  dateRange: string;
  days: number;
  title: string;
  goal: string;
  focusLabel: string;
  totalBudget: number;
  dailyBudget: number;
  primarySpendBudget: number;
  retargetBudget: number;
  retargetDailyBudget: number;
  campaignType: string;
  optimizationGoal: string;
  setupSummary: string;
  decisionCheckDay: string;
  passCriteria: string[];
  killAction: string;
  keepAction: string;
  checklist: ChecklistItem[];
}

export interface CampaignBlueprint {
  id: string;
  week: 1 | 2 | 3 | 4;
  weekLabel: string;
  days: number;
  phase: string;
  campaignName: string;
  objective: string;
  buyingType: string;
  bidStrategy: 'ABO' | 'CBO';
  totalBudget: number;
  dailyBudget: number;
  adSetCount: number;
  perAdSetDaily: number;
  adsPerAdSet: string;
  audienceSummary: string;
  note: string;
}

export interface AdSetBlueprint {
  id: string;
  campaignId: string;
  campaignName: string;
  week: 1 | 2 | 3 | 4;
  weekLabel: string;
  days: number;
  phase: string;
  adSetName: string;
  bidStrategy: 'ABO' | 'CBO';
  budgetOwnerLabel: string; // "Đặt tại nhóm (ABO)" | "Phân bổ tự động từ camp (CBO)"
  totalBudget: number;
  dailyBudget: number;
  optimizationEvent: string;
  location: string;
  ageGender: string;
  audienceType: string;
  detailedTargeting: string;
  exclusion: string;
  placements: string;
  adCount: number;
  note: string;
}

export interface AdBlueprint {
  id: string;
  campaignId: string;
  adSetId: string;
  adSetName: string;
  week: 1 | 2 | 3 | 4;
  weekLabel: string;
  phase: string;
  adName: string;
  creativeCode: string;
  format: string;
  postSource: string; // "Tạo bài mới" | "Dùng lại Post ID thắng T1"
  hook3s: string;
  primaryTextFocus: string;
  headline: string;
  ctaButton: string;
  estimatedDailyBudget: number;
  note: string;
}

export interface DecisionRule {
  id: string;
  stage: string;
  trigger: string;
  metric: string;
  action: 'Tắt ngay' | 'Theo dõi / Tối ưu' | 'Giữ nguyên' | 'Tăng ngân sách';
  tone: 'error' | 'warning' | 'neutral' | 'valid';
  detail: string;
}

export interface CalculatedPlan {
  inputs: PlanInputs;
  productSlug: string;
  thresholds: ThresholdMetrics;
  tier: PlanTier;
  allocationRows: WeeklyAllocationRow[];
  weeklySummary: WeeklySummary;
  forecasts: ForecastScenario[];
  phases: WeeklyPlaybookPhase[];
  creativeAngles: CreativeAngleCard[];
  audiences: AudienceBlueprint[];
  campaigns: CampaignBlueprint[];
  adSets: AdSetBlueprint[];
  ads: AdBlueprint[];
  decisionRules: DecisionRule[];
}

export interface SavedPlan {
  id: string;
  name: string;
  savedAt: string;
  inputs: PlanInputs;
  checkedIds: string[];
}
