import {
  AdBlueprint,
  AdSetBlueprint,
  AudienceBlueprint,
  CalculatedPlan,
  CampaignBlueprint,
  CreativeAngleCard,
  DecisionRule,
  ForecastScenario,
  PlanInputs,
  PlanTier,
  ThresholdMetrics,
  WeeklyAllocationRow,
  WeeklyPlaybookPhase,
  WeeklySummary,
} from '../types/plan';

export const DEFAULT_INPUTS: PlanInputs = {
  productName: 'TÊN SẢN PHẨM',
  budget: 10_000_000,
  price: 310_000,
  cogs: 90_000,
  opsFeePct: 10,
  shipping: 22_000,
  packaging: 3_000,
  returnRatePct: 5,
  returnPenalty: 20_000,
  closeRatePct: null,
  targetCpa: 100_000,
};

export const BUDGET_PRESETS = [
  { label: '5tr', value: 5_000_000 },
  { label: '10tr', value: 10_000_000 },
  { label: '20tr', value: 20_000_000 },
  { label: '50tr', value: 50_000_000 },
  { label: '100tr', value: 100_000_000 },
];

export function formatVND(value: number, showSuffix = true): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Math.round(value);
  const formatted = new Intl.NumberFormat('vi-VN').format(rounded);
  return showSuffix ? `${formatted}đ` : formatted;
}

export function formatNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatCompactVND(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toFixed(1).replace('.', ',')} tỷ`;
  }
  if (abs >= 1_000_000) {
    const m = abs / 1_000_000;
    return `${sign}${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1).replace('.', ',')} tr`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)}k`;
  }
  return `${sign}${Math.round(abs)}đ`;
}

export function toProductSlug(name: string): string {
  const cleaned = (name || 'SAN PHAM')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned.slice(0, 22) || 'SAN_PHAM';
}

function safeNonNegative(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function calculateThresholds(inputs: PlanInputs): ThresholdMetrics {
  const price = safeNonNegative(inputs.price);
  const cogs = safeNonNegative(inputs.cogs);
  const opsRate = Math.min(Math.max(inputs.opsFeePct || 0, 0), 99) / 100;
  const shipping = safeNonNegative(inputs.shipping);
  const packaging = safeNonNegative(inputs.packaging);
  const returnRate = Math.min(Math.max(inputs.returnRatePct || 0, 0), 95) / 100;
  const returnPenalty = safeNonNegative(inputs.returnPenalty);
  const targetCpa = safeNonNegative(inputs.targetCpa);

  const opsFeeAmount = price * opsRate;
  const grossMarginBeforeAds = price - cogs - opsFeeAmount - shipping - packaging;
  // Khớp chính xác công thức file CSV Motius:
  // 164,000 * (1 - 0.05) - 20,000 * 0.05 = 154,800
  const breakEvenCpa = grossMarginBeforeAds * (1 - returnRate) - returnPenalty * returnRate;

  const breakEvenRoas = breakEvenCpa > 0 ? price / breakEvenCpa : 0;
  const targetRoas = targetCpa > 0 ? price / targetCpa : 0;

  const hasCloseRate =
    inputs.closeRatePct !== null &&
    Number.isFinite(inputs.closeRatePct) &&
    inputs.closeRatePct > 0;
  const closeRate = hasCloseRate ? Math.min(inputs.closeRatePct as number, 100) / 100 : 0;

  const maxMsgCostTarget = hasCloseRate && targetCpa > 0 ? targetCpa * closeRate : null;
  const maxMsgCostBreakEven =
    hasCloseRate && breakEvenCpa > 0 ? breakEvenCpa * closeRate : null;

  let targetStatus: ThresholdMetrics['targetStatus'] = 'valid';
  let targetCheckLabel = 'Mục tiêu hợp lệ';
  let targetCheckDetail = `CPA mục tiêu thấp hơn điểm hòa vốn ${formatVND(breakEvenCpa - targetCpa)}/đơn (dư địa an toàn ${Math.round(((breakEvenCpa - targetCpa) / Math.max(breakEvenCpa, 1)) * 100)}%).`;

  if (price <= 0 || breakEvenCpa <= 0) {
    targetStatus = 'error';
    targetCheckLabel = 'Biên lợi nhuận âm';
    targetCheckDetail = 'Giá bán hiện chưa đủ bù giá vốn, phí vận hành, vận chuyển và rủi ro hoàn hàng.';
  } else if (targetCpa <= 0) {
    targetStatus = 'warning';
    targetCheckLabel = 'Chưa đặt CPA mục tiêu';
    targetCheckDetail = 'Nhập chi phí mỗi đơn mục tiêu để tính ROAS mục tiêu và quy tắc tắt/giữ camp.';
  } else if (targetCpa > breakEvenCpa) {
    targetStatus = 'error';
    targetCheckLabel = 'Vượt điểm hòa vốn';
    targetCheckDetail = `CPA mục tiêu đang cao hơn hòa vốn ${formatVND(targetCpa - breakEvenCpa)}/đơn. Nếu chạy đúng mục tiêu vẫn bị lỗ.`;
  } else if (targetCpa > breakEvenCpa * 0.85) {
    targetStatus = 'warning';
    targetCheckLabel = 'Biên lợi nhuận mỏng';
    targetCheckDetail = `CPA mục tiêu chỉ cách điểm hòa vốn ${formatVND(breakEvenCpa - targetCpa)}/đơn (< 15%). Cần kiểm soát sát chi phí tin nhắn.`;
  }

  return {
    opsFeeAmount,
    grossMarginBeforeAds,
    breakEvenCpa,
    breakEvenRoas,
    targetRoas,
    maxMsgCostTarget,
    maxMsgCostBreakEven,
    targetStatus,
    targetCheckLabel,
    targetCheckDetail,
  };
}

interface TierRatios {
  w1Creative: number;
  w2Audience: number;
  w3Scale: number;
  w3Retarget: number;
  w4Scale: number;
  w4Retarget: number;
}

function resolveTier(
  budget: number,
  targetCpa: number,
  breakEvenCpa: number
): { tier: PlanTier; ratios: TierRatios } {
  const effectiveCpa = targetCpa > 0 ? targetCpa : Math.max(breakEvenCpa * 0.7, 100_000);

  let level = 1;
  let name = 'Nhỏ: kiểm chứng';
  let creativeGroups = 2;
  let audienceGroups = 2;
  let objectiveNote =
    'Tập trung kiểm chứng sản phẩm và tìm 1 góc nội dung ra đơn ổn định trước khi tăng ngân sách.';
  // Khớp chính xác tỷ lệ file CSV gốc ở mức 10.000.000đ:
  // W1: 20% (2tr), W2: 20% (2tr), W3: 22% tăng trưởng + 3% bám đuổi (2.5tr), W4: 28% tăng trưởng + 7% bám đuổi (3.5tr)
  let ratios: TierRatios = {
    w1Creative: 0.2,
    w2Audience: 0.2,
    w3Scale: 0.22,
    w3Retarget: 0.03,
    w4Scale: 0.28,
    w4Retarget: 0.07,
  };

  if (budget < 5_000_000) {
    level = 0;
    name = 'Rất nhỏ: thăm dò';
    creativeGroups = 2;
    audienceGroups = 1;
    objectiveNote =
      'Ngân sách ít nên gộp tệp rộng, chỉ thử 2 bài nội dung chính để không bị chia nhỏ quá mức.';
    ratios = {
      w1Creative: 0.3,
      w2Audience: 0.2,
      w3Scale: 0.25,
      w3Retarget: 0,
      w4Scale: 0.2,
      w4Retarget: 0.05,
    };
  } else if (budget >= 15_000_000 && budget < 40_000_000) {
    level = 2;
    name = 'Trung bình: tìm công thức thắng';
    creativeGroups = 3;
    audienceGroups = 3;
    objectiveNote =
      'Đủ dữ liệu test song song 3 góc nội dung và 3 tệp khách hàng, có quỹ bám đuổi rõ ràng ở tuần 3–4.';
    ratios = {
      w1Creative: 0.2,
      w2Audience: 0.2,
      w3Scale: 0.22,
      w3Retarget: 0.03,
      w4Scale: 0.28,
      w4Retarget: 0.07,
    };
  } else if (budget >= 40_000_000 && budget < 100_000_000) {
    level = 3;
    name = 'Khá: mở rộng ổn định';
    creativeGroups = 4;
    audienceGroups = 4;
    objectiveNote =
      'Rút ngắn tỷ trọng test xuống 35% tổng ngân sách, dồn 65% cho giai đoạn tăng trưởng & bám đuổi đa tầng.';
    ratios = {
      w1Creative: 0.18,
      w2Audience: 0.17,
      w3Scale: 0.24,
      w3Retarget: 0.06,
      w4Scale: 0.28,
      w4Retarget: 0.07,
    };
  } else if (budget >= 100_000_000) {
    level = 4;
    name = 'Lớn: scale mạnh';
    creativeGroups = 6;
    audienceGroups = 5;
    objectiveNote =
      'Test đa định dạng (Reels, UGC, Carousel, ảnh so sánh) ngay tuần 1 để nhanh chóng dồn 70% tiền vào camp thắng.';
    ratios = {
      w1Creative: 0.15,
      w2Audience: 0.15,
      w3Scale: 0.26,
      w3Retarget: 0.06,
      w4Scale: 0.3,
      w4Retarget: 0.08,
    };
  }

  // Kiểm tra độ đủ ngân sách để test theo CPA và số nhóm creative
  const recommendedMinBudget = Math.max(
    5_000_000,
    Math.round((creativeGroups * effectiveCpa * 10) / ratios.w1Creative / 500_000) * 500_000
  );

  let budgetStatus: PlanTier['budgetStatus'] = 'valid';
  let budgetCheckLabel = 'Đủ tiền để thử';
  let budgetCheckDetail = `Mỗi nhóm creative tuần 1 được chi trung bình ${formatVND((budget * ratios.w1Creative) / creativeGroups)} (~${Math.max(1, Math.round((budget * ratios.w1Creative) / creativeGroups / Math.max(effectiveCpa, 1)))} đơn mục tiêu/nhóm).`;

  if (budget <= 0) {
    budgetStatus = 'error';
    budgetCheckLabel = 'Chưa có ngân sách';
    budgetCheckDetail = 'Vui lòng nhập ngân sách 30 ngày lớn hơn 0đ.';
  } else if (budget < 5_000_000) {
    budgetStatus = 'warning';
    budgetCheckLabel = 'Ngân sách thấp — dễ thiếu data';
    budgetCheckDetail = `Nên cân nhắc tối thiểu ${formatVND(5_000_000)}/tháng để tránh máy học Facebook bị gián đoạn khi chia nhóm.`;
  } else if ((budget * ratios.w1Creative) / creativeGroups < effectiveCpa * 6) {
    budgetStatus = 'warning';
    budgetCheckLabel = 'Hơi mỏng so với CPA mục tiêu';
    budgetCheckDetail = `Mỗi nhóm nội dung tuần 1 chỉ có ${formatVND((budget * ratios.w1Creative) / creativeGroups)} (< 6× CPA mục tiêu). Cân nhắc giảm số nhóm test hoặc tăng ngân sách lên khoảng ${formatVND(recommendedMinBudget)}.`;
  }

  return {
    tier: {
      level,
      name,
      creativeGroups,
      audienceGroups,
      budgetStatus,
      budgetCheckLabel,
      budgetCheckDetail,
      recommendedMinBudget,
      objectiveNote,
    },
    ratios,
  };
}

function buildAllocation(
  budget: number,
  ratios: TierRatios
): { rows: WeeklyAllocationRow[]; summary: WeeklySummary } {
  const safeBudget = safeNonNegative(budget);

  const w1Creative = Math.round(safeBudget * ratios.w1Creative);
  const w2Audience = Math.round(safeBudget * ratios.w2Audience);
  const w3Scale = Math.round(safeBudget * ratios.w3Scale);
  const w3Retarget = Math.round(safeBudget * ratios.w3Retarget);
  const w4Retarget = Math.round(safeBudget * ratios.w4Retarget);
  // Đảm bảo tổng cộng chính xác 100% không lệch do làm tròn
  const w4Scale = Math.max(0, safeBudget - (w1Creative + w2Audience + w3Scale + w3Retarget + w4Retarget));

  const rows: WeeklyAllocationRow[] = [
    {
      key: 'creative',
      label: 'Thử nội dung',
      shortDesc: 'Test góc tiếp cận, hook, hình ảnh & video mới',
      w1: w1Creative,
      w2: 0,
      w3: 0,
      w4: 0,
      total: w1Creative,
    },
    {
      key: 'audience',
      label: 'Thử tệp khách',
      shortDesc: 'Ghép nội dung thắng với các tệp khách khác nhau',
      w1: 0,
      w2: w2Audience,
      w3: 0,
      w4: 0,
      total: w2Audience,
    },
    {
      key: 'scale',
      label: 'Tăng trưởng',
      shortDesc: 'Dồn tiền vào cặp nội dung + tệp thắng để ra đơn',
      w1: 0,
      w2: 0,
      w3: w3Scale,
      w4: w4Scale,
      total: w3Scale + w4Scale,
    },
    {
      key: 'retarget',
      label: 'Bám đuổi',
      shortDesc: 'Tiếp thị lại người nhắn tin, tương tác, xem video',
      w1: 0,
      w2: 0,
      w3: w3Retarget,
      w4: w4Retarget,
      total: w3Retarget + w4Retarget,
    },
  ];

  const w1 = w1Creative;
  const w2 = w2Audience;
  const w3 = w3Scale + w3Retarget;
  const w4 = w4Scale + w4Retarget;
  const total = w1 + w2 + w3 + w4;

  const summary: WeeklySummary = {
    w1,
    w2,
    w3,
    w4,
    total,
    dailyW1: Math.round(w1 / 7),
    dailyW2: Math.round(w2 / 7),
    dailyW3: Math.round(w3 / 7),
    dailyW4: Math.round(w4 / 9), // Tuần 4: ngày 22–30 gồm 9 ngày (khớp file CSV Motius)
    dailyAvg: Math.round(total / 30),
  };

  return { rows, summary };
}

function buildForecasts(
  inputs: PlanInputs,
  thresholds: ThresholdMetrics
): ForecastScenario[] {
  const budget = safeNonNegative(inputs.budget);
  const price = safeNonNegative(inputs.price);
  const returnRate = Math.min(Math.max(inputs.returnRatePct || 0, 0), 95) / 100;
  const deliveredRate = 1 - returnRate;
  const hasCloseRate =
    inputs.closeRatePct !== null &&
    Number.isFinite(inputs.closeRatePct) &&
    inputs.closeRatePct > 0;
  const closeRate = hasCloseRate ? Math.min(inputs.closeRatePct as number, 100) / 100 : 0;

  const makeRow = (
    key: ForecastScenario['key'],
    label: string,
    note: string,
    cpa: number
  ): ForecastScenario => {
    if (cpa <= 0 || budget <= 0) {
      return {
        key,
        label,
        note,
        cpa: 0,
        ordersPlaced: 0,
        ordersExact: 0,
        deliveredRevenue: 0,
        profitAfterAds: 0,
        roas: 0,
        messagesPerDay: null,
      };
    }
    const ordersExact = budget / cpa;
    const deliveredRevenue = ordersExact * price * deliveredRate;
    const profitAfterAds = (thresholds.breakEvenCpa - cpa) * ordersExact;
    const roas = price / cpa;
    const messagesPerDay = hasCloseRate ? ordersExact / closeRate / 30 : null;

    return {
      key,
      label,
      note,
      cpa,
      ordersPlaced: Math.round(ordersExact),
      ordersExact,
      deliveredRevenue,
      profitAfterAds,
      roas,
      messagesPerDay,
    };
  };

  const goodCpa = safeNonNegative(inputs.targetCpa);
  const beCpa = Math.max(0, thresholds.breakEvenCpa);
  const badCpa = beCpa * 1.25;

  return [
    makeRow('good', 'Tốt (đạt mục tiêu)', 'Chi phí đơn chạm đúng CPA mục tiêu đặt ra', goodCpa),
    makeRow('breakeven', 'Hòa vốn', 'Mốc tối đa được phép chi trước khi lỗ vốn', beCpa),
    makeRow('bad', 'Xấu (đắt hơn 25%)', 'Kịch bản xấu để kiểm tra mức chịu lỗ tối đa', badCpa),
  ];
}

function buildCreativeAngles(
  inputs: PlanInputs,
  tier: PlanTier,
  weeklySummary: WeeklySummary
): CreativeAngleCard[] {
  const name = inputs.productName.trim() || 'sản phẩm mới';
  const perGroupDaily = Math.round(weeklySummary.dailyW1 / Math.max(tier.creativeGroups, 1));

  const library: Omit<CreativeAngleCard, 'dailyBudget'>[] = [
    {
      code: 'CR01',
      name: 'Nỗi đau & Giải pháp',
      format: 'Video ngắn 15–30s (Reels / Feed)',
      hookIdea: `3 giây đầu nêu đúng vấn đề khách gặp, sau đó đưa ${name} ra như cách xử lý nhanh gọn và cảnh dùng thực tế.`,
    },
    {
      code: 'CR02',
      name: 'Review / Trải nghiệm thật (UGC)',
      format: 'Video cầm tay / Ảnh thật kèm feedback',
      hookIdea: `Quay ánh sáng tự nhiên kiểu khách tự mở hộp ${name}, nhấn mạnh chất liệu, cảm giác dùng và điểm khác biệt so với loại thường.`,
    },
    {
      code: 'CR03',
      name: 'So sánh Trước – Sau / Đối chứng',
      format: 'Ảnh ghép đôi hoặc Carousel 4–5 thẻ',
      hookIdea: `So sánh rõ trạng thái trước và sau khi dùng ${name}, kèm giá ${formatVND(inputs.price)} và ưu đãi freeship / đổi trả.`,
    },
    {
      code: 'CR04',
      name: 'Ưu đãi & Lý do mua ngay',
      format: 'Ảnh đơn sắc nét + text ngắn gọn',
      hookIdea: `Chốt thẳng lợi ích chính + mức giá ${formatVND(inputs.price)} + CTA nhắn tin để giữ suất ưu đãi lô đầu.`,
    },
    {
      code: 'CR05',
      name: 'Giải đáp hiểu lầm / Câu hỏi thường gặp',
      format: 'Video nói chuyện trực diện 25–40s',
      hookIdea: `Trả lời 3 băn khoăn lớn nhất trước khi mua ${name} (bảo hành, size/công dụng, thời gian giao hàng).`,
    },
    {
      code: 'CR06',
      name: 'Bộ sưu tập / Combo tiết kiệm',
      format: 'Carousel hoặc Video nhanh theo nhịp',
      hookIdea: `Gợi ý mua kèm hoặc chọn phiên bản bán chạy của ${name} giúp tăng giá trị trung bình mỗi đơn.`,
    },
  ];

  return library.slice(0, tier.creativeGroups).map((item) => ({
    ...item,
    dailyBudget: perGroupDaily,
  }));
}

function buildAudiences(
  tier: PlanTier,
  weeklySummary: WeeklySummary
): AudienceBlueprint[] {
  const perAudDaily = Math.round(weeklySummary.dailyW2 / Math.max(tier.audienceGroups, 1));

  const library: Omit<AudienceBlueprint, 'dailyBudget'>[] = [
    {
      code: 'AUD01',
      name: 'Tệp rộng (Broad / Advantage+)',
      type: 'Broad',
      targeting: 'Chỉ giới hạn độ tuổi cốt lõi, giới tính phù hợp và khu vực giao hàng mạnh; để máy học Facebook tự tối ưu bằng nội dung.',
    },
    {
      code: 'AUD02',
      name: 'Tệp sở thích trực tiếp',
      type: 'Sở thích',
      targeting: 'Nhóm 2–3 sở thích sát hành vi mua dòng sản phẩm này, ước tính quy mô 2–6 triệu người để tránh bị hẹp tệp.',
    },
    {
      code: 'AUD03',
      name: 'Tệp hành vi mua sắm online',
      type: 'Hành vi',
      targeting: 'Engaged Shoppers (Người mua hàng đã tương tác) kết hợp thiết bị di động / thành phố cấp 1–2.',
    },
    {
      code: 'AUD04',
      name: 'Lookalike 1–3% khách từng tương tác',
      type: 'Lookalike',
      targeting: 'Tạo tệp tương tự từ khách đã nhắn tin hoặc mua dòng sản phẩm cũ của Motius trong 90–180 ngày gần nhất.',
    },
    {
      code: 'AUD05',
      name: 'Mở rộng toàn quốc (Loại trừ khách cũ)',
      type: 'Broad',
      targeting: 'Mở rộng sang các tỉnh có tỷ lệ hoàn hàng thấp, loại trừ người đã mua trong 30 ngày để giữ chất lượng tệp mới.',
    },
  ];

  return library.slice(0, tier.audienceGroups).map((item) => ({
    ...item,
    dailyBudget: perAudDaily,
  }));
}

function buildPlaybookPhases(
  inputs: PlanInputs,
  thresholds: ThresholdMetrics,
  tier: PlanTier,
  rows: WeeklyAllocationRow[],
  summary: WeeklySummary
): WeeklyPlaybookPhase[] {
  const name = inputs.productName.trim() || 'sản phẩm mới';
  const creativeRow = rows.find((r) => r.key === 'creative')!;
  const audienceRow = rows.find((r) => r.key === 'audience')!;
  const scaleRow = rows.find((r) => r.key === 'scale')!;
  const retargetRow = rows.find((r) => r.key === 'retarget')!;

  const perCreativeDaily = Math.round(summary.dailyW1 / Math.max(tier.creativeGroups, 1));
  const perAudienceDaily = Math.round(summary.dailyW2 / Math.max(tier.audienceGroups, 1));
  const hasMsgTarget = thresholds.maxMsgCostTarget !== null;
  const msgTargetLabel = hasMsgTarget
    ? `${formatVND(thresholds.maxMsgCostTarget!)}/tin`
    : 'Chưa có (hãy nhập tỷ lệ chốt)';

  return [
    {
      week: 1,
      dateRange: 'Ngày 1–7',
      days: 7,
      title: 'Thử nội dung (Creative Testing)',
      goal: `Tìm ra ít nhất 1–2 góc nội dung cho ${name} kéo được tin nhắn chất lượng và có đơn đầu tiên.`,
      focusLabel: 'Thử nội dung',
      totalBudget: creativeRow.w1,
      dailyBudget: summary.dailyW1,
      primarySpendBudget: creativeRow.w1,
      retargetBudget: 0,
      retargetDailyBudget: 0,
      campaignType: 'ABO — Ngân sách đặt ở cấp nhóm quảng cáo',
      optimizationGoal: 'Tin nhắn (Conversations) hoặc Lượt mua (Purchase nếu chạy web)',
      setupSummary: `Tạo 1 chiến dịch ABO gồm ${tier.creativeGroups} nhóm nội dung giống hệt nhau về tệp (Broad), mỗi nhóm ${formatVND(perCreativeDaily)}/ngày. Không đổi target để đảm bảo công bằng giữa các mẫu nội dung.`,
      decisionCheckDay: 'Đọc số lần 1 vào ngày 3 · Chốt winner vào ngày 7',
      passCriteria: [
        hasMsgTarget
          ? `Chi phí mỗi tin nhắn ≤ ${msgTargetLabel} (mức hòa vốn: ${formatVND(thresholds.maxMsgCostBreakEven!)}/tin)`
          : `CTR link > 1.2%, khách hỏi đúng nhu cầu & giá ${formatVND(inputs.price)}`,
        `CPA nhóm tốt nhất tiến gần mốc ${formatVND(inputs.targetCpa)} (tối đa không vượt ${formatVND(thresholds.breakEvenCpa)})`,
        'Có ít nhất 1 mẫu nội dung kéo được đơn thật hoặc tỷ lệ xin SĐT/tư vấn tốt',
      ],
      killAction: `Tắt các nhóm đã tiêu ≥ ${formatVND(Math.max(thresholds.breakEvenCpa * 1.5, 200_000))} mà không ra tin nhắn chất lượng hoặc 0 đơn sau 72 giờ.`,
      keepAction: `Giữ lại 1–2 mẫu nội dung thắng (nhiều tin chất lượng nhất, CPA thấp nhất) để nhân bản sang Tuần 2.`,
      checklist: [
        {
          id: 'w1-1',
          text: `Chuẩn bị đủ ${tier.creativeGroups} nhóm nội dung khác góc cho ${name}`,
          detail: 'Mỗi nhóm nên có 2 biến thể (ví dụ 2 câu hook đầu hoặc 2 khung hình ảnh) để test nhanh.',
        },
        {
          id: 'w1-2',
          text: 'Thiết lập kịch bản trả lời tin nhắn & báo giá rõ ràng',
          detail: `Ghim sẵn giá ${formatVND(inputs.price)}, chính sách giao hàng, đổi trả và ảnh thật để giữ tỷ lệ chốt tốt.`,
        },
        {
          id: 'w1-3',
          text: `Lên 1 chiến dịch ABO tổng ${formatVND(summary.dailyW1)}/ngày (${formatVND(perCreativeDaily)}/nhóm)`,
          detail: 'Giữ nguyên target tệp rộng giữa tất cả các nhóm, không sửa camp trong 48 giờ đầu.',
        },
        {
          id: 'w1-4',
          text: 'Kiểm tra sau 72 giờ và chốt mẫu thắng vào cuối Ngày 7',
          detail: 'Ghi lại tỷ lệ chốt đơn thực tế từ tin nhắn để cập nhật lại vào bảng thông số bên trái.',
        },
      ],
    },
    {
      week: 2,
      dateRange: 'Ngày 8–14',
      days: 7,
      title: 'Thử tệp khách (Audience Testing)',
      goal: 'Xác định tệp khách nào phản hồi tốt nhất với mẫu nội dung thắng từ Tuần 1.',
      focusLabel: 'Thử tệp khách',
      totalBudget: audienceRow.w2,
      dailyBudget: summary.dailyW2,
      primarySpendBudget: audienceRow.w2,
      retargetBudget: 0,
      retargetDailyBudget: 0,
      campaignType: 'ABO — Giữ nguyên mẫu thắng, tách riêng từng tệp',
      optimizationGoal: 'Tin nhắn / Chuyển đổi (giống Tuần 1 để so sánh chuẩn)',
      setupSummary: `Dùng nguyên 1–2 mẫu nội dung thắng Tuần 1, chạy song song trên ${tier.audienceGroups} tệp khách khác nhau (${formatVND(perAudienceDaily)}/tệp/ngày). Không đổi nội dung giữa chừng.`,
      decisionCheckDay: 'Rà soát ngày 10 · Chốt cặp (Nội dung + Tệp) ngày 14',
      passCriteria: [
        `Chi phí mỗi đơn đạt ≤ ${formatVND(inputs.targetCpa)} hoặc ổn định dưới mức hòa vốn ${formatVND(thresholds.breakEvenCpa)}`,
        'Chất lượng khách đều, tỷ lệ khách hoàn/bom hàng không tăng bất thường',
        'Có ít nhất 1–2 tệp đủ lớn để chịu được ngân sách tăng trưởng ở Tuần 3',
      ],
      killAction: `Tắt tệp có CPA > ${formatVND(thresholds.breakEvenCpa)} trong 3 ngày liên tiếp hoặc chi phí tin nhắn cao hơn tệp tốt nhất > 40%.`,
      keepAction: 'Đóng gói top 1–2 cặp (Nội dung thắng × Tệp thắng) làm nòng cốt cho chiến dịch Tăng trưởng Tuần 3.',
      checklist: [
        {
          id: 'w2-1',
          text: `Nhân bản ${tier.audienceGroups} nhóm tệp khách độc lập dùng Post ID thắng`,
          detail: 'Dùng lại đúng ID bài viết thắng Tuần 1 để giữ trọn tương tác và bình luận xã hội.',
        },
        {
          id: 'w2-2',
          text: 'Cập nhật Tỷ lệ chốt đơn & Tỷ lệ hoàn thực tế vào tool',
          detail: 'Sau tuần 1 đã có khách nhắn/đặt thật, thay số giả định để có trần chi phí tin nhắn chính xác.',
        },
        {
          id: 'w2-3',
          text: 'Theo dõi độ trùng lặp và chất lượng hội thoại giữa các tệp',
          detail: 'Gắn nhãn đơn/tag hội thoại theo từng tệp trên phần mềm chat để biết tệp nào chốt cao.',
        },
        {
          id: 'w2-4',
          text: 'Chuẩn bị tệp Retargeting (tương tác, nhắn tin, xem video 50%)',
          detail: 'Tạo sẵn tệp đối tượng tùy chỉnh 14–30 ngày để bật ngay sáng Ngày 15.',
        },
      ],
    },
    {
      week: 3,
      dateRange: 'Ngày 15–21',
      days: 7,
      title: 'Tăng trưởng & Bật bám đuổi',
      goal: 'Đẩy sản lượng đơn với cặp (Nội dung + Tệp) thắng và thu hồi khách đang phân vân.',
      focusLabel: 'Tăng trưởng + Bám đuổi',
      totalBudget: scaleRow.w3 + retargetRow.w3,
      dailyBudget: summary.dailyW3,
      primarySpendBudget: scaleRow.w3,
      retargetBudget: retargetRow.w3,
      retargetDailyBudget: Math.round(retargetRow.w3 / 7),
      campaignType: 'CBO (Scale) + ABO nhỏ (Retargeting)',
      optimizationGoal: 'Tối ưu chuyển đổi / Tin nhắn tạo đơn',
      setupSummary: `Dồn ${formatVND(Math.round(scaleRow.w3 / 7))}/ngày vào chiến dịch Tăng trưởng${retargetRow.w3 > 0 ? ` và tách riêng ${formatVND(Math.round(retargetRow.w3 / 7))}/ngày bám đuổi khách đã tương tác nhưng chưa mua.` : '.'}`,
      decisionCheckDay: 'Tăng ngân sách mỗi 48–72 giờ (không quá 20–30%/lần)',
      passCriteria: [
        `ROAS trung bình duy trì gần ${formatNumber(thresholds.targetRoas, 2)} (tối thiểu trên ${formatNumber(thresholds.breakEvenRoas, 2)})`,
        'Tần suất (Frequency) nhóm mới < 2.2, nhóm bám đuổi < 4.5',
        'Chi phí tin nhắn không tăng sốc quá 25% sau mỗi nhịp tăng tiền',
      ],
      killAction: 'Nếu CPA vọt lên trên mức hòa vốn sau khi tăng tiền, hạ ngay 20% về mức cũ và bổ sung 1 biến thể hook mới thay vì tắt toàn bộ camp.',
      keepAction: 'Duy trì nhịp tăng chậm 20–30% mỗi 2–3 ngày khi CPA ổn định dưới mục tiêu; thu thập thêm feedback thật của khách đã nhận hàng.',
      checklist: [
        {
          id: 'w3-1',
          text: `Lên chiến dịch Tăng trưởng (CBO) ${formatVND(Math.round(scaleRow.w3 / 7))}/ngày`,
          detail: 'Đưa các cặp nội dung × tệp thắng đã được chứng minh vào 1 chiến dịch CBO để Facebook tự dồn tiền.',
        },
        ...(retargetRow.w3 > 0
          ? [
              {
                id: 'w3-2',
                text: `Bật chiến dịch Bám đuổi ${formatVND(Math.round(retargetRow.w3 / 7))}/ngày`,
                detail: 'Nội dung nhấn mạnh feedback thật, chính sách đổi trả, freeship hoặc nhắc ưu đãi sắp hết.',
              },
            ]
          : []),
        {
          id: 'w3-3',
          text: 'Chụp lại feedback / ảnh giao hàng thực tế để làm content Tuần 4',
          detail: 'Sản phẩm mới có bằng chứng thật sẽ giảm giá tin nhắn và giảm tỷ lệ hoàn đáng kể.',
        },
        {
          id: 'w3-4',
          text: 'Kiểm soát kho & tốc độ xử lý đơn, tránh phản hồi chậm làm tụt tỷ lệ chốt',
          detail: 'Khi ngân sách tăng, tốc độ rep inbox trong 5 phút đầu ảnh hưởng trực tiếp tới CPA thực.',
        },
      ],
    },
    {
      week: 4,
      dateRange: 'Ngày 22–30',
      days: 9,
      title: 'Tối ưu & Scale mạnh cuối tháng',
      goal: 'Tối đa hóa lợi nhuận ròng 30 ngày và quyết định nhân rộng hay dừng dòng sản phẩm.',
      focusLabel: 'Tăng trưởng + Bám đuổi',
      totalBudget: scaleRow.w4 + retargetRow.w4,
      dailyBudget: summary.dailyW4,
      primarySpendBudget: scaleRow.w4,
      retargetBudget: retargetRow.w4,
      retargetDailyBudget: Math.round(retargetRow.w4 / 9),
      campaignType: 'CBO chủ lực + Làm mới Creative chống bão hòa',
      optimizationGoal: 'Tối đa hóa số đơn trong ngưỡng lợi nhuận mục tiêu',
      setupSummary: `Vận hành ${formatVND(Math.round(scaleRow.w4 / 9))}/ngày cho camp Tăng trưởng chủ lực${retargetRow.w4 > 0 ? ` và ${formatVND(Math.round(retargetRow.w4 / 9))}/ngày cho camp Bám đuổi` : ''} trong 9 ngày (22–30). Chèn thêm 1–2 mẫu nội dung mới lấy từ feedback thật của khách.`,
      decisionCheckDay: 'Tổng kết P&L thực tế vào Ngày 30',
      passCriteria: [
        `Tổng lãi sau quảng cáo tiến gần kịch bản Tốt (${formatVND(Math.max(0, (thresholds.breakEvenCpa - inputs.targetCpa) * (inputs.budget / Math.max(inputs.targetCpa, 1))))})`,
        'Tỷ lệ hoàn hàng thực tế không vượt quá mức dự tính ban đầu',
        'Có ít nhất 2 mẫu nội dung bền vững giữ CPA ổn định suốt 14 ngày liên tục',
      ],
      killAction: 'Dừng làm mới hoặc giảm mạnh ngân sách nếu tổng 30 ngày vẫn lỗ hơn 20% ngân sách và các biến thể creative mới đều không kéo CPA về dưới hòa vốn.',
      keepAction: `Nếu ${name} đạt ROAS ≥ ${formatNumber(thresholds.targetRoas, 2)} ổn định, nâng ngân sách tháng sau lên mức kế tiếp.`,
      checklist: [
        {
          id: 'w4-1',
          text: 'Thay 1–2 creative mới dựa trên feedback thật vào nhóm có tần suất cao',
          detail: 'Giúp tránh tình trạng mỏi quảng cáo (ad fatigue) và giữ CPM/CPA thấp ở 9 ngày cuối.',
        },
        {
          id: 'w4-2',
          text: 'Đẩy mạnh bám đuổi nhóm đã nhắn tin nhưng chưa chốt đơn',
          detail: `Đây là nhóm thường cho tỷ lệ chuyển đổi cao nhất với ngân sách ${formatVND(retargetRow.w4)} của tuần 4.`,
        },
        {
          id: 'w4-3',
          text: 'Đối soát số liệu thực tế: đơn đặt, đơn giao thành công, tỷ lệ hoàn',
          detail: 'So sánh trực tiếp với bảng Dự kiến (Tốt / Hòa vốn / Xấu) để đánh giá hiệu quả thật.',
        },
        {
          id: 'w4-4',
          text: 'Lập quyết định tháng 2: Scale tiếp, Tối ưu giá/combo hay Ngừng',
          detail: 'Nếu thắng, nhân bản khung kế hoạch này sang mức ngân sách lớn hơn hoặc làm combo tăng AOV.',
        },
      ],
    },
  ];
}

function buildCampaigns(
  inputs: PlanInputs,
  productSlug: string,
  tier: PlanTier,
  rows: WeeklyAllocationRow[],
  summary: WeeklySummary
): CampaignBlueprint[] {
  const creativeRow = rows.find((r) => r.key === 'creative')!;
  const audienceRow = rows.find((r) => r.key === 'audience')!;
  const scaleRow = rows.find((r) => r.key === 'scale')!;
  const retargetRow = rows.find((r) => r.key === 'retarget')!;
  const scaleAdSetCount = Math.max(2, Math.min(tier.audienceGroups, 3));

  const list: CampaignBlueprint[] = [
    {
      id: 'cmp-w1',
      week: 1,
      weekLabel: 'Tuần 1 (N1–7)',
      days: 7,
      phase: 'Test nội dung',
      campaignName: `[MOTIUS]_${productSlug}_T1_TEST_CREATIVE`,
      objective: 'Lượt tương tác → Tin nhắn',
      buyingType: 'Đấu giá',
      bidStrategy: 'ABO',
      totalBudget: creativeRow.w1,
      dailyBudget: summary.dailyW1,
      adSetCount: tier.creativeGroups,
      perAdSetDaily: Math.round(summary.dailyW1 / Math.max(tier.creativeGroups, 1)),
      adsPerAdSet: '2 bài / góc nội dung',
      audienceSummary: 'Tệp rộng (Broad) đồng nhất giữa mọi nhóm',
      note: 'Chỉ khác nhau về nội dung để đo công bằng bài nào kéo tin chất lượng nhất.',
    },
    {
      id: 'cmp-w2',
      week: 2,
      weekLabel: 'Tuần 2 (N8–14)',
      days: 7,
      phase: 'Test tệp khách',
      campaignName: `[MOTIUS]_${productSlug}_T2_TEST_AUDIENCE`,
      objective: 'Lượt tương tác → Tin nhắn',
      buyingType: 'Đấu giá',
      bidStrategy: 'ABO',
      totalBudget: audienceRow.w2,
      dailyBudget: summary.dailyW2,
      adSetCount: tier.audienceGroups,
      perAdSetDaily: Math.round(summary.dailyW2 / Math.max(tier.audienceGroups, 1)),
      adsPerAdSet: 'Dùng Post ID thắng từ T1',
      audienceSummary: `${tier.audienceGroups} tệp tách biệt (Broad, Sở thích, Hành vi / LAL)`,
      note: 'Giữ nguyên bài viết để xác định tệp khách có CPA thấp và chốt cao nhất.',
    },
    {
      id: 'cmp-w3-scale',
      week: 3,
      weekLabel: 'Tuần 3 (N15–21)',
      days: 7,
      phase: 'Tăng trưởng',
      campaignName: `[MOTIUS]_${productSlug}_T3_SCALE_WINNER`,
      objective: 'Doanh số / Tin nhắn tạo đơn',
      buyingType: 'Đấu giá',
      bidStrategy: 'CBO',
      totalBudget: scaleRow.w3,
      dailyBudget: Math.round(scaleRow.w3 / 7),
      adSetCount: scaleAdSetCount,
      perAdSetDaily: Math.round(scaleRow.w3 / 7 / scaleAdSetCount),
      adsPerAdSet: '2 bài thắng + biến thể hook',
      audienceSummary: 'Các cặp Nội dung × Tệp thắng Tuần 1–2',
      note: 'CBO tự phân bổ ngân sách vào nhóm đang ra đơn rẻ nhất.',
    },
  ];

  if (retargetRow.w3 > 0) {
    list.push({
      id: 'cmp-w3-ret',
      week: 3,
      weekLabel: 'Tuần 3 (N15–21)',
      days: 7,
      phase: 'Bám đuổi',
      campaignName: `[MOTIUS]_${productSlug}_T3_RETARGET_30D`,
      objective: 'Tin nhắn / Nhận thức ưu đãi',
      buyingType: 'Đấu giá',
      bidStrategy: 'ABO',
      totalBudget: retargetRow.w3,
      dailyBudget: Math.round(retargetRow.w3 / 7),
      adSetCount: 1,
      perAdSetDaily: Math.round(retargetRow.w3 / 7),
      adsPerAdSet: '2 bài (Feedback thật + Ưu đãi)',
      audienceSummary: 'Khách đã nhắn tin, tương tác page, xem video ≥ 50% (30 ngày)',
      note: 'Loại trừ khách đã mua hàng thành công.',
    });
  }

  list.push({
    id: 'cmp-w4-scale',
    week: 4,
    weekLabel: 'Tuần 4 (N22–30)',
    days: 9,
    phase: 'Tăng trưởng chủ lực',
    campaignName: `[MOTIUS]_${productSlug}_T4_SCALE_CORE`,
    objective: 'Doanh số / Tin nhắn tạo đơn',
    buyingType: 'Đấu giá',
    bidStrategy: 'CBO',
    totalBudget: scaleRow.w4,
    dailyBudget: Math.round(scaleRow.w4 / 9),
    adSetCount: scaleAdSetCount,
    perAdSetDaily: Math.round(scaleRow.w4 / 9 / scaleAdSetCount),
    adsPerAdSet: 'Bài thắng + 1–2 feedback mới',
    audienceSummary: 'Tệp thắng mở rộng (loại trừ người đã mua)',
    note: 'Chạy 9 ngày cuối tháng (ngày 22–30). Tăng dần 20–30% nếu giữ CPA tốt.',
  });

  if (retargetRow.w4 > 0) {
    list.push({
      id: 'cmp-w4-ret',
      week: 4,
      weekLabel: 'Tuần 4 (N22–30)',
      days: 9,
      phase: 'Bám đuổi mạnh',
      campaignName: `[MOTIUS]_${productSlug}_T4_RETARGET_HOT`,
      objective: 'Tin nhắn chốt đơn',
      buyingType: 'Đấu giá',
      bidStrategy: 'ABO',
      totalBudget: retargetRow.w4,
      dailyBudget: Math.round(retargetRow.w4 / 9),
      adSetCount: 1,
      perAdSetDaily: Math.round(retargetRow.w4 / 9),
      adsPerAdSet: '2 bài chốt cuối tháng',
      audienceSummary: 'Inbox chưa chốt + tương tác 14–30 ngày',
      note: 'Thu hồi khách lưỡng lự, nhấn mạnh miễn phí ship / đổi trả / số lượng có hạn.',
    });
  }

  return list;
}

function splitExactBudget(total: number, count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(total / count);
  const remainder = total - base * count;
  return Array.from({ length: count }, (_, idx) => (idx < remainder ? base + 1 : base));
}

function buildAdSetsAndAds(
  inputs: PlanInputs,
  productSlug: string,
  campaigns: CampaignBlueprint[],
  creativeAngles: CreativeAngleCard[],
  audiences: AudienceBlueprint[]
): { adSets: AdSetBlueprint[]; ads: AdBlueprint[] } {
  const productLabel = inputs.productName.trim() || 'sản phẩm mới';
  const priceLabel = formatVND(inputs.price);
  const adSets: AdSetBlueprint[] = [];
  const ads: AdBlueprint[] = [];

  for (const camp of campaigns) {
    const budgetShares = splitExactBudget(camp.totalBudget, camp.adSetCount);

    if (camp.id === 'cmp-w1') {
      // Tuần 1: mỗi nhóm = 1 góc nội dung, Target Broad giống nhau hoàn toàn
      creativeAngles.forEach((cr, i) => {
        const adSetTotal = budgetShares[i] ?? 0;
        const adSetDaily = Math.round(adSetTotal / camp.days);
        const adSetId = `as-w1-${cr.code.toLowerCase()}`;
        const adSetName = `T1_BROAD_22-45_TOANQUOC_${cr.code}`;

        adSets.push({
          id: adSetId,
          campaignId: camp.id,
          campaignName: camp.campaignName,
          week: camp.week,
          weekLabel: camp.weekLabel,
          days: camp.days,
          phase: camp.phase,
          adSetName,
          bidStrategy: 'ABO',
          budgetOwnerLabel: 'Đặt tại nhóm (ABO)',
          totalBudget: adSetTotal,
          dailyBudget: adSetDaily,
          optimizationEvent: 'Tối đa hóa số cuộc trò chuyện (Tin nhắn)',
          location: 'Việt Nam (hoặc HN, HCM, Đà Nẵng & tỉnh hoàn thấp)',
          ageGender: '22–45 tuổi · Tất cả (hoặc giới tính chính của SP)',
          audienceType: 'Broad (Tệp rộng)',
          detailedTargeting: 'Để trống sở thích (Advantage+ Audience) để thuật toán tự lọc theo nội dung bài.',
          exclusion: 'Khách đã mua hàng trong 30 ngày (nếu có tệp CRM)',
          placements: 'Vị trí hiển thị tự động (Advantage+): Feed, Reels, Stories',
          adCount: 2,
          note: `Test riêng góc ${cr.name}. Giữ target y hệt các nhóm T1 khác để so sánh công bằng.`,
        });

        // 2 biến thể quảng cáo cho mỗi góc creative ở Tuần 1
        [
          {
            suffix: 'V1',
            format: cr.format,
            hook: cr.hookIdea,
            headline: `${productLabel} — Ưu đãi lô đầu`,
            focus: `Mở đầu trực diện vấn đề / lợi ích nổi bật nhất của ${productLabel}, chốt giá ${priceLabel}.`,
          },
          {
            suffix: 'V2',
            format: cr.format.includes('Video') ? 'Video 1:1 (Feed) — Hook B' : 'Ảnh đơn + text ngắn',
            hook: `Đổi 3 giây đầu / ảnh bìa nhấn mạnh điểm khác biệt & mức giá ${priceLabel} của ${productLabel}.`,
            headline: `Nhận báo giá & xem ảnh thật ${productLabel}`,
            focus: `Biến thể hook B để tránh thua do ảnh bìa hoặc câu mở đầu chưa đủ dừng tay.`,
          },
        ].forEach((variant) => {
          ads.push({
            id: `ad-w1-${cr.code.toLowerCase()}-${variant.suffix.toLowerCase()}`,
            campaignId: camp.id,
            adSetId,
            adSetName,
            week: camp.week,
            weekLabel: camp.weekLabel,
            phase: camp.phase,
            adName: `AD_${productSlug}_${cr.code}_${variant.suffix}`,
            creativeCode: cr.code,
            format: variant.format,
            postSource: 'Tạo bài mới (Dark Post / Page Post)',
            hook3s: variant.hook,
            primaryTextFocus: variant.focus,
            headline: variant.headline,
            ctaButton: 'Gửi tin nhắn',
            estimatedDailyBudget: Math.round(adSetDaily / 2),
            note: 'Sau ngày 3 kiểm tra giá tin nhắn & CTR link; tắt biến thể kém hơn rõ rệt.',
          });
        });
      });
    } else if (camp.id === 'cmp-w2') {
      // Tuần 2: tách riêng từng tệp khách, dùng lại Post ID thắng Tuần 1
      audiences.forEach((aud, i) => {
        const adSetTotal = budgetShares[i] ?? 0;
        const adSetDaily = Math.round(adSetTotal / camp.days);
        const adSetId = `as-w2-${aud.code.toLowerCase()}`;
        const shortType =
          aud.type === 'Broad'
            ? 'BROAD'
            : aud.type === 'Sở thích'
            ? 'INTEREST'
            : aud.type === 'Hành vi'
            ? 'BEHAVIOR'
            : 'LAL13';
        const adSetName = `T2_${aud.code}_${shortType}_WIN_T1`;

        adSets.push({
          id: adSetId,
          campaignId: camp.id,
          campaignName: camp.campaignName,
          week: camp.week,
          weekLabel: camp.weekLabel,
          days: camp.days,
          phase: camp.phase,
          adSetName,
          bidStrategy: 'ABO',
          budgetOwnerLabel: 'Đặt tại nhóm (ABO)',
          totalBudget: adSetTotal,
          dailyBudget: adSetDaily,
          optimizationEvent: 'Tối đa hóa số cuộc trò chuyện (Tin nhắn)',
          location:
            aud.type === 'Hành vi'
              ? 'Thành phố cấp 1–2 (HN, HCM, ĐN, HP, Cần Thơ, Bình Dương...)'
              : 'Việt Nam (loại trừ tỉnh tỷ lệ hoàn cao nếu có số liệu)',
          ageGender: '22–45 tuổi (thu hẹp theo nhóm chốt tốt nhất Tuần 1)',
          audienceType: aud.type,
          detailedTargeting: aud.targeting,
          exclusion: 'Khách đã mua 30 ngày + nhân viên nội bộ page',
          placements: 'Advantage+ (giống hệt Tuần 1 để không lệch dữ liệu)',
          adCount: 2,
          note: 'Giữ nguyên bài viết thắng Tuần 1 — chỉ thay đổi tệp khách.',
        });

        ['WIN1', 'WIN2'].forEach((winTag, idx) => {
          ads.push({
            id: `ad-w2-${aud.code.toLowerCase()}-${winTag.toLowerCase()}`,
            campaignId: camp.id,
            adSetId,
            adSetName,
            week: camp.week,
            weekLabel: camp.weekLabel,
            phase: camp.phase,
            adName: `AD_${productSlug}_${aud.code}_POSTID_${winTag}`,
            creativeCode: winTag,
            format: idx === 0 ? 'Post ID thắng #1 từ Tuần 1' : 'Post ID thắng #2 từ Tuần 1',
            postSource: 'Dùng lại bài viết có sẵn (giữ nguyên like/cmt)',
            hook3s:
              idx === 0
                ? 'Không sửa nội dung — dùng đúng Post ID có CPA thấp nhất Tuần 1.'
                : 'Bài thắng thứ 2 Tuần 1 làm phương án dự phòng trong cùng tệp.',
            primaryTextFocus: `Giữ nguyên bài đăng cũ để tích lũy bằng chứng xã hội (bình luận, hỏi giá ${priceLabel}).`,
            headline: `${productLabel} — Giá ưu đãi ${priceLabel}`,
            ctaButton: 'Gửi tin nhắn',
            estimatedDailyBudget: Math.round(adSetDaily / 2),
            note: 'Gắn thẻ phân loại khách trong inbox theo tên tệp để đo tỷ lệ chốt thật.',
          });
        });
      });
    } else if (camp.id === 'cmp-w3-scale') {
      const slotCount = camp.adSetCount;
      for (let i = 0; i < slotCount; i++) {
        const refAud = audiences[i % audiences.length];
        const adSetTotal = budgetShares[i] ?? 0;
        const adSetDaily = Math.round(adSetTotal / camp.days);
        const adSetId = `as-w3-scale-${i + 1}`;
        const label = i === 0 ? 'WIN_CORE_1' : i === 1 ? 'WIN_CORE_2' : 'EXPAND_BROAD';
        const adSetName = `T3_SCALE_${label}`;

        adSets.push({
          id: adSetId,
          campaignId: camp.id,
          campaignName: camp.campaignName,
          week: camp.week,
          weekLabel: camp.weekLabel,
          days: camp.days,
          phase: camp.phase,
          adSetName,
          bidStrategy: 'CBO',
          budgetOwnerLabel: 'Ước tính chia từ CBO (camp)',
          totalBudget: adSetTotal,
          dailyBudget: adSetDaily,
          optimizationEvent: 'Tin nhắn tạo đơn / Lượt mua (Purchase)',
          location: 'Việt Nam (tập trung vùng CPA thấp nhất Tuần 1–2)',
          ageGender: 'Độ tuổi đã ra đơn tốt nhất Tuần 1–2',
          audienceType: refAud ? `${refAud.type} thắng` : 'Tệp thắng',
          detailedTargeting:
            i === slotCount - 1 && slotCount >= 3
              ? 'Mở rộng Broad để CBO có thêm không gian tìm khách mới khi ngân sách tăng.'
              : `Cặp tệp thắng #${i + 1} từ Tuần 2 (${refAud?.name ?? 'Tệp Broad thắng'}).`,
          exclusion: 'Khách đã mua 30 ngày + đã nhắn tin trong 7 ngày gần nhất (nếu chạy retarget riêng)',
          placements: 'Feed, Reels, Stories (tắt mạng hiển thị ngoài Audience Network nếu tin rác)',
          adCount: 2,
          note: 'Đặt ngân sách ở cấp Chiến dịch CBO. Không tăng quá 20–30% mỗi 48 giờ.',
        });

        [
          {
            suffix: 'POSTID_WIN',
            format: 'Post ID thắng Tuần 1–2',
            source: 'Dùng lại bài viết có sẵn',
            hook: 'Bài chủ lực đang giữ CPA thấp hơn hoặc sát mục tiêu.',
            focus: `Giữ đà chuyển đổi của ${productLabel}, bổ sung ghim bình luận ảnh thật & feedback.`,
          },
          {
            suffix: 'HOOK_NEW',
            format: 'Biến thể hook mới (Reels / Video)',
            source: 'Tạo bài mới',
            hook: 'Giữ thân video/nội dung thắng, chỉ quay mới 3 giây đầu để tránh nhàm chán.',
            focus: `Chống bão hòa nội dung khi tăng tiền ở Tuần 3.`,
          },
        ].forEach((ad) => {
          ads.push({
            id: `ad-w3-s${i + 1}-${ad.suffix.toLowerCase()}`,
            campaignId: camp.id,
            adSetId,
            adSetName,
            week: camp.week,
            weekLabel: camp.weekLabel,
            phase: camp.phase,
            adName: `AD_${productSlug}_T3_S${i + 1}_${ad.suffix}`,
            creativeCode: ad.suffix,
            format: ad.format,
            postSource: ad.source,
            hook3s: ad.hook,
            primaryTextFocus: ad.focus,
            headline: `${productLabel} — Đặt hôm nay ưu đãi ${priceLabel}`,
            ctaButton: 'Gửi tin nhắn',
            estimatedDailyBudget: Math.round(adSetDaily / 2),
            note: 'CBO tự dồn tiền về bài có hiệu quả tốt nhất trong nhóm.',
          });
        });
      }
    } else if (camp.id === 'cmp-w3-ret') {
      const adSetId = 'as-w3-ret-1';
      const adSetName = 'T3_RETARGET_INBOX_ENGAGE_30D';
      adSets.push({
        id: adSetId,
        campaignId: camp.id,
        campaignName: camp.campaignName,
        week: camp.week,
        weekLabel: camp.weekLabel,
        days: camp.days,
        phase: camp.phase,
        adSetName,
        bidStrategy: 'ABO',
        budgetOwnerLabel: 'Đặt tại nhóm (ABO)',
        totalBudget: camp.totalBudget,
        dailyBudget: camp.dailyBudget,
        optimizationEvent: 'Tối đa hóa số cuộc trò chuyện (Tin nhắn)',
        location: 'Việt Nam (theo tệp tương tác sẵn có)',
        ageGender: 'Tất cả trong tệp tùy chỉnh',
        audienceType: 'Custom Audience (Tệp ấm)',
        detailedTargeting: 'Người đã nhắn tin Page + Tương tác bài viết/quảng cáo + Xem video ≥ 50% trong 30 ngày.',
        exclusion: 'BẮT BUỘC loại trừ khách đã mua thành công trong 30 ngày.',
        placements: 'Facebook Feed, Reels, Messenger Inbox (tần suất < 4.5)',
        adCount: 2,
        note: 'Bám đuổi nhẹ để nhắc lại sản phẩm cho khách còn đang cân nhắc.',
      });

      [
        {
          code: 'FB_REAL',
          format: 'Carousel ảnh thật / Feedback khách',
          hook: '“Nhiều anh/chị đã nhận hàng phản hồi rất tốt...” kèm ảnh mở hộp thực tế.',
          focus: `Xử lý nỗi lo chất lượng, đổi trả và giao hàng của ${productLabel}.`,
          headline: 'Xem feedback thật từ khách Motius',
        },
        {
          code: 'OFFER',
          format: 'Ảnh đơn rõ ưu đãi',
          hook: `Nhắc lại ưu đãi freeship / giảm giá lô đầu cho khách đã từng quan tâm ${productLabel}.`,
          focus: `Chốt dứt điểm bằng lý do mua hôm nay ở mức giá ${priceLabel}.`,
          headline: `Vẫn giữ suất ưu đãi ${productLabel}`,
        },
      ].forEach((ad) => {
        ads.push({
          id: `ad-w3-ret-${ad.code.toLowerCase()}`,
          campaignId: camp.id,
          adSetId,
          adSetName,
          week: camp.week,
          weekLabel: camp.weekLabel,
          phase: camp.phase,
          adName: `AD_${productSlug}_T3_RET_${ad.code}`,
          creativeCode: ad.code,
          format: ad.format,
          postSource: 'Tạo bài mới chuyên cho bám đuổi',
          hook3s: ad.hook,
          primaryTextFocus: ad.focus,
          headline: ad.headline,
          ctaButton: 'Gửi tin nhắn',
          estimatedDailyBudget: Math.round(camp.dailyBudget / 2),
          note: 'Nếu Frequency > 4.5 trong 7 ngày thì giảm nhẹ tiền hoặc thay ảnh mới.',
        });
      });
    } else if (camp.id === 'cmp-w4-scale') {
      const slotCount = camp.adSetCount;
      for (let i = 0; i < slotCount; i++) {
        const refAud = audiences[i % audiences.length];
        const adSetTotal = budgetShares[i] ?? 0;
        const adSetDaily = Math.round(adSetTotal / camp.days);
        const adSetId = `as-w4-scale-${i + 1}`;
        const label = i === 0 ? 'CORE_WIN_1' : i === 1 ? 'CORE_WIN_2' : 'BROAD_SCALE';
        const adSetName = `T4_SCALE_${label}`;

        adSets.push({
          id: adSetId,
          campaignId: camp.id,
          campaignName: camp.campaignName,
          week: camp.week,
          weekLabel: camp.weekLabel,
          days: camp.days,
          phase: camp.phase,
          adSetName,
          bidStrategy: 'CBO',
          budgetOwnerLabel: 'Ước tính chia từ CBO (camp)',
          totalBudget: adSetTotal,
          dailyBudget: adSetDaily,
          optimizationEvent: 'Tin nhắn tạo đơn / Lượt mua (Purchase)',
          location: 'Việt Nam (giữ tỉnh giao thành công > 90%)',
          ageGender: 'Theo chân dung người mua thật 21 ngày qua',
          audienceType: refAud ? `${refAud.type} chủ lực` : 'Tệp chủ lực',
          detailedTargeting:
            i === slotCount - 1 && slotCount >= 3
              ? 'Tệp Broad không ràng buộc sở thích để mở rộng sản lượng 9 ngày cuối tháng.'
              : `Tệp chủ lực hiệu quả cao nhất (${refAud?.name ?? 'Tệp thắng T3'}).`,
          exclusion: 'Khách đã mua 30 ngày',
          placements: 'Feed, Reels, Stories (theo vị trí CPA thấp nhất Tuần 3)',
          adCount: 2,
          note: 'Chạy 9 ngày (22–30). Chèn 1 bài feedback thật để chống mỏi quảng cáo.',
        });

        [
          {
            code: 'WINNER_EVERGREEN',
            format: 'Post ID thắng bền vững',
            source: 'Dùng lại bài viết có sẵn',
            hook: 'Mẫu bài giữ CPA ổn định nhất xuyên suốt 3 tuần đầu.',
            focus: `Duy trì lượng đơn nền đều đặn cuối tháng.`,
          },
          {
            code: 'UGC_FEEDBACK_T4',
            format: 'Video / Ảnh feedback thật của khách T1–T3',
            source: 'Tạo bài mới từ feedback thật',
            hook: 'Đưa ảnh tin nhắn khen, ảnh hàng thật khách gửi lên 3 giây đầu.',
            focus: `Tăng độ tin cậy, giảm tỷ lệ bom/hoàn hàng và hạ CPA.`,
          },
        ].forEach((ad) => {
          ads.push({
            id: `ad-w4-s${i + 1}-${ad.code.toLowerCase()}`,
            campaignId: camp.id,
            adSetId,
            adSetName,
            week: camp.week,
            weekLabel: camp.weekLabel,
            phase: camp.phase,
            adName: `AD_${productSlug}_T4_S${i + 1}_${ad.code}`,
            creativeCode: ad.code,
            format: ad.format,
            postSource: ad.source,
            hook3s: ad.hook,
            primaryTextFocus: ad.focus,
            headline: `${productLabel} — Ưu đãi cuối tháng`,
            ctaButton: 'Gửi tin nhắn',
            estimatedDailyBudget: Math.round(adSetDaily / 2),
            note: 'Tổng kết số đơn & doanh thu giao thành công ngày 30.',
          });
        });
      }
    } else if (camp.id === 'cmp-w4-ret') {
      const adSetId = 'as-w4-ret-1';
      const adSetName = 'T4_RETARGET_HOT_INBOX_14_30D';
      adSets.push({
        id: adSetId,
        campaignId: camp.id,
        campaignName: camp.campaignName,
        week: camp.week,
        weekLabel: camp.weekLabel,
        days: camp.days,
        phase: camp.phase,
        adSetName,
        bidStrategy: 'ABO',
        budgetOwnerLabel: 'Đặt tại nhóm (ABO)',
        totalBudget: camp.totalBudget,
        dailyBudget: camp.dailyBudget,
        optimizationEvent: 'Tin nhắn chốt đơn',
        location: 'Việt Nam (theo tệp tương tác sẵn có)',
        ageGender: 'Tất cả trong tệp tùy chỉnh',
        audienceType: 'Custom Audience (Tệp nóng)',
        detailedTargeting: 'Khách đã nhắn tin chưa chốt đơn + tương tác page/quảng cáo 14–30 ngày.',
        exclusion: 'BẮT BUỘC loại trừ khách đã mua thành công.',
        placements: 'Facebook Feed, Reels, Messenger',
        adCount: 2,
        note: 'Đẩy mạnh nhóm chuyển đổi cao nhất trong 9 ngày cuối tháng.',
      });

      [
        {
          code: 'LAST_CALL',
          format: 'Ảnh đơn + thông điệp khẩn trương',
          hook: `Thông báo sắp kết thúc ưu đãi cuối tháng cho ${productLabel}.`,
          focus: `Chốt khách đã hỏi giá ${priceLabel} nhưng chưa lên đơn.`,
          headline: `Chốt ${productLabel} trước khi hết ưu đãi`,
        },
        {
          code: 'TRUST_PROOF',
          format: 'Carousel feedback & đóng hàng',
          hook: 'Ảnh kho đóng hàng & phản hồi thực tế của khách đã nhận sản phẩm.',
          focus: 'Tháo gỡ nốt rào cản niềm tin & chính sách kiểm hàng/đổi trả.',
          headline: 'Kiểm hàng trước khi thanh toán',
        },
      ].forEach((ad) => {
        ads.push({
          id: `ad-w4-ret-${ad.code.toLowerCase()}`,
          campaignId: camp.id,
          adSetId,
          adSetName,
          week: camp.week,
          weekLabel: camp.weekLabel,
          phase: camp.phase,
          adName: `AD_${productSlug}_T4_RET_${ad.code}`,
          creativeCode: ad.code,
          format: ad.format,
          postSource: 'Tạo bài mới chuyên chốt cuối tháng',
          hook3s: ad.hook,
          primaryTextFocus: ad.focus,
          headline: ad.headline,
          ctaButton: 'Gửi tin nhắn',
          estimatedDailyBudget: Math.round(camp.dailyBudget / 2),
          note: 'Ưu tiên trả lời tin nhắn nhanh < 5 phút để tối ưu tỷ lệ chốt.',
        });
      });
    }
  }

  return { adSets, ads };
}

function buildDecisionRules(
  inputs: PlanInputs,
  thresholds: ThresholdMetrics
): DecisionRule[] {
  const hasMsg = thresholds.maxMsgCostTarget !== null;
  const beCpa = Math.max(0, thresholds.breakEvenCpa);
  const targetCpa = safeNonNegative(inputs.targetCpa);
  const spendCut = Math.max(beCpa * 1.5, 200_000);

  return [
    {
      id: 'r-kill-0',
      stage: 'Kiểm tra sớm (48–72h)',
      metric: 'Đã tiêu không ra đơn / tin chất lượng',
      trigger: `Chi tiêu ≥ ${formatVND(spendCut)} nhưng 0 đơn hoặc giá tin > ${
        hasMsg ? formatVND(thresholds.maxMsgCostBreakEven! * 1.3) : 'mức trần 30%'
      }`,
      action: 'Tắt ngay',
      tone: 'error',
      detail: 'Nội dung không đủ hấp dẫn hoặc sai tệp khách; không gồng lỗ thêm để cứu máy học.',
    },
    {
      id: 'r-kill-cpa',
      stage: 'Đánh giá nhóm (3 ngày)',
      metric: 'CPA vượt điểm hòa vốn',
      trigger: `CPA > ${formatVND(beCpa)} (ROAS < ${formatNumber(thresholds.breakEvenRoas, 2)}) trong 3 ngày liên tục`,
      action: 'Tắt ngay',
      tone: 'error',
      detail: 'Nhóm quảng cáo này đang ăn vào vốn. Tắt nhóm lỗ và dồn sang nhóm/hook khác.',
    },
    {
      id: 'r-warn-thin',
      stage: 'Theo dõi tối ưu',
      metric: 'Vùng hòa vốn / biên mỏng',
      trigger: `CPA từ ${formatVND(targetCpa)} đến ${formatVND(beCpa)}${
        hasMsg
          ? ` (giá tin ${formatVND(thresholds.maxMsgCostTarget!)} – ${formatVND(thresholds.maxMsgCostBreakEven!)})`
          : ''
      }`,
      action: 'Theo dõi / Tối ưu',
      tone: 'warning',
      detail: 'Chưa tăng tiền. Thử thay 3 giây đầu video, siết kịch bản chốt tin nhắn hoặc lọc lại giờ chạy.',
    },
    {
      id: 'r-keep',
      stage: 'Đạt ngưỡng ổn định',
      metric: 'Đạt CPA mục tiêu',
      trigger: `CPA ≤ ${formatVND(targetCpa)} (ROAS ≥ ${formatNumber(thresholds.targetRoas, 2)})${
        hasMsg ? ` & giá tin ≤ ${formatVND(thresholds.maxMsgCostTarget!)}` : ''
      }`,
      action: 'Giữ nguyên',
      tone: 'neutral',
      detail: 'Để nguyên chiến dịch ổn định 48 giờ nhằm tránh làm xáo trộn giai đoạn phân phối tốt.',
    },
    {
      id: 'r-scale',
      stage: 'Mở rộng ngân sách',
      metric: 'Thắng liên tiếp 3 ngày',
      trigger: `CPA ≤ ${formatVND(targetCpa * 0.9)} và có ≥ 5 đơn thực tế ổn định`,
      action: 'Tăng ngân sách',
      tone: 'valid',
      detail: 'Tăng 20–30% mỗi 48–72 giờ hoặc nhân bản sang chiến dịch CBO mới; theo dõi chặt chất lượng tin nhắn.',
    },
  ];
}

export function calculateAdPlan(inputs: PlanInputs): CalculatedPlan {
  const thresholds = calculateThresholds(inputs);
  const { tier, ratios } = resolveTier(inputs.budget, inputs.targetCpa, thresholds.breakEvenCpa);
  const { rows: allocationRows, summary: weeklySummary } = buildAllocation(inputs.budget, ratios);
  const forecasts = buildForecasts(inputs, thresholds);
  const productSlug = toProductSlug(inputs.productName);
  const phases = buildPlaybookPhases(inputs, thresholds, tier, allocationRows, weeklySummary);
  const creativeAngles = buildCreativeAngles(inputs, tier, weeklySummary);
  const audiences = buildAudiences(tier, weeklySummary);
  const campaigns = buildCampaigns(inputs, productSlug, tier, allocationRows, weeklySummary);
  const { adSets, ads } = buildAdSetsAndAds(inputs, productSlug, campaigns, creativeAngles, audiences);
  const decisionRules = buildDecisionRules(inputs, thresholds);

  return {
    inputs,
    productSlug,
    thresholds,
    tier,
    allocationRows,
    weeklySummary,
    forecasts,
    phases,
    creativeAngles,
    audiences,
    campaigns,
    adSets,
    ads,
    decisionRules,
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportPlanToCsv(plan: CalculatedPlan): void {
  const { inputs, thresholds, tier, allocationRows, weeklySummary, forecasts, campaigns } = plan;
  const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US');

  const lines: (string | number)[][] = [
    ['KẾ HOẠCH QUẢNG CÁO FACEBOOK CHO SẢN PHẨM MỚI – 30 NGÀY', '', '', '', '', ''],
    ['Xuất từ Motius Ads Plan', '', '', '', '', ''],
    ['', '', '', '', '', ''],
    ['1. THÔNG TIN NHẬP', '', '', '', '', ''],
    ['Tên sản phẩm', inputs.productName, 'Dùng để đặt tên chiến dịch', '', '', ''],
    ['Ngân sách quảng cáo 30 ngày', fmtInt(inputs.budget), 'Đổi số này để đổi kế hoạch', '', '', ''],
    ['Giá bán mỗi đơn', fmtInt(inputs.price), 'Mặc định giá trung bình Motius', '', '', ''],
    ['Giá vốn mỗi đơn', fmtInt(inputs.cogs), '', '', '', ''],
    ['Phí vận hành (% giá bán)', `${inputs.opsFeePct}%`, '', '', '', ''],
    ['Phí vận chuyển mỗi đơn', fmtInt(inputs.shipping), '', '', '', ''],
    ['Phí đóng gói mỗi đơn', fmtInt(inputs.packaging), '', '', '', ''],
    ['Tỷ lệ hoàn hàng', `${inputs.returnRatePct}%`, '', '', '', ''],
    ['Tiền mất thêm mỗi đơn hoàn', fmtInt(inputs.returnPenalty), '', '', '', ''],
    [
      'Tỷ lệ chốt đơn từ tin nhắn',
      inputs.closeRatePct !== null ? `${inputs.closeRatePct}%` : '',
      inputs.closeRatePct !== null ? '' : 'Chưa nhập',
      '',
      '',
      '',
    ],
    ['Chi phí mỗi đơn mục tiêu', fmtInt(inputs.targetCpa), '', '', '', ''],
    ['', '', '', '', '', ''],
    ['2. NGƯỠNG TỰ TÍNH', '', '', '', '', ''],
    ['Lãi trước quảng cáo mỗi đơn', fmtInt(thresholds.grossMarginBeforeAds), '', '', '', ''],
    ['Chi phí mỗi đơn hòa vốn', fmtInt(thresholds.breakEvenCpa), 'Đã tính hàng hoàn', '', '', ''],
    ['ROAS hòa vốn', thresholds.breakEvenRoas.toFixed(2), '', '', '', ''],
    ['ROAS tại mục tiêu', thresholds.targetRoas.toFixed(2), '', '', '', ''],
    [
      'Trần chi phí mỗi tin nhắn (mục tiêu)',
      thresholds.maxMsgCostTarget !== null ? fmtInt(thresholds.maxMsgCostTarget) : 0,
      '',
      '',
      '',
      '',
    ],
    [
      'Trần chi phí mỗi tin nhắn (hòa vốn)',
      thresholds.maxMsgCostBreakEven !== null ? fmtInt(thresholds.maxMsgCostBreakEven) : 0,
      '',
      '',
      '',
      '',
    ],
    ['Kiểm tra mục tiêu', thresholds.targetCheckLabel, '', '', '', ''],
    ['', '', '', '', '', ''],
    ['3. MỨC KẾ HOẠCH', '', '', '', '', ''],
    ['Mức ngân sách', tier.name, '', '', '', ''],
    ['Số thứ tự mức', tier.level, '', '', '', ''],
    ['Số nhóm creative thử', tier.creativeGroups, '', '', '', ''],
    ['Số tệp khách thử', tier.audienceGroups, '', '', '', ''],
    ['Kiểm tra ngân sách', tier.budgetCheckLabel, '', '', '', ''],
    ['', '', '', '', '', ''],
    ['4. PHÂN BỔ NGÂN SÁCH (đồng)', '', '', '', '', ''],
    [
      'Phân bổ tiền',
      'Tuần 1 (ngày 1–7)',
      'Tuần 2 (ngày 8–14)',
      'Tuần 3 (ngày 15–21)',
      'Tuần 4 (ngày 22–30)',
      'Cả tháng',
    ],
    ...allocationRows.map((row) => [
      row.label,
      fmtInt(row.w1),
      fmtInt(row.w2),
      fmtInt(row.w3),
      fmtInt(row.w4),
      fmtInt(row.total),
    ]),
    [
      'Tổng',
      fmtInt(weeklySummary.w1),
      fmtInt(weeklySummary.w2),
      fmtInt(weeklySummary.w3),
      fmtInt(weeklySummary.w4),
      fmtInt(weeklySummary.total),
    ],
    [
      'Trung bình mỗi ngày',
      fmtInt(weeklySummary.dailyW1),
      fmtInt(weeklySummary.dailyW2),
      fmtInt(weeklySummary.dailyW3),
      fmtInt(weeklySummary.dailyW4),
      fmtInt(weeklySummary.dailyAvg),
    ],
    ['', '', '', '', '', ''],
    ['5. KẾT QUẢ DỰ KIẾN', '', '', '', '', ''],
    [
      'Kết quả dự kiến',
      'Chi phí mỗi đơn',
      'Số đơn đặt',
      'Doanh thu giao thành công',
      'Lãi sau quảng cáo',
      'Tin nhắn mỗi ngày',
    ],
    ...forecasts.map((f) => [
      f.label,
      fmtInt(f.cpa),
      f.ordersPlaced,
      fmtInt(f.deliveredRevenue),
      fmtInt(f.profitAfterAds),
      f.messagesPerDay !== null ? f.messagesPerDay.toFixed(1) : 'Chưa nhập tỷ lệ chốt',
    ]),
    ['', '', '', '', '', ''],
    ['6. CẤU TRÚC CHIẾN DỊCH TRIỂN KHAI', '', '', '', '', ''],
    ['Giai đoạn', 'Tên chiến dịch', 'Cấu trúc', 'Ngân sách/ngày', 'Số nhóm', 'Ghi chú'],
    ...campaigns.map((c) => [
      c.weekLabel,
      c.campaignName,
      c.bidStrategy,
      fmtInt(c.dailyBudget),
      c.adSetCount,
      c.audienceSummary,
    ]),
    ['', '', '', '', '', ''],
    ['7. NHÓM QUẢNG CÁO & TARGETING', '', '', '', '', ''],
    ['Giai đoạn', 'Tên nhóm quảng cáo', 'Loại tệp', 'Ngân sách/ngày', 'Tổng giai đoạn', 'Chi tiết Target'],
    ...plan.adSets.map((a) => [
      a.weekLabel,
      a.adSetName,
      a.audienceType,
      fmtInt(a.dailyBudget),
      fmtInt(a.totalBudget),
      `${a.ageGender} | ${a.location} | ${a.detailedTargeting}`,
    ]),
  ];

  // UTF-8 BOM để Excel hiển thị tiếng Việt chuẩn dấu
  const csvContent = '\uFEFF' + lines.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `MOTIUS_KeHoachAds_${plan.productSlug}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
